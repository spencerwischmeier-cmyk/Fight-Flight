// What stands in Smokeholm and is hit: round things and boxes, from a foot to a top. Plain numbers, no page. `over` is what the country's AREA.over asks: the top of what he is inside of, else 0. x, z metres from the country's middle.
//   solid(x, z, r, foot, top) -> a thing whose `top` may be written (0: it has fallen)      box({ x, z, a }, half along, half across, foot, top)      gone(n): only the first n stay
const CELL = 256, grid = new Map(), key = (i, j) => i * 4096 + j;
export const SOLIDS = [];
function lay(q) { SOLIDS.push(q); for (let i = Math.floor((q.x - q.R) / CELL); i <= Math.floor((q.x + q.R) / CELL); i++) for (let j = Math.floor((q.z - q.R) / CELL); j <= Math.floor((q.z + q.R) / CELL); j++) { const k = key(i + 2048, j + 2048); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(q); } return q; }
export const solid = (x, z, r, foot, top) => lay({ x, z, r, R: r, foot, top, hu: 0, hv: 0, c: 1, s: 0 });
export const box = (o, hu, hv, foot, top) => lay({ x: o.x, z: o.z, r: 0, R: Math.hypot(hu, hv), foot, top, hu, hv, c: Math.cos(o.a ?? 0), s: Math.sin(o.a ?? 0) });
export function over(x, z, y) { const l = grid.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048)); if (!l) return 0; let up = 0; for (let i = 0; i < l.length; i++) { const q = l[i]; if (!(y < q.top && y > q.foot && q.top > up)) continue; const dx = x - q.x, dz = z - q.z; if (q.r ? dx * dx + dz * dz < q.r * q.r : Math.abs(dx * q.c + dz * q.s) < q.hu && Math.abs(-dx * q.s + dz * q.c) < q.hv) up = q.top; } return up; }
export function gone(from = 0) { const left = SOLIDS.slice(0, from); SOLIDS.length = 0; grid.clear(); for (const q of left) lay(q); }
