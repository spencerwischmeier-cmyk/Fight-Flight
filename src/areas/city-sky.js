// The skies of Halcyon (act 7, LAMPS, round 44), laid over the ones there are (src/sky.js says what each number does; `air`: how thick the haze lies, times the sky's own; `rains`: 1, it rains under it, src/storm.js;
// `gap.pale`, `gap.deep`: the colour of the bright rim and of the dark over it, src/atmosphere.js; `cloud.thin` with `glow`: what a town's lamps throw on the cloud over it).
// Plain numbers, nothing of three.js: the file is read in Node and in the threads.
//
// What is this country's own: **the city lights its sky**. By day it is glass that throws the light about; after dark there is no black anywhere over it: the haze is warm low down, the clouds have an orange belly, and where a quarter
// goes out, that goes out as well (src/areas/city-air.js). Only 68 has a night as it was before there were lamps.
import { GRADES } from '../grade.js';

const NONE = [0, 0], W = 65536, MID = 32768, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HEAPS = { kind: 'heaps', lift: 500, dense: 1, fill: 0.3, billow: 1, drift: 6 }, LAMPLIT = [[MID - 800, MID - 3000, 15000]];
// What the city's lamps throw on its clouds (city-air.js takes it down with the lamps): each lit sky has its strength in `cloud.glow` (not with `kind: 'few'`: there `thin` is a sheet of cloud of its own over the town)

// ---- 69: the fog on the water. It lies where water is, and spills a little over the quays: [x, z] of the Lull, and the bay (docs/AREAS.md, "The map")
const LULL = [[2600, -20400], [1800, -16500], [2900, -13500], [2200, -10800], [400, -9000], [300, -7200], [1500, -5600], [1400, -4200], [900, -2900], [1000, -1600], [1000, -400]];
const off = (line, x, z) => { let best = 1e18; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
const out = (x, z, b) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));          // metres outside a box
export const FOG = { top: 58, lies(x, z) { const river = off(LULL, x, z), bay = Math.min(out(x, z, [-7000, -350, 5600, 5000]), z > 2600 ? 0 : 1e9, x < -13000 && z > 0 ? 0 : 1e9); return Math.max(1 - smooth(230, 620, river), 1 - smooth(0, 700, bay)); } };
function* layFog(cov, top, N, nz, spec) {
  const [t0, t1] = spec.thick, cell = W / N;
  for (let y = 0; y < N; (y & 15) === 15 && (yield), y++) for (let x = 0; x < N; x++) {
    const l = FOG.lies((x + 0.5) * cell - MID, (y + 0.5) * cell - MID), i = y * N + x; if (l <= 0.01) { cov[i] = 0; top[i] = 0; continue; }
    const u = x / N, v = y / N, slow = smooth(0.32, 0.68, nz(0, u * 9 + 0.2, v * 7 + 0.4)), lumps = smooth(0.30, 0.70, nz(1, u * 23 + v * 9 + 0.1, v * 21 - u * 8 + 0.6));
    const torn = smooth(0.10, 0.34, 0.6 * slow + 0.4 * lumps + 0.55 * l - 0.35); cov[i] = spec.cover * l * torn; top[i] = (t0 + (t1 - t0) * (0.55 * slow + 0.45 * lumps)) * (0.4 + 0.6 * Math.sqrt(l * torn));
  }
}

export const SKY = {
  // 61: a quarter to eight. The sun stands two hands over the roofs behind the towers, and everything between them is gold dust
  rushhour: { el: 6.5, az: 24, E0: 15.5, mie: 2.0, ms: 1.6, dust: 0.80, dustTo: [1.40, 1.04, 0.74], belt: 0.1, sat: 1.04, tint: [1.07, 0.98, 0.90], sunTint: [1.18, 0.96, 0.70], disc: 260, stars: 0, air: 1.75, landSun: 1.45, landAmb: 2.3, env: 2.5, caps: NONE, under: [0, 0, 0.6],
    water: [0.014, 0.044, 0.058], glint: 1, sea: [0.45, 0], trails: 0.8, ice: 0.3, flakes: 0.8, veil: [0.50, 0.76, 0.40, 0.86], veilK: 0.32, veilTint: [1.08, 0.97, 0.90], cloudSun: 1.15, cloudAmb: 1.1, lamps: 0.35,
    cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 2700, dense: 0.5, fill: 0.2, billow: 0.7, clear: 0.55, whole: 0.92, cover: 0.6, thick: [0.05, 0.11] } },
  // 62: noon, hard and blue: every pane a mirror
  noon: { el: 52, az: 200, E0: 16.5, mie: 0.45, ms: 1.4, dust: 0, sat: 1.06, tint: [0.90, 0.96, 1.03], sunTint: [1.03, 1, 0.95], air: 0.75, landSun: 1.0, landAmb: 1.35, env: 2.2, caps: NONE, under: [0, 0, 0],
    water: [0.004, 0.034, 0.056], glint: 0.45, sea: [0.7, 0], trails: 0.9, ice: 0.1, veil: [0.60, 0.86, 0.50, 0.92], veilK: 0.24, veilTint: [1, 1, 1], cloudSun: 0.88, cloudAmb: 0.86, lamps: 0, cloud: { ...HEAPS, thick: [0.03, 0.18], bare: 0.05 } },
  // 63: a warm night with the last blue still along the horizon over the sea; no cloud to speak of: the sky is for the rockets. Warm haze over the roofs
  festival: { el: 24, az: 238, E0: 1.55, mie: 1.1, ms: 1.6, dust: 0, sat: 0.62, tint: [1.14, 1.26, 1.72], sunTint: [0.60, 0.62, 0.72], disc: 0, stars: 0.3, air: 1.15, landSun: 1.4, landAmb: 20, env: 4.6, caps: NONE, under: [0, 0, 0],
    water: [0.010, 0.016, 0.026], glint: 0.5, sea: [0.3, 0], trails: 0.3, ice: 0, veil: [0.56, 0.80, 0.44, 0.88], veilK: 0.08, veilTint: [1.05, 0.95, 0.98], cloudSun: 1.1, cloudAmb: 1.4, lamps: 1,
    gap: { dark: 0.95, light: 1.5, over: 0.92, haze: 0.62, top: 9, torn: 0.15, wide: [70, 200], pale: [0.95, 0.90, 1.05], deep: [1.03, 1.0, 1.0] },
    cloud: { kind: 'few', lift: 900, dense: 0.8, fill: 0.1, billow: 0.9, from: 0.78, to: 1.02, family: 0.3, open: [MID - 1000, MID + 500, 16000] } },
  // 64: evening, and it comes down in sheets: a low lid with the whole city's lamps on it from below, orange over downtown, brown at the rim
  downpour: { el: 28, az: 250, E0: 3.2, mie: 1.1, ms: 1.6, dust: 0, sat: 0.60, tint: [0.92, 0.78, 0.74], lift: 0.8, sunTint: [0.070, 0.068, 0.072], disc: 0, stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.80, 0.62, 0.52], air: 1.7, damp: 1.1,
    water: [0.018, 0.018, 0.021], glint: 0.6, sea: [0.55, 0.05], under: [1, 0, 0], cloudSun: 1.0, cloudAmb: 1.0, landSun: 1.0, landAmb: 11, env: 3.4, caps: NONE, trails: 0, ice: 0, lamps: 1, rains: 1, warm: 0.8, calm: 1,
    gap: { dark: 0.86, light: 1.25, over: 0.80, haze: 0.42, top: 9, torn: 0.2, wide: [190, 220], pale: [1.42, 0.82, 0.48], deep: [1.06, 0.97, 0.96] },
    cloud: { kind: 'storm', lift: -480, dense: 1, fill: 0.5, billow: 0.95, ragged: 0.05, drift: 7, clear: -0.08, whole: 0.10, cover: 1, thick: [0.12, 0.18], towers: [0.86, 0.97], tall: 0.6, thin: LAMPLIT, glow: 1.6 } },
  // 65: the last hour of sun, straight down the cross streets from the west: long shadows, every west wall on fire
  goldenhour: { el: 7, az: 262, E0: 18, mie: 0.9, ms: 1.55, dust: 0.45, dustTo: [1.24, 0.94, 0.86], belt: 0.7, sat: 1.10, tint: [0.98, 0.95, 1.02], sunTint: [1.30, 0.86, 0.55], disc: 300, stars: 0, air: 0.95, landSun: 1.35, landAmb: 1.9, env: 2.7, caps: NONE, under: [0, 0, 0.7],
    water: [0.010, 0.038, 0.060], glint: 1, sea: [0.55, 0], trails: 0.8, ice: 0.2, flakes: 0.8, veil: [0.48, 0.74, 0.38, 0.84], veilK: 0.42, veilTint: [1.10, 0.90, 0.88], cloudSun: 1.35, cloudAmb: 1.0, lamps: 0.45,
    cloud: { kind: 'few', lift: 500, dense: 1, fill: 0.15, billow: 0.9, from: 0.42, to: 0.86, family: 0.8, open: [MID - 1000, MID - 2500, 8000] } },
  // 66: first light over a floor of cloud: pink on its backs, pearl in its hollows, and one thing on it that does not move
  highdawn: { el: 4.5, az: 82, E0: 15, mie: 0.55, ms: 1.55, dust: 0.66, dustTo: [1.30, 0.94, 0.96], belt: 0.85, sat: 1.06, tint: [1.02, 0.97, 1.05], sunTint: [1.16, 0.92, 0.80], disc: 280, stars: 0.06, air: 0.8, landSun: 1.4, landAmb: 2.8, env: 2.6, caps: NONE, under: [0, 0, 0],
    water: [0.012, 0.040, 0.060], glint: 0.7, sea: [0.3, 0], trails: 0.8, ice: 0.7, flakes: 0.8, veil: [0.50, 0.76, 0.42, 0.86], veilK: 0.32, veilTint: [1.10, 0.92, 0.96], cloudSun: 1.35, cloudAmb: 1.2, lamps: 0.6,
    cloud: { kind: 'deck', lift: 100, dense: 0.85, fill: 0.42, ragged: 0.02, billow: 0.9, drift: 4, clear: -0.04, whole: 0.08, cover: 0.98, thick: [0.06, 0.15] } },
  // (and what it turns into when the thing wakes and the floor blows away: game.scenery.changeSky('openmorning', 12))
  openmorning: { el: 9, az: 86, E0: 15.5, mie: 0.8, ms: 1.55, dust: 0.5, dustTo: [1.20, 0.99, 0.95], belt: 0.4, sat: 1.04, tint: [1.0, 0.98, 1.02], sunTint: [1.10, 0.96, 0.84], disc: 300, stars: 0, air: 1.0, landSun: 1.3, landAmb: 2.4, env: 2.5, caps: NONE, under: [0, 0, 0],
    water: [0.012, 0.042, 0.060], glint: 0.9, sea: [0.4, 0], trails: 0.8, ice: 0.6, flakes: 0.8, veil: [0.52, 0.78, 0.42, 0.86], veilK: 0.30, veilTint: [1.06, 0.95, 0.96], cloudSun: 1.2, cloudAmb: 1.1, lamps: 0.45,
    cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 2500, dense: 0.5, fill: 0.2, billow: 0.7, clear: 0.60, whole: 0.93, cover: 0.55, thick: [0.05, 0.10] } },
  // 67: a gray noon with wind in it: low torn cloud over wet slate, and light enough to split wood by
  leaden: { el: 44, az: 190, E0: 17.5, mie: 0.9, ms: 1.6, dust: 0, sat: 0.20, tint: [0.80, 0.81, 0.83], lift: 1.9, sunTint: [0.10, 0.10, 0.105], disc: 0, stars: 0, veil: [0.24, 0.50, 0.0, 0.36], veilK: 0.92, veilTint: [0.84, 0.85, 0.87], air: 1.25, damp: 0.6,
    water: [0.018, 0.034, 0.038], glint: 0.7, sea: [0.85, 0.12], under: [0, 0.4, 0], cloudSun: 2.7, cloudAmb: 0.62, landSun: 1.05, landAmb: 1.75, env: 2.7, caps: NONE, trails: 0, ice: 0, lamps: 0.35, gap: { dark: 0.95, light: 1.3, over: 0.98, haze: 0.35, top: 7, wide: [40, 110] },
    cloud: { kind: 'deck', lift: -150, dense: 1, fill: 0.34, ragged: 0.055, billow: 1, drift: 16, clear: 0.14, whole: 0.46, cover: 0.97, thick: [0.07, 0.17] } },
  // 68: no lamp anywhere. A half moon high in the south, stars down to the roofs for the first time in a hundred years; roofs of silver, streets one cannot see the ground of
  candlepower: { el: 38, az: 205, E0: 1.75, mie: 0.45, ms: 1.4, dust: 0, sat: 0.72, tint: [0.86, 1.20, 1.90], sunTint: [0.84, 0.92, 1.0], disc: 15, discSize: [0.0100, 0.0118], stars: 1.5, air: 0.45, landSun: 8, landAmb: 6.0, env: 4.0, caps: NONE, under: [0, 0, 0],
    water: [0.010, 0.016, 0.024], glint: 1, sea: [0.35, 0], trails: 0.4, ice: 0.3, veil: [0.62, 0.84, 0.50, 0.90], veilK: 0.12, veilTint: [0.95, 1, 1.05], cloudSun: 1.5, cloudAmb: 1.2, lamps: 1,
    cloud: { kind: 'few', lift: 1100, dense: 0.8, fill: 0.1, billow: 0.9, from: 0.80, to: 1.02, family: 0.3, open: [MID - 1000, MID - 1500, 17000] } },
  // 69: white-gold: fog on every water, some fifty metres of it, and towers, masts and bridges standing out of it into clean sun
  seafog: { el: 12, az: 104, E0: 15.5, mie: 0.8, ms: 1.55, dust: 0.42, dustTo: [1.18, 1.03, 0.92], belt: 0.3, sat: 0.98, tint: [1.02, 1.0, 1.0], sunTint: [1.08, 1.0, 0.86], disc: 320, stars: 0, air: 1.2, landSun: 1.3, landAmb: 2.2, env: 2.4, caps: NONE, under: [0, 0, 0],
    water: [0.018, 0.050, 0.062], glint: 0.9, sea: [0.15, 0], trails: 0.8, ice: 0.8, veil: [0.55, 0.80, 0.44, 0.88], veilK: 0.26, veilTint: [1.04, 0.98, 0.95], cloudSun: 1.15, cloudAmb: 1.15, lamps: 0.45,
    cloud: { kind: 'fog', lay: layFog, lift: -1397, dense: 0.26, fill: 0.42, billow: 0.7, drift: 0, cover: 0.95, thick: [0.0085, 0.0135] } },
  // 70: the last violet of the dusk, then night; clouds over it all, lit by the city it wants to put out
  crownnight: { el: 20, az: 262, E0: 2.3, mie: 1.2, ms: 1.6, dust: 0, sat: 0.66, tint: [1.28, 1.08, 1.50], sunTint: [0.44, 0.38, 0.48], disc: 0, stars: 0.35, air: 1.15, landSun: 1.2, landAmb: 12.5, env: 4.2, caps: NONE, under: [0, 0, 0],
    water: [0.012, 0.014, 0.024], glint: 0.5, sea: [0.45, 0], trails: 0.3, ice: 0, veil: [0.46, 0.74, 0.36, 0.84], veilK: 0.40, veilTint: [1.12, 0.84, 1.02], cloudSun: 1.1, cloudAmb: 1.25, lamps: 1,
    gap: { dark: 0.92, light: 1.7, over: 0.88, haze: 0.45, top: 8, torn: 0.35, wide: [40, 170], pale: [1.75, 0.72, 0.62], deep: [1.0, 0.97, 1.03] },
    cloud: { kind: 'deck', lift: 1500, dense: 0.95, fill: 0.4, ragged: 0.04, billow: 1, drift: 6, clear: 0.18, whole: 0.56, cover: 0.93, thick: [0.08, 0.16], thin: LAMPLIT, glow: 1.4 } },
  // (and the sunrise through the ring: game.scenery.changeSky('crownmorning', 40))
  crownmorning: { el: 6, az: 92, E0: 16, mie: 0.9, ms: 1.6, dust: 0.5, dustTo: [1.22, 0.99, 0.92], belt: 0.5, sat: 1.05, tint: [1.02, 0.98, 1.0], sunTint: [1.22, 0.94, 0.70], disc: 320, stars: 0, air: 1.15, landSun: 1.5, landAmb: 2.5, env: 2.5, caps: NONE, under: [0, 0, 0.3],
    water: [0.012, 0.042, 0.058], glint: 1, sea: [0.35, 0], trails: 0.8, ice: 0.6, flakes: 0.9, veil: [0.48, 0.74, 0.36, 0.84], veilK: 0.42, veilTint: [1.10, 0.94, 0.92], cloudSun: 1.3, cloudAmb: 1.1, lamps: 0.7,
    cloud: { kind: 'deck', lift: 1500, dense: 0.7, fill: 0.34, ragged: 0.03, billow: 1, drift: 6, clear: 0.42, whole: 0.84, cover: 0.85, thick: [0.06, 0.13] } },
};
// (whoever flies here without a mission has the game's own names: they stand for the one here that is most like them)
Object.assign(SKY, { overcast: SKY.leaden, night: SKY.festival, dawn: SKY.rushhour, dusk: SKY.goldenhour, storm: SKY.downpour, mist: SKY.seafog });

// How the picture is graded under them (src/grade.js says what each number does): glass and lamps want real darks, but a phone in a lit room must still show the streets
const G = (of, more) => ({ ...GRADES[of], ...more });
Object.assign(GRADES, {
  rushhour: G('dawn', { exposure: 0.84, meter: 0.24, black: 0.055, power: 0.95, sat: 1.0, others: 0.85, ink: 0.3 }), goldenhour: G('dusk', { exposure: 0.80, meter: 0.17, black: 0.040, power: 0.90, sat: 1.02 }), highdawn: G('dawn', { exposure: 0.80, meter: 0.24, black: 0.045, power: 0.94, sat: 1.02 }), openmorning: G('dawn', { exposure: 0.82, meter: 0.22, black: 0.050, power: 0.93, sat: 1.0 }),
  festival: G('night', { exposure: 0.70, black: 0.012, power: 0.86, sat: 0.95, dull: 0.12, others: 1.15 }), downpour: G('night', { exposure: 0.68, black: 0.016, power: 0.85, sat: 0.92, dull: 0.12, others: 1.15 }), candlepower: G('night', { exposure: 0.68, black: 0.016, power: 0.88, sat: 0.60, dull: 0.55, shade: [0.72, 0.94, 1.30], others: 1.25 }),
  crownnight: G('night', { exposure: 0.70, black: 0.012, power: 0.85, sat: 0.98, dull: 0.12, others: 1.15 }), crownmorning: G('dawn', { exposure: 0.82, meter: 0.20, black: 0.045, power: 0.90, sat: 1.02 }), leaden: G('overcast', { exposure: 0.70, meter: 0.42, black: 0.060, power: 0.94 }), seafog: G('dawn', { exposure: 0.72, meter: 0.34, black: 0.050, power: 0.96, sat: 0.94 }),
});
