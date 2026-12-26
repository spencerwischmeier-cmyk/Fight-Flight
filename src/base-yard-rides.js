// The airfield's vehicles, each with its nose toward its own +u, standing at (0, 0): shapes only (base-yard-kit.js has the solids,
// base-crew.js says where they stand and which of them drive). About 700 to 1,700 triangles each. Bodies, windows, doors, lamps, grilles and wheels
// come from base-ride-look.js (smooth shapes, the rest painted by the shader); here is what stands out from them.
// `o`: { col, no, manned, roll: the first row of a turning wheel's bones }
import { railing, BEACON, STEEL, BLACK, WHITE, RED, LIT } from './base-yard-kit.js';
import { strokes } from './base.js';
import { RIDE, KINDS, body, rideWheel } from './base-ride-look.js';

const RUBBER = [0.028, 0.028, 0.03], CHROME = [0.42, 0.42, 0.41], AMBER = [0.55, 0.22, 0.015], TAIL = [0.40, 0.018, 0.013], ENGINE = [0.150, 0.020, 0.015];      // (ENGINE: fire red as ten summers and the hangar's dust leave it; bright red looked like a toy)
const GLOSS = RIDE(), OLIVE = [0.088, 0.096, 0.060], YELLOW = [0.37, 0.210, 0.012], SAND = [0.30, 0.265, 0.195], SLATE = [0.075, 0.092, 0.115], MOSS = [0.095, 0.108, 0.080], PUTTY = [0.36, 0.35, 0.32], INK = [0.030, 0.030, 0.032];
// head lamps, tail lamps, a number plate, mirrors on arms
const front = (K, u, y, w, r = 0.12) => { for (const s of [-1, 1]) K.log([u - 0.04, y, s * w], [u + 0.03, y, s * w], r, 10, CHROME, GLOSS, LIT).face([u - 1, y, s * w], [[u + 0.035, y - r * 0.7, s * w - r * 0.7], [u + 0.035, y - r * 0.7, s * w + r * 0.7], [u + 0.035, y + r * 0.7, s * w + r * 0.7], [u + 0.035, y + r * 0.7, s * w - r * 0.7]], LIT, 0.9); };
const back = (K, u, y, w) => { for (const s of [-1, 1]) K.box(u, s * w, y - 0.06, y + 0.06, 0.05, 0.2, TAIL, 0.7).box(u, s * (w - 0.22), y - 0.05, y + 0.05, 0.05, 0.12, AMBER, 0.15); K.box(u, 0, y - 0.05, y + 0.08, 0.03, 0.46, PUTTY); };
const mirrors = (K, u, y, w, h = 0.2) => { for (const s of [-1, 1]) K.bar([u, y - 0.1, s * w], [u + 0.08, y, s * (w + 0.12)], 0.03, INK).block(u + 0.1, s * (w + 0.17), y - h * 0.8, y + h, 0.09, 0.17, INK, 0, 0.03); };
const beacon = (K, u, y, v, phase) => K.turn(u, v, [[0.1, y], [0.1, y + 0.05]], 8, BLACK).turn(u, v, [[0.075, y + 0.05], [0.08, y + 0.17], [0.05, y + 0.22], [0, y + 0.23]], 8, [0.62, 0.22, 0.015], BEACON + phase);
const stripes = (K, u, y0, y1, w, n = 8) => { for (let k = 0; k < n; k++) { const a = -w + k * 2 * w / n, b = a + 2 * w / n, s = (y1 - y0) * 0.6; K.face([u + 9, 0, 0].map((x, i) => (i ? 0 : u + (u < 0 ? 1 : -1))), [[u, y0, a], [u, y0, b], [u, y1, Math.min(w, b + s)], [u, y1, Math.min(w, a + s)]], k % 2 ? [0.42, 0.045, 0.03] : [0.46, 0.46, 0.44]); } };
// figures along a flank, read from outside on either side; `w`: how far out that flank stands
const digits = (K, text, u, y, w, h, col) => { for (const s of [-1, 1]) [...text].forEach((d, i) => { const c = u + s * (i - (text.length - 1) / 2) * h * 0.78, q = h * 0.55, t = h * 0.16; for (const [a, b, ss, sq] of strokes(+d)) { const x = c + s * a * q / 2, yy = y + b * h / 2, hw = (ss ? q + t : t) / 2, hh = (sq ? h / 2 : t) / 2; K.face([x, yy, 0], [[x - hw, yy - hh, s * w], [x + hw, yy - hh, s * w], [x + hw, yy + hh, s * w], [x - hw, yy + hh, s * w]], col, GLOSS); } }); };
// its wheels: each a thing of its own if the vehicle drives (`o.roll`: base-crew.js turns and steers them)
const onWheels = (K, o, list, r, w, rim, n) => { const was = K.bone; list.forEach(([u, v], i) => { if (o?.roll) { K.bone = o.roll + i; rideWheel(K, 0, 0, Math.sign(v) * 1e-4, r, w, rim, n); } else rideWheel(K, u, r, v, r, w, rim, n); }); K.bone = was; };
const four = (kind, z) => KINDS[kind].wheels.filter(x => x > -9).flatMap(x => [[x, -z], [x, z]]);
export const ROLLS = { pickup: [four('pickup', 0.80), 0.39], bus: [four('bus', 1.07), 0.5], bowser: [[[3.5, -1.03], [3.5, 1.03], [-1.9, -1.03], [-1.9, 1.03], [-3.15, -1.03], [-3.15, 1.03]], 0.52] };      // (where the wheels of those that drive are, and how big)
export const RIDES = {
  bowser(K, o = {}) {                                                // the fuel lorry: a tank with bands, a walkway on top, hoses and meters at its side
    K.block(-0.4, 0, 0.72, 0.98, 9.2, 0.9, STEEL); body(K, 'lorry', OLIVE, o.manned); K.block(2.72, 0, 0.98, 2.3, 0.16, 1.7, INK).log([2.66, 0.9, 1.0], [2.66, 2.95, 1.0], 0.06, 7, STEEL).block(4.86, 0, 0.52, 0.80, 0.16, 2.36, INK, 0, 0.04); mirrors(K, 4.5, 2.2, 1.2, 0.26);
    const T = [[-4.55, 0], [-4.55, 0.55], [-4.42, 0.93], [-4.2, 1.0], [-2.9, 1.0], [-2.8, 1.0], [0.9, 1.0], [1.0, 1.0], [2.2, 1.0], [2.42, 0.93], [2.55, 0.55], [2.55, 0]], hoop = [0.06, 0.07, 0.035];
    for (let k = 0; k < T.length - 1; k++) { const [x0, r0] = T[k], [x1, r1] = T[k + 1], l = Math.hypot(x1 - x0, r1 - r0) || 1, nr = (x1 - x0) / l, nx = (r0 - r1) / l; let last = null; for (let i = 0; i <= 16; i++) { const t = i / 16 * 6.2832, c = Math.cos(t), s = Math.sin(t), n = [nx, c * nr, s * nr], e = [K.raw([x0, 1.98 + c * r0 * 0.94, s * r0 * 1.17], n, k === 4 || k === 6 ? hoop : OLIVE, GLOSS), K.raw([x1, 1.98 + c * r1 * 0.94, s * r1 * 1.17], n, k === 4 || k === 6 ? hoop : OLIVE, GLOSS)]; if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark();
    K.box(-1, 0, 2.92, 2.97, 6.2, 0.75, STEEL); railing(K, [[-4, -0.42], [2, -0.42]], 2.95, 0.7); for (const x of [-3, -1, 1]) K.turn(x, 0, [[0.3, 2.96], [0.3, 3.08], [0, 3.12]], 10, STEEL);
    for (const s of [-1, 1]) { K.block(0.6, s * 0.98, 0.55, 1.12, 1.9, 0.4, OLIVE, GLOSS).box(-0.9, s * 1.12, 0.62, 0.95, 0.7, 0.16, STEEL); K.box(-2.52, s * 1.03, 1.09, 1.13, 2.4, 0.44, INK, 0, true).box(-3.78, s * 1.03, 0.62, 1.1, 0.03, 0.44, INK).box(-1.28, s * 1.03, 0.86, 1.1, 0.03, 0.44, INK).face([-3.6, 1.9, 0], [[-3.85, 1.9, s * 1.176], [-3.6, 1.65, s * 1.142], [-3.35, 1.9, s * 1.176], [-3.6, 2.15, s * 1.172]], [0.50, 0.30, 0.02], GLOSS); }
    digits(K, o.no ?? '31', 0.0, 1.98, 1.178, 0.34, PUTTY); K.box(-1.7, 0, 1.0, 1.06, 5.2, 0.9, INK); K.spin([-0.45, 1.3, 1.12], [[-0.12, 0.3], [-0.12, 0.12], [0.12, 0.12], [0.12, 0.3]], 12, BLACK); for (let k = 0; k < 4; k++) K.turn(1.25 + k * 0.16, 1.2, [[0.045, 0.78], [0.045, 0.95], [0, 0.96]], 6, k % 2 ? RED : CHROME);
    for (const s of [-0.25, 0.25]) K.bar([-4.72, 0.8, s], [-4.62, 3.0, s], 0.05, YELLOW); for (let y = 1; y < 3; y += 0.32) K.bar([-4.7, y, -0.25], [-4.7, y, 0.25], 0.035, YELLOW);
    stripes(K, -4.86, 0.62, 0.95, 1.1); K.box(-4.78, 0, 0.6, 0.97, 0.12, 2.24, STEEL); back(K, -4.9, 1.05, 0.95); beacon(K, 3.5, 2.75, 0.7, 0.1);
    onWheels(K, o, ROLLS.bowser[0], 0.52, 0.34, 0.3);
  },
  tug(K, o = {}) {                                           // the low tractor that pushes aircraft back, with its bar
    body(K, 'tug', o.col ?? YELLOW, o.manned); mirrors(K, -0.62, 1.55, 0.98, 0.15); digits(K, o.no ?? '5', 0.55, 0.80, 1.054, 0.22, INK);
    for (let k = 0; k < 7; k++) K.box(0.25 + k * 0.2, 0, 1.12, 1.19 - k * 0.004, 0.05, 1.2, INK); for (const s of [-1, 1]) K.bar([-0.1, 1.2, s * 0.86], [1.7, 1.12, s * 0.84], 0.03, INK).block(2.28, s * 0.62, 0.36, 0.62, 0.12, 0.2, INK, 0, 0.03);
    stripes(K, 2.30, 0.44, 0.60, 0.48, 6); K.box(2.27, 0, 0.42, 0.62, 0.05, 0.98, INK); beacon(K, -1.2, 2.21, 0, 0.45);
    K.bar([2.2, 0.5, 0], [5.6, 0.34, 0], 0.1, YELLOW, GLOSS).bar([5.5, 0.34, -0.3], [5.5, 0.34, 0.3], 0.08, RED).box(4.2, 0, 0.12, 0.2, 0.3, 0.6, STEEL); for (const s of [-1, 1]) rideWheel(K, 4.2, 0.16, s * 0.28, 0.16, 0.1, 0, 10);
    onWheels(K, o, four('tug', 0.93), 0.48, 0.32, 0.6);
  },

  van(K, o = {}) {
    body(K, 'van', o.col ?? SLATE, o.manned); mirrors(K, 1.28, 1.42, 0.95); for (const x of [-1.7, 0.1]) K.bar([x, 2.2, -0.78], [x, 2.2, 0.78], 0.05, STEEL); if (o.no) digits(K, o.no, -0.35, 0.82, 0.969, 0.2, PUTTY);
    K.bar([0.95, 2.05, -0.55], [0.7, 2.85, -0.55], 0.014, INK).block(-2.5, 0, 0.42, 0.60, 0.12, 1.7, INK, 0, 0.04); beacon(K, 0.2, 2.16, 0.3, 0.7); onWheels(K, o, four('van', 0.85), 0.36, 0.24, 0);
  },

  bus(K, o = {}) {
    body(K, 'bus', o.col ?? PUTTY, o.manned); K.block(-1.5, 0, 2.9, 3.12, 2.2, 1.5, PUTTY, GLOSS).block(4.74, 0, 0.42, 0.62, 0.14, 2.2, INK, 0, 0.04); mirrors(K, 4.42, 2.25, 1.16, 0.28); if (o.no) digits(K, o.no, 1.0, 1.08, 1.234, 0.2, PUTTY); onWheels(K, o, ROLLS.bus[0], 0.5, 0.32, 0);
  },

  fire(K, o = {}) {                                          // the crash tender: a wide glass front, lockers with roller doors, ladders, a water cannon
    body(K, 'fire', o.col ?? ENGINE, o.manned); digits(K, o.no ?? '2', 3.72, 1.40, 1.304, 0.24, PUTTY);
    K.block(5.33, 0, 0.62, 0.96, 0.3, 2.62, PUTTY, GLOSS, 0.06).box(5.485, 0, 0.72, 0.84, 0.02, 2.3, ENGINE); stripes(K, -5.13, 0.95, 1.5, 0.98, 10); K.block(-5.1, 0, 0.56, 0.72, 0.18, 2.4, INK, 0, 0.04).block(-2.6, 0, 3.02, 3.36, 3.2, 1.8, STEEL);
    for (const s of [-0.9, -0.55]) K.bar([-4.6, 3.55, s], [1.8, 3.55, s], 0.06, CHROME); for (let x = -4.4; x < 1.8; x += 0.45) K.bar([x, 3.55, -0.9], [x, 3.55, -0.55], 0.04, CHROME); for (const x of [-4.3, 1.5]) K.bar([x, 3.02, -0.72], [x, 3.55, -0.72], 0.05, STEEL);
    K.log([1.0, 3.2, 0.7], [2.7, 3.2, 0.7], 0.14, 8, [0.30, 0.27, 0.20]).turn(4.0, 0, [[0.28, 3.16], [0.24, 3.45], [0.1, 3.6]], 10, STEEL).log([3.8, 3.62, 0], [5.0, 3.80, 0], 0.09, 8, ENGINE, GLOSS, BLACK).log([4.95, 3.79, 0], [5.15, 3.82, 0], 0.115, 8, INK, 0, BLACK);
    for (const s of [-1, 1]) { K.block(4.25, s * 0.85, 3.17, 3.32, 0.26, 0.66, [0.025, 0.07, 0.30], 0.35).box(4.86, s * 1.20, 0.48, 0.53, 0.42, 0.2, STEEL, 0, true).bar([3.12, 1.4, s * 1.33], [3.12, 2.6, s * 1.33], 0.03, CHROME); } mirrors(K, 4.9, 2.35, 1.24, 0.28); K.box(5.3, 0, 0.60, 0.64, 0.28, 2.2, STEEL);
    onWheels(K, o, four('fire', 1.10), 0.64, 0.42, 0.9);
  },

  loader(K) {                                                // the low lorry that lifts missiles to the wing, one on its arms
    K.hull([[-1.9, 0.38], [1.0, 0.38], [1.1, 0.5], [1.1, 0.95], [-1.9, 0.95]], 0.8, 0.05, YELLOW, GLOSS).box(-1.0, -0.45, 0.95, 1.15, 0.6, 0.5, BLACK).box(-1.3, -0.45, 1.1, 1.6, 0.12, 0.5, BLACK).bar([-0.5, 0.95, -0.45], [-0.7, 1.35, -0.45], 0.04, STEEL); K.spin([-0.72, 1.36, -0.45], [[-0.02, 0.19], [0.02, 0.19]], 10, BLACK);
    for (const s of [-0.5, 0.5]) K.bar([-0.9, 0.98, s], [2.7, 1.3, s], 0.12, YELLOW).bar([2.5, 0.35, s], [2.7, 1.3, s], 0.08, STEEL); K.box(2.6, 0, 1.3, 1.38, 1.4, 0.5, STEEL, 0, true); missile(K, 2.5, 1.52, 0); beacon(K, -1.75, 0.95, 0.55, 0.3);
    front(K, 1.12, 0.72, 0.6, 0.08); back(K, -1.92, 0.7, 0.6); onWheels(K, null, [[0.6, -0.72], [0.6, 0.72], [-1.4, -0.72], [-1.4, 0.72]], 0.36, 0.26, 0.6, 14); onWheels(K, null, [[2.5, -0.62], [2.5, 0.62]], 0.2, 0.14, 0, 10);
  },
  trolley(K) {                                               // a train of two: missiles on the first, drop tanks on the other
    for (const u of [0, 5]) {
      K.block(u, 0, 0.42, 0.56, 3.8, 1.5, YELLOW, GLOSS, 0.03).bar([u + 1.9, 0.5, 0], [u + 3.1, 0.42, 0], 0.07, STEEL); for (const x of [-1.2, 1.2]) K.box(u + x, 0, 0.56, 0.72, 0.16, 1.4, STEEL);
      if (u) for (const s of [-0.42, 0.42]) { const O = [[u - 2, 0.02], [u - 1.5, 0.2], [u - 0.8, 0.31], [u + 0.6, 0.31], [u + 1.4, 0.2], [u + 1.9, 0.02]]; for (let k = 0; k < 5; k++) { let last = null; for (let i = 0; i <= 10; i++) { const t = i * 0.62832, c = Math.cos(t), z = Math.sin(t), e = [O[k], O[k + 1]].map(([x, r]) => K.raw([x, 1.02 + c * r, s + z * r], [(O[k][1] - O[k + 1][1]) * 0.9, c, z], WHITE, GLOSS)); if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark(); }
      else for (const s of [-0.45, 0, 0.45]) missile(K, u, 0.86, s);
      onWheels(K, null, [[u - 1.3, -0.72], [u - 1.3, 0.72], [u + 1.3, -0.72], [u + 1.3, 0.72]], 0.24, 0.16, 0, 10);
    }
  },
  power(K) {                                                 // the start cart: a generator with louvres, a panel that glows, a thick cable
    K.hull([[-1.35, 0.42], [1.35, 0.42], [1.35, 1.62], [1.2, 1.78], [-1.2, 1.78], [-1.35, 1.62]], 0.74, 0.05, YELLOW, GLOSS); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) K.box(-0.55, s * 0.745, 0.7 + k * 0.13, 0.76 + k * 0.13, 1.1, 0.02, BLACK); K.box(0.75, s * 0.745, 0.85, 1.45, 0.75, 0.02, STEEL).box(0.62, s * 0.757, 1.22, 1.32, 0.1, 0.01, [0.1, 0.8, 0.2], 0.9).box(0.9, s * 0.757, 1.22, 1.32, 0.1, 0.01, AMBER, 0.9); }
    K.turn(-0.9, 0.3, [[0.06, 1.76], [0.06, 2.2]], 7, BLACK).bar([1.35, 0.5, 0], [2.3, 0.3, 0], 0.07, STEEL); let p = [0.9, 0.7, 0.76]; for (const q of [[1.0, 0.12, 1.0], [1.5, 0.05, 1.5], [2.3, 0.05, 1.7], [3.0, 0.05, 1.4]]) { K.bar(p, q, 0.07, RUBBER); p = q; }
    onWheels(K, null, [[0.9, -0.66], [0.9, 0.66], [-0.9, -0.66], [-0.9, 0.66]], 0.3, 0.18, 0, 12);
  },
  pickup(K, o = {}) {
    body(K, 'pickup', o.col ?? PUTTY, o.manned); K.bar([0, 1.88, -0.55], [0, 1.88, 0.55], 0.11, [0.62, 0.22, 0.015], BEACON + 0.55).block(-2.66, 0, 0.48, 0.64, 0.12, 1.6, STEEL, 0, 0.04); mirrors(K, 0.98, 1.30, 0.90); if (o.no) digits(K, o.no, -0.35, 0.84, 0.924, 0.2, INK);
    for (const s of [-1, 1]) K.bar([-0.9, 1.17, s * 0.8], [-0.9, 1.72, s * 0.72], 0.05, INK); K.bar([-0.9, 1.72, -0.72], [-0.9, 1.72, 0.72], 0.05, INK).bar([-0.6, 1.8, 0.4], [-0.75, 2.6, 0.4], 0.014, INK); onWheels(K, o, ROLLS.pickup[0], 0.39, 0.25, 0);
  },

};
function missile(K, u, y, v) {                               // 3 m, fins fore and aft
  const O = [[1.55, 0], [1.38, 0.05], [1.2, 0.075], [-1.4, 0.075], [-1.45, 0.06]];
  for (let k = 0; k < 4; k++) { let last = null; for (let i = 0; i <= 8; i++) { const t = i * 0.7854, c = Math.cos(t), s = Math.sin(t), e = [O[k], O[k + 1]].map(([x, r]) => K.raw([u + x, y + c * r, v + s * r], [k === 0 ? 0.4 : 0, c, s], k === 0 ? [0.08, 0.08, 0.08] : WHITE, GLOSS)); if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; } } K.mark();
  for (const [x, w, l] of [[0.75, 0.2, 0.22], [-1.2, 0.24, 0.35]]) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) K.face([u + x, y, v + 9], [[u + x + l / 2, y + a * 0.05, v + b * 0.05], [u + x - l / 2, y + a * 0.05, v + b * 0.05], [u + x - l / 2, y + a * w, v + b * w], [u + x - l / 6, y + a * w, v + b * w]], [0.4, 0.4, 0.4]);
  K.box(u + 0.4, v, y - 0.078, y + 0.078, 0.05, 0.156, YELLOW);
}
// half length, half width and height, for the shadows
export const PAINTS = { SLATE, MOSS, SAND, PUTTY, OLIVE, YELLOW, WHITE: [0.44, 0.44, 0.42] };
export const SIZE = { bowser: [4.8, 1.2, 3], tug: [2.3, 1, 2], van: [2.4, 1, 2.1], bus: [4.6, 1.2, 2.9], fire: [5.2, 1.3, 3.1], loader: [2, 0.8, 1], trolley: [4.6, 0.75, 0.9], power: [1.4, 0.75, 1.8], pickup: [2.5, 0.9, 1.7] };
