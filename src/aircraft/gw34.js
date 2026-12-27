// The GW-34 Riptide: a carrier fighter with bent wings, the calmest of them all when slow. Won, never bought.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js, foes-kit.js and gw34-parts.js):
// an INVERTED GULL wing goes down 14 degrees from the body to a knuckle 2.1 m out and up 11 from there to the tips, so the main
// legs stand short, thick and wide apart under the knuckles; the outer wings fold at a joint that shows, a step ahead of the
// inner ones; a deep belly runs back from one wide crescent of a mouth wrapped under the chin; a V tail of two broad surfaces
// 48 degrees off upright that turn whole; one engine in a long fluted cone. A high canopy over a nose that droops: the pilot sees the deck.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { tipped, tipSpans, fence } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { aerial, scoop, vents } from './vents.js';
import { door } from './ashwing.js';
import * as PIPES from './pipes.js';
import { lampGlass, mouth, diverter, foldJoint, foldPin, strap, patch, ring, slats, flute } from './gw34-parts.js';

const { DEG, lerp } = K;

// ---- the body: deep behind the mouth, then up and in to the one pipe
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-7.7, 0.02, -0.40, -0.44, -0.42, 2.0, 0.65],
  [-7.62, 0.09, -0.335, -0.505, -0.42, 2.0, 0.62],
  [-7.45, 0.18, -0.255, -0.59, -0.42, 2.0, 0.68],
  [-7.0, 0.35, -0.08, -0.74, -0.40, 1.98, 0.88],
  [-6.2, 0.53, 0.17, -0.87, -0.36, 1.95, 1.02],
  [-5.3, 0.69, 0.39, -0.93, -0.32, 1.95, 1.02],
  [-4.3, 0.84, 0.55, -0.97, -0.28, 2.05, 1.00],
  [-3.2, 0.96, 0.65, -1.13, -0.27, 2.2, 0.95],
  [-2.0, 1.05, 0.70, -1.58, -0.28, 2.4, 0.90],
  [-0.5, 1.10, 0.72, -1.68, -0.29, 2.5, 0.85],
  [1.2, 1.10, 0.71, -1.60, -0.27, 2.5, 0.82],
  [3.0, 1.04, 0.69, -1.36, -0.20, 2.4, 0.80],
  [4.6, 0.94, 0.67, -1.05, -0.11, 2.3, 0.78],
  [6.0, 0.83, 0.67, -0.81, -0.03, 2.1, 0.76],
  [6.9, 0.75, 0.69, -0.71, 0.00, 2.0, 0.75],
];
const NOSE_Z = -7.7, TAIL_Z = 6.9, ENGINE_Y = 0, PIPE = { start: 6.62, exit: 7.7, r0: 0.67, r1: 0.48, petals: 14 };
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.2 * F.ramp(-3.4, -1.7, z) * (1 - F.ramp(0.6, 5.4, z)) * F.gauss(x / 0.5) * (1 - Math.pow(xh, 5)), [3.0, 0.57]);
const { topY, bottomY } = BODY;
const CAN = flatScreen(K.hood({ topY, z0: -6.2, z1: -1.3, crown: [-4.02, 1.4], wide: [-4.42, 0.505], end: [-2.95, 1.23, 0.42], lean: 20, bend: 0.9, blunt: 0.95, tail: 0.36 }), { bowZ: -4.8, zF: -5.72, low: 0.18, high: 0.18 });
const EYE = [0, 1.02, -4.31], HEAD = [0, 1.045, -3.96];

// ---- the wing: [metres out, leading edge, trailing edge, height, thickness share]; the outer one a step ahead
const FOLD = 3.3, GAP = 0.07, TIP = 5.8, UP = 101 * DEG;          // (UP: how far the outer wings turn when it is parked: past upright, leaning in over the back)
const INNER = [[0.6, -2.25, 3.2, -0.30, 0.070], [2.1, -0.78, 3.06, -0.674, 0.076], [FOLD, 0.0, 3.0, -0.441, 0.056]];
const OUTER = [[FOLD + GAP, -0.16, 3.0, -0.427, 0.052], [TIP, 1.45, 3.24, 0.045, 0.042]];
const innerAt = sign => F.sections(sign, INNER), outerAt = sign => tipped(F.sections(sign, OUTER), TIP, { run: 0.4, lead: 0.34, trail: 0.05 });
const wingAt = sign => { const a = innerAt(sign), b = outerAt(sign); return s => (s <= FOLD ? a(s) : b(s)); };
const flapFrac = d => st => 1 - d / K.chordOf(st);
const FLAP_IN = { a: 1.34, b: 1.85, frac: flapFrac(0.9) }, FLAP_OUT = { a: 2.25, b: 3.22, frac: flapFrac(0.86) }, AILERON = { a: 3.52, b: 5.34, frac: st => 1 - lerp(0.74, 0.5, (st.s - 3.52) / 1.82) / K.chordOf(st) };
const SLAT_IN = { a: 2.2, b: 3.2, frac: 0.13, under: 0.07, lift: 0.008, thick: 0.012 }, SLAT_OUT = { a: 3.46, b: 5.34, frac: 0.16, under: 0.08, lift: 0.008, thick: 0.012 };
const SPOILER = { a: 2.24, b: 3.16, c0: 0.52, c1: 0.7 };

// ---- the tail: two surfaces 48 degrees off upright. A short root stays with the body; the rest turns whole on one shaft
const CANT = 48 * DEG, TAIL_ROOT = [0.46, 0.36], TAIL_S = 2.72, STUB = 0.33;
const TAIL_LIST = [[-0.2, 3.95, 6.74, 0.055], [0, 4.1, 6.77, 0.06], [TAIL_S, 6.22, 7.62, 0.045]];
const tailAt = sign => tipped(F.finSections(sign, TAIL_ROOT, CANT, TAIL_LIST), TAIL_S, { run: 0.36, lead: 0.42, trail: 0.06 });
const SHAFT_Z = 5.95;
const BRAKE = { z0: 4.05, z1: 5.55, a0: -52 * DEG, a1: -8 * DEG };
const MOUTH = { y: -1.42, half: [0.9, 0.35], smile: 0.5, lip: -4.15 };
const RAILS = [3.85, 4.62];          // (both on the outer wing: the tank hangs inside the fold)
const ROOT = { x0: 1.05, x1: 2.0, ahead: 0.95 };          // the leading edge runs forward into the body in a curve
const GUN = [1.36, -0.485, -2.35];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 11 : 44, bias: 1.42, cols: far ? 9 : 27, capCols: far ? 9 : 49, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.6 } });
  yield;
  const dark = [], lights = [], out = { hinges: {}, drives: {}, materials: {} }, plain = K.GRADE.plain;
  const slatLines = [];

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', inAt = innerAt(s), outAt = outerAt(s);
    // the outer wing folds up on a deck (the input `fold`, never in flight): all that sits on it is gathered in `wing` and rides that
    // one mover; its slat and its aileron turn on it. A friend's shape and the far one have it fixed.
    const folds = !far && !plain, pin = foldPin({ inner: inAt(FOLD), outer: outAt(FOLD + GAP) }), wing = folds ? [] : skin, wingDark = folds ? wing : dark, outer = 'outer' + side;
    if (folds) F.mover(out, outer, new THREE.BufferGeometry(), pin, [0, 0, s], { fold: UP, max: UP + 0.01 });          // (named before what rides on it; its shape comes when all of it is there)
    const riding = (name, geo, o, axis, drive) => (folds ? F.mover(out, name + side, geo, [o.x - pin[0], o.y - pin[1], o.z - pin[2]], axis, { ...drive, parent: outer }) : F.mover(out, name + side, geo, o, axis, drive));
    // the inner wing in two panels (its two flaps have a hinge line each: the wing bends between them), then the outer one
    const parts = far
      ? [['', { at: wingAt(s), spans: [0.6, 2.1, TIP - 0.3, TIP] }]]
      : [['flapIn', { at: inAt, spans: [0.6, 1.0, 1.96, 2.1], cut: FLAP_IN }, { flap: 34 * DEG, max: 36 * DEG }], ['flapOut', { at: inAt, spans: [2.1, 2.16, 3.22, FOLD], cut: FLAP_OUT }, { flap: 34 * DEG, max: 36 * DEG }],
        ['aileron', { at: outAt, spans: [FOLD + GAP, 3.52, 4.4, ...tipSpans(TIP, 0.4)], cut: AILERON, wicks: 3, rootWall: true, k: 12 }, { roll: -s * 20 * DEG, flap: 14 * DEG, max: 30 * DEG }]];
    for (const [name, panel, drive] of parts) {
      const w = F.wingPanel({ sign: s, far, ...panel }), over = name === 'aileron'; (over ? wing : skin).push(...w.fixed);
      if (w.moving) { (over ? wingDark : dark).push(...w.dark); (over ? riding : (n, ...rest) => F.mover(out, n + side, ...rest))(name, w.moving, w.hinge.origin, w.hinge.axis, drive); }
      yield;
    }
    if (!far) {
      skin.push(...K.fillet({ body: BODY, at: K.rooted(inAt, ROOT.x0, ROOT.x1, ROOT.ahead), normal: [0, 1, 0], from: 0.6, r: 0.3, out: 0.3, to: FLAP_IN.a + 0.014, uvUp: F.up, uvDown: F.down }), ...K.rootBlade({ at: inAt, ...ROOT, x0: 0.8, uvUp: F.up, uvDown: F.down }));      // the soft join at the root
      yield;
      for (const [name, S, at] of [['slatIn', SLAT_IN, inAt], ['slatOut', SLAT_OUT, outAt]]) {
        const sl = F.slat({ sign: s, at, ...S });
        const drive = { flap: -18 * DEG, pitch: [0, -5 * DEG], max: 22 * DEG }, o = new THREE.Vector3(...sl.origin);
        if (at === outAt) riding(name, sl.geo, o, sl.axis, drive); else F.mover(out, name + side, sl.geo, o, sl.axis, drive);
        if (s > 0) slatLines.push(sl.line);
      }
      yield;
      // the spoiler: a plate on the inner wing's back, ahead of the flap: it rises on the side the stick leans to, and both with the brake
      { const rows = [0, 0.5, 1].map(t => [0, 0.5, 1].map(u => { const st = inAt(lerp(SPOILER.a, SPOILER.b, u)), c = lerp(SPOILER.c0, SPOILER.c1, t), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }));
        const o = rows[0][1], e = [rows[0][2][0] - rows[0][0][0], rows[0][2][1] - rows[0][0][1], rows[0][2][2] - rows[0][0][2]], d = F.door(rows, [0, 1, 0], F.up, o, { lift: 0.006, thick: 0.014 });
        dark.push(d.well); F.mover(out, 'spoiler' + side, d.panel, o, e.map(v => v * s), { roll: s > 0 ? [0, -32 * DEG] : [32 * DEG, 0], brake: -46 * DEG, max: 50 * DEG }); }
      const j = foldJoint({ sign: s, inner: inAt(FOLD), outer: outAt(FOLD + GAP), folds });
      skin.push(...j.skin); dark.push(...j.dark); wing.push(...j.outer);
      // the knuckle at the bend: a long blister above and below, where the leg is hung and the two spars meet
      const kn = inAt(2.1);
      skin.push(K.pod({ x: s * 2.04, y: kn.le[1] + 0.03, rx: 0.3, ry: 0.25, n: 8, phase: s > 0 ? 0.251 : 0.197, stations: [[-0.95, 0.04], [-0.5, 0.52], [0.2, 0.88], [1.2, 1], [2.1, 0.84], [3.0, 0.45], [3.4, 0.04]], uvTop: F.uvTop, uvBottom: F.uvBottom }));
      if (!plain) {
        // strength made visible: two spar straps bolted along the inner wing's back, over the bend and out to the fold
        skin.push(...strap({ at: inAt, s0: 1.42, s1: 3.2, bend: 2.1, c0: 0.2, c1: 0.255 }), ...strap({ at: inAt, s0: 1.42, s1: 3.2, bend: 2.1, c0: 0.445, c1: 0.49 }));
        skin.push(...ring([s * 2.04, kn.le[1] - 0.215, 0.35]));
        // the jacks of flap and aileron in their fairings under the wing
        for (const [x, at, back] of [[3.12, inAt, 0.86], [4.24, outAt, 0.68]]) { const z = at(x).te[2] - back; (at === outAt ? wing : skin).push(K.fairing({ x: s * x, z0: z - 0.95, z1: z - 0.03, rx: 0.055, ry: 0.085, skinY: K.under(at), up: -1, uv: F.uvBottom, n: 6, rows: 6 })); }
        // a gun in each wing's root: the sleeve in the leading edge, the barrel's end out of it
        skin.push(K.pod({ x: s * GUN[0], y: GUN[1], rx: 0.085, ry: 0.085, n: 8, stations: [[GUN[2] + 0.1, 0.72], [GUN[2] + 0.35, 1], [GUN[2] + 1.0, 0.9], [GUN[2] + 1.6, 0.05]], uvTop: F.uvTop, uvBottom: F.uvBottom }));
        dark.push(F.barrel(s * GUN[0], GUN[1], GUN[2] - 0.12, GUN[2] + 0.2, 0.036, 8), F.barrel(s * GUN[0], GUN[1], GUN[2] + 0.09, GUN[2] + 0.12, 0.06, 10));
        // the back: louvres and a cooling scoop each side of the spine; below: the engine's doors, the guides the hook lies between
        dark.push(...vents({ x0: s * 0.3, x1: s * 0.62, z: 3.55, n: 4, gap: 0.13, deep: 0.05, rake: 0.16, skinY: topY }), ...slats(BODY, { z: -1.95, n: 4, a0: s > 0 ? 22 : 158, a1: s > 0 ? 33 : 147 }));
        const sc = scoop({ x: s * 0.46, z: 2.1, long: 0.8, wide: 0.1, high: 0.11, skinY: topY, uv: (x, y, z) => F.uvTop(x, z), n: 6 }); skin.push(...sc.skin); dark.push(...sc.dark);
        for (const [z0, z1] of [[3.3, 4.7], [4.76, 6.2]]) skin.push(...door({ sign: s, x0: 0.2, x1: 0.52, z0, z1, body: BODY, uv: F.uvBottom }));
        skin.push(K.fairing({ x: s * 0.13, z0: 4.8, z1: 6.85, rx: 0.03, ry: 0.055, skinY: bottomY, up: -1, uv: F.uvBottom, n: 4, rows: 6 }));
      }
      if (!plain) wing.push(lampGlass(s * (TIP - 0.012), 0.045, 2.02, 2.32));
      wing.push(fence({ at: outAt, s: 5.16, to: 0.5, high: 0.12, uv: F.up }));
      for (const x of RAILS) { const st = wingAt(1)(x), z = st.le[2] + (x < FOLD ? 0.05 : -0.2); (x < FOLD ? skin : wing).push(...F.rail(s * x, st.le[1] - st.t * 0.4, z, z + 1.9)); }
      if (folds) { out[outer] = K.merge(wing); out[outer].translate(-pin[0], -pin[1], -pin[2]); }
      yield;
    }

    // the tail
    const at = tailAt(s), paint = { uvUp: (x, y, z) => F.uvTail(z, at.up(x, y), s > 0, false), uvDown: (x, y, z) => F.uvTail(z, at.up(x, y), s < 0, true) };
    const o = at(STUB - 0.002), d = [Math.sin(CANT) * s, Math.cos(CANT), 0], hang = [o.le[0], o.le[1], SHAFT_Z];
    const moving = K.merge(K.flyingSurface({ at, far, K: far ? 2 : 11, normal: at.normal, rootWall: true, wicks: 2, spans: far ? [-0.1, TAIL_S] : [STUB - 0.002, 1.2, 1.9, ...tipSpans(TAIL_S, 0.36)], ...paint }).fixed);
    moving.translate(-hang[0], -hang[1], -hang[2]);
    F.mover(out, 'tail' + side, moving, hang, d, { yaw: 17 * DEG, pitch: -s * 15 * DEG, roll: -4 * DEG, max: 24 * DEG });
    yield;
    if (!far) {
      const root = K.flyingSurface({ at, K: 13, normal: at.normal, spans: [-0.2, STUB], ...paint });
      // (round 20: it turns on the root's own end, two millimetres into it, and the joint is ink: three centimetres apart, the slot was a black dashed line at the foot of each tail)
      if (!plain) dark.push(K.inked([paint.uvUp, paint.uvDown].map((uv, i) => ({ uv: [0.02, 0.2, 0.45, 0.7, 0.98].map(c => { const st = at(STUB), q = K.mix3(st.le, st.te, c), h = (i ? -1 : 1) * K.halfThick(st, c); return uv(q[0] + at.normal[0] * h, q[1] + at.normal[1] * h, q[2] + at.normal[2] * h); }), w: 0.024, kind: 'end' }))));
      skin.push(...root.fixed, ...K.fillet({ body: BODY, at, normal: at.normal, from: -0.2, r: 0.2, out: 0.16, to: STUB - 0.02, K: 13, uvUp: F.up, uvDown: F.up }));
      // the drum its shaft runs in, half sunk in the root
      if (!plain) skin.push(K.pod({ x: hang[0], y: hang[1], rx: 0.1, ry: 0.1, n: 8, stations: [[SHAFT_Z - 0.62, 0.05], [SHAFT_Z - 0.35, 0.75], [SHAFT_Z, 1], [SHAFT_Z + 0.4, 0.75], [SHAFT_Z + 0.8, 0.05]], uvTop: F.uvTop, uvBottom: F.uvTop }));
      yield;
      // the air brakes: a thick door on each flank under the tail, hinged at its front edge
      const rows = Array.from({ length: 6 }, (_, i) => { const z = lerp(BRAKE.z0, BRAKE.z1, i / 5); return Array.from({ length: 6 }, (_, k) => { const x = s * BODY.fus(z).w * Math.cos(lerp(BRAKE.a0, BRAKE.a1, k / 5)); return [x, bottomY(z, x), z]; }); });
      const nm = (() => { const m = K.bodyNormal(BODY, 4.8, lerp(BRAKE.a0, BRAKE.a1, 0.5)); return [m[0] * s, m[1], m[2]]; })(), p = rows[0][0], q = rows[0][5], mid = K.mix3(p, q, 0.5);
      const br = F.door(rows, nm, F.down, mid, { lift: 0.008, thick: 0.03 });
      dark.push(br.well); F.mover(out, 'brake' + side, br.panel, mid, [q[0] - p[0], q[1] - p[1], q[2] - p[2]], { brake: s * 52 * DEG, max: 56 * DEG });
      lights.push(F.bodyStrip(BODY, s, -6.55, -5.95, 0.8, 0.86), F.bodyStrip(BODY, s, 3.0, 3.6, 0.88, 0.91));          // (none on the tail: it turns, and the lights are one fixed piece)
    }
  }

  // the mouth, and the belly that is its trunk
  yield;
  const m = mouth({
    body: BODY, ...MOUTH, uv: F.uvBottom, n: far ? 10 : 40, probe: far ? 0 : 5,
    rows: far ? [[-1.2, 1, 0], [MOUTH.lip, 1, 1]] : [[-0.3, 1, 0], [-0.9, 1, 0], [-1.6, 1, 0], [-2.3, 1, 0.2], [-3.0, 1.01, 0.6], [-3.6, 1.015, 1], [-4.0, 1.005, 1], [-4.13, 0.985, 1], [MOUTH.lip, 0.955, 1], [-4.11, 0.92, 1], [-3.9, 0.9, 1]],
    duct: far ? [[MOUTH.lip + 0.02, 0.97, 1], [MOUTH.lip + 0.1, 0.03, 1]] : [[-3.9, 0.9, 1], [-3.45, 0.85, 0.7], [-3.05, 0.7, 0.4], [-2.8, 0.5, 0.2], [-2.75, 0.03, 0]],
  });
  skin.push(...m.skin); dark.push(...m.dark);
  yield;
  if (!far) { const d = diverter({ body: BODY, z: MOUTH.lip, wide: 0.7, uv: F.uvBottom }); skin.push(...d.skin); dark.push(...d.dark); }

  yield;
  // (the long fluted cone: the shared one of pipes.js where it is there, else the kit's petals pressed into waves)
  const raw = K.nozzle({ x: 0, y: ENGINE_Y, ...PIPE, pipeEnd: 5.7, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, ENGINE_Y), n: far ? 8 : 28, far }), fluted = far ? null : PIPES.petalled?.(raw, { x: 0, y: ENGINE_Y, ...PIPE, kind: 'fluted' }), nz = fluted ?? raw;
  dark.push(...nz.dark);
  if (!far && !plain && !fluted) flute(nz.shell, { x: 0, y: ENGINE_Y, z0: PIPE.start + 0.45, z1: PIPE.exit, count: PIPE.petals, deep: 0.05 });
  yield;
  const can = pane({ hood: CAN, bow: 0.05, hoop: 0.04, solid: 0.011, post: 0.026, seal: 0.066, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (!far) {
    skin.push(can.fairing);
    // the refuelling probe's long fairing on the right of the nose, its tip bare
    const probe = { x: 0.575, y: 0.11, rx: 0.1, ry: 0.1, stations: [[-6.3, 0.3], [-6.1, 0.62], [-5.5, 0.95], [-4.4, 1], [-3.2, 0.8], [-2.2, 0.05]] };
    skin.push(K.pod({ ...probe, n: 8, uvTop: F.uvTop, uvBottom: F.uvTop }));
    dark.push(K.flat(new THREE.ConeGeometry(0.03, 0.09, 8).rotateX(-Math.PI / 2).translate(0, -0.42, -7.72)), F.barrel(0.575, 0.11, -6.62, -6.26, 0.026, 8), F.barrel(0.575, 0.11, -6.7, -6.6, 0.04, 8), ...K.probes(BODY, [-6.9]), K.blade(0, topY(-0.4, 0), -0.4, 1), K.blade(0, bottomY(-5.2, 0), -5.2, -1));
    if (!plain) {
      // the fuel dump's pipe over the cone, with the tail lamp under its end; the kick-in steps up to the cockpit on the left
      const dump = { x: 0, y: 0.76, rx: 0.07, ry: 0.08, stations: [[4.9, 0.05], [5.6, 0.7], [6.6, 1], [7.36, 0.72]] };
      skin.push(K.pod({ ...dump, n: 8, uvTop: F.uvTop, uvBottom: F.uvTop })); dark.push(F.barrel(0, 0.76, 7.3, 7.5, 0.032, 8), F.barrel(0, 0.76, 7.355, 7.365, 0.05, 10));
      for (const [z, a] of [[-4.75, 178], [-4.35, 196], [-4.75, 212]]) dark.push(patch(BODY, z, z + 0.17, a, a + 5));
      dark.push(...slats(BODY, { z: 0.95, n: 3, gap: 0.13, wide: 0.06, a0: 70, a1: 80 }), aerial('puck', 2.75, topY));          // (one side only: a pair of them with the aerial between looked back at you like a face)
    }
    out.frame = can.frame; out.seat = K.merge([c.seat, ...(can.struts ?? [])]); out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });

  const tipZ = wingAt(1)(TIP - 0.1).te[2], ride = (side, at) => (out.hinges['outer' + side] ? { on: 'outer' + side, at } : at);
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE_Y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66,
    wingtipR: ride('R', [TIP, 0.045, tipZ - 0.15]), wingtipL: ride('L', [-TIP, 0.045, tipZ - 0.15]),
    lights: { right: ride('R', [TIP + 0.02, 0.045, 2.2]), left: ride('L', [-TIP - 0.02, 0.045, 2.2]), tail: [0, 0.76, 7.52], beacon: [0, topY(0.9, 0) + 0.05, 0.9] },
    gun: [GUN[0], GUN[1], GUN[2] - 0.15],
    mist: [{ wing: [[1.1, -1.8], [2.1, -0.78], [2.1, 3.06], [1.1, 3.16]], y: -0.42, rise: -0.25 }, { wing: [[2.1, -0.78], [TIP, 1.45], [TIP, 3.24], [2.1, 3.06]], y: -0.674, rise: 0.194 }],
    rails: RAILS.flatMap(x => { const st = wingAt(1)(x), z = st.le[2] + (x < FOLD ? 0.05 : -0.2) + 0.95, y = st.le[1] - st.t * 0.4 - 0.306; return x > FOLD ? [ride('R', [x, y, z]), ride('L', [-x, y, z])] : [[x, y, z], [-x, y, z]]; }).sort((a, b) => Math.abs((b.at ?? b)[0]) - Math.abs((a.at ?? a)[0])),
  };
  const WING = [[1.05, -2.5], [TIP - 0.05, 1.42], [TIP - 0.05, 3.2], [2.1, 3.06], [1.0, 3.16]], T = TAIL_LIST;
  const TAIL = [[T[1][1] + 0.25, STUB], [T[2][1], TAIL_S], [T[2][2], TAIL_S], [T[1][2] + 0.08, STUB]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.6, -2.25], ...WING, [0.6, 3.2]],
    STAB: null, TAIL, tailFull: [[T[0][1], -0.2], ...TAIL, [T[0][2], -0.2]], finMark: { x: 6.2, y: 1.35, sx: 5.9, sy: 0.62, rx: 6.62, ry: 2.15 },
    soot: [[0, 6.8]], mark: { x: 4.45, z: 1.7, tx: 4.45, tz: 1.75 }, well: CAN.well(-5.3, -3.2, 0.02, 8),
    // what each part of the skin is (docs/LOOK.md): thick plates and big bolts; a matt nose; anti-slip black on the wings' roots; the burnt tail
    finish: 'armoured', radome: -6.72,
    zones: [
      { kind: 'walk', on: 'top', pts: [[1.2, -1.25], [1.74, -0.7], [1.74, 1.95], [1.2, 1.95]] },
      { kind: 'titanium', on: 'both', mirror: false, from: [0, 7.4], pts: [[-0.86, 6.02], [0.86, 6.02], [0.8, 6.95], [-0.8, 6.95]] },
      { kind: 'steel', on: 'bottom', mirror: false, pts: [[-0.07, 5.1], [0.07, 5.1], [0.07, 6.7], [-0.07, 6.7]] },          // (where the hook's shank has rubbed the paint off between its guides)
      { kind: 'soot', on: 'bottom', mirror: false, from: [0, 4.9], pts: [[-0.16, 4.9], [0.16, 4.9], [0.55, 6.9], [-0.55, 6.9]] },
      { kind: 'soot', on: 'both', from: [GUN[0], GUN[2]], pts: [[1.2, -2.3], [1.52, -2.1], [1.85, 0.3], [1.2, 0.3]] },
    ],
    vents: [[0.46, 4.02, 'top', 0.32], [0.5, 2.9, 'top', 0.2], [0.36, 6.2, 'bottom', 0.3], [2.04, 2.6, 'bottom', 0.4], [1.0, 3.2, 'bottom', 0.3], [3.33, 2.7, 'both', 0.1]].flatMap(v => (v[2] === 'both' ? [[v[0], v[1], 'top', v[3]], [v[0], v[1], 'bottom', v[3]]] : [v])),
    more: [
      { pts: [[FOLD - 0.012, -0.08], [FOLD - 0.012, 2.98]], mirror: true }, { pts: [[FOLD + GAP + 0.012, -0.14], [FOLD + GAP + 0.012, 2.98]], mirror: true },          // the fold: the edge of each half
      ...slatLines.map(pts => ({ pts, mirror: true })),
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
