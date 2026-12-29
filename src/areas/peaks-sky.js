// The skies of the Highstair (act 5, SKY, round 36), laid over the ones there are (src/sky.js says what each number does; `air`: how thick the haze lies, times the sky's own; `rains`: 1, it rains under it, `snows`: snow
// falls, [how hard, metres up from which it is snow and not rain, how far it closes the air in, how hard it is driven], both src/storm.js). Plain numbers, nothing of three.js: the file is read in Node and in the threads.
//
// What is this country's own: **the sea of cloud**. It lies IN the valleys, round the peaks, its top some 1,600 m up, from here to the horizon, with slow swells in it and heads that catch the light. The clouds of
// src/world.js are one slab for the whole sky; here that slab is a sea (`cloud.sea` 1): its map is laid by lay() below, metre for metre where the country lies (the map covers the world once and stands still), with holes and
// lanes where a mission wants the ground. How the land goes into it and comes out of it: src/areas/cloud-sea.js. Skies that have one: firstlight, thin and lantern (over nearly all of it), clear, lakemist, haze and redsnow (behind the ridges only,
// the Stair and the Ladder lie open).
import { GRADES } from '../grade.js';

const NONE = [0, 0], W = 65536, MID = 32768, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- where the cloud lies. Metres from the country's middle, as everywhere (docs/AREAS.md)
export const TOP = 1600, FLOOR = 1240;                     // the sea's top, on the whole, and its underside
const STAIR = [[-1500, 20000], [-2200, 15500], [-600, 11500], [1400, 8000], [900, 4200], [-1300, 800], [-900, -3000], [1200, -6600], [2600, -9800], [3000, -12200], [4200, -15500], [5500, -20000]];
const LADDER = [[9800, -8500], [9900, -6000], [9200, -1800], [9000, 1200], [9600, 4600], [9800, 6000], [8400, 10200], [6000, 14500], [1200, 16800]];
const HOLLOW = [[-12000, 14000], [-12000, 10000], [-10800, 3200], [-9900, -500], [-9800, -2400], [-9000, -6500]];
export const HOLE = { x: 1400, z: 8000, r: 1500 };         // over the Door: the one hole of 41 (open for some 1,100 m round its middle, torn to 1,800)
export const SEA = { top: TOP, base: FLOOR, hole: { x: HOLE.x, z: HOLE.z, r: 1100 }, high: { top: 2350, base: 1880 } };      // (high: the sea under `thin`, out of which only summits stand)
const off = (line, x, z) => { let best = 1e18; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
// how much of the sea lies at a place, 0 to 1, under each sky that has one
const near = (x, z, h) => Math.hypot(x - h.x, z - h.z);
const LIES = {
  holed: (x, z, n) => smooth(0.72, 1.22, near(x, z, HOLE) / HOLE.r + 0.42 * (n - 0.5)),
  outer: (x, z, n) => smooth(3000, 5200, Math.min(off(STAIR, x, z), off(LADDER, x, z)) + 1600 * (n - 0.5)),
  west: (x, z, n) => Math.max(smooth(3000, 5200, Math.min(off(STAIR, x, z), off(LADDER, x, z)) + 1600 * (n - 0.5)), smooth(3600, 2200, off(HOLLOW, x, z) + 900 * (n - 0.5))),
  whole: () => 1,
};
// The map of a sea of cloud: the cover, and how high it stands. Long swells five kilometres apart, lumps on their backs of every size down to what a point of the map (128 m) can hold, a hollow here and there where one nearly sees through
function* lay(cov, top, N, nz, spec) {
  // (every noise is laid at its own slant, in whole turns so that the map still meets itself at its edges, and all of it is pulled about by a slow one: read square, the noise's own lattice lay on the cloud like a net)
  const lies = LIES[spec.lies] ?? LIES.whole, [t0, t1] = spec.thick, cell = W / N, at = (c, a, b, u, v) => nz(c, u * a + v * b + 0.31, v * a - u * b + 0.17);
  for (let y = 0; y < N; (y & 7) === 7 && (yield), y++) for (let x = 0; x < N; x++) {
    const u0 = x / N, v0 = y / N, i = y * N + x, rag = at(0, 6, 5, u0, v0) * 0.6 + at(1, 17, -13, u0, v0) * 0.4;
    const there = lies((x + 0.5) * cell - MID, (y + 0.5) * cell - MID, rag); if (there <= 0.01) continue;
    const u = u0 + 0.030 * (at(0, 5, -3, u0, v0) - 0.5) + 0.010 * (at(1, 11, 8, u0, v0) - 0.5), v = v0 + 0.030 * (at(1, 4, 3, u0, v0) - 0.5) + 0.010 * (at(0, 9, -10, u0, v0) - 0.5);
    const slow = smooth(0.32, 0.68, at(0, 3, 2, u, v)), heads = smooth(0.34, 0.66, at(1, 7, 4, u, v)), lumps = smooth(0.32, 0.68, at(0, 7, -11, u, v));
    const hollow = smooth(0.30, 0.44, at(1, 4, -5, u, v) * 0.7 + 0.3 * lumps);
    cov[i] = spec.cover * there * (0.80 + 0.20 * hollow) * (0.90 + 0.10 * lumps);
    top[i] = (t0 + (t1 - t0) * Math.min(1, 0.28 * slow + 0.42 * heads * (0.35 + 0.65 * slow) + 0.36 * lumps * (0.30 + 0.70 * heads))) * (0.45 + 0.55 * Math.sqrt(there));
  }
  // (and evened out over 600 metres, twice: the chip draws straight lines from one point of the map to the next, and whatever in it was finer than four or five of them lay on the cloud as a net of squares)
  const M = N - 1, one = new Float32Array(N * N);
  for (const a of [top, cov]) for (let turn = 0; turn < 2; turn++) for (let y = 0; y < N; (y & 63) === 63 && (yield), y++) for (let x = 0; x < N; x++) {
    const o = y * N + x, r = y * N; if (turn) a[o] = 0.2 * (one[((y - 2) & M) * N + x] + one[((y - 1) & M) * N + x] + one[o] + one[((y + 1) & M) * N + x] + one[((y + 2) & M) * N + x]); else one[o] = 0.2 * (a[r + ((x - 2) & M)] + a[r + ((x - 1) & M)] + a[o] + a[r + ((x + 1) & M)] + a[r + ((x + 2) & M)]);
  }
}
// (the numbers of the slab: its foot at FLOOR; `thick`: shares of 5,000 m, of which one sees some two thirds)
const sea = (lies, more) => ({ kind: 'sea', lay, lies, sea: 1, lift: FLOOR - 1400, dense: 0.62, fill: 0.44, ragged: 0.012, billow: 0.62, drift: 0, cover: 0.97, thick: [0.058, 0.146], ...more });

export const SKY = {
  // 41: the sun a hand over the ridges in the east, gold on the snow and along the backs of the cloud, blue in its hollows; under it the valleys lie dim and wait. One hole, over the Door
  firstlight: { el: 7, az: 104, E0: 15.5, mie: 0.55, ms: 1.5, dust: 0.42, dustTo: [1.26, 0.98, 0.94], sat: 1.06, tint: [1.02, 0.99, 1.03], sunTint: [1, 1.0, 0.90], air: 0.9, landSun: 1.15, landAmb: 2.2, env: 2.4, caps: NONE, under: [0, 0, 0], sea: [0.5, 0],
    trails: 0.8, ice: 0.5, flakes: 0.5, veil: [0.52, 0.80, 0.44, 0.88], veilK: 0.30, veilTint: [1.05, 0.95, 0.95], cloudSun: 1.2, cloudAmb: 1.15, lamps: 0.75, cloud: sea('holed', { shade: 0.22 }) },
  // 42: noon, hard and blue: every fir and every rail to be seen for miles, short black shadows, one small cloud in the whole sky; behind the last ridges the cloud still lies in the low country
  clear: { el: 41, az: 152, E0: 16.5, mie: 0.35, ms: 1.45, dust: 0, sat: 0.98, tint: [0.92, 0.95, 1.0], sunTint: [1.02, 1, 0.97], air: 0.7, landSun: 0.84, landAmb: 1.05, env: 1.8, caps: NONE, under: [0, 0, 0],
    trails: 0.9, ice: 0.1, veil: [0.62, 0.86, 0.50, 0.92], veilK: 0.22, cloudSun: 0.86, cloudAmb: 0.85, lamps: 0, cloud: sea('outer', { shade: -0.9 }) },
  // 43: high noon in thin air: a zenith nearly black, white over white, trails that stay in the sky for an hour
  thin: { el: 50, az: 168, E0: 17, mie: 0.22, ms: 1.15, dust: 0, sat: 0.98, tint: [0.66, 0.74, 0.90], sunTint: [1.04, 1, 0.95], air: 0.45, landSun: 0.80, landAmb: 0.72, env: 1.7, caps: NONE, under: [0, 0, 0],
    trails: 1, ice: 0.8, veil: [0.66, 0.90, 0.56, 0.94], veilK: 0.16, cloudSun: 0.95, cloudAmb: 0.52, lamps: 0, cloud: sea('whole', { lift: 1880 - 1400, thick: [0.054, 0.166], shade: -2.6 }) },      // (it lies higher than elsewhere, to 2,350 m: only summits stand out of it, islands in a white sea)
  // 44: a lid on the valleys at the height of the pass, wet snow out of it that is rain lower down; every ridge goes up into it and is gone
  sleet: { el: 40, az: 150, E0: 16, mie: 0.9, ms: 1.6, dust: 0, sat: 0.12, tint: [0.60, 0.63, 0.67], lift: 1.7, sunTint: [0.080, 0.083, 0.088], disc: 0, stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.78, 0.81, 0.86], air: 1.9, damp: 1.0,
    water: [0.020, 0.036, 0.041], glint: 0.7, sea: [0.5, 0], under: [0, 0.3, 0], cloudSun: 2.6, cloudAmb: 1.25, landSun: 1.1, landAmb: 4.2, env: 2.4, caps: NONE, trails: 0, ice: 0, lamps: 0.6, gap: { dark: 0.94, light: 1.2, over: 0.97, haze: 0.40, top: 8, wide: [30, 90] },
    rains: 1, calm: 1, snows: [0.75, 1500, 0.12, 0.5],
    cloud: { kind: 'deck', lift: 850, dense: 1, fill: 0.42, ragged: 0.034, billow: 0.9, drift: 5, clear: -0.05, whole: 0.04, cover: 0.99, thick: [0.11, 0.16] } },
  // 45: before the sun is over the ridge: still air, mist standing on the lakes and in strips along the woods, the sky going from rose to a thin clean blue
  lakemist: { el: 6, az: 92, E0: 15, mie: 0.75, ms: 1.6, dust: 0.62, dustTo: [1.24, 0.99, 0.95], sat: 1.0, tint: [1.0, 0.99, 1.04], sunTint: [1.02, 1.0, 0.90], air: 1.6, landSun: 1.3, landAmb: 3.0, env: 2.5, caps: NONE, under: [0, 0, 0], sea: [0.2, 0],
    trails: 0.7, ice: 0.6, flakes: 0.7, veil: [0.50, 0.76, 0.40, 0.86], veilK: 0.34, veilTint: [1.06, 0.95, 0.95], cloudSun: 1.15, cloudAmb: 1.15, lamps: 0.7, cloud: sea('outer') },
  // 46: dusk without a sun, rain by the bucket: slate and pewter, the water behind him the palest thing there is
  cloudburst: { el: 26, az: 235, E0: 15, mie: 1.0, ms: 1.6, dust: 0, dustTo: [1, 1, 1], sat: 0.42, tint: [0.42, 0.47, 0.56], lift: 1.0, sunTint: [0.070, 0.074, 0.080], disc: 0, stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.60, 0.67, 0.78], air: 2.8, damp: 1.3,
    water: [0.022, 0.034, 0.038], glint: 0.6, sea: [0.6, 0.15], under: [1, 0, 0], cloudSun: 1.4, cloudAmb: 1.35, landSun: 1.2, landAmb: 3.7, env: 1.9, caps: NONE, trails: 0, ice: 0, lamps: 1, gap: { dark: 0.88, light: 1.55, over: 0.95, haze: 0.30, top: 9, wide: [26, 85] },
    rains: 1, warm: 0.7,
    cloud: { kind: 'storm', lift: 1000, dense: 1, fill: 0.5, billow: 0.9, ragged: 0.055, clear: -0.10, whole: 0.10, cover: 1, thick: [0.10, 0.17], towers: [0.86, 0.97], tall: 0.55 } },
  // 47: a high moon behind torn cloud, big slow flakes, and below the pillar of Nine Bells the valley full to its brim with silver
  lantern: { el: 34, az: 128, E0: 1.7, mie: 0.8, ms: 1.6, dust: 0, sat: 0.9, tint: [1.05, 1.50, 2.1], sunTint: [0.82, 0.92, 1.0], disc: 14, discSize: [0.0105, 0.0125], stars: 0.55, veil: [0.42, 0.62, 0.32, 0.78], veilK: 0.62, veilTint: [0.95, 1, 1.05], air: 1.2,
    water: [0.012, 0.022, 0.030], glint: 0.8, sea: [0.3, 0], under: [0, 0, 0], cloudSun: 1.0, cloudAmb: 0.85, landSun: 2.1, landAmb: 2.9, env: 1.9, caps: NONE, trails: 0, ice: 0.7, lamps: 1, snows: [0.55, 0, 0.05, 0.25], cloud: sea('west', { lift: 1130 - 1400 }) },
  // 48: noon in warm haze: ridge behind ridge, each paler, the farthest no more than a guess; small clouds stand over the peaks
  haze: { el: 47, az: 196, E0: 16, mie: 3.4, ms: 1.8, dust: 0.3, dustTo: [1.06, 1.0, 0.95], sat: 0.50, tint: [1.13, 1.07, 0.96], lift: 0.9, sunTint: [1.05, 1, 0.90], air: 9, landSun: 0.85, landAmb: 0.95, env: 1.9, caps: NONE, under: [0, 0, 0],
    trails: 0.3, ice: 0.15, veil: [0.30, 0.70, 0.20, 0.74], veilK: 0.60, veilTint: [1.02, 1, 0.97], cloudSun: 0.9, cloudAmb: 0.95, lamps: 0, cloud: { kind: 'heaps', lift: 2300, dense: 0.9, fill: 0.3, billow: 1, drift: 4, thick: [0.04, 0.20], bare: 0.03 } },
  // 49: the storm on the pass by night: snow driven flat, the lamps of the line each in its own yellow ball. It turns into `greymorning` in flight (game.scenery.changeSky('greymorning', 60))
  blizzard: { el: 34, az: 60, E0: 1.6, mie: 1.0, ms: 1.5, dust: 0, sat: 0.42, tint: [1.05, 1.28, 1.52], lift: 0.8, sunTint: [0.20, 0.23, 0.26], disc: 0, stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.66, 0.76, 0.90], air: 1.4, damp: 1.0,
    water: [0.020, 0.024, 0.028], glint: 0.4, sea: [0.6, 0.2], under: [0, 0, 0], cloudSun: 1.8, cloudAmb: 2.4, landSun: 1, landAmb: 12, env: 3.8, caps: NONE, trails: 0, ice: 0, lamps: 1, snows: [1, 0, 0.44, 1.6],
    cloud: { kind: 'deck', lift: 1750, dense: 1, fill: 0.42, ragged: 0.05, billow: 0.9, drift: 12, clear: -0.05, whole: 0.10, cover: 0.97, thick: [0.10, 0.17] } },
  // (and what it turns into: the snow thins out, the cloud lifts, and there is a day behind it, grey and very wide. Grey: round 39. Its air was blue and its lid was not, and far clouds, which take the colour of the air, hung before it like blue paper)
  greymorning: { el: 24, az: 100, E0: 14, mie: 0.8, ms: 1.6, dust: 0.2, dustTo: [1.08, 1.0, 0.98], sat: 0.16, tint: [0.76, 0.77, 0.79], lift: 1.5, sunTint: [0.10, 0.10, 0.10], disc: 0, stars: 0, veil: [0.20, 0.44, 0.0, 0.34], veilK: 0.94, veilTint: [0.80, 0.82, 0.845], air: 1.1, damp: 0.6,
    water: [0.020, 0.034, 0.040], glint: 0.6, sea: [0.4, 0], under: [0, 0.4, 0], cloudSun: 2.4, cloudAmb: 0.7, landSun: 1, landAmb: 3.0, env: 2.4, caps: NONE, trails: 0, ice: 0, lamps: 0.6, snows: [0.35, 0, 0.04, 0.4], gap: { dark: 0.94, light: 1.35, over: 0.97, haze: 0.30, top: 8, wide: [36, 95] },
    cloud: { kind: 'deck', lift: 2300, dense: 1, fill: 0.36, ragged: 0.045, billow: 1, drift: 9, clear: 0.10, whole: 0.40, cover: 0.97, thick: [0.10, 0.20] } },
  // 50: the storm has gone: the clearest evening of the year, red light along the snow, shadows ten kilometres long and blue as ink, and the last rags of the cloud lie down in the low country
  redsnow: { el: 5.5, az: 246, E0: 19, mie: 0.6, ms: 1.6, dust: 0.45, dustTo: [1.20, 0.95, 0.92], sat: 1.15, tint: [0.90, 0.97, 1.14], sunTint: [1.34, 0.80, 0.50], air: 0.9, landSun: 1.0, landAmb: 0.95, env: 2.5, caps: NONE, under: [0, 0, 0], sea: [0.4, 0],
    trails: 0.6, ice: 0.3, flakes: 0.6, veil: [0.50, 0.76, 0.42, 0.86], veilK: 0.40, veilTint: [1.08, 0.94, 0.94], cloudSun: 1.25, cloudAmb: 1.1, lamps: 0.8, cloud: sea('outer') },
};
// (whoever flies here without a mission has the game's own names for a sky: those stand for the one here that is most like them. Not dawn, dusk and mist: those have a later hour of their own, src/sky-hours.js)
Object.assign(SKY, { noon: SKY.clear, overcast: SKY.sleet, night: SKY.lantern });

// How the picture is graded under them (src/grade.js says what each number does): a country of snow is a stop brighter than the sea
const G = (of, more) => ({ ...GRADES[of], ...more });
Object.assign(GRADES, {
  firstlight: G('dawn', { cloudy: 0.3, exposure: 0.80, meter: 0.24, sat: 1.0, others: 0.85, black: 0.045, power: 0.93 }), lakemist: G('dawn', { exposure: 0.79 }), clear: G('noon', { exposure: 0.66, sat: 1.0, black: 0.045, power: 0.96, meter: 0.34 }), thin: G('noon', { exposure: 0.62, sat: 1.02, meter: 0.5 }), haze: G('noon', { exposure: 0.68, sat: 0.92, black: 0.11 }),
  sleet: G('overcast', { exposure: 0.80, meter: 0.36 }), cloudburst: G('storm', { exposure: 0.70, black: 0.036, power: 0.82 }), lantern: G('night', { exposure: 0.60 }), blizzard: G('night', { exposure: 0.76, sat: 0.62 }), greymorning: G('overcast', { exposure: 0.70, meter: 0.40 }), redsnow: G('dusk', { exposure: 0.72, air: 4.5e-5, sat: 1.04, black: 0.022, power: 0.82, s: [0.9, 0.6] }),
});
