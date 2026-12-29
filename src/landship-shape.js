// Old Patience, the Charter's land-ship: a town on sixteen tracks, 360 metres long in this file and nearly three times that in the world (GROWN), put together over forty years out of whatever came by rail. This file is its shape and nothing
// else (src/landship.js drives it and fights it, and has all its numbers; src/landship-look.js draws it). Bow along -Z, +X to starboard, the ground at 0, metres, true size.
// The eye reads its size off what is made for people: rails a metre high, ladders, doors, two streets of sheds with lamps along them, washing. All of that is as small as it is.
import { SandBuild } from './sand-build.js';
import * as THREE from 'three';

export const GROWN = 2.8, MAN = 0.5;          // (round 34: how many times the metres of this file she is in the world, a kilometre long and as high as a hill; and how much smaller, for that, everything is drawn that is made for people: they did not grow)
export const LANDSHIP = 'Old Patience', LONG = 360, HIGH = 95, DECK = 36, WIDE = 43;
const HULL = [0.205, 0.118, 0.08], SAND = [0.32, 0.255, 0.17], PALE = [0.42, 0.36, 0.26], LEAD = [0.1, 0.095, 0.09], SOOT = [0.032, 0.03, 0.028], IRON = [0.145, 0.13, 0.115], RUST = [0.265, 0.11, 0.05], WOOD = [0.23, 0.165, 0.1], WARM = [1, 0.62, 0.27], EMBER = [1, 0.27, 0.05], WHITE = [0.55, 0.52, 0.45], BLUE = [0.16, 0.23, 0.27], GREEN = [0.15, 0.19, 0.12];
// What stands on the deck, from its foot up: [x, foot, z, width, height, length, colour, how much its top is drawn in (m)]. What is drawn is what is solid.
export const BLOCKS = [
  [0, 36, -24, 52, 16, 56, HULL, 1.2], [0, 52, -27, 38, 14, 42, SAND, 1], [0, 66, -33, 26, 14, 26, HULL, 0.8], [0, 80, -34, 40, 9, 20, PALE, 0.5], [0, 89, -34, 17, 6, 13, SAND, 0.8],          // the tower
  [0, 36, 44, 44, 25, 48, IRON, 2.4], [0, 36, 116, 44, 25, 48, IRON, 2.4],          // the engine houses
  [0, 36, 80, 32, 5, 23, LEAD, 0.6],          // the coaming round the furnace
];
export const FUNNELS = [[-9.5, 61, 44, 5, 34], [9.5, 61, 44, 5, 31], [-9.5, 61, 116, 5, 30], [9.5, 61, 116, 5, 33]];          // x, foot, z, radius, height
export const GUN = [0, 51, -98];          // the pivot of the main gun; its barrel reaches 118 m ahead of that
export const MUZZLE = 118;
const SLOPE = [[-180, 17, 25], [-160, 15, 35], [-152, 14, 36], [166, 14, 36], [180, 18, 34]];          // the hull from the side: z, its bottom, its top
const at = (z, k) => { let i = 0; while (i < SLOPE.length - 2 && z > SLOPE[i + 1][0]) i++; const a = SLOPE[i], b = SLOPE[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a[k] + (b[k] - a[k]) * t; };
export const PARTS = [
  { kind: 'turret', name: 'fore', at: [-28, 41, -58] }, { kind: 'turret', name: 'fore', at: [28, 41, -58] }, { kind: 'turret', name: 'aft', at: [-25, 41, 158] }, { kind: 'turret', name: 'aft', at: [25, 41, 158] },
  { kind: 'launcher', name: 'tower', at: [0, 70, -11] },
  { kind: 'radar', name: 'bridge', at: [0, 85, -34] },
  { kind: 'crane', name: 'port', at: [-34, 50, 8] }, { kind: 'crane', name: 'starboard', at: [34, 50, 80] },
  { kind: 'plate', house: 0, side: 1, at: [27.5, 50, 44] }, { kind: 'plate', house: 0, side: -1, at: [-27.5, 50, 44] }, { kind: 'plate', house: 1, side: 1, at: [27.5, 50, 116] }, { kind: 'plate', house: 1, side: -1, at: [-27.5, 50, 116] },
  { kind: 'engine', house: 0, at: [0, 49, 44], nozzle: [-9.5, 97, 44] }, { kind: 'engine', house: 1, at: [0, 49, 116], nozzle: [9.5, 95, 116] },
  { kind: 'core', at: [0, 42, 80] },
].map((p, i) => ({ up: p.kind === 'engine' ? 0 : 1, ...p, tag: i + 1, half: 0 }));
export const CORE = PARTS.length - 1;
export const TRACKS = [-126, -42, 42, 126].flatMap(z => [[-33.2, z, true], [33.2, z, true], [-11.5, z, false], [11.5, z, false]]);          // x, z, is it an outer one
export const LAMPS = { left: [-WIDE, 38, -150], right: [WIDE, 38, -150], top: [0, 113, -34], tail: [0, 38, 179] };

// Is a point (its own metres) inside it, or within `pad` of it?
export function solid(x, y, z, pad = 0) {
  const ax = Math.abs(x), az = Math.abs(z); if (ax > WIDE + pad || y > 98 + pad || y < -2 || az > 181 + pad) return false;
  if (y < at(z, 2) + pad && y > at(z, 1) - pad) return true; if (y < 18 + pad && (Math.abs(ax - 33.2) < 9 + pad || Math.abs(ax - 11.5) < 9 + pad) && (Math.abs(az - 42) < 40 + pad || Math.abs(az - 126) < 40 + pad)) return true;
  for (const b of BLOCKS) if (y > b[1] - pad && y < b[1] + b[4] + pad && ax < b[3] / 2 + pad && Math.abs(z - b[2]) < b[5] / 2 + pad) return true;
  for (const f of FUNNELS) if (y > f[1] && y < f[1] + f[4] + pad && Math.hypot(x - f[0], z - f[2]) < f[3] + pad) return true; return y < 60 + pad && ax < 17 + pad && Math.abs(z - GUN[2]) < 20 + pad;
}
// (the hull is some sixty thousand corners: its normals and colours go as bytes, a third of the room)
function packed(g) { for (const k of ['normal', 'color']) { const a = g.attributes[k].array, n = a.length / 3, b = k === 'normal' ? new Int8Array(n * 4) : new Uint8Array(n * 4), m = k === 'normal' ? 127 : 255; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) b[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + j])) * m); g.setAttribute(k, new THREE.BufferAttribute(b, 4, true)); } return g; }

// ---- the whole of it but what turns or comes off. far: what is left of it from three kilometres away
export function buildLandship(far = false) { const it = landshipSteps(far); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
export function* landshipSteps(far = false) {
  const B = new SandBuild(), on = (t = 0, glow = 0) => { B.now = [t, glow]; }, dice = (() => { let n = 7; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; })();
  // a flat patch on a wall that looks to +x, -x or -z (side 1, -1, 0): a window, a door, a grating, a mark of paint
  const patch = (x, y, z, w, h, side, col, glow = 0, tag = 0) => { if (glow && h < 2.2 && w < 2) { w *= MAN * 1.3; h *= MAN * 1.3; } on(tag, glow); const o = 0.08; B.face(side > 0 ? [[x + o, y, z + w / 2], [x + o, y, z - w / 2], [x + o, y + h, z - w / 2], [x + o, y + h, z + w / 2]] : side < 0 ? [[x - o, y, z - w / 2], [x - o, y, z + w / 2], [x - o, y + h, z + w / 2], [x - o, y + h, z - w / 2]] : [[x + w / 2, y, z - o], [x - w / 2, y, z - o], [x - w / 2, y + h, z - o], [x + w / 2, y + h, z - o]], col); on(); };
  const ladder = (x, y0, y1, z, s) => { for (const q of [-0.3, 0.3]) B.box(x + s * 0.22, y0, z + q, 0.09, y1 - y0, 0.09, PALE); for (let y = y0 + 0.4; y < y1; y += 0.55) patch(x + s * 0.2, y, z, 0.6, 0.09, s, PALE); };
  const rail = (x, y, z0, z1) => { for (let z = z0; z <= z1 + 0.01; z += 4) B.box(x, y, z, 0.11, 1.2 * MAN, 0.11, IRON); for (const h of [0.55 * MAN, 1.15 * MAN]) B.box(x, y + h, (z0 + z1) / 2, 0.09, 0.09, z1 - z0, IRON); };
  on(); B.dirt = 1;
  // the hull: courses of plate, a strake along each seam, no two plates out of one mill
  for (let i = 0; i < SLOPE.length - 1; i++) {
    const [z0, b0, t0] = SLOPE[i], [z1, b1, t1] = SLOPE[i + 1], w = WIDE, n = far || z1 - z0 < 30 ? 1 : 24;
    for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n, l = q => [b0 + (b1 - b0) * q, t0 + (t1 - t0) * q], [ba, ta] = l(k / n), [bb, tb] = l((k + 1) / n), rows = far ? 1 : 3;
      for (let r = 0; r < rows; r++) { const u = r / rows, v = (r + 1) / rows, A0 = ba + (ta - ba) * u, A1 = ba + (ta - ba) * v, B0 = bb + (tb - bb) * u, B1 = bb + (tb - bb) * v; for (const s of [1, -1]) { const c = far ? HULL : [HULL, HULL, SAND, HULL, RUST, HULL, HULL, GREEN, HULL, HULL, SAND][(k * 5 + r * 7 + (s > 0 ? 3 : 0) + i) % 11], q = 0.84 + 0.26 * dice(); B.face(s > 0 ? [[w, B0, b], [w, A0, a], [w, A1, a], [w, B1, b]] : [[-w, A0, a], [-w, B0, b], [-w, B1, b], [-w, A1, a]], c, q); } }
      B.face([[-w, ta, a], [-w, tb, b], [w, tb, b], [w, ta, a]], k % 5 === 1 ? WOOD : LEAD, 0.9 + 0.12 * (k % 3)); B.face([[w, ba, a], [w, bb, b], [-w, bb, b], [-w, ba, a]], SOOT, 0.7); }
  }
  { const [z0, b0, t0] = SLOPE[0], [z1, b1, t1] = SLOPE.at(-1), w = WIDE; B.face([[w, b0, z0], [-w, b0, z0], [-w, t0, z0], [w, t0, z0]], RUST, 0.8); B.face([[-w, b1, z1], [w, b1, z1], [w, t1, z1], [-w, t1, z1]], HULL, 0.9); }
  yield;
  // sixteen tracks: shoes as long as a man is high all round each, road wheels twice his height, a guard over the top
  for (const [x, z, outer] of TRACKS) {
    const W = 17, s = Math.sign(x), prof = [[-39.5, 10], [-33.5, 2.8], [-26, 0], [26, 0], [33.5, 2.8], [39.5, 10], [37, 15.6], [30, 18], [-30, 18], [-37, 15.6]], n = prof.length, fine = outer && !far;
    for (let i = 0; i < n; i++) { const [a, ya] = prof[i], [b, yb] = prof[(i + 1) % n], l = Math.hypot(b - a, yb - ya), m = fine ? Math.max(1, Math.round(l / 2.5)) : 1; for (let k = 0; k < m; k++) { const u = k / m, v = (k + (fine ? 0.82 : 1)) / m, p = q => [a + (b - a) * q, ya + (yb - ya) * q], [za, y0] = p(u), [zb, y1] = p(v), o = fine && k % 2 ? 0.3 : 0, nz = (yb - ya) / l * o, ny = -(b - a) / l * o; B.face([[x - W / 2, y0 + ny, z + za + nz], [x + W / 2, y0 + ny, z + za + nz], [x + W / 2, y1 + ny, z + zb + nz], [x - W / 2, y1 + ny, z + zb + nz]], k % 3 ? IRON : LEAD, 0.75 + 0.25 * (k % 2)); } }
    for (const q of [1, -1]) { const X = x + q * W / 2, side = prof.map(([a, y]) => [X, y, z + a]); B.face(q > 0 ? side.slice().reverse() : side, SOOT, 0.9); if (outer && q === s) for (let k = 0; k < (far ? 4 : 7); k++) { const wz = z - 27 + k * (far ? 18 : 9), r = far ? 6 : 4.2, y = far ? 7 : 5; B.tube([X - q * 0.4, y, wz], [X + q * 0.6, y, wz], r, r * 0.94, k % 3 === 1 ? RUST : IRON, far ? 6 : 12, 1, k % 2 ? HULL : RUST); if (!far) { B.tube([X, y, wz], [X + q * 1.4, y, wz], 1.2, 0.9, SOOT, 7, 1); if (k < 6) B.tube([X, 14, wz + 4.5], [X + q * 0.6, 14, wz + 4.5], 1.7, 1.7, IRON, 8, 1); } } }
    if (fine) { B.box(x + s * 1.4, 18.6, z, W + 3.6, 0.5, 76, SAND, 0, PALE, true); for (const k of [-30, -10, 10, 30]) B.box(s * (WIDE + 0.8), 18.6, z + k, 1.8, 6, 0.9, IRON, [0.7, 0, 0]); rail(s * (WIDE + 1.6), 19.1, z - 38, z + 38); yield; }
  }
  // what stands on the deck
  for (const [x, y, z, w, h, l, c, t] of BLOCKS) B.box(x, y, z, w, h, l, c, t, LEAD);
  B.tube([0, 35, GUN[2]], [0, 46, GUN[2]], 21, 19, IRON, far ? 10 : 28, 1, LEAD); if (!far) for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832; B.box(Math.cos(a) * 20.4, 36, GUN[2] + Math.sin(a) * 20.4, 0.7, 7.4, 0.7, HULL); }
  for (const [k, [x, y, z, r, h]] of FUNNELS.entries()) { on(k > 1 ? 14 : 13); B.tube([x, y - 1, z], [x, y + h, z], r, r * 0.84, k % 3 ? RUST : HULL, far ? 7 : 18); B.tube([x, y + h - 7, z], [x, y + h + 0.8, z], r * 0.98, r * 0.98, SOOT, far ? 7 : 18, 1, SOOT); if (!far) { for (const q of [6, 14, 22]) B.tube([x, y + q, z], [x, y + q + 0.7, z], r * 1.03, r * 1.02, IRON, 18); ladder(x + r * 0.98, y, y + h - 6, z, 1); } on(); }
  { on(CORE + 1); const [x, , z] = PARTS[CORE].at; B.tube([x, 40, z], [x, 42.5, z], 10.5, 10, IRON, far ? 8 : 22); on(CORE + 1, 3); B.tube([x, 39, z], [x, 41.6, z], 9, 8.4, EMBER, far ? 8 : 18, 1, [1, 0.72, 0.36]); on(); }
  if (far) {          // (its lamps are what is seen of it first)
    for (const s of [1, -1]) { patch(s * 26, 41, -24, 46, 1.6, s, WARM, 0.9); patch(s * 19, 57, -27, 32, 1.6, s, WARM, 0.9); patch(s * 20, 83, -34, 16, 3, s, WARM, 1.1); for (const y of [22, 29]) for (let z = -140; z < 160; z += 22) patch(s * WIDE, y, z, 11, 0.8, s, WARM, 0.7); for (let z = -140; z < 170; z += 20) { on(0, 1.6); B.box(s * 40, 42, z, 1.2, 1.2, 1.2, WARM); on(); } for (let z = -132; z < 166; z += 26) B.box(s * 37.5, 36, z, 8, 6.5, 13, [HULL, SAND, RUST][Math.abs(z) % 3], 0.3, LEAD); }
    patch(0, 83, -44, 36, 3.4, 0, WARM, 1.2); for (let i = -5; i <= 5; i++) B.tube([i * 7.6, 5, -188], [i * 7.7, 27, -179], 1, 1, RUST, 4); return packed(B.geometry(true)); }
  yield;
  // the tower: the bridge's long glass, five floors of windows, galleries, stairs, masts
  patch(0, 82.6, -44.05, 37, 4, 0, WARM, 1.2); for (let i = 0; i < 13; i++) B.box(-18 + i * 3, 82.3, -44.2, 0.3, 4.6, 0.25, LEAD); B.box(0, 88.4, -45, 41, 0.5, 3, LEAD, 0, null, true);
  for (let i = 0; i < 9; i++) { if (dice() < 0.8) patch(-20 + i * 5, 40, -52.1 + 0.9, 1.5, 1.9, 0, WARM, 0.8); if (dice() < 0.8 && i < 7) patch(-13.5 + i * 4.5, 56, -48.1 + 0.6, 1.5, 1.9, 0, WARM, 0.8); }
  for (const s of [1, -1]) {
    for (let i = 0; i < 11; i++) for (const y of [38, 45]) if (dice() < 0.72) patch(s * (26 - (y - 36) * 0.075), y, -49 + i * 5, 1.4, 1.9, s, WARM, 0.85); for (let i = 0; i < 9; i++) for (const y of [54, 60]) if (dice() < 0.72) patch(s * (19 - (y - 52) * 0.07), y, -45 + i * 4.6, 1.4, 1.9, s, WARM, 0.85);
    for (let i = 0; i < 6; i++) for (const y of [68, 74]) if (dice() < 0.7) patch(s * (13 - (y - 66) * 0.057), y, -43.5 + i * 4.2, 1.3, 1.8, s, WARM, 0.85); for (let i = 0; i < 5; i++) patch(s * 19.85, 82.6, -42 + i * 4, 3.2, 4, s, WARM, 1.2);
    for (const [y, x, z0, z1] of [[52, 25.2, -52, 4], [66, 18.4, -48, -6], [80, 12.6, -46, -20], [59, 19, -48, -6], [44, 26, -52, 4]]) { B.box(s * (x + 1), y - 0.3, (z0 + z1) / 2, 2.6, 0.35, z1 - z0, LEAD, 0, null, true); rail(s * (x + 2.2), y, z0, z1); }
    ladder(s * 26, 36, 52, -8, s); ladder(s * 19, 52, 66, -14, s); ladder(s * 13, 66, 80, -24, s); ladder(s * 22, 36, 60, 26, s); ladder(s * 22, 36, 60, 98, s); for (const z of [-140, -84, 0, 84, 150]) ladder(s * WIDE, 19, 36, z, s);
    yield;
    // the side: ribs, three rows of ports, rivets along every course, scuppers that have run rust for forty years, and a rail along the edge
    for (let z = -148; z <= 164; z += 8) B.box(s * (WIDE + 0.25), 15.5, z, 0.8, 20.4, 1, HULL);
    for (const y of [23, 28.4, 32.6]) for (let z = -145; z < 164; z += 4) { if ((z + 148) % 8 === 0) continue; const r = dice(); if (r < 0.46) patch(s * (WIDE + 0.02), y, z, 1.1, 1.3, s, WARM, r < 0.3 ? 0.9 : 0.3); else if (r < 0.52) patch(s * (WIDE + 0.02), y - 1, z, 2.2, 2.6, s, SOOT); }
    for (const y of [21.4, 26.6, 35.4]) for (let z = -147; z < 164; z += 2) { if ((z + 148) % 8 < 1.2) continue; patch(s * (WIDE + 0.04), y, z, 0.3, 0.3, s, PALE); }
    for (let z = -140; z < 160; z += 31) { patch(s * (WIDE + 0.03), 18, z, 0.9 + dice(), 15, s, RUST); B.tube([s * WIDE, 33, z], [s * (WIDE + 1.6), 32.5, z], 0.5, 0.5, SOOT, 6, 1); }
    rail(s * (WIDE - 0.4), 36, -150, 166); yield;
    // the street: sheds along the rail with doors, windows and tin roofs, a lamp every sixteen metres, drums, washing lines, awnings
    for (let z = -136, k = 0; z < 146; k++) { const l = 8 + dice() * 7, h = 3.6 + dice() * 4, w = 6.4 + dice() * 1.6, x = s * (WIDE - 1.6 - w / 2), c = [HULL, SAND, WOOD, BLUE, RUST, GREEN][(dice() * 6) | 0], gap = Math.abs(z + l / 2 - (s < 0 ? 8 : 80)) < 15; if (!gap) { B.box(x, 36, z + l / 2, w, h, l, c, 0.1); B.box(x, 36 + h, z + l / 2, w + 0.9, 0.3, l + 0.9, dice() < 0.5 ? RUST : LEAD, 0, null, true); patch(x - s * w / 2, 36, z + l * 0.28, 1.1, 2.1, -s, SOOT); for (let j = 0; j < 2; j++) if (dice() < 0.75) patch(x - s * w / 2, 37.2, z + l * (0.55 + 0.27 * j), 1.1, 1, -s, WARM, 1); if (dice() < 0.5) patch(x + s * w / 2, 37.4, z + l * 0.5, 1.2, 1, s, WARM, 0.9); if (dice() < 0.4) B.tube([x, 36 + h, z + l * 0.7], [x, 38.4 + h, z + l * 0.7], 0.22, 0.2, SOOT, 5, 1); if (dice() < 0.35) B.box(x - s * (w / 2 + 1.1), 38.6, z + l * 0.5, 2.2, 0.14, l * 0.7, dice() < 0.5 ? WHITE : BLUE, 0, null, true); } z += l + 1 + dice() * 5; }
    for (let z = -142; z < 166; z += 16) { B.box(s * 31.5, 36, z, 0.2, 5.2, 0.2, IRON); B.box(s * 32, 41, z, 1.2, 0.14, 0.14, IRON); on(0, 2); B.box(s * 32.5, 40.4, z, 0.6, 0.6, 0.6, WARM); on(); }
    for (let k = 0; k < 16; k++) { const z = -130 + dice() * 280, x = s * (30.4 + dice() * 2); B.tube([x, 36, z], [x, 37.1, z], 0.42, 0.42, [RUST, BLUE, SAND][k % 3], 7, 1); } B.tube([s * 24.4, 36.8, -52], [s * 24.4, 36.8, -78], 0.9, 0.9, RUST, 7); B.tube([s * 18, 37, 5], [s * 18, 37, 19], 1.1, 1.1, RUST, 7); B.tube([s * 18.5, 37, 69], [s * 18.5, 37, 91], 1.1, 1.1, RUST, 7);
    yield;
    // the tubs of its small guns, a long way up each side, and the grates of the engine houses: what the plates are there to cover
    for (const z of [-118, 20, 96, 140]) { B.tube([s * 40, 41, z], [s * 40, 43, z], 2.6, 2.6, IRON, 10, 1, SOOT); B.tube([s * 40, 36, z], [s * 40, 41, z], 0.6, 0.6, IRON, 6); for (const q of [-0.5, 0.5]) B.tube([s * 40, 43.6, z + q], [s * 44.2, 45, z + q], 0.14, 0.1, SOOT, 4); }
    for (const h of [0, 1]) for (let i = 0; i < 7; i++) { const z = (h ? 116 : 44) - 18 + i * 6; on(13 + h); B.box(s * 21.2, 39, z, 0.9, 15, 4.4, SOOT); patch(s * 21.75, 40.4, z, 0.8, 11.6, s, EMBER, 1.5, 13 + h); patch(s * 21.75, 40.4, z + 1.5, 0.5, 11.6, s, EMBER, 1.1, 13 + h); on(); }
  }
  // roofs of the engine houses: ventilators, steam pipes, a tank each; the stern: a crew's yard, washing, somebody's garden in oil drums
  for (const z0 of [44, 116]) { for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const z = z0 - 17 + k * 11; B.tube([s * 17, 60.5, z], [s * 17, 64, z], 1.1, 1.1, IRON, 8); B.tube([s * 17, 64, z], [s * 17, 65, z], 1.9, 1.6, SAND, 8, 1); } B.box(0, 61, z0, 8, 3, 22, RUST, 0.4); }
  B.tube([-30, 36, 172], [-30, 43, 172], 4, 4, BLUE, 14, 1, LEAD); for (let k = 0; k < 5; k++) { B.box(-12 + k * 6, 36, 176, 0.16, 4, 0.16, PALE); if (k < 4) { B.box(-9 + k * 6, 39.7, 176, 6, 0.06, 0.06, PALE); for (let j = 0; j < 4; j++) B.box(-11 + k * 6 + j * 1.35, 38.2 + (j % 2) * 0.3, 176, 1, 1.5 - (j % 2) * 0.3, 0.06, [WHITE, BLUE, WHITE, RUST, WHITE][(j + k) % 5]); } } for (let k = 0; k < 9; k++) { B.tube([14 + k * 2, 36, 172], [14 + k * 2, 37, 172], 0.5, 0.5, RUST, 6, 1, GREEN); B.box(14 + k * 2, 37, 172, 0.7, 0.6 + 0.5 * (k % 3), 0.7, GREEN, 0.2); }
  // the bow: a plough of old rails as wide as she is, chains, and what the Quartermaster has painted there: tallies, five by five
  for (let i = -8; i <= 8; i++) B.tube([i * 5.1, 4, -190], [i * 5.15, 27, -179.5], 0.75, 0.75, i % 3 ? RUST : IRON, 5); for (const [y, z] of [[4, -190.4], [11.5, -187], [19, -183.4]]) B.box(0, y, z, 88, 1.4, 1.4, IRON, 0, null, true); for (const s of [1, -1]) { B.tube([s * 24, 33, -172], [s * 26, 12, -186], 0.8, 0.8, SOOT, 5); B.box(s * 16, 35.6, -160, 7, 1.4, 9, HULL, 0.3); }
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const z = -140 + k * 6.6; for (let j = 0; j < 4; j++) patch(s * (WIDE + 0.72), 24, z + j * 1.1, 0.42, 5.2, s, WHITE); }
  // the masts on top, with stays and arms; two beacons
  B.tube([0, 95, -34], [0, 114, -34], 0.6, 0.2, IRON, 6); for (const [y, w] of [[101, 16], [106.5, 11]]) { B.box(0, y, -34, w, 0.3, 0.3, IRON); for (const s of [1, -1]) B.tube([s * w / 2, y, -34], [s * w / 2, y + 3.4, -34], 0.1, 0.06, IRON, 4); } for (const s of [1, -1]) { B.tube([s * 7.8, 101, -34], [s * 18, 89, -34], 0.07, 0.07, SOOT, 3); B.tube([s * 15, 89, -40], [s * 15, 99, -40], 0.2, 0.08, IRON, 4); }
  return packed(B.geometry(true));
}
// What comes off or turns: 'plate' (middle at 0, outside toward +X), 'crane' (its foot at -14, turning about Y, its arm along -Z), 'house' and 'barrels' (a gun as large as a house, its barrels
// along -Z), 'gun' (the main gun, its pivot at 0, its barrel along -Z), 'door' (one leaf of the furnace's two, its hinge along z at 0, lying toward +X)
export function buildLandshipPiece(what) {
  const B = new SandBuild(), rivets = (X, y, z0, z1, d, q = 0.22) => { for (let z = z0; z <= z1; z += d) { const x = X(y) + 0.05, x1 = X(y + 0.4) + 0.05; B.face([[x, y - q, z + q], [x, y - q, z - q], [x1, y + q, z - q], [x1, y + q, z + q]], PALE, 0.9); } };
  if (what === 'plate') {          // a slab of armour fifty metres long and as high as a house of eight floors, in five panels with different pasts: ribs, a rim, rivets, ladders, the chains it hangs by
    const lo = -13.6, hi = 12.6, lean = 4, X = y => 2 - (y - lo) / (hi - lo) * lean; for (let k = 0; k < 5; k++) { const z0 = -25 + k * 10, z1 = z0 + 9.7, c = [HULL, SAND, RUST, HULL, GREEN][k], o = 0.9 + 0.12 * (k % 2); B.face([[X(lo) + o, lo, z1], [X(lo) + o, lo, z0], [X(hi) + o, hi, z0], [X(hi) + o, hi, z1]], c, [0.72, 0.72, 1.05, 1.05]); B.face([[X(lo) - 1, lo, z0], [X(lo) - 1, lo, z1], [X(hi) - 1, hi, z1], [X(hi) - 1, hi, z0]], LEAD, 0.7); B.face([[X(hi) + o, hi, z1], [X(hi) + o, hi, z0], [X(hi) - 1, hi, z0], [X(hi) - 1, hi, z1]], c, 1.15); for (const [z, d] of [[z0, -1], [z1, 1]]) { const P = [[X(lo) + o, lo, z], [X(lo) - 1, lo, z], [X(hi) - 1, hi, z], [X(hi) + o, hi, z]]; B.face(d < 0 ? P : P.reverse(), LEAD, 0.8); } }
    for (const y of [-12.6, -6.4, -0.2, 6, 11.4]) rivets(q => X(q) + 1, y, -24.4, 24.6, 1.6); for (const z of [-15.2, 4.8]) for (let y = lo + 0.6; y < hi; y += 0.8) { const x = X(y) + 1.15; B.face([[x, y, z + 0.45], [x, y, z - 0.45], [x, y + 0.14, z - 0.45], [x, y + 0.14, z + 0.45]], PALE); } for (const z of [-20, 0, 20]) { B.tube([X(hi), hi, z], [X(hi) - 5.6, hi + 7.4, z], 0.4, 0.4, SOOT, 5); B.box(X(hi) + 0.3, hi - 0.8, z, 2.6, 2.4, 1.8, IRON); }
  } else if (what === 'crane') {
    B.tube([0, -14, 0], [0, -8, 0], 6, 5, IRON, 14); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; B.box(Math.cos(a) * 5.7, -14, Math.sin(a) * 5.7, 0.6, 5.6, 0.6, HULL); } B.tube([0, -8, 0], [0, -6.6, 0], 7, 7, LEAD, 14, 1); B.box(0, -6.6, 2, 9, 8, 13, SAND, 0.4, RUST); B.box(-3.2, -6.6, -6, 3.6, 5, 3.4, BLUE, [0.2, 0.8, 0]); B.now = [0, 1.2]; B.box(-3.2, -4.4, -7.4, 2.8, 1.8, 0.6, WARM); B.now = 0; B.box(0, -5.6, 11, 10, 7, 5, SOOT, 0.3); for (let y = -6; y < 1; y += 0.8) B.box(4.7, y, 0, 0.12, 0.12, 0.9, PALE);
    const lattice = (a, b, r0, r1, n) => { const flat = Math.abs(b[2] - a[2]) > Math.abs(b[1] - a[1]), p = (t, i) => { const r = r0 + (r1 - r0) * t, s = i & 1 ? 1 : -1, q = i & 2 ? 1 : -1; return [a[0] + (b[0] - a[0]) * t + s * r, a[1] + (b[1] - a[1]) * t + (flat ? q * r : 0), a[2] + (b[2] - a[2]) * t + (flat ? 0 : q * r)]; }; for (let i = 0; i < 4; i++) B.tube(p(0, i), p(1, i), 0.36, 0.28, RUST, 4); for (let k = 0; k < n; k++) for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { B.tube(p(k / n, i), p((k + 1) / n, j), 0.16, 0.16, IRON, 3); B.tube(p(k / n, i), p(k / n, j), 0.14, 0.14, IRON, 3); } };
    lattice([0, 1.4, 0], [0, 42, 0], 2.7, 1.6, 9); lattice([0, 35, 2], [0, 46, -68], 2, 0.8, 14); B.tube([0, 42, 0], [0, 46.6, -67], 0.13, 0.13, SOOT, 3); B.tube([0, 42, 0], [0, 1.4, 11], 0.16, 0.16, SOOT, 3); B.tube([0, 45.6, -67], [0, 21, -67], 0.12, 0.12, SOOT, 3); B.box(0, 18, -67, 2.4, 3, 2.4, RUST, 0.3, null, true); B.tube([0, 15.4, -67], [0, 18.2, -67], 1, 0.3, IRON, 6, 1);
  } else if (what === 'house') {          // a gun of its second battery: a turret with a door in its back and rungs up its side
    B.tube([0, -5, 0], [0, -2.4, 0], 11.5, 11.5, LEAD, 22); B.box(0, -2.4, 2.4, 21, 8.2, 25, SAND, [1.6, 3.4, 1], HULL); B.box(0, -0.6, -11.2, 17, 5, 4, LEAD, 0.4); for (const s of [1, -1]) { B.box(s * 10.2, 0.4, 8, 3, 2.4, 4, PALE, 0.4); B.box(s * 5.4, 5.8, 4, 2.2, 1.4, 2.8, LEAD, 0.2); for (let y = -2; y < 5.6; y += 0.8) B.box(s * 10.9, y, 0, 0.2, 0.12, 0.9, PALE); } B.box(0, -2.4, 15.05, 1.4, 2.3, 0.2, SOOT); B.box(0, 5.8, 9.6, 6, 1.2, 4, RUST, 0.2);
  } else if (what === 'barrels') for (const x of [-5.4, 0, 5.4]) { B.box(x, -1.7, -14, 3.4, 3.4, 7, LEAD, 0.2, null, true); B.tube([x, 0, -17], [x, 0, -31], 1.25, 1.05, PALE, 9); B.tube([x, 0, -31], [x, 0, -45], 0.9, 0.72, LEAD, 9); B.tube([x, 0, -45], [x, 0, -47.4], 1.05, 1.05, SOOT, 9, 1, SOOT); }
  else if (what === 'gun') {          // the main gun: a breech like a boiler house, a barrel a hundred metres long in rings, coils round it that take the light first
    B.box(0, -5, 4, 34, 15, 44, HULL, [3, 7, 2], LEAD); B.box(0, 10, 10, 18, 4, 20, SAND, 0.8, RUST); for (const s of [1, -1]) { B.box(s * 17.4, -5, 4, 2.4, 11, 36, RUST, [0.6, 0, 0]); for (let z = -12; z < 22; z += 5) B.box(s * 18.8, -5, z, 0.7, 10.6, 0.9, IRON); B.tube([s * 9, 6, -14], [s * 5.4, 3.4, -44], 1.3, 0.8, IRON, 7, 1); }
    B.tube([0, 1.5, -14], [0, 1.5, -46], 8.2, 6.6, IRON, 18); B.tube([0, 1.5, -46], [0, 1.5, -112], 5, 3.9, LEAD, 16); B.tube([0, 1.5, -112], [0, 1.5, -118], 5.6, 6, SOOT, 16); B.tube([0, 1.5, -118], [0, 1.5, -108], 4, 3, SOOT, 14, 1, EMBER); for (let k = 0; k < 9; k++) { const z = -50 - k * 7, r = 6 - k * 0.14; B.tube([0, 1.5, z], [0, 1.5, z - 2.6], r, r, k % 2 ? RUST : PALE, 16); B.tube([0, 1.5, z - 2.6], [0, 1.5, z - 2.7], r, 4, SOOT, 16); B.tube([0, 1.5, z + 0.1], [0, 1.5, z], 4, r, SOOT, 16); }
  } else { B.box(8.4, -0.4, 0, 16.6, 1.6, 21, HULL, 0.4, SAND, true); for (const z of [-7, 0, 7]) B.box(8.4, 1.2, z, 15, 0.8, 1.2, IRON); for (let k = 0; k < 9; k++) for (const x of [2, 14.8]) B.box(x, 1.2, -9 + k * 2.25, 0.4, 0.2, 0.4, PALE); }
  return B.geometry();
}
