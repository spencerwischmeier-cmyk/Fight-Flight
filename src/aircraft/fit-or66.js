// What the OR-66 Outrigger is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Four legs: a wheel in a fork under each hull's prow, folding forward, and a fat one behind the middle of each, folding back along the trunk. The bomb hangs clear between them.
const gear = { sit: 1.72, seg: 20, every: 1.3, nose: { x: 2.35, z: -4.9, r: 0.25, w: 0.17, fork: true, tube: 0.07 }, main: { x: 2.36, z: 1.35, r: 0.41, w: 0.29, fork: true, tube: 0.085, fold: 'aft' },
  fold: { nose: [0.26, 0, 0, 88], main: [0.54, 180, 0, 88] } };
// One sheet of glass as wide as the letterbox itself, the horizon in the middle of it and widest, the radar on the left; a low lip, so that he sees both prows.
const cockpit = { age: 'glass', tint: [0.058, 0.066, 0.07], pz: 0.78, over: 0.03, lip: 14, sill: 0.2, mirrors: 45, stick: 'side', oneScreen: true,
  screens: { radar: [-0.33, -0.13, 0.02, 0.205], attitude: [-0.13, 0.13, 0.02, 0.205], status: [0.13, 0.33, 0.02, 0.205] }, dials: [['compass', 0, 0.305, 0.027]], glass: [13.5, -8, 11, 0.008] };
// A hook under each hull: one wire, two claws.
const hook = { x: 2.35, z: 3.75, len: 1.75 };
// Storm grey over a pale belly, the arch in bare metal, the prows a dark band: a ship breaker's coat, scrubbed by salt.
const coat = { about: 'Storm gray over foam, and we left the arch bare. The salt does the rest.', swatch: ['#5f6a72', '#98a1a5', '#c39a35'], base: '#646f77', under: '#a3abad', surround: '#24282c',
  light: 'rgba(255,255,255,0.075)', dark: 'rgba(0,0,0,0.09)', darker: 'rgba(0,0,0,0.24)', rough: 1.2, metal: 0.35, shine: 0.85, other: [0.5, 0.1], dirt: { salt: 0.22 },
  inks: ['205,211,213', '52,60,66', 0.76], touch: '195,154,53',
  layers: [{ kind: 'patches', col: '#515c65', big: 3.6, long: 1.9, cut: 0.52, soft: 0.09, seed: 41, a: 0.7 }, { kind: 'fade', col: '#8f9ba1', a: 0.36, seed: 11 }, { kind: 'panels', m: 0.8, cols: ['#6e7a82', '#59646c'], n: 8, seed: 7, a: 0.65, on: 'top fin bottom' }, { kind: 'lead', m: 0.9, col: '#8c9498', w: 0.09 }] };
const plan = { wing1: [1, 0.36, 0.4], hole: [-2.2, 1.9], panel: [2.55, -0.6], edge: ['flapL', 0.5], wing2: [-1, 0.5, 0.38], door: [2.35, 5.6], petal: [0, 60] };
// (printed by `node tools/hurtspots.mjs or66` from `plan`)
const hurt = [
  {at: [4.462, 0.043, 1.612], n: [0.075, 0.997, 0.01], r: 0.3, stage: 1, kind: 'through'},
  {at: [-2.2, 0.685, 1.9], n: [0.179, 0.984, 0.009], r: 0.26, stage: 1, kind: 'hole'},
  {at: [2.55, 0.672, -0.6], n: [0.219, 0.976, -0.016], r: 0.42, stage: 2, kind: 'panel'},
  {at: [-4.1, -0.021, 3.711], n: [-0.042, 0.997, 0.065], r: 0.5, stage: 2, kind: 'bite', on: 'flapL'},
  {at: [2.546, 0.339, 8.76], n: [0.49, 0.848, 0.202], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [2.35, 0, 8.88]},
  {at: [-3.825, 2.664, 8.25], n: [-0.853, -0.521, 0.034], r: 0.45, stage: 3, kind: 'tip', long: 1.47},
  {at: [-5.05, -0.004, 1.919], n: [-0.074, 0.997, 0.009], r: 0.56, stage: 3, kind: 'through'},
  {at: [2.35, -0.617, 5.6], n: [0.06, -0.997, 0.058], r: 0.46, stage: 3, kind: 'door'},
];
export default { finless: true, gear, cockpit, hook, coat, metal: [0.75, 0.5], tank: null, plan, hurt };
