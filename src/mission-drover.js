// Drover One as a flying boat: how he comes in to a place on the water, sits there, and goes again (missions 12 and 14 of the campaign, src/mission-light.js and
// src/mission-raid.js). He is a friend of the fight's own (`f`), flown from here step by step, as the transports of Slow Freight are; on the water by hand, for the
// fight keeps everybody else out of the sea. src/mission-raft.js has the floats. No page in it: it runs in Node.
import * as THREE from 'three';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// Drover's way down and up again, by how far he has still to go to the raft (s, metres: negative before it): his height as he comes in, and what he
// keeps to on the water. Sums only.
const FLARE = 2600, TOUCH = 850, ON = 4.9;          // from here he glides by hand; here his keels touch; and how high he sits on his floats (src/mission-raft.js: their keels are 5.5 m under him)
export const glide = s => (s >= -TOUCH ? ON : s <= -FLARE ? 170 : ON + (170 - ON) * ((-s - TOUCH) / (FLARE - TOUCH)) ** 1.4);

export class FlyingBoat {
  // spot: where he comes to rest (a Vector3 somebody else keeps in the player's lap of the world); run: [x, z], the way he runs in; load: seconds he sits there;
  // away: { x, z }, the way he goes afterwards; armour; tell(news): 'down' (his keels touch), 'half' (half of his time there gone), 'load' (he begins his run), 'up' (off the water)
  constructor(combat, { spot, run, load, away, armour }, tell = () => {}) { this.C = combat; this.spot = spot; this.run = run; this.load = load; this.away = away; this.most = armour; this.tell = tell; this.stage = ''; this.s = 0; this.v = 0; this.sat = 0; this.wet = false; this.f = null; this.fly = (f, dt) => this._fly(f, dt); this._a = new THREE.Vector3(); this._to = new THREE.Vector3(); combat._friendKind?.('transport'); }          // (his shape is built now, not as he comes in)
  get alive() { return !!this.f?.alive; }
  // Drover comes: seven kilometres out on his run in, at five hundred metres; or, taken up again later, just off the water.
  call(up = false, whole = 1) {
    const C = this.C, [ux, uz] = this.run, f = C.spawnFriends?.(1, { aircraft: 'transport', bearing: 0, distance: 1200, hold: 999, quiet: true })?.[0]; if (!f) return;
    this._was = { k: f.k, name: f.name };
    f.k = { ...f.k, burner: false, brain: 'bomber', roll: 0.7, bank: 0.5 }; f.pilot = this.fly; f.name = 'Drover One'; f.tag = f.tagHit = null; f.after = 'none';
    f.maxHp = this.most; f.hp = this.most * (up ? Math.max(0.6, whole) : 1); f.turn = 0.09; f.flareT = 0; f.bank = 0;
    this.s = up ? 1900 : -7400; this.stage = up ? 'up' : 'in'; this.v = up ? 95 : 150;
    f.pos.set(this.spot.x + ux * this.s, up ? 160 : 520, this.spot.z + uz * this.s); f.fwd.set(ux, 0, uz); f.speed = this.v; f.vel.copy(f.fwd).multiplyScalar(this.v); C._pose?.(f);
    this.f = f; return f;
  }
  _fly(f, dt) {
    const C = this.C, [ux, uz] = this.run, r = this.spot; this.t = (this.t ?? 0) + dt; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 60;
    // flares when a missile is close, as the transports have them
    let near = 1e9; for (const m of C.missiles) if (m.alive && m.target === f) near = Math.min(near, m.pos.distanceTo(f.pos));
    if (near > 2400) f.flared = 0; else if ((f.flareT -= dt) <= 0 && near < 1300) { f.flareT = 2.2; f.flared++; C._flares?.(f.pos, f.vel, 1); }
    this.s = (f.pos.x - r.x) * ux + (f.pos.z - r.z) * uz;
    if (this.stage === 'in' && this.s < -FLARE) {
      const a = Math.max(this.s + 1500, -FLARE); C._fly(f, this._to.set(r.x + ux * a, glide(a) + (this.s < -4500 ? 260 : 60), r.z + uz * a), f.turn * 1.6, clamp(-this.s / 40, 92, 150), dt); C._wear(f); this.v = f.speed; return;
    }
    if (this.stage === 'gone') { C._fly(f, this._to.set(f.pos.x + this.away.x * 3000, 900, f.pos.z + this.away.z * 3000), f.turn, 170, dt); C._wear(f); return; }
    // from here he is flown by hand: down the last of the glide, along the water, still, and off it again
    const was = f.pos.y; let y = ON;
    if (this.stage === 'in') {
      const wet = this.s > -TOUCH; this.v = wet ? Math.max(4, Math.sqrt(Math.max(0, -this.s)) * 2.05) : Math.max(60, this.v - 2.2 * dt); y = glide(this.s);
      if (wet && !this.wet) { this.wet = true; this._splash(f, 1.6); this.tell('down'); }
      if (this.s > -14) { this.stage = 'sat'; this.v = 0; this.sat = 0; }
    } else if (this.stage === 'sat') {
      // (the water works at the floats: a little white at each, or he seems to stand over it)
      if ((this.foam = (this.foam ?? 0) - dt) <= 0) { this.foam = 0.28; const k = Math.random() < 0.5 ? -4.6 : 4.6, z = (Math.random() - 0.5) * 17; this._a.set(f.pos.x - f.fwd.z * k + f.fwd.x * z, 0.25, f.pos.z + f.fwd.x * k + f.fwd.z * z); C._spawn?.('foam', this._a, (Math.random() - 0.5) * 0.8, 0.15, (Math.random() - 0.5) * 0.8, 2.2, 1.2, 3.4); }
      const half = this.load / 2, w = this.sat; this.sat += dt; if (w < half && this.sat >= half) this.tell('half');
      if (this.sat >= this.load) { this.stage = 'run'; this.tell('load'); }
    } else {          // (the run, and the first of the climb)
      this.v = Math.min(118, this.v + (this.stage === 'run' ? 2.5 : 3.2) * dt);
      if (this.stage === 'run' && this.v > 66) { this.stage = 'up'; this.lift = this.s; this._splash(f, 1.2); this.tell('up'); }
      if (this.stage === 'up') { const u = Math.max(0, this.s - (this.lift ?? this.s - 1200)); y = ON + u * u / (u + 700) * 0.16; if (y > 150 || !(this.lift != null)) { this.stage = 'gone'; const l = Math.hypot(this.away.x, this.away.z) || 1; this.away.x /= l; this.away.z /= l; y = Math.max(y, f.pos.y); } }
    }
    const roll = this.v < 70 && y < ON + 1 ? 1 : 0, t = this.t;
    f.fwd.set(ux, 0, uz); f.pos.x += ux * this.v * dt; f.pos.z += uz * this.v * dt; f.pos.y = y + roll * (Math.sin(t * 1.15) * 0.45 + Math.sin(t * 0.71) * 0.25);
    f.speed = this.v; f.fwd.y = clamp((f.pos.y - was) / Math.max(this.v * dt, 0.05), -0.1, 0.16) + (y < 14 && this.v > 30 ? 0.05 : 0); f.fwd.normalize(); f.vel.copy(f.fwd).multiplyScalar(this.v); f.vel.y = 0; f.bank = roll * Math.sin(t * 0.83) * 0.045; C._pose?.(f);
    if (y < ON + 1 && this.v > 9 && (this.foam = (this.foam ?? 0) - dt) <= 0) { this.foam = 0.07; this._spray(f, Math.min(1, this.v / 60)); }
    C._wear(f);
  }
  _splash(f, k) { for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; this._a.set(f.pos.x - f.fwd.z * s * 4.6, 1, f.pos.z + f.fwd.x * s * 4.6); this.C._spawn?.('foam', this._a, f.vel.x * 0.5 - f.fwd.z * s * (12 + i * 2), 9 * k, f.vel.z * 0.5 + f.fwd.x * s * (12 + i * 2), 1.7, 3, 15 * k); } }
  _spray(f, k) { for (const s of [-1, 1]) { this._a.set(f.pos.x - f.fwd.x * 2 - f.fwd.z * s * 4.6, 0.8, f.pos.z - f.fwd.z * 2 + f.fwd.x * s * 4.6); this.C._spawn?.('foam', this._a, f.vel.x * 0.25 - f.fwd.z * s * 9 * k, 4 * k, f.vel.z * 0.25 + f.fwd.x * s * 9 * k, 1.5 + k, 2, 6 + 9 * k); } }

  // Seconds until he is off the water, about: what the readout counts down.
  left() {
    const s = -this.s, up = 28;
    if (this.stage === 'in') return (s > FLARE ? (s - FLARE) / 125 + 60 : s > TOUCH ? (s - TOUCH) / 70 + 34 : Math.sqrt(Math.max(s, 0)) * 0.98 + 4) + this.load + up;
    if (this.stage === 'sat') return this.load - this.sat + up;
    return Math.max(0, (66 - this.v) / 2.5);
  }
  release() { const f = this.f; if (f && this._was) { f.pilot = null; f.k = this._was.k; f.name = this._was.name; f.tag = f.tagHit = null; } this.f = null; }
}
