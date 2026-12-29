// The Cinnabar's own skies, laid over the ones there are (src/sky.js says what each number does) while the country is up: hardly a cloud, and those high; a pale hot horizon at noon, the long red light of
// dusk through dust, bitter clear nights, an overcast that is brown with sand. `air`: how thick the haze lies, times the sky's own. No cloud clings to a hill here (caps: the hills it would cling to are home's). `pace`: a ray goes in longer strides through a sky
// with so little in it (world.js): a twentieth of a frame, that the ground has.
const NONE = [0, 0], AWAY = [25600, 38400, 0];
export const SKY = {
  noon: {
    el: 46, E0: 15, mie: 1.1, ms: 1.6, dust: 0.34, dustTo: [1.12, 1.0, 0.86], sat: 0.96, tint: [1.03, 1.0, 0.95], sunTint: [1.03, 1, 0.94], air: 1.2,
    veil: [0.60, 0.86, 0.50, 0.92], veilK: 0.22, veilTint: [1.03, 1, 0.95], trails: 0.8, ice: 0.2, water: [0.006, 0.040, 0.052], under: [0, 0, 0], caps: NONE,
    cloudSun: 0.9, cloudAmb: 0.95, cloud: { kind: 'heaps', pace: 1.35, lift: 1300, dense: 0.9, fill: 0.3, billow: 1, drift: 9, thick: [0.04, 0.26], bare: 0.05 }, landAmb: 1.05,
  },
  // (the sun a hand over the horizon and not on it: there every dune lay in the shadow of the next, and there was no lit side to be seen)
  dusk: {
    el: 6.2, dust: 0.42, dustTo: [1.12, 0.96, 1.03], mie: 1.35, sat: 1.18, tint: [1.03, 0.985, 0.96], sunTint: [1.10, 0.95, 0.76], air: 1.0, landSun: 1.9, landAmb: 0.68, caps: NONE, water: [0.012, 0.050, 0.060], trails: 0.8, flakes: 0.8,
    veil: [0.48, 0.72, 0.36, 0.82], veilK: 0.42, veilTint: [1.05, 0.96, 0.92], cloud: { kind: 'sheet', pace: 1.35, family: 1, rags: 0.9, lift: 3000, dense: 0.45, fill: 0.2, billow: 0.5, clear: 0.62, whole: 0.92, cover: 0.6, thick: [0.06, 0.10] },
  },
  // (the sun a hand's breadth over the east, and a pale band of haze all round the horizon: what stands on the salt stands dark against it)
  dawn: {
    el: 6.8, az: 82, E0: 15, dust: 0.42, dustTo: [1.10, 0.975, 1.04], mie: 1.4, sat: 1.14, sunTint: [1.12, 0.98, 0.82], air: 1.1, landSun: 1.9, landAmb: 0.68, caps: NONE, veilK: 0.30,
    cloud: { kind: 'sheet', pace: 1.35, family: 1, rags: 0.9, lift: 3200, dense: 0.4, fill: 0.2, billow: 0.5, clear: 0.66, whole: 0.95, cover: 0.55, thick: [0.05, 0.09] },
  },
  overcast: {
    sat: 0.42, tint: [0.82, 0.73, 0.60], lift: 1.5, sunTint: [0.16, 0.135, 0.10], veilTint: [0.90, 0.80, 0.66], caps: NONE, air: 1.4, under: [0, 0.8, 0], damp: 0.7, landAmb: 2.2,
    cloud: { kind: 'deck', pace: 1.15, lift: 1100, dense: 0.9, fill: 0.34, ragged: 0.03, billow: 0.7, drift: 7, clear: 0.18, whole: 0.55, cover: 0.96, thick: [0.08, 0.18] },
  },
  night: { landAmb: 2.9, landSun: 9, sunTint: [0.62, 0.95, 1.85], mie: 0.55, stars: 3.0, sat: 0.85, tint: [1.45, 1.9, 2.7], veilK: 0.08, caps: NONE, air: 0.7, under: [0, 0, 0], cloud: { kind: 'few', pace: 1.3, lift: 2200, dense: 0.6, fill: 0, billow: 0.9, from: 0.80, to: 0.99, family: 0.4, open: AWAY } },
  // the hour of the storm: the sun a white coin behind high dust, the horizon the colour of a lion (dust.js brings the wall)
  dust: {
    el: 33, az: 65, E0: 16, mie: 2.2, ms: 1.7, dust: 0.80, dustTo: [1.33, 0.985, 0.60], sat: 0.98, tint: [1.0, 0.88, 0.66], lift: 0.25, sunTint: [0.80, 0.70, 0.48], air: 0.80, disc: 160, discSize: [0.0040, 0.0100], stars: 0,
    trails: 0.3, ice: 0, veil: [0.30, 0.60, 0.20, 0.70], veilK: 0.55, veilTint: [1.08, 0.94, 0.72], water: [0.020, 0.050, 0.050], glint: 0.4, sea: [1.2, 0.3], under: [0, 0, 0], damp: 1, cloudSun: 0.8, cloudAmb: 0.9, landSun: 2.05, landAmb: 0.42, env: 2.0, caps: NONE,
    cloud: { kind: 'heaps', pace: 1.35, lift: 2600, dense: 0.4, fill: 0.2, billow: 0.9, drift: 9, thick: [0.03, 0.12], bare: 0.16 }, lamps: 0.55,
  },
};
