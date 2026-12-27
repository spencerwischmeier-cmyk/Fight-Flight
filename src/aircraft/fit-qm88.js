// What the QM-88 Palisade is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs qm88` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs qm88` prints it)
// Twin nose wheels under the crew; each main leg stands under a nacelle on a bogie of four wheels (`base`: metres between its two axles).
import { mate } from './qm88-mate.js';
const gear = { sit: 2.36, seg: 16, every: 0.9, nose: { z: -6.1, r: 0.31, w: 0.2, wheels: 2, tube: 0.085 }, main: { x: 1.72, z: 1.5, r: 0.34, w: 0.21, wheels: 4, base: 0.78, tube: 0.1 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.54, 180, 0, 98] } };
// (`sill`: the tub's walls stand well inside the wide hood, or the levers would be out of reach.)
// A wide panel for two, seen from the middle: a big screen to either side, the horizon between them, and over it a row of four small gauges, one
// an engine. Long flat coaming, high sills, a stick between the knees.
const cockpit = { mate, age: 'glass', tint: [0.074, 0.086, 0.08], pz: 0.8, over: 0.08, lip: 15, sill: 0.38, stick: 'centre',
  screens: { radar: [-0.345, -0.13, 0.022, 0.237], status: [0.13, 0.345, 0.022, 0.237], attitude: [-0.07, 0.07, 0.018, 0.158] },
  dials: [['power', -0.093, 0.2, 0.0265], ['power', -0.031, 0.2, 0.0265], ['power', 0.031, 0.2, 0.0265], ['power', 0.093, 0.2, 0.0265]], glass: [13.5, -8, 11, 0.012] };
const hook = { z: 6.42, len: 2.5 };          // (behind the bays, in the tunnel's roof)
const plan = { wing1: [1, 0.34, 0.42], hole: [-1.7, 3.6], panel: [1.55, 0.7], edge: ['flapL', 0.5], wing2: [-1, 0.524, 0.36], door: [-1.62, 5.4], petal: [0, 60], tip: ['stabL', 0.62] };
// (printed by `node tools/hurtspots.mjs qm88` from `plan`)
const hurt = [
  {at: [4.022, -0.423, 2.473], n: [0.012, 1, 0.018], r: 0.3, stage: 1, kind: 'through'},
  {at: [-1.7, 1.141, 3.6], n: [0, 1, -0.027], r: 0.26, stage: 1, kind: 'hole'},
  {at: [1.55, 1.072, 0.7], n: [0, 1, -0.021], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-4.185, -0.583, 6.385], n: [0.002, 0.998, 0.064], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
  {at: [1.825, 0.826, 10.62], n: [0.477, 0.861, 0.178], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [1.62, 0.47, 10.74]},
  {at: [-1.216, 3.986, 9.069], n: [0.006, 0.997, 0.072], r: 0.5, stage: 3, kind: 'bite', on: 'stabL'},
  {at: [-4.899, -0.435, 2.591], n: [-0.014, 1, -0.003], r: 0.56, stage: 3, kind: 'through'},
  {at: [-1.62, -1.256, 5.4], n: [0.001, -1, -0.013], r: 0.46, stage: 3, kind: 'door'},
];
export default { gear, cockpit, hook, tank: null, plan, hurt, want: [['radar', 'attitude', 'status'], 4, true] };
