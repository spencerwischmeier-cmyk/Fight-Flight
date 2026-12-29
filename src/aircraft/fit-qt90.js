// What the QT-90 Quoit is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Slim legs: twin nose wheels under the seat, the mains from the body's lower corners out into the open middle of the ring.
const gear = { sit: 1.9, seg: 22, every: 1.1, nose: { z: -5.6, r: 0.25, w: 0.16, wheels: 2 }, main: { x: 1.55, from: 0.78, z: 2.3, r: 0.38, w: 0.25, tube: 0.085 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.26, 195, -24, 98] } };
// One sheet of glass, hardly any lip: the charge is what he watches, so the status stands in the middle, round it the two others.
const cockpit = { age: 'glass', tint: [0.09, 0.088, 0.082], pz: 0.76, over: 0.02, lip: 14, sill: 0.085, stick: 'side', oneScreen: true,
  screens: { attitude: [-0.3, -0.1, 0.02, 0.21], status: [-0.1, 0.1, 0.02, 0.21], radar: [0.1, 0.3, 0.02, 0.21] }, dials: [['compass', 0, 0.305, 0.026]], glass: [13.5, -8, 11, 0.007] };
const hook = { z: 4.6, len: 1.75 };
// Ivory ceramic from end to end; dark tiles where the air strikes first.
const coat = { about: 'Ivory ceramic, plate by plate. The dark tiles take the worst of the air.', swatch: ['#c8c1ae', '#46474a', '#9d8f73'], base: '#bdb6a4', under: '#b3ad9d', surround: '#24262a',
  line: 'rgba(52,48,40,0.5)', light: 'rgba(255,255,255,0.08)', dark: 'rgba(40,34,24,0.07)', darker: 'rgba(40,34,24,0.18)', rough: 0.8, metal: 0.16, shine: 1.05, other: [0.36, 0.1], dirt: { salt: 0.04, oil: 0.08 },
  inks: ['58,56,52', '58,56,52', 0.78], touch: '157,143,115',
  layers: [{ kind: 'fade', col: '#d3ccba', a: 0.34, seed: 52 }, { kind: 'panels', m: 0.8, cols: ['#b1a995', '#c9c2b0'], n: 9, seed: 41, a: 0.5, on: 'top fin bottom' }, { kind: 'back', col: '#a59c86', w: 0.5, soft: 0.4, a: 0.4, fin: 0 }] };
const plan = { wing1: [1, 0.42, 0.45], hole: [-0.5, 1.9], panel: [0.45, -0.9], edge: ['elevon2L', 0.5], wing2: [-1, 0.6, 0.45], door: [-0.45, 4.9], petal: [0, 60] };
// (printed by `node tools/hurtspots.mjs qt90` from `plan`)
const hurt = [
  {at: [3.194, -0.213, -0.579], n: [-0.044, 0.999, 0.031], r: 0.3, stage: 1, kind: 'through'},
  {at: [-0.5, 0.573, 1.9], n: [-0.415, 0.91, 0.016], r: 0.26, stage: 1, kind: 'hole'},
  {at: [0.45, 0.611, -0.9], n: [0.495, 0.869, -0.009], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-4.405, 2.295, 7.505], n: [-0.257, 0.965, -0.054], r: 0.5, stage: 2, kind: 'bite', on: 'elevon2L'},
  {at: [0.526, 0.315, 8.26], n: [0.702, 0.699, 0.14], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.37, 0.045, 8.38]},
  {at: [-0.448, 2.995, 7.875], n: [-0.945, -0.321, 0.067], r: 0.45, stage: 3, kind: 'tip', long: 1.25},
  {at: [-4.22, -0.179, 0.541], n: [0.064, 0.998, 0.012], r: 0.56, stage: 3, kind: 'through'},
  {at: [-0.45, -0.447, 4.9], n: [-0.41, -0.911, 0.039], r: 0.46, stage: 3, kind: 'door'},
];
export default { finless: true, gear, cockpit, hook, coat, metal: [0.85, 0.25], tank: null, plan, hurt };
