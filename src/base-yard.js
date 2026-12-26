// What makes the airfield's buildings believable close to: trusses, lamps and workshops inside the sheds, gutters, pipes, ladders and air plant on
// their walls, a fire station, two shelters of cast concrete across the runway, the fence with its gate and guard hut,
// and all the small things that lie about. Shapes only, into the same mesh as base-near.js (so no draw call of their own).
import { railing, GLOSS, PANE, CLEAR, SHEET, CAST, PLATE, CONCRETE, PALE, DOOR, STEEL, BLACK, GLASS, WHITE, YELLOW, ORANGE, RED, OLIVE, LIT } from './base-yard-kit.js';

const NET = -6, GREY = [0.30, 0.31, 0.31], BRICK = [0.23, 0.12, 0.085], WOOD = [0.24, 0.17, 0.09], ZINC = [0.34, 0.355, 0.36], DULL = [0.27, 0.045, 0.03];

// ---- small things, each at (u, v) of where the kit stands
const drum = (K, u, v, col) => K.turn(u, v, [[0.29, 0], [0.31, 0.3], [0.29, 0.32], [0.29, 0.88], [0, 0.86]], 8, col, GLOSS);
const cone = (K, u, v) => K.turn(u, v, [[0.17, 0.03], [0.115, 0.22]], 7, ORANGE).turn(u, v, [[0.115, 0.22], [0.085, 0.36]], 7, WHITE).turn(u, v, [[0.085, 0.36], [0.03, 0.62]], 7, ORANGE).box(u, v, 0, 0.035, 0.38, 0.38, BLACK);
const pallet = (K, u, v, h) => { for (const s of [-0.5, 0.5]) K.box(u, v + s, 0, 0.1, 1.2, 0.09, WOOD); for (let k = 0; k < 5; k++) K.face([u, -9, v], [[u - 0.575 + k * 0.25, 0.12, v - 0.55], [u - 0.425 + k * 0.25, 0.12, v - 0.55], [u - 0.425 + k * 0.25, 0.12, v + 0.55], [u - 0.575 + k * 0.25, 0.12, v + 0.55]], WOOD); if (h) K.block(u, v, 0.13, 0.13 + h, 1.05, 0.95, [0.20, 0.215, 0.14], 0, 0.03).box(u, v, 0.13 + h * 0.4, 0.15 + h * 0.4, 1.07, 0.97, BLACK).box(u, v, 0.13 + h * 0.75, 0.15 + h * 0.75, 1.07, 0.97, BLACK); };
const tyres = (K, u, v, n) => { for (let k = 0; k < n; k++) K.turn(u + 0.04 * Math.sin(k * 4), v + 0.04 * Math.cos(k * 7), [[0.34, k * 0.22], [0.4, k * 0.22 + 0.11], [0.34, k * 0.22 + 0.22], [0.2, k * 0.22 + 0.22]], 8, BLACK); };
const chest = (K, u, v, col = DULL) => { K.block(u, v, 0.16, 1.05, 0.9, 0.5, col, GLOSS, 0.03).box(u, v, 1.05, 1.08, 0.86, 0.46, BLACK); for (let k = 0; k < 5; k++) K.face([u, 0, v], [[u - 0.42, 0.355 + k * 0.155, v + 0.262], [u + 0.42, 0.355 + k * 0.155, v + 0.262], [u + 0.42, 0.375 + k * 0.155, v + 0.262], [u - 0.42, 0.375 + k * 0.155, v + 0.262]], BLACK).face([u, 0, v], [[u - 0.3, 0.33 + k * 0.155, v + 0.275], [u + 0.3, 0.33 + k * 0.155, v + 0.275], [u + 0.3, 0.348 + k * 0.155, v + 0.275], [u - 0.3, 0.348 + k * 0.155, v + 0.275]], ZINC); for (const s of [-0.35, 0.35]) K.box(u + s, v, 0, 0.16, 0.08, 0.3, BLACK); };
const steps = (K, u, v, n = 7) => { for (let k = 0; k < n; k++) K.box(u - k * 0.26, v, 0.24 + k * 0.26, 0.28 + k * 0.26, 0.3, 0.7, YELLOW, 0, true); const h = n * 0.26, e = u - (n - 1) * 0.26; for (const s of [-0.36, 0.36]) K.bar([u + 0.15, 0.1, v + s], [e, h, v + s], 0.06, YELLOW).bar([u + 0.15, 1.0, v + s], [e, h + 0.95, v + s], 0.045, YELLOW).bar([e - 0.9, h, v + s], [e - 0.9, 0, v + s], 0.06, YELLOW).bar([e - 0.9, h + 0.95, v + s], [e - 0.9, h, v + s], 0.045, YELLOW).bar([e, h + 0.95, v + s], [e - 0.9, h + 0.95, v + s], 0.045, YELLOW); K.box(e - 0.45, v, h - 0.04, h + 0.02, 1.0, 0.76, STEEL, 0, true); };
const jack = (K, u, v, h) => { K.turn(u, v, [[0.12, 0.1], [0.12, h * 0.6], [0.07, h * 0.6], [0.07, h], [0.13, h + 0.02], [0, h + 0.05]], 8, YELLOW, GLOSS); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; K.bar([u, h * 0.55, v], [u + Math.cos(a) * 0.75, 0.06, v + Math.sin(a) * 0.75], 0.07, YELLOW).box(u + Math.cos(a) * 0.75, v + Math.sin(a) * 0.75, 0, 0.05, 0.22, 0.22, STEEL); } };
const extinguisher = (K, u, v) => K.turn(u, v, [[0.13, 0.1], [0.13, 0.75], [0.05, 0.86], [0, 0.88]], 9, RED, GLOSS).bar([u - 0.2, 0.12, v], [u - 0.35, 1.05, v], 0.04, STEEL).turn(u - 0.12, v + 0.15, [[0.1, 0], [0.1, 0.1]], 6, BLACK);
const fanBox = (K, u, v, y, s = 1) => { K.block(u, v, y, y + 1.1 * s, 1.5 * s, 1.0 * s, [0.42, 0.42, 0.4], 0, 0.04).turn(u, v, [[0.4 * s, y + 1.1 * s], [0.4 * s, y + 1.2 * s], [0.36 * s, y + 1.2 * s], [0.36 * s, y + 1.12 * s], [0, y + 1.12 * s]], 12, BLACK); for (let k = 0; k < 5; k++) K.box(u, v + 0.505 * s, y + (0.2 + k * 0.15) * s, y + (0.26 + k * 0.15) * s, 1.2 * s, 0.02, BLACK); };
const caged = (K, u, v, y0, y1, out) => {                    // a ladder up a wall, standing off it toward `out` (+1 or -1 along v), with hoops round it
  for (const s of [-0.22, 0.22]) K.bar([u + s, y0, v + out * 0.2], [u + s, y1, v + out * 0.2], 0.05, YELLOW); for (let y = y0 + 0.3; y < y1; y += 0.42) K.bar([u - 0.22, y, v + out * 0.2], [u + 0.22, y, v + out * 0.2], 0.035, YELLOW);
  for (let y = y0 + 2.4; y < y1; y += 1.5) { let p = null; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI, q = [u + Math.cos(a) * 0.36, y, v + out * (0.2 + Math.sin(a) * 0.65)]; if (p) K.bar(p, q, 0.04, YELLOW); p = q; } }
};
const wallLamp = (K, u, v, y) => K.bar([u, y, v], [u, y + 0.15, v + 0.4], 0.05, STEEL).turn(u, v + 0.45, [[0.22, y + 0.02], [0.08, y + 0.16], [0, y + 0.18]], 8, STEEL).turn(u, v + 0.45, [[0, y - 0.04], [0.1, y], [0.12, y + 0.03]], 8, LIT, 1);

// ---- a shed's inside and what hangs on its walls. (u, v) its middle; ARCH: its outline as [u, y] pairs
export function dressShed(K, u, v, n, ARCH) {
  const f = v + 22, b = v - 22, arch = x => { for (let k = 0; k < ARCH.length - 1; k++) if (x <= ARCH[k + 1][0] + 1e-6) { const [a, y] = ARCH[k], [c, z] = ARCH[k + 1]; return y + (z - y) * Math.min(1, Math.max(0, (x - a) / Math.max(c - a, 1e-6))); } return 0; };
  K.at(); K.inside = 0.16;
  if (n !== 3) {                                             // (the third shed is shut: nobody sees in)
  for (const z of [b + 7, b + 18, b + 29]) {                 // roof trusses: a straight bar, the arch, zigzags between
    const N = 8, xs = Array.from({ length: N + 1 }, (_, k) => -25 + k * 50 / N); K.bar([u - 26.5, 12.35, z], [u + 26.5, 12.35, z], 0.2, STEEL);
    for (let k = 0; k < N; k++) { const top = x => Math.max(12.4, arch(x) * 0.975 - 0.25); K.bar([u + xs[k], top(xs[k]), z], [u + xs[k + 1], top(xs[k + 1]), z], 0.2, STEEL); const m = (xs[k] + xs[k + 1]) / 2; if (top(m) > 12.7) K.bar([u + xs[k], k % 2 ? top(xs[k]) : 12.35, z], [u + xs[k + 1], k % 2 ? 12.35 : top(xs[k + 1]), z], 0.12, STEEL); }
    for (const s of [-1, 1]) K.box(u + s * 27.4, z, 0, 10, 0.35, 0.35, STEEL).box(u + s * 27.4, z, 0.0, 1.1, 0.42, 0.42, YELLOW);
  }
  for (const x of [-15, 0, 15]) for (const z of [-12, 1, 14]) for (const s of [-2.6, 2.6]) K.bar([u + x, 12.5, v + z + s], [u + x, Math.max(12.6, arch(x) * 0.97), v + z + s], 0.03, BLACK);
  // along the back wall: cupboards, a bench with a vice, racks, a chalked board, lagged pipes; down the sides what one keeps in a shed
  K.log([u - 26.6, 9.4, b + 0.9], [u + 26.6, 9.4, b + 0.9], 0.28, 9, ZINC); K.log([u - 26.6, 8.7, b + 0.75], [u + 26.6, 8.7, b + 0.75], 0.09, 6, DULL);
  for (const x of [-20, 12]) { K.box(u + x, b + 1.1, 0.88, 0.96, 5, 0.9, WOOD, 0, true); for (const s of [-2.3, 0, 2.3]) K.box(u + x + s, b + 1.1, 0, 0.88, 0.1, 0.8, STEEL); K.box(u + x, b + 0.6, 1.2, 2.5, 4.8, 0.08, [0.36, 0.38, 0.36]); for (let k = 0; k < 9; k++) K.box(u + x - 2 + k * 0.5, b + 0.67, 1.45, 1.85 + 0.3 * Math.sin(k * 5), 0.07, 0.05, k % 3 ? ZINC : RED); }
  for (const x of n === 1 ? [3.4] : [-3, 3.4]) { for (const s of [-2, 0, 2]) K.box(u + x + s, b + 1, 0, 3.2, 0.1, 1.0, [0.06, 0.12, 0.28]); for (let y = 0.4; y < 3.3; y += 0.95) { K.box(u + x, b + 1, y, y + 0.06, 4.1, 1.0, ORANGE, 0, true); for (let k = 0; k < 5; k++) if ((k + n + (y * 2 | 0)) % 4) K.box(u + x - 1.7 + k * 0.82, b + 1, y + 0.06, y + 0.35 + 0.3 * Math.abs(Math.sin(k * 3 + y * 5)), 0.6, 0.7, [WOOD, OLIVE, GREY, [0.12, 0.16, 0.22]][(k * 3 + (y * 3 | 0)) % 4]); } }
  for (const [x, z, c] of [[-26, -8, 0], [-26, -6.6, 1], [-26, 3, 0], [26, -9, 1]]) chest(K, u + x, v + z, c ? [0.05, 0.10, 0.2] : DULL);
  for (const [x, z] of [[25.8, 2], [25.2, 2.7], [25.9, 3.3], [-25.8, 9]]) drum(K, u + x, v + z, x > 0 ? [0.05, 0.1, 0.18] : DULL);
  if (n === 2) tyres(K, u + 25.6, v - 3, 4); tyres(K, u + 24.7, v - 3.3, 3); pallet(K, u - 25, v + 13, 1.1); pallet(K, u + 25, v + 12, 0.9); extinguisher(K, u - 23, v + 16); extinguisher(K, u + 23, v + 16);
  // paint on the floor: the way in, the edge of where one walks
  for (const s of [-1, 1]) K.face([u, -9, v], [[u + s * 21.9, 0.055, b + 4], [u + s * 22.05, 0.055, b + 4], [u + s * 22.05, 0.055, f - 1], [u + s * 21.9, 0.055, f - 1]], YELLOW); K.face([u, -9, v], [[u - 0.08, 0.055, b + 8], [u + 0.08, 0.055, b + 8], [u + 0.08, 0.055, f - 1], [u - 0.08, 0.055, f - 1]], YELLOW);
  if (n === 2) { steps(K, u + 4.6, v + 6.5); jack(K, u - 2.4, v - 3.4, 1.7); jack(K, u + 2.4, v - 3.4, 1.7); jack(K, u, v + 5.6, 1.5); chest(K, u + 6.5, v + 2.5); chest(K, u - 6.8, v - 2, [0.05, 0.10, 0.2]); K.bar([u - 7, 0, v + 5], [u - 7, 2.2, v + 5], 0.06, YELLOW).block(u - 7, v + 5.05, 2.0, 2.5, 0.8, 0.12, STEEL).box(u - 7, v + 5.12, 2.06, 2.44, 0.7, 0.02, LIT, 0.9); }
  }
  K.inside = 1;
  // outside: gutters and downpipes, bollards at the corners of the door, a ladder up the side, air plant, a cable box, pipes, a lamp over the side door
  for (const s of [-1, 1]) {
    K.bar([u + s * 30.25, 8.2, b], [u + s * 30.25, 8.2, f], 0.16, ZINC); for (const z of [b + 3, v, f - 2]) K.log([u + s * 30.35, 0.1, z], [u + s * 30.35, 8.2, z], 0.08, 6, ZINC);
    for (const z of [1.6, 3.4]) K.turn(u + s * 25.6, f + z, [[0.14, 0], [0.14, 0.95], [0.1, 1.05], [0, 1.08]], 9, YELLOW).turn(u + s * 25.6, f + z, [[0.143, 0.5], [0.143, 0.7]], 9, BLACK);
    K.block(u + s * 27.2, f + 0.35, 0.9, 2.1, 1.1, 0.5, GREY, 0, 0.03).box(u + s * 27.2, f + 0.61, 1.0, 2.0, 0.9, 0.02, [0.36, 0.37, 0.36]).box(u + s * 27.2, f + 0.63, 1.6, 1.85, 0.25, 0.02, YELLOW); K.log([u + s * 27.2, 2.1, f + 0.3], [u + s * 27.2, 10.8, f + 0.3], 0.05, 6, GREY); wallLamp(K, u + s * 28.3, f + 0.1, 3.4);
    K.face([u, 5, v], [[u + s * 24.8 - 0.9, 5.2, f + 0.65], [u + s * 24.8 + 0.9, 5.2, f + 0.65], [u + s * 24.8 + 0.9, 6.4, f + 0.65], [u + s * 24.8 - 0.9, 6.4, f + 0.65]], WHITE).face([u, 5, v], [[u + s * 24.8 - 0.7, 5.35, f + 0.67], [u + s * 24.8 + 0.7, 5.35, f + 0.67], [u + s * 24.8 + 0.7, 5.6, f + 0.67], [u + s * 24.8 - 0.7, 5.6, f + 0.67]], RED);
  }
  for (const k of [0, 1, 2]) K.box(u, f + 0.36 + k * 0.42, 0.0, 0.045, 58, 0.09, STEEL);                                         // the rails the doors run on
  caged(K, u - 28.6, f + 0.1, 0.3, 10.4, 1); fanBox(K, u + 41, v - 9, 0.1, 1.3); fanBox(K, u + 41, v - 5.5, 0.1, 1.3); K.log([u + 39.6, 3.4, v - 9], [u + 41, 3.4, v - 9], 0.2, 8, ZINC).log([u + 41, 1.5, v - 9], [u + 41, 3.5, v - 9], 0.2, 8, ZINC);
  wallLamp(K, u + 35, v + 11.1, 3.0); drum(K, u + 40.4, v + 9, [0.05, 0.1, 0.18]); drum(K, u + 40.3, v + 9.8, DULL); pallet(K, u + 41, v + 6.5, 0.8); tyres(K, u + 40.6, v + 4.6, 3);
  for (const z of [-8, 4]) K.turn(u, v + z, [[0.45, 15.9], [0.45, 16.6], [0.75, 16.8], [0.75, 17.2], [0, 17.5]], 9, ZINC);          // round cowls on the ridge
}

// ---- the fire station beside the tower: two bays, their doors up, hoses on a rack, a drill tower
export function fireStation(K) {
  K.at(95.5, -168); K.cast(95.5, -168, 11, 7, 6.4); const W = 11, D = 7;
  K.box(0, -D + 0.2, 0, 6, 2 * W, 0.4, BRICK, CAST).box(-W + 0.2, 0, 0, 6, 0.4, 2 * D, BRICK, CAST).box(W - 0.2, 0, 0, 6, 0.4, 2 * D, BRICK, CAST); K.box(0, 0, 6, 6.5, 2 * W + 0.8, 2 * D + 0.8, CONCRETE, CAST, true); K.box(0, D - 0.2, 4.7, 6, 2 * W, 0.45, RED, GLOSS);
  for (const x of [-W + 0.6, 0, W - 0.6]) K.box(x, D - 0.2, 0, 4.7, 1.2, 0.5, WHITE, CAST).box(x, D + 0.08, 0, 1.1, 1.24, 0.06, YELLOW); for (const x of [-5.2, 5.2]) K.box(x, D - 0.4, 4.0, 4.75, 9.2, 0.3, DOOR, SHEET);
  K.inside = 0.16; K.face([0, -9, 0], [[-W + 0.4, 0.05, -D + 0.4], [W - 0.4, 0.05, -D + 0.4], [W - 0.4, 0.05, D], [-W + 0.4, 0.05, D]], [0.22, 0.22, 0.21], CAST); K.face([0, 90, 0], [[-W + 0.4, 5.95, -D + 0.4], [W - 0.4, 5.95, -D + 0.4], [W - 0.4, 5.95, D], [-W + 0.4, 5.95, D]], PALE); K.face([0, 3, -30], [[-W, 0, -D + 0.45], [W, 0, -D + 0.45], [W, 6, -D + 0.45], [-W, 6, -D + 0.45]], PALE);
  for (const s of [-1, 1]) K.face([s * 40, 3, 0], [[s * (W - 0.45), 0, -D], [s * (W - 0.45), 0, D], [s * (W - 0.45), 6, D], [s * (W - 0.45), 6, -D]], PALE); for (const x of [-7.5, -2.8, 2.8, 7.5]) K.box(x, 0, 5.7, 5.85, 0.3, 6, LIT, 1, true);
  for (let k = 0; k < 12; k++) K.box(-9.4 + k * 0.62, -D + 0.8, 0.9, 1.9, 0.34, 0.35, k % 3 ? [0.10, 0.10, 0.09] : [0.55, 0.42, 0.06]).turn(-9.4 + k * 0.62, -D + 0.8, [[0.14, 1.95], [0.13, 2.08], [0, 2.16]], 8, [0.6, 0.5, 0.05], GLOSS); K.box(3.5, -D + 0.9, 0, 2, 5, 0.7, DULL);
  K.inside = 1; K.box(W + 2.2, -4.6, 0, 11, 3.2, 3.2, BRICK, CAST).box(W + 2.2, -4.6, 11, 11.4, 3.8, 3.8, CONCRETE, CAST, true); for (const y of [3, 6, 9]) K.box(W + 2.2, -2.98, y, y + 1.4, 1.1, 0.06, GLASS, PANE); K.cast(W + 2.2, -4.6, 1.6, 1.6, 11);
  K.face([0, -9, 0], [[-W, 0.05, D], [W, 0.05, D], [W, 0.05, D + 11.5], [-W, 0.05, D + 11.5]], [0.29, 0.285, 0.26], CAST); K.figure(1, -5.2, 5.35, D + 0.06, 0.9, WHITE).figure(2, 5.2, 5.35, D + 0.06, 0.9, WHITE); wallLamp(K, 0, D + 0.05, 4.9); fanBox(K, -6, -2, 6.5); K.turn(4, -3, [[0.06, 6.5], [0.04, 10.5]], 5, WHITE); K.box(W + 0.12, 2, 0.2, 2.3, 0.1, 1.1, DULL); for (const [x, z] of [[-9.6, 8.4], [9.8, 8.2]]) cone(K, x, z);
}

// ---- a hardened shelter across the runway: a thick arch of cast concrete, steel doors standing open, a lamp inside. Its mouth is toward -v
export function shelter(K, u, v, n, shut) {
  K.at(u, v, Math.PI); K.cast(u, v, 12, 15, 8.4);           // (turned, so that its mouth is at its own +v)
  const N = 20, R = (r, h) => Array.from({ length: N + 1 }, (_, k) => { const t = Math.PI * (1 - k / N), c = Math.cos(t), s = Math.sin(t); return [r * Math.sign(c) * Math.abs(c) ** 0.7, h * s ** 0.8]; }), o = R(12.5, 8.6), i = R(10.6, 7.3);
  for (let k = 0; k < N; k++) {
    const [a, b, c, d] = [o[k], o[k + 1], i[k], i[k + 1]]; K.inside = 1; K.face([0, 0, 0], [[a[0], a[1], -14], [b[0], b[1], -14], [b[0], b[1], 14], [a[0], a[1], 14]], [0.30, 0.295, 0.26], CAST).face([0, 3, 0], [[a[0], a[1], 14], [b[0], b[1], 14], [d[0], d[1], 14], [c[0], c[1], 14]], CONCRETE, CAST).face([0, 3, 0], [[a[0], a[1], -14], [b[0], b[1], -14], [b[0], 0, -14], [a[0], 0, -14]], CONCRETE, CAST);
    if (shut) continue;
    K.inside = 0.16; K.face([0, 60, 0], [[c[0], c[1], -13.6], [d[0], d[1], -13.6], [d[0], d[1], 14], [c[0], c[1], 14]], [0.33, 0.33, 0.31], CAST).face([0, 3, -40], [[c[0], c[1], -13.5], [d[0], d[1], -13.5], [d[0], 0, -13.5], [c[0], 0, -13.5]], [0.33, 0.33, 0.31], CAST);
  }
  if (!shut) { K.face([0, -9, 0], [[-10.5, 0.045, -13.6], [10.5, 0.045, -13.6], [10.5, 0.045, 14], [-10.5, 0.045, 14]], [0.24, 0.24, 0.23], CAST); for (const x of [-4.5, 4.5]) for (const z of [-8, 0, 8]) K.box(x, z, 6.0, 6.15, 0.25, 2.6, LIT, 1, true); chest(K, -8.5, -4); chest(K, 8.6, 1, [0.05, 0.10, 0.2]); drum(K, 8.8, 3, DULL); }
  K.inside = 1; const D = shut ? 5.3 : 15.6; for (const s of [-1, 1]) { K.box(s * D, 14.7, 0, 7.2, shut ? 10.6 : 9.4, 0.5, [0.185, 0.20, 0.13], PLATE); for (const x of [-4, 0, 4]) K.box(s * D + x, 15.02, 0, 7.2, 0.3, 0.16, STEEL); for (const y of [1.6, 5.4]) K.box(s * D, 15.0, y, y + 0.3, 9.4, 0.14, STEEL); K.box(s * 13.2, 10, 0, 2.2, 1.2, 7, CONCRETE, CAST); }
  // (the way from its mouth to the runway is painted on the ground: base-ground.js, fore)
  K.box(0, 14.9, 0, 0.05, 44, 0.12, STEEL).figure(n, 0, 7.95, 14.06, 0.75, WHITE); wallLamp(K, 0, 14.05, 7.35); fanBox(K, -15, 2, 0.05, 1.3); K.log([-15, 1.2, 0], [-11.6, 3.6, 0], 0.3, 8, ZINC); for (const [x, z] of [[-6, 17], [6, 17.2], [-6, 24], [6, 24]]) cone(K, x, z);
}

// ---- what gathers round a shelter, on one side of it: nothing that is worked in stands on bare grass. (k: 0 to 3, which one; no two have the same)
const bin = (K, u, v, col, a = 0) => { const c = Math.cos(a), s = Math.sin(a); const p = (a2, b2, y) => [u + a2 * c - b2 * s, y, v + a2 * s + b2 * c]; for (let q = 0; q < 4; q++) { const [d, e] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][q], [f, g] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][q]; K.face([u, 0.5, v], [p(d * 0.28, e * 0.32, 0.06), p(f * 0.28, g * 0.32, 0.06), p(f * 0.36, g * 0.38, 0.98), p(d * 0.36, e * 0.38, 0.98)], col, GLOSS); } K.box(u, v, 0.98, 1.05, 0.78, 0.80, col, GLOSS); };
const reel = (K, u, v, r = 0.62) => { for (const s of [-0.34, 0.34]) K.log([u, r, v + s - 0.03], [u, r, v + s + 0.03], r, 10, WOOD); K.spin([u, r, v], [[-0.31, r * 0.72], [0.31, r * 0.72]], 9, BLACK); };
const board = (K, u, v, w, h, y, col, band2) => { for (const s of w > 0.9 ? [-1, 1] : [0]) K.box(u + s * w * 0.42, v, 0, y + h * 0.5, 0.06, 0.06, ZINC); K.box(u, v + 0.05, y - h / 2, y + h / 2, w, 0.03, col).face([u, y, v - 1], [[u - w * 0.42, y - h * 0.1, v + 0.07], [u + w * 0.42, y - h * 0.1, v + 0.07], [u + w * 0.42, y + h * 0.3, v + 0.07], [u - w * 0.42, y + h * 0.3, v + 0.07]], band2); };
const path = (K, u, v, su, sv, col = [0.235, 0.228, 0.205]) => K.face([u, -9, v], [[u - su / 2, 0.04, v - sv / 2], [u + su / 2, 0.04, v - sv / 2], [u + su / 2, 0.04, v + sv / 2], [u - su / 2, 0.04, v + sv / 2]], col, CAST);
export function round(K, u, v, k) {
  K.at(u, v, Math.PI); const s = k % 2 ? 1 : -1, x = q => s * q;
  // a path of slabs from the forecourt to the side door and on to a hut with the generator in it, its pipe and its cables into the arch
  path(K, x(16.4), 9.0, 1.6, 12.6); path(K, x(18.6), 1.4, 6.0, 5.2); path(K, x(14.2), 2.2, 3.0, 1.3);
  K.cast(u - x(19), v - 0.6, 2.1, 1.6, 2.8); K.box(x(19), 0.6, 0, 2.7, 4.2, 3.2, k === 2 ? BRICK : CONCRETE, CAST).box(x(19), 0.6, 2.7, 2.92, 4.7, 3.7, [0.30, 0.30, 0.28], CAST, true).box(x(18.2), 2.23, 0.05, 2.1, 1.0, 0.08, k === 1 ? DULL : DOOR, SHEET); for (let j = 0; j < 5; j++) K.box(x(20.2), 2.23, 1.2 + j * 0.16, 1.28 + j * 0.16, 1.0, 0.06, BLACK);
  K.turn(x(20.4), -0.3, [[0.09, 2.9], [0.09, 4.2], [0.13, 4.25], [0.13, 4.4]], 7, [0.16, 0.10, 0.07]); K.log([x(16.9), 0.35, -0.4], [x(12.4), 0.35, -0.4], 0.09, 6, ZINC).log([x(16.9), 0.62, -0.4], [x(12.2), 0.62, -0.4], 0.05, 5, BLACK); wallLamp(K, x(18.2), 2.25, 2.35);
  // bins, a board with what is forbidden, the point for fires, a lamp on its post, something left over from the last job
  bin(K, x(16.0), 4.3, [0.05, 0.10, 0.06]); bin(K, x(16.9), 4.2, k === 1 ? [0.06, 0.09, 0.16] : [0.09, 0.095, 0.10]); if (k !== 2) bin(K, x(17.8), 4.35, [0.05, 0.10, 0.06]);
  board(K, x(12.6), 16.6, 1.1, 0.8, 1.5, WHITE, DULL); board(K, x(-12.2), 16.9, 0.62, 0.62, 1.65, YELLOW, BLACK); K.turn(x(15.2), 15.6, [[0.10, 0], [0.055, 5.6]], 6, ZINC).box(x(14.7), 15.6, 5.52, 5.64, 1.3, 0.12, ZINC).box(x(14.2), 15.6, 5.44, 5.52, 0.6, 0.2, LIT, 1, true); K.cast(u - x(15.2), v - 15.6, 0.12, 0.12, 5.6);
  K.box(x(-11.4), 15.3, 0.7, 1.75, 1.0, 0.06, DULL).box(x(-11.4), 15.3, 0, 0.7, 0.08, 0.06, STEEL); extinguisher(K, x(-11.7), 15.6); K.turn(x(-11.1), 15.55, [[0.14, 0.02], [0.17, 0.3]], 8, DULL, GLOSS);
  if (k === 0) { reel(K, x(14.6), 7.6); reel(K, x(14.7), 9.0, 0.5); pallet(K, x(19.6), 4.7, 0.7); }
  if (k === 1) { for (const q of [0, 1, 2]) K.block(x(-14.6), 13 - q * 2.3, 0, 0.85, 0.55, 2.0, CONCRETE, CAST, 0.08); tyres(K, x(14.5), 8.2, 4); drum(K, x(14.6), 9.3, [0.05, 0.10, 0.18]); }
  if (k === 2) { pallet(K, x(14.7), 8.0, 1.0); pallet(K, x(14.8), 9.7, 0.5); reel(K, x(20.4), 4.9, 0.7); }
  if (k === 3) { for (let j = 0; j < 5; j++) K.log([x(13.6), 0.10 + 0.17 * (j % 2), 6 + 0.09 * j], [x(14.9), 0.10 + 0.17 * (j % 2), 10.5 + 0.09 * j], 0.075, 6, ZINC); drum(K, x(14.4), 5.2, DULL); drum(K, x(15.05), 5.4, [0.05, 0.10, 0.18]); }
  for (const z of [18, 24]) K.turn(-11.9, z, [[0.07, 0], [0.07, 0.8], [0, 0.84]], 6, WHITE).turn(11.9, z, [[0.07, 0], [0.07, 0.8], [0, 0.84]], 6, WHITE);
  K.at();
}
// between the sheds and behind them: a yard that is used
export function betweenSheds(K) {
  K.at();
  for (const [u, k] of [[-160, 0], [-80, 1]]) {
    path(K, u - 5.8, -176, 8.2, 44, [0.215, 0.21, 0.19]); for (let j = 0; j < 4; j++) bin(K, u - 8.9 + j * 0.92, -158.4, j % 3 ? [0.05, 0.10, 0.06] : [0.09, 0.095, 0.10]);
    // a cage of gas bottles against the wall, a skip half full, a reel, a bench where one smokes, a bucket
    for (const s of [0, 1.9]) K.box(u - 9.4, -163 - s, 0, 1.9, 0.06, 0.06, YELLOW).box(u - 8.4, -163 - s, 0, 1.9, 0.06, 0.06, YELLOW); K.box(u - 8.9, -163.95, 1.88, 1.94, 1.1, 2.0, YELLOW, 0, true); for (let j = 0; j < 4; j++) K.turn(u - 8.9 + 0.2 * (j % 2), -163.3 - j * 0.42, [[0.12, 0], [0.12, 1.25], [0.04, 1.42], [0, 1.5]], 7, j % 2 ? DULL : [0.30, 0.31, 0.32], GLOSS);
    if (k) K.hull([[u - 9.4, 0.1], [u - 6.2, 0.1], [u - 5.4, 1.35], [u - 10.0, 1.35]], 0.9, 0.04, [0.42, 0.27, 0.03], GLOSS, -170.5).box(u - 7.7, -170.5, 1.25, 1.42, 4.1, 1.5, WOOD); else { reel(K, u - 8.6, -169.2, 0.8); reel(K, u - 8.5, -170.8, 0.8); pallet(K, u - 8.7, -173, 1.2); }
    K.box(u - 3.4, -157.2, 0.42, 0.47, 1.9, 0.36, WOOD, 0, true).box(u - 4.2, -157.2, 0, 0.42, 0.08, 0.3, CONCRETE).box(u - 2.6, -157.2, 0, 0.42, 0.08, 0.3, CONCRETE).turn(u - 2.1, -157.1, [[0.11, 0], [0.14, 0.28]], 7, DULL); board(K, u - 6.2, -153.4, 1.3, 0.8, 1.6, WHITE, k ? [0.04, 0.10, 0.22] : DULL);
  }
  // the way from the offices to the fire station and the huts, lamps along it, bicycles' rail, a board with the day's orders
  path(K, 64, -158.4, 40, 2.0); path(K, 83.4, -163, 1.6, 9); for (const u of [58, 76]) K.turn(u, -156.8, [[0.07, 0], [0.045, 3.6]], 6, ZINC).turn(u, -156.8, [[0.05, 3.6], [0.17, 3.68], [0.17, 3.9], [0, 4.0]], 8, LIT, 1);
  board(K, 72, -160.2, 1.5, 0.95, 1.5, [0.10, 0.14, 0.09], WHITE); for (let j = 0; j < 5; j++) K.bar([50 + j * 0.7, 0, -156.2], [50 + j * 0.7, 0.75, -156.2], 0.05, ZINC).bar([50 + j * 0.7, 0.75, -156.2], [50.35 + j * 0.7, 0.75, -156.2], 0.05, ZINC);
}

// ---- the fence round it all, a gate with a hut and a barrier
export const fenceJobs = K => {
  // (the posts first and then the netting between them: the other way round the netting, though one sees through it, had hidden all but their tops)
  const run = (a, b) => () => { K.at(); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 6), x = (b[0] - a[0]) / n, z = (b[1] - a[1]) / n, nx = -z / 6, nz = x / 6; for (const nets of [0, 1]) for (let k = 0; k < n; k++) { const u = a[0] + x * k, v = a[1] + z * k, w = 0.03 * Math.sin(k * 3.7); if (!nets) for (const [p, q] of [[0.045, 0], [0, 0.045]]) K.face([u, 1, v - 40], [[u - p, 0, v - q], [u + p, 0, v + q], [u + p + nx * 0.4, 2.98, v + q + nz * 0.4], [u - p + nx * 0.4, 2.98, v - q + nz * 0.4]], GREY); if (!nets) continue; K.face([u, 1.3, v - 40], [[u, 0.05, v], [u + x, 0.05, v + z], [u + x, 2.55 + w, v + z], [u, 2.55 - w, v]], [0.17, 0.18, 0.18], NET); for (const q of [1]) K.face([u, 0, v - 40], [[u + nx * 0.4 * q, 2.6 + 0.37 * q, v + nz * 0.4 * q], [u + x + nx * 0.4 * q, 2.6 + 0.37 * q, v + z + nz * 0.4 * q], [u + x + nx * 0.4 * q, 2.63 + 0.37 * q, v + z + nz * 0.4 * q], [u + nx * 0.4 * q, 2.63 + 0.37 * q, v + nz * 0.4 * q]], GREY, NET); } };
  return [run([-420, 142], [0, 142]), run([0, 142], [560, 142]), run([-345, -104], [-345, -160]), run([-345, -170], [-345, -212]), run([-345, -212], [30, -212]), run([30, -212], [290, -212]), run([290, -212], [290, -104]),
    () => {                                                  // the gate: a hut, a striped barrier, a sign, a lamp
      K.at(); K.face([-300, -9, -165], [[-400, 0.05, -168.4], [-246, 0.05, -168.4], [-246, 0.05, -161.6], [-400, 0.05, -161.6]], [0.15, 0.15, 0.15], CAST).face([-250, -9, -150], [[-252, 0.05, -162], [-245, 0.05, -162], [-245, 0.05, -149], [-252, 0.05, -149]], [0.15, 0.15, 0.15], CAST);
      K.at(-341, -174); K.block(0, 0, 0, 0.18, 4.2, 3.4, CONCRETE, CAST, 0.04).box(0, 0, 0.18, 1.05, 3.2, 2.4, WHITE).box(-1.0, 0, 1.0, 1.1, 0.7, 1.8, WOOD).turn(-0.3, 0.2, [[0.18, 0.9], [0.22, 1.45], [0.09, 1.52], [0.11, 1.65], [0, 1.78]], 7, [0.06, 0.07, 0.05]); K.box(0, 0, 1.05, 2.35, 3.1, 2.3, GLASS, CLEAR); for (const [x, z] of [[-1.55, -1.15], [1.55, -1.15], [-1.55, 1.15], [1.55, 1.15], [0, 1.15], [0, -1.15]]) K.box(x, z, 0.18, 2.4, 0.12, 0.12, WHITE); K.block(0, 0, 2.38, 2.62, 4.0, 3.2, ZINC, 0, 0.06).box(0, 0, 2.2, 2.26, 1.6, 0.2, LIT, 1, true); fanBox(K, 0.6, 0, 2.62, 0.5); K.cast(-341, -174, 2, 1.6, 2.6);
      K.box(-4, 3.2, 0, 1.05, 0.35, 0.35, RED); for (let k = 0; k < 9; k++) K.box(-4, 3.9 + k * 0.95, 0.92, 1.04, 0.07, 0.95, k % 2 ? WHITE : RED); K.box(-4, 12.6, 0, 1.0, 0.12, 0.12, STEEL).turn(3, 3, [[0.07, 0], [0.05, 6]], 6, STEEL).box(2.3, 3, 5.9, 6.02, 1.7, 0.25, STEEL).box(1.7, 3, 5.84, 5.9, 0.5, 0.2, LIT, 1, true); K.box(-3.6, -3.4, 0.9, 2.3, 0.08, 2.4, WHITE).box(-3.55, -3.4, 1.9, 2.2, 0.08, 2.2, RED).box(-3.6, -2.4, 0, 0.9, 0.08, 0.08, STEEL).box(-3.6, -4.4, 0, 0.9, 0.08, 0.08, STEEL);
      for (let k = 0; k < 5; k++) K.block(-7.5 + (k % 2) * 3, 2 + k * 2.2, 0, 0.8, 0.5, 1.9, CONCRETE, CAST, 0.08);
    }];
};

// ---- on the apron and round the buildings
export function clutter(K) {
  K.at(); for (const [u, v] of [[18, -121], [33, -108], [44, -121], [60, -108.5], [70, -122], [86, -108], [96, -122], [113, -108], [139, -108], [-203, -114], [-189, -112]]) cone(K, u, v);
  for (const [u, v] of [[36, -119], [62, -120], [88, -120], [114, -119], [-206, -125]]) extinguisher(K, u, v);
  for (const [u, v] of [[29.5, -119.5], [55.5, -110], [107, -112.5]]) chest(K, u, v);
  for (const [u, v, h] of [[-157, -150, 1.1], [-155, -150.4, 0.8], [-78, -150, 1.2], [76, -161, 1.0], [78, -161.4, 0.7], [120, -178, 1.1], [15, -162, 0.9]]) pallet(K, u, v, h);
  for (const [u, v] of [[-161, -150], [-160.2, -150.8], [-162, -151.2], [-80.6, -150.4], [-81.4, -150], [73, -160], [73.8, -160.6]]) drum(K, u, v, (u * 7 | 0) % 2 ? DULL : [0.05, 0.1, 0.18]);
  // cables on the concrete, from the carts that give power to the aircraft they feed, and a hose left lying: flat black lines that nobody has pulled straight
  for (const [a, b, bow] of [[[70, -113.6], [56, -113.2], 1.6], [[-204.6, -129.4], [-198.5, -121.5], -1.3], [[128, -122], [122.5, -114], 1.1], [[101, -138.5], [90, -126], 2.4]]) {
    const n = 11, at = t => { const w = Math.sin(t * Math.PI) * bow + 0.22 * Math.sin(t * 19 + a[0]) * Math.sin(t * Math.PI), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [a[0] + dx * t - dz / l * w, a[1] + dz * t + dx / l * w]; };
    for (let k = 0; k < n; k++) { const p = at(k / n), q = at((k + 1) / n), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / l * 0.06, z = (q[0] - p[0]) / l * 0.06; K.face([p[0], -9, p[1]], [[p[0] - x, 0.05, p[1] - z], [p[0] + x, 0.05, p[1] + z], [q[0] + x, 0.05, q[1] + z], [q[0] - x, 0.05, q[1] - z]], BLACK); }
  }
  // walls of cast concrete at the end of the line of aircraft: tall slabs with a splayed foot, no two quite in line
  for (let k = 0; k < 7; k++) { const u = 164 + k * 3.05, v = -116 + 0.09 * Math.sin(k * 5), h = 3.6 + 0.04 * Math.cos(k * 3); K.hull([[u - 1.48, 0], [u + 1.48, 0], [u + 1.48, h], [u - 1.48, h]], 0.18, 0.05, CONCRETE, CAST, v); K.hull([[u - 1.48, 0], [u + 1.48, 0], [u + 1.48, 0.5], [u - 1.48, 0.5]], 0.85, 0.3, CONCRETE, CAST, v); K.turn(u, v, [[0.05, h], [0.05, h + 0.14]], 5, STEEL); } K.cast(173, -116, 11, 0.5, 3.6);
  // two boxes of steel (containers) by the fuel yard, one with its door ajar, and a skip
  for (const [u, v, a, c] of [[178, -168, 0.06, DULL], [178.4, -172.4, 0.0, [0.05, 0.12, 0.2]], [-228, -205, 1.6, [0.16, 0.18, 0.09]]]) { K.at(u, v, a); K.cast(u, v, 3, 1.2, 2.6, 0, a); K.box(0, 0, 0.12, 2.6, 6.05, 2.4, c, SHEET); for (const x of [-3.02, 3.02]) for (const z of [-1.2, 1.2]) K.box(x, z, 0, 2.62, 0.14, 0.14, c, GLOSS); for (const y of [0.12, 2.55]) for (const z of [-1.21, 1.21]) K.box(0, z, y, y + 0.12, 6.05, 0.1, c, GLOSS); for (const z of [-0.9, -0.3, 0.3, 0.9]) K.bar([3.1, 0.2, z], [3.1, 2.5, z], 0.05, ZINC); }
  K.at();
}
