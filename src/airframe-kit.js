// The airframe kit: functions that take measurements and give back good aircraft geometry with paint coordinates.
// A new aircraft is a few dozen lines of numbers handed to these (see docs/MODELS-PLAYER.md); src/jet-detail.js is
// the first user. Nose points along -Z, right wing along +X, up is +Y. Units are metres.
//   makeBody + fuselage   a body from cross-sections, closed at the back round the jet pipes
//   fillet                the soft join where a wing or a fin grows out of a body (podBody: out of a boom)
//   rootBlade             a leading edge that curves forward into the body; splitter: the plate between an intake and the body
//   cowlJoin, podJoin     the same round an intake's cowl, and round a boom lying against the body
//   flyingSurface         a wing, fin or tailplane from stations, with a control surface cut out on its own hinge
//   taper                 stations for a straight-tapered panel, from a root chord and a tip chord
//   intake                a lip with thickness and a dark duct behind it
//   nozzle                outer ring, petals outside and in, a pipe you can look down, burnt rings, flame holder, back wall
//   hood                  a canopy's shape from its measurements: a raked windscreen, a crown, a sill, a spine
//   canopy                the pieces on that shape: glass, the painted fairing behind it, sill rail, seal and frame
//   crew                  a pilot (helmet, visor, mask, hose, shoulders, straps) and a seat
//   pod                   a closed streamlined body: booms, rails, tanks, fairings
//   assemble              every piece put together on its hinges, for looking at or as the pattern for drawing
import * as THREE from 'three';
import { PIECE, tag, tagTube, tagWheel } from './gear-look.js';
import { ductUV, wellUV } from './aircraft/duct-look.js';
import { SEAT, seatShow } from './aircraft/seat-show.js';

export const DEG = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const dir3 = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
const neg3 = a => [-a[0], -a[1], -a[2]];
// Round things are finer than the numbers the aircraft give (round 11: the player's own aircraft may have 32,000 triangles
// and is looked at from ten metres). Counts below `from` are the far-off shapes' and stay as they are. While GRADE.plain is
// set the kit builds as it did before: that shape is what a friend's is thinned from (buildAircraft(id, { plain: true })).
export const GRADE = { plain: false };
export const SHEETS = true;      // (`paint.k`, a small aircraft painted larger than life, is understood: src/aircraft/sheet.js)
// An aircraft's shape is a generator that stops for breath between its parts. `whole` makes the plain function of it that
// builds it in one go; src/aircraft/index.js (stages) takes `.steps` and builds one part a frame.
export const whole = steps => Object.assign(opts => { const run = steps(opts); let r; do { r = inStep(run); for (const job of LATER.splice(0)) job(); } while (!r.done); return r.value; }, { steps });
// Work that may wait for the next step (round 16: a body's light, the longest thing done in one go): whoever runs the steps takes the list
// after each and gives every job a step of its own (index.js; `whole` above does them at once). A piece merged before its turn has its jobs done then.
export const LATER = []; let stepping = false;
export function inStep(run) { const was = stepping; stepping = true; try { return run.next(); } finally { stepping = was; } }
const later = (geo, jobs) => { if (!stepping) { for (const j of jobs) j(); return; } let left = jobs; geo.userData.later = () => { const go = left; left = []; for (const j of go) j(); }; jobs.forEach((j, i) => LATER.push(() => { if (left[0] === j) { left = left.slice(1); j(); } })); };
const finer = (n, from, k) => (n >= from && !GRADE.plain ? Math.round(n * k) : n);
export const DARK_UV = () => [0.985, 0.985];          // the dark corner of the paint sheet
export const SOOT_UV = () => [5, 0.5];          // ...and one deep in a jet pipe: no shine at all
export const COAT_UV = (k = 0.85) => () => [4, k];          // a small dark piece that wears the coat all the same, `k` as light (src/aircraft/duct-look.js)

// A grid of points turned into a smooth surface. `expect` (or `center`) says which way it should face;
// `probe` limits that test to the first rows, for a skin that wraps round a lip and comes back inside itself.
export function surface(rows, uvFn, expect, center = null, inward = false, probe = 0) {
  const R = rows.length, C = rows[0].length;
  const pos = new Float32Array(R * C * 3), uv = new Float32Array(R * C * 2);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const p = rows[r][c], i = r * C + c;
    pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
    const t = uvFn(p[0], p[1], p[2], r / (R - 1), c / (C - 1));
    uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1];
  }
  const idx = [];
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
    const a = r * C + c, b = a + C, d = a + 1, e = b + 1;
    idx.push(a, b, d, d, b, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const want = i => (center ? [pos[i * 3] - center[0], pos[i * 3 + 1] - center[1], pos[i * 3 + 2] - center[2]] : expect);
  let dot = 0;
  const last = probe ? Math.min(n.count, probe * C) : n.count;
  for (let i = 0; i < last; i++) { const e = want(i); dot += n.getX(i) * e[0] + n.getY(i) * e[1] + n.getZ(i) * e[2]; }
  if (inward ? dot > 0 : dot < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  // a corner that only touches squashed-flat triangles has no direction of its own: give it the expected one
  for (let i = 0; i < n.count; i++) {
    if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5) continue;
    const e = want(i), k = (inward ? -1 : 1) / (Math.hypot(e[0], e[1], e[2]) || 1);
    n.setXYZ(i, e[0] * k, e[1] * k, e[2] * k);
  }
  return g;
}

export function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  const neck = list.every(g => g.attributes.neck) ? new Float32Array(nv * 3) : null;          // (two pilots put together keep each their own neck)
  let ov = 0, oi = 0; const gaps = [];
  for (const g of list) {
    g.userData.later?.(); if (g.userData.gaps) gaps.push(...g.userData.gaps);
    neck?.set(g.attributes.neck.array, ov * 3);
    pos.set(g.attributes.position.array, ov * 3);
    nor.set(g.attributes.normal.array, ov * 3);
    uv.set(g.attributes.uv.array, ov * 2);
    const src = g.index.array;
    for (let i = 0; i < src.length; i++) idx[oi + i] = src[i] + ov;
    ov += g.attributes.position.count; oi += src.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (neck) out.setAttribute('neck', new THREE.BufferAttribute(neck, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  if (gaps.length) out.userData.gaps = gaps;
  return out;
}
// Lines for the painter, on a piece with nothing to draw: it is merged like any other and its lines reach `paint.gaps` (index.js).
// For whatever is dark and thinner than a dot of the picture from the chase camera: slats, joints, the edges of shut panels.
export function inked(lines) {
  const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(0), k));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(0), 1)); g.userData.gaps = lines; return g;
}
// The line round a grid of points on the skin.
export const rimLine = (rows, uvFn, w = 0.018) => { const R = rows.length - 1, C = rows[0].length - 1, p = [...rows[0], ...rows.slice(1).map(r => r[C]), ...rows[R].slice(0, C).reverse(), ...rows.slice(1, R).reverse().map(r => r[0]), rows[0][0]]; return { uv: p.map(q => uvFn(...q)), w, kind: 'edge' }; };
// A panel's outline whose front and rear edges are saw teeth, as on an aircraft that hides from radar: `deep` metres from tip to root. `mid`: a line down its
// middle as well (two doors that meet there). Gives lines for `inked` or for a piece's own `userData.gaps`.
export function sawn({ x0, x1, z0, z1, teeth = 4, deep = 0.09, uv, w = 0.018, mid = false }) {
  const edge = (z, way) => Array.from({ length: teeth * 2 + 1 }, (_, i) => { const t = i / teeth / 2; return uv(lerp(x0, x1, way > 0 ? t : 1 - t), z + (i % 2 ? -deep : 0) * way); }), a = edge(z0 + deep, 1), b = edge(z1 - deep, -1);
  return [{ uv: [...a, ...b, a[0]], w, kind: 'edge' }, ...(mid ? [{ uv: [uv((x0 + x1) / 2, z0 + deep * (teeth % 2 ? 0 : 1)), uv((x0 + x1) / 2, z1 - deep * (teeth % 2 ? 0 : 1))], w, kind: 'edge' }] : [])];
}
// A ready-made shape (ball, box, tube) pointed at one spot of the paint sheet.
export const flat = (geo, u = 0.985, v = 0.985) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return geo; };

// ---- the body
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
// A body from cross-sections. Each key is [z, half-width, top, bottom, chine height, a, b]: a and b shape the top
// (a high makes it boxy, b high makes it peaky). `extra(z, x, xh)` adds humps and spines to the top.
export function makeBody(keys, extra = null, belly = [2.6, 0.62]) {
  const fus = z => {
    let i = 0;
    while (i < keys.length - 2 && z > keys[i + 1][0]) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const t = clamp((z - k1[0]) / (k2[0] - k1[0]), 0, 1), v = j => catmull(k0[j], k1[j], k2[j], k3[j], t);
    return { w: Math.max(0.02, v(1)), yt: v(2), yb: v(3), yc: v(4), a: v(5), b: v(6) };
  };
  // (a row of points asks for the same section again and again: the last few are kept)
  const kept = [NaN, NaN, NaN, NaN], held = [null, null, null, null]; let next = 0;
  const sec = z => { for (let i = 0; i < 4; i++) if (kept[i] === z) return held[i]; const f = fus(z); kept[next] = z; held[next] = f; next = (next + 1) % 4; return f; };
  const topY = (z, x) => {
    const f = sec(z), xh = Math.min(1, Math.abs(x) / f.w);
    const y = f.yc + (f.yt - f.yc) * Math.pow(Math.max(0, 1 - Math.pow(xh, f.a)), f.b);
    return extra ? y + extra(z, x, xh) : y;
  };
  const bottomY = (z, x) => {
    const f = sec(z), xh = Math.min(1, Math.abs(x) / f.w);
    return f.yc - (f.yc - f.yb) * Math.pow(Math.max(0, 1 - Math.pow(xh, belly[0])), belly[1]);
  };
  return { fus, sec, topY, bottomY, noseZ: keys[0][0], tailZ: keys[keys.length - 1][0] };
}
// Its skin: top and bottom meet in a crease along the chine. The back end is closed, except for an opening round
// each jet pipe (`pipes`: { xs, y, r }, r a little wider than the pipe and narrower than the nozzle's outer ring).
export function fuselage(body, { rings = 60, cols = 29, bias = 1.25, uvTop, uvBottom, pipes = null, capCols = 81, coated = false }) {      // (coated: its end wall wears the skin's own paint, where much of it is seen beside a flat pipe)
  const rowsTop = [], rowsBot = [];
  for (let r = 0; r <= rings; r++) {
    const z = lerp(body.noseZ, body.tailZ, Math.pow(r / rings, bias));        // more rings toward the nose, where it curves most
    const w = body.fus(z).w, top = [], bot = [];
    for (let c = 0; c < cols; c++) {
      const x = -w * Math.cos(Math.PI * c / (cols - 1));
      top.push([x, body.topY(z, x), z]);
      bot.push([x, body.bottomY(z, x), z]);
    }
    rowsTop.push(top); rowsBot.push(bot);
  }
  const g = [
    surface(rowsTop, (x, y, z) => uvTop(x, z), [0, 1, 0]),
    surface(rowsBot, (x, y, z) => uvBottom(x, z), [0, -1, 0]),
  ];
  // (which way the skin looks comes from the body's own curve, not from the triangles laid on it: fewer rings then
  // show no facets, and a fillet that ends on the skin takes over its light without a line)
  for (const [i, sheet] of g.entries()) {
    const P = sheet.attributes.position, N = sheet.attributes.normal;
    const h = 2e-3, d = 4e-3, side = i ? -1 : 1, light = (from, to) => () => { for (let r = from; r <= to; r++) {
      const z = P.getZ(r * cols), dz = r < rings ? d : -d;
      for (let c = 0; c < cols; c++) {
        // (from the point itself and one step each way, inward from an edge: half the sums of bodyNormal, and the same answer)
        const k = r * cols + c, a = clamp(Math.PI * (1 - c / (cols - 1)), 1.5 * h, Math.PI - 1.5 * h), w = c * 2 < cols ? -h : h, p = sectionPoint(body, z, side * a), q = sectionPoint(body, z, side * (a + w)), t = sectionPoint(body, z + dz, side * a);
        const n = unit3(cross3([t[0] - p[0], t[1] - p[1], t[2] - p[2]], [p[0] - q[0], p[1] - q[1], 0])), f = Math.sign(dz) * Math.sign(w) * side; N.setXYZ(k, n[0] * f, n[1] * f, n[2] * f);
      }
    } };
    if (rings < 20) light(0, rings)(); else later(sheet, [light(0, rings >> 1), light((rings >> 1) + 1, rings)]);
  }
  const z = body.tailZ, w = body.fus(z).w, lo = [[], []], hi = [[], []], cy = pipes ? pipes.y : 0;
  for (let c = 0; c < capCols; c++) {
    const x = -w * Math.cos(Math.PI * c / (capCols - 1)), yt = body.topY(z, x), yb = body.bottomY(z, x);
    let d = 0;
    // (pipes.ry, if given, makes each opening an ellipse r wide and ry tall, for a flat exhaust)
    if (pipes) for (const px of pipes.xs) d = Math.max(d, (pipes.ry ?? pipes.r) * Math.sqrt(Math.max(0, 1 - ((x - px) / pipes.r) ** 2)));
    lo[0].push([x, yb, z]); lo[1].push([x, clamp(cy - d, yb, yt), z]);
    hi[0].push([x, clamp(cy + d, yb, yt), z]); hi[1].push([x, yt, z]);
  }
  // (round 15: round its pipes the end wall is sooty and half matt, the painter's flat patch for carbon, not the black of an intake: a black
  // crescent over each pipe looked like a hole in the aircraft. Bare burnt metal there was a bright ring in a low sun)
  const wall = () => [0.665, 0.975];
  g.push(surface(lo, coated ? (x, y) => uvBottom(x, z - 0.3 - 0.4 * Math.abs(y)) : wall, [0, 0, 1]), surface(hi, coated ? (x, y) => uvTop(x, z - 0.3 - 0.4 * Math.abs(y)) : wall, [0, 0, 1]));
  return g;
}

// A body's section walked round by angle: 0 at the right-hand edge, PI / 2 the top, PI the left edge, on round
// underneath to 2 PI. Works on anything with fus, topY and bottomY (`cx`: how far off the middle line it lies).
const sectionPoint = (body, z, a) => {
  const x = (body.cx ?? 0) + (body.sec ?? body.fus)(z).w * Math.cos(a);
  return [x, Math.sin(a) >= 0 ? body.topY(z, x) : body.bottomY(z, x), z];
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Which way the body's skin looks there, from its curve. (At the edge where top and bottom meet it is measured on
// the angle's own side, so a sharp chine stays sharp and a round flank stays round.)
export function bodyNormal(body, z, a, up = Math.sin(a) >= -1e-9) {
  if (a > Math.PI + 1e-9) a -= 2 * Math.PI; else if (a < -Math.PI - 1e-9) a += 2 * Math.PI;          // (someone walked on past the left-hand edge)
  const h = 2e-3, d = 4e-3, lo = up ? 0 : -Math.PI, hi = up ? Math.PI : 0, b = clamp(up ? a : a > Math.PI ? a - 2 * Math.PI : a, lo + 1.5 * h, hi - 1.5 * h);
  const z0 = Math.max(body.noseZ, z - d), z1 = Math.min(body.tailZ, z + d);
  const p = sectionPoint(body, z, b - h), q = sectionPoint(body, z, b + h), r = sectionPoint(body, z0, b), t = sectionPoint(body, z1, b);
  return unit3(cross3([t[0] - r[0], t[1] - r[1], t[2] - r[2]], [p[0] - q[0], p[1] - q[1], p[2] - q[2]]));
}
// A pod (see below) as a body, for a fin or a wing that stands on a boom.
export function podBody({ x, y, rx, ry, stations }) {
  const at = profile(stations), k = z => Math.max(0.01, at(z));
  const h = (z, px) => ry * k(z) * Math.sqrt(Math.max(0, 1 - ((px - x) / (rx * k(z))) ** 2));
  return { cx: x, fus: z => ({ w: rx * k(z), yc: y }), topY: (z, px) => y + h(z, px), bottomY: (z, px) => y - h(z, px), noseZ: stations[0][0], tailZ: stations[stations.length - 1][0] };
}

// The soft fillet where a wing or a fin grows out of the body (round 10). `at` and `normal` are the flying surface's
// own; `from` is a span well inside the body, `r` how far the fillet reaches up the body and `out` how far along the
// wing (metres); `to` is the span it must not pass (a flap's edge). It starts from nothing at the leading edge, is
// full a little way back, and runs out again at the trailing edge or where the body ends. Its edges lie on the two
// skins and look the way they look, so light runs over the join in one sweep. `faces`: 1 upper or outer, -1 the other.
// Gives a list of pieces for the skin; `uvUp` and `uvDown` paint the two faces (the body's own paint, as a rule).
export function fillet({ body, at, normal, from, to = 99, skinAt = null, own: ownLines = null, away = null, limit = 6, r = 0.25, out = r, faces = [1, -1], K = 14, M = 4, fine = 99, uvUp, uvDown, lead = 0.16, trail = 0.2, stop = 0.03 }) {
  const made = [], flatOn = !skinAt && Math.abs(normal[1]) > 0.7;      // (a wing's fillet may run round the body's edge; a fin's stops short of it)
  for (const f of faces) {
    const P = skinAt ?? ((s, c) => { const st = at(s), p = mix3(st.le, st.te, c), h = f * halfThick(st, c); return [p[0] + normal[0] * h, p[1] + normal[1] * h, p[2] + normal[2] * h]; });
    const sec = body.sec ?? body.fus, inside = p => p[2] > body.noseZ && p[2] < body.tailZ && Math.abs(p[0] - (body.cx ?? 0)) < sec(p[2]).w && p[1] < body.topY(p[2], p[0]) && p[1] > body.bottomY(p[2], p[0]);
    const join = c => {           // the span where this line of the wing comes out of the body
      if (!inside(P(from, c))) return null;
      let a = from, b = from; while (b < from + limit && inside(P(b, c))) { a = b; b += 0.12; }
      if (b >= from + limit) return null;
      for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (inside(P(m, c))) a = m; else b = m; }
      return a;
    };
    // the stretch of the chord that has a join at all
    let c0 = null, c1 = null; const Q = 24;
    for (let i = 0; i <= Q; i++) { const c = i / Q * 0.998; if (inside(P(from, c)) && !inside(P(from + limit, c))) { if (c0 === null) c0 = c; c1 = c; } else if (c0 !== null) break; }
    if (c0 === null || c1 - c0 < 0.1) continue;
    // (the lines across it are the wing's own, `K` as in flyingSurface: its edge then lies on the wing's edges and never
    // cuts in and out of them)
    const lines = Array.from({ length: K + 1 }, (_, k) => 0.5 - 0.5 * Math.cos(Math.PI * k / K)).filter(c => c > c0 && c < c1); if (c0 > 0.004 || !lines.length) lines.unshift(c0); else lines.unshift(0); lines.push(c1);
    // (`fine`: no two lines further apart than this, for a long root on a curved body. A line put in between lies on
    // the straight edge the wing's own two lines make, not on the wing's true curve)
    if (ownLines) lines.splice(0, 99, ...ownLines.filter(c => c >= c0 && c <= c1)); if (ownLines && c1 - lines[lines.length - 1] > 0.03) lines.push(c1); if (lines.length < 3) continue;
    const own = lines.slice(), long = at ? chordOf(at(from)) : 0;
    for (let i = own.length - 2; i >= 0; i--) { const m = Math.ceil((own[i + 1] - own[i]) * long / fine); for (let k = m - 1; k > 0; k--) lines.splice(i + 1, 0, lerp(own[i], own[i + 1], k / m)); }
    const onWing = skinAt ?? ((s, c) => { let i = 0; while (i < own.length - 2 && c > own[i + 1]) i++; return mix3(P(s, own[i]), P(s, own[i + 1]), (c - own[i]) / (own[i + 1] - own[i])); });
    const rows = [], nors = [], N = lines.length - 1;
    for (const c of lines) {
      const t = (c - c0) / (c1 - c0), s = join(c) ?? from, J = P(s, c);
      const ease = k => { const x = clamp(k, 0, 1); return Math.sin(x * Math.PI / 2); }, size = ease(t / lead) * ease((1 - t) / trail);
      // up the body from the join, along its section
      const w = sec(J[2]).w, cs = clamp((J[0] - (body.cx ?? 0)) / w, -1, 1), a0 = (J[1] >= sec(J[2]).yc ? 1 : -1) * Math.acos(cs), n = away ? away(J) : [normal[0] * f, normal[1] * f, normal[2] * f];
      const q0 = sectionPoint(body, J[2], a0 - 0.01), q1 = sectionPoint(body, J[2], a0 + 0.01), way = dot3([q1[0] - q0[0], q1[1] - q0[1], 0], n) >= 0 ? 1 : -1;
      let a = a0, far = 0, last = sectionPoint(body, J[2], a0), want = r * size;
      while (far < want) {
        const b = a + way * 0.02, p = sectionPoint(body, J[2], b), l = Math.hypot(p[0] - last[0], p[1] - last[1]);
        if (!flatOn && (Math.abs(p[0] - (body.cx ?? 0)) > w - stop || Math.sin(b) * Math.sin(a0) < 0)) break;
        a = b; last = p; far += l;
      }
      let sB = Math.max(s, Math.min(to, s + out * size));
      if (skinAt) { sB = s; let L = 0, q = J; while (L < out * size && sB < s + 2) { sB += 0.03; const p = P(sB, c); L += span3(p, q); q = p; } }      // (its span is an angle: walk it in metres)
      const A = last, B = onWing(sB, c), e = 1e-2, ca = clamp(c, 0.004, 0.996);
      const nA = bodyNormal(body, J[2], a), sP = P(sB - e, ca), sQ = P(sB + e, ca), dc = skinAt ? 0.02 : 0.004, cP = P(sB, Math.max(0, ca - dc)), cQ = P(sB, Math.min(1, ca + dc));
      let nB = unit3(cross3([sQ[0] - sP[0], sQ[1] - sP[1], sQ[2] - sP[2]], [cQ[0] - cP[0], cQ[1] - cP[1], cQ[2] - cP[2]])); if (dot3(nB, n) < 0) nB = neg3(nB);
      const d = span3(A, B) * 1.1, aP = sectionPoint(body, J[2], a - way * 0.01), aQ = sectionPoint(body, J[2], a), tA = unit3([aP[0] - aQ[0], aP[1] - aQ[1], 0]), tB = unit3([sQ[0] - sP[0], sQ[1] - sP[1], sQ[2] - sP[2]]);
      const row = [], nor = [];
      for (let j = 0; j <= M; j++) {
        const v = j / M, v2 = v * v, v3 = v2 * v, h0 = 2 * v3 - 3 * v2 + 1, h1 = v3 - 2 * v2 + v, h2 = 3 * v2 - 2 * v3, h3 = v3 - v2, p = [0, 1, 2].map(k => h0 * A[k] + h1 * d * tA[k] + h2 * B[k] + h3 * d * tB[k]);
        const m = unit3(mix3(nA, nB, v)), lift = size > 0.02 ? (j === M ? -0.004 : 0.002) : 0;      // (its outer rim lies in the wing, not over it: two millimetres up there was a slit along the whole root: round 20)
        // (over a flank that bulges, a curve this short could dip into the body between its ends: it is let out until it clears)
        for (let k = 0; k < 12 && j > 0 && j < M && size > 0.02 && inside(p); k++) for (let q = 0; q < 3; q++) p[q] += m[q] * 0.005;
        row.push([p[0] + m[0] * lift, p[1] + m[1] * lift, p[2] + m[2] * lift]); nor.push(m);
      }
      rows.push(row); nors.push(nor);
    }
    const uv = f > 0 ? uvUp : uvDown, g = surface(rows, uv, [normal[0] * f, normal[1] * f, normal[2] * f]), W = g.attributes.normal;
    // (the triangles must face the way the skins look: `surface` guessed from one direction, which a fin's foot can fool)
    { const I = g.index.array, X = g.attributes.position; let sum = 0;
      for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map(k => [X.getX(k), X.getY(k), X.getZ(k)]), m = nors[Math.floor(I[i] / (M + 1))][I[i] % (M + 1)]; sum += dot3(cross3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), m); }
      if (sum < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    nors.flat().forEach((m, i) => W.setXYZ(i, m[0], m[1], m[2]));
    made.push(g);
  }
  return made;
}

// The same soft join round an intake's cowl: both edges where it comes out of the body. Takes intake()'s own numbers
// (`outer` with all its rows) and the body; `inner` is the way from the mouth's middle into the body, in degrees round the
// ring (0 to the right, 90 up): -90 for a scoop on the back, 90 for one under the belly, 180 for one on the shoulder.
export function cowlJoin({ sign = 1, centre, half, square = 0.35, lean = 0.05, rakeFrom, rake = [0.8, 0.5], outer, body, inner, r = 0.12, out = r, uv, M = 3 }) {
  let lip = 0; outer.forEach((o, i) => { if (o[0] < outer[lip][0]) lip = i; });
  const rows = outer.slice(0, lip).reverse(), n = rows.length - 1;           // from the mouth back
  return [1, -1].flatMap(turn => fillet({
    body, normal: [0, 1, 0], from: 0, limit: 2.6, faces: [1], r, out, M, uvUp: uv, own: rows.map((_, i) => i / n), lead: 0.3, trail: 0.3,
    away: J => unit3([J[0] - sign * centre[0], J[1] - centre[1], 0]),
    skinAt: (s, c) => {
      const i = Math.min(n - 1, Math.floor(c * n)), k = c * n - i, [z, grow, slant] = mix3(rows[i], rows[i + 1], k), a = inner * DEG + turn * s, ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), square), ey = Math.sign(sa) * Math.pow(Math.abs(sa), square), x = centre[0] + ex * half[0] * grow + ey * lean, y = centre[1] + ey * half[1] * grow;
      return [sign * x, y, z + slant * ((x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - y) * rake[1])];
    },
  }));
}

// ---- flying surfaces. A station is { le: [x, y, z], te: [x, y, z], t: thickness in metres, s: where along the span }.
const PEAK = Math.pow(0.375, 0.6) * 0.625;
export const halfThick = (st, c) => st.t * 0.5 * Math.pow(c, 0.6) * (1 - c) / PEAK;      // at a chord fraction
export const chordOf = st => Math.hypot(st.te[0] - st.le[0], st.te[1] - st.le[1], st.te[2] - st.le[2]);
const GAP = 0.024;          // how wide the painter draws the line round a control surface (`gapLine`)
const LAP = 0.002;          // a control surface's ends reach this far into the wing beside it: no slit, whatever the corners round to

// Stations for a straight-tapered panel: s runs in metres from the root chord (0) to the tip chord (span).
export function taper({ rootLE, rootTE, tipLE, tipTE, span, thick = [0.036, 0.024] }) {
  return s => {
    const f = s / span, le = mix3(rootLE, tipLE, f), te = mix3(rootTE, tipTE, f), st = { le, te, s };
    st.t = Math.max(0.03, chordOf(st) * lerp(thick[0], thick[1], clamp(f, 0, 1)));
    return st;
  };
}

// One piece of a flying surface: a run of stations, between two chord fractions (each a function of the station).
// The leading edge is welded so light rolls round it; `walls` closes whichever sides were cut.
export function foil(sts, nrm, uvUp, uvDown, c0, c1, K, walls = {}) {
  const up = [], down = [];
  for (const st of sts) {
    const a = [], b = [], f0 = c0(st), f1 = c1(st);
    const put = (c, h) => { const p = mix3(st.le, st.te, c); a.push([p[0] + nrm[0] * h, p[1] + nrm[1] * h, p[2] + nrm[2] * h]); b.push([p[0] - nrm[0] * h, p[1] - nrm[1] * h, p[2] - nrm[2] * h]); };
    if (walls.cols) for (const c of [...walls.cols, f1]) put(c, halfThick(st, c));          // (cut across at the very places the pieces beside it are: the same edge)
    else for (let k = 0; k <= K; k++) {
      const u = k / K, e = f0 > 0 ? u : f1 < 1 ? 1 - Math.cos(Math.PI * u / 2) : 0.5 - 0.5 * Math.cos(Math.PI * u);
      const c = lerp(f0, f1, e); put(c, halfThick(st, c));
    }
    up.push(a); down.push(b);
  }
  const E = up[0].length - 1;
  const gu = surface(up, uvUp, nrm), gd = surface(down, uvDown, neg3(nrm)), out = [gu, gd];
  if (c0(sts[0]) === 0) {
    const nu = gu.attributes.normal, nd = gd.attributes.normal, v = new THREE.Vector3();
    for (let r = 0; r < sts.length; r++) {
      const i = r * (E + 1);
      v.set(nu.getX(i) + nd.getX(i), nu.getY(i) + nd.getY(i), nu.getZ(i) + nd.getZ(i)).normalize();
      nu.setXYZ(i, v.x, v.y, v.z); nd.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const n = sts.length - 1, fwd = dir3(sts[0].te, sts[0].le), span = dir3(sts[0].le, sts[n].le);
  const col = (rows, k) => rows.map(r => r[k]);
  // (a wall is painted like the skin, or 'dark' where it stands in the gap round a control surface)
  const paint = w => (w === 'dark' ? DARK_UV : uvUp);
  // (a control surface's `nose` is a half round about its own hinge line, from the top skin forward and down to the bottom one: however
  // it turns, the skin ahead of it lies on that round and no slit opens. All of it wears the paint of the hinge line itself, which
  // the painter draws dark: so it shows as a soft dark band, broader as the surface moves, and never as a row of black dots)
  if (walls.nose) {
    const at = [], N = GRADE.plain ? 2 : 4;
    const rows = sts.map((st, r) => { const f = c0(st), h = halfThick(st, f), L = chordOf(st), up0 = uvUp(...up[r][0]); return Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * i / N, p = mix3(st.le, st.te, f - h * Math.sin(t) / L), y = h * Math.cos(t); at.push(up0); return i === 0 ? up[r][0] : i === N ? down[r][0] : [p[0] + nrm[0] * y, p[1] + nrm[1] * y, p[2] + nrm[2] * y]; }); });
    let i = 0; const g = surface(rows, () => at[i++] ?? at[0], fwd); out.push(g);
  }
  if (walls.front) out.push(surface([col(up, 0), col(down, 0)], paint(walls.front), fwd));
  if (walls.back) out.push(surface([col(up, E), col(down, E)], paint(walls.back), neg3(fwd)));
  const nose = r => { const st = sts[r], f = c0(st), h = halfThick(st, f); return [0, 0.5].map(t => { const p = mix3(st.le, st.te, f - h * Math.cos(Math.PI * t / 2) / chordOf(st)), y = h * Math.sin(Math.PI * t / 2); return [[p[0] + nrm[0] * y, p[1] + nrm[1] * y, p[2] + nrm[2] * y], [p[0] - nrm[0] * y, p[1] - nrm[1] * y, p[2] - nrm[2] * y]]; }); };
  const end = r => { if (!walls.nose) return [up[r], down[r]]; const q = nose(r); return [[...q.map(v => v[0]), ...up[r]], [...q.map(v => v[1]), ...down[r]]]; };
  if (walls.first) out.push(surface(end(0), paint(walls.first), neg3(span)));
  if (walls.last) out.push(surface(end(n), paint(walls.last), span));
  return out;
}

// A whole flying surface. `at(s)` gives the station at a distance along the span, `spans` lists where to cut it,
// `normal` is the way its upper (or outer) face looks. `cut` = { a, b, frac(station) } takes a control surface out
// of the trailing edge between spans a and b, hinged at chord fraction frac. Gives back:
//   fixed   the structure (a list of pieces for the skin)        moving  the control surface, built round its hinge
//   dark    (nothing any more: the nose of the surface closes it)  hinge   { origin, axis } to place and turn `moving`
// Where the hinge line and the two ends lie on the paint sheet is written on `moving` (`userData.gaps`): index.js hands them all
// to the painter (`paint.gaps`), which draws each as one soft dark line. A line in paint is filtered with the paint: a slit
// narrower than a dot of the picture, as this was until round 16, comes out as a row of dashes that crawl.
// Stations that a straight line between their neighbours already gives (to 2 mm) are left out: they would add
// triangles and change nothing. `more` are points along the chord that must stay in line too (a hinge).
function needed(list, more = []) {
  if (list.some(st => st.s === undefined)) return list;
  const pts = st => [st.le, st.te, ...more.map(f => mix3(st.le, st.te, f(st)))], keep = [list[0]];
  const inLine = (a, b, st) => { const t = (st.s - a.s) / (b.s - a.s || 1), P = pts(st), A = pts(a), B = pts(b); return Math.abs(lerp(a.t, b.t, t) - st.t) < 0.002 && P.every((p, i) => { const q = mix3(A[i], B[i], t); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.002; }); };
  for (let i = 0; i < list.length - 1;) { let j = i + 1; while (j < list.length - 1 && list.slice(i + 1, j + 1).every(st => inLine(list[i], list[j + 1], st))) j++; keep.push(list[j]); i = j; }
  return keep;
}
// The stations of a wing as it is really built: straight between its `spans`. For whatever lies on a wing with a curved edge (a root's fillet): on the true curve its rim
// stood off the built wing, and there was a slit of sky, or a hole, along the front of the root (bx27, round 20).
export const meshed = (at, spans) => { const M = spans.map(at); return s => { let i = 0; while (i < M.length - 2 && s > spans[i + 1]) i++; const a = M[i], b = M[i + 1], t = (s - spans[i]) / (spans[i + 1] - spans[i]); return { le: mix3(a.le, b.le, t), te: mix3(a.te, b.te, t), t: lerp(a.t, b.t, t), s }; }; };
export function flyingSurface({ at, spans, cut = null, normal, uvUp, uvDown, K = 14, far = false, rootWall = false, wicks = 0, gap = GAP, wick = 0.18 }) {      // (gap, wick: the slot round the control surface and a wick's length, for an aircraft half as big)
  const zero = () => 0, one = () => 1;
  // static wicks: short thin rods off the trailing edge, on the outer half (of the control surface, if one is cut)
  const rods = (s0, s1) => Array.from({ length: far ? 0 : wicks }, (_, i) => {
    const st = at(lerp(s0, s1, 0.5 + 0.45 * (wicks > 1 ? i / (wicks - 1) : 1))), d = dir3(st.le, st.te), g = new THREE.ConeGeometry(0.008, wick, 3), k = wick * 0.42;
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d))); g.translate(st.te[0] + d[0] * k, st.te[1] + d[1] * k, st.te[2] + d[2] * k);
    return flat(g);
  });
  if (!cut || far) return { fixed: [...foil(needed(spans.map(at)), normal, uvUp, uvDown, zero, one, K, { first: rootWall, last: true }), ...rods(spans[0], spans[spans.length - 1])] };
  const { a, b, frac } = cut, third = [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b];
  // (a wing man's reach two centimetres into one another: the thinning moves their ends, and a slit of sky ran across his wing beside every flap: round 18)
  const over = GRADE.plain ? 0.02 : LAP * 0.75, A = needed([...spans.filter(s => s < a - 0.01), a + over].map(at)), B = needed(third.map(at), [frac]), C = needed([b - over, ...spans.filter(s => s > b + 0.01)].map(at)), last = B.length - 1;
  const least = Math.min(...B.map(frac)) - 0.02, cols = Array.from({ length: K + 1 }, (_, k) => 0.5 - 0.5 * Math.cos(Math.PI * k / K)).filter(c => c < least);
  const fixed = [
    ...foil(A, normal, uvUp, uvDown, zero, one, K, { first: rootWall, last: true }),          // (the walls beside it wear the paint of its end lines, dark there and skin ahead of the hinge: black, they showed as flecks wherever two pieces are cut at different places)
    ...foil(B, normal, uvUp, uvDown, zero, st => frac(st) + 0.003 / chordOf(st), K, { back: 'dark', cols }),          // (3 mm over the front of the moving piece: no crack where the two edges are cut at different places)
    ...foil(C, normal, uvUp, uvDown, zero, one, K, { first: true, last: true }),
  ];
  const M = needed([a - LAP, third[1], third[2], b + LAP].map(at), [frac]);
  const moving = merge([...foil(M, normal, uvUp, uvDown, frac, one, 6, { nose: true, first: true, last: true }), ...rods(a, b)]);
  const h0 = mix3(B[0].le, B[0].te, frac(B[0])), h1 = mix3(B[last].le, B[last].te, frac(B[last]));
  moving.translate(-h0[0], -h0[1], -h0[2]);
  if (!GRADE.plain) moving.userData.gaps = [[1, uvUp], [-1, uvDown]].flatMap(([side, uv]) => {
    const on = (st, c) => { const p = mix3(st.le, st.te, c), h = side * halfThick(st, c); return uv(p[0] + normal[0] * h, p[1] + normal[1] * h, p[2] + normal[2] * h); }, end = st => [frac(st), 1].map(c => on(st, c));
    return [{ uv: B.map(st => on(st, frac(st))), w: gap, kind: 'hinge' }, { uv: end(B[0]), w: gap, kind: 'end' }, { uv: end(B[last]), w: gap, kind: 'end' }];
  });
  const axis = new THREE.Vector3(h1[0] - h0[0], h1[1] - h0[1], h1[2] - h0[2]).normalize();
  return { fixed, moving, dark: [], hinge: { origin: new THREE.Vector3(h0[0], h0[1], h0[2]), axis } };
}

// How thick a pod is at z: a smooth curve through its stations that never overshoots them (a boom's outline is round,
// not a chain of cones). pod, podBody and podJoin all go by it.
const slopes = new WeakMap();
function profile(st) {
  let m = slopes.get(st);
  if (!m) {
    const n = st.length - 1, d = st.slice(1).map((b, i) => (b[1] - st[i][1]) / (b[0] - st[i][0] || 1e-6));
    m = st.map((_, i) => (i === 0 ? d[0] * 1.4 : i === n ? d[n - 1] * 1.4 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))); slopes.set(st, m);
  }
  return z => {
    let i = 0; while (i < st.length - 2 && z > st[i + 1][0]) i++;
    const [z0, a] = st[i], [z1, b] = st[i + 1], h = z1 - z0 || 1e-6, t = clamp((z - z0) / h, 0, 1), u = 1 - t;
    return a * u * u * (1 + 2 * t) + m[i] * h * t * u * u + b * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}
// A closed streamlined body lying along Z: `stations` are [z, scale] pairs (scale near 0 closes an end).
export function pod({ x, y, rx, ry, stations, n = 12, phase = 0, uvTop, uvBottom }) {
  const rows = [], k0 = profile(stations), list = [], far = n < 8 || GRADE.plain; n = finer(n, 8, 1.75);
  // (a station between two others only where the curve leaves the straight line by more than a millimetre)
  stations.forEach(([z, k], i) => { list.push([z, k]); const e = stations[i + 1]; if (far || !e) return; const off = Math.abs(k0((z + e[0]) / 2) - (k + e[1]) / 2) * Math.max(rx, ry); for (const t of off > 0.012 ? [0.2, 0.45, 0.72] : off > 0.002 ? [0.5] : []) { const q = lerp(z, e[0], t); list.push([q, k0(q)]); } });
  for (const [z, k] of list) {
    const row = [];
    for (let c = 0; c <= n; c++) { const a = 2 * Math.PI * c / n + phase; row.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, z]); }
    rows.push(row);
  }
  const mid = stations[Math.floor(stations.length / 2)][0];
  return surface(rows, (px, py, pz) => (py > y ? uvTop(px, pz) : uvBottom(px, pz)), null, [x, y, mid]);
}

// An air intake: a squared-off ring (centre, half-sizes, how square, how much it leans) drawn at stations
// [z, grow, slant]. `outer` runs from the back of the cowl forward, round the lip and a little way inside (painted
// skin; the first `probe` rows are the outside). `duct` carries on inside in the dark and should end with a tiny
// ring to close it (its last two are round: the engine's face, src/aircraft/duct-look.js). `belly(z, x)` keeps the duct's roof just under the body's own skin. `join` ({ body, inner, r })
// adds the soft join between cowl and body: see cowlJoin.
export function intake({ sign = 1, centre, half, square = 0.35, lean = 0.05, rakeFrom, rake = [0.8, 0.5], outer, duct, belly = null, uv, n = 24, probe = 4, join = null, over = null }) {
  n = finer(n, 20, 1.6);
  const ring = ([z, grow, slant], roof, round = false) => {
    const row = [], fan = Math.min(half[0], half[1]);
    for (let c = 0; c <= n; c++) {
      const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), square), ey = Math.sign(sa) * Math.pow(Math.abs(sa), square);
      const x = centre[0] + (round ? ca * fan : ex * half[0]) * grow + ey * lean;
      let y = centre[1] + (round ? sa * fan : ey * half[1]) * grow;
      const zz = z + slant * ((x - rakeFrom[0]) * rake[0] + (rakeFrom[1] - y) * rake[1]);
      if (roof && belly) y = Math.min(y, belly(zz, x) - 0.015);
      if (roof && over && zz > over[0]) y = Math.max(y, over[1]);          // (`over` [z, y]: from z on the duct's floor rises over a wheel well)
      row.push([sign * x, y, zz]);
    }
    return row;
  };
  const zm = (outer[0][0] + outer[outer.length - 1][0]) / 2, zd = (duct[0][0] + duct[duct.length - 1][0]) / 2;
  const cowl = surface(outer.map(k => ring(k, false)), (x, y, z) => uv(x, z), null, [sign * centre[0], centre[1], zm], false, probe);
  return {
    skin: join ? merge([cowl, ...cowlJoin({ sign, centre, half, square, lean, rakeFrom, rake, outer, uv: (x, y, z) => uv(x, z), ...join })]) : cowl,
    inside: surface(duct.map((k, i) => ring(k, true, duct.length > 3 && i > duct.length - 3)), ductUV(duct.map(k => k[0])), null, [sign * centre[0], centre[1] - half[1] * 0.45, zd], true),
  };
}

// A leading edge that curves forward into the body instead of meeting it at a corner (round 10). `rooted` gives the
// wing's stations again with the root drawn forward: `ahead` metres at the span x0 (inside the body), nothing at x1. Hand
// it to `fillet` in place of the wing's own; `rootBlade` is the front of it, a skin that lies over the wing's own nose and
// sinks into the wing behind (the same section stretched forward is thicker ahead and thinner aft). A list of pieces.
export const rooted = (at, x0, x1, ahead) => x => {
  const st = at(x); if (x >= x1) return st;
  const k = ahead * ((x1 - Math.max(x, x0 - 0.3)) / (x1 - x0)) ** 2.2; return { ...st, le: [st.le[0], st.le[1], st.le[2] - k] };
};
export function rootBlade({ at, x0, x1, ahead = 1, uvUp, uvDown }) {
  const far = rooted(at, x0, x1, ahead);
  return foil([x0, lerp(x0, x1, 0.3), lerp(x0, x1, 0.6), x1].map(far), [0, 1, 0], uvUp, uvDown, () => 0, () => 0.42, 6);
}

// And round a pod that lies against the body (a boom that carries a tailplane): it takes what `pod` was given.
export function podJoin({ x, y, rx, ry, stations, body, inner, r = 0.12, out = r, uv, M = 3 }) {
  const rows = stations.filter(k => k[1] > 0.2), n = rows.length - 1, thick = profile(stations);
  return [1, -1].flatMap(turn => fillet({
    body, normal: [0, 1, 0], from: 0, limit: 2.8, faces: [1], r, out, M, uvUp: uv, uvDown: uv, own: rows.map((_, i) => i / n), lead: 0.25, trail: 0.12,
    away: J => unit3([J[0] - x, J[1] - y, 0]),
    skinAt: (s, c) => { const i = Math.min(n - 1, Math.floor(c * n)), z = lerp(rows[i][0], rows[i + 1][0], c * n - i), k = thick(z), a = inner * DEG + turn * s; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, z]; },
  }));
}

// The soft join in the corner where a fin stands on a wing's tip (round 11): a hollow curve from the wing's skin, `out`
// metres in from the fin, to the fin's inner face `up` metres from the wing, above the wing and below it. It grows from
// nothing at the leading edge and runs out at the trailing one. `fin` and `wing` are the two surfaces' own stations, `x`
// the wing's span where they meet, `finNormal` the way the fin's outer face looks. A list of pieces for the skin.
export function tipJoin({ sign = 1, fin, finNormal: n, wing, x, out = 0.16, up = 0.16, down = up, uvUp, uvDown, N = 14, M = 5 }) {
  const w0 = wing(x), f0 = fin(0), za = Math.max(w0.le[2], f0.le[2]) + 0.01, zb = Math.min(w0.te[2], f0.te[2]) - 0.02, pieces = [];
  const onWing = (q, z, face) => { const st = wing(q), c = clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1); return [sign * q, lerp(st.le[1], st.te[1], c) + face * halfThick(st, c), z]; };
  const onFin = (sv, z) => { const st = fin(sv), c = clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1), p = mix3(st.le, st.te, c), h = halfThick(st, c); return [p[0] - n[0] * h, p[1] - n[1] * h, z]; };
  for (const face of [1, -1]) {
    const tall = face > 0 ? up : down, rows = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, z = lerp(za, zb, t), g = Math.min(1, Math.sqrt(t / 0.3), Math.sqrt((1 - t) / 0.22)), hw = Math.abs(onWing(x, z, face)[1] - f0.le[1]);
      const A = onWing(x - 0.02 - out * g, z, face), B = onFin(face * (hw + 0.012 + tall * g), z), root = onFin(face * hw, z), C = onWing(Math.abs(root[0]), z, face), row = [];
      for (let k = 0; k <= M; k++) { const u = k / M, v = 1 - u; row.push([0, 1].map(q => A[q] * v * v + 2 * C[q] * u * v + B[q] * u * u).concat(z)); }
      rows.push(row);
    }
    pieces.push(surface(rows, face > 0 ? uvUp : uvDown, [-sign * 0.6, face, 0]));
  }
  return pieces;
}

// What stands between an intake and the body it is mounted on (round 10): the slow air that has rubbed along the skin
// must not go down the duct, so the mouth begins at a thin plate a hand's width off the skin, with a dark slot behind
// it. Works out for itself how much of the body's section lies inside the mouth. The first arguments are intake()'s
// own; `lip` is the mouth's z, `gap` the slot's width, `ahead` how far the plate reaches out of the mouth, `deep` how
// far in the skin behind it is dark. Gives { skin, dark }: lists of pieces.
export function splitter({ sign = 1, centre, half, rakeFrom, rake = [0.8, 0.5], body, lip, uv, gap = 0.07, ahead = 0.2, back = 0.4, deep = 0.7, n = 6 }) {
  const lipAt = p => lip + (Math.abs(p[0]) - rakeFrom[0]) * (centre[0] === 0 ? 0 : rake[0]) + (rakeFrom[1] - p[1]) * rake[1];
  // (worked out on the right-hand side and mirrored: on the left the angles would break at the body's edge)
  const angles = [];
  for (let i = -180; i <= 180; i++) {
    const a = i * DEG, q = sectionPoint(body, lip, a), m = bodyNormal(body, lip, a), p = [q[0] + m[0] * gap, q[1] + m[1] * gap];      // (where the plate will be, not the skin: it must not come out through the cowl)
    if (Math.abs(p[0] - centre[0]) < half[0] * 0.95 && Math.abs(p[1] - centre[1]) < half[1] * 0.95) angles.push(a);
  }
  if (angles.length < 4) return { skin: [], dark: [] };
  const a0 = angles[0], a1 = angles[angles.length - 1], over = Math.abs(Math.sin((a0 + a1) / 2)) > 0.5, grid = (zs, off, wide = [1, 1, 1], round = 0) => zs.map((d, r) => Array.from({ length: n + 1 }, (_, k) => {
    let a = lerp(a0, a1, 0.5 + (k / n - 0.5) * wide[r]); const dz = d + (r ? 0 : round * ([1, 0.18][Math.min(k, n - k)] ?? 0));          // (`round`: its two front corners, metres)
    // (above or below the body, keep to the same distance from the middle line as the body widens: the mouth does)
    if (over) { const x = body.fus(lip).w * Math.cos(a), w = body.fus(lipAt(sectionPoint(body, lip, a)) + dz).w; a = Math.sign(a) * Math.acos(clamp(x / w, -1, 1)); }
    const z = lipAt(sectionPoint(body, lip, a)) + dz, p = sectionPoint(body, z, a), m = bodyNormal(body, z, a);
    return [sign * (p[0] + m[0] * off), p[1] + m[1] * off, p[2] + m[2] * off];
  }));
  const face = bodyNormal(body, lip, (a0 + a1) / 2); face[0] *= sign;
  const zs = [-ahead, 0, back], corner = GRADE.plain ? 0 : Math.min(0.08, ahead * 0.5), outer = grid(zs, gap + 0.012, undefined, corner), inner = grid(zs, gap - 0.008, undefined, corner), paint = (x, y, z) => uv(x, z), top = surface(outer, paint, face);
  return {
    skin: [top, surface(inner, DARK_UV, neg3(face)), litAs(surface([inner[0], outer[0]], paint, [0, 0, -1]), top)],          // (its edge, two centimetres of it, lit as the plate: with the sky's light on it, it was a white hair across the belly: round 19)
    dark: [surface(grid([-ahead * 0.25, back, deep], 0.008, [0.84, 0.76, 0.55]), DARK_UV, face)],
  };
}

// A jet pipe at (x, y): the outer ring begins at `start` with radius r0 and the petals close in to r1 at `exit`.
// Looking in from behind (round 9): flat inner petals lead from the lip in to a throat, then the dark pipe opens out
// again past two burnt rings to the flame holder (two rings on eight spokes, standing in front of the back wall that
// glows) and the turbine's cone. `pipeEnd` is where that wall is. `tail`: where the body's
// skin stops (the ring stays well inside it up to there and steps out behind it, so the two never cut through each other
// in a row of teeth).
// `inner: false` leaves the inner petals out (a plain pipe, for eyelids). The game draws the last metre in toward the
// middle at low thrust, inner petals and all (withPetals in src/jet.js), so they open as the afterburner lights.
// Gives { shell: [...] (bare metal; first the ring, then `petals` outer petals), bore, disc, dark: [...] }.
// A petal's light is the cone's own, right out to its turned-down edges (round 17): each edge had a light of its own, a line thinner than a dot of the
// picture that broke up into dashes. The gap itself is in the pipes' paint, which grows soft with distance.
export function rounded(g, rows, x, y) {
  const P = g.attributes.position, N = g.attributes.normal, C = P.count / rows;
  for (let r = 0; r < rows; r++) { const nz = N.getZ(r * C + (C >> 1)), k = Math.sqrt(Math.max(0, 1 - nz * nz)); for (let c = 0; c < C; c++) { const i = r * C + c, dx = P.getX(i) - x, dy = P.getY(i) - y, l = Math.hypot(dx, dy) || 1; N.setXYZ(i, dx / l * k, dy / l * k, nz); } }
  return g;
}
// How far from (x, y) a body's skin is at its end, at an angle: for `nozzle`'s `skin`.
export const edgeOf = (body, z, x, y) => a => {
  const c = Math.cos(a), q = Math.sin(a), w = body.fus(z).w, m = body.cx ?? 0, inside = r => { const px = x + c * r, py = y + q * r; return Math.abs(px - m) < w && py < body.topY(z, px) && py > body.bottomY(z, px); }; let lo = 0, hi = 1.4;
  if (inside(hi)) return hi; for (let i = 0; i < 14; i++) { const r = (lo + hi) / 2; if (inside(r)) lo = r; else hi = r; } return lo;
};
// (a bracket two fingers high is lit as the ring it sits on: its own shaded ends were black specks round every pipe: round 26)
const turnedOut = (g, c, q) => { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, c, q, 0); return g; };
export function nozzle({ x, y, start, exit, r0, r1, pipeEnd, petals = 14, n = 28, tail = null, inner = true, far = false, skin = null }) {
  const C0 = [x, y, (start + exit) / 2], L = exit - start, fine = far || GRADE.plain ? 24 : n < 20 ? 28 : 36; if (!far) n = finer(n, 20, 1.7);
  const arc = (z, rad, a0, a1, m) => { const row = []; for (let c = 0; c <= m; c++) { const a = lerp(a0, a1, c / m); row.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad, z]); } return row; };
  const ring = (z, rad, m = n, turn = 0) => arc(z, rad, turn, turn + 2 * Math.PI, m);
  const along = z => (z - start) / L;
  const uvRing = (px, py, pz, v, u) => [u * 7, along(pz)], uvBore = (px, py, pz, v, u) => [u * 7, v], burnt = (px, py, pz, v, u) => [u * 7, lerp(0.8, 0.97, v)];
  if (far) {
    const disc = new THREE.CircleGeometry(r1, n); disc.translate(x, y, start + 0.3 * L);
    return { shell: [surface([ring(start, r0), ring(exit, r1)], uvRing, null, C0)], bore: surface([ring(exit, r1 - 0.03), ring(start + 0.3 * L, r1)], uvBore, null, C0, true), disc, dark: [] };
  }
  // (round 17: where it leaves the body a sloped collar that begins at the skin's own edge, not a groove: a dark crescent a few centimetres wide between
  // the two was a black dashed line from the chase camera. `skin`: how far out the body's skin is at an angle, `edgeOf`)
  const back = [ring(Math.max(start + 0.26 * L, (tail ?? start) + 0.1), r0 * 1.008), ring(start + 0.46 * L, r0 * 0.982)], rim = a => (skin ? clamp(skin(a) + 0.003, r0 + 0.012, r0 + 0.27) : r0 + 0.04);
  const lip = tail === null ? ring(start, r0) : Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n, r = rim(a); return [x + Math.cos(a) * r, y + Math.sin(a) * r, tail + 0.001]; }), room = tail === null ? 0 : start + 0.46 * L - tail;
  // (round 21: where the skin stands a hand over the pipe the collar comes down to it as a cone, over all the room there is before the petals: in seven centimetres it was a cliff, always in its own shade, a dark hood over the pipe)
  const down = (f, k) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n, r = r0 + 0.002 + (rim(a) - r0) * k; return [x + Math.cos(a) * r, y + Math.sin(a) * r, tail + f * room]; });
  const out = surface(tail === null ? [lip, ...back] : room > 0.16 ? [lip, down(0.3, 0.62), down(0.7, 0.05), back[1]] : [lip, ring(tail + 0.07, r0 + 0.003), ...back], uvRing, null, C0);
  // (its rear edge is folded down to the seal under the petals: between their feet one saw through to the sky, a white or a black fleck at every gap)
  const fold = surface([[0.46, 0], [0.478, 0.036]].map(([f, d]) => ring(start + f * L, r0 * 0.982 - d)), uvRing, null, C0);
  { const N = fold.attributes.normal; for (let i = 0; i < N.count; i++) { const a = 2 * Math.PI * (i % (n + 1)) / n; N.setXYZ(i, Math.cos(a), Math.sin(a), 0); } }          // (lit as the ring it hangs from)
  const shell = [tail === null ? merge([out, fold]) : merge([out, fold, surface([ring(start, r0 - 0.12), ring(tail - 0.004, r0 - 0.045), lip], uvRing, null, C0)])];
  const zs = [0.447, 0.645, 0.83, 1].map(f => start + f * L), rs = [0, 0.24, 0.58, 1].map(e => lerp(r0 * 0.982, r1, e)), slit = -0.004, links = [];
  for (let i = 0; i < petals; i++) {      // each petal is its own plate and laps a hair over the next (a slit between them was a row of dots: the line there is paint); every other one ends a finger short (three centimetres were black beads round the rim: round 18)
    const a0 = 2 * Math.PI * i / petals + slit, a1 = 2 * Math.PI * (i + 1) / petals - slit, lift = (i % 2) * 0.012;
    const plate = (z, r) => { if (GRADE.plain) return arc(z, r + lift, a0, a1, 2); const row = arc(z, r + lift, a0, a1, 4), foot = arc(z, r + lift - 0.02, a0, a1, 1); return [foot[0], ...row, foot[1]]; };      // (its two edges are turned down)
    shell.push(rounded(surface(zs.map((z, j) => plate(z - (j === 3 ? (i % 2) * 0.01 : 0), rs[j])), (px, py, pz, v, u) => [(i + (GRADE.plain ? u : 0.02 + 0.96 * clamp((u * 6 - 1) / 4, 0, 1))) * 0.5, along(pz)], null, C0), zs.length, x, y));      // (half the picture's width a petal, however many there are: until round 26 the painted edges of twelve fell anywhere on them, and of fourteen on the part that is turned down out of sight)
    // its hinge: a bracket across the joint, and the link that pulls it, lying forward along the ring
    if (GRADE.plain) continue;
    const am = (a0 + a1) / 2, on = (z, r) => [x + Math.cos(am) * r, y + Math.sin(am) * r, z], wide = r0 * Math.PI / petals;
    const block = (za, ra, zb, rb, w, tall) => turnedOut(surface([za, za + 0.008, zb - 0.008, zb].map((z, k) => { const r = lerp(ra, rb, (z - za) / (zb - za)), t = k === 0 || k === 3 ? -0.012 : tall, c = Math.cos(am), q = Math.sin(am), at = (o, h) => { const p = on(z, r + h); return [p[0] - q * o, p[1] + c * o, z]; }; return [at(-w, -0.012), at(-w * 0.8, t), at(w * 0.8, t), at(w, -0.012)]; }), (px, py, pz) => [(i + 0.5) * 0.5, along(pz)], [Math.cos(am), Math.sin(am), 0]), Math.cos(am), Math.sin(am));
    links.push(block(zs[0] - 0.05, r0 * 0.985, zs[0] + 0.07, rs[0] + lift, wide * 0.34, 0.016));
    if (i % 2 === 0) links.push(block(start + 0.27 * L, r0 * 1.004, zs[0] - 0.045, r0 * 0.985, wide * 0.13, 0.022));
  }
  const lipZ = exit - 0.035, lipR = r1 - 0.045;
  shell.push(surface([ring(zs[0] - 0.05 * L, rs[0] - 0.03), ring(zs[1], rs[1] - 0.02), ring(lipZ, r1 - 0.012)], uvRing, null, C0));       // the seal under the petals
  shell.push(surface([ring(lipZ, r1 - 0.01), ring(lipZ, lipR - (inner ? 0.018 : 0))], burnt, [0, 0, 1]));                                                      // the lip
  const deep = exit - pipeEnd, throat = inner ? { z: exit - Math.min(0.5 * L, 0.4 * deep), r: r1 * 0.84 } : { z: lipZ, r: lipR }, duct = r1 * 1.05;
  if (inner) {      // flat plates, and between them the seals they slide on, a finger's width further out
    for (const [m, turn, out, wide] of [[petals, 0, 0, 0.78], [petals, 0.5, 0.014, 0.5]]) for (let i = 0; i < m; i++) {
      const c = 2 * Math.PI * (i + turn) / m, h = Math.PI / m * wide, row = (z, r) => { const e = arc(z, r / Math.cos(h) + out, c - h, c + h, 1), q = arc(z, r + out - (out ? 0 : 0.007), c - h * 0.16, c + h * 0.16, 1), f = arc(z, r + out, c - h * 0.3, c + h * 0.3, 1); return out || GRADE.plain ? e : [e[0], f[0], q[0], q[1], f[1], e[1]]; };
      shell.push(surface([row(lipZ - 0.004, lipR - 0.012), row(lerp(lipZ, throat.z, 0.5), lerp(lipR, throat.r, 0.62) - 0.008), row(throat.z, throat.r - 0.01)], (px, py, pz, v, u) => [(i + 0.12 + u * 0.76) / 8, lerp(0.99, 0.7, v)], null, C0, true));
    }
  }
  // the throat: where the plates end there is one clean edge of as many sides as there are plates and seals (round 15; their ends made
  // a torn line round the dark of every pipe)
  if (inner && !GRADE.plain && fine > 28) { const m = petals * 2, t = Math.PI / m, z = throat.z + 0.014, r = throat.r - 0.024; shell.push(surface([ring(z, r, m, t), ring(z + 0.006, throat.r + 0.012, m, t)], (px, py, pz, v, u) => [u * 7, lerp(0.70, 0.76, v)], [0, 0, 1])); }
  // two burnt rings standing off the pipe's wall, one behind the other
  const wallAt = f => [lerp(throat.z, pipeEnd, f), duct];
  for (const f of [0.34, 0.62]) { const [z, r] = wallAt(f); const g = surface([ring(z, r - 0.004, fine), ring(z, r * 0.9, fine)], burnt, [0, 0, 1]), N = g.attributes.normal, P = g.attributes.position; for (let i = 0; i < N.count; i++) { const dx = x - P.getX(i), dy = y - P.getY(i), l = Math.hypot(dx, dy) || 1; N.setXYZ(i, dx / l * 0.25, dy / l * 0.25, 0.968); } shell.push(g); }      // (round 26: they lean a little inward, by which the pipes' shader knows them for something inside: lit as its outside they were three white hoops)
  const bore = surface([...(inner ? [] : [ring(lipZ, lipR, fine)]), ring(throat.z, throat.r, fine), ring(lerp(throat.z, pipeEnd, 0.16), duct, fine), ring(lerp(throat.z, pipeEnd, 0.62), duct, fine), ring(pipeEnd, duct * 0.98, fine)], uvBore, null, C0, true);
  const disc = new THREE.CircleGeometry(duct * 0.98, fine); disc.translate(x, y, pipeEnd + 0.01);
  const cone = new THREE.ConeGeometry(r1 * 0.26, r1 * 0.8, 20); cone.rotateX(Math.PI / 2); cone.translate(x, y, pipeEnd + r1 * 0.42);
  // the flame holder: flat gutters facing aft
  const zh = pipeEnd + Math.min(0.24, 0.2 * deep), hold = (r, w) => surface([ring(zh, r + w, 32), ring(zh + 0.02, r, 32), ring(zh, r - w, 32)], SOOT_UV, [0, 0, 1]), spokes = [];
  for (let i = 0; i < 8; i++) { const c = 2 * Math.PI * (i + 0.5) / 8, w = 0.014, at = (r, k) => [x + Math.cos(c) * r - Math.sin(c) * w * k, y + Math.sin(c) * r + Math.cos(c) * w * k, zh + 0.006]; spokes.push(surface([[at(r1 * 0.24, -1), at(r1 * 0.24, 1)], [at(duct * 0.98, -1), at(duct * 0.98, 1)]], SOOT_UV, [0, 0, 1])); }
  shell.push(...links);
  return { shell, bore, disc, dark: [flat(cone, 5, 0.5), hold(r1 * 0.72, 0.024), hold(r1 * 0.42, 0.02), ...spokes] };
}

// The smooth curve of degree n that lies closest to f between a and b (least squares on 40 points).
function fitted(f, a, b, n) {
  const N = n + 1, M = Array.from({ length: N }, () => new Float64Array(N + 1)), basis = t => { const r = [1, t]; for (let k = 2; k < N; k++) r.push(2 * t * r[k - 1] - r[k - 2]); return r; };
  for (let i = 0; i <= 40; i++) { const t = -Math.cos(Math.PI * i / 40), r = basis(t), y = f((a + b) / 2 + t * (b - a) / 2); for (let j = 0; j < N; j++) { for (let k = 0; k < N; k++) M[j][k] += r[j] * r[k]; M[j][N] += r[j] * y; } }
  for (let i = 0; i < N; i++) { let p = i; for (let j = i + 1; j < N; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < N; j++) if (j !== i) { const q = M[j][i] / M[i][i]; for (let k = i; k <= N; k++) M[j][k] -= q * M[i][k]; } }
  const c = M.map((r, i) => r[N] / r[i]);
  return z => { const r = basis(clamp((2 * z - a - b) / (b - a), -1, 1)); let y = 0; for (let k = 0; k < N; k++) y += c[k] * r[k]; return y; };
}

// The canopy's shape: one taut surface, worked out from its measurements and nothing else (round 9).
//   topY            the body's upper skin, topY(z, x)
//   z0, z1          where the windscreen leaves the nose, and where the fairing behind the glass has become the body
//   crown [z, y]    the highest point: just behind the pilot's head
//   wide  [z, w]    the widest place along the sill, and its half-width
//   end   [z, y, w] where the glass stops: how high its crown is there, and its half-width
//   lean            how far the sides lean in where they meet the sill, in degrees round the section (20: upright
//                   sides, a bubble; 40: a low flush glass)
//   bend            how evenly the windscreen bends from the nose to the crown: 1 evenly, 0 nearly straight and
//                   raked at first with the bend further back
//   blunt           the windscreen's foot seen from above: 1 round as an ellipse, 0 slimmer
//   tail            half-width of the fairing where it melts into the body
// Along its length the crown and the sill each bend one way only, from the nose to the end of the glass, and the
// bend changes slowly; every section is part of one ellipse whose middle lies below the sill. So the reflections
// slide over it without a wobble. tools/canopytest.node.mjs proves it for all nine.
// Gives at(z) (half-width, foot, crown), point(z, a) (a: 0 at the left sill, over the top, PI at the right),
// normal(z, a) (from the curve, not from triangles), over(x, z) (the glass's height), and well() for the painter.
export function hood({ topY, z0, z1, crown, wide, end, lean = 24, bend = 0.5, blunt = 0.6, tail = 0.3, sink = 0.02 }) {
  const [zp, yp] = crown, [zw, wMax] = wide, [zE, yE, wE] = end, y0 = topY(z0, 0), TH = lean * DEG, S0 = Math.sin(TH), C0 = Math.cos(TH);
  // from the nose to the crown: the slope falls from the rake at the foot to nothing at the top
  const Lp = zp - z0, q = bend / 2 + (1 - bend) / 3, rake = (yp - y0) / (Lp * (1 - q)), kp = rake * (2 - bend) / Lp;
  // from the top on back: the bend carries on as it was and eases (never to nothing), so that the drop comes out right
  const ease = (drop, L, k) => {
    const even = 2 * drop / (L * L), of = l => { const A = l * L - l * l * (1 - Math.exp(-L / l)); return (drop - k * A) / (L * L / 2 - A); };
    let lo = 0.02, hi = 4 * L;                    // the slowest easing that still leaves the end some bend
    if (k <= even) return { l: hi, k2: of(hi) };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (of(m) >= 0.3 * even) lo = m; else hi = m; }
    return { l: lo, k2: of(lo) };
  };
  const fall = (d, k, e) => e.k2 * d * d / 2 + (k - e.k2) * (e.l * d - e.l * e.l * (1 - Math.exp(-d / e.l)));
  const Lw = zw - z0, kw = wMax * ((1 - blunt) * 1.5 + blunt) / (Lw * Lw), eT = ease(yp - yE, zE - zp, kp), eW = ease(wMax - wE, zE - zw, kw);
  const crownY = z => { if (z >= zp) return yp - fall(z - zp, kp, eT); const t = (z - z0) / Lp; return y0 + rake * Lp * t * (1 - bend * t / 2 - (1 - bend) * t * t / 3); };
  const halfW = z => { if (z >= zw) return wMax - fall(z - zw, kw, eW); const t = clamp((z - z0) / Lw, 0, 1); return wMax * Math.sqrt((1 - blunt) * (3 * t - t * t * t) / 2 + blunt * (2 * t - t * t)); };
  // The foot follows the body, but not its every ripple: the body is a chain of short curves, and glass that took each
  // joint of them would show it in its reflections. So the foot is one smooth curve (degree 5) laid through the body's
  // own line; the few millimetres between them are under the sill rail.
  const foot = fitted(z => topY(z, halfW(z)) - sink, z0, zE, 5);
  // behind the glass: what stands above the body dies away to nothing, starting at the slope the glass left off with
  const h = 1e-3, up = crownY(zE) - topY(zE, 0), dUp = ((crownY(zE) - topY(zE, 0)) - (crownY(zE - h) - topY(zE - h, 0))) / h, dW = (halfW(zE) - halfW(zE - h)) / h;
  if (dUp < 0) z1 = Math.min(z1, zE - 2.7 * up / dUp);         // (any further back and it would dip into the body on the way)
  const L1 = z1 - zE, gap = z => foot(z) - (topY(z, halfW(z)) - sink), gE = gap(zE), dG = (gE - gap(zE - h)) / h;
  const tailOf = (t, y, d, y1) => y1 + (y - y1) * (1 - t) * (1 - t) * (1 + 2 * t) + d * L1 * t * (1 - t) * (1 - t);
  // (a row of points asks for the same station again and again: the last few answers are kept)
  const kept = [{}, {}, {}, {}]; let next = 0;
  const at = z => {
    for (let i = 0; i < 4; i++) if (kept[i].z === z) return kept[i].c;
    const c = station(z), k = kept[next]; k.z = z; k.c = c; next = (next + 1) % 4;
    return c;
  };
  const station = z => {
    const zz = clamp(z, z0, z1), t = clamp((zz - zE) / L1, 0, 1), body = t ? topY(zz, 0) : 0;
    const w = Math.max(1e-4, t ? tailOf(t, halfW(zE), dW, tail) : halfW(zz)), top = t ? body + tailOf(t, up, dUp, 0.008) : crownY(zz), k = t * t * (3 - 2 * t);
    const low = t ? topY(zz, w) - lerp(sink, -0.008, k) + tailOf(t, gE, dG, 0) : foot(zz);
    return { w, foot: low, base: low, top, mid: body, k };                      // (`mid`, the body's own height there, only behind the glass)
  };
  const height = (c, x, z) => {                   // the section at a station: an ellipse's upper part, turning into the body's own section behind
    const W = c.w / C0, B = (c.top - c.foot) / (1 - S0), u = Math.min(1, Math.abs(x) / W), y = c.top - B + B * Math.sqrt(1 - u * u);
    if (!c.k) return y;
    const body = topY(z, x);
    return Math.max(body + 0.004 - 0.3 * (1 - c.k) ** 3, lerp(y, body + (c.top - c.mid) * (1 - (x / c.w) ** 2) + 0.008 * (x / c.w) ** 2, c.k));
  };
  const point = (z, a) => {
    const c = at(z), W = c.w / C0, B = Math.max(1e-6, (c.top - c.foot) / (1 - S0));
    // half way between equal steps round the ellipse and equal turns of its normal: as round an outline as the points allow
    const e1 = TH + (Math.PI - 2 * TH) * a / Math.PI, n0 = Math.atan2(W * S0, B * C0), n = n0 + (Math.PI - 2 * n0) * a / Math.PI, e = (e1 + Math.atan2(B * Math.sin(n), W * Math.cos(n))) / 2;
    const x = -W * Math.cos(e);
    return [x, c.k ? height(c, x, z) : c.top - B + B * Math.sin(e), z];
  };
  const normal = (z, a, p0 = null) => {
    // on the glass itself the section is a plain ellipse, so its slope across is known and only the slope along is
    // measured; near the tip of the windscreen's foot, and on the fairing, both are measured
    if (z > z0 + 0.06 && z < zE - 1e-3) {
      const d = 2e-4, c = at(z), [x] = p0 ?? point(z, a), W = c.w / C0, B = (c.top - c.foot) / (1 - S0), u = x / W;
      const nx = B / W * u / Math.sqrt(1 - u * u), nz = -(height(at(z + d), x, z + d) - height(at(z - d), x, z - d)) / (2 * d), l = Math.sqrt(nx * nx + 1 + nz * nz);
      return [nx / l, 1 / l, nz / l];
    }
    const d = 2e-4, za = clamp(z, z0 + 1e-3, z1), zl = Math.max(z0 + 1e-3 - d, za - d), zh = Math.min(z1, za + d), aa = clamp(a, d, Math.PI - d);
    const p = point(zl, aa), r = point(zh, aa), s = point(za, aa - d), t = point(za, aa + d);
    const u = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], v = [t[0] - s[0], t[1] - s[1], t[2] - s[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  };
  const well = (zA, zB, inset = 0.055, n = 6) => {
    const R = [], L = [];
    for (let i = 0; i <= n; i++) { const z = lerp(zA, zB, i / n), x = Math.max(0.05, at(z).w - inset); R.push([x, z]); L.unshift([-x, z]); }
    return [...R, ...L];
  };
  return { at, point, normal, over: (x, z) => height(at(z), x, z), well, topY, z0, z1, zE, zPeak: zp, rake };
}

// A grid of [z, a] on a hood, as a surface whose normals are the curve's own (`lift`: how far off it, in the
// section's plane, so that a hoop's points stay at one station).
function onHood(H, grid, uvFn, lift = 0) {
  const nrm = [], rows = grid.map(row => row.map(([z, a, l = lift]) => {
    const p = H.point(z, a), n = H.normal(z, a, p), m = Math.hypot(n[0], n[1]) || 1;
    nrm.push(n); return l ? [p[0] + n[0] / m * l, p[1] + n[1] / m * l, z] : p;
  }));
  const g = surface(rows, uvFn, [0, 1, 0]), N = g.attributes.normal;
  nrm.forEach((n, i) => N.setXYZ(i, n[0], n[1], n[2]));
  return g;
}

// The canopy itself, from a hood(): the glass from z0 to the hood's `end`, the painted fairing from there back to z1,
// a sill rail in the body's paint all round the foot, and the dark frame lying on the glass: the seal line inside the
// rail, the windscreen's bow at `bowZ`, one more hoop at each of `hoops`,
// `struts` down the windscreen, and the hoop the glass ends under. `slant` is
// how many metres the crown of that last edge lies ahead of its feet; `bow` and `hoop` are half their widths. The
// painter puts a dark surround round the cockpit: the fairing takes its paint from `paintFrom` on back, and the rail
// from `paintOut` metres outside the foot.
// A step of a centimetre at the edge of a sheet, lit as the sheet beside it (round 17): with a light of its own it was a line thinner than a dot, dashed, round
// the foot of every canopy. `step` has two rows, the second of them the sheet's first.
export const litAs = (step, sheet) => { const N = step.attributes.normal, M = sheet.attributes.normal, C = N.count / 2; for (let i = 0; i < N.count; i++) N.setXYZ(i, M.getX(i % C), M.getY(i % C), M.getZ(i % C)); return step; };
export function canopy({ hood: H, bowZ, hoops = [], struts = [], bow = 0.04, hoop = 0.035, slant = 0, rows = 20, cols = 21, back = 8, rail = 0.055, railN = 18, turns = 20, paintFrom = null, paintOut = 0.11, uvSkin, far = false }) {
  if (!far && !GRADE.plain) { rows = finer(rows, 10, 1.4); cols = 2 * Math.round((cols - 1) * 0.75) + 1; back = finer(back, 6, 1.4); railN = finer(railN, 10, 1.25); turns = finer(turns, 10, 1.25); }
  const { z0, z1, zE } = H, glassUV = (x, y, z, v, u) => [u, (z - z0) / (z1 - z0)];
  const bubble = (za, zb, R) => Array.from({ length: R + 1 }, (_, r) => Array.from({ length: cols }, (_, c) => [lerp(za, zb, (r / R) ** (za === z0 ? 1.6 : 1)), Math.PI * c / (cols - 1)]));
  if (far) return { glass: surface(bubble(z0, z1, rows).map(r => r.map(p => H.point(...p))), glassUV, [0, 1, 0]), fairing: null, frame: null };
  // stations an equal way apart along the foot, which runs across the nose at first: the windscreen's foot comes out round
  const K = 150, foot = [[0, 0, z0]];
  for (let i = 1, w0 = 0, zl = z0; i <= K; i++) { const z = z0 + (zE - z0) * (i / K) ** 2, w = H.at(z).w; foot.push([foot[i - 1][0] + Math.hypot(w - w0, z - zl), w, z]); w0 = w; zl = z; }
  const along = f => { const s = f * foot[K][0]; let i = 1; while (i < K && foot[i][0] < s) i++; const p = foot[i - 1], n = foot[i], t = clamp((s - p[0]) / (n[0] - p[0]), 0, 1); return f <= 0 ? z0 + 2e-4 : lerp(p[2], n[2], t); };
  // The slanted edge at the back. (The glass itself keeps level stations, which src/aircraft/cockpits.js measures the
  // sill by, and runs on under the fairing's lip.)
  const zs = lerp(zE, Math.max(bowZ, H.zPeak - 0.2), 0.95);
  const edge = (z, a) => { if (!slant || z <= zs) return z; const u = (z - zs) / (zE - zs), c = H.at(z); return z - slant * u * u * clamp((H.point(z, a)[1] - c.foot) / (c.top - c.foot), 0, 1); };      // (a level cut, straight from the side and round from above)
  const ring = Array.from({ length: cols }, (_, c) => Math.PI * c / (cols - 1));
  const glass = onHood(H, Array.from({ length: rows + 1 }, (_, r) => { const z = along(r / rows); return ring.map(a => [z, a]); }), glassUV);
  const fairing = onHood(H, Array.from({ length: back + 1 }, (_, r) => ring.map(a => [lerp(edge(zE, a), z1, (r / back) ** 1.15), a, slant ? 0.008 * (1 - r / back) : 0])),
    (x, y, z, v) => uvSkin(x, lerp(paintFrom ?? zE + (slant ? 0.04 : 0), z1, v ** 1.15)));        // (its paint starts behind the glass: under it the sheet is painted dark)
  // a hoop: a band standing LIFT off the glass, its two edges turned down onto it
  const LIFT = 0.01, over = Array.from({ length: turns + 1 }, (_, c) => Math.PI * c / turns);
  const band = (z, half, lean, up = lean && slant ? 0.015 : LIFT) => onHood(H, [[-half - 0.008, -0.004], [-half, up], [0, up], [half, up], [half + 0.008, -0.004]].map(([d, l]) => over.map(a => [(lean ? edge(z, a) : z) + d, a, l])), DARK_UV);      // (the last one lies on the fairing's lip, 8 mm up: 2 mm over it, the pale lip came through in a row of steps: round 19)
  const frame = [band(bowZ, bow), ...hoops.map(z => band(z, hoop)), band(zE, hoop, true)], paint = [];
  // Struts down an older windscreen from the bow to its foot, each at so many degrees either side of the crown. They
  // come back on their own, for a piece that is not drawn from the seat (`seat`): the cockpit draws `frame` again from
  // within, and the view ahead is to stay clear.
  const extra = [];
  for (const deg of struts) for (const s of [1, -1]) {
    const line = Array.from({ length: 7 }, (_, i) => lerp(bowZ, lerp(z0, bowZ, 0.12), i / 6)), half = z => 0.016 / Math.max(0.12, H.at(z).w);
    extra.push(onHood(H, line.map(z => [-1, 0, 1].map(k => [z, Math.PI / 2 + s * (deg * DEG) + k * half(z), k ? 0.005 : 0.011])), DARK_UV));
  }
  // the sill rail and the seal line: one strip each, from the left end of the sill round the front to the right end
  const strips = [[], [], [], [], []];
  for (let i = -railN; i <= railN; i++) {
    const s = i < 0 ? -1 : 1, f = (Math.abs(i) / railN) ** 1.5, z = along(f), w = i ? H.at(z).w : 0, d = 1e-3, za = Math.max(z0 + 1e-6, z - d), zb = z + d;
    let nx = 0, nz = -1;
    if (i) { const dw = (H.at(zb).w - H.at(za).w) / (zb - za), l = Math.hypot(1, dw); nx = s / l; nz = -dw / l; }
    const X = s * w, on = k => [X - nx * k, z - nz * k], body = g => {      // (`g` metres down over the body's skin from the foot, however steep its side)
      const p = k => { const x = X + nx * k, zz = z + nz * k; return [x, H.topY(zz, x), zz]; }, y0 = H.topY(z, X);
      let a = 0, b = g; for (let j = 0; j < 8; j++) { const m = (a + b) / 2; (Math.hypot(m, p(m)[1] - y0) < g ? a = m : b = m); }
      return p(a);
    };
    // how far in from the foot, seen from above, to have gone `g` metres up the glass
    const inTo = g => { let a = 0, b = g; const y0 = H.over(X * 0.9999, z); for (let j = 0; j < 9; j++) { const m = (a + b) / 2, [x, zz] = on(m); (Math.hypot(m, H.over(x, zz) - y0) < g ? a = m : b = m); } const [x, zz] = on(a); return [x, H.over(x, zz), zz]; };
    const thin = clamp((1 - f) / 0.16, 0, 1), k = thin * (2 - thin);              // (it runs out to nothing where the glass ends)
    const g1 = inTo(lerp(0.02, 0.05, k)), g2 = inTo(lerp(0.036, 0.082, k)), o1 = body(lerp(0.004, rail, k)), o0 = body(lerp(0.006, rail + 0.008, k));
    // off the glass: outward and up
    const off = (p, l) => [p[0] + nx * l * 0.7, p[1] + l * 0.7, p[2] + nz * l * 0.7];
    strips[0].push([o0[0], o0[1] - 0.03, o0[2]]); strips[1].push([o1[0], o1[1] + 0.012 * k, o1[2]]); strips[2].push(off(g1, 0.012)); strips[3].push(off(g1, 0.007)); strips[4].push(off(g2, 0.004));
    paint.push([X + nx * paintOut, z + nz * paintOut]);
  }
  // (the rail takes its paint from the skin just outside it: under the glass the sheet is painted dark)
  const railUV = (x, y, z, v, u) => uvSkin(...paint[Math.round(u * 2 * railN)]);
  const top = surface([strips[1], strips[2]], railUV, [0, 1, 0]), skin = [litAs(surface([strips[0], strips[1]], railUV, [0, 1, 0]), top), top];
  frame.push(surface([strips[3], strips[4]], DARK_UV, [0, 1, 0]));
  glass.userData.hood = H;                         // (for tools/canopytest.node.mjs)
  return { glass, fairing: merge([fairing, ...skin]), frame: merge(frame), struts: extra };
}

// The pilot, in one piece (`pilot`): a pale helmet with a dark visor, a mask with its hose, shoulders and arms in an olive
// suit, and straps. Its paint coordinates say what each corner is made of and how much it turns with the head, and
// `neck` is the point the head turns about: src/pilot-suit.js reads all three. And what stands round it (dark, all in
// `seat`): a seat with its head box and rails, and, given the aircraft's `hood`, the dark coaming over the instruments.
// (All of it is hidden from the seat: the cockpit seen from there is src/aircraft/cockpits.js.)
export function crew({ head, hood: H = null, age = 'glass' }) {
  const [hx, hy, hz] = head, box = (w, h, l, x, y, z, lean = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (lean) g.rotateX(lean); g.translate(hx + x, hy + y, hz + z); return flat(g); };
  // (what it is made of: see KINDS in src/pilot-suit.js; `turn` 1 goes with the head, 0 stays with the shoulders)
  const HELMET = 0.1, VISOR = 0.3, RUBBER = 0.5, SUIT = 0.7, STRAP = 0.9, ball = (r, a, b, k, x, y, z, made, turn, part = []) => { const g = new THREE.SphereGeometry(r, a, b, ...part); g.scale(...k); g.translate(hx + x, hy + y, hz + z); return flat(g, made, turn); };
  const visor = [1.5 * Math.PI - 1.3, 2.6, 0.31 * Math.PI, 0.26 * Math.PI];
  const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.11, -0.17], [0.03, -0.19, -0.2], [0.09, -0.27, -0.17], [0.13, -0.38, -0.12]].map(([x, y, z]) => new THREE.Vector3(hx + x, hy + y, hz + z))), 5, 0.017, 4);
  { const uv = hose.attributes.uv, P = hose.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, RUBBER, clamp((P.getY(i) - hy + 0.3) / 0.18, 0, 1)); }
  const CY = -0.37, CZ = 0.06, body = [0.25, 0.23, 0.19];
  // a strap: a band lying on the chest from behind the shoulder down to the buckle
  const strap = s => surface([-0.022, 0.022].map(o => [-0.5, 0.15, 0.7, 1.15, 1.6].map(a => {
    const x = s * (0.115 - 0.045 * Math.max(0, a)) + o, k = Math.sqrt(1 - (x / body[0]) ** 2) * 1.05;
    return [hx + x, hy + CY + body[1] * k * Math.cos(a), hz + CZ - body[2] * k * Math.sin(a)];
  })), () => [STRAP, 0], [0, 0.7, -0.7]);
  const pilot = merge([
    ball(0.14, 12, 8, [1, 1.04, 1.1], 0, 0, 0, HELMET, 1), ball(0.147, 9, 3, [1, 1.02, 1.1], 0, 0, -0.002, VISOR, 1, visor),
    ball(0.062, 7, 5, [0.9, 1.05, 1], 0, -0.083, -0.122, RUBBER, 1), hose,
    ball(1, 9, 6, body, 0, CY, CZ, SUIT, 0), ...[1, -1].flatMap(s => [
      ball(0.1, 7, 5, [1, 0.95, 1], s * 0.225, -0.285, 0.07, SUIT, 0), strap(s),
      flat(rod([hx + s * 0.25, hy - 0.31, hz + 0.05], [hx + s * 0.24, hy - 0.52, hz - 0.13], 0.062, 6), SUIT, 0),
    ]),
  ]);
  pilot.setAttribute('neck', new THREE.BufferAttribute(new Float32Array(pilot.attributes.position.count * 3).map((_, i) => [hx, hy - 0.1, hz + 0.03][i % 3]), 3));
  // (a wingman's, behind dark glass and far off: three boxes; the player's own: src/aircraft/seat-show.js)
  const seat = GRADE.plain ? [box(0.24, 0.2, 0.14, 0, 0.01, 0.27, 0.16), box(0.4, 0.5, 0.1, 0, -0.36, 0.28, 0.16), ...[1, -1].map(s => box(0.045, 0.68, 0.07, s * 0.165, -0.23, 0.33, 0.16))] : [seatShow(head, age, !!H)];
  if (H) {
    const rows = [[-0.9, -0.24], [-0.97, -0.215], [-1.2, -0.235], [-1.5, -0.33]].map(([dz, dy]) => {
      const z = hz + dz, w = H.at(z).w * 0.8;
      return [-1, -0.6, 0, 0.6, 1].map(k => [k * w, Math.min(hy + dy - 0.09 * k * k * k * k, H.over(k * w, z) - 0.05), z]);
    });
    seat.push(slab(rows, 0.09, () => [SEAT.cover, 0]));
  }
  return { pilot, seat: merge(seat) };
}

// A thin pitot tube forward from the nose tip, and a swept blade aerial standing on (up = 1) or under (-1) a point.
export function pitot(tip, length = 0.85) {
  const g = new THREE.CylinderGeometry(0.006, 0.02, length, 6); g.rotateX(-Math.PI / 2); g.translate(tip[0], tip[1], tip[2] - length / 2 + 0.025);
  return flat(g);
}
export function blade(x, y, z, up = 1) {
  // (a thin lens in section with smooth normals: a flat-sided one flashed white all over when the sun caught it)
  const row = (h, z0, z1, t) => [[0, z0], [t, lerp(z0, z1, 0.4)], [0, z1], [-t, lerp(z0, z1, 0.4)], [0, z0]].map(([dx, dz]) => [x + dx, y + up * h, z + dz]);
  const tip = row(0.18, 0.02, 0.13, 0.008), g = [surface([row(-0.03, -0.2, 0.06, 0.016), tip], COAT_UV(0.8), null, [x, y + up * 0.08, z]), surface([[tip[0], tip[1]], [tip[3], tip[2]]], COAT_UV(0.8), [0, up, 0])];
  return merge(g);
}

// Pieces put together as one object, every moving part sitting on its hinge (parts.hinges[name] = { origin, axis }).
// `pose` turns them, in radians, by family name: { flaperon: 0.3, rudder: -0.2, stab: 0.1 }.
export function assemble(parts, pose = {}) {
  const group = new THREE.Group(), hinges = parts.hinges ?? {};
  const put = (name, geo) => {
    const m = new THREE.Mesh(geo), h = hinges[name];
    m.name = name;
    if (h) { m.position.copy(h.origin); m.quaternion.setFromAxisAngle(h.axis, pose[name.slice(0, -1)] ?? 0); }
    group.add(m);
  };
  for (const [name, geo] of Object.entries(parts)) {
    if (Array.isArray(geo)) geo.forEach((d, i) => d?.isBufferGeometry && put(name + i, d));
    else if (geo?.isBufferGeometry) put(name, geo);
  }
  group.userData = { hinges, anchors: parts.anchors };
  return group;
}

// ================= round 4: what the first new aircraft needed (all additions; nothing above changed its shape)
//   uvTop, uvBottom, uvTail   the paint sheet's layout, the same for every aircraft
//   slab                      a closed plate that follows a grid of points: panels, doors, brakes
//   airbrake                  a plate lying on a skin that opens about its front edge, and the dark well under it
//   halfFoil                  the upper or lower half of a split trailing edge (drag rudders, split flaps)
//   swing                     any piece rebuilt round a pivot so it can turn there (a swing wing, a tailplane)
//   pylon                     a blade under a wing with a launch rail on it
//   squash                    flatten round pieces (a jet pipe into a flat exhaust)
//   strip                     a thin panel just proud of a surface (formation lights, walkways)
//   fairing                   a streamlined bump lying on a skin (sensor bumps, gun fairings, hinge covers)

// Where each surface lands in the 2048 paint sheet: tops on the left half, undersides mirrored on the right,
// fins in a band along the top (z 3.4 to 9.2, up to 3.1 m tall; `inner` is the second fin face of a twin).
export const uvTop = (x, z) => [0.25 + x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvBottom = (x, z) => [0.75 - x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvTail = (z, s, flip, inner) => {
  let u = (z - 3.4) / 5.8;
  if (flip) u = 1 - u;
  return [(inner ? 0.25 : 0) + u * 0.25, 0.76 + (s / 3.1) * 0.23];
};

// A closed plate: `grid` is its outer face (rows of points), `thick` how deep it goes along -normal.
export function slab(grid, thick, uvFn, normal = [0, 1, 0], uvUnder = null, uvRim = null, open = false) {      // (`open`: without its lower face, which somebody else makes)
  const R = grid.length, C = grid[0].length, under = uvUnder ?? uvFn, rim = uvRim ?? under;
  const low = grid.map(row => row.map(p => [p[0] - normal[0] * thick, p[1] - normal[1] * thick, p[2] - normal[2] * thick]));
  const mid = [0, 0, 0];
  for (const g of [grid, low]) for (const row of g) for (const p of row) { mid[0] += p[0]; mid[1] += p[1]; mid[2] += p[2]; }
  for (let i = 0; i < 3; i++) mid[i] /= 2 * R * C;
  // (its rim is lit as a rounded one, from the light of the upper side to that of the lower: with a light of its own, a line of a centimetre or three, it dashed: round 17)
  const top = surface(grid, uvFn, normal), bot = surface(low, under, neg3(normal)), edge = at => {
    const g = surface([at.map(([r, c]) => grid[r][c]), at.map(([r, c]) => low[r][c])], rim, null, mid), N = g.attributes.normal;
    if (thick < 0.05) at.forEach(([r, c], k) => [top, bot].forEach((f, q) => { const M = f.attributes.normal, m = r * C + c; N.setXYZ(q * at.length + k, M.getX(m), M.getY(m), M.getZ(m)); }));
    return g;
  };
  const across = r => grid[0].map((_, c) => [r, c]), along = c => grid.map((_, r) => [r, c]);
  return merge([top, ...(open ? [] : [bot]), edge(across(0)), edge(across(R - 1)), edge(along(0)), edge(along(C - 1))]);
}

// An air brake: a plate lying on a skin (`skinY(z, x)` is the skin's height; up = 1 on top of the aircraft, -1
// underneath) between x0..x1 and z0..z1, hinged along its front edge. Gives { moving, hinge, well }: mount `moving`
// at hinge.origin; a POSITIVE angle about hinge.axis opens it into the airflow (drive it with `brake`). `well` is
// the dark recess it leaves behind (add it to the dark pieces).
export function airbrake({ x0, x1, z0, z1, skinY, up = 1, thick = 0.035, uv, nx = 4, nz = 6 }) {
  // (shut, its edges go down into the skin and the line round it is paint: an edge standing 12 mm proud was a row of dashes)
  const at = (a, b, n, i) => { const e = 0.03 / Math.abs(b - a); return lerp(a, b, i === 0 ? 0 : i === n + 2 ? 1 : lerp(e, 1 - e, (i - 1) / n)); }, grid = [], well = [], line = [];
  for (let r = 0; r <= nz + 2; r++) {
    const z = at(z0, z1, nz, r), a = [], b = [], l = [];
    for (let c = 0; c <= nx + 2; c++) { const x = at(x0, x1, nx, c), y = skinY(z, x), rim = r === 0 || c === 0 || r === nz + 2 || c === nx + 2; a.push([x, y + up * (rim ? -0.004 : 0.01), z]); b.push([x, y + up * (rim ? -0.006 : 0.005), z]); l.push([x, y, z]); }
    grid.push(a); well.push(b); line.push(l);
  }
  const xm = (x0 + x1) / 2, origin = new THREE.Vector3(xm, skinY(z0, xm), z0);
  const moving = slab(grid, thick, (x, y, z) => uv(x, z), [0, up, 0]);
  moving.translate(-origin.x, -origin.y, -origin.z);
  if (!GRADE.plain) moving.userData.gaps = [rimLine(line, (x, y, z) => uv(x, z))];
  return { moving, hinge: { origin, axis: new THREE.Vector3(-up, 0, 0) }, well: surface(well, wellUV(well), [0, up, 0]) };
}

// Half of a split trailing edge: the skin on one side of the chord plane (side 1 the upper or outer face, -1 the
// other) from chord fraction c0(station) back to the trailing edge, closed along the chord plane. Two of them, one
// each side, make a drag rudder: turned opposite ways about the same hinge they open like a clam.
export function halfFoil(sts, nrm, uvFn, c0, side = 1, K = 4, uvInner = null) {
  const outer = [], inner = [], front = [], at = [], N = 2;
  for (const st of sts) {
    const a = [], b = [], f0 = c0(st), L = chordOf(st), h0 = Math.max(halfThick(st, f0), 0.005), f1 = f0 - h0 / L;
    const put = (list, c, h) => { const p = mix3(st.le, st.te, c); h *= side; list.push([p[0] + nrm[0] * h, p[1] + nrm[1] * h, p[2] + nrm[2] * h]); };
    for (let k = 0; k <= K; k++) { const c = lerp(f0, 1, k / K); put(a, c, Math.max(halfThick(st, c), 0.005)); put(b, k ? c : f1, 0.0015); }
    // (its front is a quarter round about the hinge, in the paint of the hinge line: see `nose` in foil)
    const q = [a[0]]; for (let i = 1; i < N; i++) { const t = Math.PI / 2 * i / N; put(q, f0 - h0 * Math.sin(t) / L, h0 * Math.cos(t)); } q.push(b[0]);
    for (const _ of q) at.push(uvFn(...a[0]));
    outer.push(a); inner.push(b); front.push(q);
  }
  const n = sts.length - 1, face = side > 0 ? nrm : neg3(nrm), col = (rows, k) => rows.map(r => r[k]); let i = 0;
  const fwd = dir3(sts[0].te, sts[0].le), span = dir3(sts[0].le, sts[n].le), end = r => [[b0(front[r]), ...outer[r]], [inner[r][0], ...inner[r]]], b0 = q => q[1];
  const g = merge([
    surface(outer, uvFn, face), surface(inner, uvInner ?? uvFn, neg3(face)),
    surface(front, () => at[i++], fwd), surface([col(outer, K), col(inner, K)], uvFn, neg3(fwd)),
    surface(end(0), uvFn, neg3(span)), surface(end(n), uvFn, span),
  ]);
  if (!GRADE.plain) g.userData.gaps = [{ uv: outer.map(r => uvFn(...r[0])), w: GAP, kind: 'hinge' }, ...[0, n].map(r => ({ uv: [uvFn(...outer[r][0]), uvFn(...outer[r][K])], w: GAP, kind: 'end' }))];
  return g;
}

// Pieces rebuilt round a pivot so they can turn there: gives { moving, hinge } (the pieces are merged and used up).
export function swing(pieces, pivot, axis = [1, 0, 0]) {
  const moving = merge(Array.isArray(pieces) ? pieces : [pieces]);
  moving.translate(-pivot[0], -pivot[1], -pivot[2]);
  return { moving, hinge: { origin: new THREE.Vector3(pivot[0], pivot[1], pivot[2]), axis: new THREE.Vector3(axis[0], axis[1], axis[2]).normalize() } };
}
// Turn a piece that is already built round its hinge (for a surface that rests a little open).
export function preTurn(geo, axis, angle) {
  geo.applyMatrix4(new THREE.Matrix4().makeRotationAxis(axis.isVector3 ? axis : new THREE.Vector3(axis[0], axis[1], axis[2]).normalize(), angle));
  return geo;
}

// A weapon pylon: a thin swept blade hanging `drop` metres under (x, y) from z0 to z1, with a launch rail on its
// lower end (rail = how far the rail runs ahead of the blade; 0 for none; `sunk`: how deep under (x, y) the wing's own skin is). A list of pieces for the skin.
export function pylon({ x, y, z0, z1, drop = 0.3, thick = 0.07, rail = 0.5, sunk = 0.05, n = 7, uv }) {
  // (where it meets the wing it swells into it, a hand's breadth: a blade stood on a skin like a card: round 19)
  const flare = s => (GRADE.plain ? 0 : Math.max(0, 1 - Math.max(0, s - sunk) / 0.075) ** 2.2);
  const at = s => { const k = flare(s); return { le: [x, y - s, z0 + s * 0.5 - 0.015 * k], te: [x, y - s, z1 - s * 0.15 + 0.07 * k], t: thick * (1 + 1.5 * k), s }; };
  const paint = (px, py, pz) => uv(px, pz);
  const out = foil((GRADE.plain ? [-0.06, drop * 0.5, drop] : [-0.03, sunk, sunk + 0.016, sunk + 0.036, sunk + 0.075, drop]).map(at), [1, 0, 0], paint, paint, () => 0, () => 1, GRADE.plain ? 9 : n, { last: true });
  if (rail) out.push(...launcher({ x, y: y - drop - 0.04, z0: z0 - rail, z1: z1 + 0.2, uv }));
  return out;
}
// A launch rail: a beam with a real section (flat back, bevels, a groove, a wider foot), a raked nose, two saddles it is bolted by, and a dark
// slot along its foot that the missile's shoe runs in. (x, y) is the middle of its section, w and h half its width and
// height. `uv` paints it; `uvOn`, if given, its upper half. A list of pieces for the skin.
export function launcher({ x, y, z0, z1, w = 0.052, h = 0.058, uv, uvOn = uv }) {
  if (GRADE.plain) return [pod({ x, y, rx: w * 1.1, ry: h, n: 8, phase: Math.PI / 8, uvTop: uvOn, uvBottom: uv, stations: [[z0, 0.05], [z0 + 0.14, 1], [z1 - 0.16, 1], [z1, 0.05]] })];
  // (its section, right half, from the top round to the foot, in halves of its width and height: a flat back, bevels, straight sides, a groove, a wider foot, and
  // the dark slot. Each face is a strip of its own, so its edges stay edges: as one skin it was a rounded bar: round 19)
  const FACES = [[[-0.6, 1], [0.6, 1]], [[0.6, 1], [1, 0.58]], [[1, 0.58], [1, -0.32]], [[1, -0.32], [0.74, -0.46], [1.0, -0.62]], [[1.0, -0.62], [1.0, -0.9], [0.86, -1]], [[0.86, -1], [0.26, -1]]];
  const LONG = [[z0, 0.16, 0.42], [z0 + 0.035, 0.42, 0.66], [z0 + 0.2, 1, 1], [z1 - 0.1, 1, 1], [z1, 0.8, 0.82]], len = z1 - z0, m = z0 + len * 0.42, mid = [x, y, (z0 + z1) / 2];
  const paint = (px, py, pz) => (py > y ? uvOn : uv)(px, pz), at = (u, v, [z, k, q]) => [x + u * w * q, y - h + (v + 1) * h * k, z], out = [];
  for (const [i, f] of FACES.entries()) for (const s of i ? [1, -1] : [1]) {
    const p = f[0], q = f.at(-1), d = [s * -(q[1] - p[1]) * h, (q[0] - p[0]) * w, 0], look = i ? [s * Math.abs(d[0]), d[1], 0] : [0, 1, 0];
    const g = surface(LONG.map(l => f.map(([u, v]) => at(s * u, v, l))), paint, i === 5 ? [0, -1, 0] : i === 3 ? [s, 0, 0] : look); out.push(g);
    // (a bevel is lit as a round edge, from the back's light to the side's, and the groove as the side it is cut in: two centimetres of light of their own were dashes from the chase camera)
    if (i === 1 || i === 3) { const N = g.attributes.normal, C = f.length; for (let j = 0; j < N.count; j++) i === 1 && j % C === 0 ? N.setXYZ(j, 0, 1, 0) : N.setXYZ(j, s, 0, 0); }
  }
  // its two ends, and the two saddles it is bolted by: plates round its back and sides, proud by the thickness of a sheet
  const round = l => FACES.flatMap(f => f.slice(1)).map(([u, v]) => at(u, v, l)), whole = l => { const r = round(l); return [r, r.map(p => [2 * x - p[0], p[1], p[2]])]; };
  out.push(surface(whole(LONG[0]), paint, [0, 0, -1]), surface(whole(LONG[4]), paint, [0, 0, 1]));
  for (const [a, b] of [[m, m + 0.2], [z1 - 0.42, z1 - 0.3]]) {
    const g = 0.006, belt = z => [[1, -0.3], [1, 0.58], [0.6, 1], [-0.6, 1], [-1, 0.58], [-1, -0.3]].map(([u, v]) => [x + u * w + Math.sign(u) * g, y + v * h + (v > 0.9 ? g : 0), z]), lip = z => belt(z).map(p => [x + (p[0] - x) * 0.9, y + (p[1] - y) * 0.9, z]);
    const plate = surface([belt(a), belt(b)], paint, null, [x, y, (a + b) / 2]); out.push(plate, litAs(surface([lip(a), belt(a)], paint, [0, 0, -1]), plate), litAs(surface([lip(b), belt(b)], paint, [0, 0, 1]), plate));
  }
  const foot = y - h - 0.0015, strip = (a, b, half, down) => surface([[[x - half, foot - down, a], [x + half, foot - down, a]], [[x - half, foot - down, b], [x + half, foot - down, b]]], DARK_UV, [0, -1, 0]);
  return [...out, strip(z0 + 0.2, z1 - 0.1, w * 0.26, 0)];
}

// Flatten pieces toward the height y (ky under 1) and widen them about x (kx): a round jet pipe becomes a flat
// exhaust. Works on the pieces in place and gives the same list back.
export function squash(pieces, x, y, ky, kx = 1) {
  for (const g of pieces) {
    g.translate(-x, -y, 0); g.scale(kx, ky, 1); g.translate(x, y, 0);
    const before = g.attributes.normal.array.slice();
    g.computeVertexNormals();
    // keep each face looking the way it was built to look (insides stay insides)
    const n = g.attributes.normal;
    let dot = 0;
    for (let i = 0; i < n.count * 3; i++) dot += before[i] * n.array[i];
    if (dot < 0) for (let i = 0; i < n.count * 3; i++) n.array[i] = -n.array[i];
  }
  return pieces;
}

// A thin panel a little proud of a surface, between two edge lines of points (formation lights, walkways).
export function strip(edgeA, edgeB, normal, uvFn = () => [0.5, 0.5], lift = 0.008) {
  const up = p => [p[0] + normal[0] * lift, p[1] + normal[1] * lift, p[2] + normal[2] * lift];
  return surface([edgeA.map(up), edgeB.map(up)], uvFn, normal);
}

// A streamlined bump lying on a skin: half of a pod, `rx` wide, `ry` proud, from z0 to z1 at x (`skinY(z, x)` is the
// skin; up = -1 under the aircraft). Sensor bumps, gun fairings, hinge covers.
// The same lying across a curved body: `edge(k)` is a line of points along the body at share k of its half-width. Never wider than STRIP_WIDE, whatever k0 and k1 say: it is
// drawn in about their middle (round 23: shares of a fat nose made plates of up to 27 centimetres, which stood on the paint by day like pale patches; so narrow, two lines do).
const STRIP_WIDE = 0.085;
export function bodyStrip(edge, k0, k1, lift = 0.012) {
  const m = edge(k0).length >> 1, wide = (a, b) => { const p = edge(a)[m], q = edge(b)[m]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, mid = (k0 + k1) / 2;
  let half = (k1 - k0) / 2; for (let i = 0; i < 3; i++) half *= Math.min(1, STRIP_WIDE / Math.max(1e-6, wide(mid - half, mid + half)));
  return surface([mid - half, mid + half].map(k => edge(k).map(p => [p[0], p[1] + lift, p[2]])), () => [0.5, 0.5], [0, 1, 0]);
}
export function fairing({ x, z0, z1, rx, ry, skinY, up = 1, uv, n = 8, rows = 8 }) {
  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, z = lerp(z0, z1, t), k = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.6), row = [];
    for (let c = 0; c <= n; c++) {
      const a = Math.PI * c / n, px = x - Math.cos(a) * rx * k;
      row.push([px, skinY(z, px) + up * (Math.sin(a) * ry * k - 0.01), z]);
    }
    grid.push(row);
  }
  return surface(grid, (px, py, pz) => uv(px, pz), [0, up, 0]);
}

// ================= round 5 (an addition; nothing above changed)
//   petals   a jet pipe's petals as separate plates, each on its own hinge, to open as the afterburner lights
// For the pipe handed to nozzle() ({ x, y, start, exit, r0, r1 }): gives [{ geo, hinge }], one a petal, each built
// round a hinge at its front end that lies along the pipe's rim, so a POSITIVE angle swings its back end outward.
// Make each a mover on `thrust` drawn as bare metal (drives[name] = { thrust: 0.16, max: 0.18, material:
// 'nozzles' }), and leave the kit's fixed petals out of the pipe: they are shell[1] to shell[petals] of what
// nozzle() returns (shell[0] is the outer ring; the seal and the lip come after them and stay).
export function petals({ x = 0, y = 0, start, exit, r0, r1, count = 12, thick = 0.022 }) {
  const out = [], z0 = lerp(start, exit, 0.5), ra = r0 * 0.985;
  for (let i = 0; i < count; i++) {
    const a0 = 2 * Math.PI * i / count + 0.02, a1 = 2 * Math.PI * (i + 1) / count - 0.02, am = (a0 + a1) / 2, grid = [];
    for (const f of [0, 0.35, 0.7, 1]) {
      const z = lerp(z0, exit, f), r = lerp(ra, r1, Math.pow(f, 1.3)) + (i % 2) * 0.008;
      grid.push([a0, am, a1].map(a => [x + Math.cos(a) * r, y + Math.sin(a) * r, z]));
    }
    // (every petal uses the same strip of the pipe's own sheet, so its paint coordinates stay inside 0 to 1)
    const geo = slab(grid, thick, (px, py, pz, v, u) => [u * 7 / count, clamp((pz - start) / (exit - start), 0, 1)], [Math.cos(am), Math.sin(am), 0]);
    const o = [x + Math.cos(am) * ra, y + Math.sin(am) * ra, z0];
    geo.translate(-o[0], -o[1], -o[2]);
    out.push({ geo, hinge: { origin: new THREE.Vector3(o[0], o[1], o[2]), axis: new THREE.Vector3(-Math.sin(am), Math.cos(am), 0) } });
  }
  return out;
}

// ================= round 6 (additions; nothing above changed)
//   wheel      a tyre and its hub, the axle lying along X
//   gearLeg    one undercarriage leg standing DOWN: outer tube, bright oleo, scissor link, axle or fork, wheels, a stay
//   gearDoor   a door cut to the belly, built round the hinge along one of its edges
//   stow       pieces built standing down, folded up into the aircraft about their hinge (a `gear` drive undoes it)
//   rod, bar   a round or a flat member between two points (legs, stays, links, jacks)
//   slat, eyelid   the FOES bot's two makers (src/aircraft/foes-kit.js), here for every shape bot
const _up = new THREE.Vector3(0, 1, 0);
// (a ready-made shape's triangles made to face the way its normals point: a lathe winds either way)
function wound(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index.array;
  let dot = 0;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2];
    const ux = P.getX(b) - P.getX(a), uy = P.getY(b) - P.getY(a), uz = P.getZ(b) - P.getZ(a), vx = P.getX(c) - P.getX(a), vy = P.getY(c) - P.getY(a), vz = P.getZ(c) - P.getZ(a);
    dot += (uy * vz - uz * vy) * (N.getX(a) + N.getX(b) + N.getX(c)) + (uz * vx - ux * vz) * (N.getY(a) + N.getY(b) + N.getY(c)) + (ux * vy - uy * vx) * (N.getZ(a) + N.getZ(b) + N.getZ(c));
  }
  if (dot < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  return geo;
}
const between = (geo, p, q) => {
  // (always built from the lower end up, so a flat bar keeps its wide face the way it was asked for)
  if (q[1] < p[1]) { const t = p; p = q; q = t; }
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, d));
  geo.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  return flat(geo);
};
const span3 = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1e-6;
// A round member from p to q, `r` thick (n sides), and a flat one `wide` along X (or upright, when it lies along X)
// by `thick`. Both point their paint at the sheet's dark patch.
export const rod = (p, q, r, n = 10, open = false) => between(new THREE.CylinderGeometry(r, r, span3(p, q), n, 1, open), p, q);
export const bar = (p, q, wide, thick) => between(new THREE.BoxGeometry(wide, span3(p, q), thick), p, q);

// A wheel at `at` (the middle of its axle, which lies along X): r and w are the tyre's radius and width. Gives
// { tyre, hub }: a tyre with shoulders and a flat tread, and a dished hub with a cap either side.
export function wheel({ at, r, w, n = 16 }) {
  const V = (a, b) => new THREE.Vector2(a, b), rim = r * 0.56, h = w / 2;
  const tyre = wound(new THREE.LatheGeometry([V(rim, -h * 0.78), V(r * 0.8, -h), V(r * 0.94, -h * 0.86), V(r, -h * 0.45), V(r, h * 0.45), V(r * 0.94, h * 0.86), V(r * 0.8, h), V(rim, h * 0.78)], n));
  const hub = wound(new THREE.LatheGeometry([V(0.002, -h * 0.92), V(r * 0.2, -h * 0.92), V(r * 0.27, -h * 0.5), V(rim * 0.94, -h * 0.6), V(rim, -h * 0.8), V(rim, h * 0.8), V(rim * 0.94, h * 0.6), V(r * 0.27, h * 0.5), V(r * 0.2, h * 0.92), V(0.002, h * 0.92)], Math.min(12, n - 4)));
  for (const g of [tyre, hub]) { g.rotateZ(-Math.PI / 2); g.translate(at[0], at[1], at[2]); }
  tagWheel(tyre, PIECE.tyre, 8); tagWheel(hub, PIECE.hub, 10);      // (what they are painted as: gear-look.js)
  return { tyre, hub };
}

// One undercarriage leg standing DOWN, in the aircraft's own coordinates. `top` is where it is hinged (at the
// skin), `foot` the middle of where its wheels meet the ground, r and w the tyre's radius and width. One wheel sits
// beside the leg on a stub axle (side: +1 on the leg's +X side, -1 the other) or in a fork (side: 0); two sit
// either side of it. `link` says which way the scissor link's knee points (+1 back, -1 forward); `brace` is a
// point on the airframe a stay runs up to (or null); `lamp` puts a landing light on the tube, looking forward.
// `jack` is a point in the bay the retraction jack pushes from (or null); `seg` how many sides a wheel has.
// Four wheels stand on a beam, two pairs one behind the other with `base` metres between their axles (a heavy aircraft).
// Gives { leg, tyre, contacts }: everything metal, the rubber, and [x, y, z] on the ground under each wheel.
export function gearLeg({ top, foot, r, w, wheels = 1, side = 1, tube = 0.07, link = 1, brace = null, lamp = false, jack = null, seg = 16, foot2 = false, base = 0.95, rings = false }) {
  const { tube: TUBE, chrome: CHROME, arm: ARM } = PIECE, Rod = (kind, p, q, r, n) => tagTube(rod(p, q, r, n), kind, n), Bar = (...a) => tag(bar(...a), ARM);      // (what each piece is painted as: gear-look.js)
  const C = [foot[0], foot[1] + r, foot[2]], metal = [], low = foot2 ? [] : metal, rubber = [], contacts = [];      // (foot2: what rides the piston apart, as `foot`)
  const fork = wheels === 1 && side === 0, hx = w / 2 + tube * 0.75 + 0.025;
  // where the leg itself ends: beside one wheel, between two, or at a fork's crown over the tyre
  const four = wheels === 4, twin = wheels === 2 || four, axles = four ? [-base / 2, base / 2] : [0];
  const end = fork ? [C[0], C[1] + r + 0.07, C[2]] : twin ? C : [C[0] - side * hx, C[1], C[2]];
  const d = dir3(top, end), L = span3(top, end), along = k => [top[0] + d[0] * k, top[1] + d[1] * k, top[2] + d[2] * k];
  const split = L * (fork ? 0.64 : 0.57);
  metal.push(Rod(TUBE, top, along(split), tube, 12), Rod(ARM, along(0.03), along(0.12), tube * 1.32, 12));         // the outer tube and its collar at the pivot
  metal.push(Rod(ARM, along(split - 0.06), along(split + 0.012), tube * 1.2, 12));                           // the gland ring
  low.push(Rod(CHROME, along(split - (foot2 ? 0.16 : 0)), along(L + (fork ? 0 : tube * 0.5)), tube * 0.6, 10));                    // the oleo's bright piston
  { // the scissor link: two flat arms meeting at a knee, from the tube's lower end to the foot of the piston
    const a = along(split - 0.03), b = along(L - (fork ? 0.03 : 0.08)), reach = Math.max(0.15, 0.42 * (L - split)) + tube * 0.7;
    const off = p => [p[0], p[1], p[2] + link * tube * 0.7], knee = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + link * reach];
    low.push(Bar(off(a), knee, tube * 1.15, 0.03), Bar(knee, off(b), tube * 1.15, 0.03));
  }
  // (`rings`: the two eyes a chain is hooked into when it stands on a deck, one ahead of the outer tube and one behind it)
  if (rings) for (const s of [-1, 1]) { const p = along(split - 0.12), e = new THREE.TorusGeometry(0.034, 0.009, 3, 6); e.rotateX(0.5 * s); e.rotateY(0.35 * side); e.translate(p[0], p[1] - 0.02, p[2] + s * (tube + 0.026)); metal.push(tag(e, ARM)); }
  if (brace) metal.push(Rod(ARM, along(split * 0.7), brace, tube * 0.42, 8), Rod(ARM, along(split * 0.7 - 0.05), along(split * 0.7 + 0.05), tube * 1.18, 10));
  if (jack) { const p = along(split * 0.36), q = mix3(jack, p, 0.55); metal.push(Rod(ARM, jack, q, tube * 0.46, 8), Rod(CHROME, q, p, tube * 0.26, 8)); }      // the jack: a barrel and its bright rod
  if (lamp) { const p = along(split * 0.45); metal.push(Rod(PIECE.lamp, [p[0], p[1], p[2] - tube * 0.8], [p[0], p[1] + 0.001, p[2] - tube * 0.8 - 0.07], 0.06, 12)); }
  const centres = twin ? axles.flatMap(z => [[C[0] - hx, C[1], C[2] + z], [C[0] + hx, C[1], C[2] + z]]) : [C];
  if (fork) {
    const fx = w / 2 + 0.04;
    low.push(Bar([C[0] - fx - 0.015, end[1], C[2]], [C[0] + fx + 0.015, end[1] + 0.001, C[2]], 0.06, tube * 1.5));
    for (const s of [-1, 1]) low.push(Bar([C[0] + s * fx, C[1] - 0.03, C[2]], [C[0] + s * fx, end[1], C[2]], 0.03, tube * 1.3));
    low.push(Rod(ARM, [C[0] - fx - 0.02, C[1], C[2]], [C[0] + fx + 0.02, C[1] + 0.001, C[2]], 0.032, 8));
  } else {
    const x0 = twin ? centres[0][0] - w * 0.5 : Math.min(end[0], C[0] + side * w * 0.5), x1 = twin ? centres[1][0] + w * 0.5 : Math.max(end[0], C[0] + side * w * 0.5);
    for (const z of axles) low.push(Rod(ARM, [x0 - 0.02, C[1], C[2] + z], [x1 + 0.02, C[1] + 0.001, C[2] + z], tube * 0.5, 10));
    // (the beam, deep in its middle where the leg stands on it, and the rod that holds it level against the leg)
    if (four) low.push(Bar([C[0], C[1], C[2] - base / 2 - 0.05], [C[0], C[1] + 0.001, C[2] + base / 2 + 0.05], tube * 1.2, tube * 1.5), Bar([C[0], C[1] + tube * 0.5, C[2] - base * 0.22], [C[0], C[1] + tube * 0.5 + 0.001, C[2] + base * 0.22], tube * 1.5, tube * 1.7),
      Rod(CHROME, along(L * 0.80), [C[0], C[1] + tube * 0.6, C[2] + link * base * 0.42], tube * 0.24, 8));
  }
  for (const c of centres) { const wh = wheel({ at: c, r, w, n: seg }); low.push(wh.hub); rubber.push(wh.tyre); contacts.push([c[0], foot[1], c[2]]); }
  // (each axle's tyres apart, for they turn about their own)
  const pairs = four ? axles.map((z, i) => ({ at: [C[0], C[1], C[2] + z], tyre: merge(rubber.slice(i * 2, i * 2 + 2)), contacts: contacts.slice(i * 2, i * 2 + 2) })) : null;
  return { leg: merge(metal), tyre: merge(rubber), contacts, ...(foot2 ? { foot: merge(low), axle: C, end, along: d, fork, pairs } : {}) };
}

// A gear door cut to the belly: the patch of skin from x0 to x1 and z0 to z1 (`skinY(x, z)` is the skin's height),
// a little proud of it, built round a hinge along one of its edges ('x0', 'x1', 'z0' or 'z1'). Gives { moving,
// hinge, open }: mount `moving` at hinge.origin and drive it with `gear: open` (a signed angle): its free edge
// swings down and away from the bay.
// (shut, its edges lie 4 mm inside the skin: its red rim was a hairline all along the belly)
export function gearDoor({ x0, x1, z0, z1, skinY, edge = 'x1', uv = uvBottom, open = 80 * DEG, thick = 0.022, lift = 0.012, nx = 2, nz = 4, lined = false, sunk = lift > 0 ? 0.004 : 0 }) {
  const grid = [];
  for (let i = 0; i <= nz; i++) { const z = lerp(z0, z1, i / nz), row = []; for (let j = 0; j <= nx; j++) { const x = lerp(x0, x1, j / nx), rim = i === 0 || j === 0 || i === nz || j === nx; row.push([x, skinY(x, z) + (rim ? sunk : -lift), z]); } grid.push(row); }
  const moving = slab(grid, thick, (px, py, pz) => uv(px, pz), [0, -1, 0], () => [0.795, 0.975], (px, py, pz) => uv(px, pz), lined);      // (pale paint inside; its two centimetres of edge in the coat's own paint: in red they were a row of red dots round every door. The red is in the lining's own shader, a band that fades as it gets thinner than a dot)
  const alongZ = edge === 'x0' || edge === 'x1', far = edge === 'x1' || edge === 'z1';
  const o = alongZ ? [far ? x1 : x0, 0, (z0 + z1) / 2] : [(x0 + x1) / 2, 0, far ? z1 : z0];
  o[1] = skinY(o[0], o[2]) - lift;
  moving.translate(-o[0], -o[1], -o[2]);
  // (`lined`: its inner face comes apart, as `lining`, told how far along and how far from the hinge each corner lies, for the undercarriage's paint: aircraft/well-look.js)
  let lining = null;
  if (lined) { lining = surface(grid.map(r => r.map(p => [p[0], p[1] + thick, p[2]])), (x, y, z) => { const t = (x - x0) / (x1 - x0), u = (z - z0) / (z1 - z0), a = alongZ ? t : u; return [PIECE.lining + 0.9 * clamp(alongZ ? u : t, 0, 1), clamp(far ? 1 - a : a, 0, 1)]; }, [0, 1, 0]); lining.translate(-o[0], -o[1], -o[2]); }
  return { moving, lining, hinge: { origin: new THREE.Vector3(o[0], o[1], o[2]), axis: new THREE.Vector3(alongZ ? 0 : 1, 0, alongZ ? 1 : 0) }, open: (alongZ ? 1 : -1) * (far ? 1 : -1) * open };
}

// What the inside of such a door carries (round 12, the weapon bays' doors): a frame round its edge, ribs across it, a pipe
// along it with its clips, and two arms at the hinge. Pieces for the door's own mesh, as it lies shut; `hinge` is the
// door's hinge origin. They wear the belly's own colour, taken from one spot of it, as the inside of a real door does.
// (of a bar that lies on a door: without the face on the door and the two ends, which nobody ever sees; half the triangles)
const topOnly = g => {
  const N = g.attributes.normal, keep = [...g.index.array].filter((v, i, I) => (i < 12 || i >= 24) && N.getY(I[i - i % 6]) > -0.7);
  g.setIndex(keep); return g;
};
export function doorFrame({ x0, x1, z0, z1, skinY, edge = 'x1', hinge, thick = 0.026, every = 0.42, uv = uvBottom }) {
  const out = [], c = uv((x0 + x1) / 2 + 0.06, (z0 + z1) / 2 + 0.09), s = edge === 'x1' ? 1 : -1, near = s > 0 ? x1 : x0, far = s > 0 ? x0 : x1;
  const at = (x, z, up = 0) => [x, skinY(x, z) + thick + up, z], N = Math.min(6, Math.max(3, Math.round((z1 - z0) / every))), half = Math.ceil(N / 2), put = g => out.push(flat(g.type === 'BoxGeometry' ? topOnly(g) : g, c[0], c[1])), a = near - s * 0.03, b = far + s * 0.03;
  for (let i = 0; i < half; i++) {      // (the long edges in pieces, so that they follow a curved belly)
    const p = lerp(z0 + 0.02, z1 - 0.02, i / half), q = lerp(z0 + 0.02, z1 - 0.02, (i + 1) / half);
    put(bar(at(a, p), at(a, q), 0.035, 0.045)); put(bar(at(b, p), at(b, q), 0.035, 0.03));
  }
  for (let i = 0; i <= N; i++) { const z = lerp(z0 + 0.03, z1 - 0.03, i / N); put(bar(at(a, z), at(b, z), i % N ? 0.03 : 0.04, i % N ? 0.04 : 0.03)); }
  const x = lerp(a, b, 0.36); put(rod(at(x, z0 + 0.12, 0.035), at(x, z1 - 0.2, 0.035), 0.013, 5, true));
  for (const k of [0.14, 0.86]) { const z = lerp(z0, z1, k); put(bar(at(lerp(a, b, 0.45), z, 0.015), at(near - s * 0.02, z, 0.09), 0.05, 0.035)); }
  return out.map(g => g.translate(-hinge.x, -hinge.y, -hinge.z));
}

// Openings in a finished skin (round 11: wheel wells, weapon bays). `boxes`: { x0, x1, z0, z1, floor(x, z), roof(x, z), top, late }:
// whatever skin lies inside the box seen from above, between floor and roof (never higher than `top`), is cut out along its edges, and kept: it
// goes to the END of the triangle list, so one number (three's draw range) opens or shuts the skin, and nothing is drawn
// twice or added. Gives the skin again with `userData.open` = { gear, bay }: how much of the list to draw with the wheel
// wells open, and with only the `late` openings (the weapon bay) open; all of it when both are shut.
export function openings(skin, boxes) {
  const A = ['position', 'normal', 'uv'].map(n => skin.attributes[n]), size = A.map(a => a.itemSize), W = 8, n0 = A[0].count, I = skin.index.array;
  const extra = [], lists = [[], [], []], P = A[0].array, corner = i => (i < n0 ? A.flatMap((a, k) => Array.from({ length: size[k] }, (_, q) => a.array[i * size[k] + q])) : extra.slice((i - n0) * W, (i - n0) * W + W));
  const X = (i, k) => (i < n0 ? P[i * 3 + k] : extra[(i - n0) * W + k]);
  // one polygon (corner numbers) cut by a plane x or z = at: [the part on the wanted side, the rest]
  const cut = (poly, k, at, sign) => {
    const yes = [], no = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = (X(a, k) - at) * sign, db = (X(b, k) - at) * sign;
      if (da >= 0) yes.push(a); if (da <= 0) no.push(a);
      if (da * db < 0) { const u = da / (da - db), p = corner(a), q = corner(b), id = n0 + extra.length / W; for (let j = 0; j < W; j++) extra.push(lerp(p[j], q[j], u)); const n = extra.length - 5, l = Math.hypot(extra[n], extra[n + 1], extra[n + 2]) || 1; for (let j = 0; j < 3; j++) extra[n + j] /= l; yes.push(id); no.push(id); }
    }
    return [yes, no];
  };
  const fan = (poly, list) => { for (let i = 1; i + 1 < poly.length; i++) list.push(poly[0], poly[i], poly[i + 1]); };
  // one polygon against the boxes from the k-th on: what a box takes goes on its list, what is left tries the next
  const sort = (tri, k) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let q = 0; q < tri.length; q++) { const x = X(tri[q], 0), z = X(tri[q], 2); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    for (; k < boxes.length; k++) {
      const b = boxes[k];
      if (x1 <= b.x0 || x0 >= b.x1 || z1 <= b.z0 || z0 >= b.z1) continue;
      let poly = tri; const rest = [], had = extra.length;
      for (const [q, at, sign] of [[0, b.x0, 1], [0, b.x1, -1], [2, b.z0, 1], [2, b.z1, -1]]) { const [yes, no] = cut(poly, q, at, sign); if (no.length > 2) rest.push(no); poly = yes; if (poly.length < 3) break; }
      let mx = 0, my = 0, mz = 0; for (const i of poly) { mx += X(i, 0) / poly.length; my += X(i, 1) / poly.length; mz += X(i, 2) / poly.length; }
      if (poly.length < 3 || my > b.roof(mx, mz) || my < b.floor(mx, mz) - 0.05) { extra.length = had; continue; }
      fan(poly, lists[b.late ? 2 : 1]);
      for (const r of rest) for (let i = 1; i + 1 < r.length; i++) sort([r[0], r[i], r[i + 1]], k + 1);
      return;
    }
    fan(tri, lists[0]);
  };
  // (nearly every triangle lies clear of every box: those are passed on without a second look)
  const keep = lists[0], bx0 = Math.min(...boxes.map(b => b.x0)), bx1 = Math.max(...boxes.map(b => b.x1)), bz0 = Math.min(...boxes.map(b => b.z0)), bz1 = Math.max(...boxes.map(b => b.z1)), top = Math.max(...boxes.map(b => b.top ?? Infinity));
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2], a3 = a * 3, b3 = b * 3, c3 = c * 3;
    if ((P[a3 + 1] > top && P[b3 + 1] > top && P[c3 + 1] > top) || (P[a3] < bx0 && P[b3] < bx0 && P[c3] < bx0) || (P[a3] > bx1 && P[b3] > bx1 && P[c3] > bx1) || (P[a3 + 2] < bz0 && P[b3 + 2] < bz0 && P[c3 + 2] < bz0) || (P[a3 + 2] > bz1 && P[b3 + 2] > bz1 && P[c3 + 2] > bz1)) keep.push(a, b, c);
    else sort([a, b, c], 0);
  }
  const out = new THREE.BufferGeometry(), n = n0 + extra.length / W;
  A.forEach((a, k) => { const arr = new Float32Array(n * size[k]), from = [0, 3, 6][k]; arr.set(a.array); for (let i = 0; i < n - n0; i++) for (let q = 0; q < size[k]; q++) arr[(n0 + i) * size[k] + q] = extra[i * W + from + q]; out.setAttribute(['position', 'normal', 'uv'][k], new THREE.BufferAttribute(arr, size[k])); });
  const all = new Uint32Array(lists[0].length + lists[1].length + lists[2].length); all.set(lists[0]); all.set(lists[1], lists[0].length); all.set(lists[2], lists[0].length + lists[1].length);
  out.setIndex(new THREE.BufferAttribute(all, 1));
  out.userData = { ...skin.userData, open: { gear: lists[0].length, bay: lists[0].length + lists[1].length } };
  return out;
}
// What is seen inside such an opening: walls down from its edge and a roof (`dark`: they go in one dark piece), and in
// pale metal (`metal`) the frames across the roof and down the sides, a beam along each side, and pipes with their clips.
// `skinY(x, z)` is the skin the opening is cut in, `roof(x, z)` how high the well goes there.
export function well({ x0, x1, z0, z1, skinY, roof, pipes = 3, every = 0.3 }) {
  const dark = [], metal = [], long = z1 - z0 >= x1 - x0, L = long ? z1 - z0 : x1 - x0, B = long ? x1 - x0 : z1 - z0, N = 6;
  const at = (l, b) => (long ? [lerp(x0, x1, b), lerp(z0, z1, l)] : [lerp(x0, x1, l), lerp(z0, z1, b)]), P = (l, b, up) => { const [x, z] = at(l, b), a = skinY(x, z), r = roof(x, z); return [x, lerp(a, r, up), z]; };
  const ends = Array.from({ length: N + 1 }, (_, i) => i / N), mid = P(0.5, 0.5, 0.5), into = p => [mid[0] - p[0], 0, mid[2] - p[2]];
  for (const side of [ends.map(l => [l, 0]), ends.map(l => [l, 1]), ends.map(b => [0, b]), ends.map(b => [1, b])]) dark.push(surface([side.map(([l, b]) => { const p = P(l, b, 0); return [p[0], p[1] - 0.004, p[2]]; }), side.map(([l, b]) => P(l, b, 1))], DARK_UV, into(P(...side[3], 0))));
  dark.push(surface(ends.map(l => [0, 0.25, 0.5, 0.75, 1].map(b => P(l, b, 1))), DARK_UV, [0, -1, 0]));
  const frames = Math.max(2, Math.round(L / every)), e = 0.02 / B, down = (p, d) => [p[0], p[1] - d, p[2]], tie = (p, q, w, t) => { if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 0.03) metal.push(bar(p, q, w, t)); };
  for (let i = 0; i < frames; i++) {
    const l = (i + 0.5) / frames;
    tie(down(P(l, 0, 1), 0.025), down(P(l, 0.5, 1), 0.025), long ? 0.05 : 0.02, long ? 0.02 : 0.05); tie(down(P(l, 0.5, 1), 0.025), down(P(l, 1, 1), 0.025), long ? 0.05 : 0.02, long ? 0.02 : 0.05);
    for (const b of [e, 1 - e]) tie(P(l, b, 0.06), P(l, b, 0.97), long ? 0.03 : 0.02, long ? 0.02 : 0.03);
  }
  for (const b of [e * 1.2, 1 - e * 1.2]) tie(P(0.01, b, 0.5), P(0.99, b, 0.5), 0.022, 0.022);
  for (let i = 0; i < pipes; i++) {      // (each runs the length of the well under the frames, steps across once, and goes on)
    const b = [0.22, 0.31, 0.74, 0.83][i % 4], c = b + [0.1, 0.1, -0.12, -0.12][i % 4], r = [0.013, 0.009, 0.016, 0.009][i % 4], l = 0.38 + 0.12 * i, p = (u, v) => down(P(u, v, 1), 0.065);
    // (under a roof that dips on the way, a bent wing's, it follows the dip in three lengths: straight on, it came out through the wing)
    const run = (u0, u1, v) => { const q = p(u0, v), e = p(u1, v), dips = [0.25, 0.5, 0.75].some(t => p(lerp(u0, u1, t), v)[1] < lerp(q[1], e[1], t) - 0.03); return dips ? [0, 1, 2].map(k => [p(lerp(u0, u1, k / 3), v), p(lerp(u0, u1, (k + 1) / 3), v), 3]) : [[q, e]]; };
    for (const [q, s, sides = 6] of [...run(0.01, l, b), [p(l, b), p(l + 0.08, c)], ...run(l + 0.08, 0.99, c)]) if (span3(q, s) > 0.02) metal.push(rod(q, s, r, sides));
  }
  return { dark, metal: metal.map(g => flat(g, 0.5, 0.5)) };
}

// Pieces built standing down, folded up about a hinge: gives { moving, hinge } with the pieces already turned
// `fold` radians about `axis` at `pivot` (their rest: gear up). Drive it with `gear: -fold` and it comes down.
export function stow(pieces, pivot, axis, fold) {
  const s = swing(pieces, pivot, axis);
  preTurn(s.moving, s.hinge.axis, fold);
  return s;
}

// ---- the FOES bot's slat and eyelid (round 5, src/aircraft/foes-kit.js), here unchanged for every shape bot
const paintUp = (x, y, z) => uvTop(x, z), paintDown = (x, y, z) => uvBottom(x, z);
// A leading-edge slat: a shell lying over the front of a wing between the spans a and b, back to the chord share
// `frac` on top and `under` below, `lift` clear of the wing's own skin (which stays whole underneath it). Its hinge
// line runs along the span UNDER the wing, below the slat's rear edge (the middle of the curved track a real one
// runs on): turned NOSE DOWN about it (a NEGATIVE angle on both sides: the axis always points toward the right
// wingtip) the whole slat goes forward and down and a slot opens behind its upper edge. Gives
// { geo (built round `origin`), origin, axis, line: where its rear edge is seen from above, [x, z] twice }.
export function slat({ sign = 1, at, a, b, frac = 0.14, under = 0.07, normal = [0, 1, 0], lift = 0.012, thick = 0.014 }) {
  const GAP = 0.004, sts = [a + GAP, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b - GAP].map(at);
  const fr = [...[1, 0.62, 0.3, 0.1, 0.02].map(k => [k * frac, 1]), [0, 0], ...[0.03, 0.14, 0.45, 1].map(k => [k * under, -1])], NOSE = 5;
  const outer = [], inner = [], hinge = [];
  for (const st of sts) {
    const C = chordOf(st), d = dir3(st.le, st.te), prof = fr.map(([f, side]) => [f * C, side * halfThick(st, f)]);
    const o = [], i = [];
    prof.forEach((p, k) => {
      // the way out of the wing at this point of the section (the section is walked top, nose, bottom)
      const q0 = prof[Math.max(0, k - 1)], q1 = prof[Math.min(prof.length - 1, k + 1)], ex = q1[0] - q0[0], ey = q1[1] - q0[1], el = Math.hypot(ex, ey) || 1, nx = ey / el, ny = -ex / el;
      const put = h => { const u = p[0] + nx * h, v = p[1] + ny * h; return [st.le[0] + d[0] * u + normal[0] * v, st.le[1] + d[1] * u + normal[1] * v, st.le[2] + d[2] * u + normal[2] * v]; };
      // (toward its two rear edges it runs out to nothing much, as a real one does: 26 mm of edge there was a row of dashes)
      const w = Math.min(1, p[0] / (C * (p[1] < 0 || k > NOSE ? under : frac))), out = lerp(lift + thick, -0.002, w * w);
      o.push(put(out)); i.push(put(Math.max(0.002, out - thick) - 0.006 * w * w));
    });
    outer.push(o); inner.push(i);
    { const u = frac * C, v = -0.75 * frac * C; hinge.push([st.le[0] + d[0] * u + normal[0] * v, st.le[1] + d[1] * u + normal[1] * v, st.le[2] + d[2] * u + normal[2] * v]); }
  }
  const last = sts.length - 1, mid = sts[1], centre = mix3(mid.le, mid.te, frac * 0.5), span = dir3(sts[0].le, sts[last].le), back = dir3(mid.le, mid.te);
  const cut = (rows, k0, k1) => rows.map(r => r.slice(k0, k1 + 1)), col = (rows, k) => rows.map(r => r[k]), E = fr.length - 1;
  const top = surface(cut(outer, 0, NOSE), paintUp, null, centre), bottom = surface(cut(outer, NOSE, E), paintDown, null, centre);
  // the two halves meet along the nose with different paint: give that line one direction so no crease shows
  { const nt = top.attributes.normal, nb = bottom.attributes.normal, Ct = NOSE + 1, Cb = E - NOSE + 1;
    for (let r = 0; r <= last; r++) { const it = r * Ct + NOSE, ib = r * Cb, x = nt.getX(it) + nb.getX(ib), y = nt.getY(it) + nb.getY(ib), z = nt.getZ(it) + nb.getZ(ib), l = Math.hypot(x, y, z) || 1; nt.setXYZ(it, x / l, y / l, z / l); nb.setXYZ(ib, x / l, y / l, z / l); } }
  const g = merge([
    top, bottom, surface(inner, DARK_UV, null, centre, true),
    surface([col(outer, 0), col(inner, 0)], paintUp, back), surface([col(outer, E), col(inner, E)], paintDown, back),
    surface([outer[0], inner[0]], paintUp, neg3(span)), surface([outer[last], inner[last]], paintUp, span),
  ]);
  const origin = hinge[1], h = dir3(hinge[0], hinge[last]);
  g.translate(-origin[0], -origin[1], -origin[2]);
  const rear = st => { const p = mix3(st.le, st.te, frac); return [Math.abs(p[0]), p[2]]; };
  return { geo: g, origin, axis: h.map(v => v * sign), line: [rear(sts[0]), rear(sts[last])] };
}

// One eyelid of a two-piece jet nozzle (what an early afterburning engine has in place of a ring of petals): half
// of a short sleeve round the end of the pipe, the top half (`up` 1) or the bottom (-1), from z0 to z1, r0 wide at
// the front and r1 at the back. Both halves turn about the level line across the pipe at `pivot`: turned toward
// each other they close the pipe's round end to a flattened oval. Built round `pivot`, in the nozzle's own paint.
export function eyelid({ x, y, z0, z1, r0, r1, up = 1, pivot, thick = 0.016, n = 12 }) {
  const zs = [z0, lerp(z0, z1, 0.5), z1], A0 = 1.5 * Math.PI / 180, outer = [], inner = [];
  for (const z of zs) {
    const r = lerp(r0, r1, (z - z0) / (z1 - z0)), o = [], i = [];
    for (let c = 0; c <= n; c++) { const a = lerp(A0, Math.PI - A0, c / n), cx = Math.cos(a), sy = Math.sin(a) * up; o.push([x + cx * r, y + sy * r, z]); i.push([x + cx * (r - thick), y + sy * (r - thick), z]); }
    outer.push(o); inner.push(i);
  }
  const C = [x, y, (z0 + z1) / 2], uv = (px, py, pz, v, u) => [0.05 + 0.4 * u, 0.45 + 0.55 * (pz - z0) / (z1 - z0)]        /* (inside one petal's width of the nozzle's sheet: a lid is one plain piece) */, col = (rows, k) => rows.map(r => r[k]);
  const g = merge([
    surface(outer, uv, null, C), surface(inner, uv, null, C, true),
    surface([outer[0], inner[0]], uv, [0, 0, -1]), surface([outer[2], inner[2]], uv, [0, 0, 1]),
    surface([col(outer, 0), col(inner, 0)], uv, [0, -up, 0]), surface([col(outer, n), col(inner, n)], uv, [0, -up, 0]),
  ]);
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  return g;
}

// ================= round 9: small things that make an aircraft real close up. All are plain dark pieces (add them
// to `dark`) that lie on the skin they are given; none is drawn far off.
// Air-data probes: a swept foot standing out of the side of the nose with a thin tube pointing forward, one each
// side at every station in `zs`. `body` is what makeBody gave; `k` how far out along its half-width (1 is the chine).
export function probes(body, zs, k = 0.9) {
  const out = [];
  for (const z of zs) for (const s of [1, -1]) {
    const w = body.fus(z).w * k, y = body.topY(z, w), foot = new THREE.BoxGeometry(0.11, 0.012, 0.09), p = foot.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) * s > 0) p.setZ(i, p.getZ(i) * 0.5 - 0.05);                 // (swept forward, and narrower at its tip)
    const tube = new THREE.CylinderGeometry(0.005, 0.011, 0.24, 5); tube.rotateX(-Math.PI / 2); tube.translate(s * 0.055, 0, -0.14);
    for (const g of [foot, tube]) { g.rotateZ(s * 0.35); g.translate(s * (w + 0.045), y + 0.012, z); out.push(flat(g, 4, 0.55)); }      // (a shade under the coat, as bare steel is: black, they were two dashes of ink on every pale nose: round 26)
  }
  return out;
}
// A block of cooling louvres: `n` dark slats across a skin from x0 to x1, the first at z, `gap` apart. `rake` slants them.
// They are drawn by the painter (`inked`): as slits of their own they broke up into rows of dots from the chase camera.
export function louvres({ x0, x1, z, n = 5, gap = 0.12, deep = 0.045, rake = 0, skinY, up = 1 }) {
  const uv = up > 0 ? uvTop : uvBottom, on = (i, d, t) => [lerp(x0, x1, t), z + i * gap + d + rake * t];
  if (!GRADE.plain) return [inked(Array.from({ length: n }, (_, i) => ({ uv: [0, 1].map(t => uv(...on(i, deep / 2, t))), w: deep, kind: 'slat' })))];
  return Array.from({ length: n }, (_, i) => surface([0, deep].map(d => [0, 1 / 3, 2 / 3, 1].map(t => { const [x, zz] = on(i, d, t); return [x, skinY(zz, x) + up * 0.02, zz]; })), DARK_UV, [0, up, 0]));
}
// The underside of a wing whose stations `at` gives, as fairing() and pylon() ask for it: skinY(z, x).
export const under = at => (z, x) => { const st = at(Math.abs(x)), c = clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1); return lerp(st.le[1], st.te[1], c) - halfThick(st, c); };
// Flap-track fairings: slim canoes under a wing at each x of `xs`, their tails at the control surface's hinge
// (`hinge(st)`: the hinge's place along the chord), `long` metres long.
export const tracks = ({ sign, at, xs, hinge, long = 1.1, rx = 0.055, ry = 0.085, uv }) => xs.map(x => { const st = at(x), z = lerp(st.le[2], st.te[2], hinge(st)); return fairing({ x: sign * x, z0: z - long, z1: z - 0.015, rx, ry, skinY: under(at), up: -1, uv, n: 5, rows: 6 }); });
// A gun's muzzle in a blister or a flank: a short tube, and the burnt trough the shots leave ahead of it on the skin.
export function muzzle({ x, y, z, r = 0.04, skinY, up = 1, trough = 0.55 }) {
  const tube = new THREE.CylinderGeometry(r, r, 0.4, 7); tube.rotateX(Math.PI / 2); tube.translate(x, y, z + 0.12);
  // (the scorched trough ahead of it stands a finger's width off the skin along the skin's own normal: a hair over a steep side it came and went in rags: round 19)
  const on = (px, pz) => { const d = 0.02, h = skinY(pz, px), nx = -(skinY(pz, px + d) - skinY(pz, px - d)) / (2 * d), nz = -(skinY(pz + d, px) - skinY(pz - d, px)) / (2 * d), l = Math.hypot(nx, 1, nz), k = 0.012 * up / l; return [px + nx * k, h + k, pz + nz * k]; };
  const rows = [0, 0.25, 0.5, 0.78, 1].map(t => { const zz = z + 0.04 - trough * t, w = r * lerp(1.35, 0.12, t ** 1.6) / Math.hypot(1, (skinY(zz, x + 0.02) - skinY(zz, x - 0.02)) / 0.04); return [-1, 0, 1].map(k => on(x + k * w, zz)); });
  return [flat(tube), surface(rows, DARK_UV, [0, up, 0])];
}
