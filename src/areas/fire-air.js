// The air of Smokeholm (SMOKE, round 43): the mountain that can blow (src/eruption.js, src/eruption-look.js), steam where the lava meets the sea, ash that comes down. The country calls build(kit) as it builds its things.
import { VOLCANO, SMOKE, MID } from '../eruption.js';
import { game, on } from '../game.js';

// Steam and smoke that always stand there: [x, z, metres over the ground, what differs from a middling one]. Hissing Bay, the two Sisters
export const STAND = [
  [2600, 2050, 0, { high: 620, slow: 24, r0: 150, pale: 0.88, life: 85, k: 1 }], [2950, 2350, 0, { high: 430, slow: 20, r0: 95, pale: 0.90, life: 60, k: 1 }],
  [3000, -17200, 0, { high: 420, slow: 26, r0: 55, pale: 0.70, life: 75, k: 1 }], [6200, -17900, 0, { high: 340, slow: 26, r0: 45, pale: 0.62, life: 70, k: 1 }],
];
export function* build(kit) {
  const V = VOLCANO; V.heightAt = (x, z) => Math.max(0, kit.heightAt(x - MID, z - MID)); V.steams.length = 0; V.reset(); for (const [x, z, y, o] of STAND) V.steam({ x: x + MID, z: z + MID, y: Math.max(0, kit.heightAt(x, z)) + y, stays: true, ...o });
  kit.scenery.volcano = V; void SMOKE; const u = kit.land.u; if (!u) return; const far = game.combat?.jet?.far ?? game.jet?.far; if (!far) return;
  let look = null; yield import('../eruption-look.js').then(m => { look = new m.EruptionLook({ T: kit.THREE, far, group: kit.group, own: t => kit.use(t), volcano: V, sunDir: u.uSunDir }); }); yield;
  kit.later(on('begin', () => V.reset()) ?? (() => {}));
  kit.each((camera, time, dt) => { V.update(dt); look.see(camera, time); });
}
