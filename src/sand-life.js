// The small life on the ground of the third act (docs/MISSIONS.md, "Act three"): men who run from what burns, fuel that burns along a line, and the sheds a land-ship walks over.
// None of it can be hit, scored or lost: it is there so that a pilot sees that somebody was down there, and how large the large things are. Drawn by src/rides-shape.js
// (`layLife`): one draw call for the men, one for the sheds, one for all the shadows on the sand, none of them while there is nothing to show.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { behind } from './behind.js';

const MEN = 40, NEAR = 3600 * 3600, _v = new THREE.Vector3(), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
export class Life {
  // J: the mission's class (src/mission-sand.js: here(), land())
  constructor(J) { this.J = J; this.C = J.C; this.men = Array.from({ length: MEN }, () => ({ on: false, x: 0, z: 0, y: 0, h: 0, v: 0, t: 0, down: 0, tone: 1, t0: 0 })); this.next = 0; this.sheds = []; this.lines = []; this.T = 0; this.fireT = 0; this.live = 0; }
  // n men get out at a place (the world's metres) and run from it, or from `from`: some way, then down on their faces, then up again and further
  run(p, n = 4, from = p, spread = 9) {
    if (this.C.player.pos.distanceToSquared(_v.set(p.x, this.C.player.pos.y, p.z)) > NEAR) return; const G = this.J.goal;
    for (let i = 0; i < n; i++) { const m = this.men[this.next]; this.next = (this.next + 1) % MEN; const a = Math.random() * 6.283, x = p.x + Math.cos(a) * spread, z = p.z + Math.sin(a) * spread, dx = x - from.x + rnd(6), dz = z - from.z + rnd(6); if (!m.on) this.live++; m.on = true; m.x = x; m.z = z; m.y = this.J.land(x, z); m.h = Math.atan2(-dx, -dz); m.v = 0; m.run = 5.2 + Math.random() * 2.4; m.t = 40 + Math.random() * 25; m.leg = 3 + Math.random() * 5; m.down = 0; m.wait = Math.random() * 1.2; m.tone = 0.75 + Math.random() * 0.5; } void G;
  }
  // Fuel along a line (points, the world's metres): it runs along it from the first point, and burns `secs` in each place. hit(x, z): told where it has just come to
  line(pts, secs = 13, hit = null) { let l = 0; const at = [0]; for (let i = 1; i < pts.length; i++) at.push(l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); if (l < 5) return; if (this.lines.length > 4) this.lines.shift(); this.lines.push({ pts, at, l, t: 0, secs, hit, told: 0 }); }
  _on(L, s) { let i = 1; while (i < L.at.length - 1 && s > L.at[i]) i++; const a = L.pts[i - 1], b = L.pts[i], u = (s - L.at[i - 1]) / (L.at[i] - L.at[i - 1] || 1); return _v.set(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u); }
  // A shed on the ground (the world's metres, which way it lies): 42 m by 64, 17 m to the ridge
  shed(x, z, h, k = 1) { this.sheds.push({ x, z, y: this.J.land(x, z), h, k, flat: 0, lean: 0, fell: false, tone: 0.8 + Math.random() * 0.35 }); }
  // One goes flat: tin, dust, and whoever was in it
  crush(s) { if (s.fell) return; s.fell = true; const C = this.C; for (let i = 0; i < 7; i++) { _v.set(s.x + rnd(34), s.y + 3, s.z + rnd(34)); C._spawn?.('dust', _v, rnd(12), 3 + Math.random() * 4, rnd(12), 4.4, 9, 48); } for (let i = 0; i < 3; i++) { _v.set(s.x + rnd(16), s.y + 9, s.z + rnd(16)); C._spawn?.('flash', _v, 0, 0, 0, 0.12, 3, 7); } }
  update(dt) {
    this.T += dt; const C = this.C, J = this.J;
    if (this.live) for (const m of this.men) {
      if (!m.on) continue; if ((m.t -= dt) <= 0) { m.on = false; this.live--; continue; } if (m.wait > 0) { m.wait -= dt; continue; }
      if (m.down > 0) { if ((m.down -= dt) <= 0) { m.leg = 4 + Math.random() * 6; m.h += rnd(0.7); m.run = 3 + Math.random() * 2.5; } m.v = 0; continue; }
      if ((m.leg -= dt) <= 0) { m.down = 3 + Math.random() * 6; continue; } m.v += (m.run - m.v) * Math.min(1, dt * 3); m.h += rnd(0.9) * dt; m.x -= Math.sin(m.h) * m.v * dt; m.z -= Math.cos(m.h) * m.v * dt; m.y = J.land(m.x, m.z); m.t0 += dt * m.v;
    }
    for (const s of this.sheds) if (s.fell && s.flat < 1) s.flat = Math.min(1, s.flat + dt * 1.1);
    if (this.lines.length) {
      const puff = (this.fireT -= dt) <= 0; if (puff) this.fireT = 0.05;
      for (let i = this.lines.length - 1; i >= 0; i--) {
        const L = this.lines[i]; L.t += dt; const head = Math.min(L.l, L.t * 34), tail = Math.max(0, L.t - L.secs) * 34; if (tail >= L.l) { this.lines.splice(i, 1); continue; }
        if (L.hit && L.told < head) { L.told = Math.min(head, L.told + 12); const p = this._on(L, L.told); L.hit(p.x, p.z); }
        if (puff) { const s = L.t * 34 < L.l && Math.random() < 0.5 ? head : tail + (head - tail) * Math.random(), p = this._on(L, s); if (p.distanceToSquared(C.player.pos) < 5e7) { p.x += rnd(2.4); p.z += rnd(2.4); p.y = J.land(p.x, p.z) + 1.5; C._spawn?.(Math.random() < 0.72 ? 'fire' : 'soot', p, 2, 6 + Math.random() * 4, 1, Math.random() < 0.72 ? 0.7 + Math.random() * 0.4 : 4.5, 3, 9 + Math.random() * 5); } }
      }
    }
    if (this.live || this.sheds.length || this.drawn) { this.drawn = this.live > 0 || this.sheds.length > 0; behind('act3')?.layLife?.(this); }
  }
  release() { for (const m of this.men) m.on = false; this.live = 0; this.sheds.length = this.lines.length = 0; behind('act3')?.layLife?.(this); }
}
