// Cloud on the hills (src/sky-caps.js), checked without a browser: where it hangs on the game's own islands, and that it comes and goes as it should.
// usage: node tools/skycapstest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
import { Caps, MOST, RIDGE, VALLEY } from '../src/sky-caps.js';
let bad = 0; const check = (what, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what); };
const islands = buildIslands(), u = value => ({ value }), scene = new THREE.Scene(), world = { caps: [0.8, 0.5], spare: 0, cloudPass: { u: { uSunE: u(new THREE.Vector3(1, 1, 1)), uAmbTop: u(new THREE.Vector3(1, 1, 1)) } } };
game.scenery = { islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, radius: s.radius, land: s.land ?? s.radius * 0.8, peak: s.peak })), heightAt: (x, z) => heightAt(islands, x, z) };
const C = new Caps(scene, { uSkyLut: u(null), uSunDir: u(new THREE.Vector3(0, 1, 0)), uSunAz: u(null), uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(null), uNoise: u(null) }, world);
let t = 1; const fly = (x, z, s) => { let slow = 0; for (let i = 0; i < s * 60; i++) { t += 1 / 60; const a = performance.now(); C.update({ x, y: 900, z }, t); slow = Math.max(slow, performance.now() - a); } return slow; };
for (const s of game.scenery.islands.filter(s => s.peak > 220 && s.kind !== 'north')) {
  const slow = fly(s.x + (s.land ?? 0) + 2500, s.z, 5), n = C.count, at = [...Array(n).keys()].map(i => ({ x: C.at.getX(i), y: C.at.getY(i), z: C.at.getZ(i), valley: C.how.getY(i) }));
  const ridge = at.filter(p => !p.valley), valley = at.filter(p => p.valley), mean = l => l.reduce((a, p) => a + p.y, 0) / Math.max(1, l.length), off = Math.max(...at.map(p => Math.abs(p.y - heightAt(islands, p.x, p.z))));
  check(`${s.name} (${Math.round(s.peak)} m): ${ridge.length} on the ridges, ${Math.round(mean(ridge))} m up, ${valley.length} in the valleys, ${Math.round(mean(valley))} m up; all of them on its ground (${off.toFixed(1)} m)`,
    n > 0 && ridge.length > 3 && ridge.length <= RIDGE && valley.length <= VALLEY && mean(ridge) > 0.4 * s.peak && off < 1 && (!valley.length || mean(valley) < mean(ridge)) && C.mesh.visible && C.on === 1);
  if (slow > 12) console.log(`  (slowest frame ${slow.toFixed(1)} ms on this machine)`);
}
world.spare = 3; fly(C.isl.x, C.isl.z, 1); check('fewer when the governor wants to spare', C.mesh.geometry.instanceCount < C.count); world.spare = 0;
fly(C.isl.x, C.isl.z, 1); world.caps = [0, 0]; fly(C.isl.x, C.isl.z, 2); check('none under a sky that has none, and nothing is drawn then', !C.mesh.visible);
world.caps = [1, 1]; fly(C.isl.x, C.isl.z, 3); C.rest(); check('put away with the hangar open, and back after it', !C.mesh.visible && (fly(C.isl.x, C.isl.z, 0.1), C.mesh.visible));
check(`never more than ${MOST}`, C.count <= MOST);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
