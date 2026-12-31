// The airfield on Harrow as it looks from the ground: the player lands there and is filmed from the runway's edge, so within
// NEAR metres the plain boxes of base.js give way to these shapes: sheds with ribs, rails and sliding doors, a tower with glass
// and a gallery, tanks with stairs, parked aircraft, vehicles, lamps on their stalks. One mesh, one draw call, made a piece a frame
// when somebody first comes near. Everything is laid out in the airfield's own metres (u along the runway, y up, v across it)
// and stands where base.js's PLAN has it, so what the game knows of the field (parts, lamps) stays true.
//
// The fourth number of a corner's colour says what it is made of (scenery.js, the CLOSE part of the land's shader):
//   0 to 1 plain, and how much it glows after dark; 2.4 a wall with windows; -0.35 glossy paint; -1 glass; -2 ribbed sheet metal;
//   -3 to -4 cloth that moves in the wind, more toward -4.
import { PLAN, MASTS, strokes } from './base.js';
import { dressShed, fireStation, shelter, round, betweenSheds, fenceJobs, clutter } from './base-yard.js';
import { PARKED, STANDING, bulk } from './base-crew.js';
import { SIZE } from './base-yard-rides.js';
import { inPlaces } from './in-sight.js';

export const NEAR = 2600;                                    // metres from the middle of the field within which this is drawn
import { kit, railing, ring, wheels, GLOSS, PANE, SHEET, WINDOWS, CAST, PLATE, CLEAR, CONCRETE, PALE, SHED, ROOFING, DOOR, STEEL, BLACK, GLASS, WHITE, YELLOW, ORANGE, RED, OLIVE, LIT, FLOOR } from './base-yard-kit.js';

// ---- the sheds
const ARCH = Array.from({ length: 15 }, (_, k) => { const t = Math.PI * (1 - k / 14), c = Math.cos(t); return [30 * Math.sign(c) * Math.abs(c) ** 0.55, Math.max(0, 16 * Math.sin(t) ** 0.62)]; }); ARCH[0][1] = ARCH[14][1] = 0;
const archAt = x => { for (let k = 0; k < 14; k++) if (x <= ARCH[k + 1][0] + 1e-6) { const [a, y] = ARCH[k], [b, z] = ARCH[k + 1]; return y + (z - y) * Math.min(1, Math.max(0, (x - a) / Math.max(b - a, 1e-6))); } return 0; };
// each shed was painted in its own year: walls, roof, door
const COATS = [[SHED, ROOFING, DOOR], [[0.265, 0.27, 0.25], [0.205, 0.215, 0.215], [0.345, 0.36, 0.34]], [[0.245, 0.215, 0.17], [0.30, 0.275, 0.245], [0.21, 0.255, 0.235]]];
function shed(K, u, v, n, doors) {
  const [SHED, ROOFING, DOOR] = COATS[(n - 1) % 3];
  const f = v + 22, b = v - 22, IN = 24, HIGH = 11.5;
  K.at(); K.cast(u, v, 30, 22, 13.5);
  for (let k = 0; k < 14; k++) {
    const [a, y] = ARCH[k], [c, z] = ARCH[k + 1];
    K.inside = 1; K.face([u, 4, v], [[u + a, y, b], [u + c, z, b], [u + c, z, f], [u + a, y, f]], k < 1 || k > 12 ? SHED : ROOFING, SHEET);
    K.face([u, 4, v], [[u + a, 0, b], [u + c, 0, b], [u + c, z, b], [u + a, y, b]], SHED, SHEET);
    for (const at of [b + 0.4, b + 14.4, b + 28.4, f - 0.5]) {                       // the ribs that hold it up show outside
      const o = p => [u + p[0] * 1.012, p[1] * 1.022 + 0.02], [p, q] = [o(ARCH[k]), o(ARCH[k + 1])];
      K.face([u, 4, v], [[p[0], p[1], at - 0.35], [q[0], q[1], at - 0.35], [q[0], q[1], at + 0.35], [p[0], p[1], at + 0.35]], STEEL);
      if (at > f - 1) K.face([u, 5, v], [[u + a, y, f], [u + c, z, f], [q[0], q[1], f - 0.15], [p[0], p[1], f - 0.15]], STEEL);
    }
    // the lining inside, which no sun reaches
    K.inside = 0.12; K.face([u, 60, v], [[u + a * 0.985, y * 0.975, b + 0.3], [u + c * 0.985, z * 0.975, b + 0.3], [u + c * 0.985, z * 0.975, f - 0.6], [u + a * 0.985, y * 0.975, f - 0.6]], [0.30, 0.315, 0.29], SHEET);
  }
  // the front above and beside the opening
  const xs = [...new Set([...ARCH.map(p => p[0]), -IN, IN])].sort((a, c) => a - c);
  K.inside = 1;
  for (let k = 0; k < xs.length - 1; k++) {
    const a = xs[k], c = xs[k + 1], low = Math.abs(a + c) / 2 < IN ? HIGH : 0;
    if (Math.max(archAt(a), archAt(c)) > low) K.face([u, 5, v], [[u + a, low, f], [u + c, low, f], [u + c, Math.max(low, archAt(c)), f], [u + a, Math.max(low, archAt(a)), f]], SHED, SHEET);
  }
  K.box(u, f + 0.75, HIGH, HIGH + 0.7, 58, 1.5, CONCRETE, CAST, true); K.box(u - IN - 0.5, f + 0.2, 0, HIGH, 1, 0.8, CONCRETE, CAST).box(u + IN + 0.5, f + 0.2, 0, HIGH, 1, 0.8, CONCRETE, CAST);
  K.figure(n, u, 14.05, f + 0.06, 2.3, WHITE);
  for (const x of [-18, 18]) K.box(u + x, f + 1.7, HIGH + 0.1, HIGH + 0.6, 1.1, 0.7, LIT, 1, true);                                // the lamps over the door
  K.box(u, f + 1.2, -0.05, 0.05, 50, 2.4, YELLOW);
  // eight leaves on three rails: `doors` says where the middle of each one stands
  doors.forEach((x, k) => {
    if (n === 1 && (k === 3 || k === 4)) return;               // (these two slide: base-crew.js, DOOR)
    const z = f + 0.35 + (k % 3) * 0.42; K.cast(u + x, z, 3.05, 0.25, HIGH);
    K.box(u + x, z, 0.12, HIGH, 6.1, 0.3, DOOR, SHEET); K.box(u + x, z + 0.17, 0.12, 1.25, 6.1, 0.05, YELLOW); K.box(u + x, z + 0.17, 7.4, 8.7, 4.6, 0.06, GLASS, PANE);
    for (const s of [-2.95, 2.95]) K.box(u + x + s, z + 0.18, 0.12, HIGH, 0.16, 0.08, STEEL);
    for (const y of [4.2, 9.6]) K.box(u + x, z + 0.18, y, y + 0.16, 6.1, 0.08, STEEL);
  });
  // inside: floor, back wall, lamps, benches
  K.inside = 0.16;
  K.face([u, -9, v], [[u - 29, 0.04, b + 0.4], [u + 29, 0.04, b + 0.4], [u + 29, 0.04, f], [u - 29, 0.04, f]], [0.25, 0.25, 0.24], CAST);
  K.face([u, 5, b - 9], [[u - 27, 0, b + 0.45], [u + 27, 0, b + 0.45], [u + 27, 10.5, b + 0.45], [u - 27, 10.5, b + 0.45]], [0.33, 0.345, 0.32], SHEET);
  for (const s of [-1, 1]) K.face([u, 5, b - 9], [[u + s * 27, 0, b + 0.45], [u + s * 29.6, 0, b + 0.45], [u + s * 29.4, 5, b + 0.45], [u + s * 27, 10.5, b + 0.45]], [0.33, 0.345, 0.32], SHEET);      // (and out to the lining on both sides: the sky showed through there)
  for (let k = 1; k < 13; k++) { const [a, y] = ARCH[k], [c, z] = ARCH[k + 1]; for (const [w, low, m] of [[b + 0.45, 10.5, -9], [f - 0.62, HIGH, 9]]) if (Math.max(y, z) > low) K.face([u, 5, w + m], [[u + a, low, w], [u + c, low, w], [u + c, Math.max(low, z * 0.975), w], [u + a, Math.max(low, y * 0.975), w]], [0.30, 0.315, 0.29], SHEET); }      // (and the lining of both gables above it)
  for (const x of [-15, 0, 15]) for (const z of [-12, 1, 14]) K.box(u + x, v + z, 12.3, 12.5, 0.8, 7, LIT, 1, true);
  K.inside = 1;
  for (const x of [-12, -4, 4, 12]) K.box(u + x, v - 6, archAt(x) - 0.4, archAt(x) + 1.1, 1.6, 1.6, WHITE);                       // vents on the roof
  // the workshop along its side
  K.box(u + 35, v - 4, 0, 4.6, 9, 30, [[0.40, 0.385, 0.345], [0.36, 0.335, 0.28], [0.33, 0.35, 0.335]][(n - 1) % 3], WINDOWS).box(u + 35, v - 4, 0, 0.55, 9.08, 30.08, [0.20, 0.20, 0.19], CAST).box(u + 35, v - 4, 4.6, 5, 9.6, 30.6, STEEL, 0, true).box(u + 35, v - 4, 4.96, 5.05, 9.7, 30.7, [0.55, 0.55, 0.53]).box(u + 35, v + 4, 5, 6.4, 2.6, 2, WHITE).box(u + 34, v - 10, 5, 6, 1.6, 1.6, WHITE); K.cast(u + 35, v - 4, 4.8, 15.3, 5);
  K.box(u + 35, v + 11.05, 0, 2.3, 1.3, 0.12, RED).box(u + 35, v + 11.6, 2.6, 2.75, 2.4, 1.4, STEEL, 0, true).box(u + 37.6, v + 11.05, 1.1, 2.2, 1.8, 0.12, GLASS, PANE);
}

// ---- the tower
function tower(K, u, v) {
  K.at(); K.cast(u, v, 4, 4, 20).cast(u, v, 6.5, 6.5, 25.5, 19.5).cast(u - 16, v + 4, 11, 6.5, 6.6);
  K.box(u, v, 0, 18.4, 7, 7, CONCRETE, CAST);
  for (const s of [-1, 1]) for (const t of [-1, 1]) K.box(u + s * 3.4, v + t * 3.4, 0, 18.4, 1.1, 1.1, PALE, CAST);
  for (const s of [-1.1, 1.1]) K.box(u + s, v + 3.53, 3, 17.2, 0.8, 0.1, GLASS, PANE);                                            // the stairs' long windows
  for (const y of [6, 10, 14]) K.box(u, v + 3.56, y, y + 0.35, 3.4, 0.14, PALE);
  K.box(u, v + 3.6, 0, 2.4, 1.6, 0.16, STEEL).box(u, v + 4.4, 2.7, 2.9, 3, 1.8, PALE, 0, true);
  const T = Math.PI / 8;
  const oct = (r0, y0, r1, y1, col, a) => { for (let k = 0; k < 8; k++) { const t0 = k * T * 2 + T, t1 = t0 + T * 2, p = (r, t, y) => [u + Math.cos(t) * r, y, v + Math.sin(t) * r]; K.face([u, (y0 + y1) / 2 + (y0 === y1 ? -1 : 0), v], [p(r0, t0, y0), p(r0, t1, y0), p(r1, t1, y1), p(r1, t0, y1)], col, a); } };
  oct(4.6, 16.4, 8.2, 19.2, PALE, 0); oct(8.4, 19.2, 8.4, 19.7, CONCRETE, 0); oct(8.4, 19.7, 0.01, 19.7, [0.2, 0.2, 0.2], 0);      // the collar and the gallery's floor
  railing(K, ring(u, v, 8.15, 16, T), 19.7);
  oct(5.1, 19.7, 5.15, 20.7, PALE, 0);
  K.inside = 0.35; oct(4.6, 20.9, 0.01, 20.9, [0.05, 0.05, 0.05], 0.05); oct(5.9, 24.05, 0.01, 24.0, [0.42, 0.42, 0.40], 0.5);      // seen through the glass: the floor, the ceiling
  oct(2.3, 20.9, 2.0, 22.0, [0.06, 0.07, 0.08], 0.10); oct(4.9, 21.1, 4.4, 21.75, [0.05, 0.05, 0.06], 0.12); for (let k = 0; k < 14; k++) { const t = k * 0.449, c = Math.cos(t), s = Math.sin(t), q = [0.10, 0.75, 0.55], r = 4.62; K.face([u, 40, v], [[u + c * r + s * 0.3, 21.5, v + s * r - c * 0.3], [u + c * r - s * 0.3, 21.5, v + s * r + c * 0.3], [u + c * (r - 0.12) - s * 0.3, 21.98, v + s * (r - 0.12) + c * 0.3], [u + c * (r - 0.12) + s * 0.3, 21.98, v + s * (r - 0.12) - c * 0.3]], k % 3 ? q : [0.8, 0.5, 0.15], 0.6); }                        // desks, and their screens
  K.inside = 1;
  for (const [a, w, h] of [[1.2, 0.5, 1.72], [2.0, 0.46, 1.3], [2.9, 0.5, 1.75], [4.4, 0.46, 1.32]]) K.turn(u + Math.cos(a) * 3.0, v + Math.sin(a) * 3.0, [[0.16, 20.9], [0.2, 20.9 + h * 0.5], [0.23, 20.9 + h * 0.8], [0.09, 20.9 + h * 0.85], [0.11, 20.9 + h * 0.93], [0, 20.9 + h]], 7, [0.05, 0.055, 0.07]);      // the people on watch
  K.inside = 0.9; oct(5.15, 20.7, 6.15, 24.1, GLASS, CLEAR); K.inside = 1;
  for (let k = 0; k < 16; k++) {                             // the bars between the panes
    const t = k * T + T, r = k % 2 ? Math.cos(T) : 1, c = Math.cos(t), s = Math.sin(t), w = k % 2 ? 0.06 : 0.11, a = 5.2 * r, b = 6.2 * r;
    K.face([u, 22, v], [[u + c * a + s * w, 20.7, v + s * a - c * w], [u + c * a - s * w, 20.7, v + s * a + c * w], [u + c * b - s * w, 24.1, v + s * b + c * w], [u + c * b + s * w, 24.1, v + s * b - c * w]], STEEL);
  }
  oct(6.2, 24.1, 7.1, 24.3, PALE, 0); oct(7.1, 24.3, 7.1, 25.0, [0.42, 0.10, 0.04], 0); oct(7.1, 25.0, 0.01, 25.15, STEEL, 0);
  K.box(u, v, 25.1, 26.6, 2.4, 2.4, PALE).box(u + 3, v - 2, 25.1, 26, 1.4, 1.2, WHITE);
  K.turn(u - 3, v + 1, [[0.05, 25], [0.03, 30.5]], 4, STEEL).turn(u + 1.6, v + 3, [[0.05, 25], [0.03, 29]], 4, STEEL).turn(u - 1, v - 3.4, [[0.05, 25], [0.03, 31.5]], 4, STEEL);
  K.turn(u + 4.2, v + 1.5, [[0.12, 25], [0.1, 26.2], [0.9, 26.6], [0.9, 26.9], [0, 27.1]], 8, WHITE);
  // the offices at its foot
  const p = u - 16, q = v + 4;
  K.box(p, q, 0, 6.2, 22, 13, PALE, WINDOWS).box(p, q, 6.2, 6.8, 22.8, 13.8, CONCRETE, CAST, true).box(p, q, 3, 3.3, 22.15, 13.15, CONCRETE);
  K.box(p - 5, q + 6.56, 0, 2.6, 2.6, 0.12, GLASS, PANE).box(p - 5, q + 8, 2.8, 3.05, 5, 3, STEEL, 0, true).box(p - 7.2, q + 9.2, 0, 2.8, 0.14, 0.14, STEEL).box(p - 2.8, q + 9.2, 0, 2.8, 0.14, 0.14, STEEL);
  K.box(p + 6, q - 2, 6.8, 8.2, 3, 2, WHITE).box(p + 1, q + 2, 6.8, 7.7, 1.6, 1.6, WHITE).box(p - 7, q - 3, 6.8, 7.5, 2, 3, STEEL);
  K.turn(p - 9, q + 11, [[0.07, 0], [0.05, 9]], 5, WHITE); K.face([p - 8, 8, q + 20], [[p - 8.9, 8.9, q + 11], [p - 6.5, 8.9, q + 11], [p - 6.5, 7.5, q + 11], [p - 8.9, 7.5, q + 11]], ORANGE, -3.4);
  K.cast(u - 9 - 16, v + 15, 0.3, 0.3, 6);
}

function dome(K, u, v) {
  K.at(); K.cast(u, v, 7.5, 7.5, 17);
  K.box(u, v, 0, 7, 15, 15, CONCRETE, WINDOWS).box(u, v, 7, 7.5, 15.8, 15.8, PALE, 0, true).box(u - 4, v + 7.56, 0, 2.3, 1.4, 0.12, STEEL).box(u + 3, v + 7.7, 0, 2.6, 3.4, 0.3, DOOR, SHEET);
  const R = 7.6, prof = []; for (let k = 0; k <= 9; k++) { const a = -0.55 + k / 9 * (Math.PI / 2 + 0.55); prof.push([k === 9 ? 0 : R * Math.cos(a), 12.2 + R * Math.sin(a)]); }
  K.turn(u, v, [[R * Math.cos(-0.55), 7.4], prof[0]], 16, STEEL); K.turn(u, v, prof, 18, WHITE, GLOSS);
  for (let k = 0; k < 5; k++) { const t = k / 5 * Math.PI; for (let j = 0; j < 9; j++) for (const s of [0, Math.PI]) { const c = Math.cos(t + s), z = Math.sin(t + s), [r, y] = prof[j], [r1, y1] = prof[j + 1], w = 0.05, e = 1.004; K.face([u, 12, v], [[u + c * r * e + z * w, y, v + z * r * e - c * w], [u + c * r * e - z * w, y, v + z * r * e + c * w], [u + c * r1 * e - z * w, y1 + 0.03, v + z * r1 * e + c * w], [u + c * r1 * e + z * w, y1 + 0.03, v + z * r1 * e - c * w]], [0.45, 0.45, 0.45]); } }
  railing(K, [[u - 7.6, v - 7.6], [u - 7.6, v + 7.6], [u + 7.6, v + 7.6], [u + 7.6, v - 7.6], [u - 7.6, v - 7.6]], 7.5);
}

function tank(K, u, v, k) {
  K.at(); K.cast(u, v, 9.5, 9.5, 10.5);
  const paint = [[0.435, 0.424, 0.385], [0.385, 0.392, 0.372], [0.405, 0.386, 0.342]][k % 3];
  K.turn(u, v, [[11.3, 0], [11.3, 0.45], [10.8, 0.5]], 28, CONCRETE, CAST).turn(u, v, [[10.8, 0.5], [10.8, 9.8]], 28, paint, PLATE).turn(u, v, [[10.8, 9.8], [11, 9.84], [11, 10.1]], 28, [0.62, 0.62, 0.59]).turn(u, v, [[11, 10.1], [0, 11.8]], 28, paint, PLATE);
  K.turn(u, v, [[10.84, 7.5], [10.84, 8.1]], 28, k === 1 ? [0.05, 0.10, 0.22] : [0.26, 0.04, 0.03], GLOSS);
  for (const y of [2.4, 4.8]) K.turn(u, v, [[10.8, y], [10.9, y + 0.05], [10.8, y + 0.1]], 28, [0.45, 0.45, 0.44]);
  railing(K, ring(u, v, 10.6, 14), 10.1, 1);
  for (let i = 0; i < 15; i++) { const t = 0.5 + i * 0.1, r = 11.5; K.box(u + Math.cos(t) * r, v + Math.sin(t) * r, 0.4 + i * 0.66, 0.5 + i * 0.66, 1.15, 1.15, STEEL, 0, true); }                // stairs that wind up its side
  K.box(u, v, 11.6, 12, 1, 1, STEEL);
}
function fuelYard(K) {
  K.at();
  const [a, b, c, d] = [201, 259, -194, -138];
  for (const [u, v, su, sv] of [[230, c, 58, 0.4], [230, d, 58, 0.4], [a, -166, 0.4, 56], [b, -166, 0.4, 56]]) K.box(u, v, 0, 1.3, su, sv, CONCRETE, CAST);
  for (const [p, q] of [[[215, 0.7, -140.6], [245, 0.7, -140.6]], [[230, 0.7, -168.6], [230, 0.7, -135]], [[230, 0.7, -135], [206, 0.7, -135]]]) K.log(p, q, 0.22, 6, [0.3, 0.3, 0.28]);
  K.box(204, -133, 0, 3.2, 7, 5, [0.38, 0.365, 0.32], CAST).box(204, -133, 0, 0.45, 7.06, 5.06, [0.19, 0.19, 0.18], CAST).box(204, -133, 3.47, 3.54, 7.9, 5.9, [0.52, 0.52, 0.5]).box(204, -133, 3.2, 3.5, 7.8, 5.8, STEEL, 0, true).box(204, -130.4, 0, 2.2, 1.4, 0.12, RED).box(206, -130.4, 1.1, 2, 1.4, 0.1, GLASS, PANE); K.cast(204, -133, 3.8, 2.8, 3.5);
}

function hut(K, u, v, k) {
  K.at(); K.cast(u, v, 10, 5, 4.6);
  K.box(u, v, 0, 3.4, 20, 10, k % 2 ? OLIVE : [0.27, 0.29, 0.22], WINDOWS).box(u, v, 0, 0.4, 20.3, 10.3, CONCRETE);
  for (const s of [-1, 1]) K.face([u, 2, v], [[u - 10.6, 3.2, v + s * 5.7], [u + 10.6, 3.2, v + s * 5.7], [u + 10.6, 5.6, v], [u - 10.6, 5.6, v]], ROOFING, SHEET).face([u, 2, v], [[u + s * 10, 3.4, v - 5], [u + s * 10, 3.4, v + 5], [u + s * 10, 5.5, v]], OLIVE);
  K.box(u - 3, v + 5.05, 0.3, 2.4, 1.2, 0.12, STEEL).box(u - 3, v + 5.8, 0, 0.3, 2, 1.4, CONCRETE).box(u - 3, v + 5.7, 2.6, 2.7, 2, 1.3, STEEL, 0, true).box(u + 5, v - 1.5, 4.6, 6.6, 0.7, 0.7, CONCRETE);
}

function mast(K, u) {
  K.at(); const v = -152; K.cast(u, v, 0.3, 0.3, 17);
  K.box(u, v, 0, 0.8, 1.4, 1.4, CONCRETE).turn(u, v, [[0.36, 0.8], [0.17, 18]], 6, STEEL).box(u, v, 17.6, 17.8, 5, 0.24, STEEL, 0, true).box(u, v, 16.9, 17.0, 2.4, 1.6, STEEL, 0, true);
  for (const x of [-2.1, -1.05, 0, 1.05, 2.1]) K.box(u + x, v + 0.3, 17.8, 18.5, 0.8, 0.4, STEEL).face([u + x, 18, v - 3], [[u + x - 0.34, 17.85, v + 0.52], [u + x + 0.34, 17.85, v + 0.52], [u + x + 0.34, 18.42, v + 0.52], [u + x - 0.34, 18.42, v + 0.52]], LIT, 1);
}

// ---- along the runway: the lamps on their stalks, signs (sheet metal behind, black or yellow before), windsocks, the hut of the landing beam
function runwayside(K, field, ground, L) {
  K.at();
  // (the lamps themselves, the red and white boxes and the approach's masts are in base-lamps.js)
  for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) {    // how much runway is left, in hundreds of metres. (The figure stands ten centimetres before its board: at one, seen from some way off, the chip could not tell which was before the other, and there stood a black box)
    const u = -field.L + k * 143, v = s * 52; K.at(u, v, -Math.PI / 2 + 0.18 * s); K.face([0, 1.2, -1], [[-1.06, 0.44, 0.12], [1.06, 0.44, 0.12], [1.06, 1.96, 0.12], [-1.06, 1.96, 0.12]], [0.030, 0.031, 0.033], 0.02).box(0, 0, 0.4, 2.0, 2.2, 0.16, [0.205, 0.21, 0.212]).box(-0.8, 0, 0, 0.4, 0.1, 0.1, STEEL).box(0.8, 0, 0, 0.4, 0.1, 0.1, STEEL); K.figure(7 - k, 0, 1.2, 0.22, 1.2, WHITE, 0.35);
    // (and as much again on its back, for whoever comes the other way, as such boards have: the film and the roll-out saw a row of blank grey plates)
    K.at(u, v, Math.PI / 2 + 0.18 * s); K.face([0, 1.2, -1], [[-1.06, 0.44, 0.12], [1.06, 0.44, 0.12], [1.06, 1.96, 0.12], [-1.06, 1.96, 0.12]], [0.030, 0.031, 0.033], 0.02).figure(k, 0, 1.2, 0.22, 1.2, WHITE, 0.35);
  }
  for (const u of [-462, 0, 462]) for (const s of [-1, 1]) { K.at(u + s * 13, -34, 0); K.box(0, 0, 0.35, 1.25, 2.6, 0.2, [0.205, 0.21, 0.212]).box(-1, 0, 0, 0.35, 0.1, 0.1, STEEL).box(1, 0, 0, 0.35, 0.1, 0.1, STEEL); K.face([0, 0.8, -1], [[-1.26, 0.39, 0.14], [1.26, 0.39, 0.14], [1.26, 1.21, 0.14], [-1.26, 1.21, 0.14]], s < 0 ? YELLOW : [0.030, 0.031, 0.033], s < 0 ? 0.3 : 0.05); K.figure(s < 0 ? 1 : 2, -0.4, 0.8, 0.22, 0.6, s < 0 ? BLACK : YELLOW, s < 0 ? 0 : 0.4); }
  for (const [u, v] of [[-396, 62], [404, 62]]) {            // windsocks
    K.at(u, v, 0.55); K.cast(u, v, 0.4, 0.4, 5); K.turn(0, 0, [[0.09, 0], [0.06, 6.4]], 6, WHITE).box(0, 0, 0, 0.3, 1.2, 1.2, CONCRETE); K.box(0, 0, 6.3, 6.36, 1.0, 1.0, STEEL);
    for (let k = 0; k < 5; k++) {
      const a = k / 5, b = (k + 1) / 5, r0 = 0.52 - 0.26 * a, r1 = 0.52 - 0.26 * b, y0 = 6.1 - 0.9 * a * a, y1 = 6.1 - 0.9 * b * b, x0 = 0.3 + a * 4.6, x1 = 0.3 + b * 4.6; let last = null;
      for (let i = 0; i <= 8; i++) { const t = i / 8 * 6.2832, c = Math.cos(t), s = Math.sin(t), col = k % 2 ? WHITE : ORANGE, e = [K.raw([x0, y0 + c * r0, s * r0], [0, c, s], col, -3 - a), K.raw([x1, y1 + c * r1, s * r1], [0, c, s], col, -3 - b)]; if (last) K.idx.push(last[0], e[0], e[1], last[0], e[1], last[1]); last = e; }
    }
    K.mark();
  }
  // the hut and mast of the beam an aircraft comes down on, checked orange and white
  K.at(-322, 66); K.cast(-322, 66, 2, 1.6, 2.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) K.box(-1.5 + i, 0, j * 1.3, j * 1.3 + 1.3, 1, 3, (i + j) % 2 ? WHITE : ORANGE);
  for (let j = 0; j < 7; j++) K.box(5, 0, j * 2, j * 2 + 2, 0.45, 0.45, j % 2 ? WHITE : ORANGE); for (const y of [5, 9, 13]) K.box(5.4, 0, y, y + 0.7, 0.3, 3.2, STEEL, 0, true);
  K.at(field.L + 105, 0); for (let v = -12; v <= 12; v += 2) K.box(0, v, 0, 2.1, 0.12, 0.12, ORANGE).box(-0.5, v, 1.6, 1.8, 1.8, 0.7, ORANGE, 0, true); K.box(0, 0, 0.9, 1.05, 0.14, 25, ORANGE);
}

// The whole of it, as a list of jobs small enough to do one a frame. `field` is layoutBase()'s, `ground(x, z)` the height of the land.
export function nearJobs(B, field, ground, half) {
  const K = kit(B, field), F = Object.assign(Object.create(field), { L: half });
  const DOORS = [[-21, -20.4, -14.9, -8.8, 8.9, 15, 20.4, 21], [-21.5, -21, -20.6, -20.1, 20.1, 20.6, 21, 21.5], [-21, -15, -9, -3, 3, 9, 15, 21]];
  const one = { hangar: 0, tank: 0, hut: 0 }, jobs = [];
  for (const p of PLAN) {
    if (p.kind === 'hangar') { const k = one.hangar++; jobs.push(() => shed(K, p.u, p.v, k + 1, DOORS[k]), () => dressShed(K, p.u, p.v, k + 1, ARCH)); }
    else if (p.kind === 'tower') jobs.push(() => tower(K, p.u, p.v));
    else if (p.kind === 'radar') jobs.push(() => dome(K, p.u, p.v));
    else if (p.kind === 'tank') { const k = one.tank++; jobs.push(() => tank(K, p.u, p.v, k)); }
    else if (p.kind === 'hut') { const k = one.hut++; jobs.push(() => hut(K, p.u, p.v, k)); }
  }
  jobs.push(() => { fuelYard(K); for (const u of MASTS) mast(K, u); }, () => runwayside(K, F, ground));
  // the shadows of what base-crew.js puts there and does not move (in the map; small soft ones go with each thing)
  for (const [id, u, v, a, , inside] of PARKED) if (!inside) { const [l, w, y, m] = bulk(id), c = Math.cos(a), s = Math.sin(a), at = d => [u + c * (m + d), v + s * (m + d)]; K.cast(...at(0), l * 0.76, 1.1, y + 1.0, 1.1, a).cast(...at(-l * 0.24), l * 0.22, w * 0.75, y + 0.5, y, a).cast(...at(-l * 0.62), l * 0.11, w * 0.25, y + 2.5, y, a); }
  for (const [what, u, v, a, inside] of STANDING) if (!inside) { const [l, w, h] = SIZE[what]; K.cast(u, v, l, w, h, 0.4, a); }
  jobs.push(() => fireStation(K), () => shelter(K, 330, 98, 4), () => shelter(K, 452, 98, 5), () => { shelter(K, 208, 98, 3, true); shelter(K, 86, 98, 2, true); }, () => [86, 208, 330, 452].forEach((u, k) => round(K, u, 98, k)), () => betweenSheds(K), () => clutter(K), ...fenceJobs(K));
  const places = []; return { jobs: inPlaces(B, jobs, places, { rough: [0.3] }), places, casts: K.casts };
}

// ---- the shadows of all that on the ground: a small map, one texel to 1.25 m, of how much sun and how much sky reach the ground round the
// buildings. [sun, sky] in bytes. `sun`: the way to it along u and v (a unit vector) and the tangent of its height.
export const YARD = { u: -30, v: -140, hu: 320, hv: 85, w: 512, h: 136 };
export function yardShadow(out, casts, sun) {                // gives a list of jobs, one for a few things each
  const cu = 2 * YARD.hu / YARD.w, cv = 2 * YARD.hv / YARD.h, jobs = [() => out.fill(255)], low = sun.tan < 0.06;      // (a sun that low hardly lights level ground)
  const one = ([cx, cz, hu, hv, h, base, c, s]) => {
    const soft = 0.6 + h * 0.28, r = Math.abs(hu * c) + Math.abs(hv * s), q = Math.abs(hu * s) + Math.abs(hv * c), far = low ? 0 : Math.min(260, h / sun.tan + 1), deep = base > 0.5 ? 0.62 : 0.55;
    const clip = (x, n) => Math.min(n, Math.max(0, Math.round(x))), col = u => (u - YARD.u + YARD.hu) / cu, row = v => (v - YARD.v + YARD.hv) / cv, ra = sun.u * c + sun.v * s, rb = sun.v * c - sun.u * s, m = soft * 3;
    for (let j = clip(row(Math.min(cz - q - m, cz - q - sun.v * far - 1)), YARD.h), j1 = clip(row(Math.max(cz + q + m, cz + q - sun.v * far + 1)), YARD.h); j < j1; j++) {
      const dz = YARD.v - YARD.hv + (j + 0.5) * cv - cz;
      for (let i = clip(col(Math.min(cx - r - m, cx - r - sun.u * far - 1)), YARD.w), i1 = clip(col(Math.max(cx + r + m, cx + r - sun.u * far + 1)), YARD.w); i < i1; i++) {
        const dx = YARD.u - YARD.hu + (i + 0.5) * cu - cx, a = dx * c + dz * s, b = dz * c - dx * s, ea = Math.max(Math.abs(a) - hu, 0), eb = Math.max(Math.abs(b) - hv, 0), d = ea + eb, o = (j * YARD.w + i) * 2;      // (a, b: in the thing's own directions)
        if (d < m) out[o + 1] = Math.max(30, out[o + 1] * (1 - deep * Math.exp(-d / soft)));
        if (low || out[o] < 3) continue;
        // along the ray to the sun: between which two points is it over the thing, and is it lower there than its top?
        let t0 = 0, t1 = 1e4;
        if (Math.abs(ra) < 1e-4) { if (ea > 0) continue; } else { const p = (-hu - a) / ra, k = (hu - a) / ra; t0 = Math.max(t0, Math.min(p, k)); t1 = Math.min(t1, Math.max(p, k)); }
        if (Math.abs(rb) < 1e-4) { if (eb > 0) continue; } else { const p = (-hv - b) / rb, k = (hv - b) / rb; t0 = Math.max(t0, Math.min(p, k)); t1 = Math.min(t1, Math.max(p, k)); }
        if (t1 <= t0) continue;
        const over = Math.min(1, Math.max(0, (h - t0 * sun.tan) / (0.5 + 0.05 * t0) + 0.5)), under = Math.min(1, Math.max(0, (t1 * sun.tan - base) / 0.6 + 0.5));
        out[o] = Math.min(out[o], 255 * (1 - over * under * Math.min(1, (t1 - t0) / 0.8)));
      }
    }
  };
  for (let k = 0; k < casts.length;) { const from = k; for (let sum = 0; k < casts.length && sum < 400; k++) sum += casts[k][2] * casts[k][3] + 40; const to = k; jobs.push(() => { for (let q = from; q < to; q++) one(casts[q]); }); }
  return jobs;
}
