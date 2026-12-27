// The NF-12 Lantern: a two-seat night fighter from the first ten years of jets. Won, never bought.
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract; the pieces come
// from src/airframe-kit.js and foes-kit.js): a long round body behind a fat blunt radar nose that ends in a hard joint;
// a framed greenhouse for two, one behind the other; a straight tapered wing low on the body with an engine nacelle
// STANDING ON each half of it, its lip well ahead of the leading edge, so that the wing is clean underneath; one tall
// rounded fin with the tailplane half way up it, and a small round plate on each end of the tailplane. Four cannon low
// on the nose, a rake of three short aerials on each wingtip. Made by hand: rivets, lapped seams, oil.
// (its nacelles, laps and small hard parts are in nf12-parts.js)
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { plainPipe } from './pipes.js';
import { scoop, aerial } from './vents.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import * as P from './nf12-parts.js';

const { DEG, lerp } = K;

// ---- the design
const JOINT = -5.65, NOSE_Z = -7.42, TAIL_Z = 6.36;
// the body is round: [z, radius, middle]. Ahead of the joint the radar's nose (round 17: longer and finer, and the body behind the wing drawn in: it was an egg on a sausage).
const LINE = [[JOINT, 0.665, -0.12], [-4.8, 0.745, -0.07], [-3.6, 0.805, -0.02], [-2.2, 0.83, 0], [-0.6, 0.8, 0.005], [1.0, 0.725, 0.03], [2.6, 0.605, 0.085], [4.1, 0.455, 0.155], [5.4, 0.3, 0.23], [TAIL_Z, 0.18, 0.275]];
const EGG = [0, 0.02, 0.06, 0.13, 0.24, 0.4, 0.6, 0.8].map(t => [lerp(NOSE_Z, JOINT, t), Math.max(0.02, 0.665 * Math.pow(2 * t - t * t, P.BLUNT / 2) * (1 - 0.09 * (1 - t) * t)), lerp(-0.2, -0.12, t)]);
const BODY = K.makeBody([...EGG, ...LINE].map(([z, r, y]) => [z, r, y + r * 1.07, y - r * 1.03, y, 2, 0.5]),
  // (a low spine from the hood to the foot of the fin)
  (z, x, xh) => 0.1 * F.ramp(-2.3, -0.6, z) * (1 - F.ramp(4.2, 6.0, z)) * F.gauss(x / 0.26) * (1 - Math.pow(xh, 5)), [2, 0.5]);
// (its paint is taken partly along the skin and not only from above: on flanks as round as these one dot of the sheet was drawn out into a streak)
// (beside the seats the middle of it stays as seen from above, where the painter's dark round the cockpit lies, and only the flanks go by the skin)
const along = (x, z) => {
  const w = BODY.fus(z).w, s = K.clamp(x / w, -1, 1), a = Math.asin(Math.abs(s)), seats = F.ramp(-5.6, -5.15, z) * (1 - F.ramp(-1.75, -1.1, z)), all = w * (0.42 * Math.abs(s) + 0.58 * a * 2 / Math.PI);
  const x0 = 0.55, a0 = Math.asin(Math.min(1, x0 / w)), u = K.clamp((a - a0) / (Math.PI / 2 - a0), 0, 1), beside = Math.abs(x) < x0 ? Math.abs(x) : x0 + (w - x0) * (0.75 * (1 - Math.pow(1 - u, 1.7)) + 0.25 * u);
  return Math.sign(x) * lerp(all, beside, seats);
};
const SKIN = { uvUp: (x, y, z) => F.uvTop(along(x, z), z), uvDown: (x, y, z) => F.uvBottom(along(x, z), z) };
// The hood: low glass over two seats, an upright windscreen with one flat pane as thick as a book, hoops and rails behind it.
const CAN = flatScreen(K.hood({ topY: BODY.topY, z0: -5.7, z1: 0.3, crown: [-3.29, 1.5], wide: [-3.7, 0.52], end: [-1.62, 1.21, 0.42], lean: 21, bend: 0.92, blunt: 0.95, tail: 0.27 }), { bowZ: -4.5, zF: -5.2, low: 0.17, high: 0.185 });
const EYE = [0, 1.13, -4.03], HEAD = [0, 1.15, -3.72], HEAD2 = [0, 1.12, -2.38];

const wingY = x => -0.36 + (x - 0.5) * 0.066, TIP_X = 7.08;
const wingAt = sign => tipped(F.sections(sign, [[0.4, -1.78, 1.62, wingY(0.4), 0.145], [1.0, -1.708, 1.512, wingY(1.0), 0.158], [TIP_X, -0.98, 0.42, wingY(TIP_X), 0.1]]), TIP_X, { run: 0.62, lead: 0.62, trail: 0.42 });
const FLAP = { a: 0.98, b: 1.86, frac: () => 0.75 }, FLAP2 = { a: 2.98, b: 4.0, frac: () => 0.75 };
const AILERON = { a: 4.12, b: 6.36, frac: () => 0.73 };
// The nacelle, a pod of its own: [z, radius] from the lip to where the steel pipe comes out of it.
const NAC = { x: 2.42, y: 0.36, lip: -3.36, tail: 1.86, line: [[-3.3, 0.43], [-3.12, 0.478], [-2.65, 0.535], [-1.95, 0.565], [-1.1, 0.555], [-0.2, 0.515], [0.7, 0.465], [1.35, 0.43], [1.86, 0.405]] };
const PIPE = { y: NAC.y, start: 1.6, exit: 2.72, r0: 0.374, r1: 0.29 };
// the fin: tall and round, its foot run forward along the spine; the tailplane goes through it half way up
const FIN_Y = 0.5, MID = 1.42, TOP = 3.02;
const finAt = () => tipped(F.finSections(1, [0, FIN_Y], 0, [[-0.3, 3.2, 6.36, 0.07], [0, 3.34, 6.42, 0.07], [0.46, 3.98, 6.5, 0.085], [TOP, 5.2, 6.62, 0.075]]), TOP, { run: 0.5, lead: 0.6, trail: 0.24 });
const RUDDER = { a: 1.6, b: 2.38, frac: () => 0.62 }, RUDDER2 = { a: 0.26, b: 1.24, frac: () => 0.64 };
const STAB_Y = FIN_Y + MID, STAB_X = 2.3;
const stabAt = sign => F.sections(sign, [[0.02, 4.86, 6.4, STAB_Y, 0.085], [STAB_X, 5.34, 6.3, STAB_Y + 0.05, 0.075]]);
const ELEVATOR = { a: 0.3, b: 2.12, frac: () => 0.62 };
const BRAKE = { z0: 2.35, z1: 3.35, arc: 30 * DEG };
const RAILS = [3.55, 4.75], GUNS = [0.38, 0.555], GUN_Z = -5.22;

export function* steps({ far = false } = {}) {
  const fine = !far && !K.GRADE.plain;
  const skin = K.fuselage(!fine ? BODY : { ...BODY, noseZ: JOINT }, { rings: far ? 11 : 28, cols: far ? 9 : 25, capCols: 9, bias: fine ? 1 : 1.3, uvTop: (x, z) => F.uvTop(along(x, z), z), uvBottom: (x, z) => F.uvBottom(along(x, z), z) });
  const dark = [], noz = [], bores = [], discs = [], out = { hinges: {}, drives: {} };
  yield;
  if (!far) {
    // the radar's nose, in a piece of its own, a finger narrower than the skin that laps over it: a hard joint all round
    // (a friend's thinned shape has its nose and body in one)
    if (fine) { skin.push(...P.radome({ z0: NOSE_Z, z1: JOINT, r: 0.665, y0: -0.2, y1: -0.12 })); dark.push(P.joint(BODY, JOINT)); }
    skin.push(P.tailCone(BODY, TAIL_Z));
    yield;
    if (fine) for (const z of [JOINT + 0.03, -1.2, 1.55, 3.55, 5.0]) { skin.push(P.lap(BODY, z, z > -5 ? 1 : -1, 22, SKIN)); yield; }
  }
  yield;

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), cx = s * NAC.x;
    // ---- the wing in three panels: a flap each side of the nacelle, a long aileron outboard
    const inner = F.wingPanel({ sign: s, at, far, spans: [0.4, 1.4, NAC.x], cut: FLAP });
    const mid = F.wingPanel({ sign: s, at, far, spans: [NAC.x, 3.4, 4.06], cut: FLAP2 });
    const outer = F.wingPanel({ sign: s, at, far, spans: far ? [4.06, 6.4, TIP_X] : [4.06, 5.2, TIP_X - 0.5, ...tipSpans(TIP_X, 0.62)].sort((a, b) => a - b), wicks: 2, cut: AILERON });
    skin.push(...inner.fixed, ...mid.fixed, ...outer.fixed);
    yield;
    if (!far) {
      skin.push(...K.fillet({ body: BODY, at: K.rooted(at, 0.7, 1.25, 0.32), normal: [0, 1, 0], from: 0.4, r: 0.26, out: 0.26, to: FLAP.a - 0.02, uvUp: F.up, uvDown: F.down }));
      skin.push(...K.rootBlade({ at, x0: 0.7, x1: 1.25, ahead: 0.32, uvUp: F.up, uvDown: F.down }));
      yield;
      dark.push(...inner.dark, ...mid.dark, ...outer.dark, ...[FLAP, FLAP2, AILERON].flatMap(c => P.slits(at, c)));
      F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 34 * DEG, max: 38 * DEG });
      F.mover(out, 'flapOuter' + side, mid.moving, mid.hinge.origin, mid.hinge.axis, { flap: 34 * DEG, max: 38 * DEG });
      F.mover(out, 'aileron' + side, outer.moving, outer.hinge.origin, outer.hinge.axis, { roll: -s * 20 * DEG, max: 25 * DEG });
    }
    // ---- the nacelle, standing on the wing: a skin in three lengths, a steel lip, the starter's bullet in the mouth
    const n = P.nacelle({ ...NAC, x: cx, far, fine });
    skin.push(...n.skin); dark.push(...n.dark);
    if (!far) {
      const pod = n.body, uv = { uvUp: F.up, uvDown: F.down };
      // (the corner where it stands on the wing, outboard and inboard, and the long keel that fills the wedge under it)
      skin.push(...K.fillet({ body: pod, at, normal: [0, 1, 0], faces: [1], from: NAC.x, r: 0.2, out: 0.2, to: FLAP2.a - 0.02, ...uv }));
      skin.push(...K.fillet({ body: pod, at: q => at(2 * NAC.x - q), normal: [0, 1, 0], faces: [1], from: NAC.x, r: 0.2, out: 0.2, to: 2 * NAC.x - FLAP.b - 0.02, ...uv }));
      skin.push(P.keel({ x: cx, y: wingY(NAC.x) + 0.02, rx: 0.25, ry: 0.2, z0: -1.6, z1: 1.82 }));
      if (fine) { const sc = scoop({ x: cx, z: -1.15, long: 0.6, wide: 0.085, high: 0.085, skinY: pod.topY, uv: F.up }); skin.push(...sc.skin); dark.push(...sc.dark); }
    }
    yield;
    const pipe = { ...PIPE, x: cx }, nk = K.nozzle({ ...pipe, pipeEnd: 1.0, tail: NAC.tail, skin: far ? null : K.edgeOf(n.body, NAC.tail, cx, PIPE.y), n: far ? 8 : 20, inner: false, far }), nz = far ? nk : plainPipe(nk, { ...pipe, laps: [0.3, 0.66], n: 32 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    // ---- the tailplane, through the fin half way up, an elevator on each half and a round plate on its end
    const st = stabAt(s), t = F.wingPanel({ sign: s, at: st, far, spans: [0.02, 1.2, STAB_X], k: 10, cut: ELEVATOR });
    skin.push(...t.fixed, P.endPlate({ x: s * STAB_X, y: STAB_Y + 0.06, z: 5.86, sign: s, far }));
    if (t.moving) { dark.push(...t.dark, ...P.slits(st, ELEVATOR)); F.mover(out, 'elevator' + side, t.moving, t.hinge.origin, t.hinge.axis, { pitch: -22 * DEG, max: 26 * DEG }); }
    if (far) continue;
    // ---- an air-brake door on the flank behind the wing, hinged at its front edge
    const d = P.flankDoor({ body: BODY, sign: s, ...BRAKE });
    dark.push(d.well); F.mover(out, 'brake' + side, d.panel, d.origin, [0, s, 0], { brake: 55 * DEG, max: 58 * DEG });
    // two cannon low on this side of the nose, the three aerials of the wingtip, the rails
    for (const x of GUNS) { const c = P.cannon(BODY, s * x, GUN_Z); skin.push(...c.skin); dark.push(...c.dark); }
    dark.push(...P.rake(at, s, [5.9, 6.18, 6.46]));
    for (const x of RAILS) { const q = at(x); skin.push(...P.rail(s * x, q.le[1] - q.t * 0.42, q.le[2] + 0.1, q.le[2] + 1.75)); }
    yield;
  }

  // ---- the fin, its rudder in two pieces, above the tailplane and below it
  const FIN = finAt();
  const low = F.fin({ at: FIN, far, single: true, spans: far ? [-0.3, 0.42, MID] : [-0.3, 0, 0.42, 1.0, MID], cut: RUDDER2 });
  const top = F.fin({ at: FIN, far, single: true, spans: far ? [MID, 2.4, TOP] : [MID, TOP - 0.5, ...tipSpans(TOP, 0.5)].sort((a, b) => a - b), wicks: 1, cut: RUDDER });
  skin.push(...low.fixed, ...top.fixed);
  if (!far) {
    dark.push(...low.dark, ...top.dark, ...P.slits(FIN, RUDDER, FIN.normal), ...P.slits(FIN, RUDDER2, FIN.normal));
    F.mover(out, 'rudderLow', low.moving, low.hinge.origin, low.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG });
    F.mover(out, 'rudder', top.moving, top.hinge.origin, top.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG });
    yield;
    skin.push(...K.fillet({ body: BODY, at: FIN, normal: FIN.normal, from: -0.3, r: 0.16, out: 0.24, to: RUDDER2.a - 0.03, K: 12, uvUp: F.up, uvDown: F.up }));
    // the hinges the rudder and the elevators hang on, in small fairings that stand through the skin
    if (fine) for (const h of [0.42, 1.08, 1.76, 2.24]) skin.push(P.bracket(FIN(h), h < MID ? RUDDER2 : RUDDER, [1, 0, 0]));
    if (fine) for (const s of [1, -1]) for (const x of [0.62, 1.42]) skin.push(P.bracket(stabAt(s)(x), ELEVATOR, [0, 1, 0]));
    if (fine) skin.push(...P.lamp(wingAt(-1), 3.3, 3.62));
    // the bullet where fin and tailplane cross
    skin.push(K.pod({ x: 0, y: STAB_Y, rx: 0.125, ry: 0.135, n: 7, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[4.2, 0.01], [4.36, 0.5], [4.7, 0.92], [5.2, 1], [6.0, 0.86], [6.45, 0.5], [6.6, 0.22], [6.66, 0.01]] }));
  }
  yield;

  const can = pane({ hood: CAN, hoops: far ? [] : [-3.015, -2.2], bow: 0.055, hoop: 0.043, post: 0.032, solid: 0.014, rail: 0.07, uvSkin: F.uvTop, thrift: true, far });
  yield;
  if (!far) {
    const c = K.crew({ head: HEAD, hood: CAN, age: 'early' }), c2 = K.crew({ head: HEAD2, age: 'early' });
    skin.push(can.fairing, ...P.greenhouse(CAN, [[-4.456, 0.06, 0.024], [-3.015, 0.095, 0.022], [-2.2, 0.052, 0.022], [CAN.zE, 0.05, 0.022]], -4.38, -1.66));
    dark.push(K.pitot([-5.45, wingAt(1)(5.45).le[1], wingAt(1)(5.45).le[2] + 0.02], 0.72), aerial('mast', 0.9, BODY.topY), K.blade(0, BODY.bottomY(-2.9, 0), -2.9, -1), K.blade(0, BODY.bottomY(2.2, 0), 2.2, -1));
    out.frame = can.frame;
    out.pilot = K.merge([c.pilot, c2.pilot]);
    out.seat = K.merge([c.seat, c2.seat, ...can.struts, ...P.scopes(HEAD2)]);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  const tipY = wingY(TIP_X), under = x => { const q = wingAt(1)(x); return [q.le[1] - q.t * 0.42 - 0.305, q.le[2] + 0.92]; };
  out.anchors = {
    eye: EYE, head: HEAD, flames: [1, -1].map(s => [s * NAC.x, PIPE.y, PIPE.exit - 0.1]), flameWide: 0.56, podded: NAC.tail,
    wingtipR: [TIP_X - 0.05, tipY, 0.0], wingtipL: [-TIP_X + 0.05, tipY, 0.0],
    lights: { right: [TIP_X, tipY, -0.3], left: [-TIP_X, tipY, -0.3], tail: [0, 0.27, TAIL_Z + 0.3], beacon: [0, BODY.topY(1.7, 0) + 0.04, 1.7] },
    gun: [GUNS[1], BODY.bottomY(GUN_Z, GUNS[1]) - 0.01, GUN_Z - 0.24],
    rails: RAILS.flatMap(x => { const [y, z] = under(x); return [[x, y, z], [-x, y, z]]; }),
  };
  // ---- what the painter goes by
  const lz = x => lerp(-1.78, -0.98, (x - 0.4) / (TIP_X - 0.4)), tz = x => lerp(1.62, 0.42, (x - 0.4) / (TIP_X - 0.4)), hz = (x, f = 0.75) => lerp(lz(x), tz(x), f);
  const WING = [[0.8, lz(0.8)], [TIP_X - 0.1, lz(TIP_X)], [TIP_X - 0.1, tz(TIP_X)], [4.06, tz(4.06)], [0.8, tz(0.8)]];
  out.anchors.mist = [{ wing: WING, y: wingY(0.8) + 0.2, rise: 0.066 }];          // (vapour lies on the wing, under the nacelles' tops)
  const NAC_AT = P.NAC_SHEET.at;
  const TAIL = [[3.94, 0.42], [5.17, 3.04], [6.65, 3.04], [6.53, 0]], around = (x, w, z0, z1) => [[x - w, z0], [x + w, z0], [x + w, z1], [x - w, z1]], ring = (x, z, r) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), z + r * Math.sin(i * Math.PI / 5)]);
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, lz(0.3)], ...WING, [0.3, tz(0.3)]],
    STAB: [[0.12, 4.88], [2.26, 5.34], [2.26, 6.3], [0.12, 6.39]], stabHinge: [[0.3, 5.83], [2.12, 5.92]],
    TAIL, tailFull: [[3.18, -0.3], [3.32, 0], ...TAIL, [6.4, -0.3]], finMark: { x: 4.9, y: 0.66, sx: 4.55, sy: 0.2, rx: 5.42, ry: 2.1 },
    soot: [NAC_AT(0, 1.8), NAC_AT(0, 1.8).map((v, i) => (i ? v : -v))], mark: { x: 5.2, z: -0.45, tx: 5.2, tz: -0.4 }, well: CAN.well(-5.02, -1.9, 0.045, 12),
    finish: 'riveted', radome: JOINT, radomeTone: 'pale',
    zones: [
      { kind: 'soot', on: 'bottom', pts: around(0.44, 0.14, GUN_Z - 0.1, -3.2), from: [0.44, GUN_Z - 0.1] },               // the cannon's smoke along the belly
      { kind: 'titanium', on: 'both', pts: [NAC_AT(-93, 1.17), NAC_AT(93, 1.17), NAC_AT(93, 1.9), NAC_AT(-93, 1.9)], from: NAC_AT(0, 2.1) },          // the nacelle's last bay, bare and burnt all round
    ],
    vents: [[...NAC_AT(0, 0.2), 'bottom', 0.22], [...NAC_AT(14, 0.75), 'bottom', 0.14], [...NAC_AT(-30, -0.2), 'top', 0.1], [0.2, 2.0, 'bottom', 0.1], [-0.24, 0.6, 'bottom', 0.08]],      // (oil from the engines' drains)
    more: [
      // the nacelle, on its own piece of the sheet: two long cowl doors that meet along the top (and along the bottom), hinged at the shoulders, their latches; frames; a panel and a filler
      ...[-2.72, -2.15, -0.42, 0.62].map((z, i) => ({ pts: [NAC_AT(-90, z), NAC_AT(90, z)], mirror: true, width: i ? 0.022 : 0.016 })),
      { pts: [NAC_AT(0, -2.15), NAC_AT(0, -0.42)], mirror: true }, ...[-64, 64].map(d => ({ pts: [NAC_AT(d, -2.15), NAC_AT(d, -0.42)], mirror: true })), ...[-1.95, -1.5, -1.05, -0.6].map(z => ({ pts: [NAC_AT(-5, z), NAC_AT(5, z)], mirror: true, width: 0.03 })),
      { pts: [NAC_AT(18, -0.28), NAC_AT(58, -0.28), NAC_AT(58, 0.22), NAC_AT(18, 0.22)], closed: true, mirror: true, width: 0.014 }, { pts: ring(...NAC_AT(-46, 0.12), 0.075), closed: true, mirror: true, width: 0.014 },
      { pts: [[FLAP.a, hz(FLAP.a)], [FLAP.b, hz(FLAP.b)]], mirror: true }, { pts: [[FLAP2.a, hz(FLAP2.a)], [FLAP2.b, hz(FLAP2.b)]], mirror: true },
      { pts: [[AILERON.a, hz(AILERON.a, 0.73)], [AILERON.b, hz(AILERON.b, 0.73)]], mirror: true },
      { pts: [[-0.7, JOINT], [0.7, JOINT]], mirror: false, width: 0.03 },
      // hatches and tabs: gun bays beside the nose leg, the wing's fuel caps and hand holes, tabs on ailerons and elevators, the radio's door
      { pts: around(0.52, 0.17, -5.02, -3.95), closed: true, mirror: true }, { pts: [[0.35, -4.5], [0.69, -4.5]], mirror: true }, { pts: around(0.3, 0.2, 1.7, 2.2), closed: true, mirror: true },
      ...[[1.62, -0.7, 0.085], [3.3, -0.72, 0.085], [4.35, -0.6, 0.085], [3.75, 0.1, 0.06], [4.6, 0.0, 0.06], [5.4, -0.08, 0.06]].map(([x, z, r]) => ({ pts: ring(x, z, r), closed: true, mirror: true, width: 0.014 })),
      { pts: [[4.45, tz(4.45)], [4.45, hz(4.45, 0.9)], [5.15, hz(5.15, 0.9)], [5.15, tz(5.15)]], mirror: true, width: 0.014 }, { pts: [[0.5, 6.28], [0.5, 6.12], [1.15, 6.08], [1.15, 6.22]], mirror: true, width: 0.014 },
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
