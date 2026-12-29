// Every aircraft standing on its wheels, in plain Node: level, clear of the ground by 0.3 m everywhere, nothing
// through the floor, the legs clear of what hangs on the rails, and a stance an aircraft could taxi on.
//   node tools/geartest.node.mjs            all of them        node tools/geartest.node.mjs vg31 tb12   only these
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, poseOf, anchorNow, tailRoom } from '../src/aircraft/index.js';
import { stance } from '../src/takeoff.js';
import { Approach, LAND } from '../src/approach.js';
import { standing, STORE } from '../src/aircraft/gear-show.js';
import { GEAR_SETS, GEAR_FOLDS, GEAR_SEARCH, skinGrid } from '../src/aircraft/gear.js';
import { mountAircraft, poseMovers } from '../src/jet-mount.js';

const only = process.argv.slice(2);
let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const CLEAR = 0.3, v = new THREE.Vector3();
const gearOnly = m => (Object.keys(m.by).length === 1 && 'gear' in m.by) || /Foot|Tyre/.test(m.name);          // (what rides a leg: it slides on `press` or `dip`, and the tyres turn)

for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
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
  // on the runway with the air brake out and the flaps down, level and with the nose up: nothing within a hand and a half of the ground (round 24: three belly
  // brakes went through the runway in every landing); and room for the tail in an ordinary landing (5.3 degrees) and in the take-off film (8), which has its legs at full length
  {
    const S = stance(G), room = tailRoom(m); let low2 = 9, who = '';
    const g3 = standing(a.id, { floor: false, stores: false, input: { gear: 1, brake: 1, flap: 1 } }); g3.updateMatrixWorld(true);
    for (const pitch of [S.sit, 5.3 * Math.PI / 180]) { const c = Math.cos(pitch), s = Math.sin(pitch), up = S.clear(pitch); g3.traverse(o => { if (!o.isMesh || gearOnly(m.moverByName[o.name] ?? { by: {}, name: '' }) || !(o.name in m.parts || o.name in m.moverByName) || /hook|launchBar/.test(o.name)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const y = v.y * c - v.z * s + up; if (y < low2) { low2 = y; who = `${o.name} at ${v.toArray().map(x => x.toFixed(1))}`; } } }); }
    check(`${t} braking on the runway, all of it is clear`, low2 > 0.2, `${who}: ${low2.toFixed(2)} m`);
    check(`${t} its tail has room for a landing`, room > 6.5 * Math.PI / 180, (room * 57.3).toFixed(1));
    S.tail = room; let worst = 0;
    for (const [slow, stick] of [[0, 0], [14, 0.25], [18, 0.3]]) {
      const A = new Approach({ way: { x: 0, y: 0, z: 0, dx: 0, dz: -1, rx: 1, rz: 0, half: 1300, aim: -900, heading: 0 }, stance: S, level: 'easy', stall: 90, heightAt: () => 0 });
      for (let i = 0; i < 9000 && A.phase === 'air'; i++) { if (A.step(1 / 60, 0, A.h < 5 ? stick : 0) === 'late') break; if (slow && A.h < 60) A.spd = Math.min(A.spd, A.ref - slow); }
      if (A.phase === 'roll') worst = Math.max(worst, A.pitch);
    }
    check(`${t} landed slow with the nose held up, the tail does not strike`, worst > 0.08 && worst <= room + 0.0045, `${(worst * 57.3).toFixed(1)} of ${(room * 57.3).toFixed(1)}`);
  }
  // gear down: where every corner of the undercarriage really is
  const group = standing(a.id, { floor: false, stores: false });
  group.updateMatrixWorld(true);
  let under = Infinity, tyre = Infinity, hit = '', legs = 0, doors = 0;
  const rails = m.anchors.rails.map(r => anchorNow(m, rest, r).clone());
  group.traverse(o => {
    const mv = o.isMesh && m.moverByName[o.name];
    if (!mv || !gearOnly(mv)) return;
    const P = o.geometry.attributes.position, isTyre = mv.material === 'tyre';
    if (/Wells?$|Frames$|^bay/.test(mv.name)) { if (/^bay/.test(mv.name)) return; } else if (mv.material === 'gear') { if (!/((Pin|Bush|Foot)[RL]?|Hinge|launchBar)$/.test(mv.name)) legs++; } else if (!isTyre) doors++;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      under = Math.min(under, v.y); if (isTyre) tyre = Math.min(tyre, v.y);
      // the room a hanging missile takes: 0.25 m either side of the rail, from just under it to its fins
      for (const r of rails) if (Math.abs(v.x - r.x) < 0.25 && v.y < r.y - 0.08 && v.y > r.y - STORE.drop - 0.25 && v.z > r.z - 1.2 && v.z < r.z + STORE.length) hit = `${o.name} at ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
    }
  });
  check(`${t} three legs and their doors`, legs === 3 && doors >= 3, `${legs} legs, ${doors} doors`);
  check(`${t} nothing goes through the floor`, under >= ground - 0.012, `${(under - ground).toFixed(3)} m`);
  check(`${t} the tyres touch the floor`, Math.abs(tyre - ground) <= 0.012, `${(tyre - ground).toFixed(3)} m`);
  check(`${t} the undercarriage is clear of what hangs on the rails`, !hit, hit);
  // the stance: a nose wheel ahead of the middle, the mains behind it and not at the tail, a track it will not tip on
  const twin = !!GEAR_SETS[a.id].nose.x, nose = G.filter(p => (twin || Math.abs(p.x) < 0.5) && p.z < mid), mains = G.filter(p => Math.abs(p.x) >= 0.5 && !(twin && p.z < mid));      // (twin: a nose wheel in each of two hulls)
  const track = Math.max(...mains.map(p => p.x)) - Math.min(...mains.map(p => p.x)), mz = mains.reduce((s, p) => s + p.z, 0) / (mains.length || 1), nz = nose[0]?.z ?? NaN;
  check(`${t} a nose wheel ahead of the middle and main wheels behind it`, nose.length >= 1 && mains.length >= 2 && mz > mid && nz < mid, `nose ${nz.toFixed(2)}, mains ${mz.toFixed(2)}, middle ${mid.toFixed(2)}`);
  check(`${t} the mains are near the middle, not at the tail`, mz - mid < m.size.length * 0.22, `${(mz - mid).toFixed(2)} m behind`);
  check(`${t} a wheelbase and a track to taxi on`, mz - nz > m.size.length * 0.25 && track >= 1.9 && track > -ground * 0.9, `wheelbase ${(mz - nz).toFixed(2)}, track ${track.toFixed(2)}`);
  check(`${t} the gear is the same on both sides`, Math.abs(mains.reduce((s, p) => s + p.x, 0)) < 0.01);
  // the travel: a leg (its own turn and its hinge pin's together) does not move until the doors are open, a third
  // of the way; the doors are shut at 0 and wide open from a third on
  {
    const turn = (mv, g) => { const p = poseOf(m, { gear: g }); let sum = 0; for (let x = mv; x; x = m.moverByName[x.parent]) sum += p[x.name]; return sum; };
    const riders = m.movers.filter(mv => gearOnly(mv) && /(Leg|Tyre)[RL]?$/.test(mv.name)), doorsOf = m.movers.filter(mv => gearOnly(mv) && mv.parent && mv.material !== 'gear' && mv.material !== 'tyre');
    check(`${t} the gear folds away with the input`, m.movers.filter(gearOnly).every(mv => poseOf(m, { gear: 0 })[mv.name] === 0) && riders.length === 6 && riders.every(mv => Math.abs(turn(mv, 1)) > 1.1));
    check(`${t} no piece turns more than a quarter turn on its own hinge`, m.movers.filter(gearOnly).every(mv => mv.max <= Math.PI / 2));
    check(`${t} the legs wait for the doors`, riders.every(mv => Math.abs(turn(mv, 0.33)) < 0.02 && Math.abs(turn(mv, 0.66)) > 0.4));
    check(`${t} the doors are open after a third of the travel`, doorsOf.length >= 3 && doorsOf.every(mv => Math.abs(turn(mv, 0.34)) > 1.3 && Math.abs(turn(mv, 0.34) - turn(mv, 1)) < 1e-6 && Math.abs(turn(mv, 0.02)) < 0.1));
  }
  // The travel itself, at four places on the way up. Nothing may be in a missile's room at any of them; where a
  // leg or a tyre crosses the belly's skin it does so inside its own bay; and nearly up (0.02) nothing is outside
  // the aircraft's outline (its skin's lowest and highest surface, measured every 5 cm) by more than 5 cm.
  {
    const grid = skinGrid(m.parts.skin), F = GEAR_FOLDS[a.id];
    // (how far outside a point is: below or above the skin where it is, or one 5 cm step sideways from skin that holds it)
    const outBy = (x, y, z) => { let q = grid.inside(x, y, z); if (q < 0) for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const n = grid.inside(x + dx * grid.cell, y, z + dz * grid.cell); if (n > -9) q = Math.max(q, Math.min(n, 0) - grid.cell); } return -q; };
    let worst = 0, worstName = '';
    for (const gear of [0.75, 0.5, 0.25, 0.02]) {
      const g2 = standing(a.id, { floor: false, stores: false, input: { gear } });
      g2.updateMatrixWorld(true);
      let hit2 = '', out = 0, outName = '', through = '';
      g2.traverse(o => {
        const mv = o.isMesh && m.moverByName[o.name];
        if (!mv || !gearOnly(mv)) return;
        const P = o.geometry.attributes.position, bay = mv.parent && /(Leg|Tyre)[RL]?$/.test(mv.name) ? F[/^nose/.test(mv.name) ? 'nose' : 'main'].bay : null;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
          for (const r of rails) if (Math.abs(v.x - r.x) < 0.25 && v.y < r.y - 0.08 && v.y > r.y - STORE.drop - 0.25 && v.z > r.z - 1.2 && v.z < r.z + STORE.length) hit2 = `${o.name} at ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
          if (gear === 0.02 || (gear <= 0.25 && /(Leg|Tyre|Pin|Bush)[RL]?$/.test(mv.name))) { const d = outBy(v.x, v.y, v.z); if (d > out) { out = d; outName = `${o.name} at ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`; } }
          else if (bay) {
            const low = grid.low(v.x, v.z), ax = /^nose/.test(mv.name) && !GEAR_SETS[a.id].nose.x ? v.x : Math.abs(v.x);
            if (low !== null && Math.abs(v.y - low) < 0.03 && (ax < bay.x0 - 0.05 || ax > bay.x1 + 0.05 || v.z < bay.z0 - 0.05 || v.z > bay.z1 + 0.05)) through = `${o.name} at ${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
          }
        }
      });
      check(`${t} gear ${gear}: nothing is in a missile's room`, !hit2, hit2);
      if (gear <= 0.25) check(`${t} gear ${gear}: ${gear === 0.02 ? 'nothing' : 'no leg, wheel or hinge'} is outside the aircraft's outline by more than 5 cm`, out <= 0.05 + 1e-6, `${outName} is ${out.toFixed(3)} m out`);
      else check(`${t} gear ${gear}: a leg crosses the skin only inside its bay`, !through, through);
      if (gear === 0.02) { worst = out; worstName = outName.split(' ')[0]; }
    }
    console.log(`      folds: nose ${(F.nose.turn / Math.PI * 180).toFixed(0)} deg about [${F.nose.axis.map(n => n.toFixed(2))}], mains ${(F.main.turn / Math.PI * 180).toFixed(0)} deg about [${F.main.axis.map(n => n.toFixed(2))}] (${F.main.doors === 'both' ? 'two doors' : 'one door'}); nearly up, the furthest out is ${worst.toFixed(3)} m (${worstName})`);
  }
  // the drawing code (src/jet-mount.js): a stowed leg is not drawn at all, and comes back with the input
  {
    const body = mountAircraft(m, { skin: new THREE.MeshBasicMaterial() }, null), isGear = x => gearOnly(m.moverByName[x.name]);
    poseMovers(m, body.movers, { pitch: 1, brake: 1 }, {});
    const up = body.movers.filter(isGear).every(x => !x.mesh.visible) && body.movers.filter(x => !isGear(x)).every(x => x.mesh.visible === !(x.bayOnly || x.only));
    poseMovers(m, body.movers, { gear: 1 }, {});
    check(`${t} the drawing code leaves the gear out while it is up and draws it once it is down`, up && body.movers.every(x => x.mesh.visible === !x.only));
  }
  console.log(`${a.id.padEnd(5)} sits ${(-ground).toFixed(2)} m up, its lowest point (${what}) ${(low - ground).toFixed(2)} m off the ground, wheelbase ${(mz - nz).toFixed(2)} m, track ${track.toFixed(2)} m, ${m.movers.filter(gearOnly).reduce((s, mv) => s + mv.geo.index.count / 3, 0)} triangles`);
}
// Building an aircraft does not search for its folds: they are kept in GEAR_SETS as four numbers a leg. Proved here:
// the builds above did not search, and the search itself (switched on, in a fresh copy of the aircraft table's code
// that has built nothing yet) finds those same numbers, and from them the same bays, doors and room.
{
  const kept = { ...GEAR_FOLDS }, same = (x, y) => !!x && !!y && x.length === 4 && x.every((n, i) => n === y[i]), near = (x, y) => Math.abs(x - y) < 1e-9;
  GEAR_SEARCH.always = true;
  const fresh = await import('../src/aircraft/index.js?search=1');
  for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
    if ((only.length && !only.includes(a.id)) || !GEAR_SETS[a.id]) continue;
    const was = kept[a.id], S = GEAR_SETS[a.id].fold;
    check(`${a.id}: building it did not search for a fold`, !!was && !was.nose.searched && !was.main.searched && !!S, S ? '' : 'no fold kept in GEAR_SETS');
    fresh.buildAircraft(a.id);
    const F = GEAR_FOLDS[a.id];
    check(`${a.id}: the kept fold is the one the search finds`, F.nose.searched && F.main.searched && same(S?.nose, F.nose.found) && same(S?.main, F.main.found),
      `write into GEAR_SETS: fold: { nose: [${F.nose.found.join(', ')}], main: [${F.main.found.join(', ')}] }`);
    check(`${a.id}: and it gives the same bays, doors and room`, !!was && ['nose', 'main'].every(k => near(was[k].margin, F[k].margin) && was[k].doors === F[k].doors && ['x0', 'x1', 'z0', 'z1'].every(e => near(was[k].bay[e], F[k].bay[e]))));
  }
  GEAR_SEARCH.always = false;
}
console.log(fails ? `${fails} checks FAILED (${passes} passed)` : `gear: ${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
