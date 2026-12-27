// The SJ-50 Slipjib: a record-breaking fighter, all needle and arrowhead: it looks as if it were doing twice the speed of sound standing still.
// An invented design (round 16; the one before it, with a wing that turned askew, is gone). One sharp edge runs from the nose into the wing without a
// corner; the wing is a cranked arrow, 69 degrees inside and 49 outside; behind, the edge is a W whose strokes run along the leading edges' own
// directions, and whose two middle points are long tail flaps beside the pipes: there is no tailplane. Two engines lie close together under barrels
// that rise out of a flat back; two swept fins stand on its shoulders and lean IN 17 degrees, as no two-finned fighter of its kind has them (round 23; out, it came near one). The trunks under the edge begin in raked mouths.
// The body and its mouths are sj50-body.js; docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { boatTail } from './boattail.js';
import { door } from './ashwing.js';
import { aerial, scoop } from './vents.js';
import { BODY, ENGINE, FORE, LIP, NOSE_Z, TAIL_Z, WING, fus, shell, topY, bottomY, wingAt } from './sj50-body.js';

const { DEG, lerp, clamp } = K;
const LE = x => wingAt(1)(x).le[2], TE = x => wingAt(1)(x).te[2], wingY = x => wingAt(1)(x).le[1], TIP_X = 5.5, CRANK_X = 2.72;
const under = K.under(wingAt(1));
// ---- what moves on the wing: a straight hinge line for each, from (a, za) to (b, zb)
const hinge = (a, za, b, zb) => ({ a, b, za, zb, z: s => lerp(za, zb, (s - a) / (b - a)), frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const TAILFLAP = hinge(1.74, 5.98, 2.36, 5.72), FLAP = hinge(2.88, 5.02, 3.7, 5.62), AILERON = hinge(3.92, 5.52, 5.06, 4.55), SLAT = { a: 2.95, b: 5.02, frac: 0.12, under: 0.05 };

// ---- the fins
const CANT = -17 * DEG, FOOT = [1.41, 0.12], FIN_H = 2.55, FIN = { le0: 3.42, te0: 7.08, le1: 6.5, te1: 7.62 };
const finAt = sign => tipped(F.finSections(sign, FOOT, CANT, [[-0.1, FIN.le0 - 0.12, FIN.te0 - 0.02, 0.034], [0, FIN.le0, FIN.te0, 0.036], [FIN_H, FIN.le1, FIN.te1, 0.04]]), FIN_H, { run: 0.24, lead: 0.42, trail: 0.02, round: false });
const RUDDER = { a: 0.34, b: 2.2, frac: st => 1 - lerp(0.98, 0.5, st.s / FIN_H) / K.chordOf(st) };

const PIPE = { y: ENGINE.y, start: 6.98, exit: 8.34, r0: 0.6, r1: 0.45, petals: 16 };

// ---- the seat: one long low hood, gold, its bow as thin as a line
const CAN = K.hood({ topY, z0: -7.15, z1: -1.4, crown: [-4.8, 1.12], wide: [-5.1, 0.465], end: [-3.3, 0.95, 0.36], lean: 25, bend: 0.95, blunt: 0.62, tail: 0.3 });
const BOW_Z = -5.8, EYE_Z = -5.42, HEAD = [0, 0.85, -5.07];

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { r: 0.55 } });
  const noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  let slatLine = null;
  yield;

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', whole = wingAt(s), k = plain ? 10 : 13;
    const w = q => { const st = whole(q); if (q < 1.45) st.le[2] = Math.max(st.le[2], -1.3); return st; };          // (its root stops short inside the body: it would stand in the duct)
    // ---- the wing in three lengths that meet along the airflow: the arrow with its tail flap, the crank with the flap, the outer panel with the aileron
    if (far) skin.push(...F.wingPanel({ sign: s, at: w, far, spans: [1.0, 1.67, 2.72, 3.75, TIP_X] }).fixed);
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const p = F.wingPanel({ sign: s, at: w, spans, cut, k, wicks }); skin.push(...p.fixed); dark.push(...p.dark); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); };
      piece('tailflap', [1.0, 1.31, 1.34, 1.5, 1.58, 1.67, 1.83, 2.0, 2.72, 2.85], TAILFLAP, { pitch: -19 * DEG, roll: -s * 7 * DEG, max: 25 * DEG });
      yield;
      piece('flap', [2.85, 3.75], FLAP, { flap: 28 * DEG, max: 32 * DEG });
      piece('aileron', [3.75, 3.86, 5.14, 5.38, TIP_X], AILERON, { roll: -s * 20 * DEG, flap: 6 * DEG, max: 26 * DEG }, 2);
      yield;
      const sl = F.slat({ sign: s, at: w, ...SLAT }); F.mover(out, 'slat' + side, sl.geo, sl.origin, sl.axis, { flap: -17 * DEG, max: 19 * DEG }); if (s > 0) slatLine = sl.line;
    }
    yield;

    // ---- the fin and its rudder
    const at = finAt(s), f = F.fin({ sign: s, at, far, k: plain ? 9 : 12, spans: far ? [-0.1, FIN_H] : [-0.1, 1.0, 2.0, ...tipSpans(FIN_H, 0.24, false)], cut: RUDDER, wicks: 2 });
    skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: BODY, at, normal: at.normal, from: -0.1, r: 0.16, out: 0.2, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
    yield;

    // ---- the pipe
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: 6.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'feathers', count: 18 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;

    if (!far) {
      // a slim rail under the outer panel
      skin.push(...F.rail(s * RAIL.x, under(3.6, RAIL.x), RAIL.z0, RAIL.z1, RAIL.drop));
      // light strips: along the nose under the hood's edge, and high on the outside of the fin
      lights.push(F.bodyStrip(BODY, s, -6.7, -5.8, 0.87, 0.925), F.finStrip(at, 1.72, 1.8));
      if (!plain) {
        // the jacks of the flap and the aileron, slim as pencils under the wing
        for (const [x, h] of [[3.3, FLAP], [4.4, AILERON]]) skin.push(...K.tracks({ sign: s, at: w, xs: [x], hinge: h.frac, long: 0.85, rx: 0.036, ry: 0.055, uv: F.uvBottom }));
        // a flush scoop beside the spine for the generators' cooling air, gills over each engine, the engine's doors
        const sc = scoop({ x: s * 0.4, z: -1.75, long: 0.62, wide: 0.085, high: 0.07, skinY: topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
        for (const [q, z0, z1] of [[-0.13, 4.35, 5.25], [0, 4.5, 5.4], [0.13, 4.65, 5.55]]) dark.push(slot(s * (ENGINE.x + q), z0, z1, 0.018));
        for (const [z0, z1] of [[3.35, 4.95], [5.0, 6.5]]) skin.push(...door({ sign: s, x0: 0.3, x1: 0.98, z0, z1, body: BODY, uv: F.uvBottom, proud: 0.01 }));
      }
    }
  }
  yield;
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: 8.08, edge: 0.03, uvTop: F.uvTop, uvBottom: F.uvBottom });
    for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975);          // (its flanks beside the pipes: scorched plate)
    skin.push(...tail);
    // the air brake: a long plate in the hollow of the back between the barrels
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
  }
  yield;
  if (!far) dark.push(...K.probes(BODY, [-8.45]), gunport(), aerial('shark', -0.6, topY), K.blade(0, bottomY(3.1, 0), 3.1, -1));
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.026, slant: 0.2, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);

  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat });
  if (lights.length) out.lights = K.merge(lights);
  if (!far && !plain) out.bays = [BAY];

  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66,
    wingtipR: [TIP_X, wingY(TIP_X), 4.85], wingtipL: [-TIP_X, wingY(TIP_X), 4.85],
    lights: { right: [5.33, wingY(5.33), LE(5.33) + 0.06], left: [-5.33, wingY(5.33), LE(5.33) + 0.06], tail: [0, ENGINE.y, 8.11], beacon: [0, topY(-1.2, 0) + 0.05, -1.2] },
    mist: [{ wing: [[1.3, LE(1.3)], [CRANK_X, LE(CRANK_X)], [5.2, LE(5.2)], [5.2, TE(5.2)], [1.3, 6.2]], y: wingY(1.3), rise: -0.013 }],
    gun: [-GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1],
    rails: [...[1, -1].map(s => [s * RAIL.x, under(3.6, RAIL.x) - RAIL.drop - 0.066, 2.6]), ...[1, -1].map(s => ({ at: [s * 0.29, -0.2, 0.62], bay: true, leave: [s * 0.29, -1.45, 0.2] }))],
  };
  const wing = [[1.3, LE(1.3)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.75, TE(3.75)], [1.3, TE(1.3)]], TAIL = [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]];
  out.paint = {
    fus, NOSE_Z, TAIL_Z, WING: wing, wingFull: [[1.0, LE(1.0)], [CRANK_X, LE(CRANK_X)], [5.14, LE(5.14)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.75, TE(3.75)], [2.72, TE(2.72)], [1.67, TE(1.67)], [1.0, TE(1.0)]],
    STAB: null, TAIL, tailFull: [[FIN.le0 - 0.1, -0.1], ...TAIL, [FIN.te0, -0.1]], finMark: { x: 6.1, y: 1.3, sx: 5.85, sy: 0.55, rx: 6.6, ry: 1.95 },
    soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z + 0.2]), mark: { x: 3.9, z: 4.1, tx: 3.9, tz: 4.2 }, well: CAN.well(EYE_Z - 0.8, EYE_Z + 1.25, 0.045, 10),
    // A racer's coat: thin, flush, and polished where the air wears it: one bright line from the nose's edge out along the wing and up the fins
    finish: 'smooth', radome: -8.0,
    zones: [
      { kind: 'steel', on: 'both', pts: [...EDGE.map(z => [fus(z).w + 0.04, z]), ...EDGE.slice().reverse().map(z => [fus(z).w - 0.045, z])] },
      { kind: 'steel', on: 'both', pts: [[1.45, LE(1.45) - 0.05], [CRANK_X, LE(CRANK_X) - 0.05], [5.14, LE(5.14) - 0.05], [TIP_X, LE(TIP_X)], [TIP_X - 0.02, LE(TIP_X) + 0.1], [5.1, LE(5.1) + 0.12], [CRANK_X - 0.02, LE(CRANK_X) + 0.14], [1.45, LE(1.45) + 0.2]] },
      { kind: 'steel', on: 'fin', pts: [[FIN.le0 - 0.05, 0], [FIN.le1 - 0.05, FIN_H], [FIN.le1 + 0.13, FIN_H], [FIN.le0 + 0.14, 0]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.33, 6.62], [-0.99, 6.3], [-0.66, 6.62], [-0.33, 6.3], [0, 6.62], [0.33, 6.3], [0.66, 6.62], [0.99, 6.3], [1.33, 6.62], [1.33, 8.3], [-1.33, 8.3]], from: [0, 8.2] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.14, -7.95], [0.14, -7.95], [0.46, -6.2], [0.5, -5.6], [-0.5, -5.6], [-0.46, -6.2]] },          // (matt black round the windscreen's foot, against glare)
      { kind: 'soot', on: 'top', mirror: false, pts: [[-1.05, GUN.z - 0.35], [-0.95, GUN.z - 0.35], [-0.92, GUN.z + 0.9], [-1.08, GUN.z + 0.9]], from: [-1.0, GUN.z - 0.35] },
    ],
    vents: [[0.68, 5.45, 'top', 0.28], [-0.68, 5.45, 'top', 0.28], [0.4, -1.1, 'top', 0.12], [-0.4, -1.1, 'top', 0.12], [0.62, 6.55, 'bottom', 0.2], [-0.62, 6.55, 'bottom', 0.2]],
    more: [
      ...[TAILFLAP, FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),
      { pts: [[CRANK_X + 0.13, LE(CRANK_X + 0.13)], [CRANK_X + 0.13, TE(CRANK_X + 0.13)]], mirror: true },              // where the outer panel bolts on
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [[0.3, 3.35], [0.98, 3.35], [0.98, 6.2], [0.3, 6.2]], closed: true, mirror: true },                        // the engines' doors
      { pts: [[1.9, 0.6], [2.6, 1.6], [2.6, 4.4], [1.9, 4.6]], closed: true, mirror: true },                            // the tank in the wing
      { pts: [[0.5, -6.7], [0.7, -6.1], [0.66, -5.3], [0.5, -5.3]], closed: true, mirror: true },                      // the electronics beside the seat
      { pts: [[0.55, -2.6], [1.15, -2.3], [1.15, -0.6], [0.55, -0.6]], closed: true, mirror: true },                    // the panel over the duct
      { pts: [[-1.5, -2.45], [1.5, -2.45]] }, { pts: [[-1.72, 3.0], [1.72, 3.0]] },                                    // where the body's lengths are joined
    ],
  };
  return out;
}
// a cooling slot that lies along the air over an engine, pointed at both ends: three a side, each a little behind the last
// (round 17: for the painter, not of triangles: three dark slits side by side broke up into dashes)
const slot = (x, z0, z1, w) => (!K.GRADE.plain ? K.inked([{ uv: [F.uvTop(x, z0), F.uvTop(x, z1)], w: 2 * w, kind: 'slat' }]) : K.surface([0, 0.12, 0.5, 0.88, 1].map((t, i) => [-1, 0, 1].map(k => { const px = x + k * w * (i % 4 ? 1 : 0.1), z = lerp(z0, z1, t); return [px, topY(z, px) + 0.009, z]; })), K.DARK_UV, [0, 1, 0]));
// the gun fires through a slit in the shoulder, flush with it: pointed ahead, square behind
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.015], [0.14, 0.015]].map(([dz, w]) => [-w, 0, w].map(d => [-GUN.x + d, topY(GUN.z + dz, GUN.x - d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);
const RAIL = { x: 3.5, z0: 2.35, z1: 5.2, drop: 0.24 }, BRAKE = { x: 0.36, z0: 0.9, z1: 2.7 }, BAY = { x0: -0.62, x1: 0.62, z0: -1.75, z1: 2.95, deep: 0.72 }, GUN = { x: 1.0, z: -3.3 };
const EDGE = [-9.3, -8.7, -7.8, -7, -6.2, -5.4, -4.6, -3.8, -3, -2.4];          // (the body's own sharp edge, for the painter)
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
