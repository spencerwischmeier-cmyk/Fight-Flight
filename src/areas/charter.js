// The Charterlands, the country of act 8, and the last: autumn plains in strips, a forest, a river, railways, the Charter's capital. The plan of it charter-plan.js, its shape charter-shape.js, what lies on the ground charter-ground.js, what grows charter-forest.js, signs in the
// fields charter-signs.js (all LAND's); its skies and its air charter-sky.js, charter-air.js (SKIES); the capital and the villages charter-city.js (SIGNET); factory, railways, life charter-works.js (WORKS); the Plinth charter-plinth.js (COUNT). docs/AREAS.md has its map.
// Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, far, water, mist, treesAt, PLACES } from './charter-shape.js';
import { BASE, ROADS, RAILS, QUILL } from './charter-plan.js';
import { groundOf, UNIFORMS, hedgeWhere, woodWhere } from './charter-ground.js';
import { LOOKS } from './charter-forest.js';
import { SKY, MIST_BY } from './charter-sky.js';
<<<<<<< HEAD
import { over, fly } from './charter-solid.js';
import { under, hold, window as mouth } from './charter-line-solid.js';      // (the Line, which is flown through: WORKS)

// (what builds in it: each file has `build(kit)`, a function, a promise or a generator. One that is not there yet, or fails, leaves the rest standing)
const PARTS = [['the ground', () => import('./charter-ground.js').then(m => ({ build: m.maps }))], ['poplars', () => import('./charter-forest.js').then(m => ({ build: m.poplars }))], ['signs', () => import('./charter-signs.js')],
  ['the air', () => import('./charter-air.js')], ['the capital', () => import('./charter-city.js')], ['the works', () => import('./charter-things.js')], ['the Plinth', () => import('./charter-plinth.js')]];
=======
import { lay } from './charter-houses.js';
import { over, fly } from './charter-solid.js';
import { WIND } from '../wind.js';
lay(height);          // (the capital and the villages are solid, in Node too; laid when the first one asks)

// (what builds in it: each file has `build(kit)`, a function, a promise or a generator. One that is not there yet, or fails, leaves the rest standing)
const PARTS = [['the ground', () => import('./charter-ground.js').then(m => ({ build: m.maps }))], ['poplars', () => import('./charter-forest.js').then(m => ({ build: m.poplars }))], ['the capital', () => import('./charter-city.js')], ['signs', () => import('./charter-signs.js')],
  ['the air', () => import('./charter-air.js')], ['the Fences', () => import('./charter-fences.js')], ['the works', () => import('./charter-works.js')], ['the Plinth', () => import('./charter-plinth.js')]];
>>>>>>> r45-land
export const AREA = {
  id: 'charter', name: 'The Charterlands', size: 40960, cell: 20, range: [-20, 1240], height, far, woodHigh: treesAt, over, towers: fly,
  ...groundOf(), uniforms: UNIFORMS, looks: LOOKS, water, river: { colour: [0.030, 0.040, 0.040], foam: [0.42, 0.43, 0.42], trees: 5 },
  mist, mistHigh: 42, mistThick: 0.0064, mistBy: MIST_BY, sky: SKY, rim: 'land', even: 0.5, brink: -1.5,
  places: PLACES, base: BASE, ways: [{ kind: 'river', line: QUILL.line.concat(QUILL.eastLine).map(p => [p[0], p[1]]) }, ...ROADS.map(r => ({ kind: 'road', line: [[r.x0, r.z0], [r.x1, r.z1]] })), ...RAILS.map(r => ({ kind: 'rail', line: r.line.filter((p, i) => i % 8 === 0 || i === r.line.length - 1).map(p => [p[0], p[1]]) }))],
  scatter: [
    { kind: 'wood8', per: 11.5, size: [11, 20], reach: 1200, where: woodWhere }, { kind: 'great8', per: 38, size: [20, 30], reach: 2900, where: (x, z) => 0.55 * woodWhere(x, z) }, { kind: 'hedge8', per: 10, size: [4, 8], reach: 900, where: hedgeWhere },
  ],
<<<<<<< HEAD
  over, towers: fly, under, hold, window: mouth, scenery: {},
  things: function* (kit) { for (const [name, part] of PARTS) { let it = null; yield part().then(m => { it = m; }, e => console.warn(`The Charterlands without ${name}:`, e.message)); if (!it?.build) continue; try { const b = it.build(kit); if (b?.then) yield b; else if (b?.next) yield* b; } catch (e) { console.error(`${name}: this part of the Charterlands fell over:`, e); } yield; }
    kit.each(() => { const s = kit.lend.sky?.(); UNIFORMS.uFrost8.value += ((s === 'firstfrost' ? 1 : 0) - UNIFORMS.uFrost8.value) * 0.05; const W = kit.scenery.wind; if (W) { UNIFORMS.uWind8.value.x = W.x ?? 1; UNIFORMS.uWind8.value.y = W.z ?? 0; } }); },
=======
  things: function* (kit) { kit.scenery.charter = {}; for (const [name, part] of PARTS) { let it = null; yield part().then(m => { it = m; }, e => console.warn(`The Charterlands without ${name}:`, e.message)); if (!it?.build) continue; try { const b = it.build(kit); if (b?.then) yield b; else if (b?.next) yield* b; } catch (e) { console.error(`${name}: this part of the Charterlands fell over:`, e); } yield; }
    kit.each((camera, time, dt) => { const s = kit.lend.sky?.(), w = UNIFORMS.uWind8.value, g = (0.8 + 0.5 * WIND.gust) * 2.1 * dt; w.x = (w.x + WIND.x * g) % 630; w.y = (w.y + WIND.z * g) % 630;      // (how far the wind has carried the waves in the barley: 630 m, and they are where they began)
      UNIFORMS.uFrost8.value += ((s === 'firstfrost' ? 1 : 0) - UNIFORMS.uFrost8.value) * 0.05; { const S = kit.scenery.charter?.shade?.uniforms; if (S) { UNIFORMS.uSigShade.value = S.uSigShade.value; UNIFORMS.uSigShadeOn.value = S.uSigShadeOn.value; } } }); },
>>>>>>> r45-land
};
