// What the ten missions of the fifth act share (src/mission-act5.js has the list; docs/AREAS.md, "Act 5, the Highstair", the map and the story): where the places of the Highstair are, and `Crag`, what every class of
// theirs may begin from: `Sand` of the third act (a part's own clock, places in his own lap of the world, marks, words said once) with the map of this country. No page in it: it runs in Node.
import { Sand, foe, pal, me, clamp, rnd, turned, DEG, O } from './mission-sand.js';
import { Road } from './rides.js';
export { foe, pal, me, clamp, rnd, turned, DEG, O, Road };

// Metres from the middle of the country, x to the east and z to the south, and the height of the ground (of the rails, for what is the line's) over the sea: docs/AREAS.md, "The map"
export const PEAKS = {
  Stairfoot: [-2200, 15500, 340], 'The Door': [1400, 8000, 560], Underledge: [-1300, 800, 860], 'The Harp': [-900, -3000, 1360], 'The Great Bore': [2400, -8000, 1900], 'High Halt': [3000, -12200, 2350],
  'The Elder': [-1500, -13500, 3850], 'The Widow': [6800, -11500, 3600], 'Third Step': [9200, -1800, 1520], Overwater: [8900, -200, 1290], 'Second Step': [9600, 4600, 1240], 'First Step': [8400, 10200, 1030], 'Dynamo Hall': [8200, 10900, 905],
  'Hollow Glen': [-12000, 10000, 620], Ironside: [-10800, 3200, 1000], 'Nine Bells': [-9800, -2400, 1900], 'Lantern Saddle': [-6000, -4200, 2050],
};
// The floor of the great valley from its mouth to its head, and of the others: [x, z, height]
export const STAIR = [[-1500, 20000, 300], [-2200, 15500, 340], [-600, 11500, 430], [1400, 8000, 560], [900, 4200, 700], [-1300, 800, 860], [-900, -3000, 1060], [1200, -6600, 1320], [2600, -9800, 1700]];
export const LADDER = [[9800, -8500, 2000], [9900, -6000, 1520], [9200, -1800, 1520], [8900, -200, 1290], [9000, 1200, 1240], [9600, 4600, 1240], [9800, 6000, 1030], [8400, 10200, 1030], [8200, 10900, 905], [6000, 14500, 520], [1200, 16800, 325]];
export const GLEN = [[-12000, 10000, 620], [-10800, 3200, 1000], [-9900, -500, 1180], [-9800, -2400, 1250], [-9000, -6500, 1600], [-4000, -11000, 2900]];
// A mission's data has its places in metres from its goal: this takes them from the map as it is written.  at('The Door')(x, z, y)
export const at = name => { const [gx, gz] = PEAKS[name]; return (x, z, y) => (y == null ? { x: x - gx, z: z - gz } : { x: x - gx, y, z: z - gz }); };
export const p2 = q => [q.x, q.z];
// a line of points of the map (STAIR, LADDER ...) in metres from a goal, for a table's plan or a road
export const line = (pts, goal) => pts.map(p => [p[0] - PEAKS[goal][0], p[1] - PEAKS[goal][1], p[2] ?? 0]);

export class Crag extends Sand {
  constructor(...a) { super(...a); this.mid = PEAKS[this.m.goal.island]; }
  _smoke() { this.smoked = true; }          // (the burning wells are the desert's)
  // metres from the country's middle, of a place in the world; and the other way
  map(p, out = {}) { out.x = p.x - this.goal.x + this.mid[0]; out.z = p.z - this.goal.z + this.mid[1]; out.x -= 65536 * Math.round(out.x / 65536); out.z -= 65536 * Math.round(out.z / 65536); return out; }
  world(x, z, y = 0, out) { return this.here(x - this.mid[0], z - this.mid[1], y, out); }
  // what stands and moves there and has a name of its own in game.scenery, or null while it is missing: this.thing('harp')
  thing(name) { return this.tell.scenery?.()?.[name] ?? null; }
}
