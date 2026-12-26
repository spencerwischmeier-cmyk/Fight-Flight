// What the HD-90 Stormglass is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs hd90` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs hd90` prints it)
export default {
  // tall legs, for the trunk hangs low: twin nose wheels ahead of the ramp, mains out of the trunk's floor either side of the bay
  gear: { sit: 2.12, seg: 26, nose: { z: -5.5, r: 0.26, w: 0.16, wheels: 2 }, main: { x: 1.5, z: 3.7, r: 0.37, w: 0.24, tube: 0.085 },
    fold: { nose: [0.26, 180, 0, 98], main: [0.4, 180, 0, 88] } },
  // the newest of them all: one sheet of glass, hardly any coaming under the two low panes, a side stick
  cockpit: { age: 'glass', tint: [0.052, 0.05, 0.05], pz: 0.76, over: 0.02, lip: 14, sill: 0.09, stick: 'side', oneScreen: true,
    screens: { radar: [-0.225, -0.078, 0.02, 0.172], attitude: [-0.078, 0.078, 0.02, 0.172], status: [0.078, 0.225, 0.02, 0.172] },      // (round 18: any wider and its outer quarters stood behind the side panels)
    dials: [['compass', 0, 0.29, 0.028]], glass: [13, -8, 11, 0.007] },
  hook: { z: 7.05, len: 1.8 },
  tank: null,
  plan: { wing1: [1, 0.1, 0.45], hole: [-0.75, 2.2], panel: [0.75, 5.3], edge: ['elevonL', 0.5], wing2: [-1, 0.12, 0.62], door: [-1.2, 6.2], petal: ['bodyFlap', 0.72], tip: ['tipL', 0.7] },
  hurt: [
    {at: [2.49, 0.133, 3.693], n: [0.34, 0.94, -0.015], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.75, 0.709, 2.2], n: [-0.148, 0.988, -0.041], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.75, 0.688, 5.3], n: [0.027, 0.999, 0.03], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-2.575, -0.087, 8.8], n: [0, 0.991, 0.134], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [0.88, -0.929, 9.91], n: [-0.007, 0.968, 0.25], r: 0.3, stage: 2, kind: 'bite', on: 'bodyFlap'},
    {at: [-3.508, 0.012, 8.633], n: [-0.096, 0.995, -0.015], r: 0.5, stage: 3, kind: 'bite', on: 'tipL'},
    {at: [-2.528, 0.14, 5.313], n: [-0.325, 0.946, -0.01], r: 0.56, stage: 3, kind: 'through'},
    {at: [-1.2, -1.286, 6.2], n: [0, -0.998, 0.055], r: 0.46, stage: 3, kind: 'door'},
  ],
};
