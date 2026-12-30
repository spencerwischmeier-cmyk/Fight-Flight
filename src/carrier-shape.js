// The Morrow: an invented aircraft carrier, on our side, 300 m long. This file is its shape, its measures and what is
// solid; src/carrier.js sails it. Bow along -Z, starboard +X, up +Y with the waterline at 0, metres, true size.
//
// Its own marks, from a kilometre away: one island whose funnel leans out over the water, a round house for the radar
// behind it, a mast raked aft, and a lift that hangs down at the starboard side with the lit hangar behind it.
// Corners carry `aTag` as the Nightwharf's do (src/fortress-shape.js), and it is built with the same kit. What is painted on
// its deck (the lines, the catapult's slots, rubber, lamps let into the run) is drawn by sums in src/fortress-look.js, from
// the numbers below, so it is sharp from the cockpit and costs no triangles.
import { Piece, block, drum, tag, merge, STEEL, RUST, CREAM, DARK, METAL, WARM, COLD } from './fortress-shape.js';
import { hull, rowsOf } from './enemy-shapes.js';
import { islandSteps, bar } from './carrier-island.js';

const ANGLE = 9 * Math.PI / 180, SIN = Math.sin(ANGLE), COS = Math.cos(ANGLE), TAN = Math.tan(ANGLE);
// (the same numbers are in /home/claude/run/carrier-deck.json for whoever flies from it)
export const DECK = {
  name: 'Morrow', length: 300, width: 76, y: 19, angle: ANGLE,          // angle: how far to port the landing run lies, radians
  run: { x0: 6, z0: 146, x1: 6 - 208 * TAN, z1: -62 }, half: 13,        // the landing run: from the stern, forward and to port; half its breadth
  cat: { x: 9, z: -44, end: { x: 9, z: -146 } }, shieldZ: -27,
  runHalfWidth: 13, wires: [104, 92, 80, 68],                                             // where each wire crosses the middle of the run
  ball: { x: -38, z: 20, y: 20.5 },
};
// her mast, for 69: 0 it stands, 1 it lies down over her funnel, snapped off two metres over the bridge (both of her materials ask it: MAST_GLSL)
export const MAST_DOWN = { value: 0 };
export const MAST_GLSL = 'uniform float uMast; vec3 mastDown(vec3 p) { if (uMast < 0.001 || p.y < 46.6 || p.y > 90.0 || abs(p.x - 26.7) > 9.0 || abs(p.z - 21.0) > 13.0) return p; float a = uMast * 1.75, c = cos(a), s = sin(a); vec2 q = p.yz - vec2(46.6, 18.6); return vec3(p.x + 3.0 * uMast * uMast, 46.6 + q.x * c - q.y * s, 18.6 + q.x * s + q.y * c); }\n';
export const runX = z => DECK.run.x0 - (DECK.run.z0 - z) * TAN;         // the middle of the run at z

// The deck's outline: [z, its port edge, its starboard edge, how far down its side meets the hull]
const LIFT = { x0: 21.5, x1: 36, z0: 62, z1: 84, y: 8.8 };              // the lift that is down, starboard side
const EDGE = [
  [-150, -13, 14.5, 13], [-146.5, -16.5, 17.5, 11], [-140, -18, 18.5, 9], [-104, -19.5, 21, 9], [-66, -20.5, 27, 9], [-59.5, -41, 28.5, 9], [-40, -42, 33, 9], [-8, -42.5, 34, 9], [44, -41.5, 34, 9],
  [LIFT.z0, -37, 34, 9], [LIFT.z0 + 0.05, -37, LIFT.x0, 9], [LIFT.z1, -31, LIFT.x0, 9], [LIFT.z1 + 0.05, -31, 33.5, 9], [116, -25, 32, 9], [140, -22, 27, 9], [150, -20.5, 24, 9]];
const at = (R, z, i) => { let k = 0; while (k < R.length - 2 && z > R[k + 1][0]) k++; const a = R[k], b = R[k + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
export const portAt = z => at(EDGE, z, 1), starAt = z => at(EDGE, z, 2);

// Her side under the deck's edge is one skin, from the keel's shadow to the gallery (round 17). At the water she is a knife that widens slowly
// (`water`: how broad she is d metres aft of the stem); above it a hollow flare opens out to the deck. At the bow the flare begins at the
// water and is rounded in plan, less and less the higher one looks, so that it ends in the straight front of the deck; amidships the side
// stands upright to 9 m and runs out from there to the foot of the gallery's wall.
const TOP = DECK.y - 1.9, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const stemAt = y => -141 - 9 * Math.max(0, y / TOP) ** 1.25;
export const water = (d, z = d - 141) => 0.2 + 19 * (1 - Math.exp(-(Math.max(0, d / 60) ** 1.25))) * (1 - 0.20 * Math.max(0, (z - 60) / 90) ** 2);
const wallAt = (z, e) => 0.25 + 2.9 * Math.min(1, Math.max(0, (e - 19.2 - 5) / 9)) * ease(-118, -88, z);          // how far the gallery's wall hangs down
// How far out her side stands at z and at height y; q: 1 starboard, -1 port
export function sideAt(z, y, q) {
  const d = z - stemAt(y), w = water(d, z); if (y <= 1.5) return w;
  const e = q * at(EDGE, z, q > 0 ? 2 : 1), wall = wallAt(z, e), far = ease(-124, -58, z), y0 = mix(1.5, 9, far), t = Math.min(1, Math.max(0, (y - y0) / (TOP - wall - y0)));
  const R = 20 * (1 - t) ** 0.7 * (1 - far) + 0.01, m = Math.min(1, Math.max(0, d / R)); return w + Math.max(0, e - 0.1 * wall - w) * t ** mix(2.5, 1.8, far) * Math.sqrt(m * (2 - m));
}
// How high the deck is under a point of the ship's own space, or null past its edge
export function deckAt(x, z) { return z < -150 || z > 150 || x < portAt(z) || x > starAt(z) ? null : DECK.y; }

const GREY = [0.215, 0.235, 0.25], PALE = [0.29, 0.31, 0.32], FLARE = [0.27, 0.292, 0.305], LEAD = [0.105, 0.112, 0.12], TAR = [0.098, 0.102, 0.106], WHITE = [0.62, 0.62, 0.58], YELLOW = [0.62, 0.42, 0.04];
// The island, from the deck up: [x, foot, z, width, height, length, paint, how much narrower the top is]. Drawn and solid alike.
const BLOCKS = [
  [26.7, 19, 27, 10, 6.6, 46, GREY, 0.97], [26.7, 25.6, 21.5, 9, 5, 31, PALE, 0.97], [26.2, 30.6, 15, 9.4, 1, 17, LEAD, 1.03], [26.2, 31.6, 15, 9, 4.2, 16, PALE, 1.08], [26.7, 35.8, 17, 7, 4.6, 11, GREY, 0.92], [26.7, 40.4, 15.6, 4.2, 3.2, 6, PALE, 0.9],
  [21.6, 30.6, 29.5, 5.4, 3.6, 8, PALE, 1.08],          // the flight deck officers' glass box, out over the deck
];
const FUNNEL = { x: 27.6, y: 30.6, z: 31.5, w: 6.6, l: 11, h: 13, dx: 3.6, dz: 3.2 }, MAST = { z: 17.5, y0: 43, y1: 63 }, ROUND = { x: 26.7, z: 43.5, r: 3.6, y: 25.4 };
export const DISHES = [[26.7, 46.2, 16, 1], [26.7, 33, 43.5, 0]];          // the radar that turns (the second place is inside the round house: nothing to draw)
export const LAMPS = { left: [-42.3, 18, -20], right: [34.3, 18, -20], top: [26.7, 63.6, 21], tail: [0, 17.6, 150.4] };
export const PARKED = [          // [x, z, its heading in degrees from the bow, deck height]: the squadron
  [-10.5, -118, 28, 0], [-11.5, -101, 28, 0], [-12, -84, 28, 0], [24.5, -34, 62, 0], [25, -18, 62, 0], [25, -3.5, 62, 0],
  [24.2, 90.2, 62, 0], [24.8, 99.4, 60, 0], [25.7, 115.5, 26, 0], [-35.5, 40, -128, 0], [28.6, 73, 90, LIFT.y - DECK.y]];

// Is a point (the ship's own metres) inside it, or within `pad` of it?
export function solid(x, y, z, pad = 0) {
  if (z < -150 - pad || z > 150 + pad || y > 65 + pad || y < -6 - pad || x < -43 - pad || x > 37 + pad) return false;
  if (y > DECK.y + pad) {
    if (x < 18 - pad) return false;
    for (const [bx, y0, bz, w, h, l] of BLOCKS) if (y > y0 - pad && y < y0 + h + pad && Math.abs(x - bx) < w / 2 + pad && Math.abs(z - bz) < l / 2 + pad) return true;
    const t = (y - FUNNEL.y) / FUNNEL.h; if (t > 0 && t < 1.05 && Math.abs(x - FUNNEL.x - FUNNEL.dx * t) < FUNNEL.w / 2 + pad && Math.abs(z - FUNNEL.z - FUNNEL.dz * t) < FUNNEL.l / 2 + pad) return true;
    if (y < 33 + pad && Math.hypot(x - ROUND.x, z - ROUND.z) < ROUND.r + pad) return true;
    return y > 40 && Math.abs(x - 26.7) < 1.2 + pad * 0.8 && Math.abs(z - MAST.z - (y - 43) * 0.18) < 1.4 + pad * 0.8;
  }
  if (y > TOP) return x > portAt(z) - pad && x < starAt(z) + pad;
  if (z < stemAt(y) - pad) return false; if (Math.abs(y - LIFT.y) < 1 + pad && x > 0 && x < LIFT.x1 + pad && z > LIFT.z0 - pad && z < LIFT.z1 + pad) return true;
  const zz = Math.max(z, stemAt(y) + 0.1); return x > -sideAt(zz, y, -1) - pad && x < sideAt(zz, y, 1) + pad;
}

// ---------------------------------------------------------------- building it
const top = (P, x0, x1, z0, z1, y, col) => P.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col);
const face = (P, side, x, y0, y1, z0, z1, col) => (side > 0 ? P.quad([x, y1, z0], [x, y1, z1], [x, y0, z1], [x, y0, z0], col) : P.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], col));
// a block whose top stands off to one side of its foot
function lean(x, y, z, w, h, l, dx, dz, t, col, cap = col) {
  const P = block(x, y, z, w, h, l, col, t, cap); for (let i = 0; i < P.p.length; i += 3) if (P.p[i + 1] > y + h / 2) { P.p[i] += dx; P.p[i + 2] += dz; } return P;
}
const FIGURE = { 1: [[0.5, 0, 0.26, 1]], 9: [[0.5, 0.88, 1, 0.24], [0.5, 0.4, 1, 0.24], [0.5, 0, 1, 0.24], [0.12, 0.4, 0.24, 0.6], [0.88, 0, 0.24, 1]] };
// The ship's number, 19, in plain bars: put(u, v, w, h) lays one bar, u across from the left, v up
function number(put, wide, high) { let u = 0; for (const n of '19') { for (const [a, b, w, h] of FIGURE[n]) put(u + a * wide, b * high, w * wide, h * high); u += wide * (n === '1' ? 1 : 1.2); } }

export function buildCarrierHull(far = false) { const it = carrierSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
// In steps, for building it while somebody flies: no one frame carries it all. What it returns is the shape.
export function* carrierSteps(far = false) {
  const out = [], plain = [], put = (P, glow = 0) => { for (const q of [P].flat()) out.push(tag(q, 0, glow)); }, Y = DECK.y;
  { // the deck, its edge and the flare of the sides down to the hull: one skin through the outline's stations
    const P = new Piece(), S = EDGE;
    for (let i = 0; i < S.length - 1; i++) {
      const [za, pa, sa] = S[i], [zb, pb, sb] = S[i + 1], E = Y - 1.9;
      P.quad([pb, Y, zb], [sb, Y, zb], [sa, Y, za], [pa, Y, za], TAR);
      P.quad([sa, Y, za], [sb, Y, zb], [sb, E, zb], [sa, E, za], LEAD); P.quad([pa, E, za], [pb, E, zb], [pb, Y, zb], [pa, Y, za], LEAD);
    }
    // the side under the edge (sideAt): columns from the stem aft, close together where she is a knife, each from under the water up to the gallery's wall.
    // Forward of -80 a column leans with the stem: it stands the same share of the way back from it at every height
    const cols = (far ? [0, 0.15, 5, 24] : [0, 0.12, 0.6, 1.6, 3.2, 5.4, 8.2, 12, 17, 23, 30, 38, 47, 57]).map(d => d - 150);
    { const Z = [-82, ...S.map(r => r[0]).filter(z => z > -82)]; Z.forEach((z, i) => { const n = !i ? 0 : far ? 1 : Math.max(1, Math.round((z - Z[i - 1]) / 13)); if (!i) cols.push(z); for (let k = 1; k <= n; k++) cols.push(Z[i - 1] + (z - Z[i - 1]) * k / n); }); }
    const ends = {}, lean = (s, y) => (s >= -82 ? s : stemAt(y) + (s + 150) / 68 * (-82 - stemAt(y)));
    for (const q of [1, -1]) {
      let W = new Piece(), H = new Piece(), then = -999; const top = [];
      const over = (T, a, b, c, d) => (q > 0 ? T.i.push(a, b, c, a, c, d) : T.i.push(a, c, b, a, d, c));
      cols.forEach((s, r) => {
        const e = q * at(EDGE, s, q > 0 ? 2 : 1), wall = wallAt(s, e), y1 = TOP - wall, low = far ? [-3, 6] : [-3, 0.4, 3.2, 6.2, 9], n = far ? 2 : 7, ys = [...low, ...Array.from({ length: n }, (_, k) => 9 + (y1 - 9) * (k + 1) / n)];
        const front = s === -150, ring = ys.map(y => { const z = lean(s, y); return [front ? 0 : sideAt(z, y, q), y, z]; }), m = ring.length;
        if (s - then < 0.2 && s > 0) { put(W); put(H); const F = new Piece(), a = top[top.length - 1]; for (let k = 1; k < m; k++) { const [u, v, w, x] = [a[k - 1], a[k], ring[k], ring[k - 1]].map(p => [q * p[0], p[1], p[2]]); (q > 0) === (x[0] * q < u[0] * q) ? F.quad(u, x, w, v, FLARE) : F.quad(v, w, x, u, FLARE); } put(F); W = new Piece(); H = new Piece(); then = -999; }          // (a step in the outline, at the lift: a face of its own)
        const o = H.p.length / 3; for (const p of ring) { H.p.push(q * p[0], p[1], p[2]); H.c.push(...(p[1] > 9 ? FLARE : GREY)); }
        const w = W.p.length / 3, z = lean(s, TOP); W.p.push(q * (front ? 0 : e), TOP, z, q * ring[m - 1][0], y1, z); W.c.push(...PALE, ...PALE);
        if (then > -999) { over(W, w - 2, w, w + 1, w - 1); for (let k = 0; k < m - 1; k++) over(H, o - m + k + 1, o + k + 1, o + k, o - m + k); }
        then = s; top.push(ring);
      });
      put(W); put(H);
      ends[q] = top;
    }
    // the front of the deck and the stern: flat from side to side
    const [zf, pf, sf] = S[0], [zr, pr, sr] = S[S.length - 1];
    P.quad([pf, Y, zf], [sf, Y, zf], [sf, Y - 1.9, zf], [pf, Y - 1.9, zf], LEAD);
    P.quad([sr, Y, zr], [pr, Y, zr], [pr, Y - 1.9, zr], [sr, Y - 1.9, zr], LEAD);
    { const [c, d] = [1, -1].map(q => ends[q][ends[q].length - 1]), T = [[sr, TOP, zr], [-pr, TOP, zr]];
      for (let k = 1; k <= c.length; k++) { const u = c[k] ?? T[0], v = d[k] ?? T[1]; P.quad([-d[k - 1][0], d[k - 1][1], zr], [c[k - 1][0], c[k - 1][1], zr], [u[0], u[1], zr], [-v[0], v[1], zr], GREY); } }
    put(P);
  }
  yield;
  // the lift that is down, the hangar behind it, and the other lifts' machinery under the edge
  { const L = LIFT, P = new Piece(), z0 = L.z0 + 2, z1 = L.z1 - 2; face(P, 1, L.x0 + 0.12, 9.4, 16.4, z0, z1, WARM); put(P, 0.42);
    put(block((L.x0 + L.x1) / 2 - 0.6, L.y - 0.9, (L.z0 + L.z1) / 2, L.x1 - L.x0 + 1, 0.9, L.z1 - L.z0 - 1.4, LEAD, 1, TAR));
    if (!far) { for (const z of [z0 + 3.2, (z0 + z1) / 2, z1 - 3.2]) { const D = new Piece(); face(D, 1, L.x0 + 0.2, 9.4, 16.4, z - 0.25, z + 0.25, DARK); put(D); } { const D = new Piece(); face(D, 1, L.x0 + 0.24, 9.4, 13, z0 + 4.6, z0 + 9, LEAD); face(D, 1, L.x0 + 0.24, 14.6, 16.4, z0, z1, STEEL); put(D); } for (const z of [L.z0 + 0.5, L.z1 - 0.5]) put(block(L.x1 - 6, L.y, z, 0.5, 9.2, 0.5, LEAD)); }
  }
  // the island
  for (const [x, y, z, w, h, l, c, t] of BLOCKS) put(block(x, y, z, w, h, l, c, t, LEAD, 1 - (1 - t) * w / l));
  put(lean(FUNNEL.x, FUNNEL.y, FUNNEL.z, FUNNEL.w, FUNNEL.h, FUNNEL.l, FUNNEL.dx, FUNNEL.dz, 0.9, PALE)); put(lean(FUNNEL.x + FUNNEL.dx, FUNNEL.y + FUNNEL.h, FUNNEL.z + FUNNEL.dz, FUNNEL.w * 0.92, 2, FUNNEL.l * 0.92, 0.5, 0.45, 1, DARK));
  { const R = ROUND, n = far ? 7 : 16; put(drum(R.x, R.y, R.z, R.r, R.r, 3.6, CREAM, n)); put(drum(R.x, R.y + 3.6, R.z, R.r, R.r * 0.8, 1.9, CREAM, n)); if (!far) put(drum(R.x, R.y + 5.5, R.z, R.r * 0.8, R.r * 0.36, 1.2, CREAM, n)); }
  put(lean(26.7, MAST.y0, MAST.z, 2.2, MAST.y1 - MAST.y0, 2.4, 0, 3.6, 0.4, LEAD));
  { const P = new Piece(), z = 6.9, g = 1.3; for (let k = 0; k < (far ? 1 : 7); k++) { const w = far ? 8.6 : 1.12, x = far ? 26.2 : 22.4 + k * 1.27; P.quad([x - w / 2, 34.9, z - 0.12], [x + w / 2, 34.9, z - 0.12], [x + w / 2, 33.3, z], [x - w / 2, 33.3, z], COLD); } put(P, g); }
  yield;
  if (far) {          // the squadron as dark slivers, and its lit side
    for (const [x, z, turn, dy] of PARKED) { const own = [0.150, 0.162, 0.172], P = block(0, 0, 0, 2.6, 2.4, 17, own, 0.4), W = block(0, 0.8, 2.5, 11, 0.5, 6, own, 0.7), a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); for (const q of [P, W]) { for (let i = 0; i < q.p.length; i += 3) { const u = q.p[i], v = q.p[i + 2]; q.p[i] = x + u * c + v * s; q.p[i + 1] += Y + dy + 0.7; q.p[i + 2] = z - u * s + v * c; } put(q); } }
    const P = new Piece(); for (const s of [1, -1]) { face(P, s, 26.7 + s * 5.05, 22.6, 23.2, 8, 46, WARM); face(P, s, s * 19.25, 6.5, 6.9, 10, 84, [0.13, 0.085, 0.035]); } put(P, 0.6);
    // (and what would be missed as the full hull gives way to this one: the mast's arms, legs and head, the gun platforms, the openings at the stern)
    for (const [y, w] of [[49, 11], [53.5, 7.5], [57.5, 4.5]]) put(block(26.7, y - 0.2, MAST.z + (y - 43) * 0.18, w, 1, 0.9, LEAD)); put(block(26.7, 40.4, 20.6, 6.4, 6, 2.6, LEAD, 0.55)); put(block(26.7, 45.4, MAST.z + 1, 4.6, 1.3, 4, LEAD));
    for (const [z, q] of [[-88, 1], [-92, -1], [124, 1], [126, -1]]) { const x = q > 0 ? starAt(z) + 1.6 : portAt(z) - 1.7; put(block(x, Y - 5.6, z, 6, 2.4, 8, LEAD, 1, GREY)); put(block(x, Y - 3.2, z, 2, 2.4, 2.4, WHITE, 0.7)); }
    { const Q = new Piece(); for (const x of [-9, 0, 9]) Q.quad([x + 3.4, 15.6, 150.3], [x - 3.4, 15.6, 150.3], [x - 3.2, 10.4, 150.3], [x + 3.2, 10.4, 150.3], DARK); put(Q); }
    return merge(out);
  }
  { // the island close up: windows, galleries, arms on the mast, its number on both sides
    const row = (x, y, z, l, s, col, glow, gap = 2.6, h = 0.8) => { const n = Math.floor(l / gap), P = new Piece(), D = new Piece(); for (let k = 0; k < n; k++) { const m = z - l / 2 + (k + 0.5) * l / n, on = glow > 1.3 || (k * 7 + Math.round(y * 3 + z)) % 10 > 3; face(on ? P : D, s, x, y, y + h, m - gap * 0.32, m + gap * 0.32, on ? col : DARK); } put(P, glow); put(D); };
    for (const s of [1, -1]) {
      row(26.7 + s * 5.13, 22.4, 20, 28, s, WARM, 1.1, 3); row(26.7 + s * 4.62, 28, 21.5, 28, s, WARM, 1.1); row(26.2 + s * 4.98, 33.4, 14.6, 13, s, COLD, 1.4, 1.5, 1.3);
      const P = new Piece(), x = 26.7 + s * 5.14, hi = 4.2, wi = 2.6; number((u, v, w, h) => { const z = 41 + (s > 0 ? -1 : 1) * (u - 2.7); face(P, s, x + s * 0.02, 20 + v, 20 + v + h, z - w / 2, z + w / 2, WHITE); }, wi, hi); put(P);
      for (const [y, x0, z, w, l] of [[25.5, 26.7, 26.8, 11.4, 47], [30.5, 26.7, 21.4, 10.6, 32.6]]) { put(block(x0, y, z, s > 0 ? w : 0.1, 0.24, l, LEAD)); const R = new Piece(); for (const q of [1, -1]) face(R, q * s, x0 + s * w / 2, y + 1.05, y + 1.2, z - l / 2, z + l / 2, DARK); put(R); }
      put(block(26.7 + s * 3.6, 40.4, 20.5, 0.4, 5, 0.4, DARK, 0.4));
    }
    row(18.68, 31.6, 29.5, 7.2, -1, COLD, 1.6, 1.3, 1.7);
    for (const [y, w] of [[49, 11], [53.5, 7.5], [57.5, 4.5]]) { const z = MAST.z + (y - 43) * 0.18; put(block(26.7, y, z, w, 0.4, 0.5, LEAD)); for (const s of [1, -1]) put(block(26.7 + s * w * 0.46, y + 0.4, z, 0.28, 2.6, 0.28, DARK, 0.4)); }
    put(drum(26.7, 43.4, 16, 1.3, 1, 1.2, LEAD, 10)); put(block(26.7, 44, MAST.z + 1.6, 5, 0.3, 4.4, LEAD)); put(drum(24.4, 44.3, MAST.z + 2.6, 1.1, 0.8, 1.7, CREAM, 10));
    for (let k = 0; k < 3; k++) put(lean(FUNNEL.x + FUNNEL.dx + 0.5 + (k - 1) * 0.1, FUNNEL.y + FUNNEL.h + 1.7, FUNNEL.z + FUNNEL.dz + (k - 1) * 3.2 + 0.4, 1.7, 1.5, 1.7, 0.3, 0.3, 0.9, METAL, DARK));
  }
  yield; yield* islandSteps(out, tag, { mast: MAST, funnel: FUNNEL }, plain);
  yield;
  { // round the edge: a walkway below the deck, life-raft drums, gun and missile tubs on their platforms, lamps
    const W = new Piece(), lamp = [];
    for (let z = -138; z < 146; z += 7.1) for (const s of [1, -1]) {
      const e = s > 0 ? starAt(z) : portAt(z), f = s > 0 ? starAt(z + 7.1) : portAt(z + 7.1); if (Math.abs(e - f) > 3) continue;
      const a = e + s * 1.3, b = f + s * 1.3, y = Y - 1.1, q = z + 7.1;
      s > 0 ? W.quad([e, y, z], [e, y, z], [a, y, z], [a, y, z], DARK) : 0;
      s > 0 ? W.quad([e, y, q], [b, y, q], [a, y, z], [e, y, z], DARK) : W.quad([b, y, q], [e, y, q], [e, y, z], [a, y, z], DARK);
      W.quad(...(s > 0 ? [[a, y + 0.1, z], [b, y + 0.1, q], [b, y - 0.5, q], [a, y - 0.5, z]] : [[a, y - 0.5, z], [b, y - 0.5, q], [b, y + 0.1, q], [a, y + 0.1, z]]), LEAD);
      W.quad([a, y - 0.5, z], [b, y - 0.5, q], [f - s * 0.5, y - 0.5, q], [e - s * 0.5, y - 0.5, z], LEAD);
      put(bar([e - s * 0.05, y - 1.5, z + 0.2], [e + s * 1.1, y - 0.5, z + 0.2], 0.09, LEAD)); put(bar([e + s * 1.25, y, z + 0.2], [e + s * 1.25, y + 1.05, z + 0.2], 0.045, LEAD));          // (what carries the walkway, and a stanchion)
      if (Math.round(z / 7.1) % 2) lamp.push(block(e - s * 0.35, Y, z, 0.34, 0.16, 0.34, COLD));
      if (Math.round(z / 7.1) % 3 === 0) for (const k of [0, 1.5, 3]) put(block(e + s * 1.75, Y - 2.6, z + 1 + k, 0.9, 0.9, 1.25, CREAM, 0.8));
    }
    put(W); put(lamp, 2.2);
    for (const [x, z, s] of [[starAt(-88) + 1.6, -88, 1], [portAt(-92) - 1.6, -92, -1], [starAt(124) + 1.6, 124, 1], [portAt(126) - 1.8, 126, -1]]) {          // the ship's own guns, laid fore and aft
      put(block(x, Y - 4.4, z, 6.4, 1.2, 8, GREY, 1)); for (const q of [-2.6, 2.6]) put(bar([x - s * 3.4, Y - 8.4, z + q], [x + s * 1.6, Y - 4.4, z + q], 0.28, GREY)); put(block(x - s * 1.7, Y - 6.2, z, 2.6, 1.8, 6.4, GREY, 1)); put(drum(x + s * 0.4, Y - 3.2, z, 1.6, 1.4, 1.1, LEAD, 10)); put(block(x + s * 0.4, Y - 2.1, z, 1.5, 1.7, 2, WHITE, 0.7)); put(block(x + s * 0.4, Y - 1.5, z - 2.2, 0.26, 0.26, 2.8, DARK));
    }
    // aerials leaning out over the water, nets under the walkway at the catapult, white domes on brackets, boats in the side
    for (const [z, d] of [[-128, 1], [-112, 1], [-72, 1], [-52, 1], [96, 1], [110, 1], [-108, -1], [-30, -1], [-6, -1], [70, -1], [104, -1], [138, -1]]) { const x = d > 0 ? starAt(z) : portAt(z); put(bar([x + d * 1.4, Y - 1.4, z], [x + d * 6, Y + 6.1, z], 0.085, WHITE, 0.03)); }
    for (const [z, d] of [[-20, 1], [104, 1], [-48, -1], [88, -1]]) { const x = (d > 0 ? starAt(z) : portAt(z)) + d * 2, D = drum(x, Y - 1.6, z, 1.15, 1.15, 1.1, CREAM, 10); put(D); put(drum(x, Y - 0.5, z, 1.15, 0.4, 0.8, CREAM, 10)); put(block(x - d * 0.6, Y - 3.4, z, 2.6, 1.8, 2, LEAD)); }
    for (const z of [-30, -12, 36]) { const x = 27.4, y = 9.9; put(hull([[z - 5.4, 0.5, 0.5, 0.6, y], [z - 3, 1.5, 0.8, 1.3, y], [z + 3, 1.5, 0.8, 1.3, y], [z + 5, 1, 0.7, 1, y]], 8, [0.36, 0.125, 0.032], false, { x })); for (const q of [-3.4, 3.4]) put(block(x, 10.9, z + q, 0.24, 2.6, 0.24, LEAD)); }
    // the ball: a frame of lamps on its own platform, port side (its lamps are lights: src/carrier.js)
    const B = DECK.ball; put(block(B.x - 1, Y, B.z, 3.4, 0.3, 4, LEAD)); put(block(B.x, Y, B.z - 0.3, 0.8, 3.4, 0.7, DARK)); put(block(B.x, B.y - 0.1, B.z - 0.2, 7, 0.35, 0.4, DARK));
  }
  yield;
  { // on the deck: its number at the bow, tractors, a crane, people in coloured jackets, blast shield's hinge, the hull's ports, anchors, stern
    const N = new Piece(); number((u, v, w, h) => top(N, u - 3.9 - w / 2, u - 3.9 + w / 2, -133 - v - h, -133 - v, Y + 0.09, WHITE), 4, 8.4); put(N);
    for (const [x, z, a] of [[19, -46, 0], [18.8, 8, 1], [18.4, 56, 0], [-33, 58, 1]]) { put(block(x, Y + 0.35, z, a ? 1.8 : 3.6, 0.9, a ? 3.6 : 1.8, YELLOW, 0.92)); put(block(x, Y, z, a ? 1.9 : 3, 0.5, a ? 3 : 1.9, DARK)); put(block(x + (a ? 0 : 0.7), Y + 1.25, z + (a ? 0.7 : 0), 1.1, 0.7, 1.1, LEAD, 0.8)); }
    put(block(19.6, Y, 53.6, 3, 2.2, 6, YELLOW, 0.95, YELLOW)); put(block(19.6, Y + 2.2, 55, 2.4, 1.8, 2.2, LEAD, 0.85)); { const C = block(19.6, Y + 4, 54, 0.7, 0.7, 11, YELLOW, 1); for (let i = 0; i < C.p.length; i += 3) C.p[i + 1] += (C.p[i + 2] - 59.5) * -0.24; put(C); }
    const JACKET = [[0.5, 0.36, 0.02], [0.05, 0.26, 0.07], [0.42, 0.035, 0.03], [0.05, 0.08, 0.34], [0.5, 0.5, 0.48], [0.2, 0.09, 0.03]];
    [[15.4, -51], [15.8, -48.8], [2.6, -52], [17.2, -58], [16.8, -36], [19, -26], [20, -10], [18.6, 2], [18.9, 14], [19.3, 47], [17.8, 60], [18.6, 90], [17, 108], [15.6, 122], [-36.5, 24], [-36, 27.4], [-34.6, 22.8], [-29.8, 66], [-3.6, -108], [-3, -91]].forEach(([x, z], i) => { put(block(x, Y, z, 0.42, 0.85, 0.34, [0.03, 0.035, 0.06], 1.1)); put(block(x, Y + 0.85, z, 0.58, 0.66, 0.36, JACKET[i % 6], 0.86)); put(block(x, Y + 1.5, z, 0.3, 0.32, 0.32, JACKET[i % 6], 0.8)); });
    const P = new Piece(); for (const s of [1, -1]) { for (let z = -92; z < 128; z += 5.4) { if ((Math.round(z * 3) % 7) < 2) continue; const x = sideAt(z + 0.45, 6.8, s) + 0.07; face(P, s, s * x, 6.5, 7.2, z, z + 0.9, WARM); } 
      // (a rubbing strake; the anchors are among the fittings: src/carrier-deck-shape.js)
      for (let z = -30; z < 84; z += 19) { const b = z + 19; put(bar([s * sideAt(z, 3.8, s), 3.8, z], [s * sideAt(b, 3.8, s), 3.8, b], 0.28, LEAD)); } } put(P, 1);
    // bombs and missiles on their trolleys in the lee of the island, wheel chocks and hoses, a row of fire bottles at its foot
    for (let k = 0; k < 6; k++) { const x = 19.2 + (k % 2) * 1.6, z = -2.5 - Math.floor(k / 2) * 0 + (k > 3 ? 62 : k > 1 ? 56.6 : 0) + (k % 2) * 0.6; put(block(x, Y + 0.15, z, 1, 0.3, 3, YELLOW)); for (const q of [-0.26, 0.26]) put(block(x + q, Y + 0.45, z, 0.34, 0.34, 3.2, k % 3 ? WHITE : [0.16, 0.19, 0.12], 0.8)); }
    for (let k = 0; k < 7; k++) put(block(21.2, Y, 12 + k * 1.1, 0.4, 1.2, 0.4, [0.42, 0.03, 0.02], 0.7));
    { const Q = new Piece(); for (const x of [-9, 0, 9]) Q.quad([x + 3.4, 15.6, 150.04], [x - 3.4, 15.6, 150.04], [x - 3.4, 10.4, 150.04], [x + 3.4, 10.4, 150.04], DARK); put(Q); } { const G = new Piece(); G.quad([1.9, 14.8, 150.2], [-1.9, 14.8, 150.2], [-1.9, 14.2, 150.2], [1.9, 14.2, 150.2], WARM); put(G, 1.2); }
  }
  yield;
  // (what is left out when DECK's close-up is drawn comes last: userData.plain is where to stop then)
  const all = merge([...out, ...plain]); all.userData.plain = all.index.count - plain.reduce((n, P) => n + P.i.length, 0); return all;
}
// What moves, for the fight's instanced meshes: the radar, a panel of the blast shield (hinged at its foot), a length of wire
// (from the middle of one end, 1 m along -Z, to be stretched)
export function buildCarrierPiece(what) {
  const o = [];
  if (what === 'dish') { for (let k = -3; k <= 3; k++) o.push(block(k * 1.5, -1 + Math.abs(k) * 0.18, -0.09 * k * k, 1.4, 2.7 - Math.abs(k) * 0.36, 0.26, k % 2 ? CREAM : PALE)); o.push(block(0, 0.1, 0.6, 9, 0.35, 0.45, STEEL), block(0, -1.6, 0.4, 0.8, 1.8, 0.8, METAL), block(0, 0.1, -2.2, 0.3, 0.3, 2.8, DARK)); }
  else if (what === 'shield') {          // a panel of the shield. Toward the engines: cooled plates in three rows, burnt black and brown where the flame strikes and bleached in the middle of it; behind: its frame and the arms that lift it
    const F = new Piece(), n = 6, m = 5, X = i => -1.75 + 3.5 * i / n, H = j => 0.02 + 4.0 * j / m, r = (i, j) => (Math.sin(i * 12.9 + j * 78.2) * 437.5 % 1 + 1) % 1;
    const at = (i, j) => { const x = X(i), y = H(j), hot = Math.exp(-((x / 1.5) ** 2) - ((y - 1.9) / 1.15) ** 2), pale = Math.exp(-((x / 0.8) ** 2) - ((y - 1.8) / 0.6) ** 2), g = (0.115 + 0.05 * (r(i, j) - 0.5)) * (1 - 0.95 * Math.min(1, hot * 1.25)) + 0.012 * pale; return [g * (1.02 + 0.22 * hot), g * (1 + 0.03 * hot), g * (1.02 - 0.16 * hot)]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = F.p.length / 3, seam = 0.045; for (const [a, b] of [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]]) { F.p.push(X(a), H(b) + (b === j ? seam : 0), -0.12); F.c.push(...at(a, b)); } F.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    o.push(block(0, 0, 0.02, 3.5, 4.02, 0.2, [0.045, 0.046, 0.048], 1), F);
    o.push(block(0, 4.0, 0, 3.5, 0.11, 0.24, [0.20, 0.145, 0.045], 1)); for (const x of [-0.875, 0.875]) o.push(block(x, 3.99, 0, 0.7, 0.13, 0.26, [0.035, 0.035, 0.034], 1));          // (its upper edge, striped, the yellow gone brown)
    for (const s of [-1, 0, 1]) o.push(block(s * 1.25, 0.2, 0.22, 0.16, 3.6, 0.22, GREY)); o.push(block(0, 1.9, 0.2, 3.4, 0.2, 0.18, GREY));
    for (const s of [-0.62, 0.62]) o.push(bar([s, 2.4, 0.2], [s, 0.3, 1.5], 0.11, STEEL));
  }
  else o.push(block(0, -0.04, -0.5, 0.09, 0.08, 1, METAL));
  for (const P of o) tag(P); const g = merge(o); g.deleteAttribute('aTag');
  return g;
}
