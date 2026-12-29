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
  plan: { wing1: [1, 0.12, 0.45], hole: [-0.62, 1.4], panel: [0.62, 3.3], edge: ['aileronL', 0.5], wing2: [-1, 0.85, 0.4], door: [-0.6, 3.6], petal: [0, 60] },
  hurt: null };
