// The shapes of the two small ships every convoy is made of (src/ships.js draws and sinks them): an escort, 132 m, and a cargo ship
// with boxes on her deck, 170 m. Bow along -Z, waterline at 0, metres as modelled (they are drawn 1.6 times as big). About a
// thousand triangles each, all in the instanced mesh they had before: no draw call and no shader more.
// What the fight counts on stays where it was: the length and beam, the deck, and the rings the escort's guns stand on (8.3 up, z -42 and 57).
import { Piece, block, drum, merge } from './fortress-shape.js';

const GREY = [0.215, 0.237, 0.255], HOUSE = [0.28, 0.302, 0.32], PALE = [0.46, 0.48, 0.48], DECK = [0.125, 0.135, 0.145], DARK = [0.04, 0.045, 0.052], LEAD = [0.13, 0.14, 0.15], CREAM = [0.6, 0.6, 0.55];
const BLACK = [0.045, 0.055, 0.075], RED = [0.27, 0.06, 0.04], WHITE = [0.62, 0.62, 0.58], ORANGE = [0.6, 0.17, 0.03], BUFF = [0.42, 0.33, 0.17], PLATE = [0.17, 0.075, 0.05];
const BOXES = [[0.3, 0.075, 0.045], [0.07, 0.2, 0.24], [0.4, 0.3, 0.15], [0.09, 0.13, 0.27], [0.36, 0.36, 0.34], [0.2, 0.21, 0.22], [0.1, 0.22, 0.1], [0.42, 0.17, 0.05]];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// A hull through its stations: [z at the deck, half breadth there, deck's height, z at the water, half breadth there]. Three bands to
// a side: the flare, the black stripe at the water, what is under it. Each plate a little lighter or darker than the next.
function hull(S, side, stripe, under, deck, high) {
  const P = new Piece(), at = (r, k) => (k === 0 ? [r[1], r[2], r[0]] : k === 1 ? [r[4] + (r[1] - r[4]) * 0.14, high, r[3] + (r[0] - r[3]) * 0.14] : k === 2 ? [r[4], 0.3, r[3]] : [r[4] * 0.8, -3.4, r[3]]);
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < 3; k++) {
    const a = at(S[i], k), b = at(S[i + 1], k), c = at(S[i + 1], k + 1), d = at(S[i], k + 1), col = shade([side, stripe, under][k], 0.95 + 0.1 * ((i * 7 + k * 3) % 4) / 3), m = v => [-v[0], v[1], v[2]];
    P.quad(a, b, c, d, col); P.quad(m(b), m(a), m(d), m(c), col);
  }
  for (let i = 0; i < S.length - 1; i++) { const [a, b] = [S[i], S[i + 1]]; P.quad([-a[1], a[2], a[0]], [-b[1], b[2], b[0]], [b[1], b[2], b[0]], [a[1], a[2], a[0]], deck); }
  const e = S[S.length - 1]; for (let k = 0; k < 3; k++) { const a = at(e, k), b = at(e, k + 1); P.quad([-a[0], a[1], a[2]], [-b[0], b[1], b[2]], b, a, shade([side, stripe, under][k], 0.9)); }
  return P;
}
// The rail along the edge of her deck, both sides and across the stern: thin sheets seen from either side, on which the paint
// (src/foe-worn.js) draws the wires and posts. How high one is on it is in its colour, which nothing else has.
export const RAIL = [0.301, 0.302, 0.303];
// Where a ship breaks in two (z), and the two torn ends that are seen then: inside her, out of sight, as long as she is whole. Told by their colour.
export const BACK = { escort: -4, cargo: 2 }, TORN = 0.0061;
function torn(z, w, top, wide) { const P = new Piece(), c = [TORN, TORN, wide ? 0.012 : 0.002]; for (const s of [1, -1]) P.quad([-w * s, top, z - s * 0.02], [-w * s, -3.4, z - s * 0.02], [w * s, -3.4, z - s * 0.02], [w * s, top, z - s * 0.02], c); return P; }
function rails(S) {
  const P = new Piece(), sheet = (a, b) => { const up = v => [v[0], v[1] + 1.15, v[2]]; for (const [p, q] of [[a, b], [b, a]]) { P.quad(p, q, up(q), up(p), RAIL); const n = P.c.length; for (let i = 6; i > 0; i--) P.c[n - i] += 0.01; } };
  for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; for (const s of [1, -1]) sheet([s * (a[1] - 0.12), a[2], a[0]], [s * (b[1] - 0.12), b[2], b[0]]); }
  const e = S[S.length - 1]; sheet([-e[1] + 0.12, e[2], e[0] - 0.12], [e[1] - 0.12, e[2], e[0] - 0.12]); return P;
}
// Her crew, a dozen specks from the air that say how big she is: overalls, a vest, a head, each four hand's breadths wide in all (she is drawn 1.6 times as big). Told by the
// last number of their colour, which nothing else has: once she burns they have gone below, or over the side (src/foe-worn.js). where: [x, the deck they stand on, z].
export const MAN = 0.0093;
function crew(where, vests) {
  return where.flatMap(([x, y, z], i) => { const a = i * 1.7, dx = 0.09 * Math.sin(a), dz = 0.09 * Math.cos(a), v = vests[i % vests.length];
    return [block(x, y, z, 0.24, 0.52, 0.22, [0.022, 0.028, MAN], 0.9), block(x + dx * 0.4, y + 0.5, z + dz * 0.4, 0.36, 0.38, 0.26, [v[0], v[1], MAN], 0.85), block(x + dx, y + 0.88, z + dz, 0.17, 0.2, 0.18, [0.34, 0.24, MAN], 0.8)]; });
}
const faces = (P, k) => { const [a, b, c] = [0, 1, 2].map(j => P.i[k + j] * 3), p = P.p; return (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]); };          // up or down
function finish(list) {
  for (const P of list) { const p = P.p, i = []; for (let k = 0; k < P.i.length; k += 6) { const q = [0, 1, 2, 4, 5].map(j => P.i[k + j] * 3 + 1); if (p[q[0]] < 2 || q.some(v => Math.abs(p[v] - p[q[0]]) > 1e-6) || faces(P, k) > 0) i.push(...P.i.slice(k, k + 6)); } P.i = i; }          // (the underside of every block: nobody sees it)
  const g = merge(list); g.deleteAttribute('aTag'); g.computeVertexNormals(); return g;          // (no corner is shared between faces: every plate is flat)
}

// guns: with her two guns laid fore and aft (the carrier's escorts; in the fight they are pieces of their own that turn: TURRETS in src/ships.js)
export function escortShape(guns = false) {
  const o = [], put = (...a) => o.push(block(...a));
  const S = [[-66, 0.35, 10.7, -61.8, 0.25], [-60, 3, 9.8, -57, 1.7], [-52, 5.4, 8.9, -50, 3.6], [-45, 6.6, 8.3, -43, 5], [-30, 7.35, 8.2, -30, 6.4], [-8, 7.5, 8.2, -8, 7], [-4, 7.5, 8.2, -4, 7], [32, 7.5, 8.2, 32, 7], [52, 7, 8.2, 52, 6.5], [66, 6.2, 8.2, 65, 5.4]]; o.push(hull(S, GREY, DARK, RED, DECK, 1.7), rails(S)); if (!guns) o.push(torn(BACK.escort, 7.45, 8.15, false));
  // forward: the launcher's lids let into the deck, a breakwater, anchors
  put(0, 8.2, -33, 8.6, 1, 8.4, LEAD, 0.97); for (const x of [-2.6, 0, 2.6]) for (const z of [-35.4, -33, -30.6]) put(x, 9.2, z, 2.1, 0.12, 1.9, GREY);
  for (const s of [1, -1]) { put(s * 2.6, 8.5, -50.6, 5, 1, 0.4, GREY, 1); put(s * 4.5, 6.2, -55.4, 0.8, 1.8, 1.5, DARK); }
  // the bridge, floor on floor, sides leaning in; its windows; wings; flat faces of radar; a director on the roof
  put(0, 8.2, -16.6, 13, 4.5, 19, HOUSE, 0.95, LEAD); put(0, 12.7, -17.4, 11.8, 3.7, 14.6, HOUSE, 0.93, LEAD); put(0, 16.4, -19.6, 10.4, 3.4, 8.6, HOUSE, 0.92, LEAD); put(0, 17.7, -19.6, 10.35, 1.05, 8.55, DARK, 0.985);
  put(0, 16.1, -20.6, 14.8, 0.45, 2.8, LEAD); for (const s of [1, -1]) { put(s * 7.2, 16.5, -20.6, 0.25, 1.1, 2.8, GREY); put(s * 5.7, 13.2, -20.4, 0.3, 2.6, 2.8, PALE); put(s * 6.35, 9.4, -12, 0.3, 2.1, 1, DARK); }
  o.push(drum(0, 19.8, -20.6, 1.5, 1.3, 1.2, PALE, 8), drum(0, 21, -20.6, 1.3, 0.5, 0.9, PALE, 8));
  // the mast: a tower with its arms, a radar's bar and a thin pole over it
  put(0, 16.4, -11.6, 3.6, 10.6, 3.6, HOUSE, 0.42, LEAD); put(0, 23.4, -11.6, 9.4, 0.32, 0.5, LEAD); put(0, 26, -11.6, 6, 0.3, 0.45, LEAD); put(0, 27, -11.6, 2.4, 0.4, 2.4, LEAD); put(0, 27.6, -11.6, 5.6, 1.1, 0.5, PALE); put(0, 28.6, -11.6, 0.42, 6.2, 0.42, DARK, 0.4);
  for (const s of [1, -1]) { put(s * 4.4, 23.6, -11.6, 0.18, 2.6, 0.18, DARK); put(s * 2.8, 26.2, -11.6, 0.6, 1, 0.6, CREAM); }
  // the funnel on its casing, two pipes out of the top, boats beside it in their cradles
  put(0, 8.2, 7.6, 9, 3.6, 14, HOUSE, 0.95, LEAD); put(0, 11.8, 7.8, 5.6, 6.4, 8.6, HOUSE, 0.82); put(0, 18.2, 7.8, 4.8, 1, 7.3, DARK, 0.95); for (const z of [5.8, 9.6]) o.push(drum(0, 19, z, 1.2, 1.1, 1.1, DARK, 8));
  for (const s of [1, -1]) { put(s * 6, 9.9, 6, 1.9, 1, 6.6, ORANGE, 0.8, LEAD); put(s * 6, 8.2, 3.6, 0.3, 2.9, 0.4, LEAD); put(s * 6, 8.2, 8.6, 0.3, 2.9, 0.4, LEAD); for (let k = 0; k < 4; k++) put(s * 6.6, 8.7, 16 + k * 2, 0.9, 0.9, 1.5, CREAM, 0.85); }
  // aft: the long house with a radar in a dome, its own small gun, a door; then the box of missiles before the after gun
  put(0, 8.2, 30, 12, 4.4, 20, HOUSE, 0.96, LEAD); o.push(drum(0, 12.6, 24.4, 1.9, 1.9, 1.5, CREAM, 10), drum(0, 14.1, 24.4, 1.9, 0.7, 1.2, CREAM, 10)); put(0, 12.6, 34.6, 2.4, 1.1, 2.6, LEAD); put(0, 13.7, 34.6, 1.3, 1.6, 1.4, PALE, 0.7); put(0, 14.2, 36.6, 0.24, 0.24, 2.6, DARK); put(0, 8.3, 40.05, 5, 3.3, 0.2, DARK);
  for (const s of [1, -1]) { put(s * 5.95, 9.3, 26, 0.2, 2, 1, DARK); put(s * 5.95, 9.3, 34, 0.2, 2, 1, DARK); put(s * 1.7, 8.2, 47.4, 3, 3.1, 6, GREY, 0.94, LEAD); for (const z of [45.9, 48.9]) put(s * 1.7, 11.3, z, 2.2, 0.14, 2.4, PALE); }
  if (guns) for (const [z, d] of [[-42, -1], [57, 1]]) { put(0, 8.3, z, 5.5, 1.7, 6.5, HOUSE, 0.94); put(0, 10, z - d * 0.3, 4.3, 1.6, 5.2, HOUSE, 0.86); put(0, 10.2, z + d * 6.6, 0.42, 0.42, 9.4, DARK); }
  if (!guns) o.push(...crew([[6.7, 16.55, -20.9], [-6.6, 16.55, -20.1], [-6.9, 8.2, 11.5], [6.8, 8.2, 13.4], [6.9, 8.2, 14.3], [3.2, 12.6, 38.4], [-3.6, 12.6, 28.4], [-4.6, 8.2, 52.9], [4.9, 8.2, 60.8], [2.6, 8.2, 62.2], [-5.6, 8.2, -29.5], [3.1, 8.4, -53.6]], [[0.5, 0.12], [0.07, 0.10], [0.5, 0.12], [0.42, 0.34]]));
  // the flag's staff at the stern, winches, posts for the lines
  put(0, 8.2, 65, 0.16, 5, 0.16, DARK); for (const s of [1, -1]) { put(s * 4.4, 8.2, 62.4, 1, 0.8, 1, DARK); put(s * 3.4, 9, -56.6, 0.7, 0.8, 0.7, DARK); }
  if (guns) for (let i = 1; i < o[0].p.length; i += 3) o[0].p[i] = Math.max(0, o[0].p[i]);          // (their paint does not know where the water is: nothing under it)
  return finish(o);
}

export function cargoShape() {
  const o = [], put = (...a) => o.push(block(...a));
  const S = [[-85, 0.6, 13.8, -80.5, 0.4], [-78, 5.6, 12.9, -75.4, 3.4], [-67, 9.4, 12.2, -65.6, 7.2], [-66.9, 9.4, 10.5, -65.5, 7.2], [-50, 10.8, 10.5, -50, 9.7], [-28, 11, 10.5, -28, 10.4], [2, 11, 10.5, 2, 10.4], [48, 11, 10.5, 48, 10.4], [74, 10.6, 10.5, 72, 8.8], [85, 9, 10.5, 81, 6]]; o.push(hull(S, BLACK, RED, RED, PLATE, 3.1), rails(S), torn(BACK.cargo, 10.9, 10.45, true));
  // the forecastle: winches, a mast with its lamp; hatches down the deck, a walkway each side
  put(0, 12.4, -71.6, 0.8, 11.5, 0.8, BUFF, 0.55); put(0, 21, -71.6, 3, 0.3, 0.4, BUFF); put(0, 24, -71.6, 0.5, 0.6, 0.5, CREAM); for (const s of [1, -1]) { put(s * 3.4, 12.5, -73, 2, 1.3, 1.8, LEAD, 0.8); put(s * 6.4, 9.4, -76.6, 0.9, 2.2, 1.7, DARK); }
  // the boxes: five bays, two lengths to a bay, seven across, no two stacks alike; the outermost ones show each tier by itself
  let n = 5; const next = m => { n = (n * 37 + 11) % 101; return n % m; };
  for (let bay = 0; bay < 5; bay++) {
    const z0 = -58 + bay * 24, most = [2, 3, 3, 4, 3][bay]; put(0, 10.5, z0, 18.6, 1.1, 21.6, LEAD, 1); for (const q of [-11.2, 11.2]) put(0, 10.5, z0 + q, 18.4, 2.6 * most + 0.6, 0.36, LEAD);
    for (const half of [-5.25, 5.25]) for (let x = -3; x <= 3; x++) {
      const tiers = Math.max(1, most - (next(4) === 0 ? 1 : 0)), X = x * 2.64;
      if (Math.abs(x) === 3) for (let t = 0; t < tiers; t++) put(X, 11.6 + t * 2.6, z0 + half, 2.5, 2.52, 10.2, BOXES[next(8)]); else put(X, 11.6, z0 + half, 2.5, tiers * 2.6, 10.2, BOXES[next(8)]);
    }
  }
  // the house aft: five floors of windows, the bridge as wide as the ship, a funnel in the owner's colour, boats in their slides
  put(0, 10.5, 66.4, 19, 13.4, 11.6, WHITE, 1, PALE); for (let f = 0; f < 4; f++) put(0, 12.3 + f * 2.9, 66.4, 19.08, 0.62, 11.68, shade(DARK, 1.6)); for (const x of [-7.4, -2.5, 2.5, 7.4]) put(x, 11, 60.55, 1.5, 12.4, 0.16, WHITE);
  put(0, 23.9, 64.8, 22.4, 0.4, 7.4, PALE); put(0, 24.3, 65, 15, 3, 6.6, WHITE, 0.98, PALE); put(0, 25.3, 64.9, 15.1, 1.15, 6.7, DARK, 1); for (const s of [1, -1]) { put(s * 11, 24.3, 62.6, 0.24, 1.1, 2.8, WHITE); put(s * 10.6, 15, 69.5, 2.1, 2, 6.6, ORANGE, 0.74); put(s * 10.4, 10.5, 72.4, 0.4, 6, 0.4, BUFF); }
  o.push(...crew([[10.2, 24.3, 64.2], [-9.9, 24.3, 66.6], [1.9, 12.6, -74.6], [-2.4, 12.4, -70.2], [-10.2, 10.5, 57.8], [10.1, 10.5, 60.2], [10.2, 10.5, 61.1], [-5.6, 10.5, 81.4], [3.4, 10.5, 82.6]], [[0.55, 0.14], [0.5, 0.42], [0.55, 0.14]]));
  put(0, 27.3, 66, 0.5, 6, 0.5, BUFF, 0.5); put(0, 30.6, 65.8, 4, 0.5, 0.4, PALE); put(0, 10.5, 76.4, 8, 11, 7, WHITE, 0.96, PALE); put(0, 21.5, 76.4, 5.4, 6.4, 6, BOXES[1], 0.9); put(0, 24.6, 76.4, 5.3, 1.1, 5.9, WHITE, 0.98); put(0, 27.9, 76.4, 4.7, 1, 5.2, DARK, 0.9);
  for (const s of [1, -1]) { put(s * 1.2, 28.8, 76.4, 0.9, 1.2, 0.9, DARK); put(s * 6.4, 10.5, 82, 1.4, 1, 1.6, LEAD); } put(0, 10.5, 84.4, 0.18, 5, 0.18, DARK);
  return finish(o);
}
