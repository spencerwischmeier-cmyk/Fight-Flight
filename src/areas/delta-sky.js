// The skies of the Thousand Mouths, laid over the ones there are (src/sky.js says what each number does; `air`: how thick the haze lies, times the sky's own; `rains`: 1, it rains under it, src/storm.js). Wet air: every hill behind the next is
// paler and bluer, the sun has a wide white glare round it, and the clouds stand up in heaps over the forest from ten in the morning on. The sea off the mouths is brown for miles (`water`).
import { SKIES } from '../sky.js';
const NIGHT = SKIES.night, NONE = [0, 0], SILT = [0.030, 0.0235, 0.0125], HEAPS = { kind: 'heaps', lift: -350, dense: 1, fill: 0.35, billow: 1.05, drift: 5, thick: [0.08, 0.50], bare: -0.07 }, LAMPLIT = { ...NIGHT.cloud, open: [60480, 9980, 0], thin: [[35468, 41548, 3400]] };
export const SKY = {
  // (haze and heaps of cloud, their shadows over the forest)
  noon: { el: 54, az: 72, E0: 16.5, mie: 1.7, ms: 1.7, dust: 0.22, dustTo: [1.02, 1.0, 1.02], sat: 0.90, tint: [0.99, 1.0, 0.98], sunTint: [1.03, 1, 0.92], air: 1.6, veil: [0.52, 0.80, 0.42, 0.88], veilK: 0.34, veilTint: [1.02, 1, 0.97], ice: 0.1, water: SILT, glint: 0.4, sea: [0.75, 0], under: [0, 0, 0], caps: NONE, cloudAmb: 0.95, landAmb: 0.95, cloud: HEAPS },
  // (the sun a hand over the trees in the east; mist in every arm of the river, and all of it gold)
  dawn: { el: 4.4, az: 78, E0: 15.5, mie: 1.8, ms: 1.6, dust: 0.8, dustTo: [1.26, 1.02, 0.88], sat: 0.98, sunTint: [1.10, 0.98, 0.84], air: 1.7, landSun: 1.7, landAmb: 2.4, water: SILT, sea: [0.45, 0], caps: NONE, veilK: 0.32,
    cloud: { kind: 'sheet', family: 1, rags: 0.9, lift: 2600, dense: 0.45, fill: 0.2, billow: 0.6, clear: 0.62, whole: 0.93, cover: 0.55, thick: [0.05, 0.10] } },
  // (a red sun going down into steam; towers of cloud in the south that will be tonight's rain)
  dusk: { mie: 1.8, dust: 0.8, dustTo: [1.30, 0.95, 0.84], sat: 1.0, tint: [1.04, 0.98, 0.96], sunTint: [1.08, 0.95, 0.84], air: 2.4, landSun: 1.6, landAmb: 1.9, water: SILT, sea: [0.55, 0], caps: NONE, veilK: 0.40 },
  // (white haze: no shadow, no horizon; for the hunt among the teeth)
  overcast: { landAmb: 2.2, sat: 0.42, tint: [0.98, 1.0, 0.95], lift: 1.2, air: 2.3, gap: { dark: 0.92, light: 1.3, over: 0.96, haze: 0.25, top: 9, wide: [26, 85] }, damp: 1.0, water: SILT, caps: NONE, under: [0, 0, 0] },      // (no shafts of sun in a white haze: their veil drew a pale line round every cloud. Round 38)
  mist: { el: 7, az: 80, mie: 1.6, sat: 0.92, dust: 0.6, dustTo: [1.20, 1.02, 0.90], air: 1.5, water: SILT, caps: NONE },
  // the warm rain: grey and green, straight down, heavy; never black under the trees, and the light comes from everywhere
  rain: { el: 48, az: 60, E0: 15.5, mie: 1.1, ms: 1.6, dust: 0, dustTo: [1, 1, 1], sat: 0.34, tint: [0.44, 0.51, 0.465], lift: 1.1, sunTint: [0.085, 0.092, 0.080], disc: 0, discSize: [0.0040, 0.0086], stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.80, 0.88, 0.84],
    water: SILT, glint: 0.6, sea: [0.6, 0.15], under: [1, 0, 0], damp: 1.5, cloudSun: 1, cloudAmb: 0.75, landSun: 1.2, landAmb: 6.2, env: 2.2, caps: NONE, air: 1.5, gap: { dark: 0.88, light: 1.5, over: 0.95, haze: 0.30, top: 7, wide: [26, 85] }, rains: 1, warm: 1, lamps: 0.45, trails: 0, ice: 0,
    cloud: { kind: 'storm', lift: -520, dense: 1, fill: 0.5, billow: 0.9, ragged: 0.05, clear: -0.10, whole: 0.10, cover: 1, thick: [0.12, 0.18], towers: [0.86, 0.97], tall: 0.7 } },
  // the storm of the afternoon: a green-black deck, one torn gap at the horizon, sheets of lightning
  storm: { landAmb: 6.0, landSun: 1.3, sat: 0.42, tint: [0.55, 0.62, 0.58], lift: 1.0, water: [0.045, 0.040, 0.026], sea: [0.9, 0.5], air: 1.5, caps: NONE, rains: 1,
    cloud: { kind: 'storm', lift: -470, dense: 1, fill: 0.5, billow: 1, ragged: 0.05, clear: -0.06, whole: 0.14, cover: 1, thick: [0.12, 0.19], towers: [0.80, 0.95], tall: 0.8 } },
  // the same by night: black water, rain in the lamps, and every few seconds the whole of it white (the Ferryman's night)
  deluge: { el: 30, az: 20, E0: 1.5, mie: 1.0, ms: 1.5, dust: 0, dustTo: [1, 1, 1], sat: 0.55, tint: [1.0, 1.35, 1.6], lift: 0.7, sunTint: [0.16, 0.18, 0.20], disc: 0, discSize: [0.0040, 0.0086], stars: 0, veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.60, 0.72, 0.84],
    water: [0.020, 0.022, 0.018], glint: 0.6, sea: [0.8, 0.2], under: [1, 0, 0], damp: 1.2, cloudSun: 1.2, cloudAmb: 0.9, landSun: 1, landAmb: 24, env: 3.8, caps: NONE, air: 1.6, rains: 1, warm: 0.4, lamps: 1, trails: 0, ice: 0,
    cloud: { kind: 'storm', lift: -520, dense: 1, fill: 0.5, billow: 1, ragged: 0.05, clear: -0.06, whole: 0.14, cover: 1, thick: [0.12, 0.19], towers: [0.80, 0.95], tall: 0.8 } },
  // (warm, thick night: few stars, a moon with a ring round it. A night one can fly by: the land has three times the light it had, so that on a phone in a lit room the water is paler than the trees and the hills stand before one another; the sky stays as dark as it was)
  // (its clouds were the home waters' own, with the red of Harrow Quay's lamps on them over a forest without a lamp: now it is Stiltmarket's, over Stiltmarket. Round 38)
  night: { cloud: LAMPLIT, landAmb: 21, landSun: 7, mie: 0.9, sat: 0.8, tint: [1.15, 1.6, 2.0], stars: 0.8, veilK: 0.20, caps: NONE, air: 1.6, water: [0.020, 0.022, 0.018], under: [0, 0, 0], sea: [0.5, 0] },
  // (no moon: stars to the rim of the world and nothing on the water but its own fire; for 35)
  moonless: { ...NIGHT, cloud: { ...LAMPLIT, thin: [], glow: 0 }, el: 30, az: 200, E0: 0.9, env: 6, landAmb: 30, landSun: 1, mie: 0.8, sat: 0.7, tint: [1.0, 1.35, 1.7], disc: 0, glint: 0, sunTint: [0.10, 0.12, 0.14], stars: 1.5, veilK: 0.08, caps: NONE, air: 1.2, water: [0.006, 0.008, 0.009], under: [0, 0, 0], sea: [0.35, 0], cloudSun: 0.7, cloudAmb: 1.0 },
  // (the rain has just gone over: the sun comes in under the cloud, every hollow steams, and a bow stands over the forest; how 36 ends)
  rainbow: { el: 7, mie: 1.2, sat: 1.0, dust: 0.45, dustTo: [1.18, 1.0, 0.94], sunTint: [1.08, 0.96, 0.86], air: 1.9, landSun: 1.35, landAmb: 1.15, water: SILT, sea: [0.5, 0], caps: NONE, veilK: 0.34 },
};
