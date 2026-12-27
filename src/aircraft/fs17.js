// The FS-17 Switchback: a forward-swept fighter: the tightest turner.
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract; the pieces
// come from src/airframe-kit.js and foes-kit.js): the wings sweep FORWARD from a root far back on a broad flat body,
// so the tips lead, and the body's own sharp edge runs forward from them as the strake (no separate blade: with
// one the outline from above leaned toward a real forward-swept prototype); no foreplanes: tailplanes low at
// the back tilt whole for pitch; ONE tall fin with a rudder, and two small fins splayed underneath; two engines
// side by side, each fed by a raked intake under the body's edge (round 22); flaperons on the outer wing roll it; the air brake is
// a door on the back ahead of the fin.
import * as K from '../airframe-kit.js';
import { tipped, tipSpans } from './tips.js';
import { boatTail } from './boattail.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import * as F from './foes-kit.js';
import { aerial, vents } from './vents.js';
import { boss, dispenser } from './trim.js';
import { boxRamp } from './boxmouth.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.8, 0.02, -0.10, -0.14, -0.12, 1.9, 0.90],
  [-9.2, 0.23, 0.05, -0.27, -0.10, 1.8, 1.05],
  [-8.2, 0.51, 0.25, -0.43, -0.08, 1.75, 1.15],
  [-7.0, 0.75, 0.42, -0.58, -0.06, 1.75, 1.20],
  [-5.6, 0.95, 0.54, -0.71, -0.05, 1.75, 1.22],
  [-4.2, 1.14, 0.62, -0.82, -0.03, 1.85, 1.22],
  [-2.8, 1.42, 0.68, -0.90, 0.00, 2.1, 1.25],
  [-1.0, 1.60, 0.70, -0.98, 0.02, 2.5, 1.30],
  [1.5, 1.70, 0.68, -1.02, 0.03, 2.6, 1.30],
  [4.0, 1.72, 0.62, -0.95, 0.03, 2.6, 1.30],
  [6.2, 1.66, 0.52, -0.79, 0.03, 2.6, 1.30],
  [7.6, 1.50, 0.42, -0.68, 0.02, 2.6, 1.15],
  [8.3, 1.42, 0.40, -0.70, 0.02, 2.8, 1.00],
];
const NOSE_Z = -9.8, TAIL_Z = 8.3, ENGINE_X = 0.74, ENGINE_Y = 0, EXIT_Z = 9.22;
const BODY = K.makeBody(KEYS, (z, x, xh) => {
  const keep = 1 - Math.pow(xh, 5);
  return (0.3 * F.ramp(0.6, 4.6, z) + 0.18 * F.ramp(5.2, 7.9, z)) * F.gauss((Math.abs(x) - ENGINE_X) / 0.55) * keep            // the two engine humps, higher at the end: the pipes' heads stood out through the skin
    + 0.24 * F.ramp(-3.6, -1.7, z) * (1 - F.ramp(-0.8, 3.0, z)) * F.gauss(x / 0.46) * keep;       // the spine behind the canopy
});
const CAN = K.hood({ topY: BODY.topY, z0: -6.75, z1: -1.75, crown: [-4.45, 1.17], wide: [-4.85, 0.5], end: [-3.3, 1.07, 0.4], lean: 19, bend: 0.8, blunt: 0.75, tail: 0.36 });
const BOW_Z = -5.45, EYE = [0, 0.86, -5.0], HEAD = [0, 0.88, -4.65];

// the wing: the leading edge runs FORWARD 26 degrees from the root to the tip, the trailing edge 48
const wingAt = sign => F.sections(sign, [[1.2, 1.5, 5.6, 0.03, 0.04], [2.7, 0.76, 5.05, 0.03, 0.04], [6.4, -1.05, 0.9, 0.03, 0.032], [6.62, -0.7, 0.62, 0.03, 0.028]]);
const FLAPERON = { a: 3.0, b: 6.15, frac: st => 1 - lerp(0.95, 0.5, (st.s - 3.0) / 3.15) / K.chordOf(st) };
// the tailplanes: low on the body behind the wing, swept back, each tilting whole about its pivot
const STAB_Y = -0.12, STAB_PIVOT = [1.55, STAB_Y, 8.05];
const stabAt = sign => tipped(F.sections(sign, [[1.3, 6.5, 8.9, STAB_Y, 0.04], [3.82, 8.39, 9.74, STAB_Y, 0.03]]), 3.82, { run: 0.5, lead: 0.72, round: false });
// one fin on the middle line, and two small ones underneath that lean out 25 degrees
const finAt = () => tipped(F.finSections(1, [0, 0.32], 0, [[-0.35, 3.5, 8.3, 0.045], [0, 3.9, 8.3, 0.045], [3.1, 7.413, 9.127, 0.035]]), 3.1, { run: 0.38, lead: 0.22, trail: 0.5, round: false });
const RUDDER = { a: 0.5, b: 2.7, frac: st => 1 - lerp(1.0, 0.6, st.s / 3.0) / K.chordOf(st) };
const underAt = sign => F.finSections(sign, [1.2, -0.3], Math.PI - 25 * DEG, [[-0.3, 5.7, 8.1, 0.04], [0, 5.9, 8.1, 0.04], [0.67, 6.95, 7.8, 0.035], [0.72, 7.1, 7.78, 0.03]]);          // (no deeper: a metre long they went through the runway at take-off)
// (round 22) two mouths, one under each edge of the body, raked back from the roof and from the inside out. It had one shallow mouth under its belly, hidden behind the nose wheel,
// and between nose and wing the aircraft was a bare tube. Each trunk's flat roof carries the body's sharp edge on out and back to the wing's root.
const CHEEK = { centre: [1.58, -0.43], half: [0.44, 0.47], square: 0.24, lean: 0.05, rakeFrom: [1.14, 0.04], rake: [0.5, 0.62] }, LIP = -3.5;
const BRAKE = { z0: 0.9, z1: 3.1, half: 0.4 };
const SLAT = { a: 3.0, b: 6.2, frac: 0.15, under: 0.08, lift: 0.008, thick: 0.01 };
const RAILS = [3.6, 5.0], TIP_RAIL = [6.6, -0.03];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 48, cols: far ? 9 : 27, capCols: far ? 9 : 81, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE_X, -ENGINE_X], y: ENGINE_Y, r: 0.56 } });
  yield;
  const dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  let slatLine = null;

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    const at = wingAt(s);
    const w = F.wingPanel({ sign: s, at, far, spans: [1.2, 1.75, 2.7, 2.85, 3.9, 5.0, 6.25, 6.4, 6.62], wicks: 3, cut: FLAPERON });
    skin.push(...w.fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 1.2, r: 0.32, out: 0.45, to: FLAPERON.a - 0.04, uvUp: F.up, uvDown: F.down }));      // the soft join where it grows out of the body
    // (the flaperons also droop a little when the stick comes back, as manoeuvre flaps)
    if (w.moving) { dark.push(...w.dark); F.mover(out, 'flaperon' + side, w.moving, w.hinge.origin, w.hinge.axis, { roll: -s * 23 * DEG, pitch: 5 * DEG, flap: 18 * DEG, max: 28 * DEG }); }
    // the outer leading edge droops for slow flight (and a little in a hard pull, with the flaperons)
    if (w.moving) {
      const sl = F.slat({ sign: s, at, ...SLAT });
      F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -17 * DEG, pitch: [0, -5 * DEG], max: 20 * DEG });
      if (s > 0) slatLine = sl.line;
    }
    // the tailplane tilts whole: trailing edge up to pitch up (a negative turn about +X), and a little with roll
    const pivot = [s * STAB_PIVOT[0], STAB_PIVOT[1], STAB_PIVOT[2]];
    F.mover(out, 'stab' + side, F.allMoving({ at: stabAt(s), spans: far ? [1.3, 3.7, 3.82] : [1.45, 2.0, 2.9, ...tipSpans(3.82, 0.5, false)], wicks: 2, pivot, far }), pivot, [1, 0, 0], { pitch: -15 * DEG, roll: -s * 6 * DEG, max: 22 * DEG });
    const u = underAt(s);
    skin.push(...K.flyingSurface({ at: u, spans: far ? [-0.3, 0.72] : [-0.03, 0.36, 0.67, 0.72], normal: u.normal, K: far ? 2 : 8, uvUp: F.down, uvDown: F.down }).fixed);          // (no deeper: its root stood in the jet pipe)
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: u, normal: u.normal, from: -0.3, r: 0.12, K: 8, M: 3, uvUp: F.down, uvDown: F.down }));
    // a short boom along the body's edge that carries the tailplane's pivot back past the engines
    if (!far) { const boom = { x: s * 1.56, y: STAB_Y + 0.1, rx: 0.25, ry: 0.2, stations: [[4.3, 0.04], [5.4, 0.6], [6.4, 0.93], [7.4, 1], [8.8, 1], [9.4, 0.5], [9.58, 0.04]] }; skin.push(K.pod({ ...boom, uvTop: F.uvTop, uvBottom: F.uvBottom }), ...K.podJoin({ ...boom, body: BODY, inner: s > 0 ? 180 : 0, uv: (x, y, z) => (y > 0.03 ? F.up : F.down)(x, y, z) })); }
    yield;
    const PIPE = { x: s * ENGINE_X, y: ENGINE_Y, start: 8.0, exit: EXIT_Z, r0: 0.62, r1: 0.47 }, nk = K.nozzle({ ...PIPE, pipeEnd: 7.1, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 28, far }), nz = far ? nk : petalled(nk, { ...PIPE, kind: 'feathers' });      // (twenty narrow plates with round ends: pipes.js)
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    if (far) continue;
    for (const x of RAILS) { const st = at(x); skin.push(...F.rail(s * x, st.le[1] - st.t * 0.4, st.le[2] - 0.35, st.le[2] + 1.5)); }
    // a slim launch rail that finishes each wingtip
    skin.push(...K.launcher({ x: s * TIP_RAIL[0], y: TIP_RAIL[1], w: 0.064, h: 0.086, z0: -1.65, z1: 1.3, uv: F.uvBottom, uvOn: F.uvTop }));
    lights.push(F.bodyStrip(BODY, s, -7.9, -7.0, 0.78, 0.92));
  }

  // the fin and its rudder
  const f = F.fin({ at: finAt(), far, single: true, spans: [-0.35, 0, 0.3, 1.2, 2.1, ...tipSpans(3.1, 0.38, false)], wicks: 2, cut: RUDDER });
  skin.push(...f.fixed);
  yield;
  if (!far) skin.push(...K.fillet({ body: BODY, at: finAt(), normal: finAt().normal, from: -0.35, r: 0.24, out: 0.32, to: RUDDER.a - 0.03, K: 12, uvUp: F.up, uvDown: F.up }));
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 21 * DEG, max: 25 * DEG }); }
  // (round 16) the rudder's two jacks a side, and flares ahead of the fin
  if (!far && !K.GRADE.plain) {
    const A = finAt(); for (const sv of [0.95, 1.85]) for (const q of [1, -1]) { const st = A(sv), L = K.chordOf(st), c1 = RUDDER.frac(st); skin.push(boss({ at: A, s: sv, c0: c1 - 0.6 / L, c1: c1 - 0.01 / L, normal: A.normal, side: q, wide: 0.06, high: 0.042, uv: (x, y, z) => F.uvTail(z, A.up(x, y), q > 0, false) })); }
    dark.push(dispenser({ x: 0.42, z: 2.9 }), dispenser({ x: -0.6, z: 2.9 }));
  }
  if (!far) lights.push(F.finStrip(finAt(), 2.2, 2.3, 1), F.finStrip(finAt(), 2.2, 2.3, -1));

  // the intakes, one a side
  for (const sign of [1, -1]) {
    yield;
    const it = K.intake({
      join: far ? null : { body: BODY, inner: 180, r: 0.14 }, sign, ...CHEEK, uv: F.uvBottom, n: far ? 6 : 22, probe: far ? 0 : 5,
      outer: far ? [[1.4, 0.4, 0], [LIP, 0.98, 1]]
        : [[3.3, 0.03, 0], [1.6, 0.55, 0], [0, 0.92, 0], [-1.7, 1.01, 0.4], [-2.9, 1.02, 0.85], [LIP + 0.1, 1.0, 1], [LIP + 0.02, 0.985, 1], [LIP, 0.96, 1], [LIP + 0.04, 0.925, 1], [LIP + 0.2, 0.91, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.91, 0.95], [-2.6, 0.86, 0.5], [-1.9, 0.76, 0.2], [-1.2, 0.6, 0], [-1.1, 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const wall = boxRamp({ body: BODY, sign, box: CHEEK, lip: LIP, uv: F.uvBottom }); skin.push(...wall.skin); dark.push(...wall.dark); }      // the plate that keeps the slow air off the mouth
  }

  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.03, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });          // (no pilot in the far shape: nobody can see one from there)
  if (!far) {
    // the air brake: a door on the back ahead of the fin, hinged at its front edge (it opens with a negative turn)
    const rows = [];
    for (let i = 0; i <= 6; i++) { const z = lerp(BRAKE.z0, BRAKE.z1, i / 6), row = []; for (let k = 0; k <= 6; k++) { const x = lerp(-BRAKE.half, BRAKE.half, k / 6); row.push([x, BODY.topY(z, x), z]); } rows.push(row); }
    const origin = [0, BODY.topY(BRAKE.z0, 0) + 0.014, BRAKE.z0], d = F.door(rows, [0, 1, 0], F.up, origin);
    dark.push(d.well);
    F.mover(out, 'brake', d.panel, origin, [1, 0, 0], { brake: -50 * DEG, max: 55 * DEG });
    skin.push(can.fairing);
    // the body closing between the two jet pipes, to a flat edge at the very tail
    skin.push(...boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: 0.62, r1: 0.47, start: 8.0, exit: EXIT_Z, z0: TAIL_Z, z1: 9.4, uvTop: F.uvTop, uvBottom: F.uvBottom }));
    if (!K.GRADE.plain) for (const sign of [1, -1]) for (const [z0, z1] of [[4.5, 6.1], [6.15, 7.75]]) skin.push(...door({ sign, x0: 0.3, x1: 1.02, z0, z1, body: BODY, uv: F.uvBottom }));          // the engines' doors
    dark.push(...K.probes(BODY, [-8.3]), ...[1, -1].flatMap(s => vents({ x0: s * (ENGINE_X - 0.2), x1: s * (ENGINE_X + 0.36), z: 5.5, n: 3, gap: 0.2, deep: 0.055, rake: -0.32, skinY: BODY.topY })),
    aerial('puck', -1.6, BODY.topY), K.blade(0, BODY.bottomY(-6.6, 0), -6.6, -1), F.barrel(1.0, 0.14, -3.85, -3.3, 0.04),
      F.barrel(0.42, 0.3, -7.85, -6.3, 0.028, 8));          // the gun's port in the right strake; a fixed refuelling probe beside the nose
    out.frame = can.frame; out.seat = c.seat; out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(noz), bores: K.merge(bores), discs });

  out.anchors = {
    eye: EYE, head: HEAD, flames: [[ENGINE_X, ENGINE_Y, EXIT_Z - 0.12], [-ENGINE_X, ENGINE_Y, EXIT_Z - 0.12]], flameWide: 0.94,
    wingtipR: [6.6, 0.0, 1.2], wingtipL: [-6.6, 0.0, 1.2],
    lights: { right: [6.67, -0.03, -0.2], left: [-6.67, -0.03, -0.2], tail: [0, 3.3, 8.78], beacon: [0, BODY.topY(-0.4, 0) + 0.05, -0.4] },
    gun: [1.0, 0.14, -3.9],
    // (each at the middle of its rail's underside: a store hangs with the top of its shoe here, stores.js)
    rails: [[TIP_RAIL[0], TIP_RAIL[1] - 0.085, -0.175], [-TIP_RAIL[0], TIP_RAIL[1] - 0.085, -0.175],
      ...RAILS.flatMap(x => { const st = wingAt(1)(x); return [[x, st.le[1] - st.t * 0.4 - 0.305, st.le[2] + 0.575], [-x, st.le[1] - st.t * 0.4 - 0.305, st.le[2] + 0.575]]; })],
  };
  const WING = [[1.7, 1.25], [6.4, -1.05], [6.4, 0.9], [2.7, 5.05], [1.7, 5.42]];
  const TAIL = [[3.9, 0], [7.3, 3.0], [9.1, 3.0], [8.3, 0]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.0, 1.6], ...WING, [1.0, 5.67]],
    STAB: [[1.5, 6.65], [3.7, 8.3], [3.7, 9.7], [1.5, 8.97]], stabHinge: [[1.55, 8.05], [3.7, 9.1]],
    TAIL, tailFull: [[3.5, -0.35], ...TAIL, [8.3, -0.35]], finMark: { x: 6.9, y: 1.5, sx: 6.3, sy: 0.6, rx: 7.9, ry: 2.68 },          // (the roundel above the light strip, ahead of the rudder's hinge)
    soot: [[ENGINE_X, 8.1], [-ENGINE_X, 8.1]], mark: { x: 4.3, z: 1.4, tx: 4.3, tz: 1.5 }, well: CAN.well(-5.85, -3.9, 0.055, 8),
    more: [{ pts: [[-BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z0], [BRAKE.half, BRAKE.z1], [-BRAKE.half, BRAKE.z1]], closed: true },      // the air brake
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : [])],                                                                                  // the drooping leading edges' rear edges
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
