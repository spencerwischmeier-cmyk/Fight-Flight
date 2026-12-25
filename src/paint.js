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

const EMBER = '#f08a2c', FLAME = '#b3261e', NAVY = '#1c2942', CREAM = '#ece7dc';
// the two swept bands of the display scheme, shared by the top and the underside
const BAND_A = [[0, -4.6], [7.3, 2.6], [7.3, 4.4], [0, -2.8]], BAND_B = [[0, -2.4], [7.3, 4.8], [7.3, 5.7], [0, -1.5]];

export const PAINTS = [
  {
    id: 'grey', name: 'Line grey', price: 0, plain: true,
    about: 'The grey it left the factory in.',
    swatch: ['#888d92', '#6f757b', '#a9aeb1'],
  },
  {
    id: 'storm', name: 'Storm front', price: 0,
    about: 'Dark slate above, pale below.',
    swatch: ['#56626d', '#8a96a0', '#b3bbc1'],
    base: '#56626d', under: '#b3bbc1', surround: '#262b31',
    light: 'rgba(255,255,255,0.09)', dark: 'rgba(0,0,0,0.13)', darker: 'rgba(0,0,0,0.25)',
    marks: { top: 'rgba(215,221,226,0.85)', bottom: 'rgba(58,68,78,0.8)', stencil: 'rgba(215,221,226,0.6)' },
    shapes: [
      { on: ['top'], col: '#8a96a0', pts: [[4.3, -2.6], [7.3, -2.6], [7.3, 8], [5.6, 8]] },                     // outer wings
      { on: ['top'], col: '#8a96a0', pts: [[0, -6.3], [2.2, -7.4], [2.2, -10.6], [-2.2, -10.6], [-2.2, -7.4]], mirror: false },   // nose
      { on: ['top'], col: '#8a96a0', pts: [[3.3, 8.0], [4.7, 8.0], [4.7, 10.4], [3.6, 10.4]] },                 // tailplane tips
      { on: ['fin'], col: '#8a96a0', pts: [[5.9, 1.95], [9.0, 1.95], [9.0, 2.9], [6.6, 2.9]] },                 // fin tops
    ],
  },
  {
    id: 'night', name: 'Night watch', price: 1500, shine: 0.55,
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
    id: 'splinter', name: 'Pale splinter', price: 3000,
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
    id: 'display', name: 'Ember display', price: 5000, shine: 1.15,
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
];

// (the rivals' schemes are won, never sold: `won` says whose each was, and the shop's list above leaves them out)
import { RIVAL_PAINTS } from './rival-paints.js';
export { RIVAL_PAINTS };
export const paintById = id => PAINTS.find(p => p.id === id) ?? RIVAL_PAINTS.find(p => p.id === id) ?? null;
export const FREE_PAINTS = PAINTS.filter(p => p.price === 0).map(p => p.id);
export const DEFAULT_PAINT = PAINTS[0].id;
