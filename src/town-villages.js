// The small places on the islands that have no harbour town: ten houses, their sheds, a jetty with a few boats, a lamp or two. One mesh each, in the
// towns' own material and shapes (town-near.js), made when somebody comes within SOON metres and drawn within SEEN.
// Where a village stands is found here from the island's own heights, so it follows the ground if that is ever changed: each house on the most level
// spot near the place written down, the jetty where the shore is nearest.
import * as THREE from 'three';
import { half, ways } from './short-numbers.js';
import { builder } from './base.js';
import { TOWNS, roadSegments, spotOf } from './town.js';
import { random } from './town-plan.js';
import { townShapes, oneHouse, shadowOf, tree, boat, cabin, track, wander, yardWall, HULLS } from './town-near.js';
import { inSteps, whole } from './in-steps.js';

export const VILLAGES = [
  { name: 'Cleft Landing', island: 'Cleftmoor', x: 50420, z: 49050, seed: 31, houses: 11 },
  { name: 'Kiln Strand', island: 'Kiln Head', x: 18250, z: 48590, seed: 47, houses: 7 },
  { name: 'Lantern Huts', island: 'Lantern Atoll', x: 21815, z: 31320, seed: 12, houses: 7 },
  { name: 'Lower Stonewake', island: 'Stonewake', x: 24245, z: 13405, seed: 23, houses: 9 },
  // and by each lighthouse the two houses of its keepers
  { name: 'Harrow light', island: 'Harrow', x: 32180, z: 26780, seed: 61, houses: 2, light: true },
  { name: 'Stonewake light', island: 'Stonewake', x: 23400, z: 12487, seed: 62, houses: 2, light: true },
  { name: 'Lantern light', island: 'Lantern Atoll', x: 19530, z: 30940, seed: 63, houses: 2, light: true },
  { name: 'Kiln Head light', island: 'Kiln Head', x: 18100, z: 46937.5, seed: 64, houses: 0, light: true },      // (no room for any on that cliff: only the platform the tower stands on)
];
export const SOON = 15000, SEEN = 13000, LIGHT_SEEN = 6000;
const WALLS = [[0.66, 0.65, 0.61], [0.62, 0.60, 0.55], [0.36, 0.13, 0.09], [0.60, 0.47, 0.27], [0.36, 0.44, 0.48]], STONE = [0.29, 0.275, 0.25], TILES = [[0.125, 0.126, 0.130], [0.150, 0.145, 0.142], [0.28, 0.115, 0.07]], PLANK = [0.21, 0.175, 0.13], TIMBER = [0.16, 0.115, 0.08];

// everything a village has and where: { houses, sheds, trees, boats, jetty, lamps }, u along the shore and v inland of its middle. `over(x, z)` is the ground.
export function planVillage(t, over) {
  if (t.plan) return t.plan;
  let sx = 0, sz = 0;                                        // the way to the water: the middle of every way that is wet
  for (let k = 0; k < 24; k++) for (const r of [90, 140, 200]) if (over(t.x + r * Math.cos(k * 0.2618), t.z + r * Math.sin(k * 0.2618)) <= 0) { sx += Math.cos(k * 0.2618) / r; sz += Math.sin(k * 0.2618) / r; }
  t.inland = Math.atan2(-sz, -sx); t.height = 0;
  const rnd = random(t.seed * 7919), g = (u, v) => { const p = spotOf(t, u, v); return over(p.x, p.z); }, P = { houses: [], sheds: [], trees: [], boats: [], lamps: [], paths: [], walls: [], jetty: null, slip: null };
  t.ground = g;
  const roads = TOWNS.filter(q => q.island === t.island).flatMap(roadSegments), byRoad = (u, v) => { const p = spotOf(t, u, v); return roads.some(([a, b, c, d]) => { const x = c - a, z = d - b, k = Math.min(1, Math.max(0, ((p.x - a) * x + (p.z - b) * z) / (x * x + z * z))); return Math.hypot(p.x - a - x * k, p.z - b - z * k) < 11; }); };
  const free = (u, v, r) => !byRoad(u, v) && !(t.light && Math.hypot(u, v) < 15) && ![...P.houses, ...P.sheds].some(q => Math.hypot(q.u - u, q.v - v) < r + (q.w ?? 6) / 2);
  for (let k = 0; k < 900 && P.houses.length < t.houses; k++) {
    const wide = (t.light ? 24 : 45) + k * 0.12, u = (rnd() + rnd() - 1) * wide * 1.6, v = (rnd() - 0.35) * wide, room = 10 + rnd() * 5;
    if (!free(u, v, room)) continue;
    const g0 = g(u, v); if (g0 < 3.5 || g0 > 44) continue;
    const G = [g0, g(u + 5, v + 5), g(u - 5, v + 5), g(u + 5, v - 5), g(u - 5, v - 5)], lo = Math.min(...G), hi = Math.max(...G); if (lo < 3.2 || hi - lo > 1.6 + k * 0.004) continue;
    const a = (rnd() - 0.5) * 0.8, stone = rnd() < 0.35, w = 8.5 + rnd() * 4, high = rnd() < 0.35, seed = 0.02 + rnd() * 0.96;
    P.houses.push({ u, v, c: Math.cos(a), s: Math.sin(a), g: lo + 0.4 * (hi - lo) + 0.1, w, d: 6.4 + rnd() * 1.6, eaves: high ? 5.5 : 3.3, pitch: 0.75 + rnd() * 0.3, wall: stone ? STONE : WALLS[Math.floor(rnd() * WALLS.length)], kind: stone ? 1 : t.seed === 12 ? 3 : 0, roof: 0, tone: TILES[Math.floor(rnd() * 3)], seed, shop: false, gable: false, dormers: high ? 0 : 1, chimneys: 1 + (rnd() < 0.4 ? 1 : 0), alone: true });
  }
  for (const h of P.houses) {
    for (let k = 0; k < 2; k++) { const a = rnd() * 6.28, r = 10 + rnd() * 5, u = h.u + r * Math.cos(a), v = h.v + r * Math.sin(a); if (rnd() < 0.7 && free(u, v, 4) && g(u, v) > 2.5) P.sheds.push({ u, v, c: h.c, s: h.s, w: 4.6 + rnd() * 2, d: 3.6 + rnd(), g: Math.min(g(u - 2, v), g(u + 2, v), g(u, v)), seed: 0.02 + rnd() * 0.96 }); }
    if (rnd() < 0.7) { const a = rnd() * 6.28, u = h.u + 9.5 * Math.cos(a), v = h.v + 9.5 * Math.sin(a); if (free(u, v, 2.5) && g(u, v) > 3) P.trees.push([u, v, 3 + rnd() * 3, rnd()]); }
  }
  // the jetty, from the nearest shore straight out until there is water under a boat
  let best = null; if (!t.light) for (let u = -70; u <= 70; u += 10) for (let v = 30; v > -230; v -= 5) if (g(u, v) <= 0.15) { const d = Math.abs(v) + Math.abs(u) * 0.7; if ((!best || d < best.d) && [20, 40, 60].every(q => g(u, v - q) <= 0.15)) best = { u, v, d }; break; }
  if (best) {
    P.jetty = { u: best.u, a: best.v + 9, b: best.v - 48 };
    for (const [d, off, a, seed, k] of [[8, 3.2, 1.55, 0.3, 1], [22, -3.2, -1.6, 0.7, 2], [-9, 17, 1.0, 0.5, 5], [-3, -22, 1.4, 0.15, 3], [20, 20, 0.8, 0.85, 0]]) { const u = best.u + off, v = P.jetty.b + d; if (g(u, v) <= 0) P.boats.push({ u, v, a, seed, k }); }
    const side = g(best.u + 14, best.v + 12) > g(best.u - 14, best.v + 12) ? -1 : 1, su = best.u + side * 13; let top = best.v; while (top < best.v + 26 && g(su, top) < 1.7) top += 2;
    P.slip = { u: su, a: top + 3, b: Math.max(top - 22, best.v - 16) };      // (the slipway, and the boats drawn up at its head)
    for (const [d, off, a, seed, k] of [[4, side * 5.6, 1.45, 0.2, 5], [9, side * 9.5, 1.7, 0.1, 3], [6, -side * 4.8, 1.6, 0.05, 1]]) if (g(su + off, top + d) > 1.2) P.boats.push({ u: su + off, v: top + d, a, seed, k, ashore: g(su + off, top + d) + 0.45 });
    P.lamps.push([best.u + 1.2, P.jetty.b + 1.5, 5.6], [best.u, P.jetty.a + 5, Math.max(g(best.u, P.jetty.a + 5), 1) + 5.5]);
  }
  // the paths: one from the head of the jetty, and from each door in turn to the nearest that is trodden already
  const net = [P.jetty ? [P.jetty.u, P.jetty.a - 2] : [0, 0]]; if (P.slip) { const q = wander(net[0], [P.slip.u, P.slip.a], 5, 0.1, rnd); P.paths.push({ pts: q, half: 1.4 }); net.push(...q); }
  for (const h of [...P.houses].sort((a, b) => Math.hypot(a.u - net[0][0], a.v - net[0][1]) - Math.hypot(b.u - net[0][0], b.v - net[0][1]))) {
    const door = [h.u + h.s * (h.d / 2 + 0.8), h.v - h.c * (h.d / 2 + 0.8)], out = [door[0] + h.s * 4, door[1] - h.c * 4]; let near = net[0]; for (const q of net) if (Math.hypot(q[0] - out[0], q[1] - out[1]) < Math.hypot(near[0] - out[0], near[1] - out[1])) near = q;
    if (Math.hypot(near[0] - out[0], near[1] - out[1]) > 260) continue;
    const q = [door, ...wander(out, near, 7, 0.14, rnd)].filter(p => g(...p) > 0.6); P.paths.push({ pts: q, half: P.paths.length < 5 ? 1.3 : 0.7 }); net.push(...q);
    const at = (x, z) => [h.u + x * h.c - z * h.s, h.v + x * h.s + z * h.c], w = h.w / 2 + 2 + rnd() * 5, z1 = h.d / 2 + 4 + rnd() * 8, seed = h.seed, kind = 1; if (rnd() < 0.75) P.walls.push({ a: at(-w, -h.d / 2), b: at(-w, z1), h: 0.9, kind, seed }, { a: at(-w, z1), b: at(w, z1 + rnd() * 3), h: 0.9, kind, seed });
  }
  P.houses.forEach((h, k) => { if (k % 3 === 0) { const u = h.u + h.w / 2 + 2.5, v = h.v - h.d / 2 - 2; P.lamps.push([u, v, Math.max(g(u, v), 1) + 5.4]); } });
  return (t.plan = P);
}
// its lamps, in base.js's form, and the tops of a few of its chimneys (life.js has the smoke)
export function villageLamps(t, over) { const P = planVillage(t, over); return P.lamps.map(([u, v, h], k) => { const p = spotOf(t, u, v); return [p.x, h, p.z, 1, 0.64 + 0.05 * (k % 3), 0.30 + 0.06 * (k % 3), 1.9, 0, 0]; }); }
export const villageSmoke = (t, over) => planVillage(t, over).houses.filter((h, k) => k % 3 === 1).map(h => { const p = spotOf(t, h.u + h.c * (h.w / 2 - 0.5), h.v + h.s * (h.w / 2 - 0.5)); return { x: p.x, z: p.z, y: h.g + h.eaves + h.d / 2 * h.pitch + 1.2 }; });

export const buildVillage = (b, t) => whole(villageSteps(b, t));
function* villageSteps(b, t) {
  const T = townShapes(b, t), P = t.plan, g = t.ground;
  let n = 0; for (const h of P.houses) { if (++n % 5 === 0) yield; oneHouse(T, h, false); T.at(h.u, h.v, h.g, h.c, h.s); shadowOf(T, h, h.w, h.d, h.eaves + h.d / 4 * h.pitch, g); }
  yield; for (const q of P.sheds) { T.at(q.u, q.v, q.g, q.c, q.s).hall({ w: q.w, d: q.d, eaves: 2.3, rise: 1.5, wall: q.seed < 0.4 ? [0.27, 0.075, 0.045] : TIMBER, kind: 3, tone: [0.20, 0.16, 0.14], roof: 3, seed: q.seed, windows: 9, ends: 9 }); shadowOf(T, q, q.w, q.d, 3, g); }
  for (const q of P.trees) tree(T, q, g(q[0], q[1]));
  yield; n = 0; for (const q of P.paths) if (q.pts.length > 1) { track(T, q.pts, q.half, g); if (++n % 6 === 0) yield; }
  yield; n = 0; for (const q of P.walls) { yardWall(T, q, g); if (++n % 12 === 0) yield; }
  yield;
  if (P.jetty) {
    const { u, a, b: end } = P.jetty, L = a - end;
    T.at(u, (a + end) / 2, 0).box(0, 0, 1.5, 1.8, 2.6, L, PLANK, 9.2); T.at(u, end + 2.5, 0).box(0, 0, 1.5, 1.8, 7.5, 5, PLANK, 9.5);
    for (let d = 0; d <= L; d += 6.5) for (const e of [-1.1, 1.1]) T.at(u + e, end + d, 0).box(0, 0, -0.7, d < 5 ? 2.7 : 1.75, 0.26, 0.26, TIMBER, 1, 0, null);
    if (P.slip) { const { u: x, a: top, b: low } = P.slip, h = g(x, top) + 0.25, C = [0.27, 0.26, 0.235], W = 2.7; T.at(x, 0, 0).solid(0, -9, 0).face([[-W, h, top], [W, h, top], [W, -0.6, low], [-W, -0.6, low]], C, 0, [[0, 0], [5.4, 0], [5.4, 20], [0, 20]], 0, 12.4); for (const e of [-W, W]) T.solid(0, 0, (top + low) / 2).face([[e, h, top], [e, -0.6, low], [e, -0.7, low], [e, h - 2, top]], C, 0, [[0, 2], [20, 2], [20, 0], [0, 0]], 0, 12.4); }
    for (const q of P.boats) if (q.ashore) { T.at(q.u, q.v, q.ashore, Math.cos(q.a), Math.sin(q.a)); boat(T, 4.6 + 2 * q.seed, 1.7, 0.5, 0.25, HULLS[q.k], q.seed, undefined, true); }
    for (const q of P.boats) if (!q.ashore) { T.at(q.u, q.v, 0, Math.cos(q.a), Math.sin(q.a)); const l = 6 + 3 * q.seed; boat(T, l, l * 0.34, 1.0, 0.7, HULLS[q.k], q.seed); if (q.seed > 0.25) cabin(T, l * 0.12, 0.7, l * 0.24, l * 0.22, 1.7, q.seed); }
  }
  if (t.light) { const c = [[-5, -5], [5, -5], [5, 5], [-5, 5]].map(([a, b]) => g(a, b)), top = g(0, 0) + 0.45; T.at(0, 0, 0).box(0, 0, Math.min(...c) - 2, top, 10, 10, STONE, 12.4, 1, [0.30, 0.29, 0.27], 1); if (top - Math.min(...c) > 2) for (const e of [-1, 1]) T.box(e * 4.9, 0, top, top + 1, 0.12, 10, [0.5, 0.5, 0.48], 1).box(0, e * 4.9, top, top + 1, 10, 0.12, [0.5, 0.5, 0.48], 1); }      // (the tower's platform of stone: some stand on a slope)
  for (const [u, v, h] of P.lamps) T.at(u, v, 0).box(0, 0, P.jetty && v < P.jetty.a ? 1.5 : g(u, v) - 0.4, h, 0.13, 0.13, [0.20, 0.21, 0.22], 1, 0, null);
  T.pad(); return T.own;
}
export class Village {
  constructor(t, over, material, shade) {
    this.t = t; planVillage(t, over); this.isl = t.isl; this.small = true; this.shade = shade;
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aHouse', 4], ['aShade', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const m = new THREE.Mesh(g, material); m.name = t.name; m.frustumCulled = false; m.visible = false; this.meshes = [m];
  }
  *making() { const b = builder(), own = yield* villageSteps(b, this.t); yield; yield* hang(this, b, own); }
  see(d, ahead) { if (!this.built && d < (this.t.light ? LIGHT_SEEN + 2000 : SOON)) d < (this.t.light ? LIGHT_SEEN : SEEN) ? this.build() : this.work(1); this.meshes[0].visible = !!this.built && d < (this.t.light ? LIGHT_SEEN : SEEN) && (d < 600 || ahead > -300); }
}
inSteps(Village);
// What a small place's builder made, hung on its mesh (villages, the harbour, the viaduct), a list at a time, and shaded by the hills
export function* hang(q, b, own) {
  const g = new THREE.BufferGeometry(), m = q.meshes[0];
  for (const [k, a, n] of [['position', b.pos, 3], ['aHouse', own, 4]]) { g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); yield; } g.setAttribute('normal', ways(b.nor)); yield; g.setAttribute('aTint', half(b.tint, 4)); yield;
  g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
  const it = q.shade({ geometry: g }); if (it?.next) yield* it; q.coarse = b.coarse; q.all = b.idx.length; m.geometry.dispose(); m.geometry = g; q.built = true;
}
