// What stands, floats and lives in Smokeholm (act 6). Where: fire-things-plan.js (plain numbers). One file a place: fire-things-works.js (the three foundries, the Rows), -quay.js (Hammer Quay, Kiln, the batteries, the road and the buckets), -hearth.js (cranes, lifts and
// pipes round the Bellows), -greyling.js (Greyling, the Perch), fire-life.js (birds, sheep, seals, lorries, what is heard). Missions reach it through game.scenery: works, rows, quay, kiln, hearth, greyling, perch, batteries, fires, birds, flotilla (docs/FIRE-THINGS.md).
// The land and its lava are LAND's, the smoke of the mountain SMOKE's, the Bellows FORGE's. Metres from the country's middle.
import { Fires } from '../delta-fires.js';
import { Gleam } from '../delta-gleam.js';
import { Fleet } from '../fire-fleet.js';
import { AshWalls } from '../ash-walls.js';
import { SOLIDS, gone } from './fire-solid.js';
import { shapes } from './fire-kit.js';
export const PARTS = {
  works: async () => (await import('./fire-things-works.js')).works, rows: async () => (await import('./fire-things-works.js')).rows,
  greyling: async () => (await import('./fire-things-greyling.js')).greyling, perch: async () => (await import('./fire-things-greyling.js')).perch,
  quay: async () => (await import('./fire-things-quay.js')).quay, kiln: async () => (await import('./fire-things-quay.js')).kiln, batteries: async () => (await import('./fire-things-quay.js')).batteries, road: async () => (await import('./fire-things-quay.js')).road,
  hearth: async () => (await import('./fire-things-hearth.js')).hearth, life: async () => (await import('./fire-life.js')).life,
};
export function* build(kit) { yield* ready(kit); for (const [name, get] of Object.entries(PARTS)) { let f = null; yield get().then(m => { f = m; }, e => console.warn('Smokeholm without', name, e.message)); if (f) try { yield* f(kit); } catch (e) { console.error('A place in Smokeholm fell over:', name, e); } yield; } yield* shapes(kit).pooled('Smokeholm, roads and huts', 9000); }
// the systems the places lean on
export function* ready(kit) {
  { const n = SOLIDS.length; kit.later(() => gone(n)); } kit.wet = (x, z) => kit.heightAt(x, z) < 0; if (!kit.land.u) return;
  kit.gleam = new Gleam(kit); kit.fires = kit.scenery.fires = new Fires(kit); for (const m of [kit.fires.fm, kit.fires.pm]) if (m?.material) m.material.vertexShader = m.material.vertexShader.replaceAll('vec3(0.927, 0.0, 0.375)', 'vec3(0.929, 0.0, -0.370)');      // (eastward and a little north, as everything that smokes in this country: WIND in fire-sky.js)
  yield; const F = kit.lend.builtLook ? kit.scenery.boats = new Fleet(kit) : null; if (F) yield* F.build(); const A = kit.scenery.ashWalls = new AshWalls(kit); kit.later(() => A.clear()); yield;
  kit.each((camera, time, dt) => { F?.update(camera, time, dt); kit.fires.update(camera, time, dt); kit.gleam.update(camera); });
}
