// Enemy aircraft and missiles: seven invented airframes and three missiles, built from curves like the player's jet.
// Nose along -Z, right wing along +X, up +Y, metres, TRUE SIZE: draw them at scale 1 (not at e.size).
// Every shape is one merged mesh made of closed parts (no holes, faces outward) with position, normal, colour
// (the paint: vertex colours) and uv (the place seen from above, for a shared panel-line sheet later).
// None of these copies a real aircraft: the layouts are made up (see docs/MODELS-ENEMY.md).
import * as THREE from 'three';
import { crevices, LOOKS } from './foe-paint.js';
import { castersOf } from './foe-shade.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
// (a fourth number, where a colour has one: how much of it is the main paint, which wears the camouflage)
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3] ?? 0, b[3] ?? 0, t)];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// ---- paint: one colour a vertex. Top and belly differ (countershading); glass, jet pipes and insides are dark
// (a colour's fourth number says what it is, for the shader close up: 1 the main paint, which wears the camouflage, -1 glass, -2 bare metal)
const DARK = [0.015, 0.015, 0.018], METAL = [0.13, 0.125, 0.12, -2], GLASS = [0.07, 0.055, 0.03, -1];
const PALE = [0.80, 0.80, 0.78];            // bare, worn metal: what a leading edge is rubbed down to
const PAINT = {
  fighter: { top: [0.47, 0.44, 0.36], bot: [0.46, 0.46, 0.44], radome: [0.16, 0.16, 0.155], trim: [0.20, 0.195, 0.175] },
  ace: { top: [0.155, 0.056, 0.052], bot: [0.19, 0.19, 0.20], radome: [0.06, 0.06, 0.065], trim: [0.25, 0.060, 0.045] },
  heavy: { top: [0.25, 0.30, 0.39], bot: [0.165, 0.182, 0.205], radome: [0.16, 0.18, 0.22], trim: [0.20, 0.24, 0.31] },          // (round 27: its flank in the noon sun was white paper: a bomber's grey is a middle one)
  drone: { top: [0.60, 0.64, 0.70], bot: [0.40, 0.42, 0.45], radome: [0.085, 0.09, 0.10], trim: [0.15, 0.165, 0.185] },
  jammer: { top: [0.27, 0.33, 0.27], bot: [0.47, 0.51, 0.46], radome: [0.13, 0.14, 0.13], trim: [0.58, 0.55, 0.40], disc: [0.10, 0.11, 0.105] },
  gunship: { top: [0.37, 0.29, 0.20], bot: [0.46, 0.42, 0.35], radome: [0.20, 0.17, 0.13], trim: [0.24, 0.20, 0.15], armour: [0.155, 0.15, 0.145] },
  transport: { top: [0.50, 0.54, 0.58], bot: [0.70, 0.72, 0.74], radome: [0.22, 0.23, 0.25], trim: [0.72, 0.42, 0.10] },
  winged: { top: [0.035, 0.075, 0.085], bot: [0.42, 0.45, 0.45], radome: [0.03, 0.05, 0.055], trim: [0.50, 0.16, 0.04] },
  heli: { top: [0.17, 0.165, 0.115], bot: [0.27, 0.265, 0.21], radome: [0.075, 0.075, 0.07], trim: [0.10, 0.10, 0.085], glass: [0.035, 0.05, 0.055] },
  skimmer: { top: [0.10, 0.13, 0.14], bot: [0.40, 0.43, 0.43], radome: [0.055, 0.06, 0.065], trim: [0.105, 0.12, 0.125], keel: [0.235, 0.062, 0.040], lid: [0.50, 0.245, 0.085], armour: [0.12, 0.13, 0.135] },
  lifter: { top: [0.235, 0.20, 0.135], bot: [0.215, 0.20, 0.160], radome: [0.09, 0.08, 0.065], trim: [0.13, 0.115, 0.09], glass: [0.035, 0.05, 0.055] },
};
// (far off, and on the pieces of a broken one, the main paint is the middle of its camouflage's two colours: the change from the one shape to the other is not seen)
for (const k in PAINT) { const L = LOOKS[k], P = PAINT[k]; P.top = [0, 1, 2].map(q => 0.52 * (L.a[q] + L.b[q])); P.top[3] = 1; P.bot = P.bot.map(x => x * 0.82); if (P.glass) P.glass[3] = -1; }
// top colour over the back, belly colour underneath, a soft edge along the sides
const tone = (top, bot) => (k, n) => mix(bot, top, Math.min(1, Math.max(0, (Math.sin(k / n * Math.PI * 2) + 0.25) / 0.5)));
const colOf = (col, k, n) => typeof col === 'function' ? col(k, n) : col;

// ---- one closed part: corners, their colours, triangles
class Part {
  constructor() { this.p = []; this.c = []; this.i = []; this.s = []; }
  // (at: where on its own part it is, for the seams: see `aSkin` in finish)
  v(p, col, at) { this.p.push(p[0], p[1], p[2]); this.c.push(col[0], col[1], col[2]); if (at) this.s.push(at[0], at[1], at[2], at[3], col[3] ?? 0); else this.s.push(0, 0, 0.1, 0, col[3] ?? 0); return this.p.length / 3 - 1; }
  // (f: this ring's paint a little lighter or darker than the next: panels, soot)
  ring(pts, col, f = 1, r = 0.1, sort = 0) { const first = this.p.length / 3; for (let k = 0; k < pts.length; k++) { const c = colOf(col, k, pts.length), a = k / pts.length * Math.PI * 2; this.v(pts[k], f === 1 ? c : [c[0] * f, c[1] * f, c[2] * f, c[3]], [Math.cos(a), Math.sin(a), r, sort]); } return first; }
  tri(a, b, c) { if (a !== b && b !== c && a !== c) this.i.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // faces must look outward: a closed part whose volume comes out negative is inside out, so turn every triangle round
  seal() {
    const p = this.p, i = this.i;
    let vol = 0;
    for (let t = 0; t < i.length; t += 3) {
      const a = i[t] * 3, b = i[t + 1] * 3, c = i[t + 2] * 3;
      vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
    }
    if (vol < 0) for (let t = 0; t < i.length; t += 3) { const s = i[t + 1]; i[t + 1] = i[t + 2]; i[t + 2] = s; }
    return this;
  }
}

// a rounded section: half-width w, height up and down from the centre, e = 2 an ellipse, more is squarer
function oval(z, cx, cy, w, up, dn, n, e = 2) {
  const pts = [], q = 2 / e;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pts.push([cx + w * Math.sign(c) * Math.pow(Math.abs(c), q), cy + (s >= 0 ? up : dn) * Math.sign(s) * Math.pow(Math.abs(s), q), z]);
  }
  return pts;
}

// The same with a sharp edge down each side (a chine): two corners stand in one place there, so the light breaks along it.
function keel(z, cx, cy, w, up, dn, n, e = 2) {
  const pts = [], q = 2 / e, h = n / 2;
  for (let k = 0; k < n; k++) {
    const top = k < h, a = (top ? k : k - h) / (h - 1) * Math.PI + (top ? 0 : Math.PI), c = k % h === 0 || k % h === h - 1 ? ((k === 0 || k === n - 1) ? 1 : -1) : Math.cos(a), s = k % h === 0 || k % h === h - 1 ? 0 : Math.sin(a);
    pts.push([cx + w * Math.sign(c) * Math.pow(Math.abs(c), q), cy + (s >= 0 ? up : dn) * Math.sign(s) * Math.pow(Math.abs(s), q), z]);
  }
  return pts;
}
const halves = (top, bot) => (k, n) => (k < n / 2 ? top : bot);          // (paint that changes on the edge)

// rows of numbers joined by a smooth curve, with more rows put between each pair
function along(keys, sub) {
  const out = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const p0 = keys[Math.max(0, k - 1)], p1 = keys[k], p2 = keys[k + 1], p3 = keys[Math.min(keys.length - 1, k + 2)];
    for (let s = 0; s < sub; s++) out.push(p1.map((_, i) => cr(p0[i], p1[i], p2[i], p3[i], s / sub)));
  }
  out.push(keys[keys.length - 1].slice());
  return out;
}
const full = keys => keys.map(r => [r[0], r[1], r[2], r[3], r[4] ?? 0, r[5] ?? 2]);
const thin = keys => keys.filter((_, i) => i % 2 === 0 || i === keys.length - 1);
const rowsOf = (keys, far, sub = 3) => along(far ? thin(full(keys)) : full(keys), far ? 1 : sub);

function cap(P, ring, n, r, how, end) {
  let base = ring, tip;
  if (how.apex) tip = P.v(how.apex, how.col ?? colOf(end ? (r.col2 ?? r.col) : r.col, 0, n));
  else {                                  // a flat end has corners of its own, so its edge stays crisp
    const col = how.col ?? r.col;
    let x = 0, y = 0, z = 0;
    for (const p of r.pts) { x += p[0] / n; y += p[1] / n; z += p[2] / n; }
    base = P.ring(r.pts, col, 1, r.r, r.sort); tip = P.v([x, y, z], colOf(col, 0, n), [0.01, 0.01, r.r ?? 0.1, r.sort ?? 0]);
  }
  for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (r.edge && (j + 1) % (n / 2) === 0) continue; if (end) P.tri(base + j, base + j1, tip); else P.tri(base + j1, base + j, tip); }
}

// A closed skin through rings (each the same number of points, the same way round). A ring marked hard is
// doubled so the shading and the paint break cleanly there (a lip, a colour change).
function skin(rings, capA, capB) {
  const P = new Part(), n = rings[0].pts.length;
  let prev = -1;
  rings.forEach((r, k) => {
    let cur = P.ring(r.pts, r.col, r.f, r.r, r.sort);
    if (k === 0) cap(P, cur, n, r, capA, false);
    else for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (r.edge && (j + 1) % (n / 2) === 0) continue; P.quad(prev + j, prev + j1, cur + j1, cur + j); }
    if (k === rings.length - 1) cap(P, cur, n, r, capB, true);
    else if (r.hard) cur = P.ring(r.pts, r.col2 ?? r.col, r.f2 ?? r.f, r.r, r.sort2 ?? r.sort);
    prev = cur;
  });
  return P.seal();
}

// A fuselage, engine pod, scoop, canopy or missile body from rows of [z, half-width, up, down, centre y, squareness].
// o.nose / o.tail: close to that point. o.mouth: an open intake this deep. o.nozzle: a jet pipe this deep.
// o.bands: [[from z, colour], ...] paint that changes along the length. o.x: off to one side. o.edge: a sharp edge down each side (n even).
function hull(rows, n, col, far, o = {}) {
  const cx = o.x ?? 0, a = rows[0], b = rows[rows.length - 1], rings = [];
  const edge = !!o.edge, ov = (r, f = 1, z = r[0]) => (edge ? keel : oval)(z, cx, r[4], r[1] * f, r[2] * f, r[3] * f, n, r[5]);
  const band = k => { let c = col; for (const [from, cc] of o.bands ?? []) if (rows[k][0] >= from - 1e-6) c = cc; return c; };
  // The finish of a close shape (the far one and the missiles stay plain): the paint's tone steps a little from
  // one stretch of skin to the next, as panels do; it is sooty toward a jet pipe and grimy round an intake's lip.
  const len = (b[0] - a[0]) || 1;
  const wear = (r, c) => {
    if (far || c === DARK || c === METAL || c === GLASS) return 1;
    const t = (r[0] - a[0]) / len, e = x => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
    return (1 + 0.02 * (Math.sin(r[0] * 1.3 + cx * 0.7) > 0 ? 1 : -1)) * (o.nozzle ? 1 - 0.36 * e((t - 0.78) / 0.22) : 1) * (o.mouth ? 0.8 + 0.2 * e(t / 0.12) : 1);
  };
  let capA, capB;
  if (o.mouth && !far) {
    rings.push({ pts: ov(a, 0.68, a[0] + o.mouth), col: DARK }, { pts: ov(a, 0.9), col: DARK, hard: true, col2: band(0) });
    capA = { col: DARK };
  } else capA = o.nose ? { apex: o.nose } : { col: o.mouth ? DARK : band(0) };
  rows.forEach((r, k) => {
    const c0 = band(Math.max(0, k - 1)), c1 = band(k);
    rings.push({ pts: ov(r), r: (r[1] * 2 + r[2] + r[3]) / 4, col: c0, hard: c0 !== c1 || (k === 0 && !!o.mouth && !far), col2: c1, f: wear(r, c0), f2: wear(r, c1) });
  });
  if (o.nozzle && !far) {
    const last = rings[rings.length - 1], r = b[1]; last.hard = true; last.col2 = METAL; last.sort2 = 0;
    rings.push({ pts: ov(b, 0.88), r, col: METAL, hard: true, sort: 0, sort2: 2 }, { pts: ov(b, 0.74, b[0] - o.nozzle), r, col: DARK, sort: 2 });
    capB = { col: DARK };
  } else capB = o.tail ? { apex: o.tail } : { col: o.nozzle ? DARK : band(rows.length - 1) };
  if (edge) for (const r of rings) r.edge = true;
  const P = skin(rings, capA, capB); P.tube = { rows, x: cx }; P.glass = col === GLASS; return P;          // (foe-shade.js: what throws a shade)
}

// ---- wings, tailplanes, fins
const CF = [0, 0.035, 0.13, 0.3, 0.56, 0.8, 1], TH = [0, 0.44, 0.8, 1, 0.82, 0.42, 0];     // along the chord: where, how thick
const CF_FAR = [0, 0.36, 1], TH_FAR = [0, 1, 0];
// o: the root [x, y]. dir: which way the span runs, degrees up from +X (0 a flat right wing, 90 a fin, -90 a
// fin underneath). st: stations [distance out, leading edge z, trailing edge z, thickness]. mx -1: the left one.
// The leading edge is rounded (shared corners), the trailing edge and the ends are crisp.
function panel(o, dir, st, top, bot, far, mx = 1) {
  const P = new Part(), cf = far ? CF_FAR : CF, th = far ? TH_FAR : TH, m = cf.length, S = st.length;
  const dx = Math.cos(dir * DEG), dy = Math.sin(dir * DEG);
  const at = (k, j, side) => { const s = st[k], h = side * th[j] * s[3] / 2; return [mx * (o[0] + dx * s[0] - dy * h), o[1] + dy * s[0] + dx * h, lerp(s[1], s[2], cf[j])]; };
  // the finish of a close shape: a leading edge worn pale, the trailing fifth (where the control surfaces are)
  // a shade darker, and grime at the root
  const lit = (col, j, k) => {
    if (far) return col;
    const c = j <= 1 ? mix(col, PALE, 0.16) : col, f = (j >= m - 2 ? 0.87 : 1) * (k === 0 ? 0.92 : 1);
    return [c[0] * f, c[1] * f, c[2] * f, c[3]];
  };
  // (each corner's place on the chord and the span, for what moves: see `moving`)
  P.on = [];
  const put = (k, j, side, col) => { const i = P.v(at(k, j, side), col, [cf[j], st[k][0], st[k][2] - st[k][1], 1]); P.on[i] = [cf[j], st[k][2] - st[k][1], k]; return i; };
  const U = [], L = [];
  for (let k = 0; k < S; k++) {
    U.push(cf.map((_, j) => put(k, j, 1, lit(top, j, k))));
    L.push(cf.map((_, j) => j === 0 ? U[k][0] : put(k, j, -1, lit(bot, j, k))));
  }
  for (let k = 0; k < S - 1; k++) for (let j = 0; j < m - 1; j++) {
    P.quad(U[k][j], U[k][j + 1], U[k + 1][j + 1], U[k + 1][j]);
    P.quad(L[k][j], L[k + 1][j], L[k + 1][j + 1], L[k][j + 1]);
  }
  for (const k of [0, S - 1]) {            // a flat rib closes the root and the tip
    const ru = cf.map((_, j) => put(k, j, 1, top)), rl = cf.map((_, j) => j === 0 || j === m - 1 ? ru[j] : put(k, j, -1, top));
    for (let j = 0; j < m - 1; j++) { if (k) P.quad(ru[j], ru[j + 1], rl[j + 1], rl[j]); else P.quad(ru[j], rl[j], rl[j + 1], ru[j + 1]); }
  }
  P.sheet = { o, dir, st, mx }; return P.seal();
}
const both = (o, dir, st, top, bot, far) => [panel(o, dir, st, top, bot, far, 1), panel(o, dir, st, top, bot, far, -1)];
// What of a pair of surfaces moves in flight, close up (src/foe-look.js bends it): `roll`, how far the rear edge goes up
// on the right and down on the left; `pitch`, up on both, as shares of the chord. `whole`: the surface turns as one about
// the front third of its chord, as a small tail or foreplane does; else only the last fifth, behind the hinge line.
function moving(pair, roll, pitch, whole = false) {
  pair.forEach((P, side) => {
    P.m = new Float32Array(P.p.length / 3 * 2);
    P.on.forEach(([f, chord, k], i) => { const d = whole ? (f - 0.36) * chord : f === 1 && (k > 0 || !roll) ? 0.2 * Math.min(chord, 7.3) : 0; P.m[i * 2] = d * roll * (side ? -1 : 1); P.m[i * 2 + 1] = d * pitch; });
  });
  return pair;
}
const tipOf = (o, dir, st, mx = 1) => { const s = st[st.length - 1]; return [mx * (o[0] + Math.cos(dir * DEG) * s[0]), o[1] + Math.sin(dir * DEG) * s[0], (s[1] + s[2]) / 2]; };

// ---- parts into one mesh
// dress: a close shape also gets `aSkin`, what the seams and the wear are drawn from (src/foe-paint.js): on a hull the cosine and the sine
// of the way round and the radius there, on a wing how far back along the chord (0 to 1), how far out and the chord in metres; then the sort of thing it
// is (0 hull, 1 wing, 2 the inside of a jet pipe) and eight times the number of the weapon it belongs to. And `aNook`: how open to the sky, how much of its paint is camouflage.
function finish(parts, scale = 1, dress = false) {
  let nv = 0, ni = 0;
  for (const P of parts) { nv += P.p.length / 3; ni += P.i.length; }
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let ov = 0, oi = 0;
  for (const P of parts) {
    for (let k = 0; k < P.p.length; k++) { pos[ov * 3 + k] = P.p[k] * scale; col[ov * 3 + k] = P.c[k]; }
    for (let k = 0; k < P.i.length; k++) idx[oi + k] = P.i[k] + ov;
    ov += P.p.length / 3; oi += P.i.length;
  }
  for (let k = 0; k < nv; k++) { uv[k * 2] = 0.5 + pos[k * 3] / UV_SPAN; uv[k * 2 + 1] = 0.5 + pos[k * 3 + 2] / UV_SPAN; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (parts.some(P => P.m)) {          // how far each corner rises with the stick: [rolling right, pulling], metres
    const mv = new Float32Array(nv * 2); let o = 0;
    for (const P of parts) { if (P.m) for (let k = 0; k < P.m.length; k++) mv[o * 2 + k] = P.m[k] * scale; o += P.p.length / 3; }
    g.setAttribute('aMove', new THREE.BufferAttribute(mv, 2));
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  if (dress) {
    const sk = new Float32Array(nv * 4), nk = new Float32Array(nv * 2); let o = 0;
    for (const P of parts) { const n = P.p.length / 3; for (let k = 0; k < n; k++, o++) { for (let q = 0; q < 4; q++) sk[o * 4 + q] = P.s[k * 5 + q]; sk[o * 4 + 3] += 8 * (P.store ?? 0); nk[o * 2 + 1] = P.s[k * 5 + 4]; } }
    for (let k = 0; k < nv; k++) nk[k * 2] = 1;          // (all open until somebody has had the time to look: `dimNook`)
    g.setAttribute('aSkin', new THREE.BufferAttribute(sk, 4)); g.setAttribute('aNook', new THREE.BufferAttribute(nk, 2)); g.userData.nook = true;
  }
  g.computeBoundingSphere();
  return g;
}
// The dark crevices of a close shape: about four milliseconds each, so not all at once as the game starts (src/foe-look.js does one a frame).
export function dimNook(g) {
  g.userData.nook = false; const N = g.attributes.aNook, open = crevices(g.attributes.position.array, g.attributes.normal.array, g.index.array); for (let k = 0; k < open.length; k++) N.array[k * 2] = open[k]; N.needsUpdate = true;
}
export const UV_SPAN = 64;          // uv = 0.5 + (x, z) / 64 m: every kind fits the one sheet at the same scale
const vec = (p, s = 1) => new THREE.Vector3(p[0] * s, p[1] * s, p[2] * s);

// A missile on its rail under a wing, close up: the pylon, the rail, and the missile itself, which is number `n` and goes when it is
// loosed (Part.store: src/foe-look.js). at: [x, y of the wing's underside, z of the missile's middle]; drop: how far it hangs.
function hung(parts, at, kind, n, drop, col) {
  const [x, y, z] = at, M = MISSILES[kind], py = y - drop;
  parts.push(panel([x, py + M.r], 90, [[0, z - M.len * 0.30, z + M.len * 0.26, 0.09], [drop - M.r + 0.05, z - M.len * 0.16, z + M.len * 0.34, 0.12]], col, col, true));
  parts.push(hull(full([[z - M.len * 0.36, 0.045, 0.04, 0.05, py + M.r + 0.05, 4], [z + M.len * 0.40, 0.045, 0.04, 0.05, py + M.r + 0.05, 4]]), 6, METAL_GREY, true, { x }));
  for (const P of missileParts(kind, true)) { for (let k = 0; k < P.p.length; k += 3) { P.p[k] += x; P.p[k + 1] += py; P.p[k + 2] += z; } P.store = n; P.s.forEach((v, k) => { if (k % 5 === 4) P.s[k] = 0; }); parts.push(P); }
}
const METAL_GREY = [0.17, 0.175, 0.18];
// ---- round 18: what a real one has that ours went without, and what tells a hundred metres from a toy: a wing that grows out of the body, housings
// under its flaps, aerials, pods. Small closed parts, close up only, that throw no shade of their own (foe-shade.js has enough with the large ones).
const small = P => { P.tube = P.sheet = null; return P; };
const lens = (rows, n, col, o = {}) => small(hull(rowsOf(rows, false, 2), n, col, false, o));          // (a flattened body along the root: the wing comes out of it with no corner)
const pod = (x, y, z0, z1, r, col, n = 6, flat = 1) => { const l = z1 - z0; return small(hull(full([[z0 + l * 0.12, r * 0.55 * flat, r * 0.55, r * 0.55, y], [z0 + l * 0.38, r * flat, r, r, y], [z0 + l * 0.62, r * 0.9 * flat, r * 0.9, r * 0.9, y], [z0 + l * 0.86, r * 0.45 * flat, r * 0.45, r * 0.45, y]]), n, col, false, { x, nose: [x, y, z0], tail: [x, y, z1] })); };
const blade = (x, y, up, z, tall, long, col) => small(panel([x, y], up, [[0, z, z + long, 0.035], [tall, z + long * 0.55, z + long * 0.95, 0.018]], col, col, true));

// ---- the fighter, and the ace's mount (the same family: longer nose probe, tip pods, two fins underneath, 5% bigger)
// Layout: one engine, a cranked delta wing with a notched trailing edge and no tailplane, small foreplanes high
// behind the cockpit, one tall fin, and a square scoop intake under the belly.
function fighter(far, ace) {
  const C = ace ? PAINT.ace : PAINT.fighter, body = tone(C.top, C.bot), n = far ? 6 : 22, parts = [], scale = ace ? 1.05 : 1;
  // (round 22: the nose flat and sharp along its sides, which the wing's root runs out of; a step where the skin ends and the pipe begins)
  const F = [[-9.0, 0.19, 0.15, 0.14, -0.13, 1.6], [-7.6, 0.50, 0.35, 0.32, -0.08, 1.6], [-6.0, 0.78, 0.55, 0.50, 0, 1.65], [-4.2, 0.98, 0.68, 0.62, 0.04, 1.75],
    [-2.0, 1.10, 0.84, 0.70, 0.05, 1.95], [0.5, 1.14, 0.86, 0.74, 0.05, 2.2], [3.5, 1.06, 0.82, 0.72, 0.05, 2.2], [6.0, 0.90, 0.76, 0.68, 0.08, 2.1],
    [7.5, 0.77, 0.71, 0.67, 0.10], [8.02, 0.73, 0.69, 0.66, 0.10], [8.1, 0.63, 0.61, 0.60, 0.10], [9.0, 0.53, 0.53, 0.53, 0.10]];
  parts.push(hull(rowsOf(F, far, 2), n, body, far, { edge: true, nose: [0, -0.14, -9.7], nozzle: 0.9, bands: [[-99, C.radome], [-7.6, body], [8.02, METAL]] }));
  // the canopy: a low bubble that runs back into the spine
  const K = [[-5.6, 0.28, 0.20, 0.2, 0.50], [-4.6, 0.47, 0.50, 0.3, 0.60], [-3.5, 0.53, 0.60, 0.3, 0.66], [-2.4, 0.46, 0.46, 0.3, 0.72], [-1.3, 0.26, 0.22, 0.2, 0.80]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 16, GLASS, far, { nose: [0, 0.5, -6.0], tail: [0, 0.84, -0.5] }));
  // the belly scoop: a square mouth with depth, fairing back into the underside
  const S = [[-3.6, 0.82, 0.28, 0.36, -0.88, 4.5], [-1.4, 0.88, 0.3, 0.40, -0.80, 4], [1.0, 0.78, 0.3, 0.32, -0.62, 3], [3.0, 0.50, 0.2, 0.22, -0.46, 2.4]];
  parts.push(hull(rowsOf(S, far, 2), far ? 5 : 14, C.bot, far, { mouth: 1.5, tail: [0, -0.4, 4.4] }));
  // wing: swept hard inboard, less outboard; the trailing edge runs back to the kink and forward again to the tip
  // (round 22: its root runs forward along the body's edge, and two thirds of the way out the front edge steps forward: a tooth)
  const W = far ? [[0, -4.4, 6.3, 0.30], [1.7, -0.1, 7.2, 0.22], ace ? [5.1, 4.6, 6.2, 0.07] : [4.75, 4.3, 6.0, 0.07]]
    : [[0, -4.9, 6.3, 0.24], [0.5, -2.75, 6.55, 0.27], [1.7, -0.1, 7.2, 0.22], [2.78, 1.52, 6.85, 0.165], [2.98, 1.30, 6.79, 0.16], ace ? [5.1, 4.6, 6.2, 0.07] : [4.75, 4.3, 6.0, 0.07]];
  parts.push(...(far ? both([0.85, -0.08], -3, W, C.top, C.bot, far) : moving(both([0.85, -0.08], -3, W, C.top, C.bot, far), 0.25, 0.17)));
  // foreplanes
  const Cn = ace ? [[0, -3.5, -1.9, 0.10], [2.0, -1.7, -1.2, 0.04]] : [[0, -3.3, -1.9, 0.10], [1.7, -1.9, -1.4, 0.04]];
  parts.push(...(far ? both([0.74, 0.30], 8, Cn, ace ? C.trim : C.top, ace ? C.trim : C.bot, far) : moving(both([0.74, 0.30], 8, Cn, ace ? C.trim : C.top, ace ? C.trim : C.bot, far), 0, -0.3, true)));
  // what it carries: a short missile under each outer wing, a long one inboard; the nearest to the tip goes first
  if (!far) {
    hung(parts, [2.15, -0.30, 3.1], 'long', 1, 0.34, C.top); hung(parts, [-2.15, -0.30, 3.1], 'long', 2, 0.34, C.top); hung(parts, [3.55, -0.30, 4.4], 'short', 3, 0.27, C.top); hung(parts, [-3.55, -0.30, 4.4], 'short', 4, 0.27, C.top);
    // the plates that stand off the body before the scoop, aerials on the back and under the nose, a probe
    parts.push(panel([0, 0.86], 90, [[0, 1.4, 2.1, 0.05], [0.34, 1.75, 2.15, 0.02]], C.trim, C.trim, true), panel([0, -0.62], -90, [[0, -4.7, -4.2, 0.04], [0.24, -4.45, -4.15, 0.02]], C.trim, C.trim, true));
    parts.push(lens([[-4.1, 0.94, 0.10, 0.16, -0.02], [-2.4, 1.24, 0.26, 0.26, -0.04, 1.8], [0.5, 1.75, 0.42, 0.36, -0.06, 1.7], [4.0, 1.95, 0.42, 0.34, -0.08, 1.7], [6.2, 1.55, 0.32, 0.28, -0.04, 1.8], [7.7, 0.80, 0.20, 0.20, 0.04]], 14, body, { nose: [0, 0.0, -4.6], tail: [0, 0.06, 8.3] }));
    // (the fin stands on a housing that ends over the pipe, with the brake parachute in it; a warning aerial near its top)
    parts.push(lens([[1.0, 0.05, 0.06, 0.2, 0.86], [2.6, 0.17, 0.24, 0.3, 0.84], [6.2, 0.21, 0.27, 0.3, 0.76], [8.6, 0.17, 0.17, 0.2, 0.80], [9.3, 0.13, 0.13, 0.13, 0.80]], 9, C.top, { nose: [0, 0.86, 0.4], tail: [0, 0.80, 9.5] }), pod(0, ace ? 3.6 : 3.3, 7.95, 8.85, 0.065, C.top, 6));
    // (round 22: a ridge down its back to the fin, the ball it looks for heat with before the windscreen, the gun's mouth low on the left, a splitter over the
    // scoop's mouth; beside the pipe two stubs with the flares' boxes in their ends, which is what one sees of it most of the time)
    parts.push(lens([[-1.5, 0.24, 0.10, 0.2, 0.84], [0.2, 0.36, 0.20, 0.3, 0.86, 2.4], [2.2, 0.32, 0.22, 0.3, 0.84, 2.4], [4.4, 0.24, 0.14, 0.2, 0.80]], 10, C.top, { nose: [0, 0.86, -2.3], tail: [0, 0.80, 5.6] }), pod(0.16, 0.40, -6.75, -6.2, 0.11, GLASS, 8));
    parts.push(pod(-0.80, 0.24, -5.0, -3.1, 0.085, C.trim, 6), pod(-0.85, 0.24, -5.06, -4.7, 0.05, DARK, 6), small(panel([-0.78, -0.57], 0, [[0, -4.25, -3.2, 0.035], [1.56, -4.25, -3.2, 0.035]], C.trim, C.bot, true)));
    parts.push(small(hull(full([[7.98, 0.655, 0.635, 0.625, 0.10], [8.2, 0.66, 0.65, 0.64, 0.10], [8.56, 0.60, 0.595, 0.59, 0.10], [8.60, 0.55, 0.55, 0.55, 0.10]]), 20, METAL, false)));          // (the pipe's outer flaps, over the inner ones)
    for (const m of [1, -1]) {
      parts.push(small(hull(rowsOf([[5.2, 0.10, 0.10, 0.14, 0.02, 3], [6.6, 0.22, 0.20, 0.20, 0.03, 3.4], [8.2, 0.21, 0.18, 0.17, 0.05, 3.6], [9.15, 0.16, 0.13, 0.12, 0.07, 3.6]], false, 2), 10, body, false, { x: m * 0.90, nose: [m * 0.84, 0.0, 4.4], bands: [[-99, body], [9.0, METAL_GREY]] })), pod(m * 0.90, 0.07, 8.9, 9.22, 0.085, DARK, 6));
      if (!ace) hung(parts, [m * 5.60, -0.045, 4.95], 'short', 0, 0.25, C.top);          // (and one on each wingtip, which stays)
      for (const [x, z, l] of [[1.75, 6.35, 1.5], [3.0, 6.05, 1.25], [4.2, 5.6, 1.0]]) parts.push(pod(m * x, -0.08 - (x - 0.85) * 0.052 - 0.1, z - l * 0.6, z + l * 0.55, 0.09, C.top, 5));
      if (!ace) parts.push(small(panel([0.5, -0.46], -62, [[0, 5.0, 7.4, 0.06], [0.85, 6.3, 7.6, 0.03]], C.bot, C.bot, true, m)));
      parts.push(blade(m * 0.16, 0.33, 90, -7.2, 0.18, 0.24, C.trim));
    }
    if (!ace) parts.push(hull(full([[-10.9, 0.016, 0.016, 0.016, -0.10], [-9.5, 0.03, 0.03, 0.03, -0.10]]), 5, METAL_GREY, true, { nose: [0, -0.10, -11.0] }));
  }
  // one tall fin
  const T = ace ? [[0, 2.4, 7.9, 0.2], [2.9, 6.0, 8.5, 0.09], [3.7, 7.0, 8.7, 0.06]] : [[0, 2.6, 7.9, 0.2], [3.3, 6.6, 8.6, 0.06]];
  parts.push(panel([0, 0.74], 90, T, C.top, C.top, far));
  const tips = [tipOf([0.85, -0.08], -3, W), tipOf([0.85, -0.08], -3, W, -1)];
  if (ace) {
    // what marks the ace out: a red fin cap, pods on the wingtips, two fins splayed underneath, a nose probe
    parts.push(panel([0, 0.74 + 3.7], 90, [[0, 7.0, 8.7, 0.062], [0.55, 7.7, 8.85, 0.04]], C.trim, C.trim, far));
    const V = [[0, 4.6, 7.5, 0.09], [1.25, 6.3, 7.8, 0.035]];
    parts.push(panel([0.42, -0.42], -52, V, C.trim, C.trim, far, 1), panel([0.42, -0.42], -52, V, C.trim, C.trim, far, -1));
    for (const t of tips) {
      const Pd = [[t[2] - 1.9, 0.07, 0.07, 0.07, t[1]], [t[2] - 1.0, 0.16, 0.16, 0.16, t[1]], [t[2] + 0.9, 0.16, 0.16, 0.16, t[1]], [t[2] + 1.6, 0.08, 0.08, 0.08, t[1]]];
      parts.push(hull(far ? full([Pd[1], Pd[2]]) : rowsOf(Pd, false, 2), far ? 3 : 8, C.trim, far, { x: t[0], nose: [t[0], t[1], t[2] - 2.3], tail: [t[0], t[1], t[2] + 1.9] }));
    }
    if (!far) parts.push(hull(full([[-10.9, 0.018, 0.018, 0.018, -0.10], [-9.5, 0.03, 0.03, 0.03, -0.10]]), 5, METAL, false, { nose: [0, -0.10, -11.0] }));
  }
  return { parts, scale, anchors: { nozzles: [vec([0, 0.10, 9.0], scale)], nozzleRadius: 0.46 * scale, wingtips: tips.map(t => vec(t, scale)), finTop: vec([0, ace ? 4.99 : 4.04, 8.0], scale), rails: [[2.15, -0.74, 3.1], [-2.15, -0.74, 3.1], [3.55, -0.67, 4.4], [-3.55, -0.67, 4.4]].map(p => p.map(q => q * scale)) } };
}

// ---- the heavy: a bomber. Layout: a long tube of a fuselage, a long swept wing set high on the shoulder that droops
// toward the tips, four engines in two side-by-side pairs slung under the inner wing, and a tailplane with a fin
// on each end. A gun position sits in the tail.
function heavy(far) {
  const C = PAINT.heavy, body = tone(C.top, C.bot), n = far ? 8 : 24, parts = [];
  // (round 23: no longer a tube with a ball on it. A long flat nose with an edge down each side, which runs back into the wing's root)
  const F = [[-20.4, 0.62, 0.36, 0.34, -0.46, 1.7], [-18.8, 1.30, 0.84, 0.68, -0.34, 1.7], [-16.6, 1.92, 1.44, 1.10, -0.14, 1.75], [-13.4, 2.28, 1.80, 1.52, 0, 1.85], [-8.0, 2.30, 1.94, 1.80, 0, 2.0], [-2.0, 2.12, 2.0, 1.9, 0, 2.3],
    [5.0, 2.0, 2.0, 1.9, 0, 2.3], [12.0, 1.70, 1.75, 1.25, 0.3, 2.0], [17.0, 1.12, 1.12, 0.68, 0.8, 1.8], [20.2, 0.62, 0.55, 0.42, 1.1, 1.8], [21.0, 0.44, 0.40, 0.34, 1.12]];
  parts.push(hull(rowsOf(F, far), n, body, far, { edge: true, nose: [0, -0.52, -21.4], bands: [[-99, C.radome], [-18.8, body], [20.2, C.trim]] }));
  // the flight deck: a dark band of glass over the nose
  const K = [[-18.6, 0.62, 0.22, 0.3, 0.46], [-17.6, 1.02, 0.44, 0.4, 0.78], [-16.4, 1.12, 0.46, 0.4, 1.10], [-15.2, 0.84, 0.26, 0.3, 1.40]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 12, GLASS, far, { nose: [0, 0.36, -19.2], tail: [0, 1.58, -14.4] }));
  const wo = [1.6, 1.45], W = far ? [[0, -6.6, 2.6, 1.1], [7.0, -2.6, 3.6, 0.74], [21.4, 5.6, 8.4, 0.24]] : [[0, -10.6, 2.7, 0.62], [1.5, -5.9, 2.8, 1.02], [7.0, -2.6, 3.6, 0.74], [21.4, 5.6, 8.4, 0.24]];
  parts.push(...(far ? both(wo, -3, W, C.top, C.bot, far) : moving(both(wo, -3, W, C.top, C.bot, far), 0.42, 0)));
  // four engines, two to a side in one flat housing close up under the wing: one wide mouth with a plate down its middle, two pipes behind the trailing edge (round 23: they were four round cans)
  const nozzles = [];
  for (const m of [1, -1]) {
    const E = [[-6.8, 1.56, 0.56, 0.66, 0.14, 5], [-5.4, 1.74, 0.74, 0.80, 0.12, 4.2], [-1.4, 1.76, 0.80, 0.82, 0.12, 3.8], [1.6, 1.64, 0.72, 0.72, 0.14, 3.6], [3.0, 1.46, 0.60, 0.60, 0.16, 3.4]];
    parts.push(hull(far ? full([E[0], E[2], E[4]]) : rowsOf(E, false, 2), far ? 6 : 16, body, far, { x: m * 8.1, mouth: 1.8, bands: [[-99, C.trim], [-6.1, body]] }));
    if (!far) parts.push(small(panel([m * 8.1, -0.52], 90, [[0, -7.0, -4.9, 0.10], [1.2, -7.4, -4.9, 0.10]], C.trim, C.trim, true)));
    for (const x of [7.3, 8.9]) {
      if (!far) parts.push(hull(full([[2.5, 0.60, 0.58, 0.58, 0.16], [3.3, 0.64, 0.63, 0.63, 0.16], [4.1, 0.58, 0.58, 0.58, 0.16], [4.4, 0.54, 0.54, 0.54, 0.16]]), 14, METAL, far, { x: m * x, nozzle: 1.2 }));
      nozzles.push(vec([m * x, 0.16, 4.4]));
    }
  }
  // tailplane with a fin on each end
  const to = [0.3, 1.9], TP = [[0, 14.4, 19.6, 0.5], [7.2, 18.0, 20.7, 0.2]], tt = tipOf(to, 6, TP);
  parts.push(...(far ? both(to, 6, TP, C.top, C.bot, far) : moving(both(to, 6, TP, C.top, C.bot, far), 0, 0.42)));
  const Fn = [[0, 18.6, 20.4, 0.1], [1.5, 17.3, 21.0, 0.28], [5.0, 19.6, 21.6, 0.1]];
  parts.push(panel([tt[0], tt[1] - 1.5], 90, Fn, C.top, C.top, far, 1), panel([tt[0], tt[1] - 1.5], 90, Fn, C.top, C.top, far, -1));
  if (!far) {          // (round 18: a saddle where the wing crosses the body, a bay under the belly, housings for the flaps, pylons, fences, pods, domes and aerials)
    parts.push(lens([[-8.4, 1.0, 0.25, 0.5, 1.55], [-6.4, 2.3, 0.55, 0.7, 1.50, 1.8], [-3.0, 3.3, 0.72, 0.75, 1.42, 1.7], [0.8, 3.5, 0.66, 0.7, 1.40, 1.7], [3.4, 2.5, 0.50, 0.6, 1.46, 1.8], [5.6, 1.0, 0.25, 0.45, 1.6]], 18, body, { nose: [0, 1.7, -10.0], tail: [0, 1.75, 7.4] }));
    parts.push(lens([[-11.5, 0.9, 0.3, 0.3, -1.55], [-9.0, 1.35, 0.3, 0.62, -1.55, 2.8], [-4.5, 1.38, 0.3, 0.64, -1.55, 2.8], [1.0, 1.38, 0.3, 0.64, -1.53, 2.8], [6.0, 1.35, 0.3, 0.60, -1.50, 2.8], [8.6, 0.8, 0.3, 0.3, -1.40]], 12, C.bot, { nose: [0, -1.5, -13.0], tail: [0, -1.2, 10.8] }));
    parts.push(pod(0, 2.02, -14.6, -11.0, 0.42, C.radome, 9, 1.25), pod(0, 1.98, 7.5, 11.2, 0.34, C.trim, 8, 1.2), pod(0, -1.32, -17.9, -16.3, 0.46, C.radome, 9), small(hull(full([[-21.7, 0.05, 0.05, 0.05, 0.52], [-19.2, 0.08, 0.08, 0.08, 0.72]]), 6, METAL_GREY, true, { nose: [0, 0.52, -21.9] })));
    for (const z of [-8.9, -1.0, 13.0]) parts.push(blade(0, z > 10 ? 1.95 : z < -5 ? 1.98 : 2.02, 90, z, 0.6, 0.75, C.trim)); for (const z of [-14.0, 9.6]) parts.push(blade(0, z > 0 ? -1.2 : -1.55, -90, z, 0.5, 0.6, C.trim));
    for (const m of [1, -1]) {
      const under = (x, d) => 1.45 - (x - 1.6) * 0.0524 - d;
      for (const [x, z, l, r] of [[4.4, 3.2, 3.0, 0.2], [11.5, 4.5, 2.6, 0.17], [14.8, 5.7, 2.2, 0.14], [18.0, 6.9, 1.8, 0.11]]) parts.push(pod(m * x, under(x, 0.24), z - l * 0.62, z + l * 0.5, r * 1.25, C.top, 6));
      parts.push(small(panel([m * 8.1, 0.78], 90, [[0, -4.8, 2.2, 1.5], [0.46, -2.8, 2.8, 1.7]], C.trim, C.trim, true)));
      for (const [x, z] of [[10.6, -0.9], [15.6, 1.9]]) parts.push(small(panel([m * x, under(x, -0.12)], 90, [[0, z, z + 2.6, 0.04], [0.34, z + 0.5, z + 2.5, 0.03]], C.trim, C.trim, true)));
      parts.push(pod(m * 23.0, 0.33, 4.9, 9.3, 0.17, C.trim, 7));
    }
  }
  // the tail gun: two barrels
  if (!far) for (const x of [0.13, -0.13]) parts.push(hull(full([[21.0, 0.05, 0.05, 0.05, 1.12], [22.5, 0.045, 0.045, 0.045, 1.12]]), 6, METAL, false, { x }));
  const tips = [tipOf(wo, -3, W), tipOf(wo, -3, W, -1)];
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.45, wingtips: tips.map(t => vec(t)), tailGun: vec([0, 1.12, 22.5]), finTops: [vec([tt[0], tt[1] + 3.5, 20.6]), vec([-tt[0], tt[1] + 3.5, 20.6])] } };
}

// ---- the drone. Layout: no cockpit at all: a slim body with a swollen blind nose and a camera ball under it,
// long narrow straight wings, the engine in a pod on its back, and a tail of two fins splayed downward.
// (round 22: built again. A flat body with a sharp edge all round it, which the wing grows out of; the engine sunk in its back behind a
// wide flat mouth, blowing out over a scorched tray between the fins; a ball of windows under its nose. No tube in it anywhere.)
function drone(far) {
  const C = PAINT.drone, body = halves(C.top, C.bot), n = far ? 6 : 18, parts = [];
  const F = [[-4.3, 0.26, 0.17, 0.12, 0.02, 1.7], [-3.5, 0.52, 0.36, 0.22, 0.03, 1.7], [-2.4, 0.66, 0.40, 0.28, 0.0, 1.7], [-1.0, 0.86, 0.36, 0.30, -0.04, 1.6],
    [0.6, 0.98, 0.36, 0.30, -0.06, 1.6], [2.2, 0.86, 0.32, 0.26, -0.04, 1.6], [3.6, 0.62, 0.22, 0.20, 0.0, 1.7], [4.5, 0.42, 0.10, 0.14, 0.02, 1.8]];
  parts.push(hull(far ? full([F[1], F[4], F[7]]) : rowsOf(F, false, 2), n, body, far, { edge: true, nose: [0, -0.01, -4.75], tail: far ? [0, 0.0, 4.9] : null, bands: [[-99, C.radome], [-3.5, body]] }));
  // the engine's housing on its back: a wide low mouth, a flat pipe
  const E = [[-0.9, 0.44, 0.16, 0.2, 0.42, 3.2], [0.1, 0.52, 0.27, 0.3, 0.38, 2.8], [1.8, 0.46, 0.29, 0.3, 0.34, 2.4], [3.2, 0.32, 0.21, 0.3, 0.34, 2.4], [4.1, 0.24, 0.16, 0.16, 0.34, 2.4]];
  parts.push(hull(far ? full([E[0], E[2], E[4]]) : rowsOf(E, false, 2), far ? 5 : 14, C.top, far, { mouth: 0.7, nozzle: 0.55, bands: [[-99, C.trim], [-0.4, C.top], [3.5, METAL]] }));
  const wo = [0.62, -0.06], W = [[0, -1.7, 1.75, 0.30], [0.9, -0.55, 1.35, 0.19], [5.55, 0.95, 1.62, 0.05]];
  parts.push(...(far ? both(wo, 2, W, C.top, C.bot, far) : moving(both(wo, 2, W, C.top, C.bot, far), 0.42, 0)));
  const V = [[0, 3.1, 4.55, 0.10], [1.85, 4.35, 5.05, 0.04]];
  parts.push(...(far ? both([0.42, 0.0], -38, V, C.trim, C.trim, far) : moving(both([0.42, 0.0], -38, V, C.top, C.bot, far), 0, 0.3)));
  if (!far) {
    // the tray the engine blows over, scorched; the ball it sees with, its two windows; a blister for the radar
    parts.push(small(panel([-0.36, 0.16], 0, [[0, 3.9, 4.95, 0.06], [0.72, 3.9, 4.95, 0.06]], METAL, C.bot, true)));
    parts.push(pod(0, -0.36, -3.55, -2.75, 0.25, C.radome, 12), pod(0, -0.39, -3.60, -3.1, 0.155, GLASS, 10));
    parts.push(lens([[-1.5, 0.22, 0.05, 0.12, -0.28], [-0.7, 0.34, 0.05, 0.20, -0.30], [0.4, 0.32, 0.05, 0.19, -0.30], [1.6, 0.18, 0.05, 0.08, -0.28]], 10, C.trim, { nose: [0, -0.28, -2.0], tail: [0, -0.27, 2.4] }));
    // a sail of an aerial, a keel, the pipe that reads its speed, a ridge down its back
    parts.push(small(panel([0, -0.24], -90, [[0, 2.7, 4.2, 0.06], [0.52, 3.6, 4.4, 0.03]], C.trim, C.trim, true)), blade(0, 0.36, 90, -2.6, 0.24, 0.34, C.trim), blade(0.18, -0.26, -90, 1.9, 0.2, 0.26, C.trim));
    parts.push(small(hull(full([[-5.6, 0.012, 0.012, 0.012, 0.0], [-4.5, 0.022, 0.022, 0.022, 0.0]]), 5, METAL_GREY, true, { nose: [0, 0.0, -5.7] })));
    for (const m of [1, -1]) {
      const tip = tipOf(wo, 2, W, m); parts.push(small(panel([Math.abs(tip[0]) - 0.02, tip[1] - 0.01], 70, [[0, 0.95, 1.62, 0.05], [0.55, 1.48, 1.86, 0.02]], C.trim, C.trim, true, m)));
      for (const x of [1.5, 3.1, 4.6]) parts.push(pod(m * x, -0.06 + (x - 0.62) * 0.035 - 0.08, 1.0, 1.72, 0.055, C.top, 5));          // (housings of the flaps)
      parts.push(small(panel([m > 0 ? 0.70 : 0.70, 0.13], 90, [[0, -0.6, 0.5, 0.02], [0.11, -0.5, 0.5, 0.02]], C.trim, C.trim, true, m)));          // (a fence beside the mouth)
      hung(parts, [m * 2.05, -0.10, 0.3], 'short', 0, 0.26, C.trim);
    }
  }
  const tips = [tipOf(wo, 2, W), tipOf(wo, 2, W, -1)];
  return { parts, scale: 1, anchors: { nozzles: [vec([0, 0.34, 4.1])], nozzleRadius: 0.18, wingtips: tips.map(t => vec(t)) } };
}

// ---- round 10: three big ones. A part turned about a point (a gun barrel that looks out to the side): yaw to the
// right and pitch up, in degrees. (Turning moves the corners only, so a closed part stays closed.)
function turned(P, at, yaw, pitch) {
  const a = -yaw * DEG, b = pitch * DEG, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), p = P.p;
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k] - at[0], y0 = p[k + 1] - at[1], z0 = p[k + 2] - at[2], y = y0 * cb - z0 * sb, z = y0 * sb + z0 * cb;
    p[k] = at[0] + x * ca + z * sa; p[k + 1] = at[1] + y; p[k + 2] = at[2] - x * sa + z * ca;
  }
  P.tube = P.sheet = null; return P;
}
// a gun turret: a squashed ball and two barrels that look `yaw` to the right and `pitch` up. Gives its parts and where its rounds leave.
function turret(at, r, yaw, pitch, far, col) {
  const [x, y, z] = at, parts = [], n = far ? 5 : 12;
  const B = far ? [[z - r * 0.6, r * 0.8, r * 0.75, r * 0.75, y], [z + r * 0.6, r * 0.8, r * 0.75, r * 0.75, y]] : [-0.86, -0.5, 0, 0.5, 0.86].map(k => { const w = r * Math.sqrt(1 - k * k); return [z + k * r, w, w * 0.92, w * 0.92, y]; });
  parts.push(hull(full(B), n, col, far, { x, nose: [x, y, z - r], tail: [x, y, z + r] }));
  if (!far) for (const s of [1, -1]) parts.push(turned(hull(full([[z - r * 2.5, 0.055, 0.055, 0.055, y], [z - r * 2.35, 0.085, 0.085, 0.085, y], [z - r * 1.3, 0.085, 0.085, 0.085, y], [z - r * 0.5, 0.12, 0.12, 0.12, y]]), 6, METAL, false, { x: x + s * r * 0.3 }), at, yaw, pitch));
  const out = r * 2.5, c = Math.cos(pitch * DEG);
  return { parts, muzzle: vec([x + Math.sin(yaw * DEG) * c * out, y + Math.sin(pitch * DEG) * out, z - Math.cos(yaw * DEG) * c * out]) };
}

// ---- the jammer: a big twin that hides its friends. Layout: two engines riding on top of a long, nearly straight wing,
// two fins that carry a wide flat disc between their tops, two whiskers of aerial out of the forward body as long as
// a wing of a small aircraft, a row of blades down the belly and the back, and a pod on each wingtip.
function jammer(far) {
  const C = PAINT.jammer, body = tone(C.top, C.bot), n = far ? 6 : 20, parts = [];
  // (round 23: flat along its sides, the nose drawn out and low, the tail an edge and no longer a cone)
  const F = [[-12.6, 0.46, 0.26, 0.26, -0.26, 1.7], [-11.2, 1.02, 0.62, 0.56, -0.18, 1.7], [-9.2, 1.50, 1.06, 0.92, -0.06, 1.7], [-6.4, 1.72, 1.42, 1.18, 0, 1.85], [-2.0, 1.66, 1.52, 1.34, 0, 2.1],
    [2.0, 1.56, 1.46, 1.36, 0, 2.2], [7.0, 1.36, 1.20, 0.92, 0.2, 1.9], [10.5, 1.02, 0.72, 0.52, 0.5, 1.7], [12.8, 0.62, 0.26, 0.24, 0.66, 1.6]];
  parts.push(hull(rowsOf(F, far), n, body, far, { edge: true, nose: [0, -0.30, -13.7], tail: [0, 0.70, 13.7], bands: [[-99, C.radome], [-11.2, body], [12.8, C.radome]] }));
  const K = [[-10.6, 0.44, 0.18, 0.3, 0.42], [-9.6, 0.78, 0.40, 0.4, 0.68], [-8.0, 0.84, 0.44, 0.4, 0.98], [-6.6, 0.54, 0.24, 0.3, 1.24]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 12, GLASS, far, { nose: [0, 0.36, -11.2], tail: [0, 1.40, -5.8] }));
  const wo = [1.2, -0.35], W = far ? [[0, -5.2, 1.8, 0.72], [5.0, -2.9, 2.0, 0.5], [13.6, 0.4, 2.7, 0.16]] : [[0, -7.6, 1.8, 0.42], [1.2, -4.3, 1.85, 0.68], [5.0, -2.9, 2.0, 0.5], [13.6, 0.4, 2.7, 0.16]];
  parts.push(...(far ? both(wo, 4, W, C.top, C.bot, far) : moving(both(wo, 4, W, C.top, C.bot, far), 0.42, 0)));
  const nozzles = [];
  for (const x of [4.3, -4.3]) {
    const E = [[-5.7, 0.92, 0.60, 0.62, 1.02, 3.6], [-4.4, 1.04, 0.78, 0.84, 1.02, 3.2], [-0.8, 1.00, 0.80, 0.90, 1.04, 2.8], [2.0, 0.78, 0.68, 0.72, 1.08, 2.3], [3.4, 0.57, 0.56, 0.56, 1.1]];
    parts.push(hull(rowsOf(E, far, 2), far ? 5 : 14, body, far, { x, mouth: 1.4, nozzle: 1.0, bands: [[-99, C.radome], [-5.0, body], [2.0, METAL]] }));
    nozzles.push(vec([x, 1.1, 3.4]));
  }
  // tail: a tailplane, two fins standing on it, and the disc on the fins
  parts.push(...(far ? both([0.5, 0.55], 0, [[0, 7.9, 11.3, 0.4], [5.2, 9.7, 11.9, 0.15]], C.top, C.bot, far) : moving(both([0.5, 0.55], 0, [[0, 7.9, 11.3, 0.4], [5.2, 9.7, 11.9, 0.15]], C.top, C.bot, far), 0, 0.42)));
  parts.push(...both([2.5, 0.6], 90, [[0, 7.4, 11.2, 0.3], [3.7, 8.2, 11.0, 0.2]], C.top, C.top, far));
  const R = 4.4, D = (far ? [-0.75, 0, 0.75] : [-0.965, -0.86, -0.68, -0.45, -0.2, 0, 0.2, 0.45, 0.68, 0.86, 0.965]).map(k => { const w = Math.sqrt(1 - k * k); return [9.5 + k * R, w * R, 0.46 * Math.pow(w, 0.6), 0.34 * Math.pow(w, 0.6), 4.45, far ? 5 : 2]; });
  parts.push(loose(hull(full(D), far ? 8 : 28, C.disc, far, { nose: [0, 4.45, 9.5 - R], tail: [0, 4.45, 9.5 + R], bands: far ? [] : [[-99, C.disc], [9.5 + R * 0.45, C.trim], [9.5 + R * 0.68, C.disc]] })));
  Object.assign(parts[parts.length - 1], { tube: null, sheet: { o: [-R, 4.45], dir: 0, st: [[0.02 * R, 9.5 - R * 0.42, 9.5 + R * 0.42], [R, 9.5 - R, 9.5 + R], [1.98 * R, 9.5 - R * 0.42, 9.5 + R * 0.42]], mx: 1 } });          // (its shade: foe-shade.js)
  // the whiskers, the blades, the pods
  parts.push(...both([1.45, 0.0], 9, far ? [[0, -9.0, -7.4, 0.13], [5.0, -5.7, -5.2, 0.05]] : [[0, -9.4, -7.3, 0.12], [0.9, -8.1, -6.9, 0.10], [5.0, -5.7, -5.25, 0.04]], C.disc, C.disc, far));          // (swept back, and dark: pale and square they were two planks)
  if (!far) {
    for (const z of [-6.4, -3.6, 3.2, 5.6]) parts.push(panel([0, z > 0 ? -1.05 : -1.3], -90, [[0, z, z + 1.1, 0.08], [1.15, z + 0.55, z + 1.2, 0.03]], C.disc, C.disc, false));
    for (const z of [-4.6, -1.4, 1.8]) parts.push(panel([0, 1.4], 90, [[0, z, z + 0.9, 0.07], [0.95, z + 0.5, z + 1.0, 0.03]], C.disc, C.disc, false));
  }
  if (!far) {          // (round 19: the wing grows out of the body, the engines out of the wing; what it listens with under the belly, on its flanks and under the wings; the flaps' housings)
    parts.push(lens([[-5.6, 1.0, 0.25, 0.3, -0.45], [-3.8, 2.3, 0.46, 0.6, -0.42, 1.9], [-1.2, 2.9, 0.52, 0.62, -0.38, 1.8], [1.0, 2.4, 0.46, 0.55, -0.38, 1.8], [2.9, 1.1, 0.25, 0.35, -0.38]], 16, body, { nose: [0, -0.42, -7.0], tail: [0, -0.35, 4.8] }));
    parts.push(lens([[-5.0, 0.45, 0.2, 0.3, -1.28], [-3.4, 0.78, 0.2, 0.46, -1.28, 2.6], [1.0, 0.78, 0.2, 0.46, -1.26, 2.6], [2.6, 0.45, 0.2, 0.25, -1.24]], 10, C.radome, { nose: [0, -1.3, -6.0], tail: [0, -1.2, 3.6] }));
    parts.push(pod(0, 1.50, 3.0, 6.6, 0.32, C.disc, 8, 1.3), blade(0, 1.0, 90, 8.6, 0.5, 0.6, C.disc));
    const under = (x, d) => -0.35 + (x - 1.2) * 0.07 - d;
    for (const m of [1, -1]) {
      parts.push(lens([[-4.4, 0.35, 0.3, 0.25, under(4.3, 0)], [-2.6, 0.66, 0.7, 0.3, under(4.3, 0), 2], [1.0, 0.62, 0.7, 0.3, under(4.3, 0), 2], [2.4, 0.3, 0.4, 0.22, under(4.3, 0)]], 10, body, { x: m * 4.3, nose: [m * 4.3, 0.0, -5.0], tail: [m * 4.3, 0.1, 3.4] }));
      for (const [x, te, l] of [[3.0, 1.88, 2.2], [6.6, 2.05, 2.0], [9.4, 2.3, 1.7], [12.0, 2.5, 1.4]]) parts.push(pod(m * x, under(x, 0.16), te - l * 0.62, te + l * 0.42, 0.17, C.bot, 6));
      parts.push(pod(m * 8.1, under(8.1, 0.62), -3.6, 1.5, 0.36, C.radome, 10), small(panel([m * 8.1, under(8.1, 0.36)], 90, [[0, -1.9, 0.5, 0.1], [0.42, -1.6, 0.7, 0.12]], C.bot, C.bot, true)));
      parts.push(pod(m * 1.36, 0.25, 2.6, 7.4, 0.40, C.radome, 9, 0.6), blade(m * 0.9, 1.05, 60, -6.2, 0.45, 0.4, C.disc));
    }
  }
  const tips = [tipOf(wo, 4, W), tipOf(wo, 4, W, -1)];
  for (const t of tips) {
    const Pd = [[t[2] - 2.3, 0.12, 0.12, 0.12, t[1]], [t[2] - 1.5, 0.27, 0.27, 0.27, t[1]], [t[2] + 1.4, 0.27, 0.27, 0.27, t[1]], [t[2] + 2.2, 0.12, 0.12, 0.12, t[1]]];
    parts.push(hull(far ? full([Pd[1], Pd[2]]) : rowsOf(Pd, false, 2), far ? 4 : 9, C.disc, far, { x: t[0], nose: [t[0], t[1], t[2] - 2.6], tail: [t[0], t[1], t[2] + 2.6] }));
  }
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.45, wingtips: tips.map(t => vec(t)), finTop: vec([0, 4.9, 9.5]), disc: vec([0, 4.45, 9.5]) } };
}

// Its turrets: where each ball sits, its size, the way it looks at rest (yaw to the right and pitch up, in degrees), and
// how far it can turn from there and look down and up. (Close up they turn by themselves: src/foe-moving.js.)
// (the gunship is 1.6 times these metres in the world, round 33: what is under fire from it should feel a ship over them. The list below is its shape's; GUNSHIP_TURRETS, the one the fight asks, is true)
export const GUNSHIP_GROWN = 1.6;
const TURRETS_0 = [
  { at: [2.55, -0.55, -2.4], r: 0.85, yaw: 62, pitch: 4, swing: 78, low: -50, high: 34 }, { at: [-2.55, -0.55, -2.4], r: 0.85, yaw: -62, pitch: 4, swing: 78, low: -50, high: 34 },
  { at: [0, -1.85, -7.0], r: 0.72, yaw: 0, pitch: -8, swing: 105, low: -80, high: 8 }, { at: [0, -2.25, 1.4], r: 0.9, yaw: 180, pitch: -10, swing: 130, low: -85, high: 2 },
];
const loose = P => { P.loose = true; return P; };          // (a part that is left out of the close shape when what moves is drawn by itself)

// ---- the gunship: slow and heavy. Layout: a short, square-shouldered hull in a dark tub of armour hung under a thick
// straight wing; an engine on top of the wing each side, out of reach from below; a boom behind each engine, a fin on
// each boom and the tailplane between them. Turrets: one each side, one under the chin, one under the belly.
function gunship(far) {
  const C = PAINT.gunship, body = tone(C.top, C.bot), n = far ? 6 : 22, parts = [];
  // (round 23: a wedge of plates with an edge down each side, low in front, where there was a round snout)
  const F = [[-10.4, 0.72, 0.34, 0.40, -0.66, 2.0], [-9.2, 1.36, 0.80, 0.72, -0.54, 2.1], [-7.4, 1.90, 1.34, 1.12, -0.28, 2.2], [-4.6, 2.18, 1.78, 1.56, -0.04, 2.4], [0, 2.26, 1.98, 1.78, 0, 2.6], [4.0, 2.06, 1.86, 1.48, 0.1, 2.5], [7.5, 1.42, 1.30, 0.70, 0.5, 2.1], [9.6, 0.74, 0.54, 0.30, 0.9, 1.8]];
  parts.push(hull(rowsOf(F, far), n, body, far, { edge: true, nose: [0, -0.72, -11.1], tail: [0, 0.98, 10.4], bands: [[-99, C.radome], [-9.2, body]] }));
  // the tub: plate on plate, dark, wider than the hull it guards
  const T = [[-8.2, 1.2, 0.3, 0.75, -0.95, 3.5], [-6.6, 2.12, 0.5, 1.15, -0.95, 4.5], [-2.0, 2.3, 0.55, 1.2, -0.95, 5], [3.4, 2.18, 0.5, 1.05, -0.9, 4.5], [5.6, 1.35, 0.3, 0.6, -0.55, 3.5]];
  parts.push(hull(rowsOf(T, far, 2), far ? 6 : 18, C.armour, far, { nose: [0, -1.0, -9.0], tail: [0, -0.3, 6.8] }));
  // the flight deck: a narrow slab of thick glass
  const K = [[-8.6, 0.74, 0.22, 0.3, 0.42, 3], [-7.4, 1.08, 0.44, 0.4, 0.88, 3], [-5.8, 1.14, 0.46, 0.4, 1.34, 3], [-4.6, 0.72, 0.22, 0.3, 1.66, 2.5]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 14, GLASS, far, { nose: [0, 0.24, -9.3], tail: [0, 1.82, -3.9] }));
  const wo = [1.7, 1.55], W = [[0, -3.5, 2.0, 0.95], [6.4, -3.2, 1.9, 0.85], [15.2, -1.5, 1.5, 0.3]];
  parts.push(...(far ? both(wo, 1, W, C.top, C.bot, far) : moving(both(wo, 1, W, C.top, C.bot, far), 0.42, 0)));
  const nozzles = [], bx = 6.3;
  for (const x of [bx, -bx]) {
    const E = [[-5.9, 1.06, 0.66, 0.70, 2.66, 4], [-4.5, 1.20, 0.90, 0.98, 2.68, 3.5], [-0.8, 1.14, 0.94, 1.02, 2.72, 3.1], [2.2, 0.86, 0.76, 0.80, 2.8, 2.4], [3.6, 0.63, 0.62, 0.62, 2.85]];
    parts.push(hull(rowsOf(E, far, 2), far ? 5 : 14, body, far, { x, mouth: 1.7, nozzle: 1.2, bands: [[-99, C.armour], [-5.2, body], [2.2, METAL]] }));
    nozzles.push(vec([x, 2.85, 3.6]));
    const Bm = [[-3.6, 0.5, 0.45, 0.5, 1.35, 2.6], [0, 0.62, 0.6, 0.6, 1.4, 2.6], [6.0, 0.44, 0.5, 0.42, 1.6, 2.4], [13.2, 0.26, 0.4, 0.28, 1.9]];
    parts.push(hull(rowsOf(Bm, far, 2), far ? 5 : 12, body, far, { x, nose: [x, 1.3, -4.6], tail: [x, 1.95, 14.2] }));
    const s = Math.sign(x);
    parts.push(panel([bx, 2.1], 90, [[0, 10.2, 13.8, 0.34], [2.0, 11.2, 14.1, 0.26], [3.5, 12.5, 14.4, 0.12]], C.top, C.top, far, s));
  }
  // the tailplane from boom to boom, high on the fins (two halves that lap at the middle)
  parts.push(...(far ? both([-0.04, 3.9], 0, [[0, 11.3, 13.7, 0.3], [bx + 0.1, 11.5, 13.9, 0.26]], C.top, C.bot, far) : moving(both([-0.04, 3.9], 0, [[0, 11.3, 13.7, 0.3], [bx + 0.1, 11.5, 13.9, 0.26]], C.top, C.bot, far), 0, 0.42)));
  if (!far) {          // (round 18: the wing's saddle over the hull and under each engine, housings for its flaps, tanks and rocket drums on pylons, blisters for the wheels, a sighting dome, aerials)
    parts.push(lens([[-5.6, 1.0, 0.25, 0.5, 1.65], [-3.6, 2.4, 0.55, 0.7, 1.60, 1.9], [-1.0, 3.1, 0.66, 0.75, 1.55, 1.8], [1.4, 2.7, 0.55, 0.7, 1.58, 1.8], [3.6, 1.1, 0.25, 0.5, 1.6]], 16, body, { nose: [0, 1.8, -6.8], tail: [0, 1.75, 5.4] }));
    parts.push(pod(0, 2.08, 1.6, 4.4, 0.36, C.trim, 8, 1.3), pod(0, 2.0, -4.2, -2.2, 0.30, C.radome, 8, 1.2)); for (const z of [-0.4, 5.6]) parts.push(blade(0, z > 5 ? 1.75 : 2.15, 90, z, 0.55, 0.7, C.trim)); parts.push(blade(0, -1.9, -90, 4.4, 0.45, 0.6, C.trim));
    for (const m of [1, -1]) {
      parts.push(lens([[-4.6, 0.7, 0.3, 0.4, 1.75], [-3.0, 1.35, 0.75, 0.5, 1.78, 2], [0.4, 1.4, 0.75, 0.5, 1.80, 2], [2.4, 0.8, 0.4, 0.4, 1.80]], 10, body, { x: m * bx, nose: [m * bx, 1.75, -5.4], tail: [m * bx, 1.9, 4.0] }));
      for (const [x, l] of [[9.0, 2.4], [11.6, 2.0], [14.0, 1.6]]) parts.push(pod(m * x, 1.33 + (x - 1.7) * 0.0175, 1.7 - l * 0.6, 1.7 + l * 0.42, 0.19, C.top, 6));
      parts.push(pod(m * 8.7, 0.72, -5.4, 2.4, 0.42, C.bot, 10), pod(m * 11.0, 0.86, -3.6, 0.2, 0.33, C.armour, 9)); for (const x of [8.7, 11.0]) parts.push(small(panel([m * x, x < 9 ? 1.0 : 1.1], 90, [[0, -2.6, 0.2, 0.12], [0.5, -2.2, 0.6, 0.14]], C.trim, C.trim, true)));
      parts.push(pod(m * 2.12, -0.05, -0.6, 5.4, 0.62, C.bot, 9, 0.7), blade(m * 0.7, 1.9, 75, -5.0, 0.5, 0.4, C.trim));
    }
  }
  const guns = [], G = (at, r, yaw, pitch) => { const g = turret(at, r, yaw, pitch, far, C.armour); parts.push(...g.parts.map(loose)); guns.push(g.muzzle); };
  for (const t of TURRETS_0) G(t.at, t.r, t.yaw, t.pitch);
  const tips = [tipOf(wo, 1, W), tipOf(wo, 1, W, -1)];
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.5, wingtips: tips.map(t => vec(t)), finTops: [vec([bx, 5.6, 13.6]), vec([-bx, 5.6, 13.6])], turrets: guns } };
}

// ---- the transport: unarmed, for the friends' convoy. Layout: a deep round body with an upswept tail, a high wing that
// droops, four engines hung apart from each other under it, a tail of two wide fins splayed up and out with no tailplane,
// and long blisters low on the sides for the wheels.
function transport(far) {
  const C = PAINT.transport, body = tone(C.top, C.bot), n = far ? 8 : 24, parts = [];
  const F = [[-15.4, 1.0, 0.8, 0.9, -0.5], [-14.0, 1.9, 1.75, 1.7, -0.2, 2.2], [-11.4, 2.4, 2.45, 2.2, 0, 2.3], [-4.0, 2.55, 2.6, 2.4, 0, 2.4], [5.0, 2.55, 2.6, 2.4, 0, 2.4],
    [10.0, 2.05, 2.3, 1.5, 0.4, 2.3], [14.5, 1.15, 1.45, 0.6, 1.2, 2.1], [17.2, 0.5, 0.6, 0.35, 1.85]];
  parts.push(hull(rowsOf(F, far), n, body, far, { nose: [0, -0.62, -16.3], tail: [0, 1.95, 17.9], bands: [[-99, C.radome], [-14.6, body], [10.0, C.trim], [11.4, body]] }));
  const K = [[-14.3, 0.9, 0.35, 0.3, 1.0], [-13.4, 1.5, 0.55, 0.45, 1.4], [-12.3, 1.55, 0.5, 0.4, 1.82], [-11.4, 1.0, 0.25, 0.3, 2.12]];
  parts.push(hull(rowsOf(K, far, 2), far ? 6 : 14, GLASS, far, { nose: [0, 0.85, -14.8], tail: [0, 2.28, -10.8] }));
  const wo = [1.5, 2.25], W = [[0, -4.8, 2.4, 1.15], [8.0, -2.5, 2.9, 0.75], [19.6, 1.7, 4.0, 0.22]];
  parts.push(...(far ? both(wo, -3, W, C.top, C.bot, far) : moving(both(wo, -3, W, C.top, C.bot, far), 0.42, 0)));
  const nozzles = [];
  for (const [x, y, dz] of [[6.6, 0.72, 0], [12.4, 0.5, 1.9]]) for (const s of [1, -1]) {
    const E = [[-6.2, 0.8, 0.8, 0.8, y], [-5.1, 1.0, 1.0, 1.0, y], [-2.4, 0.95, 0.95, 0.95, y], [-0.6, 0.72, 0.72, 0.72, y + 0.02], [0.4, 0.55, 0.55, 0.55, y + 0.04]].map(r => [r[0] + dz, ...r.slice(1)]);
    parts.push(hull(rowsOf(E, far, 2), far ? 5 : 14, body, far, { x: s * x, mouth: 1.5, nozzle: 0.9, bands: [[-99, C.trim], [-5.1 + dz, body], [-0.6 + dz, METAL]] }));
    nozzles.push(vec([s * x, y + 0.04, 0.4 + dz]));
    if (!far) parts.push(panel([x, y + 0.6], 90, [[0, -4.7 + dz, -0.8 + dz, 0.22], [0.75, -4.0 + dz, 0.4 + dz, 0.2]], C.top, C.top, false, s));
  }
  // the tail: two wide fins splayed up and out, and nothing else (they steer and trim between them)
  const tv = [0.5, 1.75], V = [[0, 10.6, 16.6, 0.6], [4.6, 13.4, 17.8, 0.42], [9.4, 16.4, 19.2, 0.18]], vt = tipOf(tv, 44, V);
  parts.push(...(far ? both(tv, 44, V, C.top, C.bot, far) : moving(both(tv, 44, V, C.top, C.bot, far), 0, 0.42)));
  for (const x of [2.45, -2.45]) {
    const Bl = [[-3.4, 0.35, 0.35, 0.35, -1.65], [-1.6, 0.8, 0.75, 0.75, -1.65, 2.6], [3.2, 0.8, 0.75, 0.75, -1.6, 2.6], [5.4, 0.35, 0.35, 0.35, -1.45]];
    parts.push(hull(far ? full([Bl[1], Bl[2]]) : rowsOf(Bl, false, 2), far ? 5 : 12, C.bot, far, { x, nose: [x, -1.6, -4.4], tail: [x, -1.35, 6.8] }));
  }
  if (!far) {          // (round 18: the wing's saddle, the root the tail grows out of, flap housings, domes, aerials, strakes under the ramp, wing tips)
    parts.push(lens([[-7.6, 1.2, 0.3, 0.6, 2.1], [-5.0, 2.5, 0.66, 0.8, 2.05, 1.9], [-1.8, 3.4, 0.82, 0.9, 2.0, 1.8], [1.4, 3.1, 0.70, 0.8, 2.02, 1.8], [4.2, 1.2, 0.35, 0.5, 2.2]], 18, body, { nose: [0, 2.35, -9.4], tail: [0, 2.35, 6.6] }));
    parts.push(lens([[9.4, 0.9, 0.3, 0.5, 1.8], [12.0, 1.7, 0.55, 0.6, 1.8, 1.9], [14.6, 1.5, 0.5, 0.5, 1.9, 1.9], [17.0, 0.6, 0.25, 0.3, 2.0]], 14, body, { nose: [0, 2.0, 7.6], tail: [0, 2.05, 18.6] }));
    parts.push(pod(0, 2.55, -10.0, -6.6, 0.42, C.radome, 9, 1.25), pod(0, -2.2, -8.6, -6.4, 0.34, C.radome, 8, 1.2)); for (const z of [-5.4, 7.6]) parts.push(blade(0, z > 0 ? 2.35 : 2.75, 90, z, 0.6, 0.8, C.top)); for (const z of [-11.4, -2.0]) parts.push(blade(0, -2.15, -90, z, 0.5, 0.7, C.bot));
    for (const m of [1, -1]) {
      for (const [x, z, l, r] of [[4.4, 2.6, 2.6, 0.24], [9.5, 3.0, 2.4, 0.2], [15.2, 3.5, 2.0, 0.16], [18.2, 3.8, 1.6, 0.12]]) parts.push(pod(m * x, 1.96 - (x - 1.5) * 0.0524, z - l * 0.62, z + l * 0.5, r, C.top, 6));
      parts.push(pod(m * 21.1, 1.22, 0.9, 4.7, 0.15, C.trim, 7), small(panel([0.95, -0.35], -62, [[0, 8.6, 12.4, 0.1], [0.7, 10.2, 12.6, 0.05]], C.bot, C.bot, true, m)));
    }
  }
  const tips = [tipOf(wo, -3, W), tipOf(wo, -3, W, -1)];
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.45, wingtips: tips.map(t => vec(t)), finTop: vec([0, 2.2, 17.0]), finTops: [vec(vt), vec([-vt[0], vt[1], vt[2]])] } };
}

// ---- round 12: what the submarine sends (src/winged.js): a small unmanned aircraft with a warhead. Straight wings half way
// along a round body, an intake under its belly, three fins; sea-dark on top, so that it is hard to see from above.
// (round 22: built again. A blade of a body, sharp down both sides, with a slanting window for its eye, the mouth of its engine on its back, wings swept
// back that unfolded from knuckles at their roots, two fins leaning out and two small ones under it, and the scorched ring its booster fell from.)
function winged(far) {
  const C = PAINT.winged, body = halves(C.top, C.bot), n = far ? 6 : 20, parts = [];
  const F = [[-6.0, 0.36, 0.20, 0.22, -0.16, 1.5], [-5.2, 0.60, 0.40, 0.36, -0.10, 1.5], [-3.8, 0.84, 0.60, 0.48, -0.03, 1.55], [-1.4, 0.94, 0.68, 0.54, 0, 1.65],
    [2.2, 0.92, 0.66, 0.54, 0, 1.7], [4.2, 0.72, 0.56, 0.48, 0.02, 1.85], [5.4, 0.50, 0.48, 0.44, 0.04, 2], [6.2, 0.42, 0.42, 0.42, 0.04, 2]];
  parts.push(hull(far ? full([F[1], F[3], F[4], F[7]]) : rowsOf(F, false, 2), n, body, far, { edge: true, nose: [0, -0.22, -6.75], nozzle: 0.7, bands: far ? [[-99, C.radome], [-1.4, body]] : [[-99, C.radome], [-4.5, body], [5.4, METAL]] }));
  // the mouth on its back, and the long fairing behind it
  const I = [[-1.9, 0.40, 0.24, 0.3, 0.66, 3.2], [-0.8, 0.48, 0.34, 0.3, 0.60, 2.8], [1.4, 0.42, 0.28, 0.3, 0.54, 2.4], [3.6, 0.24, 0.12, 0.2, 0.52, 2.2]];
  parts.push(hull(far ? full([I[0], I[2]]) : rowsOf(I, false, 2), far ? 5 : 14, C.top, far, { mouth: 0.9, tail: [0, 0.52, 5.0] }));
  const wo = [0.66, 0.04], W = [[0, -1.9, 1.3, 0.24], [0.8, -1.0, 1.25, 0.20], [4.55, 1.35, 2.15, 0.06]];
  parts.push(...(far ? both(wo, -2, W, C.top, C.bot, far) : moving(both(wo, -2, W, C.top, C.bot, far), 0.3, 0.1)));
  const V = [[0, 4.0, 5.95, 0.16], [1.55, 5.25, 6.35, 0.06]], cant = 52, tip = () => [0.32 + Math.cos(cant * DEG) * 1.55, 0.26 + Math.sin(cant * DEG) * 1.55];
  parts.push(...(far ? both([0.32, 0.26], cant, V, C.top, C.top, far) : moving(both([0.32, 0.26], cant, V, C.top, C.top, far), 0.1, 0.25)));
  if (!far) {
    parts.push(...both(tip(), cant, [[0, 5.25, 6.35, 0.062], [0.34, 5.55, 6.42, 0.03]], C.trim, C.trim, true).map(small));          // (their tips orange: a crew must see it on the deck)
    parts.push(...both([0.34, -0.22], -40, [[0, 4.5, 5.9, 0.10], [0.85, 5.35, 6.1, 0.04]], C.top, C.bot, true).map(small));
    // the slanting window its eye looks out of, and the ball in it; the plate that lies under the mouth on its back
    parts.push(lens([[-6.1, 0.13, 0.05, 0.10, -0.30], [-5.7, 0.21, 0.06, 0.15, -0.36], [-5.1, 0.22, 0.06, 0.13, -0.42], [-4.7, 0.12, 0.05, 0.06, -0.44]], 10, GLASS, { nose: [0, -0.28, -6.35], tail: [0, -0.44, -4.4] }));
    parts.push(small(panel([-0.42, 0.62], 0, [[0, -2.5, -1.4, 0.03], [0.84, -2.5, -1.4, 0.03]], METAL_GREY, C.top, true)));
    // the ring the booster was clamped to, a collar of stubs on it; a warning line in orange round the body
    parts.push(small(hull(full([[5.62, 0.52, 0.51, 0.49, 0.04], [5.78, 0.55, 0.54, 0.52, 0.04], [5.96, 0.51, 0.50, 0.49, 0.04]]), 16, METAL_GREY, false)));
    // aerials: a blade behind the mouth, two under the belly, a flat blister that measures its height
    parts.push(blade(0, 0.72, 90, 2.5, 0.34, 0.42, C.radome), blade(0, -0.5, -90, -2.7, 0.24, 0.32, C.radome), pod(0, -0.50, -0.6, 1.2, 0.20, C.radome, 8, 1.5), pod(0, 0.62, -4.5, -3.0, 0.10, C.top, 6, 1.6));
    for (const m of [1, -1]) {
      parts.push(pod(m * 0.98, 0.03, -1.9, 1.6, 0.17, C.top, 8, 0.9), pod(m * 0.56, -0.38, -3.9, 4.0, 0.085, C.bot, 6), pod(m * 0.62, 0.40, -3.2, -0.6, 0.05, C.top, 5));          // (the knuckle its wing unfolded on; a pipe for the wires down each flank)
      parts.push(pod(m * 2.4, -0.10, 0.9, 1.95, 0.06, C.top, 5), pod(m * 5.18, -0.12, 1.2, 2.45, 0.05, C.trim, 5));
      for (let k = 0; k < 3; k++) { const a = (20 + k * 60) * DEG; parts.push(pod(m * Math.cos(a) * 0.53, 0.04 + Math.sin(a) * 0.52, 5.55, 6.02, 0.05, METAL_GREY, 5)); }
    }
  }
  const tips = [tipOf(wo, -2, W), tipOf(wo, -2, W, -1)];
  return { parts, scale: 1, anchors: { nozzles: [vec([0, 0.04, 6.2])], nozzleRadius: 0.32, wingtips: tips.map(t => vec(t)) } };
}
// ---- two helicopters (src/heli.js flies them; their rotors are drawn by src/foe-moving.js). The slim one: two seats one behind the
// other under stepped flat panes, stub wings that carry rocket drums, a chin gun, and a fan shut inside its tail fin.
function heli(far) {
  const C = PAINT.heli, body = tone(C.top, C.bot), n = far ? 6 : 18, parts = [];
  const F = [[-6.1, 0.3, 0.3, 0.3, -0.55], [-5.2, 0.5, 0.5, 0.55, -0.45, 2.4], [-3.4, 0.62, 0.8, 0.85, -0.25, 2.6], [-1.2, 0.72, 1.15, 0.95, -0.05, 2.7], [1.4, 0.74, 1.2, 0.9, 0.05, 2.6], [3.4, 0.5, 0.75, 0.55, 0.35, 2.3], [6.2, 0.28, 0.36, 0.3, 0.6], [9.2, 0.2, 0.26, 0.24, 0.85]];
  parts.push(hull(rowsOf(F, far, 2), n, body, far, { nose: [0, -0.62, -6.6], tail: [0, 0.9, 9.6], bands: [[-99, C.radome], [-5.4, body]] }));
  // the canopy: two steps of flat panes
  for (const [z0, z1, y, h, w] of [[-4.7, -3.0, 0.0, 0.72, 0.5], [-3.1, -0.9, 0.35, 0.92, 0.56]]) parts.push(hull(far ? full([[z0 + 0.5, w * 0.9, h * 0.8, 0.4, y, 3], [z1, w, h, 0.4, y, 3]]) : full([[z0, w * 0.75, h * 0.25, 0.4, y, 3.4], [z0 + 0.75, w * 0.98, h * 0.92, 0.4, y, 3.4], [z1 - 0.2, w, h, 0.4, y, 3.4], [z1, w * 0.96, h * 0.9, 0.4, y, 3.4]]), far ? 5 : 12, C.glass, far));
  // engines either side of the mast, the mast itself, their pipes turned up and out
  for (const s of [1, -1]) parts.push(hull(far ? full([[-1.0, 0.42, 0.42, 0.4, 1.05], [2.2, 0.36, 0.36, 0.3, 1.05]]) : rowsOf([[-1.3, 0.36, 0.36, 0.36, 1.05, 2.4], [-0.4, 0.46, 0.46, 0.42, 1.05, 2.6], [1.6, 0.44, 0.42, 0.4, 1.05, 2.6], [2.5, 0.32, 0.32, 0.3, 1.12]], false, 2), far ? 5 : 12, body, far, { x: s * 0.86, mouth: 0.5, nozzle: 0.45, bands: [[-99, C.trim], [-0.4, body], [1.9, METAL]] }));
  parts.push(hull(far ? full([[-0.8, 0.3, 0.3, 0.3, 1.5], [1.2, 0.26, 0.26, 0.26, 1.5]]) : rowsOf([[-1.1, 0.26, 0.2, 0.3, 1.45, 2.4], [0, 0.4, 0.42, 0.3, 1.5, 2.4], [1.6, 0.22, 0.2, 0.3, 1.45, 2.4]], false, 2), far ? 5 : 10, C.trim, far));
  const wo = [0.6, -0.1], W = [[0, -0.6, 0.9, 0.24], [2.3, -0.3, 0.75, 0.16]];
  parts.push(...both(wo, -8, W, C.top, C.bot, far));
  for (const s of [1, -1]) for (const [x, y, r] of far ? [[1.9, -0.72, 0.34]] : [[1.5, -0.62, 0.3], [2.35, -0.72, 0.3]]) parts.push(hull(full([[-1.15, r * 0.94, r * 0.94, r * 0.94, y], [-1.0, r, r, r, y], [0.9, r, r, r, y], [1.05, r * 0.7, r * 0.7, r * 0.7, y]]), far ? 5 : 12, C.trim, far, { x: s * x, mouth: 0.22 }));
  // the tail: a tall fin with the ring of a fan in it, a small plane across
  const V = [[0, 7.6, 9.9, 0.34], [1.2, 8.1, 10.2, 0.4], [2.6, 9.1, 10.7, 0.2]];
  parts.push(panel([0, 0.5], 90, V, C.top, C.top, far, 1), ...both([0.15, 0.75], 0, [[0, 6.4, 7.4, 0.16], [1.7, 6.7, 7.5, 0.1]], C.top, C.bot, far));
  if (!far) {
    for (const s of [1, -1]) parts.push(hull(full([[-0.16, 0.3, 0.3, 0.3, 0], [0, 0.72, 0.72, 0.72, 0]]).map(r => r), 14, DARK, true));
    for (let k = parts.length - 2, s = 1; k < parts.length; k++, s = -1) { const P = parts[k]; for (let i = 0; i < P.p.length; i += 3) { const [x, y, z] = [P.p[i], P.p[i + 1], P.p[i + 2]]; P.p[i] = s * (0.24 + (z < 0 ? 0 : 0)) + z * 0.05; P.p[i + 1] = y + 1.55; P.p[i + 2] = x + 9.15; } }
    // the chin gun, wheels on short legs, a sight on its nose
    parts.push(hull(full([[-0.5, 0.26, 0.2, 0.26, -1.25], [0.3, 0.32, 0.25, 0.3, -1.25]]).map(r => [r[0] - 3.6, ...r.slice(1)]), 10, C.trim, false), hull([[-6.0, 0.05, 0.05, 0.05, -1.36], [-4.0, 0.08, 0.08, 0.08, -1.32]], 6, DARK, true), hull(full([[-5.9, 0.2, 0.2, 0.2, -1.05], [-5.4, 0.26, 0.26, 0.26, -1.05]]), 8, C.radome, false));
    for (const s of [1, -1]) parts.push(hull(full([[-2.0, 0.06, 0.24, 0.24, -1.55], [-1.6, 0.12, 0.36, 0.36, -1.55], [-1.2, 0.06, 0.24, 0.24, -1.55]]), 10, DARK, false, { x: s * 1.0 }), panel([0.5, -0.6], -58, [[0, -1.8, -1.4, 0.14], [1.0, -1.75, -1.45, 0.1]], C.trim, C.trim, false, s));
  }
  if (!far) {          // (round 19: the deck the engines lie on, the shaft's cover down the tail, bays along its flanks, the mast with its hub and the sight on top, wire cutters, a skid under the fin, two small missiles on each tip)
    parts.push(lens([[-1.7, 0.45, 0.25, 0.4, 0.85], [-0.6, 1.05, 0.36, 0.5, 0.9, 2.2], [1.4, 1.02, 0.36, 0.5, 0.9, 2.2], [2.8, 0.5, 0.25, 0.4, 0.85]], 12, body, { nose: [0, 0.9, -2.4], tail: [0, 0.95, 4.0] }));
    parts.push(lens([[2.6, 0.13, 0.12, 0.2, 1.06], [3.4, 0.17, 0.17, 0.2, 0.98], [6.4, 0.14, 0.14, 0.2, 0.94], [7.6, 0.10, 0.10, 0.2, 1.02]], 7, C.trim, { nose: [0, 1.1, 2.1], tail: [0, 1.05, 8.3] }));
    parts.push(small(panel([0, 1.6], 90, [[0, -0.14, 0.34, 0.26], [0.62, -0.02, 0.22, 0.2]], DARK, DARK, true)), pod(0, 2.06, -0.46, 0.66, 0.15, DARK, 8, 2.2), pod(0, 2.42, -0.24, 0.44, 0.25, C.radome, 9, 1.1));
    parts.push(blade(0, 1.18, 90, -2.0, 0.42, 0.24, C.trim), blade(0, -1.02, -90, -5.0, 0.3, 0.22, C.trim), blade(0, 0.62, -90, 8.7, 0.62, 0.4, C.trim), blade(0, -0.62, -90, 3.6, 0.32, 0.4, C.trim));
    for (const m of [1, -1]) {
      parts.push(pod(m * 0.68, -0.58, -4.4, 1.9, 0.30, C.bot, 9, 0.7), pod(m * 0.42, 0.55, 3.0, 4.6, 0.14, C.trim, 6));
      for (const y of [-0.32, -0.56]) parts.push(pod(m * 3.0, y, -1.05, 0.72, 0.075, METAL_GREY, 6));
      parts.push(small(panel([m * 2.86, -0.6], 90, [[0, -0.45, 0.35, 0.1], [0.36, -0.45, 0.35, 0.1]], C.trim, C.trim, true)));
    }
  }
  return { parts, scale: 1, anchors: { nozzles: [vec([0.95, 1.2, 2.6]), vec([-0.95, 1.2, 2.6])], nozzleRadius: 0.16, wingtips: [vec([2.9, -0.45, 0.2]), vec([-2.9, -0.45, 0.2])], finTop: vec([0, 3.1, 10.2]), rockets: [[1.9, -0.7, -1.4], [-1.9, -0.7, -1.4]], gun: [0, -1.36, -6.0] } };
}
// The fat one, a carrier: a deep belly with a ramp, and two rotors side by side out on braced arms, an engine under each.
function lifter(far) {
  const C = PAINT.lifter, body = tone(C.top, C.bot), n = far ? 7 : 20, parts = [];
  const F = [[-8.0, 0.8, 0.7, 0.7, -0.5], [-7.0, 1.4, 1.35, 1.3, -0.25, 2.5], [-5.2, 1.75, 1.8, 1.7, 0, 2.9], [4.0, 1.8, 1.85, 1.75, 0, 3], [6.6, 1.35, 1.5, 0.9, 0.35, 2.6], [10.4, 0.5, 0.7, 0.4, 1.15, 2.2]];
  parts.push(hull(rowsOf(F, far, 2), n, body, far, { nose: [0, -0.6, -8.5], tail: [0, 1.3, 11.0], bands: [[-99, body], [6.6, C.trim], [7.4, body]] }));
  parts.push(hull(far ? full([[-7.4, 1.0, 0.7, 0.3, 0.55], [-5.4, 1.3, 0.75, 0.3, 1.25]]) : full([[-8.0, 0.75, 0.3, 0.45, 0.15, 3], [-7.3, 1.22, 0.62, 0.5, 0.45, 3.2], [-6.2, 1.5, 0.74, 0.6, 1.04, 3.2], [-5.0, 1.42, 0.5, 0.5, 1.56, 3]]), far ? 6 : 14, C.glass, far));
  const wo = [1.5, 1.35], W = [[0, -1.7, 1.5, 0.6], [6.9, -0.9, 1.1, 0.42]];
  parts.push(...both(wo, 4, W, C.top, C.bot, far));
  for (const s of [1, -1]) {
    if (!far) parts.push(panel([1.6, -1.1], 24, [[0, -0.5, 0.5, 0.2], [6.5, -0.3, 0.35, 0.16]], C.trim, C.trim, false, s));          // (the brace under the arm)
    parts.push(hull(far ? full([[-2.2, 0.75, 0.75, 0.7, 1.75], [2.6, 0.5, 0.5, 0.5, 1.8]]) : rowsOf([[-2.6, 0.6, 0.6, 0.6, 1.7, 2.4], [-1.4, 0.85, 0.85, 0.8, 1.7, 2.6], [1.4, 0.8, 0.85, 0.75, 1.7, 2.6], [3.0, 0.45, 0.45, 0.45, 1.8]], false, 2), far ? 5 : 14, body, far, { x: s * 8.3, mouth: 0.7, nozzle: 0.7, bands: [[-99, C.trim], [-1.4, body], [2.2, METAL]] }));
    parts.push(hull(full([[-0.6, 0.5, 1.1, 0.7, 2.3], [0.6, 0.5, 1.1, 0.7, 2.3]]), far ? 5 : 10, C.trim, true, { x: s * 8.3 }));
    parts.push(panel([0.4, 1.5], 62, [[0, 7.6, 10.8, 0.4], [3.9, 9.4, 11.4, 0.2]], C.top, C.bot, far, s));
    if (!far) { for (const z of [-5.4, 2.6]) parts.push(panel([1.5, -1.45], -90, [[0, z - 0.12, z + 0.12, 0.12], [0.62, z - 0.1, z + 0.1, 0.1]], C.trim, C.trim, true, s), hull(full([[z - 0.6, 0.1, 0.3, 0.3, -2.05], [z, 0.2, 0.55, 0.55, -2.05], [z + 0.6, 0.1, 0.3, 0.3, -2.05]]), 10, DARK, false, { x: s * 1.55 }));
      for (let k = 0; k < 5; k++) parts.push(hull(full([[-3.6 + k * 1.5, 0.2, 0.24, 0.24, 0.35], [-3.0 + k * 1.5, 0.2, 0.24, 0.24, 0.35]]), 8, C.glass, true, { x: s * 1.63 })); }
  }
  if (!far) {          // (round 19: the arms grow out of its back, the wheels hang from bays on its flanks, masts and hubs under the rotors, a filling probe, the ball it sees with, strakes by the ramp)
    parts.push(lens([[-3.0, 1.0, 0.25, 0.5, 1.45], [-1.6, 2.2, 0.48, 0.6, 1.42, 2], [0.4, 2.5, 0.5, 0.6, 1.42, 1.9], [2.0, 1.9, 0.42, 0.5, 1.42, 1.9], [3.6, 0.8, 0.25, 0.4, 1.45]], 14, body, { nose: [0, 1.6, -4.2], tail: [0, 1.6, 5.2] }));
    parts.push(pod(0, 1.98, 1.9, 4.8, 0.26, C.trim, 8, 1.3), pod(0, -1.32, -8.35, -7.2, 0.3, C.radome, 9), blade(0, 1.72, 90, -4.0, 0.5, 0.6, C.trim), blade(0, 1.72, 90, 5.4, 0.45, 0.5, C.trim), blade(0, -1.66, -90, -3.4, 0.4, 0.5, C.trim));
    parts.push(small(hull(full([[-9.3, 0.045, 0.045, 0.045, -0.3], [-8.7, 0.06, 0.06, 0.06, -0.3], [-6.4, 0.085, 0.085, 0.085, -0.2]]), 6, METAL_GREY, true, { x: 0.95 })));
    for (const m of [1, -1]) {
      for (const [z0, z1] of [[-6.6, -4.0], [0.6, 5.0]]) parts.push(pod(m * 1.62, -1.32, z0, z1, 0.52, body, 10, 0.85));
      parts.push(small(panel([m * 8.3, 2.7], 90, [[0, -0.3, 0.3, 0.34], [0.72, -0.16, 0.16, 0.24]], DARK, DARK, true)), pod(m * 8.3, 3.48, -0.62, 0.62, 0.17, DARK, 8, 2));
      parts.push(lens([[-1.4, 0.5, 0.3, 0.3, 1.72], [-0.6, 1.25, 0.42, 0.4, 1.72, 2], [0.7, 1.25, 0.42, 0.4, 1.72, 2], [1.5, 0.5, 0.3, 0.3, 1.72]], 10, body, { x: m * 7.7, nose: [m * 7.8, 1.72, -2.1], tail: [m * 7.8, 1.72, 2.2] }));
      parts.push(small(panel([0.72, -0.55], -62, [[0, 5.0, 7.3, 0.1], [0.42, 6.0, 7.5, 0.05]], C.top, C.top, true, m)), pod(m * 1.2, 1.25, 6.4, 8.6, 0.2, C.trim, 7));
    }
  }
  return { parts, scale: 1, anchors: { nozzles: [vec([8.3, 1.8, 3.0]), vec([-8.3, 1.8, 3.0])], nozzleRadius: 0.22, wingtips: [vec([9.2, 1.7, 0]), vec([-9.2, 1.7, 0])], finTop: vec([0, 4.6, 11.0]) } };
}
// ---- round 21: the skimmer (src/skimmer.js flies it): it lives a few metres over the sea, on the air it squeezes under itself. Layout: two boats
// side by side with a broad thick wing between them and a short drooping one outside each; the crew in a pod of their own on the middle line; four
// engines on a bar between the bows, blowing in under the wing; launch boxes with orange lids leaning on its back; on each stern a fin that leans
// out, and on top of each fin half a tailplane pointing outward. Rust-red below the waterline. (Each boat is two closed parts, a bow and a narrower
// stern that comes out of its step: that is where it breaks.)
export const SKIMMER_TURRETS = [{ at: [8.4, 1.35, 9.6], r: 0.92, yaw: 180, pitch: 12, swing: 150, low: -8, high: 76 }, { at: [-8.4, 1.35, 9.6], r: 0.92, yaw: 180, pitch: 12, swing: 150, low: -8, high: 76 }];
export const SKIMMER_TUBES = [[3.0, 3.55, -5.2], [-3.0, 3.55, -5.2], [5.55, 3.55, -5.2], [-5.55, 3.55, -5.2]], KEEL = 3.25;          // (where a missile leaves; and how far its keels hang under its middle, m)
function skimmer(far) {
  const C = PAINT.skimmer, body = tone(C.top, C.bot), boat = tone(C.top, C.keel), n = far ? 6 : 20, parts = [], hx = 8.4;
  const F = [[-20.4, 0.5, 0.62, 0.45, -0.05, 2.1], [-18.4, 1.1, 1.05, 1.2, -0.4, 2.3], [-14.4, 1.62, 1.42, 1.95, -0.75, 2.7], [-6.0, 1.86, 1.58, 2.35, -0.9, 3.1], [3.6, 1.86, 1.58, 2.35, -0.9, 3.2]];
  const A = [[2.6, 1.5, 1.42, 1.5, -0.8, 3], [8.0, 1.42, 1.4, 1.35, -0.6, 2.9], [14.0, 1.0, 1.15, 0.8, -0.05, 2.5], [19.4, 0.5, 0.6, 0.4, 0.55, 2.2]];
  for (const s of [1, -1]) {
    parts.push(hull(rowsOf(F, far), n, boat, far, { x: s * hx, nose: [s * hx, 0.25, -21.8], bands: [[-99, C.radome], [-19.6, boat]] }));
    parts.push(hull(rowsOf(A, far, 2), n, boat, far, { x: s * hx, tail: [s * hx, 0.85, 21.6] }));
  }
  // the wing between them, that it rides on, and the short ones outside
  parts.push(...both([-0.04, 0.75], 0, [[0, -6.8, 10.6, 1.55], [hx, -6.4, 10.0, 1.35]], C.top, C.bot, far));
  const wo = [hx + 1.3, 0.55], W = [[0, -5.2, 7.4, 1.05], [5.6, -2.6, 7.2, 0.72], [12.4, 1.4, 6.8, 0.26]], tip = tipOf(wo, 6, W);
  parts.push(...(far ? both(wo, 6, W, C.top, C.bot, far) : moving(both(wo, 6, W, C.top, C.bot, far), 0.42, 0)));
  parts.push(...both([tip[0] - 0.1, tip[1] + 0.1], -76, [[0, 1.7, 6.8, 0.26], [2.9, 3.6, 7.3, 0.1]], C.top, C.lid, far));
  // the pod with the crew in it
  const P = [[-17.6, 0.5, 0.5, 0.5, 1.15], [-16.2, 1.08, 0.98, 0.95, 1.3, 2.3], [-13.4, 1.42, 1.32, 1.25, 1.5, 2.6], [-8.0, 1.46, 1.42, 1.3, 1.62, 2.8], [-2.0, 1.25, 1.15, 1.0, 1.75, 2.6], [4.6, 0.66, 0.6, 0.5, 1.9]];
  parts.push(hull(rowsOf(P, far), far ? 6 : 18, body, far, { nose: [0, 1.0, -18.5], tail: [0, 2.0, 7.4], bands: [[-99, C.radome], [-16.6, body]] }));
  const K = [[-16.4, 0.72, 0.25, 0.3, 1.85, 3], [-15.5, 1.05, 0.5, 0.4, 2.2, 3], [-14.0, 1.12, 0.5, 0.4, 2.56, 3], [-12.9, 0.75, 0.25, 0.3, 2.72, 2.5]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 14, GLASS, far, { nose: [0, 1.7, -16.9], tail: [0, 2.85, -12.1] }));
  // the bar between the bows and its four engines
  parts.push(...both([1.2, 0.95], -3, [[0, -13.6, -11.2, 0.5], [5.9, -13.2, -11.0, 0.42]], C.top, C.bot, far));
  const nozzles = [], y = -0.35;
  for (const x of [5.45, 2.85, -2.85, -5.45]) {
    const E = [[-15.2, 0.84, 0.84, 0.84, y], [-14.0, 1.1, 1.1, 1.1, y], [-11.0, 1.06, 1.06, 1.06, y], [-9.0, 0.82, 0.82, 0.82, y - 0.05], [-7.9, 0.64, 0.64, 0.64, y - 0.1]];
    parts.push(hull(rowsOf(E, far, 2), far ? 5 : 14, body, far, { x, mouth: 1.6, nozzle: 1.1, bands: [[-99, C.lid], [-14.6, C.trim], [-13.9, body], [-9.0, METAL]] })); nozzles.push(vec([x, y - 0.1, -7.9]));
  }
  // the launch boxes on its back: two tubes in each, their orange lids toward the bows
  for (const [x] of SKIMMER_TUBES) {
    const s = Math.sign(x) * 0.0;
    for (const d of far ? [0] : [-0.52, 0.52]) parts.push(hull(full([[-5.0, far ? 1.02 : 0.52, 0.55, 0.55, 3.5, far ? 4 : 2.6], [-4.6, far ? 1.02 : 0.52, 0.55, 0.55, 3.42, far ? 4 : 2.6], [2.8, far ? 1.02 : 0.52, 0.55, 0.55, 2.05, far ? 4 : 2.6]]), far ? 4 : 9, C.trim, true, { x: x + d + s, nose: [x + d, 3.52, -5.12], bands: [[-99, C.lid], [-4.7, C.trim]] }));
    if (!far) parts.push(small(panel([x, 1.3], 90, [[0, -4.4, -2.2, 0.9], [1.8, -4.2, -2.6, 0.8]], C.trim, C.trim, true)));
  }
  // the fins, leaning out, and half a tailplane on each
  const fo = [hx, 0.75], V = [[0, 11.6, 20.0, 0.95], [4.8, 15.0, 20.9, 0.66], [9.3, 17.7, 21.7, 0.4]], ft = tipOf(fo, 79, V), T = [[-0.7, 17.3, 21.8, 0.42], [1.2, 17.7, 21.9, 0.42], [6.2, 19.7, 22.5, 0.15]];
  parts.push(...both(fo, 79, V, C.top, C.top, far)); parts.push(...(far ? both([ft[0], ft[1]], 5, T, C.top, C.bot, far) : moving(both([ft[0], ft[1]], 5, T, C.top, C.bot, far), 0, 0.42)));
  if (!far) {          // spray rails down both sides of each boat, the wing's fairings into them, a mast with its radar, hatches, bollards, aerials, doors for the wheels it is hauled ashore on
    parts.push(lens([[-8.4, 1.3, 0.3, 0.6, 1.55], [-5.4, 2.2, 0.62, 0.8, 1.6, 2], [0.4, 2.4, 0.62, 0.8, 1.6, 2], [7.0, 1.4, 0.4, 0.5, 1.6]], 14, body, { nose: [0, 1.7, -10.0], tail: [0, 1.6, 11.4] }));
    parts.push(small(panel([0, 3.0], 90, [[0, -7.6, -5.6, 0.5], [2.6, -6.6, -5.5, 0.3]], C.trim, C.trim, true)), pod(0, 5.9, -7.4, -4.8, 0.52, C.radome, 10, 2.3), pod(0, 0.55, -18.9, -17.1, 0.36, DARK, 9));
    parts.push(blade(0.5, 2.8, 84, -10.6, 1.5, 0.35, C.trim), blade(-0.7, 2.85, 96, -9.4, 1.1, 0.35, C.trim), blade(0, 2.6, 90, 2.6, 0.8, 0.7, C.trim));
    for (const m of [1, -1]) {
      for (const [x, out] of [[hx + 1.5, -24], [hx - 1.5, 204]]) parts.push(small(panel([m * x, -1.75], m > 0 ? out : 180 - out, [[0, -17.4, 3.4, 0.16], [0.5, -15.2, 3.4, 0.08]], C.keel, C.keel, true)));
      parts.push(lens([[-6.2, 0.8, 0.3, 0.6, 0.4], [-3.4, 1.7, 0.62, 0.7, 0.42, 2], [2.4, 1.7, 0.62, 0.7, 0.42, 2], [6.4, 0.8, 0.3, 0.5, 0.4]], 10, body, { x: m * (hx + 0.9), nose: [m * (hx + 0.9), 0.5, -7.8], tail: [m * (hx + 0.9), 0.5, 9.0] }));
      for (const [x, l] of [[12.0, 2.6], [15.2, 2.2], [18.4, 1.7]]) parts.push(pod(m * x, 0.2 + (x - 9.7) * 0.105, 7.1 - l * 0.6, 7.1 + l * 0.42, 0.21, C.top, 6));
      for (const x of [2.2, 4.4, 6.4]) parts.push(pod(m * x, 0.1, 8.4, 11.6, 0.26, C.top, 6));
      parts.push(pod(m * hx, 0.78, -17.0, -14.4, 0.42, C.trim, 8, 1.6), pod(m * hx, 0.72, -10.6, -7.8, 0.46, C.trim, 8, 1.7), pod(m * (hx - 0.6), 0.92, -19.0, -18.3, 0.16, DARK, 6), pod(m * (hx + 0.6), 0.92, -19.0, -18.3, 0.16, DARK, 6), blade(m * hx, 0.75, 90, -12.4, 0.9, 0.3, C.trim));
      for (const z of [-13.4, 0.8]) parts.push(small(panel([m * (hx + 1.72), -1.3], 90, [[0, z - 1.3, z + 1.3, 0.24], [1.15, z - 1.3, z + 1.3, 0.24]], C.trim, C.trim, true)));
      parts.push(pod(m * (ft[0] + 0.1), ft[1] + 0.1, 16.6, 22.8, 0.34, C.trim, 8), small(panel([m * 2.85, 0.5], -90, [[0, -13.0, -9.6, 0.3], [0.5, -13.0, -9.8, 0.3]], C.trim, C.trim, true)), small(panel([m * 5.45, 0.4], -90, [[0, -13.0, -9.6, 0.3], [0.5, -13.0, -9.8, 0.3]], C.trim, C.trim, true)));
    }
  }
  const guns = []; for (const t of SKIMMER_TURRETS) { const g = turret(t.at, t.r, t.yaw, t.pitch, far, C.armour); parts.push(...g.parts.map(loose)); guns.push(g.muzzle); }
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.55, wingtips: [vec([tip[0] + 0.4, tip[1], tip[2]]), vec([-tip[0] - 0.4, tip[1], tip[2]])], finTops: [vec(ft), vec([-ft[0], ft[1], ft[2]])], turrets: guns, tubes: SKIMMER_TUBES } };
}
// Where their rotors turn: [x, y, z, radius]
export const ROTORS = { heli: [[0, 2.05, 0.1, 7.4]], lifter: [[8.3, 3.5, 0, 7.9], [-8.3, 3.5, 0, 7.9]] };
// A turning rotor, 1 m in radius: a faint disc with five darker blurs of blades in it, a pale ring where the tips go, and a hub. (RGBA corners.)
export function buildRotor(blades = 5) {
  const pos = [], col = [], idx = [], N = blades * 6, R = [0, 0.1, 0.93, 0.965, 1], A = [0.95, 0.3, 0.14, 0.15, 0];
  for (let k = 0; k < N; k++) for (let r = 0; r < R.length; r++) { const a = k / N * Math.PI * 2, on = k % 6 === 0 ? 1 : k % 6 === 1 ? 0.4 : 0, rim = r === 3; pos.push(Math.cos(a) * R[r], 0.05 * R[r] * R[r], Math.sin(a) * R[r]); const c = rim ? 0.34 : 0.03; col.push(c, c, c * 0.92, r === 4 ? 0 : A[r] + on * 0.62 * (rim ? 0.3 : 1)); }
  for (let k = 0; k < N; k++) for (let r = 0; r + 1 < R.length; r++) { const a = k * R.length + r, b = ((k + 1) % N) * R.length + r; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export const GUNSHIP_TURRETS = TURRETS_0.map(t => ({ ...t, at: t.at.map(v => v * GUNSHIP_GROWN), r: t.r * GUNSHIP_GROWN }));
const grown = (m, k) => { const big = q => (q?.isVector3 ? q.clone().multiplyScalar(k) : Array.isArray(q) ? q.map(big) : typeof q === 'number' ? q * k : q); m.scale *= k; for (const n in m.anchors) if (n !== 'turrets') m.anchors[n] = big(m.anchors[n]); if (m.anchors.turrets) m.anchors.turrets = m.anchors.turrets.map(t => (t?.isVector3 || Array.isArray(t) ? big(t) : typeof t === 'object' ? Object.fromEntries(Object.entries(t).map(([n, v]) => [n, v?.isVector3 && v.length() > 1.001 || n === 'at' || n === 'pos' ? big(v) : v])) : t)); return m; };
const MAKERS = { fighter: far => fighter(far, false), ace: far => fighter(far, true), heavy, drone, jammer, gunship: far => grown(gunship(far), GUNSHIP_GROWN), transport, winged, heli, lifter, skimmer };
// (a mesh of each is made at the start and draws nothing until one is sent up; the transport flies for the friends' side)
export const ENEMY_KINDS = ['fighter', 'ace', 'heavy', 'drone', 'jammer', 'gunship', 'transport', 'winged', 'heli', 'lifter', 'skimmer'];
export const ENEMY_LIMITS = { fighter: [5200, 300], ace: [5200, 300], heavy: [6000, 400], drone: [2600, 150], jammer: [6000, 450], gunship: [6000, 550], transport: [6000, 550], winged: [2800, 150], heli: [4000, 450], lifter: [4500, 500], skimmer: [8000, 700] };      // triangles: close, far

// One merged mesh for a kind of enemy: far = false the close-up shape, true the far-off one.
// bare: without the parts that turn by themselves (the gunship's turrets, the jammer's disc: buildMoving has those).
export function buildEnemyShape(kind, far = false, bare = false) {
  const m = (MAKERS[kind] ?? MAKERS.fighter)(!!far);
  const g = finish(bare && !far ? m.parts.filter(P => !P.loose) : m.parts, m.scale, !far); if (!far) g.userData.casters = castersOf(m.parts, m.scale); return g;
}
// The parts that turn, each about its own pivot at (0, 0, 0): 'turret' (1 m across its ball, barrels along -Z), 'disc'
// (the jammer's, turning about Y) and 'fan' (one of the transport's, turning about Z, in the mouth of its engine).
export const DISC_AT = [0, 4.45, 9.5], FANS_AT = [[6.6, 0.72, -5.3], [-6.6, 0.72, -5.3], [12.4, 0.5, -3.4], [-12.4, 0.5, -3.4]];
export function buildMoving(what) {
  if (what === 'turret') return finish(turret([0, 0, 0], 1, 0, 0, false, PAINT.gunship.armour).parts, 1, true);
  if (what === 'disc') { const P = jammer(false).parts.find(q => q.loose); for (let k = 0; k < P.p.length; k += 3) { P.p[k + 1] -= DISC_AT[1]; P.p[k + 2] -= DISC_AT[2]; } return finish([P], 1, true); }
  // nine blades, each a twisted plate seen from both sides, one of them pale so that the turning shows, and a spinner
  const parts = [hull([[-0.34, 0.1, 0.1, 0.1, 0, 2], [-0.1, 0.24, 0.24, 0.24, 0, 2], [0.12, 0.26, 0.26, 0.26, 0, 2]], 10, PAINT.transport.trim, true, { nose: [0, 0, -0.48] })];
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = new Part(), at = (r, t, z) => [c * r - s * t, s * r + c * t, z], col = k ? METAL : PALE;
    for (const [flip, dz] of [[0, 0], [1, 0.012]]) { const q = [at(0.2, -0.05, -0.1 + dz), at(0.2, 0.05, 0.1 + dz), at(0.78, 0.13, 0.05 + dz), at(0.78, -0.13, -0.05 + dz)].map(p => P.v(p, col)); if (flip) q.reverse(); P.quad(...q); }
    parts.push(P);
  }
  return finish(parts);
}
// Where effects attach, in the shape's own metres: nozzles (exhaust, afterburner), nozzleRadius, wingtips [right, left], ...
const _anchors = {};
export function enemyAnchors(kind) { return _anchors[kind] ??= (MAKERS[kind] ?? MAKERS.fighter)(true).anchors; }

export const buildFighterClose = () => buildEnemyShape('fighter'), buildFighterFar = () => buildEnemyShape('fighter', true);
export const buildAceClose = () => buildEnemyShape('ace'), buildAceFar = () => buildEnemyShape('ace', true);
export const buildHeavyClose = () => buildEnemyShape('heavy'), buildHeavyFar = () => buildEnemyShape('heavy', true);
export const buildDroneClose = () => buildEnemyShape('drone'), buildDroneFar = () => buildEnemyShape('drone', true);

// ---- missiles: nose along -Z, centred on their middle, true size
const M_BODY = [0.80, 0.81, 0.82], M_NOSE = [0.10, 0.10, 0.11], M_FIN = [0.52, 0.53, 0.55], M_BAND = [0.75, 0.52, 0.10];
const MISSILES = {
  // a slim short-range missile: small steering fins near the nose, clipped fins at the tail
  short: { len: 2.9, r: 0.064, nose: 0.5, fins: [[-0.78, -0.52, -0.5, 0.15, 0], [0.95, 1.2, 1.42, 0.25, 45]], band: -0.3 },
  // a long-range missile: fatter, a long nose, long low strakes down the body and big tail fins
  long: { len: 4.2, r: 0.1, nose: 0.9, fins: [[-0.5, 0.1, 1.0, 0.09, 45], [1.45, 1.75, 2.05, 0.32, 45]], band: -0.9 },
  // an unguided rocket: a plain tube with a cone on the front and four small fins swept back at the tail
  rocket: { len: 1.5, r: 0.045, nose: 0.22, fins: [[0.5, 0.66, 0.75, 0.085, 45]], band: 99 },
};
export const MISSILE_KINDS = Object.keys(MISSILES);
export const MISSILE_LIMIT = 300;
export function buildMissileShape(kind = 'short') { return finish(missileParts(kind, false)); }
// The same missile as it hangs on a rail (src/aircraft/stores.js): a set of fins that stands upright is turned to
// 45 degrees, so no fin stands on the middle line, where the rail is. Otherwise the very same shape.
export function buildRailMissileShape(kind = 'short') { return finish(missileParts(kind, true)); }
function missileParts(kind, railed) {
  const M = MISSILES[kind] ?? MISSILES.short, h = M.len / 2, r = M.r, parts = [];
  const at = (z, f = 1) => [z, r * f, r * f, r * f];
  const rows = full([at(-h + M.nose * 0.28, 0.5), at(-h + M.nose * 0.6, 0.82), at(-h + M.nose), ...(M.band < h ? [at(M.band), at(M.band + 0.12)] : []), at(h - 0.06), at(h, 0.8)]);
  parts.push(hull(rows, 8, M_BODY, true, { nose: [0, 0, -h], capCol: DARK, bands: [[-99, M_NOSE], [-h + M.nose, M_BODY], [M.band, M_BAND], [M.band + 0.12, M_BODY]] }));
  // fins: [leading edge z at the root, leading edge z at the tip, trailing edge z, how far out, turned by degrees]
  for (const f of M.fins) for (let k = 0; k < 4; k++) parts.push(panel([r * 0.6, 0], 0, [[0, f[0], f[2], 0.016], [f[3] + r * 0.4, f[1], f[2], 0.008]], M_FIN, M_FIN, true).spin(f[4] + (railed && f[4] % 90 === 0 ? 45 : 0) + k * 90));
  return parts;
}
// turn a finished part about the long axis (fins round a missile)
Part.prototype.spin = function (deg) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), p = this.p;
  for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1]; p[k] = x * c - y * s; p[k + 1] = x * s + y * c; }
  return this;
};
export const missileAnchors = kind => { const M = MISSILES[kind] ?? MISSILES.short; return { nozzle: new THREE.Vector3(0, 0, M.len / 2), nozzleRadius: M.r * 0.8, length: M.len }; };

// The building blocks, for any other airframe made the same way (see docs/MODELS-ENEMY.md, "The kit"):
// hull (fuselage, pod, scoop, canopy from sections), panel (wing, tailplane, fin from a planform), skin, oval,
// along / rowsOf (smooth rows from a few measured ones), tone (top and belly paint), finish (parts into one mesh).
export { Part, oval, along, rowsOf, skin, hull, panel, both, tipOf, finish, tone, PAINT, DARK, METAL, GLASS };
