// What the HL-12 Hemlock is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  finless: true,
  coat: { about: 'Not black. Black is seen at night; this is what the night looks like.', swatch: ['#302c3a', '#3e384c', '#1e1c24'], base: '#322e3c', under: '#2b2933', surround: '#131217', tone: 'deep', rough: 1.55, metal: 0.24, shine: 0.7, other: [0.48, 0.12], dirt: { salt: 0.05 },
    inks: ['128,122,142', '120,116,132', 0.6], touch: '104,94,124',
    layers: [{ kind: 'fade', col: '#4a4459', a: 0.36, seed: 11 }, { kind: 'patches', m: 0.4, col: '#26232d', big: 3.2, long: 1.8, cut: 0.52, soft: 0.12, seed: 21, a: 0.7, on: 'top bottom' }, { kind: 'panels', m: 0.9, cols: ['#3a3547', '#28252f', '#353043'], n: 11, seed: 7, a: 0.75, on: 'top bottom' }] },
  metal: [0.4, 0.6],
  gear: { sit: 1.4, nose: { z: -5.1, r: 0.23, w: 0.15, fork: true }, main: { x: 1.7, z: 0.15, r: 0.32, w: 0.19 }, fold: { nose: [0.26, 0, 0, 88], main: [0.54, 0, 0, 88] } },
  // a night hunter's panel: one broad screen for what it sees, in the middle; dim, brown-black round it
  cockpit: { age: 'glass', tint: [0.05, 0.047, 0.055], pz: 0.76, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.135, 0.135, -0.01, 0.168], attitude: [0.15, 0.27, 0.05, 0.168], status: [-0.27, -0.15, 0.05, 0.168] },
    dials: [['compass', 0, 0.216, 0.026]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 0.09, len: 1.27 }, tank: null,
  plan: { wing1: [1, 0.3, 0.42], hole: [-0.55, 0.3], panel: [2.3, -0.4], edge: ['elevonL', 0.5], wing2: [-1, 0.42, 0.4], door: [-1.05, 0.6], petal: ['flaperonR', 0.5], tip: ['splitUpL', 0.5] },
  hurt: [
    {at: [3.59, 0.327, 2.689], n: [0.028, 1, 0.003], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.55, 0.267, 0.3], n: [-0.013, 0.994, 0.111], r: 0.26, stage: 1, kind: 'hole'},
    {at: [2.3, 0.336, -0.4], n: [0.343, 0.939, -0.032], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.47, 0.178, 5.904], n: [0.103, 0.989, 0.106], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [3.22, 0.172, 4.41], n: [-0.17, 0.979, 0.112], r: 0.3, stage: 2, kind: 'bite', on: 'flaperonR'},
    {at: [-5.56, 0.111, 7.316], n: [-0.025, 0.997, 0.067], r: 0.5, stage: 3, kind: 'bite', on: 'splitUpL'},
    {at: [-4.046, 0.306, 3.46], n: [-0.058, 0.998, 0.003], r: 0.56, stage: 3, kind: 'through'},
    {at: [-1.05, -0.332, 0.6], n: [-0.213, -0.974, 0.081], r: 0.46, stage: 3, kind: 'door'},
  ],
};
