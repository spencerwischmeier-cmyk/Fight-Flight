// The TB-12 Wishbone: a twin-boom light fighter: small, the quickest to roll.
// An invented design. A short pod holds the cockpit and one engine, fed by a scoop on each shoulder; two slim booms
// run back from the wing to twin fins, and a tailplane joins the fins high up, clear of the jet, with the elevator
// on it. Ailerons outboard of the booms, flaps inboard, a rudder on each fin, an air brake under the belly.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';

const { DEG, lerp, clamp, uvTop, uvBottom, uvTail } = K;
const gauss = x => Math.exp(-x * x);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);

// ---- the pod
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-5.8, 0.02, 0.02, -0.02, 0.00, 2.0, 0.75],
  [-5.3, 0.14, 0.10, -0.12, -0.01, 2.0, 0.75],
  [-4.5, 0.32, 0.24, -0.30, -0.02, 2.0, 0.80],
  [-3.5, 0.50, 0.38, -0.48, -0.03, 2.1, 0.85],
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
const FIN_Y = 0.02, FIN_H = 1.8, TAILPLANE_S = 1.5, RUDDER = { a: 0.2, b: 1.36 };
const finAt = sign => s => {
  const f = clamp(s / FIN_H, 0, 1), st = { le: [sign * BOOM_X, FIN_Y + s, lerp(3.7, 4.8, f)], te: [sign * BOOM_X, FIN_Y + s, lerp(5.75, 5.95, f)], s };
  st.t = Math.max(0.04, K.chordOf(st) * 0.055);
  return st;
};
const TP_Y = FIN_Y + TAILPLANE_S, TP_Z = [4.55, 5.85], ELEV = 0.6;
const tailplaneAt = x => ({ le: [x, TP_Y, TP_Z[0]], te: [x, TP_Y, TP_Z[1]], t: 0.085, s: x });

// ---- the cockpit
const CAN = K.bubble({ z0: -4.35, z1: -0.9, w: 0.41, h: 0.47, topY });
const GLASS_END = -1.95, BOW_Z = -3.5, HEAD_Z = -2.75;
const HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z];

export function build({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 44, cols: far ? 9 : 25, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: ENGINE_Y, r: 0.46 } });
  const dark = [], lights = [], hinges = {}, drives = {}, out = {};
  const Kc = far ? 2 : 12;
  const keep = (name, part, drive) => {
    skin.push(...part.fixed);
    if (!part.moving) return;
    out[name] = part.moving; hinges[name] = part.hinge; drives[name] = drive; dark.push(...part.dark);
  };

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels that meet inside the boom: flap inboard, aileron outboard.
    // (hinge axes are turned so a positive angle puts the trailing edge DOWN on both sides)
    const inner = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [0.3, BOOM_X] : [0.3, 0.8, BOOM_X], cut: { ...FLAP, frac: () => 0.72 }, uvUp: top, uvDown: bottom });
    const outer = K.flyingSurface({ at: wingAt(s), far, K: Kc, normal: [0, 1, 0], spans: far ? [BOOM_X, TIP_X] : [BOOM_X, 2.6, 3.8, TIP_X - 0.1, TIP_X], cut: { ...AILERON, frac: () => 0.74 }, uvUp: top, uvDown: bottom });
    if (s < 0) { inner.hinge?.axis.negate(); outer.hinge?.axis.negate(); }
    keep('flap' + side, inner, { flap: 32 * DEG, max: 35 * DEG });
    keep('aileron' + side, outer, { roll: -22 * DEG * s, max: 25 * DEG });

    // the boom, and the fin on its end with a rudder below the tailplane
    skin.push(K.pod({ x: s * BOOM_X, y: BOOM_Y, rx: 0.21, ry: 0.25, n: far ? 6 : 12, uvTop, uvBottom, stations: [[-2.45, 0.04], [-2.2, 0.45], [-1.6, 0.9], [-0.8, 1], [1.2, 1], [3.6, 0.82], [5.5, 0.62], [5.95, 0.3], [6.05, 0.04]] }));
    const fin = K.flyingSurface({
      at: finAt(s), far, K: Kc, normal: [s, 0, 0], spans: far ? [-0.2, FIN_H] : [-0.2, 0, 0.8, 1.42, FIN_H],
      cut: { ...RUDDER, frac: st => 1 - lerp(0.72, 0.52, st.s / FIN_H) / K.chordOf(st) },
      uvUp: (x, y, z) => uvTail(z, y - FIN_Y, s > 0, false), uvDown: (x, y, z) => uvTail(z, y - FIN_Y, s < 0, true),
    });
    keep('rudder' + side, fin, { yaw: 24 * DEG, max: 28 * DEG });          // a positive angle puts the trailing edge to the right

    // a scoop on each shoulder of the pod, rounder than a box, sinking back into the body
    const it = K.intake({
      sign: s, centre: [0.64, 0.14], half: [0.21, 0.3], square: 0.6, lean: 0.02, rakeFrom: [0.5, 0.4], rake: [0.5, 0.3], uv: uvTop, n: far ? 6 : 20, probe: far ? 0 : 5,
      outer: far ? [[-1.85, 1.0, 1], [0.5, 0.5, 0]] : [[0.5, 0.5, 0], [-0.3, 0.88, 0], [-1.0, 1.02, 0.3], [-1.5, 1.01, 0.7], [-1.82, 1.0, 1], [-1.89, 0.985, 1], [-1.91, 0.95, 1], [-1.87, 0.9, 1], [-1.7, 0.88, 0.9]],
      duct: far ? [[-1.86, 0.95, 1], [-1.8, 0.03, 1]] : [[-1.7, 0.88, 0.9], [-1.3, 0.84, 0.5], [-0.9, 0.74, 0.2], [-0.6, 0.6, 0], [-0.5, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);

    if (!far) {
      // a slim missile rail on each wingtip, a pylon under each wing, and a light strip on each fin
      skin.push(K.pod({ x: s * (TIP_X + 0.02), y: WING_Y + 0.14, rx: 0.06, ry: 0.075, n: 8, phase: Math.PI / 8, uvTop, uvBottom, stations: [[LE(TIP_X) - 0.55, 0.04], [LE(TIP_X) - 0.3, 1], [TE(TIP_X) + 0.1, 1], [TE(TIP_X) + 0.24, 0.6], [TE(TIP_X) + 0.28, 0.04]] }));
      skin.push(...K.pylon({ x: s * 3.05, y: WING_Y + 0.02, z0: -0.55, z1: 0.5, drop: 0.3, uv: uvBottom }));
      const row = sv => [0.3, 0.46].map(cf => { const st = finAt(s)(sv), p = K.mix3(st.le, st.te, cf); return [p[0] + s * K.halfThick(st, cf), p[1], p[2]]; });
      lights.push(K.strip(row(1.0), row(1.08), [s, 0, 0]));
      const edge = k => [-4.6, -4.3, -4.0].map(z => { const w = BODY.fus(z).w * k; return [s * w, topY(z, s * w), z]; });
      lights.push(K.strip(edge(0.7), edge(0.93), [0, 1, 0]));
    }
  }

  // the tailplane from fin to fin, with one elevator right across it (a positive angle puts its trailing edge down)
  const tp = K.flyingSurface({ at: tailplaneAt, far, K: Kc, normal: [0, 1, 0], spans: [-BOOM_X, BOOM_X], rootWall: true, cut: { a: -BOOM_X + 0.2, b: BOOM_X - 0.2, frac: () => ELEV }, uvUp: top, uvDown: bottom });
  keep('elevator', tp, { pitch: -24 * DEG, max: 28 * DEG });

  // the air brake: a plate under the belly, opening downward about its front edge
  const brake = K.airbrake({ x0: -0.3, x1: 0.3, z0: -0.5, z1: 0.6, skinY: bottomY, up: -1, uv: uvBottom });
  out.brake = brake.moving; hinges.brake = brake.hinge; drives.brake = { brake: 55 * DEG, max: 60 * DEG };
  dark.push(brake.well);

  const nz = K.nozzle({ x: 0, y: ENGINE_Y, start: 1.75, exit: EXIT, r0: 0.5, r1: 0.38, pipeEnd: 0.95, petals: 12, n: far ? 8 : 24, far });
  dark.push(...nz.dark);
  const can = K.canopy({ point: CAN.point, at: CAN.at, z0: CAN.z0, z1: CAN.z1, glassEnd: GLASS_END, bowZ: BOW_Z, rows: far ? 5 : 20, cols: far ? 5 : 17, uvSkin: uvTop, far });
  const c = K.crew({ head: HEAD });
  if (can.fairing) skin.push(can.fairing);
  dark.push(c.visor);
  if (!far) dark.push(K.pitot([0, 0, NOSE_Z], 0.6), K.blade(0, topY(0.9, 0), 0.9, 1), K.blade(0, bottomY(-3.2, 0), -3.2, -1));
  if (!lights.length) lights.push(K.strip([[0.1, topY(-4.4, 0.1), -4.5], [0.1, topY(-4.2, 0.1), -4.2]], [[0.2, topY(-4.4, 0.2), -4.5], [0.2, topY(-4.2, 0.2), -4.2]], [0, 1, 0]));

  Object.assign(out, {
    skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc],
    pilot: c.pilot, seat: c.seat, lights: K.merge(lights), hinges, drives,
  });
  if (can.frame) out.frame = can.frame;

  const tipY = WING_Y + (TIP_X - 0.7) * 0.035;
  out.anchors = {
    eye: new THREE.Vector3(0, HEAD[1] - 0.02, HEAD_Z - 0.33), head: new THREE.Vector3(...HEAD),
    flames: [[0, ENGINE_Y, EXIT - 0.1]], flameWide: 0.5 / 0.66,
    wingtipR: [TIP_X, tipY, 0.6], wingtipL: [-TIP_X, tipY, 0.6],
    lights: { right: [TIP_X + 0.05, tipY + 0.14, LE(TIP_X) - 0.2], left: [-TIP_X - 0.05, tipY + 0.14, LE(TIP_X) - 0.2], tail: [0, TP_Y + 0.05, TP_Z[1]], beacon: [0, topY(0.9, 0) + 0.05, 0.4] },
    gun: [0.22, -0.3, -4.5],
    rails: [[TIP_X + 0.02, tipY + 0.14, LE(TIP_X) - 0.5], [-TIP_X - 0.02, tipY + 0.14, LE(TIP_X) - 0.5], [3.05, WING_Y - 0.36, -1.0], [-3.05, WING_Y - 0.36, -1.0]],
  };
  const WING = [[0.8, LE(0.8)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [BOOM_X, TE(BOOM_X)], [0.8, TE(0.8)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z,
    WING, wingFull: [[0.3, LE(0.3)], ...WING, [0.3, TE(0.3)]],
    STAB: [[0, TP_Z[0]], [BOOM_X, TP_Z[0]], [BOOM_X, TP_Z[1]], [0, TP_Z[1]]], stabHinge: [[0, lerp(TP_Z[0], TP_Z[1], ELEV)], [BOOM_X - 0.2, lerp(TP_Z[0], TP_Z[1], ELEV)]],
    TAIL: [[3.7, 0], [4.8, FIN_H], [5.95, FIN_H], [5.75, 0]], tailFull: [[3.5, -0.2], [3.7, 0], [4.8, FIN_H], [5.95, FIN_H], [5.75, 0], [5.85, -0.2]],
    finMark: { x: 4.75, y: 0.82, sx: 4.7, sy: 0.38, rx: 4.95, ry: 1.25 },
    soot: [[0, 2.2]], mark: { x: 3.5, z: -0.1, tx: 3.5, tz: 0.0 },
    well: CAN.well(-3.7, -2.35),
    more: [
      { pts: [[BOOM_X - 0.21, -1.6], [BOOM_X + 0.21, -1.6], [BOOM_X + 0.17, 3.6], [BOOM_X + 0.13, 5.5], [BOOM_X - 0.13, 5.5], [BOOM_X - 0.17, 3.6]], closed: true, mirror: true },   // the booms
      { pts: [[-0.3, -0.5], [0.3, -0.5], [0.3, 0.6], [-0.3, 0.6]], closed: true },                                            // the air brake (underneath)
    ],
  };
  return out;
}
