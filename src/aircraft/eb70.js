// The EB-70 Eyebright: a seeker whose wings are an M, with a glass eye on each knee (round 42): it sees through cloud, smoke, trees and rock.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js). What says "this one and no other": from high on the back each wing goes FORWARD and up to
// a round knee and from there back and down to its tip, as a gliding gull's does; on the knee lies a slim pod that ends far ahead in an eye: two eyes, six metres apart, measure what one can only see.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { line, ramp, smax } from './leaf.js';
import { boatTail } from './boattail.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { boxRamp } from './boxmouth.js';
import { door } from './ashwing.js';
import { hatches } from './trim.js';
import { aerial, scoop, vents } from './vents.js';

const { DEG, lerp } = K;
const Z0 = 8.9, z = v => v - Z0, NOSE_Z = z(0), TAIL_Z = z(15.1), path = l => l.map(([a, b]) => [z(a), b]), ENGINE = { x: 0.53, y: 0.02 };
const LINES = {
  w: line(path([[0, 0.02], [0.5, 0.14], [1.6, 0.35], [3.2, 0.57], [5, 0.74], [7, 0.9], [8.6, 1.07], [10.2, 1.27], [11.8, 1.31], [13.4, 1.21], [15.1, 1.06]]), 0.6),
  yt: line(path([[0, -0.2], [0.5, -0.08], [1.6, 0.11], [3.2, 0.29], [5, 0.46], [7, 0.57], [9.5, 0.6], [12, 0.54], [15.1, 0.46]]), 0.6),
  yb: line(path([[0, -0.24], [0.5, -0.35], [1.6, -0.48], [3.2, -0.6], [5, -0.68], [8, -0.74], [11, -0.72], [13.4, -0.62], [15.1, -0.46]]), 0.6),
  yc: line(path([[0, -0.22], [2, -0.14], [5, 0], [8, 0.12], [11.5, 0.14], [15.1, 0.03]]), 0.5),
  p: line(path([[0, 0.5], [5, 0.55], [9, 0.72], [13, 0.8], [15.1, 0.7]]), 0.6), r: line(path([[8, 0.2], [11, 0.42], [13.4, 0.52], [15.1, 0.515]]), 0.5),
};
const fus = q => ({ w: LINES.w(q), yc: LINES.yc(q) });
// (at the edge itself the barrels have no say: or the upper and the lower sheet would not meet there)
const half = (q, x, up) => { const c = LINES.yc(q), u = Math.min(1, Math.abs(x) / LINES.w(q)), y = c + ((up > 0 ? LINES.yt(q) : LINES.yb(q)) - c) * Math.max(0, 1 - u * u) ** LINES.p(q), r = LINES.r(q), v = Math.abs(Math.abs(x) - ENGINE.x) / r, b = ENGINE.y + up * (v < 1 ? r * Math.sqrt(1 - v * v) : -4 * r * (v - 1)); return q < z(8.5) ? y : y + (up * smax(up * y, up * b, 0.26 * ramp(z(8.5), z(12), q) + 0.01) - y) * (1 - ramp(0.9, 1, u)); };
const BODY = { fus, sec: fus, topY: (q, x) => half(q, x, 1), bottomY: (q, x) => half(q, x, -1), noseZ: NOSE_Z, tailZ: TAIL_Z };
const CAN = K.hood({ topY: BODY.topY, z0: z(2.35), z1: z(9.6), crown: [z(4.95), 1.0], wide: [z(4.75), 0.47], end: [z(6.8), 0.82, 0.29], lean: 31, bend: 0.85, blunt: 0.62, tail: 0.25 });
const BOW_Z = z(3.8), EYE_Z = z(4.2), HEAD = [0, 0.745, z(4.55)];
// ---- the wing: an M with round knees
const KNEE = 3.05, TIP_X = 6.9;
const LEz = line([[0.4, z(9.1)], [0.9, z(8.55)], [1.6, z(7.5)], [2.3, z(6.5)], [2.75, z(6.07)], [KNEE, z(5.95)], [3.4, z(6.07)], [4.0, z(6.7)], [4.9, z(8.05)], [5.9, z(9.7)], [6.9, z(11.35)]], 0.35);
const TEz = line([[0.4, z(12.7)], [0.9, z(12.0)], [1.6, z(10.8)], [2.3, z(9.65)], [2.75, z(9.1)], [KNEE, z(8.92)], [3.4, z(8.95)], [4.0, z(9.35)], [4.9, z(10.25)], [5.9, z(11.35)], [6.9, z(12.45)]], 0.35);
const THICK = line([[0.4, 0.38], [1.6, 0.3], [KNEE, 0.27], [4.5, 0.17], [6.9, 0.055]]), LIE = line([[0.4, 0.2], [1.2, 0.27], [2.2, 0.42], [KNEE, 0.5], [4, 0.47], [5.4, 0.3], [6.9, 0.02]], 0.5);
const wingAt = s => tipped(x => ({ le: [s * x, LIE(x), LEz(x)], te: [s * x, LIE(x), TEz(x)], t: THICK(x), s: x }), TIP_X, { run: 0.26, lead: 0.42, trail: 0.08 });
// ---- the pods on the knees
const POD = { x: KNEE, y: 0.49 }, SKIN = path([[4.42, 0.232], [4.4, 0.246], [4.45, 0.256], [4.9, 0.28], [5.6, 0.3], [6.6, 0.3], [7.7, 0.26], [8.8, 0.185], [9.8, 0.095], [10.7, 0.008]]), BALL = path([[4.14, 0.004], [4.147, 0.045], [4.168, 0.09], [4.2, 0.13], [4.246, 0.17], [4.31, 0.205], [4.44, 0.24]]);
function turned(s, rows, { n = 24, uvUp = F.up, uvDown = F.down } = {}) {
  return [1, -1].map(h => {
    const grid = rows.map(([q, r]) => Array.from({ length: n / 2 + 1 }, (_, i) => { const a = h * Math.PI * i / (n / 2); return [s * POD.x + r * Math.cos(a), POD.y + r * Math.sin(a), q]; })), g = K.surface(grid, h > 0 ? uvUp : uvDown, [0, h, 0]), N = g.attributes.normal; let k = 0;
    rows.forEach((_, j) => { const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], dz = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dz, dr) || 1; for (let i = 0; i <= n / 2; i++) { const t = h * Math.PI * i / (n / 2); N.setXYZ(k++, Math.cos(t) * dz / l, Math.sin(t) * dz / l, -dr / l); } });
    return g;
  });
}
const podBody = s => { const R = line(SKIN, 0.2), f = q => ({ w: Math.max(0.01, R(q)), yc: POD.y }), h = (q, x) => Math.sqrt(Math.max(0, R(q) ** 2 - (x - s * POD.x) ** 2)); return { cx: s * POD.x, fus: f, sec: f, topY: (q, x) => POD.y + h(q, x), bottomY: (q, x) => POD.y - h(q, x), noseZ: SKIN[0][0], tailZ: SKIN.at(-1)[0] }; };
// ---- the tail: a small vee
const CANT = 47 * DEG, FOOT = [0.72, 0.36], FIN_H = 1.95, FIN = { le0: z(12.35), te0: z(15.0), le1: z(14.75), te1: z(16.05) };
const finAt = s => tipped(F.finSections(s, FOOT, CANT, [[-0.1, FIN.le0 - 0.12, FIN.te0 - 0.03, 0.045], [0, FIN.le0, FIN.te0, 0.046], [FIN_H, FIN.le1, FIN.te1, 0.04]]), FIN_H, { run: 0.3, lead: 0.46, trail: 0.05 });
const PIPE = { y: ENGINE.y, start: TAIL_Z - 0.3, exit: z(16.25), r0: 0.485, r1: 0.385, petals: 14 };
const MOUTH = { centre: [1.21, -0.14], half: [0.26, 0.38], square: 0.34, lean: 0.05, rakeFrom: [0.96, 0.24], rake: [0.6, 0.5] }, LIP = z(7.0);

const cutLine = (a, b, da, db) => { const za = TEz(a) - da, zb = TEz(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const FLAP = cutLine(1.5, 2.42, 0.72, 0.62), AILERON = cutLine(4.75, 6.42, 0.6, 0.42), RUDDER = { a: 0.36, b: 1.5, frac: st => 1 - lerp(0.86, 0.56, st.s / FIN_H) / K.chordOf(st) }, BRAKE = { x: 0.27, z0: z(10.3), z1: z(11.9) };
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.72, x1: s > 0 ? 0.72 : -0.04, z0: z(7.55), z1: z(11.95), deep: 0.6 })), GUN = { x: 0.55, z: z(3.9) };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : plain ? 28 : 38, cols: far ? 9 : plain ? 23 : 29, bias: 1.1, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: 0.45 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 10 : 14;
    // ---- the wing in three lengths: the root with its flap, the knee, the outer wing with its aileron
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [0.6, 1.6, 2.5, KNEE, 3.7, 5, TIP_X] }).fixed);
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const w = F.wingPanel({ sign: s, at, k, spans, cut, wicks }); skin.push(...w.fixed); if (!cut) return; dark.push(...w.dark); F.mover(out, name + side, w.moving, w.hinge.origin, w.hinge.axis, drive); };
      piece('flap', [0.8, 1.5, 2.42, 2.5], FLAP, { flap: 26 * DEG, pitch: -6 * DEG, max: 32 * DEG });
      piece('', plain ? [2.5, 2.8, KNEE, 3.35, 3.9, 4.6] : [2.5, 2.65, 2.8, 2.93, KNEE, 3.2, 3.38, 3.6, 3.85, 4.2, 4.6], null);
      piece('aileron', [4.6, 4.75, 6.42, ...tipSpans(TIP_X, 0.26)], AILERON, { roll: -s * 21 * DEG, flap: 7 * DEG, max: 28 * DEG }, 2);
      yield;
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.8, r: 0.3, out: 0.36, fine: 0.6, K: 13, to: FLAP.a - 0.04, uvUp: F.up, uvDown: F.down }));
    }
    yield;
    // ---- the eye on the knee: a dark glass in a thin ring of gold film, in a pod like a drop
    const pod = podBody(s), n = far ? 8 : plain ? 12 : 18;
    skin.push(...turned(s, far ? [SKIN[1], SKIN[4], SKIN[7], SKIN[9]] : SKIN, { n }));
    if (!far) { const gold = (x, y, q) => F.uvTop(5.6 + 0.2 * (x - s * KNEE), z(1.2) + 0.5 * (q - z(4.3))); skin.push(...turned(s, BALL.slice(5, 7), { n, uvUp: gold, uvDown: gold })); const lens = (x, y) => F.uvTop(5.6 + 1.1 * (x - s * KNEE), z(2.1) + 1.1 * (y - POD.y)); skin.push(...turned(s, BALL.slice(0, 6), { n, uvUp: lens, uvDown: lens })); }
    else dark.push(...turned(s, [BALL[0], BALL[4], BALL[6]], { n, uvUp: K.DARK_UV, uvDown: K.DARK_UV }));
    if (!far) for (const way of [1, -1]) skin.push(...K.fillet({ body: pod, at: way > 0 ? at : q => at(2 * KNEE - q), normal: [0, 1, 0], from: KNEE, r: 0.13, out: 0.16, K: 12, M: 3, uvUp: F.up, uvDown: F.down }));
    yield;
    // ---- the tail: two surfaces that steer it both ways
    const fa = finAt(s), f = F.fin({ sign: s, at: fa, far, k: plain ? 8 : 12, spans: far ? [0, FIN_H] : [0.02, 0.36, 0.9, 1.5, ...tipSpans(FIN_H, 0.3)], cut: RUDDER, wicks: 2 }); skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'ruddervator' + side, f.moving, f.hinge.origin, f.hinge.axis, { pitch: -s * 21 * DEG, yaw: 17 * DEG, max: 34 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: BODY, at: fa, normal: fa.normal, from: 0.02, r: 0.18, out: 0.2, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
    yield;
    // ---- the pipe
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: TAIL_Z - 1.4, tail: TAIL_Z, skin: far ? null : K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 18, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'broad', count: 9 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    // ---- the mouth on the flank, under the wing's root
    const it = K.intake({
      ...MOUTH, sign: s, join: far ? null : { body: BODY, inner: 180, r: 0.12 }, uv: F.uvBottom, n: far ? 6 : 19, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [z(11), 0.4, 0]] : [[z(12.4), 0.03, 0], [z(11), 0.5, 0], [z(9.6), 0.85, 0], [z(8.4), 1.0, 0.3], [z(7.5), 1.02, 0.8], [LIP + 0.08, 1.0, 1], [LIP + 0.015, 0.985, 1], [LIP, 0.955, 1], [LIP + 0.04, 0.92, 1], [LIP + 0.2, 0.9, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.9, 0.95], [z(7.8), 0.86, 0.5], [z(8.4), 0.78, 0.2], [z(8.9), 0.7, 0], [z(9), 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    if (far) continue;
    { const wall = boxRamp({ body: BODY, sign: s, box: MOUTH, lip: LIP, uv: F.uvBottom }); skin.push(...wall.skin); dark.push(...wall.dark); }
    lights.push(F.bodyStrip(BODY, s, z(2.7), z(3.4), 0.8, 0.88), F.finStrip(fa, 1.42, 1.49));
    if (!plain) {
      for (const [z0, z1] of [[z(12.2), z(13.6)], [z(13.65), z(14.8)]]) skin.push(...door({ sign: s, x0: 0.16, x1: 0.8, z0, z1, body: BODY, uv: F.uvBottom, proud: 0.01 }));
      const sc = scoop({ x: s * 0.46, z: z(9.7), long: 0.55, wide: 0.08, high: 0.06, skinY: BODY.topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      dark.push(...vents({ x0: s * (ENGINE.x - 0.22), x1: s * (ENGINE.x + 0.22), z: z(13.2), n: 4, gap: 0.14, rake: 0.38, skinY: BODY.topY }));
    }
  }
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.88, edge: 0.03, uvTop: F.uvTop, uvBottom: F.uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: BODY.topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [z(1.5), z(1.95)]), F.barrel(GUN.x, LINES.yc(GUN.z) + 0.02, GUN.z, GUN.z + 0.7, 0.034), aerial('puck', z(9.95), BODY.topY), K.blade(0, BODY.bottomY(z(4.0), 0), z(4.0), -1));
    if (!plain) dark.push(hatches([[0.42, 0.78, z(8.2), z(9.2)], [0.3, 0.56, z(5.4), z(6.3)], [0.36, 0.8, z(11.4), z(12.4)]]), hatches([[0.16, 0.46, z(2.8), z(3.7)], [0.76, 1.0, z(10.4), z(11.6)]], -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const tip = [TIP_X - 0.05, LIE(TIP_X), TEz(TIP_X) - 0.25], lamp = [TIP_X - 0.2, LIE(TIP_X - 0.2), LEz(TIP_X - 0.2) + 0.06], mir = p => [-p[0], p[1], p[2]], LE = LEz, TE = TEz;
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66, wingtipR: tip, wingtipL: mir(tip),
    lights: { right: lamp, left: mir(lamp), tail: [0, 0.04, TAIL_Z + 0.89], beacon: [0, BODY.topY(z(12.6), 0) + 0.05, z(12.6)] },
    mist: [{ wing: [[1.1, LE(1.1)], [KNEE, LE(KNEE)], [KNEE, TE(KNEE)], [1.1, TE(1.1)]], y: 0.42, rise: 0.11 }, { wing: [[KNEE, LE(KNEE)], [6.6, LE(6.6)], [6.6, TE(6.6)], [KNEE, TE(KNEE)]], y: 0.62, rise: -0.13 }],
    gun: [GUN.x, LINES.yc(GUN.z) + 0.02, GUN.z - 0.1], rails: [[0.54, z(9.4)], [-0.54, z(9.4)], [0.21, z(9.75)], [-0.21, z(9.75)]].map(([x, q]) => ({ at: [x, -0.06, q], bay: true, leave: [x, -1.5, q - 0.4] })),
    trait: [[KNEE, POD.y, z(4.12)], [-KNEE, POD.y, z(4.12)]],      // (the two eyes)
  };
  const ws = [1.0, 1.6, 2.3, 2.75, KNEE, 3.4, 4.0, 4.9, 5.9, TIP_X], WING = [[1.15, LE(1.15)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [KNEE, TE(KNEE)], [1.15, TE(1.15)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)])], STAB: null,
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.1, -0.1], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, -0.1]], finMark: { x: z(14.5), y: 0.92, sx: z(14.0), sy: 0.4, rx: z(15.0), ry: 1.42 },
    finStands: [...FOOT, CANT], bends: [1.0, 2.2, KNEE, TIP_X - 0.02].map(x => [x, LIE(x)]), soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z]), mark: { x: 4.45, z: z(8.6), tx: 4.45, tz: z(8.7) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.25, 0.045, 10), finish: 'smooth', radome: z(1.25), strokes: band,
    zones: [
      { kind: 'steel', on: 'both', mirror: false, pts: [[-0.4, z(1.28)], [0.4, z(1.28)], [0.4, z(1.37)], [-0.4, z(1.37)]] }, { kind: 'steel', on: 'both', pts: [[KNEE - 0.34, z(4.66)], [KNEE + 0.34, z(4.66)], [KNEE + 0.34, z(4.72)], [KNEE - 0.34, z(4.72)]] }, { kind: 'steel', on: 'top', mirror: false, pts: [[5.2, z(0.9)], [6, z(0.9)], [6, z(2.5)], [5.2, z(2.5)]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.15, z(14.98)], [-0.8, z(14.82)], [-0.4, z(14.98)], [0, z(14.82)], [0.4, z(14.98)], [0.8, z(14.82)], [1.15, z(14.98)], [1.15, z(15.6)], [-1.15, z(15.6)]], from: [0, z(15.6)] },
      { kind: 'fill', on: 'both', pts: [...ws.slice(1).map(x => [x, LE(x) - 0.06]), ...ws.slice(1).reverse().map(x => [x, LE(x) + 0.17])] },
    ],
    vents: [[0.53, z(14.0), 'top', 0.26], [-0.53, z(14.0), 'top', 0.26], [0.5, z(14.6), 'bottom', 0.2], [-0.5, z(14.6), 'bottom', 0.2]],
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [[2.5, LE(2.5)], [2.5, TE(2.5)]], mirror: true }, { pts: [[4.6, LE(4.6)], [4.6, TE(4.6)]], mirror: true }, { pts: [[1.5, z(8.9)], [2.2, z(7.9)], [2.2, z(8.9)], [1.5, z(9.9)]], closed: true, mirror: true },
      { pts: [[-1.0, z(9.0)], [1.0, z(9.0)]] }, { pts: [[-1.1, z(12.1)], [1.1, z(12.1)]] }, { pts: [[-0.75, z(6.7)], [0.75, z(6.7)]] },
    ],
  };
  return out;
}
// rings of gold film, thin and worn: one round the nose, one round each pod behind its eye; and, beside the nose where the sheet is empty, a piece of the same for the eyes themselves (`gold`)
function band(g, isTop, R) {
  const ring = (x, w, q, d) => { const gr = g.createLinearGradient(0, z(q), 0, z(q + d)); gr.addColorStop(0, 'rgba(84,62,34,0.9)'); gr.addColorStop(0.45, 'rgba(116,88,48,0.9)'); gr.addColorStop(1, 'rgba(70,51,28,0.9)'); g.fillStyle = gr; g.fillRect(x - w, z(q), 2 * w, d); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(50,54,48,0.5)'; g.fillRect(x - w + 2 * w * R(), z(q) + d * R(), 0.02 + 0.05 * R(), 0.012); } };
  g.fillStyle = 'rgba(28,30,26,0.42)'; g.fillRect(-1.3, z(14.75), 2.6, 1.2);          // (sooty titanium round the pipes)
  ring(0, 0.4, 1.28, 0.09); for (const s of [1, -1]) ring(s * KNEE, 0.34, 4.66, 0.06);
  if (isTop) { g.fillStyle = 'rgba(98,71,38,0.9)'; g.fillRect(5.2, z(0.9), 0.8, 0.6); const gr = g.createRadialGradient(5.6, z(2.1), 0, 5.6, z(2.1), 0.24); for (const [t, c] of [[0, '10,9,13'], [0.3, '22,17,26'], [0.62, '44,31,40'], [0.88, '70,49,34'], [1, '46,35,24']]) gr.addColorStop(t, `rgba(${c},0.96)`); g.fillStyle = gr; g.fillRect(5.2, z(1.7), 0.8, 0.8); }          // (the glass: a coated lens, violet in the middle, bronze at its rim)
}
export const build = K.whole(steps);
