// The paint you mix yourself: what a design is, how it is saved, and the scheme the painter gets from it. No page in here
// (paint-shop.js is the hangar's side). Three slots, 'own1' to 'own3', are ordinary schemes in paint.js; what is in a
// slot is kept for each aircraft. An aircraft whose slot was never touched wears the design last made in that slot.
import { PAINTS, paintById } from './paint.js';
import { coatFor } from './paint-coats.js';
import { PATTERNS, EDGES, BADGES, asPaint, mix, luma, rgba } from './paint-patterns.js';

// Colours as they come out of a tin: nothing louder than old signal paint. NEVER reorder: a design keeps the number.
export const TINS = [
  ['Chalk', '#dfded6'], ['Pale grey', '#b4babd'], ['Mid grey', '#868e94'], ['Slate', '#57626c'], ['Gunmetal', '#3a4047'], ['Soot', '#212428'],
  ['Haze blue', '#9db2c0'], ['Sea blue', '#5a7b92'], ['Deep sea', '#2f4c61'], ['Navy', '#1f2c45'], ['Teal', '#2f6563'], ['Pine', '#2f4233'],
  ['Sand', '#c6b08a'], ['Dust', '#a58a65'], ['Clay', '#875e45'], ['Dark earth', '#564434'], ['Sage', '#88937a'], ['Moss', '#546040'],
  ['Yellow', '#cf9d2c'], ['Orange', '#cc6d2b'], ['Red', '#9c2c25'], ['Wine', '#5c212b'], ['Violet', '#4b4062'], ['Old gold', '#a98a45'],
].map(([name, col]) => ({ name, col: asPaint(col) }));

// (`other` and `brush`: the second finish of a changed panel, and the grain from close by: paint-coats.js.)
// `rough` and `metal` multiply the sheets every scheme shares (jet.js), `shine` is how much of the sky comes back
export const FINISHES = [
  { id: 'matt', name: 'Matt', rough: 1.7, metal: 0.3, shine: 0.6, other: [0.46, 0.1] },
  { id: 'satin', name: 'Satin', rough: 1.05, metal: 0.6, shine: 1, other: [0.74, 0.1] },      // (round 19: it was half metal, and every colour looked like brushed tin)
  { id: 'gloss', name: 'Gloss', rough: 0.5, metal: 0.45, shine: 1.2, other: [0.5, 0.1] },
  { id: 'metal', name: 'Metal', rough: 0.54, metal: 1.82, shine: 1.25, other: [0.56, 0.06], brush: 1 },
];
// polished aluminium gives back most of what falls on it: as pale as this, or it reads as grey paint (round 13)
const BARE = '#c6c8c7', BARE_UNDER = '#bcbfc0';

export const PARTS = ['main', 'second', 'trim', 'pattern', 'finish', 'number', 'badge', 'edge'];
const MOST = { main: TINS.length, second: TINS.length, trim: TINS.length, pattern: PATTERNS.length, finish: FINISHES.length, number: 100, badge: BADGES.length, edge: EDGES.length };
const START = [
  { main: 3, second: 2, trim: 19, pattern: 1, finish: 1, number: 7, badge: 2, edge: 1 },
  { main: 12, second: 14, trim: 0, pattern: 4, finish: 0, number: 23, badge: 6, edge: 0 },
  { main: 1, second: 20, trim: 18, pattern: 6, finish: 3, number: 61, badge: 3, edge: 0 },
];
export const SLOTS = START.length;

// a design as a short string for the store, and back; anything missing or out of range is the slot's own start
export const encode = d => PARTS.map(k => d[k]).join('.');
export function decode(text, slot = 0) {
  const v = typeof text === 'string' ? text.split('.').map(Number) : [], s = START[slot] ?? START[0], d = {};
  PARTS.forEach((k, i) => { d[k] = Number.isInteger(v[i]) && v[i] >= 0 && v[i] < MOST[k] ? v[i] : s[k]; });
  return d;
}

const book = { last: [], jets: {} };
let store = null;
const isId = s => typeof s === 'string' && /^[\w-]{1,24}$/.test(s) && s !== '__proto__';
export function openBook(s) {
  store = s; book.last = []; book.jets = {};
  let d = null;
  try { d = JSON.parse(s?.get?.('paintshop', '') || 'null'); } catch (e) { d = null; }
  const list = l => Array.from({ length: SLOTS }, (_, i) => (typeof l?.[i] === 'string' ? encode(decode(l[i], i)) : null));
  book.last = list(Array.isArray(d?.last) ? d.last : null);
  if (d?.jets && typeof d.jets === 'object') for (const id of Object.keys(d.jets).slice(0, 40)) if (isId(id) && Array.isArray(d.jets[id])) book.jets[id] = list(d.jets[id]);
}
export const design = (slot, jet) => decode(book.jets[jet]?.[slot] ?? book.last[slot], slot);
export function keep(slot, jet, d) {
  const code = encode(d);
  if (!isId(jet)) return;
  if (book.jets[jet]?.[slot] === code && book.last[slot] === code) return;
  (book.jets[jet] ??= Array(SLOTS).fill(null))[slot] = code; book.last[slot] = code;
  store?.set?.('paintshop', JSON.stringify({ v: 1, last: book.last, jets: book.jets }));
}

// lettering that can be read on `on`, but no louder than it needs to be
const readable = (col, on) => { const a = luma(col), b = luma(on); return Math.abs(a - b) > 0.09 ? col : mix(col, b > 0.42 ? '#1a1d20' : '#e6e6e0', 0.38); };

// The scheme for the painter (what it may hold: paint.js and drawPattern in paint-patterns.js).
export function schemeOf(d, slot = 0) {
  const a = TINS[d.main].col, b = TINS[d.second].col, c = TINS[d.trim].col, kind = PATTERNS[d.pattern], fin = FINISHES[d.finish], bare = kind === 'metal', edge = EDGES[d.edge];
  const base = bare ? BARE : a, light = luma(a) > luma(b) ? a : b, l = luma(base);
  const under = kind === 'plain' ? b : bare ? BARE_UNDER : kind === 'stripes' ? a : mix(light, '#d8dbdc', 0.22), over = bare ? b : a;
  const ink = l > 0.42 ? '#24282d' : '#d5d9dc', low = luma(under) > 0.42 ? '#2b3036' : '#d5d9dc';
  return {
    id: 'own' + (slot + 1), code: encode(d), own: slot, name: `Your own ${slot + 1}`,
    base, under, surround: '#26292d', line: l < 0.2 ? 'rgba(0,0,0,0.78)' : 'rgba(24,27,31,0.72)',
    light: `rgba(255,255,255,${bare ? 0.12 : l < 0.2 ? 0.05 : 0.09})`, dark: `rgba(0,0,0,${bare ? 0.05 : 0.1})`, darker: bare ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.2)',
    marks: { top: rgba(readable(c, base), 0.9), bottom: rgba(readable(c, under), 0.85), fin: rgba(readable(c, over), 0.92), stencil: rgba(ink, 0.6), stencilUnder: rgba(low, 0.6) },
    pattern: { kind, a, b, c, seed: 5 }, edge: edge === 'none' ? null : { col: c, tips: edge !== 'tail', tail: edge !== 'tips' },
    number: String(d.number).padStart(2, '0'), badge: BADGES[d.badge], shine: fin.shine, rough: fin.rough, metal: fin.metal, other: fin.other, brush: fin.brush, swatch: [bare ? BARE : a, b, c],
  };
}
export const ownScheme = (slot, jet) => schemeOf(design(slot, jet), slot);
// The scheme that goes on aircraft `jet` when the paint chosen is `id`.
export const paintFor = (id, jet) => { const p = paintById(id) ?? PAINTS[0]; return p.factory ? coatFor(jet, p) : p.own === undefined ? p : ownScheme(p.own, jet); };
