// The AJ-8 Ironbark: a straight-wing attack jet: slow, the toughest, the best against ships and ground targets.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js):
// a deep slab-sided body with a high bubble canopy well forward, a thick straight wing set low (flat in the middle,
// the outer panels tapered and tipped up), two engines in round pods carried high on the rear body, a broad
// tailplane with a fin at each end, a many-barrelled gun in a fairing under the nose, eight rails under the wing,
// and ailerons that split open, top half up and bottom half down, as the air brake.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-8.3, 0.03, -0.10, -0.20, -0.15, 2.0, 0.6],
  [-7.6, 0.30, 0.18, -0.50, -0.16, 2.4, 0.55],
  [-6.4, 0.58, 0.50, -0.80, -0.15, 2.8, 0.5],
  [-5.0, 0.78, 0.72, -0.95, -0.12, 3.0, 0.5],
  [-3.0, 0.88, 0.80, -1.00, -0.10, 3.0, 0.5],
  [-0.5, 0.90, 0.80, -1.00, -0.10, 3.0, 0.5],
  [2.5, 0.88, 0.78, -0.96, -0.08, 3.0, 0.5],
  [5.0, 0.74, 0.70, -0.78, 0.00, 2.6, 0.5],
  [7.2, 0.50, 0.58, -0.42, 0.10, 2.2, 0.5],
  [9.0, 0.16, 0.46, 0.14, 0.30, 2.0, 0.5],
];
const NOSE_Z = -8.3, TAIL_Z = 9.0;
const BODY = K.makeBody(KEYS, null, [3, 0.5]);
const CAN = F.bubble({ z0: -6.5, z1: -2.5, w: 0.47, h: 0.64, topY: BODY.topY, peak: 0.66 });
const GLASS_END = -3.75, BOW_Z = -5.5, EYE = [0, 1.06, -4.95], HEAD = [0, 1.08, -4.6];

// the wing: 3.2 m of chord carried straight out to the break, then a tapered outer panel tipped up 6 degrees
const wingAt = sign => F.sections(sign, [[0.4, -1.3, 1.9, -0.62, 0.16], [2.9, -1.3, 1.9, -0.62, 0.15], [6.6, -0.75, 1.55, -0.24, 0.12], [6.85, -0.3, 1.3, -0.22, 0.1]]);
const FLAP = { a: 1.15, b: 2.75, frac: () => 0.7 };
const AILERON = { a: 4.2, b: 6.35, frac: () => 0.68 };
const POD = { x: 1.6, y: 0.85, r: 0.6 }, EXIT_Z = 6.75;
const STAB_Y = 0.34;
const stabAt = sign => F.sections(sign, [[0, 7.15, 9.0, STAB_Y, 0.09], [2.95, 7.15, 9.0, STAB_Y, 0.09]]);
const ELEVATOR = { a: 0.45, b: 2.65, frac: () => 0.64 };
const finAt = sign => F.finSections(sign, [2.95, STAB_Y], 0, [[-0.55, 7.0, 9.1, 0.08], [0, 7.05, 9.1, 0.08], [2.1, 7.75, 9.1, 0.07], [2.3, 8.2, 9.05, 0.06]]);
const RUDDER = { a: 0.25, b: 1.95, frac: () => 0.66 };
const RAILS = [1.9, 3.1, 4.3, 5.5];
const GUN = { y: -0.74, z: -8.62 };

export function build({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 56, cols: far ? 9 : 27, capCols: 9, bias: 1.15, uvTop: F.uvTop, uvBottom: F.uvBottom });
  const dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels: a flap inboard; outboard, the gap for an aileron that is built below as two halves
    const at = wingAt(s);
    const inner = F.wingPanel({ sign: s, at, far, spans: [0.4, 0.95, 2.0, 2.9], cut: FLAP });
    const outer = F.wingPanel({ sign: s, at, far, spans: [2.9, 3.6, 5.3, 6.6, 6.85], cut: AILERON });
    skin.push(...inner.fixed, ...outer.fixed);
    if (outer.moving) {
      dark.push(...inner.dark, ...outer.dark);
      F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 30 * DEG, max: 34 * DEG });
      outer.moving.dispose();
      // positive is trailing edge down: to roll right the right aileron goes up; the brake opens the two halves apart
      const half = side2 => F.halfFoil({ at, ...AILERON, normal: [0, 1, 0], side: side2, origin: outer.hinge.origin });
      F.mover(out, 'aileronTop' + side, half(1), outer.hinge.origin, outer.hinge.axis, { roll: -s * 18 * DEG, brake: -38 * DEG, max: 50 * DEG });
      F.mover(out, 'aileronBottom' + side, half(-1), outer.hinge.origin, outer.hinge.axis, { roll: -s * 18 * DEG, brake: 38 * DEG, max: 50 * DEG });
    }
    // the tailplane with its elevator, and the fin on its end with a rudder
    const tp = F.wingPanel({ sign: s, at: stabAt(s), far, spans: [0, 0.3, 1.5, 2.8, 2.95], cut: ELEVATOR, k: 10 });
    skin.push(...tp.fixed);
    if (tp.moving) { dark.push(...tp.dark); F.mover(out, 'elevator' + side, tp.moving, tp.hinge.origin, tp.hinge.axis, { pitch: -22 * DEG, max: 26 * DEG }); }
    const f = F.fin({ sign: s, at: finAt(s), far, rootWall: true, spans: [-0.55, 0.1, 1.0, 2.1, 2.3], cut: RUDDER });
    skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG }); }

    // the engine pod: one skin from the jet pipe forward, round the intake lip and a little way in; then the fan
    const it = K.intake({
      sign: s, centre: [POD.x, POD.y], half: [POD.r, POD.r], square: 1, lean: 0, rakeFrom: [POD.x, POD.y], rake: [0, 0], uv: F.uvTop, n: far ? 8 : 24, probe: far ? 0 : 5,
      outer: far ? [[6.1, 0.9, 0], [4.2, 1.0, 0], [2.5, 0.88, 0]] : [[6.1, 0.9, 0], [5.4, 0.98, 0], [4.4, 1.0, 0], [3.4, 1.0, 0], [2.8, 0.96, 0], [2.56, 0.9, 0], [2.5, 0.86, 0], [2.48, 0.82, 0], [2.52, 0.78, 0], [2.8, 0.76, 0]],
      duct: far ? [[2.52, 0.85, 0], [2.6, 0.03, 0]] : [[2.8, 0.76, 0], [3.25, 0.74, 0], [3.28, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    const nz = K.nozzle({ x: s * POD.x, y: POD.y, start: 6.0, exit: EXIT_Z, r0: 0.545, r1: 0.42, pipeEnd: 5.3, n: far ? 8 : 24, petals: 12, far });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    // the stub that carries the pod on the body
    skin.push(K.pod({ x: s * 0.95, y: 0.62, rx: 0.62, ry: 0.17, n: far ? 6 : 12, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[3.0, 0.05], [3.5, 1], [5.2, 1], [5.9, 0.05]] }));
    if (far) continue;
    const spinner = new THREE.ConeGeometry(0.17, 0.34, 12); spinner.rotateX(-Math.PI / 2); spinner.translate(s * POD.x, POD.y, 3.12);
    noz.push(spinner);
    for (const x of RAILS) { const st = at(x); skin.push(...F.rail(s * x, st.le[1] - st.t * 0.42, st.le[2] + 0.1, st.le[2] + 1.9, 0.26)); }
    lights.push(F.bodyStrip(BODY, s, -7.3, -6.7, 0.5, 0.75));
  }

  const can = K.canopy({ point: CAN.point, at: CAN.at, z0: CAN.z0, z1: CAN.z1, glassEnd: GLASS_END, bowZ: BOW_Z, rows: far ? 5 : 22, cols: far ? 5 : 19, uvSkin: F.uvTop, far });
  const c = K.crew({ head: HEAD });
  dark.push(c.visor);
  if (!far) {
    // the gun: a fairing under the nose and seven barrels in a ring poking out of it
    skin.push(K.pod({ x: 0, y: GUN.y, rx: 0.21, ry: 0.2, uvTop: F.uvBottom, uvBottom: F.uvBottom, stations: [[-7.95, 0.05], [-7.75, 0.8], [-7.3, 1], [-5.6, 1], [-4.8, 0.05]] }));
    dark.push(F.barrel(0, GUN.y, GUN.z + 0.1, -7.7, 0.035, 8));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; dark.push(F.barrel(Math.cos(a) * 0.075, GUN.y + Math.sin(a) * 0.075, GUN.z, -7.7, 0.03, 8)); }
    dark.push(F.box(0.2, 0.2, 0.05, 0, GUN.y, GUN.z + 0.3));                     // the clamp that holds the barrels
    skin.push(can.fairing);
    dark.push(K.pitot([6.6, -0.24, -0.75], 0.7), K.blade(0, BODY.topY(1.0, 0), 1.0, 1), K.blade(0, BODY.bottomY(3.6, 0), 3.6, -1));
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  out.anchors = {
    eye: EYE, head: HEAD, flames: [[POD.x, POD.y, EXIT_Z - 0.1], [-POD.x, POD.y, EXIT_Z - 0.1]], flameWide: 0.83,
    wingtipR: [6.8, -0.22, 0.6], wingtipL: [-6.8, -0.22, 0.6],
    lights: { right: [6.85, -0.22, 0.4], left: [-6.85, -0.22, 0.4], tail: [0, 0.4, TAIL_Z], beacon: [0, BODY.topY(1.6, 0) + 0.05, 1.6] },
    gun: [0, GUN.y, GUN.z],
    rails: RAILS.flatMap(x => { const st = wingAt(1)(x); return [[x, st.le[1] - 0.56, st.le[2] + 0.15], [-x, st.le[1] - 0.56, st.le[2] + 0.15]]; }),
  };
  const WING = [[0.9, -1.3], [6.6, -0.75], [6.6, 1.55], [2.9, 1.9], [0.9, 1.9]];
  const TAIL = [[7.05, 0], [7.75, 2.1], [9.1, 2.1], [9.1, 0]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, -1.3], ...WING, [0.3, 1.9]],
    STAB: [[0.3, 7.15], [2.95, 7.15], [2.95, 9.0], [0.3, 9.0]], stabHinge: [[0.45, 8.33], [2.65, 8.33]],
    TAIL, tailFull: [[7.0, -0.55], ...TAIL, [9.1, -0.55]], finMark: { x: 8.3, y: 1.25, sx: 8.1, sy: 0.5, rx: 8.6, ry: 1.75 },
    soot: [[POD.x, 7.5], [-POD.x, 7.5]], mark: { x: 4.9, z: 0.3, tx: 4.9, tz: 0.4 }, well: F.wellOf(CAN, -5.8, -4.05),
    more: [
      { pts: [[1.0, 2.5], [2.2, 2.5], [2.2, 6.1], [1.0, 6.1]], closed: true, mirror: true },                              // the engine pods, seen from above
      { pts: [[1.15, 0.94], [2.75, 0.94]], mirror: true }, { pts: [[4.2, 1.06], [6.35, 0.84]], mirror: true },              // flap and aileron hinges
    ],
  };
  return out;
}
