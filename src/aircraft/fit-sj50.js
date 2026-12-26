// What the SJ-50 Slipjib is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs sj50` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs sj50` prints it)
export default {
  // the wing is on top and turns: nothing stands on it. A light nose fork, the mains splayed out of the trunks' lower corners
  gear: { sit: 1.52, nose: { z: -3.75, r: 0.23, w: 0.15, fork: true }, main: { x: 1.08, from: 0.6, z: 2.05, r: 0.3, w: 0.18 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.4, 210, 0, 88] } },
  // a record-breaker's panel: the speed is the biggest thing on it, in the middle; one round scope, the rest small dials
  cockpit: { age: 'older', tint: [0.062, 0.066, 0.076], pz: 0.74, over: 0.05, lip: 14.5, sill: 0.1, stick: 'centre', scope: true,
    screens: { radar: [-0.262, -0.118, 0.018, 0.162] },
    dials: [['speed', 0, 0.088, 0.074], ['attitude', 0.152, 0.064, 0.05], ['height', 0.252, 0.056, 0.036], ['compass', 0, 0.21, 0.036], ['g', 0.122, 0.17, 0.034], ['power', 0.216, 0.158, 0.04]],
    glass: [13.2, -7, 10.5, 0.014] },
  hook: { z: 3.5, len: 1.5 },
  tank: null,          // (nowhere to hang one: the wing turns)
  plan: { wing1: [1, 0.34, 0.42], hole: [-0.42, 3.3], panel: [0.36, 4.6], edge: ['flapL', 0.5], wing2: [-1, 0.6, 0.42], door: [-0.3, 3.2], petal: [0, 60] },
  // (made with the wing's one mover standing for both halves: tools/hurtspots.mjs, once it knows `wing`)
  hurt: [
    {at: [2.607, 1.124, 0.774], n: [-0.005, 1, 0.017], r: 0.3, stage: 1, kind: 'through', on: 'wing'},
    {at: [-0.42, 0.585, 3.3], n: [-0.583, 0.812, -0.037], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.36, 0.647, 4.6], n: [0.556, 0.831, 0.029], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-2.1, 1.06, 1.52], n: [-0.004, 0.989, 0.147], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
    {at: [0.22, 0.411, 7.26], n: [0.512, 0.843, 0.166], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0.03, 7.38]},
    {at: [-0.01, 3.49, 6.86], n: [-1, 0.002, 0.022], r: 0.45, stage: 3, kind: 'tip', long: 1.29},
    {at: [-4.18, 1.138, 0.77], n: [0.013, 1, 0.012], r: 0.26, stage: 3, kind: 'through', on: 'wing'},
    {at: [-0.3, -0.614, 3.2], n: [-0.311, -0.95, -0.035], r: 0.46, stage: 3, kind: 'door'},
  ],
};
