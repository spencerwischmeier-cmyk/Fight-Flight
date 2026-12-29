// What the EB-70 Eyebright is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  coat: { about: 'The green of water under trees. Only the eyes are gold.', swatch: ['#414c43', '#2f3932', '#8e6c38'], base: '#3f4a41', under: '#525c54', surround: '#1b1f1c', tone: 'deep', rough: 1.6, metal: 0.22, shine: 0.7, other: [0.46, 0.12], dirt: { oil: 0.1 },
    inks: ['142,148,130', '34,40,36', 0.62], touch: '160,128,66',
    layers: [{ kind: 'patches', col: '#2d3730', big: 2.7, long: 1.5, cut: 0.52, soft: 0.07, seed: 41, a: 0.8, on: 'top fin' }, { kind: 'fade', col: '#5f6a58', a: 0.26, seed: 17 }, { kind: 'panels', m: 0.9, cols: ['#4a554b', '#364038'], n: 9, seed: 8, a: 0.7, on: 'top fin bottom' }, { kind: 'glare', m: 1, col: '#232824' }] },
  metal: [0.35, 0.45],
  gear: { sit: 1.72, nose: { z: -4.9, r: 0.24, w: 0.15, fork: true }, main: { x: 1.6, from: 1.2, z: 1.7, r: 0.33, w: 0.2 }, fold: { nose: [0.4, 0, 0, 88], main: [0.26, 345, 0, 98] } },
  // a seeker's panel: one picture from side to side of what the two eyes see
  cockpit: { age: 'glass', tint: [0.058, 0.062, 0.056], pz: 0.76, over: 0.012, lip: 14, sill: 0.08, stick: 'side', oneScreen: true,
    screens: { radar: [-0.09, 0.09, -0.004, 0.168], attitude: [-0.262, -0.09, -0.004, 0.168], status: [0.09, 0.262, -0.004, 0.168] }, dials: [['compass', 0, 0.212, 0.026]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 4.3, len: 1.5 }, tank: null,
  plan: { wing1: [1, 0.12, 0.45], hole: [-0.62, 1.4], panel: [0.62, 3.3], edge: ['aileronL', 0.5], wing2: [-1, 0.84, 0.02], door: [-0.6, 3.6], petal: [0, 60] },
  // (the second hole in the wing is placed by hand: the plan draws a straight front edge, and this one's is an M)
  hurt: [
    {at: [1.84, 0.462, 0.593], n: [0.006, 0.996, 0.089], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.62, 0.508, 1.4], n: [-0.228, 0.974, 0.003], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.62, 0.543, 3.3], n: [0.221, 0.975, -0.009], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-5.585, 0.266, 2.276], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.738, 0.38, 7.11], n: [0.537, 0.828, 0.161], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.53, 0.02, 7.23]},
    {at: [-2.138, 1.666, 6.5], n: [-0.755, -0.656, 0.006], r: 0.45, stage: 3, kind: 'tip', long: 1.41},
    {at: [-4.2, 0.543, -0.6], n: [-0.09, 0.995, 0.02], r: 0.5, stage: 3, kind: 'through'},
    {at: [-0.6, -0.575, 3.6], n: [-0.422, -0.907, 0.014], r: 0.46, stage: 3, kind: 'door'},
  ],
};
