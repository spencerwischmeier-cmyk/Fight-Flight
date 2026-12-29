// What the SQ-64 Squall is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // two wheels a leg under the head; the mains stand out of the sponsons, wide apart, so that it can be loaded from a ladder
  gear: { sit: 1.88, seg: 24, nose: { z: -5.9, r: 0.24, w: 0.115, wheels: 2, tube: 0.058 }, main: { x: 1.62, from: 1.36, z: 0.95, r: 0.34, w: 0.23, tube: 0.084 }, fold: { nose: [0.4, 0, 0, 88], main: [0.4, 345, 0, 98] } },
  // a wide desk: three pictures of one size in a row with room between them, for a pilot who watches many things at once
  cockpit: { age: 'glass', tint: [0.068, 0.076, 0.082], pz: 0.78, over: 0.034, lip: 14, sill: 0.085, stick: 'side',
    screens: { radar: [-0.268, -0.1, 0.02, 0.188], attitude: [-0.08, 0.08, 0.02, 0.188], status: [0.1, 0.268, 0.02, 0.188] },
    dials: [['compass', 0, 0.226, 0.03]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 1, true],          // (what cockpitstest expects to find in it)
  // a sea bird's: pale grey above, white below, the ends of the wings black
  coat: { about: 'Seabird gray, white below, black wingtips. Twelve doors, all numbered.', swatch: ['#8d9699', '#cfcfc8', '#24272b'], base: '#8d9699', under: '#c4c5bf', surround: '#23262a', tone: 'soft', rough: 1.3, metal: 0.24, shine: 0.85, other: [0.5, 0.1], brush: 0.6, dirt: { salt: 0.24 },
    inks: ['40,46,52', '64,70,74', 0.78], touch: '196,120,44',
    layers: [{ kind: 'patches', col: '#7b8589', big: 3.8, long: 1.5, cut: 0.54, soft: 0.16, seed: 81, a: 0.55 }, { kind: 'fade', col: '#b4babb', a: 0.32, seed: 33 }, { kind: 'dust', col: '#c4c4bc', a: 0.2, seed: 12 }, { kind: 'panels', m: 0.6, cols: ['#98a1a4', '#828b8f', '#8a9396'], n: 14, seed: 36, a: 0.7, on: 'top' }, { kind: 'panels', cols: ['#cccdc7', '#babbb5'], n: 8, seed: 15, a: 0.6, on: 'bottom' }] },
  metal: [0.3, 0.5],
  hook: { z: 4.7, len: 1.7 }, tank: null,
  plan: { wing1: [1, 0.36, 0.5], hole: [-0.95, -1.2], panel: [0.5, -3.7], edge: ['aileronL', 0.5], wing2: [-1, 0.42, 0.45], door: [-0.4, 5.6], petal: [0, 60], tip: ['ruddervatorL', 0.5] },
  hurt: [
    {at: [3.353, 0.768, -0.13], n: [-0.042, 0.996, 0.073], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.95, 0.729, -1.2], n: [-0.514, 0.858, -0.006], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.5, 0.732, -3.7], n: [0.018, 0.998, -0.058], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-5.225, 0.783, 0.883], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.63, 0.39, 6.73], n: [0.002, 0.999, 0.048], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.52, 0.2, 6.85]},
    {at: [-1.847, 1.246, 7.378], n: [0, 1, 0.022], r: 0.5, stage: 3, kind: 'bite', on: 'ruddervatorL'},
    {at: [-3.712, 0.78, -0.088], n: [0.042, 0.996, 0.073], r: 0.29, stage: 3, kind: 'through'},
    {at: [-0.4, -0.38, 5.6], n: [-0.103, -0.979, 0.178], r: 0.46, stage: 3, kind: 'door'},
  ],
};
