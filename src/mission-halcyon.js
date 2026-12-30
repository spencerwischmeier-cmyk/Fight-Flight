// What the ten missions of the seventh act share (src/mission-act7.js has the list; docs/AREAS.md, "Act 7, Halcyon", the map and the story): where the places of Halcyon are, and `Halcyon`, what every class of theirs may
// begin from: `Sand` of the third act (a part's own clock, places in his own lap of the world, marks, words said once) with this country's map, targets that stand exactly where they are told (on a roof: `y`), a word beside a
// mark, the city's lights (src/city-light.js) and the Hush (src/hush.js: it runs by itself in every mission whose class is a `Halcyon`). No page in it: it runs in Node.   docs/CITY-MISSIONS.md
import * as THREE from 'three';
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { Road } from './rides.js';
import { SITES } from './weapon-data.js';
import { Hush } from './hush.js';
import { CityLight, quarterAt, QUARTERS } from './city-light.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road, quarterAt, QUARTERS };
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Metres from the middle of the country, x to the east and z to the south, and the height of the ground over the sea: docs/AREAS.md, "The map". LAND's AREA.places have the same names
export const HALCYON = {
  'The Rond': [-1500, -3000, 12], 'The Spire': [-1500, -3000, 12], 'The Stacks': [-1500, -2400, 12], 'City Hall': [-1500, -5650, 12], 'Lull Park': [-1800, -7300, 14], 'The Glasshouse': [3400, -3300, 12], 'One Charter Place': [2050, -760, 12],
  Oldwater: [-6200, -1900, 8], 'The Old Lady': [-6200, -2300, 8], 'The Pier': [-4400, 500, 4], 'The Wheel': [-4400, 900, 4], Ironside: [7800, -400, 6], 'The Candlesticks': [7400, -3500, 8], 'Mercy Hill': [-6300, -7800, 240],
  'The Terraces': [7000, -9300, 280], Greenhead: [-10600, -2200, 300], 'Greenhead Light': [-9000, 2300, 30], 'Greenhead Point': [-7200, 3000, 20], 'Ironside Point': [5800, 3200, 20], 'Halcyon Bay': [-800, 2000, 0], 'Bell Island': [-600, 4200, 30],
  'The Long One': [-600, 3850, 0], 'Sandbar Field': [-11800, 6200, 4], 'Founders\' Landing': [700, -3000, 4], 'The Halo': [-600, -2800, 2700],
};
// The river from the hills to the bay, the bridges' line over the bay's mouth and its four towers, the freeway: [x, z, height]
export const LULL = [[2600, -20400, 0], [1800, -16500, 0], [2900, -13500, 0], [2200, -10800, 0], [400, -9000, 0], [300, -7200, 0], [1500, -5600, 0], [1400, -4200, 0], [900, -2900, 0], [1000, -1600, 0], [1000, -400, 0]];
export const LONG_ONE = { line: [[-7200, 3000, 80], [-5000, 3400, 80], [-2800, 3800, 80], [-600, 4200, 80], [1600, 3900, 80], [3800, 3550, 80], [5800, 3200, 80]], towers: [[-5000, 3400], [-2800, 3800], [1600, 3900], [3800, 3550]], deck: 80, high: 340, wide: 40 };
export const LOOP = [[-3850, -650, 40], [-3850, -5600, 40], [-1500, -5950, 40], [500, -5900, 40], [5300, -5700, 40], [5300, -800, 40], [3000, -650, 40], [1500, -500, 60], [-1500, -430, 40], [-3850, -650, 40]];
// The streets one can fly in (from wall to wall `wide`), where they cross (squares 420 m across), and the six bridges over the Lull with the way through under each
export const AVENUES = { 'First Avenue': { x: -3000, wide: 200 }, 'Founders\' Avenue': { x: -1500, wide: 240 }, 'Third Avenue': { x: 0, wide: 200 }, 'Market Street': { z: -1500, wide: 200 }, 'Cross Street': { z: -3000, wide: 200 }, 'North Street': { z: -4500, wide: 200 } };
export const CRESCENT = { x: 3400, z: -3300, r: 1100, wide: 220 };
export const SIX = [{ name: 'First', z: -1100, x: 1000, clear: 14 }, { name: 'Second', z: -2200, x: 955, clear: 62 }, { name: 'Third', z: -3500, x: 1130, clear: 52 }, { name: 'Fourth', z: -4900, x: 1450, clear: 52 }, { name: 'Fifth', z: -6300, x: 975, clear: 50 }, { name: 'Sixth', z: -9700, x: 1100, clear: 70 }];
export const MORROW = [-1000, 12500], CROWN = [-600, -2800];
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('The Rond')(x, z, y)
export const at = name => { const [gx, gz] = HALCYON[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];
// a line of points of the map (LULL, LONG_ONE.line ...) in metres from a goal, for a table's plan or a road
export const line = (pts, goal) => pts.map(p => [p[0] - HALCYON[goal][0], p[1] - HALCYON[goal][1], p[2] ?? 0]);

const _v = new THREE.Vector3();
export class Halcyon extends Sand {
  constructor(...a) { super(...a); this.mid = HALCYON[this.m.goal.island]; this.own = []; this.hush = new Hush(this); }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // what stands and moves there and has a name of its own in game.scenery, or null while it is missing: this.thing('city')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
  // The lights of the city, quarter by quarter (src/city-light.js): this.lights.set('mercy', 0, 6, [x, z]). In Node, or before the city stands, a set of their own
  get lights() { return this.thing('city')?.lights ?? (this._lights ??= new CityLight()); }
  // How a mission finds the city: { mercy: 0, all: 1 } (at once; no wave). Whatever it changes is put back when it ends
  lit(o) { const L = this.lights; if (o.all != null) for (const q of L.list) L.set(q.name, o.all, 0); for (const k in o) if (k !== 'all') L.set(k, o[k], 0); }
  // Ground targets of the class's own: [{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z (metres from the goal), y (metres over the sea, a roof's; none said: on the ground), k: numbers in place of the usual ones, as: a kind with no picture, h: heading }].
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
  // A mark with a word beside its distance, where the diamond alone does not say what is wanted (`words` in the mission's data: { Bell: 'BELL' }); the pool is everybody's, so it is given back without them
  mark(marks, pool, phase) { const r = super.mark(marks, pool, phase), W = this.m.words; this.pool0 = pool; for (const k of marks) k.word = W?.[k.name] ?? null; return r; }
  smoke(p, k = 1, up = 9) { const C = this.C; C._spawn?.(Math.random() < 0.3 ? 'fire' : 'soot', p, 2 * Math.random(), up, 1, 3.2, 4 * k, 17 * k); }
  update(dt, run) { super.update(dt, run); this._lights?.update(dt); this.hush.update(dt, !run.over); }
  release() { super.release(); this.hush.release(); this.thing('city')?.lights?.reset?.(); for (const k of this.pool0 ?? []) k.word = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}
