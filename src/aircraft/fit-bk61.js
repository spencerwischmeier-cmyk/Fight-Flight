// What the BK-61 Bodkin is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // long thin legs, an insect's: a fork under the seat, the mains splayed out of the chest between the two pairs of wings
  gear: { sit: 1.56, nose: { z: -4.7, r: 0.21, w: 0.13, fork: true, tube: 0.05 }, main: { x: 1.22, from: 0.74, z: 1.3, r: 0.26, w: 0.17, tube: 0.056 }, fold: { nose: [0.26, 0, 0, 88], main: [0.26, 330, 0, 98] } },
  // all glass and little else: a narrow panel hung in the middle, three pictures one over the other's shoulder, the two dials out at its ends
  cockpit: { age: 'glass', tint: [0.08, 0.06, 0.058], pz: 0.71, over: 0.022, lip: 14, sill: 0.065, stick: 'side',
    screens: { attitude: [-0.07, 0.07, 0.03, 0.17], radar: [-0.225, -0.085, 0.014, 0.154], status: [0.085, 0.225, 0.014, 0.154] },
    dials: [['speed', -0.13, 0.202, 0.03], ['g', 0.13, 0.202, 0.03]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 2, true],          // (what cockpitstest expects to find in it)
  // a red darter's lacquer, deep and wet; the four wings are never painted (bk61.js, `zones`)
  coat: { about: "Dark red lacquer on the body. The wings stay bare. Paint's just weight.", swatch: ['#6b1f1d', '#8f8c87', '#25272a'], base: '#6b1f1d', under: '#5a1c1b', surround: '#141011', tone: 'deep', light: 'rgba(255,255,255,0.08)', rough: 0.6, metal: 0.7, shine: 1.15, other: [0.7, 0.1], brush: 0.4, dirt: { salt: 0.08 },
    inks: ['214,196,180', '206,188,174', 0.76], touch: false,
    layers: [{ kind: 'patches', col: '#4d1516', big: 2.6, long: 2.2, cut: 0.5, soft: 0.16, seed: 71, a: 0.6 }, { kind: 'fade', col: '#8d3a32', a: 0.24, seed: 31 }, { kind: 'panels', m: 0.6, cols: ['#742523', '#5d1a19'], n: 7, seed: 26, a: 0.6, on: 'top bottom' }] },
  metal: [0.6, 0.25], finless: true,
  hook: { z: 1.5, len: 1.1 }, tank: null,
  plan: { wing1: [1, 0.4, 0.45], hole: [-0.62, 0.9], panel: [0.6, -0.4], edge: ['hindFlapL', 0.5], wing2: [-1, 0.45, 0.4], door: [-0.3, 2.1], petal: [0, 60], tip: ['clasperL', 0.6] },
  hurt: [
    {at: [2.748, 0.394, -2.506], n: [-0.159, 0.987, 0.027], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.62, 0.518, 0.9], n: [-0.562, 0.821, 0.103], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.6, 0.63, -0.4], n: [0.485, 0.874, 0.031], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.15, -0.11, 3.096], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'hindFlapL'},
    {at: [0.233, 0.174, 3.71], n: [0.408, 0.901, 0.146], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, -0.23, 3.83]},
    {at: [-0.562, 0.803, 9.14], n: [0.567, 0.82, 0.078], r: 0.5, stage: 3, kind: 'bite', on: 'clasperL'},
    {at: [-2.969, 0.432, -2.612], n: [0.165, 0.986, 0.001], r: 0.32, stage: 3, kind: 'through'},
    {at: [-0.3, -0.735, 2.1], n: [-0.27, -0.963, 0.018], r: 0.46, stage: 3, kind: 'door'},
  ],
};
