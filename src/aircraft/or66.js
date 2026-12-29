// The OR-66 Outrigger: a ship breaker with two hulls (round 42), won with the mission Lights Out.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": two whole needle hulls side by side, each with its own nose, its own engine and its own
// leaning fin, and nothing on the middle line between them but sky; one arched wing joins them, and the pilot looks out of a letterbox of glass in its front edge, a mouth for the
// air on either side of it (or66-arch.js); under the arch, in the open, hangs one bomb as long as a lorry. The outer wings are thin and fall a little.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as W from './or66-arch.js';
import * as PIPES from './pipes.js';
import { tipped, tipSpans } from './tips.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K, { ramp, up, down } = F;

// ---- a hull, about its own middle line; it stands HULL_X out on either side
// (a long prow with a sharp edge along each side, the deck nearly level, the keel the deeper line; from the mouths' height back the edge melts away and it is a round trunk for the engine)
const HULL_X = 2.35, KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.4, 0.03, -0.055, -0.155, -0.10, 1.7, 0.80],
  [-9.28, 0.085, 0.0, -0.215, -0.10, 1.7, 0.84],
  [-8.8, 0.195, 0.10, -0.32, -0.095, 1.75, 0.92],
  [-7.9, 0.335, 0.235, -0.45, -0.08, 1.8, 0.98],
  [-6.6, 0.475, 0.385, -0.585, -0.055, 1.8, 1.00],
  [-5.0, 0.60, 0.525, -0.695, -0.02, 1.85, 0.98],
  [-3.2, 0.69, 0.635, -0.765, 0.02, 2.0, 0.88],
  [-1.2, 0.715, 0.69, -0.80, 0.05, 2.3, 0.70],
  [1.2, 0.69, 0.70, -0.80, 0.05, 2.5, 0.58],
  [3.4, 0.655, 0.675, -0.745, 0.04, 2.4, 0.55],
  [5.4, 0.605, 0.61, -0.63, 0.01, 2.2, 0.53],
  [7.0, 0.555, 0.545, -0.545, 0.0, 2.0, 0.50],
  [8.0, 0.525, 0.52, -0.52, 0.0, 2.0, 0.50],
];
const NOSE_Z = -9.4, TAIL_Z = 8.0, EXIT = 9.0;
const TOP = K.makeBody(KEYS), keel = z => ramp(-3.6, 1.6, z);
const HULL = { ...TOP, bottomY: (z, x) => { const f = TOP.sec(z), u = Math.min(1, Math.abs(x) / f.w), k = keel(z); return f.yc - (f.yc - f.yb) * Math.max(0, 1 - u ** lerp(1.75, 2.3, k)) ** lerp(0.98, 0.54, k); } };
const hullAt = s => ({ cx: s * HULL_X, fus: HULL.fus, sec: HULL.sec, topY: (z, x) => HULL.topY(z, x - s * HULL_X), bottomY: (z, x) => HULL.bottomY(z, x - s * HULL_X), noseZ: NOSE_Z, tailZ: TAIL_Z });
const HULLS = { 1: hullAt(1), [-1]: hullAt(-1) };

// ---- the outer wing: thin, swept, falling a little from the hull outward
const ROOT = 2.95, TIP_X = 7.15, wingY = x => 0.05 - (x - ROOT) * 0.062, LE = x => -1.15 + (x - ROOT) * 0.86, TE = x => 3.35 + (x - ROOT) * 0.30;
const wingAt = sign => tipped(x => { const zl = LE(x), zt = TE(x), y = wingY(x), f = clamp((x - ROOT) / (TIP_X - ROOT), 0, 1); return { le: [sign * x, y, zl], te: [sign * x, y, zt], t: (zt - zl) * lerp(0.052, 0.04, f), s: x }; }, TIP_X, { run: 0.34, lead: 0.62, trail: 0.12, round: false });
const FLAP = { a: 3.25, b: 4.95, frac: st => 1 - 0.78 / K.chordOf(st) }, AIL = { a: 5.05, b: 6.7, frac: st => 1 - 0.56 / K.chordOf(st) };

// ---- the fins: one a hull, leaning out 31 degrees
const CANT = 31 * DEG, FIN = { x: HULL_X + 0.12, y: 0.44, h: 2.62 }, FINS = [[0, 4.75, 7.95, 0.05], [FIN.h, 7.55, 8.95, 0.034]], RUDDER = { a: 0.5, b: 2.12 };
const finAt = s => { const at = F.finSections(s, [FIN.x, FIN.y], CANT, FINS); return Object.assign(tipped(at, FIN.h, { run: 0.26, lead: 0.42, trail: 0.05, round: false }), { normal: at.normal, up: at.up }); };

// ---- the glass: one wide low hood set into the arch
const CAN = K.hood({ topY: W.topY, z0: -3.98, z1: 1.1, crown: [-2.05, 1.19], wide: [-2.5, 0.80], end: [-0.85, 1.045, 0.56], lean: 36, bend: 0.72, blunt: 1, tail: 0.34 });
const BOW_Z = -3.0, HEAD_Z = -2.12, HEAD = [0, 0.945, HEAD_Z], EYE = [0, 0.93, HEAD_Z - 0.33];

// ---- the bomb
const BOMB = { y: -0.53, r: 0.47, z0: -4.55, z1: 2.95 };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  { const a = W.arch({ far }); skin.push(...a.skin); dark.push(...a.dark); }
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', cx = s * HULL_X, body = HULLS[s];
    for (const g of K.fuselage(HULL, { rings: far ? 12 : 40, cols: far ? 7 : 23, bias: 1.15, capCols: far ? 7 : 41, uvTop: (x, z) => uvTop(x + cx, z), uvBottom: (x, z) => uvBottom(x + cx, z), pipes: far ? null : { xs: [0], y: 0, r: 0.44 } })) { g.translate(cx, 0, 0); skin.push(g); }
    yield;
    const PIPE = { x: cx, y: 0, start: 7.72, exit: EXIT, r0: 0.475, r1: 0.365, pipeEnd: 6.95, petals: 12, n: far ? 8 : 22 }, nz = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(body, TAIL_Z, cx, 0), far }), z2 = far ? nz : PIPES.petalled(nz, { ...PIPE, kind: 'feathers', count: 18 });
    noz.push(...z2.shell); bores.push(z2.bore); discs.push(z2.disc); dark.push(...z2.dark);
    yield;
    // the arch grows out of the hull's inner side, the outer wing out of its outer one
    if (!far) for (const f of [1, -1]) skin.push(...K.fillet({ body, normal: [0, 1, 0], faces: [f], skinAt: (q, c) => W.skinAt(s * (HULL_X - q), c, f), from: 0.28, limit: 0.9, r: 0.2, out: 0.22, own: [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.77, 0.86, 0.94, 1], lead: 0.08, trail: 0.12, away: () => [-s * 0.6, f, 0], uvUp: up, uvDown: down }));
    const at = wingAt(s), w1 = F.wingPanel({ sign: s, at, far, spans: far ? [2.6, 5] : [2.6, 3.0, 3.25, 4.1, 5.0], cut: FLAP, k: 12 }), w2 = F.wingPanel({ sign: s, at, far, spans: far ? [5, TIP_X] : [5.0, 5.05, 5.9, 6.7, ...tipSpans(TIP_X, 0.34, false)], cut: AIL, k: 12, wicks: 3 });
    skin.push(...w1.fixed, ...w2.fixed);
    if (!far) {
      const blade = { x0: 2.6, x1: 3.9, ahead: 3.9 };
      skin.push(...K.fillet({ body, at: q => K.rooted(at, blade.x0, blade.x1, blade.ahead)(q), normal: [0, 1, 0], from: 2.6, limit: 1, r: 0.18, out: 0.24, fine: 0.45, to: FLAP.a - 0.03, K: 12, uvUp: up, uvDown: down }), ...K.rootBlade({ at, ...blade, uvUp: up, uvDown: down }));
      F.mover(out, 'flap' + side, w1.moving, w1.hinge.origin, w1.hinge.axis, { flap: 28 * DEG, pitch: -10 * DEG, roll: -s * 5 * DEG, max: 34 * DEG });
      F.mover(out, 'aileron' + side, w2.moving, w2.hinge.origin, w2.hinge.axis, { roll: -s * 21 * DEG, pitch: -8 * DEG, flap: 6 * DEG, max: 28 * DEG });
    }
    yield;
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, spans: far ? [-0.3, FIN.h] : [-0.3, 0, 0.5, 1.4, 2.12, ...tipSpans(FIN.h, 0.26, false)], cut: { ...RUDDER, frac: st => 1 - lerp(0.86, 0.5, clamp(st.s / FIN.h, 0, 1)) / K.chordOf(st) }, far, k: 10 });
    skin.push(...fin.fixed);
    if (fin.moving) F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 20 * DEG, pitch: -s * 13 * DEG, max: 27 * DEG });
    if (!far) skin.push(...K.fillet({ body, at: fa, normal: fa.normal, from: -0.3, limit: 1.4, r: 0.14, out: 0.17, to: RUDDER.a - 0.03, K: 10, M: 3, fine: 0.5, uvUp: up, uvDown: up }));
    yield;
  }
  // the bomb
  { const st = [[BOMB.z0, 0.05], [-4.45, 0.26], [-4.15, 0.52], [-3.6, 0.8], [-2.9, 0.96], [-2.2, 1], [0.6, 1], [1.5, 0.9], [2.3, 0.7], [2.8, 0.56], [BOMB.z1, 0.5], [BOMB.z1 + 0.01, 0.02]], g = [K.pod({ x: 0, y: BOMB.y, rx: BOMB.r, ry: BOMB.r, n: 16, stations: st, uvTop, uvBottom })];
    for (const a of [45, 135, 225, 315]) { const c = Math.cos(a * DEG), q = Math.sin(a * DEG), at = r => ({ le: [c * r, BOMB.y + q * r, lerp(1.55, 2.35, (r - 0.2) / 0.5)], te: [c * r, BOMB.y + q * r, 2.9], t: 0.045, s: r }); g.push(...K.flyingSurface({ at, spans: [0.2, 0.66], normal: [-q, c, 0], K: 4, uvUp: up, uvDown: down }).fixed); }
    const m = K.merge(g); m.translate(0, -BOMB.y, 0); F.mover(out, 'bomb', m, [0, BOMB.y, 0], [1, 0, 0], { brake: 1e-5, max: 1e-4 }); }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.2, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat });
  if (lights.length) out.lights = K.merge(lights);
  const tipZ = TE(TIP_X) - 0.3;
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[HULL_X, 0, EXIT - 0.12], [-HULL_X, 0, EXIT - 0.12]], flameWide: 0.475 / 0.66,
    wingtipR: [TIP_X, wingY(TIP_X), tipZ], wingtipL: [-TIP_X, wingY(TIP_X), tipZ],
    lights: { right: [TIP_X, wingY(TIP_X), LE(TIP_X) + 0.8], left: [-TIP_X, wingY(TIP_X), LE(TIP_X) + 0.8], tail: [0, W.topY(1.2, 0), 1.3], beacon: [0, W.topY(0.8, 0) + 0.05, 0.8] },
    gun: [-HULL_X + 0.3, 0.4, -7.2], rails: [1, -1].map(s => [s * 5.5, wingY(5.5) - 0.4, 0.9]).concat([1, -1].map(s => [s * 4.1, wingY(4.1) - 0.42, -0.2])),
  };
  const WING = [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [5, TE(5)], [ROOT, TE(ROOT)]];
  out.paint = {
    fus: z => ({ w: HULL_X + HULL.fus(clamp(z, NOSE_Z, TAIL_Z)).w }), NOSE_Z, TAIL_Z, WING, wingFull: [[2.4, LE(2.4)], ...WING, [2.4, TE(2.4)]], STAB: null,
    TAIL: [[4.75, 0], [7.55, FIN.h], [8.95, FIN.h], [7.95, 0]], tailFull: [[4.75, -0.3], [4.75, 0], [7.55, FIN.h], [8.95, FIN.h], [7.95, 0], [7.95, -0.3]], finMark: { x: 7.3, y: 0.95, sx: 7.1, sy: 0.45, rx: 7.9, ry: 1.7 },
    soot: [[HULL_X, TAIL_Z], [-HULL_X, TAIL_Z]], mark: { x: 5.2, z: 2.1, tx: 5.2, tz: 2.2 }, well: CAN.well(EYE[2] - 0.75, EYE[2] + 1.2, 0.045, 8),
  };
  return out;
}
export const build = K.whole(steps);
