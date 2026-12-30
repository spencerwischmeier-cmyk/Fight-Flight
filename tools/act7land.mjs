// Halcyon for the tests of the seventh act: the true country (src/areas/areas.js, areaOf('city')) as the page asks it; and as long as there is none, a stand-in of plain numbers by the map of docs/AREAS.md: the bay, the Lull, the
// flat city, hills; towers as blocks between the streets (they stand in the way of a lock). Runs in Node.   (after tools/act6land.mjs)
import { areaOf } from '../src/areas/areas.js';
import { keepOut } from '../src/gorge.js';
import { Scrape } from '../src/scrape.js';
import { layRiver } from '../src/river-run.js';
import { HALCYON, LULL } from '../src/mission-halcyon.js';
export const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (L, x, z) => { let bd = 1e9; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], dx = q[0] - p[0], dz = q[1] - p[1], u = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - p[0] - dx * u, z - p[1] - dz * u); if (d < bd) bd = d; } return bd; };
const hill = (x, z, a, b, r, top) => top * smooth(r, 0, Math.hypot(x - a, z - b));
function town(x, z) {
  if (near(LULL, x, z) < 230) return -8; const bell = Math.hypot((x + 600) / 450, (z - 4200) / 300); if (bell < 1) return 30 * smooth(1, 0.4, bell);
  if (Math.hypot((x + 11800) / 2200, (z - 6200) / 900) < 1) return 4; if (z > 3200 || (z > -400 && x > -7100 && x < 5700)) return -30;
  let h = 12; h += hill(x, z, -6300, -7800, 1500, 228) + hill(x, z, 7600, -9600, 4200, 440) + hill(x, z, -10600, -2600, 3400, 360); if (z < -15000) h += 900 * smooth(-15000, -20000, z); if (x > 13000) h += 900 * smooth(13000, 19000, x); return h;
}
// the towers of downtown as blocks, metres over the water at a place (0: a street)
export function tower(x, z) {
  if (x > -3700 && x < 650 && z > -5500 && z < -550) { for (const a of [-3000, -1500, 0]) if (Math.abs(x - a) < 120) return 0; for (const b of [-1500, -3000, -4500]) if (Math.abs(z - b) < 105) return 0; if (Math.hypot(x + 1500, z + 3000) < 360) return Math.hypot(x + 1500, z + 3000) < 45 ? 880 : 0; return 330; }
  if (x > 1700 && x < 5100 && z > -5600 && z < -900) { const d = Math.hypot(x - 3400, z + 3300); if (Math.abs(d - 1100) < 115) return 0; return (Math.round(x / 260) + Math.round(z / 260)) % 2 ? 300 : 0; } return Math.hypot(x - 2050, z + 760) < 45 ? 720 : 0;
}
const real = areaOf('city'), G0 = (x, z) => Math.max(0, town(wrap(x - MID), wrap(z - MID)));
export const isReal = !!real, islands = real?.islands ?? Object.entries(HALCYON).map(([name, [x, z, y]]) => ({ name, kind: 'place', x: x + MID, z: z + MID, radius: 600, land: 600, peak: y, n: 0, place: true }));
export const G = real?.heightAt ?? G0;
const S0 = real?.area?.scenery ?? {};
export const between = real?.landBetween ?? ((a, b) => { const dx = wrap(b.x - a.x), dy = b.y - a.y, dz = wrap(b.z - a.z), n = Math.min(160, Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / 50))); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + dx * t, z = a.z + dz * t, y = a.y + dy * t; if (y < 900 && (G0(x, z) > y || tower(wrap(x - MID), wrap(z - MID)) > y)) return true; } return false; });
export const walled = real?.walled ?? (() => false);
export const it = real ?? { id: 'city', area: { id: 'city', name: 'Halcyon', places: [] }, heightAt: G0, landBetween: between, walled, onWater: (x, z) => G0(x, z) <= 0, islands, base: null, heights: { half: 20480, at: town } };
// (what the others hang on game.scenery and a mission asks for: whatever is there in Node comes from AREA.scenery; more may be put on it by a test)
export const scenery = () => ({ ...S0, islands, base: null, area: it, heightAt: G, landBetween: between, onWater: it.onWater, walled, setSky() { return true; }, changeSky() { return true; }, prepareSky() {} });
// flight and combat of a test: ground, walls; call the answer every frame before combat.update (what src/main.js does with a scrape)
export function lay(flight, combat, S) {
<<<<<<< HEAD
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false, it.area?.high); if (real?.area?.water) layRiver(it, flight, S); real?.area?.towers?.(it, flight, S); const rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign(dt => { now += dt; S.city?.update?.(dt); if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { rock, seen });
=======
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false, it.area?.high); if (real?.area?.water) layRiver(it, flight, S); if (real?.area?.towers) { real.area.towers(it, flight, S); combat.tops = (x, z) => S.tops(x, z); } const rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign(dt => { now += dt; S.city?.update?.(dt); if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, S.tops ?? G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { rock, seen });
>>>>>>> r44-towers
}
