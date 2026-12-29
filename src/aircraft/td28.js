// The TD-28 Thistledown: the leader of a flight of three that takes off as one. An invented design (round 42).
// From above: a long thin nose whose one sharp edge opens without a corner into a short, broad, cropped arrow of a wing; and at each end of that wing, along a dead straight
// seam, a whole small aircraft: a slim edged body with a wing, an aileron, a fin above and a keel below, all its own (td28-seed.js). They are its outer wings until they are
// let go. The mother has no tail and no fin: her two pipes are lozenges, their outer corners the body's own edge run on to the very end.
// The mouths lie under that edge, behind a swelling of the skin that throws the slow air off sideways: no plate stands before them.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces, bx27-body.js the body made of round things under one skin.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import * as S from './td28-seed.js';
import { boxed } from './slot.js';
import { boatTail } from './boattail.js';
import { door } from './ashwing.js';
import { aerial, scoop } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

// ---- the body: one thin edge from the nose into the wing; over it a slim back for the pilot and the engines, under it a keel, and behind the mouths two trunks
const NOSE_Z = -8.95, TAIL_Z = 6.75, ENGINE_X = 0.67, ENGINE_Y = 0.0, LIP = -3.35, JOIN = [-3.0, -2.1], TRUNK_TO = -1.2;
const TOP = [
  // z     w     yt    yc     a    b
  [-8.95, 0.02, -0.165, -0.185, 2.0, 0.8],
  [-8.65, 0.13, -0.07, -0.175, 2.0, 0.9],
  [-7.8, 0.31, 0.075, -0.145, 2.0, 1.0],
  [-6.6, 0.53, 0.21, -0.10, 1.9, 1.15],
  [-5.2, 0.80, 0.30, -0.06, 1.8, 1.35],
  [-3.8, 1.18, 0.34, -0.035, 1.8, 1.6],
  [-2.2, 1.5, 0.36, -0.015, 1.8, 1.7],
  [-0.4, 1.66, 0.36, 0.0, 1.9, 1.6],
  [2.0, 1.68, 0.34, 0.0, 2.0, 1.4],
  [4.4, 1.55, 0.28, 0.0, 2.2, 1.3],
  [6.0, 1.39, 0.18, 0.0, 2.6, 1.1],
  [TAIL_Z, 1.31, 0.10, 0.0, 2.8, 1.0],
];
const rows = under => TOP.map(([z, w, yt, yc, a, b], i) => [z, w, yt, under[i][0], yc, a, b, under[i][1], under[i][2]]);
const KEEL = [[-0.205, 2, 0.8], [-0.285, 2, 0.8], [-0.41, 2, 0.8], [-0.53, 2.1, 0.95], [-0.61, 2, 1.3], [-0.65, 1.7, 3.4], [-0.67, 1.55, 4.2], [-0.66, 1.6, 4.2], [-0.6, 2, 2], [-0.5, 2, 2], [-0.4, 2, 2], [-0.3, 2, 2]];
const TRUNKS = [[-0.205, 2, 0.8], [-0.285, 2, 0.8], [-0.41, 2, 0.8], [-0.53, 2.1, 0.95], [-0.61, 3, 0.9], [-0.65, 3.6, 0.75], [-0.67, 4, 0.7], [-0.68, 4.2, 0.7], [-0.665, 4, 0.72], [-0.57, 3.4, 0.8], [-0.35, 2.6, 1.0], [-0.16, 2.6, 1.0]];
const SPINE = [[-6.4, 0.3, 0.02], [-4.6, 0.4, 0.22], [-3.2, 0.42, 0.27], [-1.0, 0.4, 0.22], [2.0, 0.34, 0.1], [4.6, 0.3, 0.02], [TAIL_Z, 0.3, 0.0]];
// (the engines' barrels: round under the wing's root, drawn out behind to a lozenge)
const barrels = under => ({ k: 0.42, kDown: under ? 0.3 : 0.02, rows: [[-5.2, 0.44, -0.4, 0.3, 0.1, 0.05, 2, 2.4], [-3.4, 0.5, -0.1, 0.4, 0.27, 0.3, 2, 2.4], [-1.4, 0.6, -0.04, 0.54, 0.46, 0.5, 2, 2.4], [1.4, 0.66, 0.0, 0.6, 0.56, 0.56, 2, 2.2], [3.8, 0.67, 0.0, 0.62, 0.55, 0.54, 1.85, 1.9], [5.6, 0.67, 0.0, 0.64, 0.5, 0.48, 1.5, 1.5], [TAIL_Z, 0.67, 0.0, 0.635, 0.47, 0.45, 1.3, 1.3]] });
const FORE = B.blended({ base: rows(KEEL), spine: SPINE, tubes: [barrels(false)].map(t => ({ ...t, rows: t.rows.map(r => [r[0], r[1], r[2], r[3], r[4], 0.05, r[6], r[7]]) })) });
const AFT = B.blended({ base: rows(TRUNKS), spine: SPINE, tubes: [barrels(true)] });
export const BODY = B.joined(FORE, AFT, ...JOIN);
const { topY, bottomY } = BODY;
const RINGS = [-8.95, -8.88, -8.74, -8.5, -8.15, -7.65, -7.0, -6.4, -5.8, -5.2, -4.6, -4.0, -3.5, -3.15, -2.95, -2.75, -2.5, -2.25, -1.9, -1.4, -0.8, -0.2, 0.5, 1.2, 1.9, 2.6, 3.3, 4.0, 4.6, 5.2, 5.75, 6.25, 6.6, TAIL_Z], FAR_RINGS = [-8.95, -8.0, -6.4, -4.6, -2.8, -0.8, 1.9, 4.6, TAIL_Z];
const MOUTH = { x: 0.88, y: -0.37, w: 0.375, h: 0.3, square: 0.5, lean: 0.06 }, RAKE = [0.55, 0.8];

// ---- the mother's wing: short, broad, thick enough at its end to carry another aircraft
const ROOT_X = 1.1, SEAM = S.SEAM, WY = S.WY;
const LE = B.line1([[ROOT_X, -2.9], [1.42, -2.1], [1.55, -1.72], [1.7, -1.3], [1.95, -0.78], [2.4, -0.1], [3.0, 0.6], [3.6, 1.24], [4.2, 1.86], [SEAM, 2.04]]), THICK = B.line1([[ROOT_X, 0.022], [1.55, 0.026], [2.2, 0.043], [3.0, 0.057], [4.2, 0.074], [SEAM, 0.074]]);
const TE = B.line1([[ROOT_X, 6.1], [1.6, 5.78], [2.2, 5.3], [3.0, 4.86], [4.2, 4.62], [SEAM, 4.6]]);
const wingAt = sign => x => { const st = { le: [sign * x, WY, LE(x)], te: [sign * x, WY, TE(x)], s: x }; st.t = K.chordOf(st) * THICK(clamp(x, ROOT_X, SEAM)); return st; };
const ELEVON = { a: 2.15, b: 4.02, chord: x => lerp(0.98, 0.74, (x - 2.15) / 1.87) };
const SPANS = [ROOT_X, 1.42, 1.55, 1.68, 1.85, 2.15, 2.45, 2.8, 3.2, 3.6, 4.02, 4.2, SEAM];

// ---- the pipes: a round pipe's pieces made a lozenge
const PIPE = { start: 6.45, exit: 7.78, r0: 0.5, r1: 0.385, petals: 12 }, WIDE = 1.2, FLAT = 0.86, SHARP = 1.3;
// (how far out the skin's end is for the round pipe before it is made a lozenge, so that the collar still begins at the skin's own edge afterwards)
const skinFor = (x, y) => { const edge = K.edgeOf(BODY, TAIL_Z, x, y); return a => { const c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** SHARP + Math.abs(s) ** SHARP) ** (1 / SHARP), u = c * WIDE, v = s * FLAT, l = Math.hypot(u, v), mid = x * u < 0 ? (Math.abs(x) - 0.2) * l / Math.abs(u) : 9; return Math.min(edge(Math.atan2(v, u)), mid) / (k * l); }; };          // (and never past the middle line)

// ---- the seat
const CAN = K.hood({ topY, z0: -7.35, z1: -0.9, crown: [-4.75, 0.905], wide: [-5.0, 0.455], end: [-2.75, 0.70, 0.33], lean: 28, bend: 0.95, blunt: 0.6, tail: 0.32 });
const BOW_Z = -5.75, HEAD = [0, 0.62, -5.0], EYE_Z = -5.35;

// (all of it is carried inside, in two bays one behind the other in the flat belly between the trunks: the short pair ahead, the long pair behind. Nothing hangs under the wing: that is where the seeds are)
const BAYS = [{ x0: -0.55, x1: 0.55, z0: -2.25, z1: 0.75, deep: 0.62, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.55, x1: 0.55, z0: 0.87, z1: 5.17, deep: 0.76, every: 0.8, pipes: 3, nz: 6 }];
const inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.5, z - 0.4] }));
const RIB = 4.09, BRAKE = { x: 0.4, z0: 0.9, z1: 2.5 }, GUN = { x: -0.98, z: -3.75 };

// the gun fires through a slit in the shoulder, flush with it: pointed ahead, square behind
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.016], [0.14, 0.016]].map(([dz, w]) => [-w, 0, w].map(d => [GUN.x + d, topY(GUN.z + dz, GUN.x + d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, FAR_RINGS, 9), ...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.5, cols: 9 }));
  else {
    const cuts = [0, 11, 22, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), 33)); yield; }
    skin.push(...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.36 }));
  }
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    // ---- the mother's wing and its one long elevon
    const w = F.wingPanel({ sign: s, at, far, k: 12, spans: far ? [ROOT_X, 2.5, SEAM] : SPANS, cut: { a: ELEVON.a, b: ELEVON.b, frac: st => 1 - ELEVON.chord(st.s) / K.chordOf(st) } });
    skin.push(...w.fixed);
    if (w.moving) F.mover(out, 'elevon' + side, w.moving, w.hinge.origin, w.hinge.axis, { pitch: -20 * DEG, roll: -s * 12 * DEG, flap: 12 * DEG, max: 27 * DEG });
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.meshed(at, SPANS), normal: [0, 1, 0], from: ROOT_X, r: 0.3, out: 0.42, to: ELEVON.a - 0.03, fine: 0.5, K: 12, uvUp: F.up, uvDown: F.down }));
    yield;
    // ---- the seed on its end. All of it rides one piece, which is gone when it is let go
    const q = S.seedPieces(s, { far });
    F.mover(out, 'seed' + side, K.merge(q.skin), [0, 0, 0], [1, 0, 0], { trait: 0.02, gone: true, max: 0.02 });
    for (const [name, p, drive] of [['aileron', q.aileron, { roll: -s * 22 * DEG, flap: 6 * DEG, max: 27 * DEG }], ['rudder', q.rudder, { yaw: 22 * DEG, brake: -s * 14 * DEG, max: 28 * DEG }]])
      if (p.moving) F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, { ...drive, gone: true, parent: 'seed' + side });
    yield;
    if (!far && !plain) skin.push(...S.seamFace(s, at));
    // ---- the mouth under the edge, and the swelling ahead of it
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvBottom, n: far ? 8 : 36, rows: far ? 1 : 6, far });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    // ---- the pipe
    const kit = K.nozzle({ x: s * ENGINE_X, y: ENGINE_Y, ...PIPE, pipeEnd: 5.6, tail: TAIL_Z, skin: skinFor(s * ENGINE_X, ENGINE_Y), n: far ? 8 : 26, far });
    boxed([...kit.shell, kit.bore, kit.disc, ...kit.dark], s * ENGINE_X, ENGINE_Y, { wide: WIDE, flat: FLAT, p: SHARP });
    noz.push(...kit.shell); bores.push(kit.bore); discs.push(kit.disc); dark.push(...kit.dark);
  }
  yield;
  if (!far) {
    // the back between the pipes, closed to an edge
    const tail = boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: PIPE.r0 * WIDE, r1: PIPE.r1 * WIDE, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: 7.5, edge: 0.025, wide: 0.3, flat: FLAT / WIDE, p: SHARP, uvTop, uvBottom });
    for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975);          // (its flanks beside the pipes: scorched plate)
    skin.push(...tail);
    // the air brake: a long plate in the hollow of the back between the engines
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 6 });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG });
    if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-8.3]), aerial('shark', 3.55, topY), K.blade(0, bottomY(-3.9, 0), -3.9, -1), gunport());
    for (const s of [1, -1]) {
      lights.push(F.bodyStrip(BODY, s, -7.0, -6.3, 0.83, 0.92));
      if (plain) continue;
      // jacks of the elevon, the engines' doors, a flush scoop on each shoulder for the generators
      skin.push(...K.tracks({ sign: s, at: wingAt(s), xs: [2.45, 3.65], hinge: st => 1 - ELEVON.chord(st.s) / K.chordOf(st), long: 0.95, rx: 0.045, ry: 0.065, uv: uvBottom }));
      for (const [z0, z1] of [[3.75, 5.0], [5.06, 6.35]]) skin.push(...door({ sign: s, x0: 0.36, x1: 1.0, z0, z1, body: BODY, uv: uvBottom, proud: 0.01 }));
      const sc = scoop({ x: s * 0.42, z: 2.95, long: 0.6, wide: 0.09, high: 0.06, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      for (const [q, z0, z1] of [[-0.16, 4.5, 5.5], [0, 4.65, 5.65], [0.16, 4.8, 5.8]]) dark.push(K.inked([{ uv: [uvTop(s * (ENGINE_X + q), z0), uvTop(s * (ENGINE_X + q), z1)], w: 0.036, kind: 'slat' }]));
    }
    if (!plain) dark.push(hatches([[0.2, 0.52, -2.2, -1.1], [0.95, 1.35, -0.4, 0.8], [0.12, 0.38, -7.9, -7.2]]), hatches([[0.66, 1.2, 0.2, 1.3]], -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.32, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;

  const E = S.EDGE, tip = [S.TIP_X, E.wingY(S.TIP_X), E.STE(S.TIP_X) - 0.05], lamp = [4.08, WY, LE(4.08) + 0.05];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE_X, ENGINE_Y, PIPE.exit - 0.12]), flameWide: PIPE.r0 * WIDE * 0.92 / 0.66,
    wingtipR: { on: 'seedR', at: tip }, wingtipL: { on: 'seedL', at: [-tip[0], tip[1], tip[2]] },
    // (the lamps sit on the mother's own wing, ahead of the seam: they are there with the seeds away)
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [0, ENGINE_Y, 7.52], beacon: [0, topY(-0.6, 0) + 0.05, -0.6] },
    mist: [{ wing: [[1.5, LE(1.5)], [2.4, LE(2.4)], [SEAM, LE(SEAM)], [SEAM, TE(SEAM)], [1.5, TE(1.6)]], y: WY, rise: 0 }],
    gun: [GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.15],
    trait: [1, -1].map(s => [s * S.SX, WY, S.MID]),          // the middle of each seed as it sits on the wing, right and left: what S.flying() is built round
    rails: [...inBay([0.32, -0.15, -0.75]), ...inBay([0.27, 0.0, 2.95])],
  };
  const wing = [[1.6, LE(1.6)], [S.TIP_X, E.SLE(S.TIP_X)], [S.TIP_X, E.STE(S.TIP_X)], [SEAM, TE(SEAM)], [1.6, TE(1.6)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING: wing,
    wingFull: [[ROOT_X, LE(ROOT_X)], ...[1.55, 1.95, 2.4, 3.0, 3.6, SEAM].map(x => [x, LE(x)]), ...S.OUTLINE, ...[3.0, 2.2, 1.6, ROOT_X].map(x => [x, TE(x)])],
    tally: { from: -4.6, to: -3.0, at: z => [-0.5, topY(z, -0.5)] },
    STAB: null, ...S.FINPAINT, soot: [1, -1].map(s => [s * ENGINE_X, TAIL_Z + 0.2]), mark: { x: 2.95, z: 2.9, tx: 2.95, tz: 3.0 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.3, 0.045, 10),
    // Ceramic: flush, saw-toothed where a panel opens, bare metal only along the seam and at the hot end
    finish: 'smooth', radome: -8.1,
    zones: [
      { kind: 'steel', on: 'both', pts: [[RIB, LE(4.2) - 0.12], [4.215, LE(4.2) - 0.1], [4.215, TE(4.2) + 0.05], [RIB, TE(4.2) + 0.05]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.4, 6.22], [-1.0, 5.95], [-0.67, 6.22], [-0.33, 5.95], [0, 6.22], [0.33, 5.95], [0.67, 6.22], [1.0, 5.95], [1.4, 6.22], [1.4, 7.8], [-1.4, 7.8]], from: [0, 7.7] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.12, -7.8], [0.12, -7.8], [0.42, -6.1], [0.46, -5.5], [-0.46, -5.5], [-0.42, -6.1]] },          // (matt black round the windscreen's foot, against glare)
      { kind: 'soot', on: 'top', mirror: false, pts: [[GUN.x - 0.05, GUN.z - 0.4], [GUN.x + 0.05, GUN.z - 0.4], [GUN.x + 0.08, GUN.z + 0.8], [GUN.x - 0.08, GUN.z + 0.8]], from: [GUN.x, GUN.z - 0.4] },
    ],
    vents: [[0.67, 5.7, 'top', 0.28], [-0.67, 5.7, 'top', 0.28], [0.42, 3.5, 'top', 0.12], [-0.42, 3.5, 'top', 0.12], [0.66, 6.3, 'bottom', 0.2], [-0.66, 6.3, 'bottom', 0.2]],
    more: [
      { pts: [[ELEVON.a, TE(ELEVON.a) - ELEVON.chord(ELEVON.a)], [ELEVON.b, TE(ELEVON.b) - ELEVON.chord(ELEVON.b)]], mirror: true },
      { pts: [[RIB, LE(RIB)], [RIB, TE(RIB)]], mirror: true },      // the rib that carries the seed
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [[1.95, LE(1.95) + 0.42], [2.4, LE(2.4) + 0.36], [3.0, LE(3.0) + 0.32], [3.6, LE(3.6) + 0.29], [RIB, LE(RIB) + 0.27]], mirror: true },       // the wing's nose
      { pts: [[2.0, 1.0], [2.7, 1.5], [2.7, 3.6], [2.0, 3.8]], closed: true, mirror: true }, { pts: [[2.95, 1.55], [3.8, 2.2], [3.8, 3.6], [2.95, 3.6]], closed: true, mirror: true },   // the tanks in the wing
      { pts: [[0.36, 3.75], [1.0, 3.75], [1.0, 6.35], [0.36, 6.35]], closed: true, mirror: true },
      { pts: [[0.5, -5.9], [0.7, -5.7], [0.8, -4.7], [0.55, -4.7]], closed: true, mirror: true },
      { pts: [[-1.5, -2.3], [1.5, -2.3]] }, { pts: [[-1.65, 2.6], [1.65, 2.6]] },
      ...S.LINES,
    ],
  };
  return out;
}
export const build = K.whole(steps);
