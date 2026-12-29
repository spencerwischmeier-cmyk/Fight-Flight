// What swims in the fourth act: fishing boats, longboats, barges, tugs and the Charter's gun boats (docs/MISSIONS.md, "Act four").
// A boat nobody has looked at is in nobody's list: no box, no lock, and the gun does not go off at it by itself. One that has shown its guns is one of the fight's own ground targets with numbers of its own and a
// place that moves (as the lorries of src/rides.js are), so boxes, locks, missiles and the gun find it with no code of their own. One that is innocent can be hurt by what he does near it: a missile that ends
// beside it, or his rounds going through it. Drawn by RIVER (`game.scenery.boats.put`, src/areas/delta-things*.js); while that is missing they are there all the same. No page in it: it runs in Node.
import * as THREE from 'three';
import { SITES } from './weapon-data.js';
import { Road } from './rides.js';

const none = SITES.fuel, gun = SITES.gun, deg = 180 / Math.PI, _v = new THREE.Vector3(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
// long: metres; what it is as a target; hurt: how much an innocent one stands (a missile beside it is 100)
export const CRAFT = {
  dugout: { long: 7, hurt: 20 }, fisher: { long: 11, hurt: 40 }, ferry: { long: 26, hurt: 90 },
  longboat: { long: 19, hurt: 50, k: { ...gun, afloat: true, id: 'longboat', name: 'Gun runner', many: 'gun runners', tag: 'GUNS', armour: 60, score: 200, radius: 13, aim: 2.5, burn: 12, blast: 1, chain: 0, chainHit: 0, gunRange: 1150, gunEvery: 0.19, gunHit: 2, flakRange: 0, flakEvery: 0, flakHit: 0 } },
  gunboat: { long: 34, hurt: 120, k: { ...gun, afloat: true, id: 'gunboat', name: 'Gun boat', many: 'gun boats', tag: 'GUN BOAT', armour: 130, score: 300, radius: 18, aim: 5, burn: 18, blast: 1.4, chain: 0, chainHit: 0, gunRange: 1700, gunEvery: 0.15, gunHit: 2.4, flakRange: 2500, flakEvery: 2.4, flakHit: 6 } },
  tug: { long: 21, hurt: 90, k: { ...none, afloat: true, id: 'tug', name: 'Tug', many: 'tugs', tag: 'TUG', armour: 70, score: 200, radius: 14, aim: 4, burn: 14, blast: 1.1, chain: 0, chainHit: 0 } },
  barge: { long: 58, hurt: 160, k: { ...none, afloat: true, id: 'barge', name: 'Barge', many: 'barges', tag: 'BARGE', armour: 170, score: 400, radius: 24, aim: 3.5, burn: 30, blast: 3, chain: 0, chainHit: 0 } },
};

export class Boats {
  constructor(J) { this.J = J; this.C = J.C; this.list = []; this.air = Array.from({ length: this.C.missiles?.length ?? 0 }, () => ({ on: false, p: new THREE.Vector3() })); this.gone = false; this.stir = 1; }
  // what: [{ kind, road, s, side, speed, theirs (true: somebody to shoot at once he is known), nets 0..1, deep 0..1, lamp, paint, crew, name, looked, stop }]; or { x, z, h } in place of a road, metres from the goal
  put(what) { return what.map(w => this._add(w)); }
  _add(w) {
    const K = CRAFT[w.kind], b = { kind: w.kind, K, road: w.road ?? null, s: w.s ?? 0, side: w.side ?? 0, sideTo: w.side ?? 0, speed: w.speed ?? 6, now: w.now ?? w.speed ?? 6, stop: w.stop ?? Infinity, x: w.x ?? 0, z: w.z ?? 0, h: w.h ?? 0, theirs: !!w.theirs, looked: !!w.looked, e: null, dead: false, out: false, hp: K.hurt, nets: w.nets ?? 1, deep: w.deep ?? 0.3, lamp: w.lamp ?? 0, wave: 0, burn: 0, down: 0, seen: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), y: 0, wait: 0, name: w.name ?? '', n: w.n ?? this.list.length, draw: null, armour: w.armour ?? 1, guns: w.guns ?? null, paint: w.paint ?? (this.list.length * 7) % 4, crew: w.crew ?? 1, roll: Math.random() * 6 };
    if (b.road) b.h = b.road.at(b.s).h; this.list.push(b); this._place(b, 0); return b;
  }
  _place(b, dt) {
    let { x, z } = b, h = b.h; if (b.road) { const p = b.road.at(b.s, this._p ??= {}); b.side += clamp(b.sideTo - b.side, -3.5 * dt, 3.5 * dt); h = p.h; x = p.x + Math.cos(h) * b.side; z = p.z - Math.sin(h) * b.side; b.x = x; b.z = z; }
    b.h = dt && b.road ? wrapPi(b.h + clamp(wrapPi(h - b.h), -0.35 * dt, 0.35 * dt)) : b.road ? h : b.h; this.J.here(x, z, 0, b.pos); if (dt === 0 || (b.lvT = (b.lvT ?? 0) - dt) <= 0) { b.lvT = 0.7; b.lv = this.J.land(b.pos.x, b.pos.z); if (dt === 0) b.y = b.lv; } b.y += clamp(b.lv - b.y, -2 * dt, 2 * dt); b.pos.y = b.y; b.fwd.set(-Math.sin(b.h), 0, -Math.cos(b.h)); b.vel.copy(b.fwd).multiplyScalar(b.now);
    const e = b.e; if (e) { e.base = b.y; e.pos.copy(b.pos); e.pos.y += e.k.aim; e.heading = b.h; e.fwd.copy(b.fwd); e.vel.copy(b.vel); }
  }
  // Into the fight with it (its guns are out): false while there is no room for another target
  arm(b) {
    if (b.e || b.dead || !b.K.k) return !!b.e; const e = this.C.spawnSites?.([{ kind: b.K.k.gunRange ? 'gun' : 'fuel', x: b.pos.x, z: b.pos.z, heading: b.h * deg, calm: false }])?.[0]; if (!e) return false;
    const k = b.guns ? { ...b.K.k, ...b.guns } : b.K.k; e.kind = k.id; e.k = k; e.size = 1; e.score = k.score; e.hp = e.maxHp = Math.round(k.armour * b.armour * (this.C.level.armour ?? 1)); e.hot = true; e.tiltX = e.tiltZ = 0; e.boat = b; b.e = e; b.looked = true; b.nets = 0; b.wave = 0; this._place(b, 0); return true;
  }
  // In the dark: still there and still the fight's, but with no box, no lock and no gun of its own until there is light on it again
  dark(b, on) { const e = b.e, C = this.C; if (!e || b.dead || !!b.dark === on) return; b.dark = on; if (on) { b.kept = e.hp; e.alive = false; e.on = false; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } } else { e.alive = true; e.hp = b.kept ?? e.hp; e.hot = true; } }
  // Out of the fight again, though it swims on (it has gone dark, or got away)
  off(b) { if (b.e) { if (b.dark) { b.dark = false; b.e.alive = true; } b.e.boat = null; this.C.remove?.(b.e); b.e = null; } }
  // One of the innocent is hurt: told to the class (`J.innocent(b, how)`) when it sinks, or the first time it is hit
  hurt(b, n, how) { if (b.dead || b.theirs && b.looked) return; b.hp -= n; if (b.hp > 0) return; this.sink(b); this.J.innocent?.(b, how); }
  sink(b, big = 1) { if (b.dead) return; b.dead = true; b.now = 0; b.speed = 0; b.burn = 1; if (!b.e?.wreck) { _v.copy(b.pos).setY(b.y + 3); this.C.groundBlast?.(_v, big, true); } }
  blast(p, reach, n) { if (this.safe > 0) return; for (const b of this.list) if (!b.dead && !b.out && (!b.theirs || !b.looked) && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < reach + b.K.long / 2 && p.y - b.y < 70) this.hurt(b, n, 'blast'); }
  _watch() {
    const C = this.C, M = C.missiles ?? []; for (let i = 0; i < M.length; i++) { const m = M[i], a = this.air[i]; if (!a) break; if (m.alive && m.mine) { a.on = true; a.p.copy(m.pos); } else if (a.on) { a.on = false; if (!m.alive) this.blast(a.p, this.J.m.near ?? 45, 100); } }
    for (const t of C.tracers?.items ?? []) { if (!t.alive || t.foe || t.by) continue; for (const b of this.list) { if (b.dead || b.out || b.e || (b.theirs && b.looked)) continue; const r = 3.5 + b.K.long * 0.3; if (Math.abs(t.pos.y - b.y - 2) < 14 && Math.abs(t.pos.x - b.pos.x) < r + 6 && Math.abs(t.pos.z - b.pos.z) < r + 6) { this.hurt(b, 7, 'gun'); break; } } }
  }
  // Is he so close and so low over it that the air behind him lays the boat over, and takes its awning and its nets along? (metres beside it, metres over the water)
  washed(b, wide = 105, high = 95) { const P = this.C.player; if (P.dead || P.pos.y - b.y > high) return false; const dx = P.pos.x - b.pos.x, dz = P.pos.z - b.pos.z; return dx * dx + dz * dz < wide * wide; }
  // Once a frame. lost(b): told once for each of theirs that is sunk
  update(dt, lost) {
    const D = this.J.thing('boats'), mid = this.J.mid; this._watch(); if (this.safe > 0) this.safe -= dt;          // (safe: seconds for which nothing harms the innocent: a second missile that has lost the tug it was meant for)
    for (const b of this.list) {
      if (b.e && !b.dead && !b.dark && !b.e.alive) { b.dead = true; b.now = 0; b.speed = 0; b.burn = 1; lost?.(b); }
      if (b.dead) { b.down = Math.min(1, b.down + dt / (b.kind === 'barge' ? 26 : 13)); b.burn = Math.max(0, 1 - Math.max(0, b.down - 0.55) / 0.45); if (!b.e) { b.smokeT = (b.smokeT ?? 0) - dt; if (b.smokeT <= 0 && b.down < 0.8 && b.pos.distanceToSquared(this.C.player.pos) < 36e6) { b.smokeT = 0.2; _v.copy(b.pos).setY(b.y + 3); this.C._spawn?.(Math.random() < 0.4 ? 'fire' : 'soot', _v, 1.5, 8, 1, 2.8, 3, 12); } } if (b.down >= 1) b.seen = false; }
      else if (!b.out) { const go = b.s < b.stop ? b.speed : 0; b.now += clamp(go - b.now, -2.2 * dt, 2.2 * dt); if (b.drive) b.drive(b, dt); else if (b.road) b.s += b.now * dt; else { b.x -= Math.sin(b.h) * b.now * dt; b.z -= Math.cos(b.h) * b.now * dt; } this._place(b, dt); }
      if (D) { const x = b.x + mid[0], z = b.z + mid[1]; let d = b.draw; if (!d && b.seen) { d = b.draw = D.put?.(b.kind, { x, z, h: b.h, v: b.now, deep: b.deep, lamp: b.lamp, paint: b.paint, nets: b.nets, crew: b.crew }) ?? null; } if (d) { d.x = x; d.z = z; d.h = b.h; d.v = b.now * this.stir; d.deep = b.deep; d.lamp = b.lamp; d.nets = b.nets; d.wave = b.wave; d.burn = b.burn; d.down = b.down; d.show = b.seen; } }
    }
  }
  left(f = b => b.theirs) { let n = 0; for (const b of this.list) if (!b.dead && !b.out && f(b)) n++; return n; }
  clear() { for (const b of this.list) { this.off(b); if (b.draw) { this.J.thing('boats')?.drop?.(b.draw); b.draw = null; } } this.list.length = 0; }
  release() { this.clear(); this.J.thing('boats')?.seafire?.(0); }
}
export { Road };
