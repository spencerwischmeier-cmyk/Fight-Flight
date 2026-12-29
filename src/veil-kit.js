// What the last five missions of the fourth act share beside `Reed` (src/mission-delta.js): targets that stand exactly where they are told (in a hall, on a boat, on a roof), and a wingman who is there without being the mission's.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { Reed } from './mission-delta.js';
import { SITES } from './weapon-data.js';
import { FlyingBoat, glide } from './mission-drover.js';

const _v = new THREE.Vector3();
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Veil extends Reed {
  constructor(...a) { super(...a); this.own = []; }
  // Ground targets of the class's own: [{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z (metres from the goal), y (metres over the sea; none said: on the ground), k: numbers in place of the usual ones, h: heading }]. Each is { e, ...what was given, dead }.
  // The rules never hear of them (missions.js counts only what it put down itself): their points are a row of the class's
  stand(list) {
    const C = this.C, spots = list.map(w => { const q = this.here(w.x, w.z, 0, _v); return { kind: w.kind, x: q.x, z: q.z, heading: (w.h ?? 0) * 180 / Math.PI, calm: w.calm ?? false }; }), put = C.spawnSites?.(spots) ?? [];
    return put.map((e, i) => { const w = list[i]; if (w.k) { const K = { ...SITES[w.kind], ...w.k }; e.k = K; if (w.as) e.kind = w.as;          // (as: a kind with no picture of its own: src/sites.js draws nothing for it)
      e.size = K.size; e.score = K.score; e.hp = e.maxHp = Math.round(K.armour * (w.even ? 1 : C.level.armour)); } if (w.y != null) { e.base = w.y; e.tiltX = e.tiltZ = 0; e.pos.y = w.y + (e.k.aim ?? 6); } const r = { ...w, e, dead: false }; this.own.push(r); return r; });
  }
  // who of a list has just been destroyed: f(r) once for each
  fallen(list, f) { let n = 0; for (const r of list) { if (!r.dead && !r.hid && !r.e.alive) { r.dead = true; f?.(r); } if (!r.dead) n++; } return n; }
  // not in the fight at all: no box, no lock, no gun of its own
  hide(r, on = true) { if (!r || r.dead || on === !!r.hid) return; const e = r.e, C = this.C; r.hid = on; e.alive = !on; if (on) { e.on = false; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } } }
  // asleep (no reach) or awake
  sleep(r, on = true) { const e = r.e; if (on === !!r.sleeps) return; r.sleeps = on; if (on) { r.k0 = e.k; e.k = { ...e.k, gunRange: 0, flakRange: 0, mslRange: 0 }; } else if (r.k0) e.k = r.k0; }
  // The clouds that fall, rise and hang (src/north-white.js: white in the sun, blue in the shade), if there is a page: `look: 'snow'` in the mission's data
  get air() { if (!this.view && this.t > (this.airT ?? -1)) { this.airT = this.t + 1; this.view = this.tell.north?.(this.m) ?? null; } return this.view?.falls ?? null; }          // (asked again every second until it has come)
  // A mark with a word beside its distance, where the diamond alone does not say what is wanted (`words` in the mission's data: { 'Now': 'NOW' }); the pool is everybody's, so it is given back without them
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase), W = this.m.words; this.pool0 = pool; for (const k of marks) k.word = W?.[k.name] ?? null; return r; }
  smoke(p, k = 1, up = 9) { const C = this.C; C._spawn?.(Math.random() < 0.3 ? 'fire' : 'soot', p, 2 * Math.random(), up, 1, 3.2, 4 * k, 17 * k); }
  release() { super.release(); for (const k of this.pool0 ?? []) k.word = null; this.view?.remove?.(); this.view = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}

// Drover on a river that lies higher than the sea: src/mission-drover.js has him on the sea, at nought; here he is flown so many metres higher, and what he throws up with him. He comes in with the long water behind him, turns round on the
// spot while they climb in, and goes out the way he came
export class RiverBoat extends FlyingBoat {
  constructor(combat, o, tell) { const over = Object.create(combat), L = o.level; over._spawn = (k, p, ...a) => { p.y += L; const r = combat._spawn?.(k, p, ...a); p.y -= L; return r; }; super(over, o, tell); this.real = combat; this.level = L; this.round = o.round ?? true; }
  call(from = -7400) { const f = super.call(); if (!f) return; const [ux, uz] = this.run; this.s = from; f.pos.set(this.spot.x + ux * from, this.level + 420, this.spot.z + uz * from); this.real._pose?.(f); return f; }
  _fly(f, dt) {
    const C = this.real, L = this.level, [ux, uz] = this.run, s = (f.pos.x - this.spot.x) * ux + (f.pos.z - this.spot.z) * uz;
    if (this.stage === 'in' && s < -2600) { this.s = s; f.dist = f.pos.distanceTo(C.player.pos); f.state = 'transit'; f.low = 60; const a = Math.max(s + 1500, -2600); C._fly(f, this._to.set(this.spot.x + ux * a, L + glide(a) + 60, this.spot.z + uz * a), f.turn * 1.6, Math.min(150, Math.max(92, -s / 40)), dt); C._wear(f); this.v = f.speed; return; }
    if (this.stage === 'gone') { super._fly(f, dt); return; }
    const sat = this.stage === 'sat'; f.pos.y -= L; super._fly(f, dt); f.pos.y += L;
    if (this.round && sat) { const u = Math.min(1, Math.max(0, (this.sat - this.load * 0.45) / (this.load * 0.4))), a = Math.PI * u * u * (3 - 2 * u), c = Math.cos(a), n = Math.sin(a); f.fwd.set(ux * c - uz * n, f.fwd.y, uz * c + ux * n).normalize(); if (this.stage === 'run') { this.run = [-ux, -uz]; this.s = -this.s; f.fwd.set(-ux, 0, -uz); } }
    C._pose?.(f);
  }
}
