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
