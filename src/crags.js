// The rocks at the foot of the cliffs: fallen blocks and stacks along every sheer shore, half in the water, thickest under the highest
// walls. Found from the island's own heights when the game starts and built into one plain mesh an island, drawn in the towns' material.
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const CRAGS = { cliffs: { most: 190, stone: [0.205, 0.19, 0.17] }, stacks: { most: 90, stone: [0.19, 0.175, 0.16] }, gorge: { most: 230, stone: [0.29, 0.20, 0.135] } };

// Where they lie: { x, z (the island's own metres), y (the ground there), r, tall }, at most `most` of them.
export function findFeet(isl, most, seed = 77) {
  const { n, cell, h, radius } = isl, n1 = n + 1, rnd = mulberry(seed), feet = [];
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const o = j * n1 + i, v = h[o];
    if (v > 4 || v < -7) continue;                          // (the waterline, and the bottom close in)
    let wall = 0, wx = 0, wz = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const up = (h[o + b * n1 + a] - v) / Math.hypot(a, b); if (up > wall) { wall = up; wx = a; wz = b; } }
    if (wall < cell * 1.0) continue;                         // steeper than about 45 degrees beside it
    feet.push({ i, j, v, wall, wx, wz });
  }
  // the same share of every stretch: walk the list in a shuffled order until there are enough
  for (let i = feet.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [feet[i], feet[k]] = [feet[k], feet[i]]; }
  const out = [], at = (x, z) => { const u = (x + radius) / cell, w = (z + radius) / cell, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, o = j * n1 + i; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + n1] * (1 - a) + h[o + n1 + 1] * a) * b; };
  for (let round = 0; round < 6 && out.length < most; round++) for (const f of feet) {
    if (out.length >= most) break;
    const x = (f.i + (rnd() - 0.5) * 1.1) * cell - radius, z = (f.j + (rnd() - 0.5) * 1.1) * cell - radius, y = at(x, z);
    if (y > 4 || y < -6) continue;
    const big = rnd() * rnd(), r = 2.2 + 9 * big + Math.min(3, f.wall / 60), tall = r * (0.5 + 0.55 * rnd());
    out.push({ x, z, y, r, tall });
  }
  return out;
}
// 30 triangles each: a rough six-sided block, its shoulders pushed about, broken off flat or aslant at the top (a small one 15: five sides and no waist)
export function buildCrags(B, isl, feet, stone, seed = 5) {
  const rnd = mulberry(seed);
  for (const f of feet) {
    const dark = 0.72 + 0.5 * rnd(), col = stone.map(c => c * dark), wet = col.map(c => c * 0.8), low = Math.min(f.y, 0) - 1.5, small = f.r < 3, S = small ? 5 : 6, turn = rnd() * 6.28, long = 0.72 + 0.5 * rnd(), lean = (rnd() - 0.5) * 0.9;
    const top = Math.max(f.y, -0.5) + f.tall, waist = f.y + (top - f.y) * (0.30 + 0.20 * rnd());
    // (longer one way than the other, and tipped: each corner's own share of the slant)
    const ring = (y, k, rough) => Array.from({ length: S }, (_, i) => { const a = turn + i / S * 6.2832 + (rnd() - 0.5) * 0.55, r = f.r * k * (1 + (rnd() - 0.5) * rough), c = Math.cos(a - turn) * long, s = Math.sin(a - turn) / long, up = y > low + 1 ? f.tall * (lean * c * k + (rnd() - 0.5) * 0.22) * (y - low) / (top - low) : 0; return [(c * Math.cos(turn) - s * Math.sin(turn)) * r, y + up, (c * Math.sin(turn) + s * Math.cos(turn)) * r]; });
    const a = ring(low, 1.05, 0.35), b = ring(waist, 0.86, 0.35), c = ring(top - 0.08 * f.tall, small ? 0.62 : 0.50, 0.5), mid = [0, 1, 2].map(q => c.reduce((s, p) => s + p[q], 0) / S); mid[1] += f.tall * 0.06;
    B.at(f.x + isl.x, f.z + isl.z, 0).solid(0, (low + waist) / 2, 0);
    for (let i = 0; i < S; i++) { const k = (i + 1) % S; if (small) B.face([a[i], a[k], c[k], c[i]], col); else { B.face([a[i], a[k], b[k], b[i]], waist < 2.5 ? wet : col); B.face([b[i], b[k], c[k], c[i]], col); } B.face([c[i], c[k], mid], col); }
  }
}

// Outcrops inland (round 20): ribs of rock that stand out of a hill where its back is sharpest, as real shapes, for whoever flies low over Harrow and for the outline of a ridge
// against the sky; a mesh with a point every 30 metres has none of its own. `keep(x, z)`: false where nothing may stand (the airfield, the town, roads). Each: { x, z, y, along (which way it runs, level), high (which way is up the hill), long, tall, deep }
export const TORS = { most: { Harrow: 58, Stonewake: 30, 'Kiln Head': 18 }, stone: [0.205, 0.192, 0.172] };
export function findTors(isl, keep = () => true, most = TORS.most[isl.name] ?? 0, seed = 41) {
  const { n, cell, h, radius } = isl, n1 = n + 1, rnd = mulberry(seed), all = [], out = [], r = Math.max(1, Math.round(60 / cell));
  for (let j = 2 * r; j < n - 2 * r; j += 1) for (let i = 2 * r; i < n - 2 * r; i += 1) {
    const o = j * n1 + i, v = h[o]; if (v < 35 || v > 900) continue;
    const e = h[o + r], w = h[o - r], a = h[o - r * n1], b = h[o + r * n1], gx = (e - w) / (2 * r * cell), gz = (b - a) / (2 * r * cell), s = Math.hypot(gx, gz); if (s < 0.14 || s > 0.62) continue;          // (steeper than that the hill is painted as rock already)
    const back = v - (e + w + a + b) / 4, low = v < 280 ? 2.6 : 1; if (back * low > 5) all.push({ i, j, v, gx, gz, s, back: back * low * (0.5 + rnd()) });      // (low down, where he flies, hills are rounder)
  }
  all.sort((p, q) => q.back - p.back);
  for (const f of all) {
    if (out.length >= most) break; const x = f.i * cell - radius + (rnd() - 0.5) * cell * 0.5, z = f.j * cell - radius + (rnd() - 0.5) * cell * 0.5;
    if (out.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 150 ** 2) || !keep(x, z)) continue;
    const big = rnd(), turn = (rnd() - 0.5) * 0.7, c = Math.cos(turn), k = Math.sin(turn), ux = f.gx / f.s, uz = f.gz / f.s;
    out.push({ x, z, high: [ux * c - uz * k, uz * c + ux * k], slope: f.s, long: 17 + 26 * big, tall: 5 + 7.5 * big * (0.6 + 0.4 * rnd()), deep: 11 + 9 * rnd() });
  }
  return out;
}
// The ones an island really has: clear of the airfield (`spot`), the towns, the villages, the roads, and of what missions stand there (CLEAR, in the world's metres: tools/torstest.node.mjs says if one is missing)
export const CLEAR = [[25255, 13495], [19300, 48250], [18500, 48100]];
export function torsOn(isl, { spot, towns = [], villages = [] }) {
  const far = (x, z, q, r) => (x - q.x) ** 2 + (z - q.z) ** 2 > r * r;
  const offRoad = (x, z, r) => r.every(([a, c], i) => { if (!i) return true; const [a0, c0] = r[i - 1], dx = a - a0, dz = c - c0, k = Math.min(1, Math.max(0, ((x - a0) * dx + (z - c0) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a0 - dx * k, z - c0 - dz * k) > 70; });
  return findTors(isl, (x, z) => { x += isl.x; z += isl.z; return (!spot || far(x, z, spot, 950)) && towns.every(t => far(x, z, t, 560) && t.roads.every(r => offRoad(x, z, r))) && villages.every(t => far(x, z, t, 260)) && CLEAR.every(([a, c]) => (x - a) ** 2 + (z - c) ** 2 > 110 ** 2); });
}
// A rib is two to four lumps side by side along the hill, each cut to its shape by a dozen planes (a level top that dips the way all the beds of this rib dip, four rough sides, the rest anyhow) and
// drawn as a ball of 35 triangles pressed against them, so its corners lie where rock would break
export function buildTors(B, isl, tors, stone, over, seed = 9) {
  const rnd = mulberry(seed), rn = () => rnd() + rnd() - 1, RINGS = [[-0.42, 0.10], [0.16, 0.05], [0.72, 0.0]], SIDES = 7;
  for (const t of tors) {
    const [ux, uz] = t.high, ax = -uz, az = ux, N = 2 + Math.floor(t.long / 17 + rnd()), dark = 0.84 + 0.32 * rnd(), dip = 0.22 * rn(), cd = Math.cos(dip), sd = Math.sin(dip);
    for (let k = 0; k < N; k++) {
      const q = (k + 0.5) / N * 2 - 1, off = q * t.long * 0.40 + rn() * 1.5, u = rn() * t.deep * 0.16 + (k % 2 ? 1.6 : -0.8), a = t.long / N * (0.62 + 0.30 * rnd()), h = t.tall * (1 - 0.55 * q * q) * (0.75 + 0.45 * rnd()), b = t.deep * (0.36 + 0.16 * rnd());
      const cx = isl.x + t.x + ax * off + ux * u, cz = isl.z + t.z + az * off + uz * u, cy = over(cx, cz) - 0.6, light = dark * (0.88 + 0.24 * rnd()), col = stone.map(c => c * light);
      const cuts = Array.from({ length: 11 }, (_, i) => {
        const v = i === 0 ? [0.10 * rn(), 1, 0.12 * rn()] : i < 5 ? [Math.cos(1.5708 * i + 0.5 * rn()), 0.10 + 0.2 * rn(), Math.sin(1.5708 * i + 0.5 * rn())] : [rn(), 0.1 + 0.8 * rnd(), rn()], l = Math.hypot(...v), n = v.map(x => x / l), d = Math.hypot(n[0] * a, n[1] * h, n[2] * b) * (i ? 0.78 + 0.18 * rnd() : 0.92);
        return [n[0] * cd - n[1] * sd, n[0] * sd + n[1] * cd, n[2], d];
      });
      const put = (x, y, z) => { let r = 1e9; for (const [p, q, s, d] of cuts) { const f = x * p + y * q + z * s; if (f > 1e-3) r = Math.min(r, d / f); } r = Math.min(r, 1.5 * Math.max(a, b)); return [cx + (ax * x + ux * z) * r, cy + y * r, cz + (az * x + uz * z) * r]; };
      const rings = RINGS.map(([y, j], i) => Array.from({ length: SIDES }, (_, m) => { const g = 6.2832 * (m + 0.5 * i + 0.35 * rn()) / SIDES, c = Math.sqrt(1 - y * y); return put(Math.cos(g) * c * a, (y + j * rn()) * h * (i ? 1 : 1.6), Math.sin(g) * c * b); })), top = put(0.1 * a * rn(), h, 0.1 * b * rn());
      B.at(0, 0, 0).solid(cx, cy, cz);
      for (let i = 0; i < 2; i++) for (let m = 0; m < SIDES; m++) { const n = (m + 1) % SIDES, [p, q] = [rings[i], rings[i + 1]]; B.face([p[m], p[n], q[n], q[m]], col); }
      for (let m = 0; m < SIDES; m++) B.face([rings[2][m], rings[2][(m + 1) % SIDES], top], col);
    }
  }
}

// Dry stone walls along both sides of the coast road (round 20), in the rocks' own mesh: a length every sixteen metres or so, a gate now and then with its two posts, a stretch that has fallen down.
// `glow` -1 lays courses of field stone on a face (AROUND_STONE in around.js). `keep(x, z)`: false where there is none (the town)
export function buildWalls(B, roads, over, keep = () => true, stone = [0.215, 0.205, 0.182], seed = 23) {
  const rnd = mulberry(seed); let many = 0;
  for (const road of roads) for (const side of [-1, 1]) for (let i = 1; i < road.length; i++) {
    const [x0, z0] = road[i - 1], [x1, z1] = road[i], L = Math.hypot(x1 - x0, z1 - z0), fx = (x1 - x0) / L, fz = (z1 - z0) / L, P = (d, o) => [x0 + fx * d - fz * o * side, z0 + fz * d + fx * o * side], off = 6.6;
    let d = 7, gate = 60 + 120 * rnd(); while (d < L - 8) {
      const len = Math.min(13 + 7 * rnd(), L - 7 - d), a = P(d, off), b = P(d + len, off), ya = over(...a), yb = over(...b), n = d; d += len; if (ya < 4 || yb < 4 || !keep(...a) || Math.abs(yb - ya) > 0.6 * len) continue;
      if (n > gate) {          // a field's gate: two stone posts and five bars, weathered timber
        gate = n + 150 + 160 * rnd(); d = n + 4.4; const c = P(n + 4.2, off), yc = over(...c); for (const [q, y] of [[a, ya], [c, yc]]) { B.at(q[0], q[1], 0).box(0, 0, y - 0.6, y + 1.55, 0.42, 0.42, stone, -1); many += 10; }
        B.at(0, 0, 0).solid(a[0] - fz * 50, ya, a[1] + fx * 50); for (const h of [0.35, 0.72, 1.10]) B.face([[a[0], ya + h, a[1]], [c[0], yc + h, c[1]], [c[0], yc + h + 0.13, c[1]], [a[0], ya + h + 0.13, a[1]]], [0.17, 0.155, 0.13]); many += 6; continue;
      }
      const fallen = rnd() < 0.07, ha = fallen ? 0.35 : 1.15 + 0.25 * rnd(), hb = fallen ? 0.5 : 1.15 + 0.25 * rnd(), light = 0.78 + 0.38 * rnd(), col = stone.map(c => c * light), E = (p, y, w, h) => [p[0] - fz * w, y + h, p[1] + fx * w]; B.at(0, 0, 0).solid((a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2);
      for (const s of [-1, 1]) B.face([E(a, ya, s * 0.42, -0.7), E(b, yb, s * 0.42, -0.7), E(b, yb, s * 0.24, hb), E(a, ya, s * 0.24, ha)], col, -1);
      B.face([E(a, ya, -0.24, ha), E(b, yb, -0.24, hb), E(b, yb, 0.24, hb), E(a, ya, 0.24, ha)], col.map(c => c * 1.15), -1); many += 6;
    }
  }
  return many;
}
