// The airfield's vehicles, each with its nose toward its own +u, standing at (0, 0): shapes only (base-yard-kit.js has the solids,
// base-crew.js says where they stand and which of them drive). About 700 to 1,400 triangles each.
import { wheel, wheels, railing, GLOSS, PANE, BEACON, STEEL, BLACK, GLASS, WHITE, YELLOW, ORANGE, RED, OLIVE, LIT } from './base-yard-kit.js';

const RUBBER = [0.028, 0.028, 0.03], CHROME = [0.5, 0.5, 0.49], AMBER = [0.75, 0.3, 0.02], TAIL = [0.55, 0.02, 0.015], BLUE = [0.05, 0.09, 0.16], CREAM = [0.55, 0.53, 0.46], ENGINE = [0.150, 0.020, 0.015], ENGINE2 = [0.175, 0.026, 0.019];      // (ENGINE: fire red as ten summers and the hangar's dust leave it; bright red looked like a toy)
// head lamps, tail lamps, a number plate, mirrors on arms
const front = (K, u, y, w, r = 0.12) => { for (const s of [-1, 1]) K.log([u - 0.04, y, s * w], [u + 0.03, y, s * w], r, 10, CHROME, GLOSS, LIT).face([u - 1, y, s * w], [[u + 0.035, y - r * 0.7, s * w - r * 0.7], [u + 0.035, y - r * 0.7, s * w + r * 0.7], [u + 0.035, y + r * 0.7, s * w + r * 0.7], [u + 0.035, y + r * 0.7, s * w - r * 0.7]], LIT, 0.9).box(u - 0.02, s * (w + 0.22), y - 0.05, y + 0.07, 0.06, 0.12, AMBER, 0.2); };
const back = (K, u, y, w) => { for (const s of [-1, 1]) K.box(u, s * w, y - 0.06, y + 0.06, 0.05, 0.2, TAIL, 0.7).box(u, s * (w - 0.22), y - 0.05, y + 0.05, 0.05, 0.12, AMBER, 0.15); K.box(u, 0, y - 0.05, y + 0.08, 0.03, 0.46, WHITE); };
const mirrors = (K, u, y, w) => { for (const s of [-1, 1]) K.bar([u, y - 0.2, s * w], [u + 0.18, y, s * (w + 0.22)], 0.035, BLACK).block(u + 0.2, s * (w + 0.26), y - 0.16, y + 0.2, 0.07, 0.2, BLACK); };
const beacon = (K, u, y, v, phase) => K.turn(u, v, [[0.1, y], [0.1, y + 0.05]], 8, BLACK).turn(u, v, [[0.075, y + 0.05], [0.08, y + 0.17], [0.05, y + 0.22], [0, y + 0.23]], 8, [0.9, 0.36, 0.02], BEACON + phase);
const guard = (K, u, v, r, w) => { for (let k = 0; k < 6; k++) { const a = 0.35 + k * 0.41, b = a + 0.41, R = r * 1.17, p = t => [u + Math.cos(t) * R, r + Math.sin(t) * R]; const [x0, y0] = p(a), [x1, y1] = p(b); K.face([u, r, v], [[x0, y0, v - w / 2], [x1, y1, v - w / 2], [x1, y1, v + w / 2], [x0, y0, v + w / 2]], RUBBER); } };
const stripes = (K, u, y0, y1, w, n = 8) => { for (let k = 0; k < n; k++) { const a = -w + k * 2 * w / n, b = a + 2 * w / n, s = (y1 - y0) * 0.6; K.face([u + 9, 0, 0].map((x, i) => (i ? 0 : u + (u < 0 ? 1 : -1))), [[u, y0, a], [u, y0, b], [u, y1, Math.min(w, b + s)], [u, y1, Math.min(w, a + s)]], k % 2 ? [0.6, 0.05, 0.03] : WHITE); } };
const glassQuad = (K, a, b, c, d, m) => K.face(m, [a, b, c, d], GLASS, PANE);
// a lorry's cab: slanted screen, side windows, door lines, grille, bumper, steps
const cab = (K, u, w, col, y0 = 0.75, top = 2.75, long = 1.9) => {
  const f = u + long / 2, b = u - long / 2, s = f - 0.34;
  K.hull([[b, y0], [f - 0.05, y0], [f, y0 + 0.12], [f, 1.62], [s, top - 0.1], [s - 0.15, top], [b + 0.06, top], [b, top - 0.08]], w, 0.08, col, GLOSS);
  glassQuad(K, [f - 0.018, 1.72, -w + 0.16], [f - 0.018, 1.72, w - 0.16], [s + 0.07, top - 0.2, w - 0.2], [s + 0.07, top - 0.2, -w + 0.2], [u, 1.9, 0]);
  K.bar([f - 0.0, 1.70, -0.02], [s + 0.09, top - 0.2, -0.02], 0.03, BLACK).bar([f + 0.03, 1.74, -0.5], [f - 0.1, 2.2, -0.05], 0.025, BLACK);
  for (const z of [-1, 1]) {
    glassQuad(K, [b + 0.45, 1.75, z * (w + 0.012)], [f - 0.32, 1.75, z * (w + 0.012)], [s - 0.12, top - 0.24, z * (w + 0.012)], [b + 0.45, top - 0.24, z * (w + 0.012)], [u, 2, 0]);
    for (const x of [b + 0.38, f - 0.24]) K.box(x, z * w, y0 + 0.1, 1.7, 0.02, 0.03, BLACK); K.box(b + 0.55, z * (w + 0.02), 1.45, 1.5, 0.18, 0.04, CHROME).box(u + 0.1, z * (w - 0.1), 0.42, 0.5, 0.7, 0.3, STEEL, 0, true);
  }
  K.block(f - 0.02, 0, y0 - 0.22, y0 + 0.12, 0.3, 2 * w + 0.08, [0.13, 0.13, 0.135]).box(f + 0.005, 0, 1.0, 1.42, 0.03, 1.25, BLACK); for (let k = 0; k < 4; k++) K.box(f + 0.025, 0, 1.04 + k * 0.1, 1.07 + k * 0.1, 0.02, 1.2, [0.3, 0.3, 0.3]);
  front(K, f + 0.02, 1.08, w - 0.26); mirrors(K, f - 0.35, 2.25, w);
};
export const RIDES = {
  bowser(K) {                                                // the fuel lorry: a tank with bands, a walkway on top, hoses and meters at its side
    K.block(-0.4, 0, 0.72, 0.98, 9.2, 0.9, STEEL); cab(K, 3.75, 1.2, OLIVE);
    const T = [[-4.55, 0], [-4.55, 0.55], [-4.42, 0.93], [-4.2, 1.0], [-2.9, 1.0], [-2.8, 1.0], [0.9, 1.0], [1.0, 1.0], [2.2, 1.0], [2.42, 0.93], [2.55, 0.55], [2.55, 0]], hoop = [0.06, 0.07, 0.035];
    for (let k = 0; k < T.length - 1; k++) { const [x0, r0] = T[k], [x1, r1] = T[k + 1], l = Math.hypot(x1 - x0, r1 - r0) || 1, nr = (x1 - x0) / l, nx = (r0 - r1) / l; let last = null; for (let i = 0; i <= 16; i++) { const t = i / 16 * 6.2832, c = Math.cos(t), s = Math.sin(t), n = [nx, c * nr, s * nr], e = [K.raw([x0, 1.98 + c * r0 * 0.94, s * r0 * 1.17], n, k === 4 || k === 6 ? hoop : OLIVE, GLOSS), K.raw([x1, 1.98 + c * r1 * 0.94, s * r1 * 1.17], n, k === 4 || k === 6 ? hoop : OLIVE, GLOSS)]; if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark();
    K.box(-1, 0, 2.92, 2.97, 6.2, 0.75, STEEL); railing(K, [[-4, -0.42], [2, -0.42]], 2.95, 0.7); for (const x of [-3, -1, 1]) K.turn(x, 0, [[0.3, 2.96], [0.3, 3.08], [0, 3.12]], 10, STEEL);
    for (const s of [-1, 1]) { K.block(0.6, s * 0.98, 0.55, 1.12, 1.9, 0.4, OLIVE, GLOSS).box(-0.9, s * 1.12, 0.62, 0.95, 0.7, 0.16, STEEL); K.box(-1, s * 1.22, 1.85, 2.1, 1.5, 0.02, YELLOW); guard(K, 3.5, s * 1.03, 0.52, 0.42); guard(K, -1.9, s * 1.03, 0.52, 0.42); guard(K, -3.15, s * 1.03, 0.52, 0.42); }
    K.spin([-0.45, 1.3, 1.12], [[-0.12, 0.3], [-0.12, 0.12], [0.12, 0.12], [0.12, 0.3]], 12, BLACK); for (let k = 0; k < 4; k++) K.turn(1.25 + k * 0.16, 1.2, [[0.045, 0.78], [0.045, 0.95], [0, 0.96]], 6, k % 2 ? RED : CHROME);
    for (const s of [-0.25, 0.25]) K.bar([-4.72, 0.8, s], [-4.62, 3.0, s], 0.05, YELLOW); for (let y = 1; y < 3; y += 0.32) K.bar([-4.7, y, -0.25], [-4.7, y, 0.25], 0.035, YELLOW);
    stripes(K, -4.86, 0.62, 0.95, 1.1); K.box(-4.78, 0, 0.6, 0.97, 0.12, 2.24, STEEL); back(K, -4.9, 1.05, 0.95); beacon(K, 3.5, 2.75, 0.7, 0.1);
    wheels(K, [[3.5, -1.05], [3.5, 1.05], [-1.9, -1.05], [-1.9, 1.05], [-3.15, -1.05], [-3.15, 1.05]], 0.52, 0.34, [0.15, 0.17, 0.1]);
  },
  tug(K) {                                                   // the low tractor that pushes aircraft back, with its bar
    K.hull([[-2.2, 0.42], [2.1, 0.42], [2.25, 0.6], [2.2, 1.0], [1.9, 1.12], [-0.3, 1.22], [-2.1, 1.22], [-2.25, 1.0]], 1.06, 0.07, YELLOW, GLOSS);
    K.hull([[-1.95, 1.2], [-0.25, 1.2], [-0.5, 2.18], [-0.65, 2.26], [-1.8, 2.26], [-1.95, 2.15]], 0.92, 0.05, YELLOW, GLOSS);
    glassQuad(K, [-0.25, 1.32, -0.78], [-0.25, 1.32, 0.78], [-0.47, 2.12, 0.76], [-0.47, 2.12, -0.76], [-1, 1.7, 0]); glassQuad(K, [-1.965, 1.4, -0.75], [-1.965, 1.4, 0.75], [-1.965, 2.1, 0.75], [-1.965, 2.1, -0.75], [-1, 1.7, 0]);
    for (const s of [-1, 1]) { glassQuad(K, [-1.75, 1.36, s * 0.932], [-0.42, 1.36, s * 0.932], [-0.6, 2.12, s * 0.932], [-1.75, 2.12, s * 0.932], [-1, 1.7, 0]); K.bar([-1.1, 1.3, s * 0.935], [-1.1, 2.15, s * 0.935], 0.04, BLACK).box(-0.6, s * 1.08, 0.46, 0.6, 2.0, 0.03, BLACK); }
    K.box(1.0, 0, 1.13, 1.17, 1.5, 1.4, BLACK); for (let k = 0; k < 6; k++) K.box(0.45 + k * 0.22, 0, 1.15, 1.2, 0.06, 1.2, STEEL);
    front(K, 2.23, 0.8, 0.75, 0.1); back(K, -2.27, 0.8, 0.85); stripes(K, 2.27, 0.44, 0.62, 0.9, 8); beacon(K, -1.2, 2.26, 0, 0.45);
    K.bar([2.2, 0.5, 0], [5.6, 0.34, 0], 0.1, YELLOW).bar([5.5, 0.34, -0.3], [5.5, 0.34, 0.3], 0.08, RED).box(4.2, 0, 0.12, 0.2, 0.3, 0.6, STEEL); wheels(K, [[4.2, -0.28], [4.2, 0.28]], 0.16, 0.1);
    wheels(K, [[1.4, -0.92], [1.4, 0.92], [-1.4, -0.92], [-1.4, 0.92]], 0.48, 0.32, WHITE);
  },
  van(K, col = BLUE) {
    K.hull([[-2.35, 0.42], [2.35, 0.42], [2.5, 0.6], [2.46, 1.0], [2.25, 1.12], [1.62, 1.28], [1.0, 2.02], [0.7, 2.14], [-2.15, 2.14], [-2.35, 1.95]], 0.96, 0.09, col, GLOSS);
    glassQuad(K, [1.60, 1.33, -0.78], [1.60, 1.33, 0.78], [1.04, 1.99, 0.72], [1.04, 1.99, -0.72], [0, 1, 0]); glassQuad(K, [-2.36, 1.3, -0.72], [-2.36, 1.3, 0.72], [-2.36, 1.9, 0.7], [-2.36, 1.9, -0.7], [0, 1, 0]);
    for (const s of [-1, 1]) { glassQuad(K, [0.35, 1.3, s * 0.972], [1.42, 1.3, s * 0.972], [0.98, 1.94, s * 0.972], [0.35, 1.94, s * 0.972], [0, 1, 0]); for (const [a, b] of [[-2.05, -1.1], [-0.95, 0.2]]) glassQuad(K, [a, 1.32, s * 0.972], [b, 1.32, s * 0.972], [b, 1.92, s * 0.972], [a, 1.92, s * 0.972], [0, 1, 0]); for (const x of [0.28, 1.35, -1.02]) K.box(x, s * 0.965, 0.55, 1.28, 0.02, 0.03, BLACK); K.box(0.42, s * 0.98, 1.12, 1.17, 0.16, 0.05, BLACK).box(0, s * 0.965, 0.62, 0.72, 4.2, 0.04, BLACK); guard(K, 1.6, s * 0.86, 0.36, 0.24); guard(K, -1.5, s * 0.86, 0.36, 0.24); }
    K.block(2.42, 0, 0.36, 0.62, 0.2, 1.9, BLACK).block(-2.38, 0, 0.36, 0.6, 0.16, 1.9, BLACK).box(2.485, 0, 0.72, 0.92, 0.03, 1.0, BLACK); front(K, 2.42, 0.9, 0.7, 0.11); back(K, -2.38, 1.0, 0.82); mirrors(K, 1.3, 1.45, 0.96); beacon(K, 0.2, 2.14, 0.3, 0.7);
    K.bar([-0.4, 2.2, -0.8], [-0.4, 2.2, 0.8], 0.05, STEEL); wheels(K, [[1.6, -0.86], [1.6, 0.86], [-1.5, -0.86], [-1.5, 0.86]], 0.36, 0.24, CHROME);
  },
  bus(K) {
    K.hull([[-4.6, 0.45], [4.5, 0.45], [4.65, 0.65], [4.62, 1.45], [4.4, 2.75], [4.2, 2.92], [-4.45, 2.92], [-4.6, 2.75]], 1.22, 0.1, CREAM, GLOSS); K.box(0, 0, 0.95, 1.2, 9.1, 2.46, BLUE, GLOSS);
    glassQuad(K, [4.62, 1.5, -1.06], [4.62, 1.5, 1.06], [4.44, 2.62, 1.02], [4.44, 2.62, -1.02], [0, 1, 0]); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = -4.35 + k * 1.42; glassQuad(K, [a, 1.55, s * 1.232], [a + 1.28, 1.55, s * 1.232], [a + 1.28, 2.5, s * 1.232], [a, 2.5, s * 1.232], [0, 1, 0]); }
    front(K, 4.62, 0.82, 0.88); back(K, -4.62, 0.95, 1.0); mirrors(K, 4.35, 2.3, 1.2); K.block(-1.5, 0, 2.9, 3.12, 2.2, 1.5, CREAM); for (const s of [-1, 1]) { guard(K, 3.2, s * 1.05, 0.5, 0.36); guard(K, -2.9, s * 1.05, 0.5, 0.36); } wheels(K, [[3.2, -1.05], [3.2, 1.05], [-2.9, -1.05], [-2.9, 1.05]], 0.5, 0.32);
  },
  fire(K) {                                                  // the crash tender: a wide glass front, lockers with roller doors, ladders, a water cannon
    K.hull([[-5.0, 0.72], [3.1, 0.72], [3.1, 2.95], [2.95, 3.05], [-4.85, 3.05], [-5.0, 2.9]], 1.3, 0.07, ENGINE, GLOSS); K.hull([[3.05, 0.7], [5.2, 0.7], [5.35, 0.9], [5.35, 1.55], [5.0, 3.05], [4.8, 3.2], [3.05, 3.2]], 1.3, 0.1, ENGINE2, GLOSS);
    glassQuad(K, [5.34, 1.64, -1.12], [5.34, 1.64, 1.12], [5.05, 2.92, 1.08], [5.05, 2.92, -1.08], [4, 1.5, 0]); K.bar([5.36, 1.64, 0], [5.06, 2.94, 0], 0.05, BLACK);
    for (const s of [-1, 1]) {
      glassQuad(K, [3.3, 1.7, s * 1.312], [5.1, 1.7, s * 1.312], [4.86, 2.85, s * 1.312], [3.3, 2.85, s * 1.312], [4, 1.5, 0]); K.box(4.1, s * 1.3, 0.8, 2.9, 0.03, 0.05, BLACK).box(-0.95, s * 1.3, 1.05, 1.3, 7.9, 0.03, [0.50, 0.46, 0.10]);
      for (let k = 0; k < 4; k++) { K.box(-4.05 + k * 1.75, s * 1.3, 1.42, 2.62, 1.5, 0.03, [0.42, 0.43, 0.44]); for (let y = 1.55; y < 2.6; y += 0.14) K.face([0, y, 0], [[-4.79 + k * 1.75, y, s * 1.321], [-3.31 + k * 1.75, y, s * 1.321], [-3.31 + k * 1.75, y + 0.03, s * 1.321], [-4.79 + k * 1.75, y + 0.03, s * 1.321]], [0.17, 0.17, 0.17]); K.box(-4.05 + k * 1.75, s * 1.33, 1.46, 1.5, 0.5, 0.03, CHROME); }
      for (const x of [3.9, -1.7, -3.25]) guard(K, x, s * 1.12, 0.64, 0.42);
    }
    K.block(5.35, 0, 0.5, 0.95, 0.4, 2.6, WHITE).box(5.56, 0, 0.62, 0.8, 0.03, 2.3, ENGINE); front(K, 5.4, 1.2, 0.95, 0.13); back(K, -5.03, 1.2, 1.1); stripes(K, -5.04, 0.75, 1.05, 1.2, 10); K.block(-2.6, 0, 3.05, 3.4, 3.2, 1.8, STEEL);
    for (const s of [-0.9, -0.55]) K.bar([-4.6, 3.55, s], [1.8, 3.55, s], 0.06, CHROME); for (let x = -4.4; x < 1.8; x += 0.4) K.bar([x, 3.55, -0.9], [x, 3.55, -0.55], 0.04, CHROME);
    K.turn(4.0, 0, [[0.28, 3.2], [0.24, 3.45], [0.1, 3.6]], 10, STEEL).log([3.8, 3.62, 0], [5.1, 3.85, 0], 0.09, 8, ENGINE, GLOSS, BLACK); for (const s of [-1, 1]) K.block(4.55, s * 0.85, 3.2, 3.36, 0.3, 0.7, [0.08, 0.2, 0.75], 0.5); mirrors(K, 5.05, 2.4, 1.3);
    wheels(K, [[3.9, -1.14], [3.9, 1.14], [-1.7, -1.14], [-1.7, 1.14], [-3.25, -1.14], [-3.25, 1.14]], 0.64, 0.42, [0.16, 0.024, 0.02]);
  },
  loader(K) {                                                // the low lorry that lifts missiles to the wing, one on its arms
    K.hull([[-1.9, 0.38], [1.0, 0.38], [1.1, 0.5], [1.1, 0.95], [-1.9, 0.95]], 0.8, 0.05, YELLOW, GLOSS).box(-1.0, -0.45, 0.95, 1.15, 0.6, 0.5, BLACK).box(-1.3, -0.45, 1.1, 1.6, 0.12, 0.5, BLACK).bar([-0.5, 0.95, -0.45], [-0.7, 1.35, -0.45], 0.04, STEEL); K.spin([-0.72, 1.36, -0.45], [[-0.02, 0.19], [0.02, 0.19]], 10, BLACK);
    for (const s of [-0.5, 0.5]) K.bar([-0.9, 0.98, s], [2.7, 1.3, s], 0.12, YELLOW).bar([2.5, 0.35, s], [2.7, 1.3, s], 0.08, STEEL); K.box(2.6, 0, 1.3, 1.38, 1.4, 0.5, STEEL, 0, true); missile(K, 2.5, 1.52, 0); beacon(K, -1.75, 0.95, 0.55, 0.3);
    front(K, 1.12, 0.72, 0.6, 0.08); back(K, -1.92, 0.7, 0.6); wheels(K, [[0.6, -0.72], [0.6, 0.72], [-1.4, -0.72], [-1.4, 0.72]], 0.36, 0.26); wheels(K, [[2.5, -0.62], [2.5, 0.62]], 0.2, 0.14);
  },
  trolley(K) {                                               // a train of two: missiles on the first, drop tanks on the other
    for (const u of [0, 5]) {
      K.block(u, 0, 0.42, 0.56, 3.8, 1.5, YELLOW, GLOSS, 0.03).bar([u + 1.9, 0.5, 0], [u + 3.1, 0.42, 0], 0.07, STEEL); for (const x of [-1.2, 1.2]) K.box(u + x, 0, 0.56, 0.72, 0.16, 1.4, STEEL);
      if (u) for (const s of [-0.42, 0.42]) { const O = [[u - 2, 0.02], [u - 1.5, 0.2], [u - 0.8, 0.31], [u + 0.6, 0.31], [u + 1.4, 0.2], [u + 1.9, 0.02]]; for (let k = 0; k < 5; k++) { let last = null; for (let i = 0; i <= 10; i++) { const t = i * 0.62832, c = Math.cos(t), z = Math.sin(t), e = [O[k], O[k + 1]].map(([x, r]) => K.raw([x, 1.02 + c * r, s + z * r], [(O[k][1] - O[k + 1][1]) * 0.9, c, z], WHITE, GLOSS)); if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark(); }
      else for (const s of [-0.45, 0, 0.45]) missile(K, u, 0.86, s);
      wheels(K, [[u - 1.3, -0.72], [u - 1.3, 0.72], [u + 1.3, -0.72], [u + 1.3, 0.72]], 0.24, 0.16);
    }
  },
  power(K) {                                                 // the start cart: a generator with louvres, a panel that glows, a thick cable
    K.hull([[-1.35, 0.42], [1.35, 0.42], [1.35, 1.62], [1.2, 1.78], [-1.2, 1.78], [-1.35, 1.62]], 0.74, 0.05, YELLOW, GLOSS); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) K.box(-0.55, s * 0.745, 0.7 + k * 0.13, 0.76 + k * 0.13, 1.1, 0.02, BLACK); K.box(0.75, s * 0.745, 0.85, 1.45, 0.75, 0.02, STEEL).box(0.62, s * 0.757, 1.22, 1.32, 0.1, 0.01, [0.1, 0.8, 0.2], 0.9).box(0.9, s * 0.757, 1.22, 1.32, 0.1, 0.01, AMBER, 0.9); }
    K.turn(-0.9, 0.3, [[0.06, 1.76], [0.06, 2.2]], 7, BLACK).bar([1.35, 0.5, 0], [2.3, 0.3, 0], 0.07, STEEL); let p = [0.9, 0.7, 0.76]; for (const q of [[1.0, 0.12, 1.0], [1.5, 0.05, 1.5], [2.3, 0.05, 1.7], [3.0, 0.05, 1.4]]) { K.bar(p, q, 0.07, RUBBER); p = q; }
    wheels(K, [[0.9, -0.66], [0.9, 0.66], [-0.9, -0.66], [-0.9, 0.66]], 0.3, 0.18);
  },
  pickup(K) {
    K.hull([[-2.5, 0.5], [2.4, 0.5], [2.5, 0.65], [2.45, 1.1], [1.1, 1.2], [0.6, 1.78], [-0.55, 1.78], [-0.72, 1.2], [-2.5, 1.2]], 0.9, 0.07, WHITE, GLOSS).box(-1.65, 0, 1.0, 1.22, 1.5, 1.5, BLACK); glassQuad(K, [1.09, 1.24, -0.74], [1.09, 1.24, 0.74], [0.66, 1.74, 0.7], [0.66, 1.74, -0.7], [0, 1, 0]);
    for (const s of [-1, 1]) { glassQuad(K, [-0.55, 1.26, s * 0.912], [0.92, 1.26, s * 0.912], [0.58, 1.7, s * 0.912], [-0.45, 1.7, s * 0.912], [0, 1, 0]); for (const x of [-1.6, 1.55]) guard(K, x, s * 0.82, 0.38, 0.24); K.box(0.2, s * 0.905, 0.6, 1.2, 0.02, 0.02, BLACK).box(-0.2, s * 0.9, 0.72, 0.9, 3.4, 0.04, [0.75, 0.42, 0.02]); }
    K.bar([0, 1.84, -0.6], [0, 1.84, 0.6], 0.12, [0.9, 0.36, 0.02], BEACON + 0.55).block(2.46, 0, 0.45, 0.7, 0.2, 1.8, BLACK); front(K, 2.45, 0.92, 0.66, 0.1); back(K, -2.52, 0.95, 0.75); mirrors(K, 0.75, 1.35, 0.9); wheels(K, [[1.55, -0.8], [1.55, 0.8], [-1.6, -0.8], [-1.6, 0.8]], 0.38, 0.24, STEEL);
  },
};
function missile(K, u, y, v) {                               // 3 m, fins fore and aft
  const O = [[1.55, 0], [1.38, 0.05], [1.2, 0.075], [-1.4, 0.075], [-1.45, 0.06]];
  for (let k = 0; k < 4; k++) { let last = null; for (let i = 0; i <= 8; i++) { const t = i * 0.7854, c = Math.cos(t), s = Math.sin(t), e = [O[k], O[k + 1]].map(([x, r]) => K.raw([u + x, y + c * r, v + s * r], [k === 0 ? 0.4 : 0, c, s], k === 0 ? [0.08, 0.08, 0.08] : WHITE, GLOSS)); if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark();
  for (const [x, w, l] of [[0.75, 0.2, 0.22], [-1.2, 0.24, 0.35]]) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) K.face([u + x, y, v + 9], [[u + x + l / 2, y + a * 0.05, v + b * 0.05], [u + x - l / 2, y + a * 0.05, v + b * 0.05], [u + x - l / 2, y + a * w, v + b * w], [u + x - l / 6, y + a * w, v + b * w]], [0.4, 0.4, 0.4]);
  K.box(u + 0.4, v, y - 0.078, y + 0.078, 0.05, 0.156, YELLOW);
}
// half length, half width and height, for the shadows
export const SIZE = { bowser: [4.8, 1.2, 3], tug: [2.3, 1, 2], van: [2.4, 1, 2.1], bus: [4.6, 1.2, 2.9], fire: [5.2, 1.3, 3.1], loader: [2, 0.8, 1], trolley: [4.6, 0.75, 0.9], power: [1.4, 0.75, 1.8], pickup: [2.5, 0.9, 1.7] };
