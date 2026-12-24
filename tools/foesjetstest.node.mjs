// The FOES bot's three flyable aircraft (fs17, aj8, cj3): do the moving surfaces go the RIGHT WAY, and is each
// aircraft the shape its name promises? Plain Node, no browser. tools/aircrafttest.node.mjs checks the contract's
// form; this checks its meaning (docs/AIRCRAFT.md, "Moving parts"):
//   stick back: a tailplane's or elevator's trailing edge goes UP, a foreplane's leading edge goes UP
//   stick right: the right aileron's trailing edge goes UP and the left one's DOWN
//   nose right: a rudder's trailing edge goes to the RIGHT
//   brake: the brake surfaces open away from the aircraft; flap: flaps go DOWN
import * as THREE from 'three';
import { buildAircraft, poseOf } from '../src/aircraft/index.js';
import { AIRFRAMES } from '../src/airframes.js';

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };

// where a mover's rearmost (or foremost) points are, in the aircraft's own axes, for a pose
const v = new THREE.Vector3(), q = new THREE.Quaternion();
function edge(m, angle, front = false) {
  const P = m.geo.attributes.position; m.geo.computeBoundingBox();
  const b = m.geo.boundingBox, lim = front ? b.min.z + (b.max.z - b.min.z) * 0.15 : b.max.z - (b.max.z - b.min.z) * 0.15;
  const sum = new THREE.Vector3(); let n = 0;
  q.setFromAxisAngle(m.axis, angle);
  for (let i = 0; i < P.count; i++) {
    if (front ? P.getZ(i) > lim : P.getZ(i) < lim) continue;
    sum.add(v.fromBufferAttribute(P, i).applyQuaternion(q).add(m.origin)); n++;
  }
  return sum.multiplyScalar(1 / n);
}
const moved = (model, name, input, front = false) => {
  const m = model.movers.find(x => x.name === name);
  if (!m) return null;
  const pose = poseOf(model, input);
  return edge(m, pose[name], front).sub(edge(m, 0, front));
};

const WANT = {
  fs17: { engines: 2, pitch: [['stabR'], ['stabL']], roll: ['flaperonR', 'flaperonL'], yaw: ['rudder'], brake: [['brake', 'y', 1]], flap: ['flaperonR', 'flaperonL'] },
  aj8: { engines: 2, pitch: [['ruddervatorR'], ['ruddervatorL']], roll: ['aileronTopR', 'aileronTopL'], roll2: ['aileronBottomR', 'aileronBottomL'], yaw: ['ruddervatorR', 'ruddervatorL'],
    brake: [['aileronTopR', 'y', 1], ['aileronTopL', 'y', 1], ['aileronBottomR', 'y', -1], ['aileronBottomL', 'y', -1]], flap: ['flapR', 'flapL'], rails: 8 },
  cj3: { engines: 1, pitch: [['stabR'], ['stabL']], roll: ['aileronR', 'aileronL'], yaw: ['rudder'], brake: [['brakeR', 'x', 1], ['brakeL', 'x', -1]], flap: ['flapR', 'flapL'] },
};

for (const id of Object.keys(WANT)) {
  const W = WANT[id], m = buildAircraft(id), t = `${id}:`, entry = AIRFRAMES.find(a => a.id === id);
  check(`${t} has a shape of its own`, m.source === 'module', m.source);
  check(`${t} stays inside the 16,000 triangles the contract allows`, m.triangles <= 16000, `${m.triangles}`);
  check(`${t} has as many jet pipes as the table has engines`, m.discs.length === W.engines && entry.engines === W.engines);
  for (const [name, where] of W.pitch) {
    const d = moved(m, name, { pitch: 1 }, where === 'front');
    check(`${t} stick back: ${name} ${where === 'front' ? 'leading' : 'trailing'} edge goes up`, !!d && d.y > 0.05, d ? d.y.toFixed(3) : 'missing');
  }
  for (const pair of [W.roll, W.roll2].filter(Boolean)) {
    const r = moved(m, pair[0], { roll: 1 }), l = moved(m, pair[1], { roll: 1 });
    check(`${t} stick right: ${pair[0]} trailing edge up, ${pair[1]} down`, !!r && !!l && r.y > 0.03 && l.y < -0.03, r && l ? `${r.y.toFixed(3)} ${l.y.toFixed(3)}` : 'missing');
  }
  for (const name of W.yaw) {
    const d = moved(m, name, { yaw: 1 });
    check(`${t} nose right: ${name} trailing edge goes right`, !!d && d.x > 0.05, d ? d.x.toFixed(3) : 'missing');
  }
  for (const [name, axis, sign] of W.brake) {
    const d = moved(m, name, { brake: 1 });
    check(`${t} brake: ${name} opens outward`, !!d && d[axis] * sign > 0.1, d ? d[axis].toFixed(3) : 'missing');
  }
  for (const name of W.flap) {
    const d = moved(m, name, { flap: 1 });
    check(`${t} flap: ${name} goes down`, !!d && d.y < -0.03, d ? d.y.toFixed(3) : 'missing');
  }
  // every mover turns a real amount for its main input and no more than a real surface does
  for (const mv of m.movers) {
    const most = Math.max(...Object.values(mv.by).map(Math.abs));
    check(`${t} ${mv.name} moves between 10 and 60 degrees`, most >= 10 * Math.PI / 180 && mv.max <= 60 * Math.PI / 180 + 1e-9, `${(most * 180 / Math.PI).toFixed(0)} of ${(mv.max * 180 / Math.PI).toFixed(0)}`);
  }
  if (W.rails) check(`${t} has ${W.rails} missile rails`, m.anchors.rails.length === W.rails, `${m.anchors.rails.length}`);
  // the pilot's head is under the glass: the top of the helmet is below the top of the canopy
  const glass = m.parts.canopy; glass.computeBoundingBox();
  check(`${t} the helmet fits under the glass`, m.anchors.head.y + 0.15 < glass.boundingBox.max.y && m.anchors.eye.y < glass.boundingBox.max.y, `${m.anchors.head.y.toFixed(2)} under ${glass.boundingBox.max.y.toFixed(2)}`);
  // a cheap far version builds and keeps the fixed parts' names
  const far = buildAircraft(id, { far: true });
  check(`${t} has a cheap far shape with the same main parts`, ['skin', 'canopy', 'nozzles', 'bores'].every(k => far.parts[k]) && far.triangles < 2600 && far.discs.length === W.engines, `${far.triangles} triangles`);
}

// what the painter is told agrees with the shape: markings land on the wing and the fin, the cockpit opening lies
// under the glass, the soot is behind a pipe
{
  const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  for (const id of Object.keys(WANT)) {
    const m = buildAircraft(id), P = m.paint, t = `${id}:`;
    check(`${t} paint: the wing marking and its number are on the wing`, inside(P.WING, P.mark.x, P.mark.z) && inside(P.WING, P.mark.tx, P.mark.tz), JSON.stringify(P.mark));
    const F = P.finMark;
    check(`${t} paint: the fin's markings are on the fin`, [[F.x, F.y], [F.sx, F.sy], [F.rx, F.ry]].every(p => inside(P.TAIL, p[0], p[1])), JSON.stringify(F));
    // the painter draws the number 0.66 m high (about 0.8 m wide), the fin's roundel 0.2 m in radius, the wing's 0.44 m
    const box = (poly, x, y, hx, hy) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(k => inside(poly, x + k[0] * hx, y + k[1] * hy));
    check(`${t} paint: the fin's number and roundel lie wholly on the fin`, box(P.TAIL, F.x, F.y, 0.42, 0.34) && box(P.TAIL, F.rx, F.ry, 0.2, 0.2), JSON.stringify(F));
    check(`${t} paint: the wing's roundel and number lie wholly on the wing`, box(P.WING, P.mark.x, P.mark.z, 0.44, 0.44) && box(P.WING, P.mark.tx, P.mark.tz, 0.42, 0.37), JSON.stringify(P.mark));
    const g = m.parts.canopy.boundingBox ?? (m.parts.canopy.computeBoundingBox(), m.parts.canopy.boundingBox);
    check(`${t} paint: the cockpit opening lies under the glass`, P.well.every(p => Math.abs(p[0]) <= g.max.x && p[1] >= g.min.z && p[1] <= g.max.z) && inside(P.well, m.anchors.eye.x, m.anchors.eye.z) && inside(P.well, m.anchors.head.x, m.anchors.head.z));
    check(`${t} paint: soot behind every pipe`, P.soot.length === m.anchors.flames.length && P.soot.every(p => m.anchors.flames.some(f => Math.abs(f.x - p[0]) < 0.05 && Math.abs(f.z - p[1]) < 1.6)));
    // the wing outline's tip is where the wing's skin really ends (give or take a tip rail or a tank)
    const tipX = Math.max(...P.WING.map(p => p[0]));
    check(`${t} paint: the wing outline reaches the real wingtip`, Math.abs(tipX - m.size.box.max.x) < 0.5, `${tipX} against ${m.size.box.max.x.toFixed(2)}`);
    check(`${t} the wingtip trails start at the wingtips`, Math.abs(m.anchors.wingtips[0].x - m.size.box.max.x) < 0.4 && Math.abs(m.anchors.wingtips[1].x - m.size.box.min.x) < 0.4);
  }
}

// what makes each one itself
{
  const P = id => buildAircraft(id).paint;
  const fs = P('fs17').WING;      // root leading edge, tip leading edge: the tip must be AHEAD of the root
  check('fs17: the wing sweeps forward (tip ahead of the root, front and back)', fs[1][1] < fs[0][1] - 1 && fs[2][1] < fs[4][1] - 2, `${fs[0][1]} to ${fs[1][1]}`);
  const aj = P('aj8').WING;
  check('aj8: the wing is straight (hardly any sweep)', Math.abs(aj[1][1] - aj[0][1]) < 1, `${aj[0][1]} to ${aj[1][1]}`);
  const cj = P('cj3').WING;
  check('cj3: the wing sweeps back', cj[1][1] > cj[0][1] + 2.5, `${cj[0][1]} to ${cj[1][1]}`);
  const a = buildAircraft('aj8').anchors, c = buildAircraft('cj3');
  check('aj8: two pipes side by side at the very tail, the gun low on one side of the nose', a.flames.every(f => Math.abs(f.x) < 0.8 && f.z > 8) && a.gun.y < -0.3 && a.gun.x > 0.3 && a.gun.z < -7);
  check('aj8: a butterfly tail (no tailplane, nothing called a rudder or an elevator)', buildAircraft('aj8').paint.STAB === null && !buildAircraft('aj8').movers.some(v => /^(rudder|elevator|stab)[RL]?$/.test(v.name)));
  check('cj3: one pipe on the middle line at the very tail', c.anchors.flames.length === 1 && Math.abs(c.anchors.flames[0].x) < 0.01 && c.anchors.flames[0].z > c.paint.TAIL_Z);
}

console.log(fails ? `${fails} checks FAILED (${passes} passed)` : `foesjets: ${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
