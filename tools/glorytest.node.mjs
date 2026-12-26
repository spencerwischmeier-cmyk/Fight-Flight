// The aircraft's shadow on the cloud (src/glory.js): is it where the ray from the sun meets the cloud, under every sky's own clouds, and out of the way where there is none?
//   node tools/glorytest.node.mjs [sky x y z]      (with a place: how far off the cloud is there, and which way to look)
import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
import { Glory, Trace, cloudBehind } from '../src/glory.js';
import { game } from '../src/game.js';
let bad = 0; const ok = (name, yes, more = '') => { console.log(yes ? 'PASS' : 'FAIL', name, more); if (!yes) bad++; };
const V = (...a) => new THREE.Vector3(...a);
// a flat floor of cloud from 1400 to 2000 m
const flat = { cloudLift: 0, cloudAt: (x, y) => (y > 1400 && y < 2000 ? 0.9 : 0), bgPass: { u: { uSunDisc: { value: 380 } } } }, sun = V(0.3, 0.64, 0.5).normalize();
{ const d = cloudBehind(flat, V(0, 2500, 0), sun), y = 2500 - d * sun.y; ok('the shadow lies a little inside the top of a flat floor', y < 2001 && y > 1955, y.toFixed(0) + ' m'); }
ok('none under the clouds', cloudBehind(flat, V(0, 900, 0), sun) === 0); ok('none inside one', cloudBehind(flat, V(0, 1700, 0), sun) === 0);
ok('none after dark', cloudBehind(flat, V(0, 2500, 0), V(0, -0.1, 1)) === 0);
{ const roof = { ...flat, cloudAt: (x, y) => ((y > 1400 && y < 2000) || (y > 3000 && y < 3600) ? 0.9 : 0) }; ok('none in the shade of a higher cloud', cloudBehind(roof, V(0, 2500, 0), sun) === 0); }
{
  const group = new THREE.Group(), jet = { group, model: { anchors: { wingtips: [V(-5.5, 0, 1)] } }, shared: { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(1, 1) } }, scene: new THREE.Scene() }, G = new Glory(jet), cam = new THREE.PerspectiveCamera(60, 2);
  group.position.set(0, 2300, 0); cam.position.copy(group.position).addScaledVector(sun, 25); cam.lookAt(0, 2300 - 100 * sun.y, 0 - 1); cam.lookAt(V().copy(cam.position).sub(sun)); cam.updateMatrixWorld();
  for (let i = 0; i < 120; i++) G.update(cam, flat, sun, true);
  const p = V().setFromMatrixPosition(G.mesh.matrix), off = p.clone().sub(group.position).normalize().add(sun).length();
  ok('it comes up, straight behind the aircraft as the sun sees it', G.mesh.visible && off < 1e-6 && G.k > 0.95, `k ${G.k.toFixed(2)}, ${G.far.toFixed(0)} m off, the square ${(2 * G.u.uHalf.value).toFixed(0)} m wide`);
  ok('from behind the aircraft the rings stand round the shadow', G.u.uEye.value.length() < 0.01);
  cam.lookAt(V().copy(cam.position).add(sun)); cam.updateMatrixWorld(); G.update(cam, flat, sun, true); ok('not drawn when the camera looks the other way', !G.mesh.visible);
}
// on open ground: a slope that climbs toward +x, and flat sea west of 0
{
  const group = new THREE.Group(), jet = { group, floorUnder: null, model: { anchors: { wingtips: [V(-5.5, 0, 1)] } }, shared: { uProbe: { value: null } }, scene: new THREE.Scene() }, T = new Trace(jet), cam = new THREE.PerspectiveCamera(60, 2), slope = x => x * 0.3;
  game.scenery = { heightAt: x => (x > 0 ? slope(x) : 0) };
  const go = (x, y, z) => { group.position.set(x, y, z); cam.position.set(x, y + 6, z + 25); cam.lookAt(x - sun.x * 200, y - 200 * sun.y, z - sun.z * 200); cam.updateMatrixWorld(); T.update(cam, flat, sun, true); };
  T.t = 0; for (let i = 0; i < 90; i++) go(3000 + i * 4, 1300, i); const p = V().copy(group.position).addScaledVector(sun, -T.t);
  ok('over a slope it lies where the light past the aircraft meets the ground', T.mesh.visible && Math.abs(p.y - slope(p.x)) < 1.5, `${(p.y - slope(p.x)).toFixed(2)} m off after ninety frames of climbing ground, ${T.t.toFixed(0)} m away`);
  const c = V().setFromMatrixPosition(T.mesh.matrix), way = c.clone().sub(cam.position).normalize(), real = p.clone().sub(cam.position).normalize(); ok('...and is drawn in that very place of the picture', way.distanceTo(real) < 0.004, way.distanceTo(real).toFixed(5));
  T.t = 0; go(-4000, 120, 0); ok('over the sea, at its level', T.mesh.visible && Math.abs(120 - T.t * sun.y) < 0.1 && T.u.uHow.value.y < 0.36, `wing ${T.u.uWing.value.length().toFixed(1)} m, body ${T.u.uBody.value.length().toFixed(1)} m to each side`);
  T.t = 0; go(-4000, 3000, 0); ok('none from high up', !T.mesh.visible); jet.floorUnder = 10; T.t = 0; go(-4000, 120, 0); ok('none over runway and deck (they have their own)', !T.mesh.visible); game.scenery = undefined;
}
// and under the real skies: how much of the sky over the clouds has one
const at = new Atmosphere(), world = new World(new Proxy({}, { get: (_, k) => (k === 'readRenderTargetPixels' ? () => {} : () => null) }), at, { shapeSize: 4 }), skies = { dusk: duskFrom(at), ...SKIES }, dusk = { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture.image.data };
const [one, x, y, z] = process.argv.slice(2), noise = path.resolve(import.meta.dirname, '../shots/soft/shape.bin');
if (fs.existsSync(noise)) { world.shapeData = new Uint8Array(fs.readFileSync(noise).buffer.slice(20)); world.shapeN = 128; } else world.shapeData.fill(200);      // (the game's own noise, if tools/skysoft.mjs has made it here)
for (const name of one ? [one] : ['noon', 'mist', 'dawn', 'rainbow', 'overcast']) {
  const p = skies[name], a = new Atmosphere(); a.use(name, p); if (p.cloud && name !== 'dusk') world.setClouds(makeSkyClouds(p.cloud, dusk, { data: world.noise.image.data, N: world.noise.image.width }), p.cloud, p.caps);
  let hit = 0, n = 0, best = null; const t0 = performance.now(), high = 1400 + (world.cloudLift ?? 0) + 700;
  if (one && x) { console.log(name, 'sun', a.sunDir.toArray().map(v => v.toFixed(2)).join(' '), 'behind it at', cloudBehind(world, V(+x, +y, +z), a.sunDir).toFixed(0), 'm'); continue; }
  for (let i = 0; i < 900; i++) { const q = V((i % 30) * 700 + 9000, high + (i % 3) * 400, Math.floor(i / 30) * 700 + 22000), d = cloudBehind(world, q, a.sunDir); n++; if (d) { hit++; if (!best || Math.abs(d - 420) < Math.abs(best.d - 420)) best = { d, q }; } }
  console.log(`     ${name}: cloud behind the aircraft in ${(100 * hit / n).toFixed(0)}% of places above its foot, ${((performance.now() - t0) / n).toFixed(3)} ms each; look toward heading ${((Math.atan2(-a.sunDir.x, a.sunDir.z) * 180 / Math.PI + 360) % 360).toFixed(0)}, ${(Math.asin(a.sunDir.y) * 180 / Math.PI).toFixed(0)} down; best ${best ? best.q.toArray().map(v => v.toFixed(0)) + ' at ' + best.d.toFixed(0) + ' m' : '-'}`);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
