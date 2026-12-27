// The JETS bot's three aircraft (VG-31, BW-52, TB-12) in plain Node. Beyond the contract's own test
// (tools/aircrafttest.node.mjs) this proves, by numbers, the things the contract asks to be proven by eye:
// every moving piece is a closed solid that faces outward, and each control moves it the right way.
//   node tools/modeljetstest.node.mjs            (add --list to see every check with its numbers)
import { frontShare } from './facing.mjs';
import * as THREE from 'three';
import { buildAircraft, poseOf, anchorNow } from '../src/aircraft/index.js';

let failed = 0, passed = 0;
const list = process.argv.includes('--list');          // --list prints every check with its numbers, not only the failures
const ok = (cond, what) => { if (cond) { passed++; if (list) console.log('ok   ' + what); } else { failed++; console.log('FAIL ' + what); } };
const DEG = Math.PI / 180;
// (the undercarriage: a piece driven by `gear` alone. It is not a control surface, has a triangle budget of its own
// and is checked standing on the ground by tools/geartest.node.mjs)
const slides = v => /^(nose|main)(Foot|Tyre)/.test(v.name), deck = v => v.name === 'hook' || v.name === 'launchBar';          // (tools/hooktest and touchtest look after these)
const gearOnly = v => (Object.keys(v.by).length === 1 && 'gear' in v.by) || slides(v) || v.name === 'launchBar';
const bayOnly = v => Object.keys(v.by).length === 1 && 'bay' in v.by;          // (a weapon bay: not drawn either while it is shut)
const gearTriangles = m => m.movers.filter(v => gearOnly(v) || bayOnly(v)).reduce((n, v) => n + v.geo.index.count / 3, 0);

// volume (positive when the faces look outward) and how far from closed a piece is (0 = no open edges)
function measure(g) {
  const p = g.attributes.position, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), sum = new THREE.Vector3();
  let vol = 0, area = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    vol += a.dot(n) / 6; sum.add(n); area += n.length() / 2;
  }
  return { vol, open: sum.length() / 2 / (area || 1) };
}
const box = g => { g.computeBoundingBox(); return g.boundingBox; };
// Where a mover's points are, in the aircraft's own coordinates, when the pilot does `input`.
function placed(model, name, input) {
  const m = model.movers.find(v => v.name === name), q = new THREE.Quaternion().setFromAxisAngle(m.axis, poseOf(model, input)[name]);
  const p = m.geo.attributes.position, out = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) out.push(v.fromBufferAttribute(p, i).applyQuaternion(q).add(m.rest ?? m.origin).clone());      // (a mover on a mover: where it sits with its parent at rest)
  return out;
}
// The points of a mover that sit furthest behind its hinge at rest (its trailing edge), as indexes.
function trailingEdge(model, name) {
  const rest = placed(model, name, {}), o = model.movers.find(v => v.name === name).origin;
  let far = -Infinity;
  for (const p of rest) far = Math.max(far, p.z - o.z);
  return rest.map((p, i) => (p.z - o.z > far - 0.05 ? i : -1)).filter(i => i >= 0);
}
// How far the trailing edge moves for an input, in metres: { x, y, z }.
function trailing(model, name, input) {
  const rest = placed(model, name, {}), now = placed(model, name, input), d = new THREE.Vector3(), ix = trailingEdge(model, name);
  for (const i of ix) d.add(now[i]).sub(rest[i]);
  return d.divideScalar(ix.length);
}
const span = pts => { let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); } return [lo, hi]; };

for (const id of ['vg31', 'bw52', 'tb12', 'dl9', 'st44']) {
  const m = buildAircraft(id), t = id + ':', names = m.movers.map(v => v.name);
  ok(m.source === 'module', `${t} has a shape module of its own`);
  ok(m.triangles - gearTriangles(m) <= 27000, `${t} is inside the 27,000 triangles it may fly with (${m.triangles - gearTriangles(m)})`);
  ok(gearTriangles(m) > 0 && gearTriangles(m) <= 9200 && m.triangles <= 32000, `${t} its undercarriage and its weapon bay are inside 9,200 more and all of it inside 32,000 (${gearTriangles(m)})`);
  for (const v of m.movers) {
    // (wheel wells and weapon bays: they lie still, and are movers only so that they go when the gear does or the bay shuts)
    if (/^(darkWells|bayWell)$/.test(v.name)) { ok((gearOnly(v) || bayOnly(v)) && v.geo.index.count > 300, `${t} ${v.name} has walls and a roof`); continue; }
    if (/^(wellFrames|bayFrames)$/.test(v.name)) { const s = measure(v.geo); ok((gearOnly(v) || bayOnly(v)) && s.open < 2e-2 && s.vol > 0, `${t} ${v.name}: frames and pipes face outward (${s.open.toExponential(1)})`); continue; }
    // (a wheel door's inner face rides the door's hinge rod, in the undercarriage's paint, round 18: the two are measured as they lie once the door has begun to open)
    const rod = /Door.*Hinge$/.test(v.name) ? v : /Door/.test(v.name) && m.moverByName[v.parent]?.name.endsWith('Hinge') ? m.moverByName[v.parent] : null; let shape = v.geo;
    if (rod) { const door = m.movers.find(x => x.parent === rod.name), hung = rod.geo.clone().applyMatrix4(new THREE.Matrix4().makeRotationAxis(rod.axis, Math.sign(rod.by.gear) * door.max)), n = door.geo.attributes.position.count;
      shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute([...door.geo.attributes.position.array, ...hung.attributes.position.array], 3)); shape.setIndex([...door.geo.index.array, ...[...hung.index.array].map(i => i + n)]); }
    const s = measure(shape);
    // (the VG-31's wing has a flap cut out of it: the front of that bay is closed at its ends by the pieces beside it)
    // (the ribs inside a weapon bay's door leave out the faces that lie on the door: nobody can see them)
    ok(s.open < (v.name.startsWith('bayDoor') ? 0.1 : id === 'vg31' && v.name.startsWith('wing') ? 1e-2 : 1e-4), `${t} ${v.name} is a closed piece (${s.open.toExponential(1)})`);
    ok(s.vol > 0, `${t} ${v.name} faces outward (volume ${s.vol.toFixed(4)})`);
    if (slides(v) || deck(v)) continue;
    const biggest = Math.max(...Object.values(v.by).flat().map(Math.abs));        // (a one-way drive is a pair)
    // (a leg, a tyre or a door rides a pin or a hinge rod that turns too, so that it can wait: what counts is all
    // of them together at gear 1; tools/geartest.node.mjs checks the waiting)
    if (gearOnly(v)) {
      const turn = x => Math.max(-x.max, Math.min(x.max, x.by.gear)), carries = m.movers.some(x => x.parent === v.name);
      let all = 0;
      for (let x = v; x; x = m.moverByName[x.parent]) all += turn(x);
      all = Math.abs(all);
      if (carries) ok(biggest >= 60 * DEG && v.max <= 90 * DEG, `${t} ${v.name} carries a leg or a door`);
      else ok(all >= 60 * DEG && all <= 110 * DEG && v.max <= 90 * DEG, `${t} ${v.name} swings right out of the way (${(all / DEG).toFixed(0)} degrees)`);
    }
    else ok(biggest >= 5 * DEG && v.max <= (bayOnly(v) ? 90 : 60) * DEG, `${t} ${v.name} moves a believable amount (${(biggest / DEG).toFixed(0)} of ${(v.max / DEG).toFixed(0)} degrees)`);
  }
  // (open where nobody sees: under the skin's opening both are left out since round 25)
  for (const k of ['pilot', 'seat']) { const s = frontShare(m.parts[k]); ok(s > 0.97, `${t} ${k} shows its front wherever it is seen (${(s * 100).toFixed(1)} of 100)`); }
  for (const k of ['frame', 'lights', 'dark']) ok(!!m.parts[k], `${t} has the part ${k}`);
  // from the seat the skin is cut away along `paint.well`; the shared instrument panel stands 0.85 m ahead of the
  // eye, and any skin left nearer than that shows as a pale band across it (the BW-52 and the TB-12 in round 4)
  { const ahead = m.anchors.eye.z - Math.min(...m.paint.well.map(p => p[1])); ok(ahead >= 0.85, `${t} the cockpit opening starts at least 0.85 m ahead of the eye (${ahead.toFixed(2)} m)`); }
  // the pilot's head is under the glass; the eye is ahead of the head and behind the windscreen
  const glass = box(m.parts.canopy), A = m.anchors;
  ok(A.head.y < glass.max.y - 0.1 && A.head.z > glass.min.z && A.head.z < glass.max.z, `${t} the pilot's head is under the glass`);
  ok(A.eye.z < A.head.z && A.eye.z > glass.min.z + 0.3 && A.eye.y < glass.max.y, `${t} the eye is ahead of the head, behind the windscreen`);
  // each flame starts on the middle line of a jet pipe, just inside its exit
  const noz = box(m.parts.nozzles);
  A.flames.forEach((f, i) => {
    const c = box(m.discs[i]).getCenter(new THREE.Vector3());
    ok(Math.hypot(f.x - c.x, f.y - c.y) < 0.02 && f.z > c.z && f.z <= noz.max.z + 0.01 && f.z > noz.max.z - 0.4, `${t} flame ${i} starts at the exit of pipe ${i}`);
  });
  // a cheap version for a long way off: the same aircraft in far fewer triangles
  const far = buildAircraft(id, { far: true });
  ok(far.triangles < 1400 && far.triangles > 300, `${t} the far-off version is cheap (${far.triangles} triangles)`);
  ok(Math.abs(far.size.span - m.size.span) < 0.6 && Math.abs(far.size.length - m.size.length) < 1.2, `${t} the far-off version is the same size`);
  for (const k of ['skin', 'dark', 'canopy', 'nozzles', 'bores']) ok(!!far.parts[k], `${t} the far-off version has the part ${k}`);
  ok(far.discs.length === m.discs.length, `${t} the far-off version has as many pipes`);

  // ---- each control moves its surfaces the right way (docs/AIRCRAFT.md, "Moving parts")
  if (id === 'vg31') {
    for (const k of ['stabR', 'stabL']) ok(trailing(m, k, { pitch: 1 }).y > 0.15, `${t} stick back lifts the trailing edge of ${k}`);
    ok(trailing(m, 'stabR', { roll: 1 }).y > 0.05 && trailing(m, 'stabL', { roll: 1 }).y < -0.05, `${t} stick right: right tailplane trailing edge up, left down`);
    ok(trailing(m, 'rudder', { yaw: 1 }).x > 0.1, `${t} yaw right swings the rudder's trailing edge to the right`);
    ok(trailing(m, 'brake', { brake: 1 }).y > 0.5, `${t} the air brake opens upward`);
    // the tailplanes stand on top of the fin (round 23) and hang a little; pulled or pushed right over, they stay clear of the rudder under them
    const sr = placed(m, 'stabR', {}), tipY = Math.min(...sr.map(p => p.y)), rootY = Math.max(...sr.map(p => p.y));
    ok(tipY > 2.8 && rootY - tipY > 0.1 && rootY - tipY < 0.6, `${t} the tailplanes stand on the fin and hang a little (${(rootY - tipY).toFixed(2)} m from root to tip)`);
    const rudderTop = Math.max(...placed(m, 'rudder', { yaw: 1 }).map(p => p.y)), low = Math.min(...[1, -1].flatMap(pitch => placed(m, 'stabR', { pitch, roll: 1 })).filter(p => p.x < 0.7).map(p => p.y));
    ok(low > rudderTop + 0.05, `${t} the tailplanes, right over, clear the rudder by ${(low - rudderTop).toFixed(2)} m`);
    // the wing: spread, it fits the sheet; swept, both tips go back and in
    const spread = span([...placed(m, 'wingR', {}), ...placed(m, 'wingL', {})]), swept = span([...placed(m, 'wingR', { sweep: 1 }), ...placed(m, 'wingL', { sweep: 1 })]);
    ok(spread[1] <= 7.21 && spread[0] >= -7.21, `${t} spread, the wing fits the paint sheet (${spread.map(x => x.toFixed(2))})`);
    ok(swept[1] < spread[1] - 1 && Math.abs(swept[0] + swept[1]) < 0.01, `${t} swept, the span closes up evenly (${(spread[1] * 2).toFixed(1)} m to ${(swept[1] * 2).toFixed(1)} m)`);
    for (const k of ['wingR', 'wingL']) {
      const s = k === 'wingR' ? 1 : -1, mv = m.movers.find(v => v.name === k);
      // the leading edge's sweep, from the most forward point near two stations along the wing
      const sweepOf = input => {
        const pts = placed(m, k, input), q = new THREE.Quaternion().setFromAxisAngle(mv.axis, -poseOf(m, input)[k]);
        const lead = d => { let best = null; pts.forEach(p => { const r = p.clone().sub(mv.origin).applyQuaternion(q); if (Math.abs(r.x * s - d) < 0.3 && (!best || r.z < best.r.z)) best = { r, p }; }); return best.p; };
        const a = lead(0.62), b = lead(3.9);          // (two stations the wing still has now a flap is cut out of it)
        return Math.atan2(b.z - a.z, (b.x - a.x) * s) / DEG;
      };
      const a0 = sweepOf({}), a1 = sweepOf({ sweep: 1 });
      ok(Math.abs(a0 - 20) < 2.5 && Math.abs(a1 - 65) < 2.5, `${t} ${k} sweeps from about 20 degrees to about 65 (${a0.toFixed(1)} to ${a1.toFixed(1)})`);
      ok(Math.abs(mv.axis.y) > 0.999, `${t} ${k} turns about an upright pivot`);
    }
    // swept, the wing's leading edge falls on the line of the glove's (so the two read as one edge): the glove's
    // outline is the first of the painter's extra lines, the wing's leading edge is found from its points
    {
      const G = m.paint.more[0].pts, slope = (G[1][1] - G[0][1]) / (G[1][0] - G[0][0]), mv = m.movers.find(v => v.name === 'wingR');
      const pts = placed(m, 'wingR', { sweep: 1 }), q = new THREE.Quaternion().setFromAxisAngle(mv.axis, -poseOf(m, { sweep: 1 }).wingR);
      let worst = 0, n = 0;
      for (const d of [0.62, 0.78, 1.82, 2.86, 3.9]) {         // the wing's own stations, in metres out from the pivot (the flap is cut between 0.78 and 3.9; the edge is straight between the stations it has)
        let best = null;
        pts.forEach(p => { const r = p.clone().sub(mv.origin).applyQuaternion(q); if (Math.abs(r.x - d) < 0.05 && (!best || r.z < best.r.z)) best = { r, p }; });
        if (!best) continue;
        const off = (best.p.z - G[1][1]) - slope * (best.p.x - G[1][0]);            // how far behind the glove's line, along z
        worst = Math.max(worst, Math.abs(off)); n++;
      }
      ok(n >= 2 && worst < 0.12, `${t} swept, the wing's leading edge lies on the glove's line (within ${worst.toFixed(3)} m)`);
    }
    // swept back, the wing stays clear of the tailplanes
    const wingBack = Math.max(...placed(m, 'wingR', { sweep: 1 }).filter(p => p.x > 1.9).map(p => p.z));
    const stabFront = Math.min(...placed(m, 'stabR', {}).filter(p => p.x > 4.0).map(p => p.z));
    ok(wingBack < stabFront, `${t} swept, the wing ends at z ${wingBack.toFixed(2)}, ahead of the tailplane's outer part (${stabFront.toFixed(2)})`);
  }
  if (id === 'tb12') {
    // the wishbone tail: both surfaces lift their trailing edges to pitch up, and swing them right to yaw right
    for (const k of ['ruddervatorR', 'ruddervatorL']) {
      ok(trailing(m, k, { pitch: 1 }).y > 0.05, `${t} stick back lifts the trailing edge of ${k} (${trailing(m, k, { pitch: 1 }).y.toFixed(2)} m)`);
      ok(trailing(m, k, { yaw: 1 }).x > 0.05, `${t} yaw right swings the trailing edge of ${k} to the right (${trailing(m, k, { yaw: 1 }).x.toFixed(2)} m)`);
    }
    ok(m.paint.STAB === null && !names.includes('elevator'), `${t} has no tailplane: the two leaning surfaces do both jobs`);
    const apex = Math.min(...placed(m, 'ruddervatorR', {}).map(p => p.x));
    ok(apex < 0.5, `${t} the two tail surfaces lean in to meet over the jet (the right one's moving piece reaches x ${apex.toFixed(2)})`);
    ok(trailing(m, 'aileronR', { roll: 1 }).y > 0.05 && trailing(m, 'aileronL', { roll: 1 }).y < -0.05, `${t} stick right: right aileron up, left aileron down`);
    for (const k of ['flapR', 'flapL']) ok(trailing(m, k, { flap: 1 }).y < -0.1, `${t} ${k} comes down for slow flight`);
    ok(trailing(m, 'brake', { brake: 1 }).y < -0.4, `${t} the air brake opens downward under the belly`);
  }
  if (id === 'vg31') {
    for (const k of ['flapR', 'flapL']) {
      ok(m.moverByName[k].parent === 'wing' + k.slice(-1), `${t} ${k} rides the swinging wing`);
      ok(trailing(m, k, { flap: 1 }).y < -0.1, `${t} ${k} comes down for slow flight`);
    }
    for (const k of ['slatR', 'slatL']) {
      const mean = input => placed(m, k, input).reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(m.moverByName[k].geo.attributes.position.count);
      const d = mean({ flap: 1 }).sub(mean({}));
      ok(m.moverByName[k].parent === 'wing' + k.slice(-1) && d.z < -0.04 && d.y < -0.03, `${t} ${k} rides the wing and slides forward and down for slow flight (${d.z.toFixed(2)} m, ${d.y.toFixed(2)} m)`);
    }
    const tipR = m.anchors.wingtips[0], lampR = m.anchors.lights.right;
    ok(tipR.on === 'wingR' && lampR.on === 'wingR', `${t} the right trail and navigation light ride the right wing`);
    const a0 = anchorNow(m, poseOf(m, {}), tipR).clone(), a1 = anchorNow(m, poseOf(m, { sweep: 1 }), tipR).clone();
    ok(a1.x < a0.x - 1 && a1.z > a0.z + 1, `${t} swept, the trail starts further in and further back (x ${a0.x.toFixed(1)} to ${a1.x.toFixed(1)}, z ${a0.z.toFixed(1)} to ${a1.z.toFixed(1)})`);
  }
  if (id === 'dl9') {
    ok(m.paint.STAB === null && !names.some(n => /stab|fore/.test(n)), `${t} has no tailplane and no foreplanes`);
    for (const k of ['inboardR', 'inboardL', 'elevonR', 'elevonL']) ok(trailing(m, k, { pitch: 1 }).y > 0.1, `${t} stick back lifts the trailing edge of ${k}`);
    ok(trailing(m, 'elevonR', { roll: 1 }).y > 0.05 && trailing(m, 'elevonL', { roll: 1 }).y < -0.05, `${t} stick right: right elevon up, left elevon down`);
    for (const k of ['rudderR', 'rudderL']) ok(trailing(m, k, { yaw: 1 }).x > 0.05, `${t} yaw right swings the trailing edge of ${k} to the right`);
    ok(box(m.moverByName.rudderR.geo).min.x + m.moverByName.rudderR.origin.x > 4.5, `${t} the fins stand on the wingtips`);
    ok(trailing(m, 'brake', { brake: 1 }).y < -0.4, `${t} the air brake opens downward under the belly`);
  }
  if (id === 'st44') {
    ok(m.anchors.flames.length === 2 && names.includes('rudderR') && names.includes('rudderL'), `${t} has two engines and two fins`);
    ok(box(m.moverByName.rudderR.geo).min.x + m.moverByName.rudderR.origin.x > 3.3, `${t} the fins stand on the tailplane's tips, not on the body`);
    for (const k of ['elevatorR', 'elevatorL']) ok(trailing(m, k, { pitch: 1 }).y > 0.1, `${t} stick back lifts the trailing edge of ${k}`);
    ok(trailing(m, 'aileronR', { roll: 1 }).y > 0.05 && trailing(m, 'aileronL', { roll: 1 }).y < -0.05, `${t} stick right: right aileron up, left aileron down`);
    for (const k of ['flapR', 'flapL']) ok(trailing(m, k, { flap: 1 }).y < -0.1, `${t} ${k} comes down for slow flight`);
    for (const k of ['rudderR', 'rudderL']) ok(trailing(m, k, { yaw: 1 }).x > 0.05, `${t} yaw right swings the trailing edge of ${k} to the right`);
    ok(trailing(m, 'brake', { brake: 1 }).y > 0.4, `${t} the air brake opens upward on the back`);
  }
  if (id === 'dl9' || id === 'tb12') {
    // (their petals were movers until round 10: twelve draw calls. The pipe's own material opens and shuts them now,
    // which it does for any aircraft with nothing driven by `thrust`: see `pinch` in src/jet.js)
    ok(!m.movers.some(v => v.by.thrust), `${t} leaves its petals to the pipe's own material`);
  }
  if (id === 'bw52') {
    ok(m.paint.STAB === null && m.paint.TAIL === null, `${t} has no tail for the painter`);
    ok(!names.some(n => /rudder|stab|fin/.test(n)), `${t} has no tail surfaces`);
    for (const k of ['elevonR', 'elevonL', 'inboardR', 'inboardL']) ok(trailing(m, k, { pitch: 1 }).y > 0.1, `${t} stick back lifts the trailing edge of ${k}`);
    ok(trailing(m, 'elevonR', { roll: 1 }).y > 0.05 && trailing(m, 'elevonL', { roll: 1 }).y < -0.05, `${t} stick right: right elevon up, left elevon down`);
    // the split tips: how far apart the trailing edges of the two halves stand, on each side
    const gape = (side, input) => {
      const y = name => { const pts = placed(m, name, input), ix = trailingEdge(m, name); return ix.reduce((a, i) => a + pts[i].y, 0) / ix.length; };
      return y('splitUp' + side) - y('splitDown' + side);
    };
    const rest = gape('R', {});
    ok(Math.abs(rest) < 0.02 && Math.abs(rest - gape('L', {})) < 1e-6, `${t} the split tips rest shut, the same both sides (${rest.toFixed(3)} m)`);
    ok(gape('R', { yaw: 1 }) > rest + 0.1 && Math.abs(gape('L', { yaw: 1 })) < 0.02, `${t} yaw right opens the right tip (${gape('R', { yaw: 1 }).toFixed(2)} m) and leaves the left shut (${gape('L', { yaw: 1 }).toFixed(3)} m)`);
    ok(gape('L', { yaw: -1 }) > rest + 0.1 && Math.abs(gape('R', { yaw: -1 })) < 0.02, `${t} yaw left opens the left tip and leaves the right shut`);
    ok(gape('R', { brake: 1 }) > 0.5 && gape('L', { brake: 1 }) > 0.5, `${t} the brake opens both tips wide (${gape('R', { brake: 1 }).toFixed(2)} m)`);
    let never = true;
    for (const yaw of [-1, -0.5, 0, 0.5, 1]) for (const brake of [0, 0.5, 1]) for (const side of ['R', 'L']) if (gape(side, { yaw, brake }) < 0) never = false;
    ok(never, `${t} the two halves of a split tip never pass through each other`);
  }
}
// ---- round 6: what the other bots need from these five
// a cheap shape for a long way off (a friend is drawn with it: more than 3,000 triangles and it is flown as the first
// jet), with the same anchors; and rails for the missiles, in pairs, clear of the wingtips
for (const id of ['vg31', 'bw52', 'tb12', 'dl9', 'st44']) {
  const far = buildAircraft(id, { far: true }), m = buildAircraft(id), t = id + ':';
  ok(far.triangles <= 3000 && far.triangles >= 300, `${t} has a far-off shape under 3,000 triangles (${far.triangles})`);
  ok(far.anchors.gear.length === 0 && !far.movers.some(gearOnly), `${t} its far-off shape carries no undercarriage`);
  ok(Math.abs(far.size.span - m.size.span) < 1.2 && Math.abs(far.size.length - m.size.length) < 1.2, `${t} its far-off shape is the same size (${far.size.span.toFixed(1)} x ${far.size.length.toFixed(1)} m)`);
  const R = m.anchors.rails, tip = m.anchors.wingtips[0].x;
  ok(R.length >= 4 && R.length % 2 === 0 && R.every((r, i) => (i % 2 ? r.x < 0 : r.x > 0)), `${t} has rails in pairs, right then left (${R.length})`);
  // (the DL-9 carries fins on its wingtips and the ST-44 pods: a missile needs a metre of room from them)
  const room = id === 'dl9' || id === 'st44' ? 1 : -0.05;
  ok(R.every(r => Math.abs(r.x) <= tip - room), `${t} its rails are on the wing${room > 0 ? ', a metre or more inside the tips' : ''}`);
}
// the FOES bot's slat and eyelid, folded into the kit this round, give the same pieces from either file
{
  const K = await import('../src/airframe-kit.js'), F = await import('../src/aircraft/foes-kit.js');
  const same = (x, y) => x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-7);
  const at = s => ({ le: [s, 0.02 * s, -1 + 0.4 * s], te: [s, 0.02 * s, 1.2], t: 0.06, s });
  const a = K.slat({ sign: 1, at, a: 1.2, b: 4.0 }), b = F.slat({ sign: 1, at, a: 1.2, b: 4.0 });
  ok(same(a.geo.attributes.position.array, b.geo.attributes.position.array) && same(a.origin, b.origin) && same(a.axis, b.axis), 'kit: slat() is the FOES bot\'s, piece for piece');
  const e = { x: 0, y: 0, z0: 7, z1: 7.6, r0: 0.5, r1: 0.42, up: 1, pivot: [0, 0, 7.05] };
  ok(same(K.eyelid(e).attributes.position.array, F.eyelid(e).attributes.position.array), 'kit: eyelid() is the FOES bot\'s, piece for piece');
}
console.log(failed ? `${failed} checks FAILED (${passed} passed)` : `model jets: ${passed} passed, 0 failed`);
process.exit(failed ? 1 : 0);
