// What the pilot sees inside each of the nine flyable aircraft: the tub, the panel, the frame from within, the hands
// on the levers, and where the live screens, the round dials and the head-up glass go (docs/AIRCRAFT.md, "The view
// from the seat", says what buildCockpit() returns; src/cockpit.js draws it). The FOES bot's file. Every cockpit is an
// invented layout of its kind and age, built round that aircraft's own eye point and measured from its own canopy and skin:
//   - the canopy's foot at each station gives the rim the tub must reach (so nothing outside shows under the glass);
//   - the skin between the canopy's foot and the cockpit opening is looked up, and the rim is put on the pilot's
//     line of sight over it, so the skin's cut edge is never seen from the seat;
//   - the canopy's own crown says how near the head-up glass must stand to be inside the windscreen.
// Everything below is worked out relative to the eye (x to the pilot's right, y up, z back: straight ahead is -z).
// What a phone on its side shows of it, looking ahead: 24 degrees up, 32 down, 49 to each side (upright: 46 down, 22
// to each side). So the instruments live between the coaming's edge and 32 degrees down, and the hands just inside that.
import * as THREE from 'three';
import { addFits } from './fits.js';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const lerp3 = (a, b, t) => mix(a, b, t);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// What each piece is made of. Every corner of the tub (and of the two levers) carries one of these numbers in the
// attribute `kind`, beside its colour, so one material can give each its own shine (src/cockpit.js, src/cockpit-look.js).
// All corners of a triangle have the same kind. `lamp`: a small lit thing (its colour is the light's); `screen`: the
// dark plastic round a screen and its keys; `glass`: lenses, a mirror's face, the edges of the head-up plate.
export const KIND = { paint: 0, coaming: 1, metal: 2, rubber: 3, glass: 4, cloth: 5, screen: 6, lamp: 7 };

// Pieces with a colour, a normal and a kind at each corner (colours linear and dark). `at`, when set, is a frame of
// its own (a Matrix4) for what is drawn next: a panel that stands at a slant is drawn as if it were flat.
const _v = new THREE.Vector3(), CORNERS = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
class Pieces {
  constructor(E) { this.E = E; this.p = []; this.c = []; this.n = []; this.kinds = []; this.uv = []; this.k = 0; this.at = null; }
  _put(a, n, c) {
    const E = this.E;
    if (this.at) { _v.set(a[0], a[1], a[2]).applyMatrix4(this.at); this.p.push(_v.x + E.x, _v.y + E.y, _v.z + E.z); _v.set(n[0], n[1], n[2]).transformDirection(this.at); this.n.push(_v.x, _v.y, _v.z); }
    else { this.p.push(a[0] + E.x, a[1] + E.y, a[2] + E.z); this.n.push(n[0], n[1], n[2]); }
    this.c.push(c[0], c[1], c[2]); this.kinds.push(this.k); this.uv.push(0, 0);
  }
  tri(a, b, c, ka, kb = ka, kc = ka, na = null, nb = na, nc = na) {
    if (!na) { const x = cross(sub(b, a), sub(c, a)), l = Math.hypot(...x); if (l < 1e-12) return; na = nb = nc = [x[0] / l, x[1] / l, x[2] / l]; }
    this._put(a, na, ka); this._put(b, nb, kb); this._put(c, nc, kc);
  }
  // a and b along the lower edge, c and d back along the upper one; `lo` colours a and b, `hi` c and d
  quad(a, b, c, d, lo, hi = lo) { this.tri(a, b, c, lo, lo, hi); this.tri(a, c, d, lo, hi, hi); }
  // ...the same with its edges marked (`uv` from -1 to 1 across it): src/cockpit-look.js rubs them bright
  face(a, b, c, d, lo, hi = lo) { const n = this.uv.length; this.quad(a, b, c, d, lo, hi); if (this.uv.length - n === 12) for (let i = 0; i < 12; i++) this.uv[n + i] = CORNERS[i]; }
  box(x0, x1, y0, y1, z0, z1, top, bottom = top) {
    const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y1, z0], D = [x0, y1, z0], F = [x0, y0, z1], G = [x1, y0, z1], H = [x1, y1, z1], I = [x0, y1, z1];
    // (no underside to what is under the eye, no far side to what is ahead of it: nobody ever sees those)
    if (this.at || z0 > -0.05) this.face(B, A, D, C, bottom, top); this.face(F, G, H, I, bottom, top); this.face(A, F, I, D, bottom, top); this.face(G, B, C, H, bottom, top);
    this.face(D, I, H, C, top); if (y1 > -0.05) this.face(A, B, G, F, bottom);
  }
  // a smooth sheet through rows of points (`loop`: each row closes on itself). col: a colour, or (r, c) => colour;
  // kind: a number, or c => number for each strip between two columns
  grid(rows, col, { loop = false, kind = null } = {}) {
    const R = rows.length, W = rows[0].length, C = loop ? W : W - 1, N = rows.map(r => r.map(() => [0, 0, 0])), tint = typeof col === 'function' ? col : () => col;
    const add = (n, x) => { n[0] += x[0]; n[1] += x[1]; n[2] += x[2]; };
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C; c++) {
      const d = (c + 1) % W, x = cross(sub(rows[r][d], rows[r + 1][c]), sub(rows[r + 1][d], rows[r][c]));      // (the two diagonals: the quad's own normal, by its size)
      add(N[r][c], x); add(N[r][d], x); add(N[r + 1][c], x); add(N[r + 1][d], x);
    }
    for (const row of N) for (let i = 0; i < row.length; i++) row[i] = unit(row[i]);
    const was = this.k;
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C; c++) {
      const d = (c + 1) % W, a = rows[r][c], b = rows[r][d], e = rows[r + 1][d], f = rows[r + 1][c];
      if (typeof kind === 'function') this.k = kind(c); else if (kind !== null) this.k = kind;
      const ka = tint(r, c), kb = tint(r, d), ke = tint(r + 1, d), kf = tint(r + 1, c);
      if (area(a, b, e) > 1e-10) this.tri(a, b, e, ka, kb, ke, N[r][c], N[r][d], N[r + 1][d]);
      if (area(a, e, f) > 1e-10) this.tri(a, e, f, ka, ke, kf, N[r][c], N[r + 1][d], N[r + 1][c]);
    }
    this.k = was;
  }
  // a rod, arm, finger or sleeve along a path; rad(i) gives its half-height (along `ref`) and half-width there, or one number
  tube(path, rad, n, col, ref = [0, 1, 0], caps = 0) {
    const size = typeof rad === 'function' ? rad : () => rad, L = path.length - 1;
    const rows = path.map((p, i) => {
      const T = unit(sub(path[Math.min(L, i + 1)], path[Math.max(0, i - 1)])), S = unit(cross(T, ref)), U = cross(S, T), z = size(i), [u, s] = typeof z === 'number' ? [z, z] : z;
      return Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2, x = Math.cos(a) * u, y = Math.sin(a) * s; return [p[0] + U[0] * x + S[0] * y, p[1] + U[1] * x + S[1] * y, p[2] + U[2] * x + S[2] * y]; });
    });
    this.grid(rows, col, { loop: true });
    const tint = typeof col === 'function' ? col : () => col;
    for (const [on, i] of [[caps & 1, 0], [caps & 2, L]]) if (on) for (let j = 1; j < n - 1; j++) this.tri(rows[i][0], rows[i][j], rows[i][j + 1], tint(i, 0));
  }
  // the pieces below face +z of the frame in use: a key (no back and no underside: the eye is above them all), a round knob, a screw's or rivet's domed head
  key(x, y, w, h, z0, z1, col, side = mul(col, 0.45)) {
    const a = [x - w, y - h, z1], b = [x + w, y - h, z1], c = [x + w, y + h, z1], d = [x - w, y + h, z1], e = 0.0012;
    const B = [x + w + e, y - h - e, z0], G = [x + w + e, y + h + e, z0], D = [x - w - e, y + h + e, z0], A = [x - w - e, y - h - e, z0];
    this.face(a, b, c, d, mul(col, 0.85), col); this.quad(B, G, c, b, side); this.quad(G, D, d, c, mul(col, 1.15)); this.quad(D, A, a, d, side);
  }
  knob(x, y, r, z0, z1, col, n = 7) {
    const ring = (k, z) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z]; });
    const top = ring(0.88, z1);
    this.grid([ring(1, z0), top], (q) => mul(col, q ? 1.1 : 0.5), { loop: true });
    for (let i = 1; i < n - 1; i++) this.tri(top[0], top[i], top[i + 1], mul(col, 1.25));
    this.quad([x - r * 0.1, y, z1 + 0.0006], [x + r * 0.1, y, z1 + 0.0006], [x + r * 0.1, y + r * 0.8, z1 + 0.0006], [x - r * 0.1, y + r * 0.8, z1 + 0.0006], [0.4, 0.4, 0.36]);      // its pointer
  }
  stud(c, n, r, col, k = 5, h = 0.45) {
    const a = unit(cross(n, Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, a), top = [c[0] + n[0] * r * h, c[1] + n[1] * r * h, c[2] + n[2] * r * h], P = [], N = [];
    for (let i = 0; i < k; i++) { const t = i / k * Math.PI * 2, u = Math.cos(t), v = Math.sin(t), d = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v]; P.push([c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r]); N.push(unit([d[0] + n[0] * 0.8, d[1] + n[1] * 0.8, d[2] + n[2] * 0.8])); }
    for (let i = 0; i < k; i++) { const j = (i + 1) % k; this.tri(P[i], P[j], top, mul(col, 0.6), mul(col, 0.6), col, N[i], N[j], n); }
  }
  // a dial's surround: a rounded ring with a wall down to the face
  ring(x, y, z, r, wide, deep, col, n = 18) {
    const at = (q, h) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + h]; });
    this.grid([at(r * 0.985, 0), at(r + wide * 0.2, deep), at(r + wide, 0)], q => mul(col, [0.18, 1.3, 0.5][q]), { loop: true });
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('kind', new THREE.Float32BufferAttribute(this.kinds, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}
function area(a, b, c) { const x = cross(sub(b, a), sub(c, a)); return x[0] * x[0] + x[1] * x[1] + x[2] * x[2]; }
// a smooth line through points, `n` pieces long (Catmull-Rom)
function spline(pts, n) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), false, 'centripetal');
  // (closer together about its middle: a bow's top is what is looked at, its feet are out of sight)
  return Array.from({ length: n + 1 }, (_, i) => { const v = i / n * 2 - 1, p = c.getPointAt(0.5 + 0.5 * v * (0.46 + 0.54 * v * v)); return [p.x, p.y, p.z]; });
}

// ---------------------------------------------------------------- the pilot's hands
// A gloved hand closed round a grip, and its sleeve. The frame: the grip's middle is the origin and its axis is y; the
// palm lies on the `s` side (1: the right hand), the pilot is toward +z, the fingers go round the front and the thumb
// lies over the top. `elbow` is where the sleeve goes, in the same frame.
const GLOVE = [0.046, 0.05, 0.037], PALM = [0.075, 0.06, 0.04], SLEEVE = [0.036, 0.041, 0.027];
function hand(t, s, R, elbow) {
  const k = (x, y, z) => [s * x, y, z], was = t.k; t.k = KIND.cloth;
  const seam = c => (r, j) => mul(c, j % 6 === 3 ? 0.55 : j === 0 ? 1.15 : 0.95);
  // four fingers, the first the highest: from the knuckle on the palm's side, round the front, to a tip on the far side
  for (let i = 0; i < 4; i++) {
    const y = 0.031 - i * 0.0205, f = 0.0102 - (i === 3 ? 0.0014 : 0), q = R + f * 0.85, a0 = [18, 14, 16, 22][i], path = [];
    for (let j = 0; j <= 5; j++) { const a = (a0 + Math.min(j, 4.16) * (i === 3 ? 42 : 49)) * DEG, w = j === 0 ? q + 0.007 : q; path.push(k(Math.cos(a) * w, y - j * 0.0012, -Math.sin(a) * w)); }
    t.tube(path, j => j === 5 ? f * 0.36 : j === 4 ? f * 0.84 : j === 1 || j === 3 ? f * 1.08 : f, 6, seam(i % 2 ? GLOVE : mul(GLOVE, 1.1)), [0, 1, 0], 2);
  }
  // the back of the hand, from inside the cuff over the bend of the wrist to the knuckles
  const w = k(R + 0.024, -0.012, 0.074), e = k(elbow[0], elbow[1], elbow[2]), on = u => [lerp(w[0], e[0], u), lerp(w[1], e[1], u), lerp(w[2], e[2], u)];
  t.tube([on(0.1), on(0.02), k(R + 0.023, -0.004, 0.054), k(R + 0.02, 0, 0.03), k(R + 0.013, 0.001, 0.004), k(R + 0.006, 0.001, -0.012)], i => [[0.028, 0.027], [0.03, 0.025], [0.035, 0.021], [0.043, 0.019], [0.043, 0.015], [0.037, 0.008]][i], 8, (r, j) => mul(GLOVE, j < 2 || j > 6 ? 1.15 : 0.8), [0, 1, 0], 2);
  t.tube([k(R + 0.016, 0.014, 0.05), k(R * 0.6, 0.036, 0.034), k(-R * 0.2, 0.047, 0.018), k(-R * 0.8, 0.05, -0.002), k(-R * 0.95, 0.0502, -0.007)], i => [0.0145, 0.0135, 0.0115, 0.0092, 0.004][i], 7, (r, j) => mul(PALM, 0.8 + 0.1 * r), [0, 1, 0], 2);      // the thumb, its leather side
  // the glove's cuff, a strap round it, and the sleeve back toward the elbow
  t.tube([on(0.03), on(0.05), on(0.12), on(0.22)], i => [0.028, 0.0325, 0.035, 0.037][i], 7, (r) => mul(r === 1 ? PALM : GLOVE, r === 3 ? 0.7 : 1));
  // (cloth pushed up toward the elbow: folds that never go straight round, close together at the wrist and wide above it)
  const F = [0.19, 0.21, 0.235, 0.265, 0.3, 0.34, 0.39, 0.45, 0.53, 0.66, 1], N = 9, rows = F.map((u, r) => { const c = on(u), T = unit(sub(on(1), on(0))), S = unit(cross(T, [0, 1, 0])), U = cross(S, T), R0 = 0.034 + 0.018 * Math.pow((u - 0.19) / 0.81, 0.6);
    return Array.from({ length: N }, (_, j) => { const a = j / N * Math.PI * 2, slip = 0.014 * Math.sin(a + r * 1.9) * Math.min(1, r * 0.4), q = R0 + (r === 0 ? 0 : (r % 2 ? 0.0052 : -0.0034) * (0.55 + 0.45 * Math.sin(a * 2 + r * 2.3))); return [0, 1, 2].map(k => c[k] + T[k] * slip + U[k] * Math.cos(a) * q + S[k] * Math.sin(a) * q); }); });
  t.grid(rows, (r, j) => mul(SLEEVE, (r % 2 ? 1.18 : 0.62) * (0.92 + 0.12 * Math.sin(j * 1.7 + r))), { loop: true });
  t.k = was;
}
// The two levers with the hands on them, each about its own pivot (`base`), the way src/cockpit.js moves them. `lean`: which
// way the grip's axis points; the grip's middle is at `top`.
function leverWithHand(kind, base, top, lean, s, S, shoulder) {
  const t = new Pieces({ x: 0, y: 0, z: 0 }), T = sub(top, base), older = S.age === 'older' || S.age === 'rugged' || S.age === 'early', R = kind === 'stick' ? 0.0175 : 0.02;
  const y = unit(lean), z0 = unit(cross([1, 0, 0], y)), x = cross(y, z0), low = [T[0] - y[0] * 0.055, T[1] - y[1] * 0.055, T[2] - y[2] * 0.055];
  t.k = KIND.metal;
  if (kind === 'stick') {
    const len = Math.hypot(...low);
    t.tube(len > 0.2 ? [[0, 0, 0], [0, low[1] * 0.55, low[2] * 0.2 + 0.02], [low[0], low[1] * 0.86, low[2] * 0.7 + 0.012], low] : [[0, 0, 0], low], i => 0.0125 - i * 0.001, 7, mul(C.worn, 0.5), [0, 0, 1]);
    t.k = KIND.rubber; t.tube([[0, -0.01, 0], [0, 0.015, 0], [0, 0.03, 0], [0, 0.05, 0], [0, 0.07, 0]], i => (len > 0.2 ? 1.3 : 0.8) * [0.05, 0.043, 0.036, 0.026, 0.016][i], 8, (r) => mul(C.cloth, r % 2 ? 2.2 : 1));      // the boot at its foot, in folds
  } else t.tube([[0, -0.02, 0], [low[0] * 0.3, low[1] * 0.6, low[2] * 0.3], low], 0.011, 6, mul(C.worn, 0.6), [0, 0, 1]);
  t.at = new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z0)).setPosition(...T);
  // the grip: a waist for the hand, a flare under it and a head over it with what the thumb works
  t.k = KIND.rubber;
  t.tube([[0, -0.06, 0.004], [0, -0.045, 0.002], [0, -0.02, 0], [0, 0.034, -0.001], [0, 0.056, -0.005], [0, 0.074, -0.006]], i => [R * 1.35, R * 1.4, R, R, R * 1.35, R][i], 7, i => mul(C.cloth, i > 3 ? 3.4 : 2.4), [0, 0, 1], 2);
  t.k = KIND.metal;
  if (kind === 'stick') { // a red button, a small hat, a trigger ahead of the first finger
    t.k = KIND.lamp; t.tube([[-s * 0.012, 0.07, 0.006], [-s * 0.012, 0.081, 0.008]], 0.0058, 6, mul(C.red, 1.3), [0, 0, 1], 2);
    t.k = KIND.rubber; t.tube([[s * 0.01, 0.07, -0.01], [s * 0.01, 0.083, -0.01], [s * 0.01, 0.086, -0.01]], i => [0.004, 0.004, 0.0075][i], 6, mul(C.sw, 0.5), [0, 0, 1], 2);
  } else { // the thumb's switches along the top
    for (const q of [-0.009, 0.006]) t.tube([[-s * 0.004, 0.07, q], [-s * 0.004, 0.081, q]], 0.0042, 6, q > 0 ? C.sw : C.yellow, [0, 0, 1], 2);
  }
  // (the sleeve ends beside the seat, wherever the grip is: taken into the grip's own frame)
  const e = new THREE.Vector3(...sub(shoulder, base)).applyMatrix4(t.at.clone().invert());
  hand(t, s, R, [s * e.x, e.y, e.z]);
  t.at = null;
  return t.build();
}

// ---------------------------------------------------------------- measuring an aircraft from its pilot's eye
function measure(model) {
  const E = model.anchors.eye, C = model.parts.canopy.attributes.position, bins = new Map();
  // the canopy at each station: how wide, where its foot is, how high its crown
  for (let i = 0; i < C.count; i++) {
    const k = Math.round((C.getZ(i) - E.z) * 10);
    let b = bins.get(k); if (!b) bins.set(k, b = { z: k / 10, w: 0, y: Infinity, top: -Infinity });
    b.w = Math.max(b.w, Math.abs(C.getX(i))); b.y = Math.min(b.y, C.getY(i) - E.y); b.top = Math.max(b.top, C.getY(i) - E.y);
  }
  const rows = [...bins.values()].sort((a, b) => a.z - b.z), n = rows.length;
  const sill = z => {
    if (z <= rows[0].z) return rows[0]; if (z >= rows[n - 1].z) return rows[n - 1];
    let i = 0; while (rows[i + 1].z < z) i++;
    const a = rows[i], b = rows[i + 1], t = (z - a.z) / (b.z - a.z);
    return { z, w: lerp(a.w, b.w, t), y: lerp(a.y, b.y, t), top: lerp(a.top, b.top, t) };
  };
  // the skin's upper side near the canopy, as triangles to look heights up in
  const g = model.parts.skin, P = g.attributes.position, I = g.index, count = I ? I.count : P.count, T = [];
  const z0 = rows[0].z - 0.3, z1 = Math.min(rows[n - 1].z, 2.7) + 0.3;
  for (let i = 0; i < count; i += 3) {
    const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
    const ax = P.getX(a), ay = P.getY(a) - E.y, az = P.getZ(a) - E.z, bx = P.getX(b), by = P.getY(b) - E.y, bz = P.getZ(b) - E.z, cx = P.getX(c), cy = P.getY(c) - E.y, cz = P.getZ(c) - E.z;
    if (Math.max(ay, by, cy) < -0.9 || Math.min(Math.abs(ax), Math.abs(bx), Math.abs(cx)) > 0.75 || Math.max(az, bz, cz) < z0 || Math.min(az, bz, cz) > z1) continue;
    T.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  }
  const skin = (x, z) => {
    let top = -Infinity;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i], az = T[i + 2], bx = T[i + 3], bz = T[i + 5], cx = T[i + 6], cz = T[i + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-10) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const y = u * T[i + 1] + v * T[i + 4] + w * T[i + 7];
      if (y > top && y < 0.05) top = y;
    }
    return top;
  };
  // the cockpit opening painted out of the skin: nothing of the skin is seen inside it
  const W = model.paint?.well;
  const inWell = Array.isArray(W) && W.length >= 3
    ? (x, z) => { const Z = z + E.z; let inside = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const xi = W[i][0], zi = W[i][1], xj = W[j][0], zj = W[j][1]; if ((zi > Z) !== (zj > Z) && x < (xj - xi) * (Z - zi) / (zj - zi) + xi) inside = !inside; } return inside; }
    : (x, z) => z > -0.85 && z < 0.73 && Math.abs(x) < sill(z).w - 0.055;        // the first jet's opening (src/jet-shape.js)
  // The rim: just outside the canopy's foot, and on or above the pilot's line of sight to every bit of skin between
  // the foot and the opening. `m` is that line's slope across the aircraft (y over x), so a point at half-width x
  // on the line is at m * x: the tub's wall rises to it and the shelf behind the wall runs along it to the rim.
  const LIFT = 0.012, rims = new Map();
  const rim = z => {
    const key = Math.round(z * 1000); if (rims.has(key)) return rims.get(key);
    const s = sill(z), x = s.w + 0.02; let r;
    if (s.w < 0.2) r = { x, y: s.y + 0.03, m: 0 };
    else {
      let m = (s.y + 0.02) / s.w;
      for (let j = 0; j < 9; j++) {
        const xq = s.w - 0.004 - j * 0.011; if (inWell(xq, z)) break;
        const h = Math.max(skin(xq, z), skin(-xq, z)); if (h > -0.9) m = Math.max(m, (h + 0.02) / xq);
      }
      m = Math.min(m, (s.y + 0.16) / s.w);
      r = { x, y: m * x + LIFT, m };
    }
    rims.set(key, r); return r;
  };
  return { E, sill, skin, inWell, rim, LIFT, front: rows[0].z, rear: Math.min(rows[n - 1].z, 2.7), rings: [...new Set([...Array(C.count).keys()].map(i => Math.round((C.getZ(i) - E.z) * 500) / 500))].sort((a, b) => a - b) };
}


// ---------------------------------------------------------------- the nine
// pz: how far ahead the panel stands; over: how far the coaming overhangs it; lip: how many degrees below level the
// coaming's edge is seen (never less than 13: the view ahead stays clear); sill: how far inside the canopy's foot
// the tub's wall stands. Screens are [x0, x1, d0, d1] and dials [kind, x, d, radius], d measured down the panel from
// the first line of it the pilot can see under the coaming's edge: a screen's frame needs 2 cm of that above it, and at
// d 0.25 a phone on its side ends. glass: [half-width, bottom, top] in degrees from the eye, then how heavy its posts
// are. The top is the most it may be: it is brought down to stand a degree under the windscreen's bow where the bow is
// low (st44, bw52, dl9). No glass is narrower than 13 degrees each side.
const C = {
  cloth: [0.016, 0.016, 0.018], panel: [0.03, 0.031, 0.034], bezel: [0.05, 0.052, 0.057], bolt: [0.24, 0.24, 0.22], worn: [0.17, 0.17, 0.16],
  sw: [0.3, 0.3, 0.27], yellow: [0.55, 0.38, 0.03], red: [0.42, 0.035, 0.03], white: [0.46, 0.46, 0.42], leather: [0.1, 0.055, 0.03], black: [0.01, 0.01, 0.012],
  green: [0.05, 0.3, 0.13], amber: [0.5, 0.24, 0.03], thread: [0.135, 0.122, 0.09],
};
const SPECS = {
  // a modern glass cockpit: three screens, a head-up glass, a side stick
  sf26: { age: 'glass', tint: [0.075, 0.08, 0.092], pz: 0.78, over: 0.05, lip: 14.5, sill: 0.115, stick: 'side',
    screens: { radar: [-0.3, -0.13, 0.026, 0.196], attitude: [-0.085, 0.085, 0.026, 0.196], status: [0.13, 0.3, 0.026, 0.196] },
    dials: [['compass', 0, 0.3, 0.032]], glass: [14, -8, 11.5, 0.012] },
  // one wide screen with three areas on it, a slim coaming
  fs17: { age: 'glass', tint: [0.055, 0.06, 0.066], pz: 0.77, over: 0.025, lip: 14, sill: 0.1, stick: 'centre', oneScreen: true,
    screens: { radar: [-0.3, -0.1, 0.02, 0.205], attitude: [-0.1, 0.1, 0.02, 0.205], status: [0.1, 0.3, 0.02, 0.205] },
    dials: [['compass', 0, 0.31, 0.03]], glass: [13, -8, 11, 0.01] },
  // the prototype: one sheet of glass from side to side, the horizon widest and on the left, the radar deepest before him, almost no coaming, a side stick
  vt70: { age: 'glass', tint: [0.05, 0.054, 0.064], pz: 0.78, over: 0.02, lip: 14, sill: 0.09, stick: 'side', oneScreen: true,
    screens: { attitude: [-0.315, -0.09, 0.02, 0.185], radar: [-0.09, 0.115, 0.02, 0.215], status: [0.115, 0.315, 0.02, 0.185] },          // (round 23: it had the fs17's and the sv21's panel to the centimetre)
    dials: [['compass', 0.012, 0.31, 0.028]], glass: [14, -8, 11.5, 0.007] },
  // a wide, deep panel under a long coaming: two big screens and a small one
  bw52: { age: 'glass', tint: [0.09, 0.088, 0.082], pz: 0.8, over: 0.09, lip: 15, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.305, -0.1, 0.026, 0.231], status: [0.1, 0.305, 0.026, 0.231], attitude: [-0.057, 0.057, 0.026, 0.14] },
    dials: [['compass', 0, 0.205, 0.036]], glass: [13.5, -8, 11, 0.012] },
  // a generation older: a radar scope and one screen among round dials, a thick-framed glass, a centre stick
  st44: { age: 'older', tint: [0.065, 0.1, 0.125], pz: 0.7, over: 0.07, lip: 15, sill: 0.1, stick: 'centre', scope: true,
    screens: { radar: [-0.243, -0.105, 0.018, 0.156], status: [0.105, 0.243, 0.018, 0.156] },
    dials: [['attitude', 0, 0.068, 0.058], ['compass', 0, 0.178, 0.036], ['speed', -0.215, 0.208, 0.031], ['height', 0.215, 0.208, 0.031], ['g', -0.13, 0.208, 0.031], ['power', 0.13, 0.208, 0.031]],
    glass: [13.2, -8, 10, 0.028] },
  vg31: { age: 'older', tint: [0.07, 0.115, 0.1], pz: 0.76, over: 0.06, lip: 15, sill: 0.12, stick: 'centre', scope: true,
    screens: { radar: [-0.08, 0.08, 0.02, 0.18], status: [0.105, 0.215, 0.02, 0.13] },
    dials: [['speed', -0.247, 0.06, 0.04], ['attitude', -0.15, 0.062, 0.043], ['height', -0.243, 0.16, 0.04], ['compass', -0.147, 0.164, 0.041], ['g', 0.258, 0.052, 0.029], ['power', 0.254, 0.126, 0.029]],
    glass: [13.2, -7.5, 10, 0.028] },
  // rugged and tall: armoured sills, a big glass, dials and one screen, a heavy stick
  aj8: { age: 'rugged', tint: [0.085, 0.09, 0.066], pz: 0.76, over: 0.06, lip: 15.5, sill: 0.14, stick: 'heavy', armour: true,
    screens: { radar: [0.092, 0.244, 0.02, 0.172] },
    dials: [['attitude', 0, 0.068, 0.056], ['speed', -0.218, 0.058, 0.044], ['g', -0.117, 0.05, 0.034], ['height', -0.218, 0.165, 0.044], ['power', -0.112, 0.145, 0.04], ['compass', 0, 0.178, 0.036]],
    glass: [16, -9, 13, 0.022] },
  // small and simple: two screens (or one and dials), a slim glass, close sills
  dl9: { age: 'small', tint: [0.1, 0.105, 0.112], pz: 0.72, over: 0.035, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.235, -0.077, 0.026, 0.184], status: [0.077, 0.235, 0.026, 0.184] },
    dials: [['attitude', 0, 0.06, 0.04], ['compass', 0, 0.152, 0.034]], glass: [13.2, -6.5, 10.5, 0.008] },
  tb12: { age: 'small', tint: [0.105, 0.098, 0.086], pz: 0.72, over: 0.035, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.085, 0.085, 0.026, 0.196] },
    dials: [['speed', -0.172, 0.062, 0.045], ['height', 0.172, 0.062, 0.045], ['power', -0.172, 0.166, 0.041], ['g', 0.172, 0.166, 0.041], ['compass', 0, 0.29, 0.034]], glass: [13.2, -6.5, 10.5, 0.008] },
  // an earlier age: round dials only, no head-up glass (the only one), a framed hood, a centre stick
  cj3: { age: 'early', tint: [0.055, 0.085, 0.068], pz: 0.76, over: 0.045, lip: 15, sill: 0.13, stick: 'centre',
    screens: {},
    dials: [['speed', -0.142, 0.066, 0.053], ['attitude', 0, 0.068, 0.056], ['height', 0.142, 0.066, 0.053], ['g', -0.142, 0.19, 0.048], ['compass', 0, 0.192, 0.048], ['power', 0.142, 0.19, 0.048]],
    glass: null },
};
addFits(SPECS, 'cockpit');
export const COCKPIT_IDS = Object.keys(SPECS);

// (in one go, or a piece at a time while the picture moves: src/ahead.js)
export function buildCockpit(id, model) { const run = cockpitSteps(id, model); let r; do r = run.next(); while (!r.done); return r.value; }
export function* cockpitSteps(id, model) {
  const S = SPECS[id];
  if (!S || !model?.anchors?.eye || !model.parts?.canopy || !model.parts?.skin) return null;
  const M = measure(model), { E, sill, skin, inWell, rim, LIFT } = M, t = new Pieces(E);
  const abs = p => [p[0] + E.x, p[1] + E.y, p[2] + E.z];
  const wall = S.tint, deep = mul(wall, 0.3), early = S.age === 'early', older = S.age === 'older' || S.age === 'rugged', modern = !early && !older;
  const pz = S.pz, zb = 0.42, floor = -0.96, front = M.front, rear = M.rear;
  const lipZ = -(pz - S.over), lipY = lipZ * Math.tan(Math.max(13, S.lip) * DEG);
  const ROLL = early ? 0.015 : 0.012;                                // the coaming's edge is a roll this thick (its radius)
  const seeY = (lipY - 2 * ROLL - 0.001) * pz / -lipZ;               // the first line of the panel seen under it: d is measured from here
  const names = Object.keys(S.screens), bz = modern ? (S.oneScreen ? 0.014 : 0.019) : 0.013;      // how wide the frame round a screen is
  const wide = 0.012 + Math.max(...names.map(k => S.screens[k][1] + bz), ...S.dials.map(d => Math.abs(d[1]) + d[3] * 1.2));      // half the width of what is on the panel
  const zR = -0.44;                                                  // where the quarter panels end (below)
  const xi = z => Math.max(0.2, sill(z).w - S.sill);                 // the tub's wall
  const xw = z => Math.max(xi(z), lerp(sill(z).w - 0.035, 0, smooth(zR - 0.02, zR + 0.12, z)));      // ...which stands further out beside the quarter panels, behind them
  const tip = rim(front).y;
  // the coaming (glare shield): flat over the panel, its shoulders rounded down to the rim at each side, and falling to
  // the windscreen's foot ahead; never under the skin it covers
  const over = (y, x, z) => { if (inWell(x, z)) return y; const h = skin(x, z); return h > -0.9 && h + 0.02 > y ? h + 0.02 : y; };
  const coam = (x, z) => {
    const r = rim(z), k = clamp((z + pz) / (front + pz), 0, 1), mid = Math.max(lerp(lipY, tip, Math.pow(k, 0.85)), r.y), u = Math.min(1, Math.abs(x) / r.x);
    return over(lerp(r.y, mid, Math.pow(1 - Math.pow(u, 8), 0.62)), x, z);
  };
  // (where the windscreen's foot stands as high as the coaming, the QM-88's, its ends would stick out into the air: there they are drawn down to the sills instead)
  const flatEnd = Math.max(0, 0.1 - (coam(0, -pz) - coam(rim(-pz).x, -pz))), fall = x => flatEnd > 0.02 ? 1.5 * flatEnd * Math.pow(smooth(0.68, 1.04, Math.abs(x) / rim(-pz).x), 1.4) : 0;
  const deck = (x, z) => { const r = rim(z), k = Math.abs(x) / r.x; return over(r.y + 0.03 * (1 - k * k), x, z); };
  const shade = y => 0.35 + 0.65 * smooth(floor, -0.35, y);          // darker toward the floor
  // a slanted panel's own frame: where it starts, which way is right and which is up on it
  const frameAt = (o, x, y) => { const X = unit(x), Z = unit(cross(X, y)), Y = cross(Z, X); return new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z)).setPosition(...o); };

  yield;
  // ---- walls, the shelf behind each wall's top, the floor
  const N = 9, zs = Array.from({ length: N + 1 }, (_, i) => lerp(-pz, zb, i / N));
  for (let i = 0; i < N; i++) {
    const za = zs[i], zc = zs[i + 1], ra = rim(za), rc = rim(zc), wa = xw(za), wc = xw(zc), la = i || flatEnd < 0.02 ? ra.m * wa + LIFT : Math.min(ra.m, coam(wa, za) / wa) * wa - 0.02, lc = rc.m * wc + LIFT;
    for (const s of [1, -1]) {
      t.quad([s * wa, floor, za], [s * wc, floor, zc], [s * wc, lc - 0.03, zc], [s * wa, la - 0.03, za], deep, mul(wall, shade(la)));
      t.k = KIND.metal; t.quad([s * wa, la - 0.03, za], [s * wc, lc - 0.03, zc], [s * wc, lc, zc], [s * wa, la, za], mul(C.worn, 0.9), C.worn);     // the rail along the wall's top, rubbed bare
      t.k = KIND.rubber; t.quad([s * wa, la, za], [s * wc, lc, zc], [s * rc.x, rc.y, zc], [s * ra.x, ra.y, za], C.cloth); t.k = 0;
      if (S.armour) { // a slab of armour inside each sill
        t.quad([s * (wa - 0.035), la - 0.2, za], [s * (wc - 0.035), lc - 0.2, zc], [s * (wc - 0.035), lc - 0.012, zc], [s * (wa - 0.035), la - 0.012, za], mul(wall, 0.5), mul(wall, 1.25));
        t.quad([s * (wa - 0.035), la - 0.012, za], [s * (wc - 0.035), lc - 0.012, zc], [s * wc, lc - 0.012, zc], [s * wa, la - 0.012, za], mul(wall, 1.5));
        if (i % 2 === 0) t.stud([s * (wa - 0.036), la - 0.05, za + 0.03], [-s, 0, 0], 0.007, C.bolt);
      }
    }
    t.quad([-wa, floor, za], [wa, floor, za], [wc, floor, zc], [-wc, floor, zc], mul(wall, 0.22));
    if (i > 3 && i % 2) for (const s of [1, -1]) {     // a rib up each wall, as a pressed skin has; a pale placard (no words) by it
      t.box(Math.min(s * wa, s * (wa - 0.014)), Math.max(s * wa, s * (wa - 0.014)), -0.6, la - 0.04, za - 0.007, za + 0.007, mul(wall, 1.25), mul(wall, 0.5));
      const x = s * (wa - 0.003), y = la - 0.12; t.quad([x, y, za + 0.02], [x, y, za + 0.075], [x, y + 0.03, za + 0.075], [x, y + 0.03, za + 0.02], modern ? mul(C.white, 0.5) : mul(C.black, 1.6));
      for (let k = 0; k < 4; k++) { const yk = y + 0.005 + k * 0.006, e = za + [0.052, 0.068, 0.061, 0.07][k], xk = x - s * 0.0006; t.quad([xk, yk, za + 0.026], [xk, yk, e], [xk, yk + 0.0022, e], [xk, yk + 0.0022, za + 0.026], modern ? C.black : mul(C.white, 0.8)); }
    }
  }
  { // the canopy's locking handle on the left wall, striped; a red pull under the right rail (on the early jet, the hood's winding wheel)
    const z = -0.22, w = xw(z), y = rim(z).m * w - 0.1; t.k = KIND.paint;
    for (let k = 0; k < 5; k++) t.box(-w + 0.004, -w + 0.03, y, y + 0.022, z + k * 0.022, z + k * 0.022 + 0.022, k % 2 ? C.black : C.yellow);
    if (early) { t.k = KIND.metal; t.at = frameAt([w - 0.012, y + 0.01, z + 0.03], [0, 0, 1], [0, 1, 0]); t.ring(0, 0, 0, 0.04, 0.012, 0.012, C.worn, 14); t.box(-0.04, 0.04, -0.005, 0.005, 0, 0.007, C.worn); t.knob(0.035, 0, 0.009, 0.007, 0.03, C.black, 6); t.at = null; }
    else t.box(w - 0.03, w - 0.004, y - 0.01, y + 0.03, z + 0.02, z + 0.06, C.red, mul(C.red, 0.4));
    t.k = 0;
  }
  // ---- a wall across the tub (the panel's face, the bulkhead behind the seat): from the floor, and outside the walls
  // from the shelf, up to whatever is above it. `under`: the panel's face lies in the coaming's own shadow at the top
  const across = (z, topAt, col, under = false, K = 14) => {
    const r = rim(z), w = xw(z), hi = under ? mul(col, 0.35) : col;
    for (let i = 0; i < K; i++) {
      const xa = lerp(-w, w, i / K), xc = lerp(-w, w, (i + 1) / K);
      if (!under) { t.quad([xa, floor, z], [xc, floor, z], [xc, topAt(xc), z], [xa, topAt(xa), z], mul(col, 0.4), col); continue; }
      t.quad([xa, floor, z], [xc, floor, z], [xc, seeY - 0.1, z], [xa, seeY - 0.1, z], mul(col, 0.35), mul(col, 1.15));
      t.quad([xa, seeY - 0.1, z], [xc, seeY - 0.1, z], [xc, topAt(xc), z], [xa, topAt(xa), z], mul(col, 1.15), hi);
    }
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
      const xa = s * lerp(w, r.x, i / 3), xc = s * lerp(w, r.x, (i + 1) / 3);
      const foot = x => under && flatEnd > 0.02 ? Math.min(r.m * Math.abs(x) + LIFT, topAt(x) - 0.03) : r.m * Math.abs(x) + LIFT;
      t.quad([xa, foot(xa), z], [xc, foot(xc), z], [xc, Math.max(topAt(xc), foot(xc)), z], [xa, topAt(xa), z], col, hi);
    }
  };
  across(-pz, x => coam(x, -pz), C.panel, true);
  across(zb, x => deck(x, zb), mul(wall, 0.7), false, 8);
  yield;
  // ---- the coaming ahead of the panel, and the deck behind the seat: smooth sheets, closer rows of points at their shoulders
  const sheet = (zA, zB, R, K, at, col, bend) => t.grid(Array.from({ length: R + 1 }, (_, r) => { const z = lerp(zA, zB, r / R), x = rim(z).x; return Array.from({ length: K + 1 }, (_, c) => { const v = c / K * 2 - 1, u = bend ? Math.sin(v * Math.PI / 2) : v; return [u * x, at(u * x, z), z]; }); }), (r) => typeof col === 'function' ? col(r / R) : col);
  t.k = KIND.coaming;
  sheet(-pz, front, 6, 16, coam, k => mul(C.cloth, 1.7 - 0.8 * k), true);
  t.k = 0; sheet(zb, rear, Math.max(5, Math.round((rear - zb) / 0.3)), 6, deck, mul(wall, 0.55), false);
  { // ---- its hood over the panel: out to a fat rolled edge, back under it, and the stitching along the roll. At the
    // shoulders the edge sweeps back toward the pilot, so the hood wraps round into the sills.
    const K = 20, X = rim(-pz).x, edge = early ? C.leather : mul(C.cloth, 2), sweep = x => 0.07 * smooth(0.74, 1, Math.abs(x) / X), rows = [];
    const roll = [[-0.6, 0.1], [0.15, 0.02], [0.72, -0.32], [1, -1], [0.72, -1.7], [0, -2], [-1, -1.9]];       // round the edge: [toward the pilot, up], in rolls
    rows.push(Array.from({ length: K + 1 }, (_, c) => { const x = Math.sin((c / K * 2 - 1) * Math.PI / 2) * X; return [x, coam(x, -pz), -pz]; }));
    const lump = (x, k) => (0.0015 * Math.sin(x * 21 + 1 + k) + 0.0011 * Math.sin(x * 47 + 2.6 * k)) * smooth(X, X * 0.8, Math.abs(x));      // (padding under cloth: never one ruled line)
    for (const [f, u] of roll) rows.push(rows[0].map(p => [p[0], p[1] + u * ROLL + lump(p[0], 0) - fall(p[0]), lipZ + sweep(p[0]) - ROLL + f * ROLL + 1.6 * lump(p[0], 1)]));
    t.k = KIND.coaming; for (const s of [1, -1]) for (let i = 0; i < 5; i++) {      // two seams where the pieces of its cover meet, from the edge to the windscreen's foot
      const x = q => s * (0.2 - 0.05 * q), z = q => lerp(-pz, lerp(-pz, front, 0.8), q), a = i / 5, b = (i + 1) / 5, p = (q, o) => [x(q) + o, coam(x(q) + o, z(q)) + 0.0011, z(q)];
      t.quad(p(a, -0.0016), p(a, 0.0016), p(b, 0.0016), p(b, -0.0016), C.black); t.quad(p(a, 0.0045), p(a, 0.0062), p(b, 0.0062), p(b, 0.0045), mul(C.cloth, 3)); }
    t.k = early ? KIND.cloth : KIND.coaming;
    t.grid(rows, r => r === 0 ? mul(C.cloth, 1.7) : r < 6 ? mul(edge, [0, 0.9, 1.15, 1.35, 0.9, 0.45][r]) : C.black);
    for (let c = 1; c < K - 1; c++) { const a = rows[7][c], b = rows[7][c + 1], up = p => Math.min(p[1] + ROLL, seeY + 0.02); t.quad(a, b, [b[0], up(b), -pz + 0.001], [a[0], up(a), -pz + 0.001], C.black); }      // (the dark under it)
    t.k = KIND.cloth;
    const n = early ? 28 : 40, w = X * 0.78;
    for (let i = 0; i < n; i++) {  // (thread: two short lines to a stitch, on the part of the roll that faces the pilot)
      const x = lerp(-w, w, (i + 0.5) / n), y = coam(x, -pz) + lump(x, 0) - fall(x), z = lipZ + sweep(x) - ROLL + 1.6 * lump(x, 1), h = w / n * 0.62, at = (f, u) => [y + u * ROLL, z + f * ROLL + 0.0012];
      const [ya, za] = at(0.8, -0.46), [yc, zc] = at(0.72, -0.28), tilt = early ? 0.0015 : 0;
      t.quad([x - h, ya, za], [x + h, ya + tilt, za], [x + h, yc + tilt, zc], [x - h, yc, zc], C.thread);
    } }
  t.k = 0;

  yield;
  // ---- the canopy's own frame, seen from within: the outside frame (hidden from the seat) drawn again a little inside
  // the glass. Its sill rails go in as they are. Of its hoops, the one ahead (the windscreen's bow) is a proper casting
  // with rounded edges, rubber down both sides where the glass sits in it, and screws; the ones behind are plain bands.
  const F = model.parts.frame, hoops = [], bar = mul(wall, 0.5);
  const ordered = pts => { const cy = Math.min(...pts.map(p => p[1])) - 0.05; return pts.sort((a, b) => Math.atan2(a[1] - cy, a[0]) - Math.atan2(b[1] - cy, b[0])); };
  // round a hoop: deep (into the cockpit) and wide (fore and aft) at its top; half as much again at its feet
  const bow = (pts, z, deepIn, w, n, fancy) => {
    let line = spline(ordered(pts), n); if (fancy) for (let k = 0; k < 8; k++) line = line.map((p, i) => (i && i < n ? [0, 1, 2].map(j => (line[i - 1][j] + 2 * p[j] + line[i + 1][j]) / 4) : p));      // (a casting, not the glass's own corners: eased, four millimetres at the crown)
    const mid = line.map(p => p[1]), top = Math.max(...mid), low = Math.min(...mid);
    const P = fancy ? [[0.1, 0.66], [0.55, 0.58], [0.95, 0.32], [1.05, 0], [0.95, -0.32], [0.55, -0.58], [0.1, -0.66]] : [[0.2, 0.5], [1, 0], [0.2, -0.5]];
    const rows = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], T = unit([b[0] - a[0], b[1] - a[1], 0]), inX = -T[1], inY = T[0], g = 1.55 - 0.55 * smooth(0.05, 0.75, (p[1] - low) / (top - low));      // (the points go round from the right foot to the left: in is to the left of the way we go)
      return P.map(([d, q]) => [p[0] + inX * d * deepIn * g, p[1] + inY * d * deepIn * g, z + q * w * g]);
    });
    const tone = fancy ? [0.3, 0.36, 0.9, 1.3, 0.9, 0.36, 0.3] : [0.6, 1.2, 0.6], base = fancy ? mul(mix(wall, [0.1, 0.102, 0.104], 0.45), 1.35) : mul(wall, 0.55);
    t.grid(rows, (r, c) => mul(base, tone[c]), { kind: fancy ? c => c < 1 || c > 4 ? KIND.rubber : KIND.metal : KIND.metal });
    if (fancy) { t.k = KIND.metal; for (let i = 2; i < n - 1; i += 2) { const p = rows[i][3]; if (Math.abs(p[0]) < -p[2] * 0.2) continue; const q = rows[i][0], o = rows[i][6], m = [(q[0] + o[0]) / 2, (q[1] + o[1]) / 2, (q[2] + o[2]) / 2]; t.stud(p, unit(sub(p, m)), 0.0042, C.bolt, 4); } t.k = 0; }
    return rows;
  };
  if (F?.attributes?.position) {
    const P = F.attributes.position, I = F.index, n = I ? I.count : P.count, v = [null, null, null], col = mul(wall, 0.42), mm = z => Math.round(z * 1000);
    const put = a => { const z = P.getZ(a) - E.z, by = sill(z).y; return [P.getX(a) * 0.962, by + (P.getY(a) - E.y - by) * 0.962, z]; };
    // the stations where the frame goes over the top are its hoops' rings; rings within a hand of each other are one hoop
    const high = new Map();
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i) - E.z, s = sill(z); if (z < 2.8 && P.getY(i) - E.y - s.y > 0.55 * (s.top - s.y)) high.set(mm(z), null); }
    for (const z of [...high.keys()].sort((a, b) => a - b)) { let h = hoops[hoops.length - 1]; if (!h || z - h.z1 > 90) hoops.push(h = { z0: z, z1: z, zs: [] }); h.z1 = z; h.zs.push(z); high.set(z, h); }
    for (let i = 0; i < n; i += 3) {
      let far = false, h = null;
      for (let j = 0; j < 3; j++) {
        v[j] = put(I ? I.getX(i + j) : i + j); if (v[j][2] > 2.8) far = true;
        const hj = high.get(mm(v[j][2])) ?? null; h = j === 0 || h === hj ? hj : null;
      }
      if (!far && !h) t.tri(v[0], v[1], v[2], col, col, mul(col, 1.3));      // (a triangle wholly on one hoop is left out: the casting below stands for it)
    }
    for (const h of hoops) {
      const mid = (h.z0 + h.z1) / 2, zr = h.zs.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a);
      h.pts = []; h.z = zr / 1000; h.wide = 0; h.rows = null;
      for (let i = 0; i < P.count; i++) if (mm(P.getZ(i) - E.z) === zr) { const q = put(i); if (!h.pts.some(p => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.004)) h.pts.push([q[0], q[1]]); }
      if (h.pts.length < 4) continue;
      const ahead = h.z < -0.2; const near = clamp(-h.z / 0.45, 0.7, 1); h.wide = ahead ? (older ? 0.03 : 0.025) * near : 0.022;
      h.rows = bow(h.pts, h.z, ahead ? (older ? 0.0105 : 0.0125) * near : 0.01, h.wide, ahead ? 36 : 12, ahead);
    }
  }
  // The struts of a windscreen of flat panes (src/aircraft/panes.js, round 13; seen from the seat since round 15): from low down on the nose up to
  // the bow either side of the front pane, a finger wide, a rubber lip along each edge. Only where they come up past the coaming outside the twelve
  // degrees the pilot fights through (not the CJ-3's, the VG-31's, nor the BW-52's post on the middle line: there they stay left out).
  const flat = model.parts.canopy?.userData?.hood, S1 = flat?.screen;
  const outAt = () => { for (let k = 0; k <= 1; k += 0.02) { const z = lerp(S1.zF, S1.bowZ, k), x = S1.strut(z), d = E.z - z; if (Math.atan2(flat.over(x, z) - E.y, Math.hypot(x, d)) > -0.21) return Math.atan2(x, d); } return 0; };
  if (S1 && !S1.split && outAt() > 0.215) {
    const from = lerp(S1.zF, S1.bowZ, 0.3), P = [[1, -0.2], [0.62, 0.6], [0, 1], [-0.62, 0.6], [-1, -0.2]], base = mul(wall, 0.6), tone = [0.25, 0.9, 1.2, 0.9, 0.25];
    const bars = [1, -1].map(s => z => s * S1.strut(z));
    for (const x of bars) {
      const rows = [0, 0.33, 0.66, 1].map(k => {
        const z = lerp(from, S1.bowZ, k), X = x(z), y = flat.over(X, z) - E.y, zz = z - E.z, by = sill(zz).y, p = [X * 0.962, by + (y - by) * 0.962, zz], l = Math.hypot(p[0], p[1], p[2]), to = p.map(v => -v / l), half = 0.0075 + 0.0015 * (1 - k);
        const across = unit([to[1] * 0 - to[2] * 1, 0, to[0]]);      // (square to the line of sight, level)
        return P.map(([q, d]) => p.map((v, i) => v + across[i] * q * half + to[i] * d * 0.007));
      });
      t.grid(rows, (r, c) => mul(base, tone[c]), { kind: c => (c < 1 || c > 2 ? KIND.rubber : KIND.metal) });
    }
  }
  // one more hoop under the glass at the canopy's ring nearest z (an older hood has more of them); not where the frame
  // has a hoop of its own already
  const hoop = zWant => {
    const P = model.parts.canopy.attributes.position, zr = M.rings.reduce((a, b) => Math.abs(b - zWant) < Math.abs(a - zWant) ? b : a), pts = [];
    if (hoops.some(h => Math.abs(h.z - zr) < 0.15)) return;
    const by = sill(zr).y;
    for (let i = 0; i < P.count; i++) if (Math.abs(P.getZ(i) - E.z - zr) < 0.003) { const q = [P.getX(i) * 0.95, by + (P.getY(i) - E.y - by) * 0.95]; if (!pts.some(p => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.004)) pts.push(q); }
    if (pts.length < 4) return;
    // (the glass is flat between its corners there; a hoop is a bent tube: its line is eased three times over, or it is a polygon against the sky)
    let line = spline(ordered(pts), 24).map(p => [p[0], p[1]]); for (let k = 0; k < 3; k++) line = line.map((p, i) => (i && i < 24 ? [0, 1].map(j => (line[i - 1][j] + 2 * p[j] + line[i + 1][j]) / 4) : p));
    bow(line, zr, 0.008, 0.018, zWant < 0 ? 28 : zWant > 0.3 ? 8 : 12, false);
  };
  if (early) { hoop(-0.2); hoop(0.38); hoop(0.9);
    // the hood's spine overhead, from the first hoop back: a finger wide
    for (let i = 0; i < 8; i++) { const za = lerp(-0.2, 1.0, i / 8), zc = lerp(-0.2, 1.0, (i + 1) / 8), ya = sill(za).top * 0.95 + sill(za).y * 0.05, yc = sill(zc).top * 0.95 + sill(zc).y * 0.05; t.quad([-0.004, ya - 0.004, za], [0.004, ya - 0.004, za], [0.004, yc - 0.004, zc], [-0.004, yc - 0.004, zc], bar); }
  } else if (older) hoop(0.18);
  const front1 = hoops.filter(h => h.rows && h.z < -0.2).sort((a, b) => b.z - a.z)[0];
  if (front1) { // ---- a grab handle up each leg of the bow, and a rail along each sill behind it
    const R = front1.rows, n = R.length - 1; t.k = KIND.metal;
    for (const s of [1, -1]) {
      const leg = i => R[s > 0 ? i : n - i][3], i0 = R.findIndex((r, i) => leg(i)[1] > -0.27), a = leg(i0), b = leg(Math.max(i0 + 1, R.findIndex((r, i) => i > i0 && i < n / 2 && Math.hypot(...sub(leg(i), leg(i0))) > 0.19))), out = (p, k) => [p[0] - s * k, p[1] - k * 0.1, p[2] + k * 0.75];
      t.tube([a, out(lerp3(a, b, 0.06), 0.024), out(lerp3(a, b, 0.5), 0.029), out(lerp3(a, b, 0.94), 0.024), b], 0.0062, 5, early ? mul(C.yellow, 0.2) : mul(C.worn, 0.3), [0, 0, 1]);
      const at = z => { const r = rim(z); return [s * (r.x - 0.045), r.y + 0.018, z]; };
      t.tube([front1.z + 0.05, -0.2, 0, 0.2, zb - 0.02].map(at), 0.009, 5, mul(wall, 0.8), [0, 1, 0], 3);
      for (const z of [-0.28, 0.02, 0.3]) { const p = at(z); t.tube([[p[0], p[1], z], [p[0] + s * 0.012, p[1] - 0.03, z]], 0.007, 4, mul(wall, 0.6), [0, 0, 1]); }
    }
    t.k = 0;
  }

  yield;
  // ---- the panel: its plates and seams, screens in their frames with keys round them, dials in theirs, lamps and switches
  const zp = -pz + 0.005, zf = -pz + 0.002, screens = {}, dials = [];
  // a darker halo on the panel round something that stands proud of it
  const halo = (x0, x1, y0, y1, w) => { const o = mul(C.panel, 0.95), n = mul(C.panel, 0.22), a = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], b = [[x0 - w, y0 - w * 1.5], [x1 + w, y0 - w * 1.5], [x1 + w, y1 + w * 0.6], [x0 - w, y1 + w * 0.6]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.quad([...b[i], zf], [...b[j], zf], [...a[j], zf], [...a[i], zf], o, n); } };
  // a screen's frame: corners cut, its face leaning in to the glass, a wall down to it; keys along its sides
  const bezel = (x0, x1, y0, y1, b, keys, sides) => {
    halo(x0 - b, x1 + b, y0 - b, y1 + b, 0.012);
    const loop = (o, z, cut) => { const X0 = x0 - o, X1 = x1 + o, Y0 = y0 - o, Y1 = y1 + o; return [[X0 + cut, Y0, z], [X1 - cut, Y0, z], [X1, Y0 + cut, z], [X1, Y1 - cut, z], [X1 - cut, Y1, z], [X0 + cut, Y1, z], [X0, Y1 - cut, z], [X0, Y0 + cut, z]]; };
    const L = [loop(b, zp - 0.004, b * 0.45), loop(b, zp + 0.010, b * 0.45), loop(b - 0.002, zp + 0.013, b * 0.42), loop(0.0015, zp + 0.011, 0.001), loop(0, zp - 0.001, 0)], tone = [0.35, 0.9, 1.25, 0.8, 0.12];
    t.k = KIND.screen;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, up = 1 + 0.25 * (i === 4 ? 1 : i === 0 ? -1 : 0); if (area(L[r][i], L[r][j], L[r + 1][j]) + area(L[r][i], L[r + 1][j], L[r + 1][i]) > 1e-10) t.quad(L[r][i], L[r][j], L[r + 1][j], L[r + 1][i], mul(C.bezel, tone[r] * up), mul(C.bezel, tone[r + 1] * up)); }
    const zk = zp + 0.0115, m = b * 0.52, kw = Math.min(0.0075, (x1 - x0) / keys * 0.36), kh = b * 0.27, light = mul(C.sw, 0.2);
    for (let i = 0; i < keys; i++) {
      const u = (i + 0.5) / keys, x = lerp(x0, x1, u), y = lerp(y0, y1, u);
      if (sides.includes('t')) t.key(x, y1 + m, kw, kh, zk, zk + 0.004, light); if (sides.includes('b')) t.key(x, y0 - m, kw, kh, zk, zk + 0.004, light);
      if (sides.includes('l')) t.key(x0 - m, y, kh, kw, zk, zk + 0.004, light); if (sides.includes('r')) t.key(x1 + m, y, kh, kw, zk, zk + 0.004, light);
    }
    t.k = KIND.metal; for (const [bx, by] of [[x0 - m, y0 - m], [x1 + m, y0 - m], [x0 - m, y1 + m], [x1 + m, y1 + m]]) t.stud([bx, by, zk], [0, 0, 1], 0.003, C.bolt);
    t.k = 0;
  };
  for (const name of names) {
    const [x0, x1, d0, d1] = S.screens[name], y1 = seeY - d0, y0 = seeY - d1;
    screens[name] = [[x0, y0, zp], [x1, y0, zp], [x1, y1, zp], [x0, y1, zp]].map(abs);
    if (!S.oneScreen) bezel(x0, x1, y0, y1, bz, modern ? 5 : 4, modern ? 'tblr' : 'b');
    if (S.scope && name === 'radar') { // a rubber hood round the scope, to keep the sun off it
      const h = 0.045, q = 0.004, k = mul(C.cloth, 1.7), a = [[x0 - q, y0 - q], [x1 + q, y0 - q], [x1 + q, y1 + q], [x0 - q, y1 + q]], o = [[x0 - 0.012, y0 - 0.012], [x1 + 0.012, y0 - 0.012], [x1 + 0.012, y1 + 0.012], [x0 - 0.012, y1 + 0.012]], z = i => zp + (i > 1 ? h : h * 0.35);
      t.k = KIND.rubber;
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.quad([...a[i], zp + 0.01], [...a[j], zp + 0.01], [...o[j], z(j)], [...o[i], z(i)], C.black, k); t.quad([...o[i], z(i)], [...o[j], z(j)], [o[j][0] + Math.sign(o[j][0] - (x0 + x1) / 2) * 0.004, o[j][1] + (j > 1 ? 0.004 : -0.004), z(j) - 0.003], [o[i][0] + Math.sign(o[i][0] - (x0 + x1) / 2) * 0.004, o[i][1] + (i > 1 ? 0.004 : -0.004), z(i) - 0.003], mul(k, 1.6)); }
      t.k = 0;
    }
  }
  if (S.oneScreen && names.length) { // one pane of glass across the panel, a row of keys under it
    const all = names.map(k => S.screens[k]);
    bezel(Math.min(...all.map(a => a[0])), Math.max(...all.map(a => a[1])), seeY - all[0][3], seeY - all[0][2], bz, 18, 'b');
  }
  for (const [kind, x, d, r] of S.dials) {
    const y = seeY - d;
    dials.push({ kind, centre: abs([x, y, zp + 0.002]), radius: r, normal: [0, 0, 1] });
    halo(x - r * 0.95, x + r * 0.95, y - r * 0.95, y + r * 0.95, r * 0.42);
    t.k = KIND.metal; t.ring(x, y, zp - 0.003, r, r * 0.17, 0.013, modern ? C.bezel : mul(C.worn, 0.5), r > 0.04 ? 18 : 12);
    if (!modern && r > 0.034) for (const a of [45, 135, 225, 315]) t.stud([x + Math.cos(a * DEG) * r * 1.31, y + Math.sin(a * DEG) * r * 1.31, zf], [0, 0, 1], 0.0034, C.bolt, 4);
    if (kind === 'height' || kind === 'attitude') t.knob(x + (x > 0 ? -1 : 1) * r * 0.93, y - r * 0.95, 0.006, zp, zp + 0.018, mul(C.sw, 0.4), 6);      // what sets it
    t.k = 0;
  }
  const low = Math.max(0.2, ...names.map(k => S.screens[k][3] + bz), ...S.dials.map(d => d[2] < 0.25 ? d[2] + d[3] * 1.2 : 0)) + 0.024;
  { // a row of switches under everything on the panel, a guarded red one among them, and pale placards (no words); seams beside them
    const y = seeY - low, w = Math.min(xi(-pz), wide) - 0.03, n = early ? 8 : older ? 10 : 13;
    for (let i = 0; i < n; i++) {
      const x = lerp(-w, w, i / (n - 1)), hot = i === n - 2;
      if (modern) { t.k = KIND.screen; t.key(x, y, 0.0085, 0.0075, zf, zp + 0.008, hot ? mul(C.red, 0.7) : i % 4 === 1 ? mul(C.white, 0.42) : mul(C.sw, 0.26)); }
      else { t.k = KIND.metal; t.stud([x, y, zf], [0, 0, 1], 0.0075, mul(C.sw, 0.6), 5, 0.3); t.tube([[x, y, zf], [x, y + (i % 3 ? 0.008 : -0.008), zp + 0.018]], j => j ? 0.0044 : 0.0027, 4, C.sw, [0, 1, 0], 2); if (hot) { t.k = 0; t.box(x - 0.01, x + 0.01, y - 0.004, y + 0.016, zp + 0.016, zp + 0.022, C.red, mul(C.red, 0.5)); } }
      t.k = 0; t.face([x - 0.011, y + 0.0125, zf], [x + 0.011, y + 0.0125, zf], [x + 0.011, y + 0.017, zf], [x - 0.011, y + 0.017, zf], mul(C.white, hot ? 0.9 : 0.45));
    }
    for (const q of [y - 0.02, -0.64]) t.quad([-xw(-pz), q, zf], [xw(-pz), q, zf], [xw(-pz), q + 0.0025, zf], [-xw(-pz), q + 0.0025, zf], C.black);
    for (const s of [1, -1]) { t.k = KIND.metal; for (const q of [seeY - 0.012, y - 0.008, y - 0.034, -0.625]) t.stud([s * (Math.min(xi(-pz), wide) - 0.008), q, zf], [0, 0, 1], 0.0036, C.bolt); t.k = 0; }
    // what an upright phone shows under that: two plates of knobs either side of the pedestal
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const x = s * (0.125 + i * 0.052); t.k = KIND.rubber; t.knob(x, Math.min(y - 0.062, -0.55), 0.013, zf, zp + 0.018, mul(C.sw, 0.25)); t.k = KIND.lamp; t.key(x, Math.min(y - 0.062, -0.55) + 0.026, 0.007, 0.004, zf, zp + 0.003, i === 1 ? mul(C.amber, 0.5) : mul(C.green, 0.6)); t.k = 0; }
  }
  // the lamps that say something is wrong: one each side under the coaming's edge, clear of the instruments, and a short row in the older ones
  const warn = [];          // (where the red ones are: src/hurt-show.js lights them)
  { const x = wide + 0.004, y = seeY - 0.014; t.k = KIND.lamp;
    for (const s of [1, -1]) if (x < rim(-pz).x * 0.8) { t.key(s * x, y, 0.009, 0.0065, zf, zp + 0.008, mul(C.red, 0.55)); warn.push(abs([s * x, y, zp + 0.012])); t.key(s * x, y - 0.019, 0.009, 0.0065, zf, zp + 0.008, mul(C.amber, 0.5)); }
    t.k = 0; }
  yield;
  // ---- the pedestal between the pilot's knees, and the rudder pedals in their wells
  { const h = 0.1, z1 = -pz + 0.2, y0 = Math.min(seeY - low - 0.075, -0.56), y1 = y0 - 0.13;
    t.quad([-h, floor, z1], [h, floor, z1], [h, y1, z1], [-h, y1, z1], deep, mul(wall, 0.7)); t.quad([-h, y1, z1], [h, y1, z1], [h, y0, zp], [-h, y0, zp], mul(wall, 0.75), mul(wall, 0.9));
    for (const s of [1, -1]) { t.tri([s * h, y1, z1], [s * h, y0, zp], [s * h, y1, zp], mul(wall, 0.45)); t.quad([s * h, floor, z1], [s * h, floor, zp], [s * h, y1, zp], [s * h, y1, z1], deep, mul(wall, 0.45)); }
    t.at = frameAt([0, y1, z1], [1, 0, 0], sub([0, y0, zp], [0, y1, z1])); const L = Math.hypot(y0 - y1, z1 - zp);
    t.k = KIND.screen; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) t.key(-0.036 + c * 0.024, L * 0.36 + r * 0.022, 0.0085, 0.0075, 0, 0.006, r === 2 && c === 3 ? mul(C.yellow, 0.6) : mul(C.sw, 0.3));
    t.k = KIND.rubber; for (const x of [-0.045, 0.045]) t.knob(x, L * 0.17, 0.015, 0, 0.02, mul(C.sw, 0.25)); t.k = KIND.lamp; t.quad([-0.05, L * 0.76, 0.002], [0.05, L * 0.76, 0.002], [0.05, L * 0.88, 0.002], [-0.05, L * 0.88, 0.002], mul(C.green, 0.35)); t.at = null; t.k = 0;
    for (const s of [1, -1]) { t.quad([s * 0.12, floor + 0.02, zf], [s * 0.25, floor + 0.02, zf], [s * 0.25, -0.68, zf], [s * 0.12, -0.68, zf], C.black); t.k = KIND.metal; t.box(Math.min(s * 0.14, s * 0.23), Math.max(s * 0.14, s * 0.23), -0.86, -0.76, zp + 0.03, zp + 0.045, mul(C.worn, 0.7), mul(C.worn, 0.25)); for (const q of [-0.84, -0.81, -0.78]) t.box(Math.min(s * 0.14, s * 0.23), Math.max(s * 0.14, s * 0.23), q, q + 0.006, zp + 0.045, zp + 0.05, C.worn, C.black); t.k = 0; } }

  yield;
  // ---- the quarter panels: from the panel's ends back along each side, falling away toward the pilot's elbows. The
  // left one carries the throttle and the undercarriage handle, the right one lamps and switches (and a side stick).
  const wF = Math.min(Math.max(xi(-pz), wide), sill(-pz).w - 0.03), wR = Math.min(sill(zR).w - 0.08, Math.max(xi(zR) + 0.01, wF + 0.02)), yR = -0.4, zF = zp + 0.004, yF = Math.min(coam(wF, -pz) - 2 * ROLL, seeY) - 0.022;
  const top = (s, u) => [s * lerp(wF, wR, u), lerp(yF, yR, u), lerp(zF, zR, u)];
  for (const s of [1, -1]) {
    const a = top(s, 0), b = top(s, 1), H = 0.24, dn = unit([-s * 0.14, -1, 0.3]), al = [a[0] + dn[0] * H, a[1] + dn[1] * H, a[2] + dn[2] * H], bl = [b[0] + dn[0] * H, b[1] + dn[1] * H, b[2] + dn[2] * H], face = mul(C.panel, 1.15), n = 6;
    const cap = (p, k) => { const r = rim(p[2]); return [s * Math.min(sill(p[2]).w - 0.012, r.x), Math.min(Math.max(r.y - 0.004, p[1] - 0.09), flatEnd > 0.02 ? p[1] : 9), p[2]]; };      // its top falls outward to the rim
    for (let i = 0; i < n; i++) {
      const p = lerp3(a, b, i / n), q = lerp3(a, b, (i + 1) / n), pl = lerp3(al, bl, i / n), ql = lerp3(al, bl, (i + 1) / n), dim = 0.45 + 0.55 * smooth(0, 0.5, i / n), di2 = 0.45 + 0.55 * smooth(0, 0.5, (i + 1) / n);
      t.tri(pl, ql, q, mul(face, dim * 0.6), mul(face, di2 * 0.6), mul(face, di2)); t.tri(pl, q, p, mul(face, dim * 0.6), mul(face, di2), mul(face, dim));
      t.quad(p, q, cap(q), cap(p), mul(wall, 0.75), mul(wall, 0.4));
    }
    t.quad([b[0], floor, b[2]], [s * sill(zR).w * 0.97, floor, b[2]], cap(b), b, deep, mul(wall, 0.6)); t.quad(bl, [b[0], bl[1], b[2]], b, b, mul(wall, 0.4)); t.quad(al, bl, [bl[0], floor, bl[2]], [al[0], floor, al[2]], mul(wall, 0.4), deep);
    t.k = KIND.rubber; t.tube([a, lerp3(a, b, 0.33), lerp3(a, b, 0.66), b], 0.0075, 5, mul(C.cloth, 1.8)); t.k = 0;                   // a rubber roll along its edge
    const L = Math.hypot(...sub(b, a)); t.at = s > 0 ? frameAt(a, sub(b, a), mul(dn, -1)) : frameAt(b, sub(a, b), mul(dn, -1));
    const X = u => s > 0 ? u * L : (1 - u) * L;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const u = 0.13 + i * 0.165, y = -0.034 - r * 0.048; if (r > 0 && (i === 0 || (s < 0 && i > 1 && i < 4))) continue;                      // (what stands proud there would cover the panel's own screens; and the undercarriage handle's place)
      if (r === 0 && s > 0) { t.k = KIND.lamp; t.key(X(u), y, 0.014, 0.007, 0, 0.004, mul(i === 3 ? C.amber : i === 1 ? C.red : C.green, i === 3 ? 0.8 : 0.4)); }
      else if (r === 2) { t.k = KIND.rubber; t.knob(X(u), y, 0.0125, 0, 0.018, mul(C.sw, 0.3)); }
      else if (modern) { t.k = KIND.screen; t.key(X(u), y, 0.011, 0.009, 0, 0.007, i === 2 ? mul(C.white, 0.42) : mul(C.sw, 0.28)); }
      else { t.k = KIND.metal; t.stud([X(u), y, 0], [0, 0, 1], 0.009, mul(C.sw, 0.6), 5, 0.3); t.tube([[X(u), y, 0], [X(u), y + (i % 2 ? 0.01 : -0.01), 0.024]], j => j ? 0.0052 : 0.0031, 4, i === 3 ? C.yellow : C.sw, [0, 1, 0], 2); }
      t.k = 0; if (r) t.face([X(u) - 0.013, y + 0.0165, 0.001], [X(u) + 0.013, y + 0.0165, 0.001], [X(u) + 0.013, y + 0.021, 0.001], [X(u) - 0.013, y + 0.021, 0.001], mul(C.white, 0.5));
    }
    if (s < 0) { // the undercarriage handle: a lever with a wheel on its end
      t.k = KIND.metal; t.box(X(0.52) - 0.016, X(0.52) + 0.016, -0.165, -0.07, 0, 0.003, C.black); t.tube([[X(0.52), -0.15, 0.004], [X(0.52), -0.1, 0.036]], 0.0045, 6, C.worn);
      t.k = KIND.rubber; t.tube([[X(0.52) - 0.009, -0.093, 0.041], [X(0.52) + 0.009, -0.093, 0.041]], 0.013, 10, mul(C.red, early ? 0.4 : 0.6), [0, 1, 0], 3); t.k = 0;
    }
    t.at = null;
  }

  yield;
  // ---- side consoles with rows of switches, the seat, and what stands on the coaming
  const cw = Math.min(xi(-0.5), xi(-0.1), xi(0.2)), cy = -0.6;
  for (const s of [1, -1]) {
    t.box(Math.min(s * cw, s * (cw - 0.13)), Math.max(s * cw, s * (cw - 0.13)), floor, cy, -pz + 0.2, 0.26, mul(wall, 1.1), deep);
    for (let i = 0; i < 4; i++) {
      t.at = frameAt([s * (cw - 0.065), cy, -0.4 + i * 0.14], [1, 0, 0], [0, 0, -1]);
      t.quad([-0.042, -0.054, 0.002], [0.042, -0.054, 0.002], [0.042, 0.054, 0.002], [-0.042, 0.054, 0.002], mul(C.panel, 1.7)); t.k = KIND.metal;                 // a plate with its own screws
      for (const [x, y] of [[-0.036, 0.047], [0.036, 0.047]]) t.stud([x, y, 0.002], [0, 0, 1], 0.003, C.bolt, 4);
      if ((i + (s > 0 ? 1 : 0)) % 3 === 2) { t.k = KIND.rubber; t.knob(-0.016, 0, 0.017, 0.002, 0.022, mul(C.sw, 0.25)); }
      else for (const x of [-0.022, 0.022]) for (const y of [-0.018, 0.024]) { t.k = KIND.screen; t.key(x, y, 0.007, 0.009, 0.002, modern ? 0.009 : 0.018, (i + (y > 0 ? 1 : 0)) % 4 === 0 && x > 0 ? mul(C.yellow, 0.6) : x > 0 ? mul(C.white, 0.36) : mul(C.sw, 0.3)); }
      t.at = null; t.k = 0;
    }
  }
  // the pilot's own legs (seen looking down, and at the foot of an upright phone): thighs on the seat, boots on the pedals, a board with a card strapped to the right one
  for (const s of [1, -1]) {
    const w = clamp(cw - 0.2, 0.118, 0.17), P = [[0.09, -0.70, 0.14], [w * 0.9, -0.672, -0.04], [w * 0.98, -0.628, -0.22], [w, -0.598, -0.36], [w, -0.602, -0.43], [w, -0.66, -0.475], [w * 1.02, -0.77, -0.515], [w * 1.04, -0.865, -0.55]], R = [0.082, 0.079, 0.07, 0.0625, 0.06, 0.054, 0.052, 0.046];
    t.k = KIND.cloth; t.tube(P.map(p => [s * p[0], p[1], p[2]]), i => R[i], 7, (q, j) => mul(SLEEVE, (q % 2 ? 1.15 : 0.7) * (0.9 + 0.2 * Math.sin(j * 2.1 + q))), [0, 0.2, -1]);
    t.k = KIND.rubber; t.tube([[s * w * 1.03, -0.80, -0.53], [s * w * 1.04, -0.875, -0.555], [s * w * 1.06, -0.90, -0.64], [s * w * 1.1, -0.905, -0.71]], i => [0.055, 0.052, 0.043, 0.026][i], 7, C.black, [0, 0.4, -1], 2);
    if (s > 0) { t.at = frameAt([w * 0.97, -0.558, -0.235], [1, 0, 0], [0, 0.2, -1]); t.k = KIND.screen; t.box(-0.052, 0.052, -0.075, 0.075, -0.012, 0.004, mul(C.bezel, 0.8), mul(C.bezel, 0.4)); t.k = KIND.paint; t.quad([-0.044, -0.066, 0.0046], [0.044, -0.066, 0.0046], [0.044, 0.056, 0.0046], [-0.044, 0.056, 0.0046], mul(C.white, 0.9)); for (let i = 0; i < 6; i++) t.quad([-0.036, 0.036 - i * 0.016, 0.005], [0.036 - (i * 7 % 4) * 0.009, 0.036 - i * 0.016, 0.005], [0.036 - (i * 7 % 4) * 0.009, 0.041 - i * 0.016, 0.005], [-0.036, 0.041 - i * 0.016, 0.005], mul(C.white, 0.3)); t.at = null; }
    t.k = 0;
  }
  const seatCol = early ? C.leather : mul(wall, 0.6);
  t.box(-0.2, 0.2, -0.8, -0.72, -0.24, 0.24, mul(seatCol, 1.2), mul(seatCol, 0.5));                                      // seat pan
  // (Seen over the shoulder, what is behind the head is a hand away and hides more than anything else in the cockpit: a
  // slab 19 cm wide there covered 53 degrees. So a head rest is a slim pad set back from the head, narrower at its top,
  // the seat's back slopes in at the shoulders, and each has a face, a side and an edge of its own shade, so what is
  // left of it reads as a padded thing in the light and not as a black block.)
  const slope = (w0, w1, y0, y1, z0, z1, col, back = 0.02) => {          // a block narrower at the top (w0, w1: half-widths), its front leaning back
    const A = [-w0, y0, z0], B = [w0, y0, z0], c = [w1, y1, z0 + back], D = [-w1, y1, z0 + back], F = [-w0, y0, z1], G = [w0, y0, z1], H = [w1, y1, z1], I = [-w1, y1, z1];
    t.quad(B, A, D, c, mul(col, 0.75), mul(col, 1.25)); t.quad(F, G, H, I, mul(col, 0.35), mul(col, 0.6)); t.quad(A, F, I, D, mul(col, 0.5), mul(col, 0.95)); t.quad(G, B, c, H, mul(col, 0.5), mul(col, 0.95)); t.quad(D, I, H, c, mul(col, 1.7));
  };
  if (early) { // a plain bucket: a low back, a small leather pad for the head, a plate of armour behind
    slope(0.2, 0.19, -0.78, -0.34, 0.2, 0.26, C.leather); slope(0.19, 0.1, -0.34, -0.17, 0.21, 0.27, C.leather);
    slope(0.052, 0.044, -0.11, 0.02, 0.265, 0.3, mul(C.leather, 1.5)); slope(0.13, 0.075, -0.17, 0.05, 0.31, 0.322, mul(wall, 1.1), 0);
  } else if (older) { // a broad back, a head rest, a striped pull loop over it
    slope(0.21, 0.2, -0.78, -0.32, 0.2, 0.29, mul(seatCol, 1.3)); slope(0.2, 0.1, -0.32, -0.14, 0.21, 0.3, mul(seatCol, 1.3)); slope(0.075, 0.055, -0.14, 0.055, 0.265, 0.33, mul(seatCol, 1.7));
    for (let i = 0; i < 5; i++) t.box(lerp(-0.05, 0.03, i / 4), lerp(-0.05, 0.03, i / 4) + 0.02, 0.058, 0.07, 0.275, 0.29, i % 2 ? C.black : C.yellow);
  } else { // a tall narrow seat: a head box between two posts that would break the canopy
    slope(0.19, 0.18, -0.78, -0.32, 0.2, 0.28, mul(seatCol, 1.3)); slope(0.18, 0.085, -0.32, -0.13, 0.21, 0.29, mul(seatCol, 1.3)); slope(0.056, 0.044, -0.13, 0.075, 0.265, 0.34, mul(seatCol, 1.8));
    t.box(-0.03, 0.03, -0.09, 0.03, 0.262, 0.27, mul(seatCol, 2.6), mul(seatCol, 1.7));                              // the pad on its face
    for (const s of [1, -1]) { t.k = KIND.metal; t.tube([[s * 0.078, -0.14, 0.31], [s * 0.078, 0.04, 0.31], [s * 0.074, 0.1, 0.318]], 0.0075, 6, mul(C.worn, 0.45), [0, 0, 1], 2); t.k = 0; }
  }

  yield;
  // ---- two small mirrors on short arms from the windscreen's bow, a little over level and outside the 25 degrees that
  // stay clear. What is in them is painted: sky, a pale line of horizon, the sea, and one of this aircraft's fins.
  if (front1) {
    // (as far forward as the glass is wide enough for one to clear the view ahead)
    const wideAt = (z, y) => { const c = sill(z); return c.w * Math.sqrt(Math.max(0, 1 - ((y - c.y) / Math.max(c.top - c.y, 0.05)) ** 2)) * 0.95; }, WIDE = 0.112;
    let z = front1.z + 0.035, x0 = 0, x1 = 0, y = 0;
    for (; z < -0.24; z += 0.01) { y = -z * Math.tan(3.8 * DEG); x1 = wideAt(z, y) - 0.012; x0 = x1 + z * WIDE; if (x0 > -z * Math.tan(25.6 * DEG)) break; }
    const high = -z * 0.029;
    let edge = null;                                   // how far out the bow is there, brought to the mirrors' own distance
    { const e = y / -z, a = front1.rows.map(r => [Math.abs(r[3][0]) / -front1.z, r[3][1] / -front1.z]);
      for (let i = 0; i < a.length - 1; i++) { const [p, q] = [a[i], a[i + 1]]; if ((p[1] - e) * (q[1] - e) <= 0 && p[1] !== q[1]) edge = Math.max(edge ?? 0, lerp(p[0], q[0], (e - p[1]) / (q[1] - p[1])) * -z); } }
    // (moved along to stand a finger from the bow, on whichever side of it there is room)
    if (edge !== null && edge > x1 + 0.02) { const m = Math.min(edge - 0.02 - x1, 0.03); x0 += m; x1 += m; } else if (edge !== null && edge < x0 - 0.02) { const m = Math.min(x0 - edge - 0.02, x0 + z * Math.tan(25.6 * DEG)); if (m > 0) { x0 -= m; x1 -= m; } }
    // What the right-hand mirror finds behind (the left one is the same turned over): in each of its columns, how high the aircraft stands in it, -1 at its foot
    // to 1 at its top. The same slightly domed glass as `sMirror` in src/cockpit-look.js: keep the two alike, or its horizon and its tail do not belong together.
    const tail = (mx, my, mz) => {
      const n = 48, top = new Float32Array(n + 1).fill(-1), P = model.parts.skin.attributes.position, I = model.parts.skin.index, count = I ? I.count : P.count, u = [0, 0, 0], v = [0, 0, 0];
      for (let i = 0; i < count; i += 3) {
        let near = false; for (let j = 0; j < 3; j++) { const a = I ? I.getX(i + j) : i + j, d = P.getZ(a) - E.z - mz; if (d < 2.4) { near = true; break; } u[j] = (((P.getX(a) - E.x - mx) / d - 0.16) / 0.7 + 0.5) * n; v[j] = ((P.getY(a) - E.y - my) / d + 0.03) / 0.17; }
        if (near || Math.max(u[0], u[1], u[2]) < 0 || Math.min(u[0], u[1], u[2]) > n) continue;
        for (let j = 0; j < 3; j++) { const k = (j + 1) % 3, [a, b] = u[j] < u[k] ? [j, k] : [k, j]; for (let c = Math.max(0, Math.round(u[a])); c <= Math.min(n, Math.round(u[b])); c++) top[c] = Math.max(top[c], u[b] - u[a] < 0.5 ? Math.max(v[a], v[b]) : lerp(v[a], v[b], clamp((c - u[a]) / (u[b] - u[a]), 0, 1))); }
      }
      // (only the corners that matter are kept: a straight run of them is one strip)
      const keep = [0]; const run = (a, b) => { let far = 0, at = -1; for (let i = a + 1; i < b; i++) { const e = Math.abs(top[i] - lerp(top[a], top[b], (i - a) / (b - a))); if (e > far) { far = e; at = i; } } if (far > 0.05 && b - a > 1) { run(a, at); keep.push(at); run(at, b); } }; run(0, n); keep.push(n);
      return keep.map(i => [i / n, clamp(top[i], -1, 1)]);
    };
    if (z < -0.24) for (const s of [1, -1]) {
      const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2, out = Array.from({ length: 12 }, (_, i) => { const a = (i + 0.5) / 12 * Math.PI * 2, k = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), 0.2); return [Math.cos(a) * k, Math.sin(a) * k]; });
      const loop = (g, dz) => out.map(([u, v]) => [s * cx + u * (hw + g), y + v * (high + g), z + dz]);
      t.k = KIND.rubber; t.grid([loop(-0.004, -0.018), loop(0.0045, 0), loop(0.002, 0.006), loop(-0.0015, 0.004)], r => mul(wall, [0.3, 0.9, 1.1, 0.2][r]), { loop: true });      // its case
      const Y = v => y - high + 2 * high * v, W = v => (v < 0.02 || v > 0.98 ? 0.86 : v < 0.2 || v > 0.8 ? 0.985 : 1) * (hw - 0.0005), strip = (v0, v1, lo, hi) => { const at = t.uv.length; t.quad([s * cx - W(v0), Y(v0), z + 0.0045], [s * cx + W(v0), Y(v0), z + 0.0045], [s * cx + W(v1), Y(v1), z + 0.0045], [s * cx - W(v1), Y(v1), z + 0.0045], lo, hi); [[v0, -1], [v0, 1], [v1, 1], [v0, -1], [v1, 1], [v1, -1]].forEach(([v, u], i) => { t.uv[at + i * 2] = 2.5 + 0.5 * u; t.uv[at + i * 2 + 1] = 2 * v - 1; }); };      // (`uv` over 2 says: a mirror, and where on it. What it shows is worked out in src/cockpit-look.js; the colours here are for anything that draws it without)
      t.k = KIND.glass; const sea = [0.03, 0.05, 0.065], near = [0.09, 0.13, 0.16], pale = [0.36, 0.38, 0.38], sky = [0.27, 0.34, 0.42], up = [0.1, 0.17, 0.27];
      strip(0, 0.14, sea, mix(sea, near, 0.35)); strip(0.14, 0.42, mix(sea, near, 0.35), near); strip(0.42, 0.5, pale, pale); strip(0.5, 0.86, sky, mix(sky, up, 0.75)); strip(0.86, 1, mix(sky, up, 0.75), up);
      // this aircraft's own back, wings and fins behind the seat, as that mirror finds them (`outline`): every one shows its own tail
      t.k = KIND.paint; const O = tail(cx, y, z), n = O.length - 1, sky0 = [0, 0.75, 0.66], px = i => s * (cx + (O[i][0] - 0.5) * 2 * hw * 0.96), py = v => Y(clamp((v + 1) / 2, 0.03, 0.96)), za = z + 0.0056;
      for (let i = 0; i < n; i++) { const a = O[i][1], b = O[i + 1][1]; if (Math.max(a, b) < -0.94) continue;
        const A = [px(i), py(-1), za], B = [px(i + 1), py(-1), za], Q = [px(i + 1), py(b), za], P = [px(i), py(a), za], lo = [0.09, 0.093, 0.098], hi = v => mul([0.2, 0.205, 0.215], 0.75 + 0.5 * clamp(v + 0.5, 0, 1));
        const own = t.uv.length; if (s > 0) { t.tri(A, B, Q, lo, lo, hi(b), sky0); t.tri(A, Q, P, lo, hi(b), hi(a), sky0); } else { t.tri(B, A, P, lo, lo, hi(a), sky0); t.tri(B, P, Q, lo, hi(a), hi(b), sky0); }
        for (let k = own; k < t.uv.length; k += 2) t.uv[k] = 4; }      // (`uv` over 3.5: his own aircraft, in the coat it wears)
      // the arm: from whichever edge is nearer the bow, across to the bow at that height as the pilot sees it, with a ball at the mirror's end
      if (edge !== null) {
        t.k = KIND.metal; const inner = Math.abs(edge - x0) < Math.abs(edge - x1), from = inner ? x0 : x1, b = front1.z / z;
        t.tube([[s * (from + (inner ? 0.006 : -0.006)), y, z - 0.012], [s * lerp(from, edge, 0.4), y + 0.002, z - 0.016], [s * edge * b, y * b, front1.z]], 0.0048, 6, mul(C.worn, 0.6), [0, 1, 0]);
        t.stud([s * edge * b, y * b, front1.z + front1.wide * 0.3], [0, 0, 1], 0.011, mul(wall, 0.8), 8, 0.6);
      }
      t.k = 0;
    }
  }

  yield;
  // ---- the head-up unit: the glass, as far ahead as the windscreen lets it stand, held at its sides by two cheeks on
  // the housing the picture is thrown from; on the housing's face, under the glass, the keys the pilot uses most
  let glass = null;
  const face = lipZ - 0.02, brow = -12.2 * DEG;                      // (nothing of the housing stands higher than 12 degrees down)
  if (S.glass) {
    const [half, lo, hi, thick] = S.glass;
    // its top stays under the windscreen's bow as the pilot sees it (a degree clear at the plate's corners): a shallow
    // windscreen makes a lower plate, but never one under 5 degrees up
    let th = Math.tan(hi * DEG);
    if (front1) {
      // the bow's lower edge as it is seen: across and up, over how far ahead
      const seen = front1.rows.map(r => r.reduce((m, p) => p[1] / -p[2] < m[1] ? [Math.abs(p[0] / p[2]), p[1] / -p[2]] : m, [0, 9])), midE = (Math.min(...seen.map(p => p[1])) + Math.max(...seen.map(p => p[1]))) / 2;
      const arc = seen.filter(p => p[1] > midE).sort((a, b) => a[0] - b[0]), xb = Math.tan(half * DEG); let yb = null;
      for (let i = 0; i < arc.length - 1 && yb === null; i++) if (arc[i + 1][0] >= xb) yb = Math.min(arc[i][1], arc[i + 1][1]);
      if (yb !== null) th = Math.max(Math.tan(7.5 * DEG) /* (the lead, at the round 8 merge: 5 left the ST-44's plate too short for the flight display; the bow may now cross its upper corners) */, Math.min(th, yb - Math.tan(1 * DEG)));
    }
    // (a shallow windscreen also brings it nearer, but never nearer than the coaming's edge; its top may stand a hand proud of the glass)
    let d = pz + 0.14; while (d > pz - S.over + 0.06 && th * d > sill(-d).top + 0.09) d -= 0.01;
    const hx = d * Math.tan(half * DEG), y0 = (d + 0.045) * Math.tan(lo * DEG), y1 = d * th, z0 = -(d + 0.045), z1 = -d;
    glass = { corners: [[-hx, y0, z0], [hx, y0, z0], [hx, y1, z1], [-hx, y1, z1]].map(abs) };
    // the cheeks: deep fore and aft, thin across, so from the seat they are two fine lines (an older glass's are heavier and reach further up)
    const up = older ? 0.75 : 0.5, slim = clamp(thick * 0.5, 0.005, 0.0115), col = older ? mul(wall, 0.62) : mul(C.bezel, 0.8), at = v => [lerp(y0, y1, v), lerp(z0, z1, v)];
    for (const s of [1, -1]) {
      const x = s * (hx + 0.002), xo = x + s * slim, yf = Math.min(coam(x, z0), y0 - 0.02) - 0.012, [ym, zm] = at(up), [yq, zq] = at(up * 0.16);      // (a flared foot, then one narrow bar to the top: tapering all the way they were two fangs)
      const side = q => [[q, yf, z0 - 0.046], [q, yf, z0 + 0.038], [q, yq, zq + 0.0125], [q, ym - 0.004, zm + 0.0105], [q, ym, zm + 0.007], [q, ym, zm - 0.007], [q, yq, zq - 0.016]], I = side(x), O = side(xo);
      t.k = KIND.screen;
      for (const [P, k] of [[I, 0.75], [O, 1]]) for (const [a, b, c] of [[0, 1, 2], [0, 2, 6], [6, 2, 3], [6, 3, 4], [6, 4, 5]]) t.tri(P[a], P[b], P[c], ...[a, b, c].map(q => mul(col, k * (q < 2 ? 0.6 : 1))));
      for (let i = 1; i < 6; i++) t.quad(I[i], O[i], O[i + 1], I[i + 1], mul(col, i < 3 ? 0.7 + i * 0.25 : 1.4), mul(col, i < 3 ? 0.95 + i * 0.25 : 1.4));
      t.k = KIND.metal; for (const v of [0.12, up * 0.62]) { const [yy, zz] = at(v); t.stud([(x + xo) / 2, yy, zz + 0.0125], [0, 0.2, 1], slim * 0.36, C.bolt); }
      t.box(Math.min(x - s * 0.014, xo + s * 0.01), Math.max(x - s * 0.014, xo + s * 0.01), yf - 0.004, yf + 0.012, z0 - 0.055, z0 + 0.05, mul(col, 0.8), mul(col, 0.3));      // its foot on the coaming
    }
    // (the plate's cut edges are drawn with the plate itself, cockpit.js: slivers of geometry this thin flickered)
    t.k = 0;
    // the housing: its face to the pilot just ahead of the coaming's edge, its top sloping up to the lens under the glass
    const bw = Math.min(hx * 0.48, 0.09), yb = coam(0, face) - 0.012, yt = -face * Math.tan(brow), zr = z0 + 0.03, yr = Math.min(-zr * Math.tan(brow + 0.35 * DEG), y0 - 0.012), c = 0.007;
    const sec = (y, z, w) => [[-w, yb - 0.02, z], [-w, y - c, z], [-w + c, y, z], [w - c, y, z], [w, y - c, z], [w, yb - 0.02, z]], fr = sec(yt, face, bw), bk = sec(yr, zr, bw * 0.92), body = mul(C.panel, 1.5);
    for (let i = 0; i < 5; i++) t.quad(fr[i], fr[i + 1], bk[i + 1], bk[i], mul(body, [0.6, 1.2, 1.35, 1.2, 0.6][i]), mul(body, 0.7));
    for (let i = 1; i < 5; i++) t.tri(fr[0], fr[i], fr[(i + 1) % 6], mul(body, 0.55), mul(body, 1.1), mul(body, 1.1));
    const h = yt - coam(0, face), ym = yt - h * 0.5, kh = Math.max(0.0035, h * 0.27), n = older ? 4 : 6;
    t.at = new THREE.Matrix4().setPosition(0, 0, face);
    t.k = KIND.lamp; t.key(0, ym, bw * 0.27, kh, 0, 0.002, mul(C.green, 0.6));
    t.k = KIND.screen; for (let i = 0; i < n; i++) { const k = i < n / 2 ? i - n / 2 : i - n / 2 + 1; t.key(Math.sign(k) * (bw * 0.36 + (Math.abs(k) - 0.5) * bw * (0.4 / (n / 2))), ym, bw * 0.13 / (n / 5), kh * 0.9, 0, 0.005, mul(C.sw, 0.28)); }
    t.k = KIND.rubber; for (const s of [1, -1]) t.knob(s * bw * 0.88, ym, Math.min(bw * 0.1, kh * 1.2), 0, 0.014, mul(C.sw, 0.35));
    t.at = null; t.k = KIND.glass;
    { const L = lerp(face, zr, 0.55), y = lerp(yt, yr, 0.55) + 0.0012, R = bw * 0.62, tilt = (yr - yt) / (zr - face), P = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, dz = Math.sin(a) * R * 0.8; return [Math.cos(a) * R, y + dz * tilt, L + dz]; }); for (let i = 1; i < 11; i++) t.tri(P[0], P[i], P[i + 1], [0.02, 0.05, 0.045], [0.05, 0.1, 0.09], [0.03, 0.07, 0.06]); }      // the lens
    t.k = 0;
  } else { // no glass: a reflector sight stands on the coaming, below the view: a round-shouldered body, its small slanted plate in a frame, a dimmer knob
    const z = face - 0.03, y = coam(0, z) - 0.01, yt = -z * Math.tan(brow), body = mul(wall, 0.9); t.k = KIND.paint;
    const sec = (q, w) => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [-Math.cos(a) * w, y + Math.pow(Math.sin(a), 0.6) * (yt - 0.008 - y), q]; });
    t.grid([sec(z + 0.012, 0.022), sec(z + 0.01, 0.03), sec(z - 0.08, 0.034), sec(z - 0.09, 0.02)], (r) => mul(body, [0.5, 1.2, 0.9, 0.4][r]));
    for (let i = 1; i < 8; i++) { const P = sec(z + 0.012, 0.022); t.tri(P[0], P[i], P[i + 1] ?? P[0], mul(body, 0.8)); }
    t.k = KIND.metal; for (const s of [1, -1]) t.box(s * 0.026 - 0.0018, s * 0.026 + 0.0018, yt - 0.014, yt, z - 0.05, z - 0.02, C.worn, mul(C.worn, 0.4)); t.k = KIND.glass; t.quad([-0.025, yt - 0.01, z - 0.02], [0.025, yt - 0.01, z - 0.02], [0.025, yt - 0.001, z - 0.05], [-0.025, yt - 0.001, z - 0.05], [0.04, 0.07, 0.06], [0.1, 0.16, 0.14]);
    t.k = KIND.rubber; t.at = new THREE.Matrix4().setPosition(0, 0, z + 0.012); t.knob(0.045, y + 0.012, 0.009, -0.01, 0.012, C.black); t.at = null; t.k = 0;
  }
  if (!modern) { // a small compass in a ball, at the right of the coaming, as the older ones have
    const x = 0.19, z = face - 0.02, y = coam(x, z), h = Math.max(0.012, (-z * Math.tan(brow) - y) / 2); t.k = KIND.rubber;
    t.at = new THREE.Matrix4().setPosition(x, y + h - 0.002, z); t.grid([0.5, 0.95, 1, 0.8].map((k, r) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * h * 1.25 * k, Math.sin(a) * h * k, [-0.03, -0.022, 0, 0.006][r]]; })), r => mul(C.cloth, 1 + r * 0.8), { loop: true });
    t.k = KIND.glass; t.quad([-h, -h * 0.55, 0.0062], [h, -h * 0.55, 0.0062], [h, h * 0.55, 0.0062], [-h, h * 0.55, 0.0062], C.black, [0.05, 0.06, 0.06]); for (let i = -2; i < 3; i++) t.quad([i * h * 0.38 - 0.0007, -h * 0.3, 0.0068], [i * h * 0.38 + 0.0007, -h * 0.3, 0.0068], [i * h * 0.38 + 0.0007, h * (i ? 0.1 : 0.4), 0.0068], [i * h * 0.38 - 0.0007, h * (i ? 0.1 : 0.4), 0.0068], C.white); t.at = null; t.k = 0;
  }
  S.mate?.(t, KIND);                                                 // (someone beside the pilot: the QM-88's, src/aircraft/qm88-mate.js)
  yield;
  // ---- the levers, and the pilot's hands on them: the left on the throttle, on top of the left quarter panel; the right
  // on a stick between the knees, or on a short one on the right quarter panel
  const lever = (kind, base, at, lean, s, elbow) => ({ base: abs(base), top: abs(at), geometry: leverWithHand(kind, base, at, lean, s, S, elbow).translate(...abs(base)) });      // (its shape is in the aircraft's coordinates like everything else)
  const onQuarter = (s, u, out, h) => { const p = top(s, u); return [p[0] + s * out, p[1] + h, p[2]]; };
  const tl = onQuarter(-1, 0.52, 0.016, 0.052), throttle = lever('throttle', [tl[0], tl[1] - 0.14, tl[2] + 0.02], tl, [0.32, 0.85, -0.32], -1, [-0.26, -0.6, -0.17]);
  let stick;
  if (S.stick === 'side') { const p = onQuarter(1, 0.52, 0.012, 0.06); stick = lever('stick', [p[0], p[1] - 0.12, p[2] + 0.01], p, [-0.18, 0.95, -0.22], 1, [0.26, -0.6, -0.17]); }
  else { // (held lower and nearer where there is an instrument low in the middle, or the hand hides it)
    const low = S.dials.some(([, x, d]) => Math.abs(x) < 0.1 && d > 0.13 && (seeY - d) / -pz < 0.66);
    stick = lever('stick', [0, floor + 0.02, -0.5], [0, low ? -0.428 : S.stick === 'heavy' ? -0.37 : -0.385, low ? -0.475 : -0.53], [-0.08, 0.95, -0.2], 1, [0.21, -0.63, -0.15]);
  }

  // the upper arms, from the shoulders down to the elbows where the sleeves end (seen looking down to the side)
  t.k = KIND.cloth; for (const [s, e] of [[-1, [0.26, -0.6, -0.17]], [1, S.stick === 'side' ? [0.26, -0.6, -0.17] : [0.21, -0.63, -0.15]]]) {
    const P = [[0.16, -0.2, 0.27], [0.222, -0.34, 0.12], [lerp(0.235, e[0], 0.5), -0.48, -0.01], [e[0] + 0.002, e[1] + 0.02, e[2] + 0.03], [e[0] - 0.003, e[1] - 0.026, e[2] - 0.028]];
    t.tube(P.map(p => [s * p[0], p[1], p[2]]), i => [0.05, 0.058, 0.054, 0.058, 0.03][i], 7, (r, j) => mul(SLEEVE, (r % 2 ? 1.12 : 0.72) * (0.9 + 0.2 * Math.sin(j * 1.9 + r))), [0, 0.3, -1], 2);
  }
  t.k = 0;

  // (`worn`: how old its inside looks, for src/cockpit-look.js: chipped down to the primer in the old ones, clean in the new)
  return { id, tub: t.build(), screens, dials, glass, stick, throttle, warn, worn: S.worn ?? { early: 1, rugged: 0.95, older: 0.8, small: 0.45 }[S.age] ?? 0.12 };
}
