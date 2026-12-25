// The Hollowtide: an invented submarine, 190 m long, that carries great winged missiles in three wells along its back. This
// file is its shape and nothing else (src/submarine.js sails it and fights it). Bow along -Z, starboard +X, up +Y with the
// waterline at 0 when it lies on the surface, metres, true size.
//
// What tells it from any real boat, and from a kilometre away: a tower like a shark's fin raked well back, with drooping
// planes; a saw of a cutter down the middle of its bow; the high humped back with its wells; and two stern pods under a pair of splayed fins.
// Corners carry `aTag` as the Nightwharf's do, and it is built with the same kit (src/fortress-shape.js).
import * as THREE from 'three';
import { Piece, block, drum, tag, merge, STEEL, RUST, CREAM, DARK, METAL, COLD, EMBER } from './fortress-shape.js';
import { hull, rowsOf, panel, Part } from './enemy-shapes.js';

export const SUBMARINE = 'Hollowtide', SUB_LONG = 190, SNAP = 0;          // (SNAP: where along it its back breaks)
const BLACK = [0.036, 0.042, 0.047], SLATE = [0.062, 0.071, 0.077], WORN = [0.105, 0.116, 0.12], PIT = [0.02, 0.018, 0.016], BONE = [0.42, 0.41, 0.37];
// the hull: [z, half its breadth, up, down, middle, squareness]
const HULL = [[-94, 1.3, 1.5, 1.6, -3.4, 2], [-89, 5.2, 4.7, 5.6, -3.7, 2], [-78, 8.8, 7.6, 9, -4, 2.1], [-58, 11, 9.4, 11, -4, 2.3], [-30, 11.6, 9.8, 11.4, -4, 2.4], [30, 11.6, 9.8, 11.4, -4, 2.4], [58, 10, 8.6, 10, -4, 2.2], [78, 6, 5.6, 6.4, -3.6, 2], [90, 2.6, 2.6, 2.8, -3, 2], [95, 1, 1, 1, -2.8, 2]];
const at = (z, i) => { let k = 0; while (k < HULL.length - 2 && z > HULL[k + 1][0]) k++; const a = HULL[k], b = HULL[k + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
export const deckAt = z => at(z, 4) + at(z, 2);
export const beamAt = z => at(z, 1);
// The wells: where along the back each is, half its length and half its breadth, and how high the back stands
export const WELLS = [12, 32, 52], WELL = { l: 7.6, w: 5.4, top: 9.7 };
const BACK = { z0: 1.5, z1: 62.5, w: 8.6, foot: 3.6 };
// The tower: [height, middle along Z, half its length, half its breadth]
const TOWER = [[4.4, -27, 13.5, 3.7], [8, -25.4, 11.6, 3.2], [13, -22.8, 9.4, 2.7], [18, -19.8, 7.2, 2.2], [20.4, -18.2, 6, 1.7]];

export const PARTS = [
  { kind: 'turret', at: [0, deckAt(-58) + 1.7, -58] },
  { kind: 'turret', at: [0, deckAt(71) + 1.9, 71] },
  { kind: 'radar', at: [0, 14, -22.5] },
  { kind: 'engine', at: [0, 3.4, 83], nozzle: [0, 2.4, 84] },
  ...WELLS.map(z => ({ kind: 'door', at: [0, WELL.top - 0.6, z] })),
].map((p, i) => ({ up: p.kind === 'engine' ? 0 : 1, ...p, tag: i + 1, half: p.at[2] < SNAP ? 0 : 1, name: '' }));
export const DOOR0 = PARTS.findIndex(p => p.kind === 'door');
export const LAMPS = { left: [-3.4, 9, -30], right: [3.4, 9, -30], top: [0, 21.5, -17.5] };

const towerAt = (y, i) => { let k = 0; while (k < TOWER.length - 2 && y > TOWER[k + 1][0]) k++; const a = TOWER[k], b = TOWER[k + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
// Is a point (the boat's own metres) inside it, or within `pad` of it?
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x);
  if (ax > 13 + pad || y > 24 + pad || y < -16 - pad || z < -95 - pad || z > 96 + pad) return false;
  const zz = Math.min(95, Math.max(-94, z)), b = at(zz, 1) + pad, m = at(zz, 4), h = (y > m ? at(zz, 2) : at(zz, 3)) + pad;
  if ((ax / b) ** 2.2 + (Math.abs(y - m) / h) ** 2.2 < 1) return true;
  if (z > BACK.z0 - pad && z < BACK.z1 + pad && ax < BACK.w + pad && y > 0 && y < WELL.top + pad) return true;
  if (y > 4 && y < 20.4 + pad) { const dz = Math.abs(z - towerAt(y, 1)) / (towerAt(y, 2) + pad); if (dz < 1 && ax < towerAt(y, 3) * Math.sqrt(1 - dz * dz) + pad) return true; }
  return false;
}

// A standing blade: rings of the tower's kind of section one over another, closed at the top
function blade(rows, n, col, top, sharp = 1.25) {
  const P = new Part(), ring = ([y, z, l, w]) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** sharp * w, y, z + s * l]; });
  const R = rows.map((r, k) => P.ring(ring(r), col, 1 + 0.05 * (k % 2)));
  for (let k = 0; k + 1 < R.length; k++) for (let j = 0; j < n; j++) { const i = (j + 1) % n; P.quad(R[k] + j, R[k + 1] + j, R[k + 1] + i, R[k] + i); }
  const t = P.ring(ring(rows[rows.length - 1]), top); for (let j = 1; j + 1 < n; j++) P.tri(t, t + j + 1, t + j);
  const f = P.ring(ring(rows[0]), col); for (let j = 1; j + 1 < n; j++) P.tri(f, f + j, f + j + 1);
  return P.seal();
}

// The whole boat, its fore half first: `cut` in what comes back is how many of its index's numbers are the fore half's,
// so that the two halves can be drawn from one shape when its back is broken.
export function buildSubHull(far = false) { const it = hullSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
// The same in six steps, for building it while somebody flies: no one frame carries it all. What it returns is the shape.
export function* hullSteps(far = false) {
  const halves = [[], []], n = far ? 8 : 22;
  const put = (P, half, part = 0, glow = 0) => { for (const q of [P].flat()) halves[half].push(tag(q, part, glow)); };
  const cutRow = [SNAP, beamAt(SNAP), at(SNAP, 2), at(SNAP, 3), -4, 2.4], skin = (k, m) => (Math.sin(k / m * Math.PI * 2) > 0.75 ? SLATE : BLACK);
  const rows = [[...HULL.filter(r => r[0] < SNAP), cutRow], [cutRow, ...HULL.filter(r => r[0] > SNAP)]];
  for (let h = 0; h < 2; h++) { if (h) yield; put(hull(far ? rows[h].filter((_, k, a) => k === 0 || k === a.length - 1 || k % 2 === h) : rowsOf(rows[h], false, 3), n, skin, far), h); }
  yield;
  // where it will break: torn plate and fire, hidden inside until then
  if (!far) for (let h = 0; h < 2; h++) for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, s = h ? 1 : -1; put(block(Math.cos(a) * 6, -4 + Math.sin(a) * 5 - 1.4, SNAP + s * 1.6, 3.4, 3, 2.6, k % 2 ? EMBER : RUST, 0.8), h, 0, k % 2 ? 2.4 : 0.5); }

  // its back: two long shoulders with cross-walls between the wells; each well's floor glows a little when it is open
  { const H = BACK, l = H.z1 - H.z0, m = (H.z0 + H.z1) / 2;
    if (far) put(block(0, H.foot, m, H.w * 2, WELL.top - H.foot, l, BLACK, 0.8, SLATE, 0.95), 1);
    else {
      for (const s of [1, -1]) {
        const x0 = s * WELL.w, x1 = s * H.w, y0 = H.foot, y1 = WELL.top, P = new Part(), z0 = H.z0, z1 = H.z1;
        const c = [[x0, y0, z0], [x1 * 1.12, y0, z0], [x1 * 0.86, y1, z0 + 2.5], [x0, y1, z0 + 2.5], [x0, y0, z1], [x1 * 1.12, y0, z1], [x1 * 0.86, y1, z1 - 2.5], [x0, y1, z1 - 2.5]];
        for (const [f, col] of [[[0, 1, 2, 3], BLACK], [[4, 5, 6, 7], BLACK], [[1, 5, 6, 2], BLACK], [[3, 2, 6, 7], SLATE], [[0, 3, 7, 4], PIT], [[0, 4, 5, 1], BLACK]]) P.quad(...f.map(i => P.v(c[i], col)));
        seal(P); put(P, 1);
        // limber holes along the shoulder, and a rail of bright worn metal where the doors turn
        for (let z = z0 + 5; z < z1 - 4; z += 3.1) put(block(s * (H.w * 1.05), 4.5, z, 0.5, 0.5, 1.5, DARK), 1);
        put(block(s * (WELL.w + 0.3), y1, m, 0.35, 0.3, l - 7, WORN), 1);
      }
      const edges = [H.z0 + 1.2, ...WELLS.flatMap(z => [z - WELL.l, z + WELL.l]), H.z1 - 1.2];
      for (let k = 0; k < edges.length; k += 2) { const a = edges[k], b = edges[k + 1]; put(block(0, H.foot, (a + b) / 2, WELL.w * 2, WELL.top - H.foot, b - a, BLACK, 1, SLATE), 1); }
      WELLS.forEach((z, i) => {
        put(block(0, 5.4, z, WELL.w * 2, 0.7, WELL.l * 2, PIT), 1, DOOR0 + i + 1);
        for (const s of [1, -1]) { put(block(s * 4.4, 6.15, z, 0.5, 0.25, WELL.l * 1.8, EMBER), 1, DOOR0 + i + 1, 2.2); put(block(s * 1.5, 6.1, z, 0.4, 0.7, WELL.l * 1.9, METAL), 1, DOOR0 + i + 1); }
      });
    }
  }
  yield;
  // the tower: raked back like a fin, a slit of cold light near its top, planes that droop, masts, a pale edge worn on its brow
  put(blade(far ? [TOWER[0], TOWER[2], TOWER[4]] : TOWER, far ? 6 : 20, BLACK, SLATE), 0, 3);
  for (const s of [1, -1]) put(panel([2.2, 11.5], -16, [[0, -28.5, -20.5, 0.9], [8.6, -25, -20, 0.4]], SLATE, BLACK, far, s), 0, 3);
  if (!far) {
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const z = -23.4 + k * 1.7, y = 17.2, x = s * (towerAt(y, 3) * Math.sqrt(1 - ((z - towerAt(y, 1)) / towerAt(y, 2)) ** 2) + 0.05), P = new Piece(); P.quad(...(s > 0 ? [[x, y + 0.7, z], [x, y + 0.7, z + 1.1], [x, y, z + 1.1], [x, y, z]] : [[x, y, z], [x, y, z + 1.1], [x, y + 0.7, z + 1.1], [x, y + 0.7, z]]), COLD); put(P, 0, 3, 1.5); }
    for (const [x, z, h, r] of [[0, -21.4, 5.4, 0.32], [0.7, -18.4, 3.4, 0.45], [-0.6, -16.4, 7, 0.18]]) { put(drum(x, 19.6, z, r, r * 0.8, h, WORN, 8), 0, 3); put(drum(x, 19.6 + h, z, r * 1.4, r * 1.2, 0.8, METAL, 8), 0, 3); }
    // a pale number of no navy: three bars on the tower's side
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const z = -28 + k * 1.5, y0 = 9.2, x = y => s * (towerAt(y, 3) * Math.sqrt(Math.max(0.05, 1 - ((z - towerAt(y, 1)) / towerAt(y, 2)) ** 2)) + 0.12), P = new Piece(), h = 2.6 - k * 0.5; P.quad(...(s > 0 ? [[x(y0 + h), y0 + h, z], [x(y0 + h), y0 + h, z + 0.8], [x(y0), y0, z + 0.8], [x(y0), y0, z]] : [[x(y0), y0, z], [x(y0), y0, z + 0.8], [x(y0 + h), y0 + h, z + 0.8], [x(y0 + h), y0 + h, z]]), BONE); put(P, 0, 3); }
    // the cutter down its bow: teeth, each a little lower; a wire from the tower to it would be a hair, so there is none
    for (let z = -88; z < -68; z += 2.9) { const y = deckAt(z) - 0.3, P = new Part(), c = [[-0.35, y, z], [0.35, y, z], [0.35, y + 0.4, z + 2.6], [-0.35, y + 0.4, z + 2.6], [0, y + 2, z + 2.2]]; P.tri(...[0, 1, 4].map(i => P.v(c[i], WORN))); P.tri(...[1, 2, 4].map(i => P.v(c[i], WORN))); P.tri(...[2, 3, 4].map(i => P.v(c[i], WORN))); P.tri(...[3, 0, 4].map(i => P.v(c[i], WORN))); P.quad(...[0, 3, 2, 1].map(i => P.v(c[i], WORN))); seal(P); put(P, 0); }
    // hatches, cleats, a walkway of rough black down the fore deck, bow planes' roots, gills in its cheeks
    for (const z of [-46, -70]) { put(drum(0, deckAt(z) - 0.25, z, 1.5, 1.4, 0.7, WORN, 14, SLATE), 0); }
    for (const s of [1, -1]) { for (let z = -76; z < -40; z += 9) put(block(s * 2.6, deckAt(z) - 0.75, z, 0.5, 0.9, 1.2, WORN, 0.6), 0); for (let k = 0; k < 6; k++) { const z = -66 + k * 2.2; put(block(s * (beamAt(z) * 0.93), 0.4, z, 0.7, 2.2, 0.9, DARK), 0); } }
    for (const z of [66]) put(drum(3, deckAt(z) - 0.8, z - 1, 0.9, 0.9, 0.9, WORN, 10), 1);
  }
  for (const s of [1, -1]) put(panel([7, -1.5], -4, [[0, -74, -65, 1.1], [9.5, -70.5, -65.5, 0.4]], BLACK, BLACK, far, s), 0);
  yield;
  // the stern: two splayed fins that stand out of the water, two below, and the pods with their rings
  for (const s of [1, -1]) {
    put(panel([1.6, 0], 52, [[0, 71, 90, 1.5], [15.5, 82, 92.5, 0.6]], SLATE, BLACK, far, s), 1, 4); put(panel([1.6, -5], -48, [[0, 72, 90, 1.5], [11, 82, 91, 0.6]], BLACK, BLACK, far, s), 1, 4);
    put(hull(far ? [[70, 2.6, 2.6, 2.6, -1.5], [92, 2.2, 2.2, 2.2, -1.5]] : [[68, 2.2, 2.2, 2.2, -1.5], [70, 2.9, 2.9, 2.9, -1.5], [84, 2.8, 2.8, 2.8, -1.5], [92, 2.1, 2.1, 2.1, -1.5]], far ? 6 : 16, SLATE, far, { x: s * 6.6, mouth: 2.5, nozzle: 2.2 }), 1, 4);
    if (!far) put(block(s * 6.6, 0.6, 78, 1.2, 1.8, 9, BLACK, 0.4, WORN, 0.7), 1, 4);
  }
  yield;
  const g = merge([...halves[0], ...halves[1]]); g.cut = halves[0].reduce((a, P) => a + P.i.length, 0);
  return g;
}
function seal(P) { return Part.prototype.seal.call(P); }

// What moves: 'gun', a ball of a turret with two barrels (along -Z, pivoted at its middle); 'leaf', half of a well's doors,
// hinged along its outer edge at x = 0 and lying toward +X
export function buildSubPiece(what) {
  const o = [];
  if (what === 'gun') {
    o.push(hull([[-2.9, 1.1, 0.9, 1.1, 0, 2.2], [-1.8, 2.3, 1.7, 1.9, 0, 2.4], [0.6, 2.7, 2, 2, 0, 2.4], [2.4, 2.1, 1.6, 1.8, 0, 2.3], [3.4, 1, 0.8, 1, 0, 2]], 16, SLATE, false));
    for (const s of [1, -1]) o.push(hull([[-9.6, 0.24, 0.24, 0.24, 0.1], [-9, 0.32, 0.32, 0.32, 0.1], [-8.6, 0.2, 0.2, 0.2, 0.1], [-4, 0.28, 0.28, 0.28, 0.1], [-2, 0.46, 0.46, 0.46, 0.1]], 8, METAL, true, { x: s * 0.95 }), block(s * 2.5, -0.5, 0.6, 0.8, 1.4, 2.2, WORN, 0.7));
    o.push(block(0, 1.7, 0.9, 1.3, 0.7, 1.6, STEEL, 0.7), drum(0, -2.4, 0, 3.1, 3, 1.2, WORN, 18));
  } else {
    const w = WELL.w, l = WELL.l * 2 - 0.3;
    o.push(block(w / 2, -0.35, 0, w - 0.06, 0.6, l, PIT, 0.98, SLATE), block(w / 2, 0.24, 0, w * 0.62, 0.22, l * 0.86, BLACK, 0.94));
    for (const z of [-0.36, 0, 0.36]) o.push(block(w * 0.45, -0.85, z * l, w * 0.8, 0.5, 0.5, CREAM));
    for (const z of [-0.42, 0.42]) o.push(block(0.4, 0.1, z * l, 1, 0.55, 1.1, WORN, 0.8));
  }
  for (const P of o) tag(P); const g = merge(o); g.deleteAttribute('aTag');
  return g;
}
// The dark shape it makes under the water, seen from above: a long soft leaf, and behind it the pale trail of its bubbles, broken into
// patches; x, z with a strength at each corner (RGBA)
export function buildShade() {
  const rows = [[-100, 0.5, 0], [-92, 5, 0.75], [-70, 11, 1], [-20, 13, 1], [40, 13, 1], [70, 9, 0.9], [92, 5, 0.6], [104, 1, 0]], pos = [], col = [], idx = [];
  for (const [z, w, a] of rows) for (const [u, k] of [[-1.7, 0], [-0.8, 0.8], [0, 1], [0.8, 0.8], [1.7, 0]]) { pos.push(u * w, 0, z); col.push(0.004, 0.014, 0.018, a * k); }
  const T = 26, trail = Array.from({ length: T }, (_, k) => [80 + k * 17, 3 + k * 0.42, k === 0 || k === T - 1 ? 0 : (0.34 - 0.011 * k) * (k % 3 === 0 ? 0.35 : k % 3 === 1 ? 1 : 0.7)]);
  for (const [z, w, a] of trail) for (const [u, k] of [[-1.7, 0], [-0.7, 0.7], [0.1 * Math.sin(z), 1], [0.7, 0.7], [1.7, 0]]) { pos.push(u * w + 1.6 * Math.sin(z * 0.05), 0.12, z); col.push(0.42, 0.62, 0.66, a * k); }
  const n = rows.length; for (let j = 0; j + 1 < n + T; j++) if (j !== n - 1) for (let i = 0; i < 4; i++) { const a = j * 5 + i; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
