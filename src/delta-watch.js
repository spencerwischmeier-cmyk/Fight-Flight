// What the Charter has put up along the rivers for whoever flies low (missions ask for it; nothing of it stands there by itself): watchtowers over the trees, ropes and hanging bridges across the water. Built as they are asked for, a few hundred
// triangles each, in the country's own material.
//   game.scenery.watch: put([{ x, z, h }]) (metres from the country's middle; h the heading its window looks along), lit(i, k) 0 to 1 how bright its lamp (0.3 by itself; over 0.8 it is a searching white), spots: [{ x, y, z }] the lamps, fall(i), gone()
//   game.scenery.ropes: put([{ ax, az, bx, bz, y, rags, bridge }]) (y: metres over the sea at its ends, 4 m of sag; bridge: planks and hand ropes instead of rags), cut(i): somebody flew into it, gone(), at(i, t): a point of it
import { shapes, dice, DARK } from './areas/delta-kit.js';
import { floorAt } from './areas/delta-shape.js';
import { PLANK, WOOD } from './areas/delta-things-town.js';
const WHITE = [0.9, 0.95, 1], AMBER = [1, 0.55, 0.2], LEAF = [0.21, 0.165, 0.10], ROPE = [0.30, 0.25, 0.17];
const off = (kit, m) => { if (!m) return; const i = kit.list.findIndex(q => q.o === m); if (i >= 0) kit.list.splice(i, 1); m.parent?.remove(m); m.geometry?.dispose?.(); };
export class Watch {
  constructor(kit) { this.kit = kit; this.spots = []; kit.gleam.moving(put => { for (const s of this.spots) if (!s.down) put(s.x, s.y, s.z, s.k > 0.8 ? WHITE : AMBER, 0.8 + 2.4 * s.k, 0.35 + 1.6 * s.k, null); }); }
  put(list) {
    this.gone(); const kit = this.kit, r = dice(71);
    for (const w of list.slice(0, 12)) {
      const T = shapes(kit), foot = Math.max(0, floorAt(w.x, w.z)), trees = Array.from({ length: 9 }, (_, k) => k ? kit.heightAt(w.x + Math.cos(k * 0.785) * 34, w.z + Math.sin(k * 0.785) * 34) : kit.heightAt(w.x, w.z)), top = Math.max(...trees, foot + 20) + 8, H = top - foot, a = Math.PI / 2 - (w.h ?? 0) + Math.PI; T.put(w.x, w.z, a, 0, foot);
      const leg = (p, q, t) => [p * (6.4 - 3.4 * t), H * t, q * (6.4 - 3.4 * t)]; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { T.bar(leg(p, q, -0.03), leg(p, q, 1), 0.42, WOOD); }
      const n = Math.max(3, Math.round(H / 9)); for (let k = 0; k < n; k++) for (const [p, q, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) T.bar(leg(p, q, k / n), leg(e, f, (k + 1) / n), 0.16, WOOD).bar(leg(p, q, (k + 1) / n), leg(e, f, (k + 1) / n), 0.16, WOOD);
      T.box(0, 0, H - 0.4, H, 9, 9, PLANK, 9.4).box(0, 0, H, H + 1.4, 8, 8, [0.24, 0.20, 0.14], 9.4, 0, null); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.bar([p * 3.8, H, q * 3.8], [p * 3.8, H + 4, q * 3.8], 0.18, WOOD); T.box(0, 0, H + 1.4, H + 3.7, 6.6, 6.6, DARK, 1, 0, null);
      T.solid(0, H, 0); for (const [p, q, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) T.face([[p * 5.6, H + 3.5, q * 5.6], [e * 5.6, H + 3.5, f * 5.6], [0, H + 7.4, 0]], LEAF, 0, [[0, 3], [7, 3], [3.5, 0]], 0, 4.4); T.bar([5.4, 0, 0.6], [3.4, H, 0.6], 0.4, WOOD).bar([0, H + 6, 0], [0, H + 13, 0], 0.1, DARK);
      const m = T.done('a watchtower', 7000), c = Math.cos(a), s = Math.sin(a); this.spots.push({ x: w.x + c * 4.4, y: foot + H + 3, z: w.z + s * 4.4, k: 0.3, down: false, m }); void r;
    } return this.spots;
  }
  lit(i, k) { const s = this.spots[i]; if (s) s.k = k; }
  fall(i) { const s = this.spots[i]; if (!s || s.down) return; s.down = true; off(this.kit, s.m); s.m = null; }
  gone() { for (const s of this.spots) off(this.kit, s.m); this.spots.length = 0; }
}
const RAGS = [[0.52, 0.035, 0.025], [0.66, 0.64, 0.58]];
export class Ropes {
  constructor(kit) { this.kit = kit; this.list = []; }
  at(i, t, out = {}) { const o = this.list[i]?.o; if (!o) return null; out.x = o.ax + (o.bx - o.ax) * t; out.z = o.az + (o.bz - o.az) * t; out.y = o.y - 16 * t * (1 - t); return out; }
  put(list) { this.gone(); for (const o of list.slice(0, 8)) this.list.push({ o, cut: false, m: this._make(o) }); return this.list; }
  _make(o, cut = false) {
    const T = shapes(this.kit), L = Math.hypot(o.bx - o.ax, o.bz - o.az), a = Math.atan2(o.bz - o.az, o.bx - o.ax), r = dice(17 + Math.round(L)), N = Math.max(12, Math.round(L / 8)), Y = t => -16 * t * (1 - t), P = (t, v = 0, up = 0) => [L * t, Y(t) + up, v]; T.at(o.ax, o.az, o.y, Math.cos(a), Math.sin(a));
    if (cut) { for (const [u, s] of [[0, 1], [L, -1]]) for (let k = 0; k < 4; k++) T.bar([u + s * k * 1.6, -k * 5, 0], [u + s * (k + 1) * 1.6, -(k + 1) * 5, 0], o.bridge ? 0.5 : 0.09, ROPE); return T.done('a cut rope', 3000); }
    if (o.bridge) {
      const w = 1.1; for (let i = 0; i < N; i++) { const p = i / N, q = (i + 1) / N, A = P(p), B = P(q); T.solid(L * (p + q) / 2, -99, 0).face([[A[0], A[1], -w], [B[0], B[1], -w], [B[0], B[1], w], [A[0], A[1], w]], PLANK, 0, [[0, A[0]], [0, B[0]], [2 * w, B[0]], [2 * w, A[0]]], 0, 9.4); for (const s of [-1, 1]) { T.bar(P(p, s * w * 1.25, 1.25), P(q, s * w * 1.25, 1.25), 0.07, ROPE).bar(P(p, s * w * 1.1), P(q, s * w * 1.1), 0.09, ROPE).bar(P(p, s * w * 1.1), P(p, s * w * 1.25, 1.25), 0.04, ROPE); if (i % 3 === 1) T.solid(L * p, Y(p), s * 9).face([P(p, s * w * 1.25, 1.2), P(p + 2.4 / L, s * w * 1.25, 1.2), P(p + 2.1 / L, s * w * 1.4, -1.4), P(p + 0.3 / L, s * w * 1.4, -1.0)], RAGS[i & 1], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 11.3); } }
    } else for (let i = 0; i < N; i++) { const p = i / N, q = (i + 1) / N; T.bar(P(p), P(q), 0.2, ROPE); const n = o.rags === false ? 0 : 2; for (let k = 0; k < n; k++) { const t = (i + (k + 0.5) / n) / N, d = 3.0 + 2.2 * r(), w = 1.9 + 0.9 * r(), l = 0.4 * (r() - 0.5); T.solid(L * t, 0, -9).face([P(t), P(t + w / L), [L * t + w * 0.9, Y(t) - d, l], [L * t + w * 0.15, Y(t) - d * 0.8, l]], RAGS[(i * n + k) & 1], 0, [[0, 0], [1, 0], [1, 2], [0, 2]], 0, 11.3); } }
    for (const u of [0, L]) T.box(u, 0, -14, 1.2, 0.7, 0.7, WOOD, 9.4); return T.done(o.bridge ? 'a hanging bridge' : 'a rope', 4500);
  }
  cut(i) { const q = this.list[i]; if (!q || q.cut) return; q.cut = true; off(this.kit, q.m); q.m = this._make(q.o, true); }
  gone() { for (const q of this.list) off(this.kit, q.m); this.list.length = 0; }
}
