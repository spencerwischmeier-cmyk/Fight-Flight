// What the SJ-50 Slipjib is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs sj50` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs sj50` prints it)
export default {
  // a light fork under the seat, well ahead of the mouths; the mains out of the trunks' lower corners, beside the weapon bay
  gear: { sit: 1.56, nose: { z: -4.95, r: 0.24, w: 0.15, fork: true }, main: { x: 1.36, from: 1.0, z: 2.0, r: 0.33, w: 0.2 }, fold: { nose: [0.4, 0, 0, 88], main: [0.54, 195, 0, 88] } },
  // a record-breaker's panel: the speed on the biggest dial, in the middle, over one wide screen; two narrow screens beside them
  cockpit: { age: 'glass', tint: [0.066, 0.07, 0.076], pz: 0.74, over: 0.03, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.262, -0.106, 0.03, 0.216], attitude: [0.106, 0.262, 0.03, 0.216], status: [-0.09, 0.09, -0.002, 0.074] },
    dials: [['speed', 0, 0.156, 0.066]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 1, true],          // (what cockpitstest expects to find in it)
  hook: { z: 4.2, len: 1.5 },
  tank: { x: 2.45, at: 0.42, long: 3.8 },
  plan: { wing1: [1, 0.34, 0.42], hole: [-0.62, 1.2], panel: [0.66, 3.6], edge: ['aileronL', 0.5], wing2: [-1, 0.68, 0.32], door: [-0.5, 4.3], petal: [0, 60] },
  hurt: [
    {at: [2.728, 0.196, 2.65], n: [0, 1, 0.001], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.62, 0.667, 1.2], n: [-0.167, 0.986, -0.011], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.66, 0.687, 3.6], n: [0.076, 0.997, 0.001], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.49, 0.095, 6.229], n: [0, 1, 0.021], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.903, 0.441, 8.1], n: [0.481, 0.833, 0.272], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.66, 0.02, 8.22]},
    {at: [-2.452, 2.425, 7.06], n: [-0.941, -0.338, -0.01], r: 0.45, stage: 3, kind: 'tip', long: 1.29},
    {at: [-4.156, 0.164, 3.574], n: [-0.057, 0.998, -0.016], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.5, -0.702, 4.3], n: [0.123, -0.992, 0.015], r: 0.46, stage: 3, kind: 'door'},
  ],
};
