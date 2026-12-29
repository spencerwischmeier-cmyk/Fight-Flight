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
const AMBER = [1, 0.62, 0.28], PAINT = [
  ['vec3 frame = TH(vec2(hs, 2.2)) < 0.72 ? vec3(0.62, 0.62, 0.60)', 'vec3 frame = TH(vec2(hs, 2.2)) < 0.12 ? vec3(0.30, 0.30, 0.27)'],
  ['vec2 cell1 = rk < 0.5 ? vec2(0.30, 0.22)', 'vec2 cell1 = rk < 0.5 ? vec2(0.13, 0.85)'],
  ['alb = mix(alb, rk < 0.5 ? vec3(0.19, 0.185, 0.175)', 'alb = mix(alb, rk < 0.5 ? vec3(0.085, 0.062, 0.036)'],
  // (tin that has lain in the rain for thirty years: sheets of every age side by side, rust along the seams and down from the ridge. Each roof was one flat colour, pink or green)
  ['(rk > 2.5 ? 0.90 : 0.66) + (rk > 2.5 ? 0.20 :', '(rk > 2.5 ? 0.56 : 0.66) + (rk > 2.5 ? 0.78 :'], ['0.8 * smoothstep(0.50, 0.70, 0.6 * run + 0.4 * big1 + 0.10 * hs)', '0.86 * smoothstep(0.43, 0.60, 0.5 * run + 0.3 * big1 + 0.20 * one * close1 + 0.10 * hs)'],
  ['if (rk < 2.5 && TH(vec2(hs, 3.1)) > 0.55) {', 'if (rk < 2.5 && TH(vec2(hs, 3.1)) > 2.0) {'],
];
export const PARTS = { falls, market, camp, strip, temple, works, life };
export function* build(kit) {
  yield* ready(kit); for (const f of Object.values(PARTS)) { yield* f(kit); yield; }
}
// what the places lean on: is it water there; the systems that move. (tools/deltathings.node.mjs calls it too)
export function* ready(kit) {
  const A = kit.land.A, W = {}; kit.wet = (x, z) => (A?.water ? A.water(x, z, W) > 0 : false) || kit.heightAt(x, z) <= 0; kit.night = () => (/night|deluge|aurora|moonless/.test(kit.lend.sky?.() ?? 'night') ? 1 : 0); if (!kit.land.u) return;      // (dark enough for sea-fire, fireflies and frogs: a storm by day lights the lamps, and is no night)
  // the towns' paint, as this country has it: no white sashes and no slate. Frames of dark wood, roofs of palm leaf in long strips, no window let into a roof
  { kit.look = () => { const look = kit.lend.builtLook(); let f = look.fragmentShader; if (f) for (const [a, b] of PAINT) { if (!f.includes(a)) console.warn('The paint of the towns has changed:', a.slice(0, 40)); f = f.replace(a, b); } look.fragmentShader = f; return look; }; if (!kit._mat) kit._mat = kit.use(new kit.THREE.ShaderMaterial(kit.look())); }
  kit.gleam = new Gleam(kit); kit.fires = kit.scenery.fires = new Fires(kit); const B = kit.scenery.boats = new Boats(kit); yield; yield* B.build(); yield;
  kit.gleam.moving(put => { for (const b of B.list) if (b.lamp > 0.02 && b.show && b.down < 0.3) put(b.x, b.y + 2.4, b.z, AMBER, 0.8, b.lamp, b.y); });
  kit.each((camera, time, dt) => { B.update(camera, time, dt); kit.fires.update(camera, time, dt); kit.gleam.update(camera); kit.scenery.herons?.update(camera, time, dt); });
}
