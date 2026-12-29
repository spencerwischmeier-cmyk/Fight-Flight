// The Stairkeeper, the Charter's great train: twelve hundred metres of black iron houses on four rails, and the gun that lies along five of them. This file is its shape and nothing else (src/keeper.js moves and fights it,
// src/keeper-look.js draws it). Bow along -Z, +X to starboard, the rails' top at 0; one unit is 2.5 m (SCALE). It is drawn here as if it stood on a straight line; each of its thirteen carriages has a place of its own in the world
// (`CARS`: from z to z), and a corner belongs to the carriage its z lies in.
import * as THREE from 'three';
import { SandBuild } from './sand-build.js';

export const NAME = 'The Stairkeeper', SCALE = 2.5, DECK = 6.4, WIDE = 15, HALF = 240, HIGH = 44;
// what a corner's tiny glow tells the shader it is: a wall with windows (its colour says where on the wall, and which house), a clock's face, a glass roof, a roof snow lies on
export const WALL = 0.0125, CLOCK = 0.0185, GLASS = 0.0205, ROOF = 0.0145, TURNED = 0.0165;          // (TURNED: steel off a lathe, the gun and the boilers: no plates on it, fine rings)
const BLACK = [0.040, 0.042, 0.046], IRON = [0.078, 0.080, 0.084], COAL = [0.016, 0.016, 0.017], STEEL = [0.21, 0.215, 0.22], RUST = [0.150, 0.062, 0.030], BRASS = [0.34, 0.205, 0.062], GREEN = [0.030, 0.052, 0.044], OX = [0.085, 0.014, 0.012], CREAM = [0.36, 0.32, 0.24], SLATE = [0.060, 0.064, 0.072], WARM = [1, 0.60, 0.25], EMBER = [1, 0.27, 0.045], RED = [1, 0.06, 0.03], WHITE = [1, 0.95, 0.85];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

// ---- the thirteen: nine carriages and the four engines between them. kind, from z, to z
const LAY = ['bow', 'E', 'guard', 'E', 'gun', 'gun', 'gun', 'gun', 'gun', 'E', 'hall', 'E', 'tail'], LONG = { E: 22 }, GAP = 1.2;
export const CARS = (() => { let z = -HALF; return LAY.map((kind, i) => { const l = LONG[kind] ?? 41.6, c = { i, kind, z0: z, z1: z + l, mid: z + l / 2 }; z += l + GAP; return c; }); })();
export const carOf = z => { let i = 0; while (i < CARS.length - 1 && z > CARS[i].z1 + GAP / 2) i++; return i; };
export const ENGINES = CARS.filter(c => c.kind === 'E'), GUNCARS = CARS.filter(c => c.kind === 'gun');
// ---- the gun: what it turns on, how far its mouth is before that and its end behind it; how thick it is along itself (from the pivot, forward is minus)
export const GUN = [0, 28.6, GUNCARS[4].z0 + 11], MUZZLE = 146, REAR = 22.5, WORKS = [4.5, 20.5], LIFT = 8.6;          // (LIFT: how far what is in its breech comes up out of it)
export const BORE = [[-146, 3.5], [-140, 3.5], [-139, 2.75], [-96, 3.05], [-95, 3.7], [-52, 3.95], [-51, 4.6], [-7, 4.9], [-6, 5.7], [3.6, 5.7]];
export const thick = z => { if (z > 3.6) return 5.7; let i = 0; while (i < BORE.length - 2 && z > BORE[i + 1][0]) i++; const a = BORE[i], b = BORE[i + 1]; return mix(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]))); };

const G = CARS[2], H = CARS[10], T = CARS[12], P0 = CARS[0];
export const PARTS = [
  { kind: 'turret', at: [-7.6, 27.5, G.z0 + 9] }, { kind: 'turret', at: [7.6, 27.5, G.z1 - 9] }, { kind: 'turret', at: [0, 28.5, H.z0 + 6] }, { kind: 'turret', at: [0, 28.5, H.z1 - 6] }, { kind: 'turret', at: [-7.2, 28.5, T.z0 + 8] }, { kind: 'turret', at: [7.2, 28.5, T.z0 + 19] },
  { kind: 'launcher', at: [0, 27.8, G.mid] }, { kind: 'launcher', at: [0, 27.6, T.z1 - 13] },
  { kind: 'radar', at: [0, 43.2, P0.z0 + 31] }, { kind: 'radar', at: [0, 40.8, G.z1 - 4.2] },          // (the two range-finders: long arms with a lens at each end, on the towers)
  ...ENGINES.map(c => ({ kind: 'engine', at: [0, 15.5, c.mid], nozzle: [0, 24, c.mid] })),
  { kind: 'core', at: [GUN[0], GUN[1], GUN[2] + 12.5] },
].map((p, i) => ({ up: 1, ...p, tag: i + 1, half: carOf(p.at[2]) }));
export const CORE = PARTS.length - 1;
export const LAMPS = { left: [-14, 24, P0.z0 + 24], right: [14, 24, P0.z0 + 24], top: [0, 46, P0.z0 + 31], tail: [0, 20, T.z1 + 0.6] };
export const HEADS = [[0, 21.6, P0.z0 + 14.2], [-7.4, 17.6, P0.z0 + 14.2], [7.4, 17.6, P0.z0 + 14.2]];          // (its three great lamps)
export const CHIMNEYS = ENGINES.flatMap(c => [[-4.6, 37, c.z0 + 4.2], [4.6, 37, c.z0 + 4.2]]);

// ---- the street: every house of it, worked out once for the drawing and for what can be flown into. [side, from z, to z, its foot, its eaves, its ridge, what roof, number, from x, to x (outward)]
const roll = n => { let k = n; return () => { k = (k * 16807 + 11) % 2147483647; return k / 2147483647; }; };
export const HOUSES = (() => {
  const L = [], r = roll(4711); let id = 1;
  for (const c of GUNCARS) for (const s of [1, -1]) {
    let z = c.z0 + 0.5; const cuts = [], n = 5, w = (c.z1 - c.z0 - 1) / n; for (let i = 0; i < n; i++) cuts.push(w * (0.82 + 0.36 * r())); const k = (c.z1 - c.z0 - 1) / cuts.reduce((a, b) => a + b, 0);
    cuts.forEach((q, i) => { const l = q * k, last = c === GUNCARS[4], clock = i === (last ? 0 : 2), low = last && i > 1, h = low ? 7.4 + 1.6 * r() : clock ? 18.4 : 11.4 + 5.4 * r(), eaves = DECK + h, ridge = eaves + (clock ? 6.4 : low ? 2 : 2.6 + 2.6 * r()); L.push({ s, z0: z, z1: z + l, y0: DECK, y1: eaves, top: ridge, low, roof: clock ? 'tower' : low ? 'mansard' : ['gable', 'cross', 'mansard', 'gable', 'mansard'][(r() * 5) | 0], id: id++, x0: 7.2 + 0.5 * r(), x1: 14.2 + 0.7 * r(), clock, r: r() }); z += l; });
  }
  return L;
})();
// the other blocks: [x, y, z, w, h, l]
export const BLOCKS = [
  [0, 0, P0.z0 + 7, 24, 19, 14], [0, DECK, P0.mid + 5, 27, 15.6, 30], [0, DECK, P0.z0 + 31, 14, 36, 13],
  [0, DECK, G.mid, 28.4, 15.4, 40.6], [0, 21, G.mid, 20, 4.6, 36], [0, 25, G.z1 - 4.2, 8, 14.8, 7],
  [0, DECK, H.mid, 28.6, 13, 40.6], [0, 19, H.mid, 25, 9.5, 24], [0, 19, H.z0 + 6, 15, 6.6, 11], [0, 19, H.z1 - 6, 15, 6.6, 11],
  [0, DECK, T.mid - 2, 28.4, 16, 36], [0, 22, T.mid - 5, 21, 4.2, 28], [0, DECK, T.z1 - 5, 20, 17, 10],
];
// Is a point (its own units, as on a straight line) inside it, or within `pad` of it? (The gun is asked for by itself: it moves.)
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x); if (ax > WIDE + 0.4 + pad || y < -0.5 || y > 47 + pad || Math.abs(z) > HALF + 0.6 + pad) return false; if (y < DECK + pad) return true;
  for (const b of BLOCKS) if (y < b[1] + b[4] + pad && y > b[1] - pad && Math.abs(x - b[0]) < b[3] / 2 + pad && Math.abs(z - b[2]) < b[5] / 2 + pad) return true;
  for (const c of ENGINES) if (Math.abs(z - c.mid) < 11 + pad) { if (Math.hypot(x, y - 14) < 8.6 + pad) return true; if (y < 37.5 + pad && Math.abs(ax - 4.6) < 1.9 + pad && Math.abs(z - c.z0 - 4.2) < 1.9 + pad) return true; }
  if (z > GUNCARS[0].z0 - pad && z < GUNCARS[4].z1 + pad) { for (const h of HOUSES) if (x * h.s > h.x0 - pad && x * h.s < h.x1 + pad && z > h.z0 - pad && z < h.z1 + pad && y < h.top + pad) return true; if (Math.abs(z - GUN[2]) < 6 + pad && ax > 5.8 - pad && ax < 8.4 + pad && y < GUN[1] + 5 + pad) return true; }
  return false;
}
// and the gun: a point in its own frame (from the pivot, its mouth toward -z)
export const gunSolid = (x, y, z, pad = 0) => z > -MUZZLE - pad && z < REAR + pad && Math.hypot(x, y) < thick(z) + pad;

// ---------------------------------------------------------------- the builder's few words of its own
function tools(B) {
  const on = (glow = 0, tag = 0) => { B.now = [tag, glow]; }, n3 = (P) => { const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(k => k / l); };
  // four corners anticlockwise from outside (from its left foot), and what its colour says in each: across, up, which house
  const told = (P, glow, uv, id, tag = 0) => { const N = n3(P), was = B.now, c = uv.map(([u, v]) => [u, v, id]); B.now = [tag, glow]; for (const i of [0, 1, 2, 0, 2, 3]) B._v(P[i], N, c[i], 1); B.now = was; };
  const many = (l, d) => Math.max(1, Math.round(l * SCALE / d));
  // a wall with windows: how many across and how many floors is said in tenths of 255, so that a corner is always the edge of a window's own field
  const wall = (P, id, across = 4.6, floors = 6.6, tag = 0) => { const w = Math.hypot(P[1][0] - P[0][0], P[1][2] - P[0][2]), h = P[2][1] - P[1][1], n = Math.min(25, many(w, across)) * 10 / 255, m = Math.min(25, many(h, floors)) * 10 / 255; told(P, WALL, [[0, 0], [n, 0], [n, m], [0, m]], (id % 250 + 1) / 255, tag); };
  // the four walls of a block: which of them have windows (right, left, front, back)
  const block = (x0, x1, y0, y1, z0, z1, id, sides = 'rlfb', o = {}) => {
    if (sides.includes('r')) wall([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], id, o.across, o.floors, o.tag); if (sides.includes('l')) wall([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], id, o.across, o.floors, o.tag);
    if (sides.includes('f')) wall([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], id, o.across, o.floors, o.tag); if (sides.includes('b')) wall([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], id, o.across, o.floors, o.tag);
  };
  const clock = (x, y, z, r, way) => {          // way: '+x', '-x', '-z', '+z'. A rim of brass, the face in it
    const N = 20, at = way === '+x' ? (a, b, o) => [x + o, y + b, z - a] : way === '-x' ? (a, b, o) => [x - o, y + b, z + a] : way === '-z' ? (a, b, o) => [x - a, y + b, z - o] : (a, b, o) => [x + a, y + b, z + o];
    const q = r * 1.0; told([at(-q, -q, 0.32), at(q, -q, 0.32), at(q, q, 0.32), at(-q, q, 0.32)], CLOCK, [[0, 0], [1, 0], [1, 1], [0, 1]], 1);
    on(); for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, p = (t, k, o) => at(Math.cos(t) * k, Math.sin(t) * k, o); B.face([p(a, r * 0.98, 0.55), p(a, r * 1.16, 0.55), p(b, r * 1.16, 0.55), p(b, r * 0.98, 0.55)], BRASS, 1.1); B.face([p(a, r * 1.16, 0), p(b, r * 1.16, 0), p(b, r * 1.16, 0.55), p(a, r * 1.16, 0.55)], BRASS, 0.7); }
  };
  const roofs = P => { on(ROOF); B.face(P, SLATE, 1); on(); };
  const chimney = (x, y, z, r, h, far) => { on(); B.tube([x, y, z], [x, y + h, z], r, r * 0.86, BLACK, far ? 5 : 8); B.tube([x, y + h - 0.7, z], [x, y + h + 0.35, z], r * 1.22, r * 1.28, IRON, far ? 5 : 8, 1, COAL); };
  return { on, told, wall, block, clock, roofs, chimney, many };
}
// a house of the street: walls, its roof of whatever sort, a cornice, chimneys, dormers; the tall one in the middle carries the clock
function house(B, K, h, far) {
  const { on, block, roofs, chimney, clock } = K, x0 = h.s > 0 ? h.x0 : -h.x1, x1 = h.s > 0 ? h.x1 : -h.x0, { z0, z1, y0, y1, top, id } = h, r = roll(id * 7919 + 13), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  block(x0, x1, y0, y1, z0, z1, id); on(); if (!far) { B.box(mx, y1 - 0.1, mz, x1 - x0 + 0.7, 0.5, z1 - z0 + 0.1, IRON, 0.1); B.box(mx, y0 + 2.9, mz, x1 - x0 + 0.5, 0.25, z1 - z0, IRON); }
  const y = y1 + (far ? 0 : 0.4);
  if (h.clock) {
    // a tower's cap, steep, with a lantern on it; the clock under the eaves on the outside, and one to the street
    const c = (top - y) * 0.55, a = 0.32; const lo = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], hi = lo.map(([x, , z]) => [mix(x, mx, 1 - a), y + c, mix(z, mz, 1 - a)]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; roofs([lo[j], lo[i], hi[i], hi[j]]); } on();
    B.box(mx, y + c, mz, (x1 - x0) * a, (top - y - c) * 0.6, (z1 - z0) * a, IRON); { const q = 0.6; on(1.6); B.box(mx, y + c + 0.25, mz, (x1 - x0) * a + 0.1, (top - y - c) * 0.35, (z1 - z0) * a + 0.1, WARM, 0.02); on(); void q; } B.tube([mx, y + c + (top - y - c) * 0.6, mz], [mx, top + 3, mz], (x1 - x0) * a * 0.62, 0.05, BLACK, 4);
    clock(h.s > 0 ? x1 : x0, y1 - 3.6, mz, 2.75, h.s > 0 ? '+x' : '-x'); return;
  }
  if (h.roof === 'gable') { roofs([[x1, y, z1], [x1, y, z0], [mx, top, z0], [mx, top, z1]]); roofs([[x0, y, z0], [x0, y, z1], [mx, top, z1], [mx, top, z0]]); on(); B.face([[x1, y, z0], [x0, y, z0], [mx, top, z0]], IRON, 0.8); B.face([[x0, y, z1], [x1, y, z1], [mx, top, z1]], IRON, 0.8); }
  else if (h.roof === 'cross') { roofs([[x1, y, z0], [x0, y, z0], [x0, top, mz], [x1, top, mz]]); roofs([[x0, y, z1], [x1, y, z1], [x1, top, mz], [x0, top, mz]]); on(); B.face([[x1, y, z1], [x1, y, z0], [x1, top, mz]], IRON, 0.9); B.face([[x0, y, z0], [x0, y, z1], [x0, top, mz]], IRON, 0.9); if (!far) { on(1.5); const X = h.s > 0 ? x1 + 0.1 : x0 - 0.1, e = 0.7, q = y + 0.6; B.face(h.s > 0 ? [[X, q, mz + e], [X, q, mz - e], [X, q + 1.7, mz - e * 0.6], [X, q + 1.7, mz + e * 0.6]] : [[X, q, mz - e], [X, q, mz + e], [X, q + 1.7, mz + e * 0.6], [X, q + 1.7, mz - e * 0.6]], WARM); on(); } }
  else { const a = 1.7, t = mix(y, top, 0.8), lo = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], hi = [[x0 + a, t, z0 + 0.3], [x1 - a, t, z0 + 0.3], [x1 - a, t, z1 - 0.3], [x0 + a, t, z1 - 0.3]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; roofs([lo[j], lo[i], hi[i], hi[j]]); } roofs([hi[3], hi[2], hi[1], hi[0]]); on(); if (!far) for (const q of [0.28, 0.72]) { const z = mix(z0, z1, q), X = h.s > 0 ? x1 - 0.9 : x0 + 0.9; B.box(X, y + 0.2, z, 1.7, 1.9, 1.5, BLACK, 0, IRON); on(1.7); const f = X + h.s * 0.88; B.face(h.s > 0 ? [[f, y + 0.6, z + 0.45], [f, y + 0.6, z - 0.45], [f, y + 1.7, z - 0.45], [f, y + 1.7, z + 0.45]] : [[f, y + 0.6, z - 0.45], [f, y + 0.6, z + 0.45], [f, y + 1.7, z + 0.45], [f, y + 1.7, z - 0.45]], WARM); on(); } }
  if (h.low) return; const n = far ? 1 : 1 + ((r() * 2) | 0); for (let i = 0; i < n; i++) chimney(h.s * (12.6 + 0.5 * r()), y, mix(z0, z1, n > 1 ? 0.2 + 0.6 * i : 0.25 + 0.5 * r()), 0.55 + 0.25 * r(), 4.5 + 5 * r(), far);
  if (!far && h.r > 0.45) { const X = h.s * (h.x1 + 0.45), q0 = mix(z0, z1, 0.3), q1 = mix(z0, z1, 0.7), a = y0 + 3.1, b = y1 - 2.2; if (b - a > 4) { block(Math.min(X, h.s * h.x1), Math.max(X, h.s * h.x1), a, b, q0, q1, id + 91, h.s > 0 ? 'r' : 'l', { across: 3.4 }); on(); B.box(h.s * (h.x1 + 0.22), b, (q0 + q1) / 2, 0.9, 0.35, q1 - q0 + 0.4, IRON); B.box(h.s * (h.x1 + 0.22), a - 0.4, (q0 + q1) / 2, 0.8, 0.4, q1 - q0 + 0.2, IRON); } }          // (a bay that stands out over the edge)
}

// ---------------------------------------------------------------- the whole of it but what turns, opens or comes off. far: what is left of it from three kilometres away
export function* keeperSteps(far = false) {
  const B = new SandBuild(), K = tools(B), { on, block, roofs, chimney, clock, told, many } = K; B.dirt = 0; on(); const r = roll(99);
  const quad = (x, y, z, w, h, s, col, glow = 0, tag = 0) => { on(glow, tag); const X = x + s * 0.08; B.face(s > 0 ? [[X, y, z + w / 2], [X, y, z - w / 2], [X, y + h, z - w / 2], [X, y + h, z + w / 2]] : [[X, y, z - w / 2], [X, y, z + w / 2], [X, y + h, z + w / 2], [X, y + h, z - w / 2]], col); on(); };
  // under every carriage: a girder as deep as a house, its ribs, a running board with a row of lamps, and wheels four times as high as a man
  for (const c of CARS) {
    const E = c.kind === 'E', z0 = c.z0 + (c.i ? 0 : 9), z1 = c.z1, m = (z0 + z1) / 2, l = z1 - z0; on(); B.box(0, 3.5, m, 28.6, 2.9, l, BLACK, 0, IRON, true); B.box(0, 1.0, m, 17, 2.6, l - 3, COAL);
    if (!far) { for (const s of [1, -1]) { B.box(s * 14.5, 3.2, m, 0.6, 0.5, l, IRON); B.box(s * 14.6, 6.0, m, 0.9, 0.45, l, IRON); const n = Math.round(l / 3.2); for (let i = 0; i <= n; i++) B.box(s * 14.5, 3.6, z0 + 0.3 + (l - 0.6) * i / n, 0.5, 2.5, 0.35, IRON); } }
    else for (const s of [1, -1]) quad(s * 14.4, 5.2, m, l - 2, 0.5, s, WARM, 0.45);
    if (!E) for (const s of [1, -1]) { const n = Math.floor((l - 2) / 4.3); for (let i = 0; i < n; i++) { const z = m + (i - (n - 1) / 2) * 4.3; if (far && i % 2) continue; const R = far ? 2.4 : 1.95, N = far ? 6 : 10; B.tube([s * 12.6, 1.95, z], [s * 13.8, 1.95, z], R, R, IRON, N, 1, BLACK); if (!far) { B.tube([s * 13.8, 1.95, z], [s * 14.05, 1.95, z], R * 0.52, R * 0.4, STEEL, 6, 1, IRON); if (i < n - 1 && i % 2 === 0) { B.box(s * 14.0, 1.6, z + 2.15, 0.35, 0.8, 5.0, RUST); B.box(s * 14.0, 2.2, z + 2.15, 0.3, 1.2, 1.4, IRON); } } } }
    if (c.i < CARS.length - 1 && !far) { const g = c.z1 + GAP / 2; for (const s of [1, -1]) B.tube([s * 9, 4.6, g - 1.2], [s * 9, 4.6, g + 1.2], 0.9, 0.9, STEEL, 7); }
    yield;
  }
  // ---- the bow: a plough as high as a ship's stem, two blades that throw to both sides, worn bright along the edge; over it three lamps, and the house of the one who drives it, like the front of a station
  {
    const c = CARS[0], z = c.z0, top = 18.5, n = far ? 3 : 7, prof = [[0, 13.8], [0.10, 14.2], [0.28, 13.4], [0.5, 11.6], [0.74, 10.2], [1, 11.2]];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let k = 0; k < prof.length - 1; k++) {          // (each blade is hollow: at its foot it runs far out, half way up it is drawn back, at the top it throws over)
      const f = (u, [v, w]) => { const back = 13.6 * u ** 0.86 + (1 - Math.abs(v * 2 - 1.15)) * 2.6 * (0.35 + u); return [s * (0.25 + (w + 0.9) * u), 0.35 + v * top + 2.2 * v * u, z + back]; }, a = i / n, b = (i + 1) / n, P = [f(a, prof[k]), f(a, prof[k + 1]), f(b, prof[k + 1]), f(b, prof[k])]; on(); B.face(s > 0 ? P : P.reverse(), k === 0 ? STEEL : k === 4 ? OX : i % 2 ? BLACK : IRON, k === 0 ? 1.3 : 0.9 + 0.1 * (i % 2));
    }
    on(); if (!far) for (const s of [1, -1]) for (let i = 1; i < 5; i++) { const u = i / 5, x = s * (0.25 + 12.4 * u), q = z + 13.6 * u ** 0.86; B.tube([x, 18.6 + 2.2 * u, q + 1.2], [x * 0.85, 9, z + 15], 0.4, 0.4, IRON, 5); } B.tube([0, 0.4, z - 0.5], [0, 20.6, z + 1.2], 0.55, 0.4, STEEL, 6); B.box(0, 0.4, z + 13, 25, 18.5, 3, BLACK, 0.2);
    // its lamps in brass drums
    for (const [x, y, q] of HEADS) { const R = x ? 2.0 : 2.5; on(); B.tube([x, y, q + 2.2], [x, y, q], R, R * 1.12, BRASS, far ? 8 : 16); on(7); B.tube([x, y, q - 0.02], [x, y, q - 0.1], R * 0.98, R * 0.9, WHITE, far ? 8 : 16, 1, WHITE); on(); if (!far) for (const k of [-0.33, 0.33]) B.box(x + R * k, y - R * 0.93, q - 0.24, 0.12, R * 1.86, 0.12, BLACK); }
    const z1 = c.z1 - 0.6, h0 = z + 15.6; block(-13.4, 13.4, DECK, 21.6, h0, z1, 201, 'rlfb', { across: 4.2 }); on();
    // the canopies along both sides: iron leaves on brackets, glass between them, lit from under
    for (const s of [1, -1]) { const a = 13.4 * s, b = 15.0 * s; on(1.1); B.face(s > 0 ? [[a, 13.4, z1], [b, 12.8, z1], [b, 12.8, h0], [a, 13.4, h0]] : [[a, 13.4, h0], [b, 12.8, h0], [b, 12.8, z1], [a, 13.4, z1]], WARM, 0.8); roofs(s > 0 ? [[b, 13.0, z1], [b, 13.0, h0], [a, 14.2, h0], [a, 14.2, z1]] : [[b, 13.0, h0], [b, 13.0, z1], [a, 14.2, z1], [a, 14.2, h0]]); }
    { const y = 21.6, t = 25.6, a = 3; const lo = [[-13.8, y, h0 - 0.3], [13.8, y, h0 - 0.3], [13.8, y, z1], [-13.8, y, z1]], hi = lo.map(([x, , q]) => [x - Math.sign(x) * a, t, q + (q < c.mid ? a * 0.6 : -a * 0.6)]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; roofs([lo[j], lo[i], hi[i], hi[j]]); } roofs([hi[3], hi[2], hi[1], hi[0]]); on(); if (!far) { B.box(0, 21.2, (h0 + z1) / 2, 28, 0.6, z1 - h0 + 0.6, IRON); for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const q = h0 + 3 + i * 4.6; B.box(s * 12.2, 22, q, 1.8, 2.4, 1.7, BLACK, 0, IRON); quad(s * 13.1, 22.5, q, 1.0, 1.4, s, WARM, 1.6); } } }
    // the clock tower: a clock to each side, the bell cage over it, a cap like a helmet; the horns stand before it
    const tz = z + 31; block(-5.6, 5.6, 21, 40, tz - 5.6, tz + 5.6, 202, 'rlfb', { across: 4.4 }); on(); for (const y of [27, 40]) B.box(0, y, tz, 12.4, 0.7, 12.4, IRON); for (const w of ['+x', '-x', '-z', '+z']) clock(w === '+x' ? 5.6 : w === '-x' ? -5.6 : 0, 34, w === '-z' ? tz - 5.6 : w === '+z' ? tz + 5.6 : tz, 4.6, w);
    for (const x of [-4.8, 4.8]) for (const q of [-4.8, 4.8]) B.box(x, 40.6, tz + q, 0.8, 1.6, 0.8, IRON); on(2); B.box(0, 40.8, tz, 6.4, 1.2, 6.4, WARM); on(); { const y = 42; const lo = [[-6, y, tz - 6], [6, y, tz - 6], [6, y, tz + 6], [-6, y, tz + 6]], hi = lo.map(([x, , q]) => [x * 0.25, 44, tz + (q - tz) * 0.25]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; roofs([lo[j], lo[i], hi[i], hi[j]]); } } on();
    for (let i = -2; i <= 2; i++) { const x = i * 2.3, y = 26.2 + (2 - Math.abs(i)) * 0.9; B.tube([x, y, h0 + 7], [x, y + 0.4, h0 + 0.4], 0.35, 0.5, BRASS, 6); B.tube([x, y + 0.4, h0 + 0.4], [x, y + 0.5, h0 - 1.6], 0.5, 1.3, BRASS, far ? 6 : 10, 1, COAL); }
    for (const s of [1, -1]) { chimney(s * 10.5, 24, z1 - 4, 1.1, 11, far); chimney(s * 10.5, 24, z1 - 8.4, 0.8, 8, far); }
  }
  yield;
  // ---- the engines: a boiler as thick as a gasworks, brass bands, its two chimneys, a grate that glows below, the frames its great wheels turn in. (Its iron wings, the wheels and the rods are pieces of their own.)
  for (const c of ENGINES) {
    const tag = PARTS.find(p => p.kind === 'engine' && Math.abs(p.at[2] - c.mid) < 1).tag, R = 6.6, y = 14.2; on(TURNED, tag); B.tube([0, y, c.z0 + 0.6], [0, y, c.z1 - 0.6], R, R, IRON, far ? 9 : 22, 3, BLACK); if (far) { for (const s of [1, -1]) quad(s * 6.4, 10, c.mid, 14, 1.2, s, EMBER, 1.6, tag); }
    if (!far) { for (let i = 0; i < 5; i++) { const q = c.z0 + 2 + i * 4.5; B.tube([0, y, q], [0, y, q + 0.6], R + 0.16, R + 0.16, BRASS, 22); }
      // what the wings hide: rows of tubes, red-hot
      on(2.6, tag); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.16 + 0.085 * i), x = Math.cos(a) * (R + 0.35), q = y + Math.sin(a) * (R + 0.35); B.tube([x, q, c.z0 + 2.4], [x, q, c.z1 - 2.4], 0.34, 0.34, EMBER, 4); } on(0, tag);
      for (const s of [1, -1]) { for (let i = 0; i < 3; i++) quad(s * 12.2, 7.2, c.z0 + 4.4 + i * 6.6, 4.4, 2.2, s, EMBER, 1.5, tag); on(0, tag); B.box(s * 11, DECK, c.mid, 2.2, 3.8, 20, BLACK, 0.2, IRON); B.tube([s * 9.6, 11.2, c.z0 + 1.4], [s * 9.6, 11.2, c.z1 - 1.4], 1.5, 1.5, BLACK, 9, 3); B.tube([s * 11.8, 4.6, c.z0 + 1], [s * 11.8, 4.6, c.z0 + 6], 2.1, 2.1, IRON, 10, 3, BRASS); B.box(s * 13.6, 10.4, c.mid, 2.4, 0.3, 21, IRON); for (let i = 0; i < 6; i++) B.box(s * 14.6, 10.7, c.z0 + 1 + i * 4, 0.15, 1.1, 0.15, IRON); B.box(s * 14.6, 11.7, c.mid, 0.12, 0.12, 20.4, IRON); } }
    on(0, tag); for (const s of [1, -1]) { const x = s * 4.6, q = c.z0 + 4.2; B.tube([x, y + 3, q], [x, 35, q], 1.75, 1.35, BLACK, far ? 6 : 12); B.tube([x, 34.6, q], [x, 37, q], 1.5, 2.2, IRON, far ? 6 : 12, 1, COAL); if (!far) for (const k of [24, 29]) B.tube([x, k, q], [x, k + 0.5, q], 1.75, 1.72, BRASS, 12); } B.tube([0, y + 5, c.z1 - 5], [0, y + 9.4, c.z1 - 5], 1.9, 1.3, BRASS, far ? 6 : 12, 1); on(); yield;
  }
  // ---- the guard: two storeys of armour with slits, gun decks on its roof, a tower with a range-finder
  for (const [c, id] of [[CARS[2], 210], [CARS[12], 230]]) {
    const tail = c.kind === 'tail', z0 = c.z0 + 0.5, z1 = c.z1 - (tail ? 7 : 0.5), m = (z0 + z1) / 2, l = z1 - z0; block(-14.2, 14.2, DECK, 21.6, z0, z1, id, 'rlfb', { across: 5.4, floors: 9 }); on(); if (!far) for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const q = z0 + 3 + i * (l - 6) / 6; B.box(s * 14.4, DECK, q, 1.0, 15.4, 0.7, IRON, [0.3, 0, 0]); } B.box(0, 21.4, m, 29.6, 0.7, l + 0.4, IRON);
    block(-10, 10, 22, 26, z0 + 2, z1 - 2, id + 1, 'rlfb', { across: 6, floors: 8 }); roofs([[-10.4, 26, z1 - 1.8], [10.4, 26, z1 - 1.8], [10.4, 26, z0 + 1.8], [-10.4, 26, z0 + 1.8]]); on(); for (const s of [1, -1]) { roofs(s > 0 ? [[14.4, 22.1, z1], [14.4, 22.1, z0], [10, 22.9, z0], [10, 22.9, z1]] : [[-14.4, 22.1, z0], [-14.4, 22.1, z1], [-10, 22.9, z1], [-10, 22.9, z0]]); on(); clock(s * 14.2, 16.4, m, 3.0, s > 0 ? '+x' : '-x'); if (!far) { for (let i = 0; i <= 12; i++) B.box(s * 14.3, 22.1, z0 + l * i / 12, 0.16, 1.2, 0.16, IRON); B.box(s * 14.3, 23.2, m, 0.14, 0.14, l, IRON); for (let i = 0; i < 4; i++) { const q = z0 + 5.6 + i * (l - 11.2) / 3; B.box(s * 14.8, 9.2, q, 1.6, 2.6, 3.0, BLACK, [0.5, 0.3, 0.3], IRON); B.tube([s * 15.0, 10.6, q], [s * 17.4, 11.0, q], 0.42, 0.34, STEEL, 6, 1, COAL); } } }
    for (const p of PARTS) if (p.kind === 'turret' && carOf(p.at[2]) === c.i) { B.tube([p.at[0], 25.6, p.at[2]], [p.at[0], p.at[1] - 0.6, p.at[2]], 3.8, 3.5, IRON, far ? 6 : 14, 1); } for (const p of PARTS) if (p.kind === 'launcher' && carOf(p.at[2]) === c.i) { on(0, p.tag); B.box(0, 25.8, p.at[2], 8, 2.4, 7.6, BLACK, 0.4, IRON); for (let i = -1; i <= 1; i++) for (const k of [-1.9, 0, 1.9]) B.tube([i * 2.4, 27.6, p.at[2] + k], [i * 2.4, 29.4, p.at[2] + k - 0.6], 0.72, 0.72, k ? IRON : OX, far ? 4 : 7, 1, COAL); on(); }
    if (!tail) { const q = c.z1 - 4.2; block(-3.8, 3.8, 25, 38.6, q - 3.4, q + 3.4, id + 2, 'rlfb', { across: 4 }); on(); B.box(0, 38.4, q, 8.6, 0.6, 7.8, IRON); } else {
      // the last of it: round as a lighthouse, a clock to the rear, two red lamps
      const N = far ? 6 : 14, q = z1, R = 10.4; for (let i = 0; i < N; i++) { const a = Math.PI * i / N, b = Math.PI * (i + 1) / N, p = (t, y) => [Math.cos(t) * R, y, q + Math.sin(t) * 6.6]; K.wall([p(b, DECK), p(a, DECK), p(a, 23), p(b, 23)], id + 3, 4, 6.6); roofs([p(b, 23), p(a, 23), [0, 28.4, q], [0, 28.4, q]].slice(0, 3)); on(); } clock(0, 17, q + 6.7, 3.6, '+z'); on(5); for (const s of [1, -1]) B.tube([s * 7, 10, q + 5.0], [s * 7, 10, q + 5.6], 1.2, 1.1, RED, 9, 1, RED); on(); for (const s of [1, -1]) chimney(s * 8.4, 26, z1 - 5, 0.9, 9, far);
    }
    yield;
  }
  // ---- the hall: a train shed on a train. A vault of glass, lit from inside, between two blocks with a gun on each
  {
    const c = CARS[10], z0 = c.z0 + 0.5, z1 = c.z1 - 0.5, a = c.z0 + 12, b = c.z1 - 12; block(-14.3, 14.3, DECK, 19.2, z0, z1, 220, 'rlfb', { across: 4.4 }); on(); B.box(0, 19, c.mid, 29.4, 0.7, 40.8, IRON); for (const [q0, q1, id] of [[z0, a, 221], [b, z1, 222]]) { block(-7.5, 7.5, 19.6, 26, q0, q1, id); roofs([[-7.8, 26, q1], [7.8, 26, q1], [7.8, 26, q0], [-7.8, 26, q0]]); on(); B.box(0, 25.8, (q0 + q1) / 2, 15.8, 0.5, q1 - q0 + 0.2, IRON); const p = (q0 + q1) / 2; B.tube([0, 26, p], [0, 27.9, p], 3.8, 3.5, IRON, far ? 6 : 14, 1); for (const s of [1, -1]) { roofs(s > 0 ? [[14.5, 19.7, q1], [14.5, 19.7, q0], [7.5, 21.4, q0], [7.5, 21.4, q1]] : [[-14.5, 19.7, q0], [-14.5, 19.7, q1], [-7.5, 21.4, q1], [-7.5, 21.4, q0]]); chimney(s * 10.6, 20, p, 0.9, 12, far); } }
    const N = far ? 6 : 14, R = 12.6, p = (t, z) => [Math.cos(t) * R, 19.6 + Math.sin(t) * R * 0.74, z], n = many(b - a, 5) * 10 / 255; for (let i = 0; i < N; i++) { const t0 = Math.PI * i / N, t1 = Math.PI * (i + 1) / N; told([p(t0, b), p(t0, a), p(t1, a), p(t1, b)], GLASS, [[0, i / N], [n, i / N], [n, (i + 1) / N], [0, (i + 1) / N]], 1); }
    for (const [z, w] of [[a, -1], [b, 1]]) { const f = [[R, 19.6, z], ...Array.from({ length: 9 }, (_, i) => p(Math.PI * i / 8, z)), [-R, 19.6, z]]; for (let i = 1; i < f.length - 1; i++) { const Q = [[0, 19.6, z], f[i], f[i + 1]]; on(1.3); B.face(w > 0 ? Q : Q.reverse(), WARM, 0.8); } on(); }
    if (!far) { for (let i = 0; i <= 5; i++) { const z = mix(a, b, i / 5); for (let k = 0; k < 10; k++) { const t0 = Math.PI * k / 10, t1 = Math.PI * (k + 1) / 10, u = p(t0, z), v = p(t1, z); B.tube([u[0] * 1.02, u[1] + 0.1, z], [v[0] * 1.02, v[1] + 0.1, z], 0.34, 0.34, IRON, 4); } } B.tube([0, 29.2, a], [0, 29.2, b], 0.7, 0.7, IRON, 6); }
    for (const s of [1, -1]) clock(s * 14.3, 14.4, c.mid, 3.1, s > 0 ? '+x' : '-x');
  }
  yield;
  // ---- the street, five carriages long: the houses stand to both sides, and between them, over the roofs, the gun lies on its cradles
  for (const h of HOUSES) { house(B, K, h, far); if (h.id % 6 === 0) yield; }
  for (const c of GUNCARS) {
    on(); B.box(0, DECK, c.mid, 14, 0.4, c.z1 - c.z0 - 0.4, COAL); if (!far) for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { const q = c.z0 + 4 + i * 8.4; on(3.2); B.box(s * 6.2, 11.6, q, 0.5, 0.6, 0.5, WARM); on(); B.box(s * 6.2, DECK, q, 0.16, 5.4, 0.16, IRON); } }
    if (c !== GUNCARS[4]) { const y = GUN[1] - thick(c.mid - GUN[2]) - 0.3; for (const q of [-9, 9]) { if (c === GUNCARS[0] && q < 0) continue; const z = c.mid + q; for (const s of [1, -1]) B.tube([s * 6.2, DECK, z], [s * 2.6, y, z], 0.8, 0.7, IRON, far ? 4 : 6); B.box(0, y - 1.2, z, 8.4, 1.4, 2.2, IRON); if (!far) { B.tube([-5.4, 13.6, z], [5.4, 13.6, z], 0.4, 0.4, IRON, 5); B.tube([-6, 8, z], [4.4, 18, z], 0.3, 0.3, RUST, 4); B.tube([6, 8, z], [-4.4, 18, z], 0.3, 0.3, RUST, 4); } } }
  }
  // the two cheeks the gun turns on, as high as a church, and the quadrant it is raised by
  { const [, y, z] = GUN; for (const s of [1, -1]) { const x = s * 7.1, P = [[-9, DECK], [9, DECK], [4.2, y + 3.4], [1.6, y + 5], [-1.6, y + 5], [-4.2, y + 3.4]], f = P.map(([a, b]) => [x + 0.95, b, z - a]), g = P.map(([a, b]) => [x - 0.95, b, z - a]); on(); B.face(f, BLACK, 1); B.face(g.slice().reverse(), BLACK, 0.8); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; B.face([[x + 0.95, a[1], z - a[0]], [x - 0.95, a[1], z - a[0]], [x - 0.95, b[1], z - b[0]], [x + 0.95, b[1], z - b[0]]].reverse(), IRON, 0.9); } { const a = P.at(-1), b = P[0]; B.face([[x + 0.95, b[1], z - b[0]], [x + 0.95, a[1], z - a[0]], [x - 0.95, a[1], z - a[0]], [x - 0.95, b[1], z - b[0]]].reverse(), IRON, 0.9); } B.tube([s * 6.2, y, z], [s * 9.4, y, z], 2.6, 2.3, BRASS, far ? 8 : 18, 3, IRON); if (!far) for (let i = 0; i < 5; i++) { const a = -0.4 + i * 0.2; B.box(x + s * 1.02, mix(DECK, y, 0.15 + i * 0.16), z + a, 0.2, 0.5, 11 - i * 1.8, IRON); } } }
  return yield* packedSteps(B);
}
export function buildKeeper(far = false) { const it = keeperSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
// (normals and colours as bytes, a slice at a time; and which carriage each corner rides on. one: all of it belongs to that)
function* packedSteps(B, one = -1, slice = 9000) {
  const n = B.pos.length / 3, P = new Float32Array(B.pos), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), T = new Float32Array(n * 2), A = new Uint8Array(n * 4); yield;
  for (let i = 0; i < n; i++) { if (i % slice === slice - 1) yield; for (let q = 0; q < 3; q++) { N[i * 4 + q] = Math.round(clamp(B.nor[i * 3 + q], -1, 1) * 127); C[i * 4 + q] = Math.round(clamp(B.col[i * 3 + q], 0, 1) * 255); } const t = B.tag[i]; if (Array.isArray(t)) { T[i * 2] = t[0]; T[i * 2 + 1] = t[1]; } else T[i * 2] = t; A[i * 4] = one >= 0 ? one : carOf(P[i * 3 + 2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aTag', new THREE.BufferAttribute(T, 2)); g.setAttribute('aCar', new THREE.BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 700); return g;
}
const packed = B => { const it = packedSteps(B, CARS.length); let r = it.next(); while (!r.done) r = it.next(); return r.value; };

// ---------------------------------------------------------------- what turns, opens or comes off
// 'gun' (its pivot at 0, its mouth toward -z), 'jaw' (half of the breech's jacket: its hinge along z at 0, the shell to +x over it), 'works' (what is in there: the line's own clock; its middle on the gun's axis), 'gear', 'balance' (its great wheel that
// swings), 'wing' (one iron wing over an engine's fire: its hinge along z at 0, lying over toward -x), 'drive' (a driving wheel, its axle along x), 'rod', 'house', 'barrels', 'arm' (a range-finder)
export function buildKeeperPiece(what) {
  const B = new SandBuild(), on = (glow = 0) => { B.now = [0, glow]; }; on(); B.now = [0, 0];
  const ring = (r0, r1, z0, z1, col, n, lit = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = (t, r, z) => [Math.cos(t) * r, Math.sin(t) * r, z]; B.face([p(a, r0, z1), p(a, r1, z1), p(b, r1, z1), p(b, r0, z1)], col, lit); B.face([p(b, r0, z0), p(b, r1, z0), p(a, r1, z0), p(a, r0, z0)], col, lit * 0.85); B.face([p(a, r1, z0), p(b, r1, z0), p(b, r1, z1), p(a, r1, z1)], col, lit); B.face([p(b, r0, z0), p(a, r0, z0), p(a, r0, z1), p(b, r0, z1)], col, lit * 0.6); } };
  if (what === 'gun') {
    const tag = CORE + 1; B.now = [tag, TURNED]; for (let i = 0; i < BORE.length - 1; i++) { const [a, ra] = BORE[i], [b, rb] = BORE[i + 1]; B.tube([0, 0, b], [0, 0, a], rb, ra, i % 2 ? BLACK : IRON, 24); } for (let z = -132; z < 0; z += 9.4) B.tube([0, 0, z + 1.1], [0, 0, z], thick(z) + 0.36, thick(z) + 0.36, z % 3 ? IRON : STEEL, 24);
    const f = (r, z) => i => { const a = i / 24 * 6.28319; return [Math.cos(a) * r, Math.sin(a) * r, z]; }; const m = f(3.5, -146), q = f(2.1, -146), d = f(2.0, -128); for (let i = 0; i < 24; i++) { B.face([m(i + 1), m(i), q(i), q(i + 1)], STEEL, 1.1); B.face([q(i + 1), q(i), d(i), d(i + 1)], COAL, 1); }
    // (a barrel as long as this one hangs: king-posts and cables hold it straight)
    for (const s of [1, -1]) { const pts = [[-10, 5.4], [-36, 10.5], [-64, 11.5], [-92, 9.6], [-134, 3.4]]; for (let i = 0; i < pts.length - 1; i++) B.tube([s * 1.7, pts[i][1], pts[i][0]], [s * 1.7, pts[i + 1][1], pts[i + 1][0]], 0.24, 0.24, STEEL, 4); for (const [z, y] of pts.slice(1, 4)) { B.tube([s * 1.7, thick(z) * 0.8, z], [s * 1.7, y, z], 0.4, 0.3, IRON, 5); if (s > 0) B.box(0, y - 0.3, z, 3.8, 0.5, 0.6, IRON); } }
    B.tube([-6.6, 0, 0], [6.6, 0, 0], 2.7, 2.7, BRASS, 16, 3); ring(3.4, 5.7, 3.2, 4.4, STEEL, 24); ring(2.2, 5.7, 20.6, 22.4, BLACK, 24); for (const [x, y] of [[0, -5.0]]) B.box(x, y - 0.9, 12.4, 3.2, 1.8, 17.2, BLACK); for (const s of [1, -1]) B.tube([s * 4.4, 7.0, 2], [s * 4.4, 7.0, -30], 1.1, 1.1, IRON, 10, 3, BRASS);
  } else if (what === 'jaw') {
    const n = 12, a0 = -1.35, a1 = Math.PI / 2, hx = 1.45, hy = -5.5, p = (a, r, z) => [Math.cos(a) * r - hx, Math.sin(a) * r - hy, z], z0 = WORKS[0], z1 = WORKS[1]; for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), b = mix(a0, a1, (i + 1) / n); B.face([p(a, 5.7, z1), p(a, 5.7, z0), p(b, 5.7, z0), p(b, 5.7, z1)], i % 3 === 1 ? IRON : BLACK, 1); B.face([p(b, 5.1, z1), p(b, 5.1, z0), p(a, 5.1, z0), p(a, 5.1, z1)], BRASS, 0.55); B.face([p(b, 5.1, z0), p(b, 5.7, z0), p(a, 5.7, z0), p(a, 5.1, z0)], STEEL); B.face([p(a, 5.1, z1), p(a, 5.7, z1), p(b, 5.7, z1), p(b, 5.1, z1)], STEEL); for (const z of [z0 + 2.4, (z0 + z1) / 2, z1 - 2.4]) B.face([p(a, 5.95, z + 0.6), p(a, 5.95, z - 0.6), p(b, 5.95, z - 0.6), p(b, 5.95, z + 0.6)], STEEL, 1.1); } B.face([p(a1, 5.1, z1), p(a1, 5.7, z1), p(a1, 5.7, z0), p(a1, 5.1, z0)].reverse(), STEEL);
  } else if (what === 'works') {
    // the line's own clock, its middle at 0: two plates of brass like the sides of a watch, pillars between them, white-gold light in the middle, and the column it is lifted by. Its wheels stand outside the plates and turn (`gear`)
    for (const s of [1, -1]) { const x = s * 1.7, P = [[-7.4, -3.4], [-5.6, -4.6], [5.8, -4.2], [7.6, -2.6], [7.6, 2.6], [5.4, 4.4], [-5.6, 4.8], [-7.4, 3.2]], Q = P.map(([z, y]) => [x, y, z]), n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], k = 0.74, F = [[x + 0.22, a[1], a[0]], [x + 0.22, b[1], b[0]], [x + 0.22, b[1] * k, b[0] * k], [x + 0.22, a[1] * k, a[0] * k]], E = F.map(([X, y, z]) => [X - 0.44, y, z]); B.face(F.slice().reverse(), BRASS, 1.25); B.face(E, BRASS, 1.0); B.face([[x + 0.22, a[1], a[0]], [x - 0.22, a[1], a[0]], [x - 0.22, b[1], b[0]], [x + 0.22, b[1], b[0]]], BRASS, 1.1); } void Q; for (const z of [-3.1, 4.7]) { B.box(x, -4.4, z, 0.4, 8.8, 0.7, BRASS); } }
    for (const [y, z] of [[-3.4, -6], [3.6, -6], [-3.2, 6.4], [3.2, 6.4], [-4.2, 0], [4.4, 0]]) B.tube([-2.1, y, z], [2.1, y, z], 0.42, 0.42, STEEL, 8, 3, BRASS); on(5.5); B.tube([-1.4, 0, -3.1], [1.4, 0, -3.1], 2.5, 2.5, [1, 0.66, 0.26], 16, 3, [1, 0.80, 0.48]); B.tube([-1.4, 0, 4.7], [1.4, 0, 4.7], 1.7, 1.7, [1, 0.66, 0.26], 14, 3, [1, 0.80, 0.48]); on(2.2); B.box(0, -4.0, 0.6, 1.6, 8.2, 1.0, [1, 0.55, 0.18]); on(); for (const z of [-3.1, 4.7]) B.tube([-3.6, 0, z], [3.6, 0, z], 0.5, 0.5, STEEL, 8, 3);
    B.box(0, -13.4, 0.6, 2.4, 9.4, 3.4, IRON); for (const s of [1, -1]) B.tube([s * 1.6, -13.4, 0.6], [s * 1.6, -4, 0.6], 0.35, 0.35, STEEL, 6);
  } else if (what === 'gear') {          // a wheel with teeth, five spokes, its axle along x: radius 4.3
    const n = 36; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 0.5) / n * 6.28319, p = (t, r, z) => [z, Math.sin(t) * r, -Math.cos(t) * r]; B.face([p(a, 3.75, 0.3), p(a, 4.3, 0.3), p(b, 4.3, 0.3), p(b, 3.75, 0.3)], BRASS, 1.3); B.face([p(b, 3.75, -0.3), p(b, 4.3, -0.3), p(a, 4.3, -0.3), p(a, 3.75, -0.3)], BRASS, 1.1); B.face([p(a, 4.3, -0.3), p(b, 4.3, -0.3), p(b, 4.3, 0.3), p(a, 4.3, 0.3)], STEEL, 1); } B.at(0, 0, 0, Math.PI / 2); ring(3.1, 3.8, -0.3, 0.3, BRASS, 24, 1.2); ring(0.9, 1.5, -0.4, 0.4, BRASS, 12, 1.2); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28319, c = Math.cos(a), s = Math.sin(a); B.tube([c * 1.5, s * 1.5, 0], [c * 3.3, s * 3.3, 0], 0.34, 0.24, BRASS, 4); } B.at();
  } else if (what === 'wing') {          // eighteen metres of iron, curved over the boiler, ribs outside, its inner side red with the fire it covers
    const n = 6, l = 9.4, R = 7.5, a0 = Math.PI / 2 - 0.02, a1 = 0.16, hx = Math.cos(a1) * R, hy = Math.sin(a1) * R, p = (a, r, z) => [Math.cos(a) * r - hx, Math.sin(a) * r - hy, z]; for (let i = 0; i < n; i++) { const a = mix(a1, a0, i / n), b = mix(a1, a0, (i + 1) / n); B.face([p(a, R + 0.3, l), p(a, R + 0.3, -l), p(b, R + 0.3, -l), p(b, R + 0.3, l)], i % 2 ? IRON : BLACK); B.face([p(b, R, l), p(b, R, -l), p(a, R, -l), p(a, R, l)], RUST, 0.8); for (const [z, w] of [[l, 1], [-l, -1]]) { const Q = [p(a, R, z), p(a, R + 0.3, z), p(b, R + 0.3, z), p(b, R, z)]; B.face(w > 0 ? Q : Q.reverse(), IRON); } for (let k = -2; k <= 2; k++) { const z = k * 4.2; B.face([p(a, R + 0.62, z + 0.3), p(a, R + 0.62, z - 0.3), p(b, R + 0.62, z - 0.3), p(b, R + 0.62, z + 0.3)], STEEL, 0.8); B.face([p(a, R + 0.3, z - 0.3), p(b, R + 0.3, z - 0.3), p(b, R + 0.62, z - 0.3), p(a, R + 0.62, z - 0.3)].reverse(), IRON, 0.7); B.face([p(a, R + 0.3, z + 0.3), p(b, R + 0.3, z + 0.3), p(b, R + 0.62, z + 0.3), p(a, R + 0.62, z + 0.3)], IRON, 0.7); } } { const e = [p(a0, R, l), p(a0, R + 0.3, l), p(a0, R + 0.3, -l), p(a0, R, -l)]; B.face(e, STEEL); }
  } else if (what === 'drive') {          // 21 m across, twelve spokes, a counterweight, a white rim
    const n = 20, R = 4.2, p = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; B.face([p(b, R, 0.5), p(a, R, 0.5), p(a, R - 0.55, 0.5), p(b, R - 0.55, 0.5)], CREAM, 0.9); B.face([p(a, R, 0.5), p(b, R, 0.5), p(b, R, -0.5), p(a, R, -0.5)].reverse(), STEEL, 0.8); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319, c = Math.cos(a), s = Math.sin(a), q = 0.24; B.face([[0.4, s * 0.8 - c * q, c * 0.8 + s * q], [0.4, s * 3.7 - c * q, c * 3.7 + s * q], [0.4, s * 3.7 + c * q, c * 3.7 - s * q], [0.4, s * 0.8 + c * q, c * 0.8 - s * q]].reverse(), OX, 1.1); } const w = []; for (let i = 0; i <= 6; i++) w.push(p(-0.9 + i * 0.3, 3.6, 0.46)); B.face([...w].reverse(), OX, 0.8); B.tube([0.2, 0, 0], [1.0, 0, 0], 0.95, 0.8, STEEL, 10, 1); B.tube([0.4, 2.0, 0], [1.3, 2.0, 0], 0.5, 0.5, STEEL, 8, 1); const back = []; for (let i = 0; i < 10; i++) back.push(p(i / 10 * 6.28319, 3.7, 0.1)); B.face(back.reverse(), COAL);
  } else if (what === 'rod') { B.box(0, -0.45, 0, 0.5, 0.9, 14.6, STEEL, 0, null, true); for (const z of [-6.6, 0, 6.6]) B.tube([-0.3, 0, z], [0.45, 0, z], 0.85, 0.8, STEEL, 10, 1, BRASS);
  } else if (what === 'arm') { B.box(0, -0.6, 0, 11.5, 1.4, 1.6, IRON, 0.1); for (const s of [1, -1]) { B.tube([s * 5.2, 0.1, 1.0], [s * 5.2, 0.1, -1.4], 1.0, 1.1, BLACK, 10); on(2.6); B.tube([s * 5.2, 0.1, -1.38], [s * 5.2, 0.1, -1.46], 0.95, 0.9, [1, 0.5, 0.2], 10, 1); on(); } B.tube([0, -2.6, 0], [0, -0.4, 0], 1.5, 1.2, IRON, 10); B.box(0, 0.8, 0.2, 3.4, 1.2, 2, BLACK, 0.2);
  } else if (what === 'house') {          // a gun house as large as a chapel: riveted drum, a sloped front, a lit slit, a hatch
    B.tube([0, -1.2, 0], [0, -0.4, 0], 3.7, 3.6, STEEL, 16); B.box(0, -0.4, 0.3, 6.2, 3.4, 7.0, BLACK, [0.9, 1.7, 0.5], IRON); for (const s of [1, -1]) { B.box(s * 2.9, 0.2, 0.4, 0.5, 2.0, 4.6, IRON, 0.1); } on(1.5); B.box(0, 2.05, -1.9, 2.8, 0.26, 0.5, WARM); on(); B.tube([1.2, 3, 1.4], [1.2, 3.6, 1.4], 0.7, 0.6, IRON, 8, 1);
  } else if (what === 'barrels') { for (const s of [1, -1]) { B.tube([s * 1.35, 0, 0], [s * 1.35, 0, -10.5], 0.5, 0.36, STEEL, 9); B.tube([s * 1.35, 0, -10.2], [s * 1.35, 0, -11.6], 0.62, 0.62, BLACK, 9, 1, COAL); B.tube([s * 1.35, 0, -2.4], [s * 1.35, 0, -4.4], 0.8, 0.66, IRON, 9); } B.tube([-2.4, 0, 0], [2.4, 0, 0], 1.1, 1.1, IRON, 9, 3); }
  return packed(B);
}
void HIGH; void RED; void GREEN;
