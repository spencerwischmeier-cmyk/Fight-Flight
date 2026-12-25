// The afterburner's fire (src/plume.js) and the evened-out glass (smoothGlass) in plain Node: how the fire catches,
// reaches, dies and cools, and that the plumes for many aircraft are filled in right. usage: node tools/lookplumetest.node.mjs
import * as THREE from 'three';
import { Burner, ENGINES, engineOf, buildPlume, makePlume, dressPlume, setPlume, LIGHT } from '../src/plume.js';
import { smoothGlass } from '../src/jet-mount.js';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
let passes = 0, fails = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const dt = 1 / 60, run = (b, s, t, h = 1000) => { for (let i = 0; i < Math.round(s / dt); i++) b.update(dt, t, h, 0.9); return b; };

const b = new Burner();
b.update(dt, 0); check('cold at the start', b.reach === 0 && b.power === 0 && b.heat === 0 && !b.lit);
run(b, 0.5, LIGHT - 0.05); check('no fire below the line', b.reach === 0 && !b.lit);
b.update(dt, 1); check('it catches with a flash and a ball of fire', b.lit && b.flash > 0.8 && b.puff > 0.8 && b.reach < 0.1);
let t = dt; while (b.reach < 1 && t < 2) { b.update(dt, 1); t += dt; }
check('the plume reaches out in about a third of a second', t > 0.28 && t < 0.42, t);
run(b, 1, 1); check('and then burns steadily: no flash, no ball, full power', b.flash === 0 && b.puff === 0 && b.power > 0.98 && b.heat > 0.95);
const low = b.length; run(b, 1.5, 1, 11000); check('longer high up', b.length > low * 1.25, `${low} ${b.length}`);
run(b, 0.3, 0.45); check('it does not go out the moment the power sags', b.lit);
b.update(dt, 0); t = 0; while (b.reach > 0 && t < 2) { b.update(dt, 0); t += dt; }
check('it dies back in about a third of a second', t > 0.2 && t < 0.4, t);
check('the metal is still hot when the flame has gone', b.heat > 0.6, b.heat);
run(b, 6, 0); check('and cold some seconds later', b.heat < 0.03, b.heat);
const j = new Burner(); j.update(0, 1); check('a staged picture gets the finished flame at once', j.reach === 1 && j.power === 1 && j.flash === 0);
j.update(0.6, 0); check('so does a gap in the frames', j.reach === 0);

check('every aircraft has a kind of engine', AIRFRAMES.every(a => ENGINES[engineOf(a.era, a.engines)]) && engineOf('early', 1) === 'early' && engineOf('modern', 1) === 'small' && engineOf('modern', 2) === 'big' && engineOf(undefined, 2) === 'big');
const m = makePlume({ kind: 'big' }); dressPlume(m, 'early', 3); setPlume(m, j.update(1, 1), 1, new THREE.Vector2(0.01, 0));
check('one pipe, one draw, under 300 triangles', m.geometry.index.count / 3 < 300 && m.material.uniforms.uKind.value.z === ENGINES.early.soot && !m.frustumCulled, m.geometry.index.count / 3);
const P = buildPlume({ count: 3 }); P.begin(1); check('nobody burning: nothing drawn', (P.end(), !P.mesh.visible));
P.begin(2); const M = new THREE.Matrix4(); for (let i = 0; i < 5; i++) P.add(M, { power: i ? 1 : 0 }); P.end();
check('many plumes in one mesh: the unlit one is left out, no more than there is room for', P.mesh.visible && P.mesh.count === 3 && P.mesh.geometry.attributes.aFire.getX(2) === 1);

for (const a of AIRFRAMES) {
  const g = buildAircraft(a.id).parts.canopy; if (!g) continue;
  const c = g.clone(); c.userData = {}; smoothGlass(c);
  const N = c.attributes.normal, O = g.attributes.normal; let worst = 1, len = 0;
  for (let i = 0; i < N.count; i++) { worst = Math.min(worst, N.getX(i) * O.getX(i) + N.getY(i) * O.getY(i) + N.getZ(i) * O.getZ(i)); len = Math.max(len, Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1)); }
  check(`${a.id}: the glass's evened-out normals are whole and still face the way they did`, len < 1e-3 && worst > 0.6, `${worst.toFixed(2)} ${len}`);
}
console.log(`look plume: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
