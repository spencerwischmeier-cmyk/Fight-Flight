// The CJ-3 Pennant: a swept-wing jet from an earlier age (its air intake is in the nose): cheap, simple, honest.
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract; the pieces
// come from src/airframe-kit.js and foes-kit.js): a round body that is one long pipe from the intake ring in the
// nose to the jet pipe at the very tail; the cockpit riding on top just behind the intake and a spine running from
// it all the way to the fin; a wing swept 38 degrees carried HIGH on the shoulders, drooping a little, with a slim
// tank on each tip; a tailplane LOW on the body that tilts whole; one swept fin with a full-height rudder and two
// small fins splayed under the tail; an air-brake door on each flank; gun ports low on each side of the nose.
import * as K from '../airframe-kit.js';
import { plainPipe } from './pipes.js';
import { vents } from './vents.js';
import { boss } from './trim.js';
import { fence, tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { eyelid, hinges, seat } from './eyelids.js';
import * as F from './foes-kit.js';

const { DEG, lerp } = K;

// ---- the design
const KEYS = [
  // z      w     yt     yb     yc    a  b     (a 2, b 0.5 with the belly below: every section is an oval)
  [-6.75, 0.52, 0.52, -0.52, 0.00, 2, 0.5],
  [-5.9, 0.66, 0.68, -0.68, 0.00, 2, 0.5],
  [-4.6, 0.80, 0.82, -0.84, -0.01, 2, 0.5],
  [-2.8, 0.88, 0.88, -0.92, -0.02, 2, 0.5],
  [-0.5, 0.92, 0.88, -0.94, -0.03, 2.5, 0.5],          // (squarer shoulders where the wing is carried, and a waist behind it)
  [2.0, 0.80, 0.84, -0.88, -0.03, 2.5, 0.5],
  [4.2, 0.68, 0.74, -0.72, 0.00, 2.2, 0.5],
  [6.0, 0.62, 0.64, -0.58, 0.03, 2, 0.5],
  [7.2, 0.53, 0.56, -0.50, 0.03, 2, 0.5],
];
const NOSE_Z = -7.05, TAIL_Z = 7.2, PIPE_Y = 0.03;
// a spine from behind the canopy to the foot of the fin
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.21 * F.ramp(-3.7, -2.3, z) * (1 - F.ramp(3.4, 5.2, z)) * F.gauss(x / 0.3) * (1 - Math.pow(xh, 5)), [2, 0.5]);
// (the windscreen is long and starts well ahead of the instrument panel: from the seat nothing of the body's own
// skin may stand between the eye and the panel, and the opening cut under the glass has to reach past it)
// The pilot sits high and the hood is as wide as the first jet's: the cockpit seen from the seat is that jet's,
// carried to this eye, and its tub has to fit inside this opening with the sills below its rim.
const CAN = flatScreen(K.hood({ topY: BODY.topY, z0: -5.95, z1: -0.9, crown: [-4.0, 1.44], wide: [-4.4, 0.5], end: [-2.95, 1.33, 0.4], lean: 20, bend: 0.9, blunt: 0.95, tail: 0.3 }), { bowZ: -4.72, zF: -5.48, low: 0.13, high: 0.15 });
const WELL_Z = [-5.42, -3.3], EYE = [0, 1.14, -4.25], HEAD = [0, 1.16, -3.95];

const wingY = x => lerp(0.44, 0.22, (x - 0.5) / 4.8), TIP_X = 5.3;
const wingAt = sign => F.sections(sign, [[0.5, -2.75, 0.9, wingY(0.5), 0.1], [TIP_X, 1.0, 2.55, wingY(TIP_X), 0.085]]);
const AILERON = { a: 3.3, b: 5.1, frac: () => 0.72 };
const FLAP = { a: 1.15, b: 3.05, frac: () => 0.74 };
const finAt = () => tipped(F.finSections(1, [0, 0.55], 0, [[-0.3, 3.3, 7.3, 0.07], [0, 3.6, 7.3, 0.07], [3.05, 7.037, 8.562, 0.058]]), 3.05, { run: 0.29, lead: 0.55, trail: 0.3 });
const RUDDER = { a: 0.45, b: 2.75, frac: () => 0.68 };
// the tailplane, low on the body, tilts whole about a pivot; the two small fins underneath lean out 28 degrees
const STAB_Y = -0.2, STAB_PIVOT = [0.6, STAB_Y, 6.4];
const stabAt = sign => tipped(F.sections(sign, [[0.3, 5.2, 6.9, STAB_Y, 0.06], [2.62, 7.098, 7.955, STAB_Y, 0.05]]), 2.62, { run: 0.34, lead: 0.42, trail: 0.2 });
const underAt = sign => F.finSections(sign, [0.3, -0.42], Math.PI - 28 * DEG, [[-0.25, 4.9, 6.9, 0.05], [0, 5.1, 6.9, 0.05], [0.41, 5.75, 6.72, 0.04], [0.46, 5.9, 6.7, 0.035]]);          // (no deeper: they went through the runway at take-off)
const BRAKE = { z0: 2.6, z1: 3.95, arc: 34 * DEG };
const SLAT = { a: 3.25, b: 5.15, frac: 0.15, under: 0.07 };
const EYELID = { z: 7.85, len: 0.34, shut: 15 * DEG };
const RAILS = [2.9, 4.3];

export function* steps({ far = false } = {}) {
  const skin = K.fuselage(BODY, { rings: far ? 10 : 54, cols: far ? 9 : 27, capCols: far ? 9 : 61, bias: 1.1, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: PIPE_Y, r: 0.5 } });
  yield;
  const dark = [], out = { hinges: {}, drives: {} };
  let slatLine = null;

  // the intake: a ring with a rounded lip ahead of the body, the duct running back into the dark, a splitter in it
  yield;
  const it = K.intake({
    over: [-6.3, -0.25],          // (the nose wheel lies under it)
    sign: 1, centre: [0, 0], half: [0.52, 0.52], square: 1, lean: 0, rakeFrom: [0, 0], rake: [0, 0], uv: F.uvTop, n: far ? 10 : 28, probe: far ? 0 : 2,
    outer: far ? [[-6.75, 1.006, 0], [-7.05, 0.9, 0]] : [[-6.75, 1.006, 0], [-6.93, 0.99, 0], [-7.02, 0.955, 0], [-7.05, 0.905, 0], [-7.02, 0.86, 0], [-6.8, 0.835, 0]],
    duct: far ? [[-7.04, 0.89, 0], [-6.95, 0.03, 0]] : [[-6.8, 0.835, 0], [-6.2, 0.8, 0], [-5.3, 0.7, 0], [-4.5, 0.5, 0], [-4.4, 0.03, 0]],
  });
  skin.push(it.skin); dark.push(it.inside);
  if (!far) skin.push(F.box(0.03, 0.82, 1.1, 0, 0, -6.32, F.up));

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L';
    // the wing: an aileron outboard and a flap inboard, cut from two panels that meet between them; a tank on the tip
    const at = wingAt(s);
    const inner = F.wingPanel({ sign: s, at, far, spans: [0.5, 0.95, 2.1, 3.18], cut: FLAP });
    const outer = F.wingPanel({ sign: s, at, far, spans: [3.18, 4.2, 5.2, TIP_X], wicks: 2, cut: AILERON });
    if (!far) skin.push(...[1.95, 3.17].map(x => fence({ at, s: x, uv: F.up })));          // two fences on each wing, as its age had them
    if (!far) skin.push(...K.tracks({ sign: s, at, xs: [1.5, 2.6], hinge: () => 0.74, long: 0.9, uv: F.uvBottom }));
    skin.push(...inner.fixed, ...outer.fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.rooted(at, 0.62, 1.6, 1.3), normal: [0, 1, 0], from: 0.5, r: 0.26, out: 0.34, to: FLAP.a - 0.02, uvUp: F.up, uvDown: F.down }));      // the soft join where the wing leaves the shoulder
    if (!far) skin.push(...K.rootBlade({ at, x0: 0.62, x1: 1.6, ahead: 1.3, uvUp: F.up, uvDown: F.down }));      // and its leading edge, run forward along the body
    skin.push(K.pod({ x: s * (TIP_X + 0.14), y: wingY(TIP_X), rx: 0.2, ry: 0.2, n: far ? 6 : 12, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[-0.3, 0.05], [0.1, 0.7], [0.8, 1], [2.6, 1], [3.3, 0.65], [3.75, 0.05]] }));
    if (outer.moving) {
      dark.push(...inner.dark, ...outer.dark);
      F.mover(out, 'aileron' + side, outer.moving, outer.hinge.origin, outer.hinge.axis, { roll: -s * 20 * DEG, max: 25 * DEG });
      F.mover(out, 'flap' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { flap: 28 * DEG, max: 32 * DEG });
      // a slat along the outer leading edge: out with the flaps for slow flight
      const sl = F.slat({ sign: s, at, ...SLAT });
      F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -19 * DEG, max: 21 * DEG });
      if (s > 0) slatLine = sl.line;
    }
    // the tailplane tilts whole: trailing edge up to pitch up (a negative turn about +X), and a little with roll
    const pivot = [s * STAB_PIVOT[0], STAB_PIVOT[1], STAB_PIVOT[2]];
    F.mover(out, 'stab' + side, F.allMoving({ at: stabAt(s), spans: far ? [0.3, 2.5, 2.62] : [0.5, 0.9, 1.7, ...tipSpans(2.62, 0.34)], wicks: 2, pivot, far }), pivot, [1, 0, 0], { pitch: -16 * DEG, roll: -s * 5 * DEG, max: 22 * DEG });
    // what makes the body more than a tube: a blister low
    // on the nose that the two gun barrels come out of
    if (!far) skin.push(
      K.pod({ x: s * 0.53, y: -0.36, rx: 0.15, ry: 0.19, n: 10, uvTop: F.uvBottom, uvBottom: F.uvBottom, stations: [[-6.36, 0.3], [-6.1, 0.82], [-5.5, 1], [-4.9, 0.8], [-4.2, 0.04]] }),
    );
  // a small fairing over the tailplane's pivot
    if (!far) skin.push(K.pod({ x: s * 0.63, y: STAB_Y, rx: 0.17, ry: 0.11, n: 10, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[4.95, 0.04], [5.4, 0.9], [6.0, 1], [6.9, 0.9], [7.25, 0.04]] }));
    const u = underAt(s);
    skin.push(...K.flyingSurface({ at: u, spans: far ? [-0.25, 0.46] : [-0.05, 0.22, 0.41, 0.46], normal: u.normal, K: far ? 2 : 8, uvUp: F.down, uvDown: F.down }).fixed);
    yield;
    if (!far) skin.push(...K.fillet({ body: BODY, at: u, normal: u.normal, from: -0.25, r: 0.1, K: 8, M: 3, uvUp: F.down, uvDown: F.down }));
    if (far) continue;
    // an air-brake door on the flank, hinged at its front edge
    const rows = [];
    for (let i = 0; i <= 5; i++) {
      const z = lerp(BRAKE.z0, BRAKE.z1, i / 5), w = BODY.fus(z).w, row = [];
      for (let c = 0; c <= 6; c++) { const a = lerp(BRAKE.arc, -BRAKE.arc, c / 6), x = s * w * Math.cos(a); row.push([x, a >= 0 ? BODY.topY(z, x) : BODY.bottomY(z, x), z]); }
      rows.push(row);
    }
    const w0 = BODY.fus(BRAKE.z0).w, d = F.door(rows, [s, 0, 0], s > 0 ? F.up : F.down, [s * w0, BODY.fus(BRAKE.z0).yc, BRAKE.z0]);
    dark.push(d.well);
    F.mover(out, 'brake' + side, d.panel, [s * w0, BODY.fus(BRAKE.z0).yc, BRAKE.z0], [0, s, 0], { brake: 52 * DEG, max: 55 * DEG });
    // a gun port low beside the nose, and the rails under the wing
    dark.push(F.barrel(s * 0.5, -0.3, -6.62, -5.7, 0.05), F.barrel(s * 0.36, -0.46, -6.5, -5.7, 0.04));
    for (const x of RAILS) { const st = at(x); skin.push(...F.rail(s * x, st.le[1] - st.t * 0.42, st.le[2] + 0.15, st.le[2] + 1.75)); }
  }

  // the fin and its rudder
  const f = F.fin({ at: finAt(), far, single: true, spans: [far ? -0.3 : -0.04, 0.3, 1.3, 2.2, ...tipSpans(3.05, 0.29)], wicks: 2, cut: RUDDER });
  skin.push(...f.fixed);
  if (!far && !K.GRADE.plain) {          // (round 16: the rudder's two jacks a side under blisters)
    const A = finAt(); for (const sv of [0.95, 1.8]) for (const q of [1, -1]) { const st = A(sv), L = K.chordOf(st), c1 = RUDDER.frac(st); skin.push(boss({ at: A, s: sv, c0: c1 - 0.46 / L, c1: c1 - 0.01 / L, normal: A.normal, side: q, wide: 0.05, high: 0.034, uv: (x, y, z) => F.uvTail(z, A.up(x, y), q > 0, false) })); }
  }
  yield;
  if (!far) skin.push(...K.fillet({ body: BODY, at: finAt(), normal: finAt().normal, from: -0.3, r: 0.2, out: 0.28, to: RUDDER.a - 0.03, K: 12, uvUp: F.up, uvDown: F.up }));
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG }); }

  yield;
  const PIPE = { x: 0, y: PIPE_Y, start: 6.95, exit: 7.85, r0: 0.53, r1: 0.42 }, nk = K.nozzle({ ...PIPE, pipeEnd: 6.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, PIPE_Y), inner: false, n: far ? 8 : 28, far }), nz = far ? nk : plainPipe(nk, PIPE);          // (a plain cone, as its age had: no petals)
  dark.push(...nz.dark);
  // The pipe ends in two eyelids, as an early afterburning engine's does: shut to a flat oval at rest, they open to
  // the pipe's full round as the burner lights (`thrust`). Each is built shut, so its drive opens it.
  if (!far) for (const up of [1, -1]) {
    const pivot = [0, PIPE_Y, EYELID.z], wide = up < 0 ? 0.028 : 0;           // (the lower one a hair wider: they overlap at the sides)
    const lid = K.preTurn(eyelid({ y: PIPE_Y, z0: EYELID.z - 0.05, z1: EYELID.z + EYELID.len, r0: 0.462 + wide, r1: 0.44 + wide, up, pivot, shut: EYELID.shut }), [1, 0, 0], up * EYELID.shut);
    F.mover(out, up > 0 ? 'eyelidTop' : 'eyelidBottom', lid, pivot, [1, 0, 0], { thrust: -up * EYELID.shut, max: EYELID.shut, material: 'nozzles' });
  }
  yield;
  const can = pane({ hood: CAN, hoops: [-4.05, -3.5], bow: 0.045, hoop: 0.03, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN, age: 'early' });          // (no pilot in the far shape: nobody can see one from there)
  if (!far) {
    skin.push(can.fairing);
    dark.push(...K.probes(BODY, [-6.5], 0.8), ...[1, -1].flatMap(s => vents({ x0: s * 0.3, x1: s * 0.44, z: 5.35, n: 7, gap: 0.085, deep: 0.035, skinY: BODY.topY })),
    K.pitot([TIP_X + 0.14, wingY(TIP_X), -0.28], 0.6), K.blade(0, BODY.bottomY(-1.5, 0), -1.5, -1));
    out.frame = can.frame; out.seat = K.merge([c.seat, ...can.struts]);          // (no formation-light strips: its age had none)
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(far ? nz.shell : [...nz.shell, ...hinges({ y: PIPE_Y, z: EYELID.z, r: 0.474 }), ...seat({ y: PIPE_Y, z: EYELID.z, r: 0.444, inner: 0.41 })]), bores: nz.bore, discs: [nz.disc] });

  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, PIPE_Y, 7.73]], flameWide: 0.8,
    wingtipR: [TIP_X + 0.14, wingY(TIP_X), 3.7], wingtipL: [-TIP_X - 0.14, wingY(TIP_X), 3.7],
    lights: { right: [TIP_X + 0.34, wingY(TIP_X), 1.7], left: [-TIP_X - 0.34, wingY(TIP_X), 1.7], tail: [0, 3.55, 8.4], beacon: [0, BODY.topY(0.5, 0) + 0.04, 0.5] },
    gun: [0.5, -0.3, -6.65],
    // (each at the middle of its rail's underside: a store hangs with the top of its shoe here, stores.js)
    rails: RAILS.flatMap(x => { const st = wingAt(1)(x); return [[x, st.le[1] - st.t * 0.42 - 0.305, st.le[2] + 0.95], [-x, st.le[1] - st.t * 0.42 - 0.305, st.le[2] + 0.95]]; }),
  };
  const WING = [[0.78, -2.53], [TIP_X, 1.0], [TIP_X, 2.55], [3.18, 1.82], [0.78, 1.0]];
  const TAIL = [[3.6, 0], [6.9, 2.9], [8.5, 2.9], [7.3, 0]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, -2.9], ...WING, [0.3, 0.83]],
    STAB: [[0.6, 5.45], [2.5, 7.0], [2.5, 7.9], [0.6, 7.03]], stabHinge: [[0.6, 6.4], [2.5, 7.5]],
    TAIL, tailFull: [[3.3, -0.3], ...TAIL, [7.3, -0.3]], finMark: { x: 6.4, y: 1.6, sx: 5.5, sy: 0.5, rx: 7.1, ry: 2.5 },          // (the number 0.8 m wide and the roundel 0.4 m: both between the leading edge and the rudder's hinge)
    soot: [[0, 6.9]], mark: { x: 3.9, z: 0.8, tx: 3.9, tz: 0.85 }, well: CAN.well(WELL_Z[0], WELL_Z[1], 0.03, 10),
    more: [
      { pts: [[1.15, 0.4], [3.05, 1.05]], mirror: true }, { pts: [[3.3, 1.2], [5.1, 1.97]], mirror: true },                  // flap and aileron hinges
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),                                                                // the slats' rear edges
      { pts: [[5.24, 0.1], [5.24, 3.3], [5.64, 3.3], [5.64, 0.1]], closed: true, mirror: true },                             // the tip tanks
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
