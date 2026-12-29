// What the EL-64 Corposant is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  coat: { about: "Black with copper in it. Don't touch the hood after a flight.", swatch: ['#26282c', '#3a3d42', '#9a663c'], base: '#292b30', under: '#26282d', surround: '#0f1012', tone: 'deep', rough: 1.1, metal: 0.42, shine: 0.95, other: [0.4, 0.2], dirt: { salt: 0.04 },
    inks: ['150,112,82', '140,106,80', 0.6], touch: '158,104,62',
    layers: [{ kind: 'fade', col: '#43464c', a: 0.34, seed: 27 }, { kind: 'panels', m: 1, cols: ['#33363b', '#1e2024', '#2f3034'], n: 11, seed: 31, a: 0.75, on: 'top fin bottom' }, { kind: 'lead', on: 'top', w: 0.09, col: 'rgba(150,100,64,0.8)' }, { kind: 'tips', on: 'fin', w: 0.86, col: '#8f6040' }] },
  metal: [0.85, 0.35],
  gear: { sit: 1.74, nose: { z: -5.0, r: 0.24, w: 0.15, fork: true }, main: { x: 1.5, from: 1.15, z: 1.7, r: 0.33, w: 0.2 }, fold: { nose: [0.4, 0, 0, 88], main: [0.12, 0, 24, 88] } },
  // a storm rider's panel: the charge on a big round dial in the middle, a screen each side
  cockpit: { age: 'glass', tint: [0.05, 0.048, 0.05], pz: 0.76, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.262, -0.1, 0.0, 0.166], attitude: [0.1, 0.262, 0.0, 0.166], status: [-0.085, 0.085, -0.012, 0.062] }, dials: [['power', 0, 0.13, 0.055]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 4.85, len: 1.4 }, tank: null,
  plan: { wing1: [1, 0.3, 0.45], hole: [-0.6, 2.1], panel: [0.6, 3.6], edge: ['aileronL', 0.5], wing2: [-1, 0.42, 0.4], door: [-0.7, 5.3], petal: [0, 60] },
  hurt: [
    {at: [2.255, 0.087, 3.359], n: [0.058, 0.998, 0.004], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.6, 0.463, 2.1], n: [-0.331, 0.942, -0.051], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.6, 0.531, 3.6], n: [0.168, 0.985, -0.023], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.69, -0.072, 5.555], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.758, 0.377, 7.36], n: [0.057, 0.992, 0.109], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.54, 0, 7.48]},
    {at: [-0.2, 1.985, 6.725], n: [-0.915, 0.401, 0.045], r: 0.45, stage: 3, kind: 'tip', long: 1.31},
    {at: [-2.717, 0.053, 3.449], n: [-0.08, 0.997, -0.015], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.7, -0.519, 5.3], n: [-0.404, -0.915, 0.016], r: 0.46, stage: 3, kind: 'door'},
  ],
};
