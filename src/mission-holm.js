// What the ten missions of the sixth act share (src/mission-act6.js has the list; docs/AREAS.md, "Act 6, Smokeholm", the map and the story): where the places of Smokeholm are, and `Holm`, what every class of theirs may
// begin from: `Sand` of the third act (a part's own clock, places in his own lap of the world, marks, words said once) with this country's map, targets that stand exactly where they are told, a word beside a mark, and the
// heat (src/heat.js: it runs by itself in every mission whose class is a `Holm`). No page in it: it runs in Node.
import * as THREE from 'three';
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { Road } from './rides.js';
import { SITES } from './weapon-data.js';
import { Heat } from './heat.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road };
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Metres from the middle of the country, x to the east and z to the south, and the height of the ground over the sea: docs/AREAS.md, "The map". LAND's AREA.places have the same names
export const HOLM = {
  'Old Smoke': [-3800, -7600, 2100], 'The Thumb': [-6400, -6600, 1180], 'The Perch': [-6300, -6350, 1180], 'The Red Fall': [-1500, -4700, 700], 'First Fork': [300, -2700, 260], 'Second Fork': [900, -1700, 180], 'Third Fork': [1700, -600, 105],
  'Hissing Bay': [2600, 1900, 0], 'Number One': [1300, -3100, 290], 'Number Two': [2100, -1900, 200], 'Number Three': [3000, -700, 120], 'The Rows': [-600, -1500, 210], 'Hammer Quay': [4600, 2100, 6],
  'The Hearth': [5600, -6200, 60], 'The Grate': [5200, -4350, 60], 'The Cinders': [-8200, -2500, 100], 'The Seam': [-8250, -2800, 100], 'Black Strand': [-6850, 1800, 4], 'The Stokers': [-6800, 3900, 0], 'The Eyelet': [-2300, 3300, 0],
  'Lamb Holm': [-12500, 11500, 200], Greyling: [-12100, 12900, 8], Kiln: [14500, -3500, 640], 'The Basins': [-14500, -12000, 90], 'The Sisters': [3000, -17200, 380], 'The Shallows': [11500, 10800, 0],
};
// The river of lava from the mountain's foot to the sea, the crack over the Cinders, the beach, the way out of the Hearth, and the harbor's road: [x, z, height]
export const BURN = [[-2600, -5600, 900], [-1700, -4850, 800], [-1500, -4700, 700], [-1420, -4560, 560], [-800, -3900, 430], [300, -2700, 260], [900, -1700, 180], [1700, -600, 105], [2200, 700, 40], [2600, 1900, 0]];
export const SEAM = [[-10600, -4300, 120], [-9300, -3500, 110], [-8250, -2800, 100], [-7000, -2000, 90], [-5900, -1300, 80]];
export const SHORE = [[-10500, 900, 3], [-9000, 1450, 3], [-7000, 1850, 3], [-5000, 2300, 3], [-3200, 2700, 3]];
// The tongues of live lava that come down behind Black Strand and cross it into the sea, one between every two batteries, east to west, each from its mouth in the surf up to its head (LAND's, src/areas/fire-lines.js)
export const TONGUES = [[[-4540, 2280], [-4430, 1500], [-4300, 1010], [-4080, 480]], [[-5770, 1960], [-5600, 990], [-5490, 600], [-5380, 200]], [[-7050, 1700], [-6960, 760], [-6880, 100], [-6700, -500]], [[-8290, 1480], [-8190, 760], [-7990, 250], [-7850, -300]], [[-9530, 1240], [-9420, 500], [-9330, -60], [-9150, -560]]];
export const MORROW = [-6000, 17500];          // (where our carrier lies when a mission needs her)
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('Black Strand')(x, z, y)
export const at = name => { const [gx, gz] = HOLM[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];
// a line of points of the map (BURN, SEAM ...) in metres from a goal, for a table's plan or a road
export const line = (pts, goal) => pts.map(p => [p[0] - HOLM[goal][0], p[1] - HOLM[goal][1], p[2] ?? 0]);

const _v = new THREE.Vector3(), SOOT_ON = new Set(['gun', 'missile', 'radar', 'fuel']), SOOTY = Object.assign([0.42, 0.40, 0.41], { ash: true });          // (what stands on the black land has its dust on it, and the ground trodden round it is cinders: src/site-ground.js)
export class Holm extends Sand {
  constructor(...a) { super(...a); this.mid = HOLM[this.m.goal.island]; this.own = []; this.heat = new Heat(this); }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // what stands and moves there and has a name of its own in game.scenery, or null while it is missing: this.thing('volcano')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
  // Ground targets of the class's own: [{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z (metres from the goal), y (metres over the sea; none said: on the ground), k: numbers in place of the usual ones, as: a kind with no picture, h: heading }].
  // Each is { e, ...what was given, dead }. The rules never hear of them (missions.js counts only what it put down itself): their points are a row of the class's
  stand(list) {
    const C = this.C, spots = list.map(w => { const q = this.here(w.x, w.z, 0, _v); return { kind: w.kind, x: q.x, z: q.z, heading: (w.h ?? 0) * 180 / Math.PI, calm: w.calm ?? false }; }), put = C.spawnSites?.(spots) ?? [];
    return put.map((e, i) => { const w = list[i]; e.tint = w.as || !SOOT_ON.has(w.kind) ? null : SOOTY; if (w.k) { const K = { ...SITES[w.kind], ...w.k }; e.k = K; if (w.as) e.kind = w.as;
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
  update(dt, run) { super.update(dt, run); this.heat?.update(dt, !run.over); }
  release() { super.release(); this.heat?.release(); for (const k of this.pool0 ?? []) k.word = null; for (const r of this.own) { if (r.hid) { r.hid = false; r.e.alive = !r.dead; } if (r.e.alive) this.C.remove?.(r.e); } this.own.length = 0; }
}
