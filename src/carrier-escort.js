// The Morrow's two escorts (src/carrier.js draws them, both in one call): a guided missile destroyer of our own, 132 m as modelled and drawn half as big again.
// The fight's escort (src/ships-shape.js) is a foe to be sunk; this one sails beside us and is looked at, so she is built with more care: a raked knife of a bow
// with a hollow flare, one smooth skin from stem to stern, a faceted bridge with its flat radars, two funnels, boats, a hangar with a helicopter before it,
// people. Bow -Z, waterline at 0. `fine` adds what is only seen from under 1,400 m. Worn steel, windows, decks and rails: src/foe-worn.js, the shader the fight
// has already built. How broad she is at the water is `breadth` in src/carrier-wake.js for [6, 125.4]: change them together, or the foam leaves her side.
import { Piece, block, drum, merge } from './fortress-shape.js';
import { madeOf } from './foe-worn.js';

const U = 1 / 1.5;          // (a metre of ours as modelled: people, doors, rails)
const HULL = [0.285, 0.31, 0.33], HOUSE = [0.33, 0.355, 0.372], PALE = [0.44, 0.46, 0.465], TOP = [0.16, 0.172, 0.182], DECK = [0.135, 0.146, 0.155], LEAD = [0.17, 0.18, 0.19], DARK = [0.036, 0.04, 0.046], BLACK = [0.028, 0.03, 0.034], WHITE = [0.62, 0.62, 0.59];
const ORANGE = [0.55, 0.15, 0.03], RAIL = [0.301, 0.302, 0.303], RED = [0.5, 0.04, 0.03], BLUE = [0.05, 0.1, 0.3], YELLOW = [0.6, 0.42, 0.05];
const STEEL = 0, PANES = 4, SIDE = 6.4, FLOOR = 7, WIRES = 9;
export const STEM = -62.04, STERN = 63.4, REST = 8.2, AFT = 5.7, STEP = 43;          // where stem and stern are at the water; how high her deck lies, and abaft the hangar
// what stands on her and keeps the sun off the rest: [x, z, how wide, how high its top]
export const CASTS = [[0, -16.5, 6, 17.2], [0, -11.8, 1.7, 27], [0, 4.5, 2.7, 18.4], [0, 20.5, 2.7, 17.8], [0, 36, 6.4, 14.2]];

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const topAt = z => REST + 2.7 * Math.min(1, Math.max(0, (-z - 36) / 30)) ** 1.6;          // (the sheer of her deck: up toward the bow)
const stemAt = v => STEM - 4.6 * v ** 1.15;          // (v: 0 at the water, 1 at the deck)
export const beam = (z, v) => { const s = Math.max(0, z - stemAt(v)); return (6 + 1.35 * v) * (1 - Math.exp(-s / (16.43 - 6.4 * v ** 1.7))) * (1 - 0.1 * ss(38, 66, z)); };

// Everything of her, in a list of pieces, each with what it is made of
class Yard {
  constructor(fine) { this.list = []; this.fine = fine; }
  add(P, kind = STEEL) { P.kind = kind; this.list.push(P); return P; }
  box(...a) { return this.add(block(...a)); }
  drum(x, y, z, r0, r1, h, col, n) { return this.add(drum(x, y, z, r0, r1, h, col, this.fine ? n : Math.min(n, 6))); }
  // a flat piece seen from one side (its corners run round it against the clock, seen from there), or from both
  sheet(a, b, c, d, col, kind = STEEL, both = false) { const P = new Piece(); P.quad(a, b, c, d, col); if (both) P.quad(d, c, b, a, col); return this.add(P, kind); }
  // a solid between two outlines of as many corners, [x, z] each, at y0 and y1: whichever way they run, its faces look outward
  prism(foot, y0, head, y1, col, top = col, kind = STEEL) {
    const P = new Piece(), n = foot.length, cx = foot.reduce((s, p) => s + p[0], 0) / n, cz = foot.reduce((s, p) => s + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = [foot[i][0], y0, foot[i][1]], b = [head[i][0], y1, head[i][1]], c = [head[j][0], y1, head[j][1]], d = [foot[j][0], y0, foot[j][1]];
      const nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (nx * ((a[0] + d[0]) / 2 - cx) + nz * ((a[2] + d[2]) / 2 - cz) > 0) P.quad(a, b, c, d, col); else P.quad(d, c, b, a, col);
    }
    // (its roof, in strips from one side to the other: every outline here is the same to port and starboard, and runs from one of them round to the other)
    for (let i = 0; i < n / 2 - 1; i++) { const q = [head[i], head[n - 1 - i], head[n - 2 - i], head[i + 1]].map(p => [p[0], y1, p[1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); up > 0 ? P.quad(...q, top) : P.quad(q[3], q[2], q[1], q[0], top); }
    return this.add(P, kind);
  }
}
// an outline with its corners cut: w half its width, z0 to z1, f and g how much is cut off before and behind
const cut = (w, z0, z1, f, g = f) => [[-w + f, z0], [-w, z0 + f], [-w, z1 - g], [-w + g, z1], [w - g, z1], [w, z1 - g], [w, z0 + f], [w - f, z0]];

function hull(Y, fine) {
  const along = fine ? [0, 0.006, 0.016, 0.03, 0.048, 0.07, 0.095, 0.125, 0.16, 0.2, 0.25, 0.31, 0.38, 0.5, 0.64, 0.82] : [0, 0.012, 0.035, 0.07, 0.12, 0.19, 0.29, 0.45, 0.82], up = fine ? [0, 0.11, 0.24, 0.4, 0.58, 0.78, 1] : [0, 0.11, 0.4, 0.7, 1];
  // where a point of her side is, by how far aft (0 to 1) and how high; past the hangar's end she is a deck lower
  const at = (u, v, low) => { const z = stemAt(v) + (66 - 2.6 * (1 - v) - stemAt(v)) * u, y = v * topAt(z), cap = low ? Math.min(y, AFT) : y; return [beam(z, cap / topAt(z)), cap, z]; };
  const P = new Piece(), N = [], quad = (g, a, b, c, d, col, s) => { for (const [i, k] of s > 0 ? [a, b, c, d] : [a, d, c, b]) { const q = g[i][k], n = q.n; P.p.push(q[0] * s, q[1], q[2]); P.c.push(...col); N.push(n[0] * s, n[1], n[2]); } const o = P.p.length / 3 - 4; P.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const uStep = (STEP - stemAt(1)) / (66 - stemAt(1)), parts = [[[...along, uStep], false], [[uStep, 0.92, 1], true]];
  for (const [us, low] of parts) {
    const vs = low ? up.filter(v => v * REST < AFT - 0.3).concat(AFT / REST) : up;
    const g = us.map(u => vs.map(v => { const p = at(u, v, low), e = 0.004, a = at(u + e, v, low), b = at(Math.max(0, u - e), v, low), c = at(u, Math.min(1, v + 0.02), false), d = at(u, Math.max(0, v - 0.02), false), t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], w = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]]; const l = Math.hypot(...n) || 1; p.n = n.map(x => x / l); return p; }));
    for (let i = 0; i < us.length - 1; i++) for (let k = 0; k < vs.length - 1; k++) for (const s of [1, -1]) quad(g, [i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k], k === 0 ? BLACK : HULL, s);
    // her deck, from side to side, and the plate that ends it
    const r = us.map((u, i) => g[i][vs.length - 1]); for (let i = 0; i < r.length - 1; i++) Y.sheet([-r[i][0], r[i][1], r[i][2]], [-r[i + 1][0], r[i + 1][1], r[i + 1][2]], [r[i + 1][0], r[i + 1][1], r[i + 1][2]], [r[i][0], r[i][1], r[i][2]], DECK, FLOOR);
    if (low) { const e = g[g.length - 1]; for (let k = 0; k < vs.length - 1; k++) Y.sheet([e[k][0], e[k][1], e[k][2]], [e[k + 1][0], e[k + 1][1], e[k + 1][2]], [-e[k + 1][0], e[k + 1][1], e[k + 1][2]], [-e[k][0], e[k][1], e[k][2]], k === 0 ? BLACK : HULL, SIDE); }
  }
  P.n = N; Y.add(P, SIDE);
}
const edge = (z, y = null) => { const t = topAt(z), h = y ?? (z > STEP ? AFT : t); return beam(z, h / t); };          // half her breadth at the edge of the deck
// a mark on her side, z0 to z1 and y0 to y1, a finger's breadth off the plates
function onSide(Y, s, z0, z1, y0, y1, col, kind = STEEL, off = 0.04) { const q = (z, y) => [s * (beam(z, y / topAt(z)) + off), y, z], a = q(z0, y0), b = q(z1, y0), c = q(z1, y1), d = q(z0, y1); return s > 0 ? Y.sheet(d, c, b, a, col, kind) : Y.sheet(a, b, c, d, col, kind); }
// numbers of straight strokes: which of seven each has (top, upper left, upper right, middle, lower left, lower right, foot)
const STROKES = { 4: '0111010', 7: '1010010' };
function number(Y, s, text, z, y, h) {          // (read from the left, which is aft to starboard and forward to port)
  const w = h * 0.56, t = h * 0.17, n = text.length; for (let i = 0; i < n; i++) {
    const at = z + (s > 0 ? n - 1 - i : i) * (w + t * 1.5), S = STROKES[text[i]], bar = (a, b, c, d) => onSide(Y, s, at + (s > 0 ? w - b : a), at + (s > 0 ? w - a : b), y + c, y + d, WHITE, STEEL, 0.06);
    if (+S[0]) bar(0, w, h - t, h); if (+S[1]) bar(0, t, h / 2, h); if (+S[2]) bar(w - t, w, h / 2, h); if (+S[3]) bar(0, w, h / 2 - t / 2, h / 2 + t / 2); if (+S[4]) bar(0, t, 0, h / 2); if (+S[5]) bar(w - t, w, 0, h / 2); if (+S[6]) bar(0, w, 0, t);
  }
}
// an eight-sided face of radar, flat on a wall that leans: its middle, the way the wall looks (level: x, z), how far it leans back
function face(Y, x, y, z, nx, nz, lean, r, col = PALE) {
  const l = Math.hypot(nx, nz), n = [nx / l * Math.cos(lean), Math.sin(lean), nz / l * Math.cos(lean)], a = [nz / l, 0, -nx / l], b = [a[2] * n[1] * -1, a[2] * n[0] - a[0] * n[2], a[0] * n[1]];
  for (const [R, off, c] of [[r * 1.12, 0.05, LEAD], [r, 0.12, col]]) { const q = k => { const t = (k + 0.5) / 8 * Math.PI * 2, u = Math.cos(t) * R, v = Math.sin(t) * R; return [x + a[0] * u + b[0] * v + n[0] * off, y + a[1] * u + b[1] * v + n[1] * off, z + a[2] * u + b[2] * v + n[2] * off]; }, P = new Piece(); P.quad(q(0), q(1), q(2), q(3), c); P.quad(q(0), q(3), q(4), q(7), c); P.quad(q(4), q(5), q(6), q(7), c); if (b[1] < 0) { for (let i = 0; i < P.i.length; i += 3) [P.i[i], P.i[i + 1]] = [P.i[i + 1], P.i[i]]; } Y.add(P); }
}
// a small gun that looks after itself: a white drum with a dome on a foot
function closeIn(Y, x, y, z, d) { Y.box(x, y, z, 1.9, 0.7, 2, HOUSE, 0.85); Y.box(x, y + 0.7, z, 1.1, 1.1, 1.1, HOUSE, 0.8); Y.drum(x, y + 1.6, z, 0.55, 0.55, 1.1, WHITE, 8); Y.drum(x, y + 2.7, z, 0.55, 0.2, 0.45, WHITE, 8); Y.box(x, y + 1.35, z + d * 1.1, 0.24, 0.24, 1.7, DARK); }
function person(Y, x, y, z, col, turn = 0) { const h = 1.78 * U; Y.box(x, y, z, 0.3, h * 0.48, 0.22, [0.05, 0.06, 0.09]); Y.box(x, y + h * 0.46, z, 0.36 + turn * 0.1, h * 0.38, 0.24, col, 0.9); Y.box(x, y + h * 0.85, z, 0.17, h * 0.15, 0.18, turn ? WHITE : [0.3, 0.19, 0.13]); }

function helicopter(Y, y, z, fine) {          // on her deck, its nose to the hangar, blades folded along its back
  const S = [[-3.5, 0.45, 1.15, 0.8], [-2.6, 0.85, 0.8, 1.9], [-0.8, 0.95, 0.7, 2.35], [1.4, 0.9, 0.75, 2.3], [2.8, 0.42, 1.35, 2.1], [6.4, 0.2, 1.75, 2.15]], G = [0.2, 0.215, 0.225], P = new Piece(), r = ([Z, w, a, b]) => [[-w * 0.6, a], [-w, a + (b - a) * 0.4], [-w * 0.62, b], [w * 0.62, b], [w, a + (b - a) * 0.4], [w * 0.6, a]].map(p => [p[0], y + p[1], z + Z]);
  for (let i = 0; i < S.length - 1; i++) { const a = r(S[i]), b = r(S[i + 1]); for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; P.quad(a[k], b[k], b[j], a[j], i === 0 && k > 0 && k < 4 ? DARK : G); } } Y.add(P);
  Y.box(0, y + 2.2, z - 0.2, 1.1, 0.75, 3.2, G, 0.75); Y.box(0, y + 2.9, z - 0.3, 0.3, 0.5, 0.3, DARK); Y.box(0, y + 1.9, z + 6.5, 0.16, 1.9, 0.9, G, 0.7); for (const s of [1, -1]) { Y.box(s * 0.85, y, z - 1.6, 0.24, 0.6, 0.6, DARK); Y.box(s * 1.2, y + 0.9, z + 0.2, 0.5, 0.5, 1.8, LEAD, 0.8); }
  Y.box(0, y, z + 4.4, 0.16, 1.7, 0.4, DARK); if (fine) for (const x of [-0.75, -0.25, 0.25, 0.75]) Y.box(x, y + 3.25 - Math.abs(x) * 0.25, z + 2.6, 0.2, 0.06, 5.8, DARK);
}

function* parts(fine) {
  const Y = new Yard(fine), side = f => { f(1); f(-1); }; hull(Y, fine); yield;
  // ---- before the bridge: bulwark, breakwater, gun, the lids of her missiles
  { const zs = fine ? [-66.4, -64, -61, -57.5, -53.5] : [-66.4, -61, -53.5], h = i => (i === zs.length - 1 ? 0 : 0.8); for (let i = 0; i < zs.length - 1; i++) side(s => { const a = zs[i], b = zs[i + 1], q = (z, k) => [s * (edge(z) + 0.05 * k), topAt(z) + k * h(z === a ? i : i + 1), z - (z < -66 ? 0.3 * k : 0)]; Y.sheet(q(a, 0), q(b, 0), q(b, 1), q(a, 1), HULL, STEEL, true); }); }
  side(s => { Y.sheet([0, topAt(-51), -51.5], [s * 4.7, topAt(-48), -47.6], [s * 4.7, topAt(-48) + 0.85, -47.8], [0, topAt(-51) + 1, -51.8], HULL, STEEL, true); Y.box(s * 1.5, topAt(-57), -57, 0.7, 0.55, 0.8, LEAD, 0.8); onSide(Y, s, -59.3, -57.9, 7.3, 8.8, DARK); });
  Y.prism(cut(2.3, -44.6, -38.6, 1.2, 0.6), REST - 0.05, cut(1.5, -43.2, -39.4, 0.9, 0.4), REST + 2.5, HOUSE, TOP); Y.drum(0, REST - 0.1, -41.5, 2.7, 2.6, 0.35, LEAD, fine ? 14 : 8); Y.box(0, REST + 1.35, -47.6, 0.34, 0.34, 7.4, HOUSE); Y.box(0, REST + 1.28, -44.6, 0.62, 0.52, 1.6, LEAD);
  Y.box(0, REST - 0.1, -33, 8.6, 0.5, 7.4, HOUSE, 0.99, LEAD); if (fine) for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) Y.sheet([-3.85 + i * 0.98 + (i > 3 ? 0.12 : -0.12), REST + 0.46, -35.9 + k * 1.62], [-3.85 + i * 0.98 + (i > 3 ? 0.12 : -0.12), REST + 0.46, -34.6 + k * 1.62], [-3.03 + i * 0.98 + (i > 3 ? 0.12 : -0.12), REST + 0.46, -34.6 + k * 1.62], [-3.03 + i * 0.98 + (i > 3 ? 0.12 : -0.12), REST + 0.46, -35.9 + k * 1.62], [0.24, 0.255, 0.265]);
  yield;
  // ---- the bridge: two storeys of flat faces leaning in, windows all round the upper one, a radar on every slanting corner
  Y.prism(cut(6.95, -28, -5, 4.2, 2.6), REST - 0.1, cut(6.3, -26.9, -5.6, 3.95, 2.45), 13.2, HOUSE, TOP); closeIn(Y, 0, REST, -29.6, -1);
  const f = cut(6.05, -26.1, -7.4, 3.7, 2.3), h = cut(5.35, -24.9, -8, 3.4, 2.1); Y.prism(f, 13.2, h, 17.3, HOUSE, TOP);
  { const mix = (y, i) => { const t = (y - 13.2) / 4.1, o = 0.05; return [(f[i][0] + (h[i][0] - f[i][0]) * t) * 1.008, y, f[i][1] + (h[i][1] - f[i][1]) * t - o]; }, y0 = 15.35, y1 = 16.35; for (const [i, j] of [[0, 1], [7, 0], [6, 7]]) Y.sheet(mix(y0, j), mix(y1, j), mix(y1, i), mix(y0, i), DARK, PANES);
    side(s => { const k = s > 0 ? 6 : 1, a = mix(y0, k), b = mix(y1, k), c = [b[0], y1, -16.5], d = [a[0], y0, -16.5]; s > 0 ? Y.sheet(d, c, b, a, DARK, PANES) : Y.sheet(a, b, c, d, DARK, PANES); }); }
  side(s => { face(Y, s * 4.75, 11, -25.75, s, -1, 0.13, 1.75); face(Y, s * 5.55, 11, -6.6, s, 1, 0.13, 1.75);          // (the four flat radars)
    Y.box(s * 6.4, 14.55, -18.4, 2.1, 0.22, 3, TOP); Y.box(s * 7.35, 14.75, -18.4, 0.12, 0.75, 3, HOUSE); Y.box(s * 6.6, 14.75, -19.9, 1.6, 0.75, 0.12, HOUSE);
    Y.drum(s * 3.6, 17.3, -9.8, 0.4, 0.4, 0.7, LEAD, 6); Y.drum(s * 3.6, 18, -9.8, 1.05, 1.05, 0.7, WHITE, 10); Y.drum(s * 3.6, 18.7, -9.8, 1.05, 0.45, 0.75, WHITE, 10); });
  Y.box(0, 17.3, -21.6, 1.7, 1, 1.7, HOUSE, 0.8); Y.drum(0, 18.3, -21.6, 0.95, 0.95, 0.5, PALE, 8); Y.box(0, 18.5, -22.5, 1.5, 1.2, 0.3, PALE); Y.box(0, 17.25, -17.2, 6.4, 0.9, 5, HOUSE, 0.86, TOP);
  yield;
  // ---- the mast: a tower of plates, platforms, arms, a turning radar, a pole over all
  Y.prism(cut(2.5, -15.2, -8.2, 1, 1), 17.2, cut(1.05, -13.2, -10.6, 0.4, 0.4), 26.2, HOUSE, TOP); side(s => { Y.box(s * 1.75, 21.2, -11.9, 1.2, 1.7, 1.7, PALE, 0.9); Y.box(s * 3.1, 24, -11.9, 5, 0.18, 0.26, LEAD); Y.box(s * 2.2, 25.7, -11.9, 3.2, 0.14, 0.2, LEAD); if (!fine) return; Y.box(s * 4.8, 24.1, -11.9, 0.13, 1.5, 0.13, DARK); Y.box(s * 2.9, 24.1, -11.9, 0.42, 0.62, 0.42, WHITE, 0.7); Y.box(s * 3.7, 25.8, -11.9, 0.12, 1.1, 0.12, DARK); });
  Y.box(0, 21.6, -14.3, 1.9, 1.5, 0.5, PALE); Y.box(0, 23, -11.9, 3.7, 0.2, 3.8, LEAD); Y.box(0, 26.2, -11.9, 3, 0.2, 3, LEAD); Y.drum(0, 26.4, -11.9, 0.95, 0.95, 0.8, WHITE, 10); Y.drum(0, 27.2, -11.9, 0.95, 0.3, 0.6, WHITE, 10); Y.box(0, 27.7, -11.9, 0.26, 5.6, 0.26, DARK, 0.4); Y.box(0, 23.2, -14, 3.4, 0.5, 0.36, PALE); Y.box(0, 30.4, -11.9, 1.5, 0.09, 0.09, DARK);
  yield;
  // ---- amidships: a narrow house between the boats, two funnels, the launchers between them
  Y.prism(cut(4.3, -5.4, 10.4, 0.3), REST - 0.1, cut(4.1, -5.4, 10.2, 0.3), 11.5, HOUSE, TOP); Y.prism(cut(6.95, 10.4, 29.5, 0.4), REST - 0.1, cut(6.55, 10.6, 29.5, 0.4), 11.5, HOUSE, TOP);
  for (const [z, y] of [[4.5, 17.2], [20.5, 16.6]]) {
    Y.prism(cut(2.9, z - 4.2, z + 3.8, 0.9), 11.4, cut(2.15, z - 3, z + 3, 0.7), y, HOUSE, TOP); Y.prism(cut(2.2, z - 3.05, z + 3.05, 0.7), y - 0.5, cut(2.05, z - 2.8, z + 2.8, 0.6), y + 0.7, BLACK, BLACK); for (const q of [-1.5, 0.1, 1.7]) Y.drum(q === 0.1 ? 0.7 : -0.5, y + 0.6, z + q, 0.62, 0.58, 0.7, BLACK, 8);
    if (fine) side(s => { const w = 2.52; for (const q of [-1.6, 0.6]) { const a = [s * w, 13.4, z + q], b = [s * w, 13.4, z + q + 1.7], c = [s * (w - 0.17), 15, z + q + 1.6], d = [s * (w - 0.17), 15, z + q + 0.1], o = v => [v[0] + s * 0.14, v[1], v[2]]; s > 0 ? Y.sheet(o(d), o(c), o(b), o(a), DARK) : Y.sheet(o(a), o(b), o(c), o(d), DARK); } }); }
  side(s => {          // boats in their cradles, the arm that puts them over the side
    Y.prism(cut(0.85, -1.6, 4.6, 0.75, 0.2).map(p => [p[0] + s * 5.9, p[1]]), 9.1, cut(1.02, -2.1, 4.8, 0.9, 0.2).map(p => [p[0] + s * 5.9, p[1]]), 9.9, ORANGE, LEAD); if (fine) Y.box(s * 5.9, 9.8, 2.4, 0.9, 0.75, 1, LEAD, 0.8); if (fine) for (const z of [-0.6, 3.4]) Y.box(s * 5.9, REST, z, 1.5, 0.95, 0.22, LEAD); Y.box(s * 5, REST, 5.6, 0.4, 3.2, 0.4, HOUSE); Y.box(s * 5.8, 11.2, 5.2, 1.9, 0.24, 0.3, HOUSE); Y.box(s * 5, REST, -2.8, 0.4, 3.2, 0.4, HOUSE); Y.box(s * 5.8, 11.2, -2.4, 1.9, 0.24, 0.3, HOUSE);
    for (let k = 0; k < (fine ? 5 : 2); k++) Y.box(s * 6.1, 11.5, 11.6 + k * (fine ? 1.15 : 2.6), 0.62, 0.6, fine ? 0.95 : 2, WHITE, 0.86); });
  if (fine) side(s => { for (let k = 0; k < 2; k++) for (const u of [0, 0.75]) { const z = 11.6 + k * 0.85, a = [s * 0.5, 11.9 + u, z], b = [s * 4.2, 13.1 + u, z], w = 0.34, P = new Piece(); for (const [p, q] of [[[0, -w], [w, 0]], [[w, 0], [0, w]], [[0, w], [-w, 0]], [[-w, 0], [0, -w]]]) { const v = (e, [dy, dz]) => [e[0], e[1] + dy, e[2] + dz]; s > 0 ? P.quad(v(a, p), v(b, p), v(b, q), v(a, q), PALE) : P.quad(v(a, q), v(b, q), v(b, p), v(a, p), PALE); } const e = [[0, -w], [w, 0], [0, w], [-w, 0]].map(([dy, dz]) => [b[0], b[1] + dy, b[2] + dz]); s > 0 ? P.quad(e[3], e[2], e[1], e[0], DARK) : P.quad(...e, DARK); Y.add(P); } Y.box(s * 2.2, 11.4, 12, 0.3, 1.1, 1.6, LEAD); });
  yield;
  // the after mast with the long radar; the hangar, its two doors, the box of missiles let into its roof
  Y.box(0, 11.4, 26.4, 1.6, 6.4, 1.8, HOUSE, 0.45); Y.box(0, 17.8, 26.4, 0.6, 0.7, 0.6, DARK); Y.box(0, 18.3, 26.2, 6.6, 1.5, 0.35, PALE, 0.92); Y.box(0, 17.2, 26.4, 4.4, 0.14, 0.2, LEAD);
  Y.prism(cut(6.95, 29.4, STEP, 0.4, 0.05), REST - 0.1, cut(6.3, 29.6, STEP, 0.4, 0.05), 14.2, HOUSE, TOP); { const w = edge(STEP); Y.sheet([-w, AFT, STEP], [w, AFT, STEP], [w, REST, STEP], [-w, REST, STEP], HOUSE); }
  side(s => { const x = s * 3.35, d = STEP + (fine ? 0.05 : 0.12); Y.sheet([x - 2.35, AFT, d], [x + 2.35, AFT, d], [x + 2.35, 11.3, d], [x - 2.35, 11.3, d], s > 0 ? [0.03, 0.032, 0.034] : [0.2, 0.215, 0.225]); if (fine) for (let k = 0; k < 6; k++) if (s < 0) Y.box(x, AFT + 0.5 + k * 0.9, d + 0.03, 4.6, 0.06, 0.05, LEAD); Y.box(x, 11.35, STEP + 0.2, 4.9, 0.3, 0.4, LEAD); });
  closeIn(Y, 0, 14.2, 32.2, 1); Y.box(0, 14.1, 38.2, 6.8, 0.4, 5.2, HOUSE, 0.99, LEAD); Y.box(-3.9, 14.2, 41.6, 2.4, 1.5, 2.2, HOUSE, 0.86, TOP); Y.sheet([-5, 14.75, 42.6], [-2.8, 14.75, 42.6], [-2.85, 15.35, 42.52], [-4.95, 15.35, 42.52], DARK, PANES); Y.drum(3.9, 14.2, 33, 0.85, 0.85, 0.7, WHITE, 8); Y.drum(3.9, 14.9, 33, 0.85, 0.35, 0.6, WHITE, 8);
  helicopter(Y, AFT, 51.4, fine);
  Y.box(0, AFT, 65.4, 0.11, 3.4, 0.11, DARK); Y.box(0, topAt(-65), -65.4, 0.1, 2.6, 0.1, DARK);
  side(s => { number(Y, s, '47', -52.5, 5.1, 2.5); onSide(Y, s, 17.6, 19, 3.6, 5.3, [0.09, 0.098, 0.105]); onSide(Y, s, 32, 37, 4.2, 5, DARK); onSide(Y, s, -9.4, -8, 3.4, 5.1, [0.09, 0.098, 0.105]); });
  if (!fine) return Y; yield;

  // ---- what is seen from close by only
  // rails along the edge of her decks (the paint draws their wires and posts); nets round the flight deck; its marks
  const rail = (a, b, y) => { const P = new Piece(), q = [a[0], y, a[1]], r = [b[0], y, b[1]], up = v => [v[0], v[1] + 0.78, v[2]]; for (const [m, n] of [[q, r], [r, q]]) { P.quad(m, n, up(n), up(m), RAIL); const c = P.c.length; for (let i = 6; i > 0; i--) P.c[c - i] += 0.01; } Y.add(P, WIRES); };
  const zs = [-53.4, -48, -42, -36, -31, -27]; for (let i = 0; i < zs.length - 1; i++) side(s => rail2(s, zs[i], zs[i + 1])); function rail2(s, a, b) { const P = new Piece(), q = z => [s * (edge(z) - 0.1), topAt(z), z], up = v => [v[0], v[1] + 0.78, v[2]]; for (const [m, n] of [[q(a), q(b)], [q(b), q(a)]]) { P.quad(m, n, up(n), up(m), RAIL); const c = P.c.length; for (let i = 6; i > 0; i--) P.c[c - i] += 0.01; } Y.add(P, WIRES); }
  side(s => { rail2(s, -5, 2); rail2(s, 2, 10.2); rail([s * 6.2, -26], [s * 6.2, -6], 13.2); rail([s * 6.4, 10.8], [s * 6.4, 29.4], 11.5); rail([s * 6.15, 30], [s * 6.15, 42.6], 14.2); rail([s * 5, -23.6], [s * 5, -8.4], 17.3); for (let z = 44; z < 60; z += 5.2) { const w = edge(z), v = edge(z + 5); Y.sheet([s * w, AFT, z], [s * v, AFT, z + 5], [s * (v + 1.1), AFT + 0.12, z + 5], [s * (w + 1.1), AFT + 0.12, z], [0.075, 0.08, 0.085], STEEL, true); } }); rail([-6.1, 42.7], [6.1, 42.7], 14.2); rail([-1.7, -10.1], [1.7, -10.1], 23.2); rail([-1.7, -13.7], [1.7, -13.7], 23.2);
  const line = (x0, z0, x1, z1, w, col = WHITE) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (z1 - z0) / l * w / 2, b = -(x1 - x0) / l * w / 2, y = AFT + 0.05; Y.sheet([x0 - a, y, z0 - b], [x1 - a, y, z1 - b], [x1 + a, y, z1 + b], [x0 + a, y, z0 + b], col, STEEL, true); };
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, b = (k + 1) / 20 * Math.PI * 2; line(Math.cos(a) * 4.4, 53 + Math.sin(a) * 4.4, Math.cos(b) * 4.4, 53 + Math.sin(b) * 4.4, 0.28); } line(0, 43.6, 0, 48.6, 0.22, YELLOW); line(0, 57.4, 0, 65, 0.22); line(-5.6, 58.6, 5.6, 58.6, 0.22); side(s => line(s * 5.7, 44, s * 5.6, 64.6, 0.22));
  yield;
  // doors, lockers, pipes and louvres on the houses, ladders, hoses, a cable's drums, lamps
  side(s => { for (const [z, y, w] of [[-20, REST, 6.92], [-9, REST, 6.92], [14, REST, 6.92], [26, REST, 6.92], [33, REST, 6.92]]) { Y.box(s * (w - 0.02), y + 0.25, z, 0.12, 1.32, 0.6, LEAD); Y.box(s * w, y + 0.95, z, 0.16, 0.3, 0.3, DARK); }
    for (const [z, y, x, h1, l, c] of [[-14, 11.2, 6.56, 1.1, 1.8, LEAD], [18, 9, 6.86, 1.3, 2.2, LEAD], [21.6, 9, 6.86, 1.3, 2.2, LEAD], [38, 9.4, 6.74, 1.5, 2.6, LEAD], [-11.6, 9, 6.85, 0.5, 0.5, RED], [29.2, 9, 6.88, 0.5, 0.5, RED], [-23.4, 15.2, 5.3, 0.6, 0.4, LEAD]]) Y.box(s * x, y, z, 0.14, h1, l, c);
    for (const z of [-30, 11, 40]) Y.box(s * (z === 40 ? 6.4 : 6.6), z < 0 ? REST : z === 40 ? 14.2 : 11.5, z, 0.5, 0.75, 1, HOUSE, 0.95); Y.box(s * 4.24, 9.2, 8.4, 0.1, 0.1, 3.4, LEAD); Y.box(s * 4.24, 10.4, 2, 0.1, 0.1, 12, LEAD); Y.box(s * 4.3, REST, -4.4, 0.6, 1.1, 1.2, LEAD); Y.box(s * 5.1, 17.3, -13.5, 0.4, 0.6, 0.8, LEAD);
    for (const z of [-55, -46, 45.5, 63.8]) Y.box(s * (edge(z) - 0.7), z > STEP ? AFT : topAt(z), z, 0.36, 0.42, 0.9, DARK, 0.8); Y.box(s * 3.9, 13.1, -25.3, 0.7, 1, 0.7, HOUSE, 0.8); Y.drum(s * 5.4, 13.2, -24.2, 0.25, 0.25, 0.9, LEAD, 6); Y.box(s * 5.4, 14.1, -24.4, 0.2, 0.2, 1.5, DARK);
    // whips that lean out, stays to the mast
    for (const [x, y, z, h1] of [[5.6, 17.3, -9, 6], [6, 11.5, 28.6, 7], [5.8, 14.2, 30.4, 6]]) { const P = new Piece(), w = 0.06; P.quad([s * x - w, y, z], [s * x + w, y, z], [s * (x + 1.4) + w * 0.6, y + h1, z + 0.5], [s * (x + 1.4) - w * 0.6, y + h1, z + 0.5], LEAD); P.quad([s * (x + 1.4) - w * 0.6, y + h1, z + 0.5], [s * (x + 1.4) + w * 0.6, y + h1, z + 0.5], [s * x + w, y, z], [s * x - w, y, z], LEAD); Y.add(P); } });
  // signal flags on her port halyard, the Morrow's own flag at the after mast
  [RED, YELLOW, BLUE, WHITE, RED].forEach((c, k) => { const y = 23 - k * 0.95, x = -4.4 - k * 0.12; Y.sheet([x, y, -11.8], [x, y - 0.75, -11.8], [x - 0.12, y - 0.8, -10.8], [x - 0.1, y - 0.05, -10.8], c, STEEL, true); });
  for (let k = 0; k < 4; k++) { const q = i => [0.22 * Math.sin(i * 1.9), 15.8 - i * 0.12, 27.4 + i * 0.62]; const a = q(k), b = q(k + 1); for (const [u, w, c] of [[0, 0.66, [0.6, 0.3, 0.02]], [0.66, 0.84, WHITE], [0.84, 1.5, [0.02, 0.045, 0.16]]]) Y.sheet([a[0], a[1] - u, a[2]], [a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] - u, b[2]], c, STEEL, true); }
  // people: on the bridge's wing, by the boats, on the forecastle, round the helicopter
  for (const [x, y, z, c, t] of [[7, 14.77, -18.6, BLUE], [-7, 14.77, -18, BLUE], [-6.6, 14.77, -19, BLUE], [4.9, REST, 0.4, ORANGE, 1], [-5, REST, 7.4, BLUE], [1.9, topAt(-54), -54, ORANGE, 1], [-1.2, topAt(-55), -55.2, BLUE], [2.4, AFT, 47.2, YELLOW, 1], [-2.6, AFT, 49, BLUE, 1], [-2.2, AFT, 53.4, RED, 1], [3.6, AFT, 45, BLUE, 1], [-4.9, AFT, 44.6, BLUE], [2.6, 11.5, 28, BLUE], [-3.2, REST, -37.2, BLUE]]) person(Y, x, y, z, c, t);
  return Y;
}

// One mesh of it: place, colour, normal, and `kin`, what each corner is made of. A step at a time (it may be made while somebody flies), or all at once
export function friendShape(fine = false) { const it = friendSteps(fine); let q = it.next(); while (!q.done) q = it.next(); return q.value; }
export function* friendSteps(fine = false) {
  const list = (yield* parts(fine)).list; let n0 = 0;
  for (const P of list) { if (++n0 % 90 === 0) yield;          // (without the undersides nobody sees, and the halves of faces that come to a point)
    const p = P.p, i = P.i, keep = []; for (let t = 0; t < i.length; t += 3) { const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3], x = (p[b + 1] - p[a + 1]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c + 1] - p[a + 1]), y = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]), z = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]), l = Math.hypot(x, y, z); if (l > 1e-6 && (y > -0.985 * l || P.i.length < 13)) keep.push(i[t], i[t + 1], i[t + 2]); }
    P.i = keep;
  }
  yield; const g = merge(list), n = g.attributes.position.count, kin = new Float32Array(n), N = g.attributes.normal.array; g.deleteAttribute('aTag');
  let at = 0; for (const P of list) { const k = P.p.length / 3; kin.fill(P.kind, at, at + k); if (P.n) N.set(P.n, at * 3); at += k; }
  yield; return madeOf(g, kin);
}
// How open each corner is to the sky (the dark in the corners between things): what `crevices` in src/foe-paint.js does, but a slice at a time, for this is
// worked out while somebody looks at a title. Blocks of `size` metres are marked full where there is plate; then each corner looks about it.
const LOOK = []; for (const [y, n] of [[0.94, 1], [0.6, 6], [0.12, 6], [-0.5, 4]]) for (let k = 0; k < n; k++) { const a = (k + y) / n * Math.PI * 2, r = Math.sqrt(1 - y * y); LOOK.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
export function* shade(geo, size = 0.5) {
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, idx = geo.index.array, A = geo.attributes.aNook, nx = 38, ny = 74, nz = 288, full = new Uint8Array(nx * ny * nz); let done = 0;
  const cell = (x, y, z) => { const a = (x / size + nx / 2) | 0, b = (y / size + 2) | 0, c = (z / size + nz / 2) | 0; return a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz ? -1 : c * nx * ny + b * nx + a; };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, m = Math.ceil(Math.max(Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]), Math.hypot(pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2])) / size * 1.2);
    for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) { const u = i / (m || 1), v = j / (m || 1), w = 1 - u - v, q = cell(pos[a] * w + pos[b] * u + pos[c] * v, pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v, pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v); if (q >= 0) full[q] = 1; }
    done += m * m / 2 + 20; if (done > 9000) { done = 0; yield; }
  }
  for (let i = 0; i < A.count; i++) {
    const o = i * 3, x = nor[o], y = nor[o + 1], z = nor[o + 2]; let open = 0, all = 0;
    for (const d of LOOK) { const f = d[0] * x + d[1] * y + d[2] * z; if (f < 0.15) continue; all += f; let s = 1; for (let r = 2; r <= 8; r += r < 4 ? 1 : 2) { const q = cell(pos[o] + (x * 0.9 + d[0] * r) * size, pos[o + 1] + (y * 0.9 + d[1] * r) * size, pos[o + 2] + (z * 0.9 + d[2] * r) * size); if (q < 0) break; if (full[q]) { s = r < 3 ? 0.1 : r / 11; break; } } open += f * s; }
    A.array[i * 2] = all ? 0.32 + 0.68 * open / all : 1; if (i % 250 === 249) yield;
  }
  geo.userData.nook = false; A.needsUpdate = true;
}
