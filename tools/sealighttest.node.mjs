// What the sea is told once a frame (src/sea-light.js), without a browser: the skyline of what stands in it, for one round hill, a ship and a camera that is cut to another place.
import * as THREE from 'three';
import { game } from '../src/game.js';
import { SeaLight, seaUniforms } from '../src/sea-light.js';
let bad = 0; const ok = (what, yes, more = '') => { console.log(yes ? 'PASS' : 'FAIL', what, more); if (!yes) bad++; }, v = value => ({ value }), V = (x, y, z) => v(new THREE.Vector3(x, y, z));
const HILL = { x: 40000, z: 30000, r: 1500, h: 600 };
game.scenery = { islands: [{ name: 'hill', x: HILL.x, z: HILL.z, radius: 2700, land: 1500 }], heightAt: (x, z) => Math.max(0, HILL.h * (1 - Math.hypot(x - HILL.x, z - HILL.z) / HILL.r)) };
game.combat = { enemies: [] }; game.carrier = null;
const sun = new THREE.Vector3(Math.cos(0.3) * 0.94, 0.34, Math.sin(0.3) * 0.94), world = {
  bgPass: { u: { ...seaUniforms(), uSunE: V(10, 9, 8), uAmbSky: V(0.4, 0.6, 1), uWater: V(0.003, 0.021, 0.048), uFront: V(0, 0, 0), uHazeB: v(4.6e-5), uFine: v(1), uStars: v(0), uGlint: v(0.36), uCloudLow: v(1400), uDrift: V(0, 0, 0) } },
  shared: { uSunDir: v(sun), uSunAz: v(new THREE.Vector2(sun.x, sun.z).normalize()), uCamPos: V(34000, 100, 30000), uCamRight: V(1, 0, 0), uCamUp: V(0, 0.5, 0) },
}, S = new SeaLight(world), u = world.bgPass.u, eye = world.shared.uCamPos.value, az = world.shared.uSunAz.value;
// what the shader would read, looking from the camera toward (x, z)
const read = (x, z) => { const l = new THREE.Vector2(x - eye.x, z - eye.z).normalize(), side = l.x * az.y > l.y * az.x ? 0.5 : -0.5, s = 0.5 + side * Math.acos(Math.min(1, Math.max(-1, l.dot(az)))) / Math.PI, i = Math.min(511, Math.floor(((s % 1 + 1) % 1) * 512)) * 4, d = u.uStand.value.image.data; return [0, 1, 2, 3].map(k => THREE.DataUtils.fromHalfFloat(d[i + k])); };
for (let i = 0; i < 60; i++) S.update();
let r = read(HILL.x, HILL.z);
ok('the hill stands where it is', r[2] > 450 && r[2] < 640 && Math.abs(r[3] - 6000) < 400, r.map(Math.round).join(' '));
ok('and what is seen first of it is its near shore', r[1] < r[3] && r[1] > 4300, String(Math.round(r[1])));
ok('nothing stands the other way, nor beside it', read(eye.x - 1000, eye.z)[2] === 0 && read(HILL.x, HILL.z + 3500)[2] === 0 && u.uStandK.value === 1);
eye.set(40000, 100, 36000); S.update(); r = read(HILL.x, HILL.z);
ok('after a cut it is right in the first picture', r[2] > 450 && Math.abs(r[3] - 6000) < 400 && read(46000, 36000)[2] === 0, r.map(Math.round).join(' '));
game.combat.enemies.push({ ship: true, alive: true, pos: { x: 41000, y: 0, z: 36000 }, heading: 0 }); for (let i = 0; i < 12; i++) S.update(); r = read(41000, 36000);
ok('a ship stands in it too', r[2] > 8 && Math.abs(r[3] - 1000) < 80, r.map(Math.round).join(' '));
const a = u.uSeaA.value, b = u.uSeaB.value; ok('by day the water is blue, with green in it, and not a pure paint', b.z > b.y && b.y > b.x && b.x > 0.12 * b.z && a.z > a.y, [b.x, b.y, b.z].map(x => x.toFixed(4)).join(' '));
ok('the clouds\' shadows lie away from the sun', u.uShade.value.dot(az) > 0);
for (let i = 0; i < 4000; i++) S.update(); const t = process.cpuUsage(); for (let i = 0; i < 4000; i++) S.update(); ok('it costs next to nothing', process.cpuUsage(t).user / 4e6 < 0.2, (process.cpuUsage(t).user / 4e6).toFixed(3) + ' ms a frame');
console.log(bad ? `${bad} FAILED` : 'sealighttest: all passed'); process.exit(bad ? 1 : 0);
