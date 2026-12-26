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
import { buildCockpit } from '../src/aircraft/cockpits.js';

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

// ---- the view from the seat. Since round 6 each aircraft has an inside of its own (src/aircraft/cockpits.js). The
// aircraft's own skin is still drawn, cut away only where `paint.well` says (the painter gives that part of the sheet
// a low alpha). So: a line of sight from the eye to every screen, every dial and a spread of points all over the tub,
// and what skin it meets that is not cut away. A point that the tub itself hides from the pilot does not count.
// (Until round 14 this aimed at the first jet's panel, 0.84 m wide, which no other aircraft has: it called two corners of
// the flat windscreens' decks "in the way" where nothing stands behind them but the shelf beside the panel.)
const inPoly = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function blocked(id, model) {
  const eye = model.anchors.eye, o = new THREE.Vector3(eye.x, eye.y, eye.z), seat = buildCockpit(id, model);
  const targets = [], hits = [], well = model.paint.well;
  for (const f of Object.values(seat.screens)) for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) targets.push([0, 1, 2].map(c => (f[0][c] * (4 - i) + f[1][c] * i) / 4 * (4 - k) / 4 + (f[3][c] * (4 - i) + f[2][c] * i) / 4 * k / 4));
  for (const d of seat.dials) for (let i = 0; i < 8; i++) targets.push([d.centre[0] + d.radius * Math.cos(i * Math.PI / 4), d.centre[1] + d.radius * Math.sin(i * Math.PI / 4), d.centre[2]]);
  const T = seat.tub.attributes.position, TI = seat.tub.index, many = TI ? TI.count : T.count;
  for (let i = 0; i < T.count; i += 23) if (T.getZ(i) < eye.z - 0.1) targets.push([T.getX(i), T.getY(i), T.getZ(i)]);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3(), bc = new THREE.Vector3(), ray = new THREE.Ray(), to = new THREE.Vector3(), d = new THREE.Vector3();
  // does the tub itself stand before this point, as the pilot sees it?
  const p = new THREE.Vector3(), r = new THREE.Vector3(), w = new THREE.Vector3(), at = new THREE.Vector3(), line = new THREE.Ray(), corner = i => (TI ? TI.getX(i) : i);
  const behind = (from, dir, len) => {
    line.set(from, dir);
    for (let i = 0; i < many; i += 3) { p.fromBufferAttribute(T, corner(i)); r.fromBufferAttribute(T, corner(i + 1)); w.fromBufferAttribute(T, corner(i + 2)); if (line.intersectTriangle(p, r, w, false, at) && at.distanceTo(from) < len - 0.012) return true; }
    return false;
  };
  for (const name of ['skin', 'dark']) {
    const g = model.parts[name]; if (!g) continue;
    const P = g.attributes.position, U = g.attributes.uv, I = g.index, n = I ? I.count : P.count, nearby = [];
    for (let i = 0; i < n; i += 3) {
      const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
      a.fromBufferAttribute(P, ia); b.fromBufferAttribute(P, ib); c.fromBufferAttribute(P, ic);
      if (Math.max(a.z, b.z, c.z) < eye.z - 1.0 || Math.min(a.z, b.z, c.z) > eye.z + 0.05 || Math.min(Math.abs(a.x), Math.abs(b.x), Math.abs(c.x)) > 0.7) continue;
      nearby.push([ia, ib, ic]);
    }
    for (const t of targets) {
      to.set(...t); d.copy(to).sub(o); const len = d.length(); ray.set(o, d.normalize());
      for (const [ia, ib, ic] of nearby) {
        a.fromBufferAttribute(P, ia); b.fromBufferAttribute(P, ib); c.fromBufferAttribute(P, ic);
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
        const dist = hit.distanceTo(o); if (dist < 0.03 || dist > len - 0.01) continue;
        if (name === 'skin' && well) {          // is this bit of skin cut away from the seat? (where its paint falls inside the opening)
          THREE.Triangle.getBarycoord(hit, a, b, c, bc);
          const u = U.getX(ia) * bc.x + U.getX(ib) * bc.y + U.getX(ic) * bc.z, v2 = U.getY(ia) * bc.x + U.getY(ib) * bc.y + U.getY(ic) * bc.z;
          if (u < 0.5 && v2 < 0.745 && inPoly(well, (u - 0.25) * 28.8, v2 * 21 / 0.74 - 10.5)) continue;
        }
        if (behind(o, ray.direction, len)) continue;
        hits.push({ name, at: hit.toArray().map(x => +x.toFixed(2)) });
      }
    }
  }
  return { hits: hits.length, rays: targets.length, where: hits };
}

const WANT = {
  fs17: { engines: 2, pitch: [['stabR'], ['stabL']], roll: ['flaperonR', 'flaperonL'], yaw: ['rudder'], brake: [['brake', 'y', 1]], flap: ['flaperonR', 'flaperonL'] },
  aj8: { engines: 2, pitch: [['ruddervatorR'], ['ruddervatorL']], roll: ['aileronTopR', 'aileronTopL'], roll2: ['aileronBottomR', 'aileronBottomL'], yaw: ['ruddervatorR', 'ruddervatorL'],
    brake: [['aileronTopR', 'y', 1], ['aileronTopL', 'y', 1], ['aileronBottomR', 'y', -1], ['aileronBottomL', 'y', -1]], flap: ['flapR', 'flapL'], rails: 8 },
  cj3: { engines: 1, pitch: [['stabR'], ['stabL']], roll: ['aileronR', 'aileronL'], yaw: ['rudder'], brake: [['brakeR', 'x', 1], ['brakeL', 'x', -1]], flap: ['flapR', 'flapL'], nozzle: [['eyelidTop', 1], ['eyelidBottom', -1]] },
};

for (const id of Object.keys(WANT)) {
  const W = WANT[id], m = buildAircraft(id), t = `${id}:`, entry = AIRFRAMES.find(a => a.id === id);
  check(`${t} has a shape of its own`, m.source === 'module', m.source);
  // (the undercarriage, src/aircraft/gear.js, is counted apart: tools/geartest.node.mjs and the 20,000 top in aircrafttest)
  const gearOnly = v => Object.keys(v.by).every(k => ['gear', 'squat', 'bar', 'press', 'dip', 'spin', 'spinN'].includes(k)), own = m.triangles - m.movers.filter(gearOnly).reduce((n, v) => n + v.geo.index.count / 3, 0);
  check(`${t} stays inside the 27,000 triangles it may fly with`, own <= 27000, `${own}`);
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
  // slats: the NOSE of each goes down with the flaps (and the slat is ahead of the wing's middle, on its own side)
  for (const side of ['R', 'L']) {
    const name = 'slat' + side, d = moved(m, name, { flap: 1 }, true), mv = m.movers.find(x => x.name === name);
    check(`${t} flap: ${name}'s nose goes down and forward`, !!d && d.y < -0.04 && d.z < -0.03 && Math.abs(d.x) < 0.08, d ? `${d.y.toFixed(3)} ${d.z.toFixed(3)} ${d.x.toFixed(3)}` : 'missing');
    check(`${t} ${name} is on its own side and turns about the leading edge`, !!mv && Math.sign(mv.origin.x) === (side === 'R' ? 1 : -1) && mv.axis.x > 0.7, mv ? `${mv.origin.x.toFixed(2)} ${mv.axis.x.toFixed(2)}` : 'missing');
    const push = moved(m, name, { pitch: -1 }, true);
    check(`${t} ${name} never rises above the wing`, !!push && push.y < 0.001, push ? push.y.toFixed(3) : 'missing');
  }
  // nozzle pieces that are movers: with the burner lit the top one's back edge is HIGHER and the bottom one's LOWER (open)
  for (const [name, sign] of W.nozzle ?? []) {
    const d = moved(m, name, { thrust: 1 }), mv = m.movers.find(x => x.name === name);
    check(`${t} burner: ${name} opens`, !!d && d.y * sign > 0.05, d ? d.y.toFixed(3) : 'missing');
    check(`${t} ${name} is drawn in the nozzle's own metal`, mv?.material === 'nozzles', mv?.material);
  }
  // from the pilot's seat nothing of the aircraft's own skin stands between the eye and the instrument panel
  { const r = blocked(id, m); check(`${t} the pilot sees all of the cockpit, panel first (${r.rays} lines of sight)`, r.hits <= 0.006 * r.rays, `${r.hits} blocked, first at ${r.where[0]?.at}`); }
  // every mover turns a real amount for its main input and no more than a real surface does
  for (const mv of m.movers.filter(v => !gearOnly(v))) {
    const most = Math.max(...Object.values(mv.by).flat().map(Math.abs));          // (a drive may be a pair: one way only)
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
