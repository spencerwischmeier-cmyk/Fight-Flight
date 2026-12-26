// What the NF-12 Lantern is fitted with, as plain numbers: the rows other aircraft have in the shared tables.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs nf12` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs nf12` prints it)
export default {
  // the mains hang from the wing behind the nacelles' keels and fold inward into it, a fork at the nose
  gear: { sit: 1.62, seg: 26, nose: { z: -4.35, r: 0.25, w: 0.17, fork: true, tube: 0.065 }, main: { x: 2.2, z: 0.02, r: 0.32, w: 0.16, tube: 0.065, fold: 'in' },
    fold: { nose: [0.26, 0, 0, 88], main: [0.26, 270, 0, 88] } },
  // a dark panel of its age: the radar's round scope under a rubber hood in the middle, dials on both sides, no head-up glass
  cockpit: { age: 'early', tint: [0.042, 0.047, 0.047], pz: 0.76, over: 0.05, lip: 15, sill: 0.13, stick: 'centre', scope: true,
    screens: { radar: [-0.072, 0.072, 0.02, 0.164] },
    dials: [['attitude', -0.142, 0.068, 0.054], ['compass', 0.142, 0.068, 0.054], ['speed', -0.252, 0.062, 0.044], ['height', 0.252, 0.062, 0.044], ['g', -0.205, 0.172, 0.043], ['power', 0.205, 0.172, 0.043]],
    glass: null },
  hook: { z: 3.3, len: 1.6 }, tank: null,
  plan: { wing1: [1, 0.55, 0.4], hole: [-0.45, 2.0], panel: [0.35, 0.9], edge: ['flapOuterL', 0.5], wing2: [-1, 0.82, 0.4], door: [-0.35, 3.0], petal: [0, 60] },
  hurt: [
    {at: [4.199, 0.025, -0.416], n: [-0.039, 0.999, 0.001], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.45, 0.674, 2], n: [-0.624, 0.78, 0.048], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.35, 0.801, 0.9], n: [0.568, 0.823, 0.025], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.49, -0.16, 1.072], n: [0.033, 0.984, 0.176], r: 0.5, stage: 2, kind: 'bite', on: 'flapOuterL'},
    {at: [2.584, 0.643, 2.5], n: [0.462, 0.864, 0.202], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [2.42, 0.36, 2.62]},
    {at: [-0.019, 3.49, 5.64], n: [-0.998, 0.04, 0.042], r: 0.45, stage: 3, kind: 'tip', long: 1.64},
    {at: [-5.868, 0.091, -0.419], n: [0.042, 0.999, 0.001], r: 0.45, stage: 3, kind: 'through'},
    {at: [-0.35, -0.538, 3], n: [-0.561, -0.815, 0.142], r: 0.46, stage: 3, kind: 'door'},
  ],
};
