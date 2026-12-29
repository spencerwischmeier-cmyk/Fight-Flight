// Four hundred lanterns that go over a mountain by night (act 5: mission 47), as numbers: no three.js, no page. On the page it is `game.scenery.lanterns`; what is seen of it: src/areas/peaks-life.js. Metres from the country's middle, heights over the sea.
//   const L = new Lanterns(heightAt)     path: [{ x, y, z, s }] from the monastery's gate over Lantern Saddle to the Harp, `length` metres, `saddle` how far the saddle is
//   L.start({ s: 1700, n: 400, gap: 4, v: 2.2 })     n of them, the first s metres along the way, `gap` metres from one to the next, v metres a second (v and s may be written);   L.on;   L.gone()
//   L.spot(i, out)     where lantern i is now -> { x, y, z, h }   (y: the hand that holds it; the ones that have not left yet: null)
//   L.dark             0 to 1: they cover their lamps with their coats (it goes there by itself in a second and a half; L.lit is what is seen);   L.halt = true: they stand still
//   L.out[i] = 1       that lamp is out (somebody fell, a glider came down there; start() lights all of them again);   L.lift 0 to 1: they hold them up over their heads and swing them
//   L.home             how many of them have come to the end (they go on into the train's shed there and are not seen any more)
import { PATH } from './areas/peaks-things-plan.js';
export class Lanterns {
  constructor(heightAt, path = PATH) {
    const P = this.path = []; let s = 0; const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < path.length - 1; i++) { const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 24); for (let k = 0; k < n + (i === path.length - 2); k++) { const t = k / n, x = cat(a[0], b[0], c[0], d[0], t), z = cat(a[1], b[1], c[1], d[1], t), y = heightAt(x, z), w = P.at(-1); if (w) s += Math.hypot(x - w.x, y - w.y, z - w.z); P.push({ x, y, z, s }); } }
    this.length = s; let q = 1e9; this.saddle = 0; for (const p of P) { const d = Math.hypot(p.x + 6000, p.z + 4200); if (d < q) { q = d; this.saddle = p.s; } }
    this.on = false; this.n = 400; this.gap = 4; this.s = 0; this.v = 0; this.dark = 0; this.lit = 1; this.halt = false; this.time = 0; this.out = new Uint8Array(400); this.lift = 0;
  }
  start({ s = 0, n = 400, gap = 4, v = 2.2 } = {}) { this.s = s; this.n = n; this.gap = gap; this.v = v; this.dark = 0; this.lit = 1; this.halt = false; this.lift = 0; this.out.fill(0); this.on = true; return this; }
  gone() { this.on = false; }
  get home() { return Math.max(0, Math.min(this.n, Math.floor((this.s - this.length) / this.gap) + 1)); }
  at(s, out = {}) { const P = this.path; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= s) a = m; else b = m; } const p = P[a], q = P[b], t = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s || 1))); out.x = p.x + (q.x - p.x) * t; out.y = p.y + (q.y - p.y) * t; out.z = p.z + (q.z - p.z) * t; out.h = Math.atan2(-(q.x - p.x), -(q.z - p.z)); return out; }
  // (no two keep the same distance, and nobody walks in the middle of the way)
  spot(i, out = {}) { const own = (i * 0.618034) % 1, s = this.s - (i + 0.7 * (own - 0.5)) * this.gap; if (s < 0 || s > this.length || i >= this.n) return null; this.at(s, out); const o = 1.5 * (((i * 0.381966 * 7) % 1) - 0.5); out.x += Math.cos(out.h) * o; out.z -= Math.sin(out.h) * o; out.y += 1.1; return out; }
  step(dt) { this.time += dt; if (!this.on) return; if (!this.halt) this.s += this.v * dt; this.lit += Math.max(-dt / 1.5, Math.min(dt / 1.5, 1 - this.dark - this.lit)); }
}
