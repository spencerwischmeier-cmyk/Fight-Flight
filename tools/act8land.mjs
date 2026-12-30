// The Charterlands for the tests of the eighth act: the true country (src/areas/areas.js, areaOf('charter')) as the page asks it; and as long as there is none, a stand-in of plain numbers by the map of docs/AREAS.md: the forest's hills, the Quill, the
// farmland, Signet's roofs as a low plateau and the Plinth (it stands in the way of a lock). Runs in Node.   (after tools/act7land.mjs)
import { areaOf } from '../src/areas/areas.js';
import { keepOut } from '../src/gorge.js';
import { Scrape } from '../src/scrape.js';
import { layRiver } from '../src/river-run.js';
import { CHARTER, QUILL, QUILL_NORTH, QUILL_SOUTH, QUILL_EAST, PLINTH } from '../src/mission-charterlands.js';
export const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (L, x, z) => { let bd = 1e9; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], dx = q[0] - p[0], dz = q[1] - p[1], u = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - p[0] - dx * u, z - p[1] - dz * u); if (d < bd) bd = d; } return bd; };
const RIVERS = [QUILL, QUILL_NORTH, QUILL_SOUTH, QUILL_EAST];
function town(x, z) {
  for (const r of RIVERS) if (near(r, x, z) < (r === QUILL || r === QUILL_EAST ? 120 : 70)) return 20;          // (the river lies over the sea, as a river does)
  let h = 38 + 6 * Math.sin(x / 1900) * Math.sin(z / 2300); const wood = smooth(-8600, -10500, x); h += wood * (70 + 60 * Math.sin(x / 1300 + z / 2100) + 45 * Math.sin(z / 900 - x / 1700)); if (z < -12000) h += 620 * smooth(-12000, -16500, z); return h;
}
// the Plinth with its palace, and the big walls as blocks: metres over the ground at a place
export function tower(x, z) { if (Math.abs(x - PLINTH.x) < PLINTH.half && Math.abs(z - PLINTH.z) < PLINTH.half) return Math.hypot(x - 9000, z + 2350) < 90 ? 610 : 290; return 0; }
const real = areaOf('charter'), G0 = (x, z) => { const u = wrap(x - MID), w = wrap(z - MID); return Math.max(town(u, w), tower(u, w)); };
export const isReal = !!real, islands = real?.islands ?? Object.entries(CHARTER).map(([name, [x, z, y]]) => ({ name, kind: 'place', x: x + MID, z: z + MID, radius: 600, land: 600, peak: y, n: 0, place: true }));
export const G = real?.heightAt ?? G0;
const S0 = real?.area?.scenery ?? {};
export const between = real?.landBetween ?? ((a, b) => { const dx = wrap(b.x - a.x), dy = b.y - a.y, dz = wrap(b.z - a.z), n = Math.min(160, Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / 50))); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + dx * t, z = a.z + dz * t, y = a.y + dy * t; if (y < 900 && G0(x, z) > y) return true; } return false; });
export const walled = real?.walled ?? (() => false);
export const it = real ?? { id: 'charter', area: { id: 'charter', name: 'The Charterlands', places: [] }, heightAt: G0, landBetween: between, walled, onWater: (x, z) => G0(x, z) === 20, islands, base: null, heights: { half: 20480, at: town } };
// (what the others hang on game.scenery and a mission asks for: whatever is there in Node comes from AREA.scenery; more may be put on it by a test)
export const scenery = () => ({ ...S0, islands, base: null, area: it, heightAt: G, landBetween: between, onWater: it.onWater, walled, setSky() { return true; }, changeSky() { return true; }, prepareSky() {} });
// flight and combat of a test: ground, walls; call the answer every frame before combat.update (what src/main.js does with a scrape)
export function lay(flight, combat, S) {
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false, it.area?.high); if (real?.area?.water) layRiver(it, flight, S); if (real?.area?.towers) { real.area.towers(it, flight, S); combat.tops = (x, z) => S.tops(x, z); } const rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign(dt => { now += dt; S.city?.update?.(dt); if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, S.tops ?? G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { rock, seen });
}
