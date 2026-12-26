// Ground targets: a gun site, a missile site, a radar and fuel tanks, all invented, made in code.
// One instanced mesh for each kind, and one more for the part of it that moves: the gun's barrels and the missile
// site's launch boxes point at what they shoot, the radar's dish goes round. The fight (combat.js) says where
// they stand, how the ground slopes there, where they point and whether they are still standing; this file only
// draws them. Each stands on a slab tipped to the slope, with a deep footing, so nothing hangs in the air.
import * as THREE from 'three';
import { wornMaterial, madeOf, openUp } from './foe-worn.js';
import { hurtRoom } from './ships.js';
import { MAX_SITES } from './weapon-data.js';
import { SiteGround } from './site-ground.js';

export const SITE_SCALE = 1.5;          // drawn this much bigger than modelled, so they can be picked out from a jet

const CONC = [0.29, 0.28, 0.25], EARTH = [0.2, 0.18, 0.12], BAG = [0.38, 0.33, 0.23], OLIVE = [0.17, 0.205, 0.12], LEAF = [0.115, 0.15, 0.085], SAND = [0.37, 0.32, 0.215], DARK = [0.05, 0.054, 0.06], TYRE = [0.03, 0.03, 0.032];
const CLOTH = [0.13, 0.125, 0.085], SKIN = [0.36, 0.22, 0.15];
const STEEL = [0.36, 0.38, 0.4], GREY = [0.24, 0.26, 0.27], WHITE = [0.5, 0.5, 0.465], RED = [0.34, 0.06, 0.035], RUST = [0.24, 0.13, 0.08], GLASS = [0.02, 0.03, 0.04], WARN = [0.62, 0.42, 0.05];

// ---- round 14: machines, not slabs. Everything is put together from boxes, tubes and plates with their own normals
// (round things are shaded round), and each corner darkened a little toward the ground and on undersides, so that a thing
// 80 m off has a shape in any light. Six to nine hundred triangles a site; the calls to draw are the same as before.
const _g3 = new THREE.Vector3(), _h3 = new THREE.Vector3(), _k3 = new THREE.Vector3();
class Build {
  constructor() { this.pos = []; this.col = []; this.nor = []; this.kin = []; this.kind = 0; this.tower = 0; }          // (kind: what it is made of, src/foe-worn.js: a number, or one for each corner)
  // one flat piece, corners anticlockwise from outside; lit: how light it is (a number, or one a corner)
  face(pts, col, lit = 1) {
    _g3.fromArray(pts[1]).sub(_k3.fromArray(pts[0])); _h3.fromArray(pts[2]).sub(_k3); _g3.cross(_h3).normalize();
    for (let i = 1; i < pts.length - 1; i++) for (const j of [0, i, i + 1]) { const l = typeof lit === 'number' ? lit : lit[j]; this.pos.push(...pts[j]); this.nor.push(_g3.x, _g3.y, _g3.z); this.col.push(col[0] * l, col[1] * l, col[2] * l); this.kin.push((typeof this.kind === 'number' ? this.kind : this.kind(pts[j])) + this.tower); }
  }
  // a box standing on y: w, h, l; turn: radians round; in: how much its top is drawn in (a number, or [across, front, back]); lid: another colour on top
  box(x, y, z, w, h, l, col, turn = 0, tight = 0, lid = null, under = false) {
    const [ix, i0, i1] = typeof tight === 'number' ? [tight, tight, tight] : tight, c = Math.cos(turn), s = Math.sin(turn), at = (u, v, q) => [x + u * c + q * s, y + v, z - u * s + q * c], a = w / 2, b = l / 2;
    const L = [at(-a, 0, -b), at(a, 0, -b), at(a, 0, b), at(-a, 0, b)], H = [at(-a + ix, h, -b + i0), at(a - ix, h, -b + i0), at(a - ix, h, b - i1), at(-a + ix, h, b - i1)], low = [0.62, 0.62, 1, 1];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([L[j], L[i], H[i], H[j]], col, low); }
    this.face([H[3], H[2], H[1], H[0]], lid ?? col, 1.12); if (under) this.face([L[0], L[1], L[2], L[3]], col, 0.45);
    return this;
  }
  // a round bar from a to b, r0 and r1 thick at its ends; ends: which are closed (0 none, 1 the second, 2 both)
  tube(a, b, r0, r1, col, n = 8, ends = 0, cap = null) {
    const d = _g3.fromArray(b).sub(_k3.fromArray(a)).normalize().toArray(), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = _h3.fromArray(up).cross(_g3.fromArray(d)).normalize().toArray(), v = _h3.fromArray(d).cross(_g3.fromArray(u)).toArray(), ring = (p, r, k) => { const t = k / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [[p[0] + (u[0] * c + v[0] * s) * r, p[1] + (u[1] * c + v[1] * s) * r, p[2] + (u[2] * c + v[2] * s) * r], [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]]; };
    for (let k = 0; k < n; k++) {
      const [p, pn] = ring(a, r0, k), [q, qn] = ring(a, r0, k + 1), [s, sn] = ring(b, r1, k), [t, tn] = ring(b, r1, k + 1);
      for (const [c, m] of [[p, pn], [q, qn], [t, tn], [p, pn], [t, tn], [s, sn]]) { const l = 0.8 + 0.2 * m[1]; this.pos.push(...c); this.nor.push(...m); this.col.push(col[0] * l, col[1] * l, col[2] * l); this.kin.push(this.tower); }
    }
    if (ends) this.face(Array.from({ length: n }, (_, k) => ring(b, r1, k)[0]), cap ?? col);
    if (ends > 1) this.face(Array.from({ length: n }, (_, k) => ring(a, r0, n - k)[0]), cap ?? col, 0.6);
    return this;
  }
  bar(a, b, r, col) { return this.tube(a, b, r, r, col, r < 0.12 ? 3 : 4); }          // (a strut, a rail, a pipe)
  // the ground it stands on: a concrete pad in panels, no two quite alike, with its corners cut, and earth banked up against it
  pad(w, l, k = 0.2, col = CONC) {
    const n = 4, a = w / 2, b = l / 2, top = 1.2, ring = (s, y, far = 0) => [[-a + a * k, -b], [a - a * k, -b], [a, -b + b * k], [a, b - b * k], [a - a * k, b], [-a + a * k, b], [-a, b - b * k], [-a, -b + b * k]].map(([x, z]) => { const r = far / Math.hypot(x, z); return [x * (s + r), y, z * (s + r)]; });
    const edge = p => 3 + 0.45 * Math.min(1, Math.max(Math.abs(p[0]) / a, Math.abs(p[2]) / b) ** 2);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x0 = -a + w * i / n, x1 = x0 + w / n, z0 = -b + l * j / n, z1 = z0 + l / n, lit = 0.88 + 0.2 * (((i * 7 + j * 13) % 5) / 4), ci = i === 0 ? -1 : i === n - 1 ? 1 : 0, cj = j === 0 ? -1 : j === n - 1 ? 1 : 0;
      let P = [[x0, top, z0], [x0, top, z1], [x1, top, z1], [x1, top, z0]];
      if (ci && cj) P = P.flatMap(p => Math.abs(p[0]) > a - 0.01 && Math.abs(p[2]) > b - 0.01 ? ci === cj ? [[p[0] - ci * a * k, top, p[2]], [p[0], top, p[2] - cj * b * k]] : [[p[0], top, p[2] - cj * b * k], [p[0] - ci * a * k, top, p[2]]] : [p]);          // (a corner square loses its corner)
      this.kind = edge; this.face(P, col, lit);
    }
    // (earth all round it, level with its edge and then falling away to fray into the grass; the deep footing under that, for a slope)
    const R = [ring(1, top), ring(1, top - 0.1, 2.4), ring(1, 0.1, 5.5), ring(1, -1.5, 9.5), ring(1.12, -14, 5)], out = [0, 0.03, 0.2, 0.45, 0];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, on = r === 3 ? [2, 4] : [r, r + 1], A = R[on[0]], B = R[on[1]]; this.kind = p => 2 + (r === 3 ? 0 : A.includes(p) ? out[r] : out[r + 1]); this.face([B[j], B[i], A[i], A[j]], EARTH, 1); }
    this.kind = 0; return this;
  }
  // a camouflage net on poles: over(x, z) is how high what is under it stands; it hangs between the poles and is pegged out at its edge
  net(x, z, w, l, h, turn = 0, seed = 1) {
    const c = Math.cos(turn), s = Math.sin(turn), nx = 7, nz = 6, T0 = 1.2, poles = [[-0.55, -0.5], [0.5, -0.6], [0.62, 0.45], [-0.45, 0.6], [0.02, 0.0]].map(([u, v], i) => [u + 0.1 * Math.sin(seed * 7 + i * 5), v + 0.1 * Math.cos(seed * 5 + i * 3), 0.84 + 0.2 * Math.abs(Math.sin(seed + i * 2.3))]);
    const at = (i, j) => { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, m = Math.max(Math.abs(u), Math.abs(v)); let up = 0; for (const p of poles) up = Math.max(up, p[2] - 0.62 * Math.hypot(u - p[0], v - p[1]) ** 0.75); const e = Math.max(0, 1 - m) ** 0.45, wob = 1 + 0.10 * Math.sin(i * 2.1 + j * 1.3 + seed), a = u * w / 2 * (m > 0.99 ? wob : 1), b = v * l / 2 * (m > 0.99 ? wob : 1);
      return [x + a * c + b * s, T0 + Math.max(0.02, h * Math.min(1, up) * e), z - a * s + b * c]; };
    this.kind = 1; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; this.face([p[0], p[1], p[2]], LEAF); this.face([p[0], p[2], p[3]], LEAF); }
    this.kind = 0; for (const p of poles) { const a = p[0] * w / 2, b = p[1] * l / 2, q = [x + a * c + b * s, z - a * s + b * c]; this.bar([q[0], T0, q[1]], [q[0], T0 + h * p[2] * 0.72, q[1]], 0.07, DARK); }
    return this;
  }
  // earth pushed up into a wall, from angle a0 to a1 round (0, 0), as bulldozers leave it
  berm(r, a0, a1, h, wide = 3.4) {
    const n = Math.ceil((a1 - a0) / 0.3), at = (i, k) => { const a = a0 + (a1 - a0) * i / n, end = Math.min(1, i / 1.6, (n - i) / 1.6), j = 1 + 0.14 * Math.sin(i * 2.7) + 0.08 * Math.sin(i * 5.1), q = r * (1 + 0.03 * Math.sin(i * 1.9)) + [-wide * 0.8, -wide * 0.16, wide * 0.2, wide * 1.3][k] * j, y = [0, h, h * 0.94, -1.2][k] * (k === 3 ? 1 : end * j); return [Math.sin(a) * q, 1.15 + y, Math.cos(a) * q]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { this.kind = p => 2 + (p[1] < 0.6 ? 0.3 : 0.01); this.face([at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], EARTH, 1); }
    this.kind = 0; return this;
  }
  // somebody who works there
  man(x, z, turn = 0, y = 1.2, down = false) {
    const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], put = (u, v, q, a, b, d, col) => { const [px, pz] = at(u, q); this.box(px, y + v, pz, a, b, d, col, turn, 0.03); }, low = down ? 0.45 : 0;
    for (const k of [-1, 1]) put(k * 0.12, 0, down && k > 0 ? 0.25 : k * 0.06, 0.17, 0.82 - low, 0.2, CLOTH);
    put(0, 0.8 - low, 0, 0.6, 0.64, 0.27, CLOTH); put(0, 1.42 - low, 0, 0.22, 0.34, 0.25, SKIN); put(0, 1.58 - low, 0, 0.3, 0.17, 0.32, LEAF);
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return madeOf(g, this.kin);
  }
}
const T = 1.2;          // (the top of the pad)
// a steel cabin on skids: ribs down its sides, a door, a cooler on the end of its roof
function cabin(o, x, z, w, h, l, col, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, q) => [x + u * c + q * s, z - u * s + q * c], put = (u, y, q, a, b, d, k) => { const [px, pz] = at(u, q); o.box(px, y, pz, a, b, d, k, turn); };
  put(0, T, 0, w * 0.8, 0.35, l * 0.96, DARK); o.box(x, T + 0.35, z, w, h, l, col, turn, 0.08);
  for (let i = 0; i < 3; i++) put(0, T + 0.5, (i - 1) * l * 0.34, w + 0.22, h - 0.3, 0.2, col.map(k => k * 0.8));
  put(w / 2, T + 0.5, l * 0.17, 0.16, h * 0.72, 1.1, DARK); put(-w * 0.12, T + 0.35 + h, -l * 0.3, w * 0.5, 0.7, l * 0.22, GREY);
}

const SHAPES = {
  // a round mount in a ring of sandbags with a way in, its ammunition hut, crates, and the box that lays it
  gun() {
    const o = new Build().pad(20, 20);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 15; i++) {
      const a = (i + row * 0.5) / 17 * Math.PI * 2 + 2.75, r = 6.3 - row * 0.12;          // (two places left open: the way in)
      o.box(Math.sin(a) * r, T + row * 0.8, Math.cos(a) * r, 2.35, 0.86, 1.25, BAG.map(k => k * (0.82 + 0.3 * ((i * 7 + row * 3) % 5) / 4)), a, 0.2);
    }
    o.tube([0, T, 0], [0, T + 0.5, 0], 3.7, 3.5, GREY, 14, 1, STEEL); o.tube([0, T + 0.5, 0], [0, 3.9, 0], 2.1, 1.25, OLIVE, 12, 1);          // (the ring it turns on, and its foot; the gun is in TOPS)
    o.box(6.7, T, 6.3, 4.4, 2.5, 5, SAND, 0, 0, LEAF); o.box(6.7, T + 2.5, 6.3, 4.9, 0.9, 5.5, LEAF, 0, [2.2, 0.1, 0.1]); o.box(4.6, T, 6.3, 0.25, 1.9, 1.5, DARK);
    for (const [x, z, a] of [[-7.6, 6.2, 0.2], [-7.4, 4.6, -0.1], [3.4, 8, 0.4]]) o.box(x, T, z, 1.9, 0.9, 1.1, LEAF, a, 0, OLIVE);
    o.box(-7.5, T + 0.9, 5.5, 1.9, 0.9, 1.1, OLIVE, 0.6);
    o.berm(12.4, 0.5, 5.8, 2.3); o.net(6.7, 6.3, 8.6, 9, 4.6, 0, 1); o.man(-3.2, 5.2, 2.2); o.man(-5, 1.2, 1.2, T, true); o.man(-6.2, 6.9, 0.4);          // (a wall of earth round it but for the way in; a net over the hut; the crew)
    o.box(-7.4, T, -6.8, 1.6, 1.5, 1.6, GREY, 0.7, 0.2); o.bar([-7.4, T + 1.4, -6.8], [-7.4, 5.2, -6.8], 0.14, DARK); o.box(-7.4, 5, -6.8, 1.7, 0.7, 0.7, OLIVE, 0.7, 0, null, true);
    return o.done();
  },
  // a lorry with eight wheels, standing on its jacks; behind it the cabin it is worked from, and an aerial
  missile() {
    const o = new Build().pad(22, 22);
    for (const z of [-5.6, -3.7, 2.6, 4.5]) for (const s of [-1, 1]) { o.tube([s * 1.35, T + 0.85, z], [s * 2.15, T + 0.85, z], 0.85, 0.85, TYRE, 9, 1, TYRE); const H = Array.from({ length: 6 }, (_, i) => [s * 2.17, T + 0.85 + Math.sin(i * s * 1.047) * 0.45, z - Math.cos(i * s * 1.047) * 0.45]); o.face(H, OLIVE); }
    o.box(0, T + 0.7, -0.4, 2.5, 0.7, 14.2, DARK, 0, 0, null, true); o.box(0, T + 1.35, 1.6, 4.4, 0.5, 9.6, OLIVE, 0, 0, LEAF, true);
    o.box(0, T + 0.9, -6.4, 4.2, 1.15, 3, OLIVE, 0, 0, OLIVE, true); o.box(0, T + 2.05, -6.2, 4.2, 1.1, 2.6, OLIVE, 0, [0.35, 0.75, 0.15], LEAF);          // (the cab, raked in front)
    o.face([[1.75, T + 2.15, -7.5], [-1.75, T + 2.15, -7.5], [-1.5, T + 2.95, -6.92], [1.5, T + 2.95, -6.92]], GLASS);
    for (const s of [-1, 1]) {
      const F = [[s * 2.1, T + 2.15, -6.9], [s * 2.1, T + 2.15, -5.4], [s * 1.86, T + 2.95, -5.4], [s * 1.86, T + 2.95, -6.5]]; o.face(s > 0 ? F.reverse() : F, GLASS);
      o.box(s * 1.5, T + 1.15, -7.92, 0.6, 0.45, 0.08, WHITE); o.box(s * 1.9, T + 0.75, -0.6, 1.1, 0.9, 3.4, LEAF, 0, 0.05);
      for (const z of [-2.2, 5.9]) { o.box(s * 2.5, T + 1.1, z, 1.2, 0.4, 0.5, GREY, 0, 0, null, true); o.bar([s * 3, T, z], [s * 3, T + 1.4, z], 0.17, STEEL); o.box(s * 3, T, z, 1, 0.16, 1, DARK); }          // (the jacks)
    }
    o.tube([0, T + 1.85, 2], [0, T + 2.35, 2], 1.95, 1.8, GREY, 12, 1);          // (the ring the launcher turns on; the tubes are in TOPS)
    cabin(o, 7.6, 5.2, 3.6, 3, 6.4, SAND); o.box(8, T, -1.2, 2.2, 1.6, 3, LEAF, 0.1, 0.1, GREY); o.tube([8, T + 1.6, -0.6], [8, T + 2.6, -0.6], 0.16, 0.16, RUST, 5);
    o.bar([7.6, 4.5, 8.2], [7.6, 12, 8.2], 0.16, DARK); for (const y of [9.6, 11.2]) o.bar([6.3, y, 8.2], [8.9, y, 8.2], 0.09, DARK);
    o.bar([7.6, 8.6, 8.2], [4.6, T, 9.8], 0.05, DARK); o.bar([7.6, 8.6, 8.2], [9.9, T, 9.4], 0.05, DARK);
    o.bar([5.8, T + 0.12, 4], [2.3, T + 0.12, 3.4], 0.13, DARK);          // (the cable between them)
    o.berm(14.6, 0.55, 5.75, 2.9); o.net(7.7, 4.6, 8, 11, 5.4, 0, 2); o.net(-7.2, 3.6, 7.4, 7, 3.4, 0.1, 4); o.man(3.8, 7.8, 0.6); o.man(4.4, 8.9, 3.4); o.man(-3.6, -4.6, 1.9);
    for (const [x, z, a] of [[-7.4, 5, 0.1], [-7.4, 3.2, -0.05]]) o.box(x, T, z, 5, 0.9, 1.2, LEAF, a, 0, OLIVE);
    return o.done();
  },
  // a lattice tower with a ladder and a railed platform, a cabin at its foot and the engine that feeds it
  radar() {
    const o = new Build().pad(18, 18), H = 13.6, half = y => 3.1 - (y - T) / (H - T) * 1.7, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], Y = [T, 5.4, 9.6, H];
    o.tower = 100;          // (from here to the ladder: what goes over when it is hit, src/foe-worn.js)
    for (const [a, b] of C) { o.bar([a * half(T), T, b * half(T)], [a * half(H), H, b * half(H)], 0.24, STEEL); o.box(a * half(T), T, b * half(T), 1, 0.4, 1, CONC); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const A = C[i], B = C[(i + 1) % 4], p = half(Y[k]), q = half(Y[k + 1]), lo = c => [c[0] * p, Y[k], c[1] * p], hi = c => [c[0] * q, Y[k + 1], c[1] * q];
      o.bar(lo(A), hi(B), 0.11, STEEL); o.bar(lo(B), hi(A), 0.11, STEEL); o.bar(hi(A), hi(B), 0.13, k === 1 ? RED : STEEL);
    }
    o.box(0, H, 0, 5, 0.3, 5, GREY, 0, 0, STEEL, true);
    for (let i = 0; i < 4; i++) { const A = C[i], B = C[(i + 1) % 4]; o.bar([A[0] * 2.4, H + 1.4, A[1] * 2.4], [B[0] * 2.4, H + 1.4, B[1] * 2.4], 0.07, WARN); o.bar([A[0] * 2.4, H + 0.3, A[1] * 2.4], [A[0] * 2.4, H + 1.4, A[1] * 2.4], 0.07, WARN); }
    o.tube([0, H + 0.3, 0], [0, 15.6, 0], 0.95, 0.6, OLIVE, 10, 1);          // (the post it turns on; the dish is in TOPS)
    o.bar([-0.35, T, 3.4], [-0.35, H, 1.7], 0.07, DARK); o.bar([0.35, T, 3.4], [0.35, H, 1.7], 0.07, DARK); o.tower = 0;
    o.net(6, 4.8, 7.4, 9.4, 5.2, 0, 3); o.man(1.6, 6.2, 0.9); o.man(-4, 3, 2.6); o.berm(12.6, 2.2, 4.9, 1.7);
    cabin(o, 6, 4.6, 3.6, 3, 6, SAND, 0.0); o.box(-6, T, 5.6, 2.6, 1.9, 4, OLIVE, 0.12, 0.12, LEAF); o.tube([-6, T + 1.9, 6.6], [-6, T + 3, 6.6], 0.18, 0.18, RUST, 5); o.tube([-6.4, T + 0.9, -5.4], [-3.4, T + 0.9, -5.4], 0.85, 0.85, WHITE, 10, 2);
    return o.done();
  },
  // three tanks with stairs and rails in a bund, the pipes from them, and a pump house
  fuel() {
    const o = new Build().pad(30, 24, 0.07), tank = (x, z, r, h, col, n) => {
      o.tube([x, T, z], [x, T + h, z], r, r, col, n); o.tube([x, T + h, z], [x, T + h + r * 0.16, z], r, 0.3, col.map(k => k * 0.92), n, 1);
      o.tube([x, T + h * 0.72, z], [x, T + h * 0.86, z], r + 0.05, r + 0.05, RED, n); o.tube([x, T, z], [x, T + 0.5, z], r + 0.35, r + 0.1, GREY, n);
      for (let i = 0; i < 9; i++) {          // (the stair winds up round it)
        const a = 0.6 + i * 0.24, b = a + 0.24, y0 = T + h * i / 9, y1 = T + h * (i + 1) / 9, p = (t, q, y) => [x + Math.sin(t) * q, y, z + Math.cos(t) * q], R = r + 0.95;
        o.face([p(a, r, y0), p(a, R, y0), p(b, R, y1), p(b, r, y1)], GREY); o.face([p(b, r, y1), p(b, R, y1), p(a, R, y0), p(a, r, y0)], DARK); o.face([p(a, R, y0 + 0.1), p(b, R, y1 + 0.1), p(b, R, y1 + 0.95), p(a, R, y0 + 0.95)].reverse(), WARN, 0.8); o.face([p(a, R, y0 + 0.1), p(b, R, y1 + 0.1), p(b, R, y1 + 0.95), p(a, R, y0 + 0.95)], WARN, 0.8);
      }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, q = r - 0.15; o.bar([x + Math.sin(a) * q, T + h + 1, z + Math.cos(a) * q], [x + Math.sin(b) * q, T + h + 1, z + Math.cos(b) * q], 0.07, STEEL); }
    };
    tank(-8.2, -3.4, 5.2, 8.6, WHITE, 16); tank(3.8, -3.4, 5.2, 8.6, WHITE, 16); tank(-3, 6.6, 3.6, 6.6, STEEL, 12);
    for (const [x, z, w, l] of [[0, -11, 27, 0.7], [-13.6, 0, 0.7, 22], [0, 11, 27, 0.7]]) o.box(x, T, z, w, 1.3, l, CONC);          // (the bund: open toward the pumps)
    for (const y of [0.5, 1.2]) { o.tube([-8.2, T + y, 2.6], [10, T + y, 2.6], 0.28, 0.28, y > 1 ? RUST : STEEL, 6); }
    o.tube([10, T + 0.5, 2.6], [10, T + 0.5, 6], 0.28, 0.28, STEEL, 6); for (const x of [-8.2, 3.8]) { o.tube([x, T + 0.9, 1.4], [x, T + 0.9, 2.8], 0.4, 0.4, RED, 6); }
    o.net(11.2, 7.6, 7.4, 7.6, 4.6, 0, 5); o.man(8, 8.6, 1.1); o.man(7.2, 9.6, 4.0); o.box(4.6, T, 8.2, 1.2, 1, 1.2, RUST, 0.3);
    o.box(11.2, T, 7.6, 4.2, 2.6, 4.4, SAND, 0, 0, LEAF); o.box(11.2, T + 2.6, 7.6, 4.8, 0.35, 5, LEAF); o.box(9.05, T, 7.6, 0.2, 2, 1.4, DARK); o.box(11.5, T, -6, 2.4, 0.9, 5.4, GREY, 0, 0.1); o.tube([11.5, T + 1.7, -8.4], [11.5, T + 1.7, -3.6], 0.95, 0.95, WHITE, 10, 2);
    return o.done();
  },
};
// The part of a site that moves, modelled about its own pivot, pointing along -Z and level: the fight turns it
// (e.aimH, the way it points, like a heading) and raises it (e.aimV, radians up). PIVOT is where that pivot sits
// on the site, in the site's own metres.
export const PIVOT = { gun: [0, 5, 0], missile: [0, 4.4, 2], radar: [0, 16, 0] };
const TOPS = {
  // a round gun house (it lies across, so that it looks right however far it is raised), a shield, and twin barrels
  gun() {
    const o = new Build();
    o.tube([-1.7, 0, 0], [1.7, 0, 0], 1.45, 1.45, OLIVE, 12, 2, LEAF); o.box(0, -0.8, 1.5, 2.6, 1.7, 2.2, OLIVE, 0, 0.15, LEAF, true);
    for (const s of [-1, 1]) {
      o.tube([s * 1.75, 0, 0], [s * 2.5, 0, 0], 1, 1, GREY, 10, 2, LEAF); o.box(s * 2.1, -0.5, -1.9, 1.9, 1.7, 0.2, OLIVE, 0, [0.25, 0, 0], null, true); o.box(s * 2.6, -0.6, 1.1, 0.9, 1.1, 1.7, LEAF, 0, 0, null, true);          // (a shield and a drum of rounds each side)
      o.tube([s * 0.85, 0.15, -1.1], [s * 0.85, 0.15, -4.6], 0.44, 0.36, GREY, 8); o.tube([s * 0.85, 0.15, -4.4], [s * 0.85, 0.15, -9.2], 0.23, 0.18, DARK, 7); o.tube([s * 0.85, 0.15, -9.1], [s * 0.85, 0.15, -10], 0.24, 0.36, STEEL, 7, 1, DARK);
    }
    o.box(0, 1.35, -0.7, 0.9, 0.7, 1.3, DARK, 0, 0.1, GREY); o.box(0, -0.35, -2.6, 1, 0.8, 2.4, LEAF, 0, 0.1, null, true);
    return o.done();
  },
  // four tubes in a frame, their covers on, and the rams that raise them
  missile() {
    const o = new Build();
    for (const x of [-0.95, 0.95]) for (const y of [0.55, 2.4]) {
      o.tube([x, y, 2.9], [x, y, -9.9], 0.82, 0.82, OLIVE, 9); o.tube([x, y, -9.8], [x, y, -10.25], 0.93, 0.88, LEAF, 9, 1, [0.2, 0.04, 0.025]); o.tube([x, y, 2.7], [x, y, 3.05], 0.9, 0.8, DARK, 9, 1, DARK);
    }
    for (const z of [-7.6, -3.6, 0.6]) o.box(0, -0.42, z, 3.9, 3.8, 0.42, LEAF, 0, 0, null, true);
    o.box(0, -0.75, -2.6, 1.5, 0.5, 11, GREY, 0, 0, null, true); o.box(0, 1.2, -9, 0.5, 0.6, 0.6, WARN);
    for (const s of [-1, 1]) { o.box(s * 1.5, -1.6, 1, 0.45, 1.5, 2.4, GREY, 0, [0, 0.6, 0.6], null, true); o.box(s * 2.02, 1.3, -5.6, 0.14, 0.5, 3.4, WHITE); }
    return o.done();
  },
  // a wide dish, hollow toward -Z, ribbed behind, with its horn held out in front of it
  radar() {
    const o = new Build(), nx = 8, ny = 4, W = 7.4, H = 3.7, at = (i, j, k = 0) => { const u = i / nx * 2 - 1, v = j / ny * 2 - 1, r = Math.sqrt(1 - 0.32 * v * v), s = Math.sqrt(1 - 0.36 * u * u); return [u * W * r, v * H * s, 0.6 - 2.3 * (u * u) - 0.8 * v * v + k]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const P = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; o.face(P, WHITE, 0.7 + 0.1 * ((i + j) % 2)); o.face([at(i + 1, j, 0.14), at(i + 1, j + 1, 0.14), at(i, j + 1, 0.14), at(i, j, 0.14)], GREY, 0.95);
    }
    for (let i = 1; i < nx; i += 2) for (let j = 0; j < ny; j++) o.bar(at(i, j, 0.4), at(i, j + 1, 0.4), 0.13, STEEL);
    for (let i = 0; i < nx; i++) o.bar(at(i, 2, 0.45), at(i + 1, 2, 0.45), 0.13, STEEL);
    o.box(0, -1.1, 1.6, 2.4, 2.2, 1.9, OLIVE, 0, 0.1, LEAF, true); o.box(0, -0.45, -5.6, 1.5, 0.9, 1, OLIVE, 0, 0, null, true);
    o.bar([0, -3.4, -0.3], [0, -0.4, -5.2], 0.16, STEEL); o.bar([-3.6, 0, -0.1], [-0.5, 0, -5], 0.1, STEEL); o.bar([3.6, 0, -0.1], [0.5, 0, -5], 0.1, STEEL);
    return o.done();
  },
};
// One site with its moving part in place, for a look at it outside the game (the lead's modelshot tool draws
// whatever this gives): buildSitePreview('gun', 0.7, 0.5) is a gun site with its barrels turned and raised.
export function buildSitePreview(kind = 'gun', aimH = 0.7, aimV = 0.5) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }), group = new THREE.Group();
  const base = new THREE.Mesh((SHAPES[kind] ?? SHAPES.gun)(), mat);
  base.name = 'base'; group.add(base);
  if (TOPS[kind]) {
    const top = new THREE.Mesh(TOPS[kind](), mat);
    top.name = 'moving'; top.position.fromArray(PIVOT[kind]); top.rotation.set(aimV, aimH, 0, 'YXZ');
    group.add(top);
  }
  return group;
}
// How many triangles each shape has, its moving part counted in (for the notes and the tests).
export function siteTriangles() {
  const out = {};
  for (const k in SHAPES) { const g = SHAPES[k](), t = TOPS[k]?.(); out[k] = (g.attributes.position.count + (t ? t.attributes.position.count : 0)) / 3; g.dispose(); t?.dispose(); }
  return out;
}

// What stands in free flight, and how high the ground is there: a depot with its guard on Stonewake, the island nearest to
// home, and a gun and a radar each on Cleftmoor and Kiln Head. Found by tools/sitespots.node.mjs: level under the whole pad,
// in sight from nearly every side, no trees, no road (sitetest looks at them again, should the land ever change).
export const FREE_SITES = [
  ['fuel', 25814, 12103, 413], ['radar', 25699, 12238, 403], ['gun', 25255, 13495, 241], ['missile', 25314, 11833, 400],
  ['gun', 51890, 46052, 396], ['radar', 51835, 45914, 396], ['gun', 19002, 47285, 353], ['radar', 19907, 47491, 237],
];

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _n = new THREE.Vector3(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const _tip = new THREE.Quaternion(), _d = new THREE.Vector3();

// what keeps the sun off what on each (drums and a wall of earth, `wornMaterial`)
const SHADE = {
  gun: [[[0, 0, 2.6, 6.4], [6.7, 6.3, 2.7, 4.7]], [12.4, 2.3, 0.5, 5.8]],
  missile: [[[0, -5, 2.2, 4.2], [0, 0, 2.2, 5], [0, 4.4, 2.3, 7], [7.6, 5.2, 2.9, 4.6]], [14.6, 2.9, 0.55, 5.75]],
  radar: [[[0, 0, 1.15, 15.5], [6, 4.6, 2.8, 4.6], [-6, 5.6, 1.9, 3.2]], [12.6, 1.7, 2.2, 4.9]],
  fuel: [[[-8.2, -3.4, 5.2, 10], [3.8, -3.4, 5.2, 10], [-3, 6.6, 3.6, 8], [11.2, 7.6, 2.6, 4]], [0, 0, 0, 0]],
};
export class Outposts {
  constructor(far, noise = null) {
    const plain = wornMaterial(far, noise), skins = {}; for (const k in SHADE) skins[k] = wornMaterial(far, noise, 0, 0, [0, 1.2, 0], ...SHADE[k]);          // (paint, concrete, earth and nets: src/foe-worn.js; one shader, told for each kind what stands in the sun's way)
    this.mesh = {}; this.top = {};
    const many = (shape, mat = plain) => {
      const m = new THREE.InstancedMesh(shape, mat, MAX_SITES);
      // one colour a site, there from the start so the shader is built for it: a wreck is burnt black
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SITES * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.visible = false; hurtRoom(m);
      return m;
    };
    for (const kind in SHAPES) this.mesh[kind] = many(SHAPES[kind](), skins[kind]);
    for (const kind in TOPS) this.top[kind] = many(TOPS[kind]());
    this.all = [...Object.values(this.mesh), ...Object.values(this.top)]; this.earth = new SiteGround(far, noise, SHADE, SITE_SCALE);          // (the track to it, the worn grass and the shade on the field)
  }
  get meshes() { return [...this.all, this.earth.mesh]; }
  begin() { for (const m of this.all) m.count = 0; this.earth.begin(); }
  open() { for (const m of this.all) if (m.geometry.userData.nook) { openUp(m.geometry); return true; } return false; }          // (the dark in the corners, a shape a frame: src/foe-worn.js)
  // One site for this frame. e: { kind, pos, base (the ground it stands on), heading, alive }, and if the fight
  // gives them: tiltX, tiltZ (the x and z of the ground's upward normal there: the slab is tipped to match), aimH
  // and aimV (where its moving part points: a heading, and radians up).
  add(e) {
    const m = this.mesh[e.kind];
    if (!m || m.count >= MAX_SITES) return;
    if (m.geometry.userData.nook) openUp(m.geometry); if (this.top[e.kind]?.geometry.userData.nook) openUp(this.top[e.kind].geometry);
    this.earth.add(e); const i = m.count++, c = m.instanceColor.array, t = e.alive ? 1 : 0.8, nx = e.tiltX || 0, nz = e.tiltZ || 0;
    c[i * 3] = t; c[i * 3 + 1] = t; c[i * 3 + 2] = t; if (e.tint) for (let k = 0; k < 3; k++) c[i * 3 + k] = e.tint[k] * (e.alive ? 1 : 0.7);          // (FOES: tint, a coat over its paint, [r, g, b]: white in the snow)
    const tipped = !!(nx || nz);
    _q.setFromEuler(_e.set(0, e.heading, 0));
    if (tipped) _q.premultiply(_tip.setFromUnitVectors(UP, _n.set(nx, Math.sqrt(Math.max(0.01, 1 - nx * nx - nz * nz)), nz).normalize()));
    // What is left of a wrecked site (round 17): its huts and cabins crumple where they stand, everything on it burns black from the middle out, and what stood up falls:
    // the radar's tower over on its side with the dish still on it, the launcher's tubes off their ring, the gun's barrels down. (The first two seconds of the fire: `sink` runs down from k.burn.)
    const past = e.alive ? 0 : Math.max(0, (e.k?.burn ?? 0) - (e.sink || 0)), f = Math.min(1, past / 1.9), fell = f * f * (e.kind === 'radar' ? 1.44 : 1), H = m.geometry.attributes.aHurt;
    H.array[i * 4] = (e.alive ? 0.5 * Math.min(1, Math.max(0, 1 - e.hp / e.maxHp || 0)) : 0.55 + 0.45 * Math.min(1, past / 1.2)) + (fell && e.kind === 'radar' ? 2 * (200 + Math.round(fell * 100)) : 0); H.array[i * 4 + 2] = e.alive ? 0 : 0.12 + 0.88 * Math.min(1, (e.sink || 0) / 6); H.array[i * 4 + 3] = this.earth.hill(e);          // (the last: how far a hill stands between it and the sun)
    H.needsUpdate = true;
    m.setMatrixAt(i, _m.compose(_p.set(e.pos.x, e.base, e.pos.z), _q, _s.set(SITE_SCALE, SITE_SCALE, SITE_SCALE)));
    const top = this.top[e.kind];
    if (!top || top.count >= MAX_SITES) return;
    const P = PIVOT[e.kind], B = top.geometry.attributes.aHurt; B.array[top.count * 4] = e.alive ? 0 : 0.54; B.array[top.count * 4 + 3] = H.array[i * 4 + 3]; B.needsUpdate = true; top.instanceColor.setXYZ(top.count, e.alive ? 1 : 0.5, e.alive ? 1 : 0.47, e.alive ? 1 : 0.44);
    if (!e.alive) {
      if (e.kind === 'radar') { const y = P[1] - 1.2; _v.set(-Math.sin(fell) * y, 1.2 + Math.cos(fell) * y, 0); _q2.setFromEuler(_e.set(0.3, 0.6, 0)).premultiply(_q3.setFromAxisAngle(_d.set(0, 0, 1), fell)); }
      else if (e.kind === 'missile') { _v.set(P[0] + 3.6 * fell, P[1] - 1.7 * fell, P[2]); _q2.setFromEuler(_e.set((e.aimV || 0) * (1 - fell) + 0.1 * fell, (e.aimH ?? e.heading) - e.heading + 0.3 * fell, -1.35 * fell)); }
      else { _v.set(P[0], P[1] - 0.7 * fell, P[2]); _q2.setFromEuler(_e.set((e.aimV || 0) * (1 - fell) - 0.3 * fell, (e.aimH ?? e.heading) - e.heading, 0.32 * fell)); }
      top.setMatrixAt(top.count++, _m.compose(_v.multiplyScalar(SITE_SCALE).applyQuaternion(_q).add(_p), _q2.premultiply(_q), _s.setScalar(SITE_SCALE)));
      return;
    }
    _v.set(P[0], P[1], P[2]).multiplyScalar(SITE_SCALE).applyQuaternion(_q).add(_p);
    // Its moving part turns on the slab and is tipped with it: the mount goes round the slab's own upright, not the
    // world's. Where the fight says the barrels point (in the world) is worked back into the slab's frame, so on a
    // slope they still point at the jet, and never down into the slab. A radar's dish just goes round on its mast.
    let h = e.aimH ?? e.heading, v = e.aimV || 0;
    if (tipped && e.kind !== 'radar') {
      const c = Math.cos(v);
      _d.set(-Math.sin(h) * c, Math.sin(v), -Math.cos(h) * c).applyQuaternion(_q2.copy(_tip).invert());
      h = Math.atan2(-_d.x, -_d.z); v = Math.max(0.04, Math.asin(Math.min(1, Math.max(-1, _d.y))));
    }
    _q2.setFromEuler(_e.set(v, h, 0));
    if (tipped) _q2.premultiply(_tip);
    top.setMatrixAt(top.count++, _m.compose(_v, _q2, _s.setScalar(SITE_SCALE)));
  }
  finish(eye = null) {
    this.earth.finish(eye);
    // (in the picture, empty, for the first few frames: the shader is built on the title screen, not at the first site)
    const warm = (this.laid = (this.laid ?? 0) + 1) < 6;
    for (const m of this.all) { m.visible = warm || m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}
