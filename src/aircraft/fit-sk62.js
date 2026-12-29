// What the SK-62 Spindrift is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  // a fork in the bow, the mains out of the hull's flanks behind the step, either side of the ski, splayed: she stands like a boat on a slip
  gear: { sit: 1.66, seg: 26, every: 0.75, nose: { z: -5.3, r: 0.25, w: 0.17, fork: true }, main: { x: 1.45, from: 0.85, z: 2.45, r: 0.33, w: 0.22, fold: 'aft' }, fold: { nose: [0.4, 0, 0, 88], main: [0.4, 345, 0, 98] } },
  // a boat's wheelhouse: height is the dial that matters, large and in the middle over the water; a screen either side
  cockpit: { age: 'glass', tint: [0.07, 0.085, 0.092], pz: 0.75, over: 0.04, lip: 14.5, sill: 0.1, stick: 'centre',
    screens: { radar: [-0.272, -0.112, 0.024, 0.184], status: [0.112, 0.272, 0.024, 0.184] },
    dials: [['height', 0, 0.092, 0.074], ['compass', 0, 0.3, 0.03]], glass: [13.6, -7.5, 11.2, 0.009] },
  want: [['radar', 'status'], 2, true],
  hook: { z: 4.1, len: 1.7 },
  tank: null,
  plan: { wing1: [1, 0.24, 0.42], hole: [-0.55, 1.4], panel: [0.55, 4.0], edge: ['aileronL', 0.45], wing2: [-1, 0.42, 0.42], door: [-0.45, 0.3], petal: [0, 70] },
  hurt: [
    {at: [2.495, 0.987, 1.081], n: [-0.112, 0.994, -0.003], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.55, 1.034, 1.4], n: [-0.031, 0.999, 0.017], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.55, 0.991, 4], n: [0.048, 0.999, 0.011], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.898, 0.652, 3.553], n: [-0.256, 0.965, 0.06], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.63, 0.878, 6.51], n: [0.451, 0.882, 0.135], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.5, 0.52, 6.63]},
    {at: [-0.067, 3.305, 7.9], n: [-0.999, -0.007, 0.039], r: 0.45, stage: 3, kind: 'tip', long: 1.65},
    {at: [-3.527, 1.035, 1.734], n: [0.001, 1, 0.018], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.45, -0.54, 0.3], n: [-0.689, -0.725, -0.003], r: 0.46, stage: 3, kind: 'door'},
  ],
  metal: [0.35, 0.3],
  // washed white over sea grey, the water's own dark line along the chine, floats and the fin's top in deep blue
  coat: { about: 'Sea-washed white over gray, with a tide line.', swatch: ['#c3c8c6', '#5d7480', '#24485a'], base: '#bcc2c1', under: '#667c88', surround: '#22292d', tone: 'soft', line: 'rgba(40,50,56,0.55)', rough: 1.02, metal: 0.2, shine: 1, other: [0.62, 0.1], dirt: { salt: 0.34 },
    inks: ['40,62,76', '206,214,216', 0.8], touch: false,
    layers: [{ kind: 'fade', col: '#d2d5d0', a: 0.3, seed: 62, on: 'top fin' }, { kind: 'belly', m: 0.6, col: '#667c88', at: 0.93, gap: 0, aft: true }, { kind: 'dust', col: '#dfe2de', a: 0.3, seed: 9, on: 'top bottom' }, { kind: 'tips', m: 1, col: '#24485a', w: 0.42, on: 'top bottom fin' }, { kind: 'panels', m: 0.9, cols: ['#c8cdcb', '#aeb6b6'], n: 8, seed: 31, a: 0.6 }] },
};
