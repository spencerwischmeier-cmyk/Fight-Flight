// The Thousand Mouths, the country of act 4: a first rough form to see the great land's rivers, forests, falls and mist on (LAND, round 34). Its shape is delta-shape.js, its things delta-things.js. ?area=delta shows it; no page of the game
// leads there yet (areas.js: `ready` false). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, ground, water, mist, Shape, PLACES, COURSES, TEETH, roofAt, bankAt, inAt } from './delta-shape.js';
import { SKY } from './delta-sky.js';
import { under, hold, atDoor } from './delta-cave.js';          // (the hall behind the Long Veil)
export { COURSES };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const AREA = {
  id: 'delta', name: 'The Thousand Mouths', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,
  water, river: { colour: [0.112, 0.077, 0.038], foam: [0.52, 0.48, 0.41], trees: 27 },
  mist, mistHigh: 50, mistBy: { dawn: 0.8, dusk: 0.5, noon: 0.10, overcast: 0.38, mist: 0.6, storm: 0.5, night: 0.7, rainbow: 0.6, front: 0.4 },
  grounds: [
    { name: 'forest', colour: [0.046, 0.083, 0.022], picture: 'crowns', scale: 160 },
    { name: 'rock', colour: [0.26, 0.24, 0.20], picture: 'rock', scale: 26 },
    { name: 'grass', colour: [0.105, 0.135, 0.040], picture: 'grass', scale: 12, strong: 1, patchy: 1.4 },
    { name: 'mud', colour: [0.190, 0.118, 0.060], picture: 'stone', scale: 17, strong: 0.45, patchy: 1.2 },
  ],
  under, hold,
  strata: null, sky: SKY, rim: 'land', rimGround: [1, 0, 0.10, 0],
  places: PLACES, tall: TEETH.map(t => [t[0], t[1], t[2] + 40]),
  ways: COURSES.map(c => ({ kind: 'river', line: c.points.map(p => [p[0], p[1]]) })),
  things: function* (kit) { let made = null; yield import('./delta-things.js').then(m => { made = m; }); yield* made.build(kit); let cave = null; yield import('./delta-cave-rock.js').then(m => { cave = m; }); yield* cave.buildCave(kit); },          // (the hall behind the Long Veil)
  scatter: [
    { kind: 'crown', per: 12.5, size: [10, 23], reach: 1200, where: (x, z) => { const s = bankAt(x, z); return s > 26 || atDoor(x, z) ? 0 : Math.max(roofAt(x, z) * 1.02, s > -22 ? smooth(14, 0, s) : 0); } },
    { kind: 'palm', colour: [0.034, 0.052, 0.015], per: 26, size: [6, 10], reach: 900, where: (x, z) => { const s = bankAt(x, z), c = inAt(x, z); return s > -6 ? 0 : 0.8 * smooth(-60, -14, s) * smooth(-6, -12, s) + (c > 10 && c < 160 ? 0.7 : 0); } },
    { kind: 'tuft', per: 8, colour: [0.060, 0.082, 0.024], size: [2.2, 5], reach: 420, where: (x, z) => { const s = bankAt(x, z); return s > -1 || s < -900 ? 0 : 0.95 * smooth(-22, -8, s) + 0.5 * (1 - roofAt(x, z)) * smooth(-900, -30, s); } },
  ],
};
