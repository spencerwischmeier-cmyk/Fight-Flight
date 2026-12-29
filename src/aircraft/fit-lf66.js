// What the LF-66 Windlass is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  // stout legs, for it comes down as it likes: a fork under the seat, the mains out of the body's lower corners
  gear: { sit: 1.85, seg: 26, every: 0.8, nose: { z: -4.05, r: 0.27, w: 0.18, fork: true }, main: { x: 1.42, from: 0.84, z: 1.35, r: 0.36, w: 0.25, fold: 'aft' }, fold: { nose: [0.4, 0, 0, 88], main: [0.26, 15, 24, 98] } },
  // a gun platform's seat: one broad picture with the ground in it, the height and the way it drifts on two big dials
  cockpit: { age: 'glass', tint: [0.086, 0.078, 0.064], pz: 0.77, over: 0.04, lip: 14, sill: 0.09, stick: 'side',
    screens: { radar: [-0.13, 0.13, 0.02, 0.2], status: [-0.13, 0.13, 0.218, 0.3] },
    dials: [['height', 0.215, 0.1, 0.06], ['speed', -0.215, 0.1, 0.06], ['g', 0.2, 0.215, 0.034], ['compass', -0.2, 0.215, 0.034]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'status'], 4, true],
  hook: { z: 3.33, len: 1.55 },
  tank: null,
  plan: { wing1: [1, 0.72, 0.4], hole: [-0.7, 0.4], panel: [0.7, 2.9], edge: ['aileronL', 0.5], wing2: [-1, 0.68, 0.3], door: [-0.7, 3.6], petal: [0, 60], tip: ['rudderL', 0.6] },
    hurt: [
    {at: [4.792, -0.088, 2.057], n: [0.163, 0.983, 0.09], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.7, 0.441, 0.4], n: [-0.235, 0.971, -0.052], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.7, 0.492, 2.9], n: [0.197, 0.98, 0.017], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.85, -0.203, 3.173], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.754, 0.356, 5.61], n: [0.078, 0.989, 0.122], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.56, 0.02, 5.73]},
    {at: [-1.277, 0.904, 5.426], n: [0.898, 0.433, 0.073], r: 0.5, stage: 3, kind: 'bite', on: 'rudderL'},
    {at: [-4.598, -0.034, 1.726], n: [-0.134, 0.99, 0.045], r: 0.5, stage: 3, kind: 'through'},
    {at: [-0.7, -0.549, 3.6], n: [-0.243, -0.966, 0.084], r: 0.46, stage: 3, kind: 'door'},
  ],
  metal: [0.62, 0.14],
  // sand and stone, honest plates, and yellow where a hand might be lost
  coat: { about: 'Sand and stone, with yellow and black round the fans.', swatch: ['#b7a27a', '#7d776b', '#d9a92b'], base: '#b09c78', under: '#9a968b', surround: '#1c1a16', tone: 'deep', line: 'rgba(48,40,28,0.55)', rough: 1.35, metal: 0.12, shine: 0.8, other: [0.36, 0.5],
    inks: ['52,44,34', '206,196,172', 0.75], touch: false,
    layers: [{ kind: 'patches', col: '#857c6c', big: 3.4, long: 1.6, cut: 0.52, soft: 0.05, seed: 44, a: 0.85 }, { kind: 'patches', col: '#c6b48e', big: 2.2, long: 1.4, cut: 0.62, soft: 0.05, seed: 31, a: 0.6 }, { kind: 'panels', m: 0.8, cols: ['#bda985', '#a08d6b'], n: 8, seed: 14, a: 0.4 }, { kind: 'edges', m: 0.45, col: '#6b6353', w: 0.1, on: 'top bottom' }, { kind: 'lead', m: 0.7, col: '#6b6353', w: 0.16, on: 'fin' }, { kind: 'tips', m: 1, col: '#d9a92b', w: 0.3, on: 'top bottom fin' }, { kind: 'dust', m: 0.6, col: '#8f8064', a: 0.3 }] },
};
