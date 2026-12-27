// Paint schemes for the player's jet. Plain data with no page in it, so the saved record and its tests can read it.
//
// The painter in jet.js turns one of these into the jet's skin: a base coat, the scheme's own flat shapes on top,
// then the weathering, panel lines and markings that every scheme shares ("07", "SF 26-117", the ring and chevron).
// Anything a scheme leaves out is painted as the plain grey has it.
//
// Shapes are given in the painter's own measure, metres:
//   on 'top' and 'bottom'  [x, z] seen from above: x out to the right, z from the nose (about -10) back to the tail
//                          (about +10). Drawn on both sides unless mirror is false.
//   on 'fin'               [z, distance up the fin], root 0 to tip 2.75.
// Since round 11 a scheme may also have `pattern` and `edge` (paint-patterns.js: they fit themselves to the aircraft),
// its own `number` and `badge`, and a finish: `rough` and `metal` multiply the sheets every scheme shares, `shine` is
// the sky in it. `won`: not for sale, the words say how it is earned (`progress` hands it over by its id).

// A small seeded dice roll, so the splinter pattern comes out the same every time.
function dice(seed) {
  let a = seed;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Hard-edged shards scattered over a box [x0, z0, x1, z1].
function shards(seed, count, on, cols, box, size) {
  const rnd = dice(seed), out = [];
  for (let i = 0; i < count; i++) {
    const cx = box[0] + rnd() * (box[2] - box[0]), cz = box[1] + rnd() * (box[3] - box[1]);
    const r = size * (0.55 + rnd() * 0.9), turn = rnd() * Math.PI * 2, corners = 3 + Math.floor(rnd() * 2), pts = [];
    for (let j = 0; j < corners; j++) {
      const ang = turn + (j + rnd() * 0.55) * Math.PI * 2 / corners, rr = r * (0.5 + rnd() * 0.7);
      pts.push([+(cx + Math.cos(ang) * rr).toFixed(2), +(cz + Math.sin(ang) * rr * (on === 'fin' ? 0.6 : 1.5)).toFixed(2)]);
    }
    out.push({ on: [on], col: cols[i % cols.length], pts, mirror: false });
  }
  return out;
}

const EMBER = '#d9782c', FLAME = '#a32a20', NAVY = '#22304a', CREAM = '#cdc7b8';      // (round 26: the colours of enamel in the sun, not of a screen: the cream was brighter than any cloud and burnt out at noon)
// the two swept bands of the display scheme, shared by the top and the underside
const BAND_A = [[0, -4.6], [7.3, 2.6], [7.3, 4.4], [0, -2.8]], BAND_B = [[0, -2.4], [7.3, 4.8], [7.3, 5.7], [0, -1.5]];

export const PAINTS = [
  {
    // (each aircraft's own coat, src/paint-coats.js: `paintFor('grey', jet)` gives it, and the jet works it out itself whatever it is handed)
    id: 'grey', name: 'Factory', price: 0, factory: true,
    about: 'The coat it left the factory in.',
    swatch: ['#888d92', '#6f757b', '#a9aeb1'],
  },
  {
    id: 'plain', name: 'Plain grey', price: 0, plain: true,
    about: 'One grey for all of them.',
    swatch: ['#888d92', '#6f757b', '#a9aeb1'],
  },
  {
    id: 'storm', name: 'Storm front', price: 0,
    about: 'Dark slate above, pale below.',
    swatch: ['#56626d', '#8a96a0', '#b3bbc1'],
    base: '#56626d', under: '#b3bbc1', surround: '#262b31',
    light: 'rgba(255,255,255,0.09)', dark: 'rgba(0,0,0,0.13)', darker: 'rgba(0,0,0,0.25)',
    marks: { top: 'rgba(215,221,226,0.85)', bottom: 'rgba(58,68,78,0.8)', stencil: 'rgba(215,221,226,0.6)' },
    // (round 17: sprayed areas that fit any aircraft; they were flat pieces cut for the first)
    pattern: { kind: 'twotone', a: '#56626d', b: '#8a96a0', seed: 5 }, rough: 1.4, metal: 0.3, shine: 0.8, other: [0.46, 0.1], brush: 0.5, dirt: { salt: 0.12 },      // (round 19: a second finish and dirt that stays, as the factory coats have: paint-coats.js)
    layers: [{ kind: 'fade', col: '#99a2a6', a: 0.24, seed: 31 }, { kind: 'panels', m: 1, cols: ['#616d78', '#4c5862'], n: 7, seed: 32, a: 0.55 }, { kind: 'lead', m: 0.7, col: 'rgba(122,132,138,0.55)', w: 0.07 }],
  },
  {
    id: 'night', name: 'Night watch', price: 1500, shine: 0.7, rough: 1.4, metal: 0.3, other: [0.42, 0.12], brush: 0.5, dirt: { oil: 0.12 },
    layers: [{ kind: 'fade', col: '#4a4d52', a: 0.3, seed: 33 }, { kind: 'lead', m: 0.7, col: 'rgba(84,88,94,0.6)', w: 0.08 }, { kind: 'panels', m: 0.7, cols: ['#2b3037', '#1c1f24'], n: 9, seed: 34, a: 0.7 }],
    about: 'Near black, with ember-orange marks.',
    swatch: ['#23272e', '#14161a', '#d9772f'],
    base: '#23272e', surround: '#101215', line: 'rgba(0,0,0,0.78)',
    light: 'rgba(255,255,255,0.05)', dark: 'rgba(0,0,0,0.25)', darker: 'rgba(0,0,0,0.4)',
    marks: { top: 'rgba(255,150,70,0.82)', stencil: 'rgba(255,150,70,0.5)' },
    shapes: [
      { on: ['top', 'bottom'], col: '#d9772f', pts: [[5.9, 1.5], [6.15, 1.5], [6.15, 6], [5.9, 6]] },           // a band inside each wingtip
      { on: ['fin'], col: '#d9772f', pts: [[6.5, 2.42], [8.75, 2.42], [8.75, 2.6], [6.5, 2.6]] },
    ],
  },
  {
    id: 'splinter', name: 'Pale splinter', price: 3000, rough: 1.3, metal: 0.32, shine: 0.85, other: [0.46, 0.1], dirt: { oil: 0.1 },
    layers: [{ kind: 'fade', col: '#b9b9b0', a: 0.24, seed: 35 }, { kind: 'panels', m: 1, cols: ['#b2b8bb', '#9aa3a9'], n: 5, seed: 36, a: 0.4 }],
    about: 'Hard-edged shards in three greys.',
    swatch: ['#c5cacd', '#8f9aa3', '#65727d'],
    base: '#c5cacd', under: '#d3d7da', surround: '#3a4047',
    light: 'rgba(255,255,255,0.12)', dark: 'rgba(0,0,0,0.07)', darker: 'rgba(0,0,0,0.18)',
    marks: { top: 'rgba(34,40,48,0.85)', stencil: 'rgba(34,40,48,0.6)' },
    shapes: [
      ...shards(7, 17, 'top', ['#8f9aa3', '#65727d'], [-6.8, -9.5, 6.8, 9.8], 2.3),
      ...shards(19, 5, 'fin', ['#65727d', '#8f9aa3'], [4.2, 0.2, 8.6, 2.7], 1.5),
    ],
  },
  {
    id: 'display', name: 'Ember display', price: 5000, shine: 1.1, rough: 0.85, metal: 0.3, other: [0.62, 0.08], dirt: { oil: 0.12 },      // (round 26: weather and a second finish, matt where a sheet was painted again: it was one flat colour)
    layers: [{ kind: 'fade', m: 0.7, col: '#b0a896', a: 0.3, seed: 61, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#bdb6a5', '#d6d1c4'], n: 9, seed: 62, a: 0.5 }, { kind: 'dust', col: '#8f8878', a: 0.2, seed: 63, on: 'top fin bottom' }, { kind: 'lead', m: 0.8, col: 'rgba(120,118,112,0.55)', w: 0.07, on: 'top bottom fin' }],
    about: 'Cream, navy and flame orange. Hard to miss.',
    swatch: [CREAM, EMBER, NAVY],
    base: CREAM, under: NAVY, fin: NAVY, surround: NAVY,
    light: 'rgba(255,255,255,0.10)', dark: 'rgba(0,0,0,0.06)', darker: 'rgba(0,0,0,0.14)',
    marks: { top: 'rgba(28,41,66,0.9)', bottom: 'rgba(236,231,220,0.9)', fin: 'rgba(236,231,220,0.92)', stencil: 'rgba(28,41,66,0.6)', stencilUnder: 'rgba(236,231,220,0.6)' },
    shapes: [
      { on: ['top'], col: FLAME, pts: [[0, -10.6], [1.5, -10.6], [1.5, -8.9], [0, -8.2]] },                     // nose tip
      { on: ['top', 'bottom'], col: EMBER, pts: BAND_A },
      { on: ['top'], col: FLAME, pts: BAND_B },
      { on: ['bottom'], col: CREAM, pts: BAND_B },
      { on: ['top'], col: NAVY, pts: [[0, 5.2], [7.3, 8.6], [7.3, 10.8], [0, 10.8]] },                          // tail end and tailplanes
      { on: ['fin'], col: EMBER, pts: [[4.6, 0], [5.5, 0], [8.2, 2.75], [7.3, 2.75]] },
    ],
  },
  {
    id: 'saltpan', name: 'Salt pan', price: 2000, rough: 1.6, metal: 0.35, shine: 0.65, other: [0.46, 0.12], brush: 0.8, dirt: { salt: 0.16 },
    about: 'Sand and baked earth, sprayed by hand in the shade of a wing.',
    swatch: ['#bfa780', '#8a694c', '#a3adb0'],
    base: '#bfa780', under: '#a3adb0', surround: '#2b2926', light: 'rgba(255,255,255,0.08)', dark: 'rgba(0,0,0,0.08)', darker: 'rgba(0,0,0,0.2)',
    marks: { top: 'rgba(58,42,30,0.8)', bottom: 'rgba(58,66,72,0.75)', stencil: 'rgba(58,42,30,0.6)', stencilUnder: 'rgba(58,66,72,0.6)' },
    pattern: { kind: 'waves', a: '#bfa780', b: '#8a694c', c: '#3a2a1e', d: '#8f8a66', seed: 3 }, layers: [{ kind: 'fade', col: '#d0be9b', a: 0.3, seed: 37 }, { kind: 'panels', m: 1, cols: ['#b29a74', '#93775a'], n: 6, seed: 44, a: 0.55 }, { kind: 'dust', col: '#cbb790', a: 0.24, seed: 38 }, { kind: 'lead', m: 0.7, col: 'rgba(112,104,90,0.5)', w: 0.08 }], number: '31', badge: 'comet',
  },
  {
    id: 'coldtide', name: 'Cold tide', price: 2500, rough: 1.25, metal: 0.45, shine: 0.85, other: [0.44, 0.12], dirt: { salt: 0.14 },
    about: 'Three blues off the winter sea, in squares.',
    swatch: ['#8198a5', '#4b6679', '#a9b7be'],
    base: '#8198a5', under: '#a9b7be', surround: '#252b31', light: 'rgba(255,255,255,0.08)', dark: 'rgba(0,0,0,0.08)', darker: 'rgba(0,0,0,0.18)',
    marks: { top: 'rgba(28,40,52,0.85)', stencil: 'rgba(28,40,52,0.6)' },
    pattern: { kind: 'digital', a: '#8198a5', b: '#4b6679', c: '#1c2834', seed: 11 }, layers: [{ kind: 'fade', col: '#a9b5ba', a: 0.2, seed: 39 }, { kind: 'panels', m: 1, cols: ['#7a909d', '#58717f'], n: 6, seed: 45, a: 0.5 }, { kind: 'dust', col: '#c3c9c8', a: 0.14, seed: 40 }], number: '12', badge: 'wave',
  },
  {
    id: 'firstsnow', name: 'First snow', price: 3000, rough: 1.5, metal: 0.4, shine: 0.75, other: [0.46, 0.14], brush: 1, dirt: { oil: 0.12 },
    about: 'White over the old grey and green, for a field with no hangars.',
    swatch: ['#cdd1d1', '#74808a', '#47534b'],
    base: '#cdd1d1', under: '#b2babe', surround: '#30353a', light: 'rgba(255,255,255,0.08)', dark: 'rgba(0,0,0,0.06)', darker: 'rgba(0,0,0,0.18)',
    marks: { top: 'rgba(38,48,56,0.86)', stencil: 'rgba(48,56,62,0.6)' },
    pattern: { kind: 'splinter', a: '#cdd1d1', b: '#74808a', c: '#26303a', d: '#47534b', seed: 4 }, layers: [{ kind: 'patches', m: 0.9, col: '#8b9295', big: 0.6, long: 2.4, cut: 0.7, soft: 0.11, seed: 41, a: 0.4 }, { kind: 'dust', col: '#8d8f8a', a: 0.22, seed: 42 }],      // (whitewash, rubbing off)
    number: '54', badge: 'wolf',
  },
  {
    id: 'lowlight', name: 'Low light', price: 3500, rough: 1.7, metal: 0.3, shine: 0.55, other: [0.42, 0.12], dirt: { oil: 0.12 },
    about: 'Two near blacks. You have to stand close to read the number.',
    swatch: ['#2a2e33', '#3b4148', '#555c64'],
    base: '#2a2e33', under: '#33383e', surround: '#131517', line: 'rgba(0,0,0,0.78)', light: 'rgba(255,255,255,0.045)', dark: 'rgba(0,0,0,0.18)', darker: 'rgba(0,0,0,0.3)',
    marks: { top: 'rgba(98,106,115,0.75)', stencil: 'rgba(98,106,115,0.6)' },
    pattern: { kind: 'twotone', a: '#2a2e33', b: '#3b4148', c: '#555c64', seed: 8 }, layers: [{ kind: 'fade', col: '#575c60', a: 0.26, seed: 43 }, { kind: 'panels', m: 0.8, cols: ['#333940', '#24282d'], n: 8, seed: 46, a: 0.7 }, { kind: 'lead', m: 0.7, col: 'rgba(88,94,100,0.5)', w: 0.07 }], number: '19', badge: 'lantern',
  },
  {
    id: 'fairday', name: 'Fair day', price: 5500, rough: 0.62, metal: 0.4, shine: 1.15, other: [0.6, 0.1], dirt: { oil: 0.1 },
    layers: [{ kind: 'fade', m: 0.8, col: '#6f8c88', a: 0.34, seed: 64, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#2a6163', '#1a484b'], n: 8, seed: 65, a: 0.4, on: 'bottom' }, { kind: 'dust', col: '#9aa39c', a: 0.16, seed: 66, on: 'top fin bottom' }, { kind: 'lead', m: 0.7, col: 'rgba(126,132,130,0.55)', w: 0.07, on: 'top bottom fin' }],
    about: 'Deep teal, chalk and orange, waxed. For the crowd on the hill.',
    swatch: ['#1f5557', '#dfded6', '#cc6d2b'],
    base: '#1f5557', under: '#1f5557', surround: '#14201f', light: 'rgba(255,255,255,0.05)', dark: 'rgba(0,0,0,0.07)', darker: 'rgba(0,0,0,0.12)',
    marks: { top: 'rgba(223,222,214,0.92)', stencil: 'rgba(223,222,214,0.5)' },
    pattern: { kind: 'stripes', a: '#1f5557', b: '#dfded6', c: '#cc6d2b', seed: 5 }, edge: { col: '#cc6d2b', tips: true, tail: false }, number: '01', badge: 'crown',
  },
  {
    id: 'nightwharf', name: 'Nightwharf', price: null, won: 'Sink the Nightwharf to earn it.', rough: 0.72, metal: 0.55, shine: 1.15, other: [0.7, 0.1], dirt: { salt: 0.14, oil: 0.12 },
    layers: [{ kind: 'fade', m: 0.9, col: '#4c4e4f', a: 0.24, seed: 67, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#292a2a', '#212120', '#343535'], n: 12, seed: 68, a: 0.6, on: 'top bottom' }, { kind: 'dust', col: '#6d6f6c', a: 0.16, seed: 69, on: 'top fin bottom' }, { kind: 'lead', m: 0.8, col: 'rgba(96,99,102,0.6)', w: 0.07, on: 'top bottom fin' }],
    about: 'Black and old gold, for whoever sank her.',
    swatch: ['#1e1e1d', '#333535', '#a98a45'],
    base: '#1e1e1d', under: '#1e1e1d', surround: '#0c0d0f', line: 'rgba(0,0,0,0.8)', light: 'rgba(255,255,255,0.04)', dark: 'rgba(0,0,0,0.12)', darker: 'rgba(0,0,0,0.2)',
    marks: { top: 'rgba(184,152,80,0.92)', stencil: 'rgba(169,138,69,0.55)' },
    pattern: { kind: 'stripes', a: '#1e1e1d', b: '#333535', c: '#a98a45', seed: 5 }, edge: { col: '#a98a45', tips: true, tail: true }, number: '10', badge: 'anchor',
  },
  // The three designs the player makes (paint-shop.js). What they look like is asked for with paintFor(), below.
  ...[0, 1, 2].map(i => ({ id: 'own' + (i + 1), own: i, name: 'Your own ' + (i + 1), price: 0, about: 'Your colours, your number, your badge.', swatch: ['#57626c', '#868e94', '#cc6d2b'] })),
];

// (the rivals' schemes are won, never sold: `won` says whose each was, and the shop's list above leaves them out)
import { RIVAL_PAINTS } from './rival-paints.js';
export { RIVAL_PAINTS };
export const paintById = id => PAINTS.find(p => p.id === id) ?? RIVAL_PAINTS.find(p => p.id === id) ?? null;
export const FREE_PAINTS = PAINTS.filter(p => p.price === 0).map(p => p.id);
export const DEFAULT_PAINT = PAINTS[0].id;
