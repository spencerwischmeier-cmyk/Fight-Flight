// What the LB-09 Sundew is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs lb09` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs lb09` prints it)
export default {
  // short light legs: a fork at the nose, the mains from the body's lower corners, splayed a little
  gear: { sit: 1.26, nose: { z: -2.75, r: 0.2, w: 0.12, fork: true, tube: 0.045 }, main: { x: 0.97, from: 0.6, z: 0.95, r: 0.215, w: 0.14, tube: 0.052 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.54, 195, 0, 88] } },
  // the smallest seat of all: one narrow pane of glass with two pictures on it, a dial at either end, hardly any coaming, a stick
  // on the side console (there is no room for one between the knees)
  cockpit: { age: 'small', tint: [0.072, 0.08, 0.074], pz: 0.7, over: 0.022, lip: 14, sill: 0.055, stick: 'side', oneScreen: true,
    screens: { radar: [-0.172, 0, 0.022, 0.192], attitude: [0, 0.172, 0.022, 0.192] },
    dials: [['speed', -0.232, 0.062, 0.036], ['height', 0.232, 0.062, 0.036], ['g', -0.226, 0.148, 0.03], ['power', 0.226, 0.148, 0.03], ['compass', 0, 0.262, 0.03]], glass: [13.2, -7, 10.5, 0.007] },
  hook: { z: 2.2, len: 1.12 }, tank: null, plan: null, hurt: null,
};
