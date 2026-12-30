// What of WORKS' things stands in Halcyon and is hit: bridges, the Loop, the railway, landmarks, cranes (the houses are TOWERS': city-solid.js). Round things and boxes, from a foot to a top; plain numbers, no page (a copy of fire-solid.js).
// `over` is part of the country's AREA.over: the top of what he is inside of, else 0. x, z metres from the country's middle. What is fixed by the plan is laid by itself the first time somebody asks (city-works-plan.js, `lay`), so that a mission in Node flies under the same bridges.
//   solid(x, z, r, foot, top)      box({ x, z, a }, half along, half across, foot, top)      a thing's `top` may be written (0: it has fallen, or is open)      gone(n): only the first n stay
import { lay as plan, HITS, DRAW } from './city-works-plan.js';
const CELL = 256, grid = new Map(), key = (i, j) => i * 4096 + j;
export const SOLIDS = [];
let laid = false;
function put(q) { SOLIDS.push(q); for (let i = Math.floor((q.x - q.R) / CELL); i <= Math.floor((q.x + q.R) / CELL); i++) for (let j = Math.floor((q.z - q.R) / CELL); j <= Math.floor((q.z + q.R) / CELL); j++) { const k = key(i + 2048, j + 2048); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(q); } return q; }
export const solid = (x, z, r, foot, top) => put({ x, z, r, R: r, foot, top, hu: 0, hv: 0, c: 1, s: 0 });
export const box = (o, hu, hv, foot, top) => put({ x: o.x, z: o.z, r: 0, R: Math.hypot(hu, hv), foot, top, hu, hv, c: Math.cos(o.a ?? 0), s: Math.sin(o.a ?? 0) });
export function ready() { if (laid) return; laid = true; plan({ solid, box }); }
export function over(x, z, y) {
  if (!laid) ready(); const l = grid.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048)); if (!l) return 0; let up = 0;
  for (let i = 0; i < l.length; i++) { const q = l[i]; if (!(y < q.top && y > q.foot && q.top > up)) continue; const dx = x - q.x, dz = z - q.z; if (q.r ? dx * dx + dz * dz < q.r * q.r : Math.abs(dx * q.c + dz * q.s) < q.hu && Math.abs(-dx * q.s + dz * q.c) < q.hv) up = q.top; } return up;
}
export function gone(from = 0) { const left = SOLIDS.slice(0, from); SOLIDS.length = 0; grid.clear(); for (const q of left) put(q); }
// the drawbridge's leaves: shut they lie across the river, open they stand up beside its towers (the picture: city-bridges.js, open)
export function setLeaves(k) { ready(); const shut = k < 0.12; for (const q of HITS.leaves) { q.top = shut ? 19.7 : 0; q.foot = 14.5; } for (const q of HITS.up) q.top = shut ? 0 : 16 + DRAW.leaf * Math.sin(k * DRAW.up); }
