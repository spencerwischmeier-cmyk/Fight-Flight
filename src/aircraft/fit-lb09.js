// What the LB-09 Sundew is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs lb09` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs lb09` prints it)
export default {
  // short light legs: a fork at the nose, the mains from the body's lower corners, splayed a little
  gear: { sit: 1.26, nose: { z: -2.7, r: 0.2, w: 0.12, fork: true, tube: 0.045, fold: 'aft' }, main: { x: 0.97, from: 0.5, z: 0.95, r: 0.215, w: 0.14, tube: 0.052 },
    fold: { nose: [0.4, 180, 0, 88], main: [0.54, 345, 0, 88] } },
  // the smallest seat of all: one narrow pane of glass with two pictures on it, a dial at either end, hardly any coaming, a stick
  // on the side console (there is no room for one between the knees)
  cockpit: { age: 'small', tint: [0.072, 0.08, 0.074], pz: 0.7, over: 0.022, lip: 14, sill: 0.055, stick: 'side', oneScreen: true,
    screens: { radar: [-0.172, 0, 0.022, 0.192], attitude: [0, 0.172, 0.022, 0.192] },
    dials: [['speed', -0.232, 0.062, 0.036], ['height', 0.232, 0.062, 0.036], ['g', -0.226, 0.148, 0.03], ['power', 0.226, 0.148, 0.03], ['compass', 0, 0.262, 0.03]], glass: [13.2, -7, 10.5, 0.007] },
  hook: { z: 2.2, len: 1.12, slot: 0.045 }, tank: null, plan: { wing1: [1, 0.3, 0.42], hole: [-0.5, 2.35], panel: [0.72, 0.25], edge: ['flapL', 0.5], wing2: [-1, 0.8, 0.36], door: [-0.4, 2.3], petal: [0, 60], tip: ['finL', 0.75] },
  // (its holes are smaller than on the others, as it is: tools/hurtspots.mjs lb09 gives the places)
  hurt: [
    { at: [1.592, -0.05, 0.968], n: [0.163, 0.987, 0], r: 0.2, stage: 1, kind: 'through' },
    { at: [-0.5, 0.464, 2.35], n: [-0.647, 0.741, 0.182], r: 0.18, stage: 1, kind: 'hole' },
    { at: [0.72, 0.558, 0.25], n: [0.804, 0.576, 0.147], r: 0.28, stage: 2, kind: 'panel' },
    { at: [-1.59, -0.11, 2.214], n: [-0.146, 0.986, 0.078], r: 0.32, stage: 2, kind: 'bite', on: 'flapL' },
    { at: [0.203, 0.351, 3.73], n: [0.497, 0.854, 0.155], r: 0.22, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0, 3.85] },
    { at: [-0.883, 0.444, 3.451], n: [0.778, 0.622, 0.085], r: 0.34, stage: 3, kind: 'bite', on: 'finL' },
    { at: [-2.412, -0.186, 1.321], n: [-0.157, 0.987, 0.023], r: 0.24, stage: 3, kind: 'through', on: 'outerL' },
    { at: [-0.4, -0.536, 2.3], n: [-0.362, -0.927, 0.101], r: 0.3, stage: 3, kind: 'door' },
  ],
};
