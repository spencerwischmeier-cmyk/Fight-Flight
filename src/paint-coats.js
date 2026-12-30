// The coat each aircraft leaves the factory in (round 17). Before, all twenty wore one grey. In life a type and its paint belong together:
// it is half of how one tells them apart. The paint chosen by default (`grey`, called "Factory") is now this list, by aircraft; the first
// jet keeps its grey exactly, and the old grey for all of them is the paint `plain`. All invented: no country's scheme, no marks of any.
//
// A coat is a paint scheme like any other (paint.js) with `layers`, laid one over the other by `coatLayers` from the aircraft's own outlines, in
// the painter's measure. Wear, seams and small print go on top as on every scheme. Soft layers are little masks of 8 cm cells, stretched.
//   patches  { col, big, long, cut, soft, seed, a }   sprayed areas from a smooth field; big: metres across, long: how much longer they are, cut: 0.4 much, 0.6 little
//   back     { col, w, soft, a }     along the spine, as wide as this share of the body, feathered (on a fin: its upper part, from `fin` of its height)
//   belly    { col, at }             the colour of the underside carried up the flanks to this share of the half width, its edge wandering
//   fade     { col, a, seed }        what the sun has bleached, in broad drifts
//   dust     { col, a, seed }        threads drawn back by the air: salt, sand
//   lead     { col, w, soft }        leading edges of wings, tailplanes and fin; `edges` all round, `tips` the last of the wings and fin (w metres)
//   nose     { col, to }             the nose cone, `glare` the matt panel ahead of the glass
//   canards  { col }                 the small wing in front
//   panels   { cols, n, seed, a }    sheets that are of another shade or have been painted since; `sheets` { a, seed } every one of them (bare metal)
//   hoop     { col, z, w }           a band round the body, z metres behind the nose
//   burn     { bands: [[metres from the edge, width, 'r,g,b', a]] }  what heat does to a dark coat, from the edges in
//   pattern  one of paint-patterns.js
// on: 'top fin bottom' (left out: top and fin).
// Two finishes (round 18): `rough` and `metal` are the coat's own, `other` [roughness, metal] is the second one, and a layer's `m` says how much of it that layer
// has (0 to 1; on `edges` 0.45 at most: their strokes lie over each other): red paint on bare metal, rain-polished leading edges, a fresh satin panel on chalk. It goes
// into the sheet's alpha, laid again as a hole; whatever covers it later closes the hole again by as much as it covers. `brush`: how much the grain shows from close by (0.4 left out).
// `dirt` { salt, oil }: what no wash takes off this one (jet-worn.js).
import { drawPattern, field, step, cell, spray, sizes, mix } from './paint-patterns.js';
import { FITS } from './aircraft/fits.js';

const soft = { light: 'rgba(255,255,255,0.07)', dark: 'rgba(0,0,0,0.08)', darker: 'rgba(0,0,0,0.22)' }, deep = { light: 'rgba(255,255,255,0.045)', dark: 'rgba(0,0,0,0.14)', darker: 'rgba(0,0,0,0.26)', line: 'rgba(0,0,0,0.72)' };
const inks = (top, bottom, a = 0.78) => ({ top: `rgba(${top},${a})`, bottom: `rgba(${bottom},${a})`, stencil: `rgba(${top},0.55)`, stencilUnder: `rgba(${bottom},0.55)` });

export const COATS = {
  dl9: {
    about: 'Hedge green over eggshell, faded on the hill strips.', swatch: ['#7a867a', '#616e64', '#a4aea6'], base: '#7a867a', under: '#a4aea6', surround: '#2a2e2b', ...soft, rough: 1.5, metal: 0.28, shine: 0.75, other: [0.44, 0.12], dirt: { oil: 0.12 },
    marks: inks('218,222,210', '62,72,66', 0.72), touch: '150,126,70',
    layers: [{ kind: 'patches', col: '#616e64', big: 3.4, long: 1.2, cut: 0.53, soft: 0.05, seed: 112, a: 0.85 }, { kind: 'fade', col: '#a5a999', a: 0.34, seed: 4 }, { kind: 'lead', m: 0.9, col: '#505b53', w: 0.2 }, { kind: 'panels', m: 1, cols: ['#889486', '#6f7b6f'], n: 7, seed: 5, a: 0.7 }, { kind: 'glare' }],
  },
  st44: {
    about: 'Dun, slate and soot, for low work over dry country.', swatch: ['#8c8171', '#5c6264', '#3e4346'], base: '#8c8171', under: '#8f9698', surround: '#26282a', ...soft, rough: 1.65, metal: 0.22, shine: 0.62, other: [0.46, 0.1], dirt: { salt: 0.16 },
    marks: inks('38,38,38', '52,58,62', 0.8), touch: '62,65,69',
    layers: [{ kind: 'patches', col: '#575e61', big: 2.9, long: 1.3, cut: 0.51, soft: 0.022, seed: 109 }, { kind: 'patches', m: 0.5, col: '#3b4043', big: 2.6, long: 1.3, cut: 0.6, soft: 0.022, seed: 33 }, { kind: 'fade', col: '#a69d8c', a: 0.26, seed: 8 }, { kind: 'dust', col: '#a2947c', a: 0.2, seed: 2 }, { kind: 'panels', m: 1, cols: ['#7b7467', '#696c69'], n: 6, seed: 12, a: 0.6 }],
  },
  cj3: {
    about: 'Bare metal, waxed by its crew. Nothing to hide.', swatch: ['#b4b7b8', '#4b5142', '#84392f'], base: '#a5a8aa', under: '#9ea2a4', surround: '#2c2f2c', line: 'rgba(30,33,38,0.62)', light: 'rgba(255,255,255,0.12)', dark: 'rgba(20,24,30,0.07)', darker: 'rgba(20,24,30,0.10)', rough: 0.54, metal: 1.55, shine: 1.1, other: [0.58, 0.06], brush: 1, dirt: { oil: 0.22 },
    marks: inks('30,33,40', '36,40,46', 0.86), touch: '122,44,36',
    layers: [{ kind: 'sheets', m: 0.8, a: 0.66, seed: 6, on: 'top bottom fin' }, { kind: 'nose', m: 1, col: '#7d352c', to: 0.42, on: 'top bottom' }, { kind: 'tips', m: 1, col: '#7d352c', w: 0.3, on: 'top bottom' }, { kind: 'glare', m: 1, col: '#454b3d' }],
  },
  tb12: {
    about: 'High-altitude blue all over, chalky where the sun has been.', swatch: ['#456480', '#6385a3', '#c9cdc8'], base: '#456480', under: '#506f8b', surround: '#1c232b', ...deep, light: 'rgba(255,255,255,0.07)', rough: 1.25, metal: 0.3, shine: 0.85, other: [0.82, 0.1],
    marks: inks('214,218,214', '206,212,212', 0.8), touch: '190,150,74',
    layers: [{ kind: 'fade', m: 1, col: '#81a3c0', a: 0.42, seed: 14, on: 'top fin' }, { kind: 'patches', col: '#2f4f6f', big: 2.2, long: 1.6, cut: 0.56, soft: 0.09, seed: 3, a: 0.6, on: 'top fin bottom' }, { kind: 'panels', cols: ['#4c7293', '#345676'], n: 7, seed: 9, a: 0.7 }, { kind: 'lead', m: 0.8, col: '#8a959b', w: 0.07 }],
  },
  aj8: {
    about: 'Olive drab, brushed on, with the woods painted over it.', swatch: ['#73755a', '#4f5744', '#9d9b80'], base: '#73755a', under: '#7b7e6c', surround: '#24261f', ...soft, rough: 1.8, metal: 0.18, shine: 0.55, other: [0.48, 0.1], brush: 1, dirt: { oil: 0.24 },
    marks: inks('200,198,176', '42,44,36', 0.7), touch: '188,184,160',
    layers: [{ kind: 'patches', col: '#4b5340', big: 2.7, long: 1.1, cut: 0.47, soft: 0.02, seed: 17, on: 'top fin' }, { kind: 'fade', col: '#97937a', a: 0.4, seed: 19 }, { kind: 'dust', col: '#8f8468', a: 0.26, seed: 6, on: 'top fin bottom' }, { kind: 'panels', m: 0.9, cols: ['#656a53', '#828368', '#5f6551'], n: 9, seed: 2, a: 0.75, on: 'top fin bottom' }],
  },
  vg31: {
    about: 'High white over pearl gray. Made to be seen from below, too late.', swatch: ['#a9afb2', '#c0c3c1', '#3a3e43'], base: '#a9afb2', under: '#b9bcba', surround: '#2a2d31', line: 'rgba(38,42,48,0.6)', ...{ light: 'rgba(255,255,255,0.09)', dark: 'rgba(30,38,46,0.09)', darker: 'rgba(24,27,32,0.62)' }, rough: 0.95, metal: 0.3, shine: 1, other: [0.7, 0.08],
    marks: inks('44,50,58', '60,66,72', 0.8), touch: ['band', '52,58,68'],      // (its sash ran through the number)
   
    layers: [{ kind: 'fade', col: '#c3c5bf', a: 0.4, seed: 5 }, { kind: 'patches', m: 0.8, col: '#969da2', big: 2.6, long: 2, cut: 0.58, soft: 0.1, seed: 8, a: 0.55 }, { kind: 'belly', col: '#bcbfbd', at: 0.86, gap: 2.2, aft: false }, { kind: 'panels', m: 0.7, cols: ['#b6babb', '#9aa1a6'], n: 9, seed: 3, a: 0.7, on: 'top fin bottom' }, { kind: 'glare', m: 1, col: '#33373b' }, { kind: 'lead', col: '#8a9094', w: 0.13 }],
  },
  fs17: {
    about: 'Three blues in hard shards: the school that plays the enemy.', swatch: ['#869ca9', '#48687f', '#2e4457'], base: '#869ca9', under: '#a6b2b7', surround: '#20272e', ...soft, rough: 1.4, metal: 0.26, shine: 0.8, other: [0.42, 0.12],
    marks: inks('28,36,46', '44,54,64', 0.82), touch: '150,60,42',
    layers: [{ kind: 'pattern', kindOf: 'splinter', b: '#48687f', d: '#2e4457', a: '#869ca9', seed: 7 }, { kind: 'fade', col: '#aab4b6', a: 0.16, seed: 11 }, { kind: 'panels', m: 1, cols: ['#7b909c', '#6b8291'], n: 5, seed: 8, a: 0.6 }],
  },
  bw52: {
    about: 'Dark slate, its edges sealed in darker tape.', swatch: ['#596570', '#3a4148', '#6d7b85'], base: '#596570', under: '#525d66', surround: '#17191c', ...deep, rough: 1.36, metal: 0.22, shine: 0.8, other: [0.4, 0.12], dirt: { salt: 0.1, oil: 0.12 },      // (round 19: under the hangar's lamps its wide wing was one tone; less matt, two slates, satin panels)
    marks: inks('152,162,170', '134,144,152', 0.72), touch: '48,53,59',
    layers: [{ kind: 'patches', col: '#68757e', big: 3.2, long: 1.9, cut: 0.52, soft: 0.13, seed: 61, a: 0.6 }, { kind: 'fade', col: '#7d8281', a: 0.4, seed: 12 }, { kind: 'panels', m: 1, cols: ['#64717c', '#4a545d', '#6e7675'], n: 17, seed: 7, a: 0.8, on: 'top bottom' }, { kind: 'edges', m: 0.45, col: '#394046', w: 0.46, on: 'top bottom' }, { kind: 'dust', col: '#7f8588', a: 0.14, seed: 4 }],
  },
  vt70: {
    about: 'Primer and bare laminate: it flew before it was painted.', swatch: ['#7c816a', '#44494b', '#a08c68'], base: '#7c816a', under: '#767b67', surround: '#26282a', ...soft, rough: 1.55, metal: 0.2, shine: 0.66, other: [0.32, 0.1], brush: 0.8,
    marks: inks('30,32,32', '30,32,32', 0.8), touch: false,
    layers: [{ kind: 'panels', cols: ['#888c74', '#6b705e', '#656d6c'], n: 24, seed: 31, a: 0.85, big: 1.7, bold: true, on: 'top bottom fin' }, { kind: 'panels', m: 1, cols: ['#4a4f51', '#97896f', '#7e8587'], n: 8, seed: 14, a: 1, big: 1.3, bold: true, on: 'top bottom fin' }, { kind: 'fade', col: '#9a9a80', a: 0.24, seed: 3 }, { kind: 'edges', m: 0.45, col: '#3b3f41', w: 0.3, on: 'top bottom fin' }, { kind: 'nose', m: 0.7, col: '#a3967c', to: 1.15, on: 'top bottom' }, { kind: 'canards', col: '#44494b', on: 'top bottom' }, { kind: 'tips', col: '#b9652c', w: 0.34, on: 'top bottom' }, { kind: 'glare' }],
  },
  lb09: {
    about: 'School white and red, with every handle written on.', swatch: ['#c4c1b6', '#9b3d2c', '#3c4650'], base: '#c4c1b6', under: '#bdbbb2', surround: '#2a2d30', line: 'rgba(52,52,50,0.55)', light: 'rgba(255,255,255,0.08)', dark: 'rgba(40,38,30,0.07)', darker: 'rgba(30,32,36,0.5)', rough: 1.05, metal: 0.18, shine: 0.95, other: [0.27, 0.05],
    marks: inks('44,50,58', '44,50,58', 0.86), touch: '150,56,40',
    layers: [{ kind: 'fade', col: '#aca793', a: 0.34, seed: 6, on: 'top fin bottom' }, { kind: 'tips', m: 1, col: '#9b3d2c', w: 0.62, on: 'top bottom fin' }, { kind: 'lead', m: 0.7, col: '#3c4650', w: 0.16, on: 'top fin bottom' }, { kind: 'hoop', m: 1, col: '#9b3d2c', z: 1.62, w: 0.3, on: 'top bottom' }, { kind: 'walkway', col: '#9b3d2c', on: 'top' }, { kind: 'panels', cols: ['#b4b1a6', '#cfccc2'], n: 7, seed: 4, a: 0.6, on: 'top bottom fin' }, { kind: 'glare' }],
  },
  nf12: {
    about: 'Lamp black gone brown with weather, pale beneath.', swatch: ['#524f4b', '#70675d', '#8d938f'], base: '#524f4b', under: '#8d938f', surround: '#161514', ...deep, rough: 1.75, metal: 0.16, shine: 0.7, other: [0.42, 0.14], brush: 0.7, dirt: { oil: 0.26 },
    marks: inks('186,84,64', '48,50,50', 0.86), touch: '150,146,134',
    layers: [{ kind: 'fade', col: '#6e6458', a: 0.62, seed: 7 }, { kind: 'patches', col: '#424247', big: 1.9, long: 1.5, cut: 0.55, soft: 0.1, seed: 15, a: 0.75 }, { kind: 'belly', m: 0.5, col: '#8d938f', at: 0.8 }, { kind: 'panels', m: 1, cols: ['#484849', '#5e5951', '#515354'], n: 11, seed: 10, a: 0.8 }, { kind: 'dust', col: '#7a7063', a: 0.16, seed: 9 }],
  },
  cd33: {
    about: 'Lark gray, light as the day allows; darker feathers in front.', swatch: ['#999892', '#55595e', '#aeada8'], base: '#999892', under: '#acaba5', surround: '#272b30', ...soft, rough: 1.4, metal: 0.28, shine: 0.82, other: [0.42, 0.1],
    marks: inks('54,58,64', '70,74,78', 0.75), touch: '44,82,92',
    layers: [{ kind: 'patches', col: '#7d7c77', big: 3, long: 1.8, cut: 0.52, soft: 0.07, seed: 67, a: 0.8 }, { kind: 'fade', col: '#b0b3b0', a: 0.3, seed: 2 }, { kind: 'canards', m: 1, col: '#55595e', on: 'top bottom' }, { kind: 'tips', m: 1, col: '#55595e', w: 0.42, on: 'top fin bottom' }, { kind: 'lead', m: 0.8, col: '#646668', w: 0.15 }, { kind: 'belly', col: '#acaba5', at: 0.9 }, { kind: 'panels', m: 0.9, cols: ['#a5a49d', '#8b8b86'], n: 6, seed: 6, a: 0.7 }],
  },
  gw34: {
    about: 'Sea gray with half a deployment of salt on it.', swatch: ['#657a85', '#9eacb0', '#d0d1c8'], base: '#657a85', under: '#8b979b', surround: '#23282c', ...soft, rough: 1.6, metal: 0.24, shine: 0.7, other: [0.44, 0.12], dirt: { salt: 0.3 },
    marks: inks('40,48,54', '50,58,64', 0.72), touch: '134,72,46',
    layers: [{ kind: 'patches', col: '#81959f', big: 2.4, long: 1.7, cut: 0.5, soft: 0.11, seed: 34, a: 0.65, on: 'top fin' }, { kind: 'belly', col: '#8b979b', at: 0.84 }, { kind: 'panels', m: 0.9, cols: ['#5f6e74', '#8a999e', '#677b87', '#959f9e'], n: 17, seed: 22, a: 0.9, on: 'top fin bottom' }, { kind: 'fade', col: '#a3a8a2', a: 0.3, seed: 17 }, { kind: 'dust', col: '#c9cbc2', a: 0.34, seed: 5, on: 'top fin bottom' }],
  },
  bx27: {
    about: 'Two blue grays in broad soft clouds.', swatch: ['#8898a6', '#566a7c', '#a3b0b9'], base: '#8898a6', under: '#a0acb4', surround: '#21272e', ...soft, rough: 1.4, metal: 0.27, shine: 0.82, other: [0.44, 0.12],
    marks: inks('40,50,62', '58,70,82', 0.78), touch: '64,75,89',
    layers: [{ kind: 'patches', m: 0.55, col: '#50657a', big: 3.3, long: 1.35, cut: 0.5, soft: 0.05, seed: 15 }, { kind: 'fade', col: '#a9b2b8', a: 0.26, seed: 21 }, { kind: 'belly', col: '#a0acb4', at: 0.9 }, { kind: 'panels', m: 1, cols: ['#7b8c9a', '#667a8b'], n: 6, seed: 16, a: 0.6 }],
  },
  pa60: {
    about: 'Nettle green and rain gray, low and soft.', swatch: ['#5b6858', '#707a7e', '#3f4840'], base: '#5b6858', under: '#6d7674', surround: '#1d201d', ...soft, rough: 1.7, metal: 0.18, shine: 0.58, other: [0.44, 0.1], brush: 0.8, dirt: { oil: 0.28 },
    marks: inks('154,160,146', '40,46,42', 0.66), touch: '150,124,66',
    layers: [{ kind: 'patches', col: '#758083', big: 2.8, long: 1.5, cut: 0.5, soft: 0.05, seed: 34 }, { kind: 'patches', col: '#3f4840', big: 2.3, long: 1.3, cut: 0.6, soft: 0.05, seed: 18, a: 0.9 }, { kind: 'fade', col: '#7f8370', a: 0.28, seed: 23 }, { kind: 'dust', col: '#7c745e', a: 0.2, seed: 8, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#667363', '#525e51'], n: 7, seed: 13, a: 0.7 }],
  },
  sj50: {
    about: 'Polished alloy, blackened along the back and wherever it cuts the air.', swatch: ['#a9adb0', '#41464c', '#7d8389'], base: '#a0a4a7', under: '#989da1', surround: '#1c1f22', line: 'rgba(30,33,38,0.6)', light: 'rgba(255,255,255,0.10)', dark: 'rgba(20,24,30,0.06)', darker: 'rgba(20,23,28,0.74)', ink: 1, rough: 0.6, metal: 1.5, shine: 0.94, other: [0.46, 0.1], brush: 0.9,
    marks: inks('36,40,48', '36,40,48', 0.84), touch: false,
    layers: [{ kind: 'sheets', m: 0.6, a: 0.5, seed: 11, on: 'top bottom fin' }, { kind: 'back', m: 1, col: '#3b4046', w: 0.42, soft: 0.13 }, { kind: 'lead', m: 1, col: '#3b4046', w: 0.3, on: 'top bottom fin' }, { kind: 'tips', m: 1, col: '#3b4046', w: 0.26, on: 'fin' }],
  },
  sv21: {
    about: 'Charcoal tiles, sooted by its own breath.', swatch: ['#464a4f', '#2e3135', '#5c6064'], base: '#464a4f', under: '#43464b', surround: '#141517', ...deep, ink: 1, rough: 1.36, metal: 0.2, shine: 0.76, other: [0.4, 0.12], dirt: { oil: 0.16 },
    marks: inks('136,142,148', '122,128,134', 0.7), touch: false,
    layers: [{ kind: 'fade', col: '#6a6864', a: 0.3, seed: 16 }, { kind: 'panels', m: 1, cols: ['#50555a', '#393d41', '#5c5a56'], n: 18, seed: 26, a: 0.85, on: 'top bottom' }, { kind: 'edges', m: 0.45, col: '#292c2f', w: 0.34, on: 'top bottom' }, { kind: 'patches', col: '#2a2a2f', big: 1.6, long: 2.6, cut: 0.6, soft: 0.1, seed: 44, a: 0.7, on: 'top' }],
  },
  qm88: {
    about: 'Sand and burnt earth over a pale sky.', swatch: ['#a8967a', '#6f5a48', '#9fb0b8'], base: '#a8967a', under: '#9fb0b8', surround: '#2a2620', ...soft, rough: 1.7, metal: 0.18, shine: 0.6, other: [0.46, 0.1], dirt: { salt: 0.18 },
    marks: inks('48,38,30', '56,68,76', 0.8), touch: '86,69,54',
    layers: [{ kind: 'patches', col: '#664f3d', big: 3.2, long: 1.25, cut: 0.51, soft: 0.02, seed: 15 }, { kind: 'fade', col: '#c5b698', a: 0.32, seed: 25 }, { kind: 'dust', col: '#cbbb98', a: 0.26, seed: 12 }, { kind: 'belly', m: 0.5, col: '#9fb0b8', at: 0.86, gap: 2, aft: false }, { kind: 'panels', m: 1, cols: ['#a08a68', '#8b7256'], n: 8, seed: 19, a: 0.65 }],
  },
  hd90: {
    about: 'Near black, burned to violet where it meets the air.', swatch: ['#35363d', '#574a63', '#7c6350'], base: '#3f4048', under: '#393a42', surround: '#111215', ...deep, ink: 1, rough: 0.95, metal: 1.05, shine: 1.05, other: [0.6, 0.35], brush: 0.7,
    marks: inks('128,120,128', '120,114,122', 0.7), touch: false,
    layers: [{ kind: 'panels', m: 0.9, cols: ['#4a4c54', '#34353d', '#504954'], n: 14, seed: 37, a: 0.8, on: 'top bottom' }, { kind: 'burn', on: 'top bottom fin', bands: [[0, 0.2, '128,104,76', 0.55], [0.18, 0.32, '104,74,80', 0.42], [0.46, 0.5, '70,61,94', 0.40], [0.9, 0.7, '52,58,84', 0.30]] }, { kind: 'fade', col: '#5a5356', a: 0.22, seed: 29 }],
  },
};

// The first jet's grey is the painter's own: nothing to lay over it.
const FIRST = { about: 'The gray it left the factory in.' };
const made = new Map();
// (round 42: the third lot bring their coat in their own file, `coat` in src/aircraft/fit-<id>.js, so that nobody has to touch this table. As a row above, but in plain words where the rows call a
// helper: `tone: 'soft'` or 'deep' in place of ...soft, ...deep, and `inks: [top, bottom, a]` in place of marks: inks(...))
const fitted = jet => { const c = Object.hasOwn(FITS, jet) ? FITS[jet].coat : null; return c ? { ...(c.tone === 'deep' ? deep : soft), ...c, marks: c.marks ?? inks(...(c.inks ?? ['60,66,72', '60,66,72'])) } : undefined; };
// The coat of one aircraft as a whole scheme, made once. `factory` is what stands in paint.js under `grey`. `code` tells the jet that this is another
// coat than the one the aircraft before it wore under the same id.
export function coatFor(jet, factory) {
  let c = made.get(jet);
  if (!c) { const own = COATS[jet] ?? fitted(jet); c = own ? { ...factory, ...own, plain: false, code: 'coat-' + jet, coat: jet } : { ...factory, ...FIRST, plain: true }; made.set(jet, c); }
  return c;
}

const path = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
const CELL = 0.08, flip = l => l.map(p => [-p[0], p[1]]);
const glassAt = P => { let z = Infinity, l = P.glass; if (l) for (let i = 1; i < l.length; i += 2) if (l[i] < z) z = l[i]; return Number.isFinite(z) ? z : P.NOSE_Z + (P.TAIL_Z - P.NOSE_Z) * 0.17; };

// What the weather does to a scheme that says nothing of it: a rival's, won (src/rival-paints.js). Its layers, or null for one that wants none.
export const weatherOf = s => s.layers ?? (/^rival-/.test(s.id ?? '') && s.base ? [{ kind: 'fade', col: mix(s.base, '#b8b4a8', 0.4), a: 0.26, seed: 51 }, { kind: 'dust', col: mix(s.base, '#b8b4a8', 0.55), a: 0.14, seed: 52 }] : null);
// How much of a `patches` layer lies at u metres across and v metres along: 0 to 1.
export function cloudAt(L, u, v) {
  const kx = 1 / L.big, kz = 1 / (L.big * (L.long ?? 1)), q = L.seed ?? 1, wu = field(u * 0.55 + 61, v * 0.5 + 17, q + 5) - 0.5, wv = field(u * 0.5 + 23, v * 0.55 + 88, q + 6) - 0.5;
  const n = field((u + wu * 1.5) * kx + 40, (v + wv * 1.5) * kz + 40, q) * 0.86 + field(u * kx * 2.7 + 9, v * kz * 2.7 + 9, q + 1) * 0.14;
  return step(L.cut - L.soft, L.cut + L.soft, n + (field(u * 5.5 + 5, v * 5.5 + 5, q + 2) - 0.5) * 0.018);
}
// Lays a coat's layers on one region of the colour sheet, one a turn (the painter may stop between them for this frame).
export function* coatLayers(g, where, scheme, P) {
  const layers = weatherOf(scheme); if (!layers) return;
  const S = sizes(P), fin = where === 'fin', W = P.WING, F = S.fin ?? { z0: 4, z1: 9, top: 2.7, lean: 0.8 }, half = z => { const w = P.fus(z)?.w; return Number.isFinite(w) ? Math.max(0.05, w) : 0.05; };
  // (the wing and tailplane outlines, both sides; on the fin its own)
  const forms = fin ? (P.TAIL ? [{ full: P.tailFull ?? P.TAIL, lead: [P.TAIL[0], P.TAIL[1]] }] : []) : [[P.wingFull ?? W, [W[0], W[1]]], ...(P.STAB ? [[P.STAB, [P.STAB[0], P.STAB[1]]]] : [])].flatMap(([full, lead]) => [{ full, lead }, { full: flip(full), lead: flip(lead) }]);
  const body = () => { const l = []; for (let i = 0; i <= 60; i++) { const z = S.nose + (S.tail - S.nose) * i / 60; l.push([half(z), z]); } return [...l, ...flip(l).reverse()]; };
  // how far out there is any skin, by z: no soft layer is worked out where nobody sees it (with room to spare for pods and tanks)
  const far = new Float32Array(48).fill(fin ? 99 : 0), row = z => Math.max(0, Math.min(47, Math.round((z + 11.5) * 2)));
  if (!fin) { const put = (x, z) => { const i = row(z); for (let d = -1; d < 2; d++) if (i + d >= 0 && i + d < 48) far[i + d] = Math.max(far[i + d], Math.abs(x) + 0.75); };
    for (let z = S.nose; z < S.tail; z += 0.25) put(half(z), z);
    for (const l of [P.wingFull ?? W, P.STAB, ...(P.zones ?? []).map(q => q.pts), ...(P.more ?? []).map(q => q.pts)]) if (l) l.forEach((a, i) => { const b = l[(i + 1) % l.length]; for (let t = 0; t <= 1; t += 0.05) put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); }); }
  const mist = (size, col, fn) => spray(g, where, size, col, fin ? fn : (x, y) => (Math.abs(x) > far[row(y)] ? 0 : fn(x, y)));
  // the aircraft's whole outline seen from above, as lines: what of the wings and tailplanes stands clear of the body, and of the body clear of them
  const inPoly = (l, x, y) => { let hit = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) hit = !hit; } return hit; };
  let rims = null;
  const rim = () => {
    if (rims) return rims; rims = [];
    if (fin) { if (P.TAIL) rims.push(P.TAIL); return rims; }
    const wings = [P.wingFull ?? W, ...(P.STAB ? [P.STAB] : [])], put = (pts, close, hidden) => { let run = []; const n = pts.length; for (let i = 0; i < n - (close ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12)); for (let k = 0; k < m; k++) { const q = [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]; if (hidden(q)) { if (run.length > 2) rims.push(run, flip(run)); run = []; } else run.push(q); } } if (run.length > 2) rims.push(run, flip(run)); };
    const inBody = q => q[1] > S.nose && q[1] < S.tail && Math.abs(q[0]) < half(q[1]) - 0.02;
    wings.forEach((l, i) => put(l, true, q => inBody(q) || wings.some((o, j) => j !== i && inPoly(o, q[0], q[1]))));
    const side = []; for (let i = 0; i <= 90; i++) { const z = S.nose + (S.tail - S.nose) * i / 90; side.push([half(z), z]); }
    put(side, false, q => wings.some(o => inPoly(o, q[0], q[1])));
    return rims;
  };
  const round = (wide, col) => { g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = col; g.lineWidth = wide * 2; for (const l of rim()) { path(g, l, fin); g.stroke(); } };
  // a line drawn inside an outline: along its leading edge, or all round it
  const within = (full, pts, wide, col, close) => { g.save(); path(g, full); g.clip(); path(g, pts, close); g.lineJoin = 'miter'; g.strokeStyle = col; g.lineWidth = wide * 2; g.stroke(); g.restore(); };
  const twice = layers.flatMap(L => { if (!L.m) return [L]; const k = 0.4 * L.m; return [L, /^(patches|fade|dust|back|belly|panels|sheets)$/.test(L.kind) ? { ...L, a: (L.a ?? 1) * k, col: '#000000', cols: ['#000000'], out: true, bold: true } : { ...L, col: `rgba(0,0,0,${k.toFixed(3)})`, out: true }]; });
  for (const L of twice) {
    if (!(L.on ?? 'top fin').includes(where)) continue;
    if (where !== 'top' && (L.kind === 'belly' || L.kind === 'glare')) continue;          // (before the pen turns into an eraser: left behind so, it cut the Pennant's numbers and checks out of its fin)
    const a = L.a ?? 1, q = L.seed ?? 1;
    g.globalCompositeOperation = L.out ? 'destination-out' : 'source-over';
    if (L.kind === 'patches') {
      mist(CELL, L.col, (x, y) => a * (fin ? cloudAt(L, y, x) : cloudAt(L, x, y)));
    } else if (L.kind === 'fade') {
      // (what faces up bleaches most: broad drifts, finer ones in them, and chalky threads along the air)
      const m = where === 'bottom' ? 0.5 : 1;
      mist(0.12, L.col, (x, y) => { const u = fin ? y : x, v = fin ? x : y; return a * m * Math.min(1, step(0.28, 0.8, field(u * 0.55 + 12, v * 0.4 + 12, q)) * 0.7 + step(0.4, 0.95, field(u * 1.9 + 3, v * 0.9 + 3, q + 1)) * 0.5 + (field(u * 7 + 3, v * 0.7 + 3, q + 2) - 0.5) * 0.35); });
    } else if (L.kind === 'dust') {
      mist(0.05, L.col, (x, y) => { const u = fin ? y : x, v = fin ? x : y, t = field(u * 9 + 7, v * 0.55 + 7, q), s = field(u * 21 + 7, v * 1.1 + 7, q + 1); return a * step(0.35, 0.9, field(u * 0.8 + 31, v * 0.5 + 31, q + 2)) * (step(0.45, 1, t) * 0.75 + step(0.62, 1, s) * 0.6); });
    } else if (L.kind === 'back') {
      const e = L.soft ?? 0.1;
      if (fin) mist(CELL, L.col, (z, h) => a * step(L.fin ? L.fin - e : 2, L.fin ? L.fin + e : 3, h / F.top));
      else mist(0.05, L.col, (x, z) => { const w = half(z); return a * step(L.w + e, L.w - e, (Math.abs(x) + (field(x * 1.2 + 9, z * 0.8 + 9, q) - 0.5) * 0.05) / w); });
    } else if (L.kind === 'belly') {
      // (ahead of the wing's root and behind it only: where the wing grows out of the body there is no flank)
      const z0 = S.root - (L.gap ?? 0.15), z1 = Math.max(S.back, W[3][1]) + 0.3, e = L.soft ?? 0.045;
      mist(0.05, L.col, (x, z) => { const w = half(z), r = Math.abs(x) / w; if (r > 1.25) return 0; const clear = z < z0 ? step(0, 0.9, z0 - z) : z > z1 && L.aft !== false ? step(0, 0.7, z - z1) : 0;
        return a * clear * step(L.at - e, L.at + e, r + (field(z * 0.8 + 9, 3.3 + (x > 0 ? 9 : 0), q + 3) - 0.5) * 0.09); });
    } else if (L.kind === 'lead' || L.kind === 'edges') {
      if (L.kind === 'edges') round(L.w, L.col); else for (const f of forms) within(f.full, f.lead, L.w, L.col);
    } else if (L.kind === 'tips') {
      g.fillStyle = L.col;
      if (fin) { if (P.TAIL) { g.save(); path(g, P.tailFull ?? P.TAIL); g.clip(); g.fillRect(3, F.top - L.w, 6.6, L.w + 1); g.restore(); } }
      else for (const s of [1, -1]) g.fillRect(s > 0 ? S.span - L.w : -S.span - 1, -11, L.w + 1, 22);
    } else if (L.kind === 'nose') { g.fillStyle = L.col; g.fillRect(-2, S.nose - 0.5, 4, 0.5 + L.to); }
    else if (L.kind === 'glare') {
      const z1 = glassAt(P) + 0.25, z0 = Math.max(S.nose + 0.75, z1 - 2.6), w0 = Math.min(0.2, half(z0) * 0.5), w1 = Math.min(0.42, half(z1) * 0.55);
      g.fillStyle = L.col ?? '#2b2e30'; g.globalAlpha = 0.94; path(g, [[-w0 * 0.55, z0], [w0 * 0.55, z0], [w0, z0 + 0.16], [w1, z1], [-w1, z1], [-w0, z0 + 0.16]]); g.fill(); g.globalAlpha = 1;
    } else if (L.kind === 'canards') { if (P.STAB && P.STAB[0][1] < 0) for (const l of [P.STAB, flip(P.STAB)]) { g.fillStyle = L.col; path(g, l); g.fill(); } }
    else if (L.kind === 'hoop') { g.fillStyle = L.col; const z = S.nose + L.z; g.save(); path(g, body()); g.clip(); g.fillRect(-3, z, 6, L.w); g.restore(); }
    else if (L.kind === 'walkway') {
      // where one may walk on a wing: a line round it, and a bar across its end
      for (const s of [1, -1]) { const x0 = W[0][0] * 1.02, x1 = x0 + (S.span - x0) * 0.42, at = (x, t) => { const f = (x - W[0][0]) / (W[1][0] - W[0][0]), z0 = W[0][1] + (W[1][1] - W[0][1]) * f, z1 = W[4][1] + (W[2][1] - W[4][1]) * f; return [s * x, z0 + (z1 - z0) * t]; };
        g.strokeStyle = L.col; g.lineWidth = 0.034; path(g, [at(x0, 0.3), at(x1, 0.3), at(x1, 0.66), at(x0, 0.66)], false); g.globalAlpha = 0.8; g.stroke(); g.globalAlpha = 1; }
    } else if (L.kind === 'panels') {
      // sheets changed or painted again since: squared to the seams, no two of a size, their edges soft from the masking paper
      let k = 0; const R = () => cell(++k, 17 + (fin ? 5 : where === 'bottom' ? 9 : 0), q * 7 + 3), n = fin ? Math.ceil(L.n / 4) : L.n;
      for (let i = 0; i < n; i++) {
        const pick = L.cols[Math.floor(R() * L.cols.length)], col = where === 'bottom' && !L.bold ? mix(scheme.under ?? scheme.base, pick, 0.3) : pick, k1 = L.big ?? 1, w = (0.28 + R() * 0.75) * (fin ? 0.8 : k1), h = (0.35 + R() * 1.1) * k1;
        let x, z; if (fin) { x = F.z0 + 0.5 + R() * (F.z1 - F.z0 - 0.9); z = F.top * (0.08 + R() * 0.72); }
        else { z = S.nose + 1.6 + (i + R()) / n * (S.tail - S.nose - 2.6); const onWing = z > S.root + 0.4 && z < S.back + 0.6 && R() < 0.62; x = (R() < 0.5 ? -1 : 1) * (onWing ? S.root < z ? half(z) + R() * (S.span - half(z)) * 0.8 : 0 : R() * half(z) * 0.55); }
        const lean = !fin && Math.abs(x) > half(z) ? S.sweep * 0.55 * Math.sign(x) : 0;
        g.globalAlpha = a * (0.55 + 0.45 * R()); g.fillStyle = col;
        path(g, fin ? [[x, z], [x + h, z], [x + h + w * F.lean * 0.6, z + w * 0.7], [x + w * F.lean * 0.6, z + w * 0.7]] : [[x, z], [x + w, z + w * lean], [x + w, z + w * lean + h], [x, z + h]]); g.fill();
        g.strokeStyle = col; g.globalAlpha *= 0.4; g.lineWidth = 0.05; g.stroke();
      }
      g.globalAlpha = 1;
    } else if (L.kind === 'sheets') {
      // bare metal: no two sheets off the same roll, their grain one way or the other, some a little yellow with age
      let k = 0; const R = () => cell(++k, 29 + (fin ? 5 : where === 'bottom' ? 9 : 0), q * 11 + 1), x0 = fin ? 3.2 : -7.3, y0 = fin ? -0.2 : S.nose - 0.3, wide = fin ? 6.4 : 14.6, tall = fin ? 3.6 : S.tail - S.nose + 1.2, ny = fin ? 4 : Math.round(tall / 1.05);
      for (let j = 0, y = y0; j < ny; j++) { const h = tall / ny * (fin ? 1 : 0.7 + 0.6 * R()); for (let x = x0 + (j % 2) * -0.5; x < x0 + wide;) { const w = (fin ? 0.9 : 0.55) + R() * 1.1, t = R(); if (L.out) { if (t < 0.34) { g.fillStyle = `rgba(0,0,0,${Math.min(0.4, a * (1.6 - 2.4 * t)).toFixed(3)})`; g.fillRect(x, y, w, h); } x += w; continue; }
        g.fillStyle = t < 0.42 ? `rgba(66,72,82,${(a * 0.52 * (0.5 - t)).toFixed(3)})` : t > 0.88 ? `rgba(148,130,100,${(a * 0.2).toFixed(3)})` : `rgba(250,252,255,${(a * 0.42 * (t - 0.4)).toFixed(3)})`; g.fillRect(x, y, w, h); x += w; } y += h; }
      if (!L.out) mist(0.06, '#5c626a', (x, y) => { const u = fin ? y : x, v = fin ? x : y; return a * 0.13 * step(0.5, 0.95, field(u * 14 + 3, v * 0.8 + 3, q + 8)); });
    } else if (L.kind === 'burn') {
      // (many thin coats, each a little wider: a soft ramp without a gradient that fits no wing)
      for (const [d, w, rgb, k] of [...L.bands].reverse()) for (let i = 0; i < 5; i++) round((d + w * (0.3 + 0.7 * (i + 1) / 5)) * (fin ? 0.45 : 1), `rgba(${rgb},${(k / 5).toFixed(3)})`);
    } else if (L.kind === 'pattern') drawPattern(g, where, { pattern: { kind: L.kindOf, a: L.a, b: L.b, d: L.d, seed: q } }, P);
    g.globalCompositeOperation = 'source-over';
    yield;
  }
}
// ---- friends of a kind wear the same coat (the shapes they are drawn from carry a colour a corner, no sheet)
// Light as the shapes want it (not a screen's numbers), a little darker than the tin, as wear leaves it; bare metal darker still: it shows the sky.
const lin = (c, k) => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2 * k), OLD = [0.205, 0.24, 0.29], friends = new Map();
// { at(x, y, z, up, out), gain }: the coat's colour at a corner of the skin (up: 0 looks down, 1 up; what stands well above the middle, fins, is painted as the top is), and what the old paint was over this one, so that an
// enemy ace's own colour (src/duels.js, laid over the friendly paint) comes out as it did. Null: the first jet's grey, as the shapes have it.
export function friendCoat(jet) {
  if (friends.has(jet)) return friends.get(jet);
  const c = COATS[jet] ?? fitted(jet); let out = null;
  if (c) {
    const k = c.metal > 1.3 ? 0.56 : 0.86, main = c.layers.find(l => l.kind === 'patches' && !(l.a < 0.8)) ?? c.layers.find(l => l.kind === 'pattern'), back = c.layers.find(l => l.kind === 'back'), sun = c.layers.find(l => l.kind === 'fade');
    const top = lin(sun ? mix(c.base, sun.col, sun.a * 0.55) : c.base, k), low = lin(c.under ?? c.base, k), two = lin(main ? main.col ?? main.b : back ? back.col : c.base, k), q = main?.seed ?? 1, mean = top.map((v, i) => v * (main ? 0.6 : 1) + two[i] * (main ? 0.4 : 0));
    out = { gain: mean.map((v, i) => OLD[i] / v), at(x, y, z, up, o) { up = Math.max(up, Math.min(1, (y - 0.35) / 0.4)); const m = main ? step(0.4, 0.62, field(x / 3 + 40, z / 3.6 + y * 0.3 + 40, q)) : back ? step(0.75, 0.3, Math.abs(x)) : 0; for (let i = 0; i < 3; i++) o[i] = low[i] + (top[i] + (two[i] - top[i]) * m - low[i]) * up; return o; } };
  }
  friends.set(jet, out); return out;
}
