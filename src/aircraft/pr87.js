// The PR-87 Parhelion: it goes to the top of the sky. An invented design (round 42).
// Its wings are a closed ring: the front pair sweeps back and up from the belly, the rear pair forward and down from the top of the fin, and they meet at the tips in two slim spindles. From
// above a diamond with a needle through it and two windows of sky; from ahead a flat rhombus. Each pair holds the other up, so all four are thin as a blade. One great pipe, and under it the
// bell of a rocket (`trait`). White above, black heat tiles below, for it comes home from where there is no air. docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { aerial, scoop } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

// ---- the body: a needle that fills to one round barrel, and under its tail the rocket's own long blister
const NOSE_Z = -9.1, TAIL_Z = 7.35, ENGINE_Y = 0.06, LIP = -2.95, JOIN = [-2.0, -1.2], TRUNK_TO = -0.3;
const HULL = [
  // z     w     yt    yb     yc     a    b    under
  [-9.1, 0.02, -0.18, -0.22, -0.20, 2.0, 0.75, 2.0, 0.7],
  [-8.8, 0.115, -0.085, -0.31, -0.19, 2.0, 0.75, 2.0, 0.68],
  [-7.9, 0.27, 0.085, -0.43, -0.155, 2.0, 0.75, 2.0, 0.66],
  [-6.7, 0.44, 0.24, -0.53, -0.11, 2.0, 0.75, 2.1, 0.64],
  [-5.3, 0.6, 0.35, -0.60, -0.07, 2.1, 0.75, 2.2, 0.62],
  [-3.9, 0.70, 0.42, -0.65, -0.04, 2.4, 0.62, 2.7, 0.54],
  [-2.4, 0.75, 0.46, -0.69, -0.02, 2.6, 0.52, 2.9, 0.5],
  [-0.6, 0.82, 0.5, -0.72, 0.0, 2.5, 0.54, 3.0, 0.5],
  [2.0, 0.85, 0.48, -0.72, 0.03, 2.2, 0.56, 3.0, 0.5],
  [5.0, 0.825, 0.4, -0.55, 0.05, 2.0, 0.5, 2.2, 0.5],
  [TAIL_Z, 0.82, 0.4, -0.4, 0.06, 2.0, 0.5, 2.0, 0.5],
];
const AFTER = HULL.map(r => r.slice()); { const wide = { '-2.4': 1.22, '-0.6': 1.16, 2: 1.0, 5: 0.84 }; for (const r of AFTER) if (wide[r[0]]) { r[1] = wide[r[0]]; r[5] = 3.2; r[6] = 0.5; r[7] = 3.6; r[8] = 0.46; } }
const SPINE = [[-6.6, 0.28, 0.0], [-4.6, 0.32, 0.12], [-3.0, 0.34, 0.24], [-0.5, 0.34, 0.26], [3.0, 0.3, 0.2], [TAIL_Z, 0.26, 0.1]];
const BARREL = { k: 0.3, rows: [[-1.6, 0, 0.0, 0.6, 0.5, 0.5, 2, 2], [1.5, 0, ENGINE_Y, 0.76, 0.72, 0.7, 2, 2], [TAIL_Z, 0, ENGINE_Y, 0.8, 0.79, 0.76, 2, 2]] }, BLISTER = { k: 0.2, kDown: 0.26, rows: [[1.6, 0, -0.3, 0.2, 0.05, 0.1, 2, 2], [4.0, 0, -0.66, 0.31, 0.1, 0.26, 2, 2], [TAIL_Z, 0, -0.86, 0.315, 0.1, 0.3, 2, 2]] };
const FORE = B.blended({ base: HULL, spine: SPINE }), AFT = B.blended({ base: AFTER, spine: SPINE, tubes: [BARREL, BLISTER] });
export const BODY = B.joined(FORE, AFT, ...JOIN), { topY, bottomY } = BODY;
const RINGS = [-9.1, -9.03, -8.88, -8.6, -8.2, -7.6, -6.9, -6.2, -5.5, -4.8, -4.1, -3.4, -2.8, -2.3, -2.0, -1.8, -1.6, -1.4, -1.2, -0.7, 0.0, 0.8, 1.7, 2.6, 3.5, 4.4, 5.3, 6.1, 6.8, 7.15, TAIL_Z];
const MOUTH = { x: 0.96, y: 0.02, w: 0.265, h: 0.42, square: 0.7, lean: -0.03 }, RAKE = [0.75, 0.18];

// ---- the ring: the front wing low, back and up; the rear wing high, forward and down
const ROOT_X = 0.66, TIP_X = 6.9, YF = x => -0.44 + (x - ROOT_X) * 0.224, YR = x => 2.8 - x * 0.252;
const FL = B.line1([[ROOT_X, -2.35], [1.0, -2.05], [1.5, -1.52], [2.5, -0.5], [4.0, 1.02], [5.6, 2.72], [TIP_X, 4.08]]), FT = B.line1([[ROOT_X, 1.75], [1.5, 1.45], [2.6, 1.78], [4.0, 2.72], [5.6, 4.16], [TIP_X, 5.4]]);
const RL = B.line1([[0, 6.35], [1.2, 6.12], [2.6, 5.66], [4.2, 5.04], [5.8, 4.5], [TIP_X, 4.2]]), RT = B.line1([[0, 8.95], [0.9, 8.4], [2.2, 7.7], [4.0, 6.85], [5.6, 6.1], [TIP_X, 5.52]]);
const thin = (st, k) => { st.t = Math.max(0.03, K.chordOf(st) * k); return st; };
const frontAt = s => x => thin({ le: [s * x, YF(x), FL(x)], te: [s * x, YF(x), FT(x)], s: x }, lerp(0.045, 0.052, clamp((x - 1) / 5, 0, 1))), rearAt = s => x => thin({ le: [s * x, YR(x), RL(x)], te: [s * x, YR(x), RT(x)], s: x }, 0.052);
const NF = s => [-s * 0.2186, 0.9758, 0], NR = s => [s * 0.2443, 0.9697, 0], SHEET_Z = 1.55;          // (on the sheet the rear wing lies SHEET_Z further back than it is: over the front one's tips and the back it would share their paint)
const FS = [ROOT_X, 0.95, 1.3, 1.7, 2.15, 2.7, 3.25, 3.7, 4.4, 5.1, 5.9, 6.5, TIP_X], RS = [0, 0.5, 1.1, 1.8, 2.5, 3.05, 3.7, 4.4, 5.1, 5.8, 6.4, TIP_X];
const cutAt = (a, b, c0, c1) => ({ a, b, frac: st => 1 - lerp(c0, c1, (st.s - a) / (b - a)) / K.chordOf(st) });
const FLAP = cutAt(1.7, 3.25, 0.62, 0.52), AILERON = cutAt(3.7, 5.9, 0.5, 0.42), ELEVATOR = cutAt(0.5, 2.5, 0.72, 0.6), OUTER = cutAt(3.05, 5.1, 0.54, 0.44);
// ---- the fin that carries the rear pair
const FIN = { y: 0.72, h: 2.08, le0: 4.0, te0: 7.3, le1: 6.3, te1: 8.95 };
const finAt = F.finSections(1, [0, FIN.y], 0, [[-0.25, FIN.le0 - 0.3, FIN.te0 - 0.1, 0.055], [0, FIN.le0, FIN.te0, 0.055], [1.2, 5.55, 8.2, 0.06], [FIN.h, FIN.le1, FIN.te1, 0.06]]);
const RUDDER = { a: 0.3, b: 1.72, frac: st => 1 - lerp(0.84, 0.62, st.s / FIN.h) / K.chordOf(st) };

const CAN = K.hood({ topY, z0: -7.25, z1: -0.9, crown: [-4.95, 0.93], wide: [-5.15, 0.44], end: [-3.6, 0.79, 0.31], lean: 28, bend: 0.95, blunt: 0.6, tail: 0.3 });
const BOW_Z = -5.95, HEAD = [0, 0.645, -5.2], EYE_Z = -5.55, PIPE = { x: 0, y: ENGINE_Y, start: 7.0, exit: 8.75, r0: 0.735, r1: 0.55, petals: 16 }, BELL = { y: -0.905, z0: 7.32, z1: 8.2, r: 0.26 };

const BAYS = [{ x0: -0.5, x1: 0.5, z0: -4.78, z1: -1.75, deep: 0.62, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.5, x1: 0.5, z0: -1.62, z1: 2.73, deep: 0.74, every: 0.8, pipes: 3, nz: 6 }], inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.7, z - 0.4] }));
const GUN = { x: -0.42, z: -6.2 }, BRAKE = { x: 0.26, z0: 0.4, z1: 2.2 };
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.016], [0.14, 0.016]].map(([dz, w]) => [-w, 0, w].map(d => [GUN.x + d, topY(GUN.z + dz, GUN.x + d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);
// ---- the rocket: a bell of bare metal out of the end of its blister, ribbed round, black within; and the lid that keeps the air out of it until it is wanted
const METAL = () => [0.855, 0.975], ringAt = (y, z, r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; });
function bell(n) {
  const { y, z0, z1, r } = BELL, at = t => lerp(z0, z1, t), R = t => lerp(0.13, r, Math.sin(t * Math.PI / 2) ** 0.8), rows = [ringAt(y, at(0) - 0.12, 0.2, n), ringAt(y, at(0), 0.2, n), ringAt(y, at(0.03), R(0.03), n)];
  for (const t of [0.2, 0.42, 0.66, 0.9]) rows.push(ringAt(y, at(t), R(t), n), ringAt(y, at(t) + 0.012, R(t) + 0.016, n), ringAt(y, at(t) + 0.05, R(t) + 0.016, n), ringAt(y, at(t) + 0.062, R(t + 0.06), n));
  rows.push(ringAt(y, at(1), r, n), ringAt(y, at(1), r - 0.02, n));
  return [K.surface(rows, METAL, null, [0, y, (z0 + z1) / 2]), K.surface([ringAt(y, at(1), r - 0.02, n), ringAt(y, at(0.6), R(0.6) - 0.02, n), ringAt(y, at(0.15), 0.12, n), ringAt(y, at(0.14), 0.002, n)], K.DARK_UV, null, [0, y, at(0.5)], true)];
}

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, [-9.1, -8, -6.4, -4.4, -2.6, -0.4, 2.6, 5.3, TAIL_Z], 9), ...B.endWall(BODY, { x: 0, y: ENGINE_Y, r: 0.68, cols: 9 }));
  else {
    const cuts = [0, 10, 20, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), 33)); yield; }
    skin.push(...B.endWall(BODY, { x: 0, y: ENGINE_Y, r: 0.69 }));
  }
  const up = F.up, down = F.down, upR = (x, y, z) => uvTop(x, z + SHEET_Z), downR = (x, y, z) => uvBottom(x, z + SHEET_Z);
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', fa = frontAt(s), ra = rearAt(s);
    const piece = (at, normal, uvs, spans, cut, name, drive, wicks = 0) => { const w = K.flyingSurface({ at, normal, spans, cut, wicks, K: plain ? 9 : 11, uvUp: uvs[0], uvDown: uvs[1] }); if (s < 0) w.hinge.axis.negate(); skin.push(...w.fixed); F.mover(out, name + side, w.moving, w.hinge.origin, w.hinge.axis, drive); };
    if (far) skin.push(...K.flyingSurface({ at: fa, far, K: 2, normal: NF(s), spans: [ROOT_X, 2.7, TIP_X], uvUp: up, uvDown: down }).fixed, ...K.flyingSurface({ at: ra, far, K: 2, normal: NR(s), spans: [0, 3, TIP_X], uvUp: upR, uvDown: downR }).fixed);
    else {
      // ---- the front pair: flap and aileron
      piece(fa, NF(s), [up, down], FS.filter(x => x <= 3.25).concat(3.48), FLAP, 'flap', { flap: 28 * DEG, max: 32 * DEG }); yield;
      piece(fa, NF(s), [up, down], [3.48, ...FS.filter(x => x > 3.5)], AILERON, 'aileron', { roll: -s * 20 * DEG, flap: 6 * DEG, max: 26 * DEG }); yield;
      skin.push(...K.fillet({ body: BODY, at: K.meshed(fa, FS), normal: NF(s), from: ROOT_X, r: 0.2, out: 0.3, to: FLAP.a - 0.03, fine: 0.5, K: 11, uvUp: up, uvDown: down }));
      // ---- the rear pair: elevators inside, and outside surfaces that help to roll
      piece(ra, NR(s), [upR, downR], RS.filter(x => x <= 2.5).concat(2.77), ELEVATOR, 'elevator', { pitch: -20 * DEG, max: 25 * DEG }); yield;
      piece(ra, NR(s), [upR, downR], [2.77, ...RS.filter(x => x > 3)], OUTER, 'rearFlap', { pitch: -13 * DEG, roll: -s * 13 * DEG, max: 24 * DEG }, 2); yield;
    }
    // ---- the spindle in which both end
    skin.push(K.pod({ x: s * TIP_X, y: 1.02, rx: 0.095, ry: 0.13, n: far ? 5 : 10, stations: [[3.3, 0.03], [3.5, 0.45], [4.1, 0.9], [4.9, 1], [5.7, 0.8], [6.4, 0.06]], uvTop, uvBottom }));
    // ---- the mouth, and the half cone in it that breaks the shock
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvTop, n: far ? 8 : 36, rows: far ? 1 : 6, far }); skin.push(it.skin); dark.push(it.inside);
    if (far) continue;
    skin.push(K.pod({ x: s * 0.72, y: 0.02, rx: 0.25, ry: 0.3, n: 12, stations: [[-3.95, 0.01], [-3.3, 0.36], [-2.75, 0.68], [-2.35, 0.8], [-1.9, 0.8]], uvTop: METAL, uvBottom: METAL }));
    lights.push(F.bodyStrip(BODY, s, -7.6, -6.9, 0.78, 0.9), F.finStrip(finAt, 1.28, 1.38, s));
    if (plain) continue;
    skin.push(...K.tracks({ sign: s, at: fa, xs: [2.4], hinge: FLAP.frac, long: 0.7, rx: 0.036, ry: 0.05, uv: uvBottom }), ...K.tracks({ sign: s, at: fa, xs: [4.8], hinge: AILERON.frac, long: 0.62, rx: 0.032, ry: 0.044, uv: uvBottom }));
    for (const [z0, z1] of [[3.9, 5.3], [5.36, 6.7]]) skin.push(...door({ sign: s, x0: 0.36, x1: 0.68, z0, z1, body: BODY, uv: uvBottom, proud: 0.01 }));
    const sc = scoop({ x: s * 0.46, z: 2.7, long: 0.6, wide: 0.08, high: 0.055, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
    for (const [q, z0, z1] of [[0.36, 4.7, 5.6], [0.48, 4.8, 5.7], [0.6, 4.9, 5.8]]) dark.push(K.inked([{ uv: [uvTop(s * q, z0), uvTop(s * q, z1)], w: 0.034, kind: 'slat' }]));
  }
  yield;
  const f = F.fin({ at: finAt, far, k: far ? 2 : 11, spans: far ? [-0.25, FIN.h] : [-0.25, 0, 0.3, 1.2, 1.72, FIN.h], cut: RUDDER, single: true }); skin.push(...f.fixed);
  if (f.moving) F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG });
  if (!far) {
    skin.push(...K.fillet({ body: BODY, at: finAt, normal: finAt.normal, from: -0.25, r: 0.16, out: 0.2, to: RUDDER.a - 0.03, K: 11, M: 3, uvUp: up, uvDown: up }));
    // (a slim body where the two rear wings meet on the fin)
    skin.push(K.pod({ x: 0, y: 2.8, rx: 0.105, ry: 0.11, n: 10, stations: [[5.95, 0.03], [6.15, 0.5], [6.7, 0.92], [7.6, 1], [8.5, 0.8], [9.15, 0.08]], uvTop: (x, z) => uvTop(x, z + 1.3), uvBottom: (x, z) => uvTop(x, z + 1.3) }));
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4 }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    skin.push(...bell(plain ? 10 : 22));
    dark.push(...K.probes(BODY, [-8.4]), K.pitot([0, -0.2, NOSE_Z], 0.9), gunport(), aerial('shark', 3.35, topY), K.blade(0, bottomY(-6.2, 0), -6.2, -1));
    if (!plain) dark.push(hatches([[0.12, 0.34, -8.1, -7.5], [0.5, 0.95, -1.0, 0.2]]));
  }
  yield;
  const pipe = far ? { ...PIPE } : PIPE, kit = K.nozzle({ ...pipe, pipeEnd: 6.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, ENGINE_Y), n: far ? 8 : 30, far }), nz = far ? kit : petalled(kit, { ...pipe, kind: 'double', count: 18 }); noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;

  const tip = [TIP_X, 1.02, 6.35], lamp = [TIP_X, 1.04, 3.42];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [[0, ENGINE_Y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [0, 2.8, 9.16], beacon: [0, topY(-0.4, 0) + 0.05, -0.4] },
    mist: [{ wing: [[1.2, FL(1.2)], [2.5, FL(2.5)], [5.6, FL(5.6)], [5.6, FT(5.6)], [2.6, FT(2.6)], [1.2, FT(1.2)]], y: YF(1.2), rise: 0.224 }],
    gun: [GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.15],
    trait: [[0, BELL.y, BELL.z1]],          // the mouth of the rocket's bell, 0.55 m across
    rails: [...inBay([0.27, -0.14, -3.28]), ...inBay([0.25, -0.07, 0.5])],
  };
  const X0 = 1.26, WING = [[X0, FL(X0)], [TIP_X, FL(TIP_X)], [TIP_X, FT(TIP_X)], [2.6, FT(2.6)], [X0, FT(X0)]], sheet = l => l.map(([x, z]) => [x, z + SHEET_Z]), STAB = [[0, RL(0)], [TIP_X, RL(TIP_X)], [TIP_X, RT(TIP_X)], [0, RT(0)]];
  const belly = [-8.9, -8.4, -7.6, -6.6, -5.4, -4.2, -3.2, -2.4, -1.4, 0, 1.6, 3.4, 5.2, 6.6].map(z => [BODY.fus(z).w * 0.9, z]);
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [...[X0, 1.5, 2.5, 4.0, 5.6, TIP_X].map(x => [x, FL(x)]), ...[TIP_X, 5.6, 4.0, 2.6, 1.5, X0].map(x => [x, FT(x)])],
    bends: [1.0, 6.8].map(x => [x, YF(x)]),          // (straight, but the rear pair hangs over it: the front one says how high it lies; for a wing man's own shade)
    stabIs: { pts: STAB, y: YR(0), rise: -0.252 }, STAB: sheet(STAB), stabHinge: sheet([[0.5, RT(0.5) - 0.7], [2.5, RT(2.5) - 0.6]]),
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.3, -0.25], [FIN.le0, 0], [5.55, 1.2], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [8.2, 1.2], [FIN.te0, 0], [FIN.te0 - 0.1, -0.25]], finMark: { x: 6.55, y: 0.9, sx: 6.0, sy: 0.36, rx: 7.2, ry: 1.52 },
    soot: [[0, TAIL_Z + 0.2]], mark: { x: 3.1, z: 1.05, tx: 3.1, tz: 1.1 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.3, 0.045, 10),
    finish: 'smooth', radome: -8.2,
    zones: [
      { kind: 'tiles', on: 'bottom', mirror: false, pts: [...belly, ...belly.slice().reverse().map(([x, z]) => [-x, z])], from: [0, -8.9] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.95, 6.85], [-0.48, 6.62], [0, 6.85], [0.48, 6.62], [0.95, 6.85], [0.95, 7.6], [-0.95, 7.6]], from: [0, 7.5] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.12, -8.0], [0.12, -8.0], [0.4, -6.4], [0.45, -5.7], [-0.45, -5.7], [-0.4, -6.4]] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[-0.5, 6.2], [0.5, 6.2], [0.4, 7.4], [-0.4, 7.4]], from: [0, 6.2] },
      { kind: 'soot', on: 'top', mirror: false, pts: [[GUN.x - 0.05, GUN.z - 0.4], [GUN.x + 0.05, GUN.z - 0.4], [GUN.x + 0.08, GUN.z + 0.8], [GUN.x - 0.08, GUN.z + 0.8]], from: [GUN.x, GUN.z - 0.4] },
    ],
    vents: [[0.48, 5.8, 'top', 0.26], [-0.48, 5.8, 'top', 0.26], [0.46, 3.3, 'top', 0.12], [-0.46, 3.3, 'top', 0.12]],
    more: [
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [1.5, 2.5, 4.0, 5.6, 6.7].map(x => [x, FL(x) + 0.26]), mirror: true }, { pts: [[3.48, FL(3.48) + 0.1], [3.48, FT(3.48) - 0.05]], mirror: true },
      { pts: sheet([0.4, 1.2, 2.6, 4.2, 5.8, 6.7].map(x => [x, RL(x) + 0.24])), mirror: true }, { pts: sheet([[2.77, RL(2.77) + 0.1], [2.77, RT(2.77) - 0.05]]), mirror: true },
      { pts: [[1.7, -0.9], [2.5, -0.2], [2.5, 0.9], [1.7, 0.7]], closed: true, mirror: true },
      { pts: [[0.3, 3.6], [0.72, 3.6], [0.72, 6.4], [0.3, 6.4]], closed: true, mirror: true }, { pts: [[-0.8, -2.2], [0.8, -2.2]] }, { pts: [[-1.0, 1.5], [1.0, 1.5]] }, { pts: [[-0.9, 4.3], [0.9, 4.3]] },
      { pts: [[0.44, -6.4], [0.52, -5.8], [0.62, -4.8], [0.48, -4.8]], closed: true, mirror: true },
    ],
  };
  return out;
}
export const build = K.whole(steps);
