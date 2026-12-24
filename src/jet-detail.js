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
import { DEG, lerp, clamp, mix3, surface, merge, makeBody, fuselage, flyingSurface, taper, halfThick, chordOf, pod, intake, nozzle, canopy, crew, pitot, blade, assemble, pylon, fairing } from './airframe-kit.js';

const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- the design: fuselage sections and the outlines seen from above (the same numbers as src/jet-shape.js)
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.2, 0.02, 0.02, -0.02, 0.00, 2.0, 0.75],
  [-9.6, 0.17, 0.12, -0.13, -0.01, 2.0, 0.75],
  [-8.6, 0.42, 0.27, -0.32, -0.02, 1.9, 0.80],
  [-7.4, 0.66, 0.40, -0.50, -0.03, 1.8, 0.85],
  [-6.2, 0.86, 0.50, -0.66, -0.04, 1.7, 0.95],
  [-4.6, 1.12, 0.60, -0.80, -0.02, 1.7, 1.00],
  [-3.2, 1.56, 0.68, -0.88, 0.02, 2.0, 1.10],
  [-1.6, 2.05, 0.72, -0.92, 0.05, 2.4, 1.25],
  [0.5, 2.32, 0.72, -0.92, 0.06, 2.6, 1.30],
  [3.0, 2.38, 0.66, -0.88, 0.06, 2.6, 1.30],
  [5.5, 2.30, 0.56, -0.80, 0.05, 2.6, 1.30],
  [7.4, 2.08, 0.44, -0.66, 0.04, 2.6, 1.30],
  [8.5, 1.84, 0.34, -0.52, 0.03, 2.6, 1.30],
];
export const NOSE_Z = -10.2, TAIL_Z = 8.5, ENGINE_X = 1.02, ENGINE_Y = 0.02;
const BODY = makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.34 * ramp(0.4, 4.5, z) * gauss((Math.abs(x) - ENGINE_X) / 0.6) * keep          // the two engine humps
    + 0.26 * ramp(-4.6, -2.7, z) * (1 - ramp(-1.2, 3.2, z)) * gauss(x / 0.5) * keep;      // the spine behind the canopy
});
export const fus = BODY.fus, topY = BODY.topY, bottomY = BODY.bottomY;

export const WING = [[2.2, -1.6], [6.7, 2.75], [6.52, 4.55], [3.9, 6.9], [2.2, 6.4]];        // x, z
export const STAB = [[1.95, 6.95], [4.55, 9.25], [4.55, 10.2], [1.95, 10.0]];
export const TAIL = [[3.9, 0], [6.7, 2.75], [8.7, 2.75], [8.0, 0]];                         // z, distance up the fin
export const TAIL_ROOT = [1.74, 0.62], TAIL_CANT = 27 * DEG;
export const WINGTIP = new THREE.Vector3(6.6, -0.1, 3.7);
export const STAB_PIVOT = new THREE.Vector3(1.95, 0.02, 8.6);

// ---- where each surface lands in the paint sheet (unchanged, so today's painter still fits)
export const uvTop = (x, z) => [0.25 + x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvBottom = (x, z) => [0.75 - x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvTail = (z, s, flip, inner) => {
  let u = (z - 3.4) / 5.8;
  if (flip) u = 1 - u;
  return [(inner ? 0.25 : 0) + u * 0.25, 0.76 + (s / 3.1) * 0.23];
};

// ---- the canopy bubble (unchanged), where the glass stops and the painted fairing begins, and the frame's bow
export const CANOPY_Z = [-6.75, -2.35], GLASS_END = -3.75, BOW_Z = -5.72;
export function canopyAt(z) {
  const t = clamp((z - CANOPY_Z[0]) / (CANOPY_Z[1] - CANOPY_Z[0]), 0, 1);
  const rise = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75);
  const w = 0.03 + 0.47 * rise, h = 0.02 + 0.50 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.9);
  return { w, h, base: topY(z, w) - 0.05, mid: topY(z, 0) };
}
export function canopyPoint(z, a) {
  const c = canopyAt(z), s = Math.sin(a);
  return [-c.w * Math.cos(a), lerp(c.base, c.mid, s) + c.h * Math.pow(s, 0.85), z];
}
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
    at: x => wingStation(sign, x), far, K: far ? 2 : 14, normal: [0, 1, 0],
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
  const span = (x, y) => (x - sign * TAIL_ROOT[0]) * sx + (y - TAIL_ROOT[1]) * sy;
  return flyingSurface({
    at: s => finStation(sign, s), far, K: far ? 2 : 14, normal: finNormal(sign),
    spans: far ? [-0.25, 2.75] : [-0.25, 0, 0.9, 1.8, 2.5, 2.75],
    cut: { ...RUDDER, frac: st => 1 - lerp(1.0, 0.62, st.s / 2.75) / chordOf(st) },
    // text reads left to right on both outer faces, so the right fin's sheet is mirrored
    uvUp: (x, y, z) => uvTail(z, span(x, y), sign > 0, false), uvDown: (x, y, z) => uvTail(z, span(x, y), sign < 0, true),
  });
}

// Tailplanes are built around their own pivot so they can tilt, and closed at both ends.
function stabilator(sign, far) {
  const at = taper({ rootLE: [sign * 1.95, 0.02, 6.95], rootTE: [sign * 1.95, 0.02, 10.0], tipLE: [sign * 4.55, 0.02, 9.25], tipTE: [sign * 4.55, 0.02, 10.2], span: 2.6, thick: [0.034, 0.024] });
  const s = flyingSurface({ at, spans: far ? [0, 2.6] : [0, 0.85, 1.75, 2.6], normal: [0, 1, 0], K: far ? 2 : 14, rootWall: true, uvUp: (x, y, z) => uvTop(x, z), uvDown: (x, y, z) => uvBottom(x, z) });
  const g = merge(s.fixed);
  g.translate(-sign * STAB_PIVOT.x, -STAB_PIVOT.y, -STAB_PIVOT.z);
  return g;
}

// Formation-light strips: thin panels that sit just proud of the skin, on the nose and on the outside of each fin.
function lightStrips() {
  const out = [], LIFT = 0.008, uv = () => [0.5, 0.5];
  for (const s of [1, -1]) {
    const rows = [];
    for (let i = 0; i <= 6; i++) { const z = lerp(-8.0, -7.05, i / 6), w = fus(z).w; rows.push([0.78, 0.92].map(k => [s * w * k, topY(z, s * w * k) + LIFT, z])); }
    out.push(surface(rows, uv, [0, 1, 0]));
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
// shoulder; missiles leave from the wingtip rails and from the rail under each wing's pylon.
export const GUN = { x: 0.95, z0: -4.7, z1: -3.1 }, PYLON = { x: 4.6, z0: 2.2, z1: 3.8, drop: 0.32 };
const pylonY = wingStation(1, PYLON.x).le[1] - 0.02;
Object.assign(ANCHORS, {
  lights: { right: [6.62, -0.124, 2.22], left: [-6.62, -0.124, 2.22], tail: [0, topY(8.3, 0) + 0.03, 8.4], beacon: [0, topY(2.2, 0) + 0.05, 2.2] },
  gun: [GUN.x, topY(GUN.z0 + 0.12, GUN.x) + 0.035, GUN.z0 + 0.1],
  rails: [[6.6, -0.24, 2.3], [-6.6, -0.24, 2.3], [PYLON.x, pylonY - PYLON.drop - 0.1, PYLON.z0 - 0.45], [-PYLON.x, pylonY - PYLON.drop - 0.1, PYLON.z0 - 0.45]],
});

// Everything, as separate pieces. With { far: true } it is the same jet in about 600 triangles, for a long way off:
// the same named parts as the old builder and nothing that moves except the tailplanes.
export function buildJetDetail(opts = {}) {
  const far = !!opts.far;
  const skin = fuselage(BODY, { rings: far ? 10 : 60, cols: far ? 9 : 29, capCols: far ? 9 : 81, uvTop, uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.6 } });
  const dark = [], noz = [], bores = [], discs = [], hinges = {}, moving = {};
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    for (const [name, part] of [['flaperon', wing(s, far)], ['rudder', fin(s, far)]]) {
      skin.push(...part.fixed);
      if (!part.moving) continue;
      moving[name + side] = part.moving; hinges[name + side] = part.hinge; dark.push(...part.dark);
    }
    if (!far) {
      // short booms that carry the tailplanes past the engines, and a slim rail that finishes each raked wingtip
      skin.push(pod({ x: s * 2.0, y: 0.02, rx: 0.34, ry: 0.2, uvTop, uvBottom, stations: [[6.25, 0.03], [6.6, 1], [7.4, 1], [8.4, 1], [9.3, 1], [9.75, 0.4], [9.86, 0.03]] }));
      skin.push(pod({ x: s * 6.6, y: -0.124, rx: 0.075, ry: 0.095, n: 8, phase: Math.PI / 8, uvTop, uvBottom, stations: [[2.15, 0.04], [2.5, 1], [4.9, 1], [5.08, 0.6], [5.12, 0.03]] }));
      // a pylon with its launch rail under each wing (ANCHORS.rails says where its missile leaves from)
      skin.push(...pylon({ x: s * PYLON.x, y: pylonY, z0: PYLON.z0, z1: PYLON.z1, drop: PYLON.drop, uv: uvBottom }));
    }
    // air intakes: slanted boxes tucked under the leading-edge extension
    const it = intake({
      sign: s, centre: [1.1, -0.47], half: [0.38, 0.34], rakeFrom: [0.72, -0.13], belly: bottomY, uv: uvBottom, n: far ? 6 : 24, probe: far ? 0 : 4,
      outer: far ? [[-3.55, 1.0, 1], [-0.6, 1.1, 0]] : [[-0.6, 1.1, 0], [-2.0, 1.08, 0.2], [-3.0, 1.03, 0.6], [-3.5, 1.0, 1], [-3.58, 0.985, 1], [-3.6, 0.95, 1], [-3.55, 0.915, 1], [-3.3, 0.9, 0.9]],
      duct: far ? [[-3.54, 0.96, 1], [-3.5, 0.03, 1]] : [[-3.3, 0.9, 0.9], [-2.8, 0.86, 0.6], [-2.3, 0.8, 0.3], [-1.8, 0.7, 0.1], [-1.7, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    const nz = nozzle({ x: s * ENGINE_X, y: ENGINE_Y, start: 8.2, exit: NOZZLE_EXIT, r0: 0.66, r1: 0.5, pipeEnd: PIPE_END, n: far ? 8 : 28, far });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    hinges['stab' + side] = { origin: new THREE.Vector3(s * STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z), axis: new THREE.Vector3(1, 0, 0) };
  }
  const can = canopy({ point: canopyPoint, at: canopyAt, z0: CANOPY_Z[0], z1: CANOPY_Z[1], glassEnd: GLASS_END, bowZ: BOW_Z, rows: far ? 5 : 22, cols: far ? 5 : 19, uvSkin: uvTop, far, topY });
  if (can.floor) dark.push(can.floor);                                   // (the dark floor under the whole of the glass)
  const out = { canopy: can.glass, stabR: stabilator(1, far), stabL: stabilator(-1, far), discs, hinges, anchors: ANCHORS };
  if (!far) {
    const c = crew({ head: HEAD });
    skin.push(can.fairing);
    dark.push(c.visor, pitot([0, 0, NOSE_Z]), blade(0, topY(1.2, 0), 1.2, 1), blade(0, bottomY(-6.4, 0), -6.4, -1));
    skin.push(fairing({ x: GUN.x, z0: GUN.z0, z1: GUN.z1, rx: 0.1, ry: 0.06, skinY: topY, uv: uvTop }));          // the gun's blister, on the right shoulder (ANCHORS.gun is its muzzle)
    Object.assign(out, moving, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: lightStrips() });
  }
  out.skin = merge(skin); out.dark = merge(dark); out.nozzles = merge(noz); out.bores = merge(bores);
  return out;
}
export const buildJetFar = () => buildJetDetail({ far: true });

// The pieces put together with every moving part on its hinge: for looking at the model, and the pattern for
// src/jet.js. `pose` turns the moving parts (radians): { flaperon, rudder, stab }.
export const assembleJetDetail = (opts = {}) => assemble(buildJetDetail(opts), opts.pose);
