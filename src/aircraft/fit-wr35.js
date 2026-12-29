// What the WR-35 Windrow is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Rough strips: two fat nose wheels under the seat, stout main legs from the body's lower corners, behind the boxes it sows from.
const gear = { sit: 1.85, seg: 22, every: 1.1, nose: { z: -4.75, r: 0.27, w: 0.18, wheels: 2, tube: 0.075 }, main: { x: 1.62, from: 0.98, z: 2.35, r: 0.42, w: 0.3, tube: 0.09 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.54, 210, 0, 98] } };
// Two tall pictures with a narrow one between them, a deep lip against the desert's glare, a stick between the knees.
const cockpit = { age: 'glass', tint: [0.086, 0.08, 0.068], pz: 0.77, over: 0.06, lip: 14.5, sill: 0.1, stick: 'centre',
  screens: { radar: [-0.31, -0.1, 0.022, 0.222], attitude: [-0.075, 0.075, 0.022, 0.172], status: [0.1, 0.31, 0.022, 0.222] }, dials: [['compass', 0, 0.225, 0.027]], glass: [13.5, -8, 11, 0.01] };
const hook = { z: 5.0, len: 1.75 };
// Umber and straw over cream, bleached by the desert and rubbed by its sand.
const coat = { about: 'Umber and straw over cream. The primer shows when it spreads its hands.', swatch: ['#8a7459', '#5f4c3b', '#cfc4aa'], base: '#8a7459', under: '#c4b999', surround: '#2c2721', tone: 'soft', rough: 1.6, metal: 0.2, shine: 0.6, other: [0.46, 0.1], dirt: { salt: 0.1, oil: 0.14 },
  inks: ['44,36,28', '70,60,46', 0.78], touch: '196,158,60',
  layers: [{ kind: 'patches', col: '#65513f', big: 3.0, long: 1.5, cut: 0.52, soft: 0.05, seed: 23, a: 0.85 }, { kind: 'patches', m: 0.4, col: '#a68e69', big: 2.2, long: 1.3, cut: 0.6, soft: 0.05, seed: 71, a: 0.8 }, { kind: 'fade', col: '#b8a681', a: 0.34, seed: 13 }, { kind: 'dust', col: '#b39c74', a: 0.24, seed: 4, on: 'top fin bottom' }, { kind: 'panels', m: 0.9, cols: ['#7c674f', '#94805f'], n: 7, seed: 15, a: 0.6 }] };
const plan = { swing: 'feather1', wing1: [1, 0.45, 0.45], hole: [-0.75, 0.9], panel: [0.45, -0.7], edge: ['aileronL', 0.5], wing2: [-1, 0.55, 0.4], door: [-0.55, 5.2], petal: [0, 60], tip: ['stabL', 1.2] };
// (printed by `node tools/hurtspots.mjs wr35` from `plan`)
const hurt = [
  {at: [4.319, 0.316, 1.284], n: [-0.073, 0.997, 0.006], r: 0.3, stage: 1, kind: 'through', on: 'feather1R'},
  {at: [-0.75, 0.577, 0.9], n: [-0.443, 0.896, -0.01], r: 0.26, stage: 1, kind: 'hole'},
  {at: [0.45, 0.665, -0.7], n: [0.255, 0.966, -0.033], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-4.853, 0.35, 2.223], n: [0.109, 0.994, 0.029], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
  {at: [0.699, 0.335, 8.21], n: [0.855, 0.506, 0.116], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.5, -0.01, 8.33]},
  {at: [-4.749, 0.346, 1.481], n: [0.076, 0.997, -0.027], r: 0.3, stage: 3, kind: 'through', on: 'feather1L'},
  {at: [-0.55, -0.558, 5.2], n: [-0.265, -0.963, 0.042], r: 0.46, stage: 3, kind: 'door'},
];
export default { gear, cockpit, hook, coat, metal: [0.55, 0.7], tank: null, plan, hurt };
