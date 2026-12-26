// What the HD-90 Stormglass is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs hd90` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs hd90` prints it)
export default {
  // tall legs, for the trunk hangs low: twin nose wheels ahead of the ramp, mains out of the trunk's floor either side of the bay
  gear: { sit: 1.78, seg: 26, nose: { z: -5.5, r: 0.26, w: 0.16, wheels: 2 }, main: { x: 1.5, z: 3.7, r: 0.37, w: 0.24, tube: 0.085 } },
  // the newest of them all: one sheet of glass, hardly any coaming under the two low panes, a side stick
  cockpit: { age: 'glass', tint: [0.052, 0.05, 0.05], pz: 0.76, over: 0.02, lip: 14, sill: 0.09, stick: 'side', oneScreen: true,
    screens: { radar: [-0.28, -0.1, 0.02, 0.19], attitude: [-0.1, 0.1, 0.02, 0.19], status: [0.1, 0.28, 0.02, 0.19] },
    dials: [['compass', 0, 0.29, 0.028]], glass: [13, -8, 11, 0.007] },
  hook: { z: 7.05, len: 1.8 },
  tank: null,
  plan: { wing1: [1, 0.1, 0.45], hole: [-0.75, 2.2], panel: [0.75, 5.3], edge: ['elevonL', 0.5], wing2: [-1, 0.12, 0.62], door: [-1.2, 6.2], petal: ['bodyFlap', 0.72], tip: ['tipL', 0.7] },
  hurt: null,
};
