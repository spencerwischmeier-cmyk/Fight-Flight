// Two small things the missions of the second act share (src/mission-swell.js, src/mission-light.js): the enemy flights that have come for
// somebody other than the player, and turning one of them for home. No page in it: it runs in Node.
import { ROUSED, BOLD } from './mission-convoy.js';

// Each frame every one of them is kept on whoever it came for, until the player takes it on (a lock building on it, or a hit): then it
// turns on the player for a while. (As the transports' hunters in src/mission-convoy.js; here what they are after may be a ship.)
export class Hunters {
  constructor(combat) { this.C = combat; this.list = []; }
  add(e, prey) { this.list.push({ e, prey, hp: e.hp, roused: 0, free: 0 }); }
  has(e) { return this.list.some(h => h.e === e); }
  update(dt) {
    const C = this.C;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i], e = h.e;
      if (!e.alive || e.hp > h.hp || e.mood === 'home') { this.list.splice(i, 1); continue; }          // (gone, or its place in the fight given to another, or on its way home)
      if (e.hp < h.hp || (C.target === e && C.lock > 0.5)) { h.hp = e.hp; h.roused = ROUSED; h.free = 0; if (e.prey) { e.prey = null; e.preyT = 0; } }
      if ((h.roused -= dt) > 0 || !h.prey.alive) continue;
      e.prey = h.prey; e.preyT = 1;
      if ((h.free += dt) > BOLD) e.cooldown -= dt;          // (one nobody has troubled for a while settles down to it)
    }
  }
}

// Points for each enemy who is let go home: a little more than for a fighter shot down, so that mercy costs nobody a rank. And one who is shot while he is leaving is
// worth nothing at all: a row of its own on the debrief takes back what the fight gave for it. (J: a mission's class with `unkind`, how many, and `shame`, their points)
export const MERCY = 600;
export const shotLeaving = J => (J.unkind ? [['Shot while leaving', String(J.unkind), -J.shame]] : []);

// Turn an enemy jet for home, as one that has been hit too hard goes (src/wounded.js): low, straight, and gone once it is well clear.
// (x, z): the way it goes, any length. The news 'driven' says when it has left.
export function goHome(e, x, z) {
  const d = Math.hypot(x, z) || 1;
  e.prey = null; e.preyT = 0; e.mood = 'home'; e.moodT = 0; e.homeX = x / d; e.homeZ = z / d; e.jink = 0; e.mv = e.way = ''; e.twist = 0; e.low = 130; e.state = 'attack';
}

// Send `n` of a kind in at a place (x, y, z in the world), pointing along (fx, fz). Returns them.
export function sendAt(C, n, kind, x, y, z, fx, fz, hold = 8, gap = 60) {
  const P = C.player, dx = x - P.pos.x, dz = z - P.pos.z, F = P.fwd, d = Math.hypot(fx, fz) || 1; fx /= d; fz /= d;
  const list = C.spawn(n, { kind, hold, height: Math.max(y, 400), bearing: Math.atan2(dx * -F.z + dz * F.x, dx * F.x + dz * F.z) * 180 / Math.PI, distance: Math.max(700, Math.hypot(dx, dz)) });
  list.forEach((e, i) => { const s = (i - (list.length - 1) / 2) * gap; e.pos.set(x - fz * s, y + i * 12, z + fx * s); e.fwd.set(fx, 0, fz); e.speed = 190; e.vel.copy(e.fwd).multiplyScalar(190); });
  return list;
}
