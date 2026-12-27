// The TB-12 Wishbone: a twin-boom light fighter: small, the quickest to roll.
// An invented design, and meant to look like no aircraft that ever flew: a short pod holds the cockpit and one
// engine, fed by a scoop on each shoulder; two slim booms run back from the wing, and the tail is the wishbone it
// is named for: two surfaces that lean in from the boom ends and meet high over the jet, each carrying one moving
// surface that works as elevator and rudder at once. Ailerons outboard of the booms, flaps inboard, an air brake
// under the belly. The jet pipe's petals open as the afterburner lights.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import { boxRamp } from './boxmouth.js';
import { wallUV } from './duct-look.js';
import * as K from '../airframe-kit.js';
import { aerial, scoop, vents } from './vents.js';
import { petalled } from './pipes.js';
import { boss, conduit, dispenser } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the pod
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-5.8, 0.02, -0.06, -0.10, -0.08, 2.0, 0.75],
  [-5.3, 0.18, 0.06, -0.20, -0.07, 2.0, 0.75],
  [-4.5, 0.36, 0.23, -0.36, -0.05, 2.0, 0.80],
  [-3.5, 0.51, 0.38, -0.50, -0.04, 2.1, 0.85],
  [-2.4, 0.62, 0.48, -0.62, -0.03, 2.3, 0.85],
  [-1.2, 0.74, 0.56, -0.70, -0.02, 2.6, 0.80],
  [0.0, 0.80, 0.60, -0.72, 0.00, 2.8, 0.75],
  [1.0, 0.76, 0.58, -0.68, 0.00, 2.6, 0.75],
  [2.1, 0.62, 0.52, -0.56, 0.00, 2.2, 0.75],
];
const NOSE_Z = -5.8, TAIL_Z = 2.1, ENGINE_Y = -0.02, EXIT = 2.95;
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.16 * ramp(-2.2, -1.0, z) * (1 - ramp(0.2, 1.8, z)) * gauss(x / 0.42) * (1 - Math.pow(xh, 5)));   // the spine behind the canopy
const { topY, bottomY } = BODY;

// ---- wing, booms and tail
const WING_Y = -0.12, TIP_X = 4.8, BOOM_X = 2.0, BOOM_Y = -0.1;
const LE = x => -1.5 + (x - 0.7) * 0.3, TE = x => 1.25 - (x - 0.7) * 0.1;
const wingAt = sign => x => {
  const st = { le: [sign * x, WING_Y + (x - 0.7) * 0.035, LE(x)], te: [sign * x, WING_Y + (x - 0.7) * 0.035, TE(x)], s: x };
  st.t = K.chordOf(st) * lerp(0.085, 0.06, clamp((x - 0.7) / (TIP_X - 0.7), 0, 1));       // a thick straight wing: it is not a fast aircraft
  return st;
};
const AILERON = { a: 3.0, b: 4.6 }, FLAP = { a: 0.98, b: 1.72 };
const BOOM = s => ({ x: s * BOOM_X, y: BOOM_Y, rx: 0.23, ry: 0.26, stations: [[-2.9, 0.04], [-2.55, 0.34], [-1.8, 0.74], [-0.8, 1], [1.2, 1], [3.6, 0.82], [5.5, 0.62], [5.95, 0.3], [6.05, 0.04]] });
// the tail: from each boom end (x 2.0) a surface leans in to meet the other on the middle line, APEX_Y up
const FIN_Y = 0.02, APEX_Y = 1.78, LEAN = Math.atan2(BOOM_X, APEX_Y - FIN_Y), FIN_L = Math.hypot(BOOM_X, APEX_Y - FIN_Y);
const RUDDERVATOR = { a: 0.35, b: FIN_L - 0.32 };
const finNormal = sign => [sign * Math.cos(LEAN), Math.sin(LEAN), 0];               // the face that looks up and outward
const finAt = sign => s => {
  const f = clamp(s / FIN_L, 0, 1), x = sign * (BOOM_X - s * Math.sin(LEAN)), y = FIN_Y + s * Math.cos(LEAN);
  const st = { le: [x, y, lerp(3.7, 4.6, f)], te: [x, y, lerp(5.78, 5.62, f)], s };
  st.t = Math.max(0.04, K.chordOf(st) * 0.055);
  return st;
};

// ---- the cockpit
const CAN = K.hood({ topY, z0: -4.32, z1: 0.3, crown: [-2.62, 0.935], wide: [-2.98, 0.405], end: [-1.86, 0.85, 0.345], lean: 19, bend: 0.8, blunt: 0.8, tail: 0.28 });
const BOW_Z = -3.44, HEAD_Z = -2.75;
const HEAD = [0, topY(HEAD_Z, 0) + 0.225, HEAD_Z];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 44, cols: far ? 9 : 25, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.46 } });
  yield;
  const dark = [], lights = [], hinges = {}, drives = {}, out = {};
  const Kc = far ? 2 : 12;
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels that meet inside the boom: flap inboard, aileron outboard.
    // (hinge axes are turned so a positive angle puts the trailing edge DOWN on both sides)
    const inner = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.3, BOOM_X] : [0.46, 0.8, BOOM_X], cut: { ...FLAP, frac: () => 0.72 }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], wicks: 2, spans: far ? [BOOM_X, TIP_X] : [BOOM_X, 2.6, 3.8, TIP_X - 0.1, TIP_X], cut: { ...AILERON, frac: () => 0.74 }, uvUp: top, uvDown: bottom });
    if (!far) skin.push(...K.tracks({ sign: s, at: wingAt(s), xs: [3.3, 4.3], hinge: () => 0.73, long: 0.7, rx: 0.045, ry: 0.07, uv: uvBottom }));
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('flap' + side, inner, { flap: 32 * DEG, max: 35 * DEG });
    if (!far) {
      // the soft joins: the wing out of the pod, and out of the boom on its outer side
      skin.push(...K.fillet({ body: BODY, at: wingAt(s), normal: [0, 1, 0], from: 0.3, r: 0.2, out: 0.28, to: FLAP.a - 0.02, K: Kc, uvUp: top, uvDown: bottom }));
      skin.push(...K.fillet({ body: K.podBody(BOOM(s)), at: wingAt(s), normal: [0, 1, 0], from: BOOM_X, r: 0.12, out: 0.2, K: Kc, M: 3, uvUp: top, uvDown: bottom }));
    }
    keep('aileron' + side, outer, { roll: -22 * DEG * s, max: 25 * DEG });

    // the boom, and on its end one half of the wishbone tail
    skin.push(K.pod({ ...BOOM(s), n: far ? 6 : 12, uvTop, uvBottom }));
    if (!far && !K.GRADE.plain) { const sc = scoop({ x: s * BOOM_X, z: 2.9, long: 0.75, wide: 0.1, high: 0.12, skinY: K.podBody(BOOM(s)).topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark); }          // cooling air; behind the wheel's bay, which needs the room under the skin
    const fin = K.flyingSurface({
      at: finAt(s), far, K: Kc, normal: finNormal(s), wicks: 2, spans: far ? [-0.2, FIN_L + 0.03] : [-0.2, 0, 0.9, 1.8, FIN_L - 0.2, FIN_L + 0.03],
      cut: { ...RUDDERVATOR, frac: st => 1 - lerp(0.7, 0.46, st.s / FIN_L) / K.chordOf(st) },
      uvUp: (x, y, z) => uvTail(z, (y - FIN_Y) / Math.cos(LEAN), s > 0, false), uvDown: (x, y, z) => uvTail(z, (y - FIN_Y) / Math.cos(LEAN), s < 0, true),
    });
    // Each hinge runs up its surface. A positive angle swings the trailing edge to the RIGHT on both: up and out on
    // the right-hand surface, down and in on the left. So yaw drives both the same way and pitch drives them
    // opposite ways: stick back lifts both trailing edges (the tail is pushed down), yaw right swings both right.
    yield;
    if (!far) skin.push(...K.fillet({ body: K.podBody(BOOM(s)), at: finAt(s), normal: finNormal(s), from: 0, r: 0.1, out: 0.18, to: RUDDERVATOR.a - 0.02, K: Kc, M: 3, uvUp: top, uvDown: top }));
    // (round 16) the cables' run along the boom with its lids, the jacks of the tail and the aileron under blisters, flares in the boom's flank
    if (!far && !K.GRADE.plain) {
      const run = conduit({ x: s * BOOM_X, z0: 0.55, z1: 2.75, wide: 0.075, high: 0.03, skinY: K.podBody(BOOM(s)).topY, uv: (x, y, z) => uvTop(x, z), every: 0.5 }), fv = (x, y, z) => uvTail(z, (y - FIN_Y) / Math.cos(LEAN), s > 0, false);
      skin.push(run.skin); dark.push(run.ink, dispenser({ x: s > 0 ? 0.24 : -0.42, z: 0.35 }));
      for (const sv of [0.75, 1.7]) { const st = finAt(s)(sv), c1 = 1 - lerp(0.7, 0.46, sv / FIN_L) / K.chordOf(st); skin.push(boss({ at: finAt(s), s: sv, c0: c1 - 0.36 / K.chordOf(st), c1: c1 - 0.01, normal: finNormal(s), wide: 0.045, high: 0.034, uv: fv })); }
      const st = wingAt(s)(3.65); skin.push(boss({ at: wingAt(s), s: 3.65, c0: 0.73 - 0.45 / K.chordOf(st), c1: 0.73, normal: [0, 1, 0], wide: 0.055, high: 0.03, uv: top }));
    }
    keep('ruddervator' + side, fin, { pitch: 20 * DEG * s, yaw: 15 * DEG, max: 28 * DEG });

    // a scoop on each shoulder of the pod, rounder than a box, sinking back into the body
    yield;
    // (round 22: taller, and off the body's side: it stood a hand's breadth out of it, with a loose strip across)
    const EAR = { centre: [0.87, 0.18], half: [0.25, 0.27], square: 0.34, lean: 0.03, rakeFrom: [0.62, 0.45], rake: [0.5, 0.55] };
    const it = K.intake({
      join: far ? null : { body: BODY, inner: 180, r: 0.1 }, sign: s, ...EAR, uv: uvTop, n: far ? 6 : 20, probe: far ? 0 : 5,
      outer: far ? [[-1.95, 1.0, 1], [0.6, 0.5, 0]] : [[2.0, 0.03, 0], [1.1, 0.55, 0], [-0.1, 0.93, 0], [-1.3, 1.01, 0.6], [-1.92, 1.0, 1], [-1.99, 0.985, 1], [-2.01, 0.955, 1], [-1.97, 0.91, 1], [-1.8, 0.89, 0.9]],
      duct: far ? [[-1.96, 0.95, 1], [-1.9, 0.03, 1]] : [[-1.8, 0.89, 0.9], [-1.4, 0.84, 0.5], [-0.9, 0.74, 0.2], [-0.5, 0.6, 0], [-0.4, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const wall = boxRamp({ body: BODY, sign: s, box: EAR, lip: -2.01, uv: uvTop, gap: 0.045, ahead: 0.16, back: 0.2, deep: 1.1, thick: 0.014 }); skin.push(...wall.skin); dark.push(...wall.dark); }      // the plate that keeps the mouth off the body
    // (its floor climbs over the wing's root, which runs in under it)
    if (!far) dark.push(K.surface([[-1.74, -0.052], [-1.58, 0.0], [-1.1, 0.07], [-0.5, 0.12]].map(([z, y]) => [0.66, 0.87, 1.06].map(x => [s * x, y, z + (x - 0.62) * 0.45])), wallUV(0.12, 0.8), [0, 1, 0]));

    if (!far) {
      // a short strake that carries the wing's leading edge forward along the pod
      const strake = x => ({ le: [s * x, WING_Y, lerp(-2.9, LE(1.35), clamp((x - 0.45) / 0.9, 0, 1))], te: [s * x, WING_Y, -1.0], t: 0.07, s: x });
      skin.push(...K.flyingSurface({ at: strake, spans: [0.3, 0.75, 1.1, 1.35], normal: [0, 1, 0], K: 6, uvUp: top, uvDown: bottom }).fixed);
      // a small bumper fin under each boom's end
      const bumper = sv => ({ le: [s * BOOM_X, BOOM_Y - 0.1 - sv, 4.45 + sv * 1.2], te: [s * BOOM_X, BOOM_Y - 0.1 - sv, 5.8 - sv * 0.35], t: 0.05, s: sv });
      skin.push(...K.flyingSurface({ at: bumper, spans: [-0.1, 0.2, 0.4], normal: [s, 0, 0], K: 6, uvUp: bottom, uvDown: bottom }).fixed);
      // a slim missile rail on each wingtip, a pylon under each wing, and a light strip on each fin
      skin.push(...K.launcher({ x: s * (TIP_X + 0.02), y: WING_Y + (TIP_X - 0.7) * 0.035, w: 0.058, h: 0.072, z0: LE(TIP_X) - 0.55, z1: TE(TIP_X) + 0.28, uv: uvBottom, uvOn: uvTop }));
      skin.push(...K.pylon({ x: s * 3.05, y: WING_Y + 0.02, z0: -0.55, z1: 0.5, drop: 0.3, uv: uvBottom }));
      const fn = finNormal(s);
      const row = sv => [0.3, 0.46].map(cf => { const st = finAt(s)(sv), p = K.mix3(st.le, st.te, cf), h = K.halfThick(st, cf); return [p[0] + fn[0] * h, p[1] + fn[1] * h, p[2]]; });
      lights.push(K.strip(row(2.3), row(2.38), fn));          // near the top: above the roundel and the number painted on this surface
      const edge = k => [-4.6, -4.3, -4.0].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.bodyStrip(edge, 0.7, 0.93));
    }
  }

  if (!far) {
    // the air brake: a plate under the belly, opening downward about its front edge
    const brake = K.airbrake({ x0: -0.3, x1: 0.3, z0: -0.5, z1: 0.6, skinY: bottomY, up: -1, uv: uvBottom });
    out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 55 * DEG, max: 60 * DEG, down: 22 * DEG };      // (`down`: with the wheels down it stops short of the runway)
    if (!K.GRADE.plain) dark.push(brake.well);
    // a bullet fairing where the two tail surfaces meet, and a gun fairing under the nose on the right
    skin.push(K.pod({ x: 0, y: APEX_Y - 0.02, rx: 0.075, ry: 0.085, n: 8, uvTop, uvBottom, stations: [[4.3, 0.04], [4.6, 1], [5.6, 1], [5.95, 0.5], [6.05, 0.04]] }));
    skin.push(K.fairing({ x: 0.15, z0: -4.6, z1: -3.2, rx: 0.09, ry: 0.06, skinY: bottomY, up: -1, uv: uvBottom }));       // (kept inside the nose's width all the way)
  }

  yield;
  const PIPE = { x: 0, y: ENGINE_Y, start: 1.75, exit: EXIT, r0: 0.5, r1: 0.38, petals: 9 }, nk = K.nozzle({ ...PIPE, pipeEnd: 0.95, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, ENGINE_Y), n: far ? 8 : 24, far }), nz = far ? nk : petalled(nk, { ...PIPE, kind: 'double', count: 10 });      // (two rows of plates: it had the first jet's)
  dark.push(...nz.dark);
  const shell = nz.shell, materials = {};      // (its petals open and shut with the thrust in the pipe's own material: withPetals in src/jet.js)
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.032, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  if (!far) dark.push(...K.probes(BODY, [-5.1, -4.8]), ...K.muzzle({ x: 0.15, y: bottomY(-4.4, 0.15) - 0.03, z: -4.5, r: 0.03, trough: 0.4, skinY: bottomY, up: -1 }),
    ...[1, -1].flatMap(s => vents({ x0: s * 0.16, x1: s * 0.46, z: 1.2, n: 4, rake: 0.12, skinY: topY })),
    aerial('mast', 0.9, topY), K.blade(0, bottomY(-3.2, 0), -3.2, -1));

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(shell), bores: nz.bore, discs: [nz.disc],
    hinges, drives, materials,
  });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });        // far off: none of the small things

  const tipY = WING_Y + (TIP_X - 0.7) * 0.035;
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, HEAD_Z - 0.33), head: new THREE.Vector3(...HEAD),
    flames: [[0, ENGINE_Y, EXIT - 0.1]], flameWide: 0.5 / 0.66,
    wingtipR: [TIP_X, tipY, 0.6], wingtipL: [-TIP_X, tipY, 0.6],
    lights: { right: [TIP_X + 0.05, tipY, LE(TIP_X) - 0.2], left: [-TIP_X - 0.05, tipY, LE(TIP_X) - 0.2], tail: [0, APEX_Y + 0.03, 5.62], beacon: [0, topY(0.9, 0) + 0.05, 0.4] },
    gun: [0.15, bottomY(-4.5, 0.15) - 0.03, -4.55],
    rails: [[TIP_X + 0.02, tipY, LE(TIP_X) - 0.5], [-TIP_X - 0.02, tipY, LE(TIP_X) - 0.5], [3.05, WING_Y - 0.36, -1.0], [-3.05, WING_Y - 0.36, -1.0]],
  };
  const WING = [[0.8, LE(0.8)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [BOOM_X, TE(BOOM_X)], [0.8, TE(0.8)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.3, LE(0.3)], ...WING, [0.3, TE(0.3)]],
    STAB: null,                                           // no tailplane: the two leaning surfaces are drawn on the fin sheet
    TAIL: [[3.7, 0], [4.6, FIN_L], [5.62, FIN_L], [5.78, 0]], tailFull: [[3.5, -0.2], [3.7, 0], [4.6, FIN_L], [5.62, FIN_L], [5.78, 0], [5.85, -0.2]],
    finMark: { x: 4.6, y: 1.15, sx: 4.55, sy: 0.55, rx: 4.72, ry: 1.8 },          // each in the middle of the fixed part, ahead of the hinge
    soot: [[0, 2.2]], mark: { x: 3.5, z: -0.1, tx: 3.5, tz: 0.0 },
    // (the opening runs 0.88 m ahead of the eye, as the first jet's does: the shared instrument panel stands 0.85 m
    // ahead, and any skin left nearer than that showed as a pale band across it from the seat)
    well: CAN.well(HEAD_Z - 0.33 - 0.88, -2.35, 0.045, 8),
    more: [
      { pts: [[BOOM_X - 0.21, -1.6], [BOOM_X + 0.21, -1.6], [BOOM_X + 0.17, 3.6], [BOOM_X + 0.13, 5.5], [BOOM_X - 0.13, 5.5], [BOOM_X - 0.17, 3.6]], closed: true, mirror: true },   // the booms
      { pts: [[-0.3, -0.5], [0.3, -0.5], [0.3, 0.6], [-0.3, 0.6]], closed: true },                                            // the air brake (underneath)
      { pts: [[0.25, 0.1], [0.6, 0.1], [0.55, 1.6], [0.25, 1.6]], closed: true, mirror: true },                               // engine doors on the pod
      { pts: [[BOOM_X + 0.3, LE(BOOM_X + 0.3) + 0.3], [TIP_X - 0.15, LE(TIP_X - 0.15) + 0.22]], mirror: true },               // a panel line along the wing's front spar
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
