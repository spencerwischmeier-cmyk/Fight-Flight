// What the CD-33 Larkspur is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs cd33` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs cd33` prints it)
export default {
  // a light fork under the seat, ahead of the mouths (nothing it throws up goes in); mains from the body's lower corners, splayed out inside the inner pylons
  gear: { sit: 1.66, nose: { z: -4.35, r: 0.23, w: 0.15, fork: true }, main: { x: 1.3, from: 0.86, z: 1.55, r: 0.32, w: 0.2 }, fold: { nose: [0.4, 0, 0, 88], main: [0.4, 330, 0, 88] } },
  // the newest of the small ones: one big screen in the middle, two small ones and two standby dials under them, a side stick, a hair-thin glass
  cockpit: { age: 'glass', tint: [0.07, 0.077, 0.076], pz: 0.74, over: 0.03, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.098, 0.098, 0.022, 0.218], attitude: [-0.24, -0.132, 0.022, 0.13], status: [0.132, 0.24, 0.022, 0.13] },
    dials: [['power', -0.186, 0.182, 0.03], ['compass', 0.186, 0.182, 0.03]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 2, true],          // (what cockpitstest expects to find in it)
  hook: { z: 3.2, len: 1.5 },
  tank: { x: 2.6, at: 0.4, long: 3.9 },
  plan: { wing1: [1, 0.36, 0.5], hole: [-0.6, 1.25], panel: [0.6, 1.2], edge: ['elevonL', 0.5], wing2: [-1, 0.4, 0.28], door: [-0.4, 4.1], petal: [0, 60] },
  hurt: [
    { at: [2.288, -0.283, 2.856], n: [0.088, 0.996, -0.008], r: 0.3, stage: 1, kind: 'through' },
    { at: [-0.6, 0.459, 1.25], n: [-0.26, 0.965, 0.02], r: 0.26, stage: 1, kind: 'hole' },
    { at: [0.6, 0.46, 1.2], n: [0.261, 0.965, 0.02], r: 0.42, stage: 2, kind: 'panel' },
    { at: [-3.44, -0.39, 4.981], n: [0, 1, 0.021], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL' },
    { at: [0.236, 0.409, 6.46], n: [0.471, 0.863, 0.181], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0, 6.58] },
    { at: [-3.261, 1.525, 5.55], n: [-0.977, -0.212, -0.02], r: 0.45, stage: 3, kind: 'tip', long: 1.26 },
    { at: [-2.42, -0.306, 2.078], n: [-0.094, 0.993, -0.067], r: 0.56, stage: 3, kind: 'through' },
    { at: [-0.4, -0.64, 4.1], n: [0.376, -0.926, 0.034], r: 0.46, stage: 3, kind: 'door' },
  ],
};
