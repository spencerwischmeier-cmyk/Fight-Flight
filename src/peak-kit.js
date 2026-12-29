// What the missions of the fifth act share (docs/AREAS.md, "Act 5, the Highstair"): where the places of the mountains are, and `High`, what a class of theirs may begin from: `Sand` of the third act (a part's own clock, places in his own lap of
// the world, marks, words said once) with what `Reed` and `Veil` gave the fourth: the country's own metres, targets that stand (or move) exactly where they are told, a word beside a mark. Nothing of the delta is fetched for it.
// No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { SITES } from './weapon-data.js';
import { Road } from './rides.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road };

// Metres from the middle of the country, x to the east and z to the south, and how high the ground is there (the lead's plan: they stand)
export const PEAKS = {
  Stairfoot: [-2200, 15500, 340], 'Old Nine': [1400, 8000, 560], 'The Door': [1400, 8000, 560], Underledge: [-1300, 800, 860], 'The Harp': [-900, -3000, 1060], 'High Halt': [3000, -12200, 2350], 'The Elder': [-1500, -13500, 3850], 'The Widow': [6800, -11500, 3600],
  'Third Step': [9200, -1800, 1520], Overwater: [8900, -200, 1290], 'Second Step': [9600, 4600, 1240], 'First Step': [8400, 10200, 1030], 'Dynamo Hall': [8200, 10900, 905], 'Hollow Glen': [-12000, 10000, 620], Ironside: [-10800, 3200, 1000],
  'Nine Bells': [-9800, -2400, 1900], 'Lantern Saddle': [-6000, -4200, 2050], 'The Great Bore': [2400, -8000, 1900],
};
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('Nine Bells')(x, z, y)
export const at = name => { const [gx, gz] = PEAKS[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const _v = new THREE.Vector3();
export class High extends Sand {
  constructor(...a) { super(...a); this.mid = PEAKS[this.m.goal.island] ?? [0, 0]; this.own = []; }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // what stands and moves there (game.scenery), or null while it is missing: this.thing('bells')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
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
  get air() { if (!this.view && this.t > (this.airT ?? -1)) { this.airT = this.t + 1; this.view = this.tell.north?.(this.m) ?? null; } return this.view?.falls ?? null; }
  // A mark with a word beside its distance, where the diamond alone does not say what is wanted (`words` in the mission's data: { Bell: 'BELL' }); the pool is everybody's, so it is given back without them
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase), W = this.m.words; this.pool0 = pool; for (const k of marks) k.word = W?.[k.name] ?? null; return r; }
  smoke(p, k = 1, up = 9) { const C = this.C; C._spawn?.(Math.random() < 0.3 ? 'fire' : 'soot', p, 2 * Math.random(), up, 1, 3.2, 4 * k, 17 * k); }
  release() { super.release(); for (const k of this.pool0 ?? []) k.word = null; this.view?.remove?.(); this.view = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}
