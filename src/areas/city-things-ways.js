// The ways above the streets of Halcyon: the Loop (an elevated freeway round the Stacks and the Glasshouse: its traffic is in its paint, city-works-look.js 31) and the railway on stilts down the middle of Third Avenue, over the Fifth Bridge, up to the Terraces: four stations, six short trains with their lights on.
//   game.scenery.rail = { line, trains: [{ s, v, x, y, z }], own(on) (a mission's: false, nobody drives), stop(k) (0 they run, 1 they stand: when a quarter goes dark) }
import { shapes, mul, STEELY, PLAIN, STEEL, ROOMS, SHINES, CONCRETE, IRON, GLASS, WHITE, SODIUM, WARM, COLD, RED } from './city-kit.js';
import { LOOP, LOOP_WIDE, RAIL, STATIONS, onLine, spotAt, overRiver, STREET } from './city-works-plan.js';
import { Movers } from '../peaks-moving.js';
import { nearby } from './fire-kit.js';
const SAGE = [0.115, 0.165, 0.145], BLUE = [0.035, 0.075, 0.16], ground = (kit, x, z) => Math.max(-14, kit.heightAt(x, z));
export function* loop(kit) {
  const T = shapes(kit), L = LOOP, w = LOOP_WIDE / 2, C = mul(CONCRETE, 1.05), all = L.at(-1)[3], o = {}; T.put(0, 0, 0, 0, 0).way(L, w, 1, { edge: 1.3, wall: 1.05, col: C, under: mul(C, 0.5) }); yield;
  // a hollow box under it carries it from pillar to pillar
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; T.put(0, 0, 0, 0, i % 8 < 4 ? 0 : 0.03).beam([p[0], p[1] - 2.4, p[2]], [q[0], q[1] - 2.4, q[2]], 22, 2.2, mul(C, 0.8), { kind: 12.4, c: 1, bare: true }); if (i % 60 === 0) yield; }
  for (let s = 30, k = 0; s < all; s += 60, k++) {
    onLine(L, s, o); const wet = overRiver(o.x, o.z), y = o.y; if (!wet) { const g = ground(kit, o.x, o.z), sea = g < 1; T.put(o.x, o.z, o.a, 0, 0).beam([0, y - 4.6, -w + 2.5], [0, y - 4.6, w - 2.5], 3.4, 2.4, C, { kind: 12.4, c: 1, bare: true }).box(0, 0, Math.min(g, STREET) - 4, y - 5.6, 3.4, 6.8, C, 12.4, 1, null); if (sea) T.box(0, 0, -14, 2.6, 8, 12, mul(CONCRETE, 0.7), 12.4, 1, mul(CONCRETE, 0.9), 12.4); }
    // a lamp with two arms every sixty metres; at every twelfth pillar a green board over each way
    T.put(o.x, o.z, o.a, 0, y); T.bar([0, 0.8, 0], [0, 12, 0], 0.16, IRON).bar([0, 12.4, -6], [0, 12.4, 6], 0.10, IRON); for (const e of [-1, 1]) { const [x, z] = spotAt(o, 0, e * 6); kit.fine.lamp(x, y + 12.6, z, SODIUM, { size: 1.8, streak: e > 0 && kit.heightAt(x, z) < 0 }); }
    if (k % 12 === 5) for (const e of [-1, 1]) { T.bar([8, 0, e * (w - 0.8)], [8, 8.4, e * (w - 0.8)], 0.3, STEELGREY, STEELY).bar([8, 0, e * 0.8], [8, 8.4, e * 0.8], 0.3, STEELGREY, STEELY).beam([8, 8.0, e * 0.6], [8, 8.0, e * (w - 0.6)], 0.7, 0.8, STEELGREY); for (const [v, l] of [[6.5, 8], [15.8, 7]]) { const c = [0.02, 0.17, 0.085]; T.box(8 - e * 0.5, e * v, 5.8, 9.2, 0.2, l, c, PLAIN, 0, null).box(8 - e * 0.62, e * v, 8.2, 8.5, 0.05, l * 0.7, WHITE, PLAIN, 0, null).box(8 - e * 0.62, e * (v - 0.8), 7.3, 7.6, 0.05, l * 0.45, WHITE, PLAIN, 0, null).box(8 - e * 0.62, e * (v + l * 0.3), 6.4, 7.6, 0.05, 0.5, WHITE, PLAIN, 0, null); } }
    if (k % 40 === 39) yield;
  }
  yield; yield* T.hang('The Loop', 15000, { far: [0.7, 1.5, 3, 5] });
}
const STEELGREY = [0.21, 0.215, 0.22];
export function* rail(kit) {
  const T = shapes(kit), L = RAIL, C = SAGE, all = L.at(-1)[3], o = {}, f0 = L.findIndex(p => overRiver(p[0], p[2], 40) || p[0] > 715 && p[2] < -6290), f1 = L.findIndex((p, i) => i > f0 && !overRiver(p[0], p[2], 40) && p[0] > 1300);
  for (const [a, b] of [[0, f0], [f1, L.length - 1]]) { T.put(0, 0, 0, 0, 0).way(L, 5.4, 4, { edge: 0.4, wall: 0.5, col: C, kind: STEEL + 0.1, c: 40, under: mul(C, 0.5), from: a, upto: b }); for (let i = a + 1; i <= b; i++) { const p = L[i - 1], q = L[i], l = q[3] - p[3], nx = -(q[2] - p[2]) / l, nz = (q[0] - p[0]) / l; for (const v of [-4.4, 4.4]) T.put(0, 0, 0, 0, i & 4 ? 0 : 0.03).beam([p[0] + nx * v, p[1] - 1.3, p[2] + nz * v], [q[0] + nx * v, q[1] - 1.3, q[2] + nz * v], 0.5, 2.2, C, { c: 60 }); if (i % 50 === 0) yield; } }
  for (let s = 20, k = 0; s < all; s += 40, k++) { onLine(L, s, o); if (overRiver(o.x, o.z)) continue; const g = ground(kit, o.x, o.z); T.put(o.x, o.z, o.a, 0, 0).box(0, 0, g - 3, o.y - 3.4, 1.7, 1.7, C, STEEL + 0.1, 30, null).box(0, 0, g - 1, g + 1.3, 3.4, 3.4, mul(CONCRETE, 0.8), 12.4, 1).beam([0, o.y - 3.2, -5], [0, o.y - 3.2, 5], 1.2, 1.5, C, { c: 40, ends: true }); for (const e of [-1, 1]) T.beam([0, o.y - 8, 0], [0, o.y - 3.6, e * 4], 0.6, 0.6, C, { c: 40 }); if (k % 2 === 0) { const [x, z] = spotAt(o, 0, 6); kit.fine.lamp(x, o.y - 4.5, z, k % 4 ? SODIUM : COLD, { size: 1.0, k: 0.8 }); } if (k % 60 === 59) yield; }
  // the stations: platforms on both sides under a roof of iron and glass, stairs down to the street
  for (const [i, q] of STATIONS.entries()) { T.put(q.x, q.z, Math.PI / 2, 0, q.y); for (const e of [-1, 1]) { T.box(0, e * 7.9, -0.8, 1.05, 90, 4.6, mul(CONCRETE, 0.95), 12.4, 1, [0.20, 0.195, 0.19], 12.4).box(0, e * 5.75, 1.0, 1.08, 90, 0.4, [0.55, 0.42, 0.04], PLAIN, 0).box(0, e * 10.0, 1.05, 4.6, 88, 0.25, C, ROOMS + 0.2, 60 + 3000, null); for (let k = 0; k < 10; k++) T.bar([(k - 4.5) * 9.6, 1, e * 9.6], [(k - 4.5) * 9.6, 6.2, e * 9.0], 0.16, C, STEELY).bar([(k - 4.5) * 9.6, 6.2, e * 9.0], [(k - 4.5) * 9.6, 8.6, 0], 0.13, C, STEELY); T.solid(0, 0, 0).face([[-46, 5.4, e * 11.2], [46, 5.4, e * 11.2], [46, 8.8, 0], [-46, 8.8, 0]], mul(GLASS, 2.6), 0, [[0, 0], [92, 0], [92, 12], [0, 12]], 0, STEEL + 0.3); for (const s of [-1, 1]) T.beam([s * 47, 1.2, e * 12.4], [s * 24, 13 - q.y - 0.6 + 0, e * 12.4], 3.0, 0.7, C, { c: 30 }); for (let k = 0; k < 4; k++) { const [x, z] = spotAt({ x: q.x, z: q.z, a: Math.PI / 2 }, (k - 1.5) * 24, e * 8); kit.fine.lamp(x, q.y + 5.3, z, WARM, { size: 1.6 }); } T.box((i & 1 ? 1 : -1) * 20, e * 10.4, 5.4, 7.4, 16, 0.2, e > 0 ? [0.10, 0.85, 0.80] : [1, 0.45, 0.12], SHINES + 0.2, 0, null); } T.box(0, 0, 8.4, 9.0, 92, 1.2, C, STEELY); yield; }
  for (const s of [0, all]) { onLine(L, s, o); T.put(o.x, o.z, o.a, 0, o.y).box(s ? 1 : -1, 0, 0, 2.6, 1, 10, [0.42, 0.05, 0.03], PLAIN); } yield* T.hang('The railway', 9000); yield; if (!kit.land.u) return;
  yield* trains(kit);
}
function* trains(kit) {
  const L = RAIL, all = L.at(-1)[3], N = 6, CARS = 4, M = new Movers(kit, 'Trains, moves', N * CARS, { see: 6000, around: { x: 1200, z: -3800, r: 5200 } }), list = [], o = {}, G = kit.scenery.rail = { line: L, trains: list, on: true, stopped: 0, own(on) { G.on = !on; }, stop(k) { G.stopped = k; } };
  for (let k = 0; k < N * CARS; k++) { const front = k % CARS === 0, back = k % CARS === CARS - 1; M.shape(k, T => { T.box(0, 0, 0.9, 3.9, 17.4, 2.7, [0.36, 0.37, 0.375], STEELY, 0, [0.20, 0.205, 0.21], STEELY); for (const s of [-1, 1]) { T.box(0, s * 1.37, 2.05, 3.25, 16.2, 0.03, [0.03, 0.035, 0.04], 14.5, 1, null).box(0, s * 1.375, 1.35, 1.6, 17.3, 0.03, BLUE, PLAIN, 0, null); for (const u of [-4.8, 0, 4.8]) T.box(u, s * 1.39, 1.1, 3.4, 1.4, 0.03, [0.30, 0.31, 0.32], STEELY, 0, null); } T.box(0, 0, 3.9, 4.25, 12, 1.5, [0.17, 0.175, 0.18], STEELY); for (const u of [-6, 6]) T.box(u, 0, 0.1, 0.9, 2.6, 2.1, [0.03, 0.03, 0.03], PLAIN, 0, null); if (front || back) { const e = front ? 1 : -1; T.box(e * 8.72, 0, 2.0, 3.4, 0.03, 2.2, [0.03, 0.035, 0.04], 14.5, 1, null).box(e * 8.72, 0, 1.0, 1.7, 0.05, 2.5, [0.55, 0.40, 0.04], PLAIN, 0, null); } }); yield; }
  yield* M.done(); nearby(kit, M, 5200); for (let k = 0; k < N; k++) list.push({ s: all * (k + 0.4) / N, v: 0, d: k & 1 ? -1 : 1, wait: 0, x: 0, y: 0, z: 0 });
  const STOPS = STATIONS.map(q => { let b = 0, d = 1e9; for (const p of L) { const e = Math.hypot(p[0] - q.x, p[2] - q.z); if (e < d) { d = e; b = p[3]; } } return b; }), lamps = kit.fine.moving(N * 2, false);
  kit.each((camera, time, dt) => {
    for (const [k, t] of list.entries()) {
      if (!G.on) { for (let c = 0; c < CARS; c++) M.hide(k * CARS + c); lamps.hide(k * 2); lamps.hide(k * 2 + 1); continue; }
      let want = 21 * (1 - G.stopped); for (const s of STOPS) { const left = (s - t.s) * t.d; if (left > -1 && left < 150 && t.last !== s) want = Math.min(want, Math.sqrt(Math.max(0, left) * 2.2) + 0.6); if (Math.abs(left) < 1.5 && t.last !== s) { t.last = s; t.wait = 9; } } if (t.wait > 0) { t.wait -= dt; want = 0; t.v = 0; }
      t.v += Math.max(-3 * dt, Math.min(1.4 * dt, want - t.v)); t.s += t.v * t.d * dt; const end = CARS * 9.2 + 6; if (t.s > all - end) { t.s = all - end; t.d = -1; t.last = null; t.wait = 12; } if (t.s < end) { t.s = end; t.d = 1; t.last = null; t.wait = 12; }
      const side = t.d * 2.4; for (let c = 0; c < CARS; c++) { onLine(L, t.s - t.d * (c - (CARS - 1) / 2) * 18.2, o); const cs = Math.cos(o.a), sn = Math.sin(o.a); M.put(k * CARS + c, o.x - sn * side, o.y, o.z + cs * side, o.a + (t.d < 0 ? Math.PI : 0)); if (c === 0 || c === CARS - 1) { const e = (c ? -9 : 9) * t.d; lamps.put(k * 2 + (c ? 1 : 0), o.x - sn * side + cs * e, o.y + 1.5, o.z + cs * side + sn * e, c ? RED : WARM, c ? 0.9 : 1.6); } if (c === 1) { t.x = o.x; t.y = o.y; t.z = o.z; } }
    }
  });
}

