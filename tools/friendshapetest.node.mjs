// The friends' middle version (src/friend-shape.js) in plain Node: all nine thinned to 2,500 triangles without losing
// their size or their skin, control surfaces that turn, and the fight choosing it inside 400 m and nowhere else.
import * as THREE from 'three';
import { middle, marksOf, MID, MID_MOST } from '../src/friend-shape.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const finish = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const area = g => { const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); s += b.cross(c).length() / 2; } return s; };

for (const id of ['sf26', 'dl9', 'st44', 'cj3', 'tb12', 'aj8', 'vg31', 'fs17', 'bw52']) {
  const model = buildAircraft(id), g = finish(middle(model)), n = g.attributes.position.count / 3, full = finish(middle(model, 1e9)), box = new THREE.Box3().setFromBufferAttribute(g.attributes.position), was = new THREE.Box3().setFromBufferAttribute(full.attributes.position);
  const off = Math.max(box.min.distanceTo(was.min), box.max.distanceTo(was.max)), kept = area(g) / area(full), D = g.attributes.aDrive, m = marksOf(model);
  let moves = 0; for (let i = 0; i < D.count; i++) if (Math.abs(D.getX(i)) + Math.abs(D.getY(i)) + Math.abs(D.getZ(i)) > 0.01) moves++;
  const ok = Object.values(g.attributes).every(a => a.array.every(Number.isFinite));
  check(`${id}: at most ${MID_MOST} triangles, its own size, its own skin, with surfaces that move`, ok && n <= MID_MOST && n > 1500 && off < 0.35 && kept > 0.93 && kept < 1.05 && moves > 60 && Number.isFinite(m.tip), `${n} of ${full.attributes.position.count / 3}, corners within ${off.toFixed(2)} m, ${(kept * 100).toFixed(0)}% of its area, ${moves / 3 | 0} triangles move`);
}
{
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  combat.setEnabled(false);
  const [f] = combat.spawnFriends(1, { aircraft: 'tb12' }), eye = new THREE.Vector3(), M = combat.friendMids;
  check('there is a friend, drawn from its far-off shape to begin with', !!f && M.mesh(f, f.aircraft, f.pos) === null && !!M.job);
  let frames = 0; while (M.job && frames < 4000) { M.work(1.5); frames++; }
  check('the middle version is made a little a frame', !!M.kinds.tb12?.mesh && frames > 5, `${frames} frames`);
  eye.copy(f.pos); eye.x += MID - 20; const near = M.mesh(f, 'tb12', eye); eye.x += 60; const far = M.mesh(f, 'tb12', eye);
  check(`it is drawn inside ${MID} m and not past it`, near === M.kinds.tb12.mesh && far === null);
  // rolling right and pulling: its surfaces answer
  for (let i = 1; i < 30; i++) { combat.now = i / 60; f.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.01, 0, -0.04))); eye.copy(f.pos); M.mesh(f, 'tb12', eye); }
  const S = near.geometry.attributes.aStick;
  check('its surfaces answer a pull and a roll to the right', S.getX(0) > 0.3 && S.getY(0) > 0.5, `${S.getX(0).toFixed(2)} ${S.getY(0).toFixed(2)}`);
}
{
  // the enemy's badge (src/foe-look.js) sits on each kind's wing, clear of the body and the tip
  const { badgeOf } = await import('../src/foe-look.js'), { buildEnemyShape, ENEMY_KINDS } = await import('../src/enemy-shapes.js');
  for (const k of ENEMY_KINDS) { const g = buildEnemyShape(k), half = new THREE.Box3().setFromBufferAttribute(g.attributes.position).max.x, [x, z, r] = badgeOf(g); check(`${k}: a badge on its wing`, r > 0.25 && x - r > half * 0.25 && x + r < half * 0.9 && Number.isFinite(z), `${x.toFixed(1)} m out, ${(r * 2).toFixed(1)} m across`); }
}
console.log(`friend shapes: ${passed} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
