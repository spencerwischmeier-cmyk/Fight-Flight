// Enemy aircraft and missiles: four invented airframes and three missiles, built from curves like the player's jet.
// Nose along -Z, right wing along +X, up +Y, metres, TRUE SIZE: draw them at scale 1 (not at e.size).
// Every shape is one merged mesh made of closed parts (no holes, faces outward) with position, normal, colour
// (the paint: vertex colours) and uv (the place seen from above, for a shared panel-line sheet later).
// None of these copies a real aircraft: the layouts are made up (see docs/MODELS-ENEMY.md).
import * as THREE from 'three';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// ---- paint: one colour a vertex. Top and belly differ (countershading); glass, jet pipes and insides are dark
const DARK = [0.015, 0.015, 0.018], METAL = [0.13, 0.125, 0.12], GLASS = [0.07, 0.055, 0.03];
const PALE = [0.80, 0.80, 0.78];            // bare, worn metal: what a leading edge is rubbed down to
const PAINT = {
  fighter: { top: [0.47, 0.44, 0.36], bot: [0.64, 0.63, 0.60], radome: [0.29, 0.28, 0.26], trim: [0.36, 0.34, 0.29] },
  ace: { top: [0.20, 0.045, 0.045], bot: [0.19, 0.19, 0.20], radome: [0.06, 0.06, 0.065], trim: [0.62, 0.09, 0.07] },
  heavy: { top: [0.25, 0.30, 0.39], bot: [0.50, 0.54, 0.60], radome: [0.16, 0.18, 0.22], trim: [0.20, 0.24, 0.31] },
  drone: { top: [0.60, 0.64, 0.70], bot: [0.76, 0.78, 0.82], radome: [0.20, 0.21, 0.23], trim: [0.42, 0.45, 0.50] },
};
// top colour over the back, belly colour underneath, a soft edge along the sides
const tone = (top, bot) => (k, n) => mix(bot, top, Math.min(1, Math.max(0, (Math.sin(k / n * Math.PI * 2) + 0.25) / 0.5)));
const colOf = (col, k, n) => typeof col === 'function' ? col(k, n) : col;

// ---- one closed part: corners, their colours, triangles
class Part {
  constructor() { this.p = []; this.c = []; this.i = []; }
  v(p, col) { this.p.push(p[0], p[1], p[2]); this.c.push(col[0], col[1], col[2]); return this.p.length / 3 - 1; }
  // (f: this ring's paint a little lighter or darker than the next: panels, soot)
  ring(pts, col, f = 1) { const first = this.p.length / 3; for (let k = 0; k < pts.length; k++) { const c = colOf(col, k, pts.length); this.v(pts[k], f === 1 ? c : [c[0] * f, c[1] * f, c[2] * f]); } return first; }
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
    base = P.ring(r.pts, col); tip = P.v([x, y, z], colOf(col, 0, n));
  }
  for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (end) P.tri(base + j, base + j1, tip); else P.tri(base + j1, base + j, tip); }
}

// A closed skin through rings (each the same number of points, the same way round). A ring marked hard is
// doubled so the shading and the paint break cleanly there (a lip, a colour change).
function skin(rings, capA, capB) {
  const P = new Part(), n = rings[0].pts.length;
  let prev = -1;
  rings.forEach((r, k) => {
    let cur = P.ring(r.pts, r.col, r.f);
    if (k === 0) cap(P, cur, n, r, capA, false);
    else for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; P.quad(prev + j, prev + j1, cur + j1, cur + j); }
    if (k === rings.length - 1) cap(P, cur, n, r, capB, true);
    else if (r.hard) cur = P.ring(r.pts, r.col2 ?? r.col, r.f2 ?? r.f);
    prev = cur;
  });
  return P.seal();
}

// A fuselage, engine pod, scoop, canopy or missile body from rows of [z, half-width, up, down, centre y, squareness].
// o.nose / o.tail: close to that point. o.mouth: an open intake this deep. o.nozzle: a jet pipe this deep.
// o.bands: [[from z, colour], ...] paint that changes along the length. o.x: off to one side.
function hull(rows, n, col, far, o = {}) {
  const cx = o.x ?? 0, a = rows[0], b = rows[rows.length - 1], rings = [];
  const ov = (r, f = 1, z = r[0]) => oval(z, cx, r[4], r[1] * f, r[2] * f, r[3] * f, n, r[5]);
  const band = k => { let c = col; for (const [from, cc] of o.bands ?? []) if (rows[k][0] >= from - 1e-6) c = cc; return c; };
  // The finish of a close shape (the far one and the missiles stay plain): the paint's tone steps a little from
  // one stretch of skin to the next, as panels do; it is sooty toward a jet pipe and grimy round an intake's lip.
  const len = (b[0] - a[0]) || 1;
  const wear = (r, c) => {
    if (far || c === DARK || c === METAL || c === GLASS) return 1;
    const t = (r[0] - a[0]) / len, e = x => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
    return (1 + 0.045 * (Math.sin(r[0] * 1.3 + cx * 0.7) > 0 ? 1 : -1)) * (o.nozzle ? 1 - 0.36 * e((t - 0.78) / 0.22) : 1) * (o.mouth ? 0.8 + 0.2 * e(t / 0.12) : 1);
  };
  let capA, capB;
  if (o.mouth && !far) {
    rings.push({ pts: ov(a, 0.68, a[0] + o.mouth), col: DARK }, { pts: ov(a, 0.9), col: DARK, hard: true, col2: band(0) });
    capA = { col: DARK };
  } else capA = o.nose ? { apex: o.nose } : { col: o.mouth ? DARK : band(0) };
  rows.forEach((r, k) => {
    const c0 = band(Math.max(0, k - 1)), c1 = band(k);
    rings.push({ pts: ov(r), col: c0, hard: c0 !== c1 || (k === 0 && !!o.mouth && !far), col2: c1, f: wear(r, c0), f2: wear(r, c1) });
  });
  if (o.nozzle && !far) {
    const last = rings[rings.length - 1]; last.hard = true; last.col2 = METAL;
    rings.push({ pts: ov(b, 0.84), col: METAL }, { pts: ov(b, 0.72, b[0] - o.nozzle), col: DARK });
    capB = { col: DARK };
  } else capB = o.tail ? { apex: o.tail } : { col: o.nozzle ? DARK : band(rows.length - 1) };
  return skin(rings, capA, capB);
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
    return [c[0] * f, c[1] * f, c[2] * f];
  };
  const U = [], L = [];
  for (let k = 0; k < S; k++) {
    U.push(cf.map((_, j) => P.v(at(k, j, 1), lit(top, j, k))));
    L.push(cf.map((_, j) => j === 0 ? U[k][0] : P.v(at(k, j, -1), lit(bot, j, k))));
  }
  for (let k = 0; k < S - 1; k++) for (let j = 0; j < m - 1; j++) {
    P.quad(U[k][j], U[k][j + 1], U[k + 1][j + 1], U[k + 1][j]);
    P.quad(L[k][j], L[k + 1][j], L[k + 1][j + 1], L[k][j + 1]);
  }
  for (const k of [0, S - 1]) {            // a flat rib closes the root and the tip
    const ru = cf.map((_, j) => P.v(at(k, j, 1), top)), rl = cf.map((_, j) => j === 0 || j === m - 1 ? ru[j] : P.v(at(k, j, -1), top));
    for (let j = 0; j < m - 1; j++) { if (k) P.quad(ru[j], ru[j + 1], rl[j + 1], rl[j]); else P.quad(ru[j], rl[j], rl[j + 1], ru[j + 1]); }
  }
  return P.seal();
}
const both = (o, dir, st, top, bot, far) => [panel(o, dir, st, top, bot, far, 1), panel(o, dir, st, top, bot, far, -1)];
const tipOf = (o, dir, st, mx = 1) => { const s = st[st.length - 1]; return [mx * (o[0] + Math.cos(dir * DEG) * s[0]), o[1] + Math.sin(dir * DEG) * s[0], (s[1] + s[2]) / 2]; };

// ---- parts into one mesh
function finish(parts, scale = 1) {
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
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
export const UV_SPAN = 64;          // uv = 0.5 + (x, z) / 64 m: every kind fits the one sheet at the same scale
const vec = (p, s = 1) => new THREE.Vector3(p[0] * s, p[1] * s, p[2] * s);

// ---- the fighter, and the ace's mount (the same family: longer nose probe, tip pods, two fins underneath, 5% bigger)
// Layout: one engine, a cranked delta wing with a notched trailing edge and no tailplane, small foreplanes high
// behind the cockpit, one tall fin, and a square scoop intake under the belly.
function fighter(far, ace) {
  const C = ace ? PAINT.ace : PAINT.fighter, body = tone(C.top, C.bot), n = far ? 6 : 20, parts = [], scale = ace ? 1.05 : 1;
  const F = [[-9.0, 0.17, 0.17, 0.15, -0.10], [-7.6, 0.42, 0.38, 0.34, -0.06], [-6.0, 0.62, 0.56, 0.50, 0], [-4.2, 0.80, 0.66, 0.62, 0.04, 2.3],
    [-2.0, 0.96, 0.84, 0.70, 0.05, 2.4], [0.5, 1.05, 0.86, 0.74, 0.05, 2.5], [3.5, 1.0, 0.82, 0.72, 0.05, 2.4], [6.0, 0.86, 0.74, 0.66, 0.08, 2.1],
    [7.5, 0.72, 0.68, 0.64, 0.10], [8.1, 0.66, 0.64, 0.62, 0.10], [9.0, 0.55, 0.55, 0.55, 0.10]];
  parts.push(hull(rowsOf(F, far), n, body, far, { nose: [0, -0.10, -9.7], nozzle: 0.9, bands: [[-99, C.radome], [-7.6, body], [8.1, METAL]] }));
  // the canopy: a low bubble that runs back into the spine
  const K = [[-5.5, 0.26, 0.24, 0.2, 0.52], [-4.6, 0.44, 0.50, 0.3, 0.60], [-3.5, 0.50, 0.56, 0.3, 0.66], [-2.4, 0.44, 0.44, 0.3, 0.72], [-1.3, 0.26, 0.22, 0.2, 0.80]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 12, GLASS, far, { nose: [0, 0.5, -6.0], tail: [0, 0.84, -0.5] }));
  // the belly scoop: a square mouth with depth, fairing back into the underside
  const S = [[-3.3, 0.70, 0.28, 0.34, -0.86, 4], [-1.4, 0.76, 0.3, 0.36, -0.80, 3.5], [1.0, 0.68, 0.3, 0.30, -0.62, 3], [3.0, 0.46, 0.2, 0.22, -0.46, 2.4]];
  parts.push(hull(rowsOf(S, far, 2), far ? 5 : 14, C.bot, far, { mouth: 1.5, tail: [0, -0.4, 4.4] }));
  // wing: swept hard inboard, less outboard; the trailing edge runs back to the kink and forward again to the tip
  const W = ace ? [[0, -3.2, 6.3, 0.30], [1.7, -0.1, 7.2, 0.22], [5.1, 4.6, 6.2, 0.07]] : [[0, -3.2, 6.3, 0.30], [1.7, -0.1, 7.2, 0.22], [4.75, 4.3, 6.0, 0.07]];
  parts.push(...both([0.85, -0.08], -3, W, C.top, C.bot, far));
  // foreplanes
  const Cn = ace ? [[0, -3.5, -1.9, 0.10], [2.0, -1.7, -1.2, 0.04]] : [[0, -3.3, -1.9, 0.10], [1.7, -1.9, -1.4, 0.04]];
  parts.push(...both([0.74, 0.30], 8, Cn, ace ? C.trim : C.top, ace ? C.trim : C.bot, far));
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
  return { parts, scale, anchors: { nozzles: [vec([0, 0.10, 9.0], scale)], nozzleRadius: 0.46 * scale, wingtips: tips.map(t => vec(t, scale)), finTop: vec([0, ace ? 4.99 : 4.04, 8.0], scale) } };
}

// ---- the heavy: a bomber. Layout: a long tube of a fuselage, a long swept wing set high on the shoulder that droops
// toward the tips, four engines in two side-by-side pairs slung under the inner wing, and a tailplane with a fin
// on each end. A gun position sits in the tail.
function heavy(far) {
  const C = PAINT.heavy, body = tone(C.top, C.bot), n = far ? 8 : 24, parts = [];
  const F = [[-20.2, 0.7, 0.6, 0.6, -0.3], [-18.5, 1.45, 1.3, 1.2, -0.1, 2.2], [-16.0, 1.85, 1.8, 1.6, 0, 2.3], [-10.0, 2.0, 2.0, 1.9, 0, 2.4], [-2.0, 2.0, 2.0, 1.9, 0, 2.4],
    [5.0, 2.0, 2.0, 1.9, 0, 2.4], [12.0, 1.6, 1.8, 1.3, 0.3, 2.2], [17.0, 1.0, 1.2, 0.7, 0.8], [20.2, 0.55, 0.6, 0.45, 1.1], [21.0, 0.4, 0.42, 0.36, 1.12]];
  parts.push(hull(rowsOf(F, far), n, body, far, { nose: [0, -0.3, -21.0], bands: [[-99, C.radome], [-18.5, body], [20.2, C.trim]] }));
  // the flight deck: a dark band of glass over the nose
  const K = [[-19.0, 0.7, 0.3, 0.3, 0.85], [-18.0, 1.1, 0.5, 0.4, 1.05], [-16.9, 1.2, 0.5, 0.4, 1.36], [-16.0, 0.9, 0.3, 0.3, 1.56]];
  parts.push(hull(rowsOf(K, far, 2), far ? 5 : 12, GLASS, far, { nose: [0, 0.75, -19.5], tail: [0, 1.7, -15.4] }));
  const wo = [1.6, 1.45], W = [[0, -6.0, 2.6, 1.1], [7.0, -2.6, 3.6, 0.74], [21.4, 5.6, 8.4, 0.24]];
  parts.push(...both(wo, -3, W, C.top, C.bot, far));
  // four engines, two to a side, close up under the wing: mouths ahead of the leading edge, pipes behind the trailing edge
  const nozzles = [];
  for (const x of [7.3, 8.9, -7.3, -8.9]) {
    const E = [[-6.4, 0.66, 0.66, 0.66, 0.12], [-5.2, 0.84, 0.84, 0.84, 0.12], [-1.0, 0.86, 0.86, 0.86, 0.12], [2.6, 0.74, 0.74, 0.74, 0.14], [4.4, 0.56, 0.56, 0.56, 0.16]];
    parts.push(hull(rowsOf(E, far, 2), far ? 6 : 14, body, far, { x, mouth: 1.6, nozzle: 1.2, bands: [[-99, C.trim], [-5.2, body], [2.6, METAL]] }));
    nozzles.push(vec([x, 0.16, 4.4]));
  }
  // tailplane with a fin on each end
  const to = [0.3, 1.9], TP = [[0, 14.4, 19.6, 0.5], [7.2, 18.0, 20.7, 0.2]], tt = tipOf(to, 6, TP);
  parts.push(...both(to, 6, TP, C.top, C.bot, far));
  const Fn = [[0, 18.6, 20.4, 0.1], [1.5, 17.3, 21.0, 0.28], [5.0, 19.6, 21.6, 0.1]];
  parts.push(panel([tt[0], tt[1] - 1.5], 90, Fn, C.top, C.top, far, 1), panel([tt[0], tt[1] - 1.5], 90, Fn, C.top, C.top, far, -1));
  // the tail gun: two barrels
  if (!far) for (const x of [0.13, -0.13]) parts.push(hull(full([[21.0, 0.05, 0.05, 0.05, 1.12], [22.5, 0.045, 0.045, 0.045, 1.12]]), 6, METAL, false, { x }));
  const tips = [tipOf(wo, -3, W), tipOf(wo, -3, W, -1)];
  return { parts, scale: 1, anchors: { nozzles, nozzleRadius: 0.45, wingtips: tips.map(t => vec(t)), tailGun: vec([0, 1.12, 22.5]), finTops: [vec([tt[0], tt[1] + 3.5, 20.6]), vec([-tt[0], tt[1] + 3.5, 20.6])] } };
}

// ---- the drone. Layout: no cockpit at all: a slim body with a swollen blind nose and a camera ball under it,
// long narrow straight wings, the engine in a pod on its back, and a tail of two fins splayed downward.
function drone(far) {
  const C = PAINT.drone, body = tone(C.top, C.bot), n = far ? 5 : 12, parts = [];
  const F = [[-4.3, 0.2, 0.2, 0.16, 0.05], [-3.4, 0.42, 0.46, 0.30, 0.08], [-2.2, 0.44, 0.42, 0.34, 0.02, 2.2], [-0.5, 0.40, 0.32, 0.36, -0.02, 2.3],
    [1.5, 0.38, 0.30, 0.36, -0.02, 2.3], [3.4, 0.28, 0.26, 0.28, 0], [4.6, 0.12, 0.12, 0.12, 0.05]];
  parts.push(hull(rowsOf(F, far, 2), n, body, far, { nose: [0, 0.05, -4.7], tail: [0, 0.05, 5.0], bands: [[-99, C.radome], [-3.4, body]] }));
  const E = [[0.5, 0.24, 0.24, 0.24, 0.56], [1.2, 0.31, 0.31, 0.31, 0.56], [3.2, 0.29, 0.29, 0.29, 0.56], [4.3, 0.2, 0.2, 0.2, 0.56]];
  parts.push(hull(far ? full([E[0], E[2], E[3]]) : rowsOf(E, false, 2), far ? 5 : 10, body, far, { mouth: 0.6, nozzle: 0.5, bands: [[-99, C.trim], [1.2, body], [3.2, METAL]] }));
  const wo = [0.3, -0.1], W = [[0, -0.9, 0.7, 0.16], [5.9, -0.1, 0.75, 0.06]];
  parts.push(...both(wo, 2, W, C.top, C.bot, far));
  const V = [[0, 3.3, 4.5, 0.08], [1.9, 4.2, 4.95, 0.04]];
  parts.push(panel([0.12, 0], -40, V, C.trim, C.trim, far, 1), panel([0.12, 0], -40, V, C.trim, C.trim, far, -1));
  if (!far) parts.push(hull(full([[-3.2, 0.14, 0.14, 0.14, -0.42], [-3.0, 0.21, 0.21, 0.21, -0.42], [-2.8, 0.14, 0.14, 0.14, -0.42]]), 8, DARK, false, { nose: [0, -0.42, -3.24], tail: [0, -0.42, -2.76] }));
  const tips = [tipOf(wo, 2, W), tipOf(wo, 2, W, -1)];
  return { parts, scale: 1, anchors: { nozzles: [vec([0, 0.56, 4.3])], nozzleRadius: 0.16, wingtips: tips.map(t => vec(t)) } };
}

const MAKERS = { fighter: far => fighter(far, false), ace: far => fighter(far, true), heavy, drone };
export const ENEMY_KINDS = ['fighter', 'ace', 'heavy', 'drone'];
export const ENEMY_LIMITS = { fighter: [4000, 300], ace: [4000, 300], heavy: [6000, 400], drone: [1500, 150] };      // triangles: close, far

// One merged mesh for a kind of enemy: far = false the close-up shape, true the far-off one.
export function buildEnemyShape(kind, far = false) {
  const m = (MAKERS[kind] ?? MAKERS.fighter)(!!far);
  return finish(m.parts, m.scale);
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
