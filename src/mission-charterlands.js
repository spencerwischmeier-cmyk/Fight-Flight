// What the ten missions of the eighth act share (src/mission-act8.js has the list; docs/AREAS.md, "Act 8, The Charterlands", the map and the story): where the places of the Charterlands are, and `Charterlands`, what every class
// of theirs may begin from: `Sand` of the third act (a part's own clock, places in his own lap of the world, marks, words said once) with this country's map, targets that stand exactly where they are told (on a wall: `y`), a word
// beside a mark, and the Fences (src/fence.js: a mission that says `fence: { stretches, level }` in its data has them shoot at him by themselves; `this.fence` is there for everybody and silent for the rest).
// No page in it: it runs in Node.   docs/CHARTER-MISSIONS.md
import * as THREE from 'three';
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { Road } from './rides.js';
import { SITES } from './weapon-data.js';
import { Fence } from './fence.js';
import { WIND } from './wind.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road, WIND };
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Metres from the middle of the country, x to the east and z to the south, and about how high the ground is there: docs/AREAS.md, "The map". LAND's AREA.places have the same names and places (a mission's `goal: { island: 'The Plinth' }`)
export const CHARTER = {
  'The Plinth': [9000, -2000, 240], Signet: [9000, -2000, 30], 'The Great Gate': [4850, -1500, 26], 'Treasury Station': [6600, -5000, 30], Overtime: [-2450, -7600, 34], 'The Line': [-3600, -7600, 34],
  Carry: [2450, -6700, 32], 'The Long Division': [-9000, -3300, 20], 'The Slot': [-17000, 13800, 90], 'Little Debt': [-6800, 3200, 40], 'Upper Debt': [-3200, 6600, 40], 'Lower Debt': [-600, 9800, 40], Tuppence: [4200, 10800, 40],
  'The Flats': [-2750, 15250, 36], 'Halfpenny Field': [-10400, 7600, 42], Halfpenny: [-9400, 6600, 42], 'Parade Field': [5200, 5400, 36], 'The Blotter': [13500, 8500, 24], 'The Mast': [-1500, -14500, 700], 'The Margin': [-15000, 1000, 160],
};
// The Quill from the forest to the plains, with its two arms round the island; the Main Line and the Payroll Line: [x, z, height of the water, or of the rail]
export const QUILL = [[-20480, -9800, 0], [-16500, -7600, 0], [-12500, -5200, 0], [-9000, -3300, 0], [-5600, -3600, 0], [-2200, -4400, 0], [1400, -3400, 0], [4400, -1700, 0], [6400, -1900, 0]];
export const QUILL_NORTH = [[6400, -1900, 0], [7000, -3000, 0], [7700, -3900, 0], [9000, -4300, 0], [10400, -3900, 0], [11300, -2700, 0], [12000, -1900, 0]], QUILL_SOUTH = [[6400, -1900, 0], [7000, -900, 0], [7700, 0, 0], [9000, 350, 0], [10400, 0, 0], [11300, -1200, 0], [12000, -1900, 0]], QUILL_EAST = [[12000, -1900, 0], [13800, -1500, 0], [16400, 400, 0], [20480, 1600, 0]];
export const MAIN_LINE = [[6600, -5000, 32], [2600, -6600, 34], [-2400, -5700, 36], [-6500, -5000, 40], [-9000, -3300, 60], [-14000, 800, 120], [-20480, 4200, 160]], PAYROLL = [[8250, -2000, 34], [4850, -1500, 32], [4600, 900, 38], [-17000, 13800, 60]];
export const OUTER_WALL = { x: 9000, z: -2000, r: 4200, high: 55 }, MIDDLE_WALL = { x: 9000, z: -2000, r: 2750, high: 70 }, GATE = { x: 4850, z: -1500, wide: 120, high: 90 }, PLINTH = { x: 9000, z: -2000, half: 750, high: 240, top: 570 }, SQUARE = { x: 9000, z: -2000, half: 450, y: 240 };
export const BELLS = [{ name: 'First', x: 6100, z: -4600 }, { name: 'Second', x: 7400, z: -5600 }, { name: 'Third', x: 9300, z: -5900 }, { name: 'Fourth', x: 11300, z: -5000 }, { name: 'Fifth', x: 12400, z: -2600 }, { name: 'Sixth', x: 11600, z: 700 }, { name: 'Big Margaret', x: 8800, z: 1600 }];
// The Fences: rings round the Plinth, each a belt 1,800 m deep (the towers one by one are LAND's: FENCES in src/areas/charter-plan.js)
export const RINGS = { first: 18500, second: 13000, third: 8000 };
// Where they come from (71) and what is under Overtime's roof (72)
export const THE_LINE = { x0: -4500, x1: -2700, z: -7600, wide: 150, high: 85 }, HOME_FIELD = { x: -10400, z: 7600, long: 3000, heading: 90 }, PARADE = { x: 5200, z: 5400, long: 2600, heading: 60 };
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('The Plinth')(x, z, y)
export const at = name => { const [gx, gz] = CHARTER[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];
// a line of points of the map (QUILL, MAIN_LINE ...) in metres from a goal, for a table's plan or a road
export const line = (pts, goal) => pts.map(p => [p[0] - CHARTER[goal][0], p[1] - CHARTER[goal][1], p[2] ?? 0]);

const _v = new THREE.Vector3();
export class Charterlands extends Sand {
  constructor(...a) { super(...a); this.mid = CHARTER[this.m.goal.island]; this.own = []; this.fence = new Fence(this, this.m.fence ?? null); if (this.was?.fence) this.fence.take(this.was.fence); this.wind = WIND; }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // below their barrels is where he ought to be: the word TERRAIN comes only when he's truly going into the ground, two and a half seconds before (main.js asks)
  get lowOk() { const P = this.C.player, v = P.vel?.y ?? 0, up = P.pos.y - this.land(P.pos.x, P.pos.z); return up > 14 && (v > -6 || up / -v > 2.5); }
  // what stands and moves there and has a name of its own in game.scenery, or null while it is missing: this.thing('signet')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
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
  update(dt, run) { super.update(dt, run); this.fence.update(dt, !run.over); }
  keep() { return { ...super.keep(), ...(this.fence.dark.size || this.fence.felled ? { fence: this.fence.keep() } : {}) }; }
  release() { super.release(); this.fence.release(); for (const k of this.pool0 ?? []) k.word = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}
