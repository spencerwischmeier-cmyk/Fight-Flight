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
import { buildAircraft } from './aircraft/index.js';

export const NEAR = 2600;                                    // metres from the middle of the field within which this is drawn
const GLOSS = -0.35, PANE = -1, SHEET = -2, WINDOWS = 2.4;
const CONCRETE = [0.40, 0.385, 0.35], PALE = [0.52, 0.51, 0.48], SHED = [0.205, 0.25, 0.225], ROOFING = [0.25, 0.275, 0.265], DOOR = [0.31, 0.345, 0.335], STEEL = [0.17, 0.175, 0.18], BLACK = [0.02, 0.02, 0.022];
const GLASS = [0.02, 0.032, 0.036], WHITE = [0.62, 0.62, 0.6], YELLOW = [0.62, 0.42, 0.03], ORANGE = [0.62, 0.17, 0.02], RED = [0.45, 0.035, 0.025], OLIVE = [0.13, 0.15, 0.075], LIT = [0.9, 0.85, 0.75], FLOOR = [0.17, 0.17, 0.165];

// what is drawn into: base.js's builder with a few more solids
function kit(B, field) {
  const { pos, nor, tint, idx } = B, dim = B.dim = [];
  const K = { inside: 1 };                                   // (inside: how much daylight gets in; corners are marked with it as they are made)
  const mark = () => { while (dim.length < pos.length / 3) dim.push(K.inside); };
  // stand at a point of the field, turned by `a` radians (a thing's own +u then points that way)
  K.at = (u = 0, v = 0, a = 0, y = 0) => { const w = field.at(u, v), h = field.heading + a; B.at(w.x, w.z, field.height + y, Math.cos(h), Math.sin(h)); return K; };
  K.face = (m, pts, col, a = 0) => { B.solid(...m); B.face(pts, col, a); mark(); return K; };
  K.box = (u, v, y0, y1, su, sv, col, a = 0, under = false) => {
    B.box(u, v, y0, y1, su, sv, col, a);
    if (under) { const p = u - su / 2, q = u + su / 2, r = v - sv / 2, s = v + sv / 2; B.solid(u, (y0 + y1) / 2, v); B.face([[p, y0, r], [q, y0, r], [q, y0, s], [p, y0, s]], col, a); }
    mark(); return K;
  };
  // a corner with a normal of its own, for round things; and a strip of them
  const world = (p, n, col, a) => {
    const o = pos.length / 3; B.point(p, n); tint.push(col[0], col[1], col[2], a); return o;
  };
  // a round upright thing whose outline is given as [radius, height] pairs; smooth all round
  K.turn = (u, v, prof, n, col, a = 0) => {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l;
      let last = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), nn = [c * nr, ny, s * nr];
        const e = [world([u + c * r0, y0, v + s * r0], nn, col, a), world([u + c * r1, y1, v + s * r1], nn, col, a)];
        if (last) { if (r0 > 0.001) idx.push(last[0], e[0], e[1]); if (r1 > 0.001) idx.push(last[0], e[1], last[1]); }
        last = e;
      }
    }
    mark(); return K;
  };
  // a round thing lying down, from a to b ([u, y, v] each), with its ends
  K.log = (a, b, r, n, col, m = 0, end = col) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d.forEach((x, i) => { d[i] = x / l; });
    const p = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0], q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]], pl = Math.hypot(...p), ql = Math.hypot(...q);
    let last = null;
    const ends = [world(a, d.map(x => -x), end, m), world(b, d, end, m)];
    for (let i = 0; i <= n; i++) {
      const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), o = p.map((x, k) => x / pl * c + q[k] / ql * s), A = a.map((x, k) => x + o[k] * r), C = b.map((x, k) => x + o[k] * r);
      const e = [world(A, o, col, m), world(C, o, col, m), world(A, d.map(x => -x), end, m), world(C, d, end, m)];
      if (last) idx.push(last[0], e[0], e[1], last[0], e[1], last[1], ends[0], last[2], e[2], ends[1], last[3], e[3]);
      last = e;
    }
    mark(); return K;
  };
  // paint on an upright face that looks toward +v: 7-stroke figures, `h` metres high, their middle at (u, y)
  K.figure = (n, u, y, v, h, col, a = 0) => {
    const w = h * 0.55, t = h * 0.15, bar = (cu, cy, su, sy) => K.face([u, y, v - 1], [[cu - su / 2, cy - sy / 2, v], [cu + su / 2, cy - sy / 2, v], [cu + su / 2, cy + sy / 2, v], [cu - su / 2, cy + sy / 2, v]], col, a);
    for (const [s, q, ss, sq] of strokes(n)) bar(u + s * w / 2, y + q * h / 2, ss ? w + t : t, sq ? h / 2 : t);
    return K;
  };
  K.raw = (p, n, col, a) => world(p, n, col, a); K.mark = mark; K.idx = idx;
  // what throws a shadow on the ground: [u, v, half length, half width, height, from how high up it begins, its turn], in the field's metres
  K.casts = [];
  K.cast = (u, v, hu, hv, h, from = 0, a = 0) => { K.casts.push([u, v, hu, hv, h, from, Math.cos(a), Math.sin(a)]); return K; };
  return K;
}
const railing = (K, pts, y, h = 1.1) => {                    // posts and two rails along a line of [u, v]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i], [c, d] = pts[i + 1];
    K.box(a, b, y, y + h, 0.07, 0.07, STEEL);
    for (const q of [0.5, 1]) K.face([(a + c) / 2, -50, (b + d) / 2], [[a, y + h * q, b], [c, y + h * q, d], [c, y + h * q + 0.06, d], [a, y + h * q + 0.06, b]], STEEL);
  }
};
const ring = (u, v, r, n, turn = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 6.2832 + turn; return [u + Math.cos(t) * r, v + Math.sin(t) * r]; });
const wheels = (K, list, r = 0.5, w = 0.34) => { for (const [u, v] of list) K.log([u, r, v - w / 2], [u, r, v + w / 2], r, 8, BLACK, 0, [0.07, 0.07, 0.07]); };

// ---- the sheds
const ARCH = Array.from({ length: 15 }, (_, k) => { const t = Math.PI * (1 - k / 14), c = Math.cos(t); return [30 * Math.sign(c) * Math.abs(c) ** 0.55, Math.max(0, 16 * Math.sin(t) ** 0.62)]; }); ARCH[0][1] = ARCH[14][1] = 0;
const archAt = x => { for (let k = 0; k < 14; k++) if (x <= ARCH[k + 1][0] + 1e-6) { const [a, y] = ARCH[k], [b, z] = ARCH[k + 1]; return y + (z - y) * Math.min(1, Math.max(0, (x - a) / Math.max(b - a, 1e-6))); } return 0; };
function shed(K, u, v, n, doors) {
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
    K.inside = 0.12; K.face([u, 60, v], [[u + a * 0.985, y * 0.975, b + 0.3], [u + c * 0.985, z * 0.975, b + 0.3], [u + c * 0.985, z * 0.975, f - 0.6], [u + a * 0.985, y * 0.975, f - 0.6]], [0.27, 0.28, 0.27], 0.07);
  }
  // the front above and beside the opening
  const xs = [...new Set([...ARCH.map(p => p[0]), -IN, IN])].sort((a, c) => a - c);
  K.inside = 1;
  for (let k = 0; k < xs.length - 1; k++) {
    const a = xs[k], c = xs[k + 1], low = Math.abs(a + c) / 2 < IN ? HIGH : 0;
    if (Math.max(archAt(a), archAt(c)) > low) K.face([u, 5, v], [[u + a, low, f], [u + c, low, f], [u + c, Math.max(low, archAt(c)), f], [u + a, Math.max(low, archAt(a)), f]], SHED, SHEET);
  }
  K.box(u, f + 0.75, HIGH, HIGH + 0.7, 58, 1.5, CONCRETE, 0, true); K.box(u - IN - 0.5, f + 0.2, 0, HIGH, 1, 0.8, CONCRETE).box(u + IN + 0.5, f + 0.2, 0, HIGH, 1, 0.8, CONCRETE);
  K.figure(n, u, 14.05, f + 0.06, 2.3, WHITE);
  for (const x of [-18, 18]) K.box(u + x, f + 1.7, HIGH + 0.1, HIGH + 0.6, 1.1, 0.7, LIT, 1, true);                                // the lamps over the door
  K.box(u, f + 1.2, -0.05, 0.05, 50, 2.4, YELLOW);
  // eight leaves on three rails: `doors` says where the middle of each one stands
  doors.forEach((x, k) => {
    const z = f + 0.35 + (k % 3) * 0.42; K.cast(u + x, z, 3.05, 0.25, HIGH);
    K.box(u + x, z, 0.12, HIGH, 6.1, 0.3, DOOR, SHEET); K.box(u + x, z + 0.17, 0.12, 1.25, 6.1, 0.05, YELLOW); K.box(u + x, z + 0.17, 7.4, 8.7, 4.6, 0.06, GLASS, PANE);
    for (const s of [-2.95, 2.95]) K.box(u + x + s, z + 0.18, 0.12, HIGH, 0.16, 0.08, STEEL);
    for (const y of [4.2, 9.6]) K.box(u + x, z + 0.18, y, y + 0.16, 6.1, 0.08, STEEL);
  });
  // inside: floor, back wall, lamps, benches
  K.inside = 0.16;
  K.face([u, -9, v], [[u - 29, 0.04, b + 0.4], [u + 29, 0.04, b + 0.4], [u + 29, 0.04, f], [u - 29, 0.04, f]], FLOOR, 0.10);
  K.face([u, 5, b - 9], [[u - 27, 0, b + 0.45], [u + 27, 0, b + 0.45], [u + 27, 10.5, b + 0.45], [u - 27, 10.5, b + 0.45]], [0.33, 0.35, 0.34], 0.13);
  for (const x of [-15, 0, 15]) for (const z of [-12, 1, 14]) K.box(u + x, v + z, 12.3, 12.5, 0.8, 7, LIT, 1, true);
  for (const [x, w, h, c] of [[-22, 7, 2.4, OLIVE], [-12, 5, 1.1, [0.25, 0.05, 0.04]], [-4, 6, 2.0, STEEL], [8, 8, 1.1, [0.06, 0.12, 0.2]], [20, 6, 3.2, OLIVE]]) K.box(u + x, b + 2, 0, h, w, 1.8, c, 0.04);
  K.inside = 1;
  for (const x of [-12, -4, 4, 12]) K.box(u + x, v - 6, archAt(x) - 0.4, archAt(x) + 1.1, 1.6, 1.6, WHITE);                       // vents on the roof
  // the workshop along its side
  K.box(u + 35, v - 4, 0, 4.6, 9, 30, PALE, WINDOWS).box(u + 35, v - 4, 4.6, 5, 9.6, 30.6, STEEL, 0, true).box(u + 35, v + 4, 5, 6.4, 2.6, 2, WHITE).box(u + 34, v - 10, 5, 6, 1.6, 1.6, WHITE); K.cast(u + 35, v - 4, 4.8, 15.3, 5);
  K.box(u + 35, v + 11.05, 0, 2.3, 1.3, 0.12, RED).box(u + 35, v + 11.6, 2.6, 2.75, 2.4, 1.4, STEEL, 0, true).box(u + 37.6, v + 11.05, 1.1, 2.2, 1.8, 0.12, GLASS, PANE);
}

// ---- the tower
function tower(K, u, v) {
  K.at(); K.cast(u, v, 4, 4, 20).cast(u, v, 6.5, 6.5, 25.5, 19.5).cast(u - 16, v + 4, 11, 6.5, 6.6);
  K.box(u, v, 0, 18.4, 7, 7, CONCRETE);
  for (const s of [-1, 1]) for (const t of [-1, 1]) K.box(u + s * 3.4, v + t * 3.4, 0, 18.4, 1.1, 1.1, PALE);
  for (const s of [-1.1, 1.1]) K.box(u + s, v + 3.53, 3, 17.2, 0.8, 0.1, GLASS, PANE);                                            // the stairs' long windows
  for (const y of [6, 10, 14]) K.box(u, v + 3.56, y, y + 0.35, 3.4, 0.14, PALE);
  K.box(u, v + 3.6, 0, 2.4, 1.6, 0.16, STEEL).box(u, v + 4.4, 2.7, 2.9, 3, 1.8, PALE, 0, true);
  const T = Math.PI / 8;
  const oct = (r0, y0, r1, y1, col, a) => { for (let k = 0; k < 8; k++) { const t0 = k * T * 2 + T, t1 = t0 + T * 2, p = (r, t, y) => [u + Math.cos(t) * r, y, v + Math.sin(t) * r]; K.face([u, (y0 + y1) / 2 + (y0 === y1 ? -1 : 0), v], [p(r0, t0, y0), p(r0, t1, y0), p(r1, t1, y1), p(r1, t0, y1)], col, a); } };
  oct(4.6, 16.4, 8.2, 19.2, PALE, 0); oct(8.4, 19.2, 8.4, 19.7, CONCRETE, 0); oct(8.4, 19.7, 0.01, 19.7, [0.2, 0.2, 0.2], 0);      // the collar and the gallery's floor
  railing(K, ring(u, v, 8.15, 16, T), 19.7);
  oct(5.1, 19.7, 5.15, 20.7, PALE, 0);
  K.inside = 0.35; oct(4.6, 20.9, 0.01, 20.9, [0.05, 0.05, 0.05], 0.05); oct(5.9, 24.05, 0.01, 24.0, [0.3, 0.3, 0.3], 0.22);      // seen through the glass: the floor, the ceiling
  oct(2.3, 20.9, 2.0, 22.0, [0.06, 0.07, 0.08], 0.10); oct(4.9, 21.1, 4.4, 21.75, [0.05, 0.05, 0.06], 0.12);                        // desks, and their screens
  K.inside = 1;
  oct(5.15, 20.7, 6.15, 24.1, GLASS, PANE);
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
  K.box(p, q, 0, 6.2, 22, 13, PALE, WINDOWS).box(p, q, 6.2, 6.8, 22.8, 13.8, CONCRETE, 0, true).box(p, q, 3, 3.3, 22.15, 13.15, CONCRETE);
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
  for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI; for (let j = 0; j < 9; j++) for (const s of [0, Math.PI]) { const c = Math.cos(t + s), z = Math.sin(t + s), [r, y] = prof[j], [r1, y1] = prof[j + 1], w = 0.05, e = 1.004; K.face([u, 12, v], [[u + c * r * e + z * w, y, v + z * r * e - c * w], [u + c * r * e - z * w, y, v + z * r * e + c * w], [u + c * r1 * e - z * w, y1 + 0.03, v + z * r1 * e + c * w], [u + c * r1 * e + z * w, y1 + 0.03, v + z * r1 * e - c * w]], [0.45, 0.45, 0.45]); } }
  railing(K, [[u - 7.6, v - 7.6], [u - 7.6, v + 7.6], [u + 7.6, v + 7.6], [u + 7.6, v - 7.6], [u - 7.6, v - 7.6]], 7.5);
}

function tank(K, u, v, k) {
  K.at(); K.cast(u, v, 9.5, 9.5, 10.5);
  K.turn(u, v, [[11, 0], [11, 0.5], [10.8, 0.55], [10.8, 9.8], [11, 9.85], [11, 10.1], [0, 11.8]], 28, WHITE, GLOSS);
  K.turn(u, v, [[10.86, 7.2], [10.86, 8.2]], 28, k === 1 ? [0.05, 0.12, 0.3] : RED, GLOSS);
  for (const y of [2.4, 4.8]) K.turn(u, v, [[10.8, y], [10.9, y + 0.05], [10.8, y + 0.1]], 28, [0.45, 0.45, 0.44]);
  railing(K, ring(u, v, 10.6, 14), 10.1, 1);
  for (let i = 0; i < 20; i++) { const t = 0.5 + i * 0.075, r = 11.5; K.box(u + Math.cos(t) * r, v + Math.sin(t) * r, 0.4 + i * 0.49, 0.5 + i * 0.49, 0.95, 0.95, STEEL, 0, true); }                // stairs that wind up its side
  K.box(u, v, 11.6, 12, 1, 1, STEEL);
}
function fuelYard(K) {
  K.at();
  const [a, b, c, d] = [201, 259, -194, -138];
  for (const [u, v, su, sv] of [[230, c, 58, 0.4], [230, d, 58, 0.4], [a, -166, 0.4, 56], [b, -166, 0.4, 56]]) K.box(u, v, 0, 1.3, su, sv, CONCRETE);
  for (const [p, q] of [[[215, 0.7, -140.6], [245, 0.7, -140.6]], [[230, 0.7, -168.6], [230, 0.7, -135]], [[230, 0.7, -135], [206, 0.7, -135]]]) K.log(p, q, 0.22, 6, [0.3, 0.3, 0.28]);
  K.box(204, -133, 0, 3.2, 7, 5, PALE, 0).box(204, -133, 3.2, 3.5, 7.8, 5.8, STEEL, 0, true).box(204, -130.4, 0, 2.2, 1.4, 0.12, RED).box(206, -130.4, 1.1, 2, 1.4, 0.1, GLASS, PANE); K.cast(204, -133, 3.8, 2.8, 3.5);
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

// ---- what drives about, each with its nose toward its own +u
const RIDES = {
  bowser(K) {                                                // the fuel lorry
    K.box(0, 0, 0.7, 1.0, 9.4, 2.2, STEEL, 0, true).box(3.7, 0, 0.9, 2.9, 1.9, 2.4, OLIVE, GLOSS).box(4.68, 0, 1.75, 2.65, 0.06, 2.1, GLASS, PANE).box(3.8, 0, 1.8, 2.6, 1.1, 2.46, GLASS, PANE);
    K.log([-4.5, 1.95, 0], [2.4, 1.95, 0], 1.08, 12, OLIVE, GLOSS, OLIVE).box(-1, 0, 3.0, 3.12, 6, 0.7, STEEL).box(-4.75, 0, 0.7, 1.6, 0.3, 2.1, YELLOW);
    wheels(K, [[3.5, -1.05], [3.5, 1.05], [-1.9, -1.05], [-1.9, 1.05], [-3.2, -1.05], [-3.2, 1.05]], 0.52);
  },
  tug(K) {
    K.box(0, 0, 0.45, 1.25, 4.4, 2.1, YELLOW, GLOSS, true).box(-1.2, 0, 1.25, 2.3, 1.5, 1.8, GLASS, PANE).box(-1.2, 0, 2.3, 2.42, 1.8, 2, YELLOW, GLOSS).box(1.4, 0, 1.25, 1.42, 1.3, 1.5, BLACK).box(-2.5, 0, 0.6, 0.8, 0.9, 0.3, STEEL);
    wheels(K, [[1.4, -0.95], [1.4, 0.95], [-1.4, -0.95], [-1.4, 0.95]], 0.48);
  },
  van(K, col = [0.06, 0.1, 0.17]) {
    K.box(-0.4, 0, 0.45, 2.1, 3.9, 1.9, col, GLOSS, true).box(2.0, 0, 0.45, 1.2, 1.0, 1.85, col, GLOSS, true).box(-0.2, 0, 1.3, 1.9, 3.3, 1.94, GLASS, PANE).box(1.57, 0, 1.25, 1.95, 0.06, 1.7, GLASS, PANE).box(0.4, 0, 2.1, 2.24, 0.3, 1.1, ORANGE, 0.5);
    wheels(K, [[1.6, -0.85], [1.6, 0.85], [-1.5, -0.85], [-1.5, 0.85]], 0.4, 0.26);
  },
  fire(K) {
    K.box(-0.6, 0, 0.7, 3.0, 7.6, 2.5, RED, GLOSS, true).box(4.2, 0, 0.7, 3.1, 2.0, 2.5, RED, GLOSS, true).box(5.22, 0, 1.7, 2.8, 0.06, 2.2, GLASS, PANE).box(4.3, 0, 1.8, 2.75, 1.3, 2.56, GLASS, PANE).box(-0.6, 0, 1.5, 1.85, 7.66, 2.56, WHITE, GLOSS);
    K.box(3.6, 0, 3.1, 3.3, 0.5, 1.6, [0.1, 0.2, 0.7], 0.4).log([-1, 3.4, 0], [2.6, 3.9, 0], 0.16, 6, STEEL).box(-1.4, 0, 3.0, 3.4, 1.2, 1.0, STEEL).box(-3.2, 0, 3.0, 3.2, 2.2, 1.9, STEEL);
    wheels(K, [[3.7, -1.1], [3.7, 1.1], [-1.4, -1.1], [-1.4, 1.1], [-3, -1.1], [-3, 1.1]], 0.62, 0.4);
  },
  trolley(K) {                                               // a train of two, with drop tanks on them
    for (const u of [0, 5]) {
      K.box(u, 0, 0.45, 0.6, 3.8, 1.6, YELLOW, 0, true).log([u - 1.9, 1.02, -0.4], [u + 1.7, 1.02, -0.4], 0.3, 8, WHITE, GLOSS).log([u - 1.9, 1.02, 0.4], [u + 1.7, 1.02, 0.4], 0.3, 8, WHITE, GLOSS).box(u + 2.4, 0, 0.5, 0.58, 1.3, 0.12, STEEL);
      wheels(K, [[u - 1.3, -0.75], [u - 1.3, 0.75], [u + 1.3, -0.75], [u + 1.3, 0.75]], 0.26, 0.18);
    }
  },
  power(K) { K.box(0, 0, 0.5, 1.8, 2.8, 1.5, YELLOW, GLOSS, true).box(0.4, 0, 1.0, 1.6, 1.4, 1.54, STEEL).box(-1.0, 0.3, 1.8, 2.3, 0.14, 0.14, STEEL); wheels(K, [[0.9, -0.7], [0.9, 0.7], [-0.9, -0.7], [-0.9, 0.7]], 0.32, 0.2); },
};
const SIZE = { bowser: [4.8, 1.2, 3], tug: [2.3, 1, 2], van: [2.4, 1, 2.1], fire: [5, 1.3, 3], trolley: [4.6, 0.8, 1.2], power: [1.4, 0.8, 1.8] };
function person(K, vest = [0.62, 0.5, 0.03]) {
  K.box(0, -0.12, 0, 0.86, 0.2, 0.17, [0.05, 0.06, 0.09]).box(0, 0.12, 0, 0.86, 0.2, 0.17, [0.05, 0.06, 0.09]).box(0, 0, 0.84, 1.46, 0.26, 0.46, vest).box(0, -0.3, 0.85, 1.42, 0.14, 0.13, vest).box(0, 0.3, 0.85, 1.42, 0.14, 0.13, vest).box(0, 0, 1.5, 1.77, 0.22, 0.2, [0.3, 0.19, 0.13]);
}

// ---- a parked aircraft: the shape the fight draws for a friend far off, on three legs, wheels chocked
const SKINS = { sf26: [0.27, 0.285, 0.30], vg31: [0.245, 0.27, 0.285] };
function aircraft(K, id, u, v, turn, ladder) {
  const M = buildAircraft(id, { far: true }), S = SKINS[id] ?? SKINS.sf26, UP = 2.15;
  const paint = { skin: S, dark: [0.10, 0.11, 0.12], canopy: GLASS, nozzles: [0.10, 0.098, 0.095], bores: BLACK }, stuff = { skin: GLOSS, canopy: PANE, dark: GLOSS };
  K.at(u, v, turn);
  // (the aircraft's own nose is toward -z and its right wing toward +x: here the nose is toward +u, so the wing is toward +v)
  const put = (g, name, at) => {
    const P = g.attributes.position, N = g.attributes.normal, I = g.index, o = [], col = paint[name] ?? S, a = stuff[name] ?? 0;
    for (let i = 0; i < P.count; i++) o.push(K.raw([-(P.getZ(i) + (at?.z ?? 0)), P.getY(i) + (at?.y ?? 0) + UP, P.getX(i) + (at?.x ?? 0)], N ? [-N.getZ(i), N.getY(i), N.getX(i)] : [0, 1, 0], col, a));
    if (I) for (let i = 0; i < I.count; i++) K.idx.push(o[I.getX(i)]); else for (let i = 0; i < P.count; i++) K.idx.push(o[i]);
  };
  for (const [name, g] of Object.entries(M.parts)) put(g, name);
  for (const m of M.movers) put(m.geo, m.material, m.rest);
  K.mark();
  for (const [x, z, r] of [[5.2, 0, 0.34], [-1.6, -1.75, 0.45], [-1.6, 1.75, 0.45]]) { K.log([x, r, z], [x - (z ? 0 : 0.25), UP - 0.5, z * 0.72], 0.09, 5, WHITE); K.log([x, r, z - 0.14], [x, r, z + 0.14], r, 9, BLACK, 0, [0.3, 0.3, 0.3]); K.box(x + 0.62, z, 0, 0.22, 0.2, 0.5, YELLOW).box(x - 0.62, z, 0, 0.22, 0.2, 0.5, YELLOW); }
  for (const s of [-1, 1]) K.box(2.6, s * 1.0, 1.25, 2.15, 0.12, 0.8, [0.5, 0.05, 0.03]);                                         // covers in the intakes
  if (ladder) { for (const s of [-0.22, 0.22]) K.box(4.7 + s, -1.15, 0, 3.0, 0.06, 0.06, YELLOW); for (let y = 0.35; y < 3; y += 0.35) K.box(4.7, -1.15, y, y + 0.05, 0.44, 0.06, YELLOW); }
  K.cast(u, v, 8.6, 1.5, 3.1, 1.2, turn).cast(u - Math.cos(turn) * 2.6, v - Math.sin(turn) * 2.6, 2.6, 5.2, 2.6, 1.9, turn).cast(u - Math.cos(turn) * 8, v - Math.sin(turn) * 8, 1.3, 1.6, 4.6, 1.8, turn);
}

// ---- along the runway: the lamps on their stalks, signs, windsocks, the hut of the landing beam
function runwayside(K, field, ground, L) {
  K.at();
  const stalk = (u, v, col, glow = 0.8) => { K.box(u, v, 0, 0.32, 0.12, 0.12, YELLOW).turn(u, v, [[0.14, 0.3], [0.12, 0.45], [0, 0.55]], 5, col, glow); };
  for (let u = -field.L; u <= field.L; u += 50) for (const s of [-1, 1]) stalk(u, s * 24, LIT);
  for (let v = -20; v <= 20; v += 8) { stalk(-field.L - 4, v, [0.1, 0.6, 0.25]); stalk(field.L + 4, v, [0.6, 0.06, 0.04]); }
  for (let u = -450; u <= 450; u += 75) stalk(u, -72, [0.08, 0.16, 0.6]);
  for (let k = 1; k <= 5; k++) {                             // the approach's lamps on their gantries, down the slope toward the sea
    const u = -field.L - 60 * k, w = field.at(u, 0), y = Math.max(ground(w.x, w.z), 0) - field.height, top = y + 3;
    K.box(u, 0, top - 0.45, top - 0.3, 0.2, 10, ORANGE, 0, true); for (const v of [-4.4, 0, 4.4]) K.box(u, v, y - 6, top - 0.45, 0.16, 0.16, ORANGE); for (const v of [-4.6, -2.3, 0, 2.3, 4.6]) K.box(u, v, top - 0.3, top, 0.35, 0.35, LIT, 0.8);
  }
  for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) {    // how much runway is left, in hundreds of metres
    const u = -field.L + k * 143, v = s * 52; K.at(u, v, -Math.PI / 2 + 0.18 * s); K.box(0, 0, 0.4, 2.0, 2.2, 0.16, BLACK, 0.02).box(-0.8, 0, 0, 0.4, 0.1, 0.1, STEEL).box(0.8, 0, 0, 0.4, 0.1, 0.1, STEEL); K.figure(7 - k, 0, 1.2, 0.1, 1.15, WHITE, 0.35);
  }
  for (const u of [-462, 0, 462]) for (const s of [-1, 1]) { K.at(u + s * 13, -34, 0); K.box(0, 0, 0.35, 1.25, 2.6, 0.2, s < 0 ? YELLOW : BLACK, s < 0 ? 0.3 : 0.05).box(-1, 0, 0, 0.35, 0.1, 0.1, STEEL).box(1, 0, 0, 0.35, 0.1, 0.1, STEEL); K.figure(s < 0 ? 1 : 2, -0.4, 0.8, 0.12, 0.6, s < 0 ? BLACK : YELLOW, s < 0 ? 0 : 0.4); }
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

// Where the things that can be moved stand: [what, u, v, which way its nose points (radians from +u toward +v), more]
const PARKED = [['sf26', 26, -116, 1.15, true], ['vg31', 52, -116, 1.15], ['sf26', 78, -116, 1.15], ['vg31', 104, -116, 1.15, true], ['sf26', 130, -116, 1.15], ['vg31', -120, -172, 1.5708], ['sf26', -196, -124, 1.75, true]];
const DRIVEN = [['bowser', -183, -118, 2.9], ['tug', -110, -139, -0.5], ['van', 60, -148, 0.2], ['fire', 92, -150, 1.35], ['fire', 100, -150, 1.35], ['trolley', 33, -128, 0.1], ['power', 88, -127, 1.2], ['power', -205, -132, 0.4], ['bowser', 192, -128, 0.1], ['van', -262, -116, 1.4], ['tug', 150, -98, 3.0], ['van', 6, -150, 3.2], ['trolley', -76, -136, 0.3]];
const PEOPLE = [[22, -108, 1], [31, -122, 2], [-190, -119, 0], [-201, -115, 3], [-112, -136, 1], [97, -108, 2], [99, -145, 4], [-3, -146, 1], [57, -145, 2]];

// The whole of it, as a list of jobs small enough to do one a frame. `field` is layoutBase()'s, `ground(x, z)` the height of the land.
export function nearJobs(B, field, ground, half) {
  const K = kit(B, field), F = Object.assign(Object.create(field), { L: half });
  const DOORS = [[-21, -20.4, -14.9, -8.8, 8.9, 15, 20.4, 21], [-21.5, -21, -20.6, -20.1, 20.1, 20.6, 21, 21.5], [-21, -15, -9, -3, 3, 9, 15, 21]];
  const one = { hangar: 0, tank: 0, hut: 0 }, jobs = [];
  for (const p of PLAN) {
    if (p.kind === 'hangar') { const k = one.hangar++; jobs.push(() => shed(K, p.u, p.v, k + 1, DOORS[k])); }
    else if (p.kind === 'tower') jobs.push(() => tower(K, p.u, p.v));
    else if (p.kind === 'radar') jobs.push(() => dome(K, p.u, p.v));
    else if (p.kind === 'tank') { const k = one.tank++; jobs.push(() => tank(K, p.u, p.v, k)); }
    else if (p.kind === 'hut') { const k = one.hut++; jobs.push(() => hut(K, p.u, p.v, k)); }
  }
  jobs.push(() => { fuelYard(K); for (const u of MASTS) mast(K, u); }, () => runwayside(K, F, ground));
  for (const [id, u, v, a, ladder] of PARKED) jobs.push(() => { if (u === -120) K.inside = 0.3; aircraft(K, id, u, v, a, ladder); K.inside = 1; });
  jobs.push(() => {
    for (const [what, u, v, a] of DRIVEN) { K.at(u, v, a); RIDES[what](K); const [l, w, h] = SIZE[what]; K.cast(u, v, l, w, h, 0.4, a); }
    for (const [u, v, a] of PEOPLE) { K.at(u, v, a); person(K); K.cast(u, v, 0.25, 0.3, 1.7); }
    // drums and boxes by the sheds, and a low blast wall at the end of the line of aircraft
    for (const [u, v] of [[-161, -150], [-160, -151], [-162, -151.2], [-81, -149], [-82, -150]]) { K.at(u, v); K.turn(0, 0, [[0.3, 0], [0.3, 0.88], [0, 0.89]], 9, [0.06, 0.13, 0.22], GLOSS); }
    for (const [u, v, s] of [[-157, -149, 1.4], [-155, -149.6, 1.1], [-78, -149, 1.6]]) { K.at(u, v, s); K.box(0, 0, 0, s, s * 1.5, s, [0.25, 0.19, 0.1]); }
    K.at(); for (let u = 160; u <= 184; u += 4) K.box(u, -116, 0, 2.6, 3.8, 0.5, CONCRETE).box(u, -116, 0, 0.5, 3.8, 1.8, CONCRETE); K.cast(172, -116, 14, 0.6, 2.6);
  });
  return { jobs, casts: K.casts };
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
