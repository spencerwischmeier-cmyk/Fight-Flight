// The skies a mission can be flown under. Plain numbers, no graphics: scenery.js hands them to the atmosphere
// (the sky's colours), the world (sea, clouds, the sun or moon's disc, stars) and the land.
//
// Brightness is set by the light itself (E0), never by the camera's exposure, so flames, tracers and explosions
// look the same under every sky. No sky adds work to a frame, except that 'night' works out its stars (a little
// arithmetic for each pixel of sky, no extra texture reads).
//
//   el, az     where the sun (or moon) stands: degrees above the horizon, and round from -Z toward +X
//   E0         its strength; mie = how hazy the air is; ms = how much the sky lights itself
//   belt       the blue-grey band on the horizon away from a low sun and the rose over it, 0 to 1 (atmosphere.js; left out: none)
//   dust       how far the low sky away from the sun is pulled toward a dusty colour, dustTo (mauve; at dawn peach)
//   sat, tint  colourfulness of the finished sky, and a tint on top
//   gap        a storm's: dark air under its deck and one bright torn gap at the horizon (gapAt in atmosphere.js; left out: none)
//   lift       brightens the sky toward the top (an overcast sky is as bright overhead as at the horizon)
//   sunTint    tint and strength of the sunlight itself
//   disc       brightness of the disc; discSize its inner and outer edge; stars their brightness
//   veil       the high cloud sheet: [patches from, to, wisps from, to], veilK how solid, veilTint its colour
//   water      the colour that comes back up out of the sea; glint the strength of the sun's glitter on it
//   caps       cloud that clings to the hills: [along the ridges, lying in the valleys], 0 to 1 (sky-caps.js)
//   damp       how much sooner than elsewhere its far clouds are lost in the haze (0: no sooner); a deck stood out dark to its last mile, and ended in a ruled line
//   under      [rain in far veils below the towers, the sun in shafts through the rifts], as seen from under a deck, and how dark the shadows are that
//              clouds throw into the haze toward a low sun (0 to 1; under() and shaft() in shaders.js)
//   sea        [how high it is running (1 is the usual breeze), how much of it is breaking into white caps (0 to 1)]
//   cloudSun, cloudAmb   strength of sunlight and skylight on the clouds
//   landSun, landAmb     the same on the islands
//   env        how strongly the jets pick up the sky around them
//   cloud      the clouds themselves: what kind, how high, how solid (sky-clouds.js says what each number does)
//   trails, ice   how white the lines drawn by far aircraft are; how much ice the high sheet holds (a ring round the sun, sun dogs)
//   flakes     how far the high sheet is broken into small round flakes in rows, a mackerel sky (left out: none)
//   wall       a front that stands (left out: none): where it rains and the sea is rough (storm.js, world.js)
//   bow        a rainbow opposite the sun, and how strong (left out: none; under 0: only before cloud and the rain under it). Costs a little arithmetic for each pixel of sky
//   lamps      how brightly the lights of the base and the lighthouses show (0 is off, 1 is full night)

// The front that stands under the sky 'front': a place on its line, and how deep the bad weather behind it is
export const FRONT = { at: [38400, 35500], wide: 12500 };

// Dusk's clouds. world.js begins with these numbers: the game starts under dusk without setSky ever having been called for it
export const DUSK_SUN = 1.45;      // (the sun on dusk's clouds: cloudSun)
export const DUSK_CLOUD = { kind: 'towers', lift: 0, dense: 1, fill: 0, billow: 0.85, family: 1 }, DUSK_CAPS = [0.55, 0.35];

// 'dusk' is the sky the game was tuned under. Its sun comes from the atmosphere as main.js built it (so the page
// address's ?sunel= and the rest still work); everything else here is what used to be written into the shaders.
export function duskFrom(atmo) {
  return {
    el: atmo.sunElevation * 180 / Math.PI, az: atmo.sunAzimuth * 180 / Math.PI, E0: atmo.E0, mie: atmo.mieScale, ms: atmo.msStrength,
    dust: atmo.dust, dustTo: atmo.dustTo, belt: atmo.belt, sat: 1, tint: [1, 1, 1], lift: 0, sunTint: [1, 1, 1],
    disc: 380, discSize: [0.0040, 0.0086], stars: 0,
    trails: 0.7, ice: 0, flakes: 0.6,
    veil: [0.52, 0.74, 0.40, 0.84], veilK: 0.30, veilTint: [1, 1, 1],
    water: [0.010, 0.060, 0.085], glint: 1, sea: [1, 0], under: [0, 0, 1], damp: 0,
    cloudSun: DUSK_SUN, cloudAmb: 1, landSun: 1, landAmb: 1.25, env: 2.6,      // (land with the sun behind the hills has the whole sky to be lit by: it was as dark as at night)
    cloud: DUSK_CLOUD, caps: DUSK_CAPS,     // scattered and tall: the map the game was tuned with
    lamps: 0.7,
  };
}

export const SKIES = {
  // the sun just up on the other side: clearer, cooler air, gold on the clouds and pink away from the sun
  dawn: {
    el: 5, az: 200, E0: 13, mie: 0.9, ms: 1.5,
    dust: 0.6, belt: 0.9, dustTo: [1.33, 0.93, 0.87], sat: 1.1, tint: [1.03, 0.985, 1.03], lift: 0, sunTint: [1, 1.02, 0.91],      // (a clean band low down, yellow toward the sun, pink away from it: with mauve in both it was a dull grey-lilac morning)
    disc: 300, discSize: [0.0040, 0.0086], stars: 0,
    trails: 0.75, ice: 0.6, flakes: 0.9,
    veil: [0.50, 0.72, 0.38, 0.84], veilK: 0.40, veilTint: [1.06, 0.94, 0.94],
    water: [0.010, 0.056, 0.088], glint: 1, sea: [1, 0], under: [0, 0, 0.9], damp: 0,
    cloudSun: 1, cloudAmb: 1, landSun: 1, landAmb: 1, env: 2.6,
    // thin broken sheets high up (4,000 m), letting the light through
    caps: [0.75, 0.9],
    cloud: { kind: 'sheet', family: 1, rags: 0.85, lift: 2600, dense: 0.6, fill: 0.2, billow: 0.82, clear: 0.45, whole: 0.8, cover: 0.8, thick: [0.07, 0.12] },
    lamps: 0.45,
  },
  // first light on a still sea: mist lies on the water to about 220 m, gold where the sun reaches it, and the hilltops and
  // cliffs stand up out of it into clean air. Whoever flies down into it is hidden
  mist: {
    el: 8, az: 205, E0: 14, mie: 0.75, ms: 1.5,
    dust: 0.55, belt: 0.5, dustTo: [1.26, 0.95, 0.88], sat: 1, tint: [1.03, 1.0, 1.02], lift: 0, sunTint: [1, 1.06, 0.93],      // (sunlit mist is cream, not salmon)
    disc: 320, discSize: [0.0040, 0.0086], stars: 0,
    trails: 0.8, ice: 1,
    veil: [0.55, 0.78, 0.42, 0.86], veilK: 0.30, veilTint: [1.04, 0.95, 0.98],
    water: [0.012, 0.052, 0.074], glint: 1, sea: [0.55, 0], under: [0, 0, 0.5], damp: 0,
    cloudSun: 1.15, cloudAmb: 1.15, landSun: 1, landAmb: 1.1, env: 2.4,
    caps: [0.25, 0.8],
    cloud: { kind: 'deck', lift: -1375, dense: 0.15, fill: 0.4, billow: 0.6, drift: 3, clear: 0.10, whole: 0.55, cover: 0.95, thick: [0.012, 0.054], shift: [0.59375, 0.109375], wakes: [[36200, 28400, 3000], [25350, 12750, 1700], [60480, 9980, 3000]] },
    lamps: 0.6,
  },
  // a high sun in clear air: blue sky, bright white cloud, deep blue water with glitter under the sun
  noon: {
    el: 40, az: 65, E0: 16, mie: 0.7, ms: 1.5,
    dust: 0, dustTo: [1.10, 0.93, 1.12], sat: 1.05, tint: [1, 1, 1], lift: 0, sunTint: [1, 1, 1],
    disc: 380, discSize: [0.0040, 0.0086], stars: 0,
    trails: 0.8, ice: 0.35,
    veil: [0.49, 0.73, 0.38, 0.84], veilK: 0.40, veilTint: [1, 1, 1],
    water: [0.003, 0.021, 0.048], glint: 0.36, sea: [1.2, 0], under: [0, 0, 0], damp: 0,
    cloudSun: 0.84, cloudAmb: 0.82, landSun: 1, landAmb: 1, env: 1.8,
    // fair-weather heaps on one flat base, round-topped, in streets down the wind with clear lanes between: many small, a few big
    caps: [0.6, 0],
    cloud: { kind: 'heaps', lift: 0, dense: 1, fill: 0.3, billow: 1, drift: 9, thick: [0.06, 0.52] },
    lamps: 0,
  },
  // a heavy grey sheet overhead with brighter breaks in it: flat light, no sun to be seen, a dark sea
  overcast: {
    el: 38, az: 20, E0: 18, mie: 0.8, ms: 1.5,
    dust: 0, dustTo: [1.10, 0.93, 1.12], sat: 0.08, tint: [0.70, 0.71, 0.73], lift: 2.0, sunTint: [0.07, 0.07, 0.075],
    disc: 0, discSize: [0.0040, 0.0086], stars: 0,
    veil: [0.34, 0.58, 0.02, 0.40], veilK: 0.94, veilTint: [0.74, 0.75, 0.77],
    water: [0.013, 0.025, 0.027], glint: 1, sea: [1, 0], under: [0, 1, 0], damp: 0.5,      // (a grey sea under a grey lid)
    cloudSun: 3.2, cloudAmb: 0.48, landSun: 1, landAmb: 1.1, env: 2.6,
    // one low grey layer from horizon to horizon, heaped on top, with rifts in it
    caps: [0.95, 0.35],
    cloud: { kind: 'deck', lift: 0, dense: 1, fill: 0.34, ragged: 0.045, billow: 1, drift: 7, clear: 0.15, whole: 0.45, cover: 0.97, thick: [0.10, 0.25] },
    lamps: 0.5,
  },
  // a high moon: stars, a dark sea with the moon's path across it, cloud tops silvered from above
  night: {
    el: 18, az: 44, E0: 1.6, mie: 1.0, ms: 1.5,
    dust: 0, dustTo: [1.10, 0.93, 1.12], sat: 0.8, tint: [1.6, 2.0, 2.6], lift: 0, sunTint: [0.80, 0.90, 1.0],
    disc: 14, discSize: [0.0105, 0.0125], stars: 0.9,
    trails: 0.4, ice: 0.5,
    veil: [0.52, 0.74, 0.40, 0.84], veilK: 0.20, veilTint: [1, 1, 1],
    water: [0.008, 0.045, 0.075], glint: 1, sea: [1, 0], under: [0, 0, 0.5], damp: 0,
    cloudSun: 1.7, cloudAmb: 1.3, landSun: 1, landAmb: 2.1, env: 4.0,     // (the land lifted a little: it must read on a phone in daylight)
    // a few tall clouds, their edges silvered by the moon behind them, and a thin broken sheet over each harbour town, lit from below by its lamps;
    // none at all over the cold north, where the northern lights are (aurora.js)
    caps: [0.5, 0.4],
    cloud: { kind: 'few', lift: 0, dense: 1, fill: 0, billow: 0.9, from: 0.4, to: 0.85, family: 0.5, open: [60480, 9980, 17000], thin: [[34149, 30523, 4200], [23411, 12886, 3600]], glow: 1 },
    lamps: 1,
  },
  // foul weather: a dark deck down at 950 m with towers standing in it, rain, lightning and a grey breaking sea
  // (storm.js draws the rain and the lightning). The horizon is left pale, so there is always a level to fly by
  storm: {
    el: 36, az: 20, E0: 15, mie: 0.9, ms: 1.5, gap: { dark: 0.50, light: 1.75, over: 0.8, haze: 0.22, top: 2.8, wide: [16, 74] },
    dust: 0, dustTo: [1.10, 0.93, 1.12], sat: 0.12, tint: [0.69, 0.70, 0.71], lift: 1.0, sunTint: [0.032, 0.035, 0.041],
    disc: 0, discSize: [0.0040, 0.0086], stars: 0,
    veil: [0.20, 0.42, 0.0, 0.30], veilK: 0.96, veilTint: [0.52, 0.528, 0.54],      // (grey, round 39: in blue on blue it was a picture taken through a filter)
    water: [0.020, 0.036, 0.041], glint: 0.8, sea: [1.15, 1], under: [1, 0, 0], damp: 1.4,
    cloudSun: 1, cloudAmb: 0.66, landSun: 1, landAmb: 1.2, env: 2.2,      // (the deck not far darker than the lid behind its rifts: its scraps were black on white)
    caps: [1, 0.7],
    cloud: { kind: 'storm', lift: -450, dense: 1, fill: 0.45, billow: 1, ragged: 0.065, clear: 0.10, whole: 0.30, cover: 0.97, thick: [0.10, 0.17], towers: [0.78, 0.94], tall: 0.80 },
    lamps: 0.9,
  },
  // an evening after rain: washed air, a low sun on the right, and opposite it a rainbow standing before great towers
  // far off, lit pink. None of them within 15 km of where a flight starts: room to fight in
  rainbow: {
    el: 5, az: 110, E0: 17, mie: 0.6, ms: 1.5,
    dust: 0.5, belt: 0.8, dustTo: [1.10, 0.93, 1.12], sat: 1.02, tint: [1.02, 0.99, 1.04], lift: 0, sunTint: [1.06, 0.92, 0.98],
    disc: 360, discSize: [0.0040, 0.0086], stars: 0, bow: 1,
    trails: 0.7, ice: 0,
    veil: [0.54, 0.76, 0.40, 0.84], veilK: 0.35, veilTint: [1.05, 0.93, 0.96],
    water: [0.008, 0.044, 0.070], glint: 0.9, sea: [1, 0], under: [0, 0, 0.9], damp: 0,
    cloudSun: 2.4, cloudAmb: 0.9, landSun: 1.05, landAmb: 1, env: 2.3,
    caps: [0.8, 0.7],
    cloud: { kind: 'few', lift: 0, dense: 1, fill: 0.2, billow: 0.9, from: 0.30, to: 0.70, family: 1, open: [25600, 38400, 15000] },
    lamps: 0.45,
  },
  // a front that stands (sky-front.js, Standing): some 11 km to the right and ahead of where a flight starts, and over the far half of Harrow, a wall of cloud five
  // kilometres high with rain, lightning and a rough sea under it, lit from top to bottom by a low sun behind the pilot's left shoulder. On this side a clear gold evening, high thin cloud, heaps toward the sun
  front: {
    el: 9, az: 262, E0: 16, mie: 0.8, ms: 1.5,
    dust: 0.45, belt: 0.6, dustTo: [1.16, 0.93, 1.04], sat: 1.04, tint: [1.02, 0.99, 1.02], lift: 0, sunTint: [1.03, 0.98, 0.94],
    disc: 340, discSize: [0.0040, 0.0086], stars: 0,
    trails: 0.5, ice: 0.2, flakes: 0.8, bow: -1.35,      // (a rainbow before the rain: from where a flight starts its foot stands on Harrow)
    veil: [0.50, 0.72, 0.38, 0.82], veilK: 0.42, veilTint: [1.05, 0.95, 0.95],
    water: [0.007, 0.040, 0.066], glint: 0.6, sea: [1.05, 0], under: [0, 0, 1], damp: 0,
    cloudSun: 1.8, cloudAmb: 0.66, landSun: 1.05, landAmb: 1.05, env: 2.3,
    caps: [0.7, 0.3],
    wall: FRONT,
    cloud: { kind: 'wall', wall: FRONT, lift: -350, dense: 1, fill: 0.36, ragged: 0.05, billow: 1, thick: [0.12, 0.24], tall: 1.0, open: [25600, 38400, 8000] },
    lamps: 0.6,
  },
};

export const SKY_NAMES = ['dusk', ...Object.keys(SKIES)];
