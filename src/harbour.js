// The hidden harbour under the east wall of Hoarfell (missions 14 and 17; until round 33 it lay under Cleftmoor; its shore is `haven` in north.js): a quay along the foot of the cliff, two building docks that reach out into
// the bay with a crane astride each, the power house on the beach, and a mole with a light at its head. One mesh in the towns' own material and shapes
// (town-near.js), made when somebody comes within SOON metres and drawn within SEEN, as a village is.
// Everything is laid out in metres from the middle of the bay (T.x, T.z): u east, v south, the same numbers the missions use. The decks are also solid
// ground (`deckAt`), so what a mission stands there (a gun, a lamp) stands on them and not in the water.
import * as THREE from 'three';
import { toHalf } from './short-numbers.js';
import { builder } from './base.js';
import { townShapes, boat, cabin, wire, HULLS } from './town-near.js';
import { inSteps, whole } from './in-steps.js';
import { hang } from './town-villages.js';

export const HARBOUR = { name: 'Under Hoarfell', island: 'Hoarfell', x: 66950, z: 10280,          /* (past the world's seam, so that it is beside its island: everybody who asks how far off it is goes round) */ inland: Math.PI / 2 };
export const SOON = 15000, SEEN = 13000;
const RAD = Math.PI / 180, PAVED = -(10 + Math.PI / 2), WALL = -30, STONES = -50;
// A dock: where its hull lies and the way its head looks (src/mission-raid.js: `hulls`), and how far along it the crane stands (metres toward the sea).
// The basin is 54 m wide, for a hull of 35; its walls are 18 m thick and higher than the quay.
export const DOCKS = [{ u: -1450, v: -330, heading: 88, crane: 34 }, { u: -1250, v: 120, heading: 95, crane: -58 }];
const IN = 27, THICK = 18, HEAD = -158, SEA = 152, TOP = 6.2, QUAY_TOP = 3.4;
// The mole, from the beach round to its head: the flying boat comes to rest 60 m east of the head and leaves it to the north (`mole`, `run` there)
export const MOLE = [[-2070, 2050], [-1900, 2092], [-1520, 2085], [-1215, 1985], [-1112, 1906]];
const along = d => { const h = d.heading * RAD; return [Math.sin(h), Math.cos(h)]; };          // (toward the sea: the hulls lie with their bows to the land)
// every flat top: { u, v, c, s, l, w, top } its middle, the way its length runs, half its length and half its width, its height over the sea
export const DECKS = (() => {
  const out = [{ u: -1916, v: -60, c: 0, s: 1, l: 628, w: 46, top: QUAY_TOP }, { u: -2160, v: 1992, c: 1, s: 0, l: 97, w: 86, top: QUAY_TOP, beach: true }];
  for (const d of DOCKS) {
    const [c, s] = along(d), at = (a, b) => ({ u: d.u + c * a - s * b, v: d.v + s * a + c * b, c, s });
    d.at = at;
    for (const e of [-1, 1]) out.push({ ...at((HEAD + SEA) / 2, e * (IN + THICK / 2)), l: (SEA - HEAD) / 2, w: THICK / 2, top: TOP, dock: true });
    out.push({ ...at(HEAD - 9, 0), l: 9, w: IN + THICK, top: TOP, dock: true });
    const far = HEAD - 18, near = -((d.u + c * far) + 1874) / c + far; out.push({ ...at((far + near) / 2, -14), l: (far - near) / 2 + 1, w: 12, top: TOP - 1, way: true });          // (the way out to it from the quay)
  }
  for (let k = 0; k + 1 < MOLE.length; k++) { const [a, b] = MOLE[k], [p, q] = MOLE[k + 1], L = Math.hypot(p - a, q - b); out.push({ u: (a + p) / 2, v: (b + q) / 2, c: (p - a) / L, s: (q - b) / L, l: L / 2 + 2, w: 5, top: 5.4, mole: true }); }
  return out;
})();
const wrap = d => d - 65536 * Math.round(d / 65536);
// how high the deck is at a place in the world, or 0 beside it
export function deckAt(x, z) {
  const u = wrap(x - HARBOUR.x), v = wrap(z - HARBOUR.z); if (u < -2270 || u > -1060 || v < -700 || v > 2110) return 0;
  let h = 0; for (const d of DECKS) { const a = u - d.u, b = v - d.v; if (d.top > h && Math.abs(a * d.c + b * d.s) <= d.l && Math.abs(b * d.c - a * d.s) <= d.w) h = d.top; }
  return h;
}

const CONCRETE = [0.21, 0.20, 0.185], QUAYSIDE = [0.185, 0.178, 0.162], LIGHT = [0.46, 0.25, 0.09], RUBBLE = [0.17, 0.165, 0.15], STEEL = [0.20, 0.21, 0.22], DARK = [0.035, 0.037, 0.04], RUST = [0.20, 0.085, 0.04], TIN = [0.26, 0.28, 0.285], SHEET = [0.19, 0.235, 0.235], OCHRE = [0.36, 0.22, 0.05], GREY = [0.23, 0.27, 0.29], WHITE = [0.66, 0.65, 0.62], REDL = [0.36, 0.035, 0.025], BRICK = [0.25, 0.10, 0.065];
export const BOXES = [[0.05, 0.13, 0.22], [0.32, 0.06, 0.035], [0.30, 0.30, 0.28], [0.06, 0.17, 0.12], [0.34, 0.19, 0.04]];

// a strut between two places, seen as two crossed blades of steel: for lattice towers and stays
function strut(T, a, b, w, col, kind = 1, c = 0) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), flat = Math.hypot(d[0], d[2]), s = flat > 0.05 * L ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0], t = [(d[1] * s[2] - d[2] * s[1]) / L, (d[2] * s[0] - d[0] * s[2]) / L, (d[0] * s[1] - d[1] * s[0]) / L];
  for (const q of [s, t]) T.solid(a[0] - q[1] * 9 - q[2] * 9 - 5, a[1] - 9, a[2] + q[0] * 9).face([[a[0] - q[0] * w / 2, a[1] - q[1] * w / 2, a[2] - q[2] * w / 2], [a[0] + q[0] * w / 2, a[1] + q[1] * w / 2, a[2] + q[2] * w / 2], [b[0] + q[0] * w / 2, b[1] + q[1] * w / 2, b[2] + q[2] * w / 2], [b[0] - q[0] * w / 2, b[1] - q[1] * w / 2, b[2] - q[2] * w / 2]], col, 0, [[0, 0], [w, 0], [w, L], [0, L]], c, kind);
  if (w < 0.45) (T.fine ??= []).push(...T.B.idx.splice(-12));          // (what is thinner than a point of the picture from afar only flickers there: drawn from near by alone, at the end of the list)
}
// a lattice tower: four legs that draw together, braces between them
function lattice(T, x, z, y0, y1, r0, r1, col, bays, w = 0.5) {
  const at = (k, e) => { const y = y0 + (y1 - y0) * k, r = r0 + (r1 - r0) * k; return [x + (e === 1 || e === 2 ? r : -r), y, z + (e > 1 ? r : -r)]; };
  for (let e = 0; e < 4; e++) { strut(T, at(0, e), at(1, e), w, col); for (let k = 0; k < bays; k++) strut(T, at(k / bays, e + (k % 2 ? 1 : 0) & 3), at((k + 1) / bays, e + (k % 2 ? 0 : 1) & 3), w * 0.62, col); }
}
// a crane astride a dock: two legs like an A on either wall, a pair of girders over the basin 70 m up, the crab on them with its hook. Room to fly under it.
function goliath(T, d, col, k) {
  const m = d.at(d.crane, 0), D = col.map(x => x * 0.7), w = 19.2 + 0.3 * k, Z = IN + THICK / 2, G = 66, H = 8; T.at(m.u, m.v, TOP, m.c, m.s);
  for (const e of [-1, 1]) {
    const z = e * Z; T.box(0, z, 0, 2.6, 34, 3.6, D, w).box(0, z, G - 5, G, 17, 3.4, col, w);          // (the bogies, and the head of the leg)
    for (const q of [-1, 1]) T.solid(0, 30, z).face([[q * 15.5, 2.6, z - 1.7], [q * 15.5, 2.6, z + 1.7], [q * 7.5, G - 5, z + 1.7], [q * 7.5, G - 5, z - 1.7]], col, 0, [[0, 0], [3.4, 0], [3.4, 58], [0, 58]], 58, w).face([[q * 11.6, 2.6, z - 1.7], [q * 11.6, 2.6, z + 1.7], [q * 4.6, G - 5, z + 1.7], [q * 4.6, G - 5, z - 1.7]], D, 0, [[0, 0], [3.4, 0], [3.4, 58], [0, 58]], 58, w)
      .face([[q * 15.5, 2.6, z - 1.7], [q * 11.6, 2.6, z - 1.7], [q * 4.6, G - 5, z - 1.7], [q * 7.5, G - 5, z - 1.7]], col, 0, [[0, 0], [3.9, 0], [3.9, 58], [0, 58]], 58, w).face([[q * 15.5, 2.6, z + 1.7], [q * 11.6, 2.6, z + 1.7], [q * 4.6, G - 5, z + 1.7], [q * 7.5, G - 5, z + 1.7]], col, 0, [[0, 0], [3.9, 0], [3.9, 58], [0, 58]], 58, w);
    T.box(0, z, 26, 28.2, 22, 2.2, col, w); strut(T, [16.4, 2.6, z + e * 2.4], [8.4, G, z + e * 2.4], 0.9, STEEL);          // (a tie half way up, and the ladder)
  }
  for (const q of [-5.6, 5.6]) T.box(q, 0, G, G + H, 3, 2 * Z + 34, col, w); for (const z of [-Z - 15, 0, Z + 15]) T.box(0, z, G + 1, G + H - 1, 9, 1.6, D, w);
  const z = 9 * (k ? -1 : 1); T.box(0, z, G + H, G + H + 4.6, 13, 9, WHITE, 1).box(0, z, G - 13, G - 10.5, 9, 2.4, OCHRE, 1).box(7, -Z + 5, G - 5, G - 0.6, 3.4, 4.4, GREY, 14.5); for (const q of [-3.4, 3.4]) for (const p of [-0.8, 0.8]) strut(T, [q, G - 10.5, z + p], [q, G + H, z + p], 0.14, DARK);
  T.box(0, z, G - 21, G - 18.4, 2.2, 2.2, OCHRE, 1); strut(T, [0, G - 18.4, z], [0, G - 13, z], 0.4, DARK);
}
// a slewing crane on a lattice tower, its arm raised over the hull
function luffer(T, d, a, b, turn, col) {
  const m = d.at(a, b); T.at(m.u, m.v, TOP, m.c, m.s); lattice(T, 0, 0, 0, 36, 3.6, 2.2, col, 5, 0.6); T.box(0, 0, 0, 1.4, 9, 9, CONCRETE, 12.4);
  T.at(m.u, m.v, TOP + 36, m.c * Math.cos(turn) - m.s * Math.sin(turn), m.s * Math.cos(turn) + m.c * Math.sin(turn));
  T.box(-2.5, 0, 0, 1.2, 15, 5.4, col, 1).box(-7.5, 0, 1.2, 5.4, 5.5, 5, SHEET, 15.4).box(3.2, 2.1, 1.2, 4.2, 3, 2, WHITE, 14.4).box(-9.6, 0, -2.4, 1.2, 3.4, 5, CONCRETE, 12.4);
  for (const e of [-1.1, 1.1]) { strut(T, [3.4, 1.4, e], [34, 31, e * 0.4], 0.55, col); strut(T, [2.6, 3.4, e], [33.4, 32, e * 0.4], 0.35, col); strut(T, [-3, 1.2, e], [-4.6, 15, e * 0.5], 0.5, col); strut(T, [2, 1.2, e], [-4.6, 15, e * 0.5], 0.4, col); }
  for (let k = 0; k < 7; k++) strut(T, [3 + k * 4.4, (k % 2 ? 3.4 : 1.6) + k * 4.3, 0], [7.4 + k * 4.4, (k % 2 ? 5.9 : 7.7) + k * 4.3, 0], 0.3, col);
  strut(T, [-4.6, 15, 0], [33.6, 32, 0], 0.2, DARK); strut(T, [34, 31, 0], [34, 6, 0], 0.16, DARK); T.box(34, 0, 4.4, 6, 1.1, 1.1, OCHRE, 1);
}
// a long shed of steel sheets: bays side by side, each with its own ridge, tall doors in the end
function shed(T, u, v, g, c, s, L, D, bays, eaves, col, seed) {
  const w = D / bays; for (let k = 0; k < bays; k++) { T.at(u, v, g, c, s).hall({ x: 0, z: (k - (bays - 1) / 2) * w, w: L, d: w, eaves, rise: w * 0.19, wall: col, kind: 0, roof: 3, tone: [0.21 + 0.03 * k, 0.225, 0.225], seed: (seed + k * 0.31) % 1, windows: 15, ends: 15, over: 0.05, verge: 0.05, shut: 0 }); }
  T.at(u, v, g, c, s); for (let k = 0; k < bays; k++) for (const e of [-1, 1]) T.box(e * L / 2, (k - (bays - 1) / 2) * w, 0, eaves * 0.78, 0.5, w * 0.62, DARK, 1);
  for (let x = -L / 2 + 9; x < L / 2 - 6; x += 15) T.box(x, 0, eaves + w * 0.19 - 0.2, eaves + w * 0.19 + 1.5, 3, 1.6, STEEL, 1);          // (vents along the ridge)
}
function drum(T, x, z, y0, y1, r, col, n = 14) { T.lathe(x, z, [[y0, r], [y1, r], [y1 + 0.02, r], [y1 + r * 0.16, 0]], n, col, 1); }

export const buildHarbour = (b, ground) => whole(harbourSteps(b, ground));
function* harbourSteps(b, ground) {
  const T = townShapes(b, HARBOUR), random = (() => { let n = 9173; return () => (n = (n * 48271) % 2147483647) / 2147483647; })(), g = (u, v) => ground(HARBOUR.x + u, HARBOUR.z + v);
  // ---- the ground that people made. (nothing goes deeper than -0.7: the sea is drawn behind what is built)
  for (const d of DECKS) {
    yield; T.at(d.u, d.v, 0, d.c, d.s); if (d.mole) continue; const { l, w, top } = d, kind = 1;
    const side = pts => { b.solid(0, 0, 0); T.solid(0, 0, 0).face(pts, d.beach || !d.dock ? QUAYSIDE : CONCRETE, WALL, pts.map(p => [p[0] + p[2], p[1]]), 0, kind); };
    for (const e of [-1, 1]) { side([[-l, -0.7, e * w], [l, -0.7, e * w], [l, top, e * w], [-l, top, e * w]]); side([[e * l, -0.7, -w], [e * l, -0.7, w], [e * l, top, w], [e * l, top, -w]]); }
    // (the walls of the docks and the ways out to them have lamps on posts, and each lies in a pool of its own light: brightness from corner to corner)
    if (d.way || d.dock && w < 12) {
      const N = Math.round(l / 5), M = 3, lamps = d.way ? Array.from({ length: Math.ceil(2 * l / 88) }, (_, k) => -l + 12 + 88 * k) : [-137, -57, 73, 143], lit = (x, z) => Math.min(1.25, lamps.reduce((n, q) => n + 1.35 * Math.exp(-((x - q) ** 2 + (z - w * 0.6) ** 2) / 70), 0));
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
        if (!j && i % 12 === 11) yield;
        const x0 = -l + 2 * l * i / N, x1 = -l + 2 * l * (i + 1) / N, z0 = -w + 2 * w * j / M, z1 = -w + 2 * w * (j + 1) / M, q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        T.solid(0, 0, 0).face(q.map(([x, z]) => [x, top, z]), CONCRETE.map(c => c * 0.8), 0, q.map(([x, z]) => [x + l, z + w]), 0, 1); q.forEach(([x, z], n) => { const g1 = lit(x, z); b.tint[b.tint.length - 13 + 4 * n] = g1 < 0.03 ? 0 : g1; });
      }
    } else T.solid(0, 0, 0).face([[-l, top, -w], [l, top, -w], [l, top, w], [-l, top, w]], QUAYSIDE, PAVED - Math.atan2(d.s, d.c), [[0, 0], [2 * l, 0], [2 * l, 2 * w], [0, 2 * w]], 0, 1);
    for (const e of d.way ? [-1, 1] : d.dock && w < 12 ? [-1, 1] : []) for (let x = -l + 5; x < l; x += 12) { T.box(x, e * (w - 0.6), top, top + 0.55, 0.55, 0.55, RUST, 1); if (d.dock) T.box(x + 6, e * (w + 0.35), 0.4, top - 0.6, 1.5, 0.8, DARK, 1); }          // (bollards, and the tyres hung down the wall)
  }
  // ---- the mole: stone tipped on both sides, a road on top with a wall to the sea, posts, and the light
  const flank = 13, M = MOLE.map(([u, v], k) => { const p = MOLE[Math.max(0, k - 1)], q = MOLE[Math.min(MOLE.length - 1, k + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { u, v, nu: -(q[1] - p[1]) / L, nv: (q[0] - p[0]) / L }; });
  T.at(0, 0, 0); const P = (m, k, y) => [m.u + m.nu * k, y, m.v + m.nv * k];
  for (let k = 0; k + 1 < M.length; k++) {
    if (k % 6 === 5) yield; const a = M[k], q = M[k + 1], L = Math.hypot(q.u - a.u, q.v - a.v), ab = h => [[0, 0], [L, 0], [L, h], [0, h]]; T.solid((a.u + q.u) / 2, -6, (a.v + q.v) / 2);
    for (const e of [-1, 1]) T.face([P(a, e * flank, -0.7), P(q, e * flank, -0.7), P(q, e * 5, 5.4), P(a, e * 5, 5.4)], RUBBLE, STONES, ab(9), 0, 1);
    T.face([P(a, -5, 5.4), P(q, -5, 5.4), P(q, 5, 5.4), P(a, 5, 5.4)], CONCRETE, 0, ab(10), 0, 12.4).face([P(a, 3.6, 5.4), P(q, 3.6, 5.4), P(q, 3.6, 7.6), P(a, 3.6, 7.6)], CONCRETE, 0, ab(2), 0, 12.5).face([P(a, 3.6, 7.6), P(q, 3.6, 7.6), P(q, 5, 7.6), P(a, 5, 7.6)], CONCRETE, 0, ab(2), 0, 12.5).face([P(a, 5, 5.4), P(q, 5, 5.4), P(q, 5, 7.6), P(a, 5, 7.6)], CONCRETE, 0, ab(2), 0, 12.5);
  }
  const E = M.at(-1); T.at(E.u, E.v, 0).lathe(0, 0, [[-0.7, 15], [5.4, 9]], 14, RUBBLE, 1).lathe(0, 0, [[5.4, 8.6], [6.4, 8.6], [6.45, 0]], 14, CONCRETE, 12.4); T.lathe(0, 0, [[6.4, 2.5], [15.5, 1.7]], 12, WHITE, 1).lathe(0, 0, [[9.2, 2.24], [12.2, 2.0]], 12, REDL, 1).lathe(0, 0, [[15.5, 2.7], [16.1, 2.7], [16.15, 0]], 12, STEEL, 1).lathe(0, 0, [[16.1, 1.2], [18.2, 1.2]], 8, [0.02, 0.026, 0.03], 14.5).lathe(0, 0, [[18.2, 1.6], [19.5, 0]], 10, REDL, 1);
  for (const e of [-1, 1]) T.box(-7.6, e * 1.4, 5.4, 6.5, 0.12, 0.12, STEEL, 1); T.box(-8.4, 3, 0.4, 5.4, 1.4, 1.6, DARK, 1);          // (steps down to the water, on the side the flying boat lies)
  // ---- the docks
  for (const [k, d] of DOCKS.entries()) {
    yield; goliath(T, d, k ? GREY : [0.34, 0.17, 0.045], k); const Z = IN + THICK / 2;
    yield; luffer(T, d, k ? 78 : -74, (k ? -1 : 1) * Z, (k ? 1.9 : -1.2), k ? OCHRE : GREY); luffer(T, d, k ? 8 : 112, (k ? 1 : -1) * Z, (k ? -2.2 : 1.7), k ? RUST : OCHRE);
    for (const e of [-1, 1]) for (let x = HEAD + 12; x < SEA - 8; x += 17 + random() * 14) {          // what lies about on the walls: sheds, boxes, plates, pipes, bottles of gas
      if (Math.abs(x - d.crane) < 24 || (Math.abs(x - (e < 0 ? (k ? 78 : 112) : (k ? 8 : -74))) < 10)) continue; const m = d.at(x, e * (Z + 1.5)), s = random(); T.at(m.u, m.v, TOP, m.c, m.s);
      if (s < 0.24) T.hall({ w: 9 + random() * 7, d: 6, eaves: 3.2, rise: 1.1, wall: BOXES[Math.floor(random() * 5)], roof: 3, tone: TIN, seed: random(), windows: 2, ends: 9, over: 0.1 });
      else if (s < 0.62) { const n = 1 + Math.floor(random() * 3); for (let q = 0; q < n; q++) T.box(0, -2.6 + q * 2.6, 0, 2.6 * (q === 1 ? 2 : 1), 12.2, 2.44, BOXES[Math.floor(random() * 5)], 15.3); }
      else if (s < 0.82) for (let q = 0; q < 3; q++) T.box(q * 1.1, 0.4 * q, q * 0.4, q * 0.4 + 0.4, 10, 5 - q, q % 2 ? RUST : STEEL, 1); else for (const q of [-1.2, 0, 1.2]) T.box(0, q, 0, 0.9, 11, 0.9, RUST, 1);
    }
    yield;
    // scaffolds and gangways from the wall to where the hull lies, and the gate's two leaves folded back at the mouth
    for (const e of [-1, 1]) { for (const x of [-112, 96]) { const a = d.at(x, 0); T.at(a.u, a.v, 0, a.c, a.s).box(0, e * (IN - 3.6), 14.6, 15.1, 1.8, 8, STEEL, 1); for (const q of [-0.9, 0.9]) T.box(q, e * (IN - 3.6), 16, 16.12, 0.1, 8, OCHRE, 1); lattice(T, 0, e * (IN + 2.4), TOP, 16, 1.6, 1.6, STEEL, 2, 0.46); } const a = d.at(SEA + 8, e * (IN + 3)); T.at(a.u, a.v, 0, a.c, a.s).box(0, 0, -0.7, 5.6, 18, 2.6, RUST, 12.6); }
    // the way out to it: a line of posts with a cable, pipes along its edge
    const w = DECKS.find(q => q.way && Math.abs(q.s - d.at(0, 0).s) < 1e-6); T.at(w.u, w.v, w.top, w.c, w.s).box(0, 9.6, 0.5, 1.1, 2 * w.l, 0.6, STEEL, 1).box(0, 8.6, 0.5, 0.95, 2 * w.l, 0.45, RUST, 1); let last = null;
    for (let x = -w.l + 12; x < w.l; x += 44) { T.box(x, 11.2, 0, 7.5, 0.24, 0.24, STEEL, 1); if (last !== null) wire(T, [last, 7.3, 11.2], [x, 7.3, 11.2]); last = x; }
  }
  // ---- the quay at the foot of the cliff: the plate shop, a store, offices, tanks, a yard of steel, lorries
  const q = QUAY_TOP; yield;
  shed(T, -1932, -30, q, 0, 1, 168, 46, 2, 17, SHEET, 0.2); shed(T, -1930, 210, q, 0, 1, 92, 40, 2, 11, [0.24, 0.20, 0.16], 0.6); shed(T, -1934, -238, q, 0, 1, 74, 34, 1, 13, [0.25, 0.26, 0.24], 0.4);
  // (the plate shop works at night too: its doors to the sea stand open, and the light falls out of them)
  const lamplit = (x, z, y0, y1, sx, sz) => { T.solid(x, y0, z).face([[x + sx / 2, y0, z - sz / 2], [x + sx / 2, y0, z + sz / 2], [x + sx / 2, y1, z + sz / 2], [x + sx / 2, y1, z - sz / 2]], LIGHT, 1.9, [[0, 0], [sz, 0], [sz, y1 - y0], [0, y1 - y0]], 0, 1); };
  T.at(-1932, -30, q); for (const v of [-58, -14, 30, 66]) { T.box(23.1, v, 0, 13.4, 0.5, 17, STEEL, 1); if (v !== -14) { lamplit(23.4, v, 0.2, 12.4, 0.2, 15); T.box(23.7, v + 5.4, 0, 12.6, 0.3, 4.6, SHEET, 15.4); } }
  T.at(-1930, 210, q); for (const v of [-24, 18]) { T.box(20.1, v, 0, 9, 0.5, 13, STEEL, 1); lamplit(20.4, v, 0.2, 8.2, 0.2, 11); }
  yield; T.at(-1936, 300, q, 0, 1).hall({ w: 46, d: 13, eaves: 9.4, rise: 3.2, wall: [0.44, 0.42, 0.37], tone: [0.125, 0.126, 0.13], seed: 0.37 }); T.at(-1940, 352, q, 0, 1).hall({ w: 34, d: 12, eaves: 6.2, rise: 3, wall: BRICK, kind: 2, tone: [0.13, 0.13, 0.135], seed: 0.71 });
  for (let k = 0; k < 4; k++) { T.at(-1938 + (k % 2) * 22, 412 + (k >> 1) * 24, q); drum(T, 0, 0, 0, 10 + (k % 2) * 3, 8.6, k === 2 ? RUST : [0.42, 0.42, 0.39]); }
  for (let k = 0; k < 16; k++) { const u = -1884 + random() * 8, v = -640 + k * 31 + random() * 8; if (Math.abs(v + 330) < 60 || k % 5 === 4) continue; T.at(u, v, q, Math.cos(random() * 0.2), Math.sin(random() * 0.2)); if (random() < 0.5) for (let j = 0; j < 3; j++) T.box(0, j * 2.7, 0, random() < 0.4 ? 5.2 : 2.6, 6.1, 2.44, BOXES[Math.floor(random() * 5)], 15.3); else T.box(0, 0, 1.1, 3.6, 2.4, 8, BOXES[Math.floor(random() * 5)], 15.4).box(0, 5.4, 0.4, 3, 2.3, 2.2, WHITE, 6.4, 2).box(0, 0.6, 0.4, 1.1, 2, 10, DARK, 1); }
  yield; for (const v of [-520, -460]) { T.at(-1936, v, q).box(0, 0, 0, 0.5, 40, 36, CONCRETE, 12.4); for (let k = 0; k < 6; k++) T.box(-14 + k * 5.6, 0, 0.5, 1 + random() * 2.4, 3.6, 26, k % 2 ? RUST : STEEL, 1); for (const e of [-19, 19]) lattice(T, e, 0, 0, 13, 1.2, 0.8, OCHRE, 3, 0.3); T.box(0, 0, 13, 14.4, 40, 1.6, OCHRE, 19.4); }
  for (const [u, v, a, k] of [[-1858, 250, 1.5, 0], [-1857, 330, 1.62, 4], [-1858, -150, 1.55, 3], [-1850, 410, 1.2, 1]]) { T.at(u, v, 0, Math.cos(a), Math.sin(a)); const L = 15 + 4 * k; boat(T, L, L * 0.27, 1.9, 1.1, HULLS[k], 0.3 + 0.1 * k); cabin(T, -L * 0.16, 1.4, L * 0.22, L * 0.16, 2.6, 0.4); }
  // ---- the power house: turbine hall with tall windows, boiler house, chimney, wires on their frames, the coal it burns
  yield; T.at(-2126, 1982, q, 1, 0).hall({ w: 52, d: 19, eaves: 15, rise: 4.6, wall: BRICK, kind: 2, tone: [0.13, 0.13, 0.135], seed: 0.45, windows: 13, ends: 13 }).box(-9, 19, 0, 22, 34, 19, [0.25, 0.23, 0.20], 12.3).box(-9, 19, 22, 23, 35, 20, STEEL, 1).box(17, 17, 0, 9, 13, 15, SHEET, 15.4);
  T.lathe(-22, 23, [[0, 3.6], [0.5, 3.4], [46, 2.1], [46.1, 2.4], [48, 2.4], [48.02, 1.7], [44, 1.6]], 14, BRICK, 1);
  for (let k = 0; k < 4; k++) { const x = -20 + k * 13; T.box(x, 42, 0, 4.2, 5, 4, GREY, 1); for (const e of [-1.2, 0, 1.2]) T.box(x + e, 42, 4.2, 6.2, 0.5, 0.5, REDL, 1); lattice(T, x, 52, 0, 11, 1.1, 0.5, STEEL, 3, 0.2); if (k) for (const e of [-1, 1]) wire(T, [x - 13, 10.6, 52 + e], [x, 10.6, 52 + e]); }
  yield; T.blob(-96, 66, 0.4, 19, 6.5, 13, [0.028, 0.028, 0.03], 1, 0.4).blob(-72, 74, 0, 12, 4.6, 9, [0.03, 0.03, 0.032], 1, 0.7);
  for (const e of [-9.5, 9.5]) lattice(T, -104, 66 + e * 2, 0, 15, 1.2, 1, OCHRE, 3, 0.35); T.box(-104, 66, 15, 16.6, 1.6, 44, OCHRE, 19.4); strut(T, [-70, 2, 60], [-26, 21, 22], 2.6, SHEET);          // (the coal, the bridge that grabs it, the belt up to the boilers)
  drum(T, -112, 24, 0, 11, 8, [0.40, 0.40, 0.37]); drum(T, -92, 24, 0, 11, 8, RUST); T.box(-102, 24, 0, 1.1, 44, 22, CONCRETE, 12.4);
  for (const [x, z, l, w, h] of [[50, 12, 16, 9, 4], [50, 30, 12, 7, 3.4], [40, -36, 20, 10, 5]]) { T.at(-2126 + x, 1982 + z, q, 0, 1).hall({ w: l, d: w, eaves: h, rise: 1.8, wall: x > 45 ? BRICK : TIN, kind: x > 45 ? 2 : 0, roof: 3, tone: [0.2, 0.21, 0.21], seed: (x * 0.137 + z * 0.311 + 9) % 1, windows: x > 45 ? 2 : 15, ends: 9 }); }
  yield; for (let k = 0; k < 9; k++) T.at(-2250 + k * 9, 2070, q).box(0, 0, 0, 2.6 * (1 + (k * 7) % 3), 6.1, 2.44, BOXES[k % 5], 15.3);
  for (let k = 0; k < 20; k++) T.at(-2255 + k * 10, 2077, q).box(0, 0, 0, 2.4, 0.16, 0.16, STEEL, 1);
  // ---- a tower for each of the lamps that a mission burns there (src/mission-raid.js: `lamps`)
  for (const [u, v, up] of [[-2150, 1990, 9], [-1952, -610, 10], [-2300, -1050, 9], [-2130, 640, 9]]) { const y = Math.max(g(u, v), deckAt(HARBOUR.x + u, HARBOUR.z + v)); T.at(u, v, y).box(0, 0, up - 1.7, up - 1.3, 4, 4, STEEL, 1); lattice(T, 0, 0, -1, up - 1.5, 2.1, 1.5, STEEL, 2, 0.35); for (const e of [-1, 1]) T.box(e * 1.9, 0, up - 1.3, up - 0.2, 0.1, 3.9, STEEL, 1); }
  b.coarse = b.idx.length; b.idx.push(...(T.fine ?? [])); T.pad(); return T.own;
}
// Its lamps, in base.js's form: few and weak, for they do not want to be found. The mole's light flashes.
export function harbourLamps() {
  const out = [], put = (u, v, y, c, size, period = 0, phase = 0) => out.push([HARBOUR.x + u, y, HARBOUR.z + v, ...c, size, period, phase]), DIM = [0.62, 0.34, 0.13], RED = [0.9, 0.05, 0.02];
  for (let v = -560; v < 540; v += 110) put(-1874, v, 11, DIM, 2.8); put(-2096, 1970, 12, DIM, 3.2); put(-2070, 2036, 10, DIM, 2.6); put(-2214, 2034, 13, DIM, 2.6);
  DOCKS.forEach((d, k) => { for (const [a, b] of [[-140, -38], [-60, 38], [70, -38], [140, 38]]) { const m = d.at(a, b); put(m.u, m.v, TOP + 6, DIM, 2.9); } for (const e of [-1, 1]) { const m = d.at(d.crane, e * 51); put(m.u, m.v, TOP + 75.5, RED, 2.2, 0, 0); } });
  for (let k = 0; k + 1 < MOLE.length; k++) { const [a, b] = MOLE[k], [p, q] = MOLE[k + 1]; put((a + p) / 2, (b + q) / 2, 9.5, DIM, 2.2); }
  put(MOLE.at(-1)[0], MOLE.at(-1)[1], 17.2, [0.25, 1, 0.45], 4.4, 4.2, 0.2);
  return out;
}
export const chimney = () => ({ x: HARBOUR.x - 2148, z: HARBOUR.z + 2005, y: QUAY_TOP + 48, size: 5 });

// The mesh, with a village's manners (town-villages.js), so scenery.js shades and shows it among them.
export class Harbour {
  constructor(isl, ground, material, shade) {
    this.t = HARBOUR; this.isl = isl; this.ground = ground; this.small = true; this.shade = shade;
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aHouse', 4], ['aShade', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const m = new THREE.Mesh(g, material); m.name = 'hidden harbour'; m.frustumCulled = false; m.visible = false; this.meshes = [m];
  }
  *making() {
    const b = builder(), own = yield* harbourSteps(b, this.ground); yield; yield* hang(this, b, own); if (this.on === false) this.power(false);
  }
  // the light behind its open doors, with its lamps (game.scenery.harbour.power)
  power(on) {
    this.on = on; const a = this.built && this.meshes[0].geometry.attributes.aTint; if (!a) return;
    this.glows ??= a.array.filter((_, i) => i % 4 === 3); const dark = toHalf(0.001), two = toHalf(2); this.glows.forEach((q, i) => { if (q > 0 && q < two) a.array[i * 4 + 3] = on ? q : dark; }); a.needsUpdate = true;      // (numbers of two bytes, short-numbers.js: in the same order as what they say, those below nothing after all others)
  }
  see(d, ahead) { if (!this.built && d < SOON) d < SEEN ? this.build() : this.work(1); const m = this.meshes[0]; m.visible = !!this.built && d < SEEN && (d < 2600 || ahead > -2600); if (this.built) m.geometry.setDrawRange(0, d < 3400 ? this.all : this.coarse); }
}
inSteps(Harbour);
