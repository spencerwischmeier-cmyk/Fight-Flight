// The six rivals' paint schemes (src/mission-rivals.js): won by beating the pilot who wore it, never sold. The fields are
// those of src/paint.js; `won` says how it is won, and there is no price. Plain data, imports nothing, so paint.js can take it in.
const all = ['top', 'bottom'];
// a band across both wings, its front edge at z at the body and swept back by `sweep` at 7.3 m out
const band = (z, wide, sweep = 5.6) => [[0, z], [7.3, z + sweep], [7.3, z + sweep + wide], [0, z + wide]];
const light = 'rgba(255,255,255,0.09)', dark = 'rgba(0,0,0,0.12)', darker = 'rgba(0,0,0,0.24)';
export const RIVAL_PAINTS = [
  { id: 'rival-magpie', number: '21', badge: 'kestrel', rough: 1.2, metal: 0.35, shine: 0.85, other: [0.42, 0.1], dirt: { oil: 0.16 },
    layers: [{ kind: 'fade', col: '#5c5f61', a: 0.32, seed: 71 }, { kind: 'panels', m: 1, cols: ['#2a2f36', '#20242a'], n: 9, seed: 72, a: 0.7 }, { kind: 'fade', m: 0.6, col: '#8d8f88', a: 0.5, seed: 73, on: 'bottom' }, { kind: 'dust', col: '#7d7c74', a: 0.2, seed: 74, on: 'top fin bottom' }, { kind: 'lead', m: 0.7, col: 'rgba(110,113,116,0.6)', w: 0.07, on: 'top bottom fin' }], edge: { col: '#cfd2cf', tips: true, tail: false }, name: 'Magpie', price: null, won: 'Beat Magpie to win it.', about: 'Black above, white below, and a flash of blue at the wing.',
    swatch: ['#1d2127', '#cfd2cf', '#24566f'], base: '#1d2127', under: '#cfd2cf', fin: '#1d2127', surround: '#101317', light: 'rgba(255,255,255,0.05)', dark: 'rgba(0,0,0,0.2)', darker: 'rgba(0,0,0,0.35)',
    marks: { top: 'rgba(233,235,234,0.85)', bottom: 'rgba(29,33,39,0.85)', stencil: 'rgba(233,235,234,0.5)' },
    shapes: [{ on: ['top'], col: '#cfd2cf', pts: [[3.3, -1.7], [6.2, 0.5], [6.2, 6.4], [3.3, 6.4]] }, { on: ['top'], col: '#24566f', pts: band(1.75, 0.55) }, { on: ['fin'], col: '#24566f', pts: [[5.9, 2.1], [9, 2.1], [9, 2.9], [6.6, 2.9]] }] },
  { id: 'rival-tollgate', number: '09', badge: 'anchor', rough: 1.5, metal: 0.3, other: [0.44, 0.1], dirt: { salt: 0.3, oil: 0.1 }, name: 'Tollgate', price: null, won: 'Beat Tollgate to win it.', about: 'Harbour green, rust and one yellow bar: nine years at sea.',
    swatch: ['#4b5a4c', '#7d8478', '#b58d35'], base: '#4b5a4c', under: '#7d8478', surround: '#2a332b', light, dark, darker,
    marks: { top: 'rgba(188,150,62,0.85)', bottom: 'rgba(42,51,43,0.8)', stencil: 'rgba(188,150,62,0.5)' },
    shapes: [{ on: all, col: '#b58d35', pts: band(-0.6, 0.42) }, { on: ['top'], col: '#54443a', pts: [[0, 4.4], [3.4, 6.2], [3.4, 10.8], [0, 10.8]] }, { on: ['fin'], col: '#b58d35', pts: [[4.9, 0.9], [9, 0.9], [9, 1.25], [5.2, 1.25]] }] },
  { id: 'rival-wren', number: '44', badge: 'peaks', rough: 1.4, metal: 0.4, pattern: { kind: 'waves', a: '#7a6148', b: '#b79f7d', c: '#5a4634', d: '#e0d2b4', seed: 9 }, name: 'Wren', price: null, won: 'Beat Wren to win it.', about: 'The brown and cream of a small bird, and of the rock she hides in.',
    swatch: ['#7a6148', '#b79f7d', '#e0d2b4'], base: '#7a6148', under: '#e0d2b4', surround: '#3f3226', light, dark, darker,
    marks: { top: 'rgba(240,228,200,0.8)', bottom: 'rgba(63,50,38,0.8)', stencil: 'rgba(240,228,200,0.5)' },
    shapes: [-7.4, -4.2, -1.0, 2.2, 5.4].map(z => ({ on: ['top'], col: '#b79f7d', pts: band(z, 1.1, 4.2) })).concat([{ on: ['fin'], col: '#b79f7d', pts: [[4.4, 0], [5.6, 0], [8.4, 2.75], [7.2, 2.75]] }]) },
  { id: 'rival-lamplighter', number: '60', badge: 'lantern', rough: 0.8, metal: 0.45, other: [0.6, 0.1], dirt: { oil: 0.14 }, name: 'Lamplighter', price: null, won: 'Beat Lamplighter to win it.', about: 'Ink blue, with lamp-yellow edges that catch the town below.',
    layers: [{ kind: 'fade', m: 0.8, col: '#56637a', a: 0.34, seed: 75, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#2b3a57', '#1c2a45'], n: 10, seed: 76, a: 0.6, on: 'top bottom' }, { kind: 'dust', col: '#6f7682', a: 0.16, seed: 77, on: 'top fin bottom' }, { kind: 'lead', m: 0.7, col: 'rgba(104,112,124,0.55)', w: 0.07, on: 'top bottom fin' }],
    swatch: ['#22304c', '#1a2438', '#d3a94a'], base: '#22304c', under: '#1a2438', surround: '#0b1120', shine: 0.7, light: 'rgba(255,255,255,0.05)', dark: 'rgba(0,0,0,0.2)', darker: 'rgba(0,0,0,0.36)',
    marks: { top: 'rgba(211,169,74,0.85)', stencil: 'rgba(211,169,74,0.5)' },
    shapes: [{ on: all, col: '#d3a94a', pts: [[5.9, 0.8], [7.3, 1.8], [7.3, 2.4], [5.9, 1.4]] }, { on: ['top'], col: '#d3a94a', pts: [[0, -8.4], [1.3, -7.4], [1.3, -6.9], [0, -7.9]] }, { on: ['fin'], col: '#d3a94a', pts: [[6.4, 2.35], [9, 2.35], [9, 2.75], [6.7, 2.75]] }] },
  { id: 'rival-daybreak', number: '01', badge: 'comet', rough: 0.95, metal: 0.3, other: [0.4, 0.1], dirt: { oil: 0.12 }, name: 'Daybreak', price: null, won: 'Beat Daybreak to win it.', about: 'Pale rose over white: gone, against a low sun.',
    layers: [{ kind: 'patches', col: '#c5b9b1', big: 3, long: 1.8, cut: 0.52, soft: 0.13, seed: 78, a: 0.6 }, { kind: 'fade', col: '#a59389', a: 0.3, seed: 79, on: 'top fin bottom' }, { kind: 'panels', m: 1, cols: ['#c4b1a6', '#ab988d'], n: 9, seed: 80, a: 0.55, on: 'top bottom' }, { kind: 'dust', col: '#8d7d74', a: 0.2, seed: 81, on: 'top fin bottom' }, { kind: 'lead', m: 0.8, col: 'rgba(132,124,120,0.55)', w: 0.08, on: 'top bottom fin' }],
    swatch: ['#b9a79c', '#c6bfb3', '#b9623d'], base: '#b9a79c', under: '#c6bfb3', surround: '#5d4c45', shine: 1, light: 'rgba(255,255,255,0.14)', dark: 'rgba(0,0,0,0.06)', darker: 'rgba(0,0,0,0.15)',
    marks: { top: 'rgba(110,60,44,0.85)', bottom: 'rgba(110,60,44,0.8)', stencil: 'rgba(110,60,44,0.5)' },
    shapes: [{ on: all, col: '#b9623d', pts: band(-3.4, 0.42, 7.4) }, { on: all, col: '#c79a7f', pts: band(-2.75, 0.3, 7.4) }, { on: ['fin'], col: '#b9623d', pts: [[5.4, 1.7], [9, 1.7], [9, 2.2], [5.9, 2.2]] }] },
  { id: 'rival-oldseven', number: '07', badge: 'none', rough: 1.3, metal: 0.35, other: [0.42, 0.12], dirt: { oil: 0.2 }, name: 'Old Seven', price: null, won: 'Beat Old Seven to win it.', about: 'Your own grey, burnt black at the edges, and the number painted out.',
    swatch: ['#6f757b', '#26282b', '#b3261e'], base: '#6f757b', under: '#5c6167', fin: '#26282b', surround: '#17191b', shine: 0.8, light: 'rgba(255,255,255,0.07)', dark: 'rgba(0,0,0,0.18)', darker: 'rgba(0,0,0,0.34)',
    marks: { top: 'rgba(24,25,27,0.85)', fin: 'rgba(179,38,30,0.9)', stencil: 'rgba(24,25,27,0.5)' },
    shapes: [{ on: ['top'], col: '#26282b', pts: [[4.4, 0.2], [7.3, 2.6], [7.3, 9], [4.4, 7.4]] }, { on: ['top'], col: '#26282b', pts: [[0, 5.6], [3.8, 7.4], [3.8, 10.8], [0, 10.8]] }, { on: all, col: '#b3261e', pts: [[4.1, -0.1], [4.4, 0.2], [4.4, 7.4], [4.1, 7.2]] }] },
];
export const rivalPaint = id => RIVAL_PAINTS.find(p => p.id === id) ?? null;
