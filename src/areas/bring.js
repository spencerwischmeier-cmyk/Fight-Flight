// Where the countries meet the rest of the game: what the scenery lends them, who answers for the ground while one is up (`game.scenery` keeps its name and everything on it; what a country knows better it says itself), and what is
// drawn each frame in place of the home islands. Called once by scenery.js.
import { game, emit } from '../game.js';
import { installAreas } from './areas.js';
import { GreatLand } from './land.js';
import { MID } from './heights.js';
import { keepOut } from '../gorge.js';

// The country as the radar and the big map show it: one small picture of all of it, lit from the north-west, clear where there is water
export function chartOf(it, n = 384) {
  if (typeof document === 'undefined') return null; const H = it.heights, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext?.('2d'); if (!g?.createImageData) return null;
  const img = g.createImageData(n, n), d = img.data, s = 2 * H.half / n, k = H.n / n, at = (i, j) => H.lo + H.step * H.near[Math.min(H.n - 1, Math.max(0, Math.round(j * k))) * H.n + Math.min(H.n - 1, Math.max(0, Math.round(i * k)))];
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    const h = at(i + 0.5, j + 0.5); if (h < 1) continue; const l = Math.min(1.5, Math.max(0.35, 1 + ((h - at(i - 0.5, j + 0.5)) + (h - at(i + 0.5, j - 0.5))) / s * 1.6)), up = Math.min(1, h / 700);
    d[o] = (150 + 50 * up) * l; d[o + 1] = (148 + 34 * up) * l; d[o + 2] = (112 + 40 * up) * l; d[o + 3] = 150 + 60 * up;
  }
  g.putImageData(img, 0, 0); return { x: MID, z: MID, radius: H.half, map: c };
}

export function bringAreas(lend) {
  const S = game.scenery, flight = game.flight, home = {}, names = ['islands', 'heightAt', 'landBetween', 'base', 'stoneAt', 'archNear', 'falls', 'lighthouses', 'harbour', 'towns', 'gorge', 'north', 'dust', 'area'];
  for (const n of names) home[n] = Object.getOwnPropertyDescriptor(S, n);
  const ground = flight.ground, walls = flight.walls; let scraped = -9; const extra = [];
  const answer = (it, land) => {
    for (const n of extra.splice(0)) delete S[n];
    for (const n of names) { delete S[n]; if (home[n]) Object.defineProperty(S, n, home[n]); }
    flight.ground = ground; flight.walls = walls; if (!it) return;
    it.chart ??= () => chartOf(it); const A = it.area, all = { x: MID, z: MID, radius: it.heights.half }, low = (x, z) => it.heightAt(x, z);
    const mine = { islands: it.islands, heightAt: it.heightAt, landBetween: it.landBetween, base: it.base, stoneAt: (x, y, z) => { const g = it.heightAt(x, z); return y > g && it.heightAt(x, z, y) > y; }, archNear: A.archNear ? (x, z) => A.archNear(x - MID, z - MID) : () => 0,
      falls: 0, lighthouses: [], harbour: null, towns: [], gorge: it.gorge ?? null, north: null, area: it, ...(A.scenery ?? {}), ...(land?.kit.scenery ?? {}) };      // (kit.scenery: what its things have to say to the missions, game.scenery.dust and the like)
    for (const n in mine) if (!names.includes(n)) extra.push(n);
    for (const n in mine) Object.defineProperty(S, n, { value: mine[n], writable: true, enumerable: true, configurable: true });
    flight.ground = low;
    // sheer rock holds him off sideways, as the walls of the gorge do (gorge.js)
    flight.walls = f => {
      const hit = keepOut(f, all, low, 40, false);
      if (hit && game.started && !game.combat?.player?.dead) { const now = performance.now() / 1000; if (now - scraped > 0.55) { scraped = now; game.combat?.emit?.('skim', Math.round(f.speed * 0.1), 'land'); } }
      return hit;
    };
  };
  const areas = game.areas = installAreas({ emit, hooks: { build: it => new GreatLand(it, lend), home: on => lend.stand.show(on), answer } });
  return areas;
}
