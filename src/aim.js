// A touch of help with the gun, close up. Nothing here steers: while an enemy is in gun range and near the nose, part of the way
// it is drifting across the sky is taken off the player's hands, so the nose keeps up with it and the stick is left with the
// fine part. A target that is not moving across gets no help at all, and the nose is never pulled toward one. How much is
// taken off goes by the level (half as much with Expert controls). Hands off the stick, or steering away from the enemy: no help either. Plain numbers: tools/aimtest.node.mjs flies it, with and without.
import * as THREE from 'three';

// share: how much of the drift. within: full help this near the nose, none beyond `out` (radians). range: metres. most: radians a second.
const DEG = Math.PI / 180;
export const AIM = { share: { easy: 0.5, normal: 0.34, hard: 0.15 }, expert: 0.5, within: 6 * DEG, out: 13 * DEG, near: 900, range: 1250, shot: 1050, most: 14 * DEG, up: 5, down: 9 };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _d = new THREE.Vector3(), _w = new THREE.Vector3();

export class Aim {
  constructor() { this.who = null; this.k = 0; this.was = new THREE.Vector3(); this.turn = new THREE.Vector3(); }

  // Where a round has to be sent to meet e, as a unit vector: what the gunsight's ring marks.
  _lead(out, e, flight) {
    const p = flight.pos, v = flight.path, s = flight.speed, t = e.dist / AIM.shot, u = e.vel;
    return out.set(e.pos.x + u.x * t - v.x * s * t - p.x, e.pos.y + u.y * t - v.y * s * t - p.y, e.pos.z + u.z * t - v.z * s * t - p.z).normalize();
  }

  // Once a frame, before the jet is moved: sets flight.carry, the small turn (radians, about the world's axes) this frame gets.
  step(dt, flight, enemies, level, off = false) {
    const f = flight.forward, turn = this.turn.set(0, 0, 0);
    let best = null, far = AIM.out;
    if (!off && !flight.stalled) for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || !(e.dist < AIM.range) || !e.vel) continue;
      const a = Math.acos(Math.min(1, this._lead(_d, e, flight).dot(f)));
      if (a - (e === this.who ? 2 * DEG : 0) < far) { far = a; best = e; }          // (the one being helped with keeps a little preference)
    }
    if (best !== this.who) { this.who = best; this.k = 0; if (best) this._lead(this.was, best, flight); }
    else if (best) {
      const now = this._lead(_d, best, flight), a = Math.acos(Math.min(1, now.dot(f)));
      const want = (AIM.share[level] ?? AIM.share.normal) * (1 - smooth(AIM.within, AIM.out, a)) * (1 - smooth(AIM.near, AIM.range, best.dist));
      this.k += (want - this.k) * (1 - Math.exp(-dt * (want > this.k ? AIM.up : AIM.down)));      // (it comes in and goes out over a fifth of a second)
      _w.crossVectors(this.was, now);                         // how it has moved across the sky since the last frame, as a turn
      const l = _w.length(), most = AIM.most * dt;
      if (l > 1e-7 && l < 0.2) {                              // (a leap, a respawn say, is not a drift)
        // what the stick asks for (right and up, 1 is all of it), and how much of that goes the same way as the help would
        const sx = flight.assist ? flight.cx : flight.cyaw, sy = flight.cy, same = (sx * -_w.y + sy * _w.dot(flight.right)) / l;
        const hand = smooth(0.03, 0.16, Math.hypot(sx, sy)) * (1 - smooth(0.12, 0.5, -same)) * (flight.assist ? 1 : AIM.expert);
        turn.copy(_w).multiplyScalar(this.k * hand * Math.min(1, most / l));
      }
      this.was.copy(now);
    }
    flight.carry = turn.lengthSq() > 0 ? turn : null;
  }
}
