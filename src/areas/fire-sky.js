// The skies of Smokeholm (act 6, SMOKE, round 43), laid over the ones there are (src/sky.js says what each number does; `air`: how thick the haze lies, times the sky's own; `snows`: what falls,
// [how hard, metres up, how far it closes the air in, how hard it is driven, a tint: here it is ash and not snow]; `gap.pale`, `gap.deep`: the colour of the bright rim and of the dark over it, src/atmosphere.js).
// Plain numbers, nothing of three.js: the file is read in Node and in the threads.
//
// What is this country's own: a sky that is never quite clean. By day smoke lies in it in one direction (Old Smoke leans to the east-north-east: WIND below, the same for every plume, the ash and the clouds); by night the light
// comes from below: the haze itself is red low down, and what is far away stands black before it.
import { GRADES } from '../grade.js';

const NONE = [0, 0];
// Which way the wind blows over these islands (a unit step, x east, z south) and how fast on the ground and aloft, metres a second: plumes lean, ash drifts and steam goes the same way
export const WIND = { x: 0.93, z: -0.37, low: 7, high: 17 };
const HEAPS = { kind: 'heaps', lift: 300, dense: 1, fill: 0.3, billow: 1, drift: 6 };

export const SKY = {
  // 51: the sun a hand over the sea in the east, small and red in steam and smoke, copper on the water; the island stands black before it
  ember: { el: 5, az: 98, E0: 15, mie: 1.7, ms: 1.6, dust: 0.72, dustTo: [1.42, 0.84, 0.68], belt: 0.35, sat: 1.12, tint: [1.02, 0.89, 0.90], sunTint: [1.36, 0.78, 0.46], disc: 200, discSize: [0.0050, 0.0088], stars: 0, air: 1.5, landSun: 1.6, landAmb: 2.6, env: 2.5, caps: NONE, under: [0, 0, 0.6],
    water: [0.012, 0.036, 0.046], glint: 1, sea: [0.8, 0], trails: 0.5, ice: 0, flakes: 0.5, veil: [0.46, 0.72, 0.36, 0.84], veilK: 0.42, veilTint: [1.10, 0.90, 0.84], cloudSun: 1.25, cloudAmb: 1.1, lamps: 0.75,
    cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 1500, dense: 0.6, fill: 0.25, billow: 0.75, clear: 0.50, whole: 0.88, cover: 0.7, thick: [0.05, 0.12] } },
  // 52: the clearest morning they've had in weeks: thin cold blue, long shadows, and everything that steams steams white
  steam: { el: 17, az: 112, E0: 16.5, mie: 0.45, ms: 1.5, dust: 0.12, dustTo: [1.04, 1.0, 1.02], sat: 0.98, tint: [0.95, 0.98, 1.02], sunTint: [1.05, 1.0, 0.90], air: 0.85, landSun: 1.25, landAmb: 1.9, env: 2.0, caps: NONE, under: [0, 0, 0],
    water: [0.004, 0.030, 0.052], glint: 0.6, sea: [0.8, 0], trails: 0.9, ice: 0.5, flakes: 0.7, veil: [0.58, 0.82, 0.46, 0.90], veilK: 0.30, veilTint: [1, 1, 1], cloudSun: 0.95, cloudAmb: 0.95, lamps: 0.2,
    cloud: { ...HEAPS, thick: [0.03, 0.13], bare: 0.09 } },
  // 53: no moon to speak of. What light there is comes up out of the ground: the haze over the island is red, the smoke has a red belly, and where there's no smoke there are stars
  burnlight: { el: 34, az: 200, E0: 1.25, mie: 1.2, ms: 1.6, dust: 0, sat: 0.9, tint: [1.55, 1.28, 1.55], sunTint: [0.95, 0.82, 0.78], disc: 9, discSize: [0.0105, 0.0125], stars: 0.45, air: 1.0, landSun: 3.2, landAmb: 19, env: 5.0, caps: NONE, under: [0, 0, 0],
    water: [0.016, 0.014, 0.018], glint: 0.7, sea: [0.6, 0], trails: 0.3, ice: 0, veil: [0.46, 0.74, 0.36, 0.84], veilK: 0.42, veilTint: [1.30, 0.86, 0.74], cloudSun: 1.0, cloudAmb: 1.5, lamps: 1,
    gap: { dark: 0.95, light: 2.2, over: 0.95, haze: 0.60, top: 7, torn: 0.2, wide: [190, 220], pale: [1.80, 0.62, 0.32], deep: [1.0, 0.97, 1.03] },
    cloud: { kind: 'few', lift: 200, dense: 0.9, fill: 0.1, billow: 0.9, from: 0.45, to: 0.9, family: 0.6 } },
  // 54: noon, and black as a cellar: a brown lid from one end of the sea to the other, ash coming down like dirty snow, and one dull red rim all the way round where the day still is
  ashfall: { el: 46, az: 170, E0: 15, mie: 1.4, ms: 1.7, dust: 0, sat: 0.22, tint: [0.160, 0.146, 0.136], lift: 0.5, sunTint: [0.056, 0.043, 0.033], disc: 0, stars: 0, air: 0.85, damp: 0.5, landSun: 1.2, landAmb: 5.6, env: 2.6, caps: NONE, under: [0, 0, 0],
    water: [0.022, 0.021, 0.018], glint: 0.35, sea: [0.55, 0], trails: 0, ice: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.50, 0.41, 0.34], cloudSun: 1.3, cloudAmb: 0.9, lamps: 1,
    gap: { dark: 0.80, light: 2.1, over: 0.85, haze: 0.13, top: 2.6, torn: 0.25, wide: [190, 220], pale: [1.85, 0.78, 0.40], deep: [1.04, 1.0, 0.96] }, snows: [0.8, 0, 0.05, 0.25, [0.62, 0.55, 0.48]],
    cloud: { kind: 'deck', lift: 500, dense: 1, fill: 0.44, ragged: 0.055, billow: 1, drift: 8, clear: -0.05, whole: 0.05, cover: 1, thick: [0.12, 0.19] } },
  // 55: a hard blue noon after a week of wind: black rock, white surf, not a cloud that means anything
  noon: { el: 56, az: 205, E0: 16.5, mie: 0.4, ms: 1.4, dust: 0, sat: 1.05, tint: [0.90, 0.96, 1.02], sunTint: [1.03, 1, 0.95], air: 0.8, landSun: 1.0, landAmb: 1.6, env: 1.9, caps: NONE, under: [0, 0, 0],
    water: [0.003, 0.026, 0.050], glint: 0.40, sea: [1.0, 0.05], trails: 0.8, ice: 0.1, veil: [0.62, 0.86, 0.50, 0.92], veilK: 0.22, veilTint: [1, 1, 1], cloudSun: 0.88, cloudAmb: 0.85, lamps: 0, cloud: { ...HEAPS, thick: [0.03, 0.15], bare: 0.07 } },
  // 56: sulfur: an afternoon the color of old paper; the sun a white hole in it, ridges one behind the other, each yellower
  sulfur: { el: 27, az: 262, E0: 15.5, mie: 2.2, ms: 1.7, dust: 0.45, dustTo: [1.26, 1.02, 0.52], sat: 0.80, tint: [1.18, 0.96, 0.58], lift: 0.6, sunTint: [1.22, 0.98, 0.62], disc: 240, stars: 0, air: 0.70, landSun: 1.6, landAmb: 1.45, env: 2.1, caps: NONE, under: [0, 0, 0.4],
    water: [0.026, 0.036, 0.026], glint: 0.6, sea: [0.7, 0], trails: 0.3, ice: 0, veil: [0.34, 0.70, 0.22, 0.76], veilK: 0.52, veilTint: [1.08, 0.98, 0.74], cloudSun: 1.0, cloudAmb: 0.95, lamps: 0.1,
    cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 1900, dense: 0.5, fill: 0.2, billow: 0.7, clear: 0.45, whole: 0.9, cover: 0.6, thick: [0.05, 0.11] } },
  // 57: the sun has just gone: crimson low in the west, violet over it, and the first dark in the east
  dusk: { el: 3.0, az: 268, E0: 19, mie: 1.5, ms: 1.6, dust: 0.75, dustTo: [1.46, 0.66, 0.50], belt: 0.70, sat: 1.10, tint: [0.96, 0.78, 0.92], sunTint: [1.42, 0.62, 0.46], disc: 240, stars: 0.12, air: 1.05, landSun: 1.7, landAmb: 3.0, env: 2.7, caps: NONE, under: [0, 0, 0.6],
    water: [0.014, 0.030, 0.050], glint: 0.9, sea: [0.7, 0], trails: 0.6, ice: 0, flakes: 0.7, veil: [0.46, 0.72, 0.38, 0.84], veilK: 0.46, veilTint: [1.16, 0.82, 0.92], cloudSun: 1.5, cloudAmb: 1.15, lamps: 0.85,
    cloud: { kind: 'sheet', family: 1, rags: 0.8, lift: 2000, dense: 0.7, fill: 0.25, billow: 0.8, clear: 0.46, whole: 0.84, cover: 0.8, thick: [0.05, 0.13] } },
  // 58: inside the plume, by night. Nothing has a color; the sea and the ground are just paler than what stands on them, and that is all there is between two flashes
  dryflash: { el: 40, az: 30, E0: 1.5, mie: 1.2, ms: 1.6, dust: 0, sat: 0.45, tint: [1.18, 1.08, 1.12], lift: 0.7, sunTint: [0.14, 0.13, 0.13], disc: 0, stars: 0, air: 1.0, damp: 1.0, landSun: 1, landAmb: 21, env: 4.4, caps: NONE, under: [0, 0, 0],
    water: [0.024, 0.023, 0.024], glint: 0.4, sea: [0.55, 0], trails: 0, ice: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.74, 0.64, 0.62], cloudSun: 1.2, cloudAmb: 1.3, lamps: 1,
    gap: { dark: 0.80, light: 1.7, over: 0.75, haze: 0.38, top: 5, wide: [190, 220], torn: 0.25, pale: [1.22, 0.84, 0.72], deep: [1.06, 0.98, 0.98] }, snows: [0.5, 0, 0.035, 0.25, [0.52, 0.46, 0.42]],
    cloud: { kind: 'storm', lift: 1750, dense: 1, fill: 0.5, billow: 1, ragged: 0.055, drift: 6, clear: -0.06, whole: 0.14, cover: 1, thick: [0.12, 0.19], towers: [0.78, 0.94], tall: 0.7 } },
  // 59: ash sunset: charcoal overhead, one narrow band of amber left along the sea, and in it the sun, blood red, a coin with a hard edge that one can look at; ash comes down through it, and whatever is near stands black against it
  ashglow: { el: 2.5, az: 236, E0: 15, mie: 0.55, ms: 1.6, dust: 0, belt: 0, sat: 0.40, tint: [0.36, 0.315, 0.315], lift: 0.45, sunTint: [0.66, 0.25, 0.125], disc: 0.48, discSize: [0.0180, 0.0186], stars: 0, air: 0.85, damp: 0.6, landSun: 2.6, landAmb: 6.0, env: 2.7, caps: NONE, under: [0, 0, 0],
    water: [0.034, 0.034, 0.038], glint: 1, sea: [0.55, 0], trails: 0.2, ice: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.24, 0.20, 0.20], cloudSun: 1.6, cloudAmb: 0.95, lamps: 0.8,
    gap: { dark: 0.62, light: 1.9, over: 0.66, haze: 0.12, top: 4.4, torn: 0.35, wide: [60, 165], pale: [2.05, 0.92, 0.34], deep: [1.02, 0.98, 1.02] }, snows: [0.45, 0, 0.03, 0.25, [0.70, 0.60, 0.54]],
    cloud: { kind: 'deck', lift: 1150, dense: 1, fill: 0.44, ragged: 0.05, billow: 1, drift: 7, clear: 0.0, whole: 0.13, cover: 0.99, thick: [0.10, 0.18] } },
  // 60: the night of the Bellows: a lid of smoke, lit red from under it as a city lights its clouds
  forge: { el: 36, az: 150, E0: 1.5, mie: 1.1, ms: 1.6, dust: 0, sat: 0.95, tint: [0.62, 0.84, 1.30], lift: 0.4, sunTint: [0.52, 0.66, 0.92], disc: 0, stars: 0.55, air: 1.1, landSun: 1.6, landAmb: 12, env: 4.6, caps: NONE, under: [0, 0, 0],
    water: [0.012, 0.014, 0.020], glint: 0.6, sea: [0.7, 0], trails: 0, ice: 0, veil: [0.30, 0.60, 0.16, 0.60], veilK: 0.70, veilTint: [0.95, 0.70, 0.66], cloudSun: 1.0, cloudAmb: 1.35, lamps: 1,
    gap: { dark: 0.95, light: 0.95, over: 0.85, haze: 0.16, top: 10, torn: 0.5, wide: [190, 220], pale: [1.25, 0.56, 0.42], deep: [0.94, 0.98, 1.10] },
    cloud: { kind: 'deck', lift: 1500, dense: 0.95, fill: 0.4, ragged: 0.05, billow: 1, drift: 7, clear: 0.10, whole: 0.42, cover: 0.95, thick: [0.09, 0.18] } },
  // (and the morning after it, which it turns into in flight: game.scenery.changeSky('forgemorning', 40)). White, clean, cold: the first day without any smoke in it
  forgemorning: { el: 13, az: 104, E0: 15.5, mie: 0.6, ms: 1.6, dust: 0.25, dustTo: [1.08, 1.0, 0.98], sat: 0.72, tint: [0.99, 1.0, 1.02], lift: 0.3, sunTint: [1.06, 1.0, 0.92], disc: 320, stars: 0, air: 1.1, landSun: 1.4, landAmb: 2.3, env: 2.3, caps: NONE, under: [0, 0, 0.2],
    water: [0.008, 0.032, 0.048], glint: 0.8, sea: [0.6, 0], trails: 0.8, ice: 0.6, flakes: 0.9, veil: [0.46, 0.72, 0.34, 0.84], veilK: 0.45, veilTint: [1, 1, 1], cloudSun: 1.1, cloudAmb: 1.1, lamps: 0.4,
    cloud: { kind: 'deck', lift: 1500, dense: 0.7, fill: 0.36, ragged: 0.03, billow: 1, drift: 7, clear: 0.38, whole: 0.80, cover: 0.85, thick: [0.06, 0.13] } },
};
// (whoever flies here without a mission has the game's own names: they stand for the one here that is most like them)
Object.assign(SKY, { overcast: SKY.ashfall, night: SKY.burnlight, dawn: SKY.ember });

// How the picture is graded under them (src/grade.js says what each number does): a black country. Its darks are lifted, or a phone in a lit room shows nothing of it
const G = (of, more) => ({ ...GRADES[of], ...more });
Object.assign(GRADES, {
  ember: G('dawn', { exposure: 0.92, meter: 0.17, black: 0.050, power: 0.92, sat: 1.0, others: 0.9, ink: 0.2 }), steam: G('noon', { exposure: 0.80, meter: 0.36, black: 0.055, power: 0.93, sat: 1.0 }), burnlight: G('night', { exposure: 0.70, black: 0.016, power: 0.88, sat: 1.04, dull: 0.06, others: 1.15 }),
  ashfall: G('storm', { exposure: 0.50, meter: 0.075, black: 0.016, power: 0.92, sat: 0.92, dull: 0.25, others: 1.15, ink: 0.3 }), sulfur: G('noon', { exposure: 0.72, meter: 0.34, black: 0.10, power: 0.98, sat: 1.04, light: [1.02, 1, 0.97] }),
  dryflash: G('night', { exposure: 0.66, black: 0.010, power: 0.84, sat: 0.66, others: 1.2 }), ashglow: G('storm', { exposure: 1.0, meter: 0.16, black: 0.030, power: 0.78, sat: 1.04, dull: 0.2, others: 1.1, ink: 0.2, facing: 0.14, air: 6.5e-5 }),
  forge: G('night', { exposure: 0.70, black: 0.010, power: 0.84, sat: 0.88, dull: 0.2, others: 1.15 }), forgemorning: G('noon', { exposure: 0.74, meter: 0.36, black: 0.055, power: 0.94, sat: 0.94 }),
});
