// The JK-17 Jackknife: shut to run, open to turn. An invented design (round 42).
// A slender body with a sharp edge along its side that runs out into a short inner wing, and at the end of that, fore and aft, one long hinge of polished steel as thick as an arm. On it
// hang two long swept outer wings. Open they make one clean arrow, with no fin anywhere; held shut (`trait`) they snap down and are the fins: from behind a staple, two legs and a body
// between. Small foreplanes, two square pipes side by side. Bare alloy inside the hinge, blue-black outside it. docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { line } from './leaf.js';
import { boxed } from './slot.js';
import { boatTail } from './boattail.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, scoop } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp, uvTop, uvBottom } = K;

// ---- the body: a needle with a sharp edge, then low and square under the wing
const NOSE_Z = -8.4, TAIL_Z = 5.6, ENGINE_X = 0.52, ENGINE_Y = 0.02, LIP = -2.2, JOIN = [-1.35, -0.55], TRUNK_TO = 0.35;
const HULL = [
  // z     w     yt    yb     yc     a    b    under
  [NOSE_Z, 0.02, -0.18, -0.22, -0.20, 2.0, 0.8, 1.5, 0.9],
  [-8.1, 0.125, -0.085, -0.30, -0.19, 2.0, 0.8, 1.45, 0.9],
  [-7.2, 0.31, 0.085, -0.42, -0.14, 2.0, 0.8, 1.45, 0.9],
  [-6.0, 0.50, 0.24, -0.52, -0.08, 2.0, 0.78, 1.5, 0.86],
  [-4.6, 0.65, 0.35, -0.60, -0.03, 2.1, 0.74, 1.7, 0.78],
  [-3.2, 0.73, 0.42, -0.65, 0.0, 2.3, 0.64, 2.2, 0.62],
  [-1.7, 0.80, 0.46, -0.68, 0.0, 2.5, 0.56, 2.9, 0.5],
  [0.1, 0.92, 0.48, -0.69, 0.0, 2.6, 0.54, 3.2, 0.48],
  [2.2, 1.02, 0.46, -0.66, 0.02, 2.5, 0.54, 3.2, 0.48],
  [4.2, 1.03, 0.38, -0.50, 0.03, 2.4, 0.55, 2.8, 0.5],
  [TAIL_Z, 1.03, 0.31, -0.33, 0.03, 2.4, 0.55, 2.4, 0.5],
];
const AFTER = HULL.map(r => r.slice()); { const wide = { '-3.2': 1.2, '-1.7': 1.22, 0.1: 1.19, 2.2: 1.09 }; for (const r of AFTER) if (wide[r[0]]) { r[1] = wide[r[0]]; r[5] = 1.8; r[6] = 0.7; r[7] = 3.6; r[8] = 0.46; } }
const SPINE = [[-5.9, 0.28, 0.0], [-3.9, 0.32, 0.12], [-2.3, 0.34, 0.24], [0.2, 0.34, 0.24], [3.0, 0.3, 0.14], [TAIL_Z, 0.28, 0.0]];
const TUBES = { k: 0.28, kDown: 0.24, rows: [[1.0, 0.62, -0.04, 0.38, 0.4, 0.38, 2.4, 2.4], [3.2, 0.56, ENGINE_Y, 0.47, 0.42, 0.42, 2.6, 2.6], [TAIL_Z, ENGINE_X, ENGINE_Y, 0.5, 0.415, 0.415, 2.8, 2.8]] };
const FORE = B.blended({ base: HULL, spine: SPINE }), AFT = B.blended({ base: AFTER, spine: SPINE, tubes: [TUBES] });
export const BODY = B.joined(FORE, AFT, ...JOIN), { topY, bottomY } = BODY;
const RINGS = [NOSE_Z, -8.33, -8.18, -7.9, -7.5, -6.9, -6.2, -5.5, -4.8, -4.1, -3.4, -2.8, -2.2, -1.75, -1.35, -1.1, -0.85, -0.55, 0.0, 0.7, 1.5, 2.3, 3.1, 3.9, 4.6, 5.2, TAIL_Z];
const MOUTH = { x: 1.0, y: -0.35, w: 0.29, h: 0.275, square: 0.42, lean: 0.02 }, RAKE = [0.7, 0.75];

// ---- the wing. Inside the hinge (HX) it grows out of the body's edge; outside it is one long swept blade
const ROOT_X = 0.62, HX = 2.5, HY = 0.2, TIP_X = 7.0;
const LE = line([[ROOT_X, -3.95], [0.85, -3.3], [1.2, -2.45], [1.65, -1.6], [2.1, -0.95], [HX, -0.45], [3.4, 0.58], [4.6, 1.95], [5.8, 3.3], [TIP_X, 4.65]], 0.12), TE = line([[ROOT_X, 4.1], [1.1, 3.62], [1.7, 3.32], [HX, 3.26], [3.4, 3.42], [4.6, 3.9], [5.8, 4.6], [TIP_X, 5.45]], 0.15);
const THICK = line([[ROOT_X, 0.27], [1.6, 0.25], [HX, 0.215], [4.0, 0.15], [5.6, 0.09], [TIP_X, 0.045]]);
const at0 = s => x => ({ le: [s * x, HY, LE(x)], te: [s * x, HY, TE(x)], t: THICK(x), s: x }), outerAt = s => tipped(at0(s), TIP_X, { run: 0.55, lead: 0.42, trail: 0.05 });
const chop = (a, b, c0, c1) => ({ a, b, frac: st => 1 - lerp(c0, c1, (st.s - a) / (b - a)) / K.chordOf(st) });
const FLAP = chop(1.25, 2.3, 0.72, 0.62), AILERON = chop(3.2, 4.85, 0.64, 0.52), SPLIT = chop(5.02, 6.25, 0.5, 0.38), INNER = [ROOT_X, 0.8, 1.0, 1.25, 1.6, 1.95, 2.3, HX - 0.03], OUTER = [HX + 0.03, 2.8, 3.2, 3.9, 4.4, 4.94], END = [4.936, 5.02, 5.6, 6.25, ...tipSpans(TIP_X, 0.55)];
const SHUT = 79 * DEG, OPEN = 24 * DEG;
// ---- the foreplanes, on the body's edge beside the seat
const CANARD = { x: 0.5, tip: 2.05, y: 0.08, pivot: -3.75 };
const canardAt = s => tipped(x => { const f = (x - CANARD.x) / (CANARD.tip - CANARD.x), st = { le: [s * x, CANARD.y + 0.06 * f, lerp(-4.75, -3.62, f)], te: [s * x, CANARD.y + 0.06 * f, lerp(-3.5, -3.12, f)], s: x }; st.t = Math.max(0.022, K.chordOf(st) * 0.05); return st; }, CANARD.tip, { run: 0.28, lead: 0.3, trail: 0.03 });
const METAL = () => [0.855, 0.975];
// the hinge: a steel tube in seven knuckles, pointed at both ends, along the whole seam
function hinge(s, plain) {
  const n = plain ? 7 : 12, z0 = LE(HX), z1 = TE(HX), R = 0.122, st = [[z0 - 0.62, 0.004], [z0 - 0.5, 0.045], [z0 - 0.28, 0.092], [z0 - 0.04, R]], count = plain ? 0 : 7, end = z1 + 0.02;
  for (let i = 1; i < count; i++) { const z = lerp(z0 - 0.04, end, i / count); st.push([z - 0.02, R], [z - 0.012, R - 0.026], [z + 0.012, R - 0.026], [z + 0.02, R]); }
  st.push([end, R], [z1 + 0.22, 0.095], [z1 + 0.5, 0.045], [z1 + 0.66, 0.004]);
  return K.surface(st.map(([z, r]) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * 2 * i / n; return [s * HX + Math.cos(a) * r, HY + Math.sin(a) * r, z]; })), METAL, null, [s * HX, HY, 1.4]);
}

const CAN = K.hood({ topY, z0: -6.55, z1: -0.1, crown: [-4.25, 0.92], wide: [-4.45, 0.43], end: [-2.9, 0.78, 0.31], lean: 27, bend: 0.95, blunt: 0.6, tail: 0.3 });
const BOW_Z = -5.25, HEAD = [0, 0.64, -4.5], EYE_Z = -4.85;
const PIPE = { start: 5.3, exit: 6.55, r0: 0.43, r1: 0.335, petals: 12 }, WIDE = 1.12, FLAT = 0.9, SQUARE = 3.4;
const skinFor = (x, y) => { const edge = K.edgeOf(BODY, TAIL_Z, x, y); return a => { const c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** SQUARE + Math.abs(s) ** SQUARE) ** (1 / SQUARE), u = c * WIDE, v = s * FLAT, l = Math.hypot(u, v), mid = x * u < 0 ? (Math.abs(x) - 0.02) * l / Math.abs(u) : 9; return Math.min(edge(Math.atan2(v, u)), mid) / (k * l); }; };
const BAYS = [{ x0: -0.48, x1: 0.48, z0: -3.3, z1: -0.27, deep: 0.58, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.48, x1: 0.48, z0: -0.15, z1: 2.92, deep: 0.58, every: 0.8, pipes: 3, nz: 6 }], inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.6, z - 0.4] }));
const GUN = { x: -0.44, z: -5.4 }, BRAKE = { x: 0.28, z0: 1.7, z1: 3.3 };
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.016], [0.14, 0.016]].map(([dz, w]) => [-w, 0, w].map(d => [GUN.x + d, topY(GUN.z + dz, GUN.x + d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, [NOSE_Z, -7.4, -5.8, -3.8, -2.0, 0.2, 2.8, TAIL_Z], 9), ...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.4, cols: 9 }));
  else {
    const cuts = [0, 9, 18, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), 33)); yield; }
    skin.push(...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.39 }));
  }
  const up = F.up, down = F.down;
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', ia = at0(s), oa = outerAt(s), O = [s * HX, HY, 0];
    // ---- inside the hinge: a stub that never moves, with a flap that also pulls the nose
    const w = F.wingPanel({ sign: s, at: ia, far, spans: far ? [ROOT_X, 1.4, HX - 0.03] : INNER, cut: FLAP, k: plain ? 9 : 15 }); skin.push(...w.fixed);
    if (w.moving) F.mover(out, 'flap' + side, w.moving, w.hinge.origin, w.hinge.axis, { flap: 24 * DEG, pitch: -16 * DEG, max: 30 * DEG });
    if (!far) skin.push(...K.fillet({ body: BODY, at: K.meshed(ia, INNER), normal: [0, 1, 0], from: ROOT_X, faces: [1], r: 0.22, out: 0.3, to: FLAP.a - 0.03, fine: 0.5, K: plain ? 9 : 15, uvUp: up, uvDown: down }));
    skin.push(hinge(s, far || plain)); yield;
    // ---- outside it: the whole wing is one moving piece, and carries its aileron
    const kk = plain ? 9 : 15, parts = far ? [F.wingPanel({ sign: s, at: oa, far, spans: [HX + 0.03, 4.6, TIP_X] })] : [F.wingPanel({ sign: s, at: oa, spans: OUTER, cut: AILERON, k: kk, rootWall: true }), F.wingPanel({ sign: s, at: oa, spans: END, cut: SPLIT, k: kk, wicks: 2 })];
    const blade = K.merge(parts.flatMap(q => q.fixed)), off = o => [o.x - O[0], o.y - O[1], o.z - O[2]]; blade.translate(-O[0], -O[1], -O[2]);
    F.mover(out, 'wing' + side, blade, O, [0, 0, 1], { trait: -s * SHUT, max: 82 * DEG });
    if (!far) {
      const [a, e] = parts; F.mover(out, 'aileron' + side, a.moving, off(a.hinge.origin), a.hinge.axis, { roll: -s * 21 * DEG, pitch: -7 * DEG, max: 28 * DEG, parent: 'wing' + side });
      // (with no fin it turns its nose by its wings' ends: the piece behind each is two shells that open like a clam, on one side to turn, on both to slow down)
      for (const [name, half] of [['splitUp', 1], ['splitDown', -1]]) F.mover(out, name + side, F.halfFoil({ at: oa, a: SPLIT.a, b: SPLIT.b, frac: SPLIT.frac, normal: [0, 1, 0], side: half, origin: e.hinge.origin }), off(e.hinge.origin), e.hinge.axis, { yaw: s > 0 ? [0, -half * OPEN] : [half * OPEN, 0], brake: -half * 32 * DEG, max: OPEN + 32 * DEG, parent: 'wing' + side });
    }
    yield;
    // ---- the foreplane
    const ca = canardAt(s), cp = [s * CANARD.x, CANARD.y, CANARD.pivot];
    F.mover(out, 'foreplane' + side, F.allMoving({ at: ca, far, spans: far ? [CANARD.x, CANARD.tip] : [CANARD.x, 0.9, 1.4, ...tipSpans(CANARD.tip, 0.28)], pivot: cp }), cp, [1, 0, 0], { pitch: 18 * DEG, roll: -s * 6 * DEG, brake: -10 * DEG, max: 28 * DEG });
    // ---- the mouth under the wing's long front edge
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvBottom, n: far ? 8 : 32, rows: far ? 1 : 6, far }); skin.push(it.skin); dark.push(it.inside);
    // ---- the pipe
    const kit = K.nozzle({ x: s * ENGINE_X, y: ENGINE_Y, ...PIPE, pipeEnd: 4.3, tail: TAIL_Z, skin: skinFor(s * ENGINE_X, ENGINE_Y), n: far ? 8 : 26, far });
    boxed([...kit.shell, kit.bore, kit.disc, ...kit.dark], s * ENGINE_X, ENGINE_Y, { wide: WIDE, flat: FLAT, p: SQUARE });
    noz.push(...kit.shell); bores.push(kit.bore); discs.push(kit.disc); dark.push(...kit.dark);
    if (far) continue;
    lights.push(F.bodyStrip(BODY, s, -6.9, -6.2, 0.8, 0.92));
    if (plain) continue;
    skin.push(...K.tracks({ sign: s, at: ia, xs: [1.8], hinge: FLAP.frac, long: 0.7, rx: 0.036, ry: 0.05, uv: uvBottom }));
    const sc = scoop({ x: s * 0.6, z: 1.3, long: 0.6, wide: 0.08, high: 0.055, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
    for (let i = 0; i < 5; i++) dark.push(K.inked([{ uv: [uvTop(s * 0.46, 3.6 + i * 0.16), uvTop(s * 0.76, 3.68 + i * 0.16)], w: 0.036, kind: 'slat' }]));
  }
  yield;
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: PIPE.r0 * WIDE, r1: PIPE.r1 * WIDE, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.9, edge: 0.05, wide: 0.28, flat: FLAT / WIDE, p: SQUARE, uvTop, uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4 }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-7.7]), K.pitot([0, -0.2, NOSE_Z], 0.85), gunport(), aerial('shark', 3.9, topY), K.blade(0, bottomY(-5.4, 0), -5.4, -1));
    if (!plain) dark.push(hatches([[0.12, 0.34, -7.4, -6.8], [0.5, 0.95, -0.3, 0.8]]));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 18, cols: far ? 5 : 19, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;

  const tip = [TIP_X - 0.04, HY, TE(TIP_X) - 0.1], lamp = [HX, HY + 0.02, LE(HX) - 0.6];          // (its lamps sit on the points of the two hinges, for the wings go away)
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE_X, ENGINE_Y, PIPE.exit - 0.12]), flameWide: PIPE.r0 * WIDE / 0.66, flameFlat: 0.8,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [0, 0.03, TAIL_Z + 0.92], beacon: [0, topY(0.4, 0) + 0.05, 0.4] },
    mist: [{ wing: [[1.1, LE(1.1)], [2.4, LE(2.4)], [4.4, LE(4.4)], [6.4, LE(6.4)], [6.4, TE(6.4)], [4.4, TE(4.4)], [1.1, TE(1.1)]], y: 0.3, rise: 0 }],
    gun: [GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.15],
    trait: [1, -1].map(s => [s * HX, HY, (LE(HX) + TE(HX)) / 2]),          // the middles of the two hinges, right and left
    rails: [...inBay([0.27, -0.16, -1.78]), ...inBay([0.27, -0.16, 1.38])],
  };
  const X0 = 1.25, xs = [X0, 1.65, 2.1, HX, 3.4, 4.6, 5.8, 6.6, TIP_X], blade = [...[HX + 0.05, 3.4, 4.6, 5.8, TIP_X].map(x => [x, LE(x) - 0.1]), ...[TIP_X, 5.8, 4.6, 3.4, HX + 0.05].map(x => [x, TE(x) + 0.1])];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING: [[X0, LE(X0)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [HX, TE(HX)], [X0, TE(X0)]], wingFull: [...xs.map(x => [x, LE(x)]), ...xs.slice().reverse().map(x => [x, TE(x)])],
    STAB: [[CANARD.x, -4.75], [CANARD.tip, -3.62], [CANARD.tip, -3.12], [CANARD.x, -3.5]], stabHinge: [[CANARD.x, CANARD.pivot], [CANARD.x + 0.02, CANARD.pivot]], TAIL: null,
    soot: [1, -1].map(s => [s * ENGINE_X, TAIL_Z + 0.2]), mark: { x: 4.1, z: 2.5, tx: 4.1, tz: 2.55 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.3, 0.045, 10),
    finish: 'smooth', radome: -7.5,
    zones: [
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.08, 5.2], [-0.8, 5.0], [-0.52, 5.2], [-0.26, 5.0], [0, 5.2], [0.26, 5.0], [0.52, 5.2], [0.8, 5.0], [1.08, 5.2], [1.1, 6.5], [-1.1, 6.5]], from: [0, 6.4] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.12, -7.3], [0.12, -7.3], [0.4, -5.8], [0.45, -5.1], [-0.45, -5.1], [-0.4, -5.8]] },
      { kind: 'soot', on: 'top', mirror: false, pts: [[GUN.x - 0.05, GUN.z - 0.4], [GUN.x + 0.05, GUN.z - 0.4], [GUN.x + 0.08, GUN.z + 0.8], [GUN.x - 0.08, GUN.z + 0.8]], from: [GUN.x, GUN.z - 0.4] },
    ],
    vents: [[0.6, 4.6, 'top', 0.24], [-0.6, 4.6, 'top', 0.24]],
    more: [
      { pts: [[HX - 0.2, LE(HX - 0.2) + 0.02], [HX - 0.2, TE(HX - 0.2)]], mirror: true }, { pts: [[HX + 0.2, LE(HX + 0.2) + 0.02], [HX + 0.2, TE(HX + 0.2)]], mirror: true },
      ...[0.4, 1.1, 1.8, 2.5].map(z => ({ pts: [[HX - 0.2, z], [HX + 0.2, z]], mirror: true })),
      { pts: [2.9, 3.6, 4.6, 5.6, 6.5].map(x => [x, LE(x) + 0.28]), mirror: true }, { pts: [1.0, 1.4, 1.9, 2.3].map(x => [x, LE(x) + 0.3]), mirror: true },
      { pts: [[BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z0]], closed: true }, { pts: [[0.36, 2.6], [1.0, 2.6], [1.0, 4.9], [0.36, 4.9]], closed: true, mirror: true },
      { pts: [[-0.8, -2.3], [0.8, -2.3]] }, { pts: [[-1.1, 1.4], [1.1, 1.4]] }, { pts: [[3.2, 1.2], [4.1, 2.1], [4.1, 2.9], [3.2, 2.6]], closed: true, mirror: true }, { pts: [[0.44, -5.8], [0.5, -5.2], [0.6, -4.2], [0.46, -4.2]], closed: true, mirror: true },
    ],
  };
  return out;
}
export const build = K.whole(steps);
