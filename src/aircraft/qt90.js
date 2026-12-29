// The QT-90 Quoit: the beam (round 42), won in the eighth act.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": the wing is one closed ring (qt90-ring.js). It leaves the shoulders swept back like an arrow,
// goes round in a single curve and closes in an arch high over the tail; a needle of a body runs through it, with sky on both sides and over its back. Light runs round in a seam of the ring before it leaves through
// the glass at the tip of the nose. Ivory ceramic, a dark band of glassy tiles along the ring's edge; round mouths on the shoulders; two fins that stand out like a V and carry the arch.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as R from './qt90-ring.js';
import * as PIPES from './pipes.js';
import { boatTail } from './boattail.js';
import { boxRamp } from './boxmouth.js';
import { aerial, vents } from './vents.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { ramp, up, down, gauss } = F;

// ---- the body: a needle, a little wider than it is high, with a low spine
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-10.0, 0.10, -0.115, -0.285, -0.20, 2.0, 0.52],
  [-9.6, 0.165, -0.05, -0.345, -0.195, 2.0, 0.53],
  [-8.6, 0.305, 0.10, -0.465, -0.17, 2.0, 0.55],
  [-7.3, 0.455, 0.28, -0.575, -0.135, 2.05, 0.57],
  [-5.8, 0.595, 0.46, -0.665, -0.085, 2.1, 0.58],
  [-4.2, 0.71, 0.595, -0.71, -0.035, 2.2, 0.58],
  [-2.4, 0.81, 0.665, -0.715, 0.01, 2.3, 0.57],
  [-0.4, 0.89, 0.675, -0.685, 0.035, 2.5, 0.56],
  [1.8, 0.92, 0.64, -0.635, 0.05, 2.6, 0.55],
  [4.0, 0.89, 0.59, -0.56, 0.055, 2.6, 0.54],
  [6.0, 0.83, 0.535, -0.475, 0.05, 2.6, 0.53],
  [7.6, 0.765, 0.485, -0.395, 0.045, 2.6, 0.52],
];
const NOSE_Z = -10.0, TAIL_Z = 7.6, EXIT = 8.5, PIPE_X = 0.37, PIPE_Y = 0.045;
const BODY = K.makeBody(KEYS, (z, x, xh) => (0.10 * ramp(-3.2, -1.0, z)) * gauss(x / 0.30) * (1 - xh ** 4), [2.3, 0.55]), { topY, bottomY } = BODY;

// ---- the two fins: from the body's shoulders out and up to the arch, which they carry
const FOOT = [0.46, topY(6.3, 0.46) - 0.10], HOLD = R.point(0.905, 0.5), CANT = Math.atan2(HOLD[0] - FOOT[0], HOLD[1] - FOOT[1]), FIN = { h: Math.hypot(HOLD[0] - FOOT[0], HOLD[1] - FOOT[1]) }, FINS = [[0, 4.95, 7.45, 0.062], [FIN.h, 6.88, 7.98, 0.05]], RUDDER = { a: 0.42, b: 1.78 };
const finAt = s => F.finSections(s, FOOT, CANT, FINS);

const BOX = { centre: [1.01, 0.12], half: [0.29, 0.28], square: 0.66, lean: 0, rakeFrom: [0.85, 0], rake: [1.05, 0.55] }, LIP = -3.0;
const CAN = K.hood({ topY, z0: -7.6, z1: -2.0, crown: [-5.55, 0.96], wide: [-5.7, 0.455], end: [-4.1, 0.80, 0.33], lean: 28, bend: 0.95, blunt: 0.72, tail: 0.3 }), BOW_Z = -6.54;
const HEAD_Z = -5.9, HEAD = [0, topY(HEAD_Z, 0) + 0.25, HEAD_Z], EYE = [0, HEAD[1] - 0.005, HEAD_Z - 0.33];
const BAYS = [1, -1].map(s => ({ x0: s > 0 ? 0.03 : -0.67, x1: s > 0 ? 0.67 : -0.03, z0: -3.6, z1: 0.85, deep: 0.8, every: 1.1, pipes: 1, nz: 4 }));
// the seam the light runs in: this far across the ring, all the way round; the ring's own front edge, outside ahead and inside behind, wears dark glassy tiles
const SEAM = 0.47, flat = p => [p[0], p[2]], band = (t0, t1, c0, c1, n = 18) => { const T = Array.from({ length: n + 1 }, (_, i) => lerp(t0, t1, i / n)); return [...T.map(t => flat(R.point(t, c0))), ...T.slice().reverse().map(t => flat(R.point(t, c1)))]; };
const BRAKE = { x0: 0.2, x1: 0.66, z0: 2.7, z1: 3.9 };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : 42, cols: far ? 9 : 25, bias: 1.1, capCols: far ? 9 : 61, uvTop, uvBottom, pipes: far ? null : { xs: [PIPE_X, -PIPE_X], y: PIPE_Y, r: 0.325 } }), dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  { const r = R.ring({ far }); skin.push(...r.skin); for (const m of r.movers) F.mover(out, m.name, m.g, m.O, m.A, { pitch: [-15, -17, -17][m.i] * DEG, roll: -m.side * [20, 12, 4][m.i] * DEG, flap: 7 * DEG, max: 27 * DEG }); }
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L';
    const PIPE = { x: s * PIPE_X, y: PIPE_Y, start: 7.35, exit: EXIT, r0: 0.35, r1: 0.275, pipeEnd: 6.6, petals: 10, n: far ? 8 : 20 }, kit = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * PIPE_X, PIPE_Y), far }), nz = far ? kit : PIPES.petalled(kit, { ...PIPE, kind: 'feathers', count: 14 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark);
    yield;
    if (!far) {
      // the ring grows out of the body's lower side
      for (const f of [1, -1]) skin.push(...K.fillet({ body: BODY, normal: [0, 1, 0], faces: [f], skinAt: (q, c) => { let a = 0, b = 0.2; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (R.point(m, c)[0] < q) a = m; else b = m; } return R.point((a + b) / 2, c, f, s); }, from: 0.42, limit: 1.1, r: 0.2, out: 0.26, own: [0, 0.015, 0.05, 0.11, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.89, 0.95, 0.985, 1], lead: 0.08, trail: 0.12, away: () => [s * 0.6, f, 0], uvUp: up, uvDown: down }));
      // the mouth on the shoulder over it
      const it = K.intake({ sign: s, ...BOX, outer: [[6.9, 0.05, 0], [5.6, 0.42, 0], [3.6, 0.72, 0], [1.2, 0.93, 0], [-1.0, 1.0, 0.1], [-2.0, 1.0, 0.45], [-2.6, 1.0, 0.9], [LIP + 0.06, 1.0, 1], [LIP, 0.965, 1], [LIP + 0.02, 0.92, 1], [LIP + 0.1, 0.89, 1]], duct: [[LIP + 0.1, 0.89, 1], [LIP + 0.6, 0.86, 0.6], [LIP + 1.2, 0.78, 0.2], [LIP + 1.8, 0.64, 0], [LIP + 1.82, 0.03, 0]], uv: uvTop, n: 24, join: { body: BODY, inner: 180, r: 0.1 } });
      { const uv = it.skin.attributes.uv, P = it.skin.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getY(i) > BOX.centre[1] ? uvTop : uvBottom)(P.getX(i), P.getZ(i)); uv.setXY(i, t[0], t[1]); } }
      skin.push(it.skin); dark.push(it.inside);
      const r = boxRamp({ body: BODY, sign: s, box: BOX, lip: LIP, uv: uvTop, ahead: 0.28, gap: 0.05, deep: 1.5 }); skin.push(...r.skin); dark.push(...r.dark);
    }
    yield;
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, spans: far ? [0, FIN.h] : [0, 0.2, 0.42, 1.1, 1.78, FIN.h], cut: { ...RUDDER, frac: st => 1 - lerp(0.6, 0.38, clamp(st.s / FIN.h, 0, 1)) / K.chordOf(st) }, far, k: 10 });
    skin.push(...fin.fixed); if (fin.moving) F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 23 * DEG, max: 26 * DEG });
    yield;
  }
  if (!far) {
    skin.push(...boatTail({ high: 3, body: { ...BODY, topY: (z, x) => BODY.topY(z, Math.max(Math.abs(x), 0.0)) }, x: PIPE_X, y: PIPE_Y, r0: 0.35, r1: 0.275, start: 7.35, exit: EXIT, z0: TAIL_Z, z1: 8.4, edge: 0.03, wide: 0.24, uvTop, uvBottom }));
    // the glass the beam leaves through: a ball let into the tip of the nose, in a collar of bare metal
    { const ball = new THREE.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); ball.rotateX(-Math.PI / 2); ball.scale(0.92, 0.80, 0.95); ball.translate(0, -0.2, -10.05); dark.push(K.flat(ball)); }
    skin.push(K.pod({ x: 0, y: -0.2, rx: 0.112, ry: 0.098, n: 11, stations: [[-10.06, 0.84], [-10.055, 0.98], [-10.0, 1.04], [-9.86, 1.13], [-9.84, 1.0]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] }));
    for (const s of [1, -1]) {
      const q = K.airbrake({ x0: s > 0 ? BRAKE.x0 : -BRAKE.x1, x1: s > 0 ? BRAKE.x1 : -BRAKE.x0, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4, nz: 4 });
      F.mover(out, 'brake' + (s > 0 ? 'R' : 'L'), q.moving, q.hinge.origin, q.hinge.axis, { brake: 50 * DEG, max: 53 * DEG }); if (!plain) dark.push(q.well);
      dark.push(...vents({ x0: s * 0.3, x1: s * 0.62, z: 4.2, n: 5, gap: 0.11, deep: 0.042, rake: 0.1, skinY: topY }));
      lights.push(K.bodyStrip(k => [-8.5, -8.35, -8.2, -8.05].map(z => { const x = s * BODY.fus(z).w * k; return [x, topY(z, x), z]; }), 0.9, 0.945));
    }
    dark.push(aerial('puck', 1.2, topY, 0), K.blade(0, bottomY(-6.2, 0), -6.2, -1), ...K.probes(BODY, [-8.9]));
    skin.push(K.fairing({ x: -0.3, z0: -8.1, z1: -6.1, rx: 0.085, ry: 0.065, skinY: bottomY, up: -1, uv: uvBottom, n: 7, rows: 8 })); dark.push(...K.muzzle({ x: -0.3, y: bottomY(-7.95, -0.3) - 0.035, z: -7.98, r: 0.03, skinY: bottomY, up: -1 }));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.24, rows: far ? 5 : 18, cols: far ? 5 : 19, uvSkin: uvTop, far }), c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, bays: BAYS });
  if (lights.length) out.lights = K.merge(lights);
  // where the light runs: the muzzle first, then round the ring's seam, from the right shoulder over the tail to the left one
  const seam = Array.from({ length: 33 }, (_, i) => { const u = i / 16, s = u <= 1 ? 1 : -1, t = u <= 1 ? u : 2 - u; return R.point(lerp(0.07, 1, t), SEAM, 1.06, s); }), wide = R.outer(0.5), W2 = t => R.outer(t), I2 = t => R.inner(t), tipP = R.point(0.5, 0.02);
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[PIPE_X, PIPE_Y, EXIT - 0.12], [-PIPE_X, PIPE_Y, EXIT - 0.12]], flameWide: 0.35 / 0.66,
    wingtipR: [wide[0], tipP[1], wide[1] + 0.4], wingtipL: [-wide[0], tipP[1], wide[1] + 0.4], lights: { right: [wide[0] + 0.02, tipP[1], wide[1]], left: [-wide[0] - 0.02, tipP[1], wide[1]], tail: [0, R.point(1, 0)[1], 8.38], beacon: [0, topY(0.6, 0) + 0.05, 0.6] },
    gun: [-0.3, bottomY(-7.95, -0.3) - 0.04, -8.2], rails: BAYS.map(b => { const x = (b.x0 + b.x1) / 2; return { at: [x, 0.04, -2.25], bay: true, leave: [x, -1.6, -2.45] }; }), stores: ['long', 'long'],
    trait: [[0, -0.2, -10.2], ...seam],          // ([0] the glass in the nose; [1..33] the seam of the ring, right shoulder, right side, over the tail (17), left side, left shoulder)
    mist: [{ wing: [[0.9, -4.2], [4.2, -0.95], [6.72, 2.4], [5.32, 3.2], [2.15, -0.15], [0.9, -1.2]], y: -0.3, rise: 0.055 }],
  };
  const front = [[0.8, -4.35], [6.5, 2.0], [5.1, 2.8], [2.8, 0.35], [0.8, -1.3]], rear = [[0.5, 6.8], [5.1, 5.2], [6.5, 5.9], [4.4, 7.5], [0.5, 8.35]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING: front, wingFull: [[0.35, -4.75], [2.55, -2.65], [5.7, 0.75], [7.1, 3.9], [5.5, 4.2], [4.6, 2.1], [2.15, -0.15], [0.35, -1.55]], wings: [{ pts: rear }], STAB: null,
    TAIL: [[4.95, 0], [6.88, FIN.h], [7.98, FIN.h], [7.45, 0]], tailFull: [[4.95, -0.2], [4.95, 0], [6.88, FIN.h], [7.98, FIN.h], [7.45, 0], [7.45, -0.2]], finMark: { x: 7.2, y: 0.8, sx: 7.05, sy: 0.38, rx: 7.65, ry: 1.3 },
    finStands: [...FOOT, CANT], bends: [[0.6, -0.39], [3.6, -0.35], [5.15, -0.23], [6.6, 0.05]],          // (the ring's front half, bend by bend, for a wing man's own shade: src/foe-shade.js)
    soot: [[PIPE_X, TAIL_Z], [-PIPE_X, TAIL_Z]], mark: { x: 3.55, z: -0.25, tx: 3.55, tz: -0.25 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.2, 0.045, 8),
    radome: false,
    zones: [
      { kind: 'tiles', on: 'both', pts: band(0.03, 0.52, -0.02, 0.17) }, { kind: 'tiles', on: 'both', pts: band(0.48, 1, 0.84, 1.02) },
      { kind: 'titanium', on: 'both', from: [PIPE_X, TAIL_Z + 0.25], pts: [[0, 6.55], [0.4, 6.35], [0.95, 6.6], [0.95, TAIL_Z + 0.1], [0, TAIL_Z + 0.1]] },
      { kind: 'tiles', on: 'fin', pts: [[4.85, 0.02], [6.8, FIN.h], [7.08, FIN.h], [5.3, 0.02]] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[-0.44, -7.8], [-0.16, -7.8], [-0.1, -6.0], [-0.5, -6.0]], from: [-0.3, -8.1] },
    ],
    vents: [[0.46, 4.5, 'top', 0.3], [0.5, 5.6, 'bottom', 0.2]],
    strokes: (g, isTop) => {
      const line = (c, w, col) => { for (const m of [1, -1]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i <= 60; i++) { const p = R.point(lerp(0.035, 1, i / 60), c); i ? g.lineTo(m * p[0], p[2]) : g.moveTo(m * p[0], p[2]); } g.stroke(); } };
      // the seam: a groove with a bright edge either side, and a small clamp across it every half metre
      line(SEAM, 0.15, '#a9a69c'); line(SEAM, 0.085, '#17181b'); line(SEAM, 0.02, '#4c4438');
      g.strokeStyle = '#8f8d86'; g.lineWidth = 0.045; for (const m of [1, -1]) for (let i = 2; i < 40; i++) { const t = i / 40, a = R.point(t, SEAM - 0.045), b = R.point(t, SEAM + 0.045); g.beginPath(); g.moveTo(m * a[0], a[2]); g.lineTo(m * b[0], b[2]); g.stroke(); }
      // the ceramic lies in plates across the ring
      g.strokeStyle = 'rgba(52,48,40,0.42)'; g.lineWidth = 0.02; for (const m of [1, -1]) for (let i = 1; i < 26; i++) { const t = i / 26 + 0.012; for (const [c0, c1] of [[0.18, SEAM - 0.05], [SEAM + 0.05, 0.83]]) { const a = R.point(t, c0), b = R.point(t, c1); g.beginPath(); g.moveTo(m * a[0], a[2]); g.lineTo(m * b[0], b[2]); g.stroke(); } }
    },
    more: [
      ...[-9.2, -7.75, -4.25, -1.9, 1.5, 4.4, 6.3].map(z => ({ pts: [[-BODY.fus(z).w, z], [BODY.fus(z).w, z]] })),
      ...[[0.1, -8.95, 0.28, -8.0], [0.44, -7.3, 0.56, -6.4], [0.42, -4.6, 0.66, -3.8], [0.4, -1.5, 0.78, -0.5], [0.4, 0.2, 0.8, 1.3], [0.16, 4.35, 0.7, 6.1]].map(([a, b, c, d]) => ({ pts: [[a, b], [c, b], [c, d], [a, d]], closed: true, mirror: true })),
      { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true, mirror: true },
    ],
  };
  return out;
}
export const build = K.whole(steps);
