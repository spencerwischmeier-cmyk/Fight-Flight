// Smokeholm, the country of act 6: volcano islands, black sand, rivers of lava, ash. Its shape is fire-shape.js, fire-wear.js, fire-lines.js; what lies on it fire-ground.js; the lava fire-lava.js, fire-hot.js (all LAND's); its skies and its air
// fire-sky.js, fire-air.js (SMOKE); what stands and lives there fire-things.js (WORKS). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { on, game } from '../game.js';      // (not by import(): the joined files know no other way to it, tools/join.mjs)
import { height, far, Shape, PLACES, STOKERS, EYELET, LAVA, NEWBORN, BORN, newborn, grown } from './fire-shape.js';
import { groundOf } from './fire-ground.js';
import { SKY } from './fire-sky.js';
import { lava, uniforms } from './fire-lava.js';
import { over } from './fire-rocks-shape.js';
import { VOLCANO } from '../eruption.js';
import { over as thingsOver } from './fire-solid.js';

// (what builds in it: each file has `build(kit)`, a function, a promise or a generator. One that is not there yet, or fails, leaves the rest standing)
const PARTS = [() => import('./fire-lava.js'), () => import('./fire-rocks.js'), () => import('./fire-gates.js'), () => import('./fire-things.js'), () => import('./fire-air.js'), () => import('../bellows-far.js')];
export const AREA = {
  id: 'fire', name: 'Smokeholm', size: 40960, cell: 20, range: [-80, 2200],
  height, far, shape: Shape, ...groundOf(), uniforms: { ...uniforms, uBorn: BORN }, grown, growing: { x: NEWBORN.x, z: NEWBORN.z, r: NEWBORN.far, low: NEWBORN.bank, get k() { return BORN.value.w; } },
  sky: SKY, rim: 'sea', high: 2200, even: 0.40, over: (x, z, y) => Math.max(over(x, z, y), thingsOver(x, z, y)),
  tall: [...STOKERS.map(([x, z, w]) => [x, z, w * 1.5]), [EYELET.pillar[0], EYELET.pillar[1], EYELET.pillar[2] * 1.5]],
  places: PLACES, ways: LAVA.filter(L => L.open === 1).map(L => ({ kind: 'river', line: L.line.map(p => [p[0], p[1]]) })),
  // (on the radar and the big map: black ground, one green island, and where the fire runs)
  charts: (x, z, h, l, d, o) => { const up = Math.min(1, h / 1500), green = x < -9400 && z > 8900, pale = x < -12600 && z < -10000, hot = !green && !pale && lava.at(x, z) > 0.35; const c = hot ? [255, 118, 34] : green ? [104, 132, 78] : pale ? [198, 190, 170] : [86 + 60 * up, 82 + 58 * up, 82 + 56 * up], k = hot ? 1 : l; d[o] = c[0] * k; d[o + 1] = c[1] * k; d[o + 2] = c[2] * k; d[o + 3] = hot ? 255 : 165 + 60 * up; },
  scenery: { hot: lava.hot, lava, newborn, volcano: VOLCANO },
  things: function* (kit) {
    // (the island that is born in mission 55 stands from 56 on, and in a free flight once he has seen it rise; in 55 itself the mission has it in hand)
    { const AFTER = ['on-the-hour', 'the-curtain', 'dry-lightning', 'falling-weather', 'the-bellows'], seen = () => !!game.missions?.list?.find?.(m => m.id === 'born-at-noon')?.best, set = id => { if (id !== 'born-at-noon') newborn.set(id ? (AFTER.includes(id) ? 1 : 0) : seen() ? 1 : 0); }; set(game.missions?.run?.mission?.id ?? null);
      const off = [on('mission:start', m => set(m?.id)), on('begin', o => { if (o?.mode !== 'mission') set(null); })]; kit.later(() => { for (const f of off) f?.(); newborn.set(0); }); }
    for (const part of PARTS) { let it = null; yield part().then(m => { it = m; }, e => console.warn('Smokeholm without a part of it:', e.message)); if (!it?.build) continue; try { const b = it.build(kit); if (b?.then) yield b; else if (b?.next) yield* b; } catch (e) { console.error('A part of Smokeholm fell over:', e); } yield; }
  },
};
