// The FT-83 Fetch: a trickster, a trident: a needle between two long pods whose cones stand far forward, and three fires abreast behind (round 42). A ghost of it breaks away, and they chase that.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js). What says "this one and no other": the body is a round needle as far as the seat and
// then flares, without a corner, into a thin sheet that the pods lie on: its edge goes on as the edge of the small cropped wing outside them. One swept fin stands on the middle engine.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { chips, line, ramp, shelf, smax } from './leaf.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { hatches } from './trim.js';
import { door } from './ashwing.js';
import { aerial, vents } from './vents.js';

const { DEG, lerp, clamp } = K;
const Z0 = 10.1, z = v => v - Z0, NOSE_Z = z(0), TAIL_Z = z(17.5), path = l => l.map(([a, b]) => [z(a), b]);
// ---- the body: half-width, top, bottom, the height of its edge, and how its section falls away to that edge (0.5: an ellipse; 2: a crest that runs out to nothing)
const LINES = {
  w: line(path([[0, 0.02], [0.6, 0.15], [2, 0.36], [3.6, 0.53], [5.2, 0.65], [6.7, 0.735], [8, 0.84], [9.2, 1.0], [10.4, 1.23], [11.6, 1.52], [12.9, 1.84], [13.9, 1.97], [14.7, 1.97], [15.7, 1.56], [17.5, 1.55]]), 0.5),
  yt: line(path([[0, -0.15], [0.6, -0.02], [2, 0.17], [3.6, 0.32], [5.4, 0.46], [7.4, 0.56], [10, 0.57], [13, 0.56], [17.5, 0.53]]), 0.6),
  yb: line(path([[0, -0.19], [0.6, -0.31], [2, -0.45], [3.6, -0.56], [5.4, -0.66], [8, -0.75], [12.5, -0.75], [15, -0.68], [17.5, -0.58]]), 0.6),
  yc: line(path([[0, -0.17], [2, -0.13], [5, -0.08], [8, -0.06], [17.5, -0.05]]), 0.5),
  p: line(path([[0, 0.5], [5.5, 0.52], [7.6, 0.8], [9.6, 1.5], [12, 2.3], [17.5, 2.6]]), 0.6),
  r: line(path([[8, 0.2], [11, 0.44], [14, 0.56], [17.5, 0.56]]), 0.5),
};
const fus = q => ({ w: LINES.w(q), yc: LINES.yc(q) }), half = (q, x, k) => { const c = LINES.yc(q), u = Math.min(1, Math.abs(x) / LINES.w(q)), y = Math.abs(LINES[k](q) - c) * Math.max(0, 1 - u * u) ** LINES.p(q) * (1 - 0.97 * ramp(z(13.2), z(17.4), q)) + lerp(0.05, 0.022, ramp(z(14), z(17), q)) * ramp(z(9), z(12), q) * (1 - u ** 6), r = LINES.r(q), v = Math.abs(x) / r, b = v < 1 ? r * Math.sqrt(1 - v * v) : -4 * r * (v - 1); return q < z(8.5) ? y : smax(y, b, 0.34 * ramp(z(8.5), z(12), q) * (1 - 0.6 * ramp(z(14), z(17.4), q)) + 0.01); };
const BODY = { fus, sec: fus, topY: (q, x) => LINES.yc(q) + half(q, x, 'yt'), bottomY: (q, x) => LINES.yc(q) - half(q, x, 'yb'), noseZ: NOSE_Z, tailZ: TAIL_Z };
const CAN = K.hood({ topY: BODY.topY, z0: z(2.7), z1: z(10.4), crown: [z(5.4), 1.01], wide: [z(5.2), 0.46], end: [z(7.3), 0.81, 0.29], lean: 31, bend: 0.85, blunt: 0.62, tail: 0.24 });
const BOW_Z = z(4.2), EYE_Z = z(4.6), HEAD = [0, 0.745, z(4.95)];
// ---- the pods: turned bodies, round from the lip to the pipe. [z, radius]
const POD = { x: 1.95, y: -0.05, lip: z(5.9), tail: z(17.3) }, SKIN = path([[5.9, 0.352], [5.94, 0.363], [6.15, 0.377], [6.9, 0.403], [8.4, 0.44], [10.4, 0.472], [12.8, 0.487], [14.8, 0.483], [16.2, 0.465], [17.3, 0.44]]), CONE = path([[2.7, 0.003], [2.95, 0.034], [3.4, 0.091], [4.0, 0.159], [4.7, 0.222], [5.4, 0.268], [6.0, 0.291], [6.5, 0.29], [7.2, 0.25]]);
const radius = line(SKIN, 0.3), podBody = s => { const f = q => ({ w: radius(q), yc: POD.y }), h = (q, x) => Math.sqrt(Math.max(0, radius(q) ** 2 - (x - s * POD.x) ** 2)); return { cx: s * POD.x, fus: f, sec: f, topY: (q, x) => POD.y + h(q, x), bottomY: (q, x) => POD.y - h(q, x), noseZ: POD.lip, tailZ: POD.tail }; };
// a turned skin, in two halves, each with its own side of the paint; lit by its own curve. rows: [z, r]
function turned(s, rows, { n = 30, uvUp = F.up, uvDown = F.down, inside = false } = {}) {
  return [1, -1].map(h => {
    const grid = rows.map(([q, r]) => Array.from({ length: n / 2 + 1 }, (_, i) => { const a = h * Math.PI * i / (n / 2); return [s * POD.x + r * Math.cos(a), POD.y + r * Math.sin(a), q]; })), g = K.surface(grid, h > 0 ? uvUp : uvDown, [0, inside ? -h : h, 0]), N = g.attributes.normal; let k = 0;
    rows.forEach(([, r], j) => { const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], dz = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dz, dr) || 1, f = inside ? -1 : 1; for (let i = 0; i <= n / 2; i++) { const t = h * Math.PI * i / (n / 2); N.setXYZ(k++, Math.cos(t) * dz / l * f, Math.sin(t) * dz / l * f, -dr / l * f); } });
    return g;
  });
}
// ---- the outer wing: its front edge takes up the line of the sheet inside the pod
const WY = -0.05, TIP_X = 5.0, LEz = line([[1.9, z(12.9)], [2.4, z(13.45)], [3.1, z(14.4)], [4.1, z(15.75)], [5.0, z(16.75)]]), TEz = line([[1.9, z(17.1)], [3, z(17.2)], [4.1, z(17.5)], [5.0, z(17.95)]]), THICK = line([[1.9, 0.19], [3.2, 0.13], [5.0, 0.055]]), LIE = line([[1.9, WY], [3, WY - 0.01], [5.0, WY - 0.15]]);
const wingAt = s => tipped(x => ({ le: [s * x, LIE(x), LEz(x)], te: [s * x, LIE(x), TEz(x)], t: THICK(x), s: x }), TIP_X, { run: 0.22, lead: 0.34, trail: 0.06 });
// ---- the fin on the middle engine
const FIN_H = 2.25, FIN = { le0: z(13.0), te0: z(17.35), le1: z(17.05), te1: z(18.35) }, FOOT = [0, 0.4];
const finAt = tipped(F.finSections(1, FOOT, 0, [[-0.2, FIN.le0 - 0.5, FIN.te0 - 0.06, 0.04], [0, FIN.le0, FIN.te0, 0.044], [FIN_H, FIN.le1, FIN.te1, 0.04]]), FIN_H, { run: 0.34, lead: 0.6, trail: 0.05 });
const MID = { x: 0, y: -0.03, start: TAIL_Z - 0.3, exit: z(19.1), r0: 0.52, r1: 0.42, petals: 14 }, SIDE = { x: POD.x, y: POD.y, start: POD.tail - 0.3, exit: z(18.4), r0: 0.4, r1: 0.32, petals: 14 };

const RUDDER = { a: 0.42, b: 1.72, frac: st => 1 - lerp(0.92, 0.6, st.s / FIN_H) / K.chordOf(st) };
const hinge = (a, b, da, db) => { const za = TEz(a) - da, zb = TEz(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const ELEVON = hinge(2.62, 4.62, 0.72, 0.52), BRAKE = { x: 0.3, z0: z(11.1), z1: z(12.8) };
// the middle engine breathes through a flat smile under the seat
const MOUTH = { centre: [0, -0.8], half: [0.43, 0.185], square: 0.42, lean: 0, rakeFrom: [0, -0.62], rake: [0, 0.75] }, LIP = z(6.35);
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.74, x1: s > 0 ? 0.74 : -0.04, z0: z(10.2), z1: z(14.6), deep: 0.6 })), GUN = { x: 0.52, z: z(4.4) };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { coated: true, rings: far ? 12 : plain ? 32 : 44, cols: far ? 11 : plain ? 25 : 33, bias: 1.1, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: MID.y, r: 0.5 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  const thin = l => (far ? [l[0], l[Math.floor(l.length / 2)], l[l.length - 1]] : l), n = far ? 8 : plain ? 14 : 24;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', pod = podBody(s), at = wingAt(s);
    // ---- the pod: a lance whose front third is the cone; behind it a slit runs all round, and that is the mouth
    skin.push(...turned(s, thin(SKIN), { n }), ...turned(s, thin(CONE), { n: far ? 6 : plain ? 10 : 18 }));
    if (!far) {
      skin.push(...turned(s, path([[5.9, 0.352], [5.89, 0.345], [5.905, 0.338], [6.05, 0.334]]), { inside: true, n })); dark.push(...turned(s, path([[6.05, 0.334], [6.6, 0.345], [7.2, 0.36]]), { inside: true, uvUp: K.DARK_UV, uvDown: K.DARK_UV, n: 14 }));
      dark.push(K.surface([[7.15, 0.36], [7.16, 0.22]].map(([q, r]) => Array.from({ length: 17 }, (_, i) => [s * POD.x + r * Math.cos(Math.PI * i / 8), POD.y + r * Math.sin(Math.PI * i / 8), z(q)])), K.DARK_UV, [0, 0, -1]));
      skin.push(...K.podJoin({ x: s * POD.x, y: POD.y, rx: 1, ry: 1, stations: SKIN, body: BODY, inner: s > 0 ? 180 : 0, r: 0.16, out: 0.13, uv: (x, y, q) => (y > POD.y ? F.up : F.down)(x, y, q) }));
    }
    { const ring = r => Array.from({ length: 25 }, (_, i) => [s * POD.x + r * Math.cos(Math.PI * i / 12), POD.y + r * Math.sin(Math.PI * i / 12), POD.tail]); if (!far) skin.push(K.surface([ring(0.44), ring(0.385)], () => [0.665, 0.975], [0, 0, 1])); }
    yield;
    // ---- the wing outside it
    const w = F.wingPanel({ sign: s, at, far, k: plain ? 10 : 16, spans: far ? [2.1, 3.4, TIP_X] : [2.05, 2.62, 3.1, 3.7, 4.62, ...tipSpans(TIP_X, 0.22)], cut: ELEVON, wicks: 2 }); skin.push(...w.fixed);
    if (w.moving) { dark.push(...w.dark); F.mover(out, 'elevon' + side, w.moving, w.hinge.origin, w.hinge.axis, { pitch: -17 * DEG, roll: -s * 20 * DEG, flap: 9 * DEG, max: 32 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: pod, at, normal: [0, 1, 0], from: 2.05, r: 0.15, out: 0.3, to: ELEVON.a - 0.03, K: 14, uvUp: F.up, uvDown: F.down }));
    yield;
    if (far) continue;
    lights.push(F.bodyStrip(BODY, s, z(3.0), z(3.7), 0.8, 0.88), F.finStrip(finAt, 1.62, 1.69, s));
    if (!plain) {
      // the engines' doors under the pods, gills over their hot ends
      dark.push(...vents({ x0: s * (POD.x - 0.2), x1: s * (POD.x + 0.2), z: z(15.4), n: 4, gap: 0.14, rake: 0.36, skinY: pod.topY }));
    }
  }
  // ---- the fin
  const f = F.fin({ sign: 1, at: finAt, far, single: true, k: plain ? 8 : 14, spans: far ? [0, FIN_H] : [-0.1, 0.42, 1.0, 1.72, ...tipSpans(FIN_H, 0.34)], cut: RUDDER, wicks: 2 }); skin.push(...f.fixed);
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 24 * DEG, max: 28 * DEG }); }
  if (!far) skin.push(...K.fillet({ body: BODY, at: finAt, normal: finAt.normal, from: -0.1, r: 0.2, out: 0.22, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
  yield;
  // ---- three pipes abreast, the middle one the largest and the furthest back
  for (const [P, tail, b, x] of [[SIDE, POD.tail, podBody(1), POD.x], [SIDE, POD.tail, podBody(-1), -POD.x], [MID, TAIL_Z, BODY, 0]]) {
    const nk = K.nozzle({ ...P, x, pipeEnd: tail - 1.4, tail, n: far ? 8 : x ? 14 : 20, far, skin: far ? null : K.edgeOf(b, tail, x, P.y) }), nz = far ? nk : petalled(nk, { ...P, x, kind: 'double', count: x ? 9 : 12 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark); yield;
  }
  // ---- the mouth under the seat
  {
    const it = K.intake({ ...MOUTH, sign: 1, join: far ? null : { body: BODY, inner: 90, r: 0.13 }, uv: F.uvBottom, n: far ? 6 : 24, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [z(10), 0.4, 0]] : [[z(11.6), 0.03, 0], [z(10.4), 0.46, 0], [z(9.0), 0.84, 0], [z(7.8), 1.0, 0.3], [z(6.9), 1.02, 0.8], [LIP + 0.08, 1.0, 1], [LIP + 0.015, 0.985, 1], [LIP, 0.955, 1], [LIP + 0.04, 0.92, 1], [LIP + 0.2, 0.9, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.9, 0.95], [z(7.1), 0.86, 0.5], [z(7.7), 0.78, 0.2], [z(8.2), 0.7, 0], [z(8.3), 0.03, 0]] });
    skin.push(it.skin); dark.push(it.inside);
    if (!far) { const wall = shelf({ body: BODY, nose: NOSE_Z, tail: TAIL_Z }, { sign: 1, mouth: MOUTH, lip: LIP, uv: F.uvBottom, plain, gap: 0.04, ahead: 0.28 }); skin.push(...wall.skin); dark.push(...wall.dark); }
  }
  yield;
  if (!far) {
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: BODY.topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [z(1.2), z(1.7)]), F.barrel(GUN.x, LINES.yc(GUN.z) + 0.04, GUN.z - 0.05, GUN.z + 0.7, 0.034), aerial('shark', z(9.9), BODY.topY));
    if (!plain) { dark.push(hatches([[0.5, 0.95, z(10.3), z(11.4)], [0.75, 1.2, z(13.0), z(14.2)], [0.3, 0.56, z(6.0), z(6.9)]]), hatches([[0.2, 0.5, z(3.4), z(4.3)], [0.85, 1.25, z(12.2), z(13.4)]], -1)); for (const s of [1, -1]) skin.push(...door({ sign: s, x0: 0.03, x1: 0.42, z0: z(14.85), z1: z(16.9), body: BODY, uv: F.uvBottom, proud: 0.01 })); }
  }
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const tip = [TIP_X - 0.05, LIE(TIP_X), TEz(TIP_X) - 0.25], lamp = [TIP_X - 0.2, LIE(TIP_X - 0.2), LEz(TIP_X - 0.2) + 0.05], mir = p => [-p[0], p[1], p[2]], LE = LEz, TE = TEz;
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [[POD.x, POD.y, SIDE.exit - 0.12], [-POD.x, POD.y, SIDE.exit - 0.12], [0, MID.y, MID.exit - 0.12]], flameWide: [0.62, 0.62, 0.8], podded: POD.tail,
    wingtipR: tip, wingtipL: mir(tip), lights: { right: lamp, left: mir(lamp), tail: [0, FOOT[1] + FIN_H - 0.3, FIN.te1 - 0.1], beacon: [0, BODY.topY(z(10.6), 0) + 0.05, z(10.6)] },
    mist: [{ wing: [[1.0, z(9.3)], [1.9, z(13)], [4.8, LE(4.8)], [4.8, TE(4.8)], [1.0, z(17.2)]], y: 0.15, rise: -0.06 }],
    gun: [GUN.x, LINES.yc(GUN.z) + 0.04, GUN.z - 0.15], rails: [[0.55, z(12.0)], [-0.55, z(12.0)], [0.21, z(12.4)], [-0.21, z(12.4)]].map(([x, q]) => ({ at: [x, -0.04, q], bay: true, leave: [x, -1.5, q - 0.4] })),
  };
  const WING = [[2.42, LE(2.42)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.5, TE(3.5)], [2.42, TE(2.42)]], ws = [1.9, 2.6, 3.4, 4.2, TIP_X];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[1.5, LE(1.9)], ...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)]), [1.5, TE(1.9)]], STAB: null,
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.3, -0.15], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, -0.15]], finMark: { x: z(16.6), y: 0.98, sx: z(16.0), sy: 0.36, rx: z(17.3), ry: 1.62 },
    soot: [[0, TAIL_Z], [POD.x, POD.tail], [-POD.x, POD.tail]], mark: { x: 3.55, z: z(15.9), tx: 3.55, tz: z(16.0) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.25, 0.045, 10), finish: 'smooth', radome: false, strokes: weave,
    zones: [
      // (three dipped points, graphite: the nose and the two cones; behind each cone a ring of bare metal, and bare metal again round the hot end of each pod)
      { kind: 'steel', on: 'both', pts: [[POD.x - 0.4, z(5.0)], [POD.x + 0.4, z(5.0)], [POD.x + 0.4, z(5.86)], [POD.x - 0.4, z(5.86)]] }, { kind: 'carbon', on: 'both', pts: [[POD.x - 0.4, z(2.6)], [POD.x + 0.4, z(2.6)], [POD.x + 0.4, z(5.2)], [POD.x - 0.4, z(5.2)]] },
      { kind: 'carbon', on: 'both', mirror: false, pts: [[-0.4, z(-0.2)], [0.4, z(-0.2)], [0.4, z(1.45)], [-0.4, z(1.45)]] },
      { kind: 'steel', on: 'both', pts: [[POD.x - 0.5, z(14.5)], [POD.x - 0.25, z(14.3)], [POD.x, z(14.5)], [POD.x + 0.25, z(14.3)], [POD.x + 0.5, z(14.5)], [POD.x + 0.5, z(16.3)], [POD.x - 0.5, z(16.3)]] },
      { kind: 'carbon', on: 'fin', pts: [[lerp(FIN.le0, FIN.le1, 0.86) - 0.1, FIN_H * 0.86], [FIN.le1 - 0.1, FIN_H + 0.05], [FIN.te1 + 0.1, FIN_H + 0.05], [lerp(FIN.te0, FIN.te1, 0.86) + 0.1, FIN_H * 0.86]] },
      { kind: 'titanium', on: 'both', pts: [[POD.x - 0.6, z(16.25)], [POD.x - 0.3, z(16.05)], [POD.x, z(16.25)], [POD.x + 0.3, z(16.05)], [POD.x + 0.6, z(16.25)], [POD.x + 0.6, z(17.6)], [POD.x - 0.6, z(17.6)]], from: [POD.x, z(17.6)] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.8, z(16.6)], [-0.4, z(16.35)], [0, z(16.6)], [0.4, z(16.35)], [0.8, z(16.6)], [0.8, z(17.8)], [-0.8, z(17.8)]], from: [0, z(17.8)] },
      { kind: 'steel', on: 'fin', pts: [[FIN.le0 - 0.1, 0], [FIN.le1 - 0.05, FIN_H], [FIN.le1 + 0.12, FIN_H], [FIN.le0 + 0.12, 0]] }, { kind: 'steel', on: 'both', pts: [...ws.map(x => [x, LE(x) - 0.06]), ...ws.slice().reverse().map(x => [x, LE(x) + 0.11])] },
    ],
    vents: [[0.36, z(16.5), 'top', 0.2], [-0.36, z(16.5), 'top', 0.2]],
    more: [
      { pts: [[ELEVON.a, ELEVON.za], [ELEVON.b, ELEVON.zb]], mirror: true }, { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      ...[7.6, 9.4, 11.4, 13.4, 15.2].map(q => ({ pts: [[POD.x - 0.5, z(q)], [POD.x + 0.5, z(q)]], mirror: true })), { pts: [[-1.4, z(13.2)], [1.4, z(13.2)]] }, { pts: [[-0.72, z(7.7)], [0.72, z(7.7)]] }, { pts: [[1.42, z(12.6)], [1.42, z(17.3)]], mirror: true },
      { pts: [[0.62, z(14.6)], [1.25, z(14.6)], [1.25, z(16.2)], [0.62, z(16.2)]], closed: true, mirror: true },
    ],
  };
  return out;
}
// its cloth: a twill laid crosswise under a clear warm white, seen from close by and gone from afar; over it a second tone, a warm gray: the saddle from the glass to the middle fire, and what moves on the wings
function weave(g, isTop, R) {
  g.lineWidth = 0.02; for (const [way, col] of [[1, 'rgba(70,58,40,0.045)'], [-1, 'rgba(255,252,240,0.06)']]) { g.strokeStyle = col; g.beginPath(); for (let c = -20; c < 20; c += 0.062) { g.moveTo(-5.6, c * 1.0 - 5.6 * way); g.lineTo(5.6, c * 1.0 + 5.6 * way); } g.stroke(); }
  const piece = (pts, a) => { g.beginPath(); pts.forEach(([x, q], i) => (i ? g.lineTo(x, q) : g.moveTo(x, q))); g.closePath(); g.fillStyle = `rgba(74,68,60,${a})`; g.fill(); g.strokeStyle = 'rgba(48,42,36,0.5)'; g.lineWidth = 0.014; g.stroke(); };
  if (isTop) { const S = [[0.1, 7.3], [0.3, 8.6], [0.4, 10.2], [0.62, 12.2], [0.7, 14.2], [0.56, 16.4]]; piece([...S.map(([x, q]) => [x, z(q)]), ...S.slice().reverse().map(([x, q]) => [-x, z(q)])], 0.46); }
  else piece([[-0.78, z(10.12)], [0.78, z(10.12)], [0.78, z(14.68)], [-0.78, z(14.68)]], 0.3);
  for (const s of [1, -1]) {
    piece([[s * ELEVON.a, ELEVON.za], [s * ELEVON.b, ELEVON.zb], [s * ELEVON.b, TEz(ELEVON.b) + 0.1], [s * ELEVON.a, TEz(ELEVON.a) + 0.1]], 0.36);
    chips(g, R, [2.45, 3, 3.6, 4.2, 4.8].map(x => [s * x, LEz(x) + 0.1]), { n: 34 }); chips(g, R, [[s * (POD.x - 0.33), z(5.93)], [s * (POD.x + 0.33), z(5.93)]], { n: 12, deep: 0.16 });
    chips(g, R, [[s * 0.35, z(1.5)], [s * 0.72, z(6.6)]], { n: 10, deep: 0.04, size: 0.8 }); chips(g, R, [[s * 0.74, z(7.4)], [s * 1.4, z(11.6)]], { n: 12, deep: 0.05, size: 0.8 });
  }
}
export const build = K.whole(steps);
