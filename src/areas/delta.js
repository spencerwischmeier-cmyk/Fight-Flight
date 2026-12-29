// The Thousand Mouths, the country of act 4: a first rough form to see the great land's rivers, forests, falls and mist on (LAND, round 34). Its shape is delta-shape.js, its things delta-things.js. ?area=delta shows it; no page of the game
// leads there yet (areas.js: `ready` false). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, ground, water, mist, Shape, PLACES, COURSES, TEETH, roofAt, bankAt, inAt, beachAt } from './delta-shape.js';
import { noise } from './desert-shape.js';
import { SKY } from './delta-sky.js';
import { under, hold, atDoor } from './delta-cave.js';          // (the hall behind the Long Veil)
export { COURSES };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const AREA = {
  id: 'delta', name: 'The Thousand Mouths', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,
  water, river: { colour: [0.118, 0.083, 0.044], foam: [0.50, 0.46, 0.38], trees: 38, lip: 302,
    // (the Black Water and what feeds it is clear and dark as tea; where it comes into the Amber the two run side by side for a mile)
    dark: [0.016, 0.0115, 0.0060], darkAt: 'smoothstep(180.0, -180.0, land.x + 5200.0 - (land.y + 8800.0) * 0.175 + 700.0 * (mid - 0.5) + 260.0 * r2.x) * smoothstep(3400.0, 1500.0, land.y + 500.0 * (mid - 0.5)) * smoothstep(-9300.0, -8800.0, land.y + 30000.0 * step(land.x, -9500.0))' },
  mist, mistHigh: 50, mistBy: { dawn: 0.95, dusk: 0.55, noon: 0.12, overcast: 0.40, mist: 0.8, rain: 0.75, storm: 0.5, deluge: 0.5, night: 0.7, rainbow: 0.6, front: 0.4 },
  grounds: [
    { name: 'forest', colour: [0.040, 0.061, 0.020], picture: 'crowns', scale: 240 },
    { name: 'rock', colour: [0.26, 0.24, 0.20], picture: 'rock', scale: 26 },
    { name: 'grass', colour: [0.060, 0.066, 0.027], picture: 'grass', scale: 12, strong: 1, patchy: 1.4 },
    { name: 'mud', colour: [0.190, 0.118, 0.060], picture: 'stone', scale: 17, strong: 0.45, patchy: 1.2 },
  ],
  trees: ['art/delta-roof.webp', 'art/delta-heads.webp'],      // (tools/bakejungle.py)
  strata: null, sky: SKY, rim: 'land', rimGround: [1, 0, 0.10, 0],
  places: PLACES, tall: TEETH.map(t => [t[0], t[1], t[2] + 40]),
  ways: COURSES.map(c => ({ kind: 'river', line: c.points.map(p => [p[0], p[1]]) })),
  things: function* (kit) { let made = null, air = null; yield Promise.all([import('./delta-things.js').then(m => { made = m; }), import('./delta-air.js').then(m => { air = m; })]); yield* made.build(kit); yield* air.build(kit); },      // (what stands there: RIVER's; what steams there)
  scatter: [
    { kind: 'crown', per: 12.5, size: [11, 24], reach: 1250, where: (x, z) => { const s = bankAt(x, z); return s > -9 ? 0 : roofAt(x, z) * 1.02; } },
    { kind: 'giant', per: 64, size: [30, 46], reach: 2600, where: (x, z) => { const s = bankAt(x, z); return s > -24 ? 0 : 0.5 * smooth(0.8, 1, roofAt(x, z)) * smooth(60, 700, inAt(x, z)) * (0.35 + 0.65 * smooth(-0.1, 0.3, noise(x / 420, z / 420 + 7))); } },
    { kind: 'palm', colour: [0.034, 0.052, 0.015], per: 24, size: [6.5, 11], reach: 900, where: (x, z) => { const s = bankAt(x, z), c = inAt(x, z), r = roofAt(x, z); return s > -6 ? 0 : 0.8 * smooth(-60, -14, s) * smooth(-6, -12, s) + (r > 0.04 && r < 0.8 ? 0.55 : 0) + (c > 10 && c < 160 ? 0.7 : 0); } },
    { kind: 'bank', per: 10.5, size: [13, 22], reach: 1000, where: (x, z) => { const s = bankAt(x, z); return s > 34 || s < -34 || beachAt() ? 0 : 0.42; } },
  ],
};
// The hall behind the Long Veil (VEIL): a hole in the mountain for whoever asks from inside it, its skin of rock, and nothing that grows round its door in the cliff
AREA.under = under; AREA.hold = hold;
{ const things = AREA.things; AREA.things = function* (kit) { yield* things(kit); let cave = null; yield import('./delta-cave-rock.js').then(m => { cave = m; }); yield* cave.buildCave(kit); }; }
for (const s of AREA.scatter) if (s.kind === 'crown' || s.kind === 'giant') { const where = s.where; s.where = (x, z, h, k) => (atDoor(x, z) ? 0 : where(x, z, h, k)); }
