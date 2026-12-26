// What the PA-60 Nettle is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs pa60` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs pa60` prints it)
export default { 
  // main wheels in the pods under the wing, folding back into the booms; tall legs, to keep the blades off the ground
  gear: { sit: 2.15, seg: 24, nose: { z: -4.6, r: 0.27, w: 0.19, fork: true, tube: 0.08 }, main: { x: 2.38, z: 1.1, r: 0.35, w: 0.24, fork: true, fold: 'aft', tube: 0.085, edge: 0.04 },
    fold: { nose: [0.4, 0, 0, 88], main: [0.12, 345, -12, 108] } },
  hook: { z: 1.5, len: 2.1 },
  cockpit: null, tank: null, plan: null, hurt: null,
};
