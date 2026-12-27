// The AJ-8 Ironbark: a straight-wing attack jet: slow, the toughest, the best against ships and ground targets.
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract; the pieces
// come from src/airframe-kit.js and foes-kit.js): a deep slab-sided body whose belly sweeps up to the tail; a thick
// unswept wing carried HIGH on the shoulders, eight rails under it; two engines buried side by side in the upper
// rear body, fed by one wide intake on the back behind the canopy and ending in two pipes at the very tail; a
// butterfly tail (two leaning surfaces that do the work of tailplane and fin together); a many-barrelled gun in a
// fairing low on the RIGHT side of the nose; and ailerons that split open, top up and bottom down, as the air brake.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { plainPipe } from './pipes.js';
import { plate, scoop } from './vents.js';
import { boss, dispenser } from './trim.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { backFloor } from './boxmouth.js';
import { boatTail } from './boattail.js';
import * as F from './foes-kit.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-8.3, 0.03, -0.10, -0.20, -0.15, 2.0, 0.6],
  [-7.6, 0.30, 0.18, -0.50, -0.16, 2.4, 0.55],
  [-6.4, 0.58, 0.50, -0.80, -0.15, 2.8, 0.5],
  [-5.0, 0.78, 0.72, -0.95, -0.12, 3.0, 0.5],
  [-3.0, 0.90, 0.80, -1.00, -0.10, 3.0, 0.5],
  [-0.5, 0.98, 0.84, -1.00, -0.06, 3.0, 0.5],
  [2.5, 1.06, 0.92, -0.94, 0.02, 3.0, 0.5],
  [5.0, 1.10, 0.97, -0.74, 0.14, 3.0, 0.5],
  [7.0, 1.08, 0.93, -0.42, 0.26, 3.0, 0.5],
  [8.2, 1.06, 0.86, -0.24, 0.30, 3.0, 0.5],
];
const NOSE_Z = -8.3, TAIL_Z = 8.2, ENGINE_X = 0.52, ENGINE_Y = 0.3, EXIT_Z = 9.0;
// (the ridge the intake's trunk runs into: it carries the air back between the tails, and dies out over the pipes)
// (round 20: from the wing back it shows that two engines lie in it: a shoulder over each and a valley between them, above and below. It was one tube, as fat as a barrel, from the chase camera)
const engines = (z, x) => 0.09 * F.ramp(3.4, 6.2, z) * F.gauss((Math.abs(x) - 0.55) / 0.26) - 0.21 * F.ramp(4.8, 7.6, z) * F.gauss(x / 0.24);
const PLAIN = K.makeBody(KEYS, (z, x, xh) => (0.36 * F.ramp(0.6, 3.6, z) * (1 - F.ramp(4.8, 8.2, z)) * F.gauss(x / 0.62) + engines(z, x)) * (1 - Math.pow(xh, 5)), [3, 0.5]);
const BODY = { ...PLAIN, bottomY: (z, x) => PLAIN.bottomY(z, x) + (0.16 * F.ramp(5.0, 7.8, z) * F.gauss(x / 0.24) - 0.05 * F.ramp(3.4, 6.2, z) * (1 - F.ramp(7.4, 8.2, z)) * F.gauss((Math.abs(x) - 0.55) / 0.28)) * (1 - Math.min(1, Math.abs(x) / PLAIN.sec(z).w) ** 5) };
const CAN = flatScreen(K.hood({ topY: BODY.topY, z0: -6.5, z1: -1.9, crown: [-4.7, 1.41], wide: [-5.05, 0.48], end: [-3.7, 1.24, 0.4], lean: 15, bend: 0.9, blunt: 0.95, tail: 0.36 }), { bowZ: -5.42, zF: -6.17, low: 0.19, high: 0.185 });
const EYE = [0, 1.06, -4.95], HEAD = [0, 1.08, -4.6];

// the wing: on the shoulders, no sweep to speak of, tapered from a 3.4 m root to a 2.3 m tip, drooping 2 degrees
const wingY = x => lerp(0.5, 0.3, (x - 0.4) / 6.2);
const wingAt = sign => tipped(F.sections(sign, [[0.4, -1.6, 1.85, wingY(0.4), 0.16], [6.85, -1.007, 1.205, wingY(6.85), 0.118]]), 6.85, { run: 0.44, lead: 0.62, trail: 0.4 });
const FLAP = { a: 1.25, b: 3.35, frac: () => 0.7 };
const AILERON = { a: 3.8, b: 6.4, frac: () => 0.68 };
// the butterfly tail: each surface leans 42 degrees out from upright
const VEE = 42 * DEG;
const veeAt = sign => tipped(F.finSections(sign, [0.72, 0.62], VEE, [[-0.4, 5.3, 8.3, 0.07], [0, 5.6, 8.35, 0.07], [3.1, 7.77, 9.177, 0.06]]), 3.1, { run: 0.33, lead: 0.4, trail: 0.24 });
const RUDDERVATOR = { a: 0.45, b: 2.75, frac: () => 0.66 };
const SCOOP = { y: 0.96, half: [0.76, 0.42], lip: -1.1 };
const SLAT = { a: 3.7, b: 6.45, frac: 0.13, under: 0.06 };
const RAILS = [1.9, 3.1, 4.3, 5.5];
const GUN = { x: 0.44, y: -0.58, z: -8.02 };

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 46, cols: far ? 9 : 27, capCols: far ? 9 : 61, bias: 1.15, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.46 } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  let slatLine = null;

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the wing in two panels: a flap inboard; outboard, the gap for an aileron that is built below as two halves
    const at = wingAt(s);
    const inner = F.wingPanel({ sign: s, at, far, spans: [0.4, 1.0, 2.2, 3.5], cut: FLAP });
    const outer = F.wingPanel({ sign: s, at, far, spans: [3.5, 3.62, 5.2, ...tipSpans(6.85, 0.44)], cut: AILERON });
    skin.push(...inner.fixed, ...outer.fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.rooted(at, 0.75, 1.9, 1.5), normal: [0, 1, 0], from: 0.4, r: 0.3, out: 0.36, to: FLAP.a - 0.02, uvUp: F.up, uvDown: F.down }));      // the soft join where the thick wing leaves the shoulder
    if (!far) skin.push(...K.rootBlade({ at, x0: 0.75, x1: 1.9, ahead: 1.5, uvUp: F.up, uvDown: F.down }));      // and its leading edge, run forward along the shoulder
    if (!far) skin.push(...K.tracks({ sign: s, at, xs: [1.6, 2.5, 3.7, 4.9], hinge: () => 0.68, long: 1.3, ry: 0.1, uv: F.uvBottom }));
    if (outer.moving) {
      dark.push(...inner.dark, ...outer.dark);
      F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 30 * DEG, max: 34 * DEG });
      // a slat along the outer leading edge, ahead of the aileron: out with the flaps for slow flight
      const sl = F.slat({ sign: s, at, ...SLAT });
      F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -20 * DEG, max: 22 * DEG });
      if (s > 0) slatLine = sl.line;
      outer.moving.dispose();
      // positive is trailing edge down: to roll right the right aileron goes up; the brake opens the two halves apart
      const half = which => F.halfFoil({ at, ...AILERON, normal: [0, 1, 0], side: which, origin: outer.hinge.origin });
      F.mover(out, 'aileronTop' + side, half(1), outer.hinge.origin, outer.hinge.axis, { roll: -s * 18 * DEG, brake: -38 * DEG, max: 50 * DEG });
      F.mover(out, 'aileronBottom' + side, half(-1), outer.hinge.origin, outer.hinge.axis, { roll: -s * 18 * DEG, brake: 38 * DEG, max: 50 * DEG });
    }
    // one half of the butterfly tail. Its control surface turns about a hinge that runs up and outward, so a positive
    // angle sends the trailing edge to the right on both, and DOWN on the right one but UP on the left one: pitch
    // drives the two opposite ways and yaw the same way.
    const v = F.fin({ sign: s, at: veeAt(s), far, spans: [far ? -0.4 : 0.05, 0.3, 1.5, 2.6, ...tipSpans(3.1, 0.33)], wicks: 3, cut: RUDDERVATOR });
    skin.push(...v.fixed);
    if (!far && !K.GRADE.plain) {          // (round 16: the tail's jacks under blisters on its outer face, flares behind the wing)
      const A = veeAt(s); for (const sv of [0.95, 1.9]) { const st = A(sv), L = K.chordOf(st), c1 = RUDDERVATOR.frac(st); skin.push(boss({ at: A, s: sv, c0: c1 - 0.5 / L, c1: c1 - 0.01 / L, normal: A.normal, wide: 0.06, high: 0.042, uv: (x, y, z) => F.uvTail(z, A.up(x, y), s > 0, false) })); }
      dark.push(dispenser({ x: s > 0 ? 0.62 : -0.8, z: 3.2 }));
    }
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: veeAt(s), normal: veeAt(s).normal, from: 0.05, r: 0.2, out: 0.24, to: RUDDERVATOR.a - 0.02, K: 12, uvUp: F.up, uvDown: F.up }));
    if (v.moving) { dark.push(...v.dark); F.mover(out, 'ruddervator' + side, v.moving, v.hinge.origin, v.hinge.axis, { pitch: -s * 18 * DEG, yaw: 14 * DEG, max: 28 * DEG }); }
    yield;
    const PIPE = { x: s * ENGINE_X, y: ENGINE_Y, start: 7.95, exit: EXIT_Z, r0: 0.5, r1: 0.39, petals: 12 }, nk = K.nozzle({ ...PIPE, pipeEnd: 7.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 24, inner: false, far }), nz = far ? nk : plainPipe(nk, { ...PIPE, laps: [0.5] });          // (a plain cone: an engine for a slow aircraft)
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    if (far) continue;
    for (const x of RAILS) { const st = at(x); skin.push(...F.rail(s * x, st.le[1] - st.t * 0.42, st.le[2] + 0.1, st.le[2] + 1.9, 0.26)); }
    lights.push(F.bodyStrip(BODY, s, -7.3, -6.7, 0.5, 0.75), F.finStrip(veeAt(s), 2.2, 2.3, 1));
  }

  // the intake on the back: a wide hooded mouth behind the canopy, its cowl running back into the engine hump
  yield;
  const it = K.intake({
    join: far ? null : { body: BODY, inner: -90, r: 0.18 }, sign: 1, centre: [0, SCOOP.y], half: SCOOP.half, square: 0.42, lean: 0, rakeFrom: [0, SCOOP.y + SCOOP.half[1]], rake: [0, 0.5], uv: F.uvTop, n: far ? 8 : 28, probe: far ? 0 : 5,
    outer: far ? [[5.4, 0.03, 0], [2.0, 0.95, 0], [SCOOP.lip, 0.98, 1]]
      : [[5.0, 0.2, 0], [4.0, 0.58, 0], [2.4, 0.88, 0], [0.6, 1.0, 0], [-0.5, 1.0, 0.5], [-1.0, 0.99, 1], [-1.08, 0.975, 1], [SCOOP.lip, 0.94, 1], [-1.05, 0.905, 1], [-0.8, 0.89, 0.9]],
    duct: far ? [[SCOOP.lip + 0.02, 0.93, 1], [SCOOP.lip + 0.1, 0.03, 1]] : [[-0.8, 0.89, 0.9], [-0.2, 0.85, 0.5], [0.5, 0.75, 0.2], [1.1, 0.6, 0], [1.2, 0.03, 0]],
  });
  skin.push(it.skin); dark.push(it.inside);
  if (!far) skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.5, r1: 0.39, start: 7.95, exit: EXIT_Z, z0: TAIL_Z, z1: 9.1, wide: 0.3, uvTop: F.uvTop, uvBottom: F.uvBottom }));      // the body closing between the two pipes
  if (!far) dark.push(backFloor({ body: BODY, box: { centre: [0, SCOOP.y], half: SCOOP.half, rakeFrom: [0, SCOOP.y + SCOOP.half[1]], rake: [0, 0.5] }, lip: SCOOP.lip, roof: SCOOP.y + SCOOP.half[1] * 0.9, taper: 0, wide: 0.98, up: 0.06, deep: 2.2 }));      // (its floor is the back itself, going on down into the dark)

  yield;
  const can = pane({ hood: CAN, bow: 0.055, hoop: 0.044, post: 0.026, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN, age: 'old' });          // (no pilot in the far shape: nobody can see one from there)
  if (!far) {
    // the gun: a fairing low on the right side of the nose and seven barrels in a ring poking out of it
    skin.push(K.pod({ x: GUN.x, y: GUN.y, rx: 0.2, ry: 0.19, uvTop: F.uvBottom, uvBottom: F.uvBottom, stations: [[-7.5, 0.05], [-7.32, 0.8], [-6.9, 1], [-5.2, 1], [-4.4, 0.05]] }));
    dark.push(F.barrel(GUN.x, GUN.y, GUN.z + 0.1, -7.3, 0.035, 8));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; dark.push(F.barrel(GUN.x + Math.cos(a) * 0.075, GUN.y + Math.sin(a) * 0.075, GUN.z, -7.3, 0.03, 8)); }
    dark.push(F.box(0.2, 0.2, 0.05, GUN.x, GUN.y, GUN.z + 0.3));                     // the clamp that holds the barrels
    const ball = new THREE.SphereGeometry(0.1, 10, 8); ball.translate(0, BODY.topY(-7.05, 0) + 0.035, -7.05);            // a sensor ball ahead of the windscreen
    skin.push(can.fairing);
    for (const s of [1, -1]) for (const [z0, z1] of [[-6.95, -5.3], [-5.26, -3.3]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -62, a1: -7, uv: F.down }));          // the armour round the pilot, two thick plates a side
    if (!K.GRADE.plain) for (const s of [1, -1]) { const sc = scoop({ x: s * 0.62, z: 5.5, long: 0.8, wide: 0.12, high: 0.13, skinY: BODY.topY, uv: F.up }); skin.push(...sc.skin); dark.push(...sc.dark); }          // cooling air for the engines
    dark.push(...K.probes(BODY, [-7.1, -6.75]),
    K.flat(ball), K.pitot([-6.6, wingY(6.6), -1.03], 0.7), K.blade(0, BODY.bottomY(-2.0, 0), -2.0, -1), K.blade(0, BODY.bottomY(3.6, 0), 3.6, -1));
    out.frame = can.frame; out.seat = K.merge([c.seat, ...can.struts]); out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  out.anchors = {
    eye: EYE, head: HEAD, flames: [[ENGINE_X, ENGINE_Y, EXIT_Z - 0.1], [-ENGINE_X, ENGINE_Y, EXIT_Z - 0.1]], flameWide: 0.76,
    wingtipR: [6.8, wingY(6.8), 0.6], wingtipL: [-6.8, wingY(6.8), 0.6],
    lights: { right: [6.85, wingY(6.85), 0.2], left: [-6.85, wingY(6.85), 0.2], tail: [0, 0.6, TAIL_Z], beacon: [0, SCOOP.y + SCOOP.half[1] + 0.03, 0.6] },
    gun: [GUN.x, GUN.y, GUN.z],
    // (each at the middle of its rail's underside: a store hangs with the top of its shoe here, stores.js)
    rails: RAILS.flatMap(x => { const st = wingAt(1)(x); return [[x, st.le[1] - st.t * 0.42 - 0.325, st.le[2] + 1.0], [-x, st.le[1] - st.t * 0.42 - 0.325, st.le[2] + 1.0]]; }),
  };
  const WING = [[1.0, -1.55], [6.6, -1.03], [6.6, 1.23], [3.5, 1.54], [1.0, 1.79]];
  const TAIL = [[5.6, 0], [7.7, 3.0], [9.15, 3.0], [8.35, 0]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, -1.61], ...WING, [0.3, 1.86]],
    STAB: null, stabHinge: null,
    TAIL, tailFull: [[5.3, -0.4], ...TAIL, [8.3, -0.4]], finMark: { x: 7.45, y: 1.6, sx: 7.1, sy: 0.7, rx: 8.0, ry: 2.72 },          // (all ahead of the ruddervator's hinge; the roundel above the light strip)
    soot: [[ENGINE_X, 8.0], [-ENGINE_X, 8.0]], mark: { x: 4.9, z: -0.05, tx: 4.9, tz: 0 }, well: CAN.well(-5.9, -4.05, 0.02, 8),
    more: [
      { pts: [[-0.76, SCOOP.lip], [0.76, SCOOP.lip], [0.76, 2.6], [0, 5.4], [-0.76, 2.6]], closed: true },                 // the intake cowl on the back
      { pts: [[1.25, 0.86], [3.35, 0.7]], mirror: true }, { pts: [[3.8, 0.66], [6.4, 0.5]], mirror: true },                 // flap and aileron hinges
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),                                                               // the slats' rear edges
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
