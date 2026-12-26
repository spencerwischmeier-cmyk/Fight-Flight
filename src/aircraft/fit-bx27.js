// What the BX-27 Halyard is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs bx27` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs bx27` prints it)
export default {
  // light and narrow, as the body is: a fork at the nose, the mains out of the intake trunks and splayed a little
  gear: { sit: 1.55, nose: { z: -4.35, r: 0.22, w: 0.15, fork: true, tube: 0.06 }, main: { x: 1.2, from: 0.8, z: 0.75, r: 0.3, w: 0.19, tube: 0.07 },
    fold: { nose: [0.12, 0, 0, 98], main: [0.54, 0, 24, 78] } },
  // a generation on from the first jets, and a small seat: a broad attitude screen in the middle between two narrow ones, low slim coaming, centre stick
  cockpit: { age: 'glass', tint: [0.07, 0.076, 0.078], pz: 0.74, over: 0.03, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.262, -0.118, 0.024, 0.186], attitude: [-0.1, 0.1, 0.022, 0.214], status: [0.118, 0.262, 0.024, 0.186] },
    dials: [['compass', 0, 0.268, 0.03]], glass: [13.2, -7, 11, 0.008] },
  hook: { z: 4.0, len: 1.6 }, tank: null, // where it is torn: the wings' long skins, the end plate, the shoulder over the engine
  plan: { wing1: [1, 0.6, 0.38], hole: [-0.4, 2.7], panel: [0.36, -0.1], edge: ['flapL', 0.5], wing2: [-1, 0.26, 0.42], door: [-0.24, 4.1], petal: [0, 60], tip: ['elevonR', 0.55] },
  hurt: [
    {at: [2.602, 0.068, -0.321], n: [-0.028, 1, -0.001], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.4, 0.392, 2.7], n: [-0.909, 0.368, -0.197], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.36, 0.434, -0.1], n: [0.822, 0.57, 0.013], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-2.487, 0.015, 0.551], n: [0.095, 0.99, 0.105], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
    {at: [0.209, 0.393, 6.73], n: [0.514, 0.839, 0.181], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0.03, 6.85]},
    {at: [2.221, 1.735, 4.326], n: [0.179, 0.978, 0.104], r: 0.5, stage: 3, kind: 'bite', on: 'elevonR'},
    {at: [-1.502, 0.035, -0.999], n: [0.046, 0.999, 0.024], r: 0.46, stage: 3, kind: 'through'},
    {at: [-0.24, -0.496, 4.1], n: [-0.316, -0.949, -0.01], r: 0.46, stage: 3, kind: 'door'},
  ],
};
