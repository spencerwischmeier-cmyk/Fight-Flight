// What the Cinnabar's things are put together from: the towns' own shapes (town-near.js: every face with its metres and its kind, painted by the town's paint) set down in metres from the country's
// middle, and what a town has not: struts, pipes, tanks, lattice towers, mud houses, palms. `kit` is the land's (kit.js); each place fills one shapes() and hangs it up as one mesh.
import { townShapes, shadowOf, track, wire } from '../town-near.js';
export const RUST = [0.27, 0.12, 0.062], STEEL = [0.30, 0.30, 0.285], WHITE = [0.82, 0.80, 0.73], DUSTY = [0.50, 0.42, 0.32], DARK = [0.045, 0.042, 0.04], YELLOW = [0.43, 0.27, 0.06], RED = [0.36, 0.05, 0.03], CONCRETE = [0.42, 0.37, 0.30], OIL = [0.012, 0.011, 0.010];
export const dice = s => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
export const STEELY = 19.3, PLAIN = 1, PANEL = 15.4, MUD = 12.4;

export function shapes(kit) {
  const b = kit.builder(), T = townShapes(b, { x: kit.X(0), z: kit.Z(0), inland: Math.PI / 2 }), h = kit.heightAt;
  // (a box with windows has none in its roof)
  const box1 = T.box; T.box = (x, z, y0, y1, sx, sz, col, w = 1, c = 0, top = col, topW) => box1(x, z, y0, y1, sx, sz, col, w, c, top, topW ?? (w >= 2 && w < 3 ? 12 + (w % 1) : w));
  // set down at (x, z) on the ground, turned by `a`; `up` metres over it, or y itself
  T.put = (x, z, a = 0, up = 0, y = h(x, z)) => T.at(x, z, y + up, Math.cos(a), Math.sin(a));
  // a strut between two points, r thick: two ribbons crossed when it is thin, else a tube of n sides
  T.bar = (p, q, r, col = STEEL, w = PLAIN, c = 0) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1; let ux = -dz, uz = dx, uy = 0; const m = Math.hypot(ux, uz); if (m < l * 0.05) { ux = 1; uz = 0; } else { ux /= m; uz /= m; }
    const vx = (dy * uz - dz * uy) / l, vy = (dz * ux - dx * uz) / l, vz = (dx * uy - dy * ux) / l;
    for (const [ax, ay, az] of [[ux, uy, uz], [vx, vy, vz]]) { T.solid(p[0] - vx * 9 - ux * 9, p[1] - vy * 9 - 9, p[2] - vz * 9 - uz * 9); T.face([[p[0] - ax * r, p[1] - ay * r, p[2] - az * r], [p[0] + ax * r, p[1] + ay * r, p[2] + az * r], [q[0] + ax * r, q[1] + ay * r, q[2] + az * r], [q[0] - ax * r, q[1] - ay * r, q[2] - az * r]], col, 0, [[0, 0], [0, 2 * r], [l, 2 * r], [l, 0]], c, w); }
    return T;
  };
  T.tube = (pts, r, col = STEEL, n = 6, w = STEELY) => {      // a pipe through several points, shaded round
    T.pad(); const o = b.pos.length / 3; let long = 0;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; let dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux = -dz, uz = dx; const m = Math.hypot(ux, uz); if (m < 0.05) { ux = 1; uz = 0; } else { ux /= m; uz /= m; } const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux; if (i) long += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      for (let k = 0; k <= n; k++) { const t = k / n * 6.28319, cs = Math.cos(t), sn = Math.sin(t), nx = ux * cs + vx * sn, ny = vy * sn, nz = uz * cs + vz * sn; b.point([p[0] + nx * r, p[1] + ny * r, p[2] + nz * r], [nx, ny, nz]); b.tint.push(col[0], col[1], col[2], 0); T.own.push(long, k / n * 6.28 * r, 0, w); } });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const p = o + i * (n + 1) + k, q = p + n + 1; b.idx.push(p, q, p + 1, p + 1, q, q + 1); }
    return T;
  };
  // a standing tank: shell, a low cone of a roof with its rail, a stair wound round it, a stain under the hatch
  T.tank = (x, z, r, high, col = WHITE, n = 24) => {
    T.lathe(x, z, [[-1, r], [high, r]], n, col, col[0] > 0.6 ? 19.02 : STEELY).lathe(x, z, [[high, r + 0.12], [high + 0.35, r + 0.12]], n, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8], STEELY).lathe(x, z, [[high + 0.3, r], [high + r * 0.10, 0.01]], n, [col[0] * 0.92, col[1] * 0.92, col[2] * 0.92], STEELY);
    for (let k = 0; k < 7; k++) { const a = 0.6 + k * 0.20, c = a + 0.20, q = r + 0.5; T.bar([x + Math.cos(a) * q, high * k / 7, z + Math.sin(a) * q], [x + Math.cos(c) * q, high * (k + 1) / 7, z + Math.sin(c) * q], 0.34, [0.24, 0.23, 0.21]); }
    return T;
  };
  // a lattice tower, square, tapering: feet a metres apart, head b, `high` tall; every side is lattice painted on a plate, with four true legs
  T.lattice = (x, z, y0, y1, a, c, col = STEEL, legs = 0.22, steps = 3) => {
    const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (k, t) => { const w = (a + (c - a) * t) / 2, s = S[k & 3]; return [x + s[0] * w, y0 + (y1 - y0) * t, z + s[1] * w]; };
    for (let i = 0; i < steps; i++) { const t0 = i / steps, t1 = (i + 1) / steps, w = a + (c - a) * (t0 + t1) / 2, l = (y1 - y0) / steps;
      for (let k = 0; k < 4; k++) { T.solid(x, (y0 + y1) / 2, z).face([at(k, t0), at(k + 1, t0), at(k + 1, t1), at(k, t1)], col, 0, [[i * l, 0], [i * l, w], [(i + 1) * l, w], [(i + 1) * l, 0]], Math.round(w * 10), STEELY); } }
    if (legs) for (let k = 0; k < 4; k++) T.bar(at(k, 0), at(k, 1), legs, col); return T;
  };
  T.shadow = (x, z, a, w, d, high) => { const c = Math.cos(a), s = Math.sin(a); shadowOf(T, { u: x, v: z, c, s, g: h(x, z) }, w, d, high, h); return T; };
  // a way driven by lorries: two ruts, each as wide as a wheel has made it (the town's paint lets grass grow down the middle of anything broader)
  T.road = (pts, half, col = [0.40, 0.245, 0.135], seed = 0.5) => { if (half < 1.3) { track(T, pts, half, h, col, seed); return T; } for (const s of [-1, 1]) track(T, pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - (c[1] - a[1]) / l * s * 1.25, p[1] + (c[0] - a[0]) / l * s * 1.25]; }), 1.1, h, col, seed + s * 0.2); return T; };
  T.wire = (a, c) => { wire(T, a, c); return T; };
  // a house of mud: walls that lean in a little, a flat roof behind a parapet, the ends of its beams, a door and small windows (kind 2 paints them, and lights them at night)
  T.mud = (x, z, a, w, d, high, col, seed, { up = 0, shade = true } = {}) => {
    T.put(x, z, a, up); const e = 0.12 * high / 3.2, W = w / 2, D = d / 2, P = (s, y, t) => [s * (W - (y > 0 ? e : 0)), y, t * (D - (y > 0 ? e : 0))], c = L => Math.round(L * 10) + 1000 * Math.round((high - 0.7) * 10); T.solid(0, high / 2, 0);
    for (const t of [-1, 1]) T.face([P(-1, -1.5, t), P(1, -1.5, t), P(1, high, t), P(-1, high, t)], col, t < 0 ? 20 : 0, [[0, -1.5], [w, -1.5], [w, high], [0, high]], c(w), (t < 0 ? 2 : 3) + seed);
    for (const s of [-1, 1]) T.face([P(s, -1.5, -1), P(s, -1.5, 1), P(s, high, 1), P(s, high, -1)], col, 0, [[0, -1.5], [d, -1.5], [d, high], [0, high]], c(d), (seed > 0.6 ? 2 : 3) + seed);
    const R = high - 0.55, k = 0.32, top = [col[0] * 1.08, col[1] * 1.08, col[2] * 1.06]; T.solid(0, 0, 0).face([[-W + k, R, -D + k], [W - k, R, -D + k], [W - k, R, D - k], [-W + k, R, D - k]], [col[0] * 0.86, col[1] * 0.86, col[2] * 0.86], 0, [[0, 0], [w, 0], [w, d], [0, d]], 0, 12 + seed);
    for (const [p, q, r, s] of [[-W, -D, W, -D], [W, -D, W, D], [W, D, -W, D], [-W, D, -W, -D]]) { const nx = (s - q), nz = -(r - p), l = Math.hypot(nx, nz), ix = -nx / l * k, iz = -nz / l * k, f = 1 - e / W; T.solid(0, 0, 0).face([[p * f, high, q * f], [r * f, high, s * f], [r * f + ix, high, s * f + iz], [p * f + ix, high, q * f + iz]], top, 0, [[0, 0], [l, 0], [l, k], [0, k]], 0, 12 + seed).solid(p + nx, 0, q + nz).face([[p * f + ix, high, q * f + iz], [r * f + ix, high, s * f + iz], [r * f + ix, R, s * f + iz], [p * f + ix, R, q * f + iz]], col, 0, [[0, 0], [l, 0], [l, 0.5], [0, 0.5]], 0, 12 + seed); }
    if (shade) T.shadow(x, z, a, w, d, high); return T;
  };
  T.palm = (x, z, tall, seed) => {
    const r = dice(1 + seed * 99991 | 0), a = r() * 6.28, lean = tall * (0.05 + 0.16 * r()), bend = t => [Math.cos(a) * lean * t * t, tall * t, Math.sin(a) * lean * t * t]; T.put(x, z, 0, -0.2).tube([bend(0), bend(0.5), bend(1)], 0.24, [0.17, 0.125, 0.085], 4, PLAIN); const c = bend(1), G = [0.060 + 0.03 * r(), 0.088 + 0.02 * r(), 0.030];
    for (let k = 0; k < 19; k++) { const t = k / 19 * 6.283 * 3.0 + r() * 0.5, l = 2.7 + 1.5 * r(), up = 1.7 - 2.1 * k / 19, dx = Math.cos(t), dz = Math.sin(t), wx = -dz * 0.30, wz = dx * 0.30, m = [c[0] + dx * l * 0.5, c[1] + up, c[2] + dz * l * 0.5], e = [c[0] + dx * l, c[1] + up - 1.9 - 0.6 * r(), c[2] + dz * l], f = k & 1 ? 1.25 : 0.8, C = [G[0] * f, G[1] * f, G[2] * f];
      T.solid(c[0], c[1] - 9, c[2]).face([[c[0], c[1], c[2]], [m[0] + wx, m[1] - 0.2, m[2] + wz], [e[0], e[1], e[2]], [m[0], m[1] + 0.12, m[2]]], C, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN).face([[c[0], c[1], c[2]], [m[0] - wx, m[1] - 0.2, m[2] - wz], [e[0], e[1], e[2]], [m[0], m[1] + 0.12, m[2]]], [C[0] * 0.8, C[1] * 0.8, C[2] * 0.8], 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, PLAIN); }
    return T;
  };
  T.done = (name, see = 9000, material) => { if (Array.isArray(b.pos)) T.pad(); b.own = T.own; const m = kit.mesh(b, { name, see, material }); b.pos = b.nor = b.tint = b.idx = T.own = null; return m; };
  // (the same with a breath between its lists: a list of a hundred thousand numbers takes a millisecond or two to pack, and there are five of them)
  T.doneSoft = function* (name, see, material) { T.pad(); b.own = T.own; b.pos = new Float32Array(b.pos); yield; b.nor = new Float32Array(b.nor); yield; b.tint = new Float32Array(b.tint); yield; b.own = T.own = new Float32Array(b.own); yield; return T.done(name, see, material); };
  T.count = () => b.idx.length / 3;
  return T;
}
