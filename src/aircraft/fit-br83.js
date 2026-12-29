// What the BR-83 Bradawl is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // the nose leg close behind the fork and folding aft, away from it: a wide fork over one fat wheel; the mains out of the trunks' lower corners, outside the bay
  gear: { sit: 1.86, seg: 26, nose: { z: -4.35, r: 0.25, w: 0.17, wheels: 2, fold: 'aft' }, main: { x: 1.5, from: 1.1, z: 2.35, r: 0.34, w: 0.22, tube: 0.08 }, fold: { nose: [0.4, 180, 0, 88], main: [0.54, 345, 0, 88] } },
  // a gun layer's place: one tall sight picture in the middle, a narrow screen each side of it, and the needle that says how far the coils are charged
  cockpit: { age: 'glass', tint: [0.076, 0.07, 0.068], pz: 0.75, over: 0.028, lip: 14, sill: 0.08, stick: 'side',
    screens: { attitude: [-0.076, 0.076, 0.008, 0.216], radar: [-0.238, -0.1, 0.03, 0.17], status: [0.1, 0.238, 0.03, 0.17] },
    dials: [['power', -0.17, 0.208, 0.03], ['compass', 0.17, 0.208, 0.03]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 2, true],          // (what cockpitstest expects to find in it)
  // gunmetal, oiled and rubbed: blue-grey steel with a little shine to it, worn lighter where hands and sand have been; the gun's own graphite and copper are no paint (br83.js, `zones`, `strokes`)
  coat: { about: 'Oiled gunmetal, and copper where the current runs.', swatch: ['#59616a', '#9a6440', '#1d1f21'], base: '#59616a', under: '#6a7178', surround: '#17191b', tone: 'deep', light: 'rgba(255,255,255,0.07)', rough: 0.92, metal: 0.85, shine: 1.0, other: [0.66, 0.2], brush: 0.8, dirt: { salt: 0.14 },
    inks: ['176,180,182', '40,44,48', 0.7], touch: false,
    layers: [{ kind: 'patches', col: '#4a525b', big: 3.4, long: 1.9, cut: 0.52, soft: 0.14, seed: 27, a: 0.6 }, { kind: 'fade', col: '#7d868d', a: 0.24, seed: 15 }, { kind: 'dust', col: '#a08d74', a: 0.2, seed: 4 }, { kind: 'panels', m: 0.8, cols: ['#626a73', '#4d555d', '#586068'], n: 11, seed: 18, a: 0.7, on: 'top bottom' }] },
  metal: [0.45, 0.35],
  hook: { z: 6.2, len: 1.65 }, tank: null,
  plan: { wing1: [1, 0.35, 0.5], hole: [-0.8, -0.4], panel: [0.75, 4.2], edge: ['aileronL', 0.5], wing2: [-1, 0.42, 0.45], door: [-1.0, 5.6], petal: [0, 60], tip: ['featherL', 0.7] },
  hurt: [
    {at: [2.643, 0.107, 2.588], n: [0.085, 0.996, 0.001], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.8, 0.417, -0.4], n: [-0.289, 0.957, -0.016], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.75, 0.446, 4.2], n: [0.105, 0.994, -0.004], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-3.95, -0.053, 5.022], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [1.093, 0.403, 8.46], n: [0.485, 0.84, 0.242], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.86, 0, 8.58]},
    {at: [-1.68, 0.806, 8.23], n: [0.69, 0.721, 0.07], r: 0.5, stage: 3, kind: 'bite', on: 'featherL'},
    {at: [-2.891, 0.086, 2.517], n: [-0.085, 0.996, 0.001], r: 0.56, stage: 3, kind: 'through'},
    {at: [-1, -0.506, 5.6], n: [-0.312, -0.949, 0.05], r: 0.46, stage: 3, kind: 'door'},
  ],
};
