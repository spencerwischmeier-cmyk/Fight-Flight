// The HR-61 Haar: an ambusher, a bow drawn round its own arrow: the wing is a new moon that bends FORWARD, and its two horns stand level with the seat (round 42). For eight seconds nobody can see it.
// An invented design (docs/AIRCRAFT.md is the contract). Wing and body are one skin from horn to horn (leaf.js), smooth as something the water has worn: no fin, no corner, no straight line but the hinges.
// The air goes in over the hollow of the front edge, either side of the neck, and the fire comes out on top, a metre ahead of the rear edge's long round.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { diamond } from './sv21-parts.js';
import { across, lidOver, line, ramp, relit, vee } from './leaf.js';
import { hatches } from './trim.js';
import { tipped, tipSpans } from './tips.js';

const { DEG, lerp } = K;
const Z0 = 8.7, z = v => v - Z0, NOSE_Z = z(0), flip = l => l.map(([a, b]) => [b, z(a)]);
// ---- the plan: the neck, then the hollow, then the horn: [z from the nose, metres out]
const NECK = [[0, 0.015], [0.1, 0.045], [0.4, 0.13], [1.2, 0.31], [2.4, 0.51], [4, 0.7], [5.5, 0.84], [6.5, 0.96]], FRONT = [...flip(NECK), [1.12, z(7.15)], [1.4, z(7.75)], [1.8, z(8.15)], [2.35, z(8.35)], [3, z(8.22)], [3.7, z(7.8)], [4.4, z(7.1)], [5.1, z(6.12)], [5.7, z(5.02)], [6.2, z(3.85)], [6.5, z(2.95)]];
const REAR = [[0, z(14.1)], [0.3, z(14.09)], [1, z(13.94)], [2, z(13.38)], [3, z(12.42)], [4, z(11.02)], [5, z(9.12)], [5.7, z(7.25)], [6.2, z(5.3)], [6.5, z(3.75)]];
const JOINT = 2.6, TIP_X = 6.5, EDGE = NECK.map(([a, b]) => [z(a), b]).concat([[z(8.4), JOINT + 0.01]]), EW = line(EDGE, 0.5), path = l => l.map(([a, b]) => [z(a), b]);
const over = line(path([[0, 0], [0.5, 0.05], [1.6, 0.13], [2.8, 0.22], [4.2, 0.34], [6, 0.45], [8.5, 0.4], [11, 0.24], [14.1, 0.06]]), 0.6), under = line(path([[0, 0], [0.5, 0.05], [1.6, 0.16], [3.2, 0.31], [4.8, 0.42], [7.5, 0.46], [11, 0.44], [13, 0.36], [14.1, 0.3]]), 0.6), girth = line(path([[0, 0.02], [2, 0.5], [4, 0.85], [7, 1.3], [10, 1.75], [14.1, 1.8]]), 0.5);
const round = (x, w, p) => { const u = Math.min(1, x / w); return (1 - u * u) ** p; }, soft = q => ramp(z(1.2), z(6.5), q);
const MOON = vee({
  edge: EDGE, front: FRONT, rear: REAR, joint: JOINT, soft: 0.5, fade: [0.16, 0.06],
  thick: [[0, 0.3], [0.9, 0.36], [1.8, 0.44], [2.6, 0.4], [3.7, 0.3], [5, 0.18], [6.5, 0.05]], lie: [[0, 0], [1.4, 0.04], [2.6, 0.11], [4, 0.19], [5.2, 0.19], [6.5, 0.06]], droop: [[z(0), -0.17], [z(1.6), -0.1], [z(3.6), -0.02], [z(5), 0]],
  top: (q, x) => over(q) * round(x, Math.min(EW(q), girth(q) + 0.2), lerp(1, 2.1, soft(q))), bottom: (q, x) => under(q) * round(x, Math.min(EW(q), girth(q) + 0.3), lerp(1, 1.3, soft(q))),
});
const BODY = MOON.body, wingAt = s => tipped(x => MOON.at(s * x), TIP_X, { run: 0.34, lead: 0.12, trail: 0.42 });
const CAN = K.hood({ topY: BODY.topY, z0: z(2.35), z1: z(9.8), crown: [z(5.05), 0.94], wide: [z(4.8), 0.48], end: [z(7.0), 0.765, 0.28], lean: 35, bend: 0.85, blunt: 0.6, tail: 0.24 });
const BOW_Z = z(3.9), EYE_Z = z(4.3), HEAD = [0, 0.69, z(4.65)];
const ENGINE = { x: 1.52, half: 0.92 }, lipF = x => MOON.le(x) + 0.42, lipB = x => MOON.te(x) - 1.25, LID = lidOver(MOON, { x: ENGINE.x, half: ENGINE.half, lipF, lipB, rise: line([[0, 0.27], [0.15, 0.33], [0.45, 0.35], [0.75, 0.28], [1, 0.22]]), metal: 0.06, uvUp: F.up });

// ---- what moves: hinge lines along the rear edge; two elevons a side, and near each horn a clam that opens for yaw and as the air brake
const hinge = (a, b, da, db) => { const za = MOON.te(a) - da, zb = MOON.te(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const INNER = hinge(2.76, 3.78, 0.72, 0.72), OUTER = hinge(3.94, 4.86, 0.72, 0.7), CLAM = hinge(5.0, 5.66, 0.66, 0.6), OPEN = 31 * DEG;
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.04 : -0.74, x1: s > 0 ? 0.74 : -0.04, z0: z(5.9), z1: z(10.25), deep: 0.6, saw: 0.1 })), GUN = { x: 0.62, z: z(3.7) };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, xs = far ? [0, 0.08, 0.35, 0.8, 1.2, 1.8, JOINT] : plain ? [0, 0.04, 0.12, 0.28, 0.5, 0.75, 1.0, 1.35, 1.85, JOINT] : [0, 0.02, 0.05, 0.1, 0.17, 0.26, 0.36, 0.47, 0.59, 0.71, 0.82, 0.93, 1.04, 1.16, 1.32, 1.52, 1.78, 2.08, 2.38, JOINT], k = far ? 8 : plain ? 14 : 30;
  const skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  for (const side of [1, -1]) { skin.push(...across(MOON, { xs, K: k, uvTop: F.uvTop, uvBottom: F.uvBottom, sides: [side] })); yield; }
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [JOINT, 3.6, 4.8, 5.8, TIP_X] }).fixed);
    else for (const [name, spans, cut, drive] of [
      ['flaperon', [JOINT - 0.002, 2.76, 3.78, 3.86], INNER, { pitch: -19 * DEG, roll: -s * 9 * DEG, flap: 8 * DEG, max: 28 * DEG }],
      ['elevon', [plain ? 3.82 : 3.86, 3.94, 4.86, 4.93], OUTER, { pitch: -15 * DEG, roll: -s * 22 * DEG, max: 33 * DEG }],
      ['split', [plain ? 4.89 : 4.93, 5.0, 5.66, 5.8, 5.98, ...tipSpans(TIP_X, 0.34)], CLAM, null]]) {
      const w = F.wingPanel({ sign: s, at, k, spans, cut }), o = w.hinge.origin; skin.push(...w.fixed.map(g => relit(g, MOON))); dark.push(...w.dark);
      if (drive) { relit(w.moving, MOON, [o.x, o.y, o.z]); F.mover(out, name + side, w.moving, o, w.hinge.axis, drive); }
      else { w.moving.dispose(); for (const h of [1, -1]) F.mover(out, (h > 0 ? 'splitUp' : 'splitDown') + side, F.halfFoil({ at, a: cut.a, b: cut.b, frac: cut.frac, normal: [0, 1, 0], side: h, origin: o }), o, w.hinge.axis, { yaw: s > 0 ? [0, -h * OPEN] : [h * OPEN, 0], brake: -h * 34 * DEG, max: OPEN + 34 * DEG }); }
      yield;
    }
    const l = LID.make(s, plain, far); skin.push(...l.skin); noz.push(...l.metal); dark.push(...l.dark); bores.push(l.bore); discs.push(l.disc);
    yield;
    if (far) continue;
    lights.push(K.strip(row(s * 0.42, 0.105, 0.112), row(s * 0.6, 0.12, 0.128), [0, 1, 0]), K.strip(row(s * 5.3, 0.3, 0.325), row(s * 5.7, 0.3, 0.33), [0, 1, 0]));
    if (!plain) for (const [x, q] of [[0.12, z(0.85)], [0.22, z(1.3)]]) dark.push(diamond({ x: s * x, z: q, half: 0.02, sweep: 1.4, y: BODY.topY, uv: K.DARK_UV }));
  }
  if (!far) dark.push(diamond({ x: GUN.x, z: GUN.z, half: 0.034, sweep: 3.6, y: BODY.topY, uv: K.DARK_UV }));
  if (!far && !plain) dark.push(hatches([[2.55, 3.0, z(9.6), z(10.7)], [0.16, 0.48, z(10.6), z(11.7)]]), hatches([[1.0, 1.6, z(10.2), z(11.6)], [0.18, 0.5, z(3.0), z(3.9)]], -1));
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.016, slant: 0.32, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark.length ? dark : [K.inked([])]), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const LE = MOON.le, TE = MOON.te, mir = p => [-p[0], p[1], p[2]], flame = [ENGINE.x, BODY.topY(lipB(ENGINE.x), ENGINE.x) + 0.12, lipB(ENGINE.x) - 0.08], lamp = [6.05, MOON.at(6.05).le[1], LE(6.05) + 0.02], tip = [5.9, MOON.at(5.9).le[1], TE(5.9) - 0.1];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [flame, mir(flame)], flameWide: 0.98, flameFlat: 0.22, wingtipR: tip, wingtipL: mir(tip),
    lights: { right: lamp, left: mir(lamp), tail: [0, 0.02, MOON.tail + 0.01], beacon: [0, BODY.topY(z(10.9), 0) + 0.04, z(10.9)] },
    mist: [{ wing: [[1.1, LE(1.1)], [2.4, LE(2.4)], [4.4, LE(4.4)], [5.8, LE(5.8)], [5.8, TE(5.8)], [4.2, TE(4.2)], [2.4, TE(2.4)], [1.1, TE(1.1)]], y: 0.16, rise: 0.02 }],
    gun: [GUN.x, BODY.topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1], rails: [[0.53, z(7.8)], [-0.53, z(7.8)], [0.21, z(8.05)], [-0.21, z(8.05)]].map(([x, q]) => ({ at: [x, 0.03, q], bay: true, leave: [x, -1.3, q - 0.4] })),
  };
  const ws = [1.0, 1.4, 1.9, 2.5, 3.2, 3.9, 4.6, 5.3, 5.9, 6.3, TIP_X], WING = [[JOINT, LE(JOINT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [4.2, TE(4.2)], [JOINT, TE(JOINT)]], X = [-0.85, -0.4, 0, 0.4, 0.85].map(LID.out), deck = (a, b) => [...X.map(x => [x, lipB(x) + a]), ...X.slice().reverse().map(x => [x, Math.min(TE(x) - 0.04, lipB(x) + b)])];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z: MOON.tail, WING, wingFull: [...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)])], STAB: null, TAIL: null, bends: [[1.0, 0.03], [3.8, 0.18], [5.2, 0.19], [6.48, 0.06]], soot: [[0, 9.9]],
    mark: { x: 3.7, z: z(9.3), tx: 3.7, tz: z(9.4) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.2, 0.045, 10), finish: 'smooth', radome: false, strokes: fog,
    zones: [
      { kind: 'tiles', on: 'top', from: [ENGINE.x, lipB(ENGINE.x)], pts: deck(-0.35, 2) }, { kind: 'soot', on: 'top', from: [ENGINE.x, lipB(ENGINE.x) - 0.2], pts: deck(-0.2, 1.2) },
    ],
    more: [
      ...[INNER, OUTER, CLAM].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[0.04, z(5.9)], [0.74, z(5.9)], [0.74, z(10.25)], [0.04, z(10.25)]], closed: true, mirror: true }, { pts: [[3.86, LE(3.86) + 0.2], [3.86, TE(3.86)]], mirror: true },
    ],
  };
  return out;
}
const row = (x, c0, c1) => [c0, c1].map(c => { const a = Math.abs(x), q = lerp(MOON.le(a), MOON.te(a), c); return [x, BODY.topY(q, a), q]; });
// Fog on its own skin: broad soft veils, paler toward the horns, that no edge or seam holds up
function fog(g, isTop, R) {
  for (const s of [1, -1]) {
    for (let i = 0; i < 34; i++) { const x = 6.4 * Math.sqrt(R()), a = MOON.le(x), q = lerp(a, MOON.te(x), R()), r = 0.5 + 0.9 * R(), v = R() < 0.55 ? '206,216,222' : '84,98,110', gr = g.createRadialGradient(s * x, q, 0, s * x, q, r); gr.addColorStop(0, `rgba(${v},0.10)`); gr.addColorStop(1, `rgba(${v},0)`); g.fillStyle = gr; g.fillRect(s * x - r, q - r, 2 * r, 2 * r); }
    const gr = g.createRadialGradient(s * 6.5, z(3.4), 0.2, s * 6.5, z(3.4), 5.2); gr.addColorStop(0, 'rgba(214,222,226,0.55)'); gr.addColorStop(0.5, 'rgba(206,216,222,0.24)'); gr.addColorStop(1, 'rgba(206,216,222,0)'); g.fillStyle = gr; g.fillRect(s > 0 ? 1.2 : -7, z(-0.2), 5.8, 10);
  }
}
export const build = K.whole(steps);
