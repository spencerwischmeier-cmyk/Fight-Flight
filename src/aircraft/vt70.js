// The VT-70 Wolfsbane: a prototype whose jet pipes steer it: the prize for sinking the Nightwharf (round 11).
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract; the pieces
// come from src/airframe-kit.js and foes-kit.js). From the front: a long nose with a sharp edge all the way round it,
// widening without a corner into a flat body; cropped-diamond foreplanes on that edge, behind the pilot; a wing set
// far back whose front edge is one straight line from the body to the tip; and NO fin anywhere: the outer end of each
// wing hangs down 42 degrees and turns whole, which is what a fin would do (and the air brake: both back edges up). The two engines breathe from under the body, where the air still
// comes in with the nose held high, and blow out of flat pipes. Each pipe ends in an upper and a lower paddle: both
// up or both down with the stick, one side against the other to roll, a little apart in full burner.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { boatTail } from './boattail.js';
import { boxRamp } from './boxmouth.js';
import * as F from './foes-kit.js';
import { vents } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp } = K;

// ---- the body: a lens with a sharp edge, peaky ahead of the wing (it blends into the edge), fuller at the engines
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-10.0, 0.02, -0.12, -0.16, -0.14, 2.0, 0.80],
  [-9.3, 0.26, 0.05, -0.27, -0.11, 2.0, 0.80],
  [-8.2, 0.52, 0.26, -0.42, -0.08, 1.9, 0.88],
  [-7.0, 0.74, 0.43, -0.54, -0.06, 1.8, 1.00],
  [-5.6, 0.98, 0.56, -0.65, -0.05, 1.7, 1.15],
  [-4.2, 1.24, 0.65, -0.73, -0.05, 1.7, 1.28],
  [-2.6, 1.56, 0.70, -0.80, -0.05, 1.7, 1.38],
  [-0.6, 1.92, 0.72, -0.92, -0.04, 1.8, 1.42],
  [2.0, 2.10, 0.68, -0.98, -0.04, 1.9, 1.35],
  [4.4, 2.02, 0.59, -0.87, -0.03, 2.2, 1.12],
  [6.4, 1.74, 0.45, -0.60, -0.01, 2.8, 0.84],
  [7.6, 1.42, 0.335, -0.36, 0.00, 3.6, 0.50],
];
const NOSE_Z = -10.0, TAIL_Z = 7.6, ENGINE_X = 0.78, ENGINE_Y = 0;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.2 * F.ramp(0.0, 4.6, z) * (1 - F.ramp(5.2, 7.6, z)) * F.gauss((Math.abs(x) - ENGINE_X) / 0.5) * keep                 // a swelling over each engine
    + 0.22 * F.ramp(-4.4, -2.4, z) * (1 - F.ramp(-2.4, 4.4, z)) * F.gauss(x / 0.42) * keep;          // the spine behind the canopy
});
const CAN = K.hood({ topY: BODY.topY, z0: -7.55, z1: -1.9, crown: [-5.15, 1.13], wide: [-5.6, 0.5], end: [-4.0, 1.02, 0.4], lean: 24, bend: 0.8, blunt: 0.72, tail: 0.36 });
const BOW_Z = -6.12, EYE = [0, 0.81, -5.7], HEAD = [0, 0.83, -5.35];

// ---- the wing: front edge one straight line, back edge like a shallow W; it ends at JOINT, where the tip hangs on
const WING_Y = -0.04, JOINT = 5.2, SLOPE = 1.114, LE = x => -1.2 + (x - 1.7) * SLOPE, TE = x => (x < 3.3 ? 5.0 + (3.3 - x) * 0.81 : 5.0 + (x - 3.3) * 0.158);
const wingAt = sign => F.sections(sign, [[1.2, LE(1.2), TE(1.2), WING_Y, 0.05], [3.3, LE(3.3), TE(3.3), WING_Y, 0.042], [JOINT, LE(JOINT), TE(JOINT), WING_Y, 0.038]]);
const ELEVON = { a: 3.42, b: 5.08, frac: st => 1 - lerp(0.92, 0.7, (st.s - 3.42) / 1.66) / K.chordOf(st) };
// the tip: the same wing carried on, bent down DROOP along the joint. Its `s` is metres along the panel.
const DROOP = 42 * DEG, TIP_X = 6.5, ALONG = x => (x - JOINT - 0.05) / Math.cos(DROOP), TIP_S = ALONG(TIP_X), HANG_Z = 4.2;
const tipAt = sign => F.finSections(sign, [JOINT + 0.05, WING_Y], Math.PI / 2 + DROOP, [[0, LE(JOINT + 0.05), TE(JOINT + 0.05), 0.036], [TIP_S - 0.12, LE(TIP_X - 0.09), TE(TIP_X - 0.09), 0.032], [TIP_S, LE(TIP_X) + 0.32, TE(TIP_X) - 0.05, 0.03]]);
const TIP_Y = WING_Y - TIP_S * Math.sin(DROOP);
// ---- the foreplanes: on the body's edge, each turning whole; their back edges sweep forward, and the root is cut away
// along the body's side so that no corner comes up through the skin when they tip
const FORE_Y = 0.03, FORE_PIVOT = [1.3, FORE_Y, -3.75], FLE = x => -5.3 + (x - 1.0) * SLOPE, FTE = x => -2.3 - (x - 1.0) * 0.16;
const foreAt = sign => F.sections(sign, [[1.25, FLE(1.25), -3.75, FORE_Y, 0.05], [1.66, FLE(1.66), FTE(1.66), FORE_Y + 0.02, 0.04], [3.0, FLE(3.0), FTE(3.0), FORE_Y + 0.12, 0.034], [3.1, FLE(3.1) + 0.16, FTE(3.1) - 0.02, FORE_Y + 0.125, 0.03]]);
// (round 22) the mouths: under the sharp edge just behind the foreplanes, clear of them however they turn, their cheeks standing out past it. They were slits under the belly
const MOUTH = { centre: [1.89, -0.49], half: [0.43, 0.44], square: 0.24, lean: 0.1, rakeFrom: [1.46, -0.05], rake: [0.6, 0.55] }, LIP = -2.3;
// Two weapon bays one behind the other in the flat tunnel between the ducts (round 12): the short pair ahead, the long
// pair behind. Nothing hangs under the wing. [x, y, z] is where a store's shoe sits; `leave` is below the open doors.
const BAYS = [{ x0: -0.55, x1: 0.55, z0: -2.55, z1: 0.6, deep: 0.62 }, { x0: -0.55, x1: 0.55, z0: 0.75, z1: 5.15, deep: 0.8 }];
const inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.65, z - 0.4] }));

// ---- the flat pipes. A section is an ellipse that squares up as it goes back: half-width, half-height, and how
// round it still is (1 an ellipse, 0.3 nearly a box).
const PIPE = { box: 8.45, w: 0.55, h: 0.27, end: 6.55, paddle: 1.0 };
const section = (x, y, z, w, h, round, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), q = Math.abs(c) < 1e-9 ? 0 : Math.sign(c) * Math.abs(c) ** round, p = Math.abs(s) < 1e-9 ? 0 : Math.sign(s) * Math.abs(s) ** round;
  return [x + q * w, y + p * h, z];
});
// the nozzle's paint: how far back along the whole pipe a point is (burnt at the end), one plain piece all round
const burnt = (x, y, z) => [0.06 + 0.38 * Math.abs(((x * 0.9) % 1)), K.clamp(0.42 + 0.56 * (z - 7.5) / 2.0, 0.02, 0.98)];
// (round 26: the box begins at the skin's own edge, and comes down from there: under the body's shoulders stood its end wall, a black corner over each pipe)
const fromSkin = (ring, x) => { const edge = K.edgeOf(BODY, TAIL_Z, x, ENGINE_Y); return ring.map(([px, py, pz]) => { const a = Math.atan2(py - ENGINE_Y, px - x), r = Math.hypot(px - x, py - ENGINE_Y), q = K.clamp(edge(a) + 0.003, r, r + 0.24); return [x + Math.cos(a) * q, ENGINE_Y + Math.sin(a) * q, pz]; }); };
function pipe(x, far) {
  const y = ENGINE_Y, n = far ? 8 : 28, C = [x, y, 8], ring = (z, w, h, r) => section(x, y, z, w, h, r, n), { box: B, w: W, h: H, end: E } = PIPE;
  const out = far ? [ring(7.3, 0.56, 0.31, 0.7), ring(B, W + 0.05, H + 0.05, 0.35), ring(9.4, W, 0.18, 0.35)]
    : [ring(7.2, 0.5, 0.25, 1), ring(TAIL_Z - 0.03, 0.535, 0.285, 0.9), ring(TAIL_Z + 0.012, 0.535, 0.285, 0.9), fromSkin(ring(TAIL_Z + 0.004, 0.575, 0.325, 0.85), x), ring(7.95, 0.605, 0.34, 0.55), ring(8.2, 0.61, 0.335, 0.36), ring(B, 0.6, 0.32, 0.32)];
  // (near to, the box is the body's own painted skin run on, and only what the fire touches is bare metal)
  const h = n / 2, shell = far ? [K.surface(out, burnt, null, C)] : [], skin = far ? [] : [[0, h, F.up], [h, n, F.down]].map(([a, b, uv]) => K.surface(out.map(q => q.slice(a, b + 1)), uv, null, C));
  if (!far) shell.push(K.surface([ring(B, 0.6, 0.32, 0.32), ring(B, W, H, 0.32)], () => [0.2, 0.9], [0, 0, 1]));
  const bore = K.surface(far ? [ring(9.4, W - 0.01, 0.17, 0.35), ring(7.2, W, H, 1)] : [ring(B, W, H, 0.32), ring(8.0, W - 0.03, H - 0.035, 0.42), ring(7.5, W - 0.02, H, 0.7), ring(E, W, 0.3, 1)], (px, py, pz, v, u) => [u * 7, v], null, C, true);
  const disc = new THREE.CircleGeometry(1, far ? 10 : 24); disc.scale(W, 0.3, 1); disc.translate(x, y, far ? 7.21 : E + 0.01);
  const dark = [];
  if (!far) {
    const cone = new THREE.ConeGeometry(0.15, 0.42, 10); cone.rotateX(Math.PI / 2); cone.scale(1, 0.7, 1); cone.translate(x, y, E + 0.22); dark.push(K.flat(cone, 5, 0.5));
    for (const [w, h] of [[0.4, 0.21], [0.24, 0.12]]) dark.push(K.surface([section(x, y, E + 0.3, w + 0.025, h + 0.018, 1, 18), section(x, y, E + 0.32, w, h, 1, 18), section(x, y, E + 0.3, w - 0.025, h - 0.018, 1, 18)], K.SOOT_UV, [0, 0, 1]));      // the flame holder
    for (const cy of [-1, 1]) dark.push(K.flat(F.box(1.0, 0.012, 0.014, x, y + cy * (H - 0.045), 7.86), 5, 0.5));                    // the throat's step
    // the cheeks: a plate each side of the paddles, which carries their pivots
    for (const s of [1, -1]) {
      const cx = x + s * 0.592, top = [[8.16, 0.31], [8.5, 0.31], [9.0, 0.23], [9.3, 0.13]];
      shell.push(K.slab(top.map(([z, h]) => [-1, 0, 1].map(k => [cx + s * 0.019, y + k * h, z])), 0.038, burnt, [s, 0, 0]));
    }
  }
  return { skin, shell, bore, disc, dark };
}
// One paddle (up 1 the upper, -1 the lower): a plate whose back edge comes to a shallow point, thick at the hinge and
// thin at the back, built round its hinge. The hinge line lies inside the pipe, in the cheeks: so the inner face is
// the far side of the hinge from the pipe's middle line, by which the pipes' shader knows it for an inside.
const hingeOf = (x, up) => [x, ENGINE_Y + up * 0.14, PIPE.box + 0.05];
const sooted = (g, up) => { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, -up * 0.98, 0.2); return g; };      // (its rear edge is lit as its hot inner face: with a light of its own it was a white line across the dark of the pipe)
function paddle(x, up) {
  const O = hingeOf(x, up), xs = [-1, -0.5, 0, 0.5, 1], ts = [0, 0.3, 0.65, 1], outer = [], inner = [];
  for (const t of ts) {
    const o = [], i = [];
    for (const k of xs) {
      const l = (PIPE.paddle + 0.12 * (1 - Math.abs(k))) * t, px = x + k * (W2 - 0.012 * t), z = PIPE.box + 0.03 + l;
      const yo = lerp(0.318, 0.19, t ** 1.25), thick = lerp(0.052, 0.012, t);
      o.push([px, ENGINE_Y + up * yo, z]); i.push([px, ENGINE_Y + up * (yo - thick), z]);
    }
    outer.push(o); inner.push(i);
  }
  // its front is a knuckle, round about the hinge, that runs on inside the pipe's lip: no gap opens as it turns
  for (const th of [13 * DEG, 27 * DEG]) for (const rows of [outer, inner]) {
    const f = rows[rows.length - ts.length], R = Math.abs(f[0][1] - O[1]);
    rows.unshift(f.map(p => [p[0], O[1] + up * R * Math.cos(th), O[2] - 0.02 - R * Math.sin(th)]));
  }
  const col = (g, k) => g.map(r => r[k]), last = outer.length - 1;
  const g = K.merge([
    K.surface(outer, burnt, [0, up, 0]), K.surface(inner, burnt, [0, -up, 0]),
    K.surface([outer[0], inner[0]], burnt, [0, 0, -1]), sooted(K.surface([outer[last], inner[last]], burnt, [0, 0, 1]), up),
    K.surface([col(outer, 0), col(inner, 0)], burnt, [-1, 0, 0]), K.surface([col(outer, 4), col(inner, 4)], burnt, [1, 0, 0]),
  ]);
  g.translate(-O[0], -O[1], -O[2]);
  return g;
}
const W2 = 0.555;      // half a paddle's width: it moves between the cheeks with a finger to spare

// (a generator: each yield is a place to stop, so the game can build it a piece at a time while it runs)
function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { coated: true, rings: far ? 10 : 52, cols: far ? 9 : 29, capCols: far ? 9 : 81, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.55, ry: 0.3 } });
  const dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    const w = F.wingPanel({ sign: s, at, far, spans: far ? [1.2, 3.3, JOINT] : [1.2, 1.9, 2.6, 3.3, 3.36, 4.25, 5.12, JOINT], wicks: 3, cut: ELEVON });
    skin.push(...w.fixed);
    if (!far) {      // the soft join where it grows out of the body, and its front edge run forward along the body's own sharp edge
      const blade = { x0: 1.3, x1: 2.95, ahead: 2.0 };
      skin.push(...K.fillet({ body: BODY, at: K.rooted(at, blade.x0, blade.x1, blade.ahead), normal: [0, 1, 0], from: 1.2, r: 0.42, out: 0.6, to: ELEVON.a - 0.06, uvUp: F.up, uvDown: F.down }));
      skin.push(...K.rootBlade({ at, ...blade, uvUp: F.up, uvDown: F.down }));
    }
    if (w.moving) { dark.push(...w.dark); F.mover(out, 'elevon' + side, w.moving, w.hinge.origin, w.hinge.axis, { pitch: -13 * DEG, roll: -s * 21 * DEG, flap: 10 * DEG, max: 28 * DEG }); }

    yield;
    // the hanging tip turns whole about a line along itself (the axis points to the right on both sides, so a positive
    // angle puts either back edge down). Yaw to the right: both back edges to the right, so the right one up and the
    // left one down, which also banks it the right way
    const tp = tipAt(s), hang = [s * (JOINT + 0.05), WING_Y, HANG_Z];
    F.mover(out, 'tip' + side, F.allMoving({ at: tp, spans: far ? [0, TIP_S - 0.12, TIP_S] : [0, 0.55, 1.1, TIP_S - 0.12, TIP_S], wicks: 2, pivot: hang, far, normal: [s * Math.sin(DROOP), Math.cos(DROOP), 0] }), hang, [Math.cos(DROOP), -s * Math.sin(DROOP), 0], { yaw: -s * 20 * DEG, roll: -s * 6 * DEG, brake: -26 * DEG, max: 34 * DEG });

    // the foreplane: its front edge comes UP to raise the nose (a positive turn), and it tips right down as an air brake
    F.mover(out, 'foreplane' + side, F.allMoving({ at: foreAt(s), spans: far ? [1.25, 1.66, 3.0, 3.1] : [1.25, 1.66, 2.3, 3.0, 3.1], pivot: [s * FORE_PIVOT[0], FORE_PIVOT[1], FORE_PIVOT[2]], far }), [s * FORE_PIVOT[0], FORE_PIVOT[1], FORE_PIVOT[2]], [1, 0, 0], { pitch: 14 * DEG, brake: -24 * DEG, max: 27 * DEG });

    // the pipe and its two paddles
    const p = pipe(s * ENGINE_X, far);
    skin.push(...p.skin); noz.push(...p.shell); bores.push(p.bore); discs.push(p.disc); dark.push(...p.dark);
    if (!far) for (const up of [1, -1]) {      // (far off the pipe simply runs on to where they end)
      const g = paddle(s * ENGINE_X, up), o = hingeOf(s * ENGINE_X, up);
      F.mover(out, (up > 0 ? 'paddleUp' : 'paddleDown') + side, g, o, [1, 0, 0], { pitch: -19 * DEG, roll: -s * 9 * DEG, thrust: -up * 5 * DEG, max: 28 * DEG, material: 'nozzles' });
    }

    yield;
    // the intake, under the body where the air still comes in with the nose held high
    const it = K.intake({
      ...MOUTH, sign: s, join: far ? null : { body: BODY, inner: 180, r: 0.13 }, uv: F.uvBottom, n: far ? 6 : 22, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [2.2, 0.4, 0]] : [[3.0, 0.03, 0], [1.8, 0.55, 0], [0.4, 0.9, 0], [-0.7, 1.01, 0.4], [-1.7, 1.02, 0.85], [LIP + 0.1, 1.0, 1], [LIP + 0.02, 0.985, 1], [LIP, 0.96, 1], [LIP + 0.04, 0.925, 1], [LIP + 0.2, 0.91, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.91, 0.95], [-1.4, 0.86, 0.5], [-0.7, 0.76, 0.2], [-0.1, 0.62, 0], [0, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    if (far) continue;
    { const wall = boxRamp({ body: BODY, sign: s, box: MOUTH, lip: LIP, uv: F.uvBottom }); skin.push(...wall.skin); dark.push(...wall.dark); }
    // the joint where the tip hangs on: a slim fairing over its hinge
    skin.push(K.pod({ x: s * (JOINT + 0.02), y: WING_Y - 0.005, rx: 0.075, ry: 0.085, n: 8, phase: Math.PI / 8, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[LE(JOINT) - 0.2, 0.04], [LE(JOINT) + 0.15, 0.85], [3.6, 1], [4.8, 1], [5.35, 0.7], [5.6, 0.04]] }));
    lights.push(F.bodyStrip(BODY, s, -8.6, -7.8, 0.8, 0.93));
    // a strip ahead of the joint, on the upper skin
    { const row = x => [0.2, 0.225].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(4.35), row(4.95), [0, 1, 0])); }
  }

  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.013, slant: 0.35, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  yield;
  if (!far) {
    skin.push(can.fairing);
    // the flat tail between the pipes, coming to an edge
    skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.605, r1: 0.611, start: 7.6, exit: 9.4, z0: TAIL_Z, z1: 9.35, edge: 0.03, gap: 0.012, wide: 0.3, flat: 0.56, p: 4, uvTop: F.uvTop, uvBottom: F.uvBottom }));
    if (!K.GRADE.plain) dark.push(hatches([[0.18, 0.72, -2.9, -1.7], [0.2, 0.62, 0.4, 1.5], [1.7, 2.25, 1.2, 2.3]]), hatches([[0.75, 1.3, 3.2, 4.8]], -1));      // (round 16: lids with saw teeth, the painter's)
    dark.push(...K.probes(BODY, [-9.0, -8.5]), ...[1, -1].flatMap(s => vents({ x0: s * (ENGINE_X - 0.3), x1: s * (ENGINE_X + 0.3), z: 5.2, n: 3, gap: 0.17, rake: 0.42, skinY: BODY.topY })),
      K.pitot([0, -0.14, NOSE_Z], 1.15),                                                                              // a prototype's long air-data boom
      K.blade(0, BODY.bottomY(-6.4, 0), -6.4, -1), F.barrel(0.86, 0.02, -5.55, -4.9, 0.036));      // the gun's port, in the edge of the nose
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  const EXIT_Z = PIPE.box + PIPE.paddle, tipZ = TE(TIP_X) - 0.3;
  if (!far && !K.GRADE.plain) out.bays = BAYS;
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[ENGINE_X, ENGINE_Y, EXIT_Z - 0.1], [-ENGINE_X, ENGINE_Y, EXIT_Z - 0.1]], flameWide: 0.8,
    // each flame follows the pair of paddles round its pipe (steerFlame in index.js)
    steer: far ? [] : [['paddleUpR', 'paddleDownR'], ['paddleUpL', 'paddleDownL']],
    wingtipR: { on: 'tipR', at: [TIP_X, TIP_Y, tipZ] }, wingtipL: { on: 'tipL', at: [-TIP_X, TIP_Y, tipZ] },
    lights: { right: [JOINT + 0.06, WING_Y, LE(JOINT) - 0.1], left: [-JOINT - 0.06, WING_Y, LE(JOINT) - 0.1], tail: [0, 0.02, 9.37], beacon: [0, BODY.topY(0.4, 0) + 0.05, 0.4] },
    gun: [0.86, 0.02, -5.6], rails: [...inBay([0.34, -0.42, -1.0]), ...inBay([0.28, -0.26, 2.95])],
  };
  const WING = [[1.95, LE(1.95)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.3, TE(3.3)], [1.95, TE(1.95)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.2, LE(1.2)], ...WING, [1.2, TE(1.2)]],
    STAB: [[1.2, FLE(1.2)], [3.1, FLE(3.1)], [3.1, FTE(3.1)], [1.2, FTE(1.2)]], stabHinge: [[1.3, FORE_PIVOT[2]], [3.0, FORE_PIVOT[2]]],
    TAIL: null, soot: [[ENGINE_X, 7.7], [-ENGINE_X, 7.7]], mark: { x: 4.1, z: 2.95, tx: 4.1, tz: 3.05 }, well: CAN.well(-6.6, -4.6, 0.055, 8),
    more: [
      { pts: [[JOINT, LE(JOINT) + 0.1], [JOINT, TE(JOINT) - 0.1]], mirror: true },                        // the joint
      { pts: [[0.62, -2.2], [1.4, -2.2], [1.4, 2.4], [0.62, 2.4]], closed: true, mirror: true },          // the bay doors between the ducts (underneath) and the panels over them
      { pts: [[1.95, LE(1.95) + 0.5], [JOINT - 0.1, LE(JOINT - 0.1) + 0.32]], mirror: true },             // the front edge's strip
      { pts: [[3.3, LE(3.3) + 0.4], [3.3, TE(3.3) - 0.1]], mirror: true },
    ],
  };
  return out;
}
// In one go; `build.steps` is the same a piece at a time, for code that knows of it.
export const build = opts => { const run = steps(opts); let r; do r = run.next(); while (!r.done); return r.value; };
build.steps = steps;
