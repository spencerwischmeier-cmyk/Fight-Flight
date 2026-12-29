// What stands, floats, flies and burns in the Thousand Mouths (delta.js, things). Where: delta-things-plan.js (plain numbers). One file a place: delta-things-town.js, -camp.js (Lantern Island and Cutgrass), -temple.js, -works.js (behind the
// Long Veil); what moves, in src/delta-*.js: boats, fires, birds, people, lamps on the water. Missions reach it through game.scenery: boats, fires, herons, market, camp, cutgrass, temple, works (docs/DELTA-THINGS.md). Metres from the country's middle.
import { FALLS, levelAt } from './delta-shape.js';
import { Boats } from '../delta-boats.js';
import { Fires } from '../delta-fires.js';
import { Gleam } from '../delta-gleam.js';
import { market } from './delta-things-town.js';
import { camp, strip } from './delta-things-camp.js';
import { temple } from './delta-things-temple.js';
import { works } from './delta-things-works.js';
import { life } from './delta-life.js';

function* falls(kit) { for (const f of FALLS) kit.spray({ x: f.x, z: f.z + 110, y: levelAt(f.x, f.z + 260), wide: f.wide * 0.9, high: 60 + f.wide * 0.35 }); yield; }
export const PARTS = { falls, market, camp, strip, temple, works, life };
export function* build(kit) {
  yield* ready(kit); for (const f of Object.values(PARTS)) { yield* f(kit); yield; }
}
// what the places lean on: is it water there; the systems that move. (tools/deltathings.node.mjs calls it too)
export function* ready(kit) {
  const A = kit.land.A, W = {}; kit.wet = (x, z) => (A?.water ? A.water(x, z, W) > 0 : false) || kit.heightAt(x, z) <= 0; kit.night = () => (/night|deluge|aurora/.test(kit.lend.sky?.() ?? 'night') ? 1 : 0); if (!kit.land.u) return;      // (dark enough for sea-fire, fireflies and frogs: a storm by day lights the lamps, and is no night)
  kit.gleam = new Gleam(kit); kit.fires = kit.scenery.fires = new Fires(kit); const B = kit.scenery.boats = new Boats(kit); yield; yield* B.build(); yield;
  kit.gleam.moving(put => { for (const b of B.list) if (b.lamp > 0.02 && b.show && b.down < 0.3) put(b.x, b.y + 2.4, b.z, [1, 0.62, 0.28], 0.8, b.lamp, b.y); });
  kit.each((camera, time, dt) => { B.update(camera, time, dt); kit.fires.update(camera, time, dt); kit.gleam.update(camera); kit.scenery.herons?.update(camera, time, dt); });
}
