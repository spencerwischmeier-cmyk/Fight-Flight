// What the PR-87 Parhelion is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  // it stands high, for the rocket hangs low: a long fork under the seat, the mains out of the body's lower corners, splayed
  gear: { sit: 2.1, seg: 26, every: 0.8, nose: { z: -5.45, r: 0.25, w: 0.16, fork: true }, main: { x: 1.35, from: 0.62, z: 3.6, r: 0.33, w: 0.2, fold: 'aft' }, fold: { nose: [0.4, 0, 0, 88], main: [0.54, 210, 0, 88] } },
  // the high seat: one tall screen of all that lies below, the height on a big dial beside it, the speed on the other side
  cockpit: { age: 'glass', tint: [0.078, 0.078, 0.082], pz: 0.76, over: 0.03, lip: 14, sill: 0.085, stick: 'side',
    screens: { radar: [-0.1, 0.1, 0.01, 0.23], status: [-0.09, 0.09, 0.252, 0.33] },
    dials: [['height', 0.19, 0.088, 0.062], ['speed', -0.19, 0.088, 0.062], ['g', 0.18, 0.205, 0.034], ['compass', -0.18, 0.205, 0.034]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'status'], 4, true],
  hook: { z: 5.0, len: 1.9 },
  tank: null,
  plan: { wing1: [1, 0.3, 0.42], hole: [-0.5, 1.8], panel: [0.5, 4.2], edge: ['aileronL', 0.5], wing2: [-1, 0.2, 0.42], door: [-0.52, 4.8], petal: [0, 60], tip: ['rearFlapL', 0.5] },
  hurt: [
    {at: [2.756, 0.08, 0.673], n: [-0.225, 0.974, 0.018], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.5, 0.631, 1.8], n: [-0.587, 0.81, -0.007], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.5, 0.646, 4.2], n: [0.624, 0.781, -0.006], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.8, 0.488, 3.423], n: [0.28, 0.958, 0.071], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.299, 0.578, 8.51], n: [0.449, 0.858, 0.25], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0.06, 8.63]},
    {at: [-4.074, 1.774, 6.971], n: [0, 1, 0.022], r: 0.5, stage: 3, kind: 'bite', on: 'rearFlapL'},
    {at: [-2.164, -0.046, 0.242], n: [0.216, 0.976, 0.017], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.52, -0.587, 4.8], n: [-0.503, -0.864, 0.023], r: 0.46, stage: 3, kind: 'door'},
  ],
  metal: [0.95, 0.08],
  // the ring round the sun: warm white above with a line of pale gold on every front edge, and black heat tiles underneath
  coat: { about: 'Warm white with gold edges, and black heat tiles below.', swatch: ['#d3cec2', '#2b2c30', '#b38f4c'], base: '#c9c5ba', under: '#303136', surround: '#1f2022', tone: 'soft', line: 'rgba(54,50,44,0.5)', rough: 0.98, metal: 0.2, shine: 1.05, other: [0.36, 0.5],
    inks: ['58,54,48', '168,164,154', 0.8], touch: false,
    layers: [{ kind: 'fade', col: '#dcd8cc', a: 0.3, seed: 87, on: 'top fin' }, { kind: 'panels', m: 0.7, cols: ['#d0ccc2', '#bcb8ae'], n: 7, seed: 18, a: 0.55 }, { kind: 'lead', m: 1, col: '#b08b47', w: 0.13, on: 'top bottom fin' }, { kind: 'tips', m: 0.8, col: '#b08b47', w: 0.16, on: 'top' }, { kind: 'nose', m: 0.4, col: '#2b2c30', to: 0.5, on: 'top bottom' }] },
};
