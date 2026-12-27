// The ST-44 Bulwark: the heavy striker: big, two engines, twin fins, a wide body.
// An invented design, and meant to look like no aircraft that ever flew. A wide flat body carries two engines side
// by side; the wing is set LOW, moderately swept, with a tooth in its leading edge, and the engines breathe through
// a scoop on each SHOULDER, above the wing roots. Two crew sit one behind the other under one long canopy. There
// is no fin on the body: the twin fins stand on the tips of a wide tailplane, like end plates. A pod rides each
// wingtip and a long weapons pack lies under the belly. Flaps inboard, ailerons outboard, an elevator across each
// half of the tailplane, a rudder on each fin, an air brake on the back.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { boatTail } from './boattail.js';
import { aerial, vents } from './vents.js';
import { boss, dispenser } from './trim.js';
import { boxRamp } from './boxmouth.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body: a slim nose that widens into a broad, flat-backed middle holding both engines
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.6, 0.02, -0.13, -0.17, -0.15, 2.0, 0.75],
  [-9.0, 0.25, 0.06, -0.31, -0.12, 2.0, 0.78],
  [-8.0, 0.49, 0.28, -0.48, -0.09, 2.0, 0.82],
  [-6.8, 0.67, 0.44, -0.61, -0.08, 2.1, 0.85],
  [-5.2, 0.82, 0.56, -0.70, -0.08, 2.3, 0.88],
  [-3.6, 1.05, 0.62, -0.78, -0.08, 2.6, 0.95],
  [-2.0, 1.45, 0.66, -0.84, -0.06, 3.0, 1.00],
  [-0.2, 1.72, 0.68, -0.90, -0.04, 3.2, 0.92],
  [2.0, 1.78, 0.68, -0.92, -0.02, 3.3, 0.86],
  [4.5, 1.74, 0.66, -0.88, 0.00, 3.3, 0.88],
  [6.6, 1.66, 0.64, -0.82, 0.02, 3.1, 0.88],
  [8.2, 1.56, 0.65, -0.74, 0.02, 3.0, 0.80],
];
const NOSE_Z = -9.6, TAIL_Z = 8.2, ENGINE_X = 0.86, ENGINE_Y = -0.02, EXIT = 9.6, MOUTH_Z = -3.2;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.14 * ramp(-4.0, -2.3, z) * (1 - ramp(-0.5, 2.5, z)) * gauss(x / 0.5) * keep               // the spine behind the canopy
    + (0.21 * ramp(0.4, 4.6, z) * gauss((Math.abs(x) - ENGINE_X) / 0.46) - 0.13 * ramp(1.8, 5.4, z) * gauss(x / 0.36)) * keep;      // a shoulder over each engine and a hollow between (round 17: it had the back of a loaf)
}, [4, 0.5]);          // (a flat belly with round corners: the heavy one is a box)
const { topY, bottomY } = BODY;
// (round 22) the mouths: two tall boxes that stand off the body's sides, raked like a wedge, the roof first and the outer cheek last. They were a slit on each shoulder,
// half inside the body, and a heavy twin with nothing to breathe through is a toy. The trunk behind each runs on above the wing and is the body's side.
const BOX = { centre: [1.44, 0.04], half: [0.47, 0.5], square: 0.22, lean: 0.03, rakeFrom: [0.97, 0.54], rake: [0.42, 0.62] };

// ---- the wing, seen from above: swept, with a tooth where the outer panel's leading edge steps forward
const WING_Y = -0.5, RISE = 0.05, ROOT_X = 1.3, TOOTH_X = 3.9, TOOTH = 0.3, KINK_X = 3.2, TIP_X = 6.6;
const LE = x => -1.6 + (x - ROOT_X) * 0.84 - (x > TOOTH_X ? TOOTH : 0);
const TE = x => (x <= KINK_X ? 4.35 + (x - ROOT_X) * 0.05 : 4.445 + (x - KINK_X) * 0.1);
const wingY = x => WING_Y + (x - ROOT_X) * RISE;
const wingAt = (sign, outer) => x => {
  const le = -1.6 + (x - ROOT_X) * 0.84 - (outer ? TOOTH : 0);
  const st = { le: [sign * x, wingY(x), le], te: [sign * x, wingY(x), TE(x)], s: x };
  st.t = Math.max(0.07, K.chordOf(st) * lerp(0.058, 0.042, clamp((x - ROOT_X) / (TIP_X - ROOT_X), 0, 1)));
  return st;
};
const FLAP = { a: 1.85, b: TOOTH_X - 0.1 }, AILERON = { a: 4.3, b: 6.3 };
// the tail: a wide fixed tailplane with an elevator, and a fin standing on each of its tips (no fin on the body)
const TP_Y = 0.12, TP_ROOT = 1.2, TP_X = 3.6;
const LEt = x => 6.2 + (x - TP_ROOT) * 0.62, TEt = x => (x < 1.5 ? lerp(7.8, 9.32, (x - TP_ROOT) / 0.3) : 9.35 - (x - TP_ROOT) * 0.1);          // (its root is cut away beside the jet pipe)
const tailAt = sign => tipped(x => {
  const st = { le: [sign * x, TP_Y, LEt(x)], te: [sign * x, TP_Y, TEt(x)], s: x };
  st.t = Math.max(0.06, K.chordOf(st) * 0.05);
  return st;
}, TP_X, { run: 0.2, lead: 0.3, trail: 0.16, round: false });
const ELEVATOR = { a: 1.8, b: TP_X - 0.2 };
const FIN_Y = TP_Y, FIN_H = 2.5, CANT = 8 * DEG, FIN = { le0: 6.95, te0: 9.15, le1: 8.35, te1: 9.2 };
const RUDDER = { a: 0.3, b: FIN_H - 0.3 };
const finNormal = sign => [sign * Math.cos(CANT), -Math.sin(CANT), 0];             // the face that looks outward
const finAt = sign => tipped(sv => {
  const f = sv / FIN_H, x = sign * (TP_X + sv * Math.sin(CANT)), y = FIN_Y + sv * Math.cos(CANT);
  const st = { le: [x, y, sv >= 0 ? lerp(FIN.le0, FIN.le1, f) : FIN.le0 - sv * 1.4], te: [x, y, sv >= 0 ? lerp(FIN.te0, FIN.te1, f) : FIN.te0 + sv * 0.3], s: sv };
  st.t = Math.max(0.04, K.chordOf(st) * 0.05);
  return st;
}, FIN_H, { run: 0.28, lead: 0.4, round: false });

// ---- the cockpit: two seats under one long canopy, the back one a little higher
const CAN = flatScreen(K.hood({ topY, z0: -8.2, z1: -1.7, crown: [-5.2, 1.13], wide: [-5.7, 0.47], end: [-3.75, 0.99, 0.38], lean: 23, bend: 0.9, blunt: 0.7, tail: 0.34 }), { bowZ: -7.02, zF: -7.69, low: 0.165, high: 0.185 });
const HEAD_Z = -6.25, HEAD2_Z = -4.95, MID_Z = -5.6, EYE_Z = HEAD_Z - 0.33;
const HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z], HEAD2 = [0, topY(HEAD2_Z, 0) + 0.24, HEAD2_Z];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 39, cols: far ? 9 : 25, capCols: far ? 9 : 81, uvTop, uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.56 } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], lights = [], hinges = {}, drives = {}, out = {};
  const Kc = far ? 2 : 12;
  let slatLine = null;                 // the slat's rear edge seen from above, for the painter
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels that meet at the tooth: flap inboard, aileron outboard
    // (hinge axes are turned so a positive angle puts the trailing edge DOWN on both sides)
    const inner = K.flyingSurface({ at: wingAt(s, false), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.9, TOOTH_X] : [0.9, 1.4, KINK_X, TOOTH_X], cut: { ...FLAP, frac: st => 1 - 1.05 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s, true), far, K: Kc, normal: [0, 1, 0], rootWall: true, wicks: 2, spans: far ? [TOOTH_X, TIP_X] : [TOOTH_X, 4.1, 5.2, TIP_X - 0.15, TIP_X], cut: { ...AILERON, frac: st => 1 - 0.7 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('flap' + side, inner, { flap: 30 * DEG, max: 35 * DEG });
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.rooted(wingAt(s, false), 1.05, 2.5, 1.8), normal: [0, 1, 0], from: 0.9, r: 0.26, out: 0.4, to: FLAP.a - 0.02, fine: 0.6, K: Kc, uvUp: top, uvDown: bottom }));      // the soft join where the wing grows out of the body
    if (!far) skin.push(...K.rootBlade({ at: wingAt(s, false), x0: 1.05, x1: 2.5, ahead: 1.8, uvUp: top, uvDown: bottom }));      // and its leading edge, run forward along the body
    keep('aileron' + side, outer, { roll: -20 * DEG * s, max: 25 * DEG });
    if (!far) {
      // a slat along the outer panel's leading edge, from the tooth out toward the tip pod: out with the flaps (the
      // kit's slat turns nose down on a NEGATIVE angle on both sides)
      const sl = K.slat({ sign: s, at: wingAt(s, true), a: TOOTH_X + 0.12, b: TIP_X - 0.8 });
      out['slat' + side] = sl.geo; hinges['slat' + side] = { origin: new THREE.Vector3(...sl.origin), axis: new THREE.Vector3(...sl.axis) }; drives['slat' + side] = { flap: -19 * DEG, max: 21 * DEG };
      if (s > 0) slatLine = sl.line;
    }

    // the tailplane and its elevator (a positive angle puts the trailing edge DOWN on both sides)
    const tp = K.flyingSurface({ at: tailAt(s), far, K: Kc, normal: [0, 1, 0], wicks: 2, spans: far ? [TP_ROOT, TP_X] : [TP_ROOT, 1.5, 2.6, ...tipSpans(TP_X, 0.2, false)], cut: { ...ELEVATOR, frac: st => 1 - 0.8 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    if (s < 0) tp.hinge?.axis.negate();
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: tailAt(s), normal: [0, 1, 0], from: TP_ROOT, r: 0.2, out: 0.2, to: ELEVATOR.a - 0.02, N: 10, M: 3, uvUp: top, uvDown: bottom }));
    keep('elevator' + side, tp, { pitch: -22 * DEG, max: 26 * DEG });

    // the fin on its tip, with a stub below, and its rudder. The hinge runs up the fin: a positive angle swings
    // the trailing edge to the RIGHT
    const fin = K.flyingSurface({
      at: finAt(s), far, K: far ? 2 : 10, normal: finNormal(s), rootWall: true, wicks: 2, spans: far ? [-0.5, 0, FIN_H] : [-0.5, 0, 0.8, 1.6, ...tipSpans(FIN_H, 0.28, false)],
      cut: { ...RUDDER, frac: st => 1 - lerp(0.62, 0.36, st.s / FIN_H) / K.chordOf(st) },
      uvUp: (x, y, z) => uvTail(z, Math.max(0, (y - FIN_Y) / Math.cos(CANT)), s > 0, false), uvDown: (x, y, z) => uvTail(z, Math.max(0, (y - FIN_Y) / Math.cos(CANT)), s < 0, true),
    });
    keep('rudder' + side, fin, { yaw: 20 * DEG, max: 25 * DEG });
    if (!far && !K.GRADE.plain) {          // (round 16: the rudder's jack under a blister, flares on the back beside the fins)
      const sv = 0.95, st = finAt(s)(sv), L = K.chordOf(st), c1 = 1 - lerp(0.62, 0.36, sv / FIN_H) / L; skin.push(boss({ at: finAt(s), s: sv, c0: c1 - 0.46 / L, c1: c1 - 0.01 / L, normal: finNormal(s), wide: 0.055, high: 0.04, uv: (x, y, z) => uvTail(z, Math.max(0, (y - FIN_Y) / Math.cos(CANT)), s > 0, false) }));
      dark.push(dispenser({ x: s > 0 ? 1.05 : -1.23, z: 5.1 }));
    }
    yield;
    if (!far) skin.push(...K.tipJoin({ sign: s, fin: finAt(s), finNormal: finNormal(s), wing: tailAt(s), x: TP_X, out: 0.15, up: 0.24, down: 0.2, uvUp: top, uvDown: bottom }));      // the hollow join in the corner between tailplane and fin

    // a scoop on each shoulder, above the wing root, sinking back into the widening body
    yield;
    const it = K.intake({
      join: far ? null : { body: BODY, inner: 180, r: 0.14 }, sign: s, ...BOX, uv: uvTop, n: far ? 6 : 22, probe: far ? 0 : 5,
      outer: far ? [[MOUTH_Z, 1.0, 1], [1.6, 0.6, 0]] : [[4.9, 0.3, 0], [2.6, 0.72, 0], [0.6, 0.93, 0], [-1.3, 1.0, 0.3], [-2.6, 1.01, 0.8], [-3.1, 1.0, 1], [-3.19, 0.985, 1], [-3.21, 0.96, 1], [-3.17, 0.925, 1], [-3.0, 0.91, 0.95]],
      duct: far ? [[MOUTH_Z + 0.02, 0.95, 1], [MOUTH_Z + 0.08, 0.03, 1]] : [[-3.0, 0.91, 0.95], [-2.4, 0.87, 0.5], [-1.7, 0.78, 0.2], [-1.0, 0.62, 0], [-0.9, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const wall = boxRamp({ body: BODY, sign: s, box: BOX, lip: -3.21, uv: uvTop }); skin.push(...wall.skin); dark.push(...wall.dark); }      // the plate that keeps the mouth off the body, and the slot behind it

    yield;
    const nz = K.nozzle({ x: s * ENGINE_X, y: ENGINE_Y, start: 7.9, exit: EXIT, r0: 0.62, r1: 0.42, pipeEnd: 7.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), petals: 12, n: far ? 8 : 24, far });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);

    if (!far) {
      // a pod on each wingtip, two pylons under each wing with their rails, a fairing over each flap's jack
      const ty = wingY(TIP_X);
      skin.push(K.pod({ x: s * (TIP_X + 0.06), y: ty, rx: 0.15, ry: 0.16, n: 10, uvTop, uvBottom, stations: [[LE(TIP_X) - 0.95, 0.04], [LE(TIP_X) - 0.7, 0.6], [LE(TIP_X) - 0.25, 1], [TE(TIP_X) - 0.1, 1], [TE(TIP_X) + 0.35, 0.6], [TE(TIP_X) + 0.6, 0.04]] }));
      skin.push(...K.pylon({ x: s * 2.6, y: wingY(2.6) - 0.06, z0: 0.6, z1: 2.4, drop: 0.36, uv: uvBottom }));
      skin.push(...K.pylon({ x: s * 4.75, y: wingY(4.75) - 0.03, z0: 1.9, z1: 3.3, drop: 0.32, uv: uvBottom }));
      const wingLow = (z, x) => { const w = wingAt(1, false)(Math.abs(x)); return w.le[1] - K.halfThick(w, clamp((z - w.le[2]) / (w.te[2] - w.le[2]), 0, 1)); };
      for (const x of [2.2, 3.4]) skin.push(K.fairing({ x: s * x, z0: TE(x) - 2.3, z1: TE(x) - 1.07, rx: 0.07, ry: 0.09, skinY: wingLow, up: -1, uv: uvBottom, n: 6, rows: 6 }));
      // light strips: one along the nose, one high on the outside of each fin
      const edge = k => [-8.2, -7.9, -7.6, -7.35].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.bodyStrip(edge, 0.7, 0.93));
      const fn = finNormal(s);
      const row = sv => [0.22, 0.5].map(cf => { const f = finAt(s)(sv), p = K.mix3(f.le, f.te, cf), h = K.halfThick(f, cf); return [p[0] + fn[0] * h, p[1] + fn[1] * h, p[2]]; });
      lights.push(K.strip(row(FIN_H - 0.3), row(FIN_H - 0.2), fn));
    }
  }

  if (!far) {
    // the air brake: a plate on the back, opening upward about its front edge
    const brake = K.airbrake({ x0: -0.55, x1: 0.55, z0: 3.0, z1: 4.9, skinY: topY, uv: uvTop });
    out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 50 * DEG, max: 55 * DEG };
    if (!K.GRADE.plain) dark.push(brake.well);
    // the weapons pack under the belly, the body closing between the jet pipes, a gun fairing low on the left of the nose
    skin.push(K.fairing({ x: 0, z0: -1.6, z1: 4.8, rx: 0.6, ry: 0.2, skinY: bottomY, up: -1, uv: uvBottom, n: 10, rows: 12 }));
    skin.push(...boatTail({ high: 3, body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.62, r1: 0.42, start: 7.9, exit: EXIT, z0: TAIL_Z, z1: 9.5, uvTop, uvBottom }));
    skin.push(K.fairing({ x: -0.36, z0: -7.3, z1: -5.3, rx: 0.12, ry: 0.07, skinY: bottomY, up: -1, uv: uvBottom }));
    const ball = new THREE.SphereGeometry(0.13, 12, 8); ball.translate(0, bottomY(-7.6, 0) - 0.04, -7.6);          // a sensor ball under the nose
    dark.push(K.flat(ball));
  }

  yield;
  const can = pane({ hood: CAN, bridge: [MID_Z - 0.17, MID_Z + 0.17], bow: 0.058, hoop: 0.044, post: 0.03, solid: 0.017, rail: 0.075, paintOut: 0.13, thrift: true, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN, age: 'old' }), c2 = K.crew({ head: HEAD2, age: 'old' });
  if (can.fairing) skin.push(can.fairing);
  if (!far) dark.push(...K.probes(BODY, [-9.0, -8.6]), ...K.muzzle({ x: -0.36, y: bottomY(-7.1, -0.36) - 0.03, z: -7.2, skinY: bottomY, up: -1 }),
    ...[1, -1].flatMap(s => vents({ x0: s * (ENGINE_X - 0.3), x1: s * (ENGINE_X + 0.3), z: 5.5, rake: 0.15, skinY: topY })),
    K.blade(0, topY(-0.7, 0), -0.7, 1), aerial('puck', 2.4, topY), K.blade(0.5, bottomY(-4.6, 0.5), -4.6, -1), K.blade(-0.5, bottomY(-4.6, -0.5), -4.6, -1));

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs,
    hinges, drives,
  });
  if (!far) {
    Object.assign(out, { frame: can.frame, pilot: K.merge([c.pilot, c2.pilot]), seat: K.merge([c.seat, c2.seat, ...can.struts]), lights: K.merge(lights) });        // far off: none of the small things
  }

  const ty = wingY(TIP_X);
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, EYE_Z), head: new THREE.Vector3(...HEAD),
    flames: [[ENGINE_X, ENGINE_Y, EXIT - 0.12], [-ENGINE_X, ENGINE_Y, EXIT - 0.12]], flameWide: 0.62 / 0.66,
    wingtipR: [TIP_X + 0.06, ty, TE(TIP_X) + 0.5], wingtipL: [-TIP_X - 0.06, ty, TE(TIP_X) + 0.5],
    lights: { right: [TIP_X + 0.2, ty, LE(TIP_X) - 0.3], left: [-TIP_X - 0.2, ty, LE(TIP_X) - 0.3], tail: [0, 0.02, 9.52], beacon: [0, topY(1.8, 0) + 0.04, 1.8] },
    gun: [-0.36, bottomY(-7.2, -0.36) - 0.03, -7.25],
    rails: [[4.75, wingY(4.75) - 0.42, 1.45], [-4.75, wingY(4.75) - 0.42, 1.45], [2.6, wingY(2.6) - 0.48, 0.15], [-2.6, wingY(2.6) - 0.48, 0.15]],
  };
  const WING = [[1.75, LE(1.75)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [KINK_X, TE(KINK_X)], [1.75, TE(1.75)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.9, LE(0.9)], ...WING, [0.9, TE(0.9)]],
    STAB: [[1.65, LEt(1.65)], [TP_X, LEt(TP_X)], [TP_X, TEt(TP_X)], [1.65, TEt(1.65)]], stabHinge: [[ELEVATOR.a, TEt(ELEVATOR.a) - 0.8], [ELEVATOR.b, TEt(ELEVATOR.b) - 0.8]],
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 + 0.5, -0.4], [FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0], [FIN.te0 - 0.1, -0.4]],
    finMark: { x: 8.05, y: 0.95, sx: 7.9, sy: 0.4, rx: 8.35, ry: 1.65 },
    soot: [[ENGINE_X, 8.5], [-ENGINE_X, 8.5]], mark: { x: 5.2, z: 2.6, tx: 5.2, tz: 2.7 },
    well: CAN.well(EYE_Z - 0.88, HEAD2_Z + 0.4, 0.045, 10),
    more: [
      { pts: [[TOOTH_X, LE(TOOTH_X)], [TOOTH_X, LE(TOOTH_X) - TOOTH], [TOOTH_X, TE(TOOTH_X)]], mirror: true },           // the tooth, and the joint that runs back from it
      { pts: [[FLAP.a, TE(FLAP.a) - 1.05], [FLAP.b, TE(FLAP.b) - 1.05]], mirror: true },                                // the flap's hinge
      { pts: [[AILERON.a, TE(AILERON.a) - 0.7], [AILERON.b, TE(AILERON.b) - 0.7]], mirror: true },                      // the aileron's hinge
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),                                                           // the slats' rear edges
      { pts: [[2.2, 1.9], [3.7, 2.3], [3.7, 2.7], [2.2, 2.4]], closed: true, mirror: true },                             // a spoiler panel ahead of the flap
      { pts: [[-0.55, 3.0], [0.55, 3.0], [0.55, 4.9], [-0.55, 4.9]], closed: true },                                     // the air brake
      { pts: [[1.0, -2.6], [1.86, -2.3]], mirror: true }, { pts: [[1.12, -0.7], [1.88, -0.7]], mirror: true }, { pts: [[1.5, -2.45], [1.5, -0.7]], mirror: true },                       // the scoops' cowls
      { pts: [[-0.6, -1.2], [0.6, -1.2], [0.6, 4.4], [-0.6, 4.4]], closed: true },                                       // the weapons pack (underneath)
      { pts: [[0.4, 5.2], [1.3, 5.2], [1.3, 7.4], [0.4, 7.4]], closed: true, mirror: true },                             // engine doors
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
