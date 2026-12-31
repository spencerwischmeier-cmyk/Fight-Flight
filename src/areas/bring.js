// Where the countries meet the rest of the game: what the scenery lends them, who answers for the ground while one is up (`game.scenery` keeps its name and everything on it; what a country knows better it says itself), and what is
// drawn each frame in place of the home islands. Called once by scenery.js.
import { game, emit, on } from '../game.js';
import { installAreas, worldOf, AREAS } from './areas.js';
import { GreatLand } from './land.js';
import { MID, wrap } from './heights.js';
import { keepOut } from '../gorge.js';
import { grownAt } from '../reach.js';
import { layRiver } from '../river-run.js';

// The country as the radar and the big map show it: one small picture of all of it, lit from the north-west, clear where there is water
export function chartOf(it, land = null, n = 384) {
  if (typeof document === 'undefined') return null; const H = it.heights, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext?.('2d'); if (!g?.createImageData) return null;
  const img = g.createImageData(n, n), d = img.data, s = 2 * H.half / n, k = H.n / n, A = it.area, at = (i, j) => H.lo + H.step * H.near[Math.min(H.n - 1, Math.max(0, Math.round(j * k))) * H.n + Math.min(H.n - 1, Math.max(0, Math.round(i * k)))];
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    let h = at(i + 0.5, j + 0.5); if (A.grown) h = A.grown((i + 0.5) * s - H.half, (j + 0.5) * s - H.half, h); if (h < 1 || land?.wetAt?.((i + 0.5) * s - H.half, (j + 0.5) * s - H.half)) continue;      // (rivers as well)
    const l = Math.min(1.5, Math.max(0.35, 1 + ((h - at(i - 0.5, j + 0.5)) + (h - at(i + 0.5, j - 0.5))) / s * 1.6)), up = Math.min(1, h / 700);
    d[o] = (150 + 50 * up) * l; d[o + 1] = (148 + 34 * up) * l; d[o + 2] = (112 + 40 * up) * l; d[o + 3] = 150 + 60 * up; if (A.charts) A.charts((i + 0.5) * s - H.half, (j + 0.5) * s - H.half, h, l, d, o);      // (a country may have colors of its own there: black ground, a river of fire)
  }
  g.putImageData(img, 0, 0); return { x: MID, z: MID, radius: H.half, map: c };
}

export function bringAreas(lend) {
  const S = game.scenery, flight = game.flight, home = {}, names = ['islands', 'heightAt', 'landBetween', 'base', 'stoneAt', 'archNear', 'falls', 'lighthouses', 'harbour', 'towns', 'gorge', 'north', 'dust', 'area', 'walled', 'tops'];
  for (const n of names) home[n] = Object.getOwnPropertyDescriptor(S, n);
  const ground = flight.ground, walls = flight.walls, stands = flight.stands; let charted = null, scraped = -9, making = null, hurry = false; const extra = [];
  const answer = (it, land) => {
    flight.wet = null; flight.leafy = false; flight.eye = null; flight.stands = stands;
    for (const n of extra.splice(0)) delete S[n];
    for (const n of names) { delete S[n]; if (home[n]) Object.defineProperty(S, n, home[n]); }
    flight.ground = ground; flight.walls = walls; if (charted) charted.chart = null; charted = it; if (!it) return;
    it.chart = () => chartOf(it, land); const A = it.area, all = { x: MID, z: MID, radius: it.heights.half }, low = (x, z) => it.heightAt(x, z);
    const mine = { islands: it.islands, heightAt: it.heightAt, landBetween: it.landBetween, walled: it.walled, onWater: land?.wetAt && !A.levels ? (x, z) => land.wetAt(wrap(x - MID), wrap(z - MID)) : it.onWater, base: it.base, stoneAt: (x, y, z) => { const g = it.heightAt(x, z); return y > g && it.heightAt(x, z, y) > y; }, archNear: A.archNear ? (x, z) => A.archNear(x - MID, z - MID) : () => 0,
      falls: 0, lighthouses: [], harbour: null, towns: [], gorge: it.gorge ?? null, north: null, area: it, ...(A.scenery ?? {}), ...(land?.kit.scenery ?? {}) };      // (kit.scenery: what its things have to say to the missions, game.scenery.dust and the like)
    for (const n in mine) if (!names.includes(n)) { if (n in S) { console.error(`${A.name}: game.scenery.${n} is something else already`); delete mine[n]; continue; } extra.push(n); }      // (a new name for a thing that is known by it, `wet`, once made every aircraft black)
    for (const n in mine) Object.defineProperty(S, n, { value: mine[n], writable: true, enumerable: true, configurable: true });
    flight.ground = low;
    // what stands on the ground there, trees and houses: he is kept that much higher (flight.js, _needs). The houses of a city with streets (A.towers) hold him off by themselves
    const wx = v => wrap(v - MID); flight.stands = (x, z, g) => {
      const e = 12, slope = A.scatter ? Math.hypot(low(x + e, z) - low(x - e, z), low(x, z + e) - low(x, z - e)) / (2 * e) : 0, t = grownAt(A, wx(x), wx(z), g, slope), top = A.over && !A.towers ? A.over(wx(x), wx(z), g + 2) : 0;
      return Math.max(t > 0 ? t + 5 : 0, top > g ? top - g + 6 : 0);
    };
    // sheer rock holds him off sideways, as the walls of the gorge do (gorge.js)
    flight.walls = f => {
      const hit = keepOut(f, all, low, undefined, false, A.high ?? 700);
      if (hit && game.started && !game.combat?.player?.dead) { const now = performance.now() / 1000; if (now - scraped > 0.55) { scraped = now; game.combat?.emit?.('skim', Math.round(f.speed * 0.1), 'land'); } }
      return hit;
    };
    A.towers?.(it, flight, S);      // (a city: its walls hold him off, its roofs are ground: src/areas/city-solid.js)
    layRiver(it, flight, S);          // (and between the trees of its rivers they do: lower than on land, held off by the leaves. src/river-run.js)
  };
  const always = game.params?.get?.('area') || null;
  lend.calm = () => !hurry && !game.started && !!game.table?.on; const areas = game.areas = installAreas({ emit, hooks: { rough: id => id === always || !!game.params?.has?.('rough'), where: () => making?.where ?? '', share: () => (hurry ? 26 : 7),      // (milliseconds of a frame: he reads a briefing over it, or he has pressed Launch and waits)
    build: it => (making = new GreatLand(it, lend)), home: on => { lend.stand.show(on); if (on) lend.homeAgain?.(); }, answer } });
  // ---- when. A mission says where it is (`area`, none said: home). It is asked for as its briefing opens, and whoever presses Launch before it is there waits for the rest of it (missions.js, start: `areas.want`). A flight that is no
  // mission is over the home islands, unless it says otherwise (begin({ area })) or the page was started with ?area=; back at the menu the country stays, for the next mission is most likely there too.
  const ui = () => game.ui?.status; let read = null;
  Object.defineProperty(areas, 'hurry', { get: () => hurry });
  const there = id => { const a = AREAS.find(x => x.id === id); return !!a && (a.ready || !!(a.land && game.params?.has?.('rough'))); };      // (a country in the making is a mission's too, for who asks for it: ?rough in the address)
  areas.want = id => {
    const to = there(id ?? 'home') ? id ?? 'home' : 'home'; if (!areas.going && (areas.at === to || worldOf(areas.at) === worldOf(to))) { if (areas.at !== to) areas.go(to); return null; }
    const done = areas.go(to), say = ui(); hurry = true; const calm = () => { hurry = false; }; done.then(calm, calm); if (!say || worldOf(to) === 'home') return worldOf(to) === 'home' ? null : done;
    document.body.classList.add('holding'); say.textContent = 'Getting ready'; say.hidden = false; const tell = () => { if (!areas.busy) return; say.style.setProperty('--done', areas.busy.toFixed(2)); requestAnimationFrame(tell); }; tell();
    const end = () => { if (!game.started) { document.body.classList.remove('holding'); say.hidden = true; } }; done.then(end, end); return done;
  };
  on('frame', () => {
    if (game.started) { read = null; return; }
    const m = game.missions?.briefed ?? null; if (m === read) return; read = m; if (m && worldOf(areas.going ?? areas.at) !== worldOf(m.area ?? 'home') && there(m.area ?? 'home')) areas.go(m.area ?? 'home').catch(e => console.warn('The country did not come:', e));
  });
  on('begin', o => { if (o?.mode === 'mission') return; const to = o?.area ?? always ?? 'home'; if (worldOf(areas.going ?? areas.at) !== worldOf(to) && worldOf(to) === 'home') areas.go('home'); });
  return areas;
}
