// Every flyable aircraft as one built model, in one format, whoever made its shape.
//
// This is the join between the bots that build aircraft and the code that draws them (docs/AIRCRAFT.md is the
// contract; this file is the lead's):
//   - a shape module (src/aircraft/<id>.js) exports build(), which returns pieces made with the kit
//     (src/airframe-kit.js): named geometries, `hinges`, `drives`, `anchors`, `paint`;
//   - buildAircraft(id) hands back the same thing tidied into fixed `parts`, a list of `movers`, `anchors` and
//     `paint`, for ANY aircraft in the table: one with a module of its own, the first jet (built in detail by
//     jet-detail.js), or one that still comes from measurements (airframe-shape.js) or from a stand-in;
//   - poseOf(model, input) says how far each mover is turned for what the pilot is doing;
//   - assembleAircraft(id, opts) puts it all together as a THREE.Group, for the model viewer and for tests.
// jet.js should need nothing else to draw an aircraft, and should never need to know an aircraft by name.
import { underSkin } from './seat-show.js';
import * as THREE from 'three';
import { airframeById, FIRST_JET } from '../airframes.js';
import { ALL_THIRD } from '../airframes-third.js';
import { buildAirframeGeometry, airframeShape } from '../airframe-shape.js';
import * as J from '../jet-shape.js';
import { buildJetDetail } from '../jet-detail.js';
import { SHAPES, shapeOf, shapeHere, wantShape } from './shapes.js';
import { cockpitSteps } from './cockpits.js';
import { gearSteps } from './gear.js';
import { GRADE, LATER, inStep } from '../airframe-kit.js';
import { onSheet, sheetPoint } from './sheet.js';
import { buildCockpit } from './cockpits.js';

const DEG = Math.PI / 180;
// (an aircraft's own module is fetched when it is wanted: src/aircraft/shapes.js. A module that gives null is not built yet: its stand-in is shown)
export { SHAPES, shapeHere, wantShape };
// (which aircraft have a shape of their own by now: the first jet and every module that is not still null)
export const isBuilt = id => id === FIRST_JET || (SHAPES.includes(id) && (!shapeHere(id) || typeof shapeOf(id) === 'function'));      // (one not fetched yet counts as built)
// (of those, the ones whose measurements in src/airframe-<id>.js are only borrowed from another aircraft)
const BORROWED = new Set(['vg31', 'fs17', 'bw52', 'aj8', 'cj3', 'tb12', 'vt70', 'lb09', 'nf12', 'cd33', 'gw34', 'bx27', 'pa60', 'sj50', 'sv21', 'qm88', 'hd90', ...ALL_THIRD.map(a => a.id)]);

// The pieces that do not move, by the name jet.js picks a material from. A model may leave any of them out, and may
// add others (they are drawn like `skin` unless `materials` in the module says otherwise).
export const PART_NAMES = ['skin', 'dark', 'canopy', 'frame', 'pilot', 'seat', 'nozzles', 'bores', 'lights'];
// What can turn a mover. pitch, roll, yaw run from -1 to 1 (stick back, stick right, nose right are +1);
// sweep, brake, flap, thrust and gear run from 0 to 1 (gear: 0 up and doors shut, 1 down;
// bay: 0 the weapon bay's doors shut, 1 open; hook: 0 up in its slot, 1 trailing; squat: 1 the nose leg pulled down, bar: 1 the launch bar let down;
// press, dip: how far the main legs and the nose leg have given, in metres; spin, spinN: how far their wheels have turned;
// turn: how far round a pusher's rings of blades have gone, in radians: 1 one way, -1 the other;
// fold: 1 the outer wings folded up, for a parked aircraft made for a deck or a carrier: never in flight).
// trait: 0 to 1, how far the one thing this aircraft can do is at work (src/traits.js); a drive with `gone: true` is a piece that is away, not drawn, while that is over a half (or `gone: 0.2`: over 0.2)
export const DRIVE_INPUTS = ['pitch', 'roll', 'yaw', 'sweep', 'brake', 'flap', 'thrust', 'gear', 'bay', 'hook', 'squat', 'bar', 'press', 'dip', 'spin', 'spinN', 'turn', 'fold', 'trait'];
// What an aircraft that is no swing-wing measures its `sweep` by, metres a second: [still 0, fully 1]. A shape may say so itself (`sweepAt` beside `anchors`).
const SWEEP_AT = { hd90: [350, 600] };

const v3 = p => (p?.isVector3 ? p.clone() : Array.isArray(p) ? new THREE.Vector3(p[0], p[1], p[2]) : null);

// ---- the shapes that are not modules yet, put into the module format
// the first jet's outlines for the painter (the same numbers as P0 in jet.js)
const firstPaint = () => ({
  fus: J.fus, NOSE_Z: J.NOSE_Z, TAIL_Z: J.TAIL_Z, WING: J.WING, wingFull: [[1.4, -2.4], ...J.WING, [1.4, 6.2]],
  STAB: J.STAB, stabHinge: [[1.95, 8.55], [4.6, 9.75]],
  TAIL: J.TAIL, tailFull: [[3.2, -0.4], J.TAIL[0], J.TAIL[1], J.TAIL[2], J.TAIL[3], [8.2, -0.4]],
  soot: [[J.ENGINE_X, 8.5], [-J.ENGINE_X, 8.5]], mark: { x: 4.55, z: 3.35, tx: 4.5, tz: 3.45 },
  finMark: { x: 6.35, y: 1.42, sx: 6.2, sy: 0.74, rx: 7.05, ry: 2.25 },
});
// how the tailplanes of those shapes answer the stick, as jet.js has always turned them: 13 degrees for full
// pitch, 8 for full roll, about an axis along +X, trailing edge up to pitch up (side: +1 right, -1 left)
const stabDrive = (pitch, roll, side) => ({ pitch: -13 * DEG * pitch, roll: -8 * DEG * roll * side, max: 24 * DEG });
const stabHinges = pivot => ({
  stabR: { origin: new THREE.Vector3(pivot.x, pivot.y, pivot.z), axis: new THREE.Vector3(1, 0, 0) },
  stabL: { origin: new THREE.Vector3(-pivot.x, pivot.y, pivot.z), axis: new THREE.Vector3(1, 0, 0) },
});

// a shape that comes from measurements (airframe-shape.js), or the first jet as jet-shape.js builds it
function fromMeasurements(id) {
  const S = airframeShape(id);                                  // null for the first jet
  const geo = S ? buildAirframeGeometry(id) : J.buildJetGeometry();
  const pivot = S ? S.pivot : J.STAB_PIVOT, tip = S ? S.wingtip : J.WINGTIP;
  return {
    skin: geo.skin, dark: geo.dark, canopy: geo.canopy, nozzles: geo.nozzles, bores: geo.bores, discs: geo.discs,
    stabR: geo.stabR, stabL: geo.stabL,
    hinges: stabHinges(pivot),
    drives: { stabR: stabDrive(S ? S.stabPitch : 1, S ? S.stabRoll : 1, 1), stabL: stabDrive(S ? S.stabPitch : 1, S ? S.stabRoll : 1, -1) },
    anchors: {
      eye: J.EYE, wingtipR: tip, flameWide: S ? S.flameWide : 1,
      flames: S ? S.flames : [[J.ENGINE_X, 0.02, 9.6], [-J.ENGINE_X, 0.02, 9.6]],
    },
    paint: S ? S.paint : firstPaint(),
  };
}
// the first jet in detail (jet-detail.js, built from the kit): flaperons and rudders move as well as the tailplanes
function firstJet(d) {
  const A = d.anchors;
  const drives = { stabR: stabDrive(1, 1.4, 1), stabL: stabDrive(1, 1.4, -1) };
  if (d.flaperonR) {
    // (positive is trailing edge down on both flaperons, and trailing edge to the right on both rudders)
    drives.flaperonR = { roll: -24 * DEG, pitch: 4 * DEG, flap: 20 * DEG, max: 30 * DEG };
    drives.flaperonL = { roll: 24 * DEG, pitch: 4 * DEG, flap: 20 * DEG, max: 30 * DEG };
    // (it has no air brake of its own: the two rudders splay apart, back edges outward)
    drives.rudderR = { yaw: 20 * DEG, brake: 24 * DEG, max: 28 * DEG };
    drives.rudderL = { yaw: 20 * DEG, brake: -24 * DEG, max: 28 * DEG };
  }
  return {
    ...d, drives,
    anchors: {
      eye: A.eye, head: A.head, wingtipR: A.wingtipR, wingtipL: A.wingtipL, flameWide: 1,
      flames: [[A.nozzleR.x, A.nozzleR.y, A.nozzleR.z - 0.12], [A.nozzleL.x, A.nozzleL.y, A.nozzleL.z - 0.12]],
      // (jet-detail.js gives these itself from round 5; the numbers here are the lead's stand-ins until it does)
      lights: A.lights ?? { right: [6.6, -0.1, 3.4], left: [-6.6, -0.1, 3.4], tail: [0, 0.2, 9.9], beacon: [0, 1.0, 1.2] },
      gun: A.gun ?? [0.95, 0.1, -3.4],
      rails: A.rails ?? [[6.6, -0.12, 2.3], [-6.6, -0.12, 2.3], [4.6, -0.34, 2.2], [-4.6, -0.34, 2.2]],
      gear: A.gear,
    },
    paint: firstPaint(),
  };
}

// ---- one format for all of them
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
function tidy(id, raw, entry, source) {
  const hinges = raw.hinges ?? {}, drives = raw.drives ?? {}, materials = raw.materials ?? {};
  const parts = {}, movers = [], box = new THREE.Box3(), b = new THREE.Box3();
  let count = 0;
  for (const [name, g] of Object.entries(raw)) {
    if (!g?.isBufferGeometry) continue;
    count += triangles(g);
    g.computeBoundingBox(); b.copy(g.boundingBox);
    const h = hinges[name];
    if (h) {
      // a drive is a number (radians at full input) or a pair [for the input below 0, for the input above 0], for a
      // surface that only opens one way (a split rudder: { yaw: [0, 0.7] })
      const d = drives[name] ?? {}, by = {};
      for (const k of DRIVE_INPUTS) {
        if (typeof d[k] === 'number' && d[k] !== 0) by[k] = d[k];
        else if (Array.isArray(d[k]) && d[k].length === 2 && (d[k][0] || d[k][1])) by[k] = [d[k][0], d[k][1]];
      }
      // (`stays`: a piece on `gear` that is there with the wheels up as well: a belly fin that folds for landing)
      const origin = v3(h.origin), axis = v3(h.axis).normalize();
      // `parent` mounts this mover ON another one (a flap on a swinging wing): its origin is then measured from the
      // parent's hinge. `rest` is where its hinge is in the aircraft's own coordinates with nothing turned.
      movers.push({ name, geo: g, material: d.material ?? materials[name] ?? 'skin', origin, axis, by, max: by.turn ? Infinity : d.max ?? 0.6, down: d.down ?? null, parent: d.parent ?? null, rest: origin.clone(), stays: !!d.stays, gone: d.gone ?? false });
    } else { parts[name] = g; box.union(b); }
  }
  const byName = Object.fromEntries(movers.map(m => [m.name, m]));
  for (const m of movers) {                    // a mover on a mover: its hinge at rest is its parent's plus its own
    let p = m.parent, hops = 0;
    if (p && !byName[p]) { m.parent = null; p = null; }
    while (p && hops++ < 4) { m.rest.add(byName[p].origin); p = byName[p].parent; }
    box.union(b.copy(m.geo.boundingBox).translate(m.rest));
  }
  // an anchor may ride a mover: { on: 'wingR', at: [x, y, z] } (where it is with nothing turned). It is handed on
  // as a Vector3 with `.on` set, and anchorNow() below says where it is for a pose.
  // (a rail inside a weapon bay says `bay: true`, and `leave` is where its missile is let go, below the doors)
  const riding = p => { if (p && !p.isVector3 && !Array.isArray(p) && p.at) { const v = v3(p.at); if (v && byName[p.on]) v.on = p.on; if (v && p.bay) { v.bay = true; v.leave = v3(p.leave); } return v; } return v3(p); };
  if (raw.paint?.k) for (const g of [parts.skin, ...movers.filter(m => m.material === 'skin').map(m => m.geo)]) onSheet(g, raw.paint.k);      // (a small aircraft painted larger than life: sheet.js)
  // (where the kit cut a control surface: its hinge line and its two ends on the paint sheet, for the painter: [{ uv: [[u, v], ...], w (metres), kind }])
  const K1 = raw.paint?.k ?? 1, gaps = [parts.skin, parts.dark, ...movers.map(m => m.geo)].flatMap(g => g?.userData.gaps ?? []).map(l => ({ ...l, uv: l.uv.map(p => sheetPoint(p, K1)), w: l.w * K1 }));
  const discs = (raw.discs ?? []).filter(g => g?.isBufferGeometry);
  for (const g of discs) count += triangles(g);
  const A = raw.anchors ?? {};
  const tipR = riding(A.wingtipR) ?? new THREE.Vector3(box.max.x, 0, (box.min.z + box.max.z) / 2);
  const tipL = riding(A.wingtipL) ?? new THREE.Vector3(-tipR.x, tipR.y, tipR.z);
  const L = A.lights ?? {}, flames = (A.flames ?? [A.nozzleR, A.nozzleL].filter(Boolean)).map(v3), each = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);
  const anchors = {
    eye: v3(A.eye) ?? J.EYE.clone(),                                    // the pilot's eye (the cockpit view sits here)
    head: v3(A.head),                                                    // the middle of the pilot's helmet, or null
    flames,                                                              // where each afterburner flame starts
    steer: (A.steer ?? []).map(l => l.filter(n => byName[n])),           // the movers each flame is turned by (steerFlame below), or []
    flameWide: each(A.flameWide, 0) ?? 1,                                // against the first jet's pipes (0.66 m in radius): the first flame's
    flameWides: flames.map((f, i) => each(A.flameWide, i) ?? 1),         // ...and every flame's own (a shape gives one number, or one a flame)
    flameFlat: flames.map((f, i) => each(A.flameFlat, i) ?? null),       // how tall a flame is against how wide (null: as its pipe's lit disc)
    flameless: !!A.flameless,                                            // no fire, no glare, no white trail: a pusher's turbine
    slots: (A.slots ?? []).map(s => { const v = v3(s); v.dir = Array.isArray(s) ? s[3] ?? 0 : 0; return v; }),      // where hot air leaves such an aircraft's sides ([x, y, z, which way])
    // the wings the mist of a hard pull lies on, one a pair: the outline from above, the height at the root, how much it climbs a metre outward, the mover it rides
    mist: (A.mist ?? []).filter(w => Array.isArray(w?.wing)).map(w => ({ wing: w.wing, y: w.y ?? 0, rise: w.rise ?? 0, on: byName[w.on] ? w.on : null })),
    wingtips: [tipR, tipL],                                              // right, left: the vapour trails start here
    lights: { right: riding(L.right) ?? tipR.clone(), left: riding(L.left) ?? tipL.clone(), tail: riding(L.tail), beacon: riding(L.beacon) },
    gun: v3(A.gun),                                                      // the gun's muzzle, or null
    rails: (A.rails ?? []).map(riding),                                  // where missiles leave from, or []
    podded: A.podded ?? null,                                            // where the pods end that its pipes come out of, for pipes that are not in the body
    stores: A.stores ?? null,                                            // what hangs on each rail, 'short' or 'long', where the shape says so (else the outermost carry the short ones)
    gear: (A.gear ?? []).map(v3),                                        // where each wheel meets the ground, gear down, or []
    hook: v3(A.hook),                                                    // where the hook's claw takes the wire, hook down, or null
  };
  const size = box.getSize(new THREE.Vector3());
  return {
    id, name: entry.name, source, parts, discs, movers, moverByName: byName, anchors, materials,
    paint: { ...(raw.paint ?? firstPaint()), serial: entry.serial ?? '', ...(gaps.length && { gaps }) },
    sweepAt: raw.sweepAt ?? SWEEP_AT[id] ?? null,
    size: { span: size.x, height: size.y, length: size.z, box, folds: movers.some(m => m.by.fold) },
    triangles: count,
  };
}

const used = new Map(); let uses = 0;          // when each was last asked for (trimBuilt)
const built = new Map(), half = new Map();      // finished; and begun a stage at a time (buildAhead)
// The model of an aircraft in the table (anything unknown gives the first jet). Built once and kept.
//   opts.far   a cheap version for a long way off, where the module offers one
//   opts.plain the shape a friend's is thinned from: no fine detail (GRADE in the kit) and no undercarriage
//   opts.old   the shape from before round 4 (the first jet from jet-shape.js; a stand-in for a module's aircraft)
export function buildAircraft(id, opts = {}) {
  const entry = airframeById(id) ?? airframeById(FIRST_JET);
  id = entry.id;
  const far = !!opts.far, old = !!opts.old, plain = !!opts.plain, key = `${id}${far ? ':far' : ''}${old ? ':old' : ''}${plain ? ':plain' : ''}`;
  used.set(key, ++uses);
  if (built.has(key)) return built.get(key);
  if (!shapeHere(id) && !old) { wantShape(id); console.warn('asked for too soon:', id); return buildAircraft(FIRST_JET, opts); }      // (whoever builds one waits for shapeHere(id) first; one that did not gets the first jet, and nothing is kept)
  const run = half.get(key) ?? stages(entry, far, old, plain);
  let r; try { do r = run.next(); while (!r.done); } finally { half.delete(key); }
  built.set(key, r.value);
  return r.value;
}
// The same work one stage a call (src/ahead.js calls it once a frame): true once the aircraft is built and kept. An
// aircraft asked for with buildAircraft while it is half done is finished there and then.
export function buildAhead(id, plain = false, far = false) {
  const entry = airframeById(id) ?? airframeById(FIRST_JET), key = entry.id + (far ? ':far' : '') + (plain ? ':plain' : '');
  used.set(key, ++uses);
  if (built.has(key)) return true;
  if (!shapeHere(entry.id)) { wantShape(entry.id); return false; }
  if (!half.has(key)) half.set(key, stages(entry, far, false, plain));
  let r; try { r = half.get(key).next(); } catch (e) { half.delete(key); throw e; }
  if (!r.done) return false;
  half.delete(key); built.set(key, r.value);
  return true;
}
// A whole aircraft with its cockpit is three and a half megabytes of numbers, and there are twenty. All but the `most` asked for last are let go, never one
// in `keep` (the one on show); they are built again when they are wanted. Gives the ids let go. (Its buffers on the graphics card jet.js gives back when it takes one down.)
export function trimBuilt(most, keep = []) {
  const whole = [...built.keys()].filter(k => !k.includes(':')).sort((a, b) => (used.get(b) ?? 0) - (used.get(a) ?? 0)), gone = whole.filter((id, i) => i >= most && !keep.includes(id));
  for (const id of gone) { built.delete(id); seats.delete(id); used.delete(id); }
  return gone;
}
// (what a friend's shape is thinned from is wanted once: half a megabyte)
export const forgetPlain = id => built.delete(id + ':plain');
function* stages(entry, far, old, plain) {
  const id = entry.id, own = shapeOf(id);
  let raw, source;
  // (a shape that is a generator, `own.steps`, is built a part at a time; GRADE is off again before anyone else's turn)
  const inParts = function* (steps, opts) { const run = steps(opts); for (;;) { let r; GRADE.plain = plain; try { r = inStep(run); } finally { GRADE.plain = false; } for (const job of LATER.splice(0)) { yield; job(); } if (r.done) return r.value; yield; } };
  const mine = typeof own === 'function' && !old, first = id === FIRST_JET && !old;
  if (mine && own.steps) { raw = yield* inParts(own.steps, { far }); source = 'module'; }
  else if (!mine && first) { raw = firstJet(yield* inParts(buildJetDetail.steps, { far })); source = 'detail'; }
  else try {
    GRADE.plain = plain;
    if (typeof own === 'function' && !old) { raw = own({ far }); source = 'module'; }
    else { raw = fromMeasurements(id); source = BORROWED.has(id) ? 'stand-in' : 'measurements'; }
  } finally { GRADE.plain = false; }
  yield;
  // the undercarriage (src/aircraft/gear.js makes it for every aircraft, unless a shape brings its own)
  if (!far && !plain && !raw.anchors?.gear?.length) {
    let g = null;
    try { g = yield* gearSteps(id, raw); } catch (e) { g = null; }
    if (g) {
      const { hinges = {}, drives = {}, anchors = {}, materials = {}, ...pieces } = g;
      raw = { ...raw, ...pieces, hinges: { ...raw.hinges, ...hinges }, drives: { ...raw.drives, ...drives }, materials: { ...raw.materials, ...materials }, anchors: { ...raw.anchors, gear: anchors.gear ?? [], hook: anchors.hook } };
    }
  }
  if (raw.skin && !far && !plain) for (const k of ['pilot', 'seat']) underSkin(raw[k], raw.skin, v3(raw.anchors?.head ?? raw.anchors?.eye)?.y);      // (what lies below the opening nobody sees)
  if (raw.skin && !far && !plain) { clearPipe(raw.skin, raw.bores, raw.anchors?.flames); if (raw.hook && raw.hinges?.hook) clearPipe(raw.hook, raw.bores, raw.anchors?.flames, v3(raw.hinges.hook.origin)); }
  yield;
  return tidy(id, raw, entry, source);
}
// Roots of fins and strakes, and a folded hook, reached a few centimetres through the wall of a round jet pipe: in the dark in there each was a white pin (round 26). Their corners are moved out behind the wall.
function clearPipe(g, bores, flames, at = null) {      // (`at`: where the hook's hinge is; it lies close under the wall, and goes no further than it must)
  const B = bores?.attributes?.position, P = g?.attributes.position; if (!B || !P || !flames?.length) return;
  const ox = at?.x ?? 0, oy = at?.y ?? 0, oz = at?.z ?? 0;
  for (const f of flames.map(v3)) {
    const rings = new Map();
    for (let i = 0; i < B.count; i++) { const z = Math.round(B.getZ(i) * 100), r = Math.hypot(B.getX(i) - f.x, B.getY(i) - f.y); if (r > 0.75) continue; const q = rings.get(z); if (!q) rings.set(z, [r, r]); else { q[0] = Math.min(q[0], r); q[1] = Math.max(q[1], r); } }
    const list = [...rings].map(([z, [a, b]]) => [z / 100, a, b]).sort((a, b) => a[0] - b[0]); if (list.length < 2 || list.some(([, a, b]) => b - a > 0.05)) continue;      // (a flat pipe: nothing reaches into those)
    const z0 = list[0][0] - 0.05, z1 = f.z;
    for (let i = 0; i < P.count; i++) {
      const z = P.getZ(i) + oz; if (z < z0 || z > z1) continue; const dx = P.getX(i) + ox - f.x, dy = P.getY(i) + oy - f.y, r = Math.hypot(dx, dy); if (r > 0.75 || r < 0.05) continue;
      let k = 0; while (k < list.length - 2 && z > list[k + 1][0]) k++; const a = list[k], b = list[k + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0] || 1))), wall = a[2] + (b[2] - a[2]) * t + (at ? 0.002 : 0.04);
      if (r < wall) { P.setX(i, f.x - ox + dx / r * wall); P.setY(i, f.y - oy + dy / r * wall); }
    }
  }
}
// What the pilot sees inside (src/aircraft/cockpits.js), or null for an aircraft that has none of its own yet: then
// the cockpit view shows the first jet's, carried to this aircraft's eye point. Built once and kept.
const seats = new Map();
export function cockpitFor(id) {
  const entry = airframeById(id) ?? airframeById(FIRST_JET);
  if (!shapeHere(entry.id)) return null;
  if (!seats.has(entry.id)) { let c = null; try { c = buildCockpit(entry.id, buildAircraft(entry.id)) ?? null; } catch (e) { c = null; } seats.set(entry.id, c); }
  return seats.get(entry.id);
}
// The same a piece at a time, for src/ahead.js (in one go it was the longest single step of bringing an aircraft on show).
export function* cockpitAhead(id) {
  if (seats.has(id) || !shapeHere(id)) return;
  let c = null; try { c = (yield* cockpitSteps(id, buildAircraft(id))) ?? null; } catch (e) { c = null; }
  if (!seats.has(id)) seats.set(id, c);
}

// true once an aircraft has a shape of its own (not a stand-in)
export const hasOwnShape = id => typeof shapeOf(id) === 'function' || !BORROWED.has(id);

// How far each mover is turned, in radians, for what the pilot is doing: { name: angle }. `input` holds any of
// DRIVE_INPUTS; what is missing counts as 0. Pass `out` to reuse an object every frame.
export function poseOf(model, input = {}, out = {}) {
  for (const m of model.movers) {
    let a = 0;
    for (const k in m.by) { const v = input[k] ?? 0, g = m.by[k]; a += (typeof g === 'number' ? g : v < 0 ? g[0] : g[1]) * v; }
    // (`down`: the most it opens with the wheels down: a plate under the belly would go through the runway)
    const most = m.down != null && input.gear > 0 ? m.max + (m.down - m.max) * Math.min(1, input.gear * 2) : m.max;
    out[m.name] = Math.min(most, Math.max(-most, a));
  }
  return out;
}

// How far the nose may come up on the main wheels before anything behind them meets the ground, in radians, with the legs
// given by a hand's breadth (12 cm). src/landing.js asks once a landing; Infinity without wheels.
export function tailRoom(model) {
  const G = model.anchors.gear; if (!G.length) return Infinity;
  const z0 = Math.max(...G.map(p => p.z)), y0 = Math.min(...G.map(p => p.y)) + 0.12; let k = Infinity;
  const look = (g, x) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + (x?.z ?? 0) - z0; if (z > 0.3) k = Math.min(k, (p.getY(i) + (x?.y ?? 0) - y0) / z); } };
  for (const g of Object.values(model.parts)) look(g);
  for (const m of model.movers) if (!('gear' in m.by || 'hook' in m.by || 'bar' in m.by || 'press' in m.by || 'dip' in m.by || 'bay' in m.by || model.moverByName[m.parent]?.by.gear)) look(m.geo, m.rest);
  return Math.atan(k);
}

// Where an anchor is, in the aircraft's own coordinates, for a pose from poseOf(): the same point for an ordinary
// anchor, carried round the hinge (and its parents' hinges) for one that rides a mover.
const _q = new THREE.Quaternion();
export function anchorNow(model, pose, p, out = new THREE.Vector3()) {
  out.copy(p);
  let m = p.on ? model.moverByName[p.on] : null, hops = 0;
  while (m && hops++ < 5) {
    out.sub(m.rest).applyQuaternion(_q.setFromAxisAngle(m.axis, pose[m.name] ?? 0)).add(m.rest);
    m = m.parent ? model.moverByName[m.parent] : null;
  }
  return out;
}

// ...and how it is turned there, as a quaternion: a missile hangs from its wing also when that is folded up. (What a swinging wing carries is another
// thing: its pylons turn back into the wind, so a turn about the upright axis is left out.)
export function turnNow(model, pose, p, out = new THREE.Quaternion()) {
  out.identity(); let m = p.on ? model.moverByName[p.on] : null, hops = 0;
  while (m && hops++ < 5) { if (Math.abs(m.axis.y) < 0.7) out.premultiply(_q.setFromAxisAngle(m.axis, pose[m.name] ?? 0)); m = m.parent ? model.moverByName[m.parent] : null; }
  return out;
}

// A wing that swings as no swing-wing's does (`sweepAt`) is drawn on a friend where it stands at a friend's usual speed, 260 metres a
// second: the pose for that, and a mover's shape turned by it, its own hinge and those it rides: { geo, at } (the same shape and place when nothing is turned).
export const cruisePose = model => poseOf(model, { sweep: model.sweepAt ? THREE.MathUtils.smoothstep(260, model.sweepAt[0], model.sweepAt[1]) : 0 });
export function carried(model, m, pose) {
  let geo = m.geo, at = m.rest;
  for (let k = m; k; k = k.parent ? model.moverByName[k.parent] : null) if (Math.abs(pose[k.name] ?? 0) > 1e-4) {
    if (geo === m.geo) geo = geo.clone();
    geo.translate(at.x - k.rest.x, at.y - k.rest.y, at.z - k.rest.z); geo.applyQuaternion(_q.setFromAxisAngle(k.axis, pose[k.name])); at = k.rest;
  }
  return { geo, at };
}

// Where flame number `i` starts and which way it blows, for a pose: put on anything with a `position` and a `rotation`.
// Pipes that steer (`anchors.steer`: the paddles round each pipe) carry their flame with them; any other blows straight.
export function steerFlame(model, pose, i, f) {
  const by = model.anchors.steer[i], at = model.anchors.flames[i];
  if (!by?.length) { f.rotation.x = 0; return; }
  let a = 0, y = 0, z = 0;
  for (const n of by) { const m = model.moverByName[n]; a += pose[n] ?? 0; y += m.rest.y; z += m.rest.z; }
  a /= by.length; y /= by.length; z /= by.length;
  const l = at.z - z;
  f.position.set(at.x, y - Math.sin(a) * l, z + Math.cos(a) * l);
  f.rotation.x = a * 0.7;      // (the air straightens it again: at the full angle the plume stood up in front of the aircraft from the chase camera)
}

// The whole aircraft as a THREE.Group with every mover on its hinge, turned for `opts.input` (see poseOf).
// For the model viewer and for tests: jet.js mounts the pieces itself, with its own materials.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/index.js:assembleAircraft shots/x.png '{"args":["vg31",{"input":{"pitch":1}}]}'
export function assembleAircraft(id, opts = {}) {
  if (!shapeHere(id)) return wantShape(id).then(() => assembleAircraft(id, opts));      // (in a browser, the first time: the viewer waits)
  const model = buildAircraft(id, opts), group = new THREE.Group(), pose = poseOf(model, opts.input ?? {});
  const put = (name, geo) => { const m = new THREE.Mesh(geo); m.name = name; group.add(m); return m; };
  for (const [name, geo] of Object.entries(model.parts)) put(name, geo);
  model.discs.forEach((d, i) => put('disc' + i, d));
  const made = {};
  for (const m of model.movers) {
    const mesh = made[m.name] = put(m.name, m.geo);
    mesh.position.copy(m.origin);
    mesh.quaternion.setFromAxisAngle(m.axis, pose[m.name]);
  }
  for (const m of model.movers) if (m.parent) made[m.parent].add(made[m.name]);      // a mover on a mover rides it
  group.userData = { model };
  return group;
}
