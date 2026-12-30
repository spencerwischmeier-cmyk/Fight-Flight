// The skies of the Charterlands (act 8, SKIES, round 45), laid over the ones there are (src/sky.js says what each number does; `air`: how thick the haze lies, times the sky's own; `gap.pale`, `gap.deep`: the colour of the bright
// rim and of the dark over it, src/atmosphere.js). Plain numbers, nothing of three.js: the file is read in Node and in the threads.
//
// What is this country's own: **low light from one side over a wide plain**. Gold, copper, wine red and wet slate, never brown: where the ground is warm the shadow side of the sky is blue, slate, violet or green. The capital
// lies in the east, so whoever comes from the forest in the morning has the sun behind the Plinth, and in the evening behind himself.
// `beams` (src/areas/charter-air.js): shafts of light that come down side by side out of the edge of the lid, round a place: { x, z (metres from the middle), top, lean: [x, z], wide, k (how strong) }.
// `moon`: a harvest moon instead of the disc: how many degrees it is across (drawn by charter-air.js, with its seas).
import { GRADES } from '../grade.js';

const NONE = [0, 0], MID = 32768, W = 65536, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ---- 79: towers of white cloud, each where it belongs: round the fight and never over its middle, with blue between them. [x, z (metres from the country's middle), how wide, how high (0.1 is some 800 m)]
export const TOWERS = [[-1500, -5200, 1900, 0.50], [5200, -7600, 2400, 0.62], [12200, -7000, 2100, 0.54], [14800, 500, 2300, 0.60], [11500, 7200, 2100, 0.52], [4200, 9200, 2500, 0.64], [-3200, 7600, 1900, 0.48], [-6800, 1800, 2200, 0.58], [-9500, -6500, 2300, 0.55], [-12000, 7500, 2400, 0.60], [1800, 4300, 800, 0.17], [6800, 3600, 900, 0.19], [500, -2600, 780, 0.16], [18500, -9500, 2600, 0.62], [19000, 9500, 2600, 0.60], [3000, 17000, 2800, 0.62], [-6000, 15500, 2500, 0.56], [2500, -15500, 2800, 0.64], [-17000, -500, 2600, 0.6]];
function* layTowers(cov, top, N, nz, spec) {
  const cell = W / N, blobs = []; let s = 11; const die = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [x, z, r, h] of TOWERS) { blobs.push([x, z, r * 0.62, h]); for (let k = 0; k < 8; k++) { const a = k * 0.785 + die(), d = r * (0.45 + 0.5 * die()); blobs.push([x + Math.cos(a) * d, z + Math.sin(a) * d, r * (0.26 + 0.24 * die()), h * (0.30 + 0.45 * die())]); } }
  for (let k = 0; k < 150; k++) { const x = (die() - 0.5) * 46000, z = (die() - 0.5) * 46000, r = 230 + 420 * die() ** 2; blobs.push([x, z, r, 0.045 + 0.05 * die()]); }          // (small ones between them)
  let n = 0; for (const [x, z, r, h] of blobs) {
    const i0 = Math.floor((x - r * 1.3 + MID) / cell), i1 = Math.ceil((x + r * 1.3 + MID) / cell), j0 = Math.floor((z - r * 1.3 + MID) / cell), j1 = Math.ceil((z + r * 1.3 + MID) / cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = (i + 0.5) * cell - MID - x, v = (j + 0.5) * cell - MID - z, q = Math.hypot(u, v) / r + 0.55 * (0.5 - nz(1, i / N * 21 + 0.1, j / N * 21 + 0.6)); if (q >= 1) continue; const o = ((j % N + N) % N) * N + (i % N + N) % N, c = spec.cover * smooth(1, 0.55, q), t = h * Math.sqrt(1 - Math.max(0, q) ** 2); if (c > cov[o]) cov[o] = c; if (t > top[o]) top[o] = t; }
    if (++n % 24 === 0) yield;
  }
}
// ---- 73: small hard clouds by the hundred, in rows down the wind, each with its shadow on the fields
function* layPuffs(cov, top, N, nz, spec) {
  const cell = W / N; let s = 23, n = 0; const die = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
    if (die() > 0.58) continue; const x0 = (i + die()) * W / 40, z0 = (j + 0.5 * die()) * W / 40 + 420 * Math.sin(i * 0.8), size = 260 + 520 * die() ** 2;
    for (let k = 0; k < 4; k++) { const r = size * (k ? 0.45 + 0.35 * die() : 1), x = x0 + (k ? (die() - 0.5) * 2.1 * size : 0), z = z0 + (k ? (die() - 0.5) * 1.3 * size : 0), h = 0.052 + 0.07 * (r / 780);
      for (let b = Math.floor((z - r * 1.2) / cell); b <= Math.ceil((z + r * 1.2) / cell); b++) for (let a = Math.floor((x - r * 1.2) / cell); a <= Math.ceil((x + r * 1.2) / cell); a++) { const q = Math.hypot((a + 0.5) * cell - x, (b + 0.5) * cell - z) / r + 0.35 * (0.5 - nz(1, a / N * 34 + 0.2, b / N * 34 + 0.7)); if (q >= 1) continue; const o = ((b % N + N) % N) * N + (a % N + N) % N, c = spec.cover * smooth(1, 0.72, q), t = h * Math.sqrt(1 - Math.max(0, q) ** 2); if (c > cov[o]) cov[o] = c; if (t > top[o]) top[o] = t; } }
    if (++n % 90 === 0) yield;
  }
}
// ---- 76: a white sheet on the low land under the moon: from the ground to some sixty meters over it (the plain lies 20 to 40 m over the sea), torn, with holes one sees the hedges through; none on the hills and in the forest's heights
export const MIST = { top: 98, lies(x, z) { return Math.min(smooth(-15500, -9500, x) * 0.6 + 0.4, smooth(-13500, -11000, z)); } };
function* layMist(cov, top, N, nz, spec) {
  const [t0, t1] = spec.thick, cell = W / N;
  for (let y = 0; y < N; (y & 15) === 15 && (yield), y++) for (let x = 0; x < N; x++) {
    const X = (x + 0.5) * cell - MID, Z = (y + 0.5) * cell - MID, l = Math.abs(X) > 21000 || Math.abs(Z) > 21000 ? 0.4 : MIST.lies(X, Z), i = y * N + x, u = x / N, v = y / N, slow = smooth(0.30, 0.70, nz(0, u * 9 + 0.2, v * 7 + 0.4)), lumps = smooth(0.30, 0.70, nz(1, u * 23 + v * 9 + 0.1, v * 21 - u * 8 + 0.6)), torn = smooth(0.42, 0.74, 0.62 * slow + 0.38 * lumps + 0.45 * l - 0.30);
    cov[i] = spec.cover * l * torn; top[i] = (t0 + (t1 - t0) * (0.55 * slow + 0.45 * lumps)) * (0.5 + 0.5 * Math.sqrt(torn));
  }
}
const HEAPS = { kind: 'heaps', lift: 500, dense: 1, fill: 0.3, billow: 1, drift: 6 };

export const SKY = {
  // 71: dawn. A dark lid from edge to edge with one hole in it, low in the east, right behind the Plinth; everything that shines comes out of that hole. The picture that was promised in the menu
  frontdoor: { el: 7, az: 93, E0: 15, mie: 1.1, ms: 1.6, dust: 0.35, dustTo: [1.30, 1.0, 0.74], belt: 0, sat: 0.86, tint: [1.05, 0.95, 0.86], lift: 0.25, sunTint: [0.82, 0.55, 0.30], disc: 240, stars: 0, air: 1.0, landSun: 1.5, landAmb: 3.6, env: 2.6, caps: NONE, under: [0, 1, 0.8],
    water: [0.016, 0.034, 0.040], glint: 1, sea: [0.4, 0], trails: 0.3, ice: 0, veil: [0.22, 0.48, 0.0, 0.34], veilK: 0.94, veilTint: [0.17, 0.16, 0.19], cloudSun: 1.2, cloudAmb: 0.46, lamps: 0.6,
    gap: { dark: 0.24, light: 1.5, over: 0.24, haze: 0.30, top: 8, torn: 0.6, wide: [7, 40], pale: [1.62, 1.04, 0.50], deep: [0.98, 0.95, 1.03] },
    cloud: { kind: 'deck', lift: 500, dense: 1, fill: 0.45, ragged: 0.06, billow: 1, drift: 7, clear: 0.02, whole: 0.26, cover: 0.97, thick: [0.10, 0.19] }, beams: { x: 10500, z: -2000, top: 3300, lean: [900, 0], wide: 9000, k: 1, color: [1.0, 0.74, 0.42] } },
  // 72: a gray noon full of steam; the day is bright behind it, and the lamps in the works are warm
  grindstone: { el: 46, az: 196, E0: 18.5, mie: 0.6, ms: 1.6, dust: 0, sat: 0.26, tint: [0.86, 0.90, 0.95], lift: 1.2, sunTint: [0.17, 0.16, 0.145], disc: 0, stars: 0, veil: [0.24, 0.50, 0.0, 0.36], veilK: 0.92, veilTint: [0.40, 0.41, 0.43], air: 0.42, damp: 0.2,
    water: [0.022, 0.034, 0.036], glint: 0.7, sea: [0.5, 0.05], under: [0, 0.5, 0], cloudSun: 1.7, cloudAmb: 0.42, landSun: 1.5, landAmb: 1.55, env: 2.8, caps: NONE, trails: 0, ice: 0, lamps: 0.95, gap: { dark: 0.52, light: 1.30, over: 0.50, haze: 0.30, top: 5.5, torn: 0.5, wide: [60, 130], pale: [1.10, 0.98, 0.82], deep: [0.96, 1.0, 1.04] },
    cloud: { kind: 'deck', lift: 250, dense: 1, fill: 0.42, ragged: 0.06, billow: 1, drift: 10, clear: 0.06, whole: 0.34, cover: 0.98, thick: [0.10, 0.20] } },
  // 73: October at its best: hard blue, small fast clouds, and their shadows running over the fields
  breezy: { el: 36, az: 214, E0: 16.5, mie: 0.25, ms: 1.3, dust: 0, sat: 1.16, tint: [0.86, 0.96, 1.08], sunTint: [1.02, 1, 0.93], air: 0.2, landSun: 1.25, landAmb: 1.15, env: 2.2, caps: NONE, under: [0, 0, 0],
    water: [0.006, 0.036, 0.058], glint: 0.7, sea: [0.8, 0.05], trails: 0.9, ice: 0, veil: [0.74, 0.95, 0.64, 0.98], veilK: 0.12, veilTint: [1, 1, 1], cloudSun: 1.0, cloudAmb: 0.86, lamps: 0, cloud: { kind: 'heaps', lay: layPuffs, lift: 420, dense: 1.1, fill: 0.2, billow: 1, drift: 70, cover: 0.98, thick: [0.05, 0.12] } },
  // 74: the storm stands in the east, green as a bruise, and the sun comes in under it from the west: gold stubble before a black-green wall. (What walks under it: src/tornado.js)
  greensky: { el: 13, az: 268, E0: 17, mie: 0.5, ms: 1.6, dust: 0.15, dustTo: [1.0, 1.08, 0.80], belt: 0, sat: 0.62, tint: [0.90, 1.02, 0.86], lift: 0.2, sunTint: [1.10, 0.80, 0.42], disc: 120, stars: 0, air: 0.5, landSun: 2.1, landAmb: 5.0, env: 2.6, caps: NONE, under: [0, 0.3, 0],
    water: [0.014, 0.040, 0.034], glint: 0.8, sea: [0.8, 0.2], trails: 0, ice: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.95, veilTint: [0.13, 0.19, 0.15], damp: 0.2, cloudSun: 0.34, cloudAmb: 0.24, lamps: 0.4,
    gap: { dark: 0.13, light: 1.7, over: 0.14, haze: 0.22, top: 8, torn: 0.6, wide: [44, 100], pale: [1.40, 1.18, 0.62], deep: [0.82, 1.10, 0.92] },
    cloud: { kind: 'storm', lift: 560, dense: 1, fill: 0.5, billow: 1, ragged: 0.05, drift: 9, clear: 0.02, whole: 0.24, cover: 0.99, thick: [0.12, 0.20], towers: [0.80, 0.95], tall: 0.8 } },
  // 75: the last of a copper sun, straight along the line; every hedge has a shadow a mile long, and there is gold dust in the air
  payday: { el: 4.6, az: 246, E0: 18, mie: 1.0, ms: 1.6, dust: 0.75, dustTo: [1.30, 0.93, 0.70], belt: 0.1, sat: 1.06, tint: [1.07, 0.96, 0.86], sunTint: [1.36, 0.80, 0.44], disc: 340, stars: 0, air: 0.65, landSun: 1.9, landAmb: 1.5, env: 2.7, caps: NONE, under: [0, 0, 0.7],
    water: [0.014, 0.036, 0.048], glint: 1, sea: [0.4, 0], trails: 0.9, ice: 0.2, flakes: 0.9, veil: [0.48, 0.74, 0.38, 0.84], veilK: 0.44, veilTint: [1.16, 0.88, 0.78], cloudSun: 1.4, cloudAmb: 1.0, lamps: 0.5,
    cloud: { kind: 'few', lift: 700, dense: 1, fill: 0.15, billow: 0.9, from: 0.46, to: 0.90, family: 0.8, open: [MID - 6000, MID + 6000, 8000] } },
  // 76: night, and a harvest moon as big as a barn: warm, low, bright enough to read by; silver mist over the fields
  harvestmoon: { el: 8, az: 128, E0: 2.5, mie: 0.8, ms: 1.6, dust: 0, sat: 0.72, tint: [0.92, 1.14, 1.70], sunTint: [0.92, 0.94, 0.92], disc: 0, moon: 11, stars: 0.8, air: 0.85, landSun: 5.2, landAmb: 2.3, env: 3.4, caps: NONE, under: [0, 0, 0.3],
    water: [0.012, 0.018, 0.028], glint: 1, sea: [0.25, 0], trails: 0.6, ice: 0.4, flakes: 0.7, veil: [0.56, 0.80, 0.46, 0.88], veilK: 0.20, veilTint: [1.05, 0.98, 0.95], cloudSun: 1.8, cloudAmb: 1.4, lamps: 1,
    cloud: { kind: 'fog', lay: layMist, lift: -1397, dense: 0.20, fill: 0.42, billow: 0.7, drift: 1, cover: 0.90, thick: [0.0130, 0.0190] } },
  // 77: white: the first frost, a sun without warmth in it, high thin cloud, no wind; one hears it
  firstfrost: { el: 10, az: 52, E0: 17, mie: 0.8, ms: 1.6, dust: 0.25, dustTo: [1.12, 1.0, 0.98], belt: 0.35, sat: 0.62, tint: [0.98, 1.0, 1.05], sunTint: [1.18, 0.96, 0.72], disc: 260, stars: 0, air: 1.25, landSun: 1.25, landAmb: 2.3, env: 2.6, caps: NONE, under: [0, 0, 0],
    water: [0.022, 0.048, 0.060], glint: 0.8, sea: [0.05, 0], trails: 0.9, ice: 1, flakes: 0.5, veil: [0.34, 0.66, 0.22, 0.72], veilK: 0.62, veilTint: [1.03, 1.0, 1.02], cloudSun: 1.2, cloudAmb: 1.15, lamps: 0.4,
    gap: { dark: 0.96, light: 1.75, over: 0.97, haze: 0.5, top: 3.6, torn: 0.45, wide: [24, 84], pale: [1.52, 1.04, 0.60], deep: [0.98, 1.0, 1.03] },
    cloud: { kind: 'sheet', family: 1, rags: 0.8, lift: 3000, dense: 0.45, fill: 0.2, billow: 0.6, clear: 0.60, whole: 0.95, cover: 0.55, thick: [0.04, 0.09] } },
  // 78: the blue hour. Lamps, mist on the river, and in the east the line where it will come up
  curfew: { el: 21, az: 88, E0: 2.5, mie: 1.1, ms: 1.6, dust: 0, sat: 0.72, tint: [0.92, 1.18, 1.78], sunTint: [0.50, 0.52, 0.66], disc: 0, stars: 0.45, air: 1.15, landSun: 1.4, landAmb: 8, env: 4.6, caps: NONE, under: [0, 0, 0],
    water: [0.012, 0.018, 0.030], glint: 0.6, sea: [0.15, 0], trails: 0.3, ice: 0, veil: [0.52, 0.78, 0.40, 0.86], veilK: 0.30, veilTint: [0.96, 0.96, 1.08], cloudSun: 1.2, cloudAmb: 1.3, lamps: 1,
    gap: { dark: 0.94, light: 1.6, over: 0.90, haze: 0.5, top: 3.2, torn: 0.2, wide: [30, 110], pale: [2.5, 0.98, 0.42], deep: [0.98, 1.0, 1.04] },
    cloud: { kind: 'few', lift: 1100, dense: 0.8, fill: 0.1, billow: 0.9, from: 0.70, to: 1.0, family: 0.4, open: [MID + 9000, MID - 2000, 9000] } },
  // (and the first gold on the spires: game.scenery.changeSky('firstgold', 30))
  firstgold: { el: 5, az: 90, E0: 16, mie: 1.0, ms: 1.6, dust: 0.55, dustTo: [1.24, 0.98, 0.86], belt: 0.6, sat: 1.05, tint: [1.03, 0.98, 0.98], sunTint: [1.28, 0.92, 0.60], disc: 320, stars: 0.05, air: 0.75, landSun: 1.55, landAmb: 2.6, env: 2.6, caps: NONE, under: [0, 0, 0.3],
    water: [0.014, 0.042, 0.056], glint: 1, sea: [0.2, 0], trails: 0.8, ice: 0.5, flakes: 0.9, veil: [0.50, 0.76, 0.38, 0.85], veilK: 0.38, veilTint: [1.12, 0.93, 0.88], cloudSun: 1.3, cloudAmb: 1.1, lamps: 0.7,
    cloud: { kind: 'few', lift: 1100, dense: 0.8, fill: 0.1, billow: 0.9, from: 0.70, to: 1.0, family: 0.4, open: [MID + 9000, MID - 2000, 9000] } },
  // 79: a huge afternoon: towers of white cloud with room between them for everybody, light coming down past them in beams, and the lines of three hundred aircraft
  bigsky: { el: 27, az: 244, E0: 17, mie: 0.28, ms: 1.3, dust: 0, sat: 1.12, tint: [0.80, 0.98, 1.05], sunTint: [1.05, 1.0, 0.88], disc: 300, stars: 0, air: 0.24, landSun: 1.2, landAmb: 1.65, env: 2.4, caps: NONE, under: [0, 0.5, 0.6],
    water: [0.008, 0.038, 0.058], glint: 1, sea: [0.5, 0], trails: 1, ice: 0.4, flakes: 0.6, veil: [0.54, 0.80, 0.42, 0.88], veilK: 0.3, veilTint: [1.03, 0.99, 0.96], cloudSun: 1.25, cloudAmb: 1.0, lamps: 0,
    cloud: { kind: 'heaps', lay: layTowers, lift: 500, dense: 1, fill: 0.25, billow: 1, drift: 5, cover: 0.97, thick: [0.10, 0.42] } },
  // 80: a storm in the evening, violet, with one red strip of the day left under it
  laststorm: { el: 9, az: 266, E0: 9.5, mie: 1.1, ms: 1.6, dust: 0, sat: 0.16, tint: [0.99, 0.98, 0.98], lift: 0.2, sunTint: [0.72, 0.40, 0.27], disc: 0, stars: 0, air: 0.6, landSun: 2.6, landAmb: 6.6, env: 2.5, caps: NONE, under: [0.4, 0, 0], damp: 0.3,
    water: [0.018, 0.018, 0.030], glint: 0.8, sea: [0.7, 0.1], trails: 0, ice: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.95, veilTint: [0.27, 0.27, 0.30], cloudSun: 0.42, cloudAmb: 0.98, lamps: 0.95,
    gap: { dark: 0.36, light: 2.0, over: 0.36, haze: 0.14, top: 2.3, torn: 0.6, wide: [26, 74], pale: [2.5, 0.40, 0.12], deep: [0.99, 0.96, 1.05] },
    cloud: { kind: 'storm', lift: 300, dense: 1, fill: 0.5, billow: 1, ragged: 0.05, drift: 9, clear: 0.0, whole: 0.22, cover: 0.99, thick: [0.12, 0.19], towers: [0.82, 0.96], tall: 0.7 } },
  // (and what is left when it is over: clear, gold, leaves in the air, the first star: game.scenery.changeSky('goldenend', 40))
  goldenend: { el: 4, az: 262, E0: 17, mie: 1.0, ms: 1.6, dust: 0.65, dustTo: [1.24, 0.95, 0.84], belt: 0.35, sat: 1.10, tint: [1.05, 0.97, 0.92], sunTint: [1.34, 0.86, 0.50], disc: 340, stars: 0.22, air: 0.52, landSun: 1.6, landAmb: 2.5, env: 2.7, caps: NONE, under: [0, 0, 0.5],
    water: [0.014, 0.038, 0.054], glint: 1, sea: [0.25, 0], trails: 0.9, ice: 0.3, flakes: 1, veil: [0.48, 0.74, 0.36, 0.84], veilK: 0.40, veilTint: [1.16, 0.88, 0.84], cloudSun: 1.4, cloudAmb: 1.05, lamps: 0.75,
    cloud: { kind: 'few', lift: 1500, dense: 0.8, fill: 0.1, billow: 0.9, from: 0.62, to: 0.98, family: 0.6, open: [MID + 9000, MID - 2000, 9000] } },
};
// (whoever flies here without a mission has the game's own names: they stand for the one here that is most like them)
Object.assign(SKY, { overcast: SKY.grindstone, noon: SKY.breezy, night: SKY.harvestmoon, dawn: SKY.firstgold, dusk: SKY.goldenend, storm: SKY.greensky, mist: SKY.firstfrost });
// What mist lies in the hollows under each of them: for AREA.mistBy (LAND's country)
export const MIST_BY = { frontdoor: 1, grindstone: 0.12, breezy: 0.03, greensky: 0.02, payday: 0.18, harvestmoon: 0.7, firstfrost: 0.55, curfew: 0.7, firstgold: 0.6, bigsky: 0.03, laststorm: 0.1, goldenend: 0.35, overcast: 0.12, noon: 0.03, night: 0.9, dawn: 0.6, dusk: 0.35, storm: 0.02, mist: 0.55 };

// How the picture is graded under them (src/grade.js says what each number does): a phone in a lit room must show the ground under every one
const G = (of, more) => ({ ...GRADES[of], ...more });
Object.assign(GRADES, {
  breezy: G('noon', { exposure: 0.72, sat: 1.06, black: 0.10 }), bigsky: G('noon', { exposure: 0.76, sat: 1.0 }), frontdoor: G('dawn', { exposure: 0.86, meter: 0.20, black: 0.040, power: 0.90, sat: 1.04, others: 0.95 }), grindstone: G('overcast', { exposure: 0.78, meter: 0.24, black: 0.060, power: 0.94, sat: 1.10 }), greensky: G('dusk', { exposure: 0.80, meter: 0.11, black: 0.035, power: 0.90, sat: 1.06 }),
  payday: G('dusk', { exposure: 0.82, meter: 0.18, black: 0.042, power: 0.90, sat: 1.03 }), harvestmoon: G('night', { exposure: 0.92, black: 0.010, power: 0.80, sat: 0.86, dull: 0.18, others: 1.2 }), firstfrost: G('dawn', { exposure: 0.66, meter: 0.32, black: 0.050, power: 0.96, sat: 0.92 }),
  curfew: G('night', { exposure: 0.88, black: 0.012, power: 0.82, sat: 0.98, dull: 0.12, others: 1.15 }), firstgold: G('dawn', { exposure: 0.82, meter: 0.21, black: 0.045, power: 0.91, sat: 1.02 }), laststorm: G('dusk', { exposure: 0.92, meter: 0.13, black: 0.016, power: 0.78, sat: 1.04 }), goldenend: G('dusk', { exposure: 0.84, meter: 0.18, black: 0.042, power: 0.90, sat: 1.04 }),
});
