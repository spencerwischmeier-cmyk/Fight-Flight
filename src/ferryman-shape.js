// The Ferryman, the Charter's floating works: a thousand metres of iron, built like a church on its side, that has lain for years in the Sleeping Pool as an island under a forest of its own; and in the middle of it the old
// stone man it was built round. This file is their shape and nothing else (src/ferryman.js moves and fights them, src/ferryman-look.js draws them). Bow along -Z, +X to starboard, the water at 0 when it is up; one unit is
// 2.5 m (SCALE). What is as large as a man is modelled that much smaller: rails, ladders, lamps.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';
import { HANDS, STONE } from './ferryman-stone.js';

export const NAME = 'The Ferryman', SCALE = 2.5, DECK = 36, HALF = 200, WIDE = 56, SLEEP = -40;          // SLEEP: how much lower it lies while it is an island (its own units)
const BLACK = [0.062, 0.064, 0.066], IRON = [0.095, 0.094, 0.090], COAL = [0.022, 0.022, 0.022], RUST = [0.165, 0.070, 0.032], WEED = [0.040, 0.066, 0.024], EARTH = [0.082, 0.054, 0.031], MOSS = [0.050, 0.082, 0.024], BRASS = [0.27, 0.165, 0.055], EMBER = [1, 0.30, 0.055], WARM = [1, 0.50, 0.15], GOLD = [1, 0.58, 0.19], RED = [1, 0.07, 0.13];
export const STONED = 0.0125, STEEP = 0.0145, DRY = 0.0165;          // (a corner's glow so small that nobody sees it tells the shader what it is: hewn stone; earth and what grows in it; iron that was never under water)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _x = new THREE.Vector3();
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1; };
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---- its outline: half its width at z; the height of its deck there; how far its side stands out at a height
const PLAN = [[-206, 2], [-203, 9], [-196, 17], [-184, 26], [-166, 36], [-140, 46], [-112, 53], [-80, 56], [40, 56], [110, 55], [150, 51], [176, 47], [190, 41], [198, 30], [202, 15], [204, 3]];
export const wideAt = z => { let i = 0; while (i < PLAN.length - 2 && z > PLAN[i + 1][0]) i++; const a = PLAN[i], b = PLAN[i + 1]; return mix(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]))); };
export const deckAt = z => DECK + 15 * Math.pow(smooth(-120, -206, z), 1.6) + 7 * smooth(160, 204, z);
const SIDE = [[-14, 0.86], [2, 0.965], [13, 1], [30, 0.965], [DECK - 1.5, 0.95], [DECK, 0.985]];
// ---- the four paddle houses, a church's front each: where along it, which side; half as wide, their doors
export const HOUSES = [[-72, 1], [-72, -1], [54, 1], [54, -1]], FRONT = { x: 65, half: 23, eaves: 47, ridge: 57, door: 12.5, spring: 22, apex: 43, foot: -7, depth: 27, axle: 12, wheel: 19.5 };
// ---- the pit in its deck that he lies in, its two lids; where he stands when he is up
export const MAN = 1.22, CHAIN = 20, PIT = { z0: 72, z1: 189, half: 32, floor: 0 }, STAND = [0, 35, 88], LAMP = [STAND[0] + HANDS.left[0] * MAN, STAND[1] + (HANDS.left[1] - CHAIN) * MAN, STAND[2] + HANDS.left[2] * MAN];          // MAN: how many times his own units he stands there: 290 m
// ---- the pipes, an organ's: two rows; x, z, how high, how thick
export const PIPES = [...Array(16)].map((_, i) => { const s = i % 2 ? 1 : -1, k = (i >> 1); return [s * (8.5 + 1.5 * Math.abs(k - 3.5)), -38 + k * 10.5, 26 + 26 * Math.exp(-(((k - 3.5) / 2.3) ** 2)) + (s > 0 ? 2.5 : 0), 2.9 + 0.7 * Math.exp(-(((k - 3.5) / 2) ** 2))]; });
export const PARTS = [
  { kind: 'turret', at: [0, 46, -158] }, { kind: 'turret', at: [-30, 41, -112] }, { kind: 'turret', at: [30, 41, -112] }, { kind: 'turret', at: [-36, 41, -14] }, { kind: 'turret', at: [36, 41, -14] }, { kind: 'turret', at: [0, 46, 194] },
  { kind: 'launcher', at: [-42, 40, 112] }, { kind: 'launcher', at: [42, 40, 112] },
  { kind: 'radar', at: [55, 47, -126] }, { kind: 'radar', at: [-55, 47, -126] }, { kind: 'radar', at: [59, 47, 8] }, { kind: 'radar', at: [-59, 47, 8] },          // (its long cranes: whoever minds the guns sits in them)
  ...HOUSES.map(([z, s]) => ({ kind: 'engine', at: [s * 58, 17, z], nozzle: [s * 60, 30, z] })),
  { kind: 'core', at: LAMP },
].map((p, i) => ({ up: 1, ...p, tag: i + 1, half: 0 }));
export const CORE = PARTS.length - 1;
export const LAMPS = { left: [-52, 38, -110], right: [52, 38, -110], top: [0, 62, -204], tail: [0, 50, 200] };

// Is a point (its own units) inside it, or within `pad` of it? up: how far he has stood up (0 to 1)
export function solid(x, y, z, pad = 0, up = 0, open = 0) {
  const ax = Math.abs(x); if (ax > 66 + pad || az(z) > 207 + pad || y < -16 || y > 156 + pad) return false;
  for (const [hz] of HOUSES) { const d = Math.abs(z - hz); if (d < FRONT.half + pad && ax < FRONT.x + pad && ax > 30 && y < FRONT.ridge - d * 0.42 + pad) { if (open > 0.4 && d < FRONT.door - pad && y < FRONT.apex - 4 && ax > 50) continue; return true; } }
  if (y < deckAt(z) + pad && ax < wideAt(z) + pad) return !(open > 1.4 && z > PIT.z0 && z < PIT.z1 && ax < PIT.half - pad && y > PIT.floor + 20);
  if (up > 0.6 && y > STAND[1] && y < 156 + pad) { const h = (y - STAND[1]) / MAN, r = h < 45 ? 19 - h * 0.12 : 17; if (Math.hypot(x, z - STAND[2] + (4 + h * h * 0.0008) * MAN) < (h > 74 ? 11 : r) * MAN + pad) return true; }
  return y < 78 + pad && y > 30 && ax < 18 + pad && Math.abs(z + 1) < 42 + pad;          // (the pipes)
}
const az = z => Math.abs(z);

// a pointed arch, from its left foot over its point to its right: [across, up]
export function arch(half, spring, apex, foot, n = 6) { const h = apex - spring, c = (h * h - half * half) / (2 * half), R = half + c, end = Math.atan2(h, c), out = [[-half, foot], [-half, spring]]; for (let i = 1; i < n; i++) { const a = end * i / n; out.push([c - R * Math.cos(a), spring + R * Math.sin(a)]); } out.push([0, apex]); return [...out, ...out.slice(0, -1).reverse().map(([a, b]) => [-a, b])]; }
// (the same as `packed` below, straight out of what was built and a slice at a time: sixty thousand corners in one go were thirty milliseconds)
function* packedSteps(B, slice = 9000) {
  const n = B.pos.length / 3, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { if (i % slice === slice - 1) yield; for (let q = 0; q < 3; q++) { P[i * 3 + q] = B.pos[i * 3 + q]; N[i * 4 + q] = Math.round(clamp(B.nor[i * 3 + q], -1, 1) * 127); C[i * 4 + q] = Math.round(clamp(B.col[i * 3 + q], -1, 1) * 255); } const t = B.tag[i]; if (Array.isArray(t)) { T[i * 2] = t[0]; T[i * 2 + 1] = t[1]; } else T[i * 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aTag', new THREE.BufferAttribute(T, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 265); return g;
}
function packed(g) { for (const k of ['normal', 'color']) { const a = g.attributes[k].array, n = a.length / 3, b = k === 'normal' ? new Int8Array(n * 4) : new Uint8Array(n * 4), m = k === 'normal' ? 127 : 255; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) b[i * 4 + j] = Math.round(clamp(a[i * 3 + j] * (k === 'color' ? 1 : 1), -1, 1) * m); g.setAttribute(k, new THREE.BufferAttribute(b, 4, true)); } return g; }
// the builder's few words of its own
function tools(B, plain = 0) {
  const on = (glow = plain, tag = 0) => { B.now = [tag, glow]; };
  // a pane on a wall that looks to side s (+1, -1) at x: a pointed light
  const light = (x, y, z, w, h, s, col, glow, lean = 0) => { on(glow); const p = arch(w / 2, y + h * 0.62, y + h, y, 3).map(([a, b]) => [x + s * 0.12 - s * (b - y) * lean, b, z - s * a]); B.face(p.reverse(), col); on(); };
  const quad = (x, y, z, w, h, s, col, glow = 0) => { on(glow); const X = x + s * 0.1; B.face(s > 0 ? [[X, y, z + w / 2], [X, y, z - w / 2], [X, y + h, z - w / 2], [X, y + h, z + w / 2]] : [[X, y, z - w / 2], [X, y, z + w / 2], [X, y + h, z + w / 2], [X, y + h, z - w / 2]], col); on(); };
  // between two outlines that go the same way round (at x0 and x1): the splay of a doorway, a moulding
  const toward = (P, n, col, lit = 1) => { _u.fromArray(P[1]).sub(_v.fromArray(P[0])); _w.fromArray(P[2]).sub(_v); if (_x.crossVectors(_u, _w).lengthSq() < 1e-6 && P[3]) { _u.copy(_w); _w.fromArray(P[3]).sub(_v); } const d = _u.cross(_w), up = d.x * n[0] + d.y * n[1] + d.z * n[2]; B.face(up < 0 ? P.slice().reverse() : P, col, up < 0 && Array.isArray(lit) ? lit.slice().reverse() : lit); };          // (whichever way its corners were named)
  // between two outlines that go the same way round (at x0 and x1): a wall round a doorway (it looks to side s), or the splay of one (it looks in)
  const between = (x0, P, x1, Q, s, col, lit = 1) => { let m = 0; for (const p of P) m += p[0] / P.length; for (let i = 0; i < P.length - 1; i++) toward([[x0, P[i][1], P[i][0]], [x0, P[i + 1][1], P[i + 1][0]], [x1, Q[i + 1][1], Q[i + 1][0]], [x1, Q[i][1], Q[i][0]]], x0 === x1 ? [s, 0, 0] : [0, 15 - (P[i][1] + P[i + 1][1]) / 2, m - (P[i][0] + P[i + 1][0]) / 2], col, lit); };
  return { on, light, quad, between, toward };
}

// ---- the whole of it but what turns, opens or comes off
export function buildFerryman(far = false) { const it = ferrymanSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
export function* ferrymanSteps(far = false) {
  const B = new SandBuild(), { on, light, quad, between, toward } = tools(B); on(); const inHouse = (z, m = 0) => HOUSES.some(h => h[1] > 0 && Math.abs(z - h[0]) < FRONT.half + m);
  // the sides, in courses
  const ST = far ? [-206, -196, -166, -112, -95, -49, 31, 77, 110, 150, 176, 198, 204] : [-206, -203, -196, -184, -166, -153, -140, -126, -112, -95, -72, -49, -36, -24, -11, 2, 15, 31, 54, 77, 90, 104, 118, 134, 150, 163, 176, 190, 198, 202, 204];
  const at = (z, k, s) => { const w = wideAt(z), top = deckAt(z), [y, q] = SIDE[k], Y = y > 20 ? y + (top - DECK) * (y - 13) / (DECK - 13) : y; return [s * w * q, Y, z]; };
  for (let i = 0; i < ST.length - 1; i++) { if (i % 5 === 4) yield; if (!inHouse((ST[i] + ST[i + 1]) / 2)) for (let k = 0; k < SIDE.length - 1; k++) for (const s of [1, -1]) { const a = at(ST[i], k, s), b = at(ST[i + 1], k, s), c = at(ST[i + 1], k + 1, s), d = at(ST[i], k + 1, s), col = tint(k > 3 ? IRON : BLACK, 0.86 + 0.28 * hash(i, k + s)); B.face(s > 0 ? [b, a, d, c] : [a, b, c, d], col, [0.8, 0.8, 1, 1]); } }
  // the deck: earth, moss and black iron where the earth has gone; open where he lies
  const DX = far ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.9, -0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72, 0.9, 1], DZ = []; for (let z = -204; z < 203; z += far ? 34 : 7.4) DZ.push(z); DZ.push(203);
  const up = (x, z, e) => deckAt(z) + (1 - e) * (1.9 + 1.7 * noise(x * 0.06 + 3, z * 0.06) + 0.9 * noise(x * 0.2, z * 0.2 + 7)) , ground = (x, z) => tint(blend(EARTH, MOSS, clamp(0.5 + 1.1 * noise(x * 0.05, z * 0.05 + 4) + 0.4 * noise(x * 0.19, z * 0.19))), 0.8 + 0.35 * noise(x * 0.13 + 2, z * 0.13));
  for (let j = 0; j < DZ.length - 1; j++) { if (j % 6 === 5) yield; const z0 = DZ[j], z1 = DZ[j + 1], w0 = wideAt(z0) * 0.985, w1 = wideAt(z1) * 0.985; for (let i = 0; i < DX.length - 1; i++) {
    const a = DX[i], b = DX[i + 1], P = [[a * w0, 0, z0], [a * w1, 0, z1], [b * w1, 0, z1], [b * w0, 0, z0]], mx = (P[0][0] + P[2][0]) / 2, mz = (z0 + z1) / 2; if (Math.abs(mx) < PIT.half + 1 && mz > PIT.z0 && mz < PIT.z1) continue; if (inHouse(mz) && Math.abs(mx) > 31) continue;
    P.forEach(p => { p[1] = up(p[0], p[2], Math.abs(p[0]) > wideAt(p[2]) * 0.95 ? 1 : 0); }); on(STEEP); const C = P.map(p => ground(p[0], p[2])); for (const [k, l, m] of [[0, 1, 2], [0, 2, 3]]) { _u.fromArray(P[l]).sub(_v.fromArray(P[k])); _w.fromArray(P[m]).sub(_v); const n = _u.cross(_w).normalize().toArray(); for (const q of [k, l, m]) B._v(P[q], n, C[q], 1); } on(); } }
  yield;
  // the pit: walls that glow at the foot, its floor, and a coaming round it as high as a house
  { const { z0, z1, half: h, floor: f } = PIT, t = DECK + 2.6, wall = (A, C) => { B.face([[A[0], f, A[1]], [C[0], f, C[1]], [C[0], t, C[1]], [A[0], t, A[1]]], COAL, [1.6, 1.6, 0.7, 0.7]); }; wall([-h, z0], [h, z0]); wall([h, z0], [h, z1]); wall([h, z1], [-h, z1]); wall([-h, z1], [-h, z0]); on(0.55); B.face([[-h, f, z0], [-h, f, z1], [h, f, z1], [h, f, z0]], tint(EMBER, 0.55)); on();
    for (const [x, z, w, l] of [[-h - 1, (z0 + z1) / 2, 2, z1 - z0 + 4], [h + 1, (z0 + z1) / 2, 2, z1 - z0 + 4], [0, z0 - 1, 2 * h, 2], [0, z1 + 1, 2 * h, 2]]) B.box(x, DECK - 1, z, w, 4.2 + (Math.abs(z - z1) < 3 ? 1.5 : 0), l, IRON, 0.2);
    if (!far) for (const s of [1, -1]) for (let z = z0 + 4; z < z1; z += 8) { quad(s * h, f + 1, z, 3.4, 13, -s, EMBER, 1.5); B.box(s * (h - 0.7), f, z + 4, 1.4, t - f, 1.2, BLACK); } }
  // the four church fronts: two towers, a gable between them, a doorway stepped inward three times; behind the doors the wheel's room, its back wall one fire behind a grate
  for (const [z, s] of HOUSES) {
    const F = FRONT, X = s * F.x, tag = 0, back = s * (F.x - F.depth), Zs = q => z + q, N = far ? 4 : 6; void tag; const roofY = d => F.ridge - (F.ridge - F.eaves) * Math.abs(d) / F.half;
    // (the wall round the outermost arch: from the arch out to the gable)
    const A = [arch(F.door + 5, F.spring + 1, F.apex + 6, F.foot, N), arch(F.door + 3.2, F.spring + 0.6, F.apex + 3.9, F.foot, N), arch(F.door + 1.5, F.spring + 0.3, F.apex + 1.8, F.foot, N), arch(F.door, F.spring, F.apex, F.foot, N)].map(p => p.map(([a, b]) => [Zs(a), b]));
    const O = A[0].map(([q, y], i) => { const g = Math.sign(q - z), half = F.half, m = (A[0].length - 1) / 2, k = Math.abs(i - m) / (m - 1); return k > 1 ? [Zs(g * half), F.foot] : k >= 0.5 ? [Zs(g * half), mix(F.eaves, y, (k - 0.5) * 2)] : [Zs(g * half * k * 2), roofY(half * k * 2)]; });          // (up the wall to the eaves, then along the gable)
    between(X, A[0], X, O, s, BLACK, 0.95); for (let k = 0; k < 3; k++) { const x0 = X - s * k * 1.7, x1 = X - s * (k + 1) * 1.7; between(x1, A[k], x0, A[k], s, IRON, 0.75); between(x1, A[k + 1], x1, A[k], s, k === 1 ? BRASS : BLACK, k === 1 ? 0.8 : 1.05); }
    const door = X - s * 5.1; between(door - s * 3, A[3], door, A[3], s, IRON, 0.6);
    // its room
    const r = F.door + 6, t = F.apex + 1, b = F.foot, W = [[z - r, b], [z - r, t], [z + r, t], [z + r, b]], xb = back; for (const [p, q, l] of [[0, 1, 0.9], [1, 2, 0.7], [2, 3, 0.9]]) { const P = [[door - s * 3, W[p][1], W[p][0]], [door - s * 3, W[q][1], W[q][0]], [xb, W[q][1], W[q][0]], [xb, W[p][1], W[p][0]]]; B.face(s > 0 ? P : P.slice().reverse(), tint(RUST, 0.6), l); }
    between(door - s * 3, A[3], door - s * 3, A[3].map(([q, y], i, L) => [z + clamp((q - z) * 3, -r, r), i === 0 || i === L.length - 1 ? b : i === 1 || i === L.length - 2 ? y : t]), -s, COAL, 0.8);
    on(1.0); { const P = [[xb, b, z + r], [xb, b, z - r], [xb, t, z - r], [xb, t, z + r]]; B.face(s > 0 ? P : P.reverse(), EMBER, [1.5, 1.5, 0.45, 0.45]); } on();
    if (!far) { for (let k = -4; k <= 4; k++) B.box(xb + s * 0.8, b, z + k * 4, 0.9, t - b, 1.1, COAL); for (const y of [4, 14, 24, 34]) B.box(xb + s * 1, y, z, 0.7, 1.1, 2 * r, COAL); B.tube([xb, F.axle, z], [door - s * 6, F.axle, z], 2.2, 2.2, IRON, 10); }
    // flanks, roof (earth on it: it was a hill), the two towers with their points, the round window in the gable
    for (const q of [1, -1]) { const zz = z + q * F.half, P = [[X, F.foot, zz], [s * 40, F.foot, zz], [s * 40, F.eaves, zz], [X, F.eaves, zz]]; toward(P, [0, 0, q], BLACK, 0.9); const n = far ? 1 : 4; for (let j = 0; j < n; j++) { const xa = mix(X + s * 1.2, s * 28, j / n), xc = mix(X + s * 1.2, s * 28, (j + 1) / n), g = Math.max(0, j - 0.5) * 0.8, P2 = [[xa, F.eaves - 0.5 + (j ? noise(xa, zz) * 1.2 : 0), zz + q], [xc, F.eaves - 0.5 + g + noise(xc, zz), zz + q], [xc, F.ridge + g + noise(xc, z) , z], [xa, F.ridge + (j ? noise(xa, z) : 0), z]]; on(j ? STEEP : 0); toward(P2, [0, 1, 0], j ? blend(EARTH, MOSS, hash(j, z)) : IRON, 1.05); on(); } toward([[s * 28, DECK - 2, zz], [s * 28, F.eaves + 1.5, zz], [s * 28, F.ridge + 2.4, z], [s * 28, DECK - 2, z]], [-s, 0, 0], EARTH, 0.7);
      const tz = z + q * (F.half + 1.4), tx = s * (F.x - 1.6), w = 5.6; B.box(tx, F.foot, tz, w + 2.4, 24 - F.foot, w + 2.4, BLACK, 0.3); B.box(tx, 24, tz, w + 0.8, 26, w + 0.8, BLACK, 0.3, IRON); B.box(tx, 50, tz, w + 1.8, 1.4, w + 1.8, BRASS, 0); B.box(tx, 51.4, tz, w - 0.6, 7, w - 0.6, IRON, 0.3); B.box(tx, 58.4, tz, w, 12, w, BLACK, w / 2 - 0.12);
      if (!far) { for (const y of [27, 38]) light(tx + s * (w / 2 + 0.35), y, tz, 1.7, 8.5, s, WARM, 1.1); light(tx + s * (w / 2 - 0.3), 52, tz, 1.5, 5.2, s, WARM, 1.4); on(2.4); B.box(tx, 70.2, tz, 0.5, 0.7, 0.5, RED); on(); for (const c of [1, -1]) B.box(tx + s * (w / 2 + 0.6), F.foot, tz + c * 2.6, 0.8, 57, 0.8, IRON); } }
    on(1.25); { const n = far ? 8 : 16, y = F.ridge - 4.6, R = 2.7, P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [X + s * 0.14, y + Math.sin(a) * R, z - s * Math.cos(a) * R]; }); B.face(P, GOLD); } on();
    if (!far) { const y = F.ridge - 4.6; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI; B.bar([X + s * 0.4, y - Math.sin(a) * 2.8, z - Math.cos(a) * 2.8], [X + s * 0.4, y + Math.sin(a) * 2.8, z + Math.cos(a) * 2.8], 0.16, COAL); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, c = (i + 1) / 16 * 6.2832; B.bar([X + s * 0.3, y + Math.sin(a) * 3, z + Math.cos(a) * 3], [X + s * 0.3, y + Math.sin(c) * 3, z + Math.cos(c) * 3], 0.4, BRASS); }
      // (steps, a landing and lamps at the foot of the doorway, where the boats used to come in)
      for (const q of [1, -1]) { for (let k = 0; k < 5; k++) { const p = A[0][1][0]; void p; quad(X, 0.8 + k * 4.4, z + q * (F.half - 2.8), 1, 1.6, s, WARM, 0.9); } } }
    yield;
  }
  // between them: buttresses, and in every bay three tall slits with the furnaces behind them
  const out = (y, z) => { const k = y < 13 ? mix(SIDE[1][1], 1, clamp((y - 2) / 11)) : mix(1, SIDE[3][1], (y - 13) / 17); return wideAt(z) * k; }, slit = (s, y, z, w, h, col, glow, o) => { on(glow); B.face(arch(w / 2, y + h * 0.7, y + h, y, 3).map(([a, q]) => [s * (out(q, z + a) + o), q, z - s * a]).reverse(), col); on(); }, bar = (s, y, z, w, h, col, o) => B.face([[s * (out(y, z + s * w / 2) + o), y, z + s * w / 2], [s * (out(y, z - s * w / 2) + o), y, z - s * w / 2], [s * (out(y + h, z - s * w / 2) + o), y + h, z - s * w / 2], [s * (out(y + h, z + s * w / 2) + o), y + h, z + s * w / 2]], col);
  const bays = far ? 25 : 12.5; for (let z = -171; z < 190; z += bays) { const c = z + bays / 2;
    for (const s of [1, -1]) { const turn = Math.atan2(wideAt(z + 2) - wideAt(z - 2), 4) * s; if (!inHouse(z, 2)) { B.at(s * (wideAt(z) + 1), 0, z, turn); B.box(0, -10, 0, 5.5, 26, 2.6, BLACK, [1.1, 0, 0]); B.box(-s * 1.2, 16, 0, 4, 21, 1.9, IRON, [0.7, 0, 0]); if (!far) { B.box(-s * 1.4, 37, 0, 2.4, 3, 1.9, IRON, 0.2); B.box(-s * 1.4, 40, 0, 2.2, 6 + Math.max(0, deckAt(z) - DECK), 1.7, BLACK, 0.8); } B.at(); }
      if (inHouse(c, 5)) continue; const n = far ? 1 : 3; for (let k = 0; k < n; k++) { const zz = c + (k - (n - 1) / 2) * 3.1, y0 = 14.5, h = k === 1 || far ? 16.5 : 14; slit(s, y0, zz, far ? 6 : 1.7, h, EMBER, 1.5, 0.12); if (!far) { for (const y of [18, 21.5, 25]) bar(s, y, zz, 1.8, 0.4, COAL, 0.24); for (const y of [4.2, 8.2]) if (hash(c + k, y + s) < 0.4) bar(s, y, zz, 0.8, 1.1, WARM, 0.14); } } if (!far) for (let k = 0; k < 4; k++) bar(s, 12.6, c - 3.6 + k * 2.4, 2.4, 0.8, IRON, 1.0); } if ((z + 171) % 50 === 0) yield; }
  // the edge: earth hanging over it, and roots, and what has grown down it
  { const n = far ? 40 : 150; for (const s of [1, -1]) { let last = null; for (let i = 0; i <= n; i++) { const z = -200 + 400 * i / n, w = wideAt(z), y = deckAt(z), hang = inHouse(z, 1) ? 0 : 1.2 + 6.4 * Math.max(0, noise(z * 0.09, s * 3) + 0.45) * (0.6 + 0.4 * noise(z * 0.7, 2)), p = [[s * w * 0.93, y + 1.6 + noise(z * 0.2, 5) * 0.8, z], [s * (w * 0.985 + 1.5), y + 0.4, z], [s * (w * 0.965 + 1.1), y - hang, z]]; if (last && hang) { on(STEEP); for (let k = 0; k < 2; k++) { const P = [last[k], p[k], p[k + 1], last[k + 1]]; B.face(s > 0 ? P : P.reverse(), blend(EARTH, MOSS, clamp(0.5 + noise(z * 0.15, 9) * 1.1)), k ? 0.75 : 1); } on(); } last = hang ? p : null; } }
    if (!far) for (let i = 0; i < 230; i++) { if (i % 60 === 59) yield; const s = i % 2 ? 1 : -1, z = -192 + 384 * hash(i, 1), w = wideAt(z); if (inHouse(z, 1)) continue; const y = deckAt(z) + 0.3, l = 4 + 17 * hash(i, 2) ** 2, lx = 0.8 * (hash(i, 3) - 0.3), lz = 5 * (hash(i, 4) - 0.5), r = 0.16 + 0.34 * hash(i, 5) ** 2, x = s * (w * 0.985 + 1.4), c = hash(i, 6) < 0.4 ? tint(MOSS, 0.9) : tint(EARTH, 0.75); on(STEEP); let p = [x, y, z]; for (let k = 1; k <= 3; k++) { const u = k / 3, q = [x + s * lx * Math.sin(u * 2.4), y - l * u, z + lz * u * u + 0.5 * Math.sin(u * 5 + i)]; B.tube(p, q, r * (1.05 - u * 0.75 + 0.25), r * (1.05 - u * 0.75), c, 3); p = q; } on(); } }
  yield;
  // its stem and its stern: a beak of iron like an old ferry's, each with a lamp
  for (const [z, d, hi] of [[-203, -1, 64], [201, 1, 54]]) { const y = deckAt(z), P = [[0, -8, z - d * 5], [0, 20, z + d * 1], [0, y, z + d * 1.5], [0, hi - 4, z + d * 5], [0, hi, z + d * 1.5], [0, hi - 2, z - d * 3]], R = [4.5, 4, 3, 1.8, 1.3, 0.8]; for (let i = 0; i < 5; i++) B.tube(P[i], P[i + 1], R[i], R[i + 1], i < 2 ? BLACK : IRON, far ? 5 : 9, i === 4 ? 1 : 0); for (const s of far ? [] : [1, -1]) for (let k = 0; k < 5; k++) { const u = k * 5; B.bar([s * 0.5, y - 2 + k * 2, z + d * 2], [s * (wideAt(z - d * (8 + u)) * 0.98), deckAt(z - d * (8 + u)) - 1.5, z - d * (8 + u)], 0.6, IRON); } on(3); B.box(0, hi - 6.5, z - d * 3, 1.6, 2.6, 1.6, GOLD); on(); }
  if (!far) {
    // lamps along its edges on posts, a rail, the sockets of the pipes, houses for the people who live on it, ladders
    for (const s of [1, -1]) for (let z = -176; z < 190; z += 10) { if ((z + 176) % 60 === 50) yield; if (inHouse(z, 3)) continue; const x = s * wideAt(z) * 0.93, y = deckAt(z) + 1; B.box(x, y, z, 0.22, 3.6, 0.22, IRON); on(2.4); B.box(x, y + 3.4, z, 0.6, 0.55, 0.6, WARM); on(); }
    for (const [x, z, , r] of PIPES) { B.tube([x, DECK, z], [x, DECK + 3.8, z], r + 1.2, r + 0.9, IRON, 10, 1, COAL); } B.box(0, DECK, -1, 11, 6, 88, BLACK, 1, IRON); for (let z = -40; z < 40; z += 4) for (const s of [1, -1]) quad(s * (5.4 - 0.3), DECK + 1.6, z, 1.1, 2.6, s, EMBER, 1.3);
    yield;
    let k = 0; for (const s of [1, -1]) for (let z = -152; z < 180; z += 8.5) { k++; if (k % 7 === 6) yield; if (inHouse(z, 6) || hash(k, 8) < 0.3) continue; const x = s * (wideAt(z) * 0.80 - 1.5 * hash(k, 1)), w = 4 + 3 * hash(k, 2), h = 2.4 + 3.4 * hash(k, 3), l = 4 + 3 * hash(k, 4), y = deckAt(z) + 0.8; if (Math.abs(x) < PIT.half + 5 && z > PIT.z0 - 5) continue; B.box(x, y, z, w, h, l, hash(k, 5) < 0.5 ? RUST : IRON, 0.2); B.box(x, y + h, z, w + 0.7, 0.3, l + 0.7, COAL); for (let q = -1; q < 2; q++) if (hash(k, 11 + q) < 0.7) quad(x + s * w / 2, y + 1, z + q * 1.4, 0.6, 0.9, s, WARM, 1.2); }
    for (const s of [1, -1]) for (const z of [-134, -33, 12, 92, 128]) { const w = wideAt(z); for (const q of [-0.45, 0.45]) B.bar([s * (w + 0.7), 0, z + 6 + q], [s * (w * 0.965 + 0.7), DECK, z + 6 + q], 0.09, IRON); for (let y = 1; y < DECK; y += 1.1) B.box(s * (mix(w, w * 0.965, y / DECK) + 0.7), y, z + 6, 0.12, 0.12, 0.9, IRON); }
  }
  yield; return yield* packedSteps(B);
}

// ---- what turns, opens or is lifted. 'leaf': half a door, its hinge at 0, lying toward +Z (its outside +X); 'wheel': a paddle wheel, its axle along X; 'arm' and 'shin': the two bones of a long crane, each from 0 along -Z
// (arm 40, shin 58); 'pipe': one of the organ's, a unit thick and high; 'lid': half the cover of the pit, its hinge at 0, lying toward +X; 'house', 'barrels': a gun; 'lamp': the Charter's lamp, its ring at 0, its middle at -CHAIN
export function buildFerryPiece(what) {
  const B = new SandBuild(), { on, light, quad } = tools(B, what === 'leaf' || what === 'wheel' ? 0 : DRY); on(); void quad;
  if (what === 'leaf') {
    const F = FRONT, half = arch(F.door - 0.15, F.spring, F.apex - 0.2, F.foot, 6).slice(0, 8).map(([a, b]) => [a + F.door, b]), P = [...half, [F.door - 0.15, F.foot]]; const f = x => P.map(([a, b]) => [x, b, a]);
    B.face(f(0.9).slice().reverse().reverse(), BLACK, 1.1); B.face(f(-0.9).reverse(), BLACK, 0.8); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; B.face([[0.9, b[1], b[0]], [0.9, a[1], a[0]], [-0.9, a[1], a[0]], [-0.9, b[1], b[0]]], IRON, 0.9); }
    const top = z => { let y = F.foot; for (let i = 1; i < half.length; i++) if (half[i][0] >= z) { const a = half[i - 1], b = half[i], t = b[0] === a[0] ? 1 : (z - a[0]) / (b[0] - a[0]); y = mix(a[1], b[1], clamp(t)); break; } else y = half[i][1]; return y; };
    for (const X of [1.1, -1.1]) { for (let z = 1.4; z < F.door; z += 2.2) B.box(X, F.foot, z, 0.7, top(z) - F.foot - 0.6, 0.5, IRON); for (const y of [2, 12, 22, 31]) { B.box(X * 1.25, y, 5.6, 0.7, 1.5, 11, BRASS); if (X > 0) for (let z = 1.8; z < 11; z += 2.9) B.box(X * 1.6, y + 0.45, z, 0.5, 0.6, 0.6, IRON); } } for (const y of [7, 16.5]) for (const z of [3.4, 7.8]) light(0.92, y, z, 1.1, 4, 1, EMBER, 1.3);
  } else if (what === 'wheel') {
    const R = FRONT.wheel, n = 18; for (const x of [-4.4, 4.4]) { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, c = Math.cos, s = Math.sin; for (const [r0, r1, X] of [[R, R - 1.7, x], [R * 0.6, R * 0.6 - 1.1, x]]) { const P = [[X + 0.5, s(a) * r0, c(a) * r0], [X + 0.5, s(b) * r0, c(b) * r0], [X + 0.5, s(b) * r1, c(b) * r1], [X + 0.5, s(a) * r1, c(a) * r1]]; B.face(P.slice().reverse(), IRON); B.face(P.map(p => [p[0] - 1, p[1], p[2]]), IRON); B.face([[X + 0.5, s(a) * r0, c(a) * r0], [X - 0.5, s(a) * r0, c(a) * r0], [X - 0.5, s(b) * r0, c(b) * r0], [X + 0.5, s(b) * r0, c(b) * r0]].reverse(), RUST); } if (k % 2 === 0) B.bar([x, s(a) * 2, c(a) * 2], [x, s(a) * (R - 1), c(a) * (R - 1)], 0.55, IRON); } }
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832; B.at(0, Math.sin(a) * (R - 1.2), Math.cos(a) * (R - 1.2), 0, -a, 0); B.box(0, -0.35, 0, 11, 0.7, 4.8, RUST, 0, null, true); } B.at(); B.tube([-6.5, 0, 0], [6.5, 0, 0], 2.6, 2.6, BRASS, 12, 2);
  } else if (what === 'arm' || what === 'shin') {
    const L = what === 'arm' ? 40 : 58, r0 = what === 'arm' ? 2.5 : 1.9, r1 = what === 'arm' ? 1.9 : 0.9, n = what === 'arm' ? 5 : 7, p = (t, i) => { const r = mix(r0, r1, t) * (1 + 0.5 * Math.sin(Math.PI * t)); return [(i & 1 ? 1 : -1) * r, (i & 2 ? 1 : -1) * r, -L * t]; };
    for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) B.bar(p(k / n, i), p((k + 1) / n, i), 0.42, IRON); for (let k = 0; k < n; k++) for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { B.tube(p(k / n, i), p((k + 1) / n, j), 0.2, 0.2, BLACK, 3); B.tube(p(k / n, i), p(k / n, j), 0.24, 0.24, IRON, 3); }
    B.tube([-3.2, 0, 0], [3.2, 0, 0], 3.1, 3.1, BRASS, 10, 2, IRON); if (what === 'arm') { B.box(0, 1.6, -5, 3.4, 3.4, 5, BLACK, 0.4); on(1.6); B.box(0, 2.6, -7.7, 2.4, 1.6, 0.5, WARM); on(); B.tube([0, -2.4, -4], [0, -2.2, -30], 0.9, 0.6, RUST, 6); }
    else { for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; B.tube([0, 0, -L + 3], [Math.cos(a) * 3.4, Math.sin(a) * 3.4, -L - 3], 0.8, 0.7, IRON, 5); B.tube([Math.cos(a) * 3.4, Math.sin(a) * 3.4, -L - 3], [Math.cos(a) * 1.2, Math.sin(a) * 1.2, -L - 9], 0.7, 0.12, BLACK, 5); } on(2.2); B.box(0, 2.2, -L * 0.5, 0.7, 0.7, 0.7, RED); on(); }
  } else if (what === 'pipe') {          // (its foot at 0, a unit high and a unit thick: drawn out as each is)
    B.tube([0, 0, 0], [0, 0.10, 0], 0.62, 1, IRON, 12); B.tube([0, 0.10, 0], [0, 0.93, 0], 1, 0.97, BLACK, 12); for (const y of [0.3, 0.55, 0.78]) B.tube([0, y, 0], [0, y + 0.012, 0], 1.12, 1.12, BRASS, 12); B.tube([0, 0.93, 0], [0, 1, 0], 1.12, 1.2, BRASS, 12); on(0.22); B.tube([0, 0.985, 0], [0, 0.90, 0], 1.04, 0.66, EMBER, 12); on(1.5); B.face(Array.from({ length: 12 }, (_, k) => [Math.cos(k / 12 * 6.2832) * 0.66, 0.90, -Math.sin(k / 12 * 6.2832) * 0.66]), EMBER); on();          // (one looks down into it: dark walls, the glow at the bottom)
    B.tube([0, 1, 0], [0, 0.985, 0], 1.2, 1.03, COAL, 12); on(1.7); B.face([[-0.5, 0.115, -0.98], [-0.5, 0.115, -0.98], [-0.42, 0.165, -0.99], [0.42, 0.165, -0.99], [0.5, 0.115, -0.98]].slice(1).reverse(), EMBER); on();
  } else if (what === 'lid') {
    const w = PIT.half + 0.6, l = (PIT.z1 - PIT.z0) / 2 + 1; B.box(w / 2, -0.7, 0, w, 1.4, 2 * l, IRON, 0, BLACK, true); for (let k = 0; k <= 9; k++) { const z = -l + 1.5 + k * (2 * l - 3) / 9; B.box(w / 2, 0.7, z, w - 1, 2.6, 1.6, BLACK, [0.4, 0, 0]); B.box(w / 2, -2.6, z, w - 1, 1.9, 1.2, RUST); if (k < 9) for (const x of [7, 15, 23]) { on(1.2); const zz = z + (2 * l - 3) / 18; B.face([[x - 1.3, 0.8, zz - 2.8], [x - 1.3, 0.8, zz + 1.6], [x, 0.8, zz + 3.2], [x + 1.3, 0.8, zz + 1.6], [x + 1.3, 0.8, zz - 2.8]], EMBER); on(); } }
    for (let k = 0; k < 14; k++) { const z = -l + 4 + hash(k, 3) * (2 * l - 8), x = 3 + hash(k, 4) * 22; on(STEEP); B.box(x, 0.7, z, 4 + 5 * hash(k, 5), 0.8 + hash(k, 6), 4 + 6 * hash(k, 7), blend(EARTH, MOSS, hash(k, 8)), 1.2); on(); }
  } else if (what === 'house') {          // a gun: a bell of iron plates that sits in a ring, a slit of light under its brim
    B.tube([0, -5, 0], [0, -2.6, 0], 9.6, 9.6, IRON, 18, 1); on(1.2); B.tube([0, -2.6, 0], [0, -1.7, 0], 7.6, 7.6, EMBER, 18); on(); const P = [[-1.7, 9], [1.4, 8.6], [4.2, 7], [6, 4.4], [6.8, 1.6]]; for (let i = 0; i < 4; i++) B.tube([0, P[i][0], 0], [0, P[i + 1][0], 0], P[i][1], P[i + 1][1], i ? BLACK : IRON, 18, i === 3 ? 1 : 0); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832; for (let i = 0; i < 3; i++) B.bar([Math.cos(a) * P[i][1], P[i][0], Math.sin(a) * P[i][1]], [Math.cos(a) * P[i + 1][1], P[i + 1][0], Math.sin(a) * P[i + 1][1]], 0.3, BRASS); } B.box(0, -1.4, -7, 12, 5, 6, IRON, 0.8); B.tube([0, 6.6, 0], [0, 9, 0], 0.7, 0.2, BRASS, 6);
  } else if (what === 'barrels') for (const x of [-3.4, 3.4]) { B.tube([x, 0, -7], [x, 0, -16], 1.7, 1.4, IRON, 10); B.tube([x, 0, -16], [x, 0, -31], 1.05, 0.85, BLACK, 9); B.tube([x, 0, -31], [x, 0, -33.4], 1.35, 1.45, BRASS, 9, 1, COAL); B.tube([x, 0, -19], [x, 0, -20], 1.35, 1.35, BRASS, 9); }
  else if (what === 'lamp') {          // the lamp: a cage as large as a church's tower, glass in it, a fire in that
    const { toward } = tools(B, DRY), y = -CHAIN, O = k => [Math.cos((k + 0.5) / 8 * 6.2832), 0.3, Math.sin((k + 0.5) / 8 * 6.2832)]; for (let k = 0; k < 7; k++) B.at(0, -1.6 - k * 1.5, 0, k * 1.57).box(0, -0.7, 0, 1.5, 1.5, 0.5, IRON), B.at(); const R = 6.6, n = 8, V = (k, r, h) => [Math.cos(k / n * 6.2832) * r, y + h, Math.sin(k / n * 6.2832) * r];
    on(3.2, CORE + 1); for (let k = 0; k < n; k++) { toward([V(k, R, -6), V(k, R, 4), V(k + 1, R, 4), V(k + 1, R, -6)], O(k), GOLD); } on(); for (let k = 0; k < n; k++) { B.bar(V(k, R + 0.3, -7), V(k, R + 0.3, 4.6), 0.5, IRON); toward([V(k, R + 1.4, 4), V(k, 1.6, 9.5), V(k + 1, 1.6, 9.5), V(k + 1, R + 1.4, 4)], O(k), BLACK, 1.1); toward([V(k, R + 1.4, 4), V(k + 1, R + 1.4, 4), V(k + 1, R - 0.2, 4), V(k, R - 0.2, 4)], [0, -1, 0], BRASS, 0.8); toward([V(k, R + 0.8, -6), V(k + 1, R + 0.8, -6), V(k + 1, 0.8, -10.5), V(k, 0.8, -10.5)], [O(k)[0], -0.6, O(k)[2]], BLACK, 0.8); for (const h of [-2.7, 0.7]) B.bar(V(k, R + 0.2, h), V(k + 1, R + 0.2, h), 0.28, BRASS); } B.tube([0, y - 10.3, 0], [0, y - 13, 0], 0.9, 0.2, BRASS, 6, 1); B.tube([0, y + 9.4, 0], [0, y + 11, 0], 1.7, 1.1, BRASS, 8, 1);
  }
  return packed(B.geometry(true));
}

// ---- the stone man himself: his skin as it was hewn (src/ferryman-stone.js), and what the Charter has put on him: a bridge of windows where his face was, hoops of iron, a stair up his back, lamps, the pole in his hand
const bytes = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function buildStoneMan() { const it = stoneManSteps(); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
export function* stoneManSteps() {
  const at = bytes(STONE.at, Int16Array), faces = bytes(STONE.faces, Int8Array), by = bytes(STONE.by, Uint16Array), n = at.length / 3, B = new SandBuild(), { on } = tools(B, DRY); on(); yield;
  // the bridge in his hood: five floors of glass set into the dark
  const Z = -8.6; B.box(0, 72, Z + 0.7, 10.5, 17, 1, COAL); for (let j = 0; j < 7; j++) for (let i = -3; i <= 3; i++) { const y = 73.6 + j * 2.0, w = 5.0 - Math.max(0, y - 79) * 0.42; if (Math.abs(i * 1.3) > w || hash(i + 5, j) < 0.16) continue; on(hash(i, j + 3) < 0.7 ? 2.2 : 0.8); B.face([[i * 1.3 + 0.48, y, Z], [i * 1.3 - 0.48, y, Z], [i * 1.3 - 0.48, y + 1.35, Z], [i * 1.3 + 0.48, y + 1.35, Z]], hash(j, i) < 0.8 ? WARM : GOLD); on(); } for (const y of [73, 77.1, 81.1, 85.1]) B.box(0, y, Z - 0.5, 10, 0.3, 1.4, IRON, 0, null, true);
  // hoops and galleries round him, their lamps; the stair up his back; stays
  for (const [y, rx, rz, cz] of [[14, 20.6, 17.6, -0.4], [31, 17.4, 14.6, -0.9], [46, 15.4, 12.9, -1.8]]) for (let k = 0; k < 26; k++) { const a = k / 26 * 6.2832, b = (k + 1) / 26 * 6.2832, p = (t, r = 0, h = 0) => [Math.cos(t) * (rx + r), y + h, cz + Math.sin(t) * (rz + r)]; B.face([p(a, 0.4, -0.5), p(a, 0.4, 0.5), p(b, 0.4, 0.5), p(b, 0.4, -0.5)], IRON); B.face([p(a, -1.5, 0.5), p(b, -1.5, 0.5), p(b, 1.4, 0.5), p(a, 1.4, 0.5)], BLACK, 1.1); B.face([p(b, -1.5, 0.35), p(a, -1.5, 0.35), p(a, 1.4, 0.35), p(b, 1.4, 0.35)], BLACK, 0.6); B.bar(p(a, 1.3, 0.5), p(a, 1.3, 1), 0.05, IRON); B.bar(p(a, 1.3, 1), p(b, 1.3, 1), 0.05, IRON); if (k % 3 === 0) { on(2.6); B.box(...p(a, 1.3, 1), 0.42, 0.42, 0.42, WARM); on(); } }
  for (let y = 0, k = 0; y < 78; y += 4.2, k++) { const z = 19.6 - y * 0.055 - Math.max(0, y - 58) * 0.35, s = k % 2 ? 1 : -1; for (const x of [-3.2, 3.2]) B.bar([x, y, z + 1], [x, y + 4.2, z + 0.8 - (y > 58 ? 1.4 : 0)], 0.24, IRON); B.bar([-3.2 * s, y, z + 0.6], [3.2 * s, y + 4.2, z + 0.4], 0.5, BRASS); if (k % 3 === 1) { on(2.4); B.box(3.4, y, z + 1.2, 0.45, 0.45, 0.45, WARM); on(); } }
  for (const [x, y, z] of [[-13, 76.5, -1], [13, 76.5, -1], [0, 95.5, -4]]) { B.bar([x, y - 2.5, z], [x, y + 1.6, z], 0.16, IRON); on(3); B.box(x, y + 1.6, z, 0.9, 0.9, 0.9, RED); on(); }
  yield;
  // the pole, iron now: it goes down into the river
  { const [x, , z] = HANDS.right; B.tube([x - 1.1, -46, z - 4.6], [x, 57, z], 1.15, 1.0, IRON, 8); B.tube([x, 57, z], [x + 0.6, 112, z + 2.4], 1.0, 0.7, IRON, 8, 1); for (let k = 0; k < 15; k++) { const u = -30 + k * 9.6, t = (u - 57) / 55; B.tube([x + 0.6 * t, u, z + (t > 0 ? 2.4 : 4.4) * t], [x + 0.6 * t, u + 0.7, z + (t > 0 ? 2.4 : 4.4) * t], 1.45, 1.45, BRASS, 8); } B.tube([x + 0.6, 112, z + 2.4], [x + 4.6, 118, z - 1.5], 0.7, 0.4, BRASS, 6); B.tube([x + 4.6, 118, z - 1.5], [x + 4.2, 112.5, z - 5], 0.4, 0.15, BRASS, 6); }
  const m = B.pos.length / 3, P = new Float32Array((n + m) * 3), N = new Int8Array((n + m) * 4), C = new Uint8Array((n + m) * 4), T = new Float32Array((n + m) * 2), I = new Uint32Array(by.length + m); I.set(by); for (let i = 0; i < m; i++) I[by.length + i] = n + i;
  for (let i = 0; i < n; i++) { if (i % 4000 === 0) yield; const x = at[i * 3] / 200, y = at[i * 3 + 1] / 200, z = at[i * 3 + 2] / 200, sky = faces[i * 4 + 3] / 127, hood = Math.abs(x) < 6 && y > 72 && y < 90 && z > -9 && z < -4 ? 0.12 : 1, k = (0.10 + 0.90 * Math.pow(sky, 1.25)) * hood; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; for (let q = 0; q < 3; q++) { N[i * 4 + q] = faces[i * 4 + q]; C[i * 4 + q] = 255 * [0.275, 0.262, 0.222][q] * k; } T[i * 2 + 1] = STONED; }
  yield;
  for (let i = 0; i < m; i++) { for (let q = 0; q < 3; q++) { P[(n + i) * 3 + q] = B.pos[i * 3 + q]; N[(n + i) * 4 + q] = Math.round(B.nor[i * 3 + q] * 127); C[(n + i) * 4 + q] = clamp(B.col[i * 3 + q]) * 255; } const t = B.tag[i]; T[(n + i) * 2] = Array.isArray(t) ? t[0] : 0; T[(n + i) * 2 + 1] = Array.isArray(t) ? t[1] : 0; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aTag', new THREE.BufferAttribute(T, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}

// ---- its forest: where each tree stands (its foot), how wide it is, how far it has to slide to the edge, and with whom it goes: 0 as it gets up, 1 to 6 over a gun, 7 whenever it likes
let trees = null;
export function forest() { return trees ??= planted(); }          // (nobody writes into it)
function planted() {
  const out = [], guns = PARTS.filter(p => p.kind === 'turret'); let k = 0;
  for (let z = -198; z < 199; z += 6.6) for (let x = -56; x <= 56; x += 6.6) { k++; const X = x + 4.4 * (hash(k, 1) - 0.5), Z = z + 4.4 * (hash(k, 2) - 0.5), w = wideAt(Z) * 0.97; if (Math.abs(X) > w || Math.abs(Z) > 200) continue;
    let y = deckAt(Z) + 1.2; for (const [hz] of HOUSES) { const d = Math.abs(Z - hz); if (d < FRONT.half && Math.abs(X) > 28) y = FRONT.ridge - (FRONT.ridge - FRONT.eaves) * d / FRONT.half + 0.5; }
    let g = 0; guns.forEach((p, i) => { if (Math.hypot(p.at[0] - X, p.at[2] - Z) < 14) g = i + 1; }); if (!g && hash(k, 3) < 0.10 && Math.abs(X) > 34) g = 7; out.push([X, y, Z, 7.5 + 4.5 * hash(k, 4) ** 2, w - Math.abs(X), g, hash(k, 5)]); }
  return out;
}
