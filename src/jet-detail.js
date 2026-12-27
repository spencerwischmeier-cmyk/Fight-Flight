// The first jet, built in detail from the airframe kit (src/airframe-kit.js). The same invented design and the
// same size as the one in src/jet-shape.js, with the things that make an aircraft read as built rather than
// moulded: control surfaces that are separate pieces with a hinge gap, closed tips, intakes with a lip and a duct,
// jet pipes with petals that you can look down, a canopy with a frame and a pilot under it, and small things
// that give the eye a sense of size.
//
// Nothing uses this file yet: docs/MODELS-PLAYER.md says what it returns and how to switch the game over to it.
// The design numbers are the first jet's, copied from src/jet-shape.js so this file does not break while that one
// is being changed; tools/jetdetailtest.node.mjs fails if the two ever drift apart.
import * as THREE from 'three';
import { boatTail } from './aircraft/boattail.js';
import { finTip, stabTip, FIN_CUT, STAB_CUT, underside } from './aircraft/ashwing.js';
import { dispenser } from './aircraft/trim.js';
import { GRADE, whole, DEG, lerp, clamp, mix3, surface, merge, makeBody, fuselage, fillet, flyingSurface, taper, halfThick, chordOf, pod, podJoin, intake, nozzle, edgeOf, hood, canopy, crew, pitot, blade, assemble, launcher, fairing, bodyStrip, probes, louvres, muzzle } from './airframe-kit.js';
import { boxRamp } from './aircraft/boxmouth.js';

const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- the design: fuselage sections and the outlines seen from above (the same numbers as src/jet-shape.js)
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.2, 0.02, -0.12, -0.16, -0.14, 2.0, 0.75],
  [-9.6, 0.22, 0.05, -0.28, -0.11, 2.0, 0.75],
  [-8.6, 0.49, 0.26, -0.45, -0.08, 1.9, 0.80],
  [-7.4, 0.71, 0.41, -0.58, -0.06, 1.8, 0.85],
  [-6.2, 0.87, 0.50, -0.69, -0.05, 1.7, 0.95],
  [-4.6, 1.12, 0.60, -0.80, -0.02, 1.7, 1.00],
  [-3.2, 1.56, 0.68, -0.88, 0.02, 2.0, 1.10],
  [-1.6, 2.05, 0.72, -0.92, 0.05, 2.4, 1.25],
  [0.5, 2.32, 0.72, -0.92, 0.06, 2.6, 1.30],
  [3.0, 2.38, 0.66, -0.88, 0.06, 2.6, 1.30],
  [5.5, 2.30, 0.56, -0.80, 0.05, 2.6, 1.30],
  [7.4, 2.08, 0.46, -0.76, 0.04, 2.6, 1.10],
  [8.5, 1.84, 0.41, -0.73, 0.03, 2.8, 0.90],
];
export const NOSE_Z = -10.2, TAIL_Z = 8.5, ENGINE_X = 1.02, ENGINE_Y = 0.02;
const BODY = makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return (0.34 * ramp(0.4, 4.5, z) + 0.12 * ramp(5.2, 8.1, z)) * gauss((Math.abs(x) - ENGINE_X) / 0.6) * keep          // the two engine humps
    + 0.26 * ramp(-3.9, -1.8, z) * (1 - ramp(-1.2, 3.2, z)) * gauss(x / 0.5) * keep;      // the spine behind the canopy
});
export const fus = BODY.fus, topY = BODY.topY, bottomY = BODY.bottomY;

export const WING = [[2.2, -1.6], [6.7, 2.75], [6.52, 4.55], [3.9, 6.9], [2.2, 6.4]];        // x, z
export const STAB = [[1.95, 6.95], [4.55, 9.25], [4.55, 10.2], [1.95, 10.0]];
export const TAIL = [[3.9, 0], [6.7, 2.75], [8.7, 2.75], [8.0, 0]];                         // z, distance up the fin
export const TAIL_ROOT = [1.74, 0.62], TAIL_CANT = 27 * DEG;
export const WINGTIP = new THREE.Vector3(6.6, -0.1, 3.7);
export const STAB_PIVOT = new THREE.Vector3(1.95, 0.02, 8.6);
// (round 23) the tailplanes hang down as the fins lean out: from behind, where he always sees it, an X that no twin-finned aircraft has; level, with these wings, it came near one
const STAB_DROOP = 15 * DEG;      // (at 20 their tips brushed the runway as the nose came up)

// ---- where each surface lands in the paint sheet (unchanged, so today's painter still fits)
export const uvTop = (x, z) => [0.25 + x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvBottom = (x, z) => [0.75 - x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvTail = (z, s, flip, inner) => {
  let u = (z - 3.4) / 5.8;
  if (flip) u = 1 - u;
  return [(inner ? 0.25 : 0) + u * 0.25, 0.76 + (s / 3.1) * 0.23];
};

// ---- the canopy's shape (the kit's hood; the same numbers are in src/jet-shape.js), and where the frame's bow stands
export const CAN = hood({ topY, z0: -6.95, z1: -1.4, crown: [-4.6, 1.16], wide: [-5.0, 0.5], end: [-3.6, 1.06, 0.42], lean: 22, bend: 0.8, blunt: 0.7, tail: 0.36 }), CANOPY_Z = [CAN.z0, CAN.z1], BOW_Z = -5.6;
export const canopyAt = CAN.at, canopyPoint = CAN.point;
export const EYE = new THREE.Vector3(0, 0.84, -5.15);
export const WELL = { z0: -6.0, z1: -4.42, floor: -0.3 };
export const wellHalf = z => canopyAt(z).w - 0.055;
// The camera's eye point sits well forward for the view; the pilot you see from outside sits back against the seat.
export const HEAD = [0, 0.86, -4.8];

// ---- wings, fins and tailplanes: the old outlines, station by station
function wingStation(sign, x) {
  const y = 0.05 - (x - 2.2) * Math.tan(2 * DEG);
  const zl = -1.6 + (x - 2.2) * (2.75 + 1.6) / 4.5, xt = Math.min(x, 6.52);
  const te = xt < 3.9 ? lerp(6.4, 6.9, (xt - 2.2) / 1.7) : lerp(6.9, 4.55, (xt - 3.9) / (6.52 - 3.9));
  const zt = Math.max(zl + 0.2, x > 6.52 ? lerp(4.55, 2.95, (x - 6.52) / 0.18) : te);
  return { le: [sign * x, y, zl], te: [sign * x, y, zt], t: Math.max(0.03, (zt - zl) * lerp(0.036, 0.022, (x - 1.6) / 5.1)), s: x };
}
export const FLAPERON = { a: 4.15, b: 6.15 };          // its inner and outer ends, metres out from the middle
function wing(sign, far) {
  const w = flyingSurface({
    at: x => wingStation(sign, x), far, wicks: 3, K: far ? 2 : 14, normal: [0, 1, 0],
    spans: far ? [1.6, 3.9, 6.52, 6.7] : [1.6, 2.2, 3.05, 3.9, 4.8, 5.7, 6.4, 6.52, 6.7],
    cut: { ...FLAPERON, frac: st => 1 - lerp(1.1, 0.68, (st.s - FLAPERON.a) / (FLAPERON.b - FLAPERON.a)) / chordOf(st) },
    uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvBottom(x, z),
  });
  if (w.hinge && sign < 0) w.hinge.axis.negate();        // both wings: a positive angle puts the trailing edge down
  return w;
}

const finNormal = sign => [Math.cos(TAIL_CANT) * sign, -Math.sin(TAIL_CANT), 0];      // the outward face
function finStation(sign, s) {
  const sx = Math.sin(TAIL_CANT) * sign, sy = Math.cos(TAIL_CANT), f = Math.max(0, s) / 2.75;
  const zl = lerp(3.9, 6.7, f), zt = lerp(8.0, 8.7, f), bx = sign * TAIL_ROOT[0] + sx * s, by = TAIL_ROOT[1] + sy * s;
  return { le: [bx, by, zl], te: [bx, by, zt], t: Math.max(0.03, (zt - zl) * lerp(0.034, 0.024, f)), s };
}
export const RUDDER = { a: 0.35, b: 2.3 };             // its lower and upper ends, metres up the fin
function fin(sign, far) {
  const sx = Math.sin(TAIL_CANT) * sign, sy = Math.cos(TAIL_CANT);
  // (round 17: its foot goes deep enough to meet the falling back all along; the rear half stood a hand above the skin, with no fillet)
  const span = (x, y) => Math.max(-0.3, (x - sign * TAIL_ROOT[0]) * sx + (y - TAIL_ROOT[1]) * sy);
  return flyingSurface({
    at: far ? s => finStation(sign, s) : finTip(s => finStation(sign, s)), far, wicks: 2, K: far ? 2 : 14, normal: finNormal(sign),
    spans: far ? [-0.25, 2.75] : [-0.62, 0, 0.9, 1.8, FIN_CUT, 2.75],
    cut: { ...RUDDER, frac: st => 1 - lerp(1.0, 0.62, st.s / 2.75) / chordOf(st) },
    // text reads left to right on both outer faces, so the right fin's sheet is mirrored
    uvUp: (x, y, z) => uvTail(z, span(x, y), sign > 0, false), uvDown: (x, y, z) => uvTail(z, span(x, y), sign < 0, true),
  });
}

// Tailplanes are built around their own pivot so they can tilt, and closed at both ends.
function stabilator(sign, far) {
  const at = taper({ rootLE: [sign * 1.95, 0.02, 6.95], rootTE: [sign * 1.95, 0.02, 10.0], tipLE: [sign * 4.55, 0.02, 9.25], tipTE: [sign * 4.55, 0.02, 10.2], span: 2.6, thick: [0.034, 0.024] });
  const s = flyingSurface({ at: far ? at : stabTip(at), wicks: far ? 0 : 2, spans: far ? [0, 2.6] : [0, 1.1, STAB_CUT, 2.6], normal: [0, 1, 0], K: far ? 2 : 14, rootWall: true, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvBottom(x, z) });
  const g = merge(s.fixed);
  g.translate(-sign * STAB_PIVOT.x, -STAB_PIVOT.y, -STAB_PIVOT.z); g.rotateZ(-sign * STAB_DROOP);
  return g;
}

// Formation-light strips: thin panels that sit just proud of the skin, on the nose and on the outside of each fin.
function lightStrips() {
  const out = [], LIFT = 0.008, uv = () => [0.5, 0.5];
  for (const s of [1, -1]) {
    out.push(bodyStrip(k => [0, 1, 2, 3, 4].map(i => { const z = lerp(-8.0, -7.05, i / 4), x = s * fus(z).w * k; return [x, topY(z, x), z]; }), 0.78, 0.92));
    const n = finNormal(s);
    const row = st => [0.3, 0.42, 0.54].map(c => { const p = mix3(st.le, st.te, c), h = halfThick(st, c) + LIFT; return [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h]; });
    out.push(surface([row(finStation(s, 2.1)), row(finStation(s, 2.19))], uv, n));
  }
  return merge(out);
}

export const PIPE_END = 7.35, NOZZLE_EXIT = 9.72;
// Places other parts of the game can hang things on.
export const ANCHORS = {
  eye: EYE, head: new THREE.Vector3(HEAD[0], HEAD[1], HEAD[2]),
  wingtipR: WINGTIP, wingtipL: new THREE.Vector3(-WINGTIP.x, WINGTIP.y, WINGTIP.z),
  nozzleR: new THREE.Vector3(ENGINE_X, ENGINE_Y, NOZZLE_EXIT), nozzleL: new THREE.Vector3(-ENGINE_X, ENGINE_Y, NOZZLE_EXIT),
  pipeEndR: new THREE.Vector3(ENGINE_X, ENGINE_Y, PIPE_END), pipeEndL: new THREE.Vector3(-ENGINE_X, ENGINE_Y, PIPE_END),
  pitotTip: new THREE.Vector3(0, 0, NOSE_Z - 0.825),
};
// Lights, gun and missile rails, in the form docs/AIRCRAFT.md asks of every aircraft (round 5): each sits on a
// piece of the shape. The navigation lights are on the noses of the wingtip rails, the tail light on the body's
// end between the fins, the beacon on the spine; the gun's muzzle is at the front of the blister on the right
// shoulder; missiles leave from the wingtip rails and from the weapon bay between the intakes (BAY, cut and built in
// src/aircraft/gear.js), where two hang side by side.
export const GUN = { x: 0.95, z0: -4.7, z1: -3.1 }, BAY = { x0: -0.6, x1: 0.6, z0: -3.4, z1: 1.05, deep: 0.68 };
const inBay = s => ({ at: [s * 0.3, -0.37, -1.2], bay: true, leave: [s * 0.3, -1.5, -1.6] });
Object.assign(ANCHORS, {
  lights: { right: [6.62, -0.124, 2.22], left: [-6.62, -0.124, 2.22], tail: [0, topY(8.3, 0) + 0.03, 8.4], beacon: [0, topY(2.2, 0) + 0.05, 2.2] },
  gun: [GUN.x, topY(GUN.z0 + 0.12, GUN.x) + 0.035, GUN.z0 + 0.1],
  rails: [[6.6, -0.24, 2.3], [-6.6, -0.24, 2.3], inBay(1), inBay(-1)],
});

// Everything, as separate pieces. With { far: true } it is the same jet in about 600 triangles, for a long way off:
// the same named parts as the old builder and nothing that moves except the tailplanes.
export function* detailSteps(opts = {}) {
  const far = !!opts.far;
  const skin = fuselage(BODY, { rings: far ? 10 : 49, cols: far ? 9 : 27, capCols: far ? 9 : 65, uvTop, uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.6 } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], hinges = {}, moving = {};
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    for (const [name, part] of [['flaperon', wing(s, far)], ['rudder', fin(s, far)]]) {
      skin.push(...part.fixed);
      if (!part.moving) continue;
      moving[name + side] = part.moving; hinges[name + side] = part.hinge; dark.push(...part.dark);
    }
    if (!far) {
      // where the wing and the fin grow out of the body: a soft join, in the body's own paint
      skin.push(...fillet({ body: BODY, at: x => wingStation(s, x), normal: [0, 1, 0], from: 1.6, r: 0.34, out: 0.42, to: FLAPERON.a - 0.1, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvBottom(x, z) }));
      skin.push(...fillet({ K: 14, M: 3, body: BODY, at: h => finStation(s, h), normal: finNormal(s), from: -0.62, r: 0.2, out: 0.24, to: RUDDER.a - 0.03, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvTop(x, z) }));
      // short booms that carry the tailplanes past the engines, and a slim rail that finishes each raked wingtip
      const boom = { x: s * 1.95, y: 0.07, rx: 0.35, ry: 0.22, stations: [[4.6, 0.03], [5.6, 0.55], [6.7, 0.95], [7.4, 1], [8.4, 1], [9.3, 1], [9.75, 0.4], [9.86, 0.03]] };
      skin.push(pod({ ...boom, n: 9, uvTop, uvBottom }), ...podJoin({ ...boom, M: 2, body: BODY, inner: s > 0 ? 180 : 0, uv: (x, y, z) => (y > 0.03 ? uvTop : uvBottom)(x, z) }));
      skin.push(...launcher({ x: s * 6.615, y: -0.124, w: 0.088, h: 0.09, z0: 2.15, z1: 5.12, uv: uvBottom, uvOn: uvTop }));
    }
    // air intakes: slanted boxes under the body's sharp edge, whose cheeks stand out past it ahead of the wing and whose trunks sink back into the belly ahead of the wheels
    // (round 22: they lay under the belly, half inside it: from anywhere but below a black rag of a slit, and the first jet everybody flies)
    const mouth = { centre: [1.8, -0.47], half: [0.46, 0.46], square: 0.24, lean: 0.12, rakeFrom: [1.34, -0.01], rake: [0.62, 0.55] };
    yield;
    const it = intake({
      sign: s, ...mouth, join: far ? null : { body: BODY, inner: 180, r: 0.13 }, uv: uvBottom, n: far ? 6 : 22, probe: far ? 0 : 5,
      outer: far ? [[-3.5, 1.0, 1], [0.9, 0.5, 0]] : [[2.3, 0.03, 0], [1.1, 0.58, 0], [-0.3, 0.92, 0], [-1.7, 1.01, 0.4], [-2.8, 1.02, 0.85], [-3.4, 1.0, 1], [-3.48, 0.985, 1], [-3.5, 0.96, 1], [-3.46, 0.925, 1], [-3.3, 0.91, 0.95]],
      duct: far ? [[-3.48, 0.93, 1], [-3.4, 0.03, 1]] : [[-3.3, 0.91, 0.95], [-2.6, 0.86, 0.5], [-1.9, 0.76, 0.2], [-1.3, 0.62, 0], [-1.2, 0.03, 0]],
    });
    if (!far) { const wall = boxRamp({ body: BODY, sign: s, box: mouth, lip: -3.5, uv: uvBottom }); skin.push(...wall.skin); dark.push(...wall.dark); }
    skin.push(it.skin); dark.push(it.inside);
    yield;
    const nz = nozzle({ x: s * ENGINE_X, y: ENGINE_Y, start: 8.2, exit: NOZZLE_EXIT, r0: 0.66, r1: 0.5, pipeEnd: PIPE_END, tail: TAIL_Z, skin: edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 24, far });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    hinges['stab' + side] = { origin: new THREE.Vector3(s * STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z), axis: new THREE.Vector3(Math.cos(STAB_DROOP), -s * Math.sin(STAB_DROOP), 0) };
  }
  yield;
  const can = canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.036, slant: 0.22, paintFrom: -2.05, paintOut: 0.24, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  const out = { canopy: can.glass, stabR: stabilator(1, far), stabL: stabilator(-1, far), discs, hinges, anchors: ANCHORS };
  if (!far) skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.66, r1: 0.5, start: 8.2, exit: NOZZLE_EXIT, z0: TAIL_Z, z1: 9.6, wide: 0.44, uvTop, uvBottom }));      // the body closing between the two pipes
  if (!far) {
    const c = crew({ head: HEAD, hood: CAN });
    skin.push(can.fairing);
    dark.push(...probes(BODY, [-8.3]), ...muzzle({ x: GUN.x, y: topY(GUN.z0 + 0.15, GUN.x) + 0.02, z: GUN.z0 + 0.14, r: 0.027, skinY: topY }),
      ...[1, -1].flatMap(s => louvres({ x0: s * (ENGINE_X - 0.3), x1: s * (ENGINE_X + 0.3), z: 5.4, rake: 0.15, skinY: topY })), pitot([0, -0.14, NOSE_Z]), blade(0, topY(1.2, 0), 1.2, 1), blade(0, bottomY(-6.4, 0), -6.4, -1));
    skin.push(fairing({ x: GUN.x, z0: GUN.z0, z1: GUN.z1, rx: 0.1, ry: 0.06, skinY: topY, uv: uvTop, n: 6 }));          // the gun's blister, on the right shoulder (ANCHORS.gun is its muzzle)
    if (!GRADE.plain) dark.push(dispenser({ x: 0.5, z: 3.1 }), dispenser({ x: -0.68, z: 3.1 }));          // (flares, the painter's)
    if (!GRADE.plain) { out.bays = [BAY]; const u = underside({ body: BODY, uv: uvBottom }); skin.push(...u.skin); dark.push(...u.dark); }
    Object.assign(out, moving, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: lightStrips() });
  }
  yield;
  out.skin = merge(skin); out.dark = merge(dark); out.nozzles = merge(noz); out.bores = merge(bores);
  return out;
}
export const buildJetDetail = whole(detailSteps);
export const buildJetFar = () => buildJetDetail({ far: true });

// The pieces put together with every moving part on its hinge: for looking at the model, and the pattern for
// src/jet.js. `pose` turns the moving parts (radians): { flaperon, rudder, stab }.
export const assembleJetDetail = (opts = {}) => assemble(buildJetDetail(opts), opts.pose);
