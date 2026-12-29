// The LF-66 Windlass: it stops in the air, and turns on the spot. An invented design (round 42).
// A short sharp nose on a broad flat body, and a wing with round shoulders, thick as a door, that holds a great fan in each half. In flight slats lie shut over the fans and are the wing's own
// skin; when it stands (`trait`) they turn on edge, above and below, and one sees the sky through the wing (fan-wing.js). Drooping tips, two leaning fins, two pipes side by side, and a gun
// half sunk in its cheek as thick as a leg. docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { line } from './leaf.js';
import { petalled } from './pipes.js';
import { tipped, tipSpans } from './tips.js';
import { fanShaft, pierced } from './fan-wing.js';
import { boatTail } from './boattail.js';
import { aerial, scoop } from './vents.js';
import { hatches } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

// ---- the body: a short beak that spreads into a low broad box with round corners
const NOSE_Z = -6.75, TAIL_Z = 5.0, ENGINE_X = 0.56, ENGINE_Y = 0.02, LIP = -2.75, JOIN = [-1.85, -1.05], TRUNK_TO = -0.2;
const HULL = [
  // z     w     yt    yb     yc     a    b    under
  [NOSE_Z, 0.02, -0.26, -0.30, -0.28, 2.0, 0.75, 2.0, 0.7],
  [-6.5, 0.13, -0.15, -0.41, -0.27, 2.0, 0.75, 2.0, 0.68],
  [-5.8, 0.33, 0.04, -0.55, -0.22, 2.0, 0.75, 2.0, 0.66],
  [-4.9, 0.53, 0.21, -0.65, -0.16, 2.0, 0.75, 2.1, 0.62],
  [-3.9, 0.70, 0.34, -0.71, -0.10, 2.1, 0.72, 2.3, 0.58],
  [-2.8, 0.82, 0.42, -0.74, -0.06, 2.4, 0.6, 2.8, 0.52],
  [-1.5, 0.94, 0.46, -0.75, -0.06, 2.6, 0.54, 3.2, 0.48],
  [0.2, 1.14, 0.46, -0.75, -0.08, 2.6, 0.54, 3.4, 0.46],
  [2.2, 1.16, 0.42, -0.72, -0.08, 2.5, 0.54, 3.2, 0.48],
  [3.8, 1.13, 0.36, -0.58, -0.04, 2.3, 0.56, 2.8, 0.5],
  [TAIL_Z, 1.09, 0.30, -0.40, 0.0, 2.2, 0.56, 2.4, 0.5],
];
const AFTER = HULL.map(r => r.slice()); { const wide = { '-2.8': 1.2, '-1.5': 1.2, 0.2: 1.2, 2.2: 1.17 }; for (const r of AFTER) if (wide[r[0]]) { r[1] = wide[r[0]]; r[5] = 3.2; r[6] = 0.5; r[7] = 3.6; r[8] = 0.46; } }
const SPINE = [[-4.9, 0.28, 0.0], [-3.4, 0.34, 0.14], [-1.8, 0.36, 0.28], [0.4, 0.36, 0.28], [3.0, 0.32, 0.16], [TAIL_Z, 0.3, 0.0]];
const TUBES = { k: 0.28, kDown: 0.24, rows: [[0.6, 0.62, -0.06, 0.4, 0.42, 0.4, 2.2, 2.2], [2.6, 0.58, ENGINE_Y, 0.5, 0.47, 0.46, 2, 2], [TAIL_Z, ENGINE_X, ENGINE_Y, 0.485, 0.47, 0.46, 2, 2]] };
const FORE = B.blended({ base: HULL, spine: SPINE }), AFT = B.blended({ base: AFTER, spine: SPINE, tubes: [TUBES] });
export const BODY = B.joined(FORE, AFT, ...JOIN), { topY, bottomY } = BODY;
const RINGS = [NOSE_Z, -6.68, -6.52, -6.25, -5.85, -5.35, -4.8, -4.2, -3.6, -3.05, -2.6, -2.2, -1.85, -1.6, -1.35, -1.05, -0.6, 0.0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.7, TAIL_Z];
const MOUTH = { x: 1.03, y: 0.12, w: 0.29, h: 0.36, square: 0.7, lean: -0.03 }, RAKE = [0.6, 0.3];

// ---- the wing: round in front like a millstone's edge, hollow behind, its ends hanging
const ROOT_X = 0.85, TIP_X = 6.15, HOLE = { x: 2.72, z: 0.2, r: 1.0 };
const LE = line([[ROOT_X, -2.05], [1.25, -2.0], [1.8, -1.9], [2.5, -1.68], [3.2, -1.26], [3.8, -0.64], [4.3, 0.12], [4.75, 0.84], [5.4, 1.72], [TIP_X, 2.62]], 0.2), TE = line([[ROOT_X, 3.05], [1.5, 2.92], [2.4, 2.74], [3.4, 2.68], [4.3, 2.82], [5.2, 3.14], [TIP_X, 3.6]], 0.2);
const THICK = line([[ROOT_X, 0.64], [1.8, 0.63], [2.7, 0.61], [3.6, 0.5], [4.3, 0.34], [5.2, 0.18], [TIP_X, 0.085]], 0.1), LIE = line([[ROOT_X, -0.12], [3.9, -0.12], [4.5, -0.15], [5.3, -0.29], [TIP_X, -0.56]], 0.3);
const wingAt = s => tipped(x => ({ le: [s * x, LIE(x), LE(x)], te: [s * x, LIE(x), TE(x)], t: THICK(x), s: x }), TIP_X, { run: 0.5, lead: 0.45, trail: 0.1 });
const skinY = (X, z, side) => { const x = Math.abs(X), a = LE(x), L = TE(x) - a, c = clamp((z - a) / L, 0, 1); return LIE(x) + side * K.halfThick({ t: THICK(x), le: [x, 0, a], te: [x, 0, a + L] }, c); };
const cutTo = (a, b, z0, z1) => ({ a, b, frac: st => (lerp(z0, z1, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const PANEL = [1.5, 4.0], FLAP = cutTo(1.5, 3.985, 2.14, 2.06), AILERON = cutTo(4.15, 5.55, 2.14, 2.76);
const STS = [1.5, 1.72, 1.96, 2.2, 2.46, 2.72, 2.98, 3.24, 3.48, 3.7, 3.86, 4.0];

// ---- two fins that lean out
const FIN = { x: 0.95, y: 0.26, h: 1.8, cant: 27 * DEG, le0: 2.55, te0: 5.2, le1: 4.5, te1: 5.75 };
const finAt = s => tipped(F.finSections(s, [FIN.x, FIN.y], FIN.cant, [[-0.08, FIN.le0 - 0.1, FIN.te0 - 0.02, 0.055], [0, FIN.le0, FIN.te0, 0.055], [0.9, 3.62, 5.48, 0.052], [FIN.h, FIN.le1, FIN.te1, 0.05]]), FIN.h, { run: 0.24, lead: 0.3, trail: 0.03 });
const SHIFT = 1.3, finUV = (at, flip, inner) => (x, y, z) => K.uvTail(z + SHIFT, Math.max(-0.05, at.up(x, y)), flip, inner);          // (the sheet's fin begins at z 3.4: these stand further forward, so they are painted that much further back)
const RUDDER = { a: 0.28, b: 1.45, frac: st => 1 - lerp(0.72, 0.5, st.s / FIN.h) / K.chordOf(st) };

const CAN = K.hood({ topY, z0: -4.95, z1: 1.35, crown: [-2.75, 0.98], wide: [-2.95, 0.45], end: [-1.4, 0.84, 0.32], lean: 28, bend: 0.95, blunt: 0.6, tail: 0.3 });
const BOW_Z = -3.72, HEAD = [0, 0.7, -3.0], EYE_Z = -3.35, PIPE = { y: ENGINE_Y, start: 4.7, exit: 5.85, r0: 0.44, r1: 0.345, petals: 12 };
const BAYS = [{ x0: -0.48, x1: 0.48, z0: -3.02, z1: 0.01, deep: 0.6, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.48, x1: 0.48, z0: 0.13, z1: 3.2, deep: 0.6, every: 0.8, pipes: 3, nz: 6 }], inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.7, z - 0.4] }));
const BRAKE = { x: 0.3, z0: 1.6, z1: 3.2 };
// ---- the gun: a thick jacket half sunk in the left cheek, slits round its end, and a trough that it shoots along
const GUN = { x: -0.56, y: -0.34, z: -5.35 }, METAL = () => [0.855, 0.975];
function gun(plain) {
  const n = plain ? 8 : 16, ring = (z, r) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * 2 * i / n; return [GUN.x + Math.cos(a) * r, GUN.y + Math.sin(a) * r, GUN.z + z]; }), dark = [];
  const skin = [K.pod({ x: GUN.x, y: GUN.y, rx: 0.17, ry: 0.17, n: plain ? 8 : 14, stations: [[-4.95, 0.45], [-4.7, 0.66], [-4.1, 0.95], [-3.4, 1], [-2.6, 0.6], [-2.1, 0.05]], uvTop, uvBottom })];
  const barrel = K.surface([[0.62, 0.075], [0.42, 0.075], [0.4, 0.062], [0.3, 0.062], [0.285, 0.085], [0.02, 0.085], [0, 0.076], [0, 0.05]].map(([z, r]) => ring(z, r)), METAL, null, [GUN.x, GUN.y, GUN.z + 0.3]);
  dark.push(K.surface([ring(0, 0.05), ring(0.3, 0.046), ring(0.31, 0.002)], K.DARK_UV, null, [GUN.x, GUN.y, GUN.z + 0.1], true));
  if (!plain) for (const z of [0.07, 0.14, 0.21]) for (let i = 0; i < 6; i++) { const a0 = Math.PI * 2 * i / 6 + 0.2, a1 = a0 + 0.62; dark.push(K.surface([z, z + 0.034].map(q => [a0, (a0 + a1) / 2, a1].map(a => [GUN.x + Math.cos(a) * 0.0875, GUN.y + Math.sin(a) * 0.0875, GUN.z + q])), K.DARK_UV, null, [GUN.x, GUN.y, GUN.z + z])); }
  return { skin: [...skin, barrel], dark };
}
const YELLOW = uvTop(TIP_X - 0.12, 3.25), BLACK = K.DARK_UV();

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  if (far) skin.push(...B.skinOf(BODY, [NOSE_Z, -5.9, -4.6, -3.0, -1.4, 0.4, 2.4, TAIL_Z], 9), ...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.42, cols: 9 }));
  else {
    const cuts = [0, 8, 17, RINGS.length - 1];
    for (let i = 0; i < 3; i++) { skin.push(...B.skinOf(BODY, RINGS.slice(cuts[i], cuts[i + 1] + 1), 29)); yield; }
    skin.push(...B.endWall(BODY, { x: ENGINE_X, y: ENGINE_Y, r: 0.375 }));
  }
  const up = F.up, down = F.down;
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', wa = wingAt(s), hole = { x: s * HOLE.x, z: HOLE.z, r: HOLE.r };
    if (far) skin.push(...F.wingPanel({ sign: s, at: wa, far, spans: [ROOT_X, 2.5, 3.6, 4.5, TIP_X] }).fixed);
    else {
      // ---- the root; the thick middle with the hole in it and the flap behind; the outer end with its aileron
      skin.push(...F.wingPanel({ sign: s, at: wa, spans: [ROOT_X, 1.18, PANEL[0]], k: plain ? 9 : 12 }).fixed);
      const N = plain ? 14 : 20, sts = STS.map(wa), least = Math.min(...sts.filter(q => q.s <= FLAP.b).map(FLAP.frac)) - 0.02, cols = Array.from({ length: N + 1 }, (_, k) => 0.5 - 0.5 * Math.cos(Math.PI * k / N)).filter(c => c < least);
      const [top, low, ...walls] = K.foil(sts, [0, 1, 0], up, down, () => 0, q => Math.min(0.97, FLAP.frac(q)) + 0.003 / K.chordOf(q), N, { back: 'dark', cols, last: true });
      const first = cols.findIndex((c, k) => cols[k + 1] > 0.155), box = [0, STS.length - 1, first, cols.length - 1];
      skin.push(...pierced([top, low], { stations: STS.length, across: cols.length + 1, box, hole: { ...hole, r: HOLE.r + 0.06 }, skin: skinY, uvs: [up, down], mid: plain ? 1 : 2 }), ...walls); yield;
      const fl = F.wingPanel({ sign: s, at: wa, spans: [1.4, 1.9, 2.7, 3.4, 4.0], cut: FLAP, k: plain ? 9 : 12 }); F.mover(out, 'flap' + side, fl.moving, fl.hinge.origin, fl.hinge.axis, { flap: 26 * DEG, pitch: -13 * DEG, max: 34 * DEG });
      const ow = F.wingPanel({ sign: s, at: wa, spans: [PANEL[1] - 0.004, 4.15, 4.4, 4.75, 5.1, 5.55, ...tipSpans(TIP_X, 0.5)], cut: AILERON, k: plain ? 9 : 15, wicks: 2 }); skin.push(...ow.fixed); F.mover(out, 'aileron' + side, ow.moving, ow.hinge.origin, ow.hinge.axis, { roll: -s * 21 * DEG, pitch: -8 * DEG, flap: 6 * DEG, max: 28 * DEG }); yield;
      skin.push(...K.fillet({ body: BODY, at: K.meshed(wa, [ROOT_X, 1.18, PANEL[0], ...STS.slice(1)]), normal: [0, 1, 0], from: ROOT_X, r: 0.2, out: 0.24, fine: 0.5, K: plain ? 9 : 16, uvUp: up, uvDown: down }));
      // ---- the fan in its shaft, and the slats over and under it
      const fan = fanShaft({ hole, sign: s, skin: skinY, uvs: [up, down], bright: YELLOW, black: BLACK, slats: [5, 4], fanY: -0.14, plain, skirt: 0.3 }); skin.push(...fan.skin); dark.push(...fan.dark);
      F.mover(out, 'fan' + side, fan.fan.geo, fan.fan.at, fan.fan.axis, { turn: 1 });
      for (const q of fan.slats) F.mover(out, (q.side > 0 ? 'slat' : 'vane') + side + (q.i + 1), q.geo, q.at, q.axis, { trait: s * q.side * 82 * DEG, max: 84 * DEG });
      yield;
    }
    // ---- the mouth high on the shoulder, clear of the dust
    const it = B.cowl({ body: AFT, sign: s, mouth: MOUTH, lip: LIP, rake: RAKE, to: TRUNK_TO, uv: uvTop, n: far ? 8 : 26, rows: far ? 1 : 6, far }); skin.push(it.skin); dark.push(it.inside);
    // ---- the fin
    const fa = finAt(s), fu = finUV(fa, s > 0, false), fd = finUV(fa, s < 0, true), f = K.flyingSurface({ at: fa, normal: fa.normal, uvUp: fu, uvDown: fd, far, K: far ? 2 : 10, spans: far ? [-0.08, FIN.h] : [-0.08, 0, 0.28, 0.9, 1.45, ...tipSpans(FIN.h, 0.24)], cut: RUDDER }); skin.push(...f.fixed);
    if (f.moving) F.mover(out, 'rudder' + side, f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, brake: s * 16 * DEG, max: 30 * DEG });
    yield;
    // ---- the pipe
    const pipe = { x: s * ENGINE_X, ...PIPE }, kit = K.nozzle({ ...pipe, pipeEnd: 3.7, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE_X, ENGINE_Y), n: far ? 8 : 20, far }), nz = far ? kit : petalled(kit, { ...pipe, kind: 'broad', count: 8 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    if (far) continue;
    skin.push(...K.fillet({ body: BODY, at: fa, normal: fa.normal, from: -0.08, r: 0.13, out: 0.16, to: RUDDER.a - 0.03, K: 9, M: 3, uvUp: fu, uvDown: fd }));
    lights.push(F.bodyStrip(BODY, s, -5.6, -5.0, 0.78, 0.9), F.finStrip(fa, 1.12, 1.22, s));
    if (plain) continue;
    skin.push(...K.tracks({ sign: s, at: wa, xs: [1.75, 3.6], hinge: FLAP.frac, long: 0.8, rx: 0.04, ry: 0.055, uv: uvBottom }), ...K.tracks({ sign: s, at: wa, xs: [4.85], hinge: AILERON.frac, long: 0.55, rx: 0.032, ry: 0.044, uv: uvBottom }));
    const sc = scoop({ x: s * 0.62, z: 1.0, long: 0.6, wide: 0.09, high: 0.06, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
    for (let i = 0; i < 4; i++) dark.push(K.inked([{ uv: [uvTop(s * 0.42, 3.5 + i * 0.2), uvTop(s * 0.68, 3.5 + i * 0.2)], w: 0.045, kind: 'slat' }]));
  }
  yield;
  if (!far) {
    const g = gun(plain); skin.push(...g.skin); dark.push(...g.dark);
    const tail = boatTail({ body: BODY, x: ENGINE_X, y: ENGINE_Y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.86, edge: 0.05, wide: 0.26, uvTop, uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4 }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-6.1]), K.pitot([0, -0.28, NOSE_Z], 0.7), aerial('shark', 3.75, topY), K.blade(0, bottomY(-4.6, 0), -4.6, -1));
    if (!plain) dark.push(hatches([[0.14, 0.36, -5.8, -5.2], [0.5, 0.95, -0.7, 0.4]]));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 16, cols: far ? 5 : 17, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;

  const tip = [TIP_X - 0.04, LIE(TIP_X), TE(TIP_X) - 0.12], lamp = [5.72, LIE(5.72) + 0.02, LE(5.72) + 0.05], fa = finAt(1)(FIN.h - 0.3);
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE_X, ENGINE_Y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [fa.te[0], fa.te[1], fa.te[2] + 0.02], beacon: [0, topY(1.3, 0) + 0.05, 1.3] },
    mist: [{ wing: [[1.4, LE(1.4)], [3.0, LE(3.0)], [4.3, LE(4.3)], [5.8, LE(5.8)], [5.8, TE(5.8)], [3.4, TE(3.4)], [1.4, TE(1.4)]], y: 0.1, rise: -0.04 }],
    gun: [GUN.x, GUN.y, GUN.z - 0.1],
    trait: [1, -1].map(s => [s * HOLE.x, -0.14, HOLE.z]),          // the middles of the two fans, right and left (1 m to the ring)
    rails: [...inBay([0.27, -0.2, -1.5]), ...inBay([0.27, -0.2, 1.64])],
  };
  const onSheet = l => l.map(([z, y]) => [z + SHIFT, y]), X0 = 1.3, xs = [X0, 1.8, 2.5, 3.2, 3.8, 4.3, 4.75, 5.4, 5.85, TIP_X], round = (r, n = 28) => Array.from({ length: n }, (_, i) => [HOLE.x + Math.cos(2 * Math.PI * i / n) * r, HOLE.z + Math.sin(2 * Math.PI * i / n) * r]), slit = (q, n) => { const x = -1 + 2 * q / n, e = Math.sqrt(1 - x * x); return [[HOLE.x + x * HOLE.r, HOLE.z - e * HOLE.r], [HOLE.x + x * HOLE.r, HOLE.z + e * HOLE.r]]; };
  out.paint = {
    bends: [1.35, 3.9, 5.2, 6.1].map(x => [x, LIE(x)]), finStands: [FIN.x, FIN.y, FIN.cant],          // (for a wing man's own shade: src/foe-shade.js)
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING: [[X0, LE(X0)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.4, TE(3.4)], [X0, TE(X0)]], wingFull: [...xs.map(x => [x, LE(x)]), ...xs.slice().reverse().map(x => [x, TE(x)])],
    STAB: null, TAIL: onSheet([[FIN.le0, 0], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [FIN.te0, 0]]), tailFull: onSheet([[FIN.le0 - 0.1, -0.08], [FIN.le0, 0], [3.62, 0.9], [FIN.le1, FIN.h], [FIN.te1, FIN.h], [5.48, 0.9], [FIN.te0, 0], [FIN.te0 - 0.02, -0.08]]), finMark: { x: 4.6 + SHIFT, y: 0.72, sx: 4.1 + SHIFT, sy: 0.3, rx: 5.0 + SHIFT, ry: 1.3 },
    soot: [1, -1].map(s => [s * ENGINE_X, TAIL_Z + 0.2]), mark: { x: 4.75, z: 1.7, tx: 4.75, tz: 1.75 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.3, 0.045, 10),
    finish: 'smooth', radome: -5.95,
    zones: [
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.16, 4.62], [-0.78, 4.44], [-0.5, 4.62], [-0.22, 4.44], [0, 4.62], [0.22, 4.44], [0.5, 4.62], [0.78, 4.44], [1.16, 4.62], [1.16, 5.8], [-1.16, 5.8]], from: [0, 5.7] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.14, -5.6], [0.14, -5.6], [0.42, -4.3], [0.46, -3.6], [-0.46, -3.6], [-0.42, -4.3]] },
      { kind: 'soot', on: 'both', mirror: false, pts: [[GUN.x - 0.1, GUN.z + 0.3], [GUN.x + 0.12, GUN.z + 0.3], [GUN.x + 0.16, GUN.z + 1.7], [GUN.x - 0.16, GUN.z + 1.7]], from: [GUN.x, GUN.z + 0.3] },
      { kind: 'walk', on: 'top', pts: [[1.25, -0.9], [1.56, -0.7], [1.5, 1.2], [1.25, 1.2]] },
    ],
    vents: [[0.8, 3.3, 'top', 0.24], [-0.8, 3.3, 'top', 0.24]],
    more: [
      { pts: round(1.4), closed: true, mirror: true, on: 'both' }, { pts: round(1.0), closed: true, mirror: true }, ...[1, 2, 3, 4].map(q => ({ pts: slit(q, 5), mirror: true })),
      { pts: [1.6, 2.4, 3.2, 3.8, 4.3, 4.8, 5.4, 5.9].map(x => [x, LE(x) + 0.24]), mirror: true }, { pts: [[4.0, LE(4.0) + 0.1], [4.0, TE(4.0) - 0.05]], mirror: true },
      { pts: [[BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z0]], closed: true }, { pts: [[0.36, 2.0], [1.0, 2.0], [1.0, 4.2], [0.36, 4.2]], closed: true, mirror: true },
      { pts: [[-0.9, -1.7], [0.9, -1.7]] }, { pts: [[-1.15, 1.3], [1.15, 1.3]] }, { pts: [[4.3, 1.0], [5.0, 1.9], [5.0, 2.3], [4.3, 2.0]], closed: true, mirror: true }, { pts: [[0.42, -4.7], [0.5, -4.2], [0.62, -3.3], [0.47, -3.3]], closed: true, mirror: true },
    ],
  };
  return out;
}
export const build = K.whole(steps);
