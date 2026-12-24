// The FS-17 Switchback: a forward-swept fighter: the tightest turner.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js):
// the wings sweep FORWARD from a root far back on a broad flat body, so the tips lead; foreplanes on the shoulders
// just behind the cockpit tilt whole for pitch; the body's sharp edge runs forward from the wing as a strake; two
// engines side by side breathe through a pair of raked boxes under the belly; two fins lean outward, each with a
// rudder; flaperons on the outer wing roll it; the air brake is a door on the back between the fins.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.8, 0.02, 0.02, -0.02, 0.00, 2.0, 0.75],
  [-9.2, 0.16, 0.12, -0.12, -0.01, 2.0, 0.75],
  [-8.2, 0.40, 0.28, -0.30, -0.02, 1.9, 0.80],
  [-7.0, 0.62, 0.42, -0.50, -0.03, 1.8, 0.85],
  [-5.6, 0.82, 0.54, -0.68, -0.04, 1.7, 0.95],
  [-4.2, 1.02, 0.62, -0.80, -0.03, 1.8, 1.00],
  [-2.8, 1.36, 0.68, -0.86, 0.00, 2.1, 1.15],
  [-1.0, 1.60, 0.70, -0.88, 0.02, 2.5, 1.30],
  [1.5, 1.70, 0.68, -0.88, 0.03, 2.6, 1.30],
  [4.0, 1.72, 0.62, -0.84, 0.03, 2.6, 1.30],
  [6.2, 1.66, 0.52, -0.74, 0.03, 2.6, 1.30],
  [7.6, 1.50, 0.42, -0.60, 0.02, 2.6, 1.30],
  [8.3, 1.40, 0.36, -0.52, 0.02, 2.6, 1.30],
];
const NOSE_Z = -9.8, TAIL_Z = 8.3, ENGINE_X = 0.74, ENGINE_Y = 0, EXIT_Z = 9.45;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return 0.3 * F.ramp(0.6, 4.6, z) * F.gauss((Math.abs(x) - ENGINE_X) / 0.55) * keep            // the two engine humps
    + 0.24 * F.ramp(-4.4, -2.6, z) * (1 - F.ramp(-0.8, 3.0, z)) * F.gauss(x / 0.46) * keep;       // the spine behind the canopy
});
const CAN = F.bubble({ z0: -6.55, z1: -2.25, w: 0.47, h: 0.52, topY: BODY.topY });
const GLASS_END = -3.6, BOW_Z = -5.55, EYE = [0, 0.86, -5.0], HEAD = [0, 0.88, -4.65];

// the wing: the leading edge runs FORWARD 26 degrees from the root to the tip, the trailing edge 47
const wingAt = sign => F.sections(sign, [[1.2, 2.5, 6.05, 0.03, 0.04], [2.7, 1.76, 5.5, 0.03, 0.04], [6.4, -0.05, 1.45, 0.03, 0.032], [6.62, 0.3, 1.2, 0.03, 0.028]]);
const FLAPERON = { a: 3.0, b: 6.15, frac: st => 1 - lerp(0.95, 0.5, (st.s - 3.0) / 3.15) / K.chordOf(st) };
const foreAt = sign => F.sections(sign, [[1.15, -3.25, -1.42, 0.02, 0.045], [3.35, -1.75, -1.05, 0.02, 0.035], [3.45, -1.55, -1.05, 0.02, 0.03]]);
const FORE_PIVOT = [1.35, 0.02, -2.2];
const CANT = 20 * DEG;
const finAt = sign => F.finSections(sign, [1.22, 0.3], CANT, [[-0.3, 4.3, 8.0, 0.045], [0, 4.6, 8.0, 0.045], [2.85, 7.0, 8.85, 0.035], [3.0, 7.4, 8.8, 0.03]]);
const RUDDER = { a: 0.42, b: 2.5, frac: st => 1 - lerp(0.95, 0.55, st.s / 2.85) / K.chordOf(st) };
const BRAKE = { z0: 1.2, z1: 3.4, half: 0.4 };
const RAILS = [3.6, 5.0];

export function build({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 60, cols: far ? 9 : 29, capCols: far ? 9 : 81, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.56 } });
  const dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    const at = wingAt(s);
    const w = F.wingPanel({ sign: s, at, far, spans: [1.2, 1.75, 2.7, 2.85, 3.9, 5.0, 6.25, 6.4, 6.62], cut: FLAPERON });
    skin.push(...w.fixed);
    if (w.moving) { dark.push(...w.dark); F.mover(out, 'flaperon' + side, w.moving, w.hinge.origin, w.hinge.axis, { roll: -s * 19 * DEG, flap: 18 * DEG, max: 28 * DEG }); }
    const f = F.fin({ sign: s, at: finAt(s), far, spans: [-0.3, 0, 0.3, 1.2, 2.0, 2.65, 2.85, 3.0], cut: RUDDER });
    skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 21 * DEG, max: 25 * DEG }); }
    // the foreplane tilts whole: leading edge up to pitch up (a positive turn about +X)
    const pivot = [s * FORE_PIVOT[0], FORE_PIVOT[1], FORE_PIVOT[2]];
    F.mover(out, 'foreplane' + side, F.allMoving({ at: foreAt(s), spans: far ? [1.15, 3.35, 3.45] : [1.15, 1.7, 2.5, 3.35, 3.45], pivot, far }), pivot, [1, 0, 0], { pitch: 18 * DEG, roll: -s * 4 * DEG, max: 24 * DEG });
    // a raked box intake under the belly, faired into it behind
    const it = K.intake({
      sign: s, centre: [0.62, -0.78], half: [0.36, 0.31], rakeFrom: [0.26, -0.47], belly: BODY.bottomY, uv: F.uvBottom, n: far ? 6 : 24, probe: far ? 0 : 5,
      outer: far ? [[-3.15, 1.0, 1], [1.0, 0.15, 0]] : [[1.0, 0.15, 0], [-0.2, 0.92, 0], [-1.6, 1.06, 0.2], [-2.6, 1.03, 0.6], [-3.1, 1.0, 1], [-3.18, 0.985, 1], [-3.2, 0.95, 1], [-3.15, 0.915, 1], [-2.9, 0.9, 0.9]],
      duct: far ? [[-3.14, 0.96, 1], [-3.1, 0.03, 1]] : [[-2.9, 0.9, 0.9], [-2.4, 0.86, 0.6], [-1.9, 0.8, 0.3], [-1.4, 0.7, 0.1], [-1.3, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    const nz = K.nozzle({ x: s * ENGINE_X, y: ENGINE_Y, start: 8.0, exit: EXIT_Z, r0: 0.62, r1: 0.47, pipeEnd: 7.1, n: far ? 8 : 28, far });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    if (far) continue;
    for (const x of RAILS) { const st = at(x); skin.push(...F.rail(s * x, st.le[1] - st.t * 0.4, st.le[2] - 0.35, st.le[2] + 1.5)); }
    lights.push(F.bodyStrip(BODY, s, -7.9, -7.0, 0.78, 0.92));
  }

  const can = K.canopy({ point: CAN.point, at: CAN.at, z0: CAN.z0, z1: CAN.z1, glassEnd: GLASS_END, bowZ: BOW_Z, rows: far ? 5 : 22, cols: far ? 5 : 19, uvSkin: F.uvTop, far });
  const c = K.crew({ head: HEAD });
  dark.push(c.visor);
  if (!far) {
    // the air brake: a door on the back between the fins, hinged at its front edge (it opens with a negative turn)
    const rows = [];
    for (let i = 0; i <= 6; i++) { const z = lerp(BRAKE.z0, BRAKE.z1, i / 6), row = []; for (let k = 0; k <= 6; k++) { const x = lerp(-BRAKE.half, BRAKE.half, k / 6); row.push([x, BODY.topY(z, x), z]); } rows.push(row); }
    const origin = [0, BODY.topY(BRAKE.z0, 0) + 0.014, BRAKE.z0], d = F.door(rows, [0, 1, 0], F.up, origin);
    dark.push(d.well);
    F.mover(out, 'brake', d.panel, origin, [1, 0, 0], { brake: -50 * DEG, max: 55 * DEG });
    skin.push(can.fairing);
    dark.push(K.pitot([0, 0, NOSE_Z]), K.blade(0, BODY.topY(4.4, 0), 4.4, 1), K.blade(0, BODY.bottomY(-6.2, 0), -6.2, -1), F.barrel(1.0, 0.14, -3.85, -3.3, 0.04));
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  out.anchors = {
    eye: EYE, head: HEAD, flames: [[ENGINE_X, ENGINE_Y, EXIT_Z - 0.12], [-ENGINE_X, ENGINE_Y, EXIT_Z - 0.12]], flameWide: 0.94,
    wingtipR: [6.56, 0.03, 0.75], wingtipL: [-6.56, 0.03, 0.75],
    lights: { right: [6.62, 0.03, 0.7], left: [-6.62, 0.03, 0.7], tail: [0, 0.2, TAIL_Z], beacon: [0, BODY.topY(0.4, 0) + 0.05, 0.4] },
    gun: [1.0, 0.14, -3.9],
    rails: RAILS.flatMap(x => { const st = wingAt(1)(x); return [[x, st.le[1] - 0.34, st.le[2] - 0.3], [-x, st.le[1] - 0.34, st.le[2] - 0.3]]; }),
  };
  const WING = [[1.7, 2.25], [6.4, -0.05], [6.4, 1.45], [2.7, 5.5], [1.7, 5.87]];
  const TAIL = [[4.6, 0], [7.0, 2.85], [8.85, 2.85], [8.0, 0]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.0, 2.6], ...WING, [1.0, 6.1]],
    STAB: [[1.3, -3.15], [3.35, -1.75], [3.35, -1.05], [1.3, -1.38]], stabHinge: [[1.35, -2.2], [3.35, -1.4]],
    TAIL, tailFull: [[4.3, -0.3], ...TAIL, [8.0, -0.3]], finMark: { x: 7.0, y: 1.45, sx: 6.6, sy: 0.6, rx: 7.8, ry: 2.3 },
    soot: [[ENGINE_X, 8.1], [-ENGINE_X, 8.1]], mark: { x: 4.3, z: 2.3, tx: 4.3, tz: 2.4 }, well: F.wellOf(CAN, -5.85, -3.9),
    more: [{ pts: [[-BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z1], [-BRAKE.half, BRAKE.z1]], closed: true }],
  };
  return out;
}
