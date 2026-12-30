// Halcyon, the country of act 7: a great city on a bay. The plan of it city-plan.js, its shape city-shape.js, what lies on the ground city-ground.js, city-map.js, the quays, lamps and the water's mirror city-quays.js, city-water.js (all LAND's); its skies and its air city-sky.js,
// city-air.js, its lights src/city-light.js (LAMPS); the houses city-towers.js, city-solid.js (TOWERS); bridges, landmarks, docks and life city-things.js, city-works-solid.js (WORKS); what hangs over it src/crown-far.js (CROWN). docs/AREAS.md has its map.
// Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { game } from '../game.js';
import { height, far, PLACES } from './city-shape.js';
import { BASE, AVENUES, LOOP, RIVER, shore, street } from './city-plan.js';
import { groundOf } from './city-ground.js';
import { SKY } from './city-sky.js';
import { CityLight } from '../city-light.js';
import { over as housesOver, fly as towers } from './city-solid.js';
import { over as thingsOver } from './city-works-solid.js';
/** the city's light, quarter by quarter: `game.scenery.city.lights` */
export const LIGHTS = new CityLight();

// (what builds in it: each file has `build(kit)`, a function, a promise or a generator. One that is not there yet, or fails, leaves the rest standing)
const PARTS = [() => import('./city-quays.js'), () => import('./city-towers.js'), () => import('./city-things.js'), () => import('./city-air.js'), () => import('./city-water.js'), () => import('../crown-far.js')];
export const AREA = {
  id: 'city', name: 'Halcyon', size: 40960, cell: 20, range: [-80, 1700],
  height, far, ...groundOf(), uniforms: { ...LIGHTS.uniforms, uCityMap: { value: null }, uCityFar: { value: null }, uCityLamp: { value: 1 }, uCityWet: { value: 0 }, uCityShade: { value: null }, uCityShadeOn: { value: 0 } },
  over: (x, z, y) => Math.max(housesOver(x, z, y), thingsOver(x, z, y)), towers,
  sky: SKY, silt: [0.016, 0.030, 0.034], rim: 'land', high: 1700, even: 0.40, brink: -1.5,
  places: PLACES, base: BASE, ways: [{ kind: 'river', line: RIVER.points }, { kind: 'road', line: [...LOOP.points, LOOP.points[0]].map(p => [p[0], p[1]]) }, ...AVENUES.map(a => ({ kind: 'road', line: [[a.x0, a.z0], [a.x1, a.z1]] }))],
  // (on the radar and the big map: streets pale, blocks grey, parks and hills green)
  charts: (x, z, h, l, d, o) => { const c = x > -3900 && x < 5500 && z > -6000 && z < 0 && street(x, z) > 0 ? [196, 190, 176] : h > 60 || z < -14000 || Math.abs(x) > 13000 ? [104, 122, 88] : [128, 130, 132], k = l; d[o] = c[0] * k; d[o + 1] = c[1] * k; d[o + 2] = c[2] * k; d[o + 3] = 205; },
  scenery: { city: { lights: LIGHTS } },
  things: function* (kit) { (kit.scenery.city = AREA.scenery.city).lights = LIGHTS; for (const part of PARTS) { let it = null; yield part().then(m => { it = m; }, e => console.warn('Halcyon without a part of it:', e.message)); if (!it?.build) continue; try { const b = it.build(kit); if (b?.then) yield b; else if (b?.next) yield* b; } catch (e) { console.error('A part of Halcyon fell over:', e); } yield; }
    // (the towers' shade lies on the ground too: their picture, src/areas/city-shade.js; and how wet the streets are)
    const U = kit.land.u, C = kit.scenery.city, W = AREA.uniforms.uCityWet; if (U) kit.each(() => { const s = C?.shade; if (s) { U.uCityShade.value = s.tex; U.uCityShadeOn.value = s.on.value; } LIGHTS.uniforms.uCityNight.value = LIGHTS.night; W.value += (Math.min(1, 1.4 * (game.scenery?.rain ?? 0)) - W.value) * 0.02; }); },
};
