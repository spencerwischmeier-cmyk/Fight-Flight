// The Cinnabar, the country of act 3 (docs/AREAS.md has its map and the contract for a country). Its shape is desert-shape.js, its things desert-things.js, its storm dust.js.
// Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { over } from './desert-arch-shape.js';
import { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, LINE, LONG, ARCH, water, bareness, hollow, canyonAt, saltOut, duneIn, wayAt, inland, noise, TILT, SALT } from './desert-shape.js';
export { height, Shape, PLACES, WELLS, PILLARS, FIELD, PATIENCE, JETTIES, ROADS, RAIL, ARCH, SALT, canyonAt, wayAt, water };
export const CANYON = { line: LINE, long: LONG };          // line: [x, z, half the width of its floor, metres from the mouth, height of the floor], a point every 60 m

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// How much of each of the four grounds lies at a point: sand, rock, gravel, salt. `slope`: metres up for each metre along (0: level)
const c0 = { side: 0, along: 0 };
export function ground(x, z, h, slope, out) {
  let sand = 0, rock = 0, salt = 0;
  const dx = x - 11000, dz = z - 7500;
  if (dx * dx + dz * dz < 4.6e7) { const o = saltOut(x, z) + 90 * noise(x / 170, z / 170); salt = smooth(60, -190, o); if (salt >= 1) { out[0] = out[1] = out[2] = 0; out[3] = 1; return out; } }
  const patch = noise(x / 900 + 0.0016 * z, z / 420 + 90) + 0.5 * noise(x / 260, z / 150 + 12);      // sheets of sand, drawn out by the wind
  sand = Math.max(smooth(0.16, 0.5, patch) * 0.75, smooth(0.35, 0.62, water(x, z)) * 0.95, smooth(0.6, 3, hollow(x, z)) * 0.9);
  const ex = x - 13500, ez = z + 9500; if (ex * ex + ez * ez < 6.8e7) sand = Math.max(sand, smooth(0.02, 0.35, duneIn(x, z)));
  if (h < 14) sand = Math.max(sand, smooth(9, 2.5, h));    // the beach
  canyonAt(x, z, c0); if (Math.abs(c0.side) < 420 && c0.along > -4000) sand = Math.max(sand, smooth(420, 160, Math.abs(c0.side)) * 0.8);
  const bare = bareness(x, z);
  rock = Math.max(smooth(0.34, 0.72, slope + 0.16 * noise(x / 90, z / 90)), bare * smooth(0.02, 0.2, slope) * 0.8, bare * 0.45);
  const ex2 = ex * ex + ez * ez < 4.6e7 ? duneIn(x, z) : 0; rock *= 1 - smooth(0.1, 0.4, ex2);       // (a dune's steep front is sand)
  sand *= 1 - smooth(0.3, 0.62, slope) * (1 - ex2);
  rock *= 1 - 0.75 * sand;
  const left = 1 - salt, sum = Math.max(1, sand + rock);
  sand /= sum; rock /= sum; out[0] = sand * left; out[1] = rock * left; out[2] = Math.max(0, 1 - sand - rock) * left; out[3] = salt;
  return out;
}

export const AREA = {
  id: 'desert', name: 'The Cinnabar', size: 40960, cell: 20, range: [-80, 1000],
  height, ground, shape: Shape,                            // (shape.making(): a generator to be carried in steps before the first height is asked for; 1.3 s here. Without it the first height waits for all of it)
  grounds: [
    { name: 'sand', colour: [0.62, 0.325, 0.145], rough: 0.95, picture: 'sand', scale: 5, lean: 0.5 },
    { name: 'rock', colour: [0.40, 0.125, 0.052], rough: 0.85, picture: 'crag', scale: 26, lean: 1 },
    { name: 'gravel', colour: [0.33, 0.178, 0.098], rough: 0.95, picture: 'gravel', scale: 7, lean: 0.7 },
    { name: 'salt', colour: [0.80, 0.76, 0.68], rough: 0.6, picture: 'salt', scale: 22, lean: 0.6 },
  ],
  // the beds in the walls, from the bottom up, over and over: linear colours, metres each; `tilt`: metres they rise for each metre east and south
  strata: { colours: [[0.36, 0.10, 0.042], [0.60, 0.36, 0.21], [0.42, 0.135, 0.058], [0.24, 0.068, 0.036], [0.52, 0.22, 0.10], [0.70, 0.49, 0.32], [0.39, 0.115, 0.05], [0.30, 0.10, 0.06]], thick: 27, tilt: [-TILT[0], -TILT[1]] },
  sea: { deep: [0.006, 0.055, 0.075], shallow: [0.10, 0.30, 0.27], foam: 0.7 }, rim: 'land',
  air: { haze: [0.72, 0.56, 0.41], thick: 1.35, low: 420 }, skies: ['noon', 'dusk', 'dawn', 'night', 'overcast'], weather: 'dust',
  // (what stands about is built with three.js, and this file runs in threads of its own too: so it is fetched when it is wanted)
  things: function* (kit) { let made = null; yield import('./desert-things.js').then(m => { made = m; }); yield* made.build(kit); },
  places: PLACES, over,
  // the lines that cross it, for the charts and the briefing's table
  ways: [{ kind: 'road', line: [[-11000, -9800], ...ROADS[0].pts.slice().reverse(), ...ROADS[3].pts.slice(1)] }, { kind: 'pipe', line: ROADS[2].pts }, { kind: 'rail', line: RAIL }],
  scatter: [
    { kind: 'bush', per: 26, size: [0.7, 1.9], where: (x, z, h, slope) => slope > 0.35 || h < 3 || saltOut(x, z) < 60 || duneIn(x, z) > 0.3 ? 0 : 0.12 + 0.8 * smooth(0.22, 0.5, water(x, z)) },
    { kind: 'stone', per: 30, size: [0.4, 3.2], where: (x, z, h, slope) => saltOut(x, z) < 0 || duneIn(x, z) > 0.3 || h < 1 ? 0 : 0.1 + 0.7 * smooth(0.12, 0.4, slope) * smooth(0.95, 0.5, slope) + 0.3 * bareness(x, z) },
  ],
};
