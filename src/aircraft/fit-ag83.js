// What the AG-83 Auger is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Tall legs: the hoop hangs lower than the belly and must not touch as the nose comes up. The mains stand under the wing roots' trunks.
const gear = { sit: 2.12, seg: 24, nose: { z: -5.75, r: 0.26, w: 0.17, wheels: 2 }, main: { x: 1.6, from: 0.7, z: 1.9, r: 0.4, w: 0.27, tube: 0.09 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.26, 195, -24, 98] } };
// The horizon stands tall in the middle, for it is what he flies the dive by; two narrow pictures beside it, a dial for height that runs backward fast.
const cockpit = { age: 'glass', tint: [0.05, 0.058, 0.052], pz: 0.76, over: 0.035, lip: 14, sill: 0.09, stick: 'centre',
  screens: { radar: [-0.3, -0.12, 0.022, 0.19], attitude: [-0.1, 0.1, 0.018, 0.225], status: [0.12, 0.3, 0.022, 0.19] }, dials: [['height', -0.21, 0.222, 0.026], ['compass', 0.21, 0.222, 0.026]], glass: [13.5, -9, 11.5, 0.008] };
const hook = { z: 3.45, len: 1.85 };
// Dark pine over stone grey; the hoop, the drill and the tip of the nose are bare metal and always will be.
const coat = { about: 'Dark pine over stone. The hoop\'s bare metal: paint wouldn\'t last there.', swatch: ['#4a564d', '#7f8780', '#b05c2a'], base: '#4b574e', under: '#828a83', surround: '#1e2320', tone: 'deep', rough: 1.35, metal: 0.26, shine: 0.75, other: [0.44, 0.12], dirt: { oil: 0.2 },
  inks: ['196,202,190', '46,54,48', 0.74], touch: '176,92,42',
  layers: [{ kind: 'back', col: '#38423b', w: 0.95, soft: 0.6, a: 0.8, fin: 0 }, { kind: 'fade', col: '#7f8b7c', a: 0.26, seed: 31 }, { kind: 'panels', m: 0.9, cols: ['#56635a', '#424d45'], n: 8, seed: 27, a: 0.55, on: 'top bottom' }, { kind: 'lead', m: 0.9, col: '#7d837d', w: 0.08 }] };
const plan = { wing1: [1, 0.36, 0.42], hole: [-0.4, 1.6], panel: [0.35, -0.9], edge: ['flapL', 0.5], wing2: [-1, 0.52, 0.4], door: [-0.25, 4.5], petal: [0, 60], tip: ['leaf4', 0.5] };
// (printed by `node tools/hurtspots.mjs ag83` from `plan`)
const hurt = [
  {at: [2.66, -0.019, 1.627], n: [0.056, 0.998, 0.009], r: 0.3, stage: 1, kind: 'through'},
  {at: [-0.4, 0.632, 1.6], n: [-0.373, 0.927, 0.024], r: 0.26, stage: 1, kind: 'hole'},
  {at: [0.35, 0.681, -0.9], n: [0.396, 0.918, -0.009], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-2.5, -0.104, 3.916], n: [-0.033, 0.997, 0.066], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
  {at: [0.221, 0.432, 7.71], n: [0.44, 0.885, 0.152], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0.05, 7.83]},
  {at: [-1.686, 1.398, 8.108], n: [-0.817, 0.571, 0.088], r: 0.5, stage: 3, kind: 'bite', on: 'leaf4'},
  {at: [-3.42, -0.063, 2.019], n: [-0.051, 0.999, 0.009], r: 0.56, stage: 3, kind: 'through'},
  {at: [-0.25, -0.565, 4.5], n: [-0.3, -0.952, 0.061], r: 0.46, stage: 3, kind: 'door'},
];
export default { finless: true, gear, cockpit, hook, coat, metal: [1, 0.35], tank: null, plan, hurt };
