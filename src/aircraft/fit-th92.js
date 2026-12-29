// What the TH-92 Thornback is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  // short legs under a broad body: a small fork under the brow, the mains out of the wing's thick root
  gear: { sit: 1.56, seg: 26, every: 0.8, nose: { z: -4.75, r: 0.24, w: 0.17, fork: true }, main: { x: 1.95, z: 1.8, r: 0.34, w: 0.23 }, fold: { nose: [0.12, 0, 0, 108], main: [0.26, 0, 0, 98] } },
  // it looks after others: the wide picture of who is where is the middle one and the largest, over it the round dial of what is coming
  cockpit: { age: 'glass', tint: [0.056, 0.066, 0.074], pz: 0.78, over: 0.05, lip: 14, sill: 0.09, stick: 'side', oneScreen: true,
    screens: { status: [-0.3, -0.14, 0.022, 0.2], radar: [-0.14, 0.14, 0.022, 0.2], attitude: [0.14, 0.3, 0.022, 0.2] },
    dials: [['compass', 0, 0.3, 0.03]], glass: [13.4, -7.5, 11, 0.008] },
  want: [['radar', 'attitude', 'status'], 1, true],
  hook: { z: 3.56, len: 1.4 },
  tank: null,
  plan: { wing1: [1, 0.36, 0.45], hole: [-0.7, 0.2], panel: [0.7, 3.3], edge: ['elevonL', 0.45], wing2: [-1, 0.3, 0.5], door: [-0.72, 4.2], petal: [0, 70], tip: ['forkL', 0.6] },
  hurt: [
    {at: [3.754, 0.377, 0.001], n: [0.033, 0.999, -0.001], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.7, 0.832, 0.2], n: [-0.129, 0.988, 0.083], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.7, 0.574, 3.3], n: [0.054, 0.997, 0.064], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-5.507, 0.115, 2.921], n: [-0.147, 0.985, 0.092], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [0.815, 0.345, 5.66], n: [0.045, 0.993, 0.106], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.7, 0.03, 5.78]},
    {at: [-0.363, 0.402, 9.726], n: [0.635, 0.769, 0.071], r: 0.5, stage: 3, kind: 'bite', on: 'forkL'},
    {at: [-3.445, 0.383, 0.098], n: [-0.006, 1, 0.019], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.72, -0.479, 4.2], n: [-0.035, -0.996, 0.079], r: 0.46, stage: 3, kind: 'door'},
  ],
  finless: true,
  metal: [0.45, 0.35],
  // the fish's own coat: slate, speckled darker and paler above, pale underneath
  coat: { about: 'Slate with a speckle, and a pale belly, like the fish.', swatch: ['#46545c', '#28343b', '#a3aba8'], base: '#46545c', under: '#9aa3a1', surround: '#161b1f', tone: 'deep', rough: 1.5, metal: 0.2, shine: 0.72, other: [0.5, 0.1],
    inks: ['150,162,164', '62,74,80', 0.62], touch: false,
    layers: [{ kind: 'patches', col: '#2c3940', big: 2.6, long: 1.5, cut: 0.5, soft: 0.1, seed: 92, a: 0.7 }, { kind: 'patches', col: '#66757b', big: 0.55, long: 1.1, cut: 0.63, soft: 0.05, seed: 17, a: 0.62 }, { kind: 'patches', col: '#212c33', big: 0.42, long: 1.1, cut: 0.66, soft: 0.05, seed: 58, a: 0.7 }, { kind: 'fade', col: '#5d6a6e', a: 0.2, seed: 12 }, { kind: 'lead', m: 0.7, col: '#2a363d', w: 0.2 }, { kind: 'panels', m: 0.8, cols: ['#4d5c64', '#3d4a52'], n: 6, seed: 23, a: 0.5 }] },
};
