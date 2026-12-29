// The Thousand Mouths for the tests of the fourth act: the true country (src/areas/areas.js, areaOf('delta')) as the page asks it, its rivers with their trees (src/river-run.js) laid on a jet of the tests as the page lays them on the real one.
import { areaOf } from '../src/areas/areas.js';
import { keepOut } from '../src/gorge.js';
import { layRiver } from '../src/river-run.js';
import { Scrape } from '../src/scrape.js';
export const it = areaOf('delta'), MID = 32768, islands = it.islands, G = it.heightAt, between = it.landBetween, isReal = true;
export const scenery = () => ({ islands, base: null, area: it, heightAt: G, landBetween: between, onWater: it.onWater, walled: it.walled, setSky() { return true; }, changeSky() { return true; }, prepareSky() {}, ropes: { put() {}, gone() {}, cut() {} } });          // (ropes: there, so that they are in the way)
// flight and combat of a test: ground, walls, water; call the answer every frame before combat.update (what src/main.js does with a scrape)
export function lay(flight, combat, S) {
  flight.ground = combat.ground = G; combat.landBetween = between; const all = { x: MID, z: MID, radius: it.heights.half }; flight.walls = f => keepOut(f, all, G, 40, false); const R = layRiver(it, flight, S), rock = new Scrape(); let n = 0, now = 0; const seen = { touch: 0, grind: 0, crash: 0, cost: 0 };
  return Object.assign((dt) => { now += dt; if (n++ % 6 === 0) flight.rocky = rock.judge(!!S.walled(flight.pos), now); if (combat.player.dead) return; const w = rock.step(dt, flight, G); if (w) seen[w]++; if (w === 'crash') combat._hurt(100, 'crash'); else if (rock.cost) { seen.cost += rock.cost; combat._hurt(rock.cost * combat.level.hit * combat.up.hit, 'rock'); } }, { R, rock, seen });
}
