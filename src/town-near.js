// A harbour town as shapes: houses with roofs of every pitch, chimneys, dormers, wings, yard walls, sheds, washing, cars, trees, a church, warehouses
// and the net hall on the quay, what lies about there, and the boats at their moorings. The plan is town-plan.js's; the paint is drawn by
// TOWN_PAINT below, inside the land's own shader, so the town has the land's sun, sky, haze and cloud. Two meshes: one for close to, made a
// piece a frame, and one for beyond FAR metres with the same outlines and the same paint, so nobody sees the one give way to the other.
//
// Every corner carries a fourth list, `own` (aHouse in the shader): metres along the face, metres up it (or down a roof), a number for the kind, and
// the kind itself plus a fraction that is this house's own: 1 nothing special, 2 a wall with windows, 3 a wall without, 4 a roof, 5 leaves, 6 a car,
// 7 a heap of net, 9 boards, 10 a boat's side, 11 cloth, 12 a rough wall, 13 tall church windows, 14 glass, 15 a container,
// 17 a path (no edges), 18 what hangs from a crane at work (it moves), 19 painted steel (with a number a girder of that height, with -1 a wire).
import { QUAY, PIERS, STACK, CRANES, spotOf, frameOf, frontAt } from './town.js';
import { planSteps, random, lampsAt, peopleOf, streetsOf, MAP } from './town-plan.js';

export const FAR = 1900;
const SLATE = [0.125, 0.126, 0.130], WHITE = [0.68, 0.67, 0.64], TIMBER = [0.16, 0.115, 0.08], DARK = [0.03, 0.033, 0.036], GLASS = [0.02, 0.026, 0.03], STEEL = [0.20, 0.21, 0.22], POT = [0.34, 0.15, 0.08], SHED_GREY = [0.33, 0.36, 0.37];
const clampAdd = (c, k) => c.map(x => x * k);

export function townShapes(B, t, own = []) {
  const f = frameOf(t), pad = () => { for (let n = B.pos.length / 3 - own.length / 4; n > 0; n--) own.push(0, 0, 0, 1); };
  const T = {
    own, pad, B, f, lit: 0,                                // (lit: what a box's sides carry for glow: 5 for lamps at its foot)
    // a frame of one's own: the middle at (u, v), g metres up, turned by (c, s) from the way the shore runs
    at(u, v, g = 0, c = 1, s = 0) { const p = spotOf(t, u, v); B.at(p.x, p.z, g, f.ax * c - f.az * s, f.az * c + f.ax * s); return T; },
    solid(x, y, z) { B.solid(x, y, z); return T; },
    // a face with its own metres: ab is [[a, b], ...], a corner each
    face(pts, col, glow, ab, c, w) { pad(); B.face(pts, col, glow); for (const q of ab) own.push(q[0], q[1], c, w); return T; },
    plain(pts, col, w = 1, c = 0) { return T.face(pts, col, 0, pts.map(p => [p[0] + p[2], p[1]]), c, w); },
    // an upright box all of one kind; its sides carry metres along and up
    box(x, z, y0, y1, sx, sz, col, w = 1, c = 0, topCol = col, topW = w) {
      const a = x - sx / 2, b = x + sx / 2, m = z - sz / 2, n = z + sz / 2, L = q => [[0, 0], [q, 0], [q, y1 - y0], [0, y1 - y0]];
      T.solid(x, (y0 + y1) / 2, z);
      T.face([[a, y0, m], [b, y0, m], [b, y1, m], [a, y1, m]], col, T.lit, L(sx), c, w).face([[a, y0, n], [b, y0, n], [b, y1, n], [a, y1, n]], col, T.lit, L(sx), c, w);
      T.face([[a, y0, m], [a, y0, n], [a, y1, n], [a, y1, m]], col, T.lit, L(sz), c, w).face([[b, y0, m], [b, y0, n], [b, y1, n], [b, y1, m]], col, T.lit, L(sz), c, w);
      return topCol ? T.face([[a, y1, m], [b, y1, m], [b, y1, n], [a, y1, n]], topCol, 0, [[0, 0], [sx, 0], [sx, sz], [0, sz]], c, topW) : T;
    },
    // walls and a ridged roof over a rectangle, middle (0, 0) of the frame. Ridge along x, or along z with `gable`. `windows` is the kind of the long walls, `ends` of the gables
    hall({ w, d, eaves, rise, wall, kind = 0, roof = 0, tone = SLATE, seed = 0.5, gable = false, windows = 2, ends = 3, front = 0, over = 0.28, verge = 0.12, x = 0, z = 0, low = -3, hip = false, shut = 0 }) {
      const W = gable ? d : w, D = gable ? w : d, P = gable ? (a, y, b) => [x + b, y, z + a] : (a, y, b) => [x + a, y, z + b], c = L => Math.round(L * 10) + 1000 * Math.round(eaves * 10), S = Math.hypot(D / 2 + over, rise * (1 + over / (D / 2))), k = rise / (D / 2);
      T.solid(x, eaves / 2, z);
      for (const s of [-1, 1]) {
        const at = s < 0;                                  // (the side to the street)
        T.face([P(-W / 2, low, s * D / 2), P(W / 2, low, s * D / 2), P(W / 2, eaves, s * D / 2), P(-W / 2, eaves, s * D / 2)], wall, kind + (at && !gable ? front : 0), [[0, low], [W, low], [W, eaves], [0, eaves]], c(W), windows + seed);
        const e = gable && at ? windows : ends; if (shut & (at ? 1 : 2)) continue;      // (shut: a neighbour's house stands against this end)
        T.face([P(s * W / 2, low, -D / 2), P(s * W / 2, low, D / 2), P(s * W / 2, eaves, D / 2), P(s * W / 2, eaves, -D / 2)], wall, kind + (gable && at ? front : 0), [[0, low], [D, low], [D, eaves], [0, eaves]], c(D), e + seed);
        if (hip) continue;
        T.face([P(s * W / 2, eaves, -D / 2), P(s * W / 2, eaves, D / 2), P(s * W / 2, eaves + rise, 0)], wall, kind, [[0, eaves], [D, eaves], [D / 2, eaves + rise]], c(D) + 30000, 3 + seed);
      }
      T.solid(x, 0, z);
      const deep = roof === 4 ? 0.42 : 0, E = W / 2 + (hip ? over : verge), R = hip ? Math.max(0.2, W / 2 - D * 0.46) : E, y0 = eaves - over * k + deep; rise += deep;      // (half the length of the eaves, and of the ridge; deep: how thick snow lies on it, NORTH, round 38)
      if (deep) { const edge = tone.map(q => q * 0.86); for (const s of [-1, 1]) { T.solid(x, y0, z).face([P(-E, y0 - deep, s * (D / 2 + over)), P(E, y0 - deep, s * (D / 2 + over)), P(E, y0, s * (D / 2 + over)), P(-E, y0, s * (D / 2 + over))], edge, 0, [[0, 0], [2 * E, 0], [2 * E, deep], [0, deep]], 0, 1); if (!hip) for (const e of [-1, 1]) T.face([P(s * E, y0 - deep, e * (D / 2 + over)), P(s * E, y0, e * (D / 2 + over)), P(s * E, eaves + rise, 0), P(s * E, eaves + rise - deep, 0)], edge, 0, [[0, 0], [0, deep], [S, deep], [S, 0]], 0, 1); } T.solid(x, 0, z); }
      for (const s of [-1, 1]) {
        T.face([P(-E, y0, s * (D / 2 + over)), P(E, y0, s * (D / 2 + over)), P(R, eaves + rise, 0), P(-R, eaves + rise, 0)], tone, 0, [[0, S], [2 * E, S], [E + R, 0], [E - R, 0]], roof, 4 + seed);
        if (hip) T.face([P(s * E, y0, -D / 2 - over), P(s * E, y0, D / 2 + over), P(s * R, eaves + rise, 0)], tone, 0, [[0, S], [D + 2 * over, S], [D / 2 + over, 0]], roof, 4 + seed);
      }
      return T;
    },
    // something turned on a lathe, shaded round: rings of [height, radius], `n` sides, closed on top when the last radius is nought
    lathe(x, z, rings, n, col, w = 1, c = 0) {
      pad();
      const o = B.pos.length / 3;
      rings.forEach(([y, r], i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], dy = b[0] - a[0], dr = b[1] - a[1], L = Math.hypot(dy, dr) || 1; for (let k = 0; k <= n; k++) { const q = k / n * 6.28319, cs = Math.cos(q), sn = Math.sin(q); B.point([x + r * cs, y, z + r * sn], [cs * dy / L, -dr / L, sn * dy / L]); B.tint.push(col[0], col[1], col[2], 0); own.push(q * Math.max(r, 1), y - rings[0][0], c, w); } });
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const p = o + i * (n + 1) + k, q = p + n + 1; B.idx.push(p, q, p + 1); if (rings[i + 1][1] > 0.01) B.idx.push(p + 1, q, q + 1); }
      return T;
    },
    // something round, shaded round: twelve corners, twenty faces, pushed about so that no two are alike
    blob(x, y, z, rx, ry, rz, col, w, seed, faces = HEAP) {
      pad();
      const o = B.pos.length / 3, g = 1.618, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]], q = 1 / Math.hypot(1, g);
      for (const [k, p] of V.entries()) { const e = 0.82 + 0.36 * ((seed * 977 + k * 0.618) % 1), n = p.map(a => a * q), m = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...m); B.point([x + n[0] * rx * e, y + n[1] * ry * e, z + n[2] * rz * e], m.map(a => a / l)); B.tint.push(col[0], col[1], col[2], 0); own.push(n[0] * rx + x, n[1] * ry, Math.max(rx, ry), w); }
      for (const [a, b, c] of faces) B.idx.push(o + a, o + b, o + c);
      return T;
    },
  };
  return T;
}
const BALL = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], HEAP = BALL.filter(f => !f.includes(2) && !f.includes(3));      // (HEAP: without the eight faces it lies on)

// ---- one house
export function oneHouse(T, h, far) {
  const { w, d, eaves, seed, tone, roof, gable } = h, D = gable ? w : d, rise = D / 2 * h.pitch, front = 20 + (h.shop ? 10 : 0);
  T.at(h.u, h.v, h.g, h.c, h.s);
  T.hall({ w, d, eaves, rise, wall: h.wall, kind: h.kind, roof, tone, seed, gable, front, verge: h.alone ? 0.2 : 0.05, hip: h.hip, shut: far ? 0 : h.shut });
  if (far) return;
  const top = eaves + rise, brick = h.kind === 1 ? h.wall : seed < 0.5 ? [0.30, 0.15, 0.10] : clampAdd(h.wall, 0.8);
  for (let k = 0; k < h.chimneys; k++) {
    const s = (k ^ (seed > 0.5 ? 1 : 0)) || h.shut ? 1 : -1, x = gable ? 0 : s * (h.hip ? Math.max(0.2, w / 2 - D * 0.46) : w / 2 - 0.5), z = gable ? s * (d / 2 - 0.5) : 0, y1 = top + 0.75 + 0.5 * ((seed * 7) % 1), a = gable ? 1.15 : 0.62, b = gable ? 0.62 : 1.15;
    T.box(x, z, top - 1.1, y1, a, b, brick, 12 + seed, h.kind === 1 ? 1 : 2, roof === 4 ? [0.62, 0.66, 0.72] : undefined); if (roof !== 4) T.box(x, z, y1, y1 + 0.34, a * 0.34 + 0.05, b * 0.72, POT, 1, 0, null);
  }
  if (!gable) for (let k = 0; k < h.dormers; k++) {
    const x = h.dormers === 1 ? (seed - 0.5) * w * 0.4 : (k - (h.dormers - 1) / 2) * w / h.dormers, H = 1.3, p = h.pitch, zf = -d / 2 + 0.35, y0 = eaves + 0.35 * p, yE = Math.min(y0 + H, top - 0.75), yR = Math.min(yE + 0.55, top - 0.1), zE = (yE - eaves) / p - d / 2, zR = (yR - eaves) / p - d / 2, q = 0.78;
    T.solid(x, y0, zf + 1);
    T.face([[x - q, y0, zf], [x + q, y0, zf], [x + q, yE, zf], [x - q, yE, zf]], h.wall, 0, [[0, 0.92], [q * 2, 0.92], [q * 2, 0.92 + yE - y0], [0, 0.92 + yE - y0]], 16 + 1000 * 40, 2 + seed).face([[x - q, yE, zf], [x + q, yE, zf], [x, yR, zf]], h.wall, 0, [[0, 3], [1, 3], [0.5, 3.4]], 16, 3 + seed);
    for (const s of [-1, 1]) { T.solid(x, y0, zf + 1).face([[x + s * q, y0, zf], [x + s * q, yE, zf], [x + s * q, yE, zE]], clampAdd(tone, 0.9), 0, [[0, 0], [0, 1], [1, 1]], roof === 1 ? 0 : roof, 4 + seed); T.solid(x, y0 - 2, zf + 1).face([[x + s * (q + 0.12), yE - 0.08, zf - 0.12], [x, yR, zf - 0.12], [x, yR, zR], [x + s * (q + 0.12), yE - 0.08, zE]], tone, 0, [[0, 1], [0, 0], [zR - zf, 0], [zE - zf, 1]], roof, 4 + seed); }
  }
  if (h.wing) {
    const { x, w: ww, d: wd, h: wh } = h.wing, a = x - ww / 2, b = x + ww / 2, z0 = d / 2 - 0.1, z1 = d / 2 + wd, y1 = wh + 0.35 * wd, L = q => Math.round(q * 10) + 1000 * Math.round(wh * 10), col = seed < 0.4 ? clampAdd(h.wall, 0.86) : h.wall;
    T.solid(x, wh / 2, (z0 + z1) / 2);
    T.face([[a, -3, z1], [b, -3, z1], [b, wh, z1], [a, wh, z1]], col, h.kind, [[0, -3], [ww, -3], [ww, wh], [0, wh]], L(ww), 2 + seed);
    for (const e of [a, b]) T.face([[e, -3, z0], [e, -3, z1], [e, wh, z1], [e, y1, z0]], col, h.kind, [[0, -3], [wd, -3], [wd, wh], [0, y1]], L(wd), 3 + seed);
    T.solid(x, -5, z0 - 2).face([[a - 0.1, y1, z0], [b + 0.1, y1, z0], [b + 0.1, wh - 0.06, z1 + 0.2], [a - 0.1, wh - 0.06, z1 + 0.2]], seed < 0.3 ? [0.25, 0.27, 0.27] : tone, 0, [[0, 0], [ww, 0], [ww, wd], [0, wd]], seed < 0.3 ? 3 : roof, 4 + seed);
  }
}
// a wire from a to b (in the frame's own metres): a ribbon standing upright, half a metre high, with the wire painted along it
export function wire(T, a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = 0.25; return T.solid(a[0] - (b[2] - a[2]), a[1], a[2] + b[0] - a[0]).face([[a[0], a[1] - k, a[2]], [a[0], a[1] + k, a[2]], [b[0], b[1] + k, b[2]], [b[0], b[1] - k, b[2]]], STEEL, 0, [[0, -k], [0, k], [L, k], [L, -k]], -1, 19.2); }
// ---- what is larger than a house (town-plan.js, `large`)
function bigOne(T, q, far) {
  const { w, d, seed } = q, SAND = [0.46, 0.38, 0.27], LIME = [0.64, 0.62, 0.57], BRICK = [0.30, 0.135, 0.09], put = o => T.hall({ seed, ...o });
  T.at(q.u, q.v, q.g, q.c, q.s);
  if (q.what === 'hall') {                                 // the town hall: two tall floors of sandstone, a hipped roof, a small lantern with a clock
    put({ w, d, eaves: 10.2, rise: 4.2, wall: SAND, kind: 6, tone: SLATE, windows: 2, ends: 2, front: 20, hip: true, over: 0.5 }).box(0, 0, 12.6, 16.6, 2.6, 2.6, LIME, 1, 0, null);
    for (const z of [-1.7, 1.7]) T.solid(0, 14, 0).face([[-1.7, 16.5, z], [1.7, 16.5, z], [0, 19.6, 0]], [0.16, 0.30, 0.25], 0, [[0, 2], [2, 2], [1, 0]], 3, 4.6).face([[z, 16.5, -1.7], [z, 16.5, 1.7], [0, 19.6, 0]], [0.16, 0.30, 0.25], 0, [[0, 2], [2, 2], [1, 0]], 3, 4.6);
    if (!far) T.solid(0, 15, 0).face([[-0.9, 14.1, -1.33], [0.9, 14.1, -1.33], [0.9, 15.9, -1.33], [-0.9, 15.9, -1.33]], [0.05, 0.05, 0.055], 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 5, 14.5);
  } else if (q.what === 'school') {                        // the school: a long brick house of two floors, a gable at each end, the low hall behind
    put({ w: w - 16, d: d - 2, eaves: 7.4, rise: 3.8, wall: BRICK, kind: 2, tone: SLATE, shut: 3, seed: 0.42, front: 20 });
    for (const e of [-1, 1]) put({ w: 9, d: d + 2, eaves: 7.8, rise: 4.6, wall: BRICK, kind: 2, tone: SLATE, seed: 0.45 + 0.04 * e, gable: true, windows: 2, ends: 2, x: e * (w / 2 - 4.5) });
    put({ w: 16, d: 8, eaves: 4.6, rise: 0.9, wall: LIME, tone: [0.27, 0.28, 0.28], roof: 3, windows: 13, ends: 3, x: -6, z: d / 2 + 3 });
  } else if (q.what === 'flats') {                         // four floors of flats, forty years old: a flat roof with its parapet, the lift's hut on it
    T.solid(0, 6, 0); const e = 11.6, W = [0.55, 0.53, 0.48].map(x => x * (0.86 + 0.3 * seed)), c = L => Math.round(L * 10) + 1000 * 116;
    for (const s of [-1, 1]) T.face([[-w / 2, -3, s * d / 2], [w / 2, -3, s * d / 2], [w / 2, e + 0.8, s * d / 2], [-w / 2, e + 0.8, s * d / 2]], W, s < 0 ? 20 : 0, [[0, -3], [w, -3], [w, e + 0.8], [0, e + 0.8]], c(w), 2 + seed).face([[s * w / 2, -3, -d / 2], [s * w / 2, -3, d / 2], [s * w / 2, e + 0.8, d / 2], [s * w / 2, e + 0.8, -d / 2]], clampAdd(W, 0.92), 0, [[0, -3], [d, -3], [d, e + 0.8], [0, e + 0.8]], c(d), 3 + seed);
    T.solid(0, 0, 0).face([[-w / 2, e + 0.4, -d / 2], [w / 2, e + 0.4, -d / 2], [w / 2, e + 0.4, d / 2], [-w / 2, e + 0.4, d / 2]], [0.17, 0.165, 0.155], 0, [[0, 0], [w, 0], [w, d], [0, d]], 0, 12 + seed).box(w * (seed - 0.5) * 0.4, 1, e, e + 2.9, 4.2, 3.6, clampAdd(W, 0.8), 1);
    if (!far) for (const x of [-w / 4, w / 4]) for (let k = 1; k < 4; k++) T.box(x, -d / 2 - 0.7, k * 2.9 - 0.1, k * 2.9 + 0.95, 5.2, 1.4, clampAdd(W, k % 2 ? 0.72 : 0.80), 1);      // (balconies)
  } else if (q.what === 'works') {                         // a joinery: three saw teeth of tin, brick to the shoulder
    for (let k = 0; k < 3; k++) put({ w: w / 3 - 0.1, d, eaves: 5.2, rise: 2.6, wall: k === 1 ? clampAdd(BRICK, 0.85) : BRICK, kind: 2, tone: k === 2 ? [0.25, 0.12, 0.08] : [0.27, 0.28, 0.28], roof: 3, seed: seed * 0.9 + 0.02 * k, gable: true, windows: 13, ends: 3, x: (k - 1) * w / 3 });
  } else put({ w, d, eaves: 5.6, rise: 6.4, wall: [0.29, 0.275, 0.25], kind: 1, tone: SLATE, gable: true, windows: 3, ends: 13 }).box(0, -d / 2 + 0.8, 11.0, 14.6, 1.3, 1.3, [0.29, 0.275, 0.25], 12.3, 1);      // the chapel up the hill, a bell in its gable
}
// a wall between two places, following the ground
export function yardWall(T, q, ground) {
  const [u0, v0] = q.a, [u1, v1] = q.b, L = Math.hypot(u1 - u0, v1 - v0), g0 = ground(u0, v0), g1 = ground(u1, v1), c = (u1 - u0) / L, s = (v1 - v0) / L, k = q.kind === 3 ? 0.04 : q.kind === 4 ? 0.42 : 0.17, col = q.kind === 4 ? [0.040 + 0.03 * q.seed, 0.062, 0.022] : q.kind === 1 ? [0.27, 0.255, 0.23] : q.kind === 0 ? [0.56, 0.55, 0.51] : TIMBER, w = (q.kind === 3 ? 9 : 12) + q.seed;
  T.at((u0 + u1) / 2, (v0 + v1) / 2, 0, c, s).solid(0, (g0 + g1) / 2, 0);
  for (const e of [-k, k]) T.face([[-L / 2, g0 - 0.6, e], [L / 2, g1 - 0.6, e], [L / 2, g1 + q.h, e], [-L / 2, g0 + q.h, e]], col, 0, [[0, -0.6], [L, -0.6], [L, q.h], [0, q.h]], q.kind, w);
  T.solid(0, -9, 0).face([[-L / 2, g0 + q.h, -k], [L / 2, g1 + q.h, -k], [L / 2, g1 + q.h, k], [-L / 2, g0 + q.h, k]], clampAdd(col, 1.1), 0, [[0, 0], [L, 0], [L, 0.3], [0, 0.3]], q.kind, w);
}
const PAINTS = [[0.60, 0.61, 0.62], [0.60, 0.61, 0.62], [0.30, 0.31, 0.33], [0.05, 0.052, 0.058], [0.05, 0.052, 0.058], [0.14, 0.15, 0.165], [0.33, 0.035, 0.03], [0.04, 0.09, 0.22], [0.06, 0.15, 0.13], [0.36, 0.33, 0.25]];
function car(T, q, g) {
  const col = PAINTS[Math.floor(q.tint * PAINTS.length)], van = q.kind === 1, L = van ? 4.9 : 3.8 + 0.7 * q.seed, W = van ? 1.95 : 1.74, w = 6 + q.seed;
  T.at(q.u, q.v, g, q.c, q.s);
  if (van) { T.box(0, 0, 0.22, 2.1, L, W, q.tint < 0.6 ? PAINTS[0] : col, w, 2); return; }
  T.box(0, 0, 0.2, 0.86, L, W, col, w, 0);
  const a = -L * 0.40, b = L * 0.24, c = -L * 0.30, d = L * 0.06, y0 = 0.85, y1 = 1.40 + 0.12 * q.seed, z0 = W / 2 - 0.04, z1 = W / 2 - 0.24;
  T.solid(0, 1, 0);
  for (const s of [-1, 1]) T.face([[a, y0, s * z0], [b, y0, s * z0], [d, y1, s * z1], [c, y1, s * z1]], GLASS, 0, [[0, 0], [2, 0], [2, 1], [0, 1]], 1, 14 + q.seed);
  T.face([[a, y0, -z0], [a, y0, z0], [c, y1, z1], [c, y1, -z1]], GLASS, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 1, 14 + q.seed).face([[b, y0, -z0], [b, y0, z0], [d, y1, z1], [d, y1, -z1]], GLASS, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 1, 14 + q.seed);
  T.face([[c, y1, -z1], [d, y1, -z1], [d, y1, z1], [c, y1, z1]], col, 0, [[0, 0.7], [1, 0.7], [1, 0.7], [0, 0.7]], 1, w);
}
// a tree is one of the painted pictures of around.js, turned to the camera by the vertex shader: four corners at its foot
export function tree(T, [u, v, tall, seed], g) {
  const own = (seed * 57.3) % 1, kind = tall < 3 ? 3 : seed < 0.10 ? 1 : seed < 0.42 ? 2 : seed < 0.95 ? 4 : 5, k = 0.8 + 0.5 * own, col = kind === 1 ? [0.055, 0.070, 0.030] : kind === 3 ? [0.075, 0.080, 0.030] : own < 0.5 ? [0.066, 0.082, 0.028] : [0.092, 0.096, 0.034];
  T.at(u, v, g - 0.25).pad(); const B = T.B, o = B.pos.length / 3;
  for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { B.point([0, 0, 0], [0, 1, 0]); B.tint.push(col[0] * k, col[1] * k, col[2] * k, kind + 0.02 + own * 0.96); T.own.push(a, b, tall * (kind === 3 ? 1 : 1.15), 5.5); }
  B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
}

// a path or a cart track along [[u, v], ...], `half` its width halved, laid a hand above the ground (its edges and its worn middle are paint: kind 17)
export function track(T, pts, half, ground, col = [0.185, 0.160, 0.122], seed = 0.5) {
  T.at(0, 0, 0); let was = null, long = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = -(b[1] - a[1]) / L * (half + 0.5), nv = (b[0] - a[0]) / L * (half + 0.5), [u, v] = pts[i];
    if (i) long += Math.hypot(u - pts[i - 1][0], v - pts[i - 1][1]);
    const now = [[u + nu, ground(u + nu, v + nv) + 0.30, v + nv], [u - nu, ground(u - nu, v - nv) + 0.30, v - nv], long];
    if (was) T.solid(u, -99, v).face([was[0], was[1], now[1], now[0]], col, 0, [[was[2], half + 0.5], [was[2], -half - 0.5], [long, -half - 0.5], [long, half + 0.5]], Math.round(half * 10), 17 + seed);
    was = now;
  }
}
// a way from one place to another as feet would find it: not straight, a point every `step` metres
export function wander(a, b, step, bow, rnd) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / step)), nu = -(b[1] - a[1]) / L, nv = (b[0] - a[0]) / L, k = (rnd() - 0.5) * 2 * bow, p = rnd() * 6.28;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = L * (k * Math.sin(t * Math.PI) + 0.25 * bow * Math.sin(t * 9 + p) * Math.sin(t * Math.PI)); return [a[0] + (b[0] - a[0]) * t + nu * w, a[1] + (b[1] - a[1]) * t + nv * w]; });
}

// a shadow for a house that stands outside the map: four walls that the vertex shader lays along the ground. The frame is the house's own.
export function shadowOf(T, q, w, d, high, ground, x = 0, z = 0, on = 8.5) {      // (on 8.75: it lies on snow, and is blue)
  const G = (a, b) => ground(q.u + a * q.c - b * q.s, q.v + a * q.s + b * q.c), at = (a, b) => [a, G(a, b) - q.g + 0.35, b], f = T.f, gu = (ground(q.u + 6, q.v) - ground(q.u - 6, q.v)) / 12, gv = (ground(q.u, q.v + 6) - ground(q.u, q.v - 6)) / 12, gx = gu * f.ax - gv * f.az, gz = gu * f.az + gv * f.ax;
  T.solid(x, 1, z); const P = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
  for (let k = 0; k < 4; k++) { const a = at(...P[k]), b = at(...P[(k + 1) % 4]), up = p => [p[0], p[1] + 1, p[2]], B = T.B; T.pad(); B.face([a, b, up(b), up(a)], [0, 0, 0], 0); T.own.push(gx, gz, 0, on, gx, gz, 0, on, gx, gz, high, on, gx, gz, high, on); }
}

// ---- the church on its square: white walls and tall windows, a square tower, and on it a timber lantern with a copper cap, green with age
function church(T, P, g, far) {
  const { u, v } = P.church, COPPER = [0.16, 0.30, 0.25], LIME = [0.68, 0.665, 0.62];
  T.at(u + 4, v, g).hall({ w: 24, d: 9.6, eaves: 7.2, rise: 7.0, wall: LIME, kind: 5, tone: SLATE, seed: 0.37, windows: 13, ends: 3, over: 0.4, verge: 0.3 });
  T.hall({ w: 6, d: 5, eaves: 5, rise: 3.4, wall: LIME, kind: 5, tone: SLATE, seed: 0.41, windows: 13, ends: 3, x: 14.6 }).hall({ w: 3.4, d: 4.4, eaves: 3.1, rise: 2.2, wall: LIME, kind: 5, tone: SLATE, seed: 0.44, windows: 3, ends: 3, x: 2, z: -6.4, gable: true });
  T.lit = 5; T.at(u - 11, v, g).box(0, 0, -2, 17.5, 6.2, 6.2, LIME, 13.3, 2); T.lit = 0; T.box(0, 0, 17.5, 18.1, 7.0, 7.0, [0.40, 0.385, 0.35], 1);
  const n = far ? 4 : 8, ring = (y0, y1, r0, r1, col, w) => { T.solid(0, (y0 + y1) / 2, 0); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 6.2832, b = (k + 1.5) / n * 6.2832, c = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)], L = 2 * r0 * Math.sin(Math.PI / n); T.face([[c[0] * r0, y0, c[1] * r0], [c[2] * r0, y0, c[3] * r0], [c[2] * r1, y1, c[3] * r1], [c[0] * r1, y1, c[1] * r1]], col, 0, [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], 3, w); } };
  ring(18.1, 22.6, 2.5, 2.4, [0.24, 0.28, 0.27], 9.4); ring(22.6, 24.4, 3.0, 2.0, COPPER, 4.6); ring(24.4, 26.6, 2.0, 0.5, COPPER, 4.6); ring(26.6, 31, 0.32, 0.03, COPPER, 1);
  if (far) return;
  for (const [x, z] of [[0, -3.3], [0, 3.3]]) T.solid(0, 14.5, 0).face([[x - 1.1, 13.3, z], [x + 1.1, 13.3, z], [x + 1.1, 15.5, z], [x - 1.1, 15.5, z]], [0.05, 0.05, 0.055], 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 5, 14.5);
  for (const e of [-3.3, 3.3]) T.solid(0, 14.5, 0).face([[e, 13.3, -1.1], [e, 13.3, 1.1], [e, 15.5, 1.1], [e, 15.5, -1.1]], [0.05, 0.05, 0.055], 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 5, 14.5);
  // stones in the grass
  const rnd = random(77); T.at(u, v, g);
  for (let k = 0; k < 34; k++) { const x = -20 + (k % 17) * 2.5 + rnd(), z = (k < 17 ? 9.0 : -9.3) + (rnd() - 0.5) * 3; if (Math.abs(x - 2) < 3) continue; T.box(x, z, -0.3, 0.7 + rnd() * 0.6, 0.16, 0.6, [0.24, 0.24, 0.23], 1); }
}

// ---- along the quay: two steel halls, warehouses of stone with their gables to the water, the net hall (three red gables under one roof line)
function waterfront(T, t, y, far) {
  const V = 4, RED = [0.27, 0.075, 0.045], rnd = random(t.seed * 191), out = [];
  const steel = (u, w, seed) => { T.at(u, V, y).hall({ w, d: 23, eaves: 7.6, rise: 2.4, wall: seed < 0.5 ? [0.27, 0.31, 0.33] : [0.42, 0.42, 0.40], tone: [0.30, 0.31, 0.31], roof: 3, seed, windows: 15, ends: 15 }); if (!far) for (let k = 0; k < 3; k++) { T.box(-w / 3 + k * w / 3, -11.55, 0, 4.6, 5.4, 0.1, k === 1 ? DARK : [0.36, 0.37, 0.38], 15.2); T.box(-w / 3 + k * w / 3, 0, 9.4, 10.6, 1.4, 1.4, STEEL); } out.push([u, V, w / 2, 11.5, 8.6]); };
  const stone = (u, n, wide) => { for (let k = 0; k < n; k++) { const e = 8.6 + (k % 2) * 1.1, x = u + (k - (n - 1) / 2) * wide; T.at(x, V, y).hall({ w: wide, d: 24, eaves: e, rise: 5, wall: k % 3 === 1 ? [0.42, 0.33, 0.24] : [0.29, 0.275, 0.25], kind: 1, tone: k % 2 ? SLATE : [0.24, 0.12, 0.08], roof: k % 2 ? 0 : 1, seed: 0.13 + 0.21 * k, gable: true, front: 20, windows: 2, ends: 2 }); if (!far) T.box(0, -12.1, e + 1.2, e + 1.6, 0.3, 2.2, TIMBER).box(0, -12.05, 0, 2.9, 2.4, 0.08, clampAdd(TIMBER, 0.8), 9.4).box(0, -12.05, 5.4, 7.6, 1.7, 0.08, clampAdd(TIMBER, 0.8), 9.6); out.push([x, V, wide / 2, 12, e + 2.5]); } };
  steel(-236, 52, 0.21); stone(-164, 4, 11.5); stone(74, 3, 12.5); steel(138, 46, 0.72);
  for (let k = 0; k < 3; k++) { T.at(-56 + k * 13, V - 1, y).hall({ w: 12.8, d: 25, eaves: 5.4, rise: 6.6, wall: RED, kind: 3, tone: [0.10, 0.105, 0.11], roof: 0, seed: 0.33 + k * 0.05, gable: true, windows: 9, ends: 9, over: 0.5, verge: 0.6 }); if (!far) T.box(0, -12.6, 0, 3.6, 4.2, 0.1, [0.52, 0.50, 0.45], 9.7).box(0, -12.6, 6.6, 7.9, 1.2, 0.1, GLASS, 14.4); out.push([-56 + k * 13, V - 1, 6.4, 12.5, 8.4]); }
  // the harbour office, white, with a look-out
  if (!far) for (let k = 0; k < 11; k++) {                  // the gear sheds: small, of boards, each its owner's own colour
    const u = 62 + (k % 6) * 7.4 + rnd() * 0.8, v = k > 5 ? -21 : -34, c = [[0.27, 0.075, 0.045], [0.40, 0.25, 0.07], [0.46, 0.45, 0.42], [0.09, 0.15, 0.17], [0.13, 0.17, 0.10], [0.12, 0.10, 0.085]][Math.floor(rnd() * 6)];
    T.at(u, v, y, 1, (rnd() - 0.5) * 0.04).hall({ w: 5.6, d: 7.5, eaves: 2.7, rise: 2.3, wall: c, kind: 3, tone: rnd() < 0.5 ? [0.10, 0.105, 0.11] : [0.24, 0.14, 0.11], roof: rnd() < 0.5 ? 0 : 3, seed: 0.02 + rnd() * 0.96, gable: true, windows: 9, ends: 9 }).box(rnd() - 0.5, -3.78, 0, 2.2, 1.9, 0.06, clampAdd(c, 1.5), 9.5); out.push([u, v, 2.8, 3.7, 3.7]);
  }
  // the transit sheds in the yards at both ends, open under their tin roofs toward the ships
  for (const [u, w] of [[-236, 50], [206, 62]]) { T.at(u, -29, y).hall({ w, d: 13, eaves: 5.8, rise: 1.7, wall: u < 0 ? [0.20, 0.25, 0.24] : [0.36, 0.33, 0.29], tone: u < 0 ? [0.25, 0.16, 0.12] : [0.24, 0.25, 0.25], roof: 3, seed: u < 0 ? 0.88 : 0.35, windows: 15, ends: 15, over: 0.9 }); out.push([u, -29, w / 2, 6.5, 6.6]); if (!far) for (let x = -w / 2 + 6; x < w / 2; x += 11) T.box(x, -6.56, 0, 4.4, 6.4, 0.1, DARK, 1, 0, null); }
  // the fish market: long and low, open under its roof toward the water
  T.at(-92, -31, y).hall({ w: 58, d: 15, eaves: 4.6, rise: 2.6, wall: [0.52, 0.51, 0.47], tone: [0.31, 0.33, 0.33], roof: 3, seed: 0.55, windows: 3, ends: 3, over: 1.6 }); out.push([-92, -31, 29, 8, 5.6]);
  if (!far) for (let k = 0; k < 9; k++) T.box(-25.6 + k * 6.4, -7.56, 0, 3.4, 4.6, 0.12, k % 3 === 1 ? DARK : [0.13, 0.22, 0.27], 15.2);
  T.at(18, 8, y).hall({ w: 15, d: 9, eaves: 6.2, rise: 2.6, wall: WHITE, tone: SLATE, seed: 0.62, front: 20 }).box(4.5, 0, 6, 11.2, 4.4, 4.4, WHITE, 1).box(4.5, 0, 9.0, 10.6, 4.5, 4.5, GLASS, 14.3, 1, SLATE, 1); out.push([18, 8, 7.5, 4.5, 7.6], [22.5, 8, 2.2, 2.2, 11.2]);
  // the power house and its chimney: life.js has the smoke
  T.at(STACK.u, STACK.v, y).hall({ w: 30, d: 21, eaves: 9.5, rise: 3.4, wall: [0.27, 0.12, 0.08], kind: 2, tone: [0.17, 0.165, 0.16], roof: 3, seed: 0.81, windows: 13, ends: 13 }); out.push([STACK.u, STACK.v, 15, 10.5, 11]);
  if (!far) for (let k = 0; k < 6; k++) T.box(-12 + k * 4.8, -11.2, 0, 1.4, 1.8, 1.6, [0.10, 0.09, 0.085]);
  t.front = out;
  return rnd;
}

// ---- what lies about on the quay
const CARGO = [[0.30, 0.055, 0.04], [0.05, 0.13, 0.25], [0.07, 0.19, 0.13], [0.36, 0.17, 0.035], [0.33, 0.33, 0.31], [0.10, 0.10, 0.11]], CRATE = [[0.05, 0.16, 0.34], [0.42, 0.33, 0.05], [0.48, 0.48, 0.46], [0.36, 0.06, 0.04], [0.06, 0.24, 0.17]];
function stacks(T, t, y, far) {                             // containers, in rows as a crane sets them down
  const rnd = random(t.seed * 419);
  for (const [n0, u0] of t.cranes.entries()) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    if (rnd() < 0.36) continue;
    const u = u0 - (n0 > 1 ? 7 : 21) + k * 13.6 + (r === 1 ? 1.5 : 0), v = -60 + r * 6.2, high = 1 + Math.floor(rnd() * rnd() * 3.6);
    if (Math.abs(u) > 262) continue;
    for (let q = 0; q < high; q++) T.at(u + (rnd() - 0.5) * 0.3, v, y + q * 2.6, 1, (rnd() - 0.5) * 0.02).box(0, 0, 0.03, 2.6, 12.2, 2.44, clampAdd(CARGO[Math.floor(rnd() * 6)], 0.8 + rnd() * 0.5), 15.02 + rnd() * 0.9);
    (t.boxes ??= []).push([u, v, 6.1, 1.25, high * 2.6]);
  }
}
// The cranes over the ship at work: cab, ropes and box go to and fro and up and down in the vertex shader (kind 18 in scenery.js: 0 the box itself, there only
// on the way ashore, 1 what goes up and down with it, 2 what only goes along the arm; the fraction is where in its round this crane is)
// a crane from near by: legs with braces between them, the arm two girders one can see through, its stays, the house with the winches, ladders, lamps under it
function gantry(T, u, y, n) {
  const C = CRANES[n % 3], D = clampAdd(C, 0.72), w = 19.05 + 0.3 * n, put = (...a) => T.box(...a);
  T.at(u, QUAY.front + 16, y);
  for (const x of [-7, 7]) {
    for (const z of [-8, 8]) put(x, z, 1.4, 24, 1.1, 1.3, C, w, 0, null).box(x, z, 0, 1.4, 2.2, 3.6, D, w, 0);      // (each foot on its wheels)
    put(x, 0, 23, 24.8, 1.2, 17.6, C, w).box(x, 0, 11.6, 12.8, 0.9, 15, C, w);
    for (const [z0, y0, z1, y1] of [[-7.4, 12.8, 7.4, 23], [7.4, 1.6, -7.4, 11.6]]) T.solid(0, 12, 0).face([[x, y0 - 0.35, z0], [x, y1 - 0.35, z1], [x, y1 + 0.35, z1], [x, y0 + 0.35, z0]], C, 0, [[0, 0], [18, 0], [18, 0.7], [0, 0.7]], 0, w);
  }
  for (const z of [-8, 8]) put(0, z, 21.8, 23.4, 13.2, 1.0, C, w);
  for (const x of [-2.6, 2.6]) { for (const e of [-0.45, 0.45]) T.solid(0, 25, -22).face([[x + e, 24.8, -59], [x + e, 24.8, 15], [x + e, 27.2, 15], [x + e, 27.2, -59]], C, 0, [[0, 0], [74, 0], [74, 2.4], [0, 2.4]], 24, w); T.solid(x, 0, 0).face([[x - 0.5, 27.2, -59], [x + 0.5, 27.2, -59], [x + 0.5, 27.2, 15], [x - 0.5, 27.2, 15]], C, 0, [[0, 0], [1, 0], [1, 74], [0, 74]], 0, w); T.solid(x, 40, 0).face([[x - 0.5, 24.8, -59], [x + 0.5, 24.8, -59], [x + 0.5, 24.8, 15], [x - 0.5, 24.8, 15]], D, 0, [[0, 0], [1, 0], [1, 74], [0, 74]], 0, w); }
  for (let z = -58.5; z < 16; z += 14.6) put(0, z, 25, 25.8, 5, 0.6, z < -58 ? [0.40, 0.05, 0.03] : C, w, 0);
  put(0, 9, 27.2, 31.4, 7.6, 9, SHED_GREY, 15.3, 0, [0.30, 0.31, 0.31], 15.3);
  for (const x of [-2.6, 2.6]) { T.solid(x, 0, 60).face([[x - 0.4, 27, -8], [x + 0.4, 27, -8], [x * 0.5 + 0.3, 37, -5], [x * 0.5 - 0.3, 37, -5]], C, 0, [[0, 0], [0.8, 0], [0.8, 10], [0, 10]], 0, w).face([[x - 0.4, 27, 4], [x + 0.4, 27, 4], [x * 0.5 + 0.3, 37, -5], [x * 0.5 - 0.3, 37, -5]], C, 0, [[0, 0], [0.8, 0], [0.8, 13], [0, 13]], 0, w); for (const [z, h] of [[-56, 27.2], [-34, 27.2], [13, 27.2]]) wire(T, [x * 0.5, 36.8, -5], [x, h, z]); }
  T.solid(0, 0, 8).face([[6.2, 0, -8.8], [6.8, 0, -8.8], [6.8, 24, -8.8], [6.2, 24, -8.8]], STEEL, 0, [[0, 0], [24, 0], [24, 0.6], [0, 0.6]].map(([a, b], k) => [[0, 0], [0, 0.6], [24, 0.6], [24, 0]][k]), 6, w);
}
function atWork(T, t, y) {
  t.cranes.forEach((u, n) => gantry(T, u, y, n)); if (t.cranes[0] < 100) T.at(t.cranes[0], QUAY.front + 4, y).box(0, -4, 21.6, 24.8, 3.2, 3.4, WHITE, 1);
  t.cranes.forEach((u, n) => {
    if (u < 100) return;
    const w = 18.05 + 0.31 * n, v = QUAY.front - 10, low = 17, col = CARGO[(n * 2 + 1) % 6]; T.at(u, v, y).box(0, 0, low, low + 2.6, 12.25, 2.5, col, w, 0).box(0, 0, low + 2.7, low + 3.3, 12, 1.4, [0.40, 0.27, 0.05], w, 1).box(0, -4, 21.6, 25, 3.2, 3.4, WHITE, w, 2);
    for (const e of [-4.5, 4.5]) T.solid(0, 0, 9).face([[e - 0.07, low + 3.3, 0], [e + 0.07, low + 3.3, 0], [e * 0.5 + 0.07, 25, 0], [e * 0.5 - 0.07, 25, 0]], STEEL, 0, [[0, 0], [0, 0], [0, 0], [0, 0]], 1, w).own.splice(-6, 1, 2), T.own.splice(-2, 1, 2);
    T.at(u, QUAY.front + 20, y).box(0, 0, 1.15, 3.7, 12.2, 2.44, col, 15.4).box(0.4, 0, 0.35, 1.1, 13.4, 1.7, DARK).box(8.4, 0, 0.4, 3.2, 2.1, 2.4, [0.33, 0.33, 0.32], 6.4, 2);      // (the lorry it is set down on)
  });
}
const TRAILER = k => [-127 + k * 4.3, 5.5];
const COATS = [[0.045, 0.05, 0.07], [0.05, 0.05, 0.05], [0.12, 0.10, 0.075], [0.06, 0.085, 0.14], [0.25, 0.05, 0.045], [0.30, 0.29, 0.27], [0.10, 0.13, 0.09], [0.36, 0.25, 0.06]];
// somebody: legs, a coat, a head, fifteen faces in all; no more is ever seen of them from the air
function person(T, u, v, g, turn, seed, sort) {
  const coat = sort ? [[0.62, 0.20, 0.03], [0.50, 0.56, 0.05]][Math.floor(seed * 2)] : COATS[Math.floor(seed * 8)], legs = sort ? [0.05, 0.06, 0.10] : seed * 53 % 1 < 0.5 ? [0.04, 0.05, 0.085] : [0.07, 0.06, 0.05], hair = sort ? [0.50, 0.50, 0.47] : seed * 17 % 1 < 0.5 ? [0.10, 0.065, 0.04] : [0.30, 0.20, 0.14], tall = 0.90 + 0.14 * (seed * 29 % 1);
  T.at(u, v, g, Math.cos(turn), Math.sin(turn)); const P = (k, r, h) => [r * Math.cos(k * 2.0944), h * tall, r * 0.72 * Math.sin(k * 2.0944)], ab = [[0, 0], [0.4, 0], [0.4, 0.7], [0, 0.7]];
  for (let k = 0; k < 3; k++) T.solid(0, 1, 0).face([P(k, 0.17, 0), P(k + 1, 0.17, 0), P(k + 1, 0.20, 0.82), P(k, 0.20, 0.82)], legs, 0, ab, 0, 11.5).face([P(k, 0.29, 0.76), P(k + 1, 0.29, 0.76), P(k + 1, 0.23, 1.47), P(k, 0.23, 1.47)], coat, 0, ab, 0, 11.5).face([P(k, 0.17, 1.44), P(k + 1, 0.17, 1.44), [0, 1.84 * tall, 0]], hair, 0, ab.slice(0, 3), 0, 11.5);
}
function clutter(T, t, y, ground) {
  const rnd = random(t.seed * 613), F = QUAY.front, pick = l => l[Math.floor(rnd() * l.length)];
  for (let u = -272; u < 275; u += 17 + rnd() * 3) T.at(u, frontAt(u) + 1.1, y).box(0, 0, 0, 0.55, 0.46, 0.46, [0.06, 0.06, 0.062], 1);
  for (let u = -277; u < 278; u += 5.6) T.at(u, frontAt(u) - 0.12, 0).solid(0, 3, 3).face([[-0.2, -2, 0], [0.2, -2, 0], [0.2, y + 0.15, 0], [-0.2, y + 0.15, 0]], TIMBER, 0, [[0, 0], [0.4, 0], [0.4, 8], [0, 8]], 3, 9.3);
  { const [b0, b1] = QUAY.basin, E = QUAY.half; for (const [a, b] of [[-E, b0], [b0, b1], [b1, E]]) T.at((a + b) / 2, frontAt((a + b) / 2) + 0.4, y).box(0, 0, 0, 0.26, b - a - 4, 0.34, [0.34, 0.30, 0.10], 1); for (const u of [b0 - 0.4, b1 + 0.4]) T.at(u, (F + QUAY.inner) / 2, y).box(0, 0, 0, 0.26, 0.34, 46, [0.34, 0.30, 0.10], 1); }      // (the timber along the edge, once yellow)
  for (let k = 0; k < 29; k++) {                            // stacks of fish boxes, heaps of net, pots
    const u = -266 + k * 18.4 + rnd() * 9, v = frontAt(u) + 3 + rnd() * rnd() * (frontAt(u) === F ? 26 : 8), c = Math.cos(rnd() * 3), s = Math.sqrt(1 - c * c);
    T.at(u, v, y, c, s); for (let i = 0; i < 5; i++) { const h = 0.32 * (1 + Math.floor(rnd() * 6)); T.box((i % 3) * 1.35 + rnd() * 0.2, Math.floor(i / 3) * 0.95, 0, h, 1.2, 0.8, pick(CRATE), 15.4); }
    T.at(u + 9 + rnd() * 5, v + rnd() * 3, y, c, s).blob(0, 0.35, 0, 1.6 + rnd() * 1.6, 0.7 + rnd() * 0.5, 1.2 + rnd(), pick([[0.05, 0.13, 0.09], [0.30, 0.12, 0.03], [0.05, 0.06, 0.07], [0.07, 0.12, 0.20]]), 7.2 + rnd() * 0.6, rnd());
    if (k % 2) for (let i = 0; i < 4; i++) T.at(u + 19 + (i % 2) * 1.1, v + 2 + (i >> 1) * 0.8, y, 1, 0.1).box(0, 0, 0, 0.45 * (2 + Math.floor(rnd() * 3)), 1.0, 0.7, [0.13, 0.10, 0.07], 9.6);
  }
  for (let k = 0; k < 26; k++) if (rnd() < 0.7) car(T, { u: -48 + k * 2.75 + (k > 12 ? 16 : 0), v: -22 + (k % 13 === 0 ? 1 : 0), c: (rnd() - 0.5) * 0.08, s: k % 3 ? 1 : -1, kind: rnd() < 0.2 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() }, y);      // (who works here leaves the car here)
  for (let k = 0; k < 4; k++) { T.at(-250 + k * 11, -38 + (k % 2) * 3, y + 1.1, 0.25, 0.97); k % 2 ? yacht(T, 0.2 + k * 0.2, false) : boat(T, 8.5, 2.9, 1.2, 0.8, HULLS[k + 1], 0.3 + k * 0.15); T.box(-1.5, 0, -1.2, -0.3, 0.3, 2.4, TIMBER).box(1.5, 0, -1.2, -0.3, 0.3, 2.4, TIMBER); }      // boats laid up on their cradles
  for (const [u, v, c, s] of [[-206, -30, 0.98, 0.2], [-28, -41, 0.98, 0.2], [128, -52, 1, 0.03], [176, -34, 0.9, -0.43], [-132, -44, 0.99, 0.08]]) {      // lorries
    T.at(u, v, y, c, s).box(-1.2, 0, 1.0, 3.7, 7.4, 2.5, clampAdd(pick([[0.5, 0.5, 0.48], [0.10, 0.17, 0.28], [0.40, 0.12, 0.05]]), 0.9), 15.3).box(-1.2, 0, 0.35, 1.0, 7.6, 1.6, DARK).box(3.7, 0, 0.4, 2.9, 1.9, 2.3, pick(PAINTS), 6.4, 2);
  }
  for (const [u, v, a, h, b, c] of [[-201, -50, 8.5, 5.4, 7.5, [0.42, 0.41, 0.39]], [-203, -68, 7, 4.4, 8, [0.045, 0.044, 0.046]], [-200, -86, 6, 3.4, 6, [0.24, 0.17, 0.10]], [262, -47, 7, 4, 8, [0.045, 0.044, 0.046]]]) T.at(u, v, y, 0.8, 0.6).blob(0, 0, 0, a, h, b, c, 7.3, 0.31 + a * 0.01);      // (salt for the fish, coal, sand, tipped in heaps)
  for (let k = 0; k < 9; k++) T.at(k < 6 ? 166 + k * 10.6 : -276 + (k - 6) * 10.6, -39.2, y).box(0, 0, 0.9, 2.5 + (k * 7) % 3 * 0.5, 9.6, 2.7, [[0.16, 0.075, 0.05], [0.12, 0.12, 0.12], [0.19, 0.14, 0.09]][(k * 5) % 3], 15.1 + 0.09 * k).box(0, 0, 0.1, 0.9, 7.4, 1.8, DARK, 1, 0, null);      // (goods wagons on the harbour line)
  // between the warehouses: timber in stacks, coils and drums, boxes waiting for a ship, and a hut for whoever looks after them
  for (const [a, b] of [[-206, -192], [-101, -64], [-24, 6], [30, 50], [96, 112], [164, 196]]) for (let u = a + 2; u < b; u += 6 + rnd() * 8) {
    const v = -5 + rnd() * 22, k = rnd(), c = rnd() < 0.7 ? 1 : 0.2, s = Math.sqrt(1 - c * c); T.at(u, v, y, c, s);
    if (k < 0.34) { const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) T.box(rnd() * 0.3, i * 1.5, 0.1, 0.8 + rnd() * 1.3, 5.4, 1.2, clampAdd([0.27, 0.20, 0.12], 0.7 + rnd() * 0.6), 9.3 + rnd() * 0.5); }
    else if (k < 0.52) T.box(0, 0, 0.03, 2.6, 12.2, 2.44, clampAdd(CARGO[Math.floor(rnd() * 6)], 0.7 + rnd() * 0.5), 15.02 + rnd() * 0.9);
    else if (k < 0.80) car(T, { u, v, c, s, kind: rnd() < 0.4 ? 1 : 0, seed: 0.02 + rnd() * 0.96, tint: rnd() }, y);
    else T.box(0, 0, 0, 1.0, 2.6, 1.3, pick(CRATE), 15.4).box(1.7, 0.3, 0, 0.6, 1.1, 1.1, TIMBER, 9.4);
  }
  for (const q of t.plan.stalls) {                          // the market in the square: two rows of awnings of every colour, tables under them
    const c = clampAdd(pick([[0.38, 0.36, 0.31], [0.38, 0.36, 0.31], [0.28, 0.25, 0.19], [0.20, 0.065, 0.052], [0.080, 0.110, 0.165], [0.080, 0.130, 0.098], [0.25, 0.195, 0.095]]), 0.75 + 0.35 * q.seed);
    T.at(q.u, q.v, ground(q.u, q.v) + 0.03, q.s, (q.seed - 0.5) * 0.06).solid(0, 0, 0).face([[-1.7, 2.7, -1.3], [1.7, 2.7, -1.3], [1.7, 2.1, 1.4], [-1.7, 2.1, 1.4]], c, 0, [[0, 0], [3.4, 0], [3.4, 2.8], [0, 2.8]], 0, 11.5).solid(0, 2, 0).face([[-1.7, 2.1, 1.4], [1.7, 2.1, 1.4], [1.7, 1.8, 1.42], [-1.7, 1.8, 1.42]], c, 0, [[0, 0], [3.4, 0], [3.4, 0.3], [0, 0.3]], 0, 11.5);
    T.box(0, 0.6, 0.5, 0.95, 3.0, 0.9, pick(CRATE), 15.4); T.box(1.6, 1.3, 0, 2.1, 0.07, 0.07, STEEL, 1, 0, null);
  }
  for (const [u, v, turn, sort] of peopleOf(t)) person(T, u, v, v < -99 ? y - 1 : v < 22 ? y : ground(u, v) + 0.03, turn, rnd(), sort);
  for (let k = 0; k < 5; k++) {                            // trailers left side by side in the widest gap between the warehouses, two with their tractors
    T.at(...TRAILER(k), y, 0.03 * (rnd() - 0.5), 1).box(0, 0, 1.0, 3.7, 11.4, 2.5, clampAdd(pick([[0.5, 0.5, 0.48], [0.10, 0.17, 0.28], [0.40, 0.12, 0.05], [0.42, 0.42, 0.40]]), 0.9), 15.3).box(-2, 0, 0.1, 1.0, 5.4, 1.9, DARK, 1, 0, null); if (k % 3 === 1) T.box(6.9, 0, 0.4, 3.0, 2.0, 2.3, pick(PAINTS), 6.4, 2);
  }
  for (const p of PIERS) {                                  // and out on the piers: rings, creels, nets, boxes, a hut where each begins
    const top = y - 1; for (let v = p.end + 6; v < QUAY.inner; v += 26) for (const e of [-1, 1]) T.at(p.u + e * (p.half - 0.5), v, top).box(0, 0, 0, 0.5, 0.42, 0.42, [0.06, 0.06, 0.062], 1);
    for (let v = p.end + 9 + rnd() * 6; v < QUAY.inner - 12; v += 13 + rnd() * 10) {
      const e = rnd() < 0.5 ? -1 : 1, u = p.u + e * (p.half - 1.7); T.at(u, v, top, 0.2, 0.98);
      if (rnd() < 0.55) for (let i = 0; i < 3; i++) T.box(i * 1.15, rnd() * 0.3, 0, 0.42 * (1 + Math.floor(rnd() * 3)), 1.0, 0.7, i ? [0.13, 0.10, 0.07] : pick(CRATE), i ? 9.6 : 15.4); else T.blob(0, 0.3, 0, 1.7, 0.6, 1.1, pick([[0.05, 0.13, 0.09], [0.30, 0.12, 0.03], [0.07, 0.12, 0.20]]), 7.2 + rnd() * 0.6, rnd());
    }
    T.at(p.u - p.half + 2, p.end + 7, top).hall({ w: 3.2, d: 2.8, eaves: 2.3, rise: 0.9, wall: [0.40, 0.39, 0.36], kind: 3, tone: [0.24, 0.14, 0.11], roof: 3, seed: 0.3 + rnd() * 0.4, windows: 9, ends: 9 });
  }
  // the breakwater's armour: boulders tipped along both its sides
  for (const [u0, v0, u1, v1] of [[QUAY.half - 2, F + 6, QUAY.half + 40, F - 170], [QUAY.half + 40, F - 170, QUAY.half - 56, F - 286]]) {
    const L = Math.hypot(u1 - u0, v1 - v0), nx = -(v1 - v0) / L, nv = (u1 - u0) / L;
    for (let d = 2; d < L; d += 4.0 + rnd() * 1.8) for (const e of [-1, 1]) { const k = 4.4 + rnd() * 5, r = 1.2 + 1.9 * rnd() * rnd() + 0.08 * (k - 4), g = 0.75 + rnd() * 0.5, dd = d + (rnd() - 0.5) * 3; T.at(u0 + (u1 - u0) * dd / L + nx * k * e, v0 + (v1 - v0) * dd / L + nv * k * e, 0, Math.cos(d * 7), Math.sin(d * 7)).blob(0, 4.7 - (k - 4) * 0.95, 0, r * 1.2, r * 0.8, r, [0.17 * g, 0.16 * g, 0.148 * g], 7.5, rnd()); }
  }
  for (const [u, v, c] of [[-74, -43, 0.7], [-14, -44, 0.1], [120, -22, -0.8]]) T.at(u, v, y, c, Math.sqrt(1 - c * c)).box(0, 0, 0.25, 1.1, 2.2, 1.1, [0.42, 0.25, 0.03], 1).box(-0.2, 0, 1.1, 2.1, 1.1, 1.0, DARK, 1).box(1.3, 0, 0.1, 2.6, 0.12, 0.9, DARK, 1);      // fork lifts
}

// ---- boats lying in the harbour, in their own frame: x ahead, z to the right
export const HULLS = [[0.035, 0.08, 0.17], [0.27, 0.045, 0.03], [0.04, 0.15, 0.12], [0.42, 0.41, 0.38], [0.05, 0.055, 0.06], [0.30, 0.17, 0.05]];
export function boat(T, L, W, free, sheer, col, seed, deck = [0.24, 0.17, 0.11], far = false) {
  const R = (far ? [[-0.5, 0.78, 0], [0.12, 1, 0.05], [0.5, 0.05, 1]] : [[-0.5, 0.80, 0.10], [-0.2, 1, 0], [0.12, 0.98, 0.10], [0.34, 0.66, 0.42], [0.5, 0.04, 1]]).map(([x, k, r]) => ({ x: x * L, y: free + sheer * r, d: W / 2 * k, b: W / 2 * k * 0.80 }));
  T.solid(0, 0, 0);
  for (let i = 1; i < R.length; i++) {
    const a = R[i - 1], b = R[i], last = i === R.length - 1, bx = last ? b.x * 0.90 : b.x;
    for (const s of [-1, 1]) T.solid(0, 0.4, 0).face([[a.x, -0.7, s * a.b], [bx, -0.7, s * b.b], [b.x, b.y, s * b.d], [a.x, a.y, s * a.d]], col, 0, [[a.x + L / 2, -0.7], [bx + L / 2, -0.7], [b.x + L / 2, b.y], [a.x + L / 2, a.y]], Math.round(free * 10), 10 + seed);
    T.solid(0, -9, 0).face([[a.x, a.y - 0.42, -a.d * 0.95], [b.x, b.y - 0.42, -b.d * 0.95], [b.x, b.y - 0.42, b.d * 0.95], [a.x, a.y - 0.42, a.d * 0.95]], deck, 0, [[0, 0], [2, 0], [2, 2], [0, 2]], 0, 9 + seed);
  }
  const s = R[0]; T.solid(0, 0.4, 0).face([[s.x, -0.7, -s.b], [s.x, -0.7, s.b], [s.x, s.y, s.d], [s.x, s.y, -s.d]], col, 0, [[0, -0.7], [W, -0.7], [W, s.y], [0, s.y]], Math.round(free * 10), 10 + seed);
  return T;
}
export function cabin(T, x, y, l, w, h, seed, far) {               // a wheelhouse with a band of windows round it
  T.box(x, 0, y, y + h, l, w, WHITE, 1, 0, [0.42, 0.43, 0.42], 1); if (!far) T.box(x + 0.02, 0, y + h * 0.52, y + h * 0.84, l + 0.06, w + 0.06, GLASS, 14 + seed, 1, null);
}
function trawler(T, k, seed, far) {
  const L = 15 + 7 * seed, W = L * 0.31, col = HULLS[k % 6]; boat(T, L, W, 1.9, 1.5, col, seed, undefined, far);
  cabin(T, L * (k % 3 ? 0.18 : -0.22), 1.4, L * 0.2, W * 0.62, 3.0, seed, far);
  if (far) return;
  const m = k % 3 ? -0.30 : 0.16; T.box(L * m, 0, 1.4, 8.2, 0.22, 0.22, [0.36, 0.2, 0.05]).box(L * m, 0, 4.4, 4.7, 0.2, W * 0.8, [0.36, 0.2, 0.05]).box(L * (m + 0.13), 0, 6.9, 7.1, L * 0.26, 0.16, STEEL);
  for (const s of [-1, 1]) T.box(L * m, s * W * 0.38, 1.4, 4.6, 0.2, 0.2, [0.36, 0.2, 0.05]);
  T.blob(L * (m + 0.12), 1.7, 0.3, 1.3, 0.55, 1.0, k % 2 ? [0.05, 0.14, 0.10] : [0.30, 0.12, 0.03], 7 + seed, seed).box(L * (m - 0.08), 0, 1.4, 2.2, 1.0, W * 0.5, STEEL);
}
function yacht(T, seed, far) {
  const L = 8.5 + 3 * seed; boat(T, L, L * 0.31, 0.95, 0.35, seed < 0.7 ? [0.62, 0.62, 0.60] : [0.04, 0.07, 0.14], seed, [0.50, 0.48, 0.42], far);
  if (far) return;
  T.box(L * 0.06, 0, 0.6, 1.35, L * 0.34, L * 0.18, [0.58, 0.58, 0.56]).box(L * 0.10, 0, 1.0, L * 1.22, 0.13, 0.13, [0.50, 0.50, 0.50]).box(-L * 0.11, 0, 1.8, 2.1, L * 0.40, 0.24, seed < 0.4 ? [0.05, 0.10, 0.22] : [0.40, 0.38, 0.33], 11 + seed);
}
// a small cargo ship alongside the pier, half unloaded: hatches open and shut, two derricks, her house aft
function cargoShip(T, far) {
  const L = 78, W = 12.4; boat(T, L, W, 3.6, 2.6, [0.045, 0.085, 0.075], 0.63, [0.20, 0.085, 0.065], far);
  T.box(-29, 0, 3.0, 10.4, 11, 9.6, [0.56, 0.55, 0.51], 2.37, 96 + 1000 * 74, [0.23, 0.30, 0.26], 1).box(-28, 0, 10.4, 13.0, 7.5, 11.8, [0.56, 0.55, 0.51], 1).box(-27.9, 0, 11.3, 12.5, 7.6, 11.9, GLASS, 14.4, 1, null).box(-32.5, 0, 10.4, 16, 2.6, 2.6, [0.33, 0.06, 0.04], 1, 0, DARK);
  for (const [x, open] of [[-13, 0], [2, 1], [17, 0]]) { T.box(x, 0, 3.0, 4.5, 12, 8.2, [0.26, 0.10, 0.075], 1, 0, open ? DARK : [0.30, 0.31, 0.29], open ? 1 : 4.5); if (open && !far) T.box(x - 3, 1, 4.4, 5.4, 4, 3, [0.42, 0.33, 0.18], 9.4); }
  if (far) return;
  for (const x of [-5.5, 9.5]) T.box(x, 0, 3, 17, 0.7, 0.7, [0.42, 0.25, 0.06], 1).box(x + 4.5, 0, 14.6, 15.2, 10, 0.4, [0.42, 0.25, 0.06], 1).box(x, 0, 14, 14.6, 0.5, 6, [0.42, 0.25, 0.06], 1);
  T.box(30, 0, 5, 14, 0.4, 0.4, [0.5, 0.5, 0.48], 1).box(33, 0, 5, 6.2, 2.2, 3, DARK, 1);
}
// a container ship of a hundred metres, being unloaded under the two cranes: her house aft, boxes in uneven stacks, two bays already empty
export const BERTH = { u: 182, v: QUAY.front - 10.2, L: 106, W: 17 };
function freighter(T, seed, far) {
  const { L, W } = BERTH, rnd = random(3 + Math.floor(seed * 90)), GREY = [0.56, 0.56, 0.53]; boat(T, L, W, 5.4, 3.0, seed < 0.5 ? [0.035, 0.075, 0.15] : [0.20, 0.045, 0.035], 0.71, [0.16, 0.085, 0.065], far);
  T.box(-40, 0, 4.6, 17.2, 11, 13.6, GREY, 2.37, 110 + 1000 * 126, [0.25, 0.30, 0.27], 1).box(-39, 0, 17.2, 20.0, 7, 17.4, GREY, 1, 0, [0.42, 0.42, 0.40], 1).box(-38.9, 0, 18.2, 19.5, 7.2, 17.5, GLASS, 14.6, 1, null).box(-45.5, 0, 17, 23.5, 3.2, 4.6, seed < 0.5 ? [0.42, 0.20, 0.03] : [0.05, 0.09, 0.16], 1, 0, DARK).box(-39, 0, 20, 27.5, 0.45, 0.45, GREY, 1, 0, null);
  for (let bay = 0; bay < 5; bay++) {
    const x = -24 + bay * 13.3; T.box(x, 0, 4.4, 6.3, 12.4, 14.2, [0.19, 0.095, 0.07], 1, 0, bay === 2 ? DARK : [0.23, 0.12, 0.09], 1);
    if (bay !== 2) for (let z = 0; z < 5; z++) { const high = bay === 3 ? (z > 2 ? 1 : 0) : 1 + Math.floor(rnd() * 2.7); if (far && z % 2) continue; for (let k = far ? high - 1 : 0; k < high; k++) T.box(x, (z - 2) * 2.62, 6.3 + (far ? 0 : k * 2.6), 8.9 + k * 2.6, 12.2, far ? 5.0 : 2.44, clampAdd(CARGO[Math.floor(rnd() * 6)], 0.75 + rnd() * 0.5), 15.02 + rnd() * 0.9); }
  }
  if (!far) T.box(46, 0, 7, 15.5, 0.5, 0.5, GREY, 1, 0, null).box(44, 0, 7, 8.6, 3, 5, DARK, 1);
}
export function moored(t, wet) {                            // where each lies: { u, v, c, s, kind, seed }
  const rnd = random(t.seed * 271 + 5), F = QUAY.front, out = [], put = (u, v, a, kind) => { if (wet(u, v)) out.push({ u, v, c: Math.cos(a), s: Math.sin(a), kind, seed: 0.02 + rnd() * 0.96 }); };
  for (const { u: p, half, end } of PIERS) for (const side of [-1, 1]) {
    let v = p === 40 && side > 0 ? F - 112 : QUAY.inner - 16 - rnd() * 8;      // (the cargo ship lies along the rest of that side)
    while (v > end + 7) { if (rnd() < 0.68) { const a = Math.PI / 2 * (rnd() < 0.6 ? -1 : 1) + (rnd() - 0.5) * 0.05; put(p + side * (half + 3.6), v, a, 0); if (rnd() < 0.34) put(p + side * (half + 10.4), v + rnd() * 3, a + (rnd() - 0.5) * 0.06, 0); v -= 24 + rnd() * 5; } else { const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { put(p + side * (half + 2.4 + rnd() * 2), v, rnd() * 6.28, 2); v -= 5 + rnd() * 2; } v -= 4; } }
  }
  for (let u = -262; u < 262; u += frontAt(u) === F ? 12 + rnd() * 30 : 8.5 + rnd() * 5) if (Math.abs(u - BERTH.u) > BERTH.L / 2 + 8 && Math.abs(u + 150) > 18 && Math.abs(u - 40) > 18 && Math.abs(u - QUAY.basin[0]) > 7 && Math.abs(u - QUAY.basin[1]) > 7) put(u, frontAt(u) - 2.6 - rnd() * 0.8, (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.12, rnd() < 0.62 ? 1 : 2);
  for (const u of [QUAY.basin[0] + 2.8, QUAY.basin[1] - 2.8]) for (let v = QUAY.inner - 9; v > F + 4; v -= 11 + rnd() * 4) put(u, v, Math.PI / 2 + (rnd() - 0.5) * 0.1, rnd() < 0.7 ? 1 : 2);      // (and along the two sides of the basin)
  out.push({ u: 40 + 6.5 + 6.9, v: F - 62, c: 0, s: -1, kind: 4, seed: 0.5 });
  out.push({ u: BERTH.u, v: BERTH.v, c: 1, s: 0, kind: 5, seed: t.mirror ? 0.8 : 0.3 });
  const wind = 0.6 + rnd() * 5; for (let k = 0; k < 16; k++) put(88 + (k % 4) * 43 + rnd() * 20, F - 46 - Math.floor(k / 4) * 36 - rnd() * 16, wind + (rnd() - 0.5) * 0.5, k % 5 === 1 ? 1 : k % 5 === 3 ? 2 : 3);      // on their moorings, all looking into the wind and no two quite alike
  return out;
}
function boatThere(T, q, k, far) {
  T.at(q.u, q.v, 0, q.c, q.s);
  if (q.kind === 5) freighter(T, q.seed, far); else if (q.kind === 4) cargoShip(T, far); else if (q.kind === 0) trawler(T, k, q.seed, far); else if (q.kind === 3) yacht(T, q.seed, far);
  else if (q.kind === 1) { const L = 7 + 3 * q.seed; boat(T, L, L * 0.34, 1.05, 0.7, HULLS[(k * 5) % 6], q.seed, undefined, far); cabin(T, L * 0.12, 0.7, L * 0.24, L * 0.22, 1.75, q.seed, far); if (!far) T.box(-L * 0.25, 0.3, 0.6, 1.15, 1.1, 0.8, CRATE[k % 5], 15.4).box(L * 0.1, 0, 2.4, 4.6, 0.07, 0.07, STEEL); }
  else if (!far) boat(T, 4.3, 1.55, 0.42, 0.22, HULLS[(k * 7) % 6], q.seed, [0.30, 0.22, 0.14], true).box(0.2, 0, 0.05, 0.32, 0.25, 1.35, TIMBER);
}

// ---- everything, as a list of pieces of work. `quay` (town.js) builds the piers, cranes and tanks with the plain builder
export function townJobs(B, T, t, ground, quay, far = false) {
  const jobs = [], f = frameOf(t), y = t.height + 0.4, wet = (u, v) => ground(u, v) <= 0;
  jobs.push(() => { quay(B, t, far); T.pad(); }, () => { waterfront(T, t, y, far); }, () => stacks(T, t, y, far));
  if (!far) jobs.push(() => { clutter(T, t, y, ground); atWork(T, t, y); });
  for (let k = 0; k < t.plan.houses.length; k += far ? 60 : 14) jobs.push(() => { for (const h of t.plan.houses.slice(k, k + (far ? 60 : 14))) if (!far || h.far !== 0) oneHouse(T, far && h.far ? { ...h, ...h.far } : h, far); });
  jobs.push(() => { for (const q of t.plan.big) bigOne(T, q, far); });
  jobs.push(() => church(T, t.plan, ground(t.plan.church.u, t.plan.church.v), far));
  jobs.push(() => { t.moored ??= moored(t, wet); if (far) t.moored.forEach((q, k) => boatThere(T, q, k, true)); });
  if (far) jobs.push(() => { for (const q of t.plan.trees) if (q[2] > 5.5) tree(T, q, ground(q[0], q[1])); });
  if (!far) {
    for (let k = 0; k < 80; k += 10) jobs.push(() => t.moored.slice(k, k + 10).forEach((q, i) => boatThere(T, q, k + i, false)));
    for (let k = 0; k < t.plan.walls.length; k += 90) jobs.push(() => { for (const q of t.plan.walls.slice(k, k + 90)) yardWall(T, q, ground); });
    for (let k = 0; k < t.plan.cars.length; k += 40) jobs.push(() => { for (const q of t.plan.cars.slice(k, k + 40)) car(T, q, ground(q.u, q.v) + 0.03); });
    jobs.push(() => { for (const q of t.plan.sheds) T.at(q.u, q.v, ground(q.u, q.v), q.c, q.s).box(0, 0, -0.5, q.h, q.w, q.d, clampAdd(TIMBER, 0.7 + q.seed), 9 + q.seed, 0, null).solid(0, -9, 0).face([[-q.w / 2 - 0.1, q.h + 0.4, -q.d / 2 - 0.1], [q.w / 2 + 0.1, q.h + 0.4, -q.d / 2 - 0.1], [q.w / 2 + 0.1, q.h - 0.02, q.d / 2 + 0.1], [-q.w / 2 - 0.1, q.h - 0.02, q.d / 2 + 0.1]], q.tone, 0, [[0, 0], [q.w, 0], [q.w, q.d], [0, q.d]], 3, 4 + q.seed); });
    jobs.push(() => { const rnd = random(t.seed * 53); for (const q of t.plan.lines) {      // washing: sheets, shirts, a towel, on a line between two posts
      const [u0, v0] = q.a, [u1, v1] = q.b, L = Math.hypot(u1 - u0, v1 - v0), g = ground((u0 + u1) / 2, (v0 + v1) / 2); T.at((u0 + u1) / 2, (v0 + v1) / 2, g, (u1 - u0) / L, (v1 - v0) / L);
      for (let x = -L / 2 + 0.4; x < L / 2 - 0.6;) { const w = rnd() < 0.3 ? 1.5 : 0.4 + rnd() * 0.4, h = w > 1 ? 1.2 : 0.6 + rnd() * 0.4, lean = 0.10 + 0.3 * rnd(), c = rnd() < 0.55 ? [0.66, 0.66, 0.65] : [[0.06, 0.12, 0.28], [0.36, 0.06, 0.06], [0.40, 0.34, 0.10], [0.10, 0.10, 0.11], [0.36, 0.42, 0.48]][Math.floor(rnd() * 5)]; if (x + w < L / 2) T.solid(x, 1, -5).face([[x, 1.85, 0], [x + w, 1.85, 0], [x + w, 1.85 - h, lean], [x, 1.85 - h, lean]], c, 0, [[0, 0], [w, 0], [w, h], [0, h]], 0, 11.5); x += w + 0.12 + rnd() * 0.3; } } });
    for (let k = 0; k < t.plan.trees.length; k += 70) jobs.push(() => { for (const q of t.plan.trees.slice(k, k + 70)) tree(T, q, ground(q[0], q[1])); });
    jobs.push(() => { for (const [u, v, h] of lampsAt(t)) T.at(u, v, Math.max(ground(u, v), v < 22 ? y : 3)).box(0, 0, -0.4, h, 0.13, 0.13, STEEL, 1, 0, null).solid(0, 0, 0).face([[-0.14, h, -0.1], [0.14, h, -0.1], [0.14, h + 0.1, 0.8], [-0.14, h + 0.1, 0.8]], STEEL, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, 1); });
  }
  jobs.push(() => {                                         // the hamlet, and its jetty with the boats
    for (const h of t.plan.hamlet) { oneHouse(T, h, false); T.at(h.u, h.v, h.g, h.c, h.s); shadowOf(T, h, h.w, h.d, h.eaves + h.d / 4 * h.pitch, ground); }
    if (!t.hamlet) return;
    const [x0, z0, x1, z1] = t.hamlet.jetty, uv = (x, z) => [(x - t.x) * f.ax + (z - t.z) * f.az, (z - t.z) * f.ax - (x - t.x) * f.az], a = uv(x0, z0), b = uv(x1, z1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / L, s = (b[1] - a[1]) / L, PLANK = [0.21, 0.175, 0.13];
    const put = (d, off, y = 0, turn = 0) => { const ct = Math.cos(turn), st = Math.sin(turn); return T.at(a[0] + c * d - s * off, a[1] + s * d + c * off, y, c * ct - s * st, s * ct + c * st); };
    put(L / 2, 0).box(0, 0, 1.9, 2.25, L, 3.0, PLANK, 9.2); put(L - 3, 0).box(0, 0, 1.9, 2.25, 6, 9, PLANK, 9.5);
    for (let d = 6; d <= L; d += far ? 14 : 7) for (const e of [-1.3, 1.3]) put(d, e).box(0, 0, -0.7, d > L - 8 ? 3.1 : 2.2, 0.3, 0.3, TIMBER, 1, 0, null);
    for (const [d, off, turn, seed, k] of [[L - 12, 3.4, 0.05, 0.3, 1], [L - 25, -3.3, 3.1, 0.7, 2], [L + 14, 16, 1.1, 0.5, 5], [L + 4, -24, 1.4, 0.15, 3], [L - 17, 21, 0.9, 0.85, 0]]) { put(d, off, 0, turn); const l = 6.5 + 3 * seed; boat(T, l, l * 0.34, 1.0, 0.7, HULLS[k], seed, undefined, far); if (seed > 0.25) cabin(T, l * 0.12, 0.7, l * 0.24, l * 0.22, 1.7, seed, far); }
    for (const [d, off, k] of [[-13, -8, 0], [-14, -16, 1], [-12, 9, 2]]) { const u = a[0] + c * d - s * off, v = a[1] + s * d + c * off, g = ground(u, v); if (g > 1) T.at(u, v, g + 0.3, c, s).hall({ w: 7.5, d: 5.4, eaves: 2.6, rise: 2.2, wall: [[0.27, 0.075, 0.045], [0.12, 0.10, 0.085], [0.40, 0.25, 0.07]][k], kind: 3, tone: [0.22, 0.15, 0.12], roof: 3, seed: 0.2 + 0.3 * k, windows: 9, ends: 9 }); }
  });
  if (!far) jobs.push(() => {                               // the cart tracks from the farms down to the nearest street
    const rnd = random(t.seed * 311), ends = streetsOf(t).flatMap(s => (s.rank > 3 ? s.pts : []));
    for (const q of t.plan.farms) { let best = null; for (const p of ends) { const d = Math.hypot(p[0] - q.u, p[1] - q.v); if (!best || d < best.d) best = { d, p }; } if (best.d < 460) track(T, wander([q.u, q.v], best.p, 11, 0.34, rnd), 1.7, ground, undefined, q.seed); }
  });
  jobs.push(() => { for (const q of t.plan.farms) {
    // each building on its own ground: where that falls away too steeply there is none
    const G = (x, z) => ground(q.u + x * q.c - z * q.s, q.v + x * q.s + z * q.c), stand = (x, z, w, d) => { const g = [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => G(x + a, z + b)), lo = Math.min(...g); return Math.max(...g) - lo < 5.5 && lo > 3 ? { u: q.u + x * q.c - z * q.s, v: q.v + x * q.s + z * q.c, c: q.c, s: q.s, g: Math.max(...g) - 0.35 * (Math.max(...g) - lo) } : null; };
    const put = (x, z, o, high) => { const p = stand(x, z, o.w, o.d); if (!p) return null; T.at(p.u, p.v, p.g, p.c, p.s).hall({ low: -5, seed: q.seed, ...o }); shadowOf(T, p, o.w, o.d, high, ground); return p; }, red = q.seed < 0.5;
    const home = put(0, 0, { w: 13.5, d: 7.4, eaves: 5.2, rise: 3.6, wall: q.stone ? [0.30, 0.285, 0.26] : q.wall, kind: q.stone ? 1 : 0, tone: q.seed < 0.6 ? SLATE : [0.30, 0.13, 0.08], roof: q.seed < 0.6 ? 0 : 1, front: 20 }, 7);
    if (home) T.at(home.u, home.v, home.g, home.c, home.s).box(5.9, 0, 7.6, 9.8, 0.62, 1.1, [0.27, 0.25, 0.23], 12.4, 1).box(-5.9, 0, 7.6, 9.8, 0.62, 1.1, [0.27, 0.25, 0.23], 12.4, 1);
    put(20, 7, { w: 9, d: 19, eaves: 4.4, rise: 3.4, wall: red ? [0.24, 0.07, 0.045] : [0.29, 0.275, 0.25], kind: red ? 3 : 1, tone: [0.20, 0.15, 0.13], roof: 3, gable: true, windows: red ? 9 : 3, ends: red ? 9 : 3 }, 6);
    put(-1, 18, { w: 13, d: 5, eaves: 2.8, rise: 1.6, wall: [0.29, 0.275, 0.25], kind: 1, tone: [0.24, 0.26, 0.26], roof: 3, windows: 3 }, 3.6);
    if (far) continue;
    T.at(q.u, q.v, q.g, q.c, q.s);
    const wall = (a, b, c, d) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 12)); for (let k = 0; k < n; k++) one(a + (c - a) * k / n, b + (d - b) * k / n, a + (c - a) * (k + 1) / n, b + (d - b) * (k + 1) / n); };
    const one = (a, b, c, d) => { const k = 0.2, g0 = G(a, b) - q.g, g1 = G(c, d) - q.g, L = Math.hypot(c - a, d - b), nx = -(d - b) / L * k, nz = (c - a) / L * k; T.solid((a + c) / 2, 0, (b + d) / 2); for (const e of [-1, 1]) T.face([[a + nx * e, g0 - 1, b + nz * e], [c + nx * e, g1 - 1, d + nz * e], [c + nx * e, g1 + 1.2, d + nz * e], [a + nx * e, g0 + 1.2, b + nz * e]], [0.27, 0.255, 0.23], 0, [[0, -1], [L, -1], [L, 1.2], [0, 1.2]], 1, 12.4); T.solid(0, -20, 0).face([[a + nx, g0 + 1.2, b + nz], [c + nx, g1 + 1.2, d + nz], [c - nx, g1 + 1.2, d - nz], [a - nx, g0 + 1.2, b - nz]], [0.31, 0.295, 0.27], 0, [[0, 0], [L, 0], [L, 0.4], [0, 0.4]], 1, 12.4); };
    wall(-14, -10, 6, -11); wall(12, -11, 32, -9); wall(32, -9, 34, 26); wall(34, 26, -13, 29); wall(-13, 29, -14, -10);
    for (const [x, z, h] of [[-12, 4, 8], [-11, 11, 7], [-12, 18, 9], [28, 24, 6]]) tree(T, [q.u + x * q.c - z * q.s, q.v + x * q.s + z * q.c, h, (q.seed + x * 0.17 + 9) % 1], G(x, z));
  } T.pad(); });
  return jobs;
}
// what throws a shadow on the ground of the map (town-plan.js, shadowJobs)
export function townCasts(t) {
  const out = [], P = t.plan;
  for (const h of P.houses) { const D = h.gable ? h.w : h.d, r = D / 2 * h.pitch; out.push([h.u, h.v, h.w / 2, h.d / 2, h.eaves + r * 0.25, 0, h.c, h.s], h.gable ? [h.u, h.v, h.w / 5, h.d / 2, h.eaves + r * 0.85, 0, h.c, h.s] : [h.u, h.v, h.w / 2, h.d / 5, h.eaves + r * 0.85, 0, h.c, h.s]); }
  for (const q of P.big) out.push([q.u, q.v, q.w / 2, q.d / 2, { hall: 12, school: 9.5, flats: 12.4, works: 6.6, chapel: 9 }[q.what], 0, q.c, q.s]);
  for (const [u, v, a, b, h] of [...(t.front ?? []), ...(t.boxes ?? [])]) out.push([u, v, a, b, h, 0, 1, 0]);
  for (const [u, v, tall, seed] of P.trees) { const r = tall * (0.36 + 0.14 * seed) * 0.8; out.push([u, v, r, r, tall * 0.9, tall * 0.25, 0.8, 0.6]); }
  for (const q of P.walls) { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); out.push([(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, L / 2, 0.35, q.h, 0, (q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L, 1]); }
  for (const q of P.stalls) out.push([q.u, q.v, 1.7, 1.35, 2.4, 1.6, 1, 0, 1]);
  for (let k = 0; k < 5; k++) out.push([...TRAILER(k), 1.25, 5.7, 3.7, 0, 1, 0]);
  for (const q of P.cars) out.push([q.u, q.v, 2.0, 0.85, 1.1, 0, q.c, q.s, 1]);
  const c = P.church; out.push([c.u + 4, c.v, 12, 4.8, 9, 0, 1, 0], [c.u + 4, c.v, 12, 2, 13, 0, 1, 0], [c.u - 11, c.v, 3.1, 3.1, 18, 0, 1, 0], [c.u - 11, c.v, 2.2, 2.2, 25, 18, 1, 0]);
  for (const [u, v] of P.tanks) out.push([u, v, 10.5, 10.5, 12, 0, 1, 0]);
  for (const u of t.cranes) { for (const a of [-7, 7]) for (const b of [-8, 8]) out.push([u + a, QUAY.front + 16 + b, 0.8, 0.8, 24, 0, 1, 0]); out.push([u, QUAY.front + 2, 3.5, 28, 26, 24, 1, 0]); }
  out.push([STACK.u + 6, STACK.v, 2, 2, STACK.high, 0, 1, 0]);
  return out;
}
export { planSteps, MAP };
