// The body carried on between two jet pipes to a flat edge (round 12, JETS). From behind, where the player sees his own
// aircraft all day, a body that stopped at the pipes left a black wall between them with a thin dart in front of it.
// A real one closes there: the skin above and below comes together behind, hollowed on both sides round the pipes.
//   x, y        the right pipe's middle; r0, r1, start, exit: the pipe's own numbers (the kit's nozzle)
//   flat, p     how high the pipe is for its width, and how square (2 is round, 4 nearly a box)
//   z0, z1      where the body's skin stops, and where the tail ends; edge: half its height there; wide: half its width at most
// Returns a list of pieces of painted skin: 304 triangles, fewer than the dart had.
import * as K from '../airframe-kit.js';

const { lerp, clamp } = K;

export function boatTail({ body, x, y, r0, r1, start, exit, z0, z1, edge = 0.05, wide = 0.34, gap = 0.035, flat = 1, p = 2, uvTop, uvBottom, rows = 7, high = 4 }) {
  const pipe = z => lerp(r0 * 1.01, r1, clamp((z - lerp(start, exit, 0.45)) / ((exit - start) * 0.55), 0, 1) ** 1.3) + gap;
  // how far out the side may stand at this height without touching the pipe
  const half = (z, h, t) => { const r = pipe(z); return Math.max(0.006, Math.min(lerp(wide, wide * 0.72, t), x - r * Math.max(0, 1 - (Math.abs(h - y) / (r * flat)) ** p) ** (1 / p))); };
  const skinAt = z0 - 0.08, out = [], rims = { 1: [], [-1]: [] }, side = { 1: [], [-1]: [] };
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), z = lerp(skinAt, z1, t), ease = t * t * (3 - 2 * t);
    for (const up of [1, -1]) {
      const skin = up > 0 ? body.topY : body.bottomY, w0 = half(z, skin(skinAt, wide), t), end = y + up * edge;
      const lift = up * 0.004 * (1 - t), rim = lerp(skin(skinAt, w0), end, ease) + lift, w = half(z, rim, t);
      rims[up].push([-1, -0.5, 0, 0.5, 1].map(k => [k * w, lerp(skin(skinAt, k * w0), end, ease) + lift, z]));      // (it starts under the body's own skin and a hair above it: no crack shows)
      side[up].push(Array.from({ length: high + 1 }, (_, j) => { const h = lerp(rims[up][i][4][1], y, j / high); return [half(z, h, t), h, z]; }));
    }
  }
  for (const up of [1, -1]) {
    const uv = (px, py, pz) => (up > 0 ? uvTop : uvBottom)(px, pz > z0 ? z0 - (pz - z0) * 0.8 : pz);      // (round 16: it wears the hot tail's own burnt paint, turned back at the seam: beyond the body the sheet is bare, and the wedge between the pipes shone white)
    out.push(K.surface(rims[up], uv, [0, up, 0]));
    for (const s of [1, -1]) out.push(K.surface(side[up].map(r => r.map(p => [s * p[0], p[1], p[2]])), uv, [s, 0, 0]));
    // the edge at the very back
    const last = rims[up][rows - 1], w = last[4][0];
    out.push(K.surface([last, last.map(p => [clamp(p[0], -w, w), y, p[2]])], uv, [0, 0, 1]));
  }
  return out;
}
