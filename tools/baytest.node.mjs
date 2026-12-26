// Wheel wells and weapon bays (K.openings and K.well in src/airframe-kit.js, src/aircraft/gear.js, poseMovers and
// Inputs in src/jet-mount.js), in plain Node: the skin is whole when they are shut, cut when they are open, a shot opens
// the bay and it shuts again, and a missile inside is inside.   node tools/baytest.node.mjs
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { skinGrid } from '../src/aircraft/gear.js';
import { buildStore } from '../src/aircraft/stores.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { Inputs, mountAircraft, poseMovers } from '../src/jet-mount.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };
const area = (g, from, to) => { const P = g.attributes.position, I = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0; for (let i = from; i < to; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)).sub(a); c.fromBufferAttribute(P, I.getX(i + 2)).sub(a); s += b.cross(c).length() / 2; } return s; };

for (const { id } of AIRFRAMES.filter(x => THESE.includes(x.id))) {
  const M = buildAircraft(id), skin = M.parts.skin, open = skin.userData.open, all = skin.index.count, inBay = M.anchors.rails.filter(r => r.bay);
  if (!open) { check(`${id}: has wheel wells`, false); continue; }
  check(`${id}: the wheel wells are cut out of the skin`, open.gear > all * 0.6 && open.gear < open.bay, JSON.stringify({ ...open, all }));
  const N = skin.attributes.normal, U = skin.attributes.uv;
  // (a well goes through whatever skin lies inside it, but never out through the top)
  { const G = skinGrid(skin), P = skin.attributes.position, I = skin.index; let sky = 0;
    for (let i = open.gear; i < all; i += 3) { const m = [0, 1, 2].map(k => (P.array[I.getX(i) * 3 + k] + P.array[I.getX(i + 1) * 3 + k] + P.array[I.getX(i + 2) * 3 + k]) / 3), h = G.high(m[0], m[2]), l = G.low(m[0], m[2]); if (h !== null && h - l > 0.1 && h - m[1] < 0.03 && [0, 1, 2].every(q => N.getY(I.getX(i + q)) > 0.2)) sky++; }
    check(`${id}: a hole over the wheels, and none through its upper skin`, area(skin, open.gear, open.bay) > 0.6 && sky === 0, `${area(skin, open.gear, open.bay).toFixed(2)} m2, ${sky}`); }
  let odd = 0; for (let i = 0; i < N.count; i++) if (!(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 0.05) || !Number.isFinite(U.getX(i))) odd++;
  check(`${id}: every corner of the skin still has a direction and a place on the sheet`, odd === 0, String(odd));
  const body = mountAircraft(M, { skin: new THREE.MeshBasicMaterial() }, null), count = () => body.mesh.skin.geometry.drawRange.count;
  poseMovers(M, body.movers, { gear: 0, bay: 0 }, {}); const shut = count(), hidden = body.movers.filter(m => m.gearOnly || m.bayOnly).every(m => !m.mesh.visible);
  poseMovers(M, body.movers, { gear: 1 }, {}); const down = count();
  check(`${id}: whole with the wheels up and nothing extra drawn, cut with them down`, shut === Infinity && hidden && down === open.gear, `${shut} ${down}`);
  check(`${id}: a bay where its rails say so`, (inBay.length > 0) === (open.bay < all) && (inBay.length > 0) === body.movers.some(m => m.bayOnly));
  if (!inBay.length) continue;
  // the missile inside: nothing of it below the skin or above the back
  const far = Math.max(...M.anchors.rails.map(r => Math.abs(r.x))), G = skinGrid(skin); let out = 0;
  for (const r of inBay) {
    const P = buildStore(Math.abs(r.x) > far - 0.05 ? 'short' : 'long').geo.attributes.position;
    for (let i = 0; i < P.count; i++) out = Math.max(out, -G.inside(P.getX(i) + r.x, P.getY(i) + r.y, P.getZ(i) + r.z));
    check(`${id}: it is let go clear below the doors`, r.leave && r.leave.y < G.low(r.x, r.z) - 0.4);
  }
  check(`${id}: its missiles hang wholly inside it`, out <= 0.01, `${out.toFixed(3)} m out`);
  const I = new Inputs(), f = { speed: 250 }, at = {};
  for (let i = 0; i <= 150; i++) { if (i === 10) I.openBay(); const x = I.update(1 / 60, f); poseMovers(M, body.movers, x, {}); at[i] = [x.bay, count()]; }
  check(`${id}: a shot opens it within a fifth of a second and it shuts again by itself`, at[9][0] === 0 && at[9][1] === Infinity && at[22][0] > 0.85 && at[22][1] === open.bay && at[120][0] === 0 && at[120][1] === Infinity, JSON.stringify([at[9], at[22], at[120]]));
}
// the fight itself: four shots from an SF-26, two off the tips and two out of the bay, let go below its doors
{
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, model = buildAircraft('sf26');
  const C = new Combat({ jet: { model, far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }), rails = [], places = [];
  C.setEnabled(true); C.onEvent = (name, m) => { if (name === 'rail') rails.push(m); if (name === 'launch' && m?.mine) places.push(m.pos.clone().sub(C.player.pos).applyQuaternion(flight.quat.clone().invert())); };
  for (let k = 0; k < 4; k++) { C.player.rails[0] = C.player.rails[1] = 0; C.fireMissile(); }
  const from = rails.map(i => model.anchors.rails[i]);
  check('four shots leave the four rails in turn, each from its own place', rails.join() === '0,1,2,3' && places.length === 4 && places.every((p, k) => p.distanceTo(from[k].leave ?? from[k]) < 0.6), JSON.stringify({ rails, places: places.map(p => p.toArray().map(v => +v.toFixed(2))) }));
}
console.log(`wells and bays: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
