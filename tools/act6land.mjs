// Smokeholm for the tests of the sixth act: the true country (src/areas/areas.js, areaOf('fire')) as the page asks it; and as long as there is none, a stand-in of plain numbers by the map of docs/AREAS.md: the great black
// island, its cone, the Hearth, the Burn in its bed. Runs in Node.   (after tools/act5land.mjs)
import { areaOf } from '../src/areas/areas.js';
import { keepOut } from '../src/gorge.js';
import { Scrape } from '../src/scrape.js';
import { layRiver } from '../src/river-run.js';
import { HOLM, BURN, FINGERS } from '../src/mission-holm.js';
export const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (L, x, z) => { let bd = 1e9, by = 0; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], dx = q[0] - p[0], dz = q[1] - p[1], u = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - p[0] - dx * u, z - p[1] - dz * u); if (d < bd) { bd = d; by = p[2] + (q[2] - p[2]) * u; } } return [bd, by]; };
const cone = (x, z, a, b, top, lean) => top - Math.hypot(x - a, z - b) * lean;
function holm(x, z) {
  const ex = (x + 850) / 10650, ez = (z + 5250) / 8250, r = Math.hypot(ex, ez), sea = -60; let h = r < 1 ? 150 * smooth(1, 0.8, r) + 90 * smooth(0.9, 0.2, r) : sea;
  if (r < 1.02) { const d = Math.hypot(x + 3800, z + 7600); h = Math.max(h, d < 350 ? 1840 : 2100 - Math.max(0, d - 350) * (d < 1800 ? 0.56 : 0.44)); const t = Math.hypot(x + 6400, z + 6600); h = Math.max(h, t < 330 ? 1000 : cone(x, z, -6400, -6600, 1330, 0.42)); const [bd, by] = near(BURN, x, z); if (bd < 400) h = by + (h - by) * smooth(60, 400, bd); }
  const H = Math.hypot(x - 5600, z + 6200); if (H < 2600) { const g = z > -5200 && Math.abs(x - 5200) < 420 ? 1 - smooth(200, 420, Math.abs(x - 5200)) : 0, w = H < 1600 ? 60 : H < 1750 ? 60 + 600 * (H - 1600) / 150 : 660 - (H - 1750) * 0.5; h = Math.max(H < 1650 ? 0 : h, w * (1 - g) + 60 * g); }
  h = Math.max(h, cone(x, z, -12500, 11500, 310, 0.13)); { const d = Math.hypot(x - 14500, z + 3500); h = Math.max(h, d < 500 ? -20 : 640 - Math.abs(d - 700) * 0.8); } h = Math.max(h, Math.min(90, cone(x, z, -14500, -12000, 200, 0.12)), cone(x, z, 3000, -17200, 380, 0.42), cone(x, z, 6200, -17900, 290, 0.42));
  // (52's holes: the slot of the Seam, the Kettle, the Thumb's crater)
  { const [d] = near([[-9300, -3500, 0], [-7000, -2000, 0]], x, z); if (d < 90) h = Math.min(h, -10 + 110 * smooth(55, 90, d)); } { const d = Math.hypot(x + 4700, z + 500); if (d < 520) h = d < 90 ? 70 : d < 118 ? 70 + 190 * (d - 90) / 28 : Math.max(h, 260 - (d - 118) * 0.45); }
  return Math.max(sea, h);
}
// how much fire is under a place, 0 to 1, as LAND's game.scenery.hot says it
const hot0 = (x, z) => { const [bd] = near(BURN, x, z), lake = Math.hypot(x + 3800, z + 7600), H = Math.hypot(x - 5600, z + 6200); return Math.max(...FINGERS.map(L => 1 - smooth(65, 80, near(L, x, z)[0])), 1 - smooth(45, 110, bd), 1 - smooth(280, 360, lake), H > 500 && H < 1100 ? 1 : 0); };
const real = areaOf('fire'), G0 = (x, z) => holm(wrap(x - MID), wrap(z - MID));
export const isReal = !!real, islands = real?.islands ?? Object.entries(HOLM).map(([name, [x, z, y]]) => ({ name, kind: 'place', x: x + MID, z: z + MID, radius: 600, land: 600, peak: y, n: 0, place: true }));
export const G = real?.heightAt ?? G0;
const S0 = real?.area?.scenery ?? {};
export const hot = real?.hot ?? S0.hot ?? ((x, z) => hot0(wrap(x - MID), wrap(z - MID)));
export const between = real?.landBetween ?? ((a, b) => { const dx = wrap(b.x - a.x), dy = b.y - a.y, dz = wrap(b.z - a.z), n = Math.min(120, Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / 60))); for (let i = 1; i < n; i++) { const t = i / n; if (G0(a.x + dx * t, a.z + dz * t) > a.y + dy * t) return true; } return false; });
const around = Array.from({ length: 4 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), over = (p, x, z) => { for (let d = 60; d <= 420; d += 90) if (G0(p.x + x * d, p.z + z * d) > p.y + 25) return true; return false; };
export const walled = real?.walled ?? (p => around.some(([x, z]) => over(p, x, z) && over(p, -x, -z)));
export const it = real ?? { id: 'fire', area: { id: 'fire', name: 'Smokeholm', places: [] }, heightAt: G0, landBetween: between, walled, onWater: (x, z) => G0(x, z) <= 0, islands, base: null, heights: { half: 20480, at: holm } };
// (what the others hang on game.scenery and a mission asks for: whatever is there in Node comes from AREA.scenery; more may be put on it by a test)
export const scenery = () => ({ ...S0, islands, base: null, area: it, heightAt: G, landBetween: between, onWater: it.onWater, walled, hot, setSky() { return true; }, changeSky() { return true; }, prepareSky() {} });
// flight and combat of a test: ground, walls; call the answer every frame before combat.update (what src/main.js does with a scrape)
export function lay(flight, combat, S) {
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false, it.area?.high); if (real) layRiver(it, flight, S); const rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign(dt => { now += dt; S.volcano?.update?.(dt); if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { rock, seen });
}
