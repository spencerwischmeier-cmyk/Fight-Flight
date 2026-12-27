// What lies below the panel, from the seat (the JETS bot, round 25). While somebody sat there his legs hid it; since Spencer asked for an empty seat, looking down
// showed a black hole. Now it is what a photograph of an empty cockpit shows: a quilted cushion with its lap straps laid across, the striped loop between the knees,
// two heel plates rubbed bright, a pipe and a loom along each console's foot, and the two pedals at the end of their tunnels.
// One shape for all twenty, cut to each one's width (`gap`: half the way between the consoles) and dressed by its age. Relative to the eye, like all of cockpits.js.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const CUSHION = { early: [0.16, 0.088, 0.05], older: [0.098, 0.102, 0.066], rugged: [0.105, 0.096, 0.07], small: [0.072, 0.078, 0.086], glass: [0.068, 0.071, 0.079] };      // (brighter than cloth is: so far down little light is left)
const WEB = { early: [0.30, 0.265, 0.185], older: [0.25, 0.235, 0.165], rugged: [0.25, 0.23, 0.16], small: [0.215, 0.218, 0.208], glass: [0.195, 0.205, 0.208] };

// how high the cushion lies: two hollows for the thighs, a ridge between them, bolsters outside, pinched where it is sewn, its front rolled down
const SEAMS = [0.14, 0.84], FRONT = -0.262;
const soft = (x, z, wide) => { const u = Math.abs(x) / wide; return -0.732 - 0.014 * Math.exp(-(((u - 0.5) / 0.26) ** 2)) + 0.020 * smooth(0.70, 0.95, u) - 0.055 * smooth(-0.20, FRONT, z) ** 2; };

export function footwell(t, { KIND, C, wall, floor, pz, gap, age }) {
  const cloth = CUSHION[age] ?? CUSHION.glass, web = WEB[age] ?? WEB.glass, wide = Math.min(0.19, gap - 0.004), bare = [0.40, 0.402, 0.40];
  // ---- the cushion
  t.k = KIND.cloth;
  const us = [-1, -0.93, -0.84, -0.66, -0.4, -0.14, 0, 0.14, 0.4, 0.66, 0.84, 0.93, 1], zs = [0.20, 0.115, 0.095, 0.075, -0.015, -0.085, -0.105, -0.125, -0.19, -0.235, FRONT, FRONT - 0.008];
  const sewn = (u, z) => SEAMS.some(q => Math.abs(Math.abs(u) - q) < 0.01) || z === 0.095 || z === -0.105;
  t.grid(zs.map((z, r) => us.map(u => [u * wide, r === zs.length - 1 ? -0.83 : soft(u * wide, z, wide) - (sewn(u, z) ? 0.007 : 0) - (Math.abs(u) === 1 ? 0.03 : 0), z])), (r, c) => mul(cloth, (sewn(us[c], zs[r]) ? 0.42 : 1.15) * (r > 9 ? 0.6 : 1)));
  // ---- the lap straps, laid loosely over it and not fastened: webbing, a buckle on one, its tongue on the other
  const strap = (path, w, col) => { for (let i = 0; i < path.length - 1; i++) { const [a, b] = [path[i], path[i + 1]], d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [-(b[2] - a[2]) / d * w, (b[0] - a[0]) / d * w], S = b[0] < a[0] ? -1 : 1;
    const q = (p, k) => [p[0] + n[0] * k, p[1], p[2] + n[1] * k]; t.quad(q(a, S), q(b, S), q(b, -S), q(a, -S), mul(col, 0.8), col); t.quad(q(a, S * 0.9), [q(a, S * 0.9)[0], a[1] - 0.004, q(a, S * 0.9)[2]], [q(b, S * 0.9)[0], b[1] - 0.004, q(b, S * 0.9)[2]], q(b, S * 0.9), mul(col, 0.3)); } };
  const on = (x, z, up = 0.007) => [x, soft(x, z, wide) + up, z];
  for (const s of [1, -1]) {
    t.k = KIND.cloth; const end = s > 0 ? [0.034, -0.055] : [-0.05, 0.012], P = [[s * wide, soft(wide, 0.12, wide) + 0.012, 0.135], on(s * wide * 0.72, 0.10, 0.009), on(s * wide * 0.42, s > 0 ? 0.03 : 0.07), on(...end)]; strap(P, 0.021, web);
    t.k = KIND.metal; const e = on(...end, 0.008);
    if (s > 0) { t.box(e[0] - 0.030, e[0] + 0.004, e[1] - 0.006, e[1] + 0.008, e[2] - 0.027, e[2] + 0.019, mul(bare, 1.1), mul(bare, 0.3)); t.box(e[0] - 0.022, e[0] - 0.006, e[1] + 0.008, e[1] + 0.012, e[2] - 0.014, e[2] + 0.007, mul(C.red, age === 'early' ? 0.6 : 1), mul(C.red, 0.3)); }
    else { t.box(e[0] - 0.002, e[0] + 0.022, e[1] - 0.003, e[1] + 0.003, e[2] - 0.018, e[2] + 0.018, bare, mul(bare, 0.3)); t.box(e[0] + 0.022, e[0] + 0.040, e[1] - 0.002, e[1] + 0.002, e[2] - 0.010, e[2] + 0.010, mul(bare, 1.2), mul(bare, 0.3)); }
  }
  // ---- between the knees: the striped loop that fires the seat (the early jet's pilot climbs out)
  if (age !== 'early') {
    t.k = KIND.metal; t.box(-0.055, 0.055, -0.815, -0.782, FRONT - 0.034, FRONT + 0.004, mul(bare, 0.55), mul(bare, 0.2));
    const L = Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (i / 11), k = Math.sin(a); return [-Math.cos(a) * (0.038 - 0.006 * k), -0.792 + 0.088 * Math.pow(k, 0.55), FRONT - 0.017 - 0.018 * k]; });
    t.k = KIND.rubber; for (let i = 0; i < 11; i++) t.tube([L[i], L[i + 1]], 0.0068, 6, i % 2 ? [0.02, 0.02, 0.02] : mul(C.yellow, 1.7), [0, 0, 1]);
  }
  // ---- the floor: a heel plate for each foot, ribbed, rubbed bright where the heels rest, and a covered tunnel between them
  const y = floor + 0.006, z0 = -0.225, z1 = -pz + 0.09, x0 = 0.042, x1 = gap - 0.012;
  t.k = KIND.paint; t.box(-0.034, 0.034, floor, floor + 0.022, -pz + 0.2, z0 - 0.02, mul(wall, 1.5), mul(wall, 0.6)); t.k = KIND.metal; for (const z of [z0 - 0.05, -pz + 0.23]) for (const x of [-0.024, 0.024]) t.stud([x, floor + 0.022, z], [0, 1, 0], 0.004, C.bolt, 5);      // the tunnel's cover, screwed down
  for (const s of [1, -1]) {
    t.k = KIND.metal; const n = 11, worn = u => 0.45 + 0.75 * Math.exp(-(((u - 0.42) / 0.22) ** 2));
    for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, za = z0 + (z1 - z0) * a, zb = z0 + (z1 - z0) * b; t.quad([Math.min(s * x0, s * x1), y, za], [Math.max(s * x0, s * x1), y, za], [Math.max(s * x0, s * x1), y, zb], [Math.min(s * x0, s * x1), y, zb], mul(bare, worn(a)), mul(bare, worn(b))); }
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, z = z0 + (z1 - z0) * u, a = Math.min(s * (x0 + 0.008), s * (x1 - 0.008)), b = Math.max(s * (x0 + 0.008), s * (x1 - 0.008)); t.quad([a, y, z + 0.006], [b, y, z + 0.006], [b, y + 0.005, z], [a, y + 0.005, z], mul(bare, 0.5 * worn(u)), mul(bare, 1.7 * worn(u))); }
    // a pipe and a loom along the console's foot, with clips
    t.k = KIND.metal; t.tube([[s * (gap - 0.012), floor + 0.052, z0 + 0.04], [s * (gap - 0.012), floor + 0.050, z1 + 0.10], [s * (gap - 0.020), floor + 0.075, z1]], 0.0065, 5, mul(bare, 0.75), [0, 1, 0]);
    t.k = KIND.rubber; t.tube([[s * (gap - 0.011), floor + 0.085, z0 + 0.04], [s * (gap - 0.011), floor + 0.080, z0 - 0.10], [s * (gap - 0.012), floor + 0.090, z1 + 0.08], [s * (gap - 0.022), floor + 0.14, z1 + 0.01]], 0.009, 5, i => mul(C.cloth, i % 2 ? 3.4 : 2.4), [0, 1, 0]);
    t.k = KIND.metal; for (const u of [0.18, 0.5, 0.8]) { const z = z0 + (z1 - z0) * u; t.box(Math.min(s * (gap - 0.024), s * (gap - 0.001)), Math.max(s * (gap - 0.024), s * (gap - 0.001)), floor + 0.040, floor + 0.096, z - 0.004, z + 0.004, mul(bare, 0.9), mul(bare, 0.35)); }
    // ---- the pedal: a tread with rubber bars, leaning away, in a frame that hangs from a shaft under the panel
    const w = clamp((gap - 0.078) / 2, 0.026, 0.046), xc = s * (gap - 0.014 - w), yb = floor + 0.045, yt = floor + 0.175, zb = z1 + 0.055, zt = z1 + 0.015, at = (u, v, out = 0) => [xc + u * w, yb + (yt - yb) * v, zb + (zt - zb) * v + out];
    t.k = KIND.metal; t.quad(at(-1, 0), at(1, 0), at(1, 1), at(-1, 1), mul(bare, 0.55), mul(bare, 0.75));
    for (const e of [1, -1]) t.quad(at(e, 0), at(e, 0, 0.018), at(e, 1, 0.018), at(e, 1), mul(bare, 0.7), mul(bare, 1.25));      // (its two cheeks)
    t.k = KIND.rubber; for (let i = 0; i < 5; i++) { const v = 0.10 + i * 0.185; t.quad(at(-0.86, v, 0.010), at(0.86, v, 0.010), at(0.86, v + 0.085, 0.011), at(-0.86, v + 0.085, 0.011), mul(C.cloth, 2.2), mul(C.cloth, 4.6)); t.quad(at(0.86, v + 0.085, 0.011), at(-0.86, v + 0.085, 0.011), at(-0.86, v + 0.095, 0.001), at(0.86, v + 0.095, 0.001), mul(C.cloth, 5), mul(C.cloth, 1)); }
    t.k = KIND.metal; t.tube([at(-s * 0.7, 0.96, -0.004), [xc - s * w * 0.7, yt + 0.09, zt - 0.02]], 0.008, 5, mul(bare, 0.8), [0, 0, 1]); t.tube([[s * 0.02, yt + 0.075, zt - 0.012], [s * (gap - 0.004), yt + 0.075, zt - 0.012]], 0.007, 5, mul(bare, 0.6), [0, 1, 0]);
  }
  t.k = 0;
}

// ---- the side walls, which were bare from the rail down to the console: a loom clipped under each rail, a pocket of canvas with the charts in it on the right, a hand lamp on its
// curly lead on the left. `wallAt(z)`: how far out the wall stands; `topAt(z)`: how high the rail's foot is there.
export function sideWalls(t, { KIND, C, wall, age, wallAt, topAt }) {
  const old = age !== 'glass' && age !== 'small', cloth = old ? [0.13, 0.125, 0.082] : [0.075, 0.078, 0.082], bare = [0.30, 0.302, 0.30];
  for (const s of [1, -1]) {
    const zs = [-0.31, -0.19, -0.07, 0.06, 0.18, 0.30], at = (z, dy, out) => [s * (wallAt(z) - out), topAt(z) + dy, z];
    t.k = KIND.rubber; const ends = (dy, l) => [at(-0.335, dy, -0.03), ...l, at(0.325, dy, -0.03)];      // (it comes out of the wall and goes back into it)
    t.tube(ends(-0.052, zs.map((z, i) => at(z, -0.050 - 0.006 * Math.sin(i * 2.4 + s), 0.010))), 0.0085, 5, i => mul(C.cloth, i % 2 ? 3.6 : 2.6), [0, 1, 0]);
    t.tube(ends(-0.071, zs.map((z, i) => at(z, -0.070 - 0.004 * Math.sin(i * 1.7), 0.007))), 0.0045, 4, mul(old ? C.yellow : C.amber, 0.25), [0, 1, 0]);
    t.k = KIND.metal; for (const z of [-0.25, -0.01, 0.23]) { const p = at(z, -0.058, 0), x = [p[0], p[0] - s * 0.021]; t.box(Math.min(...x), Math.max(...x), p[1] - 0.022, p[1] + 0.020, z - 0.005, z + 0.005, mul(bare, 0.9), mul(bare, 0.35)); }
  }
  // the pocket: canvas, fuller at its foot, a seam round it, two charts standing out of it
  { const z0 = -0.10, z1 = 0.17, y1 = topAt(0.03) - 0.115, y0 = Math.max(y1 - 0.17, -0.57), n = 6; t.k = KIND.cloth;
    if (y1 - y0 > 0.09) {
      const out = [[0.004, 1], [0.030, 0.98], [0.036, 0.72], [0.046, 0.30], [0.034, 0.05], [0.002, 0]], rows = out.map(([o, v]) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, z = z0 + (z1 - z0) * u, side = u === 0 || u === 1; return [wallAt(z) - (side ? 0.002 : o * (0.85 + 0.15 * Math.sin(u * 9))), y0 + (y1 - y0) * v, z]; }));
      t.grid(rows, (r, i) => mul(cloth, (r === 1 || i === 1 || i === n - 1 ? 0.6 : 1.1) * (r > 3 ? 0.7 : 1)));
      t.k = KIND.paint; for (const [a, b, h, o] of [[-0.06, 0.06, 0.045, 0.012], [0.00, 0.12, 0.028, 0.020]]) { const x = z => wallAt(z) - o; t.quad([x(b), y1 - 0.02, b], [x(a), y1 - 0.02, a], [x(a) + 0.004, y1 + h, a], [x(b) + 0.004, y1 + h - 0.008, b], mul(C.white, 0.5), mul(C.white, 0.75)); }
    }
  }
  // the hand lamp in its clip, and its lead
  { const z = 0.02, x = -(wallAt(z) - 0.022), y = topAt(z) - 0.135; t.k = KIND.rubber; t.tube([[x, y - 0.045, z], [x, y + 0.02, z], [x, y + 0.026, z], [x, y + 0.045, z]], i => [0.0125, 0.0125, 0.017, 0.017][i], 7, i => mul(C.cloth, i > 1 ? 4.2 : 2.6), [0, 0, 1], 2);
    t.k = KIND.metal; t.box(x - 0.022, x + 0.014, y - 0.016, y - 0.004, z - 0.016, z + 0.016, mul(bare, 0.8), mul(bare, 0.3));
    t.k = KIND.rubber; t.tube(Array.from({ length: 23 }, (_, i) => { const a = i * 1.571, k = i / 22, sag = 0.05 * Math.sin(k * Math.PI); return [x - 0.004 + 0.0085 * Math.cos(a), y - 0.050 - sag + 0.0085 * Math.sin(a), z + 0.01 + 0.15 * k]; }), 0.003, 3, mul(C.cloth, 3.2), [0.3, 1, 0.2]); }
  t.k = 0;
}
