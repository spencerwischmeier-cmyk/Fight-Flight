// What sits on a real aircraft's skin and the ten old ones were bare of (round 16), beside the new ten from the chase camera. Everything here is
// painted like the skin and at least a hand wide, so it is a shape in the light and not a row of dots; what is finer is the painter's (`K.inked`).
//   boss(...)       a blister on a wing or a fin: the jack of a rudder, a hinge's cover, an aerial's dome
//   bullet(...)     a listener's bullet through a fin's rear edge or tip: round nose, blunt dark-glass tail
//   housing(...)    a long fairing on the back that ends bluntly: a braking parachute's box, a warning set
//   conduit(...)    a flat raised run along a back or a boom with its lids (their joints are ink)
//   dispenser(...)  a block of flare tubes, flush with the skin: ink alone, no triangles
//   hatches(...)    a pair of saw-toothed hatches, one a side: ink alone
import * as K from '../airframe-kit.js';
const { lerp } = K;

// On a surface given by its stations `at` (see flyingSurface): middle at span s, from the chord share c0 to c1, `wide` to each side, `high`.
export function boss({ at, s, c0, c1, normal, side = 1, wide = 0.055, high = 0.045, uv, n = 6, rows = 7 }) {
  const n1 = normal.map(v => v * side), full = t => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.72))), 0.62);
  return K.surface(Array.from({ length: rows + 1 }, (_, i) => { const t = 0.5 - 0.5 * Math.cos(Math.PI * i / rows), k = full(t); return Array.from({ length: n + 1 }, (_, j) => { const a = Math.PI * j / n, st = at(s - Math.cos(a) * wide * k), c = lerp(c0, c1, t), p = K.mix3(st.le, st.te, c), h = K.halfThick(st, c) - 0.004 + Math.sin(a) * high * k; return [p[0] + n1[0] * h, p[1] + n1[1] * h, p[2] + n1[2] * h]; }); }), uv, n1);
}
// `z0` its nose, `z1` its tail, round (x, y); the last eighth is a dark window.
export function bullet({ x, y, z0, z1, r = 0.06, uvTop = K.uvTop, uvBottom = K.uvBottom }) {
  const L = z1 - z0, ring = (z, q) => Array.from({ length: 11 }, (_, i) => { const a = 2 * Math.PI * i / 10; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; });
  return { skin: K.pod({ x, y, rx: r, ry: r, n: 10, uvTop, uvBottom, stations: [[z0, 0.05], [z0 + 0.12 * L, 0.62], [z0 + 0.4 * L, 1], [z1 - 0.12 * L, 0.88], [z1 - 0.11 * L, 0.8]] }), dark: K.surface([ring(z1 - 0.12 * L, r * 0.84), ring(z1 - 0.03 * L, r * 0.62), ring(z1, r * 0.02)], K.DARK_UV, null, [x, y, z1 - 0.2 * L]) };
}
// On the middle line of a back: grows out of the skin at z0, stands `high` over it from the middle on, and ends square at z1 (which may lie over the pipe).
export function housing({ x = 0, z0, z1, wide = 0.16, high = 0.17, skinY, floor = -Infinity, uv, n = 10 }) {
  const at = z => { const t = (z - z0) / (z1 - z0), up = t < 0.55 ? (t / 0.55) ** 2 * (3 - 2 * t / 0.55) : 1 - 0.18 * ((t - 0.55) / 0.45) ** 2; return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, px = x - Math.cos(a) * wide * lerp(0.35, 1, Math.min(1, t * 2.2)); return [px, Math.max(floor, skinY(Math.min(z, z1 - 0.5), px)) - 0.02 + Math.pow(Math.sin(a), 0.7) * high * up, z]; }); };
  const zs = [0, 0.12, 0.25, 0.4, 0.55, 0.75, 0.93, 0.985], rows = zs.map(t => at(lerp(z0, z1, t))), last = rows[rows.length - 1], mid = [x, last[0][1] + high * 0.4, z1], shrink = (k, z) => last.map(p => [lerp(mid[0], p[0], k), lerp(mid[1], p[1], k), z]);
  const c = [x, last[0][1] - 0.1, (z0 + z1) / 2];
  // its end: rounded over, then a flat lid; closed below as well where it stands clear of the skin
  const belly = [...rows, shrink(0.93, z1)].slice(-3).map(r => [r[0], r[n]]);
  return [K.surface([...rows, shrink(0.93, z1)], uv, null, c), K.surface([shrink(0.93, z1), shrink(0.02, z1 + 0.004)], uv, [0, 0, 1]), K.surface(belly, uv, [0, -1, 0])];
}
// From z0 to z1, `wide` to each side; its lids are drawn every `every` metres.
export function conduit({ x = 0, z0, z1, wide = 0.09, high = 0.035, skinY, uv, every = 0.7, rows = 12 }) {
  const ks = [-1.35, -1, -0.5, 0.5, 1, 1.35], hs = [-0.006, 0.92, 1, 1, 0.92, -0.006], lines = [], on = (px, z) => uv(px, 0, z);
  for (let z = z0 + every * 0.6; z < z1 - 0.2; z += every) lines.push({ uv: [on(x - wide, z), on(x + wide, z)], w: 0.016, kind: 'joint' });
  for (const s of [-1, 1]) lines.push({ uv: [on(x + s * wide * 1.35, z0 + 0.1), on(x + s * wide * 1.35, z1 - 0.1)], w: 0.016, kind: 'joint' });
  return { skin: K.surface(Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows, up = Math.min(1, t * 9, (1 - t) * 9), z = lerp(z0, z1, t); return ks.map((k, j) => { const px = x + k * wide * lerp(0.7, 1, up); return [px, skinY(z, px) + (hs[j] < 0 ? hs[j] : high * hs[j] * up - 0.006 * (1 - up)), z]; }); }), uv, [0, 1, 0]), ink: K.inked(lines) };
}
// `x`, `z` its near corner, `nx` by `nz` magazines of `cell` metres (finer, their lines run into one black square); `up` 1 on a back, -1 on a belly.
export function dispenser({ x, z, nx = 2, nz = 4, cell = 0.09, up = 1 }) {
  const uv = up > 0 ? K.uvTop : K.uvBottom, X = x + nx * cell, Z = z + nz * cell, lines = [{ uv: [[x, z], [X, z], [X, Z], [x, Z], [x, z]].map(p => uv(...p)), w: 0.02, kind: 'edge' }];
  for (let i = 1; i < nx; i++) lines.push({ uv: [uv(x + i * cell, z), uv(x + i * cell, Z)], w: 0.012, kind: 'edge' });
  for (let i = 1; i < nz; i++) lines.push({ uv: [uv(x, z + i * cell), uv(X, z + i * cell)], w: 0.013, kind: 'edge' });
  return K.inked(lines);
}
// Each [x0, x1, z0, z1], drawn on both sides of a back (`up` 1) or a belly.
export const hatches = (list, up = 1) => K.inked(list.flatMap(([x0, x1, z0, z1]) => [1, -1].flatMap(s => K.sawn({ x0: s * x0, x1: s * x1, z0, z1, teeth: Math.max(2, Math.round((x1 - x0) / 0.16)), deep: 0.07, uv: up > 0 ? K.uvTop : K.uvBottom }))));
