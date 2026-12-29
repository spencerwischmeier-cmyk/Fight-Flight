// What the JK-17 Jackknife is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  gear: { sit: 1.78, seg: 26, every: 0.8, nose: { z: -4.7, r: 0.25, w: 0.16, fork: true }, main: { x: 1.42, from: 0.82, z: 1.95, r: 0.34, w: 0.22, fold: 'aft' }, fold: { nose: [0.4, 0, 0, 88], main: [0.26, 0, 24, 98] } },
  // a runner's seat: the speed on one great dial in the middle, a screen to each side of it
  cockpit: { age: 'glass', tint: [0.062, 0.07, 0.084], pz: 0.76, over: 0.03, lip: 14, sill: 0.085, stick: 'side',
    screens: { radar: [-0.3, -0.115, 0.03, 0.215], status: [0.115, 0.3, 0.03, 0.215] },
    dials: [['speed', 0, 0.128, 0.078], ['g', -0.12, 0.272, 0.032], ['height', 0.12, 0.272, 0.032]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'status'], 3, true],
  hook: { z: 3.05, len: 1.7 },
  tank: null,
  plan: { wing1: [1, 0.24, 0.45], hole: [-0.6, 0.4], panel: [0.6, 3.2], edge: ['aileronL', 0.5], wing2: [-1, 0.25, 0.3], door: [-0.7, 4.0], petal: [0, 60], tip: ['foreplaneL', 0.5] },
    hurt: [
    {at: [2.63, 0.304, 1.128], n: [0.018, 1, 0.004], r: 0.3, stage: 1, kind: 'through', on: 'wingR'},
    {at: [-0.6, 0.392, 0.4], n: [-0.363, 0.932, 0.008], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.6, 0.47, 3.2], n: [0.143, 0.99, 0.007], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.025, 0.201, 3.649], n: [0.037, 0.995, 0.09], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.711, 0.35, 6.31], n: [0.15, 0.981, 0.121], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.52, 0.02, 6.43]},
    {at: [-1.275, 0.111, -3.304], n: [0.056, 0.996, 0.071], r: 0.5, stage: 3, kind: 'bite', on: 'foreplaneL'},
    {at: [-2.688, 0.295, 0.585], n: [-0.059, 0.997, -0.044], r: 0.56, stage: 3, kind: 'through', on: 'wingL'},
    {at: [-0.7, -0.467, 4], n: [-0.298, -0.953, 0.048], r: 0.46, stage: 3, kind: 'door'},
  ],
  finless: true,
  metal: [0.8, 0.18],
  // two metals: bare alloy up to the hinge, and from there on the dark blue of a blade that has been in the fire
  coat: { about: 'Bare alloy to the hinge, blue-black beyond it.', swatch: ['#a9afb4', '#1f2a3c', '#d9dde0'], base: '#a4aab0', under: '#92989f', surround: '#14171c', tone: 'soft', line: 'rgba(34,40,50,0.55)', rough: 0.72, metal: 0.62, shine: 1.15, other: [0.6, 0.12],
    inks: ['36,42,54', '190,198,206', 0.8], touch: false,
    layers: [{ kind: 'sheets', m: 0.7, a: 0.5, seed: 17, on: 'top bottom' }, { kind: 'panels', m: 0.7, cols: ['#b3b8bc', '#949ba3'], n: 7, seed: 71, a: 0.55 }, { kind: 'tips', m: 1, col: '#1f2a3c', w: 4.32, on: 'top bottom' }, { kind: 'canards', m: 1, col: '#1f2a3c', on: 'top bottom' }] },
};
