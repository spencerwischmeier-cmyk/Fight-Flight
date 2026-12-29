// What some missions of the fifth act need beside `Crag` (src/mission-peaks.js): `High`: targets that stand, or fly, exactly where they are told, a word beside a mark, the clouds of snow. (What `Veil` in src/veil-kit.js is to the
// fourth act; that one brings the delta's rivers with it, and nobody here should fetch those.) No page in it: it runs in Node.
import * as THREE from 'three';
import { Crag } from './mission-peaks.js';
import { SITES } from './weapon-data.js';
export { PEAKS, at, p2, line, foe, pal, me, clamp, rnd, turned, DEG, O, Road } from './mission-peaks.js';
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const _v = new THREE.Vector3();
export class High extends Crag {
  constructor(...a) { super(...a); this.own = []; }
  // Ground targets of the class's own: [{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z (metres from the goal), y (metres over the sea; none said: on the ground), k: numbers in place of the usual ones, as: a kind with no picture, h: heading }].
  // Each is { e, ...what was given, dead }. The rules never hear of them (missions.js counts only what it put down itself): their points are a row of the class's
  stand(list) {
    const C = this.C, spots = list.map(w => { const q = this.here(w.x, w.z, 0, _v); return { kind: w.kind, x: q.x, z: q.z, heading: (w.h ?? 0) * 180 / Math.PI, calm: w.calm ?? false }; }), put = C.spawnSites?.(spots) ?? [];
    return put.map((e, i) => { const w = list[i]; if (w.k) { const K = { ...SITES[w.kind], ...w.k }; e.k = K; if (w.as) e.kind = w.as;
      e.size = K.size; e.score = K.score; e.hp = e.maxHp = Math.round(K.armour * (w.even ? 1 : C.level.armour)); } if (w.y != null) { e.base = w.y; e.tiltX = e.tiltZ = 0; e.pos.y = w.y + (e.k.aim ?? 6); } const r = { ...w, e, dead: false }; this.own.push(r); return r; });
  }
  // who of a list has just been destroyed: f(r) once for each; how many are left
  fallen(list, f) { let n = 0; for (const r of list) { if (!r.dead && !r.hid && !r.e.alive) { r.dead = true; f?.(r); } if (!r.dead) n++; } return n; }
  // not in the fight at all: no box, no lock, no gun of its own. (Its place is lent out meanwhile: lay everything of a part before anything is hidden)
  hide(r, on = true) { if (!r || r.dead || on === !!r.hid) return; const e = r.e, C = this.C; r.hid = on; e.alive = !on; if (on) { e.on = false; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; } } }
  // asleep (no reach) or awake
  sleep(r, on = true) { const e = r.e; if (on === !!r.sleeps) return; r.sleeps = on; if (on) { r.k0 = e.k; e.k = { ...e.k, gunRange: 0, flakRange: 0, mslRange: 0 }; } else if (r.k0) e.k = r.k0; }
  // The clouds of snow that fall, rise and hang (src/north-white.js), if there is a page: `look: 'snow'` in the mission's data. Asked again every second until it has come
  get air() { if (!this.view && this.t > (this.airT ?? -1)) { this.airT = this.t + 1; this.view = this.tell.north?.(this.m) ?? null; } const F = this.view?.falls ?? null; if (F && !F.live) F.live = 1; return F; }          // (live: or a cloud that nothing fell with is never begun, src/north-white.js `busy`)
  // A mark with a word beside its distance, where the diamond alone does not say what is wanted (`words` in the mission's data: { Bell: 'BELL' }); the pool is everybody's, so it is given back without them
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase), W = this.m.words; this.pool0 = pool; for (const k of marks) k.word = W?.[k.name] ?? null; return r; }
  smoke(p, k = 1, up = 9) { const C = this.C; C._spawn?.(Math.random() < 0.3 ? 'fire' : 'soot', p, 2 * Math.random(), up, 1, 3.2, 4 * k, 17 * k); }
  release() { super.release(); for (const k of this.pool0 ?? []) k.word = null; this.view?.remove?.(); this.view = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}
