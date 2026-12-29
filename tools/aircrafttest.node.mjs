// Every flyable aircraft against the contract in docs/AIRCRAFT.md, in plain Node (no browser).
//   node tools/aircrafttest.node.mjs            every aircraft in the table
//   node tools/aircrafttest.node.mjs vg31 tb12  only these
//   node tools/aircrafttest.node.mjs --strict   also fail while any aircraft still shows a stand-in shape
// One line an aircraft says where its shape comes from, how big it is and what moves.
import { IDS as THESE } from './ids.mjs';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, poseOf, anchorNow, assembleAircraft, hasOwnShape, cockpitFor, DRIVE_INPUTS } from '../src/aircraft/index.js';

const args = process.argv.slice(2), strict = args.includes('--strict'), only = args.filter(a => !a.startsWith('--'));
let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const finite = arr => { for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) return false; return true; };
const pts = (a, n = 2) => Array.isArray(a) && a.length >= n && a.every(p => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite));

const LIMIT = { x: 7.2, z0: -10.5, z1: 10.5, triangles: 32000 };      // the paint sheet's edges, and a hard top on triangles
let own = 0;
for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
  if (only.length && !only.includes(a.id)) continue;
  const t = `${a.id}:`;
  let m;
  try { m = buildAircraft(a.id); } catch (e) { check(`${t} builds`, false, String(e?.stack ?? e).split('\n').slice(0, 3).join(' | ')); continue; }
  if (hasOwnShape(a.id)) own++;
  const mine = m.source === 'module';        // a shape module is held to every rule; older shapes only to the ones they always met

  // the pieces
  for (const need of ['skin', 'canopy', 'nozzles', 'bores']) check(`${t} has the part ${need}`, !!m.parts[need]?.isBufferGeometry);
  check(`${t} has a glowing back wall for each jet pipe`, m.discs.length >= 1 && m.discs.length === m.anchors.flames.length, `${m.discs.length} discs, ${m.anchors.flames.length} flames`);
  if (mine) check(`${t} has as many flames as the table says it has engines`, m.anchors.flames.length === (a.engines ?? 2) * (a.id === 'hd90' ? 2 : 1), `${m.anchors.flames.length} flames, ${a.engines ?? 2} engines`);      // (the Stormglass's two engines blow through two broad cells each)
  const all = [...Object.entries(m.parts), ...m.discs.map((g, i) => ['disc' + i, g]), ...m.movers.map(v => [v.name, v.geo])];
  for (const [name, g] of all) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    check(`${t} ${name} has positions, normals and paint coordinates`, !!P && !!N && !!U && N.count === P.count && U.count === P.count);
    if (!P || !N || !U) continue;
    check(`${t} ${name} has no bad numbers`, finite(P.array) && finite(N.array) && finite(U.array));
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < U.array.length; i++) { lo = Math.min(lo, U.array[i]); hi = Math.max(hi, U.array[i]); }
    // (the jet pipes have a sheet of their own that repeats round the pipe; legs, wheels and wells have none, and keep what they are in it: src/gear-look.js, lookgeartest)
    // (down an intake a dark piece's coordinates run from 2 to 3: what its shader paints there, src/aircraft/duct-look.js)
    // (nor has the seat: what each corner of it is made of, src/aircraft/seat-show.js, read in src/pilot-suit.js)
    if (name !== 'nozzles' && name !== 'bores' && name !== 'seat' && !/^(gear|tyre)$/.test(m.moverByName?.[name]?.material ?? '')) check(`${t} ${name} keeps its paint coordinates on the sheet`, lo >= -1e-6 && hi <= (name === 'dark' ? 6.98 : 1) + 1e-6, `${lo.toFixed(3)} to ${hi.toFixed(3)}`);      // (dark has no picture: 2 to 3 says a duct, 4 a piece in the coat, 5 soot in a pipe, 6 to 6.98 the inside of an open air brake: aircraft/duct-look.js)
  }
  check(`${t} is within the triangle limit`, m.triangles <= LIMIT.triangles, `${m.triangles}`);
  const b = m.size.box;
  if (mine) {
    // what is painted from the sheet (the skin and the movers drawn with it) has to lie inside the sheet's edges;
    // a pitot or an aerial drawn dark may poke out
    const sk = m.parts.skin.boundingBox.clone();
    for (const v of m.movers) if (v.material === 'skin') sk.union(v.geo.boundingBox.clone().translate(v.origin));
    check(`${t} fits the paint sheet from side to side (7.2 m each way)`, sk.min.x >= -(m.paint.reach ?? LIMIT.x) - 0.01 && sk.max.x <= (m.paint.reach ?? LIMIT.x) + 0.01, `${sk.min.x.toFixed(2)} to ${sk.max.x.toFixed(2)}`);
    check(`${t} fits the paint sheet from nose to tail (z -10.5 to 10.5)`, sk.min.z >= LIMIT.z0 - 0.01 && sk.max.z <= LIMIT.z1 + 0.01, `${sk.min.z.toFixed(2)} to ${sk.max.z.toFixed(2)}`);
    check(`${t} is the same on both sides, near enough`, Math.abs(b.min.x + b.max.x) < 0.2, `${b.min.x.toFixed(2)} and ${b.max.x.toFixed(2)}`);
    check(`${t} is the size of an aircraft`, m.size.span > 5 && m.size.length > 7.5 && m.size.height > 1.5 && m.size.height < 7.5, `${m.size.span.toFixed(1)} x ${m.size.height.toFixed(1)} x ${m.size.length.toFixed(1)} m`);
  }

  // what moves
  const names = new Set(m.movers.map(v => v.name));
  check(`${t} movers have names of their own`, names.size === m.movers.length && m.movers.every(v => !(v.name in m.parts)));
  for (const v of m.movers) {
    check(`${t} ${v.name} has a hinge`, v.origin?.isVector3 && v.axis?.isVector3 && Math.abs(v.axis.length() - 1) < 1e-6 && finite(v.origin.toArray()));
    check(`${t} ${v.name} is turned by something the pilot does`, (v.gone || Object.keys(v.by).length > 0) && Object.keys(v.by).every(k => DRIVE_INPUTS.includes(k)) && v.max > 0 && (v.by.turn ? v.max === Infinity && Object.keys(v.by).length === 1 : v.max <= (v.by.fold ? 2.7 : Math.PI / 2)), JSON.stringify(v.by));
    check(`${t} ${v.name} rides a mover that exists, if it rides one`, v.parent === null || (names.has(v.parent) && v.parent !== v.name));
    const pair = v.name.endsWith('R') ? v.name.slice(0, -1) + 'L' : v.name.endsWith('L') ? v.name.slice(0, -1) + 'R' : null;
    if (pair) check(`${t} ${v.name} has its other side`, names.has(pair));
  }
  const rest = poseOf(m, {});
  check(`${t} nothing is turned when the pilot does nothing`, Object.values(rest).every(x => x === 0));
  for (const k of DRIVE_INPUTS) {
    const pose = poseOf(m, { [k]: 1 });
    check(`${t} full ${k} keeps every mover inside its limit`, m.movers.every(v => Number.isFinite(pose[v.name]) && Math.abs(pose[v.name]) <= v.max + 1e-9));
    const back = poseOf(m, { [k]: -1 });
    check(`${t} full ${k} the other way too`, m.movers.every(v => Number.isFinite(back[v.name]) && Math.abs(back[v.name]) <= v.max + 1e-9));
  }
  if (mine) {
    const moved = k => m.movers.some(v => v.by[k]);
    check(`${t} something answers pitch, something answers roll`, moved('pitch') && moved('roll'));
  }
  let group = null;
  try { group = assembleAircraft(a.id, { input: { pitch: 1, roll: -1, yaw: 1, sweep: 1, brake: 1, flap: 1, thrust: 1 } }); } catch (e) { /* reported below */ }
  let meshes = 0; group?.traverse(o => { if (o.isMesh) meshes++; });
  check(`${t} goes together as one model`, !!group && meshes === Object.keys(m.parts).length + m.discs.length + m.movers.length);
  const pose1 = poseOf(m, { pitch: 1, roll: 1, yaw: 1, sweep: 1, brake: 1, flap: 1, thrust: 1, gear: 1 });
  check(`${t} every anchor can be found for a pose`, [...m.anchors.wingtips, m.anchors.lights.right, m.anchors.lights.left, ...m.anchors.rails].every(p => finite(anchorNow(m, pose1, p).toArray())));

  // where things are
  const A = m.anchors, inBox = (p, pad = 0.6) => p && p.x >= b.min.x - pad && p.x <= b.max.x + pad && p.y >= b.min.y - pad && p.y <= b.max.y + pad && p.z >= b.min.z - pad && p.z <= b.max.z + pad;
  check(`${t} the pilot's eye is inside the aircraft, on the middle line`, inBox(A.eye, 0) && Math.abs(A.eye.x) < 0.01, A.eye?.toArray().map(x => x.toFixed(2)).join(' '));
  check(`${t} the flames start at the back`, A.flames.length >= 1 && A.flames.every(f => inBox(f, 1.5) && f.z > 0), A.flames.map(f => f.z.toFixed(1)).join(' '));
  check(`${t} the wingtips are right then left`, A.wingtips[0].x > 1 && A.wingtips[1].x < -1 && inBox(A.wingtips[0]) && inBox(A.wingtips[1]));
  check(`${t} the lights are on the aircraft`, inBox(A.lights.right) && inBox(A.lights.left) && A.lights.right.x > 0 && A.lights.left.x < 0 && (!A.lights.tail || inBox(A.lights.tail)) && (!A.lights.beacon || inBox(A.lights.beacon)));
  if (mine) check(`${t} says where the gun and the missile rails are`, !!A.gun && inBox(A.gun) && A.rails.length >= 2 && A.rails.length % 2 === 0 && A.rails.every(r => inBox(r)));
  if (mine) check(`${t} has a pilot under the glass`, !!m.parts.pilot && !!A.head && inBox(A.head, 0));

  // the undercarriage, once an aircraft has one
  const G = m.anchors.gear ?? [];
  if (G.length) {
    const ys = G.map(p => p.y), down = poseOf(m, { gear: 1 }), up = poseOf(m, { gear: 0 });
    const legs = m.movers.filter(v => v.by.gear !== undefined);
    check(`${t} stands on three wheels or more`, G.length >= 3 && G.every(p => finite(p.toArray())), `${G.length}`);
    check(`${t} stands level`, Math.max(...ys) - Math.min(...ys) <= 0.02, ys.map(y => y.toFixed(3)).join(' '));
    check(`${t} its wheels are under it`, G.every(p => p.y < b.min.y + 0.6 && Math.abs(p.x) <= b.max.x) && G.some(p => p.z < 0) && G.some(p => p.z > 0));
    check(`${t} has legs that come down on the gear input`, legs.length >= 3 && legs.some(v => Math.abs(down[v.name] - up[v.name]) > 0.5), `${legs.length} movers`);
  }
  // the view from the seat, once an aircraft has its own
  let seat = null;
  try { seat = cockpitFor(a.id); } catch (e) { check(`${t} its cockpit builds`, false, String(e).slice(0, 200)); }
  if (seat) {
    const E = m.anchors.eye, near = p => Math.hypot(p[0] - E.x, p[1] - E.y, p[2] - E.z) < 2.2;
    const quad = q => Array.isArray(q) && q.length === 4 && q.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && near(p));
    const T = seat.tub;
    check(`${t} cockpit: a tub with positions, normals and colours`, !!T?.isBufferGeometry && !!T.attributes.position && !!T.attributes.normal && !!T.attributes.color && finite(T.attributes.position.array));
    if (T?.isBufferGeometry) { T.computeBoundingSphere(); check(`${t} cockpit: the tub is round the pilot`, T.boundingSphere.center.distanceTo(E) < 1.6 && T.boundingSphere.radius < 3.2, `${T.boundingSphere.center.distanceTo(E).toFixed(2)} m off, radius ${T.boundingSphere.radius.toFixed(2)}`); }
    check(`${t} cockpit: its screens are four corners each, near the eye`, !seat.screens || Object.values(seat.screens).every(quad));
    check(`${t} cockpit: something to read speed and height from`, (seat.screens && Object.keys(seat.screens).length > 0) || (seat.dials ?? []).length >= 2);
    check(`${t} cockpit: dials have a place and a size`, (seat.dials ?? []).every(d => typeof d.kind === 'string' && near(d.centre) && d.radius > 0.01 && d.radius < 0.2 && Array.isArray(d.normal)));
    check(`${t} cockpit: the head-up glass is a plate ahead of the eye, or null`, seat.glass === null || (quad(seat.glass?.corners) && seat.glass.corners.every(p => p[2] < E.z)));
    // nothing but the glass and thin bars in the pilot's view ahead: count the tub's corners inside that window
    if (T?.isBufferGeometry) {
      const P = T.attributes.position; let inWindow = 0;
      for (let i = 0; i < P.count; i++) {
        const dx = P.getX(i) - E.x, dy = P.getY(i) - E.y, dz = P.getZ(i) - E.z;
        if (dz >= -0.05) continue;
        const side = Math.atan2(Math.abs(dx), -dz) * 180 / Math.PI, upDeg = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
        if (side < 12 && upDeg > -10 && upDeg < 25) inWindow++;
      }
      check(`${t} cockpit: the view straight ahead is clear`, inWindow <= P.count * 0.027, `${inWindow} of ${P.count} corners in the window`);
    }
  }

  // what the painter needs
  const P = m.paint;
  check(`${t} paint: the body's outline`, typeof P.fus === 'function' && Number.isFinite(P.NOSE_Z) && Number.isFinite(P.TAIL_Z) && P.NOSE_Z < P.TAIL_Z && Number.isFinite(P.fus((P.NOSE_Z + P.TAIL_Z) / 2)?.w));
  check(`${t} paint: the wing's outline`, pts(P.WING, 3) && pts(P.wingFull, 3));
  check(`${t} paint: the tailplane's outline, or null for none`, P.STAB === null || (pts(P.STAB, 4) && pts(P.stabHinge, 2)));
  check(`${t} paint: the fin's outline, or null for none`, P.TAIL === null || (pts(P.TAIL, 4) && pts(P.tailFull, 3) && !!P.finMark));
  check(`${t} paint: soot behind each pipe, and a place for the markings`, pts(P.soot, 1) && Number.isFinite(P.mark?.x) && Number.isFinite(P.mark?.z) && Number.isFinite(P.mark?.tx) && Number.isFinite(P.mark?.tz));
  check(`${t} paint: the cockpit opening is an outline, null, or left to the first jet's`, P.well === undefined || P.well === null || pts(P.well, 3));
  check(`${t} paint: extra lines are lists of points`, P.more === undefined || (Array.isArray(P.more) && P.more.every(o => pts(o.pts, 2))));
  check(`${t} paint: its serial number is the table's`, P.serial === (a.serial ?? ''));

  console.log(`${a.id.padEnd(5)} ${a.name.padEnd(18)} ${m.source.padEnd(12)} ${String(m.triangles).padStart(6)} triangles  ${m.size.span.toFixed(1)} x ${m.size.height.toFixed(1)} x ${m.size.length.toFixed(1)} m  moves: ${m.movers.map(v => v.name).join(' ') || 'nothing'}`);
}
console.log(`${own} of ${AIRFRAMES.length} aircraft have a shape of their own${own < AIRFRAMES.length ? ' (the others show a stand-in)' : ''}`);
if (strict) check('no aircraft is still a stand-in', own === AIRFRAMES.length, `${AIRFRAMES.length - own} to go`);
console.log(fails ? `${fails} checks FAILED (${passes} passed)` : `aircraft: ${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
