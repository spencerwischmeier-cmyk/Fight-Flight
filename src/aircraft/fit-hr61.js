// What the HR-61 Haar is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: carries none.
export default {
  finless: true,
  coat: { about: 'The gray that rolls in off the sea without a sound.', swatch: ['#7e8b94', '#a9b5bb', '#55626c'], base: '#74828c', under: '#87939b', surround: '#22282c', tone: 'soft', rough: 0.72, metal: 0.42, shine: 1.2, other: [0.5, 0.2], dirt: { salt: 0.05 },
    inks: ['60,72,82', '66,78,88', 0.5], touch: '96,110,120',
    layers: [{ kind: 'fade', col: '#9aa7ae', a: 0.4, seed: 13 }, { kind: 'patches', m: 0.5, col: '#617079', big: 3.6, long: 1.6, cut: 0.53, soft: 0.2, seed: 52, a: 0.5, on: 'top bottom' }] },
  metal: [0.45, 0.4],
  gear: { sit: 1.42, nose: { z: -5.4, r: 0.23, w: 0.15, fork: true }, main: { x: 1.75, z: 0.75, r: 0.32, w: 0.19 }, fold: { nose: [0.4, 180, 0, 88], main: [0.26, 180, 0, 98] } },
  // an ambusher's panel: a small horizon, his own state in the middle, and the radar large at the right hand, over nothing that shines
  cockpit: { age: 'glass', tint: [0.05, 0.055, 0.06], pz: 0.76, over: 0.012, lip: 14, sill: 0.08, stick: 'side',
    screens: { attitude: [-0.215, -0.095, 0.03, 0.15], status: [-0.08, 0.08, 0.004, 0.164], radar: [0.095, 0.255, 0.004, 0.164] }, dials: [['height', -0.255, 0.012, 0.03], ['compass', 0, 0.212, 0.026]], glass: [13, -7.5, 11, 0.007] },
  hook: { z: 1.75, len: 1.55 }, tank: null,
  plan: { wing1: [1, 0.3, 0.45], hole: [-0.45, 2.6], panel: [2.45, 1.6], edge: ['elevonL', 0.5], wing2: [-1, 0.42, 0.4], door: [-1.05, 1.6], petal: ['flaperonR', 0.5], tip: ['splitUpL', 0.5] },
  hurt: [
    {at: [3.77, 0.324, 0.057], n: [-0.029, 0.999, -0.032], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.45, 0.304, 2.6], n: [-0.022, 0.996, 0.082], r: 0.26, stage: 1, kind: 'hole'},
    {at: [2.45, 0.304, 1.6], n: [-0.025, 1, 0.013], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.4, 0.19, 1.63], n: [-0.178, 0.979, 0.097], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [3.27, 0.157, 3.381], n: [0.087, 0.989, 0.117], r: 0.3, stage: 2, kind: 'bite', on: 'flaperonR'},
    {at: [-5.33, 0.186, -0.418], n: [-0.175, 0.983, 0.049], r: 0.5, stage: 3, kind: 'bite', on: 'splitUpL'},
    {at: [-4.238, 0.294, -0.837], n: [0.043, 0.997, -0.064], r: 0.56, stage: 3, kind: 'through'},
    {at: [-1.05, -0.451, 1.6], n: [-0.223, -0.975, 0.017], r: 0.46, stage: 3, kind: 'door'},
  ],
};
