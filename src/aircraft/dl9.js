// The DL-9 Quickthorn: the light delta: small, one engine, quick off the mark.
// An invented design, and meant to look like no aircraft that ever flew (and nothing like the enemy's fighter, which
// is a delta with foreplanes, one fin and a belly intake). This one has no foreplanes and no tailplane: a cranked
// delta wing, sharply swept inboard and less so outboard, with a fin standing on each wingtip; and its one engine
// breathes through a scoop on its BACK, behind the canopy. Inboard elevons pitch it, outboard elevons pitch and
// roll it, a rudder on each tip fin yaws it, and an air brake opens under the belly. The jet pipe's petals are
// movers too: they open as the afterburner lights.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { backFloor } from './boxmouth.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { aerial, plate, vents } from './vents.js';
import { boss, bullet, dispenser, housing } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body: slim, a little deeper than wide, with a raised spine behind the scoop that carries its duct aft
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-8.4, 0.02, -0.10, -0.14, -0.12, 2.0, 0.75],
  [-7.8, 0.23, 0.05, -0.25, -0.12, 1.9, 0.98],          // (round 13: a sharp edge along the nose, running into the wing's root)
  [-6.8, 0.46, 0.24, -0.40, -0.12, 1.8, 1.08],
  [-5.6, 0.64, 0.40, -0.51, -0.13, 1.8, 1.12],
  [-4.2, 0.78, 0.50, -0.58, -0.14, 1.9, 1.12],
  [-2.8, 0.88, 0.56, -0.64, -0.14, 2.1, 1.05],
  [-1.2, 0.92, 0.60, -0.68, -0.12, 2.4, 0.92],
  [0.8, 0.92, 0.62, -0.68, -0.07, 2.5, 0.82],
  [2.8, 0.88, 0.62, -0.66, -0.02, 2.4, 0.78],
  [4.6, 0.80, 0.58, -0.60, -0.01, 2.3, 0.76],
  [6.0, 0.70, 0.56, -0.56, 0.00, 2.1, 0.75],
  [7.0, 0.60, 0.54, -0.54, 0.00, 2.0, 0.75],
];
const NOSE_Z = -8.4, TAIL_Z = 7.0, ENGINE_Y = 0, EXIT = 7.85, MOUTH_Z = -2.35;
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.3 * ramp(-2.0, 0.6, z) * (1 - ramp(3.6, 6.9, z)) * gauss(x / 0.52) * (1 - Math.pow(xh, 5)));
const { topY, bottomY } = BODY;

// ---- the wing, seen from above: the leading edge runs back steeply to a crank, then less steeply to a cropped tip
const WING_Y = -0.18, ROOT_X = 0.6, CRANK_X = 2.1, SPLIT_X = 2.75, TIP_X = 4.75;
const LE = x => (x <= CRANK_X ? -3.2 + (x - ROOT_X) * 2.3 : 0.25 + (x - CRANK_X) * 1.32);
const TE = x => 5.9 - (x - ROOT_X) * 0.1;
const wingAt = sign => x => {
  const st = { le: [sign * x, WING_Y, LE(x)], te: [sign * x, WING_Y, TE(x)], s: x };
  st.t = Math.max(0.055, K.chordOf(st) * lerp(0.042, 0.034, clamp((x - ROOT_X) / (TIP_X - ROOT_X), 0, 1)));
  return st;
};
const wingLow = (z, x) => { const st = wingAt(1)(Math.abs(x)); return WING_Y - K.halfThick(st, clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1)); };
const INBOARD = { a: 1.2, b: SPLIT_X - 0.08 }, ELEVON = { a: SPLIT_X + 0.08, b: TIP_X - 0.3 };
// a fin on each wingtip, leaning out a little, with a short stub below the wing
const FIN_H = 1.85, CANT = 12 * DEG, FIN = { le0: 3.7, te0: 5.85, le1: 5.3, te1: 6.25 };
const RUDDER = { a: 0.2, b: FIN_H - 0.24 };
const finNormal = sign => [sign * Math.cos(CANT), -Math.sin(CANT), 0];             // the face that looks outward
const finAt = sign => tipped(sv => {
  const f = sv / FIN_H, x = sign * (TIP_X + sv * Math.sin(CANT)), y = WING_Y + sv * Math.cos(CANT);
  const st = { le: [x, y, sv >= 0 ? lerp(FIN.le0, FIN.le1, f) : FIN.le0 - sv * 1.5], te: [x, y, sv >= 0 ? lerp(FIN.te0, FIN.te1, f) : FIN.te0 + sv * 0.4], s: sv };
  st.t = Math.max(0.035, K.chordOf(st) * 0.05);
  return st;
}, FIN_H, { run: 0.23, lead: 0.42 });

// ---- the cockpit
const CAN = K.hood({ topY, z0: -6.95, z1: -2.55, crown: [-4.8, 0.97], wide: [-5.15, 0.41], end: [-3.95, 0.87, 0.34], lean: 24, bend: 0.8, blunt: 0.7, tail: 0.3 });
const BOW_Z = -5.7, HEAD_Z = -4.95, EYE_Z = HEAD_Z - 0.33;
const HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z];

const PIPE = { start: 6.75, r0: 0.55, r1: 0.4, petals: 12 };

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 50, cols: far ? 9 : 27, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.5 } });
  yield;
  const dark = [], lights = [], hinges = {}, drives = {}, materials = {}, out = {};
  const Kc = far ? 2 : 12;
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels: an elevon on each (hinge axes are turned so a positive angle puts the trailing edge
    // DOWN on both sides)
    const inner = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.4, CRANK_X, SPLIT_X] : [0.4, 0.8, 1.45, CRANK_X, SPLIT_X], cut: { ...INBOARD, frac: st => 1 - 0.85 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], wicks: 3, spans: far ? [SPLIT_X, TIP_X] : [SPLIT_X, 3.4, 4.1, TIP_X - 0.12, TIP_X], cut: { ...ELEVON, frac: st => 1 - 0.62 / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('inboard' + side, inner, { pitch: -24 * DEG, max: 26 * DEG });
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: wingAt(s), normal: [0, 1, 0], from: 0.4, r: 0.2, out: 0.36, to: INBOARD.a - 0.02, fine: 0.45, lead: 0.07, trail: 0.1, K: Kc, uvUp: top, uvDown: bottom }));      // the soft join where the wing grows out of the body
    keep('elevon' + side, outer, { pitch: -14 * DEG, roll: -20 * DEG * s, max: 28 * DEG });

    // the tip fin and its rudder. The hinge runs up the fin: a positive angle swings the trailing edge to the RIGHT
    const fin = K.flyingSurface({
      at: finAt(s), far, K: far ? 2 : 10, normal: finNormal(s), rootWall: true, wicks: 2, spans: far ? [-0.42, 0, FIN_H] : [-0.42, 0, 0.6, 1.25, ...tipSpans(FIN_H, 0.23)],
      cut: { ...RUDDER, frac: st => 1 - lerp(0.52, 0.34, st.s / FIN_H) / K.chordOf(st) },
      uvUp: (x, y, z) => uvTail(z, Math.max(0, (y - WING_Y) / Math.cos(CANT)), s > 0, false), uvDown: (x, y, z) => uvTail(z, Math.max(0, (y - WING_Y) / Math.cos(CANT)), s < 0, true),
    });
    keep('rudder' + side, fin, { yaw: 22 * DEG, max: 26 * DEG });
    // (round 16: beside the new ten its wing and fins were bare) the jacks of the rudder and the elevons under blisters ahead of their hinges, and a listener's bullet at each wing's corner
    if (!far && !K.GRADE.plain) {
      const fv = (x, y, z) => uvTail(z, Math.max(0, (y - WING_Y) / Math.cos(CANT)), s > 0, false), ahead = (st, back) => 1 - lerp(0.52, 0.34, st.s / FIN_H) / K.chordOf(st) - back / K.chordOf(st);
      for (const sv of [0.5, 1.12]) { const st = finAt(s)(sv); skin.push(boss({ at: finAt(s), s: sv, c0: ahead(st, 0.42), c1: ahead(st, 0.015), normal: finNormal(s), wide: 0.05, high: 0.036, uv: fv })); }
      for (const [x, back] of [[1.72, 0.87], [3.62, 0.64]]) { const st = wingAt(s)(x), L = K.chordOf(st); skin.push(boss({ at: wingAt(s), s: x, c0: 1 - (back + 0.62) / L, c1: 1 - back / L, normal: [0, 1, 0], wide: 0.075, high: 0.05, uv: top })); }
      const b = bullet({ x: s * TIP_X, y: WING_Y, z0: 5.0, z1: 6.32, r: 0.075 }); skin.push(b.skin); dark.push(b.dark);
      dark.push(dispenser({ x: s > 0 ? 0.36 : -0.54, z: 3.75 }));
    }

    if (!far) {
      skin.push(...K.tipJoin({ sign: s, fin: finAt(s), finNormal: finNormal(s), wing: wingAt(s), x: TIP_X, out: 0.22, up: 0.17, uvUp: top, uvDown: bottom }));      // the hollow join in the corner between wing and fin
      // two pylons under each wing with their rails, and a fairing over each elevon's jack
      skin.push(...K.pylon({ x: s * 3.4, y: WING_Y, z0: 2.9, z1: 4.25, drop: 0.3, uv: uvBottom }));
      skin.push(...K.pylon({ x: s * 1.95, y: WING_Y - 0.04, z0: 1.5, z1: 3.0, drop: 0.3, uv: uvBottom }));
      for (const [x, back] of [[1.6, 0.87], [3.75, 0.64]]) skin.push(K.fairing({ x: s * x, z0: TE(x) - back - 1.1, z1: TE(x) - back, rx: 0.06, ry: 0.075, skinY: wingLow, up: -1, uv: uvBottom, n: 6, rows: 6 }));
      // light strips: one along the nose, one high on the outside of each fin
      const edge = k => [-7.0, -6.6, -6.2].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.bodyStrip(edge, 0.7, 0.93));
      const fn = finNormal(s);
      const row = sv => [0.25, 0.5].map(cf => { const st = finAt(s)(sv), p = K.mix3(st.le, st.te, cf), h = K.halfThick(st, cf); return [p[0] + fn[0] * h, p[1] + fn[1] * h, p[2]]; });
      lights.push(K.strip(row(FIN_H - 0.2), row(FIN_H - 0.12), fn));
    }
  }

  // the scoop on the back: a wide low mouth standing out of the spine behind the canopy, its lower half buried
  const yC = topY(MOUTH_Z, 0) - 0.04;
  yield;
  const it = K.intake({
    join: far ? null : { body: BODY, inner: -90, r: 0.14 }, sign: 1, centre: [0, yC], half: [0.54, 0.42], square: 0.55, lean: 0, rakeFrom: [0, yC + 0.04], rake: [0, -0.7], uv: uvTop, n: far ? 8 : 24, probe: far ? 0 : 5,
    outer: far ? [[MOUTH_Z + 0.1, 1.0, 1], [0.9, 0.45, 0]] : [[2.6, 0.35, 0], [1.2, 0.74, 0], [-0.4, 0.96, 0.15], [-1.6, 1.01, 0.7], [-2.2, 1.0, 1], [-2.3, 0.985, 1], [-2.33, 0.95, 1], [-2.29, 0.9, 1], [-2.1, 0.88, 0.9]],
    duct: far ? [[MOUTH_Z + 0.12, 0.95, 1], [MOUTH_Z + 0.18, 0.03, 1]] : [[-2.1, 0.88, 0.9], [-1.7, 0.84, 0.5], [-1.3, 0.74, 0.2], [-1.0, 0.6, 0], [-0.9, 0.03, 0]],
  });
  skin.push(it.skin); dark.push(it.inside);
  if (!far) dark.push(backFloor({ body: BODY, box: { centre: [0, yC], half: [0.54, 0.42], rakeFrom: [0, yC + 0.04], rake: [0, -0.7] }, lip: -2.33, roof: yC + 0.42 * 0.86, wide: 0.9 }));      // (its floor is the back itself, going on down into the dark)

  // the jet pipe. Its petals, outer and inner, are drawn open and shut with the thrust by the pipe's own material
  // (withPetals in src/jet.js), as on every aircraft: twelve plates on hinges of their own cost twelve draw calls.
  yield;
  const nk = K.nozzle({ x: 0, y: ENGINE_Y, start: PIPE.start, exit: EXIT, r0: PIPE.r0, r1: PIPE.r1, pipeEnd: 5.9, petals: PIPE.petals, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, ENGINE_Y), n: far ? 8 : 24, far }), nz = far ? nk : petalled(nk, { ...PIPE, x: 0, y: ENGINE_Y, exit: EXIT, kind: 'broad' });      // (nine broad plates with pressed ribs: pipes.js)
  dark.push(...nz.dark);
  const shell = nz.shell;

  if (!far) {
    // the air brake: a plate under the belly, opening downward about its front edge
    const brake = K.airbrake({ x0: -0.32, x1: 0.32, z0: 0.6, z1: 1.9, skinY: bottomY, up: -1, uv: uvBottom });
    out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 55 * DEG, max: 60 * DEG, down: 27 * DEG };      // (`down`: with the wheels down it stops short of the runway)
    if (!K.GRADE.plain) dark.push(brake.well);
    // the braking parachute's box on the end of the spine, over the pipe
    if (!K.GRADE.plain) skin.push(...housing({ z0: 4.6, z1: 7.3, wide: 0.15, high: 0.16, skinY: topY, floor: 0.535, uv: uvTop }));
    // a gun fairing low on the right of the nose, and a small keel fin under the tail
    skin.push(K.fairing({ x: 0.2, z0: -6.5, z1: -4.8, rx: 0.1, ry: 0.06, skinY: bottomY, up: -1, uv: uvBottom }));
    const keel = sv => ({ le: [0, bottomY(5.6, 0) + 0.08 - sv, 4.7 + sv * 1.5], te: [0, bottomY(5.6, 0) + 0.08 - sv, 6.6 - sv * 0.7], t: 0.06, s: sv });
    skin.push(...K.flyingSurface({ at: keel, spans: [-0.1, 0.2, 0.38], normal: [1, 0, 0], K: 6, uvUp: bottom, uvDown: bottom }).fixed);
  }

  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.032, slant: 0.2, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  if (!far && !K.GRADE.plain) for (const s of [1, -1]) for (const [z0, z1] of [[3.4, 4.7], [4.75, 6.3]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -76, a1: -30, proud: 0.014, bevel: 0.025, across: 3, along: 2, uv: uvBottom }));          // the engine's doors
  if (!far) dark.push(...K.probes(BODY, [-7.4, -7.05]), ...K.muzzle({ x: 0.2, y: bottomY(-6.3, 0.2) - 0.03, z: -6.4, r: 0.03, skinY: bottomY, up: -1 }),
    ...[1, -1].flatMap(s => vents({ x0: s * 0.1, x1: s * 0.46, z: 4.9, n: 3, gap: 0.21, deep: 0.06, rake: 0.3, skinY: topY })),
    aerial('shark', 2.6, topY), K.blade(0, bottomY(-4.4, 0), -4.4, -1));

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(shell), bores: nz.bore, discs: [nz.disc],
    hinges, drives, materials,
  });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });        // far off: none of the small things

  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, EYE_Z), head: new THREE.Vector3(...HEAD),
    flames: [[0, ENGINE_Y, EXIT - 0.1]], flameWide: PIPE.r0 / 0.66,
    wingtipR: [TIP_X + 0.04, WING_Y, TE(TIP_X) - 0.2], wingtipL: [-TIP_X - 0.04, WING_Y, TE(TIP_X) - 0.2],
    lights: { right: [TIP_X + 0.06, WING_Y, LE(TIP_X) + 0.2], left: [-TIP_X - 0.06, WING_Y, LE(TIP_X) + 0.2], tail: [0, 0.6, TAIL_Z - 0.1], beacon: [0, topY(1.6, 0) + 0.05, 1.6] },
    gun: [0.2, bottomY(-6.4, 0.2) - 0.03, -6.45],
    rails: [[3.4, WING_Y - 0.36, 2.45], [-3.4, WING_Y - 0.36, 2.45], [1.95, WING_Y - 0.4, 1.05], [-1.95, WING_Y - 0.4, 1.05]],
  };
  const WING = [[CRANK_X, LE(CRANK_X)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [SPLIT_X, TE(SPLIT_X)], [0.95, TE(0.95)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.4, LE(0.4)], ...WING, [0.4, TE(0.4)]],
    STAB: null,                                           // no tailplane and no foreplane
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 + 0.5, -0.35], [FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0], [FIN.te0 - 0.15, -0.35]],
    finMark: { x: 4.75, y: 0.72, sx: 4.7, sy: 0.3, rx: 5.2, ry: 1.3 },
    soot: [[0, TAIL_Z + 0.2]], mark: { x: 3.45, z: 3.7, tx: 3.45, tz: 3.8 },
    well: CAN.well(EYE_Z - 0.88, EYE_Z + 0.73, 0.045, 8),
    more: [
      { pts: [[0.95, LE(0.95) + 0.3], [CRANK_X - 0.1, LE(CRANK_X) + 0.1]], mirror: true },                             // the inner leading edge, back to the crank
      { pts: [[CRANK_X, LE(CRANK_X)], [CRANK_X + 0.25, TE(CRANK_X) - 0.9]], mirror: true },                            // the joint where the outer wing bolts on
      { pts: [[1.0, TE(1.0) - 0.85], [SPLIT_X - 0.08, TE(SPLIT_X) - 0.85]], mirror: true },                            // the inboard elevon's hinge
      { pts: [[SPLIT_X + 0.08, TE(SPLIT_X) - 0.62], [TIP_X - 0.3, TE(TIP_X) - 0.62]], mirror: true },                  // the outboard elevon's hinge
      { pts: [[SPLIT_X, TE(SPLIT_X) - 0.9], [SPLIT_X, TE(SPLIT_X)]], mirror: true },                                   // the gap between the two
      { pts: [[-0.5, -2.2], [0.5, -2.2], [0.46, 0.4], [-0.46, 0.4]], closed: true },                                   // the scoop's cowl on the back
      { pts: [[-0.32, 0.6], [0.32, 0.6], [0.32, 1.9], [-0.32, 1.9]], closed: true },                                   // the air brake (underneath)
      { pts: [[0.3, 3.6], [0.7, 3.6], [0.62, 5.6], [0.3, 5.6]], closed: true, mirror: true },                          // engine doors
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
