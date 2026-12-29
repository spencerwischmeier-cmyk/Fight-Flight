// The CG-66 Changeling: a turncoat with a hammer for a head (round 42): it talks to the enemy's own aircraft until they change sides.
// An invented design (docs/AIRCRAFT.md is the contract; the pieces come from src/airframe-kit.js and foes-kit.js). What says "this one and no other": a thin curved blade lies ACROSS the very nose, five metres
// from eye to eye: that is its aerial and its foreplane in one; behind it a long slender neck, gills, a small swept wing far back, and a tail like a shark's: one tall lobe above, a short one below.
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { chips, line, ramp, smax } from './leaf.js';
import { boatTail } from './boattail.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { boxRamp } from './boxmouth.js';
import { door } from './ashwing.js';
import { hatches } from './trim.js';
import { aerial, vents } from './vents.js';

const { DEG, lerp } = K;
const Z0 = 9.3, z = v => v - Z0, NOSE_Z = z(0.1), TAIL_Z = z(15.7), path = l => l.map(([a, b]) => [z(a), b]), ENGINE = { x: 0.55, y: 0.02 };
const LINES = {
  w: line(path([[0.1, 0.05], [0.4, 0.2], [1.1, 0.3], [2.1, 0.37], [3.3, 0.49], [4.8, 0.66], [6.6, 0.81], [8.4, 1.0], [10.2, 1.2], [12.2, 1.3], [13.9, 1.21], [15.7, 1.065]]), 0.5),
  yt: line(path([[0.1, -0.05], [0.4, 0.02], [1.1, 0.07], [2.1, 0.16], [3.3, 0.3], [4.8, 0.45], [7, 0.57], [10, 0.6], [13, 0.56], [15.7, 0.5]]), 0.6),
  yb: line(path([[0.1, -0.15], [0.4, -0.21], [1.1, -0.27], [2.1, -0.35], [3.3, -0.47], [5, -0.6], [8, -0.7], [11, -0.72], [13.6, -0.62], [15.7, -0.46]]), 0.6),
  yc: line(path([[0.1, -0.1], [3, -0.09], [6, -0.04], [10, 0], [15.7, 0.02]]), 0.5),
  p: line(path([[0.1, 0.5], [6, 0.54], [10, 0.62], [15.7, 0.68]]), 0.6), r: line(path([[9, 0.2], [11.5, 0.42], [13.8, 0.52], [15.7, 0.515]]), 0.5),
};
const fus = q => ({ w: LINES.w(q), yc: LINES.yc(q) });
const half = (q, x, up) => { const c = LINES.yc(q), u = Math.min(1, Math.abs(x) / LINES.w(q)), y = c + ((up > 0 ? LINES.yt(q) : LINES.yb(q)) - c) * Math.max(0, 1 - u * u) ** LINES.p(q), r = LINES.r(q), v = Math.abs(Math.abs(x) - ENGINE.x) / r, b = ENGINE.y + up * (v < 1 ? r * Math.sqrt(1 - v * v) : -4 * r * (v - 1)); return q < z(9.4) ? y : y + (up * smax(up * y, up * b, 0.26 * ramp(z(9.4), z(12.4), q) + 0.01) - y) * (1 - ramp(0.9, 1, u)); };
const BODY = { fus, sec: fus, topY: (q, x) => half(q, x, 1), bottomY: (q, x) => half(q, x, -1), noseZ: NOSE_Z, tailZ: TAIL_Z };
const CAN = K.hood({ topY: BODY.topY, z0: z(2.75), z1: z(10.2), crown: [z(5.4), 1.0], wide: [z(5.2), 0.46], end: [z(7.2), 0.83, 0.29], lean: 31, bend: 0.85, blunt: 0.62, tail: 0.25 });
const BOW_Z = z(4.25), EYE_Z = z(4.65), HEAD = [0, 0.75, z(5.0)];
// ---- the hammer: thin, curved forward in the middle; what lies outside `NECK` turns
const HAM_X = 2.42, NECK = 0.62, HAM_Y = -0.1, HLE = line([[0, z(-0.02)], [0.5, z(0.02)], [1.2, z(0.17)], [1.9, z(0.46)], [2.42, z(0.82)]], 0.1), HTE = line([[0, z(2.0)], [0.28, z(1.84)], [0.42, z(1.6)], [0.58, z(1.4)], [0.85, z(1.25)], [1.3, z(1.19)], [1.85, z(1.27)], [2.42, z(1.47)]], 0.05), HTH = line([[0, 0.3], [0.3, 0.24], [0.7, 0.155], [1.4, 0.11], [2.42, 0.08]]);
const hamAt = s => x => ({ le: [s * x, HAM_Y, HLE(x)], te: [s * x, HAM_Y, HTE(x)], t: HTH(x), s: x }), EYES = path([[0.6, 0.1], [0.72, 0.115], [1.0, 0.122], [1.35, 0.1], [1.7, 0.05], [1.95, 0.006]]);
// ---- the wing
const TIP_X = 4.7, LEz = line([[0.7, z(9.1)], [1.0, z(9.85)], [1.5, z(10.75)], [2.3, z(11.95)], [3.3, z(13.3)], [4.2, z(14.4)], [4.7, z(15.0)]], 0.2), TEz = line([[0.7, z(14.4)], [0.96, z(15.0)], [1.2, z(15.35)], [2, z(15.4)], [3.4, z(15.52)], [4.7, z(15.85)]], 0.2), THICK = line([[0.7, 0.28], [1.8, 0.2], [3.3, 0.11], [4.7, 0.045]]), LIE = line([[0.7, 0.0], [2, -0.03], [3.5, -0.1], [4.7, -0.2]], 0.4);
const EYE_BALL = path([[0.42, 0.006], [0.435, 0.045], [0.47, 0.074], [0.53, 0.094], [0.61, 0.104]]);          // (the glass at the hammer's ends)
const wingAt = s => tipped(x => ({ le: [s * x, LIE(x), LEz(x)], te: [s * x, LIE(x), TEz(x)], t: THICK(x), s: x }), TIP_X, { run: 0.24, lead: 0.36, trail: 0.06 });
// ---- the tail: a shark's
const FIN_H = 2.3, FIN = { le0: z(12.4), te0: z(16.05), le1: z(16.55), te1: z(17.35) }, FOOT = [0, 0.42];
const finAt = tipped(F.finSections(1, FOOT, 0, [[-0.2, FIN.le0 - 0.6, FIN.te0 - 0.05, 0.036], [0, FIN.le0, FIN.te0, 0.038], [0.8, z(14.35), z(15.95), 0.05], [FIN_H, FIN.le1, FIN.te1, 0.045]]), FIN_H, { run: 0.4, lead: 0.62, trail: 0.02 });
const LOW_H = 0.4, lowAt = tipped(F.finSections(1, [0, -0.42], Math.PI, [[-0.1, z(13.5), z(15.75), 0.05], [LOW_H, z(15.1), z(16.3), 0.045]]), LOW_H, { run: 0.18, lead: 0.3, trail: 0.02 });
const PIPE = { y: ENGINE.y, start: TAIL_Z - 0.3, exit: z(16.85), r0: 0.48, r1: 0.38, petals: 14 };
const MOUTH = { centre: [1.03, -0.05], half: [0.2, 0.43], square: 0.5, lean: 0.02, rakeFrom: [0.86, 0.38], rake: [0.35, 0.72] }, LIP = z(6.6);

const cutLine = (a, b, da, db) => { const za = TEz(a) - da, zb = TEz(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const FLAP = cutLine(1.5, 2.7, 0.8, 0.7), AILERON = cutLine(2.86, 4.22, 0.68, 0.44), RUDDER = { a: 0.45, b: 1.62, frac: st => 1 - lerp(0.8, 0.5, st.s / FIN_H) / K.chordOf(st) }, BRAKE = { x: 0.27, z0: z(10.8), z1: z(12.3) };
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.03 : -0.66, x1: s > 0 ? 0.66 : -0.03, z0: z(8.6), z1: z(13.0), deep: 0.6 })), GUN = { x: 0.5, z: z(4.6) };
// a piece that wraps round the flank wears the bone of the back above its body's edge and the moss of the belly below it: the corners along the join are there twice, one for each side of the sheet
const twoTone = g => {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, made = new Map(), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]], up = q.reduce((t, k) => t + P.getY(k) - LINES.yc(P.getZ(k)), 0) > 0; for (const k of q) { const key = k * 2 + up; if (!made.has(key)) { made.set(key, pos.length / 3); pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), N.getY(k), N.getZ(k)); uv.push(...(up ? F.uvTop : F.uvBottom)(P.getX(k), P.getZ(k))); } idx.push(made.get(key)); } }
  const G = new g.constructor(); for (const [n, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) G.setAttribute(n, new P.constructor(new Float32Array(a), w)); G.setIndex(new P.constructor(new Uint32Array(idx), 1)); g.dispose(); return G;
};
// three gills on the neck: slits that lean back from the shoulder down, each a hand behind the last (the air for the cooling of what is in the hammer)
const gill = (s, q0, a0, a1, w) => K.surface(Array.from({ length: 7 }, (_, i) => { const a = lerp(a0, a1, i / 6) * DEG, k = Math.sin(Math.PI * Math.min(1, Math.max(0.04, i / 6))) ** 0.5; return [-1, 0, 1].map(e => { const q = z(q0) + 0.3 * i / 6 + e * w * k, x = LINES.w(q) * Math.cos(a), y = half(q, x, a >= 0 ? 1 : -1), n = K.bodyNormal(BODY, q, a, a >= 0); return [s * (x + n[0] * 0.006), y + n[1] * 0.006, q]; }); }), K.DARK_UV, [s, 0, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : plain ? 28 : 42, cols: far ? 9 : plain ? 21 : 29, bias: 1.0, capCols: far ? 9 : 61, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: 0.45 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), ham = hamAt(s), k = plain ? 10 : 15;
    // ---- the hammer: its middle grows out of the nose, its two ends turn, each with an eye on it
    if (far) skin.push(...F.wingPanel({ sign: s, at: ham, far, spans: [0, 0.6, 1.5, HAM_X] }).fixed);
    else {
      skin.push(...F.wingPanel({ sign: s, at: ham, k: 12, spans: plain ? [0, 0.35, NECK] : [0, 0.2, 0.34, 0.46, NECK] }).fixed, ...K.fillet({ body: BODY, at: ham, normal: [0, 1, 0], from: 0, r: 0.12, out: 0.16, to: NECK - 0.02, K: 12, M: 3, uvUp: F.up, uvDown: F.down }));
      const hang = [s * NECK, HAM_Y, z(0.72)], pod = K.pod({ x: s * HAM_X, y: HAM_Y, rx: 1, ry: 1, n: plain ? 8 : 12, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: EYES }), ball = K.pod({ x: s * HAM_X, y: HAM_Y, rx: 1, ry: 1, n: plain ? 8 : 12, uvTop: K.DARK_UV, uvBottom: K.DARK_UV, stations: EYE_BALL }); for (const g of [pod, ball]) g.translate(-hang[0], -hang[1], -hang[2]);
      F.mover(out, 'foreplane' + side, K.merge([F.allMoving({ at: ham, spans: plain ? [NECK + 0.012, 1.2, 1.9, HAM_X] : [NECK + 0.012, 0.85, 1.15, 1.5, 1.85, 2.15, HAM_X], pivot: hang }), pod, ball]), hang, [1, 0, 0], { pitch: 10 * DEG, brake: -20 * DEG, max: 24 * DEG });
    }
    yield;
    // ---- the wing
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [0.8, 1.8, 3.2, TIP_X] }).fixed);
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const w = F.wingPanel({ sign: s, at, k, spans, cut, wicks }); skin.push(...w.fixed); dark.push(...w.dark); F.mover(out, name + side, w.moving, w.hinge.origin, w.hinge.axis, drive); };
      piece('flaperon', plain ? [0.8, 1.5, 2.7, 2.78] : [0.8, 1.1, 1.5, 2.7, 2.78], FLAP, { pitch: -17 * DEG, roll: -s * 6 * DEG, flap: 17 * DEG, max: 32 * DEG });
      piece('aileron', [2.78, 2.86, 4.22, ...tipSpans(TIP_X, 0.24)], AILERON, { roll: -s * 21 * DEG, pitch: -7 * DEG, flap: 6 * DEG, max: 30 * DEG }, 2);
      yield;
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.8, r: 0.3, out: 0.4, fine: 0.6, K: 14, to: FLAP.a - 0.04, uvUp: F.up, uvDown: F.down }));
    }
    yield;
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: TAIL_Z - 1.4, tail: TAIL_Z, skin: far ? null : K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 18, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'feathers', count: 15 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    const it = K.intake({
      ...MOUTH, sign: s, join: far ? null : { body: BODY, inner: 180, r: 0.12 }, uv: F.uvBottom, n: far ? 6 : 19, probe: far ? 0 : 5,
      outer: far ? [[LIP, 1.0, 1], [z(10), 0.4, 0]] : [[z(11.4), 0.03, 0], [z(10.2), 0.5, 0], [z(9), 0.85, 0], [z(8), 1.0, 0.3], [z(7.1), 1.02, 0.8], [LIP + 0.08, 1.0, 1], [LIP + 0.015, 0.985, 1], [LIP, 0.955, 1], [LIP + 0.04, 0.92, 1], [LIP + 0.2, 0.9, 0.95]],
      duct: far ? [[LIP + 0.02, 0.93, 1], [LIP + 0.1, 0.03, 1]] : [[LIP + 0.2, 0.9, 0.95], [z(7.4), 0.86, 0.5], [z(8), 0.78, 0.2], [z(8.5), 0.7, 0], [z(8.6), 0.03, 0]],
    });
    skin.push(far ? it.skin : twoTone(it.skin)); dark.push(it.inside);
    yield;
    if (far) continue;
    { const wall = boxRamp({ body: BODY, sign: s, box: MOUTH, lip: LIP, uv: F.uvBottom }); skin.push(...wall.skin.map(twoTone)); dark.push(...wall.dark); }
    lights.push(F.bodyStrip(BODY, s, z(2.6), z(3.2), 0.78, 0.9), F.finStrip(finAt, 1.7, 1.77, s));
    if (!plain) {
      for (const [q, a, b] of [[5.35, 42, -34], [5.62, 46, -38], [5.89, 48, -40]]) dark.push(gill(s, q, a, b, 0.03));
      for (const [z0, z1] of [[z(13.3), z(15.3)]]) skin.push(...door({ sign: s, x0: 0.18, x1: 0.86, z0, z1, body: BODY, uv: F.uvBottom, proud: 0.01 }));
      dark.push(...vents({ x0: s * (ENGINE.x - 0.02), x1: s * (ENGINE.x + 0.36), z: z(13.6), n: 3, gap: 0.15, rake: 0.6, skinY: BODY.topY }));
    }
  }
  // ---- the tail
  const f = F.fin({ sign: 1, at: finAt, far, single: true, k: plain ? 8 : 14, spans: far ? [0, 0.8, FIN_H] : [-0.1, 0.45, 0.8, 1.62, ...tipSpans(FIN_H, 0.4)], cut: RUDDER, wicks: 1 }); skin.push(...f.fixed);
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 24 * DEG, max: 28 * DEG }); }
  skin.push(...K.flyingSurface({ at: lowAt, far, K: far ? 2 : plain ? 8 : 12, normal: lowAt.normal, spans: far ? [0, LOW_H] : [-0.1, 0.22, ...tipSpans(LOW_H, 0.18)], uvUp: F.down, uvDown: F.down }).fixed);
  if (!far) skin.push(...K.fillet({ body: BODY, at: finAt, normal: finAt.normal, from: -0.1, r: 0.2, out: 0.24, to: RUDDER.a - 0.03, K: 12, M: 4, uvUp: F.up, uvDown: F.up }));
  yield;
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.9, edge: 0.03, uvTop: F.uvTop, uvBottom: F.uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: BODY.topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
    dark.push(F.barrel(GUN.x, LINES.yc(GUN.z) + 0.05, GUN.z - 0.1, GUN.z + 0.7, 0.032), aerial('shark', z(9.6), BODY.topY));
    if (!plain) dark.push(hatches([[0.4, 0.76, z(8.2), z(9.2)], [0.34, 0.8, z(12.4), z(13.2)], [0.16, 0.34, z(3.0), z(3.8)]]), hatches([[0.12, 0.36, z(3.2), z(4.2)], [0.78, 1.02, z(11.6), z(12.8)]], -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;
  const LE = LEz, TE = TEz, mir = p => [-p[0], p[1], p[2]], tip = [TIP_X - 0.04, LIE(TIP_X), TEz(TIP_X) - 0.25], lamp = [TIP_X - 0.2, LIE(TIP_X - 0.2), LEz(TIP_X - 0.2) + 0.05], eye = [HAM_X, HAM_Y, z(0.4)];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66, wingtipR: tip, wingtipL: mir(tip),
    lights: { right: lamp, left: mir(lamp), tail: [0, 0.04, TAIL_Z + 0.91], beacon: [0, BODY.topY(z(12.7), 0) + 0.05, z(12.6)] },
    mist: [{ wing: [[0.95, LE(0.95)], [2, LE(2)], [4.4, LE(4.4)], [4.4, TE(4.4)], [0.95, TE(0.95)]], y: 0.14, rise: -0.05 }],
    gun: [GUN.x, LINES.yc(GUN.z) + 0.05, GUN.z - 0.2], rails: [[0.49, z(10.4)], [-0.49, z(10.4)], [0.2, z(10.8)], [-0.2, z(10.8)]].map(([x, q]) => ({ at: [x, -0.08, q], bay: true, leave: [x, -1.55, q - 0.4] })),
    trait: [eye, mir(eye), ...[1.8, 1.2, 0.6].flatMap(x => { const p = [x, HAM_Y, HLE(x)]; return [p, mir(p)]; }), [0, HAM_Y, HLE(0)]],      // (the two eyes at the hammer's ends, then its edge inward in pairs, right first, the middle last)
  };
  const ws = [0.8, 1.1, 1.6, 2.4, 3.4, 4.2, TIP_X], WING = [[1.15, LE(1.15)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [2.8, TE(2.8)], [1.15, TE(1.15)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [...ws.map(x => [x, LE(x)]), ...ws.slice().reverse().map(x => [x, TE(x)])],
    STAB: [[0.3, HLE(0.3)], [HAM_X, HLE(HAM_X)], [HAM_X, HTE(HAM_X)], [0.3, HTE(0.6)]], stabHinge: [[NECK, z(0.72)], [HAM_X - 0.1, z(0.95)]],
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.3, -0.15], [z(14.35), 0.8], [FIN.le1, FIN_H], [FIN.te1, FIN_H], [z(15.95), 0.8], [FIN.te0, -0.15]], finMark: { x: z(15.65), y: 1.2, sx: z(14.9), sy: 0.45, rx: z(16.4), ry: 1.72 },
    soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z]), mark: { x: 2.65, z: z(14.0), tx: 2.65, tz: z(14.1) }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.25, 0.045, 10), finish: 'smooth', radome: false, strokes: brow,
    zones: [
      { kind: 'steel', on: 'both', pts: [...HAM.map(x => [x, HLE(x) - 0.05]), ...HAM.slice().reverse().map(x => [x, HLE(x) + 0.2])] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.12, z(15.2)], [-0.8, z(15.0)], [-0.4, z(15.2)], [0, z(15.0)], [0.4, z(15.2)], [0.8, z(15.0)], [1.12, z(15.2)], [1.12, z(16.2)], [-1.12, z(16.2)]], from: [0, z(16.2)] },
      { kind: 'fill', on: 'both', pts: [...ws.map(x => [x, LE(x) - 0.05]), ...ws.slice().reverse().map(x => [x, LE(x) + 0.14])] },
    ],
    vents: [[0.6, z(14.3), 'top', 0.26], [-0.6, z(14.3), 'top', 0.26], [0.5, z(15.0), 'bottom', 0.2], [-0.5, z(15.0), 'bottom', 0.2]],
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true }, { pts: [[NECK, HLE(NECK)], [NECK, HTE(NECK)]], mirror: true },
      { pts: [[2.78, LE(2.78)], [2.78, TE(2.78)]], mirror: true }, { pts: [[-0.42, z(2.35)], [0.42, z(2.35)]] }, { pts: [[-0.8, z(6.5)], [0.8, z(6.5)]] }, { pts: [[-1.05, z(9.95)], [1.05, z(9.95)]] }, { pts: [[1.45, z(12.0)], [2.2, z(13.0)], [2.2, z(14.2)], [1.45, z(14.3)]], closed: true, mirror: true },
    ],
  };
  return out;
}
const HAM = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4];
// What tells the enemy's own machines what to do lies in the hammer: rows of fine slots across it, baked amber behind, as on nothing else that flies
function brow(g, isTop, R) {
  for (const s of [1, -1]) for (let x = 0.12; x < 2.3; x += 0.085) {
    const a = HLE(x) + 0.26, b = Math.min(HTE(x) - 0.12, a + 0.5); if (b - a < 0.1) continue;
    g.fillStyle = `rgba(${120 + 40 * R() | 0},${84 + 26 * R() | 0},44,0.5)`; g.fillRect(s * x - 0.026, a, 0.052, b - a); g.fillStyle = 'rgba(20,21,20,0.85)'; g.fillRect(s * x - 0.013, a + 0.03, 0.026, b - a - 0.06);
  }
  for (const s of [1, -1]) {
    // (what moves is of another make than what it hangs on, a shade grayer; and wear along every edge that meets the air)
    for (const h of [FLAP, AILERON]) { g.beginPath(); for (const [i, p] of [[h.a, h.za], [h.b, h.zb], [h.b, TEz(h.b) + 0.1], [h.a, TEz(h.a) + 0.1]].entries()) i ? g.lineTo(s * p[0], p[1]) : g.moveTo(s * p[0], p[1]); g.closePath(); g.fillStyle = isTop ? 'rgba(78,78,66,0.34)' : 'rgba(120,122,108,0.16)'; g.fill(); }
    chips(g, R, [1.2, 1.8, 2.6, 3.4, 4.3].map(x => [s * x, LEz(x) + 0.08]), { n: 40, deep: 0.1 }); chips(g, R, [0.2, 0.8, 1.4, 2, 2.35].map(x => [s * x, HLE(x) + 0.2]), { n: 26, deep: 0.08, size: 0.8 });
  }
}
export const build = K.whole(steps);
