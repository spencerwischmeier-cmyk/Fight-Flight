// The Bellows, the sixth act's boss: its shape and nothing else (src/bellows-look.js draws it, src/bellows.js fights it). True metres, y = 0 the floor of the Hearth, x = z = 0 its middle.
// It is a furnace that breathes, and squats like something asleep:
//   four lungs (45, 135, 225, 315 degrees), each as large as a cathedral, in scales of steel that hang from their upper edge and stand up when it draws in; under them a skin that glows
//   the crucible between them, black crust with fire in its cracks; four windpipes from the lungs up to its collar
//   four feet with claws, in the lava; slag runs down between them
//   eight cranes, curved in over it like the ribs of a chest, a gun on the knee of each
//   the neck: fourteen rings of iron, a spine along its back, that bend like a trunk and go stiff before it fires; at its end eight jaws round a mouth ninety metres wide, and in its throat, in six iron fingers, what it was built round
// All of it is one mesh (`buildBellows`): a corner knows what it is made of and which bone it rides on; the scales of the lungs are instances of one plate (`PLATES`).
import * as THREE from 'three';

export const NAME = 'The Bellows', HIGH = 970, WIDE = 455, FLOOR = 60, HEARTH = [5600, -6200], IN = 1600;          // (FLOOR: how high the crater's floor lies over the sea; IN: how far its walls stand from the middle)
// what a corner is made of (the shader reads it)
export const IRON = 0, CRUST = 1, SKIN = 2, TRUSS = 3, WALL = 4, SLAG = 5, JOINT = 6, THROAT = 7, LAMP = 8, CHAIN = 9, CLOTH = 10, HEAT = 11, STAR = 12, SCALEIRON = 13;
export const RINGS = 14, STEP = 40, ROOT = 352, JAWS = 8, CRANES = 8, GUNS = 6;          // (STEP: metres from ring to ring; ROOT: how high the first stands)
export const B = { body: 0, ring: 1, jaw: 1 + RINGS, crane: 1 + RINGS + JAWS, heart: 1 + RINGS + JAWS + CRANES, house: 2 + RINGS + JAWS + CRANES, barrel: 2 + RINGS + JAWS + CRANES + CRANES }, BONES = 2 + RINGS + JAWS + 3 * CRANES;
export const HEART_RING = 11, HEART_R = 47, THROAT_R = 66, ringR = i => { const p = i / (RINGS - 1); return 138 - 58 * Math.min(1, p * 1.45) ** 0.85 + 26 * Math.max(0, (p - 0.62) / 0.38) ** 1.6; };          // (a trumpet: wide at its root, narrow in its neck, and wide again at the head)
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), h1 = x => { const q = Math.sin(x * 12.9898) * 43758.5453; return q - Math.floor(q); };

// ---------------------------------------------------------------- the lungs
export const LUNG = { out: 252, y: 196, a: 150, b: 172, h: 196 }, LUNGAT = [0, 1, 2, 3].map(k => { const w = Math.PI / 4 + k * Math.PI / 2; return { w, x: Math.sin(w) * LUNG.out, z: -Math.cos(w) * LUNG.out, y: LUNG.y }; });
// a point of a lung's skin: a: round it (0 looks away from the middle), e: up (-90 to 90 degrees), g: how large (1 the scales). Wider at its shoulders than at its foot
const lungAt = (k, a, e, g, out = [0, 0, 0]) => {
  const L = LUNGAT[k], s = Math.sin(e), c = Math.cos(e), fat = 1 + 0.16 * s - 0.10 * s * s, u = Math.cos(a) * c * LUNG.a * fat * g + 26 * s * c, v = Math.sin(a) * c * LUNG.b * fat * g, y = s * LUNG.h * g, S = Math.sin(L.w), C = Math.cos(L.w);
  out[0] = L.x + S * u + C * v; out[1] = L.y + y; out[2] = L.z - C * u + S * v; return out;
};
// where each scale hangs: { m: Matrix4 (its upper edge's middle; y up along the lung, z out of it), k: which lung, row, r: its own number 0 to 1 }
export const ROWS = 8;
export function platesOf(simple = false) {
  const list = [], p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), A = [0, 0, 0]; const rows = simple ? 5 : ROWS;
  for (let k = 0; k < 4; k++) for (let j = 0; j < rows; j++) {
    const e0 = lerp(-1.02, 1.30, j / (rows - 1)), de = 2.32 / (rows - 1), round = Math.cos(e0) * LUNG.b * 1.05, half = 2.35, n = Math.max(3, Math.round(2 * half * round / (simple ? 92 : 64))), wide = 2 * half * round / n;
    for (let i = 0; i < n; i++) {
      const a = -half + (i + 0.5 + (j % 2 ? 0.25 : -0.25) * (n > 4 ? 1 : 0)) * 2 * half / n, d = 0.02; p.fromArray(lungAt(k, a, e0, 1, A)); q.fromArray(lungAt(k, a + d, e0, 1, A)); r.fromArray(lungAt(k, a, Math.min(1.5, e0 + d), 1, A)); x.subVectors(q, p).normalize(); y.subVectors(r, p).normalize(); z.crossVectors(x, y).normalize();
      if (z.dot(q.set(p.x - LUNGAT[k].x, p.y - LUNG.y, p.z - LUNGAT[k].z)) < 0) { z.negate(); x.negate(); } y.crossVectors(z, x);
      const own = h1(k * 97 + j * 13.7 + i * 3.1), s = new THREE.Vector3(wide * 1.17, LUNG.h * de * 1.42 * (0.94 + 0.12 * own), 1); list.push({ m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(p).scale(s), k, row: j / (rows - 1), r: own });
    }
  }
  return list;
}

// ---------------------------------------------------------------- building: triangles into one bag
const _mt = new THREE.Matrix4(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export class Bag {
  constructor() { this.p = []; this.n = []; this.l = []; this.w = []; this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.kind = IRON; this.bone = 0; this.tag = 0; this.ex = 0; this.shade = 1; }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.m.compose(_v.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); this.nm.setFromMatrix4(this.m); return this; }
  // from where it is, so far along its own ways
  by(x, y, z) { this.m.multiply(_mt.makeTranslation(x, y, z)); return this; }
  // a lamp: three faces and a lid
  lamp(w, h) { const r = w * 0.62, c = k => [Math.sin(k * 2.0944) * r, 0, Math.cos(k * 2.0944) * r]; for (let k = 0; k < 3; k++) { const a = c(k), b = c(k + 1); this.flat(a, b, [b[0], h, b[2]], [a[0], h, a[2]]); } return this; }
  as(kind, bone = this.bone, tag = this.tag, ex = 0, shade = 1) { this.kind = kind; this.bone = bone; this.tag = tag; this.ex = ex; this.shade = shade; return this; }
  _put(v, n, u, w, s) { _v.set(v[0], v[1], v[2]).applyMatrix4(this.m); _n.set(n[0], n[1], n[2]).applyMatrix3(this.nm).normalize(); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.l.push(this.kind, u, w, s); this.w.push(this.bone, this.tag, this.ex); }
  // a triangle whose corners are [place, normal, u, v, shade]: its face looks the way its normals do
  tri(a, b, c) { const [p, q, r] = [a[0], b[0], c[0]], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, k = nx * (a[1][0] + b[1][0] + c[1][0]) + ny * (a[1][1] + b[1][1] + c[1][1]) + nz * (a[1][2] + b[1][2] + c[1][2]); if (nx * nx + ny * ny + nz * nz < 1e-9) return; for (const t of k < 0 ? [a, c, b] : [a, b, c]) this._put(t[0], t[1], t[2], t[3], (t[4] ?? 1) * this.shade); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // a flat four-cornered face; u along a to b, v along a to d, metres
  flat(a, b, c, d, u0 = 0, v0 = 0, s = [1, 1, 1, 1]) { const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); _x.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _y.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); if (_y.lengthSq() < 1e-6) _y.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]); _z.crossVectors(_x, _y).normalize(); const n = [_z.x, _z.y, _z.z]; this.quad([a, n, u0, v0, s[0]], [b, n, u0 + u, v0, s[1]], [c, n, u0 + u, v0 + v, s[2]], [d, n, u0, v0 + v, s[3]]); }
  // a block standing on y = 0 of where `at` is: foot w by l, h high, its top t (and tz) times as large and moved by (dx, dz)
  block(w, h, l, t = 1, tz = t, dx = 0, dz = 0, y = 0) {
    const a = w / 2, b = l / 2, c = a * t, d = b * tz, L = [[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b]], U = [[-c + dx, y + h, -d + dz], [c + dx, y + h, -d + dz], [c + dx, y + h, d + dz], [-c + dx, y + h, d + dz]];
    this.flat(U[3], U[2], U[1], U[0]); if (this.under) this.flat(L[0], L[1], L[2], L[3], 0, 0, [0.4, 0.4, 0.4, 0.4]); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; this.flat(L[j], L[k], U[k], U[j], k * 37, y, [0.62, 0.62, 1, 1]); } return this;
  }
  // turned on a lathe about y: rows of [radius, y, kind or null, shade]; inward: seen from inside. The row's kind is that of the face that begins there
  lathe(rows, seg, o = {}) {
    const from = o.from ?? 0, to = o.to ?? TAU, k0 = this.kind; let v = 0;
    for (let j = 0; j < rows.length - 1; j++) {
      const [r0, y0, kind, s0 = 1] = rows[j], [r1, y1, , s1 = 1] = rows[j + 1], dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy); if (len < 1e-3) continue; const nr = dy / len * (o.inward ? -1 : 1), ny = -dr / len * (o.inward ? -1 : 1), R = Math.max(r0, r1); if (kind != null) this.kind = kind;
      for (let i = 0; i < seg; i++) { const a = from + (to - from) * i / seg, b = from + (to - from) * (i + 1) / seg, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), c = (r, y, C, S, ang, vv, s) => [[S * r, y, C * r], [S * nr, ny, C * nr], ang * R, vv, s]; this.quad(c(r0, y0, ca, sa, a, v, s0), c(r0, y0, cb, sb, b, v, s0), c(r1, y1, cb, sb, b, v + len, s1), c(r1, y1, ca, sa, a, v + len, s1)); }
      v += len; if (kind != null && !o.keep) this.kind = k0;
    } return this;
  }
  // a pipe through points [x, y, z, radius]
  tube(P, seg = 6, o = {}) {
    let v = 0; const F = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; _y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _x.set(0, 1, 0); if (Math.abs(_y.y) > 0.9) _x.set(1, 0, 0); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); return [[_x.x, _x.y, _x.z], [_z.x, _z.y, _z.z]]; });
    for (let i = 1; i < F.length; i++) { const d = F[i][0][0] * F[i - 1][0][0] + F[i][0][1] * F[i - 1][0][1] + F[i][0][2] * F[i - 1][0][2]; if (d < 0) F[i] = F[i].map(q => q.map(w => -w)); }
    for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), at = (Q, f, r, a) => { const c = Math.cos(a), s = Math.sin(a), n = [0, 1, 2].map(k => f[0][k] * c + f[1][k] * s); return [[Q[0] + n[0] * r, Q[1] + n[1] * r, Q[2] + n[2] * r], n]; };
      for (let k = 0; k < seg; k++) { const a = k / seg * TAU, b = (k + 1) / seg * TAU, A = at(p, F[i], p[3], a), Bb = at(p, F[i], p[3], b), C = at(q, F[i + 1], q[3], b), D = at(q, F[i + 1], q[3], a), R = Math.max(p[3], q[3]); this.quad([...A, a * R, v], [...Bb, b * R, v], [...C, b * R, v + len], [...D, a * R, v + len]); } v += len; }
    if (o.cap) { const e = P.at(-1), f = F.at(-1), a = P.at(-2); _y.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize(); const n = [_y.x, _y.y, _y.z]; for (let k = 0; k < seg; k++) { const c = t => [0, 1, 2].map(w => e[w] + (f[0][w] * Math.cos(t) + f[1][w] * Math.sin(t)) * e[3]); this.tri([[e[0], e[1], e[2]], n, 0, 0], [c(k / seg * TAU), n, 1, 0], [c((k + 1) / seg * TAU), n, 1, 1]); } } return this;
  }
  // a girder of four corners through points [x, y, z, width]; its sides are lattice (TRUSS: the shader cuts the holes); ex: how wide it is there. o.deep: how deep it is, times its width; o.up: which way its depth goes
  girder(P, o = {}) {
    const k = this.kind; this.kind = o.kind ?? TRUSS; let v = 0; const up = o.up ?? [0, 0, 0], deep = o.deep ?? 1;
    const F = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; _y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _x.set(up[0] || 1e-4, up[1], up[2] || 1e-4); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z).normalize(); const w = p[3] / 2; return [[_x.x * w * deep, _x.y * w * deep, _x.z * w * deep], [_z.x * w, _z.y * w, _z.z * w]]; });
    for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), c = (Q, f, s, t) => [0, 1, 2].map(j => Q[j] + f[0][j] * s + f[1][j] * t), w = (p[3] + q[3]) / 2, S = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
      for (let s = 0; s < 4; s++) { const a = S[s], b = S[(s + 1) % 4], A = c(p, F[i], ...a), Bb = c(p, F[i], ...b), C = c(q, F[i + 1], ...b), D = c(q, F[i + 1], ...a), mid = F[i].map((f, j) => (j ? (a[1] + b[1]) : (a[0] + b[0])) / 2), n = [0, 1, 2].map(j => F[i][0][j] * mid[0] / (p[3] / 2 * deep) + F[i][1][j] * mid[1] / (p[3] / 2)); this.ex = w * (s % 2 ? 1 : 1); this.quad([A, n, 0, v], [Bb, n, 1, v], [C, n, 1, v + len], [D, n, 0, v + len]); } v += len; }
    this.kind = k; this.ex = 0; return this;
  }
  // lace: only what the shader cuts holes into (true), or only what is whole (false); not said: all of it
  mesh(lace = null) {
    if (lace !== null) { const X = new Bag(), full = q => q === TRUSS || q === CHAIN || q === CLOTH; for (let t = 0; t < this.p.length / 9; t++) { if (full(this.l[t * 12]) !== lace) continue; for (let i = 0; i < 9; i++) { X.p.push(this.p[t * 9 + i]); X.n.push(this.n[t * 9 + i]); X.w.push(this.w[t * 9 + i]); } for (let i = 0; i < 12; i++) X.l.push(this.l[t * 12 + i]); } return X.mesh(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(this.l), 4)); g.setAttribute('aWho', new THREE.BufferAttribute(new Float32Array(this.w), 3)); return g;
  }
}

// ---------------------------------------------------------------- the parts he can hit
const craneAngle = i => Math.PI / 8 + i * Math.PI / 4;
// crane i as points [out from the middle, up, width]: up from the lava, out over its knee, and in over the lungs like a rib
export const RIB = [[408, -6, 44], [452, 98, 42], [476, 210, 39], [474, 322, 34], [440, 434, 28], [378, 528, 22], [300, 590, 15], [222, 612, 8]], tall = i => 0.92 + 0.20 * h1(i * 5.3 + 1);
export const ribPoint = (i, j, out = [0, 0, 0]) => { const w = craneAngle(i), q = RIB[j], t = tall(i); out[0] = Math.sin(w) * q[0]; out[1] = q[1] * t; out[2] = -Math.cos(w) * q[0]; return out; };
const KNEE = 3, onRib = i => { const w = craneAngle(i), q = RIB[KNEE]; return [Math.sin(w) * (q[0] + 31), q[1] * tall(i) + 17, -Math.cos(w) * (q[0] + 31)]; };
export const KIND = ['turret', 'turret', 'launcher', 'turret', 'radar', 'turret', 'launcher', 'turret'];
export const PARTS = [
  ...KIND.map((kind, i) => ({ kind, at: onRib(i), up: 1, crane: i, w: craneAngle(i) })),
  ...LUNGAT.map((L, k) => ({ kind: 'engine', at: [Math.sin(L.w) * (LUNG.out + 108), LUNG.y + 34, -Math.cos(L.w) * (LUNG.out + 108)], up: 0, lung: k, w: L.w, nozzle: [L.x, LUNG.y + 40, L.z] })),
  { kind: 'core', at: [0, ROOT + HEART_RING * STEP + 20, 0], up: 0 },
].map((p, i) => ({ ...p, tag: i + 1, half: 0, name: '' }));
export const CORE = PARTS.length - 1, FIRST_LUNG = CRANES, CHIMNEYS = [[-118, 452, 150], [150, 418, 112], [96, 470, -150]];

// ---------------------------------------------------------------- the whole of it
function lungs(G, simple) {
  for (let k = 0; k < 4; k++) {
    const L = LUNGAT[k]; G.at(); G.as(SKIN, 0, FIRST_LUNG + k + 1, k); const n = simple ? 12 : 22, m = simple ? 7 : 12, A = (a, e, g) => lungAt(k, a, e, g), N = (a, e) => { const p = A(a, e, 1), q = [p[0] - L.x, (p[1] - L.y) * 0.8, p[2] - L.z], l = Math.hypot(...q); return q.map(v => v / l); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, e0 = lerp(-1.35, 1.5, j / m), e1 = lerp(-1.35, 1.5, (j + 1) / m), c = (a, e) => [A(a, e, 0.93), N(a, e), a * 150, e * 190, 1]; G.quad(c(a0, e0), c(a1, e0), c(a1, e1), c(a0, e1)); }
    if (simple) continue; G.as(IRON, 0, 0, 0, 0.8);          // (the iron ribs between the skin and the scales: what is left when it has burst)
    for (let i = 0; i < 9; i++) { const a = lerp(-2.2, 2.2, i / 8), P = []; for (let j = 0; j <= 7; j++) P.push([...A(a, lerp(-1.3, 1.45, j / 7), 0.965), 5.4]); G.tube(P, 4); }
    for (const e of [-0.55, 0.12, 0.8]) { const P = []; for (let j = 0; j <= 14; j++) P.push([...A(lerp(-2.4, 2.4, j / 14), e, 0.955), 4]); G.tube(P, 4); }
  }
}
function body(G, simple) {
  const S = simple ? 0.36 : 1, seg = n => Math.max(8, Math.round(n * S));
  // the hearth it stands on: a stepped drum with fire behind its arches; the crucible in its hoops; the collar
  G.at().as(IRON); G.lathe([[286, -20], [286, 16], [262, 24], [262, 40, WALL], [250, 66], [214, 78], [206, 80, HEAT, 0.8], [200, 98], [204, 102]], seg(40), { keep: false });
  G.as(CRUST, 0, 0, 0); G.lathe([[176, 92, null, 0.7], [186, 130], [192, 176], [190, 226], [176, 272], [150, 310], [142, 338]], seg(40));
  G.as(IRON); for (const [r, y, h] of [[196, 122, 13], [203, 172, 15], [201, 222, 15], [183, 268, 13]]) G.lathe([[r - 14, y], [r + 6, y + 1], [r + 6, y + h - 1], [r - 14, y + h]], seg(40));
  if (!simple) for (let i = 0; i < 24; i++) { const w = i / 24 * TAU; G.at(Math.sin(w) * 197, 100, -Math.cos(w) * 197, Math.PI - w); G.block(9, 176, 12, 0.8, 0.8, 0, 8); }
  G.at().as(IRON); G.lathe([[140, 312], [168, 320], [176, 330, WALL], [176, 342], [192, 344], [192, 347], [168, 348], [160, 362], [146, 364], [140, 372, JOINT], [128, 386]], seg(32));
  G.as(LAMP, 0, 0, 0.5); for (let i = 0; i < (simple ? 6 : 22); i++) { const w = i / (simple ? 6 : 22) * TAU; G.at(Math.sin(w) * 190, 347, Math.cos(w) * 190); G.lamp(3, 4); }
  // the windpipes: out of the top of each lung, up over its shoulder and into the collar
  for (const L of LUNGAT) { G.at().as(JOINT, 0, 0, 0.02); const s = Math.sin(L.w), c = -Math.cos(L.w), P = []; for (let i = 0; i <= (simple ? 5 : 11); i++) { const t = i / (simple ? 5 : 11), r = lerp(266, 152, t), y = 352 + 58 * Math.sin(t * Math.PI) - 16 * t; P.push([s * r, y, c * r, lerp(34, 23, t) * (simple ? 1 : i % 2 ? 1.08 : 0.94)]); } G.tube(P, simple ? 6 : 12); if (!simple) { G.as(IRON); for (let i = 1; i < 11; i += 2) { const t = i / 11, r = lerp(266, 152, t), y = 352 + 58 * Math.sin(t * Math.PI) - 16 * t; G.tube([[s * (r + 4), y - 1, c * (r + 4), lerp(39, 28, t)], [s * (r - 5), y + 1, c * (r - 5), lerp(39, 28, t)]], 12); } } }
  // four feet, between the lungs: built up in blocks, windows in their sides, three claws at the end of each
  for (let k = 0; k < 4; k++) {
    const w = k * Math.PI / 2, s = Math.sin(w), c = -Math.cos(w), put = (r, y, dy = 0) => G.at(s * r, y, c * r, -w, 0, 0) && dy;
    const F = [[205, 0, 92, 128, 118, 0.80, 0.72, -24], [300, 0, 82, 84, 116, 0.84, 0.66, -20], [378, 0, 70, 46, 92, 0.86, 0.62, -14], [206, 128, 74, 92, 86, 0.78, 0.70, -16], [292, 84, 62, 42, 64, 0.84, 0.7, -10], [196, 220, 54, 72, 62, 0.66, 0.6, -22]];
    for (const [r, y, wide, h, long, t, tz, lean] of F) { put(r, y); G.as(IRON); G.block(wide, h, long, t, tz, 0, -lean * -1); if (simple) continue; const tw = wide * t, tl = long * tz; put(r, y + h); G.by(0, 0, lean); G.as(IRON); G.block(tw + 7, 3.4, tl + 7); G.as(LAMP, 0, 0, 0.3 + 0.1 * k); for (const q of [-1, 1]) for (let i = -1; i <= 1; i++) { put(r, y + h + 3.4); G.by(q * (tw / 2 + 2.4), 0, lean + i * tl / 2.3); G.lamp(2.2, 3); } }
    if (!simple) for (const q of [-1, 1]) { put(300, 22); G.as(WALL); G.at(s * 300 + c * -q * 40.6, 20, c * 300 - s * -q * 40.6, -w + (q > 0 ? Math.PI / 2 : -Math.PI / 2)); G.block(74, 30, 5, 0.9, 1); G.at(s * 212 + c * -q * 41, 40, c * 212 - s * -q * 41, -w + (q > 0 ? Math.PI / 2 : -Math.PI / 2)); G.block(70, 56, 8, 0.86, 1); }
    G.as(IRON); for (const q of [-1, 0, 1]) { const g = w + q * 0.085, P = []; for (let i = 0; i <= (simple ? 3 : 7); i++) { const t = i / (simple ? 3 : 7), r = 400 + (q ? 58 : 66) * t, y = 34 + 20 * Math.sin(t * 2.4) - 58 * t * t; P.push([Math.sin(g) * r, y, -Math.cos(g) * r, lerp(17, 3, Math.pow(t, 1.6))]); } G.at(); G.tube(P, simple ? 4 : 8); }
    // slag: over a lip on either side of the foot, and down into the lava
    for (const q of [-1, 1]) { const g = w + q * 0.30, a = Math.sin(g), b = -Math.cos(g), wd = 9 + 4 * h1(k * 3 + q), n = [a, 0.2, b], P = [[190, 118], [236, 96], [262, 82], [276, 60], [281, 20], [283, -8]]; G.at().as(SLAG, 0, 0, h1(k * 7 + q * 3)); let v = 0; for (let i = 0; i < P.length - 1; i++) { const [r0, y0] = P[i], [r1, y1] = P[i + 1], l = Math.hypot(r1 - r0, y1 - y0), x = -b, z = a, at = (r, y, e, vv) => [[a * r + x * e * wd, y, b * r + z * e * wd], n, e, vv, 1]; G.quad(at(r0 + 2, y0 + 2, -1, v), at(r0 + 2, y0 + 2, 1, v), at(r1 + 2, y1 + 2, 1, v + l), at(r1 + 2, y1 + 2, -1, v + l)); v += l; } }
  }
  if (simple) return; G.at().as(IRON);          // three crooked chimneys behind its shoulders
  for (const [x, y, z] of CHIMNEYS) { const h = y - 250; G.tube([[x * 0.86, 210, z * 0.86, 15], [x * 0.95, 210 + h * 0.4, z * 0.95, 13], [x, y - 14, z, 11], [x, y - 13, z, 14], [x, y, z, 14]], 10); }
}
function cranes(G, simple) {
  for (let i = 0; i < CRANES; i++) {
    const w = craneAngle(i), s = Math.sin(w), c = -Math.cos(w), t = tall(i), bone = B.crane + i, tag = i + 1, P = RIB.map(([r, y, d]) => [s * r, y * t, c * r, d]); G.at(); G.as(IRON, bone, 0);
    if (simple) { G.girder(P.filter((q, j) => j % 2 === 1 || j === 0), { up: [s, 0, c], deep: 1.25 }); } else {
      G.girder(P, { up: [s, 0, c], deep: 1.3 }); for (const [ds, dt] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const Q = P.map(([x, y, z, d], j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], tr = (b[0] - a[0]) * s + (b[2] - a[2]) * c, ty = b[1] - a[1], l = Math.hypot(tr, ty) || 1, nr = ty / l, ny = -tr / l, e = d * 0.65 * ds, f = d * 0.5 * dt; return [x + s * nr * e - c * f, y + ny * e, z + c * nr * e + s * f, 1.0 + d * 0.055]; }); G.as(IRON, bone, 0); G.tube(Q, 5); }          // (its four chords: what is seen of it from a mile away)
      // the platform on its knee, its lamps, the hook's block and chain at its end
      const k = P[KNEE]; G.at(k[0] + s * 24, k[1] + 3, k[2] + c * 24, -w); G.block(58, 5, 52, 0.94); G.block(30, 9, 30, 0.9, 0.9, 0, -4, 5); G.as(TRUSS, bone, 0); G.at(); G.girder([[k[0] + s * 44, k[1] + 3, k[2] + c * 44, 10], [k[0] + s * 8, k[1] - 46, k[2] + c * 8, 8]], { up: [s, 0, c] }); G.as(LAMP, bone, 0, 0.7); for (const q of [-1, 1]) for (const f of [-1, 0, 1]) { G.at(k[0] + s * 24 - c * q * 27, k[1] + 8, k[2] + c * 24 + s * q * 27, -w); G.by(0, 0, f * 22); G.lamp(2, 3.4); }
      const e = P.at(-1); G.as(IRON, bone, 0); G.at(e[0], e[1] - 14, e[2], -w); G.block(13, 18, 17, 0.8);
    }
    const e = P.at(-1), long = 74 + 46 * h1(i * 3.7); G.at().as(CHAIN, bone, 0, 5); for (const [dx, dz] of [[2.6, 0], [0, 2.6]]) { const n = [dz ? 1 : 0, 0, dx ? 1 : 0]; G.quad([[e[0] - dx, e[1] - 12, e[2] - dz], n, 0, 0], [[e[0] + dx, e[1] - 12, e[2] + dz], n, 1, 0], [[e[0] + dx, e[1] - 12 - long, e[2] + dz], n, 1, long], [[e[0] - dx, e[1] - 12 - long, e[2] - dz], n, 0, long]); }
    // what stands on the platform
    const at = PARTS[i].at, kind = KIND[i], house = B.house + i, barrel = B.barrel + i; if (simple) { G.at(0, -8, 0).as(IRON, house, tag); G.block(20, 16, 24, 0.7); continue; }
    if (kind === 'turret') { G.at(0, -7, 0).as(IRON, house, tag); G.lathe([[15, 0], [15, 5], [13, 7], [0.1, 7]], 12); G.block(19, 13, 25, 0.72, 0.68, 0, 2, 5); for (const q of [-4.2, 4.2]) { G.at().as(IRON, barrel, tag); G.tube([[q, 1, 0, 2.3], [q, 1, -14, 2.0], [q, 1, -15, 1.5], [q, 1, -36, 1.2], [q, 1, -36.5, 2.0], [q, 1, -41, 2.0]], 7, { cap: true }); } }
    else if (kind === 'launcher') { G.at(0, -7, 0).as(IRON, house, tag); G.block(16, 9, 20, 0.8); for (const q of [-7.5, 7.5]) { G.at(q, 1.5, 0).as(IRON, barrel, tag); G.block(12, 11, 27, 1, 1); G.as(JOINT, barrel, tag, 0.9); for (const x of [-3, 3]) for (const y of [2.6, 7.6]) { G.at(q + x, 1.5 + y, -13.8, 0, Math.PI / 2); G.lathe([[2.1, 0.2], [0.1, 0.4]], 8); } } }
    else { G.at(0, -7, 0).as(IRON, house, tag); G.block(14, 16, 14, 0.6); G.at().as(TRUSS, barrel, tag); G.at(0, 9, 0); G.girder([[-25, 5, 0, 13], [25, 5, 0, 13]], { up: [0, 1, 0], deep: 0.6 }); G.as(IRON, barrel, tag); G.at(0, 6, 0); G.block(6, 8, 6); }
    void at;
  }
}
function neck(G, simple) {
  const n = simple ? 9 : 24;
  for (let i = 0; i < RINGS; i++) {
    const R = ringR(i), bone = B.ring + i, p = i / (RINGS - 1), H = STEP; G.at().as(JOINT, bone, 0, p); G.lathe([[R * 0.86, -13], [R * 0.86, 3]], n); G.as(IRON, bone, 0, p);
    if (simple) { G.lathe([[R * 0.88, 0], [R * 1.05, 1], [R * 1.05, 7], [R * 0.95, 9], [R * 0.95, H - 9], [R * 1.03, H - 7], [R * 1.03, H - 1], [R * 0.82, H]], n); }
    else {
      G.lathe([[R * 0.86, 0], [R * 1.07, 0], [R * 1.07, 6.5], [R * 0.97, 8.5], [R * 0.945, 17], [R * 0.995, 17.6], [R * 0.995, 20], [R * 0.90, 20.6, JOINT], [R * 0.90, 30.6, IRON], [R * 1.035, 31.4], [R * 1.035, 38.5], [R * 0.86, 39.5]], n);
      // bolts as large as houses round its foot
      for (let k = 0; k < 12; k++) { const w = k / 12 * TAU; G.at(Math.sin(w) * R * 1.04, 0.5, Math.cos(w) * R * 1.04, w); G.block(5.6, 9.5, 5.6, 0.8); }
      // a gallery on every third, and its lamps
      if (i % 3 === 1) { G.at().as(IRON, bone, 0, p); G.lathe([[R * 0.95, 24], [R + 11, 24.4], [R + 11, 26], [R * 0.95, 26.4]], n); G.as(TRUSS, bone, 0, 3.2); G.lathe([[R + 11, 26], [R + 11, 29.2]], n); G.as(LAMP, bone, 0, 0.2 + p); for (let k = 0; k < 14; k++) { const w = k / 14 * TAU; G.at(Math.sin(w) * (R + 10.6), 27, Math.cos(w) * (R + 10.6)); G.lamp(2, 4); } }
    }
    // its spine: a fin on the back of each ring, two ducts beside it; two pistons under its throat
    const f = lerp(54, 24, p) * (i % 2 ? 0.78 : 1.12); G.as(IRON, bone, 0, p); G.at(0, 3, R * 0.9); G.block(15 - 5 * p, H - 6, 2 * f * 0.9, 0.62, 0.55, 0, f * 0.35); if (simple) continue; G.at(0, 13, R * 0.9 + f * 1.05); G.block(6, 15, 9, 0.7, 0.4, 0, 2);
    for (const q of [-1, 1]) { const w = q * 0.62, x = Math.sin(w) * (R + 3), z = Math.cos(w) * (R + 3), d = 6.4 - 2 * p; G.at(); G.tube([[x, -7, z, d], [x, 9, z, d], [x, 10, z, d * 1.25], [x, 15, z, d * 1.25], [x, 16, z, d], [x, H + 4, z, d]], 8); const u = Math.PI - q * 0.5, X = Math.sin(u) * (R + 4), Z = Math.cos(u) * (R + 4); G.tube([[X, 4, Z, 5.4], [X, 22, Z, 5.4], [X, 22.5, Z, 3.2], [X, H + 6, Z, 3.2]], 7); }
  }
  // the throat, seen from its mouth: ribs of hot iron, down to where the fire comes from
  for (let i = RINGS - 5; i < RINGS; i++) { G.at().as(THROAT, B.ring + i, 0, (i - (RINGS - 5)) / 5); { const o = THROAT_R, q = THROAT_R - 6; G.lathe([[o, -4, null, 0.8], [o, 8], [q, 10], [q, 13], [o, 15], [o, 28], [q, 30], [q, 33], [o, 35], [o, STEP + 1]], simple ? 10 : 24, { inward: true }); } }
  G.at(0, -6, 0).as(HEAT, B.ring + RINGS - 5, 0, 0.5); G.lathe([[THROAT_R, 0], [0.1, 2]], simple ? 10 : 24);
  // the rim, and the eight jaws hinged on it
  const R = ringR(RINGS - 1); G.at().as(IRON, B.ring + RINGS - 1, 0, 1); G.lathe([[R * 0.98, 32], [R + 13, 36], [R + 17, 41], [R + 17, 48], [R + 8, 52], [THROAT_R + 4, 52], [THROAT_R, 47]], n); if (!simple) for (let k = 0; k < JAWS; k++) { const w = (k + 0.5) / JAWS * TAU; G.at(Math.sin(w) * (R + 12), 40, Math.cos(w) * (R + 12), w); G.block(13, 15, 13, 0.7); }
  for (let k = 0; k < JAWS; k++) {
    // (own metres of a jaw: its hinge at 0, it stands up along y, its back looks along z; as wide as an eighth of the rim)
    const wide = u => lerp(41, 10, Math.pow(u, 0.9)) + 5 * Math.sin(u * 3.14), long = 92, deep = (u, s) => -5 * s * s - 13 * u * u, m = simple ? 2 : 6, side = simple ? 1 : 3; G.at().as(IRON, B.jaw + k, 0, 1);
    for (const [face, kind] of [[1, IRON], [-1, THROAT]]) { G.as(kind, B.jaw + k, 0, face > 0 ? 1 : 0.95); for (let j = 0; j < m; j++) for (let i = -side; i < side; i++) { const c = (a, u) => { const s = a / side, x = s * wide(u), z = deep(u, s) + (face > 0 ? 8 - 4 * u : -1) + (face > 0 && Math.abs(s) < 0.01 ? 4 : 0); return [[x, u * long, z], [s * 0.35 * face, -0.35 * u * face * -1, face], x, u * long, face > 0 ? 1 : 0.9]; }; G.quad(c(i, j / m), c(i + 1, j / m), c(i + 1, (j + 1) / m), c(i, (j + 1) / m)); } }
    G.as(IRON, B.jaw + k, 0, 1); for (const s of [-1, 1]) for (let j = 0; j < m; j++) { const c = (u, f) => [s * wide(u), u * long, deep(u, s) + (f ? 8 - 4 * u : -1)]; G.flat(c(j / m, 0), c(j / m, 1), c((j + 1) / m, 1), c((j + 1) / m, 0)); }
    // the hook at its end, and a tooth on either side of it
    G.tube([[0, long - 8, -10, 10], [0, long + 10, -15, 8], [0, long + 24, -28, 4.6], [0, long + 28, -40, 0.7]], simple ? 4 : 8); if (!simple) for (const s of [-1, 1]) G.tube([[s * 14, long - 13, -13, 5.6], [s * 13, long + 3, -21, 3.6], [s * 12, long + 7, -32, 0.6]], 5);
  }
  // six iron fingers, and in them what it was built round
  if (!simple) for (let k = 0; k < 6; k++) { const w = k / 6 * TAU + 0.2, s = Math.sin(w), c = Math.cos(w), P = [[66, -36, 8.6], [61, -11, 8], [56, 12, 7], [48, 31, 5.4], [34, 45, 2]].map(([r, y, d]) => [s * r, y + 20, c * r, d]); G.at().as(IRON, B.ring + HEART_RING, 0, 0.8); G.tube(P, 7); }
  G.at().as(STAR, B.heart, PARTS[CORE].tag, 0); const a = simple ? 8 : 20, b = simple ? 6 : 14; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const c = (u, v) => { const n = [Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u)]; return [n.map(q => q * HEART_R), n, u, v, 1]; }; G.quad(c(i / a * TAU, j / b * Math.PI), c((i + 1) / a * TAU, j / b * Math.PI), c((i + 1) / a * TAU, (j + 1) / b * Math.PI), c(i / a * TAU, (j + 1) / b * Math.PI)); }
}
// (in steps, for whoever builds it while something else runs)
export function* bellowsSteps(simple = false) { const G = new Bag(); lungs(G, simple); yield; body(G, simple); yield; cranes(G, simple); yield; neck(G, simple); yield; if (simple) { const q = buildPlate(true), a = q.attributes, v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3(); for (const t of platesOf(true)) { N.getNormalMatrix(t.m); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(t.m); n.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize(); G.p.push(v.x, v.y, v.z); G.n.push(n.x, n.y, n.z); G.l.push(a.aLook.getX(i), a.aLook.getY(i), a.aLook.getZ(i), a.aLook.getW(i)); G.w.push(0, FIRST_LUNG + t.k + 1, t.k); } } yield; } const g = [G.mesh(false)]; yield; g.push(G.mesh(true)); yield; return g; }
export function buildBellows(simple = false) { const s = bellowsSteps(simple); let r = s.next(); while (!r.done) r = s.next(); return r.value; }

// One scale of a lung: a shield a metre by a metre (its instance says how large), hanging from its upper edge; its back is hot
export function buildPlate(simple = false) {
  const G = new Bag(), nx = simple ? 2 : 4, ny = simple ? 1 : 3, half = v => 0.5 * (v < 0.55 ? 1 : 1 - 0.62 * Math.pow((v - 0.55) / 0.45, 2.2)), z = (s, v) => (0.5 - 2 * s * s) * 9 - 7 + 4 * Math.sin(v * 2.6) + (Math.abs(s) < 0.01 ? 2.2 : 0);
  for (const [face, kind] of simple ? [[1, SCALEIRON]] : [[1, SCALEIRON], [-1, HEAT]]) { G.as(kind, 0, 0, 0.6); const mx = face > 0 ? nx : 2, my = face > 0 ? ny : 1; for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) { const c = (a, b) => { const s = a / mx - 0.5, v = b / my, w = 2 * half(v); return [[s * w, -v, z(s, v) + (face > 0 ? 3.4 * (1 - (2 * s) ** 4) : 0)], [s * 1.6 * face, 0.10 * face, face], s, v, face > 0 ? lerp(0.45, 1, clamp(v * 2.4)) : 1]; }; G.quad(c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1)); } }
  if (!simple) { G.as(SCALEIRON, 0, 0, 1, 1.5); for (let i = 0; i < nx; i++) { const e = a => { const s = a / nx - 0.5; return [s * 2 * half(1), -1, z(s, 1)]; }, A = e(i), C = e(i + 1), f = p => [p[0], p[1], p[2] + 3.4], n = [0, -1, 0.2]; G.quad([A, n, 0, 1], [C, n, 0.1, 1], [f(C), n, 0.1, 1], [f(A), n, 0, 1]); } }
  return G.mesh();
}

// ---------------------------------------------------------------- the scaffolding it was built in, and was hidden by: eleven towers, bridges between them, tarpaulins. Each piece falls by itself (aWho: bone 0, tag: when, ex: which)
export function buildScaffold() {
  const G = new Bag(), T = []; for (let i = 0; i < 11; i++) { const w = i / 11 * TAU + 0.3 * h1(i), mid = i % 4 === 1, r = mid ? 158 + 20 * h1(i) : 210 + 116 * h1(i * 3.3 + 2), h = mid ? 880 + 110 * h1(i * 2.9) : 600 + 215 * h1(i * 7.1 + 4); T.push([Math.sin(w) * r, -Math.cos(w) * r, h, w]); }
  T.forEach(([x, z, h, w], i) => {
    const d = 34 + 12 * h1(i * 2.2), when = h1(i * 5.7), y0 = 330; G.at().as(TRUSS, 0, when, d); G.girder([[x, y0 - 120, z, d], [x, h * 0.72, z, d], [x, h, z, d * 0.8]], { up: [Math.sin(w), 0, -Math.cos(w)] }); G.as(IRON, 0, when, 0); for (let k = 0; k < 5; k++) { G.at(x, lerp(y0, h, k / 4.4), z, -w); G.block(d + 8, 2.4, d + 8); } G.as(LAMP, 0, when, 0.4); for (let k = 0; k < 5; k++) { G.at(x + d * 0.5, lerp(y0 + 20, h, k / 4.2), z + d * 0.3); G.block(2.4, 3, 2.4); } G.at(x, h, z).as(TRUSS, 0, when, 8); G.girder([[0, 0, 0, 8], [0, 58, 0, 4]], { up: [1, 0, 0] });
    const [X, Z, H, W] = T[(i + 1) % 11], yy = Math.min(h, H) - 60 - 80 * h1(i * 9.1), w2 = h1(i * 4.4); G.at().as(TRUSS, 0, w2, 12); G.girder([[x, yy, z, 12], [X, yy, Z, 12]], { up: [0, 1, 0] }); if (i % 2) G.girder([[x, yy - 150, z, 10], [X, yy - 150, Z, 10]], { up: [0, 1, 0] }); void W;
    if (i % 3 !== 2) { G.as(CLOTH, 0, w2, i); const n = 7, m = 5, y1 = yy - 8, y2 = yy - 128 - 70 * h1(i * 6.6), nx = Z - z, nz = x - X, l = Math.hypot(nx, nz); for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const c = (u, v) => { const sag = 16 * Math.sin(u * Math.PI) * v + 7 * Math.sin(u * 19 + v * 3 + i); return [[lerp(x, X, u) + nx / l * sag, lerp(y1, y2, v) - 10 * Math.sin(u * Math.PI) * (1 - v), lerp(z, Z, u) + nz / l * sag], [nx / l, 0.1, nz / l], u * l, v * (y1 - y2), 1]; }; G.quad(c(a / n, b / m), c((a + 1) / n, b / m), c((a + 1) / n, (b + 1) / m), c(a / n, (b + 1) / m)); } }
  });
  return [G.mesh(false), G.mesh(true)];
}

// ---------------------------------------------------------------- how it stands: the bones
// st: { h: [heading of each ring], tilt: [how far each leans from upright, radians], jaw: 0 shut to 1 wide open, crane: [[turn, lean, sink] ...], aim: [[h, v] ...] of the guns, gone: [bool], look: Vector3 (what its heart looks at, own metres), beat }. Into M: Matrix4 of every bone. P: the neck's joints (own metres)
const _d = new THREE.Vector3(), _r = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _one = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
export const makeBones = () => Array.from({ length: BONES }, () => new THREE.Matrix4());
export function pose(M, P, st) {
  M[0].identity(); let x = 0, y = ROOT, z = 0;
  for (let i = 0; i < RINGS; i++) { const h = st.h[i], t = st.tilt[i], s = Math.sin(t), sh = Math.sin(h), ch = Math.cos(h); _d.set(-sh * s, Math.cos(t), -ch * s); _r.set(ch, 0, -sh); _b.crossVectors(_r, _d); M[B.ring + i].makeBasis(_r, _d, _b).setPosition(x, y, z); P[i].set(x, y, z); x += _d.x * STEP; y += _d.y * STEP; z += _d.z * STEP; } P[RINGS].set(x + _d.x * 14, y + _d.y * 14, z + _d.z * 14);          // (the mouth's own middle)
  const top = M[B.ring + RINGS - 1], R = ringR(RINGS - 1); for (let k = 0; k < JAWS; k++) { const w = (k + 0.5) / JAWS * TAU, open = 0.02 + (k % 2 ? 0.10 : 0) + 1.0 * ease(clamp(st.jaw)) + (st.jaw > 1 ? (st.jaw - 1) * 0.5 : 0) + 0.05 * Math.sin((st.t ?? 0) * 1.3 + k * 2.1); M[B.jaw + k].copy(top).multiply(_m.makeRotationY(w)).multiply(_m.makeTranslation(0, 50, R + 4)).multiply(_m.makeRotationX(open)); }
  const H = M[B.heart], hr = M[B.ring + HEART_RING], beat = 1 + 0.05 * (st.beat ?? 0); _v.set(0, 20, 0).applyMatrix4(hr); if (st.look) { _d.subVectors(st.look, _v).normalize(); _q.setFromUnitVectors(_x.set(0, 0, 1), _d); } else _q.identity(); H.compose(_v, _q, _w.set(beat, beat, beat));
  for (let i = 0; i < CRANES; i++) {
    const c = st.crane?.[i], w = craneAngle(i), C = M[B.crane + i]; if (c && (c[0] || c[1] || c[2])) { const r = RIB[0][0], s = Math.sin(w), q = -Math.cos(w); C.makeTranslation(s * r, -(c[2] ?? 0), q * r).multiply(_m.makeRotationAxis(_r.set(q, 0, -s).normalize(), -c[1])).multiply(_m2.makeRotationY(c[0])).multiply(_m.makeTranslation(-s * r, 0, -q * r)); } else C.identity();
    const at = PARTS[i].at, a = st.aim?.[i], gone = st.gone?.[i]; M[B.house + i].copy(C).multiply(_m.makeTranslation(at[0], at[1], at[2])).multiply(_m2.makeRotationY(a ? a[0] : -w)); M[B.barrel + i].copy(M[B.house + i]).multiply(_m.makeRotationFromEuler(_e.set(gone ? -0.35 : a ? Math.min(a[1], 1.2) : 0.12, 0, 0)));
  }
}
// tilts for a neck whose head points `t` radians from upright: loose, it rises like a snake and bends over; stiff, it is a straight barrel from its second ring on. asleep: over one shoulder, its head on its lung
export const SLEEP = { h: Math.PI / 4 + Math.PI, tilt: i => 0.16 + 2.86 * Math.pow(i / (RINGS - 1), 0.92) };
export function bend(i, t, stiff) { const loose = ease(clamp((i + 0.6) / 8.5)) * t, hard = ease(clamp((i + 1.2) / 2.6)) * t; return lerp(loose, hard, stiff); }

// ---------------------------------------------------------------- what is hit: is a point (own metres) in it, or within pad of it? neckP: the joints as they stand now; cranesUp: which cranes stand
export function solid(x, y, z, pad = 0, neckP = null, st = null) {
  const r = Math.hypot(x, z); if (r > 540 + pad || y > 1060 + pad || y < -40) return false;
  if (y < 380 + pad) {
    if (y < 100 && r < 286 + pad) return true; if (r < 196 + pad && y < 345 + pad) return true;
    if (r > 90 - pad) { const L = LUNGAT[z < 0 ? (x > 0 ? 0 : 3) : (x > 0 ? 1 : 2)], s = Math.sin(L.w), c = -Math.cos(L.w), dx = x - L.x, dz = z - L.z, u = dx * s + dz * c, v = dx * -c + dz * s, k = L.lungGone ? 0.8 : 1.02, e = (y - L.y) / (LUNG.h * k + pad), f = 1 + 0.16 * e - 0.10 * e * e; if (e > -1 && e < 1 && ((u - 14 * e) / (LUNG.a * f * k + pad)) ** 2 + (v / (LUNG.b * f * k + pad)) ** 2 + e * e < 1) return true; }
    const ax = Math.abs(x), az = Math.abs(z), out = Math.max(ax, az), side = Math.min(ax, az); if (out < 465 + pad && side < 44 + pad && y < (out < 250 ? 290 : out < 330 ? 128 : out < 420 ? 48 : 30) + pad) return true;
  }
  if (neckP && y > 300 - pad) for (let i = 0; i < RINGS; i++) { const a = neckP[i], b = neckP[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz, t = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / l), q = (x - a.x - dx * t) ** 2 + (y - a.y - dy * t) ** 2 + (z - a.z - dz * t) ** 2, R = ringR(i) + (i === RINGS - 1 ? 14 : 4) + pad; if (q < R * R) { if (i >= RINGS - 4 && q < (THROAT_R - 3 - Math.min(pad, 6)) ** 2) return i === RINGS - 4 && t < 0.3; return true; } }          // (its throat is open: what flies in gets as far as what sits there)
  if (r > 200 - pad && y < 690 + pad) { const w = Math.atan2(x, -z), i = ((Math.round((w - Math.PI / 8) / (Math.PI / 4)) % 8) + 8) % 8; if (!st?.gone?.[i]) { const c = craneAngle(i), s = Math.sin(c), q = -Math.cos(c), u = x * s + z * q, v = -x * q + z * s, t = tall(i); if (Math.abs(v) < 24 + pad) for (let j = 0; j < RIB.length - 1; j++) { const A = RIB[j], C = RIB[j + 1], dx = C[0] - A[0], dy = (C[1] - A[1]) * t, k = clamp(((u - A[0]) * dx + (y - A[1] * t) * dy) / (dx * dx + dy * dy)), g = Math.hypot(u - A[0] - dx * k, y - A[1] * t - dy * k); if (g < lerp(A[2], C[2], k) * 0.6 + pad && Math.abs(v) < lerp(A[2], C[2], k) * 0.5 + pad) return true; } } }
  return false;
}
