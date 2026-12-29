// The EL-64 Corposant: a storm rider with a cobra's hood (round 42): cloud and speed charge it, and then lightning jumps from foe to foe.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js). What says "this one and no other": the nose opens into a broad flat hood with an edge like a
// blade, set with emitters as with scales; behind it a narrow waist, whose mouths drink the air that comes from under the hood; and a small diamond of a wing far back.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { chips, line, ramp, shelf, smax } from './leaf.js';
import { boatTail } from './boattail.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { hatches } from './trim.js';
import { aerial, scoop, vents } from './vents.js';

const { DEG, lerp } = K;
const Z0 = 9.0, z = v => v - Z0, NOSE_Z = z(0), TAIL_Z = z(15.4), path = l => l.map(([a, b]) => [z(a), b]), ENGINE = { x: 0.54, y: 0 };
const LINES = {
  w: line(path([[0, 0.02], [0.5, 0.13], [1.5, 0.42], [2.6, 0.88], [3.7, 1.42], [4.8, 1.86], [5.6, 1.98], [6.4, 1.84], [7.3, 1.45], [8.2, 1.1], [9.1, 0.96], [10.6, 1.02], [13, 1.12], [15.4, 1.05]]), 0.7),
  yt: line(path([[0, -0.16], [0.5, -0.06], [1.5, 0.09], [2.6, 0.22], [3.8, 0.36], [5.2, 0.49], [7, 0.57], [9, 0.58], [12, 0.55], [15.4, 0.48]]), 0.6),
  yb: line(path([[0, -0.2], [0.5, -0.3], [1.5, -0.41], [3, -0.52], [5, -0.6], [8, -0.68], [11, -0.7], [13.5, -0.6], [15.4, -0.48]]), 0.6),
  yc: line(path([[0, -0.18], [2, -0.16], [5, -0.13], [8, -0.05], [12, 0.02], [15.4, 0]]), 0.5),
  p: line(path([[0, 0.6], [1.5, 0.9], [3.5, 1.7], [5.5, 2.0], [7.0, 1.4], [8.8, 0.66], [12, 0.58], [15.4, 0.66]]), 0.6), r: line(path([[9, 0.2], [11.5, 0.42], [13.6, 0.52], [15.4, 0.515]]), 0.5),
};
const fus = q => ({ w: LINES.w(q), yc: LINES.yc(q) });
// (at the edge itself the barrels have no say: or the upper and the lower sheet would not meet there)
const half = (q, x, up) => { const c = LINES.yc(q), u = Math.min(1, Math.abs(x) / LINES.w(q)), y = c + ((up > 0 ? LINES.yt(q) : LINES.yb(q)) - c) * Math.max(0, 1 - u * u) ** LINES.p(q), r = LINES.r(q), v = Math.abs(Math.abs(x) - ENGINE.x) / r, b = ENGINE.y + up * (v < 1 ? r * Math.sqrt(1 - v * v) : -4 * r * (v - 1)); return q < z(9.4) ? y : y + (up * smax(up * y, up * b, 0.26 * ramp(z(9.4), z(12.4), q) + 0.01) - y) * (1 - ramp(0.9, 1, u)); };
const BODY = { fus, sec: fus, topY: (q, x) => half(q, x, 1), bottomY: (q, x) => half(q, x, -1), noseZ: NOSE_Z, tailZ: TAIL_Z };
const CAN = K.hood({ topY: BODY.topY, z0: z(2.45), z1: z(9.8), crown: [z(5.05), 0.985], wide: [z(4.85), 0.47], end: [z(6.9), 0.81, 0.29], lean: 32, bend: 0.85, blunt: 0.62, tail: 0.25 });
const BOW_Z = z(3.9), EYE_Z = z(4.3), HEAD = [0, 0.74, z(4.65)];
// ---- the wing: a small diamond with soft corners
const TIP_X = 4.95, LEz = line([[0.7, z(7.95)], [0.95, z(8.75)], [1.3, z(9.6)], [1.8, z(10.42)], [2.6, z(11.4)], [3.7, z(12.5)], [4.95, z(13.6)]], 0.2), TEz = line([[0.7, z(14.1)], [0.94, z(14.7)], [1.12, z(15.0)], [1.3, z(15.03)], [2.2, z(14.8)], [3.2, z(14.5)], [4.2, z(14.27)], [4.95, z(14.2)]], 0.3), THICK = line([[0.7, 0.3], [2, 0.21], [3.5, 0.11], [4.95, 0.045]]), LIE = line([[0.7, 0.02], [2, 0.0], [3.5, -0.06], [4.95, -0.16]], 0.4);
const wingAt = s => tipped(x => ({ le: [s * x, LIE(x), LEz(x)], te: [s * x, LIE(x), TEz(x)], t: THICK(x), s: x }), TIP_X, { run: 0.2, lead: 0.22, trail: 0.1 });
// ---- the fins: a spark gap. They stand on the shoulders of the pipes and lean in until their tips are forty centimetres apart: there it jumps
const CANT = -25 * DEG, FOOT = [1.02, 0.2], FIN_H = 2.0, FIN = { le0: z(12.5), te0: z(15.2), le1: z(15.15), te1: z(16.3) };
const finAt = s => tipped(F.finSections(s, FOOT, CANT, [[-0.1, FIN.le0 - 0.12, FIN.te0 - 0.03, 0.042], [0, FIN.le0, FIN.te0, 0.043], [FIN_H, FIN.le1, FIN.te1, 0.042]]), FIN_H, { run: 0.32, lead: 0.5, trail: 0.05 });
const PIPE = { y: ENGINE.y, start: TAIL_Z - 0.3, exit: z(16.6), r0: 0.485, r1: 0.4, petals: 14 };
const MOUTH = { centre: [0.88, -0.6], half: [0.4, 0.27], square: 0.28, lean: 0.05, rakeFrom: [0.5, -0.36], rake: [0.55, 0.6] }, LIP = z(6.5);

const cutLine = (a, b, da, db) => { const za = TEz(a) - da, zb = TEz(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const FLAP = cutLine(1.45, 2.72, 0.86, 0.72), AILERON = cutLine(2.88, 4.5, 0.7, 0.42), RUDDER = { a: 0.36, b: 1.5, frac: st => 1 - lerp(0.84, 0.56, st.s / FIN_H) / K.chordOf(st) }, BRAKE = { x: 0.27, z0: z(10.4), z1: z(12.0) };
const BAYS = [{ x0: -0.46, x1: 0.46, z0: z(5.95), z1: z(9.1), deep: 0.6 }, { x0: -0.46, x1: 0.46, z0: z(9.25), z1: z(13.65), deep: 0.6 }], inBay = ([x, y, q]) => [1, -1].map(s => ({ at: [s * x, y, q], bay: true, leave: [s * x, -1.55, q - 0.4] })), GUN = { x: 0.62, z: z(3.6) };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 14 : plain ? 28 : 42, cols: far ? 11 : plain ? 23 : 33, bias: 1.02, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: 0.45 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 10 : 15;
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [0.8, 1.8, 3.2, TIP_X] }).fixed);
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const w = F.wingPanel({ sign: s, at, k, spans, cut, wicks }); skin.push(...w.fixed); dark.push(...w.dark); F.mover(out, name + side, w.moving, w.hinge.origin, w.hinge.axis, drive); };
      piece('flaperon', plain ? [0.8, 1.45, 2.72, 2.8] : [0.8, 1.05, 1.45, 2.72, 2.8], FLAP, { pitch: -18 * DEG, roll: -s * 6 * DEG, flap: 16 * DEG, max: 32 * DEG });
      piece('aileron', [2.8, 2.88, 4.5, ...tipSpans(TIP_X, 0.2)], AILERON, { roll: -s * 21 * DEG, pitch: -7 * DEG, flap: 6 * DEG, max: 30 * DEG }, 2);
      yield;
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.8, r: 0.32, out: 0.42, fine: 0.6, K: 14, to: FLAP.a - 0.04, uvUp: F.up, uvDown: F.down }));
    }
    yield;
    const fa = finAt(s), f = F.fin({ sign: s, at: fa, far, k: plain ? 8 : 12, spans: far ? [0, FIN_H] : [0, 0.36, 0.9, 1.5, ...tipSpans(FIN_H, 0.32)], cut: RUDDER, wicks: 1 }); skin.push(...f.fixed);
    if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 21 * DEG, max: 26 * DEG }); }
    if (!far) skin.push(...K.fillet({ body: BODY, at: fa, normal: fa.normal, from: 0, r: 0.18, out: 0.2, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
    yield;
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: TAIL_Z - 1.4, tail: TAIL_Z, skin: far ? null : K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 19, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'fluted', count: 12 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    // ---- the mouth: under the hood, where nobody sees it from above; the hood itself leads the air in
    const it = K.intake({
      ...MOUTH, sign: s, join: far ? null : { body: BODY, inner: 90, r: 0.12 }, uv: F.uvBottom, n: far ? 6 : 19, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [z(11), 0.4, 0]] : [[z(12.6), 0.03, 0], [z(11), 0.5, 0], [z(9.4), 0.85, 0], [z(8), 1.0, 0.3], [z(7), 1.02, 0.8], [LIP + 0.08, 1.0, 1], [LIP + 0.015, 0.985, 1], [LIP, 0.955, 1], [LIP + 0.04, 0.92, 1], [LIP + 0.2, 0.9, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.9, 0.95], [z(7.3), 0.86, 0.5], [z(7.9), 0.78, 0.2], [z(8.4), 0.7, 0], [z(8.5), 0.03, 0]],
    });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    if (far) continue;
    { const wall = shelf({ body: BODY, nose: NOSE_Z, tail: TAIL_Z }, { sign: s, mouth: MOUTH, lip: LIP, uv: F.uvBottom, plain }); skin.push(...wall.skin); dark.push(...wall.dark); }
    lights.push(F.bodyStrip(BODY, s, z(3.1), z(3.8), 0.9, 0.94), F.finStrip(fa, 1.6, 1.665));
    if (!plain) {
      for (const [z0, z1] of [[z(13.75), z(15.1)]]) skin.push(...door({ sign: s, x0: 0.14, x1: 0.84, z0, z1, body: BODY, uv: F.uvBottom, proud: 0.01 }));
      const sc = scoop({ x: s * 0.44, z: z(9.7), long: 0.55, wide: 0.08, high: 0.06, skinY: BODY.topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      dark.push(...vents({ x0: s * (ENGINE.x - 0.22), x1: s * (ENGINE.x + 0.22), z: z(13.3), n: 5, gap: 0.12, rake: -0.38, skinY: BODY.topY }));
    }
  }
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.95, edge: 0.03, uvTop: F.uvTop, uvBottom: F.uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: BODY.topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
    dark.push(F.barrel(GUN.x, LINES.yc(GUN.z) + 0.05, GUN.z - 0.1, GUN.z + 0.7, 0.032), aerial('puck', z(10.05), BODY.topY));
    if (!plain) dark.push(hatches([[0.4, 0.76, z(8.0), z(9.0)], [0.34, 0.8, z(12.3), z(13.1)], [0.7, 1.3, z(4.6), z(5.6)]]), hatches([[0.3, 0.8, z(3.4), z(4.4)]], -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const LE = LEz, TE = TEz, mir = p => [-p[0], p[1], p[2]], tip = [TIP_X - 0.04, LIE(TIP_X), TEz(TIP_X) - 0.2], lamp = [TIP_X - 0.18, LIE(TIP_X - 0.18), LEz(TIP_X - 0.18) + 0.05], spark = [FOOT[0] + Math.sin(CANT) * (FIN_H - 0.04), FOOT[1] + Math.cos(CANT) * (FIN_H - 0.04), z(15.9)], rim = q => [LINES.w(z(q)), LINES.yc(z(q)), z(q)];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66, wingtipR: tip, wingtipL: mir(tip),
    lights: { right: lamp, left: mir(lamp), tail: [0, spark[1] - 0.03, spark[2]], beacon: [0, BODY.topY(z(12.7), 0) + 0.05, z(12.7)] },
    mist: [{ wing: [[0.95, LE(0.95)], [2, LE(2)], [4.7, LE(4.7)], [4.7, TE(4.7)], [0.95, TE(0.95)]], y: 0.16, rise: -0.05 }, { wing: [[0.6, z(2.0)], [1.42, z(3.7)], [1.98, z(5.6)], [1.4, z(7.4)], [0.6, z(8.2)]], y: 0.3, rise: -0.2 }],
    gun: [GUN.x, LINES.yc(GUN.z) + 0.05, GUN.z - 0.2], rails: [...inBay([0.24, -0.06, z(7.55)]), ...inBay([0.22, -0.1, z(11.35)])],
    trait: [spark, mir(spark), rim(5.6), mir(rim(5.6)), rim(4.2), mir(rim(4.2)), rim(2.8), mir(rim(2.8)), [0, LINES.yc(NOSE_Z), NOSE_Z]],      // (the two electrodes: the tips of the fins; then three pairs along the hood's edge from the widest place forward, right first; the nose)
  };
  const ws = [0.8, 1.1, 1.6, 2.4, 3.4, 4.3, TIP_X], WING = [[1.1, LE(1.1)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [2.8, TE(2.8)], [1.1, TE(1.1)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)])], STAB: null,
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.1, -0.1], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, -0.1]], finMark: { x: z(14.7), y: 0.78, sx: z(14.2), sy: 0.3, rx: z(15.15), ry: 1.27 },
    finStands: [...FOOT, CANT], soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z]), mark: { x: 2.75, z: z(12.8), tx: 2.75, tz: z(12.9) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.25, 0.045, 10), finish: 'smooth', radome: false, strokes: scales,
    zones: [
      { kind: 'fill', on: 'both', pts: [...HOOD.map(([x, q]) => [x + 0.04, q]), ...HOOD.slice().reverse().map(([x, q]) => [x * 0.55, q + 0.05])] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.12, z(14.95)], [-0.8, z(14.75)], [-0.4, z(14.95)], [0, z(14.75)], [0.4, z(14.95)], [0.8, z(14.75)], [1.12, z(14.95)], [1.12, z(15.9)], [-1.12, z(15.9)]], from: [0, z(15.9)] },
      { kind: 'steel', on: 'fin', pts: [[FIN.le1 - 0.3, FIN_H - 0.24], [FIN.le1 - 0.05, FIN_H], [FIN.te1, FIN_H], [FIN.te1 - 0.1, FIN_H - 0.24]] },
    ],
    vents: [[0.54, z(14.0), 'top', 0.26], [-0.54, z(14.0), 'top', 0.26], [0.5, z(14.8), 'bottom', 0.2], [-0.5, z(14.8), 'bottom', 0.2]],
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [[2.8, LE(2.8)], [2.8, TE(2.8)]], mirror: true }, { pts: [[-0.98, z(9.15)], [0.98, z(9.15)]] }, { pts: [[-1.05, z(12.15)], [1.05, z(12.15)]] }, { pts: [[1.5, z(11.0)], [2.3, z(11.9)], [2.3, z(13.4)], [1.5, z(13.6)]], closed: true, mirror: true },
    ],
  };
  return out;
}
const HOOD = [1.3, 1.9, 2.6, 3.3, 4.0, 4.7, 5.4, 6.1, 6.8, 7.4].map(q => [LINES.w(z(q)), z(q)]);
// The hood's emitters: scales in rows that follow its edge, each a dark tile with a copper rim behind, the largest where it is broadest; from them copper threads run back to the fins
function scales(g, isTop, R) {
  const N = 6; g.lineCap = 'round'; g.fillStyle = 'rgba(26,24,26,0.46)'; g.fillRect(-1.3, z(14.7), 2.6, 1.4);      // (the titanium round its pipes has seen more fire than most)
  for (const s of [1, -1]) {
    for (let row = 0; row < 26; row++) for (let i = 0; i < N; i++) {
      const q = 1.7 + row * 0.215, k = 0.965 - (i + (row % 2) / 2) * 0.072, w = LINES.w(z(q)); if (q > 7.2 || w * k < 0.62 || (isTop && Math.abs(w * k) < 0.7)) continue;
      const x = s * w * k, r = 0.05 + 0.036 * w, zz = z(q), v = 26 + 18 * R(), a = 0.9 - 0.09 * i;
      g.fillStyle = `rgba(${v | 0},${v | 0},${v + 5 | 0},${(0.75 * a).toFixed(2)})`; g.beginPath(); g.ellipse(x, zz, r * 0.62, r, 0, 0, 7); g.fill();
      g.strokeStyle = `rgba(${150 + 30 * R() | 0},${98 + 18 * R() | 0},58,${(0.62 * a).toFixed(2)})`; g.lineWidth = 0.014; g.beginPath(); g.ellipse(x, zz, r * 0.62, r, 0, 0.35, Math.PI - 0.35); g.stroke();
    }
    // (the hood's rim is a copper rail, worn bright: from behind it is what one sees of the hood)
    { const E = [2.2, 2.6, 3.3, 4.0, 4.7, 5.4, 6.1, 6.6, 7.0].map(q => [s * (LINES.w(z(q)) - 0.045), z(q)]); g.beginPath(); E.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.strokeStyle = 'rgba(126,88,62,0.85)'; g.lineWidth = 0.1; g.stroke(); chips(g, R, E, { n: 46, deep: 0.05, tint: '52,38,30', bare: '190,148,114' }); }
    g.strokeStyle = 'rgba(158,104,62,0.55)'; g.lineWidth = 0.016;
    for (const d of [0, 0.05, 0.1]) { g.beginPath(); g.moveTo(s * (LINES.w(z(6.9)) * 0.7 - d), z(6.9)); g.bezierCurveTo(s * (0.8 - d), z(8.2), s * (0.72 - d), z(9.5), s * (0.86 - d), z(12.6)); g.stroke(); }
    for (const [x, q] of [[2.0, 11.6], [3.2, 12.9]]) { g.beginPath(); g.moveTo(s * 0.95, z(q - 0.9)); g.lineTo(s * x, z(q)); g.lineTo(s * (x + 1.0), z(q + 0.95)); g.stroke(); }
  }
}
export const build = K.whole(steps);
