// Tamarisk: the three old aircraft of the people who live in the desert, and how a mission of the third act has them in the sky (docs/MISSIONS.md, "Act three").
// They are the fight's own friends (combat.spawnFriends), in a shape of their own (src/tamarisk-shape.js), and mostly they fly themselves: they are slow, they know
// every stone, and they do not do what anybody expects. `Tamarisk` sends them, flies them along a way or round a place, and hands them over to the fight when they are to shoot.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { buildTamarisk, tamariskAnchors } from './tamarisk-shape.js';

export const TAMARISK = ['Tamarisk Lead', 'Tamarisk Two', 'Tamarisk Three'], SLOW = 150;          // (their speed, m/s: everybody else's is twice that)
// Their shape is put among the fight's kinds of friends before it is asked for one. (combat._friendKind finds it there.)
export function readyTamarisk(C) {
  if (C.friendMesh.tamarisk) return C.friendMesh.tamarisk; const A = tamariskAnchors(), mesh = C._many(buildTamarisk(), 6);
  C.jetMeshes.push(mesh); C.jet.scene.add(mesh); const F = C.friendMesh.tamarisk = { id: 'tamarisk', mesh, triangles: mesh.geometry.attributes.position.count / 3, anchors: A }; if (C.friendMids) C.friendMids.kinds.tamarisk = null; C.ends?.expect?.(F); return F;
}

const _g = new THREE.Vector3();
export class Tamarisk {
  // J: the mission's class (src/mission-sand.js: here(), land()); n: how many; hp: what each can take
  constructor(J, { n = 3, hp = 700, first = 0 } = {}) { this.J = J; this.C = J.C; this.n = n; this.hp = hp; this.first = first; this.list = []; this.way = null; this.leg = []; this.speed = SLOW; this.ring = null; this.fly = (f, dt) => this._fly(f, dt); }
  get alive() { let n = 0; for (const f of this.list) if (f.alive) n++; return n; }
  get lead() { return this.list[0]?.alive ? this.list[0] : null; }
  has(f) { return this.list.includes(f); }
  // In from a place (metres from the goal, h over the land there), pointing at another
  call(x, z, h, to = { x: 0, z: 0 }) {
    const C = this.C, J = this.J; readyTamarisk(C);
    this.list = C.spawnFriends?.(this.n, { aircraft: 'tamarisk', bearing: 0, distance: 3000, hold: 5, quiet: true }) ?? [];
    this.list.forEach((f, i) => {
      const k = i + this.first; f.num = i; f.name = TAMARISK[k]; f.tag = f.tagHit = null; f.hp = f.maxHp = this.hp; f.pilot = this.fly; f.off ??= new THREE.Vector3(); f.speed = this.speed;
      const p = J.here(x, z), dx = J.here(to.x, to.z).x - p.x, dz = J.here(to.x, to.z).z - p.z, l = Math.hypot(dx, dz) || 1, s = i === 0 ? 0 : i === 1 ? -1 : 1;
      f.pos.set(p.x - dx / l * Math.abs(s) * 60 - dz / l * s * 55, 0, p.z - dz / l * Math.abs(s) * 60 + dx / l * s * 55); f.pos.y = J.land(f.pos.x, f.pos.z) + h + i * 6; f.fwd.set(dx / l, 0, dz / l); f.vel.copy(f.fwd).multiplyScalar(f.speed); C._pose?.(f); this.leg[i] = 0;
    });
    return this.list;
  }
  // Fly these points in turn ([x, metres over the land, z] from the goal) and round again; or round a place at a distance; or go home; or fight as any friend does
  along(way, { loop = true, speed = SLOW } = {}) { this.way = way; this.loop = loop; this.ring = null; this.speed = speed; this.leg.fill(0); for (const f of this.list) if (f.alive) f.pilot = this.fly; }
  round(x, z, r = 900, h = 260, speed = SLOW) { this.ring = { x, z, r, h }; this.way = null; this.speed = speed; for (const f of this.list) if (f.alive) f.pilot = this.fly; }
  fight(after = 'jets') { for (const f of this.list) if (f.alive && f.pilot) { f.pilot = null; f.after = after; f.target = null; f.pickT = 0; } }
  // Who is coming for one of them? (a missile near enough: a flare, one at a time, as any aircraft; they have few)
  _fly(f, dt) {
    const C = this.C, J = this.J, i = f.num, P = C.player.pos; f.dist = f.pos.distanceTo(P); f.state = 'transit'; f.target = null; f.low = 30;
    let low = 200, x = 0, z = 0;
    if (this.ring) { const R = this.ring, a0 = J.here(R.x, R.z, 0, _g), a = Math.atan2(f.pos.z - a0.z, f.pos.x - a0.x) + 0.55, r = R.r * (1 + 0.16 * i); x = a0.x + Math.cos(a) * r; z = a0.z + Math.sin(a) * r; low = R.h + 25 * i; }
    else if (this.way) {
      let w = this.way[this.leg[i]]; J.here(w[0], w[2], 0, _g);
      if (Math.hypot(_g.x - f.pos.x, _g.z - f.pos.z) < 260) { if (this.leg[i] + 1 < this.way.length) this.leg[i]++; else if (this.loop) this.leg[i] = 0; else { this.round(w[0], w[2], 800, w[1]); return; } w = this.way[this.leg[i]]; J.here(w[0], w[2], 0, _g); }
      x = _g.x; z = _g.z; low = w[1];
    } else { x = f.pos.x + f.fwd.x * 3000; z = f.pos.z + f.fwd.z * 3000; low = 400; }
    const dx = x - f.pos.x, dz = z - f.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 420); let top = 0; for (const u of [0, 0.5, 1, 1.8]) top = Math.max(top, J.land(f.pos.x + dx / d * s * u, f.pos.z + dz / d * s * u));          // (the ground ahead of them, not the ground under the next mark: they fly with it)
    _g.set(f.pos.x + dx / d * s, top + low + 5 * Math.sin(J.t * 0.7 + i * 2), f.pos.z + dz / d * s); C._fly(f, _g, 0.55, this.speed, dt); C._wear(f);
  }
  home() { for (const f of this.list) if (f.alive) { f.pilot = null; f.home = true; f.target = null; } }
  release() { for (const f of this.list) { f.pilot = null; } this.list = []; this.way = this.ring = null; }
}
