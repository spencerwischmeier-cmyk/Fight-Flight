// The ropeway over the ridge (act 5): from the quarry at Ironside (0 m) to the yard under Underledge (`length`), as numbers: no three.js, no page, so that a mission can be flown with it in Node. On the page it is `game.scenery.ropeway`;
// what is seen of it: src/areas/peaks-things-rope.js. Metres from the country's middle, heights over the sea, `h` the game's heading in radians.
//   const R = new Ropeway(heightAt)      line: [{ x, y, z, s }], the loaded rope; the other hangs `apart` metres to its left, looking up the line; pylons: [{ x, z, foot, top, s, lean 0..1, h }]
//   R.at(s, out, side)     where the rope is, s metres from Ironside (side 0 the loaded one, 1 the one that comes back) -> { x, y, z, h }
//   R.buckets              [{ i, s, side, x, y, z (the middle of the box, 13 m under the rope), h, load, on, falling, vx, vy, vz }]; side 0: loaded, on its way to Underledge; `load` may be written: 'shells' 'stone' 'coal' 'empty'
//   R.speed                metres a second (26); 0 stands; it gets there by itself in three seconds, and all of them swing (R.now is what it does at this moment)
//   R.cut(i)               bucket i falls, with the way it had on it; R.told?.(bucket, 'cut'), and as it lands R.told?.(bucket, 'land') (x, y, z where); R.fallAt(i) -> { x, y, z, t }: where it would land if it were cut now
//   R.snap(s)              the ropes tear at s: what hangs there falls, nearest first, and the pylons go over one after another
//   R.whole()              as it was at the beginning;   R.step(dt): once a frame (on the page somebody does it: scenery steps it, a mission need not)
import { ROPE } from './areas/peaks-things-plan.js';
const G = 9.81, STEP = 40;
export class Ropeway {
  constructor(heightAt, { every = ROPE.every, speed = ROPE.speed } = {}) {
    this.h = heightAt; this.every = every; this.speed = this.now = speed; this.fast = speed; this.told = null; this.time = 0; this.lay(); this.whole();
  }
  // the pylons' heads, then the rope between them: it sags, and nowhere does a bucket come nearer the ground than 30 m
  lay() {
    const { from, to, pylons, high } = ROPE, h = this.h, P = [{ x: from.x, z: from.z, y: from.y, end: true }, ...pylons.map(([x, z]) => ({ x, z, foot: h(x, z), y: h(x, z) + high })), { x: to.x, z: to.z, y: to.y, end: true }], sag = (a, b, t) => 4 * 0.028 * Math.hypot(b.x - a.x, b.z - a.z) * t * (1 - t);
    for (let turn = 0; turn < 14; turn++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; let low = 0; for (let k = 1; k < 12; k++) { const t = k / 12; low = Math.max(low, h(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) + 48 * (a.end || b.end ? Math.min(1, 4 * (a.end ? t : 1 - t)) : 1) - (a.y + (b.y - a.y) * t - sag(a, b, t))); } if (low > 0) { if (!a.end) a.y = Math.min(a.foot + 190, a.y + low * 0.6); if (!b.end) b.y = Math.min(b.foot + 190, b.y + low * 0.6); } }
    const L = this.line = []; let s = 0; this.pylons = [];
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)]; if (!p.end) this.pylons.push({ x: p.x, z: p.z, foot: p.foot, top: p.y, s, lean: 0, h: Math.atan2(-(q.x - o.x), -(q.z - o.z)) }); if (i === P.length - 1) { L.push({ x: p.x, y: p.y, z: p.z, s }); break; }
      const l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(2, Math.ceil(l / STEP)); let was = p; for (let k = 0; k < n; k++) { const t = k / n, now = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, y: p.y + (q.y - p.y) * t - sag(p, q, t) }; if (k) s += Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z); L.push({ ...now, s }); was = now; } s += Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z); }
    this.length = s;
  }
  _i(s) { const L = this.line; let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m].s <= s) a = m; else b = m; } return a; }
  at(s, out = {}, side = 0) {
    const L = this.line; s = Math.max(0, Math.min(this.length, s)); const i = this._i(s), a = L[i], b = L[i + 1], t = (s - a.s) / (b.s - a.s || 1), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, o = side ? ROPE.apart : 0;
    out.x = a.x + dx * t + dz / l * o; out.y = a.y + (b.y - a.y) * t; out.z = a.z + dz * t - dx / l * o; out.h = Math.atan2(-dx, -dz) + (side ? Math.PI : 0); out.dx = dx / l; out.dz = dz / l; return out;
  }
  whole() {
    const n = Math.floor(2 * this.length / this.every), gap = 2 * this.length / n; this.torn = -1; this.tornFor = 0; this.now = this.speed = this.fast; for (const p of this.pylons) p.lean = 0;
    this.buckets = Array.from({ length: n }, (_, i) => ({ i, q: i * gap + 60, s: 0, side: 0, x: 0, y: 0, z: 0, h: 0, load: 'shells', on: true, falling: false, landed: false, vx: 0, vy: 0, vz: 0, swing: 0, tip: 0, roll: 0, wait: -1 })); for (const b of this.buckets) this._put(b);
  }
  _put(b) { const L = this.length; if (b.q >= 2 * L) { b.q -= 2 * L; } const was = b.side; b.side = b.q < L ? 0 : 1; b.s = b.side ? 2 * L - b.q : b.q; if (b.side !== was) b.load = b.side ? 'empty' : 'shells'; this.at(b.s, b, b.side); b.y -= ROPE.hang; }
  cut(i) { const b = this.buckets[i]; if (!b || !b.on || b.falling) return null; const d = b.side ? -1 : 1; this.at(b.s, b, b.side); b.y -= ROPE.hang; b.vx = b.dx * d * this.now; b.vz = b.dz * d * this.now; b.vy = 0; b.falling = true; b.fell = 0; this.told?.(b, 'cut'); return b; }
  fallAt(i, out = {}) { const b = this.buckets[i], d = b.side ? -1 : 1, vx = b.falling ? b.vx : b.dx * d * this.now, vz = b.falling ? b.vz : b.dz * d * this.now; let x = b.x, y = b.y, z = b.z, vy = b.vy, t = 0; while (t < 14) { t += 0.05; vy -= G * 0.05; x += vx * 0.05; z += vz * 0.05; y += vy * 0.05; if (y < this.h(x, z) + ROPE.box[2] / 2) break; } out.x = x; out.y = y; out.z = z; out.t = t; return out; }
  snap(s = this.length / 2) { if (this.torn >= 0) return; this.torn = s; this.tornFor = 0; for (const b of this.buckets) if (b.on && !b.falling) b.wait = Math.abs(b.s - s) / 700; }
  step(dt) {
    this.time += dt; this.now += Math.max(-9 * dt, Math.min(9 * dt, (this.torn >= 0 ? 0 : this.speed) - this.now)); const pull = this.now - (this._was ?? this.now); this._was = this.now;
    if (this.torn >= 0) { this.tornFor += dt; for (const p of this.pylons) { const w = this.tornFor - 1.2 - Math.abs(p.s - this.torn) / 600; if (w > 0) p.lean = Math.min(1, w * w * 0.09); } }
    for (const b of this.buckets) {
      if (!b.on) continue;
      if (b.falling) { b.fell += dt; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.tip += dt * (0.35 + (b.i % 3) * 0.14); b.roll += dt * (((b.i * 7) % 5) - 2) * 0.12; const g = this.h(b.x, b.z); if (b.y < g + ROPE.box[2] / 2) { b.y = Math.max(b.y, g + ROPE.box[2] / 2 - 2); b.on = b.falling = false; b.landed = true; this.told?.(b, 'land'); } continue; }
      if (b.wait >= 0) { b.wait -= dt; if (b.wait < 0) { this.cut(b.i); continue; } }
      b.q += this.now * dt; this._put(b); b.swing += dt; b.kick = (b.kick ?? 0) * Math.exp(-0.25 * dt) - pull * 0.02; b.tip = 0.035 * Math.sin(b.swing * 0.75 + b.i * 1.7) + b.kick * Math.cos(b.swing * 0.75); b.roll = 0.05 * Math.sin(b.swing * 0.58 + b.i * 2.9);
    }
  }
}
