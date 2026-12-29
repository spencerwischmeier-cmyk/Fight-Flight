// What the MW-46 Moonwort is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // a light fork under the seat, ahead of the mouth; the mains from the chest's sides, splayed, outside the bay
  gear: { sit: 1.68, nose: { z: -4.5, r: 0.22, w: 0.14, fork: true, tube: 0.052 }, main: { x: 1.4, from: 0.98, z: 1.45, r: 0.3, w: 0.19, tube: 0.064 }, fold: { nose: [0.26, 0, 0, 88], main: [0.54, 345, 0, 88] } },
  // for looking down past: the lowest coaming of all, one pane with three pictures, the height on a dial of its own over it
  cockpit: { age: 'glass', tint: [0.056, 0.068, 0.062], pz: 0.73, over: 0.02, lip: 14, sill: 0.075, stick: 'side', oneScreen: true,
    screens: { radar: [-0.222, -0.076, 0.02, 0.17], attitude: [-0.076, 0.076, 0.02, 0.17], status: [0.076, 0.222, 0.02, 0.17] },
    dials: [['height', 0, 0.232, 0.04]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 1, true],          // (what cockpitstest expects to find in it)
  // the fern it is named after: deep green with a bloom on it, lichen below; the front of the moon is bare metal (mw46.js, `zones`)
  coat: { about: 'Deep fern, lichen below, and one bright edge all the way around.', swatch: ['#2f493d', '#a3aa9a', '#8f8c87'], base: '#2f493d', under: '#a0a797', surround: '#141a17', tone: 'deep', light: 'rgba(255,255,255,0.06)', rough: 0.85, metal: 0.5, shine: 1.08, other: [0.6, 0.12], brush: 0.5, dirt: { salt: 0.1 },
    inks: ['186,196,182', '52,64,56', 0.74], touch: false,
    layers: [{ kind: 'patches', col: '#24392f', big: 3.0, long: 2.0, cut: 0.5, soft: 0.14, seed: 61, a: 0.65 }, { kind: 'fade', col: '#5f7a66', a: 0.26, seed: 21 }, { kind: 'panels', m: 0.7, cols: ['#365245', '#294135'], n: 8, seed: 16, a: 0.6 }, { kind: 'panels', cols: ['#aab0a1', '#969d8d'], n: 7, seed: 5, a: 0.6, on: 'bottom' }] },
  metal: [0.25, 0.25], finless: true,
  hook: { z: 3.49, len: 1.35 }, tank: null,
  plan: { wing1: [1, 0.38, 0.45], hole: [-0.62, 1.9], panel: [0.7, 0.4], edge: ['elevonL', 0.5], wing2: [-1, 0.5, 0.4], door: [-0.4, 4.2], petal: [0, 60], tip: ['tailL', 0.8] },
  hurt: [
    {at: [3.453, 0.242, 0.631], n: [0.074, 0.996, 0.049], r: 0.3, stage: 1, kind: 'through', on: 'wingR'},
    {at: [-0.62, 0.62, 1.9], n: [-0.271, 0.962, 0.041], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.7, 0.649, 0.4], n: [0.338, 0.941, 0.026], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.775, 0.004, 2.522], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'elevonL'},
    {at: [0.262, 0.453, 5.86], n: [0.485, 0.84, 0.245], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0, 5.98]},
    {at: [-1.029, 0.086, 5.26], n: [0.44, 0.895, 0.071], r: 0.5, stage: 3, kind: 'bite', on: 'tailL'},
    {at: [-4.085, 0.162, 1.088], n: [-0.118, 0.992, 0.053], r: 0.51, stage: 3, kind: 'through', on: 'wingL'},
    {at: [-0.4, -0.614, 4.2], n: [-0.353, -0.933, 0.074], r: 0.46, stage: 3, kind: 'door'},
  ],
};
