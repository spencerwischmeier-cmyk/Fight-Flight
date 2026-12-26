// What the PA-60 Nettle is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs pa60` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs pa60` prints it)
export default { 
  // main wheels in the pods under the wing, folding back into the booms; tall legs, to keep the blades off the ground
  gear: { sit: 2.36, seg: 24, every: 0.6, nose: { z: -4.6, r: 0.27, w: 0.19, fork: true, tube: 0.08 }, main: { x: 2.38, z: 1.38, r: 0.34, w: 0.22, fork: true, fold: 'aft', tube: 0.085, edge: 0.04 },
    fold: { nose: [0.26, 0, 0, 98], main: [0.26, 0, 0, 98] } },
  hook: { z: 1.5, len: 2.3 },
  // a tub of armour with one big square screen in the middle for finding things on the ground, and round dials either side of it: the
  // blades' power is the first one the eye falls on
  cockpit: { age: 'rugged', tint: [0.072, 0.08, 0.084], pz: 0.75, over: 0.055, lip: 15, sill: 0.13, stick: 'heavy', armour: true,
    screens: { radar: [-0.098, 0.098, 0.02, 0.216] },
    dials: [['power', -0.176, 0.066, 0.05], ['speed', -0.25, 0.158, 0.036], ['height', -0.166, 0.172, 0.04], ['attitude', 0.176, 0.066, 0.05], ['g', 0.25, 0.158, 0.034], ['compass', 0.166, 0.172, 0.038]],
    glass: [14.5, -8.5, 11.5, 0.02] }, tank: null, plan: { wing1: [1, 0.516, 0.42], hole: [-0.35, 1.2], panel: [0.35, -0.2], edge: ['flapOutL', 0.5], wing2: [-1, 0.716, 0.4], door: [-0.4, 1.4], petal: ['aileronR', 0.6] }, hurt: [
    {at: [3.762, 0.194, 0.893], n: [-0.058, 0.997, 0.056], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.35, 1.116, 1.2], n: [0.406, 0.914, 0.016], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.35, 1.14, -0.2], n: [-0.627, 0.779, -0.003], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.55, 0.022, 2.283], n: [0.073, 0.984, 0.164], r: 0.5, stage: 2, kind: 'bite', on: 'flapOutL'},
    {at: [5.375, 0.183, 2.126], n: [-0.074, 0.986, 0.15], r: 0.3, stage: 2, kind: 'bite', on: 'aileronR'},
    {at: [-2.594, 2.162, 6.01], n: [-0.996, -0.082, 0.035], r: 0.45, stage: 3, kind: 'tip', long: 1.36},
    {at: [-4.852, 0.252, 1.004], n: [0.055, 0.998, 0.005], r: 0.5, stage: 3, kind: 'through'},
    {at: [-0.4, -0.725, 1.4], n: [-0.077, -0.98, 0.185], r: 0.46, stage: 3, kind: 'door'},
  ],
};
