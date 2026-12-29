// The MS-87 Marlinspike: a gun with wings (round 42), won in the eighth act.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": one long barrel is the keel of it. It stands out four metres under a blunt chin, and in the
// chin over it looks the gun's own eye, a glass as wide as a hand is long. Thin arrow wings far behind, and the two fins stand out on them, each on a slender boom. When he looks through
// the eye the barrel slides out of its sleeve (`trait`).
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as PIPES from './pipes.js';
import { boatTail } from './boattail.js';
import { boxRamp } from './boxmouth.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, scoop, vents } from './vents.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { up, down } = F, STEEL = () => [0.605, 0.975];

// ---- the body: a blunt round chin, then one long swelling line; broadest and flattest between the wings
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-6.72, 0.21, 0.06, -0.32, -0.13, 2.0, 0.5],
  [-6.62, 0.29, 0.135, -0.395, -0.13, 2.0, 0.5],
  [-6.38, 0.385, 0.225, -0.48, -0.13, 2.0, 0.52],
  [-5.8, 0.50, 0.365, -0.59, -0.12, 2.0, 0.55],
  [-4.8, 0.62, 0.525, -0.69, -0.09, 2.1, 0.57],
  [-3.4, 0.73, 0.655, -0.755, -0.04, 2.2, 0.58],
  [-1.6, 0.825, 0.72, -0.775, 0.01, 2.4, 0.57],
  [0.6, 0.92, 0.71, -0.755, 0.04, 2.6, 0.55],
  [2.6, 0.99, 0.655, -0.70, 0.05, 2.8, 0.53],
  [4.6, 1.01, 0.58, -0.615, 0.045, 2.9, 0.52],
  [6.4, 0.97, 0.505, -0.52, 0.03, 2.9, 0.51],
  [8.0, 0.90, 0.445, -0.445, 0.01, 2.8, 0.51],
];
const NOSE_Z = -6.72, TAIL_Z = 8.0, EXIT = 8.95, PIPE_X = 0.445, PIPE_Y = 0.0;
const BODY = K.makeBody(KEYS, null, [2.4, 0.54]), { topY, bottomY } = BODY;

// ---- the wings: thin arrows, far behind; the rear edge runs forward to the boom and back again to the tip
const ROOT = 1.1, TIP_X = 6.95, BOOM_X = 3.35, SECT = [[0.6, 0.95, 6.78, 0.02, 0.040], [ROOT, 1.42, 7.13, 0.02, 0.042], [BOOM_X, 3.48, 6.35, -0.035, 0.046], [TIP_X, 6.75, 8.0, -0.16, 0.042]];
const wingAt = s => tipped(F.sections(s, SECT), TIP_X, { run: 0.32, lead: 0.52, trail: 0.1, round: false }), LE = x => F.sections(1, SECT)(x).le[2], TE = x => F.sections(1, SECT)(x).te[2], wingY = x => F.sections(1, SECT)(x).le[1];
const FLAP = { a: 1.75, b: 3.12, frac: st => 1 - 0.82 / K.chordOf(st) }, AIL = { a: 3.62, b: 6.45, frac: st => 1 - lerp(0.72, 0.46, (st.s - 3.62) / 2.83) / K.chordOf(st) };
const BOOM = { x: BOOM_X, y: wingY(BOOM_X) - 0.01, rx: 0.15, ry: 0.165, stations: [[2.75, 0.03], [3.2, 0.42], [3.9, 0.82], [4.8, 1], [6.6, 1], [7.7, 0.86], [8.5, 0.56], [8.95, 0.2], [9.02, 0.03]] };
const CANT = 9 * DEG, FIN = { h: 2.6 }, FINS = [[0, 4.55, 7.85, 0.05], [FIN.h, 7.05, 8.75, 0.034]], RUDDER = { a: 0.42, b: 2.12 };
const finAt = s => { const at = F.finSections(s, [BOOM.x, BOOM.y + 0.06], CANT, FINS); return Object.assign(tipped(at, FIN.h, { run: 0.26, lead: 0.42, trail: 0.05, round: false }), { normal: at.normal, up: at.up }); };

const BOX = { centre: [1.14, -0.14], half: [0.29, 0.27], square: 0.55, lean: 0.02, rakeFrom: [0.86, 0], rake: [1.5, 0.5] }, LIP = -1.7;
const CAN = K.hood({ topY, z0: -5.85, z1: -0.2, crown: [-3.8, 1.05], wide: [-3.95, 0.475], end: [-2.15, 0.86, 0.34], lean: 28, bend: 0.95, blunt: 0.75, tail: 0.32 }), BOW_Z = -4.78;
const HEAD_Z = -4.12, HEAD = [0, topY(HEAD_Z, 0) + 0.222, HEAD_Z], EYE = [0, HEAD[1] - 0.015, HEAD_Z - 0.33];
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.19 : -0.84, x1: s > 0 ? 0.84 : -0.19, z0: -1.6, z1: 2.9, deep: 0.8, every: 1.1, pipes: 1, nz: 4 }));
const BRAKE = { x0: 0.12, x1: 0.68, z0: 3.3, z1: 4.6 };

// ---- the gun: the barrel's middle line, its muzzle at rest, how far it slides out
const GUN = { y: -0.575, r: 0.082, muzzle: -10.35, sleeve: -7.6, slide: 0.75 }, FAR = 40;
const tube = (z0, z1, r0, r1, uv, n = 14) => K.surface([[z0, r0], [z1, r1]].map(([z, r]) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(2 * Math.PI * i / n) * r, GUN.y + Math.sin(2 * Math.PI * i / n) * r, z])), uv, null, [0, GUN.y, (z0 + z1) / 2]);
const face = (z, r0, r1, uv, way, n = 14) => K.surface([r0, r1].map(r => Array.from({ length: n + 1 }, (_, i) => [Math.cos(2 * Math.PI * i / n) * r, GUN.y + Math.sin(2 * Math.PI * i / n) * r, z])), uv, [0, 0, way]);
function barrel(far) {
  const n = far ? 6 : 18, m = GUN.muzzle, g = [tube(m + 0.75, GUN.sleeve + 1.2, GUN.r, GUN.r * 1.22, STEEL, n)];
  if (far) return [...g, tube(m, m + 0.75, GUN.r, GUN.r, STEEL, n)];
  // the brake at its mouth: a thicker head with three slots a side, and the bore
  g.push(face(m, GUN.r * 0.56, 0.112, STEEL, -1, n), tube(m, m + 0.04, 0.112, 0.128, STEEL, n), tube(m + 0.04, m + 0.62, 0.128, 0.122, STEEL, n), tube(m + 0.62, m + 0.76, 0.122, GUN.r, STEEL, n), face(m + 0.012, 0.004, GUN.r * 0.58, DARK_UV, -1, n));
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = m + 0.13 + i * 0.16, r = 0.1325; g.push(K.surface([z, z + 0.085].map(q => [-32, -16, 0, 16, 32].map(a => [s * Math.cos(a * DEG) * r, GUN.y + Math.sin(a * DEG) * r, q])), DARK_UV, [s, 0, 0])); }
  return g;
}

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : 42, cols: far ? 9 : 25, bias: 1.0, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [PIPE_X, -PIPE_X], y: PIPE_Y, r: 0.385 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  // the gun: a barrel that slides (a hair's turn about a hinge far below it), a sleeve with cooling slots, and the long half-round keel it lies in
  { const g = K.merge(barrel(far)); g.translate(0, FAR, 0); F.mover(out, 'barrel', g, [0, -FAR, 0], [1, 0, 0], { trait: -GUN.slide / FAR, max: 0.03 }); }
  {
    const st = [[GUN.sleeve, 0.72], [GUN.sleeve + 0.03, 0.8], [GUN.sleeve + 0.9, 0.86], [-5.6, 1.0], [-4.0, 1.12], [0.5, 1.12], [2.2, 0.9], [3.1, 0.4], [3.4, 0.03]];
    skin.push(K.pod({ x: 0, y: GUN.y, rx: 0.175, ry: 0.175, n: far ? 6 : 10, phase: Math.PI / 10, stations: st, uvTop, uvBottom }));
    if (!far) { dark.push(face(GUN.sleeve + 0.004, GUN.r * 0.9, 0.128, DARK_UV, -1)); if (!plain) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const z = GUN.sleeve + 0.22 + i * 0.2, r = 0.1565 + i * 0.002; dark.push(K.surface([z, z + 0.12].map(q => [-24, -12, 0, 12, 24].map(a => [s * Math.cos(a * DEG) * r, GUN.y + Math.sin(a * DEG) * r, q])), DARK_UV, [s, 0, 0])); } }
  }
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    const PIPE = { x: s * PIPE_X, y: PIPE_Y, start: 7.7, exit: EXIT, r0: 0.41, r1: 0.32, pipeEnd: 6.9, petals: 12, n: far ? 8 : 22 }, kit = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * PIPE_X, PIPE_Y), far }), nz = far ? kit : PIPES.petalled(kit, { ...PIPE, kind: 'broad', count: 11 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    const at = wingAt(s), w1 = F.wingPanel({ sign: s, at, far, spans: far ? [0.6, BOOM_X] : [0.6, ROOT, 1.75, 3.12, BOOM_X], cut: FLAP, k: 12 }), w2 = F.wingPanel({ sign: s, at, far, spans: far ? [BOOM_X, TIP_X] : [BOOM_X, 3.62, 5.0, 6.45, ...tipSpans(TIP_X, 0.32, false)], cut: AIL, k: 12, wicks: 3 });
    skin.push(...w1.fixed, ...w2.fixed);
    if (!far) {
      const blade = { x0: 0.65, x1: 2.4, ahead: 2.9 };
      skin.push(...K.fillet({ body: BODY, at: K.rooted(at, blade.x0, blade.x1, blade.ahead), normal: [0, 1, 0], from: 0.62, limit: 1.6, r: 0.2, out: 0.28, fine: 0.45, to: FLAP.a - 0.03, K: 12, uvUp: up, uvDown: down }), ...K.rootBlade({ at, ...blade, uvUp: up, uvDown: down }));
      F.mover(out, 'flap' + side, w1.moving, w1.hinge.origin, w1.hinge.axis, { flap: 28 * DEG, pitch: -14 * DEG, roll: -s * 5 * DEG, max: 34 * DEG });
      F.mover(out, 'aileron' + side, w2.moving, w2.hinge.origin, w2.hinge.axis, { roll: -s * 19 * DEG, pitch: -12 * DEG, flap: 6 * DEG, max: 28 * DEG });
      const it = K.intake({ sign: s, ...BOX, outer: [[5.6, 0.05, 0], [4.4, 0.42, 0], [2.6, 0.74, 0], [0.9, 0.95, 0], [-0.4, 1.0, 0.4], [-1.25, 1.0, 0.9], [LIP + 0.06, 1.0, 1], [LIP, 0.965, 1], [LIP + 0.02, 0.92, 1], [LIP + 0.1, 0.89, 1]], duct: [[LIP + 0.1, 0.89, 1], [LIP + 0.7, 0.86, 0.6], [LIP + 1.4, 0.78, 0.2], [LIP + 2.1, 0.64, 0], [LIP + 2.12, 0.03, 0]], uv: uvTop, n: 24, join: { body: BODY, inner: 180, r: 0.1 } });
      { const uv = it.skin.attributes.uv, P = it.skin.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getY(i) > BOX.centre[1] ? uvTop : uvBottom)(P.getX(i), P.getZ(i)); uv.setXY(i, t[0], t[1]); } }
      skin.push(it.skin); dark.push(it.inside);
      const r = boxRamp({ body: BODY, sign: s, box: BOX, lip: LIP, uv: uvTop, ahead: 0.32, gap: 0.06, deep: 1.7 }); skin.push(...r.skin); dark.push(...r.dark);
    }
    yield;
    // the boom on the wing, and the fin on the boom
    const boom = { ...BOOM, x: s * BOOM.x }, fa = finAt(s);
    skin.push(K.pod({ ...boom, n: far ? 6 : 9, uvTop, uvBottom }));
    const fin = F.fin({ sign: s, at: fa, spans: far ? [0, FIN.h] : [0, 0.42, 1.2, 2.12, ...tipSpans(FIN.h, 0.26, false)], cut: { ...RUDDER, frac: st => 1 - lerp(0.88, 0.52, clamp(st.s / FIN.h, 0, 1)) / K.chordOf(st) }, far, k: 10 });
    skin.push(...fin.fixed); if (fin.moving) F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 22 * DEG, max: 25 * DEG });
    if (!far) skin.push(...K.fillet({ body: K.podBody(boom), at: fa, normal: fa.normal, from: 0, r: 0.08, out: 0.11, to: RUDDER.a - 0.03, K: 10, M: 3, stop: 0.004, uvUp: up, uvDown: up }));
    yield;
  }
  if (!far) {
    skin.push(...boatTail({ high: 3, body: BODY, x: PIPE_X, y: PIPE_Y, r0: 0.41, r1: 0.32, start: 7.7, exit: EXIT, z0: TAIL_Z, z1: 8.85, edge: 0.03, wide: 0.29, uvTop, uvBottom }));
    // the gun's eye: a great glass let into the blunt chin, in a collar of bare metal
    { const g = new THREE.SphereGeometry(0.3, 22, 7, 0, Math.PI * 2, 0, 0.72); g.rotateX(-Math.PI / 2); g.scale(0.93, 0.86, 1); g.translate(0, -0.13, -6.76 + 0.3 * Math.cos(0.72)); dark.push(K.flat(g)); }
    { const ring = (z, r) => Array.from({ length: 23 }, (_, i) => [Math.cos(2 * Math.PI * i / 22) * r * 0.93, -0.13 + Math.sin(2 * Math.PI * i / 22) * r * 0.85, z]); skin.push(K.surface([ring(-6.70, 0.238), ring(-6.765, 0.226), ring(-6.772, 0.212), ring(-6.745, 0.198)], STEEL, [0, 0, -1], null, false, 0)); }
    for (const s of [1, -1]) {
      const q = K.airbrake({ x0: s > 0 ? BRAKE.x0 : -BRAKE.x1, x1: s > 0 ? BRAKE.x1 : -BRAKE.x0, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4, nz: 4 });
      F.mover(out, 'brake' + (s > 0 ? 'R' : 'L'), q.moving, q.hinge.origin, q.hinge.axis, { brake: 50 * DEG, max: 53 * DEG }); if (!plain) dark.push(q.well);
      dark.push(...vents({ x0: s * 0.24, x1: s * 0.62, z: 5.75, n: 6, gap: 0.11, deep: 0.042, rake: -0.12, skinY: topY }));
      const sc = scoop({ x: s * 0.72, z: 2.2, long: 0.6, wide: 0.085, high: 0.085, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
      lights.push(K.bodyStrip(k => [-5.6, -5.45, -5.3, -5.15].map(z => { const x = s * BODY.fus(z).w * k; return [x, topY(z, x), z]; }), 0.92, 0.955));
      if (!plain) { const fa = finAt(s), n = fa.normal, row = v => [0.3, 0.33].map(c => { const st = fa(v), p = K.mix3(st.le, st.te, c), h = K.halfThick(st, c); return [p[0] + n[0] * h, p[1] + n[1] * h, p[2]]; }); lights.push(K.strip(row(1.2), row(1.8), n)); }
    }
    dark.push(aerial('shark', 1.4, topY), ...K.probes(BODY, [-6.05]));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.24, rows: far ? 5 : 18, cols: far ? 5 : 19, uvSkin: uvTop, far }), c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, bays: BAYS });
  if (lights.length) out.lights = K.merge(lights);
  const tipZ = TE(TIP_X) - 0.2, tipY = wingY(TIP_X);
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[PIPE_X, PIPE_Y, EXIT - 0.12], [-PIPE_X, PIPE_Y, EXIT - 0.12]], flameWide: 0.41 / 0.66,
    wingtipR: [TIP_X, tipY, tipZ], wingtipL: [-TIP_X, tipY, tipZ], lights: { right: [TIP_X, tipY, LE(TIP_X) + 0.66], left: [-TIP_X, tipY, LE(TIP_X) + 0.66], tail: [BOOM.x, BOOM.y, 9.04], beacon: [0, topY(0.6, 0) + 0.05, 0.6] },
    gun: [0, GUN.y, GUN.muzzle - 0.2], rails: BAYS.map(b => { const x = (b.x0 + b.x1) / 2; return { at: [x, 0.03, -0.2], bay: true, leave: [x, -1.7, -0.4] }; }), stores: ['long', 'long'],
    trait: [[0, GUN.y, GUN.muzzle - GUN.slide], [0, -0.135, -6.85]],          // ([0] the muzzle when the barrel is out, [1] the gun's eye: the view of SCOPE is from here)
    mist: [{ wing: [[ROOT, LE(ROOT)], [BOOM_X, LE(BOOM_X)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [BOOM_X, TE(BOOM_X)], [ROOT, TE(ROOT)]], y: 0.06, rise: -0.03 }],
  };
  const WING = [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [BOOM_X, TE(BOOM_X)], [ROOT, TE(ROOT)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.6, LE(0.6)], [ROOT, LE(ROOT)], [BOOM_X, LE(BOOM_X)], ...WING.slice(1), [0.6, TE(0.6)]], STAB: null,
    TAIL: [[4.55, 0], [7.05, FIN.h], [8.75, FIN.h], [7.85, 0]], tailFull: [[4.55, -0.2], [4.55, 0], [7.05, FIN.h], [8.75, FIN.h], [7.85, 0], [7.85, -0.2]], finMark: { x: 6.75, y: 1.0, sx: 6.5, sy: 0.5, rx: 7.5, ry: 1.75 },
    finStands: [BOOM.x, BOOM.y + 0.06, CANT], soot: [[PIPE_X, TAIL_Z], [-PIPE_X, TAIL_Z]], mark: { x: 5.1, z: 6.0, tx: 5.1, tz: 6.0 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.2, 0.045, 8),
    radome: false,
    zones: [
      { kind: 'titanium', on: 'both', from: [PIPE_X, TAIL_Z + 0.3], pts: [[0, 6.6], [0.56, 6.35], [1.4, 6.7], [1.4, TAIL_Z + 0.1], [0, TAIL_Z + 0.1]] },
      { kind: 'carbon', on: 'bottom', pts: [[0, GUN.sleeve - 0.1], [0.2, GUN.sleeve - 0.1], [0.24, -4.2], [0.24, 1.2], [0, 1.6]] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[-0.32, -6.7], [0.32, -6.7], [0.5, -3.4], [-0.5, -3.4]], from: [0, -7.0] }, { kind: 'soot', on: 'top', mirror: false, pts: [[-0.4, -6.75], [0.4, -6.75], [0.3, -5.9], [-0.3, -5.9]], from: [0, -7.0] },
      { kind: 'walk', on: 'top', pts: [[1.4, 1.9], [1.85, 2.3], [1.85, 5.9], [1.4, 5.9]] },
    ],
    vents: [[0.54, 6.0, 'top', 0.4], [0.95, 2.9, 'top', 0.14], [0.6, 5.6, 'bottom', 0.24]],
    more: [
      ...[-5.95, -3.05, -0.9, 1.9, 5.0, 6.9].map(z => ({ pts: [[-BODY.fus(z).w, z], [BODY.fus(z).w, z]] })),
      ...[[0.42, -5.3, 0.6, -4.3], [0.5, -2.4, 0.86, -1.5], [0.18, -0.9, 0.6, 0.2], [0.75, 0.0, 1.05, 1.2], [0.2, 1.7, 0.62, 2.9], [0.2, 5.2, 1.0, 6.7]].map(([a, b, c, d]) => ({ pts: [[a, b], [c, b], [c, d], [a, d]], closed: true, mirror: true })),
      { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true, mirror: true },
      { pts: [[1.8, LE(1.8) + 0.55], [6.5, LE(6.5) + 0.26]], mirror: true }, { pts: [[1.5, 4.6], [6.5, 7.2]], mirror: true }, { pts: [[BOOM_X - 0.2, LE(BOOM_X) - 0.1], [BOOM_X - 0.2, TE(BOOM_X)]], mirror: true },
      ...[[1.95, 3.6], [4.0, 4.9]].map(([x, z]) => ({ pts: [[x, z], [x + 0.65, z + 0.35], [x + 0.65, z + 0.9], [x, z + 0.65]], closed: true, mirror: true })),
    ],
  };
  return out;
}
export const build = K.whole(steps);
