// The body carried on between two jet pipes to a flat edge (round 12, JETS). From behind, where the player sees his own
// aircraft all day, a body that stopped at the pipes left a black wall between them with a thin dart in front of it.
// A real one closes there: the skin above and below comes together behind, hollowed on both sides round the pipes.
//   x, y        the right pipe's middle; r0, r1, start, exit: the pipe's own numbers (the kit's nozzle)
//   flat, p     how high the pipe is for its width, and how square (2 is round, 4 nearly a box)
//   z0, z1      where the body's skin stops, and where the tail ends; edge: half its height there; wide: half its width at most
// Returns a list of pieces of painted skin: 352 triangles, fewer than the dart had.
import * as K from '../airframe-kit.js';

const { lerp, clamp } = K;

export function boatTail({ body, x, y, r0, r1, start, exit, z0, z1, edge = 0.05, wide = 0.34, gap = 0.035, flat = 1, p = 2, uvTop, uvBottom, rows = 6, high = 4 }) {
  const pipe = z => lerp(r0 * 1.01, r1, clamp((z - lerp(start, exit, 0.45)) / ((exit - start) * 0.55), 0, 1) ** 1.3) + gap;
  // how far out the side may stand at this height without touching the pipe
  const half = (z, h, t) => { const r = pipe(z); return Math.max(0.006, Math.min(lerp(wide, wide * 0.72, t), x - r * Math.max(0, 1 - (Math.abs(h - y) / (r * flat)) ** p) ** (1 / p))); };
  const skinAt = z0 - 0.08, out = [], rims = { 1: [], [-1]: [] }, side = { 1: [], [-1]: [] };
  for (let i = 0; i < rows; i++) {
    // (its second row stands just behind the body's own end, still level with it: falling away from the first, it uncovered the body's end wall)
    const z = i === 0 ? skinAt : i === 1 ? z0 + 0.012 : lerp(z0, z1, (i - 1) / (rows - 2)), t = (z - skinAt) / (z1 - skinAt), q = i < 2 ? 0 : (z - z0) / (z1 - z0), ease = q * q * (3 - 2 * q);
    for (const up of [1, -1]) {
      const skin = up > 0 ? body.topY : body.bottomY, w0 = half(z, skin(skinAt, wide), t), end = y + up * edge;
      const lift = up * 0.006 * (1 - t), rim = lerp(skin(skinAt, w0), end, ease) + lift, w = half(z, rim, t);
      rims[up].push([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(k => [k * w, lerp(skin(skinAt, k * w0), end, ease) + lift, z]));      // (it starts under the body's own skin and a hair above it, in pieces short enough to follow its curve: with half as many the body's end wall looked out over it, a row of black dots)
      side[up].push(Array.from({ length: high + 1 }, (_, j) => { const h = lerp(rims[up][i][8][1], y, j / high); return [half(z, h, t), h, z]; }));
    }
  }
  for (const up of [1, -1]) {
    const uv = (px, py, pz) => (up > 0 ? uvTop : uvBottom)(px, pz > z0 ? z0 - (pz - z0) * 0.8 : pz);      // (round 16: it wears the hot tail's own burnt paint, turned back at the seam: beyond the body the sheet is bare, and the wedge between the pipes shone white)
    out.push(K.surface(rims[up], uv, [0, up, 0]));
    // (its flanks toward the pipes are seen edge on, one dot wide: lit as a wall in the shade they were a dashed black line beside every pipe. Lit as a rounded edge, from the deck's light down
    // to the wall's own, the line is gone and the edge soft: round 26)
    for (const s of [1, -1]) { const g = K.surface(side[up].map(r => r.map(p => [s * p[0], p[1], p[2]])), uv, [s, 0, 0]), N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const j = i % (high + 1), t = j ? 0.36 + 0.45 * (j - 1) / Math.max(1, high - 1) : 0, n = [N.getX(i) * t, N.getY(i) * t + up * Math.sqrt(1 - t * t), N.getZ(i) * t], l = Math.hypot(...n) || 1; N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); } out.push(g); }
    // the edge at the very back
    const last = rims[up][rows - 1], w = last[8][0];
    out.push(K.surface([last, last.map(p => [clamp(p[0], -w, w), y, p[2]])], uv, [0, 0, 1]));
  }
  return out;
}
