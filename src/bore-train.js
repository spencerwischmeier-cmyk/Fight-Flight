// A train of BORE's missions (44 the goods train he hides behind, 49 the last train down): so many cars on the line, each true to it, with a pace it gets to and a place it stops at. What is seen of it is RAIL's (src/train*.js, `put` below); without him
// it is steam and lamps. Ours has three places in the fight that whoever comes for it can aim at, friends in nobody's list as Tamar's lorries are (src/rides.js). No page in it: it runs in Node.
import * as THREE from 'three';
import { LINE } from './areas/peaks-line.js';

const Q = {}, _v = new THREE.Vector3(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export class Cars {
  // s: where its front is; dir: 1 up the line, -1 down; v: metres a second; kinds: ['loco', 'coach', ...], front first; hp: what it can take (ours)
  constructor(J, { s, dir = 1, v = 50, kinds = ['loco'], long = 27, ours = false, hp = 0, name = 'The train' }) {
    this.J = J; this.C = J.C; this.s = s; this.dir = dir; this.v = v; this.want = v; this.pull = 3.4; this.stop = null; this.kinds = kinds; this.long = long; this.name = name; this.t = 0; this.steam = 0; this.hid = false; this.pos = new THREE.Vector3(); this.dark = 0;
    this.cars = kinds.map((kind, i) => ({ kind, off: (i + 0.5) * long, x: 0, y: 0, z: 0, heading: 0, pitch: 0, lit: true }));
    this.aims = ours ? [0, 0.45, 0.9].map((u, i) => ({ friend: true, ship: false, name, alive: true, dead: false, home: false, pilot: true, invuln: 0, hp: 1000, maxHp: 1000, hitT: 0, flared: 1, kills: 0, size: 1, target: null, k: { spoof: 0.35 }, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), heading: 0, base: 0, tiltX: 0, tiltZ: 0, car: Math.round(u * (kinds.length - 1)), n: i })) : [];
    this.hp = this.maxHp = hp; this.place();
  }
  get length() { return this.kinds.length * this.long; }
  get tail() { return this.s - this.dir * this.length; }
  place() {
    for (const c of this.cars) { const p = LINE.at(this.s - this.dir * c.off, Q); c.x = p.x; c.y = p.y; c.z = p.z; c.heading = p.heading + (this.dir < 0 ? Math.PI : 0); c.pitch = p.pitch * this.dir; }
    const f = LINE.at(this.s, Q); this.J.world(f.x, f.z, f.y + 5, this.pos);
    for (const e of this.aims) { const c = this.cars[e.car]; this.J.world(c.x, c.z, c.y + 4, e.pos); e.heading = c.heading; e.fwd.set(-Math.sin(c.heading), 0, -Math.cos(c.heading)); e.vel.copy(e.fwd).multiplyScalar(this.v); e.base = c.y; }
  }
  // once a frame. `stop`: the place on the line it has to stand before (null: none)
  update(dt) {
    this.t += dt; let to = this.want; if (this.stop != null) { const d = (this.stop - this.s) * this.dir; to = d <= 0 ? 0 : Math.min(to, Math.sqrt(2 * 5 * Math.max(0, d - 2))); if (d <= 1) this.v = 0; }
    this.v += clamp(to - this.v, -9 * dt, this.pull * dt); if (this.v < 0.05 && to < 0.1) this.v = 0; this.s = clamp(this.s + this.dir * this.v * dt, 0, LINE.length); this.place();
    // whatever hit one of its places in the fight has hit all of it
    let lost = 0; for (const e of this.aims) { lost += 1000 - e.hp; e.hp = 1000; e.alive = this.hp > 0 && !this.hid; } if (lost > 0) this.hurt(lost);
    this.show(dt); return lost;
  }
  hurt(n) { if (this.hp <= 0) return; this.hp = Math.max(0, this.hp - n); this.hurtT = 1.2; this.onHurt?.(n); }
  // steam from the locomotive, and the lamps along its side
  show(dt) {
    const T = this.put ??= this.J.thing('trains')?.lend?.(this) ?? null; if (T || this.hid) return; const C = this.C; if ((this.steam -= dt) > 0) return; const far = C.player.pos.distanceToSquared(this.pos); if (far > 1e8) return; this.steam = this.v > 6 ? 0.09 : 0.3; const c = this.cars[0]; this.J.world(c.x, c.z, c.y + 9, _v); C._spawn?.('foam', _v, 0.5, 9, 0.5, 4.5, 3.5, 24);
  }
  glow(S, cam) {
    if (this.hid) return; const face = this.cars[0]; for (let i = 0; i < this.cars.length; i++) { const c = this.cars[i], h = c.heading, s = Math.sin(h), k = Math.cos(h); if (!c.lit) continue; this.J.world(c.x, c.z, c.y, _v); const d = _v.distanceTo(cam); if (d > 9000) continue; const z = Math.max(1.1, d * 0.0024);
      if (c === face) { _v.x -= s * this.long * 0.5; _v.z -= k * this.long * 0.5; _v.y += 6; S.add(_v, z * 2.4, 22, 19, 13, 0, 0, 0); } else if (c.kind === 'coach') for (const u of d < 1600 ? [-0.3, 0, 0.3] : [0]) { const x = _v.x, y = _v.y, w = _v.z; _v.x += s * this.long * u; _v.z += k * this.long * u; _v.y += 4.5; S.add(_v, z, 7, 4.8, 2.2, 0, 0, 0); _v.set(x, y, w); } }
  }
  remove() { this.J.thing('trains')?.back?.(this); this.put = null; for (const e of this.aims) e.alive = false; }
}
