// Every aircraft standing on its wheels, in plain Node: level, clear of the ground by 0.3 m everywhere, nothing
// through the floor, the legs clear of what hangs on the rails, and a stance an aircraft could taxi on.
//   node tools/geartest.node.mjs            all of them        node tools/geartest.node.mjs vg31 tb12   only these
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, poseOf, anchorNow } from '../src/aircraft/index.js';
import { standing, STORE } from '../src/aircraft/gear-show.js';
import { GEAR_SETS } from '../src/aircraft/gear.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';

const only = process.argv.slice(2);
let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const CLEAR = 0.3, v = new THREE.Vector3();
const gearOnly = m => Object.keys(m.by).length === 1 && 'gear' in m.by;

for (const a of AIRFRAMES) {
  if (only.length && !only.includes(a.id)) continue;
  const t = `${a.id}:`, m = buildAircraft(a.id), G = m.anchors.gear ?? [];
  // (an aircraft left out of gear.js on purpose has no set of measurements: it is reported, not failed)
  if (!GEAR_SETS[a.id]) { console.log(`${a.id.padEnd(5)} has no undercarriage (left out of src/aircraft/gear.js)`); continue; }
  check(`${t} has an undercarriage`, G.length >= 3, `${G.length} wheels`);
  if (G.length < 3) continue;
  const ground = Math.min(...G.map(p => p.y)), box = m.size.box, mid = (box.min.z + box.max.z) / 2;
  check(`${t} stands level`, G.every(p => Math.abs(p.y - ground) <= 0.02));
  // gear up: every piece that is not undercarriage, at rest, and a missile under every rail
  let low = Infinity, what = '';
  const lower = (y, name) => { if (y < low) { low = y; what = name; } };
  for (const [name, g] of Object.entries(m.parts)) { g.computeBoundingBox(); lower(g.boundingBox.min.y, name); }
  for (const mv of m.movers) if (!gearOnly(mv)) lower(mv.geo.boundingBox.min.y + mv.rest.y, mv.name);
  const rest = poseOf(m, { gear: 1 });
  for (const r of m.anchors.rails) lower(anchorNow(m, rest, r, v).y - STORE.drop - 0.2, 'a missile');
  check(`${t} everything is ${CLEAR} m or more off the ground`, low - ground >= CLEAR - 1e-6, `${what} is ${(low - ground).toFixed(2)} m up`);
  // gear down: where every corner of the undercarriage really is
  const group = standing(a.id, { floor: false, stores: false });
  group.updateMatrixWorld(true);
  let under = Infinity, tyre = Infinity, hit = '', legs = 0, doors = 0;
  const rails = m.anchors.rails.map(r => anchorNow(m, rest, r).clone());
  group.traverse(o => {
    const mv = o.isMesh && m.moverByName[o.name];
    if (!mv || !gearOnly(mv)) return;
    const P = o.geometry.attributes.position, isTyre = mv.material === 'tyre';
    if (mv.material === 'gear') legs++; else if (!isTyre) doors++;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      under = Math.min(under, v.y); if (isTyre) tyre = Math.min(tyre, v.y);
      // the room a hanging missile takes: 0.25 m either side of the rail, from just under it to its fins
      for (const r of rails) if (Math.abs(v.x - r.x) < 0.25 && v.y < r.y - 0.08 && v.y > r.y - STORE.drop - 0.25 && v.z > r.z - 1.2 && v.z < r.z + STORE.length) hit = `${o.name} at ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
    }
  });
  check(`${t} three legs and their doors`, legs === 3 && doors >= 6, `${legs} legs, ${doors} doors`);
  check(`${t} nothing goes through the floor`, under >= ground - 0.012, `${(under - ground).toFixed(3)} m`);
  check(`${t} the tyres touch the floor`, Math.abs(tyre - ground) <= 0.012, `${(tyre - ground).toFixed(3)} m`);
  check(`${t} the undercarriage is clear of what hangs on the rails`, !hit, hit);
  // the stance: a nose wheel ahead of the middle, the mains behind it and not at the tail, a track it will not tip on
  const nose = G.filter(p => Math.abs(p.x) < 0.5 && p.z < mid), mains = G.filter(p => Math.abs(p.x) >= 0.5);
  const track = Math.max(...mains.map(p => p.x)) - Math.min(...mains.map(p => p.x)), mz = mains.reduce((s, p) => s + p.z, 0) / (mains.length || 1), nz = nose[0]?.z ?? NaN;
  check(`${t} a nose wheel ahead of the middle and main wheels behind it`, nose.length >= 1 && mains.length >= 2 && mz > mid && nz < mid, `nose ${nz.toFixed(2)}, mains ${mz.toFixed(2)}, middle ${mid.toFixed(2)}`);
  check(`${t} the mains are near the middle, not at the tail`, mz - mid < m.size.length * 0.22, `${(mz - mid).toFixed(2)} m behind`);
  check(`${t} a wheelbase and a track to taxi on`, mz - nz > m.size.length * 0.25 && track >= 1.9 && track > -ground * 0.9, `wheelbase ${(mz - nz).toFixed(2)}, track ${track.toFixed(2)}`);
  check(`${t} the gear is the same on both sides`, Math.abs(mains.reduce((s, p) => s + p.x, 0)) < 0.01);
  check(`${t} the gear folds away with the input`, m.movers.filter(gearOnly).every(mv => poseOf(m, { gear: 0 })[mv.name] === 0 && Math.abs(rest[mv.name]) > 1.2));
  // the drawing code (src/jet-mount.js): a stowed leg is not drawn at all, and comes back with the input
  {
    const body = mountAircraft(m, { skin: new THREE.MeshBasicMaterial() }, null), isGear = x => gearOnly(m.moverByName[x.name]);
    poseMovers(m, body.movers, { pitch: 1, brake: 1 }, {});
    const up = body.movers.filter(isGear).every(x => !x.mesh.visible) && body.movers.filter(x => !isGear(x)).every(x => x.mesh.visible);
    poseMovers(m, body.movers, { gear: 1 }, {});
    check(`${t} the drawing code leaves the gear out while it is up and draws it once it is down`, up && body.movers.every(x => x.mesh.visible));
  }
  console.log(`${a.id.padEnd(5)} sits ${(-ground).toFixed(2)} m up, its lowest point (${what}) ${(low - ground).toFixed(2)} m off the ground, wheelbase ${(mz - nz).toFixed(2)} m, track ${track.toFixed(2)} m, ${m.movers.filter(gearOnly).reduce((s, mv) => s + mv.geo.index.count / 3, 0)} triangles`);
}
console.log(fails ? `${fails} checks FAILED (${passes} passed)` : `gear: ${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
