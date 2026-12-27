// The BX-27 Halyard: the one that turns all day (a new design in round 16; nothing of the old one is left).
// An invented design, and meant to look like no aircraft that ever flew: a very large delta whose leading edge runs in one long S from the
// body to a drooped, drawn-out tip, with not a corner in it; large foreplanes close ahead of it, on the flanks of two upright intakes cut at a
// slant; behind those the trunks rise into two shoulders that run the whole length of a flat back into two jet pipes side by side; and
// two tall swept fins leaning out from where the shoulders meet the wing. Everything it carries is inside, in two bays along the belly: nothing hangs on
// the wing. Moving: the foreplanes (whole), an elevon and an aileron on each wing, two rudders, an air brake in the back between the shoulders.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces, bx27-body.js its own ones.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { boatTail } from './boattail.js';
import { petalled } from './pipes.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, plate, scoop, vents } from './vents.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body. Ahead: a slim nose and the cockpit. Behind the mouths: a broad flat back with two shoulders on it
const NOSE_Z = -9.3, TAIL_Z = 7.85, ENGINE_X = 0.8, ENGINE_Y = -0.01, EXIT = 9.05;
const FORE = B.blended({ base: [
  // z     w     yt     yb     yc     a    b   under
  [-9.3, 0.02, -0.315, -0.355, -0.335, 2.0, 0.8, 2.0, 0.7],
  [-9.1, 0.13, -0.2, -0.43, -0.32, 2.0, 0.76, 2.0, 0.68],
  [-8.7, 0.255, -0.075, -0.50, -0.28, 2.0, 0.75, 2.0, 0.68],
  [-7.8, 0.475, 0.16, -0.65, -0.22, 2.0, 0.75, 2.0, 0.7],
  [-6.6, 0.665, 0.41, -0.77, -0.14, 2.1, 0.75, 2.1, 0.65],
  [-5.4, 0.75, 0.53, -0.83, -0.07, 2.2, 0.75, 2.4, 0.6],
  [-4.2, 0.775, 0.56, -0.86, -0.04, 2.3, 0.72, 2.6, 0.6],
  [-3.0, 0.78, 0.58, -0.86, -0.04, 2.4, 0.7, 2.6, 0.6],
], tubes: [{ k: 0.5, rows: [[-7.8, 0, -0.1, 0.3, 0.2, 0.2, 2, 2], [-6.6, 0, 0.0, 0.5, 0.42, 0.4, 2, 2], [-5.4, 0, 0.1, 0.55, 0.52, 0.5, 2, 2], [-3.0, 0, 0.1, 0.62, 0.66, 0.5, 2, 2]] }] });
const AFT = B.blended({ base: [
  [-5.6, 1.54, 0.36, -0.82, -0.12, 4.6, 0.42, 7, 0.3],
  [-3.1, 1.54, 0.37, -0.85, -0.12, 4.6, 0.42, 7, 0.3],
  [-1.6, 1.53, 0.42, -0.87, -0.12, 4.4, 0.45, 5.8, 0.35],
  [0.8, 1.49, 0.52, -0.88, -0.12, 4.2, 0.5, 4.6, 0.42],
  [3.0, 1.53, 0.55, -0.83, -0.12, 4.0, 0.52, 4.4, 0.45],
  [5.2, 1.57, 0.53, -0.72, -0.10, 3.7, 0.58, 4.0, 0.5],
  [6.8, 1.55, 0.44, -0.58, -0.06, 3.0, 0.72, 3.2, 0.66],
  [7.85, 1.5, 0.36, -0.44, -0.02, 2.5, 0.9, 2.6, 0.9],
], spine: [[-5.6, 0.47, 0.4], [-3.1, 0.47, 0.4], [-1.6, 0.46, 0.35], [0.8, 0.42, 0.2], [3.0, 0.36, 0.07], [5.2, 0.3, 0.02], [7.85, 0.3, 0.0]],          // (the spine behind the hood sinks into the back)
  tubes: [
  // the shoulders: low over the mouths, highest ahead of the fins, round where they become the pipes
  { k: 0.34, kDown: 0.2, rows: [[-5.6, 1.1, -0.14, 0.42, 0.45, 0.5, 3, 3], [-3.1, 1.1, -0.14, 0.42, 0.47, 0.5, 3, 3], [-1.2, 1.02, -0.08, 0.50, 0.65, 0.6, 2.6, 3], [1.4, 0.93, -0.04, 0.60, 0.79, 0.7, 2.3, 2.6], [4.0, 0.84, -0.01, 0.68, 0.81, 0.72, 2.1, 2.2], [6.2, 0.8, ENGINE_Y, 0.71, 0.76, 0.71, 2, 2], [7.85, 0.8, ENGINE_Y, 0.675, 0.68, 0.675, 2, 2]] },
] });
const BODY = B.joined(FORE, AFT, -3.92, -3.1);          // (round 17: a longer way and more rings on it: the corner between trunk and cockpit was crumpled)
const { topY, bottomY } = BODY;
const RINGS = [-9.3, -9.23, -9.1, -8.9, -8.55, -8.1, -7.6, -7.0, -6.4, -5.8, -5.2, -4.6, -4.15, -3.92, -3.74, -3.58, -3.43, -3.28, -3.12, -2.7, -2.2, -1.6, -1.0, -0.4, 0.3, 1.0, 1.7, 2.4, 3.1, 3.8, 4.5, 5.2, 5.8, 6.4, 6.9, 7.3, 7.6, 7.85], FAR_RINGS = [-9.3, -8.7, -7.6, -6.2, -4.8, -3.6, -3.12, -1.6, 0.8, 3.0, 5.2, 7.85];

// ---- the intakes: upright, against the body behind a splitter, their frames cut at a slant with the roof leading
const MOUTH = { x: 1.2, y: -0.235, w: 0.335, h: 0.565, square: 0.36, lean: 0.05 }, LIP = -4.8, RAKE = [0.5, 0.72], TRUNK_TO = -3.02;

// ---- the wing: from the body out in one S, and at the end down
const ROOT_X = 1.2, TIP_X = 6.8;
const LE = B.line1([[ROOT_X, -3.55], [1.55, -2.78], [2.0, -1.8], [2.6, -0.62], [3.4, 0.58], [4.4, 1.74], [5.4, 2.78], [6.15, 3.7], [6.55, 4.42], [TIP_X, 5.2]]);
const TE = B.line1([[ROOT_X, 6.62], [2.4, 6.36], [3.8, 6.06], [4.12, 5.86], [5.0, 5.74], [6.1, 5.7], [6.55, 5.73], [TIP_X, 5.66]]);
const wingY = B.line1([[ROOT_X, -0.13], [3.0, -0.13], [4.6, -0.21], [5.8, -0.42], [TIP_X, -0.72]]);
const wingAt = sign => x => {
  const st = { le: [sign * x, wingY(x), LE(x)], te: [sign * x, wingY(x), TE(x)], s: x };
  st.t = Math.max(0.03, K.chordOf(st) * lerp(0.042, 0.034, clamp((x - 1.5) / 4, 0, 1)));
  return st;
};
const wingSkin = up => (z, x) => { const st = wingAt(1)(clamp(Math.abs(x), ROOT_X, TIP_X)); return st.le[1] + up * K.halfThick(st, clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1)); };
const ELEVON = { a: 1.86, b: 3.82, chord: x => lerp(1.12, 0.95, (x - 1.86) / 1.96) }, AILERON = { a: 4.16, b: 5.8, chord: x => lerp(0.82, 0.62, (x - 4.16) / 1.64) };
const SPANS = [ROOT_X, 1.4, 1.62, 1.86, 2.15, 2.5, 2.9, 3.35, 3.82, 4.16, 4.6, 5.05, 5.45, 5.8, 6.1, 6.35, 6.55, 6.7, TIP_X];

// ---- the foreplanes: on the trunks' flanks, close ahead of the wing and a hand above it, turning whole
const CAN_X = 1.57, FP = { w: 2.35, y: 0.2, rise: 0.1, le0: -4.5, te0: -2.28, le1: -2.36, te1: -1.72, pivot: -3.2 };
const foreAt = sign => tipped(s => {
  const f = clamp(s / FP.w, 0, 1), x = sign * (CAN_X + s), y = FP.y + s * FP.rise, st = { le: [x, y, lerp(FP.le0, FP.le1, f)], te: [x, y, lerp(FP.te0, FP.te1, f)], s };
  st.t = K.chordOf(st) * lerp(0.066, 0.042, Math.sqrt(f)); return st;
}, FP.w, { run: 0.34, lead: 0.5, trail: 0.02, round: false });

// ---- the fins: from the shoulders' outer edges, over the wing's roots
const CANT = 23 * DEG, FIN = { x: 1.33, y: 0.42, h: 3.0, le0: 3.5, te0: 7.72, le1: 7.32, te1: 9.02 }, RUDDER = { a: 0.42, b: 2.5 };
const finNormal = sign => [sign * Math.cos(CANT), -Math.sin(CANT), 0];             // the face that looks outward
const finAt = sign => Object.assign(tipped(s => {
  const f = s / FIN.h, x = sign * (FIN.x + s * Math.sin(CANT)), y = FIN.y + s * Math.cos(CANT);
  const st = { le: [x, y, s >= 0 ? lerp(FIN.le0, FIN.le1, f) : FIN.le0 - s * 0.6], te: [x, y, s >= 0 ? lerp(FIN.te0, FIN.te1, f) : FIN.te0 + s * 0.3], s };
  st.t = Math.max(0.035, K.chordOf(st) * 0.046); return st;
}, FIN.h, { run: 0.32, lead: 0.62, trail: 0.05, round: false }), { normal: finNormal(sign) });
const finUV = (s, outer) => (x, y, z) => uvTail(z, Math.max(0, (y - FIN.y) / Math.cos(CANT)), (s > 0) === outer, !outer);

// ---- the cockpit
const HEAD_Z = -5.42, EYE_Z = HEAD_Z - 0.33, BOW_Z = -6.14;
const CAN = K.hood({ topY, z0: -7.2, z1: -2.45, crown: [-5.1, 1.16], wide: [-5.45, 0.465], end: [-4.0, 1.04, 0.375], lean: 21, bend: 0.8, blunt: 0.75, tail: 0.32 });
const HEAD = [0, 0.815, HEAD_Z];

const BRAKE = { x: 0.4, z0: 2.7, z1: 4.35 }, PIPE = { start: 7.5, r0: 0.655, r1: 0.46, petals: 14, end: 6.75 };
// Two bays one behind the other in the flat belly between the ducts: the short pair ahead, the long pair behind.
const BAYS = [{ x0: -0.55, x1: 0.55, z0: -2.7, z1: 0.45, deep: 0.62, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.55, x1: 0.55, z0: 0.6, z1: 5.0, deep: 0.8, every: 0.8, pipes: 3, nz: 6 }];
const inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.65, z - 0.4] }));

export const PARTS = { LE, TE, wingY, wingAt, BODY, AFT, MOUTH, LIP, RAKE, TRUNK_TO, ROOT_X, TIP_X };          // (for tools/bx27test.node.mjs)

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, Kc = far ? 2 : 12, skin = [], dark = [], lights = [], noz = [], bores = [], discs = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, FAR_RINGS, 9), ...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.6, cols: 9 }));
  else {
    // (in three lengths, a breath between them)
    const cols = 37, cuts = [0, 12, 24, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), cols)); yield; }
    skin.push(...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.61 }));
  }
  const keep = (name, part, drive) => { skin.push(...part.fixed); if (part.moving) { F.mover(out, name, part.moving, part.hinge.origin, part.hinge.axis, drive); dark.push(...part.dark); } };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the intake, its trunk and the plate that keeps the slow air off the body out of it
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvTop, n: far ? 8 : 36, rows: far ? 1 : 6, far });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const sp = K.splitter({ sign: s, body: FORE, centre: [MOUTH.x, MOUTH.y], half: [MOUTH.w, MOUTH.h], rakeFrom: [MOUTH.x, MOUTH.y], rake: RAKE, lip: LIP, gap: 0.06, ahead: 0.24, back: 0.5, deep: 1.1, uv: uvBottom }); skin.push(...sp.skin); dark.push(...sp.dark); }
    yield;

    // the wing, its elevon and its aileron (a positive angle puts the trailing edge DOWN on both sides). It is one piece: the inner
    // half ends where the elevon does, in the middle of the notch between the two
    const cutAt = c => ({ a: c.a, b: c.b, frac: st => 1 - c.chord(st.s) / K.chordOf(st) }), mid = 3.99;
    const inner = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [ROOT_X, 2.6, mid] : [...SPANS.filter(x => x < mid), mid], cut: cutAt(ELEVON), uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], wicks: 3, spans: far ? [mid, 5.4, 6.4, TIP_X] : [mid, ...SPANS.filter(x => x > mid)], cut: cutAt(AILERON), uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('elevon' + side, inner, { pitch: -21 * DEG, roll: -s * 9 * DEG, flap: 14 * DEG, max: 27 * DEG });
    keep('aileron' + side, outer, { roll: -20 * DEG * s, pitch: -8 * DEG, flap: 7 * DEG, max: 25 * DEG });
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.meshed(wingAt(s), SPANS), normal: [0, 1, 0], from: ROOT_X, r: 0.24, out: 0.3, to: ELEVON.a - 0.02, fine: 0.5, lead: 0.08, trail: 0.1, K: Kc, uvUp: top, uvDown: bottom }));
    yield;

    // the foreplane: its front edge comes UP to raise the nose (a positive turn); with the wheels down it hangs a little
    const fp = [s * CAN_X, FP.y, FP.pivot], fore = F.allMoving({ at: foreAt(s), spans: far ? [0, FP.w] : [0, 0.3, 1.0, ...tipSpans(FP.w, 0.34, false)], pivot: fp, far, wicks: 1 });
    F.mover(out, 'foreplane' + side, fore, fp, [1, 0, 0], { pitch: 17 * DEG, ...(plain ? null : { gear: -5 * DEG }), brake: -10 * DEG, max: 22 * DEG });
    // the fairing on the trunk's flank that it turns in
    if (!far) skin.push(K.pod({ x: s * (CAN_X - 0.06), y: FP.y, rx: 0.072, ry: 0.1, n: 7, stations: [[-4.5, 0.2], [-4.34, 0.72], [-3.95, 1], [-3.2, 1.04], [-2.75, 1], [-2.42, 0.72], [-2.22, 0.1]], uvTop, uvBottom }));

    // the fin and its rudder (a positive angle swings the rudder's trailing edge to the RIGHT)
    yield;
    const fin = K.flyingSurface({ at: finAt(s), far, K: far ? 2 : 11, normal: finNormal(s), rootWall: true, wicks: 2, spans: far ? [-0.3, FIN.h] : [-0.3, 0, 0.42, 1.4, ...tipSpans(FIN.h, 0.32, false)], cut: { ...RUDDER, frac: st => 1 - lerp(0.98, 0.6, st.s / FIN.h) / K.chordOf(st) }, uvUp: finUV(s, true), uvDown: finUV(s, false) });
    keep('rudder' + side, fin, { yaw: 22 * DEG, max: 26 * DEG });
    if (!far) skin.push(...K.fillet({ body: BODY, at: finAt(s), normal: finNormal(s), from: -0.3, r: 0.16, out: 0.2, to: RUDDER.a - 0.03, K: 11, M: 3, uvUp: top, uvDown: top }));

    yield;
    const pipe = { x: s * ENGINE_X, y: ENGINE_Y, start: PIPE.start, exit: EXIT, r0: PIPE.r0, r1: PIPE.r1, petals: PIPE.petals }, kit = K.nozzle({ ...pipe, pipeEnd: PIPE.end, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 24, far }), nz = far ? kit : petalled(kit, { ...pipe, kind: 'double', count: 12 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    if (!far) {
      lights.push(F.bodyStrip(BODY, s, -6.95, -6.5, 0.86, 0.925, 0.018), F.finStrip(finAt(s), 2.2, 2.3));
      // over each jack that moves a surface, a slim fairing under the wing
      skin.push(...K.tracks({ sign: s, at: wingAt(s), xs: plain ? [3.1] : [2.3, 3.35], hinge: st => 1 - ELEVON.chord(st.s) / K.chordOf(st), long: 1.05, rx: 0.06, ry: 0.085, uv: uvBottom }));
      if (!plain) {
        skin.push(...K.tracks({ sign: s, at: wingAt(s), xs: [4.85], hinge: st => 1 - AILERON.chord(st.s) / K.chordOf(st), long: 0.8, rx: 0.045, ry: 0.06, uv: uvBottom }));
        // what the splitter has drunk leaves through slats on the trunk's roof; the engine bay breathes through a chevron on each shoulder
        dark.push(...vents({ x0: s * 0.98, x1: s * 1.3, z: -2.55, n: 4, gap: 0.1, deep: 0.04, rake: 0.08, skinY: topY }), ...vents({ x0: s * 0.62, x1: s * 1.0, z: 6.1, n: 5, gap: 0.13, deep: 0.05, rake: s * 0.16, skinY: topY }));
        // a scoop at the foot of each fin cools what the engine drives; the engine's doors underneath stand a finger proud
        const sc = scoop({ x: s * 0.42, z: 5.15, long: 0.66, wide: 0.105, high: 0.05, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
        for (const [z0, z1] of [[5.25, 6.35], [6.42, 7.5]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -78, a1: -42, proud: 0.013, bevel: 0.024, across: 2, along: 2, uv: uvBottom }));
        // the listening aerial on the fin's rear corner
        const q = finAt(s)(FIN.h - 0.42); skin.push(K.pod({ x: q.te[0], y: q.te[1], rx: 0.036, ry: 0.048, n: 7, stations: [[q.te[2] - 0.7, 0.05], [q.te[2] - 0.45, 0.75], [q.te[2] - 0.1, 1], [q.te[2] + 0.1, 0.85], [q.te[2] + 0.17, 0.3]], uvTop, uvBottom: uvTop }));
        // eyes that watch for missiles: a flat dark pane on each cheek of the nose
        dark.push(paneOn(FORE, s, -7.5, -7.26, -36 * DEG, -12 * DEG));
      }
    }
  }
  yield;

  if (!far) {
    // the back carried on between the pipes to a flat edge
    skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: EXIT, z0: TAIL_Z, z1: 8.86, wide: 0.36, uvTop, uvBottom }));
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 6 });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 52 * DEG, max: 56 * DEG });
    if (!plain) {
      dark.push(b.well);
      // the nose's own round tip; the gun's trough on the right, over the wing's shoulder line; aerials
      skin.push(K.pod({ x: 0, y: -0.335, rx: 0.036, ry: 0.034, n: 7, stations: [[-9.345, 0.05], [-9.33, 0.5], [-9.29, 0.92], [-9.2, 1]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] }));
    }
    dark.push(...K.probes(BODY, [-8.45, -8.2]), ...K.muzzle({ x: 0.6, y: topY(-6.25, 0.6) - 0.012, z: -6.25, r: 0.034, skinY: topY, trough: 0.6 }), aerial('puck', 0.9, topY), K.blade(0, bottomY(-4.5, 0), -4.5, -1), K.blade(0, bottomY(5.6, 0), 5.6, -1));
  }

  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.009, slant: 0.34, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });

  if (!far && !plain) out.bays = BAYS;
  const tip = [TIP_X, wingY(TIP_X), TE(TIP_X) - 0.05];
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, EYE_Z), head: new THREE.Vector3(...HEAD),
    flames: [[ENGINE_X, ENGINE_Y, EXIT - 0.12], [-ENGINE_X, ENGINE_Y, EXIT - 0.12]], flameWide: PIPE.r0 / 0.66,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: [6.66, wingY(6.66) + 0.02, LE(6.66) + 0.1], left: [-6.66, wingY(6.66) + 0.02, LE(6.66) + 0.1], tail: [0, 0, 8.88], beacon: [0, topY(1.4, 0) + 0.05, 1.4] },
    gun: [0.6, topY(-6.25, 0.6) + 0.01, -6.42], rails: [...inBay([0.34, -0.4, -1.15]), ...inBay([0.28, -0.23, 2.75])],
  };
  const RX = 1.6, WING = [[RX, LE(RX)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.9, TE(3.9)], [RX, TE(RX)]], edge = [2.0, 2.6, 3.4, 4.4, 5.4, 6.15, 6.55].map(x => [x, LE(x)]);
  const strip = d => { const xs = [1.72, 2.0, 2.3, 2.6, 3.0, 3.4, 3.9, 4.4, 4.9, 5.4, 5.8, 6.15, 6.4, 6.55, 6.68]; return [...xs.map(x => [x, LE(x) + d * Math.min(1, (6.8 - x) / 0.8)]), ...xs.toReversed().map(x => [x, LE(x) - 0.03])]; };          // a band along the leading edge, from its rear line round to the front
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[ROOT_X, LE(ROOT_X)], WING[0], ...edge, WING[1], WING[2], [6.1, TE(6.1)], [5.0, TE(5.0)], [4.12, TE(4.12)], [3.8, TE(3.8)], [ROOT_X, TE(ROOT_X)]],
    STAB: [[CAN_X, FP.le0], [CAN_X + FP.w, FP.le1], [CAN_X + FP.w, FP.te1], [CAN_X, FP.te0]], stabHinge: [[CAN_X, FP.pivot], [CAN_X + 0.06, FP.pivot]],          // (it turns whole: no hinge line runs across it)
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0]], tailFull: [[FIN.le0, -0.3], [FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0], [FIN.te0, -0.3]],
    finMark: { x: 6.2, y: 1.2, sx: 5.85, sy: 0.5, rx: 6.85, ry: 1.95 }, soot: [[ENGINE_X, 8.0], [-ENGINE_X, 8.0]], mark: { x: 4.3, z: 3.5, tx: 4.3, tz: 3.6 },
    well: CAN.well(EYE_Z - 0.85, EYE_Z + 1.35, 0.045, 9),
    more: [
      { pts: [[ELEVON.a, TE(ELEVON.a) - ELEVON.chord(ELEVON.a)], [ELEVON.b, TE(ELEVON.b) - ELEVON.chord(ELEVON.b)]], mirror: true },
      { pts: [[AILERON.a, TE(AILERON.a) - AILERON.chord(AILERON.a)], [AILERON.b, TE(AILERON.b) - AILERON.chord(AILERON.b)]], mirror: true },
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: strip(0.34).slice(0, 15), mirror: true },                                                                  // the wing's nose, a long piece that follows the S and can be taken off
      { pts: [[1.95, 0.55], [3.2, 2.35], [3.2, 4.2], [1.95, 4.2]], closed: true, mirror: true },                         // the tank in the wing, its cover bolted down
      { pts: [[3.6, 2.5], [4.7, 3.5], [4.7, 4.4], [3.6, 4.4]], closed: true, mirror: true },
      { pts: [[0.62, 4.9], [1.2, 4.9], [1.2, 7.35], [0.55, 7.35]], closed: true, mirror: true },                          // the engine's upper doors along the shoulder
      { pts: [[0.92, -2.9], [1.36, -2.9], [1.36, -1.9], [0.92, -1.9]], closed: true, mirror: true },                      // the panel over the duct
      { pts: [[0.7, -0.9], [1.2, -0.9], [1.2, 0.5], [0.7, 0.5]], closed: true, mirror: true },
      { pts: [[0.12, -7.95], [0.36, -7.95], [0.5, -7.2], [0.3, -7.2]], closed: true, mirror: true },                      // the electronics bay's doors ahead of the windscreen
      { pts: [[-1.4, -1.45], [1.4, -1.45]] }, { pts: [[-1.4, 2.1], [1.4, 2.1]] }, { pts: [[-1.45, 4.75], [1.45, 4.75]] },    // where the body's lengths are joined
    ],
    // the nose cone's joint, other materials, and where vents leave their stains
    finish: 'smooth', radome: -7.98,
    zones: [
      { kind: 'titanium', on: 'both', pts: [[-1.55, TAIL_Z - 0.5], [1.55, TAIL_Z - 0.5], [1.55, TAIL_Z + 1.2], [-1.55, TAIL_Z + 1.2]], from: [0, TAIL_Z + 2.6], mirror: false },
      { kind: 'radome', on: 'both', pts: strip(0.34) },          // the wing's nose, a shade darker all along the S
      { kind: 'radome', on: 'both', pts: [[CAN_X + 0.1, FP.le0 + 0.09], [CAN_X + FP.w - 0.34, FP.le1 - 0.31], [CAN_X + FP.w, FP.le1 + 0.5], [CAN_X + FP.w - 0.4, FP.le1 - 0.02], [CAN_X + 0.1, FP.le0 + 0.42]] },
      { kind: 'radome', on: 'fin', pts: [[6.95, FIN.h - 0.34], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [8.95, FIN.h - 0.34]] },
      { kind: 'walk', on: 'top', pts: [[1.72, 1.0], [2.05, 1.5], [2.05, 4.9], [1.72, 4.9]] },
      { kind: 'steel', on: 'top', pts: [[0.5, -7.0], [0.7, -7.0], [0.72, -6.1], [0.5, -6.1]], mirror: false },          // (round the gun's muzzle)
      { kind: 'soot', on: 'top', pts: [[0.48, -6.6], [0.74, -6.6], [0.8, -5.0], [0.44, -5.0]], from: [0.6, -6.5], mirror: false },
    ],
    vents: [[1.14, -2.2, 'top', 0.3], [-1.14, -2.2, 'top', 0.3], [0.81, 6.7, 'top', 0.36], [-0.81, 6.7, 'top', 0.36], [0.42, 5.75, 'top', 0.15], [-0.42, 5.75, 'top', 0.15], [0.9, 6.38, 'bottom', 0.06], [-0.9, 6.38, 'bottom', 0.06], [0, 3.0, 'bottom', 0.05]],
  };
  return out;
}
// A dark pane let into the body's flank: from z0 to z1 and between two angles round the section, its front edge raked.
function paneOn(body, sign, z0, z1, a0, a1) {
  return K.surface([0, 0.5, 1].map(v => [0, 0.5, 1].map(u => { const z = lerp(z0, z1, v) + 0.08 * u * (1 - v), a = lerp(a0, a1, u), x = body.sec(z).w * Math.cos(a), y = Math.sin(a) >= 0 ? body.topY(z, x) : body.bottomY(z, x), n = K.bodyNormal(body, z, a); return [sign * (x + n[0] * 0.005), y + n[1] * 0.005, z]; })), K.DARK_UV, [sign, 0, 0]);
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
