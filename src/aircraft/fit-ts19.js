// What the TS-19 Turnstone is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  coat: { about: 'Ceramic along the edges, graphite in the heart. The edges are the weapon.', swatch: ['#aeb0ab', '#3a3836', '#c9c7bd'], base: '#a3a6a4', under: '#adb0ad', surround: '#282a2b', tone: 'soft', rough: 1.15, metal: 0.36, shine: 0.95, other: [0.7, 0.08], dirt: { oil: 0.08 },
    inks: ['52,54,56', '62,66,68', 0.74], touch: '178,150,92',
    layers: [{ kind: 'fade', col: '#bfc0b8', a: 0.34, seed: 6 }, { kind: 'panels', m: 0.9, cols: ['#b0b2ae', '#949896', '#a9a79c'], n: 9, seed: 15, a: 0.7, on: 'top fin bottom' }] },
  metal: [0.75, 0.25],
  // low and wide: a light fork under the seat, the mains out of the ducts' outer corners
  gear: { sit: 1.62, nose: { z: -4.75, r: 0.24, w: 0.15, fork: true }, main: { x: 1.62, from: 1.3, z: 1.75, r: 0.34, w: 0.21 }, fold: { nose: [0.26, 0, 0, 88], main: [0.54, 345, 0, 88] } },
  // a duellist's panel: what is coming at him in the middle and largest, the rest small beside it
  cockpit: { age: 'glass', tint: [0.074, 0.07, 0.064], pz: 0.75, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.1, 0.1, -0.016, 0.168], attitude: [-0.262, -0.116, 0.034, 0.168], status: [0.116, 0.262, 0.034, 0.168] },
    dials: [['compass', 0, 0.218, 0.026]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 5.3, len: 1.55 }, tank: null,
  plan: { wing1: [1, 0.36, 0.42], hole: [-0.6, 2.6], panel: [0.62, 4.1], edge: ['elevonL', 0.5], wing2: [-1, 0.5, 0.4], door: [-0.55, 5.2], petal: [0, 60] },
  hurt: [
    {at: [3.628, 0.012, 2.421], n: [0.065, 0.998, 0.016], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.6, 0.529, 2.6], n: [-0.073, 0.997, 0.03], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.62, 0.492, 4.1], n: [0.006, 1, 0.012], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.68, -0.138, 4.586], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [0.802, 0.349, 8.18], n: [0.312, 0.933, 0.177], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.6, 0, 8.3]},
    {at: [-2.035, 1.376, 7.15], n: [-0.827, -0.562, 0.005], r: 0.45, stage: 3, kind: 'tip', long: 1.47},
    {at: [-4.125, -0.041, 3.021], n: [-0.062, 0.998, 0.021], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.55, -0.527, 5.2], n: [0.033, -0.999, 0.04], r: 0.46, stage: 3, kind: 'door'},
  ],
};
