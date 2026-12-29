// The SK-62 Spindrift: a jet that may touch the water. An invented design (round 42).
// Its body is a boat's: one sharp edge, the chine, from the bow to the tail, under it a deep vee with a single step, over it a slim back. The wing is a gull's: up from the
// shoulder to the knee, then down in one long bow to a slim float at each end. The engines lie high on the back, dry, and breathe through two mouths behind the glass; their
// pipes blow over a flat deck like a duck's tail, and between them stands one tall fin with a drooping tee on top, out of the spray. Behind the step lies a ski, flush:
// it is the keel's own line carried on. Low over the water it comes down on two legs (`trait`). docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { tipped, tipSpans } from './tips.js';
import { petalled } from './pipes.js';
import { aerial, scoop } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

// ---- the hull: a sharp edge (the chine) from the bow to the tail, under it a deep vee with one step, over it a slim back; from the seat on two trunks lie on its shoulders
const NOSE_Z = -9.0, TAIL_Z = 5.9, STEP = 1.6, END = 8.75, ENGINE_X = 0.5, ENGINE_Y = 0.52, LIP = -2.75, JOIN = [-1.75, -0.9], TRUNK_TO = -0.5;
const HULL = [
  // z     w     yt    yb     yc     a    b    under
  [-9.0, 0.02, -0.21, -0.25, -0.23, 2.0, 0.8, 1.4, 0.9],
  [-8.7, 0.13, -0.10, -0.37, -0.21, 2.0, 0.8, 1.35, 0.92],
  [-7.8, 0.34, 0.09, -0.56, -0.14, 2.0, 0.8, 1.25, 0.96],
  [-6.6, 0.57, 0.27, -0.72, -0.07, 2.0, 0.78, 1.15, 1.0],
  [-5.2, 0.79, 0.41, -0.84, -0.01, 2.1, 0.75, 1.08, 1.04],
  [-3.6, 0.95, 0.48, -0.91, 0.03, 2.2, 0.75, 1.04, 1.06],
  [-1.8, 1.05, 0.50, -0.95, 0.04, 2.3, 0.72, 1.02, 1.08],
  [0.0, 1.09, 0.48, -0.97, 0.03, 2.4, 0.7, 1.02, 1.08],
  [STEP - 0.03, 1.09, 0.46, -0.97, 0.03, 2.4, 0.7, 1.02, 1.08],
  [STEP + 0.03, 1.09, 0.46, -0.70, 0.03, 2.4, 0.7, 1.1, 1.0],
  [3.2, 1.07, 0.43, -0.64, 0.05, 2.4, 0.7, 1.15, 0.98],
  [4.8, 1.02, 0.38, -0.52, 0.08, 2.4, 0.7, 1.25, 0.95],
  [TAIL_Z, 0.975, 0.34, -0.42, 0.10, 2.4, 0.7, 1.35, 0.92],
];
const TRUNKS = { k: 0.3, kDown: 0.02, rows: [[-3.2, 0.66, 0.54, 0.38, 0.38, 0.3, 2.6, 2], [-1.6, 0.61, 0.54, 0.46, 0.45, 0.3, 2.3, 2], [0.8, 0.55, 0.54, 0.5, 0.5, 0.3, 2.1, 2], [3.4, 0.52, ENGINE_Y, 0.49, 0.48, 0.3, 2, 2], [TAIL_Z, ENGINE_X, ENGINE_Y, 0.465, 0.45, 0.3, 2, 2]] };
const SPINE = [[-6.6, 0.3, 0.0], [-4.6, 0.34, 0.14], [-3.0, 0.3, 0.26], [-1.0, 0.3, 0.3], [2.0, 0.3, 0.18], [TAIL_Z, 0.28, 0.0]];
const FORE = B.blended({ base: HULL, spine: SPINE }), AFT = B.blended({ base: HULL, spine: SPINE, tubes: [TRUNKS] });
export const BODY = B.joined(FORE, AFT, ...JOIN), { topY, bottomY } = BODY;
const RINGS = [-9, -8.93, -8.78, -8.5, -8.1, -7.5, -6.8, -6.1, -5.4, -4.7, -4.0, -3.4, -2.9, -2.6, -2.35, -2.15, -1.95, -1.75, -1.5, -1.0, -0.4, 0.3, 1.0, 1.4, STEP - 0.03, STEP + 0.03, 1.8, 2.4, 3.2, 4.0, 4.8, 5.4, TAIL_Z];
// the tail runs on under the pipes: a flat deck that their fire sweeps, closing to an edge like a duck's
const FAN = B.blended({ base: [[4.6, 1.02, 0.02, -0.525, 0.08, 4, 0.5, 1.25, 0.95], [TAIL_Z, 0.973, 0.06, -0.419, 0.10, 4, 0.5, 1.35, 0.92], [7.2, 0.8, 0.13, -0.22, 0.12, 4, 0.5, 1.6, 0.85], [8.2, 0.6, 0.155, -0.02, 0.135, 4, 0.5, 2, 0.8], [END, 0.45, 0.16, 0.10, 0.14, 4, 0.5, 2.4, 0.8]] });
const MOUTH = { x: 0.7, y: 0.755, w: 0.3, h: 0.245, square: 0.55, lean: 0 }, RAKE = [0.55, -0.4];

// ---- the wing: a gull's: up to the knee, then down in one long bow to a slim float at each end
const ROOT_X = 0.7, TIP_X = 6.85;
const LE = B.line1([[ROOT_X, -2.0], [1.1, -1.5], [2.0, -0.62], [3.2, 0.42], [4.6, 1.55], [5.8, 2.55], [TIP_X, 3.45]]), TE = B.line1([[ROOT_X, 3.35], [1.4, 3.1], [2.4, 2.96], [3.4, 3.05], [4.8, 3.5], [6.0, 4.05], [TIP_X, 4.55]]);
const wingY = B.line1([[ROOT_X, 0.36], [1.2, 0.5], [2.0, 0.78], [2.8, 0.96], [3.5, 0.98], [4.6, 0.74], [5.8, 0.36], [TIP_X, -0.03]]);
const wingAt = sign => x => { const st = { le: [sign * x, wingY(x), LE(x)], te: [sign * x, wingY(x), TE(x)], s: x }; st.t = Math.max(0.03, K.chordOf(st) * lerp(0.052, 0.042, clamp((x - 1.4) / 5, 0, 1))); return st; };
const SPANS = [ROOT_X, 0.95, 1.2, 1.5, 1.85, 2.2, 2.55, 2.9, 3.2, 3.55, 4.0, 4.5, 5.0, 5.5, 6.0, 6.45, TIP_X];
// ---- a float: a small boat with an edge of its own
const FLOAT = B.blended({ base: [[1.9, 0.01, 0.01, -0.01, 0, 2, 0.8, 1.4, 0.9], [2.2, 0.08, 0.06, -0.09, 0, 2, 0.9, 1.3, 0.95], [3.0, 0.155, 0.12, -0.21, 0, 2, 0.9, 1.15, 1], [4.0, 0.165, 0.13, -0.26, 0, 2, 0.9, 1.1, 1], [5.0, 0.13, 0.09, -0.16, 0, 2, 0.9, 1.3, 0.95], [5.9, 0.012, 0.012, -0.012, 0.0, 2, 0.8, 1.6, 0.9]] });
const FLOAT_Y = -0.12;
// ---- the fin and the drooping tee on it
const FIN = { y: 0.5, h: 2.75, le0: 3.7, te0: 8.0, le1: 7.05, te1: 8.75 };
const finAt = F.finSections(1, [0, FIN.y], 0, [[-0.3, FIN.le0 - 0.35, FIN.te0 - 0.1, 0.05], [0, FIN.le0, FIN.te0, 0.05], [0.9, 5.05, 8.25, 0.05], [FIN.h, FIN.le1, FIN.te1, 0.055]]);
const TEE_Y = FIN.y + FIN.h - 0.02, DROOP = 0.24, TW = 2.55;
const teeAt = sign => tipped(s => { const f = s / TW, y = TEE_Y - s * DROOP, st = { le: [sign * s, y, lerp(6.95, 8.2, f)], te: [sign * s, y, lerp(8.75, 9.15, f)], s }; st.t = K.chordOf(st) * 0.055; return st; }, TW, { run: 0.35, lead: 0.4, trail: 0.03, round: true });

const TEE_PIVOT = 8.1, SHEET_X = 2.7;          // (over the back, the tee would share the back's paint: it lies SHEET_X further out on the sheet, where nothing else is)
const RUDDER = { a: 0.4, b: 2.25, frac: st => 1 - lerp(0.95, 0.52, st.s / FIN.h) / K.chordOf(st) }, FLAP = { a: 1.5, b: 2.9, frac: st => 1 - 0.62 / K.chordOf(st) }, AILERON = { a: 3.55, b: 6.0, frac: st => 1 - lerp(0.62, 0.4, (st.s - 3.55) / 2.45) / K.chordOf(st) };

// ---- the seat: a long low glass that runs out between the mouths
const CAN = K.hood({ topY, z0: -7.45, z1: -0.8, crown: [-4.85, 0.985], wide: [-5.1, 0.455], end: [-3.1, 0.80, 0.33], lean: 28, bend: 0.95, blunt: 0.62, tail: 0.32 });
const BOW_Z = -5.95, HEAD = [0, 0.7, -5.1], EYE_Z = -5.45;
const BAY = { x0: -0.5, x1: 0.5, z0: -3.05, z1: 1.35, deep: 0.98, every: 0.8, pipes: 3, nz: 6 }, BRAKE = { x: 0.24, z0: 0.6, z1: 2.3 }, GUN = { x: -0.56, z: -5.9 };

// a small body with an edge, laid somewhere else: painted with the paint of that place
const skinAt = (body, zs, cols, dx, dy) => [1, -1].map(up => {
  const rows = zs.map(z => { const w = body.sec(z).w; return Array.from({ length: cols }, (_, c) => { const x = -w * Math.cos(Math.PI * c / (cols - 1)); return [x, (up > 0 ? body.topY : body.bottomY)(z, x), z]; }); });
  const g = K.surface(rows, (x, y, z) => (up > 0 ? uvTop : uvBottom)(x + dx, z), [0, up, 0]), N = g.attributes.normal;
  if (!K.GRADE.plain) zs.forEach((z, r) => { for (let c = 0; c < cols; c++) N.setXYZ(r * cols + c, ...K.bodyNormal(body, z, up * Math.PI * (1 - c / (cols - 1)), up > 0)); });
  g.translate(dx, dy, 0); return g;
});

// ---- the ski: a long plate with a vee of its own and a turned-up nose. Up, it lies behind the step and is the keel's line carried on; down, it hangs level on two legs
const METAL = () => [0.855, 0.975], SKI = { z0: STEP + 0.05, z1: 5.15, w: 0.3, y: -0.9 }, LEG = { zs: [2.25, 4.0], y: -0.58, longs: [0.82, 1.06], long: 0.82, down: 64 * DEG, level: 9.4 * DEG };
function ski() {
  const zs = [0, 0.04, 0.12, 0.25, 0.5, 0.75, 1], ks = [-1, -0.5, 0, 0.5, 1], top = [], low = [];
  for (const t of zs) {
    const z = lerp(SKI.z0, SKI.z1, t), w = SKI.w * Math.min(1, Math.sqrt(t / 0.2 + 0.02)) * (t > 0.8 ? 1 - 0.35 * (t - 0.8) / 0.2 : 1), keel = lerp(-0.955, -0.62, t ** 1.4) + 0.12 * Math.max(0, 1 - t / 0.16) ** 2;
    low.push(ks.map(k => [k * w, keel + 0.12 * Math.abs(k), z])); top.push(ks.map(k => { const y = keel + 0.12 * Math.abs(k); return [k * w * 0.96, clamp(bottomY(z, k * w) - 0.012, y + 0.03, y + 0.3), z]; }));          // (its back lies close under the hull's vee)
  }
  const col = (g, c) => g.map(r => r[c]);
  return K.merge([K.surface(low, METAL, [0, -1, 0]), K.surface(top, METAL, [0, 1, 0]), K.surface([col(top, 0), col(low, 0)], METAL, [-1, 0, 0]), K.surface([col(top, 4), col(low, 4)], METAL, [1, 0, 0]), K.surface([top[0], low[0]], METAL, [0, 0, -1]), K.surface([top[6], low[6]], METAL, [0, 0, 1])]);
}
const leg = (z, long) => { const at = (t, w, h) => { const zz = z + long * t; return [[-w, h], [w, h], [w, -h], [-w, -h], [-w, h]].map(([x, y]) => [x, LEG.y + y, zz]); }; return K.merge([K.surface([at(-0.03, 0.05, 0.045), at(0.12, 0.075, 0.06), at(0.8, 0.06, 0.045), at(1.02, 0.045, 0.04)], METAL, null, [0, LEG.y, z + 0.4])]); };
// the gun fires through a slit in the shoulder of the bow, flush with it
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.016], [0.14, 0.016]].map(([dz, w]) => [-w, 0, w].map(d => [GUN.x + d, topY(GUN.z + dz, GUN.x + d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, [-9, -8, -6.4, -4.4, -2.6, -0.4, STEP - 0.03, STEP + 0.03, 3.6, TAIL_Z], 9), ...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.4, cols: 9 }), ...B.skinOf(FAN, [5.3, 7.2, END], 7));
  else {
    const cuts = [0, 11, 22, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), 33)); yield; }
    skin.push(...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.4 }), ...B.skinOf(FAN, [5.3, TAIL_Z, 6.5, 7.2, 7.8, 8.3, END], 17));
  }
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    // ---- the wing in two lengths: the flap inside the knee, the aileron outside it
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [ROOT_X, 1.85, 3.2, 4.8, TIP_X] }).fixed);
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const p = F.wingPanel({ sign: s, at, spans, cut, k: 11, wicks }); skin.push(...p.fixed); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); };
      piece('flap', SPANS.filter(x => x <= 3.2), FLAP, { flap: 30 * DEG, max: 34 * DEG }); yield;
      piece('aileron', SPANS.filter(x => x >= 3.2), AILERON, { roll: -s * 21 * DEG, flap: 7 * DEG, max: 27 * DEG }, 2); yield;
      skin.push(...K.fillet({ body: BODY, at: K.meshed(at, SPANS), normal: [0, 1, 0], from: ROOT_X, r: 0.25, out: 0.4, to: FLAP.a - 0.03, fine: 0.5, K: 11, uvUp: F.up, uvDown: F.down }));
    }
    // ---- the float on its end
    skin.push(...skinAt(FLOAT, far ? [1.9, 3.1, 5.9] : [1.9, 1.97, 2.2, 2.6, 3.1, 3.7, 4.3, 4.9, 5.4, 5.75, 5.9], far ? 5 : plain ? 9 : 13, s * TIP_X, FLOAT_Y));
    yield;
    // ---- the mouth behind the glass, its trunk along the back, and the pipe
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvTop, n: far ? 8 : 36, rows: far ? 1 : 6, far });
    skin.push(it.skin); dark.push(it.inside);
    yield;
    const pipe = { x: s * ENGINE_X, y: ENGINE_Y, start: 5.6, exit: 6.75, r0: 0.43, r1: 0.335, petals: 12 }, kit = K.nozzle({ ...pipe, pipeEnd: 4.8, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 24, far }), nz = far ? kit : petalled(kit, { ...pipe, kind: 'broad', count: 10 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    // ---- the tee: each half turns whole
    const on = f => (x, y, z) => f(x + s * SHEET_X, z), tee = K.flyingSurface({ at: teeAt(s), far, K: far ? 2 : 10, normal: [s * 0.233, 0.972, 0], rootWall: true, wicks: 2, spans: far ? [0.04, TW] : [0.04, 0.8, 1.6, ...tipSpans(TW, 0.35)], uvUp: on(uvTop), uvDown: on(uvBottom) }), sw = K.swing(tee.fixed, [0, TEE_Y, TEE_PIVOT], [0.972, -s * 0.233, 0]);
    F.mover(out, 'stab' + side, sw.moving, sw.hinge.origin, sw.hinge.axis, { pitch: -13 * DEG, roll: -s * 3 * DEG, max: 17 * DEG });
    if (far) continue;
    lights.push(F.bodyStrip(BODY, s, -7.2, -6.5, 0.8, 0.9), F.finStrip(finAt, 0.32, 0.42, s));
    // the rail along the chine that throws the spray down and out
    const rz = [-7.4, -6.6, -5.4, -4.0, -2.4, -0.6, 0.8, STEP - 0.05], lip = (z, o, d) => { const w = BODY.sec(z).w, k = Math.min(1, (z + 7.4) / 1.2); return [s * (w + o * k), BODY.sec(z).yc + d * k, z]; };
    skin.push(K.surface([rz.map(z => lip(z, -0.03, 0.045)), rz.map(z => lip(z, 0.05, -0.035))], F.up, [s * 0.4, 1, 0]), K.surface([rz.map(z => lip(z, 0.05, -0.035)), rz.map(z => lip(z, -0.05, -0.05))], F.down, [0, -1, 0]));
    if (plain) continue;
    skin.push(...K.tracks({ sign: s, at, xs: [2.2], hinge: FLAP.frac, long: 0.8, rx: 0.045, ry: 0.06, uv: uvBottom }), ...K.tracks({ sign: s, at, xs: [4.7], hinge: AILERON.frac, long: 0.7, rx: 0.038, ry: 0.05, uv: uvBottom }));
    const sc = scoop({ x: s * 0.53, z: 1.9, long: 0.6, wide: 0.085, high: 0.055, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
    for (const [q, z0, z1] of [[-0.13, 3.7, 4.6], [0, 3.8, 4.7], [0.13, 3.9, 4.8]]) dark.push(K.inked([{ uv: [uvTop(s * (ENGINE_X + q), z0), uvTop(s * (ENGINE_X + q), z1)], w: 0.034, kind: 'slat' }]));
  }
  yield;
  // ---- the fin, its rudder, and the slim body on its top that carries the tee
  const f = F.fin({ at: finAt, far, k: far ? 2 : 11, spans: far ? [-0.3, FIN.h] : [-0.3, 0, 0.4, 0.9, FIN.h], cut: RUDDER, single: true, wicks: 1 }); skin.push(...f.fixed);
  if (f.moving) F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG });
  if (!far) {
    skin.push(...K.fillet({ body: BODY, at: finAt, normal: finAt.normal, from: -0.3, r: 0.16, out: 0.2, to: RUDDER.a - 0.03, K: 11, M: 3, uvUp: F.up, uvDown: F.up }));
    skin.push(K.pod({ x: 0, y: TEE_Y, rx: 0.1, ry: 0.105, n: 9, stations: [[6.45, 0.03], [6.55, 0.4], [6.9, 0.8], [7.5, 1], [8.5, 0.96], [9.05, 0.6], [9.3, 0.08]], uvTop: (x, z) => uvTop(x + SHEET_X, z), uvBottom: (x, z) => uvTop(x + SHEET_X, z) }));
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4 });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-8.3]), gunport(), aerial('shark', 3.1, topY));
    if (!plain) dark.push(hatches([[0.14, 0.4, -8.0, -7.4], [0.78, 1.0, -1.2, 0.2]]));
    // ---- the ski and its legs
    LEG.zs.forEach((z, i) => F.mover(out, 'skiLeg' + (i ? 'B' : 'A'), (g => { g.translate(0, -LEG.y, -z); return g; })(leg(z, LEG.longs[i])), [0, LEG.y, z], [1, 0, 0], { trait: LEG.down, max: LEG.down }));
    // (it hangs on the first leg's foot and turns back by as much as the leg turns: so it stays level, its nose a little up)
    const foot = [0, LEG.y, LEG.zs[0] + LEG.long]; F.mover(out, 'ski', (g => { g.translate(-foot[0], -foot[1], -foot[2]); return g; })(ski()), [0, 0, LEG.long], [1, 0, 0], { trait: LEG.level - LEG.down, max: LEG.down, parent: 'skiLegA' });
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = [BAY];

  const tip = [TIP_X + 0.1, wingY(TIP_X), TE(TIP_X)], lamp = [TIP_X, FLOAT_Y + 0.06, 2.35], drop = Math.sin(LEG.down) * LEG.long, ahead = LEG.long * (1 - Math.cos(LEG.down));
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE_X, ENGINE_Y, 6.63]), flameWide: 0.43 / 0.66, podded: TAIL_Z,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [0, TEE_Y, 9.3], beacon: [0, topY(-0.2, 0) + 0.05, -0.2] },
    mist: [{ wing: [[1.1, LE(1.1)], [2.0, LE(2.0)], [3.2, LE(3.2)], [3.2, TE(3.2)], [1.1, TE(1.1)]], y: wingY(1.1), rise: 0.24 }],
    gun: [GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.15],
    // where it touches the water with the ski down: the ski's nose, its heel, and the two floats' keels (right, left); [0] and [1] are the wake's and the spray's beginnings
    trait: [[0, SKI_LOW - drop, SKI.z0 + 0.5 - ahead], [0, SKI_LOW + 0.3 - drop - 0.1, SKI.z1 - ahead], [TIP_X, FLOAT_Y - 0.26, 4.0], [-TIP_X, FLOAT_Y - 0.26, 4.0]],
    rails: [1, -1].map(s => ({ at: [s * 0.26, -0.1, -0.85], bay: true, leave: [s * 0.26, -1.6, -1.2] })), stores: ['long', 'long'],
  };
  const X0 = 1.12, WING = [[X0, LE(X0)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [2.6, TE(2.6)], [X0, TE(X0)]], onSheet = l => l.map(([x, z]) => [x + SHEET_X, z]), STAB = [[0, 6.95], [TW, 8.2], [TW, 9.15], [0, 8.75]];
  out.paint = {
    fus: z => (z > TAIL_Z ? FAN.sec(z) : BODY.fus(z)), NOSE_Z, TAIL_Z: END, WING, wingFull: [[ROOT_X, LE(ROOT_X)], ...[X0, 2.0, 3.2, 4.6, 5.8, TIP_X].map(x => [x, LE(x)]), ...[TIP_X, 6.0, 4.8, 3.4, 2.4, X0, ROOT_X].map(x => [x, TE(x)])],
    stabIs: { pts: STAB, y: TEE_Y, rise: -DROOP }, STAB: onSheet(STAB), stabHinge: onSheet([[0, TEE_PIVOT], [0.05, TEE_PIVOT]]),
    TAIL: [[FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0]], tailFull: [[FIN.le0 - 0.35, -0.3], [FIN.le0, 0], [5.05, 0.9], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0], [FIN.te0 - 0.1, -0.3]], finMark: { x: 6.7, y: 1.0, sx: 6.2, sy: 0.42, rx: 7.3, ry: 1.75 },
    bends: [1.1, 3.0, 4.6, 6.8].map(x => [x, wingY(x)]),          // (the gull's knee, for a wing man's own shade: src/foe-shade.js)
    tally: { from: -4.95, to: -3.42, at: z => [-0.52, topY(z, -0.52)] },          // (kill marks: on the shoulder under the glass, clear of the spray's edge)
    soot: [1, -1].map(s => [s * ENGINE_X, 6.7]), mark: { x: 4.1, z: 2.3, tx: 4.1, tz: 2.4 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.3, 0.045, 10),
    finish: 'smooth', radome: -8.15,
    zones: [
      { kind: 'titanium', on: 'top', mirror: false, pts: [[-0.98, 5.95], [0.98, 5.95], [0.8, 7.2], [0.6, 8.2], [0.45, END + 0.02], [-0.45, END + 0.02], [-0.6, 8.2], [-0.8, 7.2]], from: [0, 6.6] },
      { kind: 'titanium', on: 'top', mirror: false, pts: [[-1.05, 5.45], [-0.52, 5.25], [0, 5.45], [0.52, 5.25], [1.05, 5.45], [1.05, 5.95], [-1.05, 5.95]], from: [0, 5.95] },
      { kind: 'steel', on: 'bottom', mirror: false, pts: [[-1.1, STEP - 0.34], [0, STEP - 0.2], [1.1, STEP - 0.34], [1.1, STEP + 0.05], [-1.1, STEP + 0.05]] },          // (the step's edge, bare where the water tears off)
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.14, -7.9], [0.14, -7.9], [0.44, -6.3], [0.47, -5.7], [-0.47, -5.7], [-0.44, -6.3]] },
      { kind: 'soot', on: 'top', mirror: false, pts: [[GUN.x - 0.05, GUN.z - 0.4], [GUN.x + 0.05, GUN.z - 0.4], [GUN.x + 0.08, GUN.z + 0.8], [GUN.x - 0.08, GUN.z + 0.8]], from: [GUN.x, GUN.z - 0.4] },
    ],
    vents: [[0.53, 4.9, 'top', 0.24], [-0.53, 4.9, 'top', 0.24], [0.53, 2.4, 'top', 0.12], [-0.53, 2.4, 'top', 0.12]],
    more: [
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [2.0, 3.2, 4.6, 5.8, 6.7].map(x => [x, LE(x) + 0.3]), mirror: true }, { pts: [[3.2, LE(3.2) + 0.1], [3.2, TE(3.2) - 0.05]], mirror: true },          // the wing's nose, and the joint in the knee
      { pts: [[1.7, 0.2], [2.8, 1.0], [2.8, 2.1], [1.7, 2.1]], closed: true, mirror: true }, { pts: [[3.6, 1.6], [4.6, 2.3], [4.6, 2.7], [3.6, 2.4]], closed: true, mirror: true },
      { pts: [[0.28, 3.2], [0.8, 3.2], [0.8, 5.2], [0.28, 5.2]], closed: true, mirror: true }, { pts: [[-1.04, -2.2], [1.04, -2.2]] }, { pts: [[-1.08, 2.7], [1.08, 2.7]] },
      { pts: [[0.62, -5.9], [0.74, -5.5], [0.82, -4.7], [0.6, -4.7]], closed: true, mirror: true },
    ],
  };
  return out;
}
const SKI_LOW = -0.955;
export const build = K.whole(steps);
