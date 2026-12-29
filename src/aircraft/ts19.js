// The TS-19 Turnstone: a duellist, one long leaf from the needle of its nose to the blunt ends of its wings: it sends their missiles home (round 42).
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { chips, endWall, leaf, line, ramp, relit, sheets, shelf, smax } from './leaf.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { boatTail } from './boattail.js';
import { door } from './ashwing.js';
import { hatches } from './trim.js';
import { aerial, scoop, vents } from './vents.js';

const { DEG, lerp, clamp } = K;
// ---- the plan. From the nose: a slow hollow curve that opens, fills and comes round into the wing's blunt end; behind, a scoop either side of the two pipes
const Z0 = 9.3, z = v => v - Z0, NOSE_Z = z(0), TAIL_Z = z(16.75);
const EDGE = [[0, 0.015], [0.5, 0.13], [1.5, 0.33], [3, 0.6], [4.6, 0.93], [6.2, 1.4], [7.8, 2.06], [9.4, 2.93], [11, 3.95], [12.4, 4.85], [13.5, 5.5], [14.35, 5.9]].map(([a, b]) => [z(a), b]);
const REAR = [[1.2, 17.6], [1.225, 16.8], [1.3, 15.9], [1.5, 14.95], [1.85, 14.15], [2.35, 13.55], [3, 13.22], [3.8, 13.22], [4.6, 13.65], [5.3, 14.35], [5.9, 15.15]].map(([a, b]) => [a, z(b)]);
const JOINT = 2.35, TIP_X = 5.9, ENGINE = { x: 0.6, y: 0.0, rx: 0.585, ry: 0.47 };
const over = line([[0, 0], [0.6, 0.06], [2, 0.17], [3.6, 0.31], [5.4, 0.45], [7.5, 0.5], [10, 0.45], [13, 0.27], [16.75, 0.1]].map(([a, b]) => [z(a), b]), 0.6);
const under = line([[0, 0], [0.6, 0.05], [2, 0.16], [4, 0.27], [6, 0.35], [8, 0.42], [12, 0.42], [15, 0.27], [16.75, 0.12]].map(([a, b]) => [z(a), b]), 0.6);
const swell = line([[8, 0.0], [9.5, 0.2], [11.5, 0.4], [14, 0.47], [16.75, ENGINE.ry + 0.03]].map(([a, b]) => [z(a), b]), 0.5);
const barrel = (x, q) => { const u = Math.abs(x - ENGINE.x) / (ENGINE.rx + 0.02); return u < 1 ? q * Math.sqrt(1 - u * u) : -4 * q * (u - 1); };
const dies = u => 1 - ramp(0.8, 1, u);          // (nothing of it is left at the sheet's edge)
const LEAF = leaf({
  edge: EDGE, rear: REAR, joint: JOINT, tail: TAIL_Z, soft: 0.7,
  thick: [[0, 0.5], [0.8, 0.44], [1.6, 0.34], [2.35, 0.255], [3.6, 0.17], [5, 0.1], [5.9, 0.055]],
  lie: [[0, 0], [1.2, 0], [2.35, -0.02], [4, -0.09], [5.9, -0.24]], droop: [[NOSE_Z, -0.2], [z(1.6), -0.13], [z(3.8), -0.03], [z(5.4), 0]],
  top: (q, x, u, f) => { const p = lerp(1.0, 2.0, ramp(z(1.5), z(8), q)), y = f + over(q) * (1 - u * u) ** p, b = q > z(8) ? barrel(x, swell(q)) : -1; return (b > -1 ? smax(y, b, 0.3) * dies(u) + y * (1 - dies(u)) : y) - f; },
  bottom: (q, x, u, f) => { const y = f + under(q) * (1 - u ** lerp(2, 3.2, ramp(z(4), z(9), q))) ** 1.6, b = q > z(9.5) ? barrel(x, swell(q) * ramp(z(9.5), z(13), q)) : -1; return (b > -1 ? smax(y, b, 0.3) * dies(u) + y * (1 - dies(u)) : y) - f; },
});
const BODY = LEAF.body, wingAt = s => tipped(x => { const st = LEAF.at(s * x); return st; }, TIP_X, { run: 0.3, lead: 0.42, trail: 0.12 });
const CAN = K.hood({ topY: BODY.topY, z0: z(2.6), z1: z(10.2), crown: [z(5.2), 1.015], wide: [z(5.1), 0.47], end: [z(7.1), 0.82, 0.29], lean: 31, bend: 0.85, blunt: 0.62, tail: 0.25 });
const BOW_Z = z(4.1), EYE_Z = z(4.5), HEAD = [0, 0.765, z(4.85)];
// ---- the fins: low, leaning well out, on the pipes' shoulders
const CANT = 40 * DEG, FOOT = [1.0, 0.16], FIN_H = 1.62, FIN = { le0: z(13.1), te0: z(16.5), le1: z(15.75), te1: z(17.15) };
const finAt = s => tipped(F.finSections(s, FOOT, CANT, [[-0.2, FIN.le0 - 0.32, FIN.te0 - 0.07, 0.036], [0, FIN.le0, FIN.te0, 0.036], [FIN_H, FIN.le1, FIN.te1, 0.034]]), FIN_H, { run: 0.3, lead: 0.5, trail: 0.05 });
const RUDDER = { a: 0.24, b: 1.2, frac: st => 1 - lerp(0.8, 0.5, st.s / FIN_H) / K.chordOf(st) };
const PIPE = { y: ENGINE.y, start: TAIL_Z - 0.3, exit: TAIL_Z + 0.95, r0: 0.5, r1: 0.4, petals: 14 }, OVAL = [1.14, 0.92];
// ---- what moves on the wing: two straight hinge lines a side
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const INNER = hinge(2.62, z(12.62), 3.86, z(12.42)), OUTER = hinge(4.02, z(12.62), 5.34, z(13.62));
// ---- the mouths: under the sharp edge, their fronts raked back along it; the air along the skin goes by between plate and body
const MOUTH = { centre: [1.27, -0.47], half: [0.45, 0.36], square: 0.24, lean: 0.07, rakeFrom: [0.9, -0.14], rake: [0.72, 0.62] }, LIP = z(7.35);
// two bays in the flat tunnel between the ducts: the short pair ahead, the long pair behind
const BAYS = [{ x0: -0.5, x1: 0.5, z0: z(6.35), z1: z(9.5), deep: 0.6 }, { x0: -0.5, x1: 0.5, z0: z(9.65), z1: z(14.05), deep: 0.62 }];
const inBay = ([x, y, q]) => [1, -1].map(s => ({ at: [s * x, y, q], bay: true, leave: [s * x, -1.6, q - 0.4] }));
const GUN = { x: 0.62, z: z(4.35) };
// (the pipe is made round and pressed oval afterwards: how far out the skin lies, for the round one)
const onOval = edge => a => { const c = OVAL[0] * Math.cos(a), q = OVAL[1] * Math.sin(a); return edge(Math.atan2(q, c)) / Math.hypot(c, q); };
const oval = (g, s) => { g.translate(-s * ENGINE.x, 0, 0); g.scale(OVAL[0], OVAL[1], 1); g.translate(s * ENGINE.x, 0, 0); return g; };
// the emitters: where the edge gives light as a missile is turned (anchors.trait: the nose, then in pairs outward, right first)
const EMIT = [0.45, 1.05, 1.9, 2.9, 3.9, 4.9, 5.6];
const lampRow = (x, c0, c1) => [c0, c1].map(c => { const st = LEAF.at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick({ ...st, t: st.t }, c), p[2]]; });

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  for (const side of [1, -1]) { skin.push(...sheets(LEAF, { fore: far ? 8 : plain ? 14 : 22, aft: far ? 3 : plain ? 8 : 12, K: far ? 6 : plain ? 10 : 20, cols: far ? 9 : plain ? 23 : 31, uvTop: F.uvTop, uvBottom: F.uvBottom, sides: [side] })); yield; }
  skin.push(...endWall(LEAF, far ? [] : [1, -1].map(s => ({ x: s * ENGINE.x, y: ENGINE.y, rx: 0.5, ry: 0.4 })), far ? 9 : 81));
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 10 : 20;
    // ---- the outer wing, in two lengths, each with its elevon
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [JOINT, 3.6, 4.8, TIP_X] }).fixed);
    else for (const [name, spans, cut, drive, wicks] of [
      ['flaperon', [JOINT - 0.002, 2.62, 3.94], INNER, { pitch: -17 * DEG, roll: -s * 6 * DEG, flap: 14 * DEG, brake: 10 * DEG, max: 27 * DEG }, 0],
      ['elevon', [plain ? 3.9 : 3.94, 4.02, 5.34, ...tipSpans(TIP_X, 0.3)], OUTER, { pitch: -9 * DEG, roll: -s * 19 * DEG, flap: 5 * DEG, max: 28 * DEG }, 3]]) {
      const w = F.wingPanel({ sign: s, at, k, spans, cut, wicks }), o = w.hinge.origin;
      skin.push(...w.fixed.map(g => relit(g, LEAF))); dark.push(...w.dark); relit(w.moving, LEAF, [o.x, o.y, o.z]);
      F.mover(out, name + side, w.moving, o, w.hinge.axis, drive); yield;
    }
    // ---- the fin and its rudder; as an air brake the two rudders spread
    const fa = finAt(s), f = F.fin({ sign: s, at: fa, far, k: plain ? 8 : 12, spans: far ? [0, FIN_H] : [0, 0.24, 1.2, ...tipSpans(FIN_H, 0.3)], cut: RUDDER, wicks: 2 });
    skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 21 * DEG, brake: s * 25 * DEG, max: 30 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: BODY, at: fa, normal: fa.normal, from: 0, r: 0.2, out: 0.2, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
    yield;
    // ---- the pipe: petals on an oval
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: TAIL_Z - 1.45, tail: TAIL_Z, skin: far ? null : onOval(K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y)), n: far ? 8 : 24, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'feathers', count: 16 });
    for (const g of [...nz.shell, nz.bore, nz.disc, ...nz.dark]) oval(g, s);
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    // ---- the mouth
    const it = K.intake({
      ...MOUTH, sign: s, join: far ? null : { body: BODY, inner: 90, r: 0.12 }, uv: F.uvBottom, n: far ? 6 : 20, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [z(11.5), 0.4, 0]] : [[z(13.2), 0.03, 0], [z(11.8), 0.5, 0], [z(10.2), 0.86, 0], [z(8.9), 1.0, 0.4], [z(7.9), 1.02, 0.85], [LIP + 0.1, 1.0, 1], [LIP + 0.02, 0.985, 1], [LIP, 0.96, 1], [LIP + 0.04, 0.925, 1], [LIP + 0.2, 0.91, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.91, 0.95], [z(8.3), 0.86, 0.5], [z(9.0), 0.76, 0.2], [z(9.6), 0.62, 0], [z(9.7), 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    if (far) continue;
    { const wall = shelf(LEAF, { sign: s, mouth: MOUTH, lip: LIP, uv: F.uvBottom, plain }); skin.push(...wall.skin); dark.push(...wall.dark); }
    lights.push(F.bodyStrip(BODY, s, z(2.7), z(3.5), 0.84, 0.93), F.finStrip(fa, 1.22, 1.29));
    lights.push(K.strip(lampRow(s * 5.05, 0.3, 0.33), lampRow(s * 5.45, 0.3, 0.345), [0, 1, 0]));
    if (!plain) {
      for (const [z0, z1] of [[z(13.0), z(14.6)], [z(14.65), z(16.1)]]) skin.push(...door({ sign: s, x0: 0.2, x1: 0.86, z0, z1, body: BODY, uv: F.uvBottom, proud: 0.01 }));
      const sc = scoop({ x: s * 0.52, z: z(8.9), long: 0.6, wide: 0.085, high: 0.065, skinY: BODY.topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      dark.push(...vents({ x0: s * (ENGINE.x - 0.26), x1: s * (ENGINE.x + 0.26), z: z(14.1), n: 4, gap: 0.15, rake: 0.4, skinY: BODY.topY }));
    }
  }
  yield;
  if (!far) {
    // the tail between the pipes, drawn out to an edge just short of their ends
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0 * OVAL[0], r1: PIPE.r1 * OVAL[0], start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.9, edge: 0.026, flat: OVAL[1] / OVAL[0], uvTop: F.uvTop, uvBottom: F.uvBottom });
    for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975);          // (its flanks beside the pipes: scorched plate)
    skin.push(...tail);
    if (!plain) dark.push(hatches([[0.2, 0.66, z(9.7), z(10.7)], [0.95, 1.5, z(10.4), z(11.6)], [0.62, 0.95, z(5.6), z(6.5)]]), hatches([[0.62, 1.15, z(10.2), z(11.4)], [0.14, 0.42, z(3.3), z(4.4)]], -1));
    dark.push(...K.probes(BODY, [z(1.1), z(1.6)]), F.barrel(GUN.x, BODY.fus(GUN.z).yc + 0.02, GUN.z, GUN.z + 0.7, 0.035), aerial('puck', z(11.3), BODY.topY), K.blade(0, BODY.bottomY(z(3.6), 0), z(3.6), -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const edge = (x, b = 0) => [x, LEAF.at(x).le[1], LEAF.le(x) + b], tip = [TIP_X - 0.06, LEAF.at(TIP_X).le[1], LEAF.te(TIP_X) - 0.3], both = p => [p, [-p[0], p[1], p[2]]];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.1]), flameWide: 0.8, flameFlat: 0.8,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: edge(5.66, 0.03), left: [-5.66, ...edge(5.66, 0.03).slice(1)], tail: [0, 0.03, TAIL_Z + 0.91], beacon: [0, BODY.topY(z(10.6), 0) + 0.05, z(10.6)] },
    mist: [{ wing: [[1.6, LEAF.le(1.6)], [3.9, LEAF.le(3.9)], [5.6, LEAF.le(5.6)], [5.6, LEAF.te(5.6)], [3.6, LEAF.te(3.6)], [1.6, z(13.4)]], y: 0.12, rise: -0.05 }],
    gun: [GUN.x, BODY.fus(GUN.z).yc + 0.02, GUN.z - 0.1], rails: [...inBay([0.27, -0.1, z(8.0)]), ...inBay([0.25, -0.15, z(11.7)])],
    trait: [[0, LEAF.mid(NOSE_Z, 0), NOSE_Z], ...EMIT.flatMap(x => both([x, LEAF.mid(LEAF.le(x), x), LEAF.le(x)]))],
  };
  const LE = x => LEAF.le(x), TE = x => LEAF.te(x), WING = [[JOINT, LE(JOINT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.4, TE(3.4)], [JOINT, TE(JOINT)]], xs = [1.2, 1.8, JOINT, 3, 3.7, 4.4, 5, 5.5, TIP_X];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [...xs.map(x => [x, LE(x)]), ...xs.slice().reverse().map(x => [x, TE(x)])],
    STAB: null, TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.3, -0.15], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, -0.15]], finMark: { x: z(15.75), y: 0.72, sx: z(15.2), sy: 0.3, rx: z(16.2), ry: 1.15 },
    finStands: [...FOOT, CANT], soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z]), mark: { x: 3.42, z: z(11.75), tx: 3.42, tz: z(11.85) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.25, 0.045, 10),
    finish: 'smooth', radome: false,
    zones: [
      { kind: 'fill', on: 'both', pts: rim(0.3) },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.35, z(16.2)], [-0.9, z(15.85)], [-0.45, z(16.2)], [0, z(15.85)], [0.45, z(16.2)], [0.9, z(15.85)], [1.35, z(16.2)], [1.35, z(17.4)], [-1.35, z(17.4)]], from: [0, z(17.3)] },
      { kind: 'steel', on: 'fin', pts: [[FIN.le0 - 0.1, 0], [FIN.le1 - 0.05, FIN_H], [FIN.le1 + 0.1, FIN_H], [FIN.le0 + 0.1, 0]] },
    ],
    strokes: ceramic,
    vents: [[0.62, z(14.9), 'top', 0.3], [-0.62, z(14.9), 'top', 0.3], [0.6, z(16.2), 'bottom', 0.2], [-0.6, z(16.2), 'bottom', 0.2]],
    more: [
      ...[INNER, OUTER].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[JOINT, LE(JOINT) + 0.3], [JOINT, TE(JOINT)]], mirror: true }, { pts: [[3.94, LE(3.94) + 0.3], [3.94, TE(3.94)]], mirror: true },
      { pts: [[1.55, z(9.5)], [2.2, z(10.2)], [2.2, z(12.6)], [1.55, z(12.9)]], closed: true, mirror: true }, { pts: [[-1.2, z(8.4)], [1.2, z(8.4)]] }, { pts: [[-1.2, z(13.0)], [1.2, z(13.0)]] },
      { pts: [[2.6, z(10.3)], [3.5, z(11.2)], [3.5, z(12.2)], [2.6, z(12.2)]], closed: true, mirror: true },
    ],
  };
  return out;
}
// the edge from the nose to the wing's end, and the same line `d` metres in: [x, z]
const RIM = [...[0.05, 0.6, 1.4, 2.4, 3.6, 4.8, 6, 7, 8, 9, 10, 11, 12, 12.9, 13.7, 14.3].map(v => [LEAF.wide(z(v)) , z(v)]).map(([x, q]) => [q > LEAF.zj ? EDGE_AT(q) : x, q])];
function EDGE_AT(q) { let lo = JOINT, hi = TIP_X; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (LEAF.le(m) < q) lo = m; else hi = m; } return lo; }
const inward = (d, k = 1) => RIM.map((p, i) => { const a = RIM[Math.max(0, i - 1)], b = RIM[Math.min(RIM.length - 1, i + 1)], x = b[0] - a[0], q = b[1] - a[1], l = Math.hypot(x, q), e = (typeof d === 'number' ? d * clamp(0.3 + i / 5, 0, 1) : d(i)) * k; return [Math.max(0, p[0] - q / l * e), p[1] + x / l * e]; });
function rim(d) { return [...RIM.map(([x, q]) => [x + 0.05, q - 0.03]), ...inward(d).reverse()]; }
// The skin's two materials, laid over the coat: the heart of the leaf in warm graphite with a sawn border, and along the whole edge a band of pale ceramic tiles a hand wide, each a shade
// of its own: behind them lie the emitters.
function ceramic(g, isTop, R) {
  const path = pts => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  for (const s of [1, -1]) {
    // (a clean edge as far as the glass, then the teeth: on so narrow a wedge they ran into each other)
    const heart = inward(i => [0, 0.12, 0.19, 0.27, 0.36, 0.48, 0.58, 0.62][Math.min(i, 7)]).slice(2, 13), saw = heart.flatMap((p, i) => { const q = heart[i + 1]; if (!q || i < 3) return [p]; const n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.32)); return Array.from({ length: n }, (_, j) => { const t = j / n, u = (j + 0.5) / n, d = 0.09; return [[lerp(p[0], q[0], t), lerp(p[1], q[1], t)], [lerp(p[0], q[0], u) - d, lerp(p[1], q[1], u) + d * 0.6]]; }).flat(); });
    const back = [[4.35, z(12.3)], [3.86, z(12.12)], [2.62, z(12.32)], [2.1, z(12.75)], [1.6, z(13.7)], [1.27, z(15.0)], [1.2, z(15.85)], [0, z(15.85)]];
    path([[0, z(1.1)], ...saw, ...back].map(([x, q]) => [s * x, q])); g.fillStyle = 'rgba(48,46,44,0.86)'; g.fill();
    g.strokeStyle = 'rgba(16,16,17,0.7)'; g.lineWidth = 0.02; g.stroke();
    // tiles
    const a = inward(0.015), b = inward(0.27);
    for (let i = 2; i < a.length - 1; i++) { const len = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]), n = Math.max(2, Math.round(len / 0.2)); for (let j = 0; j < n; j++) { const t0 = (j + 0.025) / n, t1 = (j + 0.975) / n, P = (l, t) => [s * lerp(l[i][0], l[i + 1][0], t), lerp(l[i][1], l[i + 1][1], t)], v = 200 + Math.round(22 * R()), w = R() < 0.09 ? 34 : 0; path([P(a, t0), P(a, t1), P(b, t1), P(b, t0)]); g.fillStyle = `rgba(${v - w},${v - 3 - w},${v - 9 - w},${i < 5 ? 0.3 + 0.1 * i : 0.8})`; g.fill(); } }
    // (the joint behind the tiles, the bare lip ahead of them, and what sand and hail have done to both)
    g.beginPath(); b.slice(2).forEach(([x, q], i) => (i ? g.lineTo(s * x, q) : g.moveTo(s * x, q))); g.strokeStyle = 'rgba(40,38,36,0.55)'; g.lineWidth = 0.018; g.stroke();
    g.beginPath(); a.forEach(([x, q], i) => (i ? g.lineTo(s * x, q) : g.moveTo(s * x, q))); g.strokeStyle = 'rgba(112,110,106,0.8)'; g.lineWidth = 0.05; g.stroke();
    chips(g, R, a.slice(3).map(([x, q]) => [s * x, q + 0.03]), { n: 60, deep: 0.14 });
  }
}
export const build = K.whole(steps);
