// What the BX-27 Halyard is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs bx27` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs bx27` prints it)
export default {
  // broad and strong, as the body is: twin wheels at the nose ahead of the mouths, the mains out of the trunks under the wing's roots, well apart
  gear: { sit: 1.95, every: 0.6, seg: 24, nose: { z: -5.75, r: 0.26, w: 0.165, wheels: 2 }, main: { x: 1.85, from: 1.3, z: 2.35, r: 0.38, w: 0.25 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.4, 210, 0, 98] } },
  // a generation on from the first jets: one broad screen in the middle, lower than the two narrow ones beside it, a low slim coaming, a stick between the knees
  cockpit: { age: 'glass', tint: [0.07, 0.076, 0.078], pz: 0.74, over: 0.03, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.262, -0.118, 0.024, 0.186], attitude: [-0.1, 0.1, 0.022, 0.214], status: [0.118, 0.262, 0.024, 0.186] },
    dials: [['compass', 0, 0.268, 0.03]], glass: [13.2, -7, 11, 0.008] },
  hook: { z: 5.5, len: 1.85 }, tank: { x: 3.0, at: 0.42, long: 4.6 },
  // where it is torn: the wings' long skins, a shoulder, the flap's end, an engine's door, a pipe, the top of a fin
  plan: { wing1: [1, 0.36, 0.42], hole: [-0.95, 1.6], panel: [0.85, -0.6], edge: ['elevonL', 0.5], wing2: [-1, 0.42, 0.3], door: [-0.95, 5.8], petal: [0, 60] },
  hurt: [
    { at: [3.472, -0.039, 2.657], n: [0.073, 0.997, -0.004], r: 0.3, stage: 1, kind: 'through' },
    { at: [-0.95, 0.757, 1.6], n: [0.005, 1, -0.027], r: 0.26, stage: 1, kind: 'hole' },
    { at: [0.85, 0.65, -0.6], n: [-0.156, 0.985, -0.068], r: 0.42, stage: 2, kind: 'panel' },
    { at: [-2.84, -0.13, 6.292], n: [-0.011, 0.998, 0.055], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL' },
    { at: [1.062, 0.443, 8.96], n: [0.431, 0.867, 0.251], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.8, -0.01, 9.08] },
    { at: [-2.518, 3.161, 8.17], n: [-0.916, -0.399, 0.033], r: 0.45, stage: 3, kind: 'tip', long: 1.65 },
    { at: [-3.784, -0.068, 2.253], n: [-0.087, 0.996, -0.021], r: 0.56, stage: 3, kind: 'through' },
    { at: [-0.95, -0.723, 5.8], n: [-0.209, -0.977, 0.035], r: 0.46, stage: 3, kind: 'door' },
  ],
};
