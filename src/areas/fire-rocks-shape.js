// The Eyelet: a bridge of rock from the Staves' cliff to the pillar before it, some seventy metres of air under it; the sea goes through, and so can he. Plain numbers (fire-rocks.js builds the mesh from the same bar). It runs north to south:
// whoever flies through goes east or west. s: metres along the bar from its middle, u: metres across it (east)
import { EYELET } from './fire-lines.js';
export const SPAN = 104, TOP = EYELET.top;
const lump = (s, k) => Math.sin(s / 23 + k) * 0.6 + Math.sin(s / 9.7 + k * 2.1) * 0.4;
export function bar(s, out) { const t = Math.min(1, Math.abs(s) / SPAN); out.top = TOP - 7 + 8 * t * t + 2.4 * lump(s, 1); out.low = EYELET.low + 4 - 70 * Math.pow(t, 3.1) - 2.2 * lump(s, 4); out.wide = 33 + 22 * t * t + 3 * lump(s, 2); return out; }
const b = { top: 0, low: 0, wide: 0 };
export function over(x, z, y) { const s = z - EYELET.z, u = x - EYELET.x; if (s > SPAN || s < -SPAN || u > 70 || u < -70) return 0; bar(s, b); return y < b.top && y > b.low && Math.abs(u) < b.wide ? b.top : 0; }
