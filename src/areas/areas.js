// Eight countries, one of them up at a time (docs/AREAS.md). This file is `game.areas`: which there are, which is up, how one goes to another; and `areaOf(id)`, the same questions asked of a country without a page
// (a mission's stand-ins in Node, the table before the country is made). How one is drawn is land.js and what it brings.
import { Heights, MID, wrap } from './heights.js';
import { AREA as desert } from './desert.js';
import { AREA as delta } from './delta.js';
import { AREA as peaks } from './peaks.js';
import { AREA as fire } from './fire.js';
import { AREA as city } from './city.js';
import { AREA as charter } from './charter.js';

// (`ready`: a player can be sent there; one with `land` that is not ready yet is seen with ?area=<id> only)
export const AREAS = [
  { id: 'home', act: 1, name: 'The home islands', line: 'Green islands in a sunset sea.', ready: true },
  { id: 'north', act: 2, name: 'Hoarfell', line: 'Snow, a fjord, and ice adrift under the northern lights.', ready: true },
  { id: 'desert', act: 3, name: 'The Cinnabar', line: 'Red canyons, dunes and a salt flat, and oil under all of it.', ready: true, land: desert },
  { id: 'delta', act: 4, name: 'The Thousand Mouths', line: 'Jungle, brown rivers and warm rain.', ready: true, land: delta },
  { id: 'peaks', act: 5, name: 'The Highstair', line: 'Deep valleys, dams, and passes above the clouds.', ready: true, land: peaks },
  { id: 'fire', act: 6, name: 'Smokeholm', line: 'Volcano islands, black sand and ash.', ready: true, land: fire },
  { id: 'city', act: 7, name: 'Halcyon', line: 'A great city on a bay, lit all night.', ready: true, land: city },
  { id: 'charter', act: 8, name: 'The Charterlands', line: 'Factories, railways and wide autumn plains.', ready: false, land: charter },
];
// Hoarfell lies in the far corner of the home islands' own world: one and the same land
export const worldOf = id => (id === 'north' ? 'home' : id);

// A country asked without a page. x and z are the world's metres, as everywhere in the game (the country's middle is 32768, 32768). null for home and for those that are not made yet
const known = new Map();
export function areaOf(id) {
  const A = AREAS.find(a => a.id === id)?.land; if (!A) return null;
  let it = known.get(id); if (it) return it;
  const heights = new Heights(A), raw = (x, z) => heights.at(x - MID, z - MID), over = A.over ? (x, z, y) => A.over(wrap(x - MID), wrap(z - MID), y) : null;
  // metres of ground over the water, 0 on it. With a height as well: what stands clear of the ground (an arch: the country's `over(x, z, y)`, the height of its top for who is inside its stone, else 0) counts too
  const under = A.under ? (x, z, y) => A.under(wrap(x - MID), wrap(z - MID), y) : null;          // (the floor of a hall in a mountain, for what is inside it; else null: src/areas/delta-cave.js)
  // (lakes that can sink: AREA.levels, [{ inside(x, z), y, box }]: the land has their beds, the water stands over it as high as it stands just now)
  const L = A.levels ?? null, lakeOver = (x, z, h) => { x = wrap(x - MID); z = wrap(z - MID); for (let i = 0; i < L.length; i++) { const l = L[i], b = l.box; if (h < l.y && (!b || (x > b[0] && x < b[2] && z > b[1] && z < b[3])) && l.inside(x, z)) return l.y; } return h; };
  const heightAt = (x, z, y) => { if (under) { const u = under(x, z, y); if (u !== null) return u; } let h = heights.at(x - MID, z - MID); if (A.grown) h = A.grown(wrap(x - MID), wrap(z - MID), h); if (L) h = lakeOver(x, z, h); if (over && y !== undefined && y > h) { const o = over(x, z, y); if (o > h) return o; } return h > 0 ? h : 0; };
  const TOP = (A.range?.[1] ?? 1848);
  // is there ground, or stone, in the way of the straight line between two points?
  const landBetween = (a, b) => {
    const dx = wrap(b.x - a.x), dy = b.y - a.y, dz = wrap(b.z - a.z), len = Math.hypot(dx, dy, dz); if (Math.min(a.y, b.y) > TOP) return false;
    const n = Math.min(160, Math.max(2, Math.ceil(len / 45)));
    for (let i = 1; i < n; i++) { const t = i / n, y = a.y + dy * t; if (y < TOP && heightAt(a.x + dx * t, a.z + dz * t, y) > y) return true; }
    return false;
  };
  // is he down between sheer walls (p: { x, y, z })? Rock over his head by twenty-five metres and more within four hundred to one side, and to the other: there it holds him off sideways and does not lift him over its rim (main.js, flight.rocky)
  const WAYS = Array.from({ length: 4 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), over1 = (p, x, z) => { for (let d = 60; d <= 420; d += 90) if (heights.at(p.x - MID + x * d, p.z - MID + z * d) > p.y + 25) return true; return false; };
  const walled = p => { if (A.hold && A.under(wrap(p.x - MID), wrap(p.z - MID)) !== null) return true; if (p.y - heights.at(p.x - MID, p.z - MID) > 320) return false; for (const [x, z] of WAYS) if (over1(p, x, z) && over1(p, -x, -z)) return true; return false; };
  // is it water there: the sea, or a river of the country that lies higher (AREA.water)?
  const W = {}, onWater = (x, z) => (L && (() => { const h = heights.at(x - MID, z - MID); return lakeOver(x, z, h) > h; })() ? true : A.water ? A.water(wrap(x - MID), wrap(z - MID), W) > 0 || heights.at(x - MID, z - MID) <= 0 : (A.grown ? A.grown(wrap(x - MID), wrap(z - MID), heights.at(x - MID, z - MID)) : heights.at(x - MID, z - MID)) <= 0);
  // its places, in the form the islands of home have (a mission's goal: { island: 'Ninewells' })
  const islands = A.places.map(p => { const x = p.x + MID, z = p.z + MID; return { name: p.name, kind: p.kind ?? 'place', x, z, radius: p.radius, n: 0, land: p.land ?? p.radius, peak: p.peak ?? Math.round(heights.at(p.x, p.z)), place: true }; });
  // an airfield of ours, if there is one: { name, x, z (metres from the middle), heading, length }
  const B = A.base ?? null, base = B ? { x: B.x + MID, z: B.z + MID, y: B.height ?? heights.at(B.x, B.z), height: B.height ?? heights.at(B.x, B.z), heading: B.heading ?? 0, island: B.name, length: B.length ?? 1200, parts: B.parts ?? [] } : null;
  known.set(id, it = { id, area: A, heights, raw, heightAt, landBetween, walled, onWater, islands, base });
  return it;
}

// ---- game.areas. `hooks` is what the scenery lends (scenery.js): { build(it): what draws a country, a thing with making() (a generator, stopping for breath), show(on), gone(); home(on): the home islands in or out;
// answer(it or null): who answers for the ground; laid(): the light has to be laid on it }
export function installAreas({ emit, hooks, now = () => performance.now(), each = f => requestAnimationFrame(f) }) {
  let at = 'home', busy = 0, up = null, turn = 0, going = null;
  const steps = { n: 0, ms: 0, longest: 0, at: 0 };         // (how the last country was made: the longest single step, and how far along it was)
  const list = AREAS.map(({ land, ...a }) => a);
  // the frames between which it is made: so many milliseconds of each (behind a page that covers the world there is time for more)
  const carry = (it, mine) => new Promise((done, no) => {
    const go = () => {
      if (mine !== turn) { done(false); return; }
      const t = now(); let r;
      try { let a = t, b; do { r = it.next(); b = now(); if (b - a > steps.longest) { steps.longest = b - a; steps.at = busy; } if (steps.list && b - a > 4) steps.list.push([+(b - a).toFixed(1), +busy.toFixed(3), hooks.where?.() ?? '']); steps.n++; steps.ms += b - a; a = b; } while (!r.done && !(r.value instanceof Promise) && a - t < (hooks.share?.() ?? 5)); } catch (e) { no(e); return; }
      if (r.value instanceof Promise && !r.done) { r.value.then(() => each(go), no); return; }
      if (typeof r.value === 'number') busy = Math.min(0.99, Math.max(busy, r.value));
      if (r.done) done(true); else each(go);
    }; go();
  });
  const drop = () => { if (!up) return; const u = up; up = null; hooks.answer(null); u.gone(); };
  const go = id => {
    const A = AREAS.find(a => a.id === id); if (!A?.ready && !(A?.land && hooks.rough?.(id))) return Promise.reject(new Error(`No such country: ${id}`));
    if (going && going.id === id) return going.done;
    if (!going && at === id) return Promise.resolve(id);
    const mine = ++turn; busy = 0.01; steps.n = steps.ms = steps.longest = steps.at = 0;
    const done = (async () => {
      const world = worldOf(id);
      if (world === 'home') { drop(); hooks.home(true); }
      else if (up?.id !== world) {
        drop(); const it = areaOf(id), land = hooks.build(it); land.id = id; emit('area:going', it.area);
        let ok = false; try { ok = await carry(land.making(), mine); } finally { if (!ok) land.gone(); }
        if (!ok) return going?.done ?? at;                    // (somebody has asked for another country meanwhile)
        hooks.home(false); up = land; hooks.answer(it, land); land.show(true);
      }
      at = id; busy = 0; if (mine === turn) going = null; emit('area:change', id); return id;
    })().catch(e => { if (mine === turn) { going = null; busy = 0; if (!up) { hooks.home(true); hooks.answer(null); at = 'home'; } } throw e; });
    going = { id, done }; return done;
  };
  return { list, go, get at() { return at; }, get busy() { return busy; }, get up() { return up; }, get going() { return going?.id ?? null; }, steps, areaOf };
}
