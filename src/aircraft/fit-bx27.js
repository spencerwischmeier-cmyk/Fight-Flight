// What the BX-27 Halyard is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs bx27` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs bx27` prints it)
export default {
  // broad and strong, as the body is: twin wheels at the nose ahead of the mouths, the mains out of the trunks under the wing's roots, well apart
  gear: { sit: 1.95, nose: { z: -5.75, r: 0.26, w: 0.165, wheels: 2 }, main: { x: 1.85, from: 1.3, z: 2.35, r: 0.38, w: 0.25 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.4, 210, 0, 98] } },
  // a generation on from the first jets: one broad screen in the middle, lower than the two narrow ones beside it, a low slim coaming, a stick between the knees
  cockpit: { age: 'glass', tint: [0.07, 0.076, 0.078], pz: 0.74, over: 0.03, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.262, -0.118, 0.024, 0.186], attitude: [-0.1, 0.1, 0.022, 0.214], status: [0.118, 0.262, 0.024, 0.186] },
    dials: [['compass', 0, 0.268, 0.03]], glass: [13.2, -7, 11, 0.008] },
  hook: { z: 5.5, len: 1.85 }, tank: { x: 3.0, at: 0.42, long: 4.6 },
  plan: null,
  hurt: null,
};
