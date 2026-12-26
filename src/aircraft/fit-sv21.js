// What the SV-21 Foxglove is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs sv21` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs sv21` prints it)
export default {
  // two small nose wheels under the seat, the mains behind the two weapon bays
  gear: { sit: 1.72, nose: { z: -4.7, r: 0.23, w: 0.15, wheels: 2 }, main: { x: 1.48, z: 2.95, r: 0.34, w: 0.22 }, saw: 0.2,
    fold: { nose: [0.4, 0, 0, 88], main: [0.26, 225, 0, 88] } },
  // one dark sheet of glass, the middle picture tallest, hardly a coaming, a side stick
  cockpit: { age: 'glass', tint: [0.042, 0.05, 0.05], pz: 0.76, over: 0.03, lip: 14, sill: 0.085, stick: 'side', oneScreen: true,
    screens: { radar: [-0.29, -0.115, 0.02, 0.165], attitude: [-0.115, 0.115, 0.02, 0.225], status: [0.115, 0.29, 0.02, 0.165] },
    dials: [['compass', 0, 0.305, 0.026]], glass: [13, -8, 11, 0.007] },
  hook: { z: 4.35, len: 1.7 }, tank: null,
  plan: { wing1: [1, 0.35, 0.4], hole: [-0.6, 1.4], panel: [0.5, 0.4], edge: ['elevonL', 0.5], wing2: [-1, 0.42, 0.4], door: [-0.6, 4.3], petal: ['lid', 0.35], tip: ['tailL', 0.8] },
  hurt: [
    {at: [3.21, 0.001, 1.389], n: [0.132, 0.991, -0.008], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.6, 0.551, 1.4], n: [-0.647, 0.762, 0.036], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.5, 0.665, 0.4], n: [0.614, 0.789, 0.018], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.7, -0.234, 3.867], n: [0.006, 0.997, 0.083], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [-0.194, 0.458, 5.06], n: [0.148, 0.975, 0.163], r: 0.3, stage: 2, kind: 'bite', on: 'lid'},
    {at: [-1.454, 0.456, 6.605], n: [0.652, 0.752, 0.099], r: 0.5, stage: 3, kind: 'bite', on: 'tailL'},
    {at: [-3.532, -0.04, 1.557], n: [-0.132, 0.991, -0.011], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.6, -0.459, 4.3], n: [-0.104, -0.986, 0.132], r: 0.46, stage: 3, kind: 'door'},
  ],
};
