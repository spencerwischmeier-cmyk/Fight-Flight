// What stands, hangs, walks and is heard in the Highstair (act 5). Where: peaks-things-plan.js (plain numbers). One file a place: peaks-things-foot.js (Stairfoot), -ledge.js (Underledge, Overwater), -bells.js (Nine Bells), -halt.js (High Halt),
// -rope.js (Ironside and the ropeway), peaks-life.js (roads, people, animals, smoke, what is heard). Missions reach it through game.scenery: stairfoot, underledge, overwater, bells, halt, ropeway, lanterns, road, fires, birds (docs/PEAKS-THINGS.md).
// The line and what runs on it are RAIL's (peaks-rail.js), the dams STEPS' (peaks-dams.js). Metres from the country's middle.
import { Fires } from '../delta-fires.js';
import { Gleam } from '../delta-gleam.js';
import { LINE, BOXES } from './peaks-line.js';
import { SOLIDS, gone } from './peaks-solid.js';
import { foot } from './peaks-things-foot.js';
import { underledge, overwater } from './peaks-things-ledge.js';
import { monastery } from './peaks-things-bells.js';
import { ironside, ropeway } from './peaks-things-rope.js';
import { halt } from './peaks-things-halt.js';
import { life } from './peaks-life.js';
export const PARTS = { foot: kit => foot(kit, kit.line), underledge, overwater, bells: monastery, halt, ironside, ropeway, life };
export function* build(kit) { yield* ready(kit); for (const f of Object.values(PARTS)) { yield* f(kit); yield; } }
// the systems the places lean on
export function* ready(kit) {
  kit.night = () => (/night|moonless|lantern|blizzard/.test(kit.lend.sky?.() ?? 'night') ? 1 : 0); { const n = SOLIDS.length; kit.later(() => gone(n)); } kit.wet = () => false; kit.line = { ...LINE, BOXES }; if (!kit.land.u) return;
  kit.gleam = new Gleam(kit); kit.fires = kit.scenery.fires = new Fires(kit); yield;
  kit.each((camera, time, dt) => { kit.fires.update(camera, time, dt); kit.gleam.update(camera); });
}
