// The hangar's hall as plain numbers (round 16): the walls, the roof and the floor as flat pieces that carry a baked picture of the light,
// and everything that stands or hangs in it (frames, purlins, crane, ducts, lamps, tools) as one mesh whose every corner carries its light.
// No drawing library here: the page builds its meshes from it (hangar-room.js), and tools/hangarbake.mjs follows the light through the very
// same numbers. **Whatever is changed here, run `node tools/hangarbake.mjs` again** (a minute): the light is kept in the order of the corners.
// Metres, in the stage's own coordinates: x the aircraft's right, y up from the floor, z its tail. It stands nose to the door.

// `door`: the gap ahead of its nose, turned away from the sun; `gate`: the wide one behind its tail, toward the evening (round 20): left, right, height
export const HALL = { x: 31, z: 35, eave: 11, ridge: 15.6, door: [-4.6, 3.4, 9], gate: [-15.8, -0.6, 9], lampY: 10.1, bay: 7 };
// The lamps: only the six over the aircraft burn of an evening; the others hang dark (BELLS: every one of them, `lit` or not)
export const BELLS = []; for (const x of [-7.5, 7.5, -21.5, 21.5]) for (const z of [-26, -13, 0, 13, 26]) BELLS.push({ x, z, y: HALL.lampY, bank: 0, lit: Math.abs(x) < 10 && Math.abs(z) < 20 });
export const LAMPS = BELLS.filter(L => L.lit);
// The small lights at the edges: the tubes over the benches and the lamp in the office window (`own`: how strong beside a lamp of the hall's)
export const TUBES = [[9.3, 2.5, 33.7, 0.045], [14.2, 2.5, 34.3, 0.06], [-29.7, 2.5, -4.4, 0.045], [-29.7, 2.5, -11.6, 0.045], [29.7, 2.5, -11.4, 0.045]].map(([x, y, z, own]) => ({ x, y, z, own }));
export const WINDOWS = { y: [7.4, 9.5], z: [-31, 31] };      // the band of clear sheets high in the left wall

// the gate's leaves, run back: from, to, and which track
const LEAVES = [[HALL.gate[0] - 7.4, HALL.gate[0], HALL.z - 0.62], [HALL.gate[0] - 14.6, HALL.gate[0] - 7.2, HALL.z - 0.9], [HALL.gate[1], HALL.gate[1] + 7.4, HALL.z - 0.62]];
const roofAt = x => HALL.ridge - (HALL.ridge - HALL.eave) * Math.abs(x) / HALL.x;

// The flat pieces: a corner, two edges in metres, texels a metre in the light's picture, and what it is made of
// (0 floor, 1 sheet wall over a painted plinth, 2 roof, 3 door leaf). They face into the hall.
export function shell() {
  const { x: X, z: Z, eave, ridge, door: [d0, d1, dh], gate: [g0, g1, gh] } = HALL, P = [];
  const add = (kind, o, u, v, res) => P.push({ kind, o, u, v, w: Math.max(4, Math.round(Math.hypot(...u) * res)), h: Math.max(4, Math.round(Math.hypot(...v) * res)) });
  add(0, [-X, 0, Z], [2 * X, 0, 0], [0, 0, -2 * Z], 11);
  add(1, [-X, 0, Z], [0, 0, -2 * Z], [0, eave, 0], 3.4);                 // left
  add(1, [X, 0, -Z], [0, 0, 2 * Z], [0, eave, 0], 3.4);                  // right
  add(1, [X, 0, Z], [g1 + 0.2 - X, 0, 0], [0, ridge, 0], 3.4);           // back, beside the gate and over it
  add(1, [g0 - 0.2, 0, Z], [-X - g0 + 0.2, 0, 0], [0, ridge, 0], 3.4);
  add(1, [g1 + 0.2, gh, Z], [g0 - g1 - 0.4, 0, 0], [0, ridge - gh, 0], 3.4);
  add(1, [-X, 0, -Z], [X + d0 - 0.2, 0, 0], [0, ridge, 0], 3.4);         // beside the door, and over it
  add(1, [d1 + 0.2, 0, -Z], [X - d1 - 0.2, 0, 0], [0, ridge, 0], 3.4);
  add(1, [d0 - 0.2, dh, -Z], [d1 - d0 + 0.4, 0, 0], [0, ridge - dh, 0], 3.4);
  for (const s of [-1, 1]) add(2, s < 0 ? [-X, eave, Z] : [X, eave, -Z], s < 0 ? [0, 0, -2 * Z] : [0, 0, 2 * Z], [-s * X, ridge - eave, 0], 3.4);
  // the door: leaves of seven metres on two tracks, run back to either side of the gap
  for (const [a, b, z] of [[d0 - 6.8, d0, -Z + 0.55], [d0 - 13.4, d0 - 6.6, -Z + 0.3], [d1, d1 + 6.8, -Z + 0.55], [d1 + 6.6, d1 + 13.4, -Z + 0.3]]) add(3, [a, 0.05, z], [b - a, 0, 0], [0, dh - 0.05, 0], 4);
  for (const [a, b, z] of LEAVES) add(3, [b, 0.05, z], [a - b, 0, 0], [0, gh - 0.05, 0], 4);
  // the light's picture: the floor on the left, the others in shelves to the right of it
  let x = P[0].w + 2, y = 0, shelf = 0; const W = 1024; P[0].at = [0, 0];
  for (const p of P.slice(1)) { if (x + p.w + 2 > W) { x = P[0].w + 2; y += shelf + 2; shelf = 0; } if (x + p.w > W) throw new Error('too wide'); p.at = [x, y]; x += p.w + 2; shelf = Math.max(shelf, p.h); }
  return { pieces: P, width: W, height: Math.max(P[0].h, y + shelf) };
}

// ---- the mesh
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// (a thing thinner than a pixel flickers as the camera moves: how thin it is goes along in the third number of `glow`, and the shader draws it a pixel wide and that much fainter)
const thin = (r, o) => (r > 0.0461 || o.glow ? o.glow : [0, 0, Math.max(1, Math.round(r / 0.06 * 255)), 0]);
class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.glow = []; this.idx = []; this.m = null; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  // everything until the next `at()` is moved and turned about the upright
  at(x = 0, y = 0, z = 0, turn = 0) { this.m = [x, y, z, Math.cos(turn), Math.sin(turn)]; return this; }
  v(p, n, c, gloss = 0.25, glow = null) {
    const [x, y, z, k, s] = this.m ?? [0, 0, 0, 1, 0];
    this.pos.push(x + p[0] * k + p[2] * s, y + p[1], z - p[0] * s + p[2] * k); this.nor.push(n[0] * k + n[2] * s, n[1], -n[0] * s + n[2] * k);
    this.col.push(c[0], c[1], c[2], Math.round(gloss * 255)); this.glow.push(...(glow ?? [0, 0, 0, 0])); return this.pos.length / 3 - 1;
  }
  // a flat piece from a corner and two edges, cut into cells no longer than `cell` so that the light can change along it
  sheet(o, u, w, c, { gloss, glow, cell = 1.75, dirt = 0 } = {}) {
    const n = unit(cross(u, w)), a = Math.max(1, Math.min(14, Math.ceil(len(u) / cell))), b = Math.max(1, Math.min(14, Math.ceil(len(w) / cell))), first = this.pos.length / 3;
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const d = dirt ? 1 - dirt * this.rnd() : 1; this.v(add3(add3(o, u, i / a), w, j / b), n, d === 1 ? c : c.map(q => Math.round(q * d)), gloss, glow); }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = first + j * (a + 1) + i; this.idx.push(q, q + 1, q + a + 2, q, q + a + 2, q + a + 1); }
    return this;
  }
  // a block about its middle; `skip` leaves out faces nobody sees ('d' the underside, 'b' the back)
  block(x, y, z, w, h, d, c, o = {}) {
    const C = Array.isArray(c) ? c : hex(c), a = [x - w / 2, y - h / 2, z - d / 2], b = [x + w / 2, y + h / 2, z + d / 2], no = o.skip ?? '';
    this.sheet([a[0], a[1], b[2]], [w, 0, 0], [0, h, 0], C, o);
    if (!no.includes('b')) this.sheet([b[0], a[1], a[2]], [-w, 0, 0], [0, h, 0], C, o);
    this.sheet([b[0], a[1], b[2]], [0, 0, -d], [0, h, 0], C, o); this.sheet([a[0], a[1], a[2]], [0, 0, d], [0, h, 0], C, o);
    if (!no.includes('t')) this.sheet([a[0], b[1], b[2]], [w, 0, 0], [0, 0, -d], C, o);
    if (!no.includes('d')) this.sheet([a[0], a[1], a[2]], [w, 0, 0], [0, 0, d], C, o);
    return this;
  }
  // a bar between two points, w wide and h deep (its depth as near upright as it can be)
  bar(p, q, w, h, c, o = {}) {
    o = { ...o, glow: thin(Math.min(w, h) / 2, o) };
    const C = Array.isArray(c) ? c : hex(c), d = sub(q, p), t = unit(d), s = unit(Math.abs(t[1]) > 0.95 ? cross(t, [0, 0, 1]) : cross(t, [0, 1, 0])), u = cross(s, t), A = i => add3(add3([0, 0, 0], s, (i & 1 ? 0.5 : -0.5) * w), u, (i & 2 ? 0.5 : -0.5) * h);
    const face = (i, j) => { const o0 = add3(p, A(i)); this.sheet(o0, d, sub(A(j), A(i)), C, o); };
    face(1, 3); face(2, 0); face(3, 2); face(0, 1);
    if (o.ends) { this.sheet(add3(p, A(0)), sub(A(2), A(0)), sub(A(1), A(0)), C, o); this.sheet(add3(q, A(0)), sub(A(1), A(0)), sub(A(2), A(0)), C, o); }
    return this;
  }
  // a rolled steel joist: two flanges and the web between them
  joist(p, q, w, h, c) {
    const d = unit(sub(q, p)), s = unit(Math.abs(d[1]) > 0.95 ? cross(d, [0, 0, 1]) : cross(d, [0, 1, 0])), u = cross(s, d), k = h / 2 - 0.02;
    const o = { cell: 2.7 };
    this.bar(add3(p, u, k), add3(q, u, k), w, 0.04, c, o); this.bar(add3(p, u, -k), add3(q, u, -k), w, 0.04, c, o); return this.bar(p, q, 0.03, h - 0.06, c, o);
  }
  // a pipe or a drum between two points, its radius r (or r0 at the first and r1 at the other)
  pipe(p, q, r, c, { n = 8, r1 = r, ends = 0, gloss, glow, cell = 1.75, dirt = 0 } = {}) {
    glow = thin(Math.max(r, r1), { glow });
    const C = Array.isArray(c) ? c : hex(c), d = sub(q, p), t = unit(d), s = unit(Math.abs(t[1]) > 0.95 ? cross(t, [0, 0, 1]) : cross(t, [0, 1, 0])), u = cross(s, t), m = Math.max(1, Math.min(14, Math.ceil(len(d) / cell))), first = this.pos.length / 3, slope = (r - r1) / (len(d) || 1);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2831853, dir = add3(add3([0, 0, 0], s, Math.cos(a)), u, Math.sin(a)); const k = dirt ? 1 - dirt * this.rnd() : 1; this.v(add3(add3(p, d, j / m), dir, r + (r1 - r) * j / m), unit(add3(dir, t, slope)), C.map(q => Math.round(q * k)), gloss, glow); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q0 = first + j * (n + 1) + i; this.idx.push(q0, q0 + n + 2, q0 + 1, q0, q0 + n + 1, q0 + n + 2); }
    for (const [on, at, R, w] of [[ends & 1, p, r, -1], [ends & 2, q, r1, 1]]) if (on) { const o = this.v(at, t.map(v => v * w), C, gloss, glow), f = o + 1; for (let i = 0; i <= n; i++) { const a = i / n * 6.2831853; this.v(add3(add3(at, s, Math.cos(a) * R), u, Math.sin(a) * R), t.map(v => v * w), C, gloss, glow); if (i < n) w > 0 ? this.idx.push(o, f + i + 1, f + i) : this.idx.push(o, f + i, f + i + 1); } }
    return this;
  }
}

const STEEL = 0x6f7a80, PALE = 0x9aa1a3, YELLOW = 0xd19a1c, RED = 0xa8261c, BLUE = 0x2c5487, DARK = 0x2a2c2f, RUBBER = 0x1b1c1d, WOOD = 0x8d6b45, CARD = 0xa07f56, GREEN = 0x4b6350;

function frames(k) {
  const { x: X, z: Z, eave, ridge, bay } = HALL;
  for (let z = -Z + bay; z < Z - 1; z += bay) for (const s of [-1, 1]) {
    k.at(); k.joist([s * (X - 0.45), 0, z], [s * (X - 0.45), eave - 0.1, z], 0.3, 0.62, STEEL);
    k.joist([s * (X - 0.4), eave - 0.45, z], [0, ridge - 0.42, z], 0.26, 0.62, STEEL);
    k.bar([s * (X - 0.8), eave - 1.9, z], [s * (X - 3.6), roofAt(X - 3.6) - 0.65, z], 0.2, 0.2, STEEL);      // the haunch
    k.block(s * (X - 0.45), 0.02, z, 0.62, 0.04, 0.85, PALE, { skip: 'd' });
    k.block(s * (X - 0.45), 0.75, z, 0.36, 1.5, 0.68, YELLOW, { skip: 'dt', gloss: 0.4, dirt: 0.25 });          // the foot of each, painted against knocks
  }
  // purlins under the roof, and rails along the walls
  for (const s of [-1, 1]) for (let i = 1; i < 13; i++) { const x = s * i * X / 13, y = roofAt(x) - 0.09; for (let z = -Z; z < Z - 1; z += 35) k.bar([x, y, z], [x, y, z + 35], 0.09, 0.18, STEEL, { cell: 4.4 }); }
  for (const s of [-1, 1]) for (const y of [2.6, 4.9, 7.2, 9.7]) for (let z = -Z; z < Z - 1; z += 35) k.bar([s * (X - 0.08), y, z], [s * (X - 0.08), y, z + 35], 0.12, 0.09, STEEL, { cell: 3.5 });
  const [g0, g1, gh] = HALL.gate;
  for (const y of [2.6, 4.9, 7.2, 9.7, 12]) for (const s of [-1, 1]) k.bar([y < gh && s < 0 ? g0 - 0.3 : s * 0.1, y, Z - 0.08], [s * (X - 0.5), y, Z - 0.08], 0.12, 0.09, STEEL, { cell: 3.5 });
  for (const [x, y] of [[-21, 0], [g0 - 0.25, 0], [-8.2, gh + 0.2], [g1 + 0.3, 0], [10.5, 0], [21, 0]]) k.joist([x, y, Z - 0.3], [x, roofAt(x) - 0.4, Z - 0.3], 0.26, 0.4, STEEL);
  // wind bracing: crossed rods in one bay of the roof and of either wall
  for (const s of [-1, 1]) for (const z of [-21, 14]) { k.pipe([s * (X - 0.4), 0.5, z], [s * (X - 0.4), eave - 1, z + bay], 0.03, STEEL, { n: 5, cell: 4 }); k.pipe([s * (X - 0.4), eave - 1, z], [s * (X - 0.4), 0.5, z + bay], 0.03, STEEL, { n: 5, cell: 4 });
    for (const [a, b] of [[4, 16], [16, 28]]) { k.pipe([s * a, roofAt(a) - 0.5, z], [s * b, roofAt(b) - 0.5, z + bay], 0.025, STEEL, { n: 5, cell: 4 }); k.pipe([s * b, roofAt(b) - 0.5, z], [s * a, roofAt(a) - 0.5, z + bay], 0.025, STEEL, { n: 5, cell: 4 }); } }
}
function crane(k) {
  const { x: X, z: Z } = HALL; k.at();
  for (const s of [-1, 1]) {
    for (let z = -Z; z < Z - 1; z += 35) k.joist([s * (X - 1.35), 9.1, z], [s * (X - 1.35), 9.1, z + 35], 0.3, 0.6, STEEL);
    k.bar([s * (X - 1.35), 9.45, -Z], [s * (X - 1.35), 9.45, Z], 0.07, 0.08, PALE, { cell: 5 });
    for (let z = -Z + 7; z < Z - 1; z += 7) k.block(s * (X - 1), 8.7, z, 0.7, 0.2, 0.3, STEEL);
  }
  // the bridge, parked at the back; its trolley, hoist and the block on its chain
  const y = 9.95, z = 24.4;
  for (const d of [0, 1.3]) { for (let x = -X + 1.3; x < X - 2; x += 29.7) k.bar([x, y, z + d], [Math.min(x + 29.7, X - 1.3), y, z + d], 0.32, 0.85, YELLOW, { cell: 2.5, gloss: 0.35, dirt: 0.14 }); }
  for (const s of [-1, 1]) k.block(s * (X - 1.4), 9.75, z + 0.65, 0.42, 0.4, 2.6, YELLOW, { dirt: 0.2 });
  k.block(-9, y + 0.62, z + 0.65, 1.3, 0.4, 1.9, DARK); k.pipe([-9.6, y - 0.1, z + 0.65], [-8.4, y - 0.1, z + 0.65], 0.3, RED, { n: 12, ends: 3 });
  for (const d of [-0.07, 0.07]) k.pipe([-9 + d, y - 0.4, z + 0.65], [-9 + d, 5.4, z + 0.65], 0.012, DARK, { n: 4 });
  k.block(-9, 5.2, z + 0.65, 0.3, 0.42, 0.24, YELLOW); k.pipe([-9, 5, z + 0.65], [-9, 4.72, z + 0.65], 0.035, DARK, { n: 6 });
  k.pipe([-9, 4.72, z + 0.65], [-8.86, 4.58, z + 0.65], 0.035, DARK, { n: 6 }); k.pipe([-8.86, 4.58, z + 0.65], [-8.8, 4.75, z + 0.65], 0.03, DARK, { n: 6 });
}
function overhead(k) {
  const { x: X, z: Z } = HALL; k.at();
  // two round ducts with collars and mouths, a cable tray, the sprinklers' pipes
  for (const [x, y, r] of [[-26.6, 10.55, 0.48], [26.8, 10.4, 0.42]]) {
    k.pipe([x, y, -Z + 2], [x, y, 0], r, PALE, { n: 14, ends: 1, gloss: 0.5 }); k.pipe([x, y, 0], [x, y, Z], r, PALE, { n: 14, gloss: 0.5 });
    for (let z = -Z + 3.5; z < Z; z += 3.5) k.pipe([x, y, z - 0.05], [x, y, z + 0.05], r + 0.03, STEEL, { n: 14, ends: 3 });
    for (let z = -Z + 5.2; z < Z; z += 10.5) { k.pipe([x, y - r + 0.05, z], [x, y - r - 0.42, z], 0.2, PALE, { n: 10, r1: 0.34 }); k.pipe([x, y - r - 0.4, z], [x, y - r - 0.401, z], 0.33, DARK, { n: 10, ends: 2 }); }
  }
  for (const x of [-14.5, 14.5]) { const y = roofAt(x) - 1.05; for (let z = -Z; z < Z - 1; z += 35) { k.bar([x, y, z], [x, y, z + 35], 0.5, 0.03, STEEL, { cell: 3.5 }); for (const d of [-0.25, 0.25]) k.bar([x + d, y + 0.05, z], [x + d, y + 0.05, z + 35], 0.02, 0.1, STEEL, { cell: 3.5 }); }
    for (const [d, r] of [[-0.14, 0.05], [0, 0.035], [0.1, 0.045]]) k.pipe([x + d, y + 0.06, -Z], [x + d, y + 0.06, Z], r, DARK, { n: 5, cell: 5 }); }
  for (const x of [-3.4, 11, -18]) { const y = roofAt(x) - 0.85; k.pipe([x, y, -Z], [x, y, Z], 0.055, RED, { n: 6, cell: 5, gloss: 0.4 }); for (let z = -Z + 1.7; z < Z; z += 3.5) k.pipe([x, y - 0.05, z], [x, y - 0.16, z], 0.03, PALE, { n: 5, r1: 0.05, ends: 2 }); }
  // the lamps: a dark bell on a rod, the bright glass in its mouth
  for (const L of BELLS) {
    const g = [L.lit ? 255 : 0, 0, 0, 0]; const top = roofAt(L.x) - 0.5;
    k.pipe([L.x, top, L.z], [L.x, L.y + 0.62, L.z], 0.018, DARK, { n: 4, cell: 9 }); k.pipe([L.x, L.y + 0.62, L.z], [L.x, L.y + 0.4, L.z], 0.11, DARK, { n: 10, ends: 1 });
    k.pipe([L.x, L.y + 0.4, L.z], [L.x, L.y, L.z], 0.15, 0x3c4246, { n: 16, r1: 0.44 });
    k.pipe([L.x, L.y + 0.05, L.z], [L.x, L.y + 0.03, L.z], 0.41, L.lit ? 0xfff2dc : 0x55585a, { n: 16, ends: 2, ...(L.lit ? { glow: g } : { gloss: 0.8 }) });
  }
}
// a wheel lying across x
const wheel = (k, x, y, z, r, w) => { k.pipe([x - w / 2, y, z], [x + w / 2, y, z], r, RUBBER, { n: 18, ends: 3, gloss: 0.12 }); k.pipe([x - w / 2 - 0.01, y, z], [x + w / 2 + 0.01, y, z], r * 0.55, 0xb9b6a8, { n: 12, ends: 3 }); };
function chest(k, x, z, turn, c, h = 1.35) {      // a roller cabinet: drawers, their long handles, castors, a mat with tools on top
  k.at(x, 0, z, turn); k.block(0, h / 2 + 0.07, 0, 1.15, h - 0.14, 0.55, c, { gloss: 0.7, cell: 0.6 }); k.block(0, h + 0.01, 0, 1.19, 0.03, 0.59, DARK, { gloss: 0.3 });
  const rows = Math.round((h - 0.2) / 0.15); for (let i = 0; i < rows; i++) { const y = 0.21 + i * 0.15; for (const d of [-0.285, 0.285]) { k.block(d, y + 0.0, 0.281, 0.54, 0.128, 0.015, c, { gloss: 0.7, skip: 'b' }); k.block(d, y + 0.045, 0.296, 0.5, 0.018, 0.02, 0xc4c8ca, { gloss: 0.8, skip: 'b' }); } }
  for (const a of [-0.48, 0.48]) for (const b of [-0.2, 0.2]) k.pipe([a - 0.025, 0.07, b], [a + 0.025, 0.07, b], 0.07, RUBBER, { n: 10, ends: 3 });
  for (let i = 0; i < 6; i++) k.bar([-0.42 + i * 0.13, h + 0.045, -0.1 + 0.16 * k.rnd()], [-0.36 + i * 0.13 + 0.1 * k.rnd(), h + 0.045, 0.2], 0.025, 0.02, 0xc9ccd0, { ends: 1, gloss: 0.8 });
}
function drum(k, x, z, c, tip = 0) { k.at(x, 0, z, tip); k.pipe([0, 0.01, 0], [0, 0.88, 0], 0.29, c, { n: 20, ends: 2, gloss: 0.5, dirt: 0.12, cell: 0.3 }); for (const y of [0.3, 0.59, 0.86]) k.pipe([0, y - 0.015, 0], [0, y + 0.015, 0], 0.303, c, { n: 20, ends: 3, gloss: 0.5 }); k.pipe([0.16, 0.88, 0.1], [0.16, 0.91, 0.1], 0.035, PALE, { n: 8, ends: 2 }); }
function steps(k, x, z, turn, h) {      // a service stand: a deck with a rail, a flight of treads up to it, on wheels
  k.at(x, 0, z, turn); const L = 1.5, w = 0.95, run = h * 0.75;
  k.block(0, h, 0, w, 0.06, L, PALE); for (const s of [-1, 1]) { for (const b of [-L / 2, L / 2]) { k.pipe([s * w / 2, 0.12, b], [s * w / 2, h + 1.05, b], 0.028, YELLOW, { n: 6, cell: 0.8 }); k.pipe([s * w / 2 - 0.03, 0.1, b], [s * w / 2 + 0.03, 0.1, b], 0.1, RUBBER, { n: 10, ends: 3 }); }
    for (const y of [h + 0.55, h + 1.05]) k.pipe([s * w / 2, y, -L / 2], [s * w / 2, y, L / 2], 0.025, YELLOW, { n: 6 }); k.pipe([s * w / 2, 0.25, -L / 2], [s * w / 2, h - 0.1, L / 2], 0.02, YELLOW, { n: 5 }); k.pipe([s * w / 2, 0.25, -L / 2], [s * w / 2, 0.25, L / 2], 0.025, YELLOW, { n: 5 });
    k.bar([s * w / 2, 0.08, L / 2 + run], [s * w / 2, h, L / 2], 0.05, 0.16, YELLOW, { cell: 0.8 }); k.pipe([s * w / 2, 0.95, L / 2 + run], [s * w / 2, h + 1.05, L / 2], 0.022, YELLOW, { n: 6 }); k.pipe([s * w / 2, 0.1, L / 2 + run], [s * w / 2, 0.95, L / 2 + run], 0.022, YELLOW, { n: 6 }); }
  for (const y of [h + 0.55, h + 1.05]) k.pipe([-w / 2, y, -L / 2], [w / 2, y, -L / 2], 0.025, YELLOW, { n: 6 });
  const n = Math.round(h / 0.23); for (let i = 1; i < n; i++) k.block(0, i * h / n, L / 2 + run * (1 - i / n), w - 0.06, 0.035, 0.22, PALE);
}
function tractor(k, x, z, turn) {      // a low tow tractor: a slab of a bonnet, a seat, a wheel, a light on a stalk
  k.at(x, 0, z, turn); const C = 0xb9b48c;
  k.block(0, 0.62, -0.75, 1.55, 0.5, 1.5, C, { gloss: 0.5, cell: 0.5 }); k.block(0, 0.89, -0.75, 1.35, 0.06, 1.4, C, { gloss: 0.5, cell: 0.5 }); k.block(0, 0.52, 0.75, 1.55, 0.3, 1.6, C, { gloss: 0.5, cell: 0.5 }); k.block(0, 0.3, 0, 1.2, 0.3, 2.9, DARK);
  k.block(0, 0.55, -1.56, 1.6, 0.34, 0.12, DARK); k.block(0, 0.55, 1.58, 1.6, 0.26, 0.1, DARK); k.block(0, 0.66, -1.505, 0.9, 0.26, 0.01, DARK); for (const s of [-1, 1]) { k.pipe([s * 0.6, 0.72, -1.49], [s * 0.6, 0.72, -1.53], 0.1, 0xe9e6da, { n: 12, ends: 2, gloss: 0.9 }); wheel(k, s * 0.72, 0.36, -0.95, 0.36, 0.26); wheel(k, s * 0.72, 0.4, 0.95, 0.4, 0.32); k.block(s * 0.72, 0.8, 0.95, 0.36, 0.05, 1, C, { gloss: 0.5 }); }
  k.block(-0.32, 0.82, 0.62, 0.5, 0.12, 0.5, DARK); k.block(-0.32, 1.08, 0.88, 0.5, 0.46, 0.1, DARK); k.pipe([-0.32, 0.9, 0.0], [-0.32, 1.13, 0.22], 0.02, DARK, { n: 6 }); k.pipe([-0.32, 1.13, 0.22], [-0.32, 1.15, 0.24], 0.18, DARK, { n: 14, ends: 3 });
  k.pipe([0.62, 0.9, 1.4], [0.62, 1.75, 1.4], 0.018, DARK, { n: 5 }); k.pipe([0.62, 1.75, 1.4], [0.62, 1.88, 1.4], 0.06, 0xd9781c, { n: 10, ends: 3, gloss: 0.8 });
}
function shelves(k, x, z, turn, n = 3) {      // tall racking with boxes, bins and tins
  k.at(x, 0, z, turn); const w = 2.4, d = 0.75, h = 3.4;
  for (let i = 0; i <= n; i++) for (const b of [-d / 2, d / 2]) k.bar([i * w - n * w / 2, 0, b], [i * w - n * w / 2, h, b], 0.07, 0.07, BLUE, { cell: 1.2 });
  for (let j = 0; j < 4; j++) { const y = 0.15 + j * 1.02; for (const b of [-d / 2, d / 2]) k.bar([-n * w / 2, y, b], [n * w / 2, y, b], 0.04, 0.11, 0xb8581d, { cell: 1.2 }); k.block(0, y + 0.06, 0, n * w, 0.02, d, WOOD, { cell: 1.2 });
    for (let q = -n * w / 2 + 0.2; q < n * w / 2 - 0.5;) { const a = 0.28 + k.rnd() * 0.5, r = k.rnd(); if (r > 0.2) { const t = 0.2 + k.rnd() * 0.5; if (r > 0.85) k.pipe([q + a / 2, y + 0.07, 0.05], [q + a / 2, y + 0.07 + t, 0.05], Math.min(a / 2, 0.2), [GREEN, PALE, RED][k.rnd() * 3 | 0], { n: 12, ends: 2, gloss: 0.5 }); else k.block(q + a / 2, y + 0.07 + t / 2, 0.02 + 0.08 * k.rnd(), a, t, 0.5, [CARD, CARD, 0x8b8f8c, DARK, BLUE, 0x6b7356][k.rnd() * 6 | 0], { skip: 'd', cell: 0.5 }); } q += a + 0.06 + 0.12 * k.rnd(); } }
}
function bench(k, x, z, turn, len2 = 3.2) {
  k.at(x, 0, z, turn); k.block(0, 0.9, 0, len2, 0.07, 0.8, WOOD, { cell: 0.6, dirt: 0.2 }); for (const a of [-len2 / 2 + 0.1, 0, len2 / 2 - 0.1]) for (const b of [-0.33, 0.33]) k.bar([a, 0, b], [a, 0.87, b], 0.07, 0.07, STEEL); k.block(0, 0.25, 0, len2 - 0.1, 0.03, 0.7, STEEL);
  k.block(-len2 / 2 + 0.4, 1.02, 0.18, 0.18, 0.18, 0.42, BLUE, { gloss: 0.5 }); k.block(-len2 / 2 + 0.4, 1.06, 0.44, 0.2, 0.12, 0.05, PALE); k.block(0.3, 1.02, -0.1, 0.5, 0.2, 0.28, RED, { gloss: 0.6 }); k.block(1, 0.98, 0.05, 0.34, 0.1, 0.26, DARK); k.pipe([0.75, 0.94, 0.2], [0.75, 1.16, 0.2], 0.05, 0xd0cfc4, { n: 10, ends: 2 });
  // the board of tools over it
  k.block(0, 1.85, -0.42, len2, 1.15, 0.04, 0x747a72, { cell: 0.6 }); for (let i = 0; i < 17; i++) { const a = -len2 / 2 + 0.18 + i * (len2 - 0.36) / 16, h = 0.18 + 0.3 * k.rnd(), y = 2.3 - 0.5 * (i % 2); k.bar([a, y, -0.385], [a, y - h, -0.385], 0.03 + 0.03 * k.rnd(), 0.02, [0xc9ccd0, 0xc9ccd0, RED, DARK][k.rnd() * 4 | 0], { ends: 1, gloss: 0.7 }); }
  for (const a of [-0.9, 0.9]) { k.block(a, 2.62, -0.2, 1.2, 0.06, 0.16, PALE); k.block(a, 2.585, -0.2, 1.12, 0.012, 0.1, 0xeaf2ff, { glow: [0, 0, 0, 200] }); }      // (a tube over the bench: always on)
}
function wallThings(k) {
  const { x: X, z: Z } = HALL;
  // fire bottles by each second column, a red board behind; a hose reel
  for (const s of [-1, 1]) for (const z of [-21, -7, 7, 21]) { k.at(s * (X - 0.12), 0, z + 1.1, s > 0 ? -Math.PI / 2 : Math.PI / 2); k.block(0, 1.35, 0, 0.55, 0.95, 0.03, RED, { gloss: 0.4 }); k.block(0, 2.15, 0.01, 0.42, 0.42, 0.03, 0xe8e6e0); k.block(0, 2.15, 0.03, 0.3, 0.3, 0.01, RED);
    for (const a of [-0.13, 0.13]) { k.pipe([a, 1.0, 0.13], [a, 1.48, 0.13], 0.08, RED, { n: 12, gloss: 0.8, ends: 1 }); k.pipe([a, 1.48, 0.13], [a, 1.57, 0.13], 0.08, RED, { n: 12, r1: 0.025, gloss: 0.8 }); k.block(a, 1.6, 0.13, 0.05, 0.07, 0.13, DARK); } }
  // the whiteboard, with what is written on it; clothes on hooks; lockers
  k.at(X - 0.14, 0, 2.6, -Math.PI / 2); k.block(0, 1.75, 0, 3.0, 1.35, 0.04, 0xe9ebe8, { gloss: 0.7, cell: 0.5 }); for (const y of [1.06, 2.44]) k.block(0, y, 0.02, 3.06, 0.04, 0.06, PALE); k.block(0, 1.03, 0.06, 1.2, 0.02, 0.1, PALE);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 7; r++) if (k.rnd() > 0.18) k.block(-1.15 + c * 0.75 - 0.12 * k.rnd(), 2.24 - r * 0.15, 0.024, 0.28 + 0.26 * k.rnd(), 0.022, 0.003, [0x26405e, 0x26405e, 0x8e2a24, 0x2c5a3a][k.rnd() * 4 | 0], { skip: 'bdt' });
  k.at(X - 0.16, 0, 9, -Math.PI / 2); k.block(0, 1.85, 0, 2.6, 0.14, 0.04, WOOD); for (let i = 0; i < 6; i++) { const a = -1.1 + i * 0.44, c = [0x9b5a1e, 0x3c4a3a, 0x9b5a1e, 0x31394a, 0xc8c021, 0x3c4a3a][i], l = 0.75 + 0.35 * k.rnd(); k.pipe([a, 1.86, 0.02], [a, 1.84, 0.12], 0.012, PALE, { n: 5 }); if (i !== 3) { k.pipe([a, 1.8, 0.11], [a + 0.02, 1.62, 0.12], 0.05, c, { n: 9, r1: 0.17, gloss: 0.05 }); k.pipe([a + 0.02, 1.62, 0.12], [a, 1.8 - l, 0.13], 0.17, c, { n: 9, r1: 0.21, gloss: 0.05, cell: 0.3, dirt: 0.35 }); } }
  for (let i = 0; i < 8; i++) { k.at(X - 0.4, 0, 13.2 + i * 0.46, -Math.PI / 2); k.block(0, 0.98, 0, 0.45, 1.85, 0.5, 0x5f7078, { gloss: 0.5, cell: 0.7, dirt: 0.1 }); for (const y of [1.55, 1.62, 1.69]) k.block(0, y, 0.252, 0.22, 0.015, 0.006, DARK, { skip: 'btd' }); k.block(0.16, 1.05, 0.26, 0.02, 0.12, 0.02, PALE); }
  // a door for people in the back wall with a green sign over it, and an office window behind which a lamp burns
  k.at(22.6, 0, Z - 0.1, Math.PI); k.block(0, 1.05, 0, 1.05, 2.1, 0.08, 0x4d5b60, { gloss: 0.4 }); k.block(0.38, 1.02, 0.07, 0.14, 0.03, 0.05, PALE); k.block(0, 2.4, 0.05, 0.62, 0.24, 0.08, 0x1f9a55, { glow: [0, 0, 0, 90] });
  k.at(14.2, 0, Z - 0.12, Math.PI); k.block(0, 1.85, 0, 5.4, 1.5, 0.05, 0xffd9a0, { glow: [0, 0, 0, 70], cell: 0.9 }); for (let i = 0; i <= 4; i++) k.block(-2.7 + i * 1.35, 1.85, 0.05, 0.07, 1.6, 0.08, 0xc9cbc6); for (const y of [1.07, 2.63]) k.block(0, y, 0.05, 5.5, 0.09, 0.1, 0xc9cbc6);
  k.block(1.6, 1.5, 0.03, 0.7, 0.8, 0.02, 0x5a4632); k.block(-1.2, 1.35, 0.03, 0.9, 0.5, 0.02, 0x39332c); k.block(-2.2, 1.9, 0.03, 0.4, 0.9, 0.02, 0x8b7350);      // (what stands behind the glass)
  // conduits down to boxes, a big switchboard
  for (const s of [-1, 1]) for (const z of [-17, -3.5, 4.2, 17.4]) { k.at(s * (X - 0.1), 0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); k.block(0, 1.5, 0.06, 0.34, 0.46, 0.16, 0x9a9f9f); for (const a of [-0.08, 0.02, 0.1]) k.pipe([a, 1.73, 0.05], [a, 8.6, 0.05], 0.018, PALE, { n: 5, cell: 2 }); }
  k.at(-X + 0.36, 0, -26, Math.PI / 2); for (let i = 0; i < 3; i++) { k.block(-0.85 + i * 0.85, 1.05, 0, 0.82, 2.1, 0.55, 0x8a9290, { gloss: 0.4, cell: 0.7 }); k.block(-0.85 + i * 0.85, 1.75, 0.28, 0.3, 0.2, 0.02, DARK); k.block(-0.55 + i * 0.85, 1.15, 0.29, 0.03, 0.18, 0.03, DARK); k.pipe([-0.95 + i * 0.85, 1.45, 0.28], [-0.95 + i * 0.85, 1.45, 0.3], 0.02, [0x2fd06a, 0x2fd06a, 0xd9a31c][i], { n: 8, ends: 2, glow: [0, 0, 0, 160] }); }
}
function door(k) {
  const { z: Z, door: [d0, d1, dh] } = HALL; k.at();
  k.bar([d0 - 14, dh + 0.12, -Z + 0.42], [d1 + 14, dh + 0.12, -Z + 0.42], 0.7, 0.34, STEEL); for (const z of [0.3, 0.55]) k.bar([d0 - 14, 0.012, -Z + z], [d1 + 14, 0.012, -Z + z], 0.05, 0.03, PALE, { cell: 5 });
  for (const [a, b, z] of [[d0 - 6.8, d0, 0.55], [d1, d1 + 6.8, 0.55], [d0 - 13.4, d0 - 6.6, 0.3], [d1 + 6.6, d1 + 13.4, 0.3]]) {
    for (const x of [a + 0.06, b - 0.06]) k.block(x, dh / 2, -Z + z + 0.06, 0.14, dh, 0.16, STEEL, { cell: 1.2 }); for (const y of [0.2, 3, 6, dh - 0.12]) k.block((a + b) / 2, y, -Z + z + 0.06, b - a, 0.14, 0.12, STEEL);
    k.bar([a + 0.1, 0.25, -Z + z + 0.06], [b - 0.1, 2.95, -Z + z + 0.06], 0.05, 0.07, STEEL); k.block(a + (b - a) * 0.5, 1.2, -Z + z + 0.1, b - a - 0.3, 0.22, 0.01, YELLOW, { cell: 0.7, skip: 'b' }); }
  // the edges of the leaves by the gap: black and yellow
  for (const x of [d0 - 0.01, d1 + 0.01]) for (let i = 0; i < 9; i++) k.block(x, 0.3 + i * 0.5, -Z + 0.55, 0.05, 0.25, 0.22, i % 2 ? DARK : YELLOW, { dirt: 0.2 });
}
// the wide gate behind the tail: its beam and track, the frames of its leaves, their edges by the gap
function gate(k) {
  const { z: Z, gate: [g0, g1, gh] } = HALL; k.at();
  k.bar([-30.6, gh + 0.14, Z - 0.75], [g1 + 7.8, gh + 0.14, Z - 0.75], 0.7, 0.36, STEEL); for (const z of [0.62, 0.9]) k.bar([-30.6, 0.012, Z - z], [g1 + 7.6, 0.012, Z - z], 0.05, 0.03, PALE, { cell: 5 });
  for (const [a, b, z] of LEAVES) {
    for (const x of [a + 0.06, b - 0.06]) k.block(x, gh / 2, z - 0.06, 0.14, gh, 0.16, STEEL, { cell: 1.2 }); for (const y of [0.2, 3, 6, gh - 0.12]) k.block((a + b) / 2, y, z - 0.06, b - a, 0.14, 0.12, STEEL);
    k.bar([a + 0.1, 0.25, z - 0.06], [b - 0.1, 2.95, z - 0.06], 0.05, 0.07, STEEL); }
  for (const x of [g0 + 0.01, g1 - 0.01]) for (let i = 0; i < 9; i++) k.block(x, 0.3 + i * 0.5, Z - 0.62, 0.05, 0.25, 0.22, i % 2 ? DARK : YELLOW, { dirt: 0.2 });
}
// (The camera goes round the aircraft at up to 27 metres: nothing taller than a cone or the power cart stands inside 29 m of the middle.)
function floorThings(k) {
  const { x: X, z: Z } = HALL;
  chest(k, 25.3, -19.8, -1.2, RED); chest(k, 26.3, -18.6, -1.05, RED, 1.0); chest(k, -X + 1.5, 1.6, Math.PI / 2, BLUE); chest(k, -X + 1.5, 2.95, Math.PI / 2, BLUE, 1.1); chest(k, -23.9, 19.3, 2.2, 0x3a3e42, 1.05); chest(k, X - 1.5, -4.6, -Math.PI / 2, RED, 1.5);
  bench(k, 9.3, Z - 1.1, Math.PI); bench(k, -X + 1.1, -4.4, Math.PI / 2); bench(k, -X + 1.1, -11.6, Math.PI / 2, 3.6); bench(k, X - 1.1, -11.4, -Math.PI / 2, 3.6);
  shelves(k, -X + 1.1, 11.8, Math.PI / 2); shelves(k, -X + 1.1, 24.6, Math.PI / 2, 2); shelves(k, 26.2, Z - 1.1, Math.PI, 2); shelves(k, X - 1.1, 25, -Math.PI / 2, 2);
  steps(k, 3.4, 29.9, 2.75, 2.1); steps(k, -23.4, -21.8, -0.75, 2.8); steps(k, 27.2, -27.4, 0.3, 1.5);
  tractor(k, -12.4, 28.6, -0.9); drum(k, 26.3, 19.2, BLUE); drum(k, 27.05, 19.5, BLUE); drum(k, 26.75, 18.55, 0x8b2a20); drum(k, 27.6, 18.8, GREEN); drum(k, -27.6, -22.2, GREEN); drum(k, -28.3, -22.7, YELLOW);
  // a pallet of crates, another with a cover over it; bottles of gas in their rack; a ladder against the wall; trestles
  k.at(21.5, 0, 27.6, 0.2); for (const z of [-0.45, 0, 0.45]) k.block(0, 0.06, z, 1.25, 0.1, 0.1, WOOD); k.block(0, 0.13, 0, 1.25, 0.03, 1.05, WOOD); k.block(-0.2, 0.55, 0, 0.8, 0.8, 0.9, 0x9a7a4e, { cell: 0.4, dirt: 0.2 }); k.block(0.42, 0.35, 0.1, 0.36, 0.4, 0.6, 0x5d6b4c, { cell: 0.4 }); k.block(-0.15, 1.13, 0.05, 0.6, 0.34, 0.6, 0x5d6b4c, { cell: 0.4 });
  k.at(24, 0, 29.4, -0.15); for (const z of [-0.45, 0, 0.45]) k.block(0, 0.06, z, 1.25, 0.1, 0.1, WOOD); k.block(0, 0.7, 0, 1.1, 1.15, 1.05, 0x9a7a4e, { cell: 0.4, dirt: 0.2 });
  k.at(X - 0.8, 0, -23.6, -Math.PI / 2); for (let i = 0; i < 5; i++) { const a = -0.7 + i * 0.34; k.pipe([a, 0.02, 0], [a, 1.3, 0], 0.115, [0x3a4a3e, 0x3a4a3e, DARK, 0x7a1f1a, 0x6e7274][i], { n: 14, gloss: 0.5 }); k.pipe([a, 1.3, 0], [a, 1.44, 0], 0.115, 0xc9c9c0, { n: 14, r1: 0.04, gloss: 0.5 }); k.pipe([a, 1.44, 0], [a, 1.56, 0], 0.03, 0xb08c3c, { n: 6, ends: 2 }); } for (const y of [0.5, 1.05]) k.block(0, y, 0.15, 1.8, 0.05, 0.03, YELLOW);
  k.at(-X + 0.9, 0, -18.5, Math.PI / 2); for (const a of [-0.22, 0.22]) k.bar([a, 0, 0.55], [a, 5.4, -0.5], 0.035, 0.08, PALE, { ends: 1 }); for (let i = 1; i < 18; i++) k.pipe([-0.22, i * 0.3, 0.55 - i * 0.0583], [0.22, i * 0.3, 0.55 - i * 0.0583], 0.014, PALE, { n: 5 });
  for (const [x, z, t] of [[14.6, 28.2, 0.35], [16.9, 28.9, 0.25]]) { k.at(x, 0, z, t); k.block(0, 0.86, 0, 1.6, 0.1, 0.12, YELLOW, { dirt: 0.2 }); for (const a of [-0.65, 0.65]) for (const b of [-0.32, 0.32]) k.bar([a, 0, b], [a, 0.83, b * 0.12], 0.05, 0.05, YELLOW); }
  // an engine on its stand, its cowls off: a row of rings, pipes round it, the dark mouth
  k.at(18.6, 0, -26.4, 0.62); const E = [[-2, 0.44], [-1.88, 0.5], [-1.2, 0.5], [-1.1, 0.42], [-0.3, 0.38], [0.3, 0.44], [1, 0.43], [1.1, 0.47], [1.9, 0.38], [2.3, 0.33]]; for (let i = 0; i < E.length - 1; i++) k.pipe([0, 1.25, E[i][0]], [0, 1.25, E[i + 1][0]], E[i][1], i > 5 ? 0x7d6a58 : i % 2 ? 0x8f9496 : 0xa5a59d, { n: 20, r1: E[i + 1][1], gloss: 0.75, ends: i ? 0 : 1, dirt: 0.15 });
  k.pipe([0, 1.25, -2.02], [0, 1.25, -2.021], 0.4, 0x141516, { n: 20, ends: 1 }); k.pipe([0, 1.25, -2.0], [0, 1.25, -2.25], 0.12, 0xa8a8a0, { n: 12, r1: 0.01, gloss: 0.8 }); k.pipe([0, 1.25, 2.3], [0, 1.25, 2.301], 0.31, 0x141516, { n: 20, ends: 2 });
  for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.6, z = -1 + (i % 4) * 0.35; k.pipe([Math.cos(a) * 0.47, 1.25 + Math.sin(a) * 0.47, z], [Math.cos(a + 0.5) * 0.47, 1.25 + Math.sin(a + 0.5) * 0.47, z + 0.9], 0.022, [0xb9b2a0, DARK, 0xb08c3c][i % 3], { n: 6 }); } k.block(0.1, 0.78, -0.2, 0.5, 0.22, 0.9, 0x6f7376);
  for (const z of [-1.3, 1.2]) { for (const s of [-1, 1]) k.bar([s * 0.7, 0.2, z], [s * 0.3, 1.0, z], 0.07, 0.07, YELLOW); k.block(0, 0.2, z, 1.6, 0.1, 0.1, YELLOW); } for (const s of [-1, 1]) { k.block(s * 0.75, 0.2, 0, 0.1, 0.12, 3.6, YELLOW, { cell: 0.7 }); for (const z of [-1.6, 1.6]) k.pipe([s * 0.75 - 0.04, 0.09, z], [s * 0.75 + 0.04, 0.09, z], 0.09, RUBBER, { n: 10, ends: 3 }); }
  // a ground power cart, its cable on the floor in a loose curve; a bucket; cones by the door
  k.at(-13.2, 0, -10.6, 0.7); k.block(0, 0.75, 0, 1.0, 0.85, 1.7, YELLOW, { gloss: 0.5, cell: 0.5, dirt: 0.1 }); k.block(0, 1.2, 0, 1.04, 0.05, 1.74, DARK); for (let i = 0; i < 6; i++) k.block(0.505, 0.55 + i * 0.09, 0.35, 0.02, 0.05, 0.7, DARK, { skip: 'b' }); k.block(0.51, 0.85, -0.45, 0.02, 0.35, 0.45, DARK); for (const a of [-0.5, 0.5]) for (const b of [-0.6, 0.6]) wheel(k, a, 0.2, b, 0.2, 0.12); k.bar([0, 0.3, -0.85], [0, 0.12, -1.9], 0.06, 0.06, DARK);
  k.at(); let p = [-12.7, 0.03, -10]; for (let i = 1; i < 26; i++) { const t = i / 25, q = [-12.7 + 9.4 * t + 0.5 * Math.sin(t * 9), 0.03, -10 + 3.6 * t + 1.3 * Math.sin(t * 7.2)]; k.pipe(p, q, 0.019, 0x2c2c2c, { n: 5 }); p = q; }
  for (const [x, z] of [[-8.2, -33.4], [6.8, -33.2], [12.2, 2.5], [-12.4, 1.2]]) { k.at(x, 0, z, 0.3); k.block(0, 0.015, 0, 0.36, 0.03, 0.36, 0xc2481a); k.pipe([0, 0.03, 0], [0, 0.3, 0], 0.13, 0xc2481a, { n: 12, r1: 0.075 }); k.pipe([0, 0.3, 0], [0, 0.42, 0], 0.075, 0xe4e2da, { n: 12, r1: 0.05 }); k.pipe([0, 0.42, 0], [0, 0.55, 0], 0.05, 0xc2481a, { n: 12, r1: 0.025, ends: 2 }); }
  k.at(16.6, 0, 6.3); k.pipe([0, 0.01, 0], [0, 0.3, 0], 0.13, 0x8d9294, { n: 14, r1: 0.16, gloss: 0.6 }); k.pipe([0, 0.25, 0], [0, 0.251, 0], 0.15, 0x22201c, { n: 14, ends: 2, gloss: 0.9 });
}

// All that stands and hangs in the hall: { pos, nor (floats), col (r g b and gloss, 0 to 255, as painted), glow (which lamps make it
// shine: over the aircraft, along the walls, -, always; the third: how thin it is), idx }
export function furnish() {
  const k = new Kit(); frames(k); crane(k); overhead(k); door(k); wallThings(k); floorThings(k);
  // (what hangs high comes last: from over the roof, a look straight down, it is left out: `low` is where it begins)
  const low = [], high = []; for (let i = 0; i < k.idx.length; i += 3) { const y = Math.min(k.pos[k.idx[i] * 3 + 1], k.pos[k.idx[i + 1] * 3 + 1], k.pos[k.idx[i + 2] * 3 + 1]); (y > 6.8 ? high : low).push(k.idx[i], k.idx[i + 1], k.idx[i + 2]); }
  return { pos: k.pos, nor: k.nor, col: k.col, glow: k.glow, idx: low.concat(high), low: low.length };
}

// Chocks at the main wheels of the aircraft on show, a yellow wedge before and behind each with a cord between them. `wheels`: where its tyres
// touch the floor [x, z]. They carry the light of the middle of the floor (it is much the same wherever an aircraft's wheels stand).
export function chocks(wheels) {
  const k = new Kit(); const back = Math.max(...wheels.map(w => w[1])), done = [];
  for (const [x, z] of wheels) { if (z < back - 1.6 || done.some(d => Math.abs(d[0] - x) < 0.9)) continue; done.push([x, z]);
    const far = Math.max(...wheels.filter(w => Math.abs(w[0] - x) < 0.9).map(w => w[1])), near = Math.min(...wheels.filter(w => w[1] > back - 1.6 && Math.abs(w[0] - x) < 0.9).map(w => w[1]));
    k.at(x, 0, 0); for (const [q, s] of [[far + 0.36, 1], [near - 0.36, -1]]) { const w = 0.46, C = hex(YELLOW), D = hex(DARK), h = 0.17, a = q - s * 0.04, b = q + s * 0.2, L = [-w / 2, 0, a], R = [w / 2, 0, a], o = { gloss: 0.35, dirt: 0.25, cell: 0.12 };
      const f = (p0, u, v, c) => (s > 0 ? k.sheet(p0, u, v, c, o) : k.sheet(add3(p0, u), u.map(t => -t), v, c, o));      // (the one ahead is the other turned round)
      f(R, [-w, 0, 0], [0, h, s * 0.05], C); f([-w / 2, 0, b], [w, 0, 0], [0, h, s * -0.12], C); f([-w / 2, h, b - s * 0.12], [w, 0, 0], [0, 0, -s * 0.07], D);
      for (const e of [-1, 1]) { const i = k.pos.length / 3, X = e * w / 2; for (const p of [[X, 0, a], [X, 0, b], [X, h, b - s * 0.12], [X, h, a + s * 0.05]]) k.v(p, [e, 0, 0], D, 0.3); (e * s > 0) ? k.idx.push(i, i + 2, i + 1, i, i + 3, i + 2) : k.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } }
    let p = [0.3, 0.02, near - 0.45]; for (let i = 1; i < 9; i++) { const t = i / 8, n = [0.3 + 0.12 * Math.sin(t * 5), 0.02, near - 0.45 + t * (far - near + 0.9)]; k.pipe(p, n, 0.012, 0xb9b09a, { n: 4 }); p = n; } }
  return { pos: k.pos, nor: k.nor, col: k.col, glow: k.glow, idx: k.idx };
}
