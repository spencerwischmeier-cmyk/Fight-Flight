// What the LV-94 Levanter is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // tall legs, for the trunk hangs low: twin nose wheels ahead of the ramp, the mains out of the trunk's corners either side of the bay
  gear: { sit: 1.98, seg: 26, nose: { z: -5.3, r: 0.24, w: 0.15, wheels: 2 }, main: { x: 1.5, from: 1.14, z: 2.6, r: 0.35, w: 0.23, tube: 0.082 }, fold: { nose: [0.4, 180, 0, 88], main: [0.54, 195, 0, 88] } },
  // one long low shelf of glass, the speed on a dial of its own over it: everything on this one is about how fast
  cockpit: { age: 'glass', tint: [0.074, 0.07, 0.062], pz: 0.76, over: 0.028, lip: 14, sill: 0.08, stick: 'side',
    screens: { radar: [-0.255, -0.098, 0.018, 0.175], attitude: [-0.078, 0.078, 0.018, 0.175], status: [0.098, 0.255, 0.018, 0.175] },
    dials: [['speed', 0, 0.232, 0.044], ['height', -0.112, 0.218, 0.03], ['power', 0.112, 0.218, 0.03]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 3, true],          // (what cockpitstest expects to find in it)
  // ivory tiles, scorched from every edge inward: straw, then brown, then the bare dark of the edge itself
  coat: { about: 'Ivory tile, toasted brown wherever it meets the wind.', swatch: ['#cdc6b2', '#a07c50', '#33312f'], base: '#c8c1ae', under: '#b9b2a0', surround: '#262422', tone: 'soft', line: 'rgba(58,50,42,0.6)', rough: 1.45, metal: 0.14, shine: 0.7, other: [0.5, 0.1], brush: 0.6, dirt: { oil: 0.14 },
    inks: ['54,50,46', '62,56,50', 0.78], touch: false,
    layers: [{ kind: 'panels', m: 0.3, cols: ['#d4ccb8', '#b9b19c', '#c3b89e', '#aea690'], n: 30, seed: 23, a: 0.8, on: 'top bottom' }, { kind: 'fade', col: '#ddd6c4', a: 0.26, seed: 7 }, { kind: 'burn', on: 'top bottom', bands: [[0, 0.16, '70,48,34', 0.6], [0.12, 0.3, '134,94,56', 0.5], [0.36, 0.5, '176,140,92', 0.36], [0.8, 0.8, '196,170,124', 0.22]] }, { kind: 'dust', col: '#8d7a5e', a: 0.2, seed: 9 }, { kind: 'glare', col: '#3b3732' }] },
  metal: [1.0, 0.1],
  hook: { z: 5.9, len: 1.75 }, tank: null,
  plan: { wing1: [1, 0.3, 0.55], hole: [-0.75, 0.6], panel: [0.75, 3.6], edge: ['elevonL', 0.5], wing2: [-1, 0.35, 0.5], door: [-1.05, 5.4], petal: [0, 60], tip: ['talonL', 0.7] },
  hurt: [
    {at: [2.755, 0.144, 3.762], n: [0.035, 0.999, 0.015], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.75, 0.612, 0.6], n: [-0.28, 0.96, -0.024], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.75, 0.644, 3.6], n: [0.152, 0.988, 0.011], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-2.51, 0.05, 6.489], n: [-0.033, 0.998, 0.056], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [1.102, 0.42, 8.26], n: [0.471, 0.863, 0.18], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.86, 0, 8.38]},
    {at: [-4.12, 0.081, 5.952], n: [0.022, 0.999, 0.026], r: 0.5, stage: 3, kind: 'bite', on: 'talonL'},
    {at: [-2.972, 0.138, 3.632], n: [-0.036, 0.999, 0.014], r: 0.56, stage: 3, kind: 'through'},
    {at: [-1.05, -0.579, 5.4], n: [-0.637, -0.77, 0.041], r: 0.46, stage: 3, kind: 'door'},
  ],
};
