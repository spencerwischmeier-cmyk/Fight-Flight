// Every spot on the smaller islands where something stands or is stood by a mission, in the island's own metres: the rain (tools/bakeland.mjs) leaves the
// ground there as it was, and tools/landworntest.node.mjs looks that it did.
import { FREE_SITES } from '../src/sites.js';
import { MISSIONS } from '../src/mission-data.js';
import { COURSES } from '../src/mission-proving.js';
import { LINES } from '../src/gorge.js';
import { TOWN, STATION } from '../src/north.js';

export function placesOn(isl) {
  const out = [], near = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < isl.radius;
  for (const [, x, z] of FREE_SITES) if (near(x - isl.x, z - isl.z)) out.push([x - isl.x, z - isl.z]);
  const dig = (o, on) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(v => dig(v, on)); return; } if (['radar', 'gun', 'missile', 'fuel'].includes(o.kind) && Number.isFinite(o.x) && !o.exact && near(o.x, o.z)) out.push([o.x, o.z]); else Object.values(o).forEach(v => dig(v, on)); };
  for (const m of [...MISSIONS, ...Object.values(COURSES)]) if ((m.goal?.island ?? m.place ?? m.at?.name) === isl.name || m.at?.name === isl.name) dig(m);
  // (the day's own strikes: mission-daily.js, GROUND)
  if (isl.name === 'Stonewake') out.push([200, -700], [0, -500], [-900, -800], [-855, -720], [900, -800], [300, 300], [-300, 400]);
  if (isl.name === 'Kiln Head') out.push([0, -800], [0, 700], [600, 500], [-500, 300], [300, 450], [-500, -400], [500, -400]);
  if (isl.kind === 'north') for (const t of [TOWN, STATION]) { const c = Math.cos(t.inland), q = Math.sin(t.inland); for (const v of [0, t.mid, 2 * t.mid]) for (const u of [-t.along, 0, t.along]) out.push([Math.round(t.x + c * v - q * u), Math.round(t.z + q * v + c * u)]); }
  return [...new Map(out.map(p => [p.join(), p])).values()];
}
// the gorge's own lines, as lengths [x0, z0, x1, z1]: nothing moves within 330 m of them (walls, arches, the yard, whoever flies down there)
export const gorgeLines = isl => isl.kind !== 'gorge' ? [] : LINES.flatMap(L => L.slice(1).map((b, i) => [L[i][0], L[i][1], b[0], b[1]]));
