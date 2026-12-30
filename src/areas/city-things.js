// What WORKS built in Halcyon (act 7): bridges, the Loop, the railway, landmarks, docks, ships and life. Where: city-works-plan.js (plain numbers; what of it is hit: city-works-solid.js). One file a place; missions reach it through game.scenery (docs/CITY-THINGS.md).
// The land and its streets are LAND's, the houses TOWERS', the Crown CROWN's, the quarters' light LAMPS' (src/city-light.js: `scenery.city.lights`, laid here if nobody has yet). Metres from the country's middle.
import { Fires } from '../delta-fires.js';
import { CityLight } from '../city-light.js';
import { SOLIDS, ready as solids, gone } from './city-works-solid.js';
import { Fine } from './city-fine.js';
export const PARTS = {
  bridges: async () => (await import('./city-bridges.js')).bridges,
  loop: async () => (await import('./city-things-ways.js')).loop, rail: async () => (await import('./city-things-ways.js')).rail,
  hall: async () => (await import('./city-things-town.js')).hall, tower: async () => (await import('./city-things-town.js')).tower, lady: async () => (await import('./city-things-town.js')).lady, mercy: async () => (await import('./city-things-town.js')).mercy, stadium: async () => (await import('./city-things-town.js')).stadium,
  pier: async () => (await import('./city-things-shore.js')).pier, bell: async () => (await import('./city-things-shore.js')).bell, light: async () => (await import('./city-things-shore.js')).light, landing: async () => (await import('./city-things-shore.js')).landing, airport: async () => (await import('./city-things-shore.js')).airport,
  docks: async () => (await import('./city-things-docks.js')).docks, candlesticks: async () => (await import('./city-things-docks.js')).candlesticks,
  life: async () => (await import('./city-life.js')).life,
};
export function* build(kit) {
  yield* ready(kit); for (const [name, get] of Object.entries(PARTS)) { let f = null; yield get().then(m => { f = m; }, e => console.warn('Halcyon without', name, e.message)); if (f) try { yield* f(kit); } catch (e) { console.error('A place in Halcyon fell over:', name, e); } yield; }
  yield* kit.fine.done();
}
// the systems the places lean on
export function* ready(kit) {
  const C = kit.scenery.city ??= {}; if (!C.lights) { const L = C.lights = new CityLight(); kit.each((camera, time, dt) => L.update(dt)); kit.later(() => L.reset()); }
  solids(); { const n = SOLIDS.length; kit.later(() => gone(n)); } kit.fine = new Fine(kit); yield; if (!kit.land.u) return;
  kit.fires ??= kit.scenery.fires ??= new Fires(kit); kit.each((camera, time, dt) => kit.fires.update(camera, time, dt)); yield;
}
