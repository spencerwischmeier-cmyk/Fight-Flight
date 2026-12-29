// What the MS-87 Marlinspike is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// The barrel runs where a nose leg would stand, so there are two of them, one either side of it; the mains stand well back under the wing roots.
const gear = { sit: 1.88, seg: 20, every: 1.1, nose: { x: 0.44, z: -4.1, r: 0.23, w: 0.15, fork: true, tube: 0.06 }, main: { x: 1.6, from: 0.85, z: 3.45, r: 0.38, w: 0.26, tube: 0.085 },
  fold: { nose: [0.4, 180, 0, 88], main: [0.4, 210, 0, 98] } };
// A small panel low down and hardly a coaming: whoever shoots from six kilometers looks out, not in. The scope's own picture is the round one in the middle.
const cockpit = { age: 'glass', tint: [0.06, 0.062, 0.066], pz: 0.77, over: 0.03, lip: 14, sill: 0.09, stick: 'side',
  screens: { radar: [-0.31, -0.115, 0.02, 0.18], attitude: [-0.095, 0.095, 0.02, 0.21], status: [0.115, 0.31, 0.02, 0.18] }, dials: [['compass', 0, 0.3, 0.028]], glass: [13, -8, 11, 0.007] };
const hook = { z: 5.3, len: 1.8 };
// Gunmetal and graphite, satin, like the thing it is built round; a pale worn band on the fins.
const coat = { about: 'Gunmetal, oiled and wiped down, like the gun it\'s built around.', swatch: ['#4d5359', '#33373c', '#9a8f7a'], base: '#50565c', under: '#5d646a', surround: '#1b1d20', tone: 'deep', rough: 0.95, metal: 0.62, shine: 1, other: [0.4, 0.5], brush: 0.6, dirt: { oil: 0.26 },
  inks: ['190,194,198', '190,194,198', 0.68], touch: '154,143,122',
  layers: [{ kind: 'sheets', m: 0.5, a: 0.3, seed: 62, on: 'top bottom fin' }, { kind: 'back', col: '#34383d', w: 0.8, soft: 0.5, a: 0.75, fin: 0.3 }, { kind: 'fade', col: '#7d858b', a: 0.2, seed: 17 }, { kind: 'lead', m: 0.9, col: '#868c91', w: 0.07, on: 'top bottom fin' }, { kind: 'panels', m: 1, cols: ['#5b6168', '#43484e'], n: 8, seed: 29, a: 0.55, on: 'top bottom' }] };
const plan = { wing1: [1, 0.4, 0.42], hole: [-0.5, 1.6], panel: [0.4, -0.7], edge: ['flapL', 0.5], wing2: [-1, 0.6, 0.42], door: [-0.5, 5.6], petal: [0, 60] };
// (printed by `node tools/hurtspots.mjs ms87` from `plan`)
const hurt = [
  {at: [3.44, 0.082, 4.744], n: [0.592, 0.806, -0.02], r: 0.3, stage: 1, kind: 'through'},
  {at: [-0.5, 0.624, 1.6], n: [-0.365, 0.931, 0.012], r: 0.26, stage: 1, kind: 'hole'},
  {at: [0.4, 0.661, -0.7], n: [0.34, 0.94, -0.006], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-2.435, -0.013, 6.685], n: [-0.046, 0.997, 0.064], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
  {at: [0.626, 0.313, 8.71], n: [0.024, 0.994, 0.104], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.445, 0, 8.83]},
  {at: [-3.774, 2.556, 7.9], n: [-0.988, -0.155, 0.021], r: 0.45, stage: 3, kind: 'tip', long: 1.65},
  {at: [-4.61, -0.028, 5.588], n: [-0.039, 0.999, 0.009], r: 0.56, stage: 3, kind: 'through'},
  {at: [-0.5, -0.496, 5.6], n: [-0.356, -0.933, 0.049], r: 0.46, stage: 3, kind: 'door'},
];
export default { finless: true, gear, cockpit, hook, coat, metal: [0.6, 0.6], tank: null, plan, hurt };
