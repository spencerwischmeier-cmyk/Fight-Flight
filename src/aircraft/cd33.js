// The CD-33 Larkspur (round 15): the light single with the big foreplanes: its nose goes where you look.
// An invented design, and meant to look like no aircraft that ever flew: large cropped foreplanes standing high on the
// shoulders just behind the canopy, each turning whole through 40 degrees and working against the elevons; a low cranked delta
// with a sawtooth at the crank; two fins that stand not on the body but on the wing's own trailing edge, leaning out, each on a
// bulge that holds its rudder's jack; two upright letterbox intakes under the foreplanes, whose trunks become the body; one
// engine in a square-shouldered back end that closes to a round one; two small strakes under it. A frameless canopy with a low
// bow, a sloping spine with a satellite blister, and the refuelling socket's cover on the right shoulder only.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces, cd33-body.js its own ones.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as L from './cd33-body.js';
import * as PIPES from './pipes.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, plate, scoop, vents } from './vents.js';
import { lampGlass } from './gw34-parts.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the body: a short round nose, then from the intakes back a square-shouldered box that carries the foreplanes and the wing
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-6.9, 0.02, -0.205, -0.245, -0.225, 2.0, 0.75],
  [-6.62, 0.17, -0.06, -0.37, -0.21, 2.0, 0.70],
  [-6.1, 0.315, 0.11, -0.47, -0.17, 2.0, 0.74],
  [-5.2, 0.475, 0.29, -0.56, -0.12, 2.1, 0.80],
  [-4.2, 0.585, 0.41, -0.62, -0.05, 2.4, 0.80],
  [-3.2, 0.68, 0.47, -0.68, 0.02, 3.4, 0.62],
  [-2.3, 0.71, 0.48, -0.70, 0.06, 3.6, 0.58],          // (narrow behind the mouth, where the duct runs: the trunk's own skin is what is seen there)
  [-1.7, 0.90, 0.48, -0.73, 0.10, 4.0, 0.54],
  [-1.0, 1.08, 0.48, -0.75, 0.12, 4.4, 0.52],
  [0.5, 1.07, 0.47, -0.76, 0.10, 4.4, 0.52],
  [2.2, 0.94, 0.48, -0.74, 0.07, 4.0, 0.54],
  [3.8, 0.80, 0.52, -0.69, 0.03, 3.6, 0.56],
  [4.9, 0.73, 0.55, -0.61, 0.00, 4.4, 0.50],
  [5.6, 0.675, 0.565, -0.575, 0.00, 4.4, 0.50],
];
const NOSE_Z = -6.9, TAIL_Z = 5.6, SKIRT_Z = 5.92, ENGINE_Y = 0, EXIT = 6.7;
// (the spine: from the canopy's top it slopes down and dies out at the pipe)
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.32 * ramp(-3.0, -1.5, z) * (1 - ramp(-1.3, 5.4, z)) * gauss(x / lerp(0.42, 0.27, ramp(-1.6, 3.2, z))) * (1 - Math.pow(xh, 5)), [3.0, 0.52]);
const { topY, bottomY } = BODY;

// ---- the intakes: upright letterboxes under the foreplanes' roots
const MOUTH = { x: 0.945, y: -0.1, w: 0.195, h: 0.395, r: 0.07 }, MOUTH_Z = -3.15, RAKE = [0.4, 0.42], TRUNK_TO = -0.85;

// ---- the wing: low, 62 degrees of sweep inside, 38 outside, and where they meet the outer panel stands forward: the sawtooth
const ROOT_X = 0.85, CRANK_X = 2.4, TIP_X = 4.4, TOOTH = 0.3, WING_Y = -0.3, FALL = 0.035;
const LE_IN = x => -0.95 + (x - ROOT_X) * Math.tan(62 * DEG), LE_OUT = x => LE_IN(CRANK_X) - TOOTH + (x - CRANK_X) * Math.tan(38 * DEG);
const LE = x => (x < CRANK_X ? LE_IN(x) : LE_OUT(x)), TE = x => 5.0 - (x - ROOT_X) * 0.1;
const wingY = x => WING_Y - (x - ROOT_X) * FALL;
const thick = (st, x) => Math.max(0.05, K.chordOf(st) * lerp(0.046, 0.04, clamp((x - ROOT_X) / (TIP_X - ROOT_X), 0, 1)));
const panelAt = (sign, le) => x => { const st = { le: [sign * x, wingY(x), le(x)], te: [sign * x, wingY(x), TE(x)], s: x }; st.t = thick(st, x); return st; };
const innerAt = sign => panelAt(sign, LE_IN), outerAt = sign => tipped(panelAt(sign, LE_OUT), TIP_X, { run: 0.3, lead: 0.42, trail: 0.05, round: false });
const wingAt = sign => x => (x < CRANK_X ? innerAt(sign) : outerAt(sign))(x);
const wingSkin = up => (z, x) => { const st = wingAt(1)(Math.abs(x)); return st.le[1] + up * K.halfThick(st, clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1)); };
const INBOARD = { a: 1.22, b: 2.33, chord: 0.72 }, OUTBOARD = { a: 2.9, b: 3.98, chord: 0.52 }, SLAT = { a: CRANK_X + 0.05, b: 4.02, frac: 0.14, under: 0.07 };

// ---- the foreplanes: high on the shoulders, thick at the root, turning whole about a pivot a little behind the middle
const FORE = { x0: 1.15, x1: 2.86, y: 0.245, rise: 0.075, le0: -2.5, te0: -0.86, le1: -1.02, te1: -0.22, pivot: -1.55 };
const foreAt = sign => tipped(s => {
  const f = clamp(s / (FORE.x1 - FORE.x0), 0, 1), x = sign * (FORE.x0 + s), y = FORE.y + s * FORE.rise;
  const st = { le: [x, y, lerp(FORE.le0, FORE.le1, f)], te: [x, y, lerp(FORE.te0, FORE.te1, f)], s };
  st.t = K.chordOf(st) * lerp(0.082, 0.042, Math.sqrt(f));
  return st;
}, FORE.x1 - FORE.x0, { run: 0.24, lead: 0.34, trail: 0.02, round: false });

// ---- the fins: on the wing's trailing edge at 60 per cent of the span, leaning out 18 degrees
const FIN = { x: 2.64, h: 1.98, cant: 18 * DEG, le0: 3.42, te0: 5.5, le1: 5.02, te1: 6.08 }, FIN_Y = wingY(FIN.x) + 0.03, RUDDER = { a: 0.3, b: 1.62 };
const finNormal = sign => [sign * Math.cos(FIN.cant), -Math.sin(FIN.cant), 0];             // the face that looks outward
const finAt = sign => tipped(s => {
  const f = s / FIN.h, x = sign * (FIN.x + s * Math.sin(FIN.cant)), y = FIN_Y + s * Math.cos(FIN.cant);
  const st = { le: [x, y, s >= 0 ? lerp(FIN.le0, FIN.le1, f) : FIN.le0 - s * 0.8], te: [x, y, s >= 0 ? lerp(FIN.te0, FIN.te1, f) : FIN.te0 + s * 0.4], s };
  st.t = Math.max(0.035, K.chordOf(st) * 0.052);
  return st;
}, FIN.h, { run: 0.22, lead: 0.4, trail: 0.03, round: false });
const finUV = (s, outer) => (x, y, z) => uvTail(z, Math.max(0, (y - FIN_Y) / Math.cos(FIN.cant)), (s > 0) === outer, !outer);
// the bulge at each fin's foot
const BULGE = s => ({ x: s * FIN.x, y: wingY(FIN.x) - 0.005, rx: 0.115, ry: 0.15, stations: [[2.75, 0.04], [3.05, 0.42], [3.5, 0.8], [4.2, 1], [4.9, 0.98], [5.4, 0.74], [5.72, 0.36], [5.8, 0.06]] });

// ---- two small strakes under the engine
const STRAKE = { x: 0.46, cant: 26 * DEG, h: 0.46 };
const strakeAt = s => tipped(v => {
  const f = clamp(v / STRAKE.h, 0, 1), x = s * (STRAKE.x + v * Math.sin(STRAKE.cant)), y = -0.62 - v * Math.cos(STRAKE.cant);
  return { le: [x, y, lerp(3.55, 4.3, f)], te: [x, y, lerp(5.3, 5.2, f)], s: v, t: lerp(0.05, 0.03, f) };
}, STRAKE.h, { run: 0.12, lead: 0.16, trail: 0.04 });

// ---- the cockpit
const HEAD_Z = -4.02, BOW_Z = -4.72, EYE_Z = HEAD_Z - 0.33;
const CAN = K.hood({ topY, z0: -5.62, z1: -1.3, crown: [-3.72, 0.98], wide: [-4.0, 0.425], end: [-2.78, 0.86, 0.35], lean: 25, bend: 0.8, blunt: 0.75, tail: 0.3 });
const HEAD = [0, topY(HEAD_Z, 0) + 0.235, HEAD_Z];

const BRAKE = { x0: 0.34, x1: 0.68, z0: 2.05, z1: 3.35 }, PIPE = { start: 5.45, r0: 0.55, r1: 0.415, petals: 14, end: 4.6 };

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 12 : 41, cols: far ? 9 : 27, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.5 } });
  yield;
  const plain = K.GRADE.plain, dark = [], lights = [], noz = [], hinges = {}, drives = {}, out = {}, Kc = far ? 2 : 12;
  let slatLine = null;
  const mover = (name, geo, hinge, drive) => { out[name] = geo; hinges[name] = hinge; drives[name] = drive; };
  const keep = (name, part, drive) => { skin.push(...part.fixed); if (part.moving) { mover(name, part.moving, part.hinge, drive); dark.push(...part.dark); } };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the intake and its trunk, which grows into the body's shoulder under the foreplane
    const it = L.trunk({ body: BODY, sign: s, mouth: MOUTH, z: MOUTH_Z, rake: RAKE, to: TRUNK_TO, far });
    skin.push(...it.skin); dark.push(...it.dark);
    yield;

    // the wing in two panels, an elevon on each (a positive angle puts the trailing edge DOWN on both sides)
    const inner = K.flyingSurface({ at: innerAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.6, CRANK_X] : [0.6, 1.05, 1.7, CRANK_X], cut: { ...INBOARD, frac: st => 1 - INBOARD.chord / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: outerAt(s), far, K: Kc, normal: [0, 1, 0], wicks: 3, rootWall: true, spans: far ? [CRANK_X, TIP_X] : [CRANK_X, 2.9, 3.5, ...tipSpans(TIP_X, 0.3, false)], cut: { ...OUTBOARD, frac: st => 1 - OUTBOARD.chord / K.chordOf(st) }, uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('inboard' + side, inner, { pitch: -22 * DEG, flap: 12 * DEG, max: 26 * DEG });
    keep('elevon' + side, outer, { pitch: -12 * DEG, roll: -20 * DEG * s, max: 28 * DEG });
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: innerAt(s), normal: [0, 1, 0], from: 0.6, r: 0.2, out: 0.3, to: INBOARD.a - 0.02, fine: 0.45, lead: 0.07, trail: 0.1, K: Kc, uvUp: top, uvDown: bottom }));

    // the outer panel's leading edge droops for slow flight, and a little in a hard pull (a negative turn takes it forward and down)
    if (!far) { const sl = F.slat({ sign: s, at: outerAt(s), ...SLAT }); mover('slat' + side, sl.geo, { origin: new THREE.Vector3(...sl.origin), axis: new THREE.Vector3(...sl.axis).normalize() }, { flap: -17 * DEG, pitch: [0, -5 * DEG], max: 19 * DEG }); slatLine = sl.line; }

    // the foreplane: its front edge comes UP to raise the nose (a positive turn); on the ground, with the wheels down, it hangs a little
    yield;
    const fp = [s * FORE.x0, FORE.y, FORE.pivot], fw = FORE.x1 - FORE.x0;
    const fore = K.flyingSurface({ at: foreAt(s), spans: far ? [0, fw] : [0, 0.28, 0.75, ...tipSpans(fw, 0.24, false)], normal: [0, 1, 0], K: Kc, wicks: 1, rootWall: true, uvUp: top, uvDown: bottom });
    const sw = K.swing(fore.fixed, fp, [1, 0, 0]);
    mover('foreplane' + side, sw.moving, sw.hinge, { pitch: 16 * DEG, gear: -6 * DEG, brake: -10 * DEG, max: 20 * DEG });
    if (!far) {
      // where it turns: the shoe on the body's side, a finger's width of dark, the shaft; and the bare metal its root's two ends have rubbed
      const root = foreAt(s)(0), shoe = L.shoe({ sign: s, st: { ...root, le: [root.le[0], root.le[1], root.le[2] + 0.22], te: [root.te[0], root.te[1], root.te[2] - 0.12] }, x1: FORE.x0 - 0.018, grow: 0.014, side: it.side });
      skin.push(...shoe.skin); if (!plain) dark.push(...shoe.dark);
      if (!plain) for (const [r0, r1, a, b] of [[0.59, 0.606, -25, 5], [0.62, 0.65, -20, 7], [0.662, 0.67, -27, 3], [0.88, 0.9, 184, 200], [0.915, 0.923, 186, 197]]) skin.push(L.sideArc({ body: BODY, sign: s, z: FORE.pivot, y: FORE.y, r0, r1, a0: a, a1: b, side: it.side, uv: () => [0.605, 0.975] }));
    }

    // the fin, its rudder and the bulge it stands on (a positive angle swings the rudder's trailing edge to the RIGHT)
    const fin = K.flyingSurface({
      at: finAt(s), far, K: far ? 2 : 10, normal: finNormal(s), rootWall: true, wicks: 2, spans: far ? [0, FIN.h] : [-0.06, 0.3, 0.9, ...tipSpans(FIN.h, 0.22, false)],
      cut: { ...RUDDER, frac: st => 1 - lerp(0.62, 0.42, st.s / FIN.h) / K.chordOf(st) }, uvUp: finUV(s, true), uvDown: finUV(s, false),
    });
    keep('rudder' + side, fin, { yaw: 22 * DEG, max: 26 * DEG });
    yield;
    if (!far) {
      const bulge = BULGE(s);
      skin.push(K.pod({ ...bulge, n: 10, uvTop, uvBottom }));
      skin.push(...K.fillet({ body: K.podBody(bulge), at: finAt(s), normal: finNormal(s), from: -0.03, r: 0.09, out: 0.12, to: RUDDER.a - 0.03, K: 10, M: 3, stop: 0.004, uvUp: top, uvDown: top }));
      // the lamp in the bulge's tail; the listening aerial on the fin's rear corner
      if (!plain) {
        const q = finAt(s)(FIN.h - 0.17), n = finNormal(s);
        skin.push(K.pod({ x: q.te[0], y: q.te[1], rx: 0.034, ry: 0.045, n: 8, stations: [[q.te[2] - 0.62, 0.05], [q.te[2] - 0.4, 0.75], [q.te[2] - 0.1, 1], [q.te[2] + 0.1, 0.85], [q.te[2] + 0.16, 0.3]], uvTop, uvBottom: uvTop }));
        const row = v => [0.2, 0.46].map(cf => { const st = finAt(s)(v), e = K.mix3(st.le, st.te, cf), h = K.halfThick(st, cf); return [e[0] + n[0] * h, e[1] + n[1] * h, e[2]]; });
        lights.push(K.strip(row(1.6), row(1.67), n));
      }
      yield;
      if (!plain) skin.push(lampGlass(s * (TIP_X - 0.012), wingY(TIP_X), LE(TIP_X) + 0.58, LE(TIP_X) + 0.86));
      // two pylons under each wing with their rails, and a fairing over each elevon's jack
      skin.push(...K.pylon({ x: s * 3.35, y: wingY(3.35) - 0.03, z0: 2.95, z1: 4.2, drop: 0.26, uv: uvBottom }), ...K.pylon({ x: s * 1.85, y: wingY(1.85) - 0.04, z0: 1.55, z1: 3.0, drop: 0.3, uv: uvBottom }));
      for (const [x, back] of [[1.72, 0.74], [3.62, 0.54]]) skin.push(K.fairing({ x: s * x, z0: TE(x) - back - 0.95, z1: TE(x) - back, rx: 0.055, ry: 0.075, skinY: wingSkin(-1), up: -1, uv: uvBottom, n: 6, rows: 6 }));
      // a light strip along the nose
      lights.push(K.bodyStrip(k => [-5.6, -5.37, -5.13, -4.9].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; }), 0.86, 0.95));
      // a strake under the engine
      const sn = [s * Math.cos(STRAKE.cant), Math.sin(STRAKE.cant), 0];
      skin.push(...K.flyingSurface({ at: strakeAt(s), spans: [-0.12, 0.12, ...tipSpans(STRAKE.h, 0.12)], normal: sn, K: 8, uvUp: bottom, uvDown: bottom }).fixed);
      if (!plain) skin.push(...K.fillet({ body: BODY, at: strakeAt(s), normal: sn, from: -0.12, r: 0.08, K: 8, M: 3, uvUp: bottom, uvDown: bottom }));
    }
  }

  // the back end closes from its square shoulders to the round pipe
  yield;
  if (!far) { const sk = L.skirt({ body: BODY, y: ENGINE_Y, r: PIPE.r0 + 0.018, z0: TAIL_Z, z1: SKIRT_Z }); skin.push(...sk.skin); dark.push(...sk.dark); }
  const pipe = { x: 0, y: ENGINE_Y, start: PIPE.start, exit: EXIT, r0: PIPE.r0, r1: PIPE.r1, petals: PIPE.petals }, kit = K.nozzle({ ...pipe, pipeEnd: PIPE.end, tail: SKIRT_Z, n: far ? 8 : 24, far });
  const nz = far ? kit : PIPES.petalled?.(kit, { ...pipe, kind: 'feathers' }) ?? kit;          // (twenty narrow plates with round ends, where the shared code knows them)
  dark.push(...nz.dark); noz.push(...nz.shell);

  if (!far) {
    // two air brakes on the shoulders either side of the spine, opening upward about their front edges
    for (const s of [1, -1]) {
      const b = K.airbrake({ x0: s > 0 ? BRAKE.x0 : -BRAKE.x1, x1: s > 0 ? BRAKE.x1 : -BRAKE.x0, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop });
      mover('brake' + (s > 0 ? 'R' : 'L'), b.moving, b.hinge, { brake: 52 * DEG, max: 55 * DEG });
      if (!plain) dark.push(b.well);
    }
    yield;
    const low = z => bottomY(z, 0);
    // on the spine the satellite aerial's blister, and behind it a shark's fin; on the right shoulder only, the refuelling socket's cover
    skin.push(K.fairing({ x: 0, z0: -0.35, z1: 1.05, rx: 0.19, ry: 0.085, skinY: topY, uv: uvTop, n: 12, rows: 12 }));
    skin.push(plate({ body: BODY, sign: 1, z0: -0.35, z1: 0.42, a0: 49, a1: 69, proud: 0.016, bevel: 0.022, across: 3, along: 3, uv: uvTop }));
    // the nose's own round tip: polished metal, with the pitot in the middle of it
    // (a friend's shape is thinned, and the thinning would eat its way back from an open end: his nose is closed with a plain point)
    if (plain) skin.push(...[1, -1].map(f => { const w = BODY.fus(NOSE_Z).w, row = Array.from({ length: 27 }, (_, i) => { const x = -w * Math.cos(Math.PI * i / 26); return [x, (f > 0 ? topY : bottomY)(NOSE_Z, x), NOSE_Z]; }); return K.surface([row, row.map(() => [0, -0.225, NOSE_Z - 0.02])], f > 0 ? top : bottom, [0, 0, -1]); }));
    else skin.push(K.pod({ x: 0, y: -0.225, rx: 0.045, ry: 0.04, n: 7, stations: [[-6.945, 0.05], [-6.925, 0.55], [-6.885, 0.92], [-6.8, 1]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] }));
    // the gun: a long low fairing under the left of the nose
    skin.push(K.fairing({ x: -0.41, z0: -4.7, z1: -2.6, rx: 0.105, ry: 0.07, skinY: bottomY, up: -1, uv: uvBottom, n: 8, rows: 10 }));
    if (!plain) {
      // the engine's doors, two a side; scoops that cool the generator; the doors stand a finger's thickness proud
      for (const s of [1, -1]) for (const [z0, z1] of [[2.35, 3.4], [3.45, 4.75]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -80, a1: -52, proud: 0.013, bevel: 0.024, across: 2, along: 2, uv: uvBottom }));
      const sc = scoop({ x: 0.36, z: 3.75, long: 0.5, wide: 0.075, high: 0.08, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      // what the splitter plates have drunk leaves through slats on the trunks; the engine bay breathes through a chevron at the back
      for (const s of [1, -1]) {
        dark.push(...vents({ x0: s * 0.5, x1: s * 0.76, z: -1.02, n: 4, gap: 0.085, deep: 0.036, rake: 0.05, skinY: topY }), ...vents({ x0: s * 0.12, x1: s * 0.4, z: 4.72, n: 3, gap: 0.12, deep: 0.045, rake: -0.16, skinY: topY }));
        // the flares' buckets, in the belly's corners ahead of the strakes
        dark.push(...L.holes({ nx: 6, ny: 3, r: 0.026, face: [0, -1, 0], at: (i, j) => { const x = s * (0.44 + j * 0.062), z = 1.72 + i * 0.066; return [x, bottomY(z, x) - 0.004, z]; } }));
      }
    }
    if (!plain) {          // a heat-seeking eye ahead of the windscreen, a little to the right
    const ball = new THREE.SphereGeometry(0.072, 14, 9); ball.translate(0.13, topY(-5.86, 0.13) + 0.02, -5.86); dark.push(K.flat(ball));
    skin.push(K.fairing({ x: 0.13, z0: -5.86, z1: -5.42, rx: 0.078, ry: 0.058, skinY: topY, uv: uvTop, n: 8, rows: 6 }));
    }
    dark.push(K.pitot([0, -0.225, -6.93], 0.34), ...K.probes(BODY, [-6.12, -5.9]), ...K.muzzle({ x: -0.41, y: bottomY(-4.45, -0.41) - 0.026, z: -4.52, r: 0.03, skinY: bottomY, up: -1 }),
      aerial('shark', 2.75, topY), K.blade(0, low(-3.9), -3.9, -1), K.blade(0, low(0.4), 0.4, -1));
  }

  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.24, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);

  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: nz.bore, discs: [nz.disc], hinges, drives });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat });
  if (lights.length) out.lights = K.merge(lights);

  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, EYE_Z), head: new THREE.Vector3(...HEAD),
    flames: [[0, ENGINE_Y, EXIT - 0.12]], flameWide: PIPE.r0 / 0.66,
    wingtipR: [TIP_X, wingY(TIP_X), TE(TIP_X) - 0.25], wingtipL: [-TIP_X, wingY(TIP_X), TE(TIP_X) - 0.25],
    lights: { right: [TIP_X + 0.02, wingY(TIP_X), LE(TIP_X) + 0.75], left: [-TIP_X - 0.02, wingY(TIP_X), LE(TIP_X) + 0.75], tail: [FIN.x, wingY(FIN.x), 5.84], beacon: [0, topY(2.4, 0) + 0.05, 2.4] },
    gun: [-0.41, bottomY(-4.6, -0.41) - 0.03, -4.65],
    rails: [1, -1].map(s => [s * 3.35, wingY(3.35) - 0.29 - 0.04 - 0.058, 2.55]).concat([1, -1].map(s => [s * 1.85, wingY(1.85) - 0.44 - 0.0, 1.2])),
  };
  const WING = [[1.1, LE(1.1)], [TIP_X, LE_OUT(TIP_X)], [TIP_X, TE(TIP_X)], [CRANK_X, TE(CRANK_X)], [1.1, TE(1.1)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.6, LE(0.6)], [CRANK_X, LE_IN(CRANK_X)], ...WING.slice(1), [0.6, TE(0.6)]],
    STAB: [[FORE.x0, FORE.le0], [FORE.x1, FORE.le1], [FORE.x1, FORE.te1], [FORE.x0, FORE.te0]], stabHinge: [[FORE.x0, FORE.pivot], [FORE.x1, FORE.pivot + 0.6]],
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0]], tailFull: [[FIN.le0, -0.3], [FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0], [FIN.te0, -0.3]],
    finMark: { x: 4.58, y: 0.7, sx: 4.42, sy: 0.3, rx: 4.93, ry: 1.2 }, soot: [[0, TAIL_Z + 0.2]], mark: { x: 3.2, z: 3.1, tx: 3.2, tz: 3.2 },
    well: CAN.well(EYE_Z - 0.75, EYE_Z + 1.2, 0.045, 8),
    more: [
      { pts: [[1.2, LE_IN(1.2) + 0.42], [CRANK_X, LE_IN(CRANK_X) + 0.34]], mirror: true },                              // the leading edge's own hinge line, inside the crank
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),                                                            // ...and the drooping one's rear edge outside it
      { pts: [[CRANK_X, LE_OUT(CRANK_X)], [CRANK_X, TE(CRANK_X)]], mirror: true },                                      // the joint where the outer panel bolts on
      { pts: [[INBOARD.a, TE(INBOARD.a) - INBOARD.chord], [INBOARD.b, TE(INBOARD.b) - INBOARD.chord]], mirror: true },
      { pts: [[OUTBOARD.a, TE(OUTBOARD.a) - OUTBOARD.chord], [OUTBOARD.b, TE(OUTBOARD.b) - OUTBOARD.chord]], mirror: true },
      { pts: [[1.35, 1.35], [2.05, 2.15], [2.05, 3.7], [1.35, 3.7]], closed: true, mirror: true },                      // the tank in the wing, its cover bolted down
      { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true, mirror: true },
      { pts: [[0.1, -5.7], [0.33, -5.7], [0.46, -5.0], [0.36, -5.0]], closed: true, mirror: true },                     // the electronics bay's doors beside the windscreen
      { pts: [[0.55, -2.35], [0.98, -2.35], [0.98, -1.3], [0.55, -1.3]], closed: true, mirror: true },                  // the panel over the duct, off when the foreplane's jack is seen to
      { pts: [[0.2, 3.5], [0.72, 3.5], [0.66, 5.4], [0.2, 5.4]], closed: true, mirror: true },                          // the engine's upper doors
      { pts: [[0.3, 0.7], [0.92, 0.7], [0.9, 1.75], [0.3, 1.75]], closed: true, mirror: true },
      { pts: [[-0.64, 5.05], [0.64, 5.05]] }, { pts: [[-1.05, -0.62], [1.05, -0.62]] }, { pts: [[-1.0, 1.95], [1.0, 1.95]] },      // where the body's lengths are joined
    ],
    // what the painter may use if it knows it: the nose cone's joint, other materials, and where vents leave their stains
    finish: 'smooth', radome: -5.78,
    zones: [
      { kind: 'titanium', on: 'both', pts: [[-0.75, TAIL_Z - 0.32], [0.75, TAIL_Z - 0.32], [0.75, SKIRT_Z + 0.02], [-0.75, SKIRT_Z + 0.02]], mirror: false },
      { kind: 'radome', on: 'fin', pts: [[4.86, FIN.h - 0.26], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [6.0, FIN.h - 0.26]] },
      { kind: 'walk', on: 'top', pts: [[1.12, 1.2], [1.34, 1.35], [1.34, 3.9], [1.12, 3.9]] },
      { kind: 'steel', on: 'bottom', pts: [[-0.52, -5.05], [-0.32, -5.05], [-0.32, -4.3], [-0.52, -4.3]], mirror: false },
      { kind: 'soot', on: 'bottom', pts: [[-0.55, -4.55], [-0.28, -4.55], [-0.24, -3.2], [-0.62, -3.2]], from: [-0.41, -4.6], mirror: false },
    ],
    vents: [[0.63, -0.72, 'top', 0.26], [-0.63, -0.72, 'top', 0.26], [0.26, 5.05, 'top', 0.28], [-0.26, 5.05, 'top', 0.28], [0.36, 4.25, 'top', 0.15], [0, 2.3, 'bottom', 0.05], [0.42, 3.42, 'bottom', 0.06], [-0.42, 3.42, 'bottom', 0.06]],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
