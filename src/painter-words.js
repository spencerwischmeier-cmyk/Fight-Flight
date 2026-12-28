import { mulberry32 } from './textures.js';
// What the painter beside the game (src/painter.js) is told of an aircraft (its outlines on the sheet, src/aircraft/sheet.js) has two functions in it, and functions cannot be handed over: how wide the body is at a place along it (`fus`) goes as a list
// of 8,193 widths, true to a thousandth of a millimetre between them, and marks of an aircraft's own (`strokes`, the HD-90's) as what they ask of the canvas, written down. The worker makes functions of them again.
const FROM = -40, LONG = 80, MANY = 8192;
const wide = f => { const l = new Float64Array(MANY + 1); for (let i = 0; i <= MANY; i++) { let w; try { w = f(FROM + LONG * i / MANY)?.w; } catch { w = 0; } l[i] = w; } return l; };
// (a line is [which thing, word, what was said with it] or, for something set, [which thing, word, null, to what]; thing 0 is the canvas, thing n what line n - 1 gave back: a gradient)
const WHO = Symbol('who');
const written = (f, top, dice) => {
  const said = [], thing = n => new Proxy({}, { get: (_, k) => (k === WHO ? n : (...a) => { said.push([n, k, a]); return thing(said.length); }), set: (_, k, v) => { const of = v !== null && typeof v === 'object' ? v[WHO] : 0; said.push([n, k, null, of ? { of } : v]); return true; } });
  f(thing(0), top, dice); return said;
};
const again = (g, said) => { const things = [g]; said.forEach(([n, k, a, v], i) => { if (a) things[i + 1] = things[n][k](...a); else things[n][k] = v?.of ? things[v.of] : v; }); };
export function told(P) {
  const Q = {}; for (const k in P) if (typeof P[k] !== 'function' && k !== 'tally') Q[k] = P[k];
  if (typeof P.fus === 'function') Q.wide = wide(P.fus); if (P.strokes) Q.said = [written(P.strokes, false, mulberry32(90)), written(P.strokes, true, mulberry32(88))];
  return Q;
}
export function heard(Q) {
  const P = { ...Q }, l = Q.wide; if (l) P.fus = z => { const t = (z - FROM) / LONG * MANY, i = Math.min(MANY - 1, Math.max(0, Math.floor(t))); return { w: l[i] + (l[i + 1] - l[i]) * (t - i) }; };
  if (Q.said) P.strokes = (g, top) => again(g, Q.said[top ? 1 : 0]);
  return P;
}
