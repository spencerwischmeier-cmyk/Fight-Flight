// Old Patience, the Charter's land-ship: a fortress on eight tracks, as long as a street, put together over forty years out of whatever came by rail. This file is its shape and
// nothing else (src/landship.js drives it and fights it, src/landship-look.js draws it). Bow along -Z, +X to starboard, the ground at 0, metres, true size.
// What tells it from a kilometre off: two rows of tracks as high as a house, two engine houses with a chimney each behind leaning plates of armour, two cranes that stand over
// everything, and a tower like a railway signal box that somebody went on building.
import { SandBuild } from './sand-build.js';

export const LANDSHIP = 'Old Patience', LONG = 180, DECK = 20;
const HULL = [0.215, 0.125, 0.085], SAND = [0.33, 0.265, 0.18], PALE = [0.42, 0.36, 0.26], LEAD = [0.105, 0.1, 0.095], SOOT = [0.035, 0.032, 0.03], IRON = [0.15, 0.135, 0.12], RUST = [0.27, 0.115, 0.055], WOOD = [0.23, 0.165, 0.1], WARM = [1, 0.62, 0.27], EMBER = [1, 0.27, 0.05], WHITE = [0.55, 0.52, 0.45], BLUE = [0.17, 0.24, 0.28];
// What stands on the deck, from its foot up: [x, foot, z, width, height, length, colour, how much its top is drawn in (m)]. What is drawn is what is solid.
export const BLOCKS = [
  [0, 20, -50, 17, 7, 17, HULL, 1.2],          // the foot of the second gun
  [0, 20, -20, 25, 9, 27, HULL, 0.8], [0, 29, -20, 19, 8, 21, SAND, 0.6], [0, 37, -23, 13, 9, 13, HULL, 0.5], [0, 46, -24, 17, 5.5, 11, PALE, 0.3], [0, 51.5, -24, 9, 3.4, 7, SAND, 0.4],          // the tower
  [0, 20, 21, 21, 12, 23, IRON, 1.6], [0, 20, 51, 21, 12, 23, IRON, 1.6],          // the engine houses
  [0, 20, 68, 14, 4, 7, HULL, 0.4],
];
export const FUNNELS = [[0, 32, 21, 3.4, 23], [0, 32, 51, 3.4, 21]];          // x, foot, z, radius, height
const SLOPE = [[-90, 9, 13.5], [-80, 8, 19.6], [-76, 7.4, 20], [82, 7.4, 20], [90, 9.5, 19]];          // the hull from the side: z, its bottom, its top
const at = (z, k) => { let i = 0; while (i < SLOPE.length - 2 && z > SLOPE[i + 1][0]) i++; const a = SLOPE[i], b = SLOPE[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; };
export const WIDE = 21.5;
export const PARTS = [
  { kind: 'turret', name: 'fore', at: [0, 23.2, -71] }, { kind: 'turret', name: 'fore', at: [0, 30.2, -50] }, { kind: 'turret', name: 'aft', at: [0, 40.2, -10.5] }, { kind: 'turret', name: 'aft', at: [0, 23.2, 80] },
  { kind: 'launcher', name: 'aft', at: [0, 27.4, 68] },
  { kind: 'radar', name: 'bridge', at: [0, 49, -24] },
  { kind: 'crane', name: 'port', at: [-17, 27, 4], jib: 36 }, { kind: 'crane', name: 'starboard', at: [17, 27, 36], jib: 36 },
  { kind: 'plate', house: 0, side: 1, at: [15.2, 27.4, 21] }, { kind: 'plate', house: 0, side: -1, at: [-15.2, 27.4, 21] }, { kind: 'plate', house: 1, side: 1, at: [15.2, 27.4, 51] }, { kind: 'plate', house: 1, side: -1, at: [-15.2, 27.4, 51] },
  { kind: 'engine', house: 0, at: [0, 27, 21], nozzle: [0, 55, 21] }, { kind: 'engine', house: 1, at: [0, 27, 51], nozzle: [0, 53, 51] },
  { kind: 'core', at: [0, 23.5, 36] },
].map((p, i) => ({ up: p.kind === 'engine' ? 0 : 1, ...p, tag: i + 1, half: 0 }));
export const CORE = PARTS.length - 1;
export const LAMPS = { left: [-WIDE, 21, -78], right: [WIDE, 21, -78], top: [0, 66, -24], tail: [0, 22, 89] };

// Is a point (its own metres) inside it, or within `pad` of it?
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x); if (ax > WIDE + pad || y > 60 + pad || y < -2 || z < -91 - pad || z > 91 + pad) return false;
  if (y < at(z, 2) + pad && y > at(z, 1) - pad) return true; if (y < 9.5 && ax > 11 - pad && Math.abs(z) < 84 + pad) return true;
  for (const [bx, y0, bz, w, h, l] of BLOCKS) if (y > y0 - pad && y < y0 + h + pad && Math.abs(x - bx) < w / 2 + pad && Math.abs(z - bz) < l / 2 + pad) return true;
  for (const [fx, y0, fz, r, h] of FUNNELS) if (y > y0 && y < y0 + h + pad && Math.hypot(x - fx, z - fz) < r + pad) return true; return false;
}

// ---- the whole of it but what turns or comes off. far: what is left of it from three kilometres away
export function buildLandship(far = false) { const it = landshipSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
export function* landshipSteps(far = false) {
  const B = new SandBuild(), on = (t = 0, glow = 0) => { B.now = [t, glow]; }, win = (x, y, z, w, h, side) => { on(0, 0.9); const o = 0.06; B.face(side > 0 ? [[x + o, y, z + w / 2], [x + o, y, z - w / 2], [x + o, y + h, z - w / 2], [x + o, y + h, z + w / 2]] : side < 0 ? [[x - o, y, z - w / 2], [x - o, y, z + w / 2], [x - o, y + h, z + w / 2], [x - o, y + h, z - w / 2]] : [[x + w / 2, y, z - o], [x - w / 2, y, z - o], [x - w / 2, y + h, z - o], [x + w / 2, y + h, z - o]], WARM); on(); };
  on(); B.dirt = 1;
  // the hull: a box with a bow that ploughs, in courses of plate with a strake along each seam
  for (let i = 0; i < SLOPE.length - 1; i++) {
    const [z0, b0, t0] = SLOPE[i], [z1, b1, t1] = SLOPE[i + 1], w = WIDE, n = far || z1 - z0 < 20 ? 1 : 13;
    for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n, l = q => [b0 + (b1 - b0) * q, t0 + (t1 - t0) * q], [ba, ta] = l(k / n), [bb, tb] = l((k + 1) / n), c = [HULL, SAND, HULL, RUST, HULL, HULL, SAND][(k * 5 + i) % 7], q = 0.9 + 0.2 * (((k * 37) % 11) / 10);
      for (const s of [1, -1]) { const m = (ba + ta) / 2 + 0.8, m2 = (bb + tb) / 2 + 0.8, P = (y0, y1, y2, y3) => (s > 0 ? [[w, y0, b], [w, y0 === ba ? ba : y0, a], [w, y1, a], [w, y2, b]] : [[-w, y3, a], [-w, y0, b], [-w, y2, b], [-w, y1, a]]); void P; const lo = s > 0 ? [[w, bb, b], [w, ba, a], [w, m, a], [w, m2, b]] : [[-w, ba, a], [-w, bb, b], [-w, m2, b], [-w, m, a]], hi = s > 0 ? [[w, m2, b], [w, m, a], [w, ta, a], [w, tb, b]] : [[-w, m, a], [-w, m2, b], [-w, tb, b], [-w, ta, a]]; B.face(lo, c, [0.72 * q, 0.72 * q, q, q]); B.face(hi, [HULL, HULL, SAND][(k * 3 + i + (s > 0 ? 1 : 0)) % 3], q); }
      B.face([[-w, ta, a], [-w, tb, b], [w, tb, b], [w, ta, a]], k % 4 === 1 ? WOOD : LEAD, 0.95 + 0.1 * (k % 3)); }
  }
  { const [z0, b0, t0] = SLOPE[0], [z1, b1, t1] = SLOPE.at(-1), w = WIDE; B.face([[w, b0, z0], [-w, b0, z0], [-w, t0, z0], [w, t0, z0]], RUST, 0.8); B.face([[-w, b1, z1], [w, b1, z1], [w, t1, z1], [-w, t1, z1]], HULL, 0.9); }
  yield;
  // eight tracks, four a side: the shoe-plates all round each, road wheels between, a guard over the top
  for (const s of [1, -1]) for (const z of [-62, -21, 21, 62]) {
    const x = s * 16.6, W = 8.6, prof = [[-19.4, 5.2], [-16.5, 1.4], [-12.8, 0], [12.8, 0], [16.5, 1.4], [19.4, 5.2], [18.2, 8.2], [14.6, 9.6], [-14.6, 9.6], [-18.2, 8.2]], n = prof.length;
    for (let i = 0; i < n; i++) { const [a, ya] = prof[i], [b, yb] = prof[(i + 1) % n], l = Math.hypot(b - a, yb - ya), m = far ? 1 : Math.max(1, Math.round(l / 1.7)); for (let k = 0; k < m; k++) { const u = k / m, v = (k + (far ? 1 : 0.8)) / m, p = q => [a + (b - a) * q, ya + (yb - ya) * q], [z0, y0] = p(u), [z1, y1] = p(v), o = far ? 0 : k % 2 ? 0.16 : 0, nz = (yb - ya) / l * o, ny = -(b - a) / l * o; B.face([[x - W / 2, y0 + ny, z + z0 + nz], [x + W / 2, y0 + ny, z + z0 + nz], [x + W / 2, y1 + ny, z + z1 + nz], [x - W / 2, y1 + ny, z + z1 + nz]], k % 3 ? IRON : LEAD, 0.75 + 0.25 * (k % 2)); } }
    for (const q of [1, -1]) { const X = x + q * W / 2, side = prof.map(([a, y]) => [X, y, z + a]); B.face(q > 0 ? side.slice().reverse() : side, SOOT, 0.9); if (q === s) for (let k = 0; k < (far ? 3 : 6); k++) { const wz = z - 13 + k * (far ? 13 : 5.2), r = far ? 3.4 : 2.45, y = far ? 4.4 : 2.9; B.tube([X - q * 0.2, y, wz], [X + q * 0.35, y, wz], r, r * 0.94, k % 2 ? RUST : IRON, far ? 6 : 10, 1, HULL); if (!far) { B.tube([X, y, wz], [X + q * 0.75, y, wz], 0.7, 0.5, SOOT, 6, 1); B.tube([X, 7.2, wz + 2.4], [X + q * 0.35, 7.2, wz + 2.4], 0.95, 0.95, IRON, 7, 1); } } }
    if (!far) { B.box(x + s * 1.2, 9.9, z, W + 3.4, 0.35, 36.5, SAND, 0, PALE, true); for (const k of [-15, -5, 5, 15]) B.box(s * (WIDE + 0.5), 9.9, z + k, 1.1, 3.4, 0.5, IRON, [0.4, 0, 0]); }
    yield;
  }
  // what stands on the deck
  for (const [x, y, z, w, h, l, c, t] of BLOCKS) B.box(x, y, z, w, h, l, c, t, LEAD);
  for (const [k, [x, y, z, r, h]] of FUNNELS.entries()) { on(k ? 14 : 13); B.tube([x, y - 1, z], [x, y + h, z], r, r * 0.82, RUST, far ? 7 : 16); B.tube([x, y + h - 5, z], [x, y + h + 0.6, z], r * 0.95, r * 0.95, SOOT, far ? 7 : 16, 1, SOOT); if (!far) for (const q of [4, 9.5, 15]) B.tube([x, y + q, z], [x, y + q + 0.6, z], r * 1.03, r * 1.02, IRON, 16); on(); }
  { on(CORE + 1); const [x, , z] = PARTS[CORE].at; B.tube([x, 19.8, z], [x, 23.6, z], 5, 4.6, IRON, far ? 8 : 16); if (!far) { on(CORE + 1, 2.6); B.tube([x, 20, z], [x, 22.4, z], 3.9, 3.6, EMBER, 12, 1, [1, 0.72, 0.36]); } on(); }
  if (far) { for (const s of [1, -1]) { win(s * 9.4, 31, -20, 16, 1.4, s); win(s * 12.4, 23, -20, 22, 1.4, s); } win(0, 47.6, -29.4, 14, 2, 0); return B.geometry(true); }
  yield;
  // the tower's windows, galleries and stairs, the bridge's long glass, the masts on top
  win(0, 47.8, -29.42, 15, 2.3, 0); for (let i = 0; i < 6; i++) B.box(-6.4 + i * 2.56, 47.6, -29.6, 0.22, 2.7, 0.2, LEAD);
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) { win(s * 9.35, 32.4, -28 + i * 4, 1.5, 1.6, s); win(s * 12.35, 23.6, -30 + i * 5, 1.6, 1.5, s); if (i < 3) win(s * 6.4, 40.6, -26.6 + i * 3.6, 1.3, 1.5, s); if (i < 3) win(s * 8.42, 47.8, -27.4 + i * 3.4, 2.5, 2.3, s); }
    for (const [y, x, z0, z1] of [[29, 12.4, -33, -7], [37, 9.6, -30.4, -10], [46, 8.4, -29.4, -18.6]]) { B.box(s * (x + 0.6), y - 0.2, (z0 + z1) / 2, 2, 0.3, z1 - z0, LEAD, 0, null, true); for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) B.box(s * (x + 1.5), y, z, 0.12, 1.2, 0.12, IRON); for (const h of [0.55, 1.15]) B.box(s * (x + 1.5), y + h, (z0 + z1) / 2, 0.09, 0.09, z1 - z0, IRON); }
    // ladders up its sides
    for (const [x, y0, y1, z] of [[12.6, 20, 29, -13], [9.7, 29, 37, -17], [6.7, 37, 46, -20], [11, 20, 32, 11.5], [11, 20, 32, 41.5], [WIDE + 0.1, 10, 20, -8], [WIDE + 0.1, 10, 20, 46]]) { for (const q of [-0.4, 0.4]) B.box(s * (x + 0.25), y0, z + q, 0.1, y1 - y0, 0.1, PALE); for (let y = y0 + 0.5; y < y1; y += 0.62) B.box(s * (x + 0.25), y, z, 0.08, 0.08, 0.8, PALE); }
    // rivets and ribs along the hull, and a rail along the edge of the deck
    for (let z = -74; z <= 80; z += 7) { B.box(s * (WIDE + 0.12), 9.4, z, 0.5, 10.4, 0.7, HULL); if (z < 80) for (const y of [11.2, 14.6, 18.9]) for (let k = 1; k < 7; k++) { const X = s * (WIDE + 0.07), q = 0.13; B.face(s > 0 ? [[X, y - q, z + k + q], [X, y - q, z + k - q], [X, y + q, z + k - q], [X, y + q, z + k + q]] : [[X, y - q, z + k - q], [X, y - q, z + k + q], [X, y + q, z + k + q], [X, y + q, z + k - q]], PALE, 0.85); } }
    for (let z = -72; z <= 86; z += 4) B.box(s * (WIDE - 0.3), 20, z, 0.12, 1.3, 0.12, IRON); for (const h of [0.6, 1.25]) B.box(s * (WIDE - 0.3), 20 + h, 7, 0.09, 0.09, 158, IRON);
    // pipes from the engine houses to the tower, a lamp every so often, hung drums, chain lockers
    B.tube([s * 7.4, 21, -6.6], [s * 7.4, 21, 9.8], 0.55, 0.55, RUST, 6); B.tube([s * 7.4, 21, 32.4], [s * 7.4, 21, 39.6], 0.55, 0.55, RUST, 6); B.tube([s * 9.4, 20.7, -60], [s * 9.4, 20.7, -34], 0.4, 0.4, IRON, 5);
    for (const z of [-66, -38, 6, 34, 64]) { B.box(s * (WIDE - 1), 20, z, 0.16, 4.2, 0.16, IRON); on(0, 1.6); B.box(s * (WIDE - 1), 24.2, z, 0.5, 0.4, 0.5, WARM); on(); }
    for (const z of [-41, -37, 62.6]) for (let k = 0; k < 3; k++) B.tube([s * (13 + k * 1.5), 20, z], [s * (13 + k * 1.5), 21.7, z], 0.65, 0.65, [RUST, BLUE, SAND][k], 7, 1);
    yield;
  }
  // forward: a plough of old rails, anchor chains, a hatch, sandbags; aft: a lean-to, a water tank, somebody's washing
  for (let i = -5; i <= 5; i++) B.tube([i * 3.6, 3.2, -93.5], [i * 3.7, 14, -89.4], 0.42, 0.42, i % 2 ? RUST : IRON, 5); B.box(0, 3.2, -94, 40, 1.2, 1, IRON, 0, null, true); B.box(0, 8.6, -92, 39, 0.9, 0.9, RUST, 0, null, true);
  for (const s of [1, -1]) { B.box(s * 8, 20, -82, 4, 1, 5, HULL, 0.2); B.box(s * 14, 20, 74, 7, 4.6, 8, WOOD, [0.2, 0, 0], RUST); B.box(s * 14, 24.6, 74, 8.2, 0.3, 9.4, RUST); }
  B.tube([-13, 20, 84.5], [-13, 25, 84.5], 2.3, 2.3, BLUE, 12, 1, LEAD); B.box(12, 20, 87, 0.14, 4, 0.14, PALE); B.box(5, 20, 87, 0.14, 4, 0.14, PALE); B.box(8.5, 23.7, 87, 7, 0.05, 0.05, PALE); for (let k = 0; k < 5; k++) B.box(6 + k * 1.2, 22.3 + (k % 2) * 0.3, 87, 0.9, 1.4 - (k % 2) * 0.3, 0.05, [WHITE, BLUE, WHITE, RUST, WHITE][k]);
  // masts on the tower, with stays, and a long pennant of soot-black cloth; ventilators on the engine houses
  B.tube([0, 54.9, -24], [0, 68, -24], 0.35, 0.14, IRON, 5); for (const [y, w] of [[59, 9], [63, 6]]) B.box(0, y, -24, w, 0.18, 0.18, IRON); for (const s of [1, -1]) { B.tube([s * 4.4, 59.1, -24], [s * 8, 51.5, -24], 0.05, 0.05, SOOT, 3); B.tube([s * 5.5, 51.5, -27], [s * 5.5, 57, -27], 0.13, 0.06, IRON, 4); }
  for (const z of [14, 28, 44, 58]) for (const s of [1, -1]) { B.tube([s * 6.6, 31.8, z], [s * 6.6, 34, z], 0.8, 0.8, IRON, 8); B.tube([s * 6.6, 34, z], [s * 6.6, 34.5, z], 1.25, 1.1, SAND, 8, 1); }
  for (const h of [0, 1]) { on(13 + h); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const z = (h ? 51 : 21) - 8 + i * 5.2; B.box(s * 10.1, 22, z, 0.6, 7, 3.4, SOOT); on(13 + h, 1.4); B.box(s * 10.35, 23, z, 0.3, 4.6, 0.5, EMBER); on(13 + h); } on(); }          // (the grates in the sides of the engine houses: what the plates are there to cover)
  return B.geometry(true);
}
// What comes off or turns: 'plate' (middle at 0, outside toward +X), 'crane' (its foot at -7, turning about Y, its arm along -Z)
export function buildLandshipPiece(what) {
  const B = new SandBuild();
  if (what === 'plate') {          // a slab of armour thirty metres long, in three panels with different pasts, ribs behind, a rim, rows of rivets, chains it hangs by
    const top = 7.2, lean = 2.6, X = y => 1.2 - (y + 7.4) / 14.6 * lean; for (let k = 0; k < 3; k++) { const z0 = -14 + k * 9.4, z1 = z0 + 9.2, c = [HULL, SAND, RUST][k]; B.face([[X(-7.4) + 0.6, -7.4, z1], [X(-7.4) + 0.6, -7.4, z0], [X(top) + 0.6, top, z0], [X(top) + 0.6, top, z1]], c, [0.75, 0.75, 1.05, 1.05]); B.face([[X(-7.4) - 0.6, -7.4, z0], [X(-7.4) - 0.6, -7.4, z1], [X(top) - 0.6, top, z1], [X(top) - 0.6, top, z0]], LEAD, 0.7); B.face([[X(top) + 0.6, top, z1], [X(top) + 0.6, top, z0], [X(top) - 0.6, top, z0], [X(top) - 0.6, top, z1]], c, 1.15); for (const [z, d] of [[z0, -1], [z1, 1]]) { const P = [[X(-7.4) + 0.6, -7.4, z], [X(-7.4) - 0.6, -7.4, z], [X(top) - 0.6, top, z], [X(top) + 0.6, top, z]]; B.face(d < 0 ? P : P.reverse(), LEAD, 0.8); } }
    for (const y of [-6.6, -2.2, 2.2, 6.3]) for (let z = -13.4; z < 14; z += 1.34) { const x = X(y) + 0.64, q = 0.2; B.face([[x, y - q, z + q], [x, y - q, z - q], [x - 0.07, y + q, z - q], [x - 0.07, y + q, z + q]], PALE, 0.9); }
    for (const z of [-9, 0, 9]) { B.tube([X(top), top, z], [X(top) - 3.4, top + 4.6, z], 0.22, 0.22, SOOT, 4); B.box(X(top) + 0.2, top - 0.4, z, 1.6, 1.4, 1, IRON); }
  } else {
    B.tube([0, -7, 0], [0, -4, 0], 3.4, 3, IRON, 12); B.tube([0, -4, 0], [0, -3.2, 0], 3.8, 3.8, LEAD, 12, 1); B.box(0, -3.2, 1, 5, 4.2, 7, SAND, 0.3, RUST); B.box(-1.4, -3.2, -3.2, 2.1, 3.6, 2, BLUE, [0.1, 0.4, 0]); B.box(0, -2.6, 6, 5.6, 3.4, 3, SOOT, 0.2);
    // the mast and the arm: four bars each, crossed
    const lattice = (a, b, r0, r1, n) => { const p = (t, i) => { const r = r0 + (r1 - r0) * t, s = i & 1 ? 1 : -1, q = i & 2 ? 1 : -1; return [a[0] + (b[0] - a[0]) * t + s * r, a[1] + (b[1] - a[1]) * t + q * r * (Math.abs(b[2] - a[2]) > Math.abs(b[1] - a[1]) ? 1 : 0), a[2] + (b[2] - a[2]) * t + q * r * (Math.abs(b[2] - a[2]) > Math.abs(b[1] - a[1]) ? 0 : 1)]; }; for (let i = 0; i < 4; i++) B.tube(p(0, i), p(1, i), 0.2, 0.16, RUST, 4); for (let k = 0; k < n; k++) for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) B.tube(p(k / n, i), p((k + 1) / n, j), 0.1, 0.1, IRON, 3); };
    lattice([0, 1, 0], [0, 22, 0], 1.5, 0.9, 6); lattice([0, 18, 1], [0, 24, -36], 1.1, 0.5, 9); B.tube([0, 22, 0], [0, 24.4, -35.4], 0.08, 0.08, SOOT, 3); B.tube([0, 22, 0], [0, 1.4, 6], 0.1, 0.1, SOOT, 3); B.tube([0, 24, -35.5], [0, 12, -35.5], 0.07, 0.07, SOOT, 3); B.box(0, 10.6, -35.5, 1.2, 1.6, 1.2, RUST, 0.2, null, true); B.tube([0, 9.4, -35.5], [0, 10.8, -35.5], 0.5, 0.16, IRON, 5, 1);
  }
  return B.geometry();
}
