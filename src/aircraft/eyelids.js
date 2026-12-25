// The two eyelids that end an early jet's afterburner pipe (round 14; the CJ-3's). Each lid is half a short tube that turns
// about a pin at the side of the pipe. Turned shut, the crown of a straight-cut lid moves aft by r * sin(angle) and left a
// wedge of daylight between itself and the pipe; so the front edge of this one runs forward over the pipe by just that much
// at the crown, and lies level all round when shut. `up` 1 is the upper lid, -1 the lower.
import * as K from '../airframe-kit.js';

const { lerp, clamp } = K;
export function eyelid({ y, z0, z1, r0, r1, up, pivot, shut, thick = 0.016, n = 16 }) {
  const A0 = 1.5 * K.DEG, back = r0 * Math.sin(shut), ts = [0, 0.35, 1], uv = (px, py, pz, v, u) => [0.05 + 0.4 * u, clamp(0.45 + 0.55 * (pz - z0) / (z1 - z0), 0.3, 1)];
  const sheet = d => ts.map(t => Array.from({ length: n + 1 }, (_, c) => { const a = lerp(A0, Math.PI - A0, c / n), r = lerp(r0, r1, t) - d; return [Math.cos(a) * r, y + Math.sin(a) * up * r, lerp(z0 - back * Math.sin(a), z1, t)]; }));
  const outer = sheet(0), inner = sheet(thick), lip = inner[0].map(([px, py, pz]) => { const f = 1 - 0.022 / (r0 - thick); return [px * f, y + (py - y) * f, pz]; }), C = [0, y, (z0 + z1) / 2], col = (rows, k) => rows.map(r => r[k]);
  const g = K.merge([
    K.surface(outer, uv, null, C), K.surface(inner, uv, null, C, true),
    K.surface([outer[0], lip], uv, [0, 0, -1]), K.surface([outer[2], inner[2]], uv, [0, 0, 1]),
    ...[0, n].map(k => K.surface([col(outer, k), col(inner, k)], uv, [0, -up, 0])),
  ]);
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  return g;
}

// The ring round the pipe's end that the lids close on: it fills what is left between the two. `r` its radius, `inner` the pipe's.
export const seat = ({ y, z, r, inner, n = 28 }) => { const at = (zz, rr) => Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n; return [Math.cos(a) * rr, y + Math.sin(a) * rr, zz]; }), uv = (px, py, pz, v, u) => [0.05 + 0.4 * u, 0.9]; return [K.surface([at(z - 0.06, inner), at(z - 0.012, r)], uv, null, [0, y, z]), K.surface([at(z - 0.012, r), at(z - 0.006, inner)], uv, [0, 0, 1])]; };
// The hinge: a drop-shaped blister on each side of the pipe that holds the pin and covers the corner where the lids meet.
export const hinges = ({ y, z, r }) => [1, -1].map(s => K.pod({ x: s * r, y, rx: 0.042, ry: 0.08, n: 7, stations: [[z - 0.42, 0.06], [z - 0.28, 0.62], [z - 0.06, 1], [z + 0.07, 0.86], [z + 0.13, 0.25]], uvTop: (px, pz) => [0.1, 0.6 + (pz - z) * 0.3], uvBottom: (px, pz) => [0.1, 0.6 + (pz - z) * 0.3] }));
