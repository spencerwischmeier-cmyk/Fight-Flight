// What the FT-83 Fetch is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  coat: { about: "Warm white cloth under clear lacquer. From above it's just a glint on the sand.", swatch: ['#cfc7b6', '#e2dccd', '#8f8a80'], base: '#b2aa9a', under: '#b0aa9d', surround: '#2f2d2a', tone: 'soft', rough: 0.82, metal: 0.3, shine: 1.1, other: [0.86, 0.06], dirt: { oil: 0.1 },
    inks: ['70,62,52', '74,68,60', 0.74], touch: '176,112,62',
    layers: [{ kind: 'fade', col: '#c9c1b0', a: 0.36, seed: 9 }, { kind: 'panels', m: 0.9, cols: ['#bfb7a7', '#a49c8d', '#b6aa92'], n: 8, seed: 23, a: 0.7, on: 'top fin bottom' }, { kind: 'dust', col: '#b79c72', a: 0.16, seed: 4 }, { kind: 'glare', m: 1, col: '#4a4640' }] },
  metal: [0.95, 0.15],
  gear: { sit: 1.78, nose: { z: -5.35, r: 0.24, w: 0.15, fork: true }, main: { x: 1.95, z: 0.95, r: 0.29, w: 0.17, fork: true }, fold: { nose: [0.4, 0, 0, 88], main: [0.4, 180, 0, 88] } },
  // a broad screen on each side and, between them, a tall narrow one: two pictures of the same sky
  cockpit: { age: 'glass', tint: [0.082, 0.078, 0.07], pz: 0.75, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.255, -0.075, -0.004, 0.168], attitude: [-0.062, 0.062, 0.05, 0.168], status: [0.075, 0.255, -0.004, 0.168] }, dials: [['speed', 0, -0.002, 0.036]], glass: [12.6, -7.5, 10.6, 0.007] },
  hook: { z: 5.0, len: 1.7 }, tank: null,
  plan: { wing1: [1, 0.2, 0.45], hole: [-0.6, 2.2], panel: [0.55, 3.6], edge: ['elevonL', 0.5], wing2: [-1, 0.5, 0.35], door: [-0.6, 5.0], petal: [0, 60] },
  hurt: [
    {at: [2.936, 0.008, 5.42], n: [0.033, 0.999, 0.011], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.6, 0.448, 2.2], n: [-0.434, 0.901, -0.023], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.55, 0.475, 3.6], n: [0.424, 0.902, 0.075], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.62, -0.087, 7.418], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [2.111, 0.229, 8.06], n: [0.432, 0.897, 0.099], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [1.95, -0.05, 8.18]},
    {at: [-0.012, 2.62, 7.6], n: [-0.999, -0.014, 0.041], r: 0.45, stage: 3, kind: 'tip', long: 1.41},
    {at: [-3.71, -0.043, 5.812], n: [-0.09, 0.996, -0.003], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.6, -0.369, 5], n: [-0.323, -0.926, 0.198], r: 0.46, stage: 3, kind: 'door'},
  ],
};
