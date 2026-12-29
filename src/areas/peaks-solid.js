// What stands in the Highstair and is hit: towers, silos, the monastery's walls, the pylons of the ropeway: round things, from a foot to a top. Plain numbers, no page. `over` is what a country's AREA.over asks (docs/AREAS.md): the top of the stone for
// whoever is inside it, else 0. x, z metres from the country's middle.   solid(x, z, r, foot, top) -> a thing whose `top` may be written (0: it has fallen)
const CELL = 128, grid = new Map(), key = (i, j) => i * 4096 + j;
export const SOLIDS = [];
export function solid(x, z, r, foot, top) { const q = { x, z, r, foot, top }; SOLIDS.push(q); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const k = key(i + 2048, j + 2048); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(q); } return q; }
export function over(x, z, y) { const l = grid.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048)); if (!l) return 0; let up = 0; for (const q of l) { const dx = x - q.x, dz = z - q.z; if (y < q.top && y > q.foot && dx * dx + dz * dz < q.r * q.r && q.top > up) up = q.top; } return up; }
export function gone() { SOLIDS.length = 0; grid.clear(); }
