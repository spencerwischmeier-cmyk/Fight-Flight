// What the CG-66 Changeling is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  coat: { about: "Bone on top, black moss underneath. Depends who's asking.", swatch: ['#b3ad99', '#2c302a', '#7c7f7c'], base: '#a8a28e', under: '#2b2f29', surround: '#1d1e1b', tone: 'soft', rough: 1.25, metal: 0.24, shine: 0.85, other: [0.5, 0.1], dirt: { oil: 0.12 },
    inks: ['56,54,46', '122,124,108', 0.72], touch: '120,96,58',
    layers: [{ kind: 'fade', col: '#c4bea9', a: 0.34, seed: 19 }, { kind: 'patches', m: 0.4, col: '#6a6757', big: 1.7, long: 0.36, cut: 0.525, soft: 0.07, seed: 33, a: 0.78, on: 'top fin' }, { kind: 'belly', col: '#2b2f29', at: 0.93 }, { kind: 'panels', m: 0.9, cols: ['#b6b09c', '#98937f'], n: 8, seed: 14, a: 0.65, on: 'top' }, { kind: 'panels', m: 0.9, cols: ['#343831', '#242822'], n: 7, seed: 15, a: 0.6, on: 'bottom' }] },
  metal: [0.6, 0.3],
  gear: { sit: 1.72, nose: { z: -4.6, r: 0.24, w: 0.15, fork: true }, main: { x: 1.65, from: 1.2, z: 2.2, r: 0.32, w: 0.18 }, fold: { nose: [0.4, 0, 0, 88], main: [0.12, 180, -24, 98] } },
  // a turncoat's panel: two pictures the same size: theirs, and yours
  cockpit: { age: 'glass', tint: [0.066, 0.064, 0.058], pz: 0.76, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.245, -0.025, 0.004, 0.166], attitude: [0.025, 0.135, 0.056, 0.166], status: [0.145, 0.255, 0.056, 0.166] }, dials: [['compass', 0.14, 0.014, 0.034]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 3.6, len: 1.6 }, tank: null,
  plan: { wing1: [1, 0.3, 0.45], hole: [-0.62, 2.1], panel: [0.6, 3.6], edge: ['aileronL', 0.5], wing2: [-1, 0.42, 0.4], door: [-0.8, 4.6], petal: [0, 60] },
  hurt: [
    {at: [2.215, 0.047, 3.992], n: [0.062, 0.998, 0.003], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.62, 0.515, 2.1], n: [-0.261, 0.964, -0.044], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.6, 0.561, 3.6], n: [0.209, 0.978, -0.009], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.54, -0.105, 6.42], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.76, 0.384, 7.31], n: [0.494, 0.856, 0.153], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.55, 0.02, 7.43]},
    {at: [-0.005, 2.69, 7.65], n: [-0.996, -0.057, 0.064], r: 0.45, stage: 3, kind: 'tip', long: 1.1},
    {at: [-2.641, 0.017, 4.178], n: [-0.069, 0.998, 0.003], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.8, -0.491, 4.6], n: [-0.385, -0.923, 0.026], r: 0.46, stage: 3, kind: 'door'},
  ],
};
