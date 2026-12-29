// The Highstair for the tests of the fifth act: the true country (src/areas/areas.js, areaOf('peaks')) as the page asks it; and as long as there is none, a stand-in of plain numbers by the map of docs/AREAS.md: valleys along
// their lines, walls to 2,600 m, two great peaks. Runs in Node.   (after tools/mouthsland.mjs)
import { areaOf } from '../src/areas/areas.js';
import { keepOut } from '../src/gorge.js';
import { Scrape } from '../src/scrape.js';
import { layRiver } from '../src/river-run.js';
import { PEAKS, STAIR, LADDER, GLEN } from '../src/mission-peaks.js';
export const MID = 32768, W = 65536, wrap = d => d - W * Math.round(d / W);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ways = [[STAIR, 600], [LADDER, 420], [GLEN, 480], [[[2600, -9800, 1700], [3000, -12200, 2350], [4200, -15500, 1750], [5500, -20000, 1150]], 380]];
// (a valley's floor there, and how far its foot is)
function low(x, z) { let h = 2600 + 260 * Math.sin(x / 1900) * Math.cos(z / 2300); for (const [L, half] of ways) for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], dx = q[0] - p[0], dz = q[1] - p[1], u = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - p[0] - dx * u, z - p[1] - dz * u), f = p[2] + (q[2] - p[2]) * u; h = Math.min(h, f + (2600 - f) * smooth(half, half + 1100, d)); } return h; }
const peak = (x, z) => { let h = low(x, z); for (const n of ['The Elder', 'The Widow']) { const [a, b, y] = PEAKS[n]; h = Math.max(h, y - Math.hypot(x - a, z - b) * 0.75); } const nb = Math.hypot(x - PEAKS['Nine Bells'][0], z - PEAKS['Nine Bells'][1]); return nb < 160 ? 1900 : h; };
const real = areaOf('peaks'), G0 = (x, z) => peak(wrap(x - MID), wrap(z - MID));
export const isReal = !!real, islands = real?.islands ?? Object.entries(PEAKS).map(([name, [x, z, y]]) => ({ name, kind: 'place', x: x + MID, z: z + MID, radius: 600, land: 600, peak: y, n: 0, place: true }));
export const G = real?.heightAt ?? G0;
export const between = real?.landBetween ?? ((a, b) => { const dx = wrap(b.x - a.x), dy = b.y - a.y, dz = wrap(b.z - a.z), n = Math.min(120, Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / 60))); for (let i = 1; i < n; i++) { const t = i / n; if (G0(a.x + dx * t, a.z + dz * t) > a.y + dy * t) return true; } return false; });
const around = Array.from({ length: 4 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), over = (p, x, z) => { for (let d = 60; d <= 420; d += 90) if (G0(p.x + x * d, p.z + z * d) > p.y + 25) return true; return false; };
export const walled = real?.walled ?? (p => around.some(([x, z]) => over(p, x, z) && over(p, -x, -z)));
export const it = real ?? { id: 'peaks', area: { id: 'peaks', name: 'The Highstair', places: [] }, heightAt: G0, landBetween: between, walled, onWater: () => false, islands, base: null, heights: { half: 20480, at: peak } };
export const scenery = () => ({ islands, base: null, area: it, heightAt: G, landBetween: between, onWater: it.onWater, walled, setSky() { return true; }, changeSky() { return true; }, prepareSky() {}, ropes: { put() {}, gone() {}, cut() {} } });
// flight and combat of a test: ground, walls; call the answer every frame before combat.update (what src/main.js does with a scrape)
export function lay(flight, combat, S) {
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false, it.area?.high); if (real) layRiver(it, flight, S); const rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign(dt => { now += dt; if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { rock, seen });
}
