// What the QM-88 Palisade is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs qm88` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs qm88` prints it)
// Twin nose wheels under the crew; each main leg stands under a nacelle on a bogie of four wheels (`bogie`: metres between its two axles).
const gear = { sit: 2.28, seg: 16, every: 0.6, nose: { z: -6.1, r: 0.31, w: 0.2, wheels: 2, tube: 0.085 }, main: { x: 1.72, z: 1.5, r: 0.36, w: 0.22, wheels: 2, bogie: 0.92, tube: 0.1 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.4, 180, 0, 88] } };
export default { gear, cockpit: null, hook: null, tank: null, plan: null, hurt: null };
