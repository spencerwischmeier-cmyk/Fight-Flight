// The OR-66 Outrigger: a ship breaker with two hulls (round 42), won with the mission Lights Out.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": two whole needle hulls side by side, each with its own nose, its own engine and its own
// leaning fin, and nothing on the middle line between them but sky; one arched wing joins them, and the pilot looks out of a letterbox of glass in its front edge, a mouth for the
// air on either side of it (or66-arch.js); under the arch, in the open, hangs one bomb as long as a lorry. The outer wings are thin and fall a little.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as W from './or66-arch.js';
import * as PIPES from './pipes.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, scoop, vents } from './vents.js';
import { boss, bullet } from './trim.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { ramp, up, down } = F;
const GLASS = () => [0.915, 0.975], STEEL = () => [0.605, 0.975];      // (flat patches of the sheet: dark gold glass, bare metal)

// ---- a hull, about its own middle line; it stands HULL_X out on either side
// (a long prow with a sharp edge along each side, the deck nearly level, the keel the deeper line; from the mouths' height back the edge melts away and it is a round trunk for the engine)
const HULL_X = 2.35, KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.4, 0.03, -0.055, -0.155, -0.10, 1.7, 0.80],
  [-9.28, 0.085, 0.0, -0.215, -0.10, 1.7, 0.84],
  [-8.8, 0.195, 0.10, -0.32, -0.095, 1.75, 0.92],
  [-7.9, 0.335, 0.235, -0.45, -0.08, 1.8, 0.98],
  [-6.6, 0.475, 0.385, -0.585, -0.055, 1.8, 1.00],
  [-5.0, 0.60, 0.525, -0.695, -0.02, 1.85, 0.98],
  [-3.2, 0.69, 0.635, -0.765, 0.02, 2.0, 0.88],
  [-1.2, 0.715, 0.69, -0.80, 0.05, 2.3, 0.70],
  [1.2, 0.69, 0.70, -0.80, 0.05, 2.5, 0.58],
  [3.4, 0.655, 0.675, -0.745, 0.04, 2.4, 0.55],
  [5.4, 0.605, 0.61, -0.63, 0.01, 2.2, 0.53],
  [7.0, 0.555, 0.545, -0.545, 0.0, 2.0, 0.50],
  [8.0, 0.525, 0.52, -0.52, 0.0, 2.0, 0.50],
];
const NOSE_Z = -9.4, TAIL_Z = 8.0, EXIT = 9.0;
const TOP = K.makeBody(KEYS), keel = z => ramp(-3.6, 1.6, z);
const HULL = { ...TOP, bottomY: (z, x) => { const f = TOP.sec(z), u = Math.min(1, Math.abs(x) / f.w), k = keel(z); return f.yc - (f.yc - f.yb) * Math.max(0, 1 - u ** lerp(1.75, 2.3, k)) ** lerp(0.98, 0.54, k); } };
const hullAt = s => ({ cx: s * HULL_X, fus: HULL.fus, sec: HULL.sec, topY: (z, x) => HULL.topY(z, x - s * HULL_X), bottomY: (z, x) => HULL.bottomY(z, x - s * HULL_X), noseZ: NOSE_Z, tailZ: TAIL_Z });
const HULLS = { 1: hullAt(1), [-1]: hullAt(-1) };

// ---- the outer wing: thin, swept, falling a little from the hull outward
const ROOT = 2.95, TIP_X = 7.15, wingY = x => 0.05 - (x - ROOT) * 0.062, LE = x => -1.15 + (x - ROOT) * 0.86, TE = x => 3.35 + (x - ROOT) * 0.30;
const wingAt = sign => tipped(x => { const zl = LE(x), zt = TE(x), y = wingY(x), f = clamp((x - ROOT) / (TIP_X - ROOT), 0, 1); return { le: [sign * x, y, zl], te: [sign * x, y, zt], t: (zt - zl) * lerp(0.052, 0.04, f), s: x }; }, TIP_X, { run: 0.34, lead: 0.62, trail: 0.12, round: false });
const FLAP = { a: 3.25, b: 4.95, frac: st => 1 - 0.78 / K.chordOf(st) }, AIL = { a: 5.05, b: 6.7, frac: st => 1 - 0.56 / K.chordOf(st) };

// ---- the fins: one a hull, leaning out 31 degrees
const CANT = 31 * DEG, FIN = { x: HULL_X + 0.12, y: 0.44, h: 2.62 }, FINS = [[0, 4.75, 7.95, 0.05], [FIN.h, 7.55, 8.95, 0.034]], RUDDER = { a: 0.5, b: 2.12 };
const finAt = s => { const at = F.finSections(s, [FIN.x, FIN.y], CANT, FINS); return Object.assign(tipped(at, FIN.h, { run: 0.26, lead: 0.42, trail: 0.05, round: false }), { normal: at.normal, up: at.up }); };

// ---- the glass: one wide low hood set into the arch
const CAN = K.hood({ topY: W.topY, z0: -3.98, z1: 1.36, crown: [-2.05, 1.225], wide: [-2.5, 0.80], end: [-0.35, 1.0, 0.5], lean: 36, bend: 0.72, blunt: 1, tail: 0.3 });
const BOW_Z = -2.8, HEAD_Z = -2.12, HEAD = [0, 0.99, HEAD_Z], EYE = [0, 0.985, HEAD_Z - 0.33];

// ---- the bomb: seven and a half metres long. Its paint lies where the sheet is empty, between the two prows (BZ)
const BOMB = { y: -0.53, r: 0.47, z0: -4.55, z1: 2.95 }, BZ = z => -10.35 + (z - BOMB.z0) * 0.78, bombUp = (x, y, z) => uvTop(x, BZ(z)), bombDown = (x, y, z) => uvBottom(x, BZ(z));
function bomb(far) {
  const st = [[BOMB.z0, 0.04], [-4.47, 0.24], [-4.2, 0.5], [-3.65, 0.8], [-2.95, 0.96], [-2.2, 1], [0.7, 1], [1.6, 0.9], [2.4, 0.7], [2.85, 0.57], [BOMB.z1, 0.53]], r1 = BOMB.r * 0.53;
  // (an upper and a lower half, each with its own paint to the very seam; the light from the curve itself)
  const P = K.podBody({ x: 0, y: BOMB.y, rx: BOMB.r, ry: BOMB.r, stations: st }), zs = far ? [st[0][0], -3.65, -2.2, 0.7, BOMB.z1] : st.slice(0, -1).flatMap(([z], i) => (i < 5 || i > 5 ? [z, (z + st[i + 1][0]) / 2] : [z])).concat(BOMB.z1), n = far ? 4 : 11, g = [];
  for (const f of [1, -1]) {
    const half = K.surface(zs.map(z => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, r = P.fus(z).w; return [-Math.cos(a) * r, BOMB.y + f * Math.sin(a) * r, z]; })), f > 0 ? bombUp : bombDown, [0, f, 0]), N = half.attributes.normal;
    zs.forEach((z, r) => { const k = (P.fus(Math.min(BOMB.z1, z + 0.02)).w - P.fus(Math.max(BOMB.z0, z - 0.02)).w) / 0.04, l = Math.hypot(1, k); for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; N.setXYZ(r * (n + 1) + i, -Math.cos(a) / l, f * Math.sin(a) / l, -k / l); } });
    g.push(half);
  }
  // its blunt end: a ring, and the dark of the well its little engine sits in
  const ring = (r, z, n = far ? 6 : 20) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(2 * Math.PI * i / n) * r, BOMB.y + Math.sin(2 * Math.PI * i / n) * r, z]);
  g.push(K.surface([ring(r1, BOMB.z1), ring(r1 * 0.74, BOMB.z1 + 0.012)], STEEL, [0, 0, 1]), K.surface([ring(r1 * 0.74, BOMB.z1 + 0.012), ring(r1 * 0.62, BOMB.z1 - 0.18), ring(0.01, BOMB.z1 - 0.2)], DARK_UV, [0, 0, 1]));
  for (const a of [45, 135, 225, 315]) { const c = Math.cos(a * DEG), q = Math.sin(a * DEG), at = r => { const f = (r - 0.2) / 0.5; return { le: [c * r, BOMB.y + q * r, lerp(1.35, 2.35, f)], te: [c * r, BOMB.y + q * r, lerp(2.7, 2.98, f)], t: lerp(0.06, 0.034, f), s: r }; }; g.push(...K.flyingSurface({ at, spans: [0.2, 0.7], normal: [-q, c, 0], K: far ? 2 : 6, uvUp: bombUp, uvDown: bombDown }).fixed); }
  const m = K.merge(g); m.translate(0, -BOMB.y, 0); return m;
}
// ...and the cradle it hangs in, which stays: a thin keel under the arch, and four stays to the bomb's shoulders
function cradle() {
  const zs = [-2.75, -2.6, -2.2, -1.4, -0.5, 0.2, 0.6, 0.78], w = [0.01, 0.055, 0.1, 0.115, 0.11, 0.08, 0.04, 0.01], top = BOMB.y + BOMB.r, side = s => K.surface(zs.map((z, i) => [0, 0.5, 1].map(k => [s * w[i] * (1 + 0.35 * (k - 0.5) ** 2 * 4), lerp(top - 0.03, W.bottomY(z, 0) + 0.02, k), z])), down, [s, 0, 0]);
  const g = [side(1), side(-1)];
  for (const z of [-1.75, 0.0]) for (const s of [1, -1]) { const a = 38 * DEG, foot = [s * Math.sin(a) * (BOMB.r + 0.004), BOMB.y + Math.cos(a) * (BOMB.r + 0.004), z], head = [s * 0.62, W.bottomY(z, 0.62) + 0.03, z]; g.push(K.flat(K.rod(foot, head, 0.024, 6), 0.605, 0.975)); const pad = new THREE.BoxGeometry(0.13, 0.03, 0.2); pad.rotateZ(-s * a); pad.translate(...foot); g.push(K.flat(pad, 0.665, 0.975)); }
  return g;
}

// ---- the small things
const BRAKE = { w: 0.27, z0: 2.75, z1: 3.95 };
// a bay in each hull's belly, one long missile in it: nothing hangs under the wings
const BAYS = [1, -1].map(s => ({ x0: s * HULL_X - 0.43, x1: s * HULL_X + 0.43, z0: -3.85, z1: 0.6, deep: 0.8, every: 1.1, pipes: 1, nz: 4 }));
// a pane or a strip on the arch's closed front: from x0 to x1, from the turn a0 to a1 (90 degrees the brow, -90 the chin), a hair proud
const onNose = (x0, x1, a0, a1, lift, uv, n = 4) => K.surface(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n) * DEG; return (Math.abs(x1 - x0) > 1 ? [x0, -0.46, -0.25, 0, 0.25, 0.46, x1] : [x0, (x0 + x1) / 2, x1]).map(x => { return [x, W.midY(x) + (W.ARCH.G + lift) * Math.sin(a), W.front(x) - (W.nose(x) + lift) * Math.cos(a)]; }); }), uv, [0, 0, -1]);
// the lamp's glass in a wingtip's front edge
const tipLamp = s => { const at = wingAt(s), wrap = [[-1, 1], [-1, 0.4], [-1, 0.1], [1, 0], [1, 0.1], [1, 0.4], [1, 1]].map(([f, k]) => [6.62, 6.7, 6.78].map(x => { const st = at(x), c = 0.085 * k / K.chordOf(st), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + f * (K.halfThick(st, c) + 0.005), p[2] - 0.005 * (1 - k)]; })); return K.surface(wrap, () => (s < 0 ? [0.735, 0.975] : [0.605, 0.975]), null, [s * 6.7, wingY(6.7), LE(6.7) + 0.3]); };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = [], dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  { const a = W.arch({ far }); skin.push(...a.skin); dark.push(...a.dark); }
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', cx = s * HULL_X, body = HULLS[s];
    for (const g of K.fuselage(HULL, { rings: far ? 12 : 33, cols: far ? 7 : 19, bias: 1.15, capCols: far ? 7 : 41, uvTop: (x, z) => uvTop(x + cx, z), uvBottom: (x, z) => uvBottom(x + cx, z), pipes: far ? null : { xs: [0], y: 0, r: 0.44 } })) { g.translate(cx, 0, 0); skin.push(g); }
    yield;
    const PIPE = { x: cx, y: 0, start: 7.72, exit: EXIT, r0: 0.475, r1: 0.365, pipeEnd: 6.95, petals: 12, n: far ? 8 : 22 }, nz = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(body, TAIL_Z, cx, 0), far }), z2 = far ? nz : PIPES.petalled(nz, { ...PIPE, kind: 'feathers', count: 18 });
    noz.push(...z2.shell); bores.push(z2.bore); discs.push(z2.disc); dark.push(...z2.dark);
    yield;
    // the arch grows out of the hull's inner side, the outer wing out of its outer one
    if (!far) for (const f of [1, -1]) skin.push(...K.fillet({ body, normal: [0, 1, 0], faces: [f], skinAt: (q, c) => W.skinAt(s * (HULL_X - q), c, f), from: 0.28, limit: 0.9, r: 0.2, out: 0.22, own: [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.45, 0.56, 0.67, 0.77, 0.86, 0.94, 1], lead: 0.08, trail: 0.12, away: () => [-s * 0.6, f, 0], uvUp: up, uvDown: down }));
    const at = wingAt(s), w1 = F.wingPanel({ sign: s, at, far, spans: far ? [2.6, 5] : [2.6, 3.0, 3.25, 4.1, 5.0], cut: FLAP, k: 12 }), w2 = F.wingPanel({ sign: s, at, far, spans: far ? [5, TIP_X] : [5.0, 5.05, 5.9, 6.7, ...tipSpans(TIP_X, 0.34, false)], cut: AIL, k: 12, wicks: 3 });
    skin.push(...w1.fixed, ...w2.fixed);
    if (!far) {
      const blade = { x0: 2.6, x1: 3.9, ahead: 3.9 };
      skin.push(...K.fillet({ body, at: q => K.rooted(at, blade.x0, blade.x1, blade.ahead)(q), normal: [0, 1, 0], from: 2.6, limit: 1, r: 0.18, out: 0.24, fine: 0.45, to: FLAP.a - 0.03, K: 12, uvUp: up, uvDown: down }), ...K.rootBlade({ at, ...blade, uvUp: up, uvDown: down }));
      F.mover(out, 'flap' + side, w1.moving, w1.hinge.origin, w1.hinge.axis, { flap: 28 * DEG, pitch: -10 * DEG, roll: -s * 5 * DEG, max: 34 * DEG });
      F.mover(out, 'aileron' + side, w2.moving, w2.hinge.origin, w2.hinge.axis, { roll: -s * 21 * DEG, pitch: -8 * DEG, flap: 6 * DEG, max: 28 * DEG });
    }
    yield;
    const fa = finAt(s), fin = F.fin({ sign: s, at: fa, spans: far ? [-0.3, FIN.h] : [-0.3, 0, 0.5, 1.4, 2.12, ...tipSpans(FIN.h, 0.26, false)], cut: { ...RUDDER, frac: st => 1 - lerp(0.86, 0.5, clamp(st.s / FIN.h, 0, 1)) / K.chordOf(st) }, far, k: 10 });
    skin.push(...fin.fixed);
    if (fin.moving) F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 20 * DEG, pitch: -s * 13 * DEG, max: 27 * DEG });
    if (!far) {
      const b = K.airbrake({ x0: cx - BRAKE.w, x1: cx + BRAKE.w, z0: BRAKE.z0, z1: BRAKE.z1, skinY: body.topY, uv: uvTop, nx: 4, nz: 4 });
      F.mover(out, 'brake' + side, b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 53 * DEG }); if (!plain) dark.push(b.well);
      // the prow: a small cap of bare metal on its tip, a strip of light along its edge
      skin.push(K.pod({ x: cx, y: -0.105, rx: 0.045, ry: 0.066, n: 7, stations: [[-9.465, 0.04], [-9.45, 0.5], [-9.42, 0.86], [-9.36, 1.03], [-9.34, 0.9]], uvTop: STEEL, uvBottom: STEEL }));
      lights.push(K.bodyStrip(k => [-7.75, -7.6, -7.45, -7.3].map(z => { const x = cx + s * HULL.fus(z).w * k; return [x, body.topY(z, x), z]; }), 0.9, 0.93));
      // louvres over the engine, a scoop for the generator ahead of the fin, a jack's blister on it, and what listens at its top
      dark.push(...vents({ x0: cx - 0.2, x1: cx + 0.2, z: 5.75, n: 5, gap: 0.11, deep: 0.042, rake: 0.08, skinY: body.topY }));
      { const q = scoop({ x: cx - s * 0.3, z: 4.55, long: 0.55, wide: 0.08, high: 0.09, skinY: body.topY, uv: uvTop }); skin.push(...q.skin); dark.push(...q.dark); }
      if (!plain) {
        skin.push(boss({ at: fa, s: 0.95, c0: 0.5, c1: 0.8, normal: fa.normal, side: 1, uv: (x, y, z) => F.uvTail(z, fa.up(x, y), s > 0, false), n: 5, rows: 6 }));
        const t = fa(FIN.h - 0.42), g = bullet({ x: t.te[0], y: t.te[1], z0: t.te[2] - 0.55, z1: t.te[2] + 0.16, r: 0.05 }); skin.push(...(Array.isArray(g) ? g : g.skin ? [...[].concat(g.skin)] : [g])); if (g.dark) dark.push(...[].concat(g.dark));
        skin.push(tipLamp(s)); { const n = fa.normal, row = q => [0.3, 0.335].map(c => { const st = fa(q), p = K.mix3(st.le, st.te, c), h = K.halfThick(st, c); return [p[0] + n[0] * h, p[1] + n[1] * h, p[2]]; }); lights.push(K.strip(row(1.35), row(1.95), n)); }
        { const row = x => [0.22, 0.25].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(5.3), row(6.0), [0, 1, 0])); }
      }
      dark.push(K.blade(cx, HULL.bottomY(-6.7, 0), -6.7, -1), ...K.probes(HULL, s > 0 ? [-8.55] : [-8.4]).map(g => g.translate(cx, 0, 0)));
      // the right hull has the tall aerial and the ball that looks for ships, the left one the gun
      if (s > 0) {
        dark.push(aerial('shark', 1.6, body.topY, cx));
        const y = HULL.bottomY(-6.05, 0), eye = new THREE.SphereGeometry(0.17, 14, 8); eye.scale(1, 0.95, 1); eye.translate(cx, y + 0.02, -6.05); const P = eye.attributes.position; skin.push(F.painted(eye, (px, py, pz) => (pz < -6.09 && py < y + 0.05 && Math.abs(px - cx) < 0.1 ? GLASS() : [0.665, 0.975])));
        skin.push(K.fairing({ x: cx, z0: -6.08, z1: -5.35, rx: 0.17, ry: 0.13, skinY: body.bottomY, up: -1, uv: uvBottom, n: 8, rows: 6 }));
      } else {
        skin.push(K.fairing({ x: cx + 0.2, z0: -7.0, z1: -4.6, rx: 0.095, ry: 0.07, skinY: body.topY, uv: uvTop, n: 6, rows: 8 }));
        dark.push(...K.muzzle({ x: cx + 0.2, y: body.topY(-6.8, cx + 0.2) + 0.03, z: -6.86, r: 0.03, skinY: body.topY }));
      }
    }
    if (!far) skin.push(...K.fillet({ body, at: fa, normal: fa.normal, from: -0.3, limit: 1.4, r: 0.14, out: 0.17, to: RUDDER.a - 0.03, K: 10, M: 3, fine: 0.5, uvUp: up, uvDown: up }));
    yield;
  }
  F.mover(out, 'bomb', bomb(far), [0, BOMB.y, 0], [1, 0, 0], { brake: 1e-5, trait: 1e-5, max: 1e-4, gone: true });          // (let go, it is not drawn until the next one is slung)
  if (!far) {
    skin.push(...cradle());
    // under the glass, between the two mouths: one long dark pane, the eyes that see through weather (gold ones let into its ends made a face of it)
    dark.push(onNose(-0.62, 0.62, 24, -24, 0.012, DARK_UV, 4));
    // on the arch behind the glass: a low aerial, and warm air out through two grilles
    dark.push(aerial('puck', 0.15, W.topY, 0.62));
    for (const s of [1, -1]) dark.push(...vents({ x0: s * 0.95, x1: s * 1.3, z: -0.55, n: 5, gap: 0.1, deep: 0.04, rake: 0.1, skinY: W.topY }));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.028, slant: 0.2, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat });
  if (lights.length) out.lights = K.merge(lights);
  if (!far) out.bays = BAYS;
  const tipZ = TE(TIP_X) - 0.3;
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[HULL_X, 0, EXIT - 0.12], [-HULL_X, 0, EXIT - 0.12]], flameWide: 0.475 / 0.66,
    wingtipR: [TIP_X, wingY(TIP_X), tipZ], wingtipL: [-TIP_X, wingY(TIP_X), tipZ],
    lights: { right: [TIP_X, wingY(TIP_X), LE(TIP_X) + 0.8], left: [-TIP_X, wingY(TIP_X), LE(TIP_X) + 0.8], tail: [0, W.topY(1.2, 0), 1.3], beacon: [0, W.topY(0.8, 0) + 0.05, 0.8] },
    gun: [-HULL_X + 0.2, HULL.topY(-6.8, 0.2) + 0.04, -7.05], rails: [1, -1].map(s => ({ at: [s * HULL_X, -0.06, -2.52], bay: true, leave: [s * HULL_X, -1.6, -2.7] })), stores: ['long', 'long'],
    trait: [[0, BOMB.y, -0.8]],          // (the middle of the bomb as it hangs)
    mist: [{ wing: [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [ROOT, TE(ROOT)]], y: 0.07, rise: -0.062 }],
  };
  const WING = [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [5, TE(5)], [ROOT, TE(ROOT)]];
  out.paint = {
    fus: z => ({ w: HULL_X + HULL.fus(clamp(z, NOSE_Z, TAIL_Z)).w }), NOSE_Z, TAIL_Z, WING, wingFull: [[2.4, LE(2.4)], ...WING, [2.4, TE(2.4)]], STAB: null,
    TAIL: [[4.75, 0], [7.55, FIN.h], [8.95, FIN.h], [7.95, 0]], tailFull: [[4.75, -0.3], [4.75, 0], [7.55, FIN.h], [8.95, FIN.h], [7.95, 0], [7.95, -0.3]], finMark: { x: 7.3, y: 0.95, sx: 7.1, sy: 0.45, rx: 7.9, ry: 1.7 },
    finStands: [FIN.x, FIN.y, CANT], soot: [[HULL_X, TAIL_Z], [-HULL_X, TAIL_Z]], mark: { x: 5.2, z: 2.1, tx: 5.2, tz: 2.2 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.2, 0.13, 8),
    // the prows are radar noses, one shade off, with a hard joint; round the pipes bare metal that the heat has coloured; the arch behind the glass is trodden on
    radome: false,
    zones: [
      { kind: 'radome', on: 'both', pts: [[HULL_X - 0.6, NOSE_Z - 0.1], [HULL_X + 0.6, NOSE_Z - 0.1], [HULL_X + 0.6, -7.98], [HULL_X, -7.88], [HULL_X - 0.6, -7.98]] },
      { kind: 'titanium', on: 'both', from: [HULL_X, TAIL_Z + 0.2], pts: [[HULL_X - 0.75, 6.95], [HULL_X, 6.75], [HULL_X + 0.75, 6.95], [HULL_X + 0.75, TAIL_Z + 0.1], [HULL_X - 0.75, TAIL_Z + 0.1]] },
      // the arch is left bare: plates of brushed alloy from hull to hull, over and under
      { kind: 'steel', on: 'top', from: [0, 34], pts: [[0.92, -3.95], [1.9, -3.2], [1.9, 2.75], [1.2, 2.0], [0, 1.45], [0, 0.95], [0.5, 0.6], [0.92, -0.9]] },
      { kind: 'steel', on: 'bottom', from: [0, 34], pts: [[0, -4.35], [1.0, -4.0], [1.9, -3.2], [1.9, 2.75], [1.2, 2.0], [0, 1.45]] },
      { kind: 'walk', on: 'top', pts: [[0.95, -2.4], [1.45, -2.2], [1.45, 1.2], [0.95, 0.9]] },
      { kind: 'radome', on: 'fin', pts: [[7.18, FIN.h - 0.34], [7.55, FIN.h], [8.95, FIN.h], [8.83, FIN.h - 0.34]] },
      { kind: 'soot', on: 'top', mirror: false, pts: [[-HULL_X, -6.6], [-HULL_X + 0.4, -6.6], [-HULL_X + 0.5, -4.6], [-HULL_X - 0.1, -4.6]], from: [-HULL_X + 0.2, -7] },
      { kind: 'steel', on: 'both', mirror: false, pts: [[-0.6, BZ(2.35)], [0.6, BZ(2.35)], [0.6, BZ(3.1)], [-0.6, BZ(3.1)]] },
    ],
    vents: [[HULL_X, 5.65, 'top', 0.34], [HULL_X - 0.3, 5.1, 'top', 0.14], [1.12, -0.6, 'top', 0.3], [HULL_X, 2.6, 'bottom', 0.12], [HULL_X, 6.2, 'bottom', 0.2]],
    // the bomb's own paint: dark olive, a yellow ring and two thin ones, a red cap, a line of small print
    strokes: (g, isTop, R) => {
      // the arch's alloy is dull and a little stained, not white
      g.save(); g.beginPath(); for (const m of [1, -1]) (isTop ? [[0.92, -3.95], [1.9, -3.2], [1.9, 2.75], [1.2, 2.0], [0, 1.45], [0, 0.95], [0.5, 0.6], [0.92, -0.9]] : [[0, -4.35], [1.0, -4.0], [1.9, -3.2], [1.9, 2.75], [1.2, 2.0], [0, 1.45]]).forEach(([x, z], i) => (i ? g.lineTo(m * x, z) : g.moveTo(m * x, z))); g.clip();
      g.fillStyle = 'rgba(62,70,78,0.5)'; g.fillRect(-2, -4.6, 4, 7.6);
      for (let i = 0; i < 26; i++) { const x = (R() * 2 - 1) * 1.85, z = -4 + R() * 5.6, w = 0.05 + R() * 0.16, l = 0.5 + R() * 1.6, gr = g.createLinearGradient(x, z, x, z + l), a = 0.05 + 0.09 * R(); gr.addColorStop(0, `rgba(28,30,34,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(28,30,34,0)'); g.fillStyle = gr; g.fillRect(x - w / 2, z, w, l); }
      g.restore();
      const box = (z0, z1, col, w = 0.62) => { g.fillStyle = col; g.fillRect(-w, BZ(z0), 2 * w, BZ(z1) - BZ(z0)); };
      box(-4.75, 3.15, '#3f433b'); box(-4.75, -4.28, '#7b2f25'); box(-3.3, -3.02, '#c39a35'); box(-2.86, -2.8, '#c39a35'); box(0.95, 1.01, '#c39a35');
      for (const z of [-2.35, -0.6, 1.2, 2.3]) box(z, z + 0.022, 'rgba(12,14,12,0.6)');
      g.fillStyle = 'rgba(214,208,184,0.75)'; for (let i = 0; i < 9; i++) for (const s of [1, -1]) if ((i * 7 + (isTop ? 1 : 3)) % 4) g.fillRect(s * 0.2 - 0.07, BZ(-1.9 + i * 0.07), 0.14 - 0.03 * (i % 3), 0.026);
      g.strokeStyle = 'rgba(214,208,184,0.7)'; g.lineWidth = 0.018; for (const s of [1, -1]) g.strokeRect(s * 0.24 - 0.1, BZ(0.05), 0.2, 0.26);
    },
    more: [
      // round each hull where its lengths are joined, and the doors and hatches along it
      ...[-7.9, -6.35, -4.3, -2.1, 2.35, 4.4, 6.75].map(z => ({ pts: [[HULL_X - 0.72, z], [HULL_X + 0.72, z]], mirror: true })),
      ...[[-0.22, -7.4, 0.22, -6.7], [0.18, -5.9, 0.5, -5.0], [-0.5, -5.9, -0.18, -5.0], [0.2, -1.4, 0.58, -0.3], [-0.42, 0.4, -0.08, 1.2], [-0.4, 5.35, 0.4, 6.55]].map(([a, b, c, d]) => ({ pts: [[HULL_X + a, b], [HULL_X + c, b], [HULL_X + c, d], [HULL_X + a, d]], closed: true, mirror: true })),
      { pts: [[HULL_X - BRAKE.w, BRAKE.z0], [HULL_X + BRAKE.w, BRAKE.z0], [HULL_X + BRAKE.w, BRAKE.z1], [HULL_X - BRAKE.w, BRAKE.z1]], closed: true, mirror: true },
      // the arch: its two spars, the joint down the middle of each half, the tanks' covers, the edge behind the brow
      { pts: [-1.7, -1.2, -0.6, 0, 0.6, 1.2, 1.7].map(x => [x, W.front(x) + 0.32]) }, { pts: [-1.7, -1.2, -0.6, 0, 0.6, 1.2, 1.7].map(x => [x, W.front(x) + 3.1]) }, { pts: [-1.7, -1.2, -0.6, 0, 0.6, 1.2, 1.7].map(x => [x, W.front(x) + 4.55]) },
      { pts: [[1.55, -2.7], [1.55, 1.9]], mirror: true }, { pts: [[0.72, -0.3], [1.35, -0.2], [1.35, 0.75], [0.72, 0.6]], closed: true, mirror: true }, { pts: [[0.12, 0.35], [0.5, 0.38], [0.5, 1.0], [0.12, 0.97]], closed: true, mirror: true },
      // the outer wing: the slat's rear edge, the spar, tank doors, where the pylons are bolted on
      { pts: [[3.6, LE(3.6) + 0.5], [6.75, LE(6.75) + 0.26]], mirror: true }, { pts: [[3.1, 1.45], [6.8, 3.0]], mirror: true },
      ...[[3.5, 0.6], [4.6, 1.65]].map(([x, z]) => ({ pts: [[x, z], [x + 0.7, z + 0.2], [x + 0.7, z + 0.75], [x, z + 0.6]], closed: true, mirror: true })),
    ],
  };
  return out;
}
export const build = K.whole(steps);
