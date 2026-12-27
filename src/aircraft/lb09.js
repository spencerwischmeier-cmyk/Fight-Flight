// The LB-09 Sundew: the smallest of all: a carrier-borne microfighter, 8.2 m long and 5.6 m across.
// An invented design (docs/AIRCRAFT.md is the contract). A short body like a river pebble with a sharp edge all round; the intake
// split over the pilot's shoulders into two half-moon mouths against the canopy's rear, their trunks the body's own two humps; a
// cropped wing that droops 8 degrees and folds at its outer third; three small fins that turn whole, one upright and two splayed 50
// degrees up, and no tailplane; one engine whose pipe is half sunk in the skin; on the back, the lug it is carried by.
import { backFloor } from './boxmouth.js';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { tipped, tipSpans } from './tips.js';
import { plate, scoop, vents } from './vents.js';
import * as PIPES from './pipes.js';
import { cover, dome, FOLD_GAP, foldJoint, gunPort, hanger, noseCap, pegs, trunk } from './lb09-parts.js';

const { DEG, lerp, clamp } = K;

// ---- the paint sheet is laid out for aircraft twice this size, so this one is painted SHEET times as large as it is and a rivet has twice
// the dots: `paint.k` asks for it, src/aircraft/sheet.js does it; only the fins, which have a strip of their own, are laid out here
const SHEET = 1.6;
const finUV = (z, s, flip, inner) => F.uvTail(z * SHEET, s * SHEET, flip, inner);

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-4.28, 0.022, -0.128, -0.172, -0.15, 2.0, 0.5],
  [-4.255, 0.092, -0.082, -0.218, -0.15, 2.0, 0.5],
  [-4.18, 0.185, -0.026, -0.272, -0.149, 2.0, 0.52],
  [-4.04, 0.315, 0.032, -0.33, -0.146, 1.95, 0.68],
  [-3.8, 0.465, 0.105, -0.395, -0.14, 1.9, 1.02],
  [-3.45, 0.61, 0.20, -0.48, -0.13, 1.9, 1.08],
  [-2.8, 0.76, 0.31, -0.57, -0.11, 1.9, 1.10],
  [-2.1, 0.87, 0.40, -0.64, -0.09, 1.95, 1.10],
  [-1.3, 0.96, 0.45, -0.68, -0.07, 2.1, 1.08],
  [-0.4, 1.02, 0.47, -0.70, -0.05, 2.2, 1.02],
  [0.6, 1.03, 0.48, -0.69, -0.04, 2.3, 0.95],
  [1.6, 0.97, 0.49, -0.65, -0.03, 2.3, 0.88],
  [2.4, 0.84, 0.50, -0.59, -0.02, 2.25, 0.80],
  [3.0, 0.68, 0.505, -0.535, -0.01, 2.15, 0.70],
  [3.6, 0.535, 0.50, -0.50, 0.00, 2.05, 0.60],
];
const NOSE_Z = -4.28, TIP_Z = -4.205, TAIL_Z = 3.6, ENGINE_Y = 0, EXIT_Z = 3.93, LIP_Z = -0.86;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 4), on = F.ramp(-0.92, 0.05, z), off = 1 - F.ramp(0.7, 3.3, z);
  return (0.36 * on * off * F.gauss((Math.abs(x) - 0.47) / 0.3)                                // the two trunks behind the mouths
    + 0.1 * F.ramp(-0.8, 0.3, z) * (1 - F.ramp(1.6, 3.3, z)) * F.gauss(x / 0.26)) * keep;        // and the low spine between them, where the lug sits
}, [2.4, 0.66]);
const { topY, bottomY } = BODY;

const HEAD = [0, 0.80, -1.72], EYE = [0, 0.785, -2.02], BOW_Z = -2.31;
const CAN = K.hood({ topY, z0: -3.2, z1: 0.35, crown: [-1.58, 1.04], wide: [-1.95, 0.43], end: [-0.93, 0.93, 0.35], lean: 17, bend: 0.8, blunt: 0.8, tail: 0.24 });

// ---- the wing: it droops 8 degrees; the inner two thirds carry the flap and the droop, the outer third folds and carries the aileron
const DROOP = Math.tan(8 * DEG), WY = x => 0.0 - (x - 0.8) * DROOP, FOLD = 2.1, TIP = 2.8;
const LE = x => (x < 1.1 ? lerp(-1.25, -0.42, (x - 0.7) / 0.4) : -0.42 + (x - 1.1) * 0.84), TE = x => 2.3 - (x - 0.7) * 0.1;
const wingAt = sign => tipped(F.sections(sign, [0.7, 0.9, 1.1, 2.8].map(x => [x, x === 0.9 ? -0.78 : LE(x), TE(x), WY(x), x < 1.05 ? 0.05 : 0.056])), TIP, { run: 0.2, lead: 0.2, trail: 0.06 });
const WING_N = s => [s * Math.sin(8 * DEG), Math.cos(8 * DEG), 0];
// the line the outer third folds about: along the wing, level with the upper skin where the wing is thickest
const foldHinge = (s, at) => { const st = at(FOLD); return [s * FOLD, st.le[1] + 0.5 * st.t, 0.5 * (st.le[2] + st.te[2])]; };
const FLAP = { a: 1.14, b: FOLD - 0.06, frac: st => 1 - 0.5 / K.chordOf(st) }, AILERON = { a: FOLD + 0.05, b: TIP - 0.26, frac: st => 1 - 0.36 / K.chordOf(st) };
const SLAT = { a: 1.22, b: FOLD - 0.04, frac: 0.13, under: 0.07, lift: 0.006, thick: 0.008 };
const RAILS = [1.95, 1.4], wingLow = K.under(wingAt(1)), railY = x => wingLow(0.5 * (LE(x) + TE(x)), x) - 0.15;

// ---- the three fins. Each turns whole on a spindle that stands in a low boss on the body
const TOP_FIN = { root: [0, 0.5], cant: 0, z: 2.78 }, SIDE_FIN = { root: [0.68, 0.2], cant: 40 * DEG, z: 2.76 };
const fin = (sign, f, high) => tipped(F.finSections(sign, f.root, f.cant, [[-0.2, 1.9, 3.36, 0.05], [0, 2.08, 3.36, 0.06], [high, 3.14, 3.72, 0.05]]), high, { run: 0.16, lead: 0.15, trail: 0.05 });
const HIGH_TOP = 1.12, HIGH_SIDE = 1.3;
const topFin = () => fin(1, TOP_FIN, HIGH_TOP), sideFin = s => fin(s, SIDE_FIN, HIGH_SIDE);
function wholeFin({ at, sign, high, single, far, pivot }) {
  const g = K.merge(K.flyingSurface({
    at, spans: far ? [0.03, high] : [0.03, 0.4, 0.75, ...tipSpans(high, 0.16)], normal: at.normal, K: far ? 2 : 12, rootWall: true, wicks: 0,
    uvUp: (x, y, z) => finUV(z, Math.max(0, at.up(x, y)), sign > 0, false), uvDown: (x, y, z) => finUV(z, Math.max(0, at.up(x, y)), sign < 0, !single),
  }).fixed);
  g.translate(-pivot[0], -pivot[1], -pivot[2]);
  return g;
}

const SEAT_R = 0.474;          // the round opening at the body's end, in which the petals stand
const BRAKE = { x0: -0.27, x1: 0.27, z0: 1.25, z1: 2.05 }, MOUTH = { centre: [0.5, 0.5], half: [0.27, 0.3], square: 0.86, lean: 0.03, rakeFrom: [0.5, 0.5], rake: [0.55, -0.35] };
const LUG_Z = 0.72, GUN = [-0.735, -0.115, -2.95];

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, up = F.up, down = F.down;
  const skin = K.fuselage(far ? BODY : { ...BODY, noseZ: TIP_Z }, { rings: far ? 10 : 52, cols: far ? 9 : 31, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: SEAT_R } });
  // (the body's closed end shows only as a finger's width round the petals: scorched steel, as on the others; black, it was a dashed ring from the chase camera: round 17)
  yield;
  const dark = [], lights = [], out = { hinges: {}, drives: {} };
  let slatLine = null;

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), n = WING_N(s), gap = FOLD_GAP(plain);
    // the wing: inside the fold and outside it, two pieces with a finger's width between them
    const inner = F.wingPanel({ sign: s, gap: 0.013, wick: 0.12, at, far, normal: n, spans: far ? [0.7, 1.1, FOLD] : [0.7, 0.9, 1.1, 1.5, FOLD - gap], cut: FLAP });
    const outer = far ? null : F.wingPanel({ sign: s, gap: 0.013, wick: 0.12, at, far, normal: n, rootWall: true, wicks: 2, spans: [FOLD + gap, 2.4, ...tipSpans(TIP, 0.2)], cut: AILERON });
    const folds = outer && !plain, hinge = foldHinge(s, at), joint = far ? null : foldJoint({ sign: s, at, x: FOLD, normal: n, plain });
    skin.push(...inner.fixed, ...(outer ? folds ? [] : outer.fixed : F.wingPanel({ sign: s, at, far, normal: n, spans: [FOLD, TIP] }).fixed), ...(joint?.skin ?? []));
    dark.push(...(joint?.dark ?? []));
    if (folds) {          // (the outer third stands up on a deck or under its carrier: the input `fold`, never in flight; the aileron rides on it)
      const g = K.merge([...outer.fixed, ...outer.dark, ...joint.outer]); g.translate(-hinge[0], -hinge[1], -hinge[2]);
      F.mover(out, 'outer' + side, g, hinge, [0, 0, s], { fold: 1.55, max: 1.57 });
      outer.hinge.origin.x -= hinge[0]; outer.hinge.origin.y -= hinge[1]; outer.hinge.origin.z -= hinge[2];
    }
    if (inner.moving) { dark.push(...inner.dark, ...(folds ? [] : outer.dark));
      F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 26 * DEG, pitch: 7 * DEG, roll: -s * 9 * DEG, max: 34 * DEG });
      F.mover(out, 'aileron' + side, outer.moving, outer.hinge.origin, outer.hinge.axis, { roll: -s * 22 * DEG, max: 25 * DEG, ...(folds && { parent: 'outer' + side }) }); }
    yield;
    if (!far) {
      const sl = F.slat({ sign: s, at, normal: n, ...SLAT });
      F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -16 * DEG, pitch: [0, -7 * DEG], max: 18 * DEG });
      if (s > 0) slatLine = sl.line;
      skin.push(...K.fillet({ body: BODY, at, normal: n, from: 0.7, r: 0.2, out: 0.3, to: FLAP.a - 0.03, uvUp: up, uvDown: down }));
    }
    // the splayed fin, on a boss along the body's shoulder that carries its spindle
    yield;
    const pod = { x: s * 0.68, y: 0.12, rx: 0.118, ry: 0.105, stations: [[1.1, 0.01], [1.5, 0.42], [2.1, 0.88], [2.75, 1], [3.3, 0.86], [3.62, 0.5], [3.71, 0.22], [3.74, 0.01]] };
    if (!far) skin.push(K.pod({ ...pod, uvTop: F.uvTop, uvBottom: F.uvBottom }), ...K.podJoin({ ...pod, body: BODY, inner: s > 0 ? 180 : 0, r: 0.09, uv: (x, y, z) => (y > 0.02 ? up : down)(x, y, z) }));
    const f = sideFin(s), pv = f(0.03), pivot = [pv.le[0], pv.le[1], SIDE_FIN.z];
    // (turned about its spindle the rear edge goes right with a positive angle: down on the right fin, up on the left one)
    F.mover(out, 'fin' + side, wholeFin({ at: f, sign: s, high: HIGH_SIDE, far, pivot }), pivot, [s * Math.sin(SIDE_FIN.cant), Math.cos(SIDE_FIN.cant), 0], { pitch: -s * 17 * DEG, yaw: 11 * DEG, roll: -6 * DEG, max: 24 * DEG });

    // the half-moon mouth over the pilot's shoulder: its trunk is the hump of the body behind it
    yield;
    const it = K.intake({
      ...MOUTH, sign: s, uv: F.uvTop, n: far ? 6 : 26, probe: far ? 0 : 2,
      outer: far ? [[LIP_Z + 0.05, 1.0, 1], [0.8, 0.5, 0]] : [[LIP_Z + 0.16, 0.975, 1], [LIP_Z + 0.06, 0.998, 1], [LIP_Z + 0.015, 0.985, 1], [LIP_Z, 0.95, 1], [LIP_Z + 0.025, 0.91, 1], [LIP_Z + 0.14, 0.885, 0.95]],
      duct: far ? [[LIP_Z + 0.06, 0.95, 1], [LIP_Z + 0.1, 0.03, 1]] : [[LIP_Z + 0.14, 0.885, 0.95], [-0.4, 0.84, 0.5], [0.0, 0.7, 0.2], [0.25, 0.55, 0], [0.3, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) dark.push(backFloor({ body: BODY, sign: s, box: MOUTH, lip: LIP_Z, roof: MOUTH.centre[1] + MOUTH.half[1] * 0.84, wide: 0.86, taper: 0.09, up: 0.02, from: 0.07, deep: 0.7 }));      // (round 22: the body's hump filled the mouth in its own coat; now it goes down into the dark)
    if (!far) skin.push(trunk({ body: BODY, sign: s, mouth: MOUTH, lip: LIP_Z, z1: 2.1, uv: up, plain }));
    yield;
    if (far) continue;
    // two rails a side, close in, their pylons short
    for (const x of RAILS) { const z = 0.52 * (LE(x) + TE(x)); skin.push(...hanger({ x: s * x, z0: z - 0.78, z1: z + 0.72, y: railY(x), low: zz => wingLow(zz, x) })); }
    for (const x of [1.55, 2.02]) skin.push(K.fairing({ x: s * x, z0: TE(x) - 1.0, z1: TE(x) - 0.47, rx: 0.035, ry: 0.045, skinY: wingLow, up: -1, uv: F.uvBottom, n: 6, rows: 6 }));      // the flap's two jacks
    // (abreast of the seat, clear of the number on the nose)
    lights.push(F.bodyStrip(BODY, s, -1.78, -1.46, 0.8, 0.85));
  }

  // the upright fin
  yield;
  { const f = topFin(), pivot = [0, TOP_FIN.root[1] + 0.03, TOP_FIN.z];
    F.mover(out, 'finTop', wholeFin({ at: f, sign: 1, high: HIGH_TOP, single: true, far, pivot }), pivot, [0, 1, 0], { yaw: 17 * DEG, max: 20 * DEG }); }

  yield;
  const PIPE = { x: 0, y: ENGINE_Y, start: 2.86, exit: EXIT_Z, r0: 0.465, r1: 0.365, petals: 13 }, kits = K.nozzle({ ...PIPE, pipeEnd: 2.25, n: far ? 8 : 26, far });
  const nz = far ? kits : PIPES.petalled?.(kits, { ...PIPE, kind: 'broad' }) ?? kits;          // (nine broad ribbed plates: few, as on any small engine)
  dark.push(...nz.dark);
  // the collar between the skin's end and the petals (round 21): from the skin's own edge it slopes back and in until it lies on them, open or drawn in. (Before that a sooty sleeve ran
  // forward there: a groove three centimetres wide and thirty deep, and from behind a black tyre round the pipe.) What is left of the sleeve is a hand's breadth inside, against daylight.
  if (!far) { const ring = (r, z) => Array.from({ length: 41 }, (_, i) => { const a = Math.PI * i / 20; return [Math.cos(a) * r, ENGINE_Y + Math.sin(a) * r, z]; });
    const skin = K.edgeOf(BODY, TAIL_Z, 0, ENGINE_Y), lip = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * i / 20, r = Math.max(skin(a), SEAT_R) + 0.003; return [Math.cos(a) * r, ENGINE_Y + Math.sin(a) * r, TAIL_Z + 0.002]; });
    nz.shell.push(K.surface([lip, ring(0.466, TAIL_Z + 0.024), ring(0.45, TAIL_Z + 0.038), ring(0.425, TAIL_Z + 0.044)], (px, py, pz, v, u) => [u * 7, 0.2 + 0.2 * v], null, [0, ENGINE_Y, 3.5])); }

  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.02, slant: 0.1, hoop: 0.022, rail: 0.04, paintOut: 0.08, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (!far) {
    skin.push(can.fairing);
    const brake = K.airbrake({ ...BRAKE, skinY: bottomY, up: -1, thick: 0.025, uv: F.uvBottom });
    F.mover(out, 'brake', brake.moving, brake.hinge.origin, brake.hinge.axis, { brake: 58 * DEG, max: 60 * DEG, down: 20 * DEG });      // (`down`: with the wheels down it stops short of the runway)
    if (!plain) dark.push(brake.well);
    yield;
    const lug = cover({ z: LUG_Z, skinY: topY, uv: F.uvTop, plain }); skin.push(...lug.skin); dark.push(...lug.dark);
    // the boss the upright fin's spindle stands in
    skin.push(K.fairing({ x: 0, z0: 1.75, z1: 3.41, rx: 0.1, ry: 0.07, skinY: topY, uv: F.uvTop, n: 8, rows: 12 }));
    if (!plain) {
      for (const s of [1, -1]) {
        skin.push(plate({ body: BODY, sign: s, z0: 1.3, z1: 2.5, a0: -70, a1: -30, proud: 0.007, bevel: 0.014, across: 3, along: 2, uv: F.uvBottom }));        // the engine's doors
        const sc = scoop({ x: s * 0.3, z: 1.72, long: 0.34, wide: 0.05, high: 0.055, lean: 0.025, skinY: topY, uv: up }); skin.push(...sc.skin); dark.push(...sc.dark);
      }
      dark.push(...pegs({ body: BODY, topY, bottomY }));
    }
    const gun = gunPort({ at: GUN });
    dark.push(...K.probes(BODY, [-3.72]), ...[1, -1].flatMap(s => vents({ x0: s * 0.44, x1: s * 0.6, z: 1.42, n: 5, gap: 0.062, deep: 0.021, rake: 0.07, skinY: topY })),
      K.blade(0, bottomY(-1.25, 0), -1.25, -1), ...gun.dark); skin.push(...gun.skin, dome({ z: 1.36, r: 0.07, skinY: topY, uv: up }), noseCap({ z: TIP_Z, long: TIP_Z - NOSE_Z, body: BODY, uv: [up, down], plain }));
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });

  const tipY = WY(TIP), tip = p => (out.outerR ? { on: p[0] > 0 ? 'outerR' : 'outerL', at: p } : p);          // (what sits on the tips folds with them)
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE_Y, EXIT_Z - 0.08]], flameWide: 0.72,
    wingtipR: tip([TIP, tipY, 1.9]), wingtipL: tip([-TIP, tipY, 1.9]),
    lights: { right: tip([TIP - 0.02, tipY, 1.45]), left: tip([-TIP + 0.02, tipY, 1.45]), tail: [0, 0.5 + HIGH_TOP + 0.02, 3.6], beacon: [0, topY(1.05, 0) + 0.04, 1.05] },
    gun: [GUN[0], GUN[1], GUN[2] - 0.03], stores: ['short', 'short', 'short', 'short'],
    rails: RAILS.flatMap(x => { const z = 0.52 * (LE(x) + TE(x)), y = railY(x) - 0.058; return [[x, y, z], [-x, y, z]]; }),
  };
  // ---- for the painter
  const WING = [[1.1, LE(1.1)], [TIP - 0.06, LE(TIP) + 0.2], [TIP - 0.06, TE(TIP) - 0.05], [FOLD, TE(FOLD)], [1.0, TE(1.0)]];
  const TAIL = [[2.13, 0], [3.06, 1.04], [3.68, 1.08], [3.36, 0]];
  out.paint = {
    k: SHEET, fus: BODY.fus, NOSE_Z, TAIL_Z, WING: WING, wingFull: [[0.7, LE(0.7)], ...WING, [0.7, TE(0.7)]], STAB: null,
    TAIL: TAIL, tailFull: [[2.1, -0.1], ...TAIL, [3.36, -0.1]], finMark: { x: 2.95, y: 0.52, sx: 2.75, sy: 0.2, rx: 3.25, ry: 0.88 },
    soot: [[0, TAIL_Z]], mark: { x: 1.62, z: 1.02, tx: 1.62, tz: 1.05 }, well: CAN.well(-2.9, -1.35, 0.04, 8),
    // (what is not plain painted skin, and where the air that comes out leaves its stain: docs/LOOK.md)
    finish: 'smooth', radome: -3.76,
    zones: [
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.72, 3.16], [0.72, 3.16], [0.6, TAIL_Z + 0.03], [-0.6, TAIL_Z + 0.03]] },
      { kind: 'steel', on: 'both', mirror: false, pts: [[GUN[0] - 0.09, GUN[2] - 0.02], [GUN[0] + 0.09, GUN[2] - 0.02], [GUN[0] + 0.09, GUN[2] + 0.13], [GUN[0] - 0.09, GUN[2] + 0.13]] },
    ],
    vents: [...[1, -1].flatMap(s => [[s * 0.3, 2.08, 'top', 0.07]]), [0.12, 2.12, 'bottom', 0.05], [-0.3, -0.33, 'bottom', 0.04]],
    more: [
      { pts: [[FOLD, LE(FOLD)], [FOLD, TE(FOLD)]], mirror: true }, { pts: [[FOLD - 0.1, LE(FOLD - 0.1)], [FOLD - 0.1, TE(FOLD)]], mirror: true },          // the fold, and the rib inside it
      { pts: [[FLAP.a, TE(1.14) - 0.5], [FLAP.b, TE(2.04) - 0.5]], mirror: true }, { pts: [[AILERON.a, TE(2.15) - 0.36], [AILERON.b, TE(2.54) - 0.36]], mirror: true },
      { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true },
      { pts: [[-0.2, LUG_Z - 0.34], [0.2, LUG_Z - 0.34], [0.2, LUG_Z + 0.3], [-0.2, LUG_Z + 0.3]], closed: true },                                             // round the carrying lug
      // the radome's six lightning strips, from the joint nearly to the tip
      ...[0.075, 0.19, 0.29].map(x => ({ pts: [[x * 0.42, -4.17], [x, -3.84]], mirror: true, width: 0.012 })),
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
