// The AG-83 Auger: a dive bomber for what lies under rock (round 42), won with the mission Nine Bells.
// An invented design (docs/AIRCRAFT.md is the contract). What says "this one and no other": a long spindle that ends in a hoop. One closed ring, raked back like a wing, stands round
// the tail in place of fins and tailplane, held by four slim vanes that steer; the flame blows through it. In a dive the ring's rear half opens in eight leaves like a flower and
// holds it. Clipped wings amidships, the mouths in their roots, and half sunk in the belly the long steel drill.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as PIPES from './pipes.js';
import { boxRamp } from './boxmouth.js';
import { tipped, tipSpans } from './tips.js';
import { aerial, scoop, vents } from './vents.js';
import { wellUV } from './duct-look.js';

const { DEG, lerp, clamp, uvTop, uvBottom, DARK_UV } = K, { up, down } = F;

// ---- the body: round, long, thickest behind the seat, drawn out at both ends
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-9.7, 0.03, -0.16, -0.23, -0.195, 2.0, 0.54],
  [-9.5, 0.10, -0.09, -0.29, -0.19, 2.0, 0.54],
  [-8.9, 0.235, 0.05, -0.42, -0.18, 2.0, 0.55],
  [-7.8, 0.415, 0.25, -0.57, -0.15, 2.0, 0.56],
  [-6.4, 0.565, 0.45, -0.68, -0.11, 2.05, 0.58],
  [-4.8, 0.675, 0.61, -0.75, -0.06, 2.1, 0.58],
  [-3.0, 0.75, 0.71, -0.78, -0.01, 2.2, 0.57],
  [-1.0, 0.80, 0.745, -0.78, 0.02, 2.3, 0.56],
  [1.0, 0.81, 0.725, -0.76, 0.03, 2.3, 0.55],
  [3.0, 0.775, 0.67, -0.695, 0.04, 2.2, 0.54],
  [5.0, 0.69, 0.60, -0.575, 0.04, 2.1, 0.52],
  [6.3, 0.605, 0.545, -0.455, 0.045, 2.0, 0.50],
  [7.0, 0.565, 0.52, -0.42, 0.05, 2.0, 0.50],
];
const NOSE_Z = -9.7, TAIL_Z = 7.0, EXIT = 7.95, PIPE_Y = 0.05;
const BODY = K.makeBody(KEYS, null, [2.1, 0.55]), { topY, bottomY } = BODY;

// ---- the wings: amidships, a cropped diamond: the front edge swept back, the rear one a little forward, thin and quite flat
const ROOT = 0.95, TIP_X = 5.7, WING_Y = -0.05, wingY = x => WING_Y - (x - ROOT) * 0.035, LE = x => -1.75 + (x - ROOT) * 1.0, TE = x => 3.85 + (x - ROOT) * 0.03 + 0.12 * Math.max(0, x - 3) ** 1.2;
const wingAt = sign => tipped(x => { const zl = LE(x), zt = TE(x), f = clamp((x - ROOT) / (TIP_X - ROOT), 0, 1); return { le: [sign * x, wingY(x), zl], te: [sign * x, wingY(x), zt], t: (zt - zl) * lerp(0.05, 0.042, f), s: x }; }, TIP_X, { run: 0.3, lead: 0.5, trail: 0.08, round: false });
const FLAP = { a: 1.65, b: 3.35, frac: st => 1 - 0.86 / K.chordOf(st) }, AIL = { a: 3.45, b: 5.3, frac: st => 1 - 0.6 / K.chordOf(st) };
const BOX = { centre: [1.13, -0.08], half: [0.34, 0.235], square: 0.5, lean: 0.03, rakeFrom: [0.82, 0], rake: [0.75, 0.5] }, LIP = -3.0;

// ---- the hoop: a ring RX by RY about (0, CY), `front(a)` its raked front edge, CHORD long; a the angle round it (0 right, 90 up)
const HOOP = { rx: 1.96, ry: 1.62, cy: 0.58, chord: 1.62, z: 5.6, rake: 0.58, thick: 0.105, cut: 0.5 }, H = HOOP;
const HU = a => [Math.cos(a), Math.sin(a)], frontAt = a => H.z + H.rake * (Math.sin(a) + 1);
const hoopHalf = c => H.thick * 0.5 * Math.pow(c, 0.6) * (1 - c) / (Math.pow(0.375, 0.6) * 0.625);
const hoopAt = (a, c, f = 0, lift = 0) => { const [x, y] = HU(a), nx = x / H.rx, ny = y / H.ry, l = Math.hypot(nx, ny), h = f * (hoopHalf(c) + lift); return [H.rx * x + nx / l * h, H.cy + H.ry * y + ny / l * h, frontAt(a) + c * H.chord]; };
// (its sides wear the fins' sheet, seen from the side; its top and bottom the wings' own)
const SIDE_Y = H.cy - H.ry * 0.72, sideUV = (s, inner) => (x, y, z) => F.uvTail(z, y - SIDE_Y, s > 0, inner), hoopUV = (a, out) => { const s = Math.cos(a); return Math.abs(s) > 0.7 ? sideUV(s, !out) : Math.sin(a) > 0 ? (out ? up : down) : (out ? down : up); };
function hoop(far) {
  const skin = [], leaves = [], n = far ? 2 : 5, cs = far ? [0, 0.4, 1] : [0, 0.02, 0.08, 0.2, 0.36, H.cut + 0.004], E = Math.PI / 4;
  for (let k = 0; k < 8; k++) {
    const a0 = k * E - (0), as = Array.from({ length: n + 1 }, (_, i) => a0 + E * i / n), am = a0 + E / 2, face = HU(am);
    const outer = K.surface(cs.map(c => as.map(a => hoopAt(a, c, 1))), hoopUV(am, true), [face[0], face[1], 0]), inner = K.surface(cs.map(c => as.map(a => hoopAt(a, c, -1))), hoopUV(am, false), [-face[0], -face[1], 0]);
    // (welded round the front edge, so that the light rolls over it; and across from piece to piece: the ring's own way out)
    for (const [g, f] of [[outer, 1], [inner, -1]]) { const N = g.attributes.normal; cs.forEach((c, r) => as.forEach((a, i) => { const [x, y] = HU(a), l = Math.hypot(x / H.rx, y / H.ry), d = 4e-3, slope = (hoopHalf(Math.min(1, c + d)) - hoopHalf(Math.max(0, c - d))) / ((Math.min(1, c + d) - Math.max(0, c - d)) * H.chord), nz = r ? -slope : -9, q = [f * x / H.rx / l, f * y / H.ry / l, nz], m = Math.hypot(...q); N.setXYZ(r * (n + 1) + i, q[0] / m, q[1] / m, q[2] / m); })); }
    skin.push(outer, inner);
    if (far) continue;
    skin.push(K.surface([1, -1].map(f => as.map(a => hoopAt(a, H.cut, f))), DARK_UV, [0, 0, 1]));
    // the leaf behind it, hinged across its own front edge; its two sides stand a finger off its neighbours'
    const gap = 0.006, bs = Array.from({ length: n + 1 }, (_, i) => a0 + gap + (E - 2 * gap) * i / n), ls = [H.cut, 0.64, 0.8, 0.92, 1], O = hoopAt(am, H.cut), A = [-Math.sin(am) * H.rx, Math.cos(am) * H.ry, H.rake * Math.cos(am)];
    const sheet = f => K.surface(ls.map(c => bs.map(a => hoopAt(a, c, f, c < 1 ? 0 : 0.004))), hoopUV(am, f > 0), [f * face[0], f * face[1], 0]), wall = i => K.surface(ls.map(c => [1, -1].map(f => hoopAt(bs[i], c, f, c < 1 ? 0 : 0.004))), hoopUV(am, true), [Math.sin(am) * (i ? -1 : 1), Math.cos(am) * (i ? 1 : -1), 0]);
    const nose = K.surface([1, -1].map(f => bs.map(a => hoopAt(a, H.cut, f))), DARK_UV, [0, 0, -1]), tail = K.surface([1, -1].map(f => bs.map(a => hoopAt(a, 1, f, 0.004))), hoopUV(am, true), [0, 0, 1]);
    const g = K.merge([sheet(1), sheet(-1), wall(0), wall(n), nose, tail]); g.translate(-O[0], -O[1], -O[2]);
    if (!K.GRADE.plain) g.userData.gaps = [{ uv: as.map(a => hoopUV(am, true)(...hoopAt(a, H.cut, 1))), w: 0.022, kind: 'hinge' }];
    leaves.push({ name: `leaf${k + 1}`, g, O, A });
  }
  return { skin, leaves };
}
// ---- the four vanes that hold it: from the body out into the ring, at 45 degrees, a rudder in the rear of each
const VANES = [45, 135, 225, 315].map(d => d * DEG);
const vaneAt = a => { const c = Math.cos(a), q = Math.sin(a), R = 1 / Math.hypot(c / H.rx, q / H.ry), y0 = PIPE_Y, ang = Math.atan2(H.cy + q * R - y0, c * R), len = Math.hypot(H.cy + q * R - y0, c * R), dx = Math.cos(ang), dy = Math.sin(ang);
  const at = r => { const f = clamp((r - 0.4) / (len - 0.4), 0, 1), zl = lerp(4.55, frontAt(a) + 0.12, f), zt = lerp(6.72, frontAt(a) + 0.86, f); return { le: [dx * r, y0 + dy * r, zl], te: [dx * r, y0 + dy * r, zt], t: (zt - zl) * lerp(0.075, 0.06, f), s: r }; };
  return Object.assign(at, { len, normal: [-dy, dx, 0] }); };

// ---- the glass: long and low, far forward: he has to see down past the nose
const CAN = K.hood({ topY, z0: -7.35, z1: -1.7, crown: [-5.4, 0.965], wide: [-5.45, 0.45], end: [-3.85, 0.79, 0.33], lean: 27, bend: 0.95, blunt: 0.72, tail: 0.3 }), BOW_Z = -6.2;
const HEAD_Z = -5.6, HEAD = [0, topY(HEAD_Z, 0) + 0.245, HEAD_Z], EYE = [0, HEAD[1] - 0.02, HEAD_Z - 0.33];

// ---- the drill: five metres of steel, half sunk along the keel
// (its paint lies where the sheet is empty, beside the nose: SX out, SZ ahead)
const DRILL = { r: 0.265, y: -0.80, z0: -4.6, z1: 0.75 }, SX = 3.2, SZ = 4.7, steelUp = (x, z) => uvTop(x + SX, z - SZ), steelDown = (x, z) => uvBottom(x + SX, z - SZ);
const chin = (z0, z1, wide, lift, uv) => K.surface([0, 0.06, 0.2, 0.4, 0.6, 0.8, 0.94, 1].map(t => { const z = lerp(z0, z1, t), w = wide * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 4)); return [-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map(u => [u * w, bottomY(z, u * w) - lift, z]); }), uv, [0, -1, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, skin = K.fuselage(BODY, { rings: far ? 12 : 42, cols: far ? 9 : 25, bias: 1.12, capCols: far ? 9 : 41, uvTop, uvBottom, pipes: far ? null : { xs: [0], y: PIPE_Y, r: 0.485 } }), dark = [], noz = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  const PIPE = { x: 0, y: PIPE_Y, start: 6.75, exit: EXIT, r0: 0.515, r1: 0.40, pipeEnd: 5.85, petals: 14, n: far ? 8 : 24 }, nz0 = K.nozzle({ ...PIPE, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, PIPE_Y), far }), nz = far ? nz0 : PIPES.petalled(nz0, { ...PIPE, kind: 'double', count: 12 });
  noz.push(...nz.shell); dark.push(...nz.dark);
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), w1 = F.wingPanel({ sign: s, at, far, spans: far ? [0.7, 3.4] : [0.7, 1.3, 1.65, 2.5, 3.4], cut: FLAP, k: 12 }), w2 = F.wingPanel({ sign: s, at, far, spans: far ? [3.4, TIP_X] : [3.4, 3.45, 4.3, 5.3, ...tipSpans(TIP_X, 0.3, false)], cut: AIL, k: 12, wicks: 3 });
    skin.push(...w1.fixed, ...w2.fixed);
    if (!far) {
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.7, limit: 1.2, r: 0.2, out: 0.3, fine: 0.45, to: FLAP.a - 0.03, K: 12, uvUp: up, uvDown: down }));
      F.mover(out, 'flap' + side, w1.moving, w1.hinge.origin, w1.hinge.axis, { flap: 28 * DEG, roll: -s * 5 * DEG, pitch: -5 * DEG, max: 33 * DEG });
      F.mover(out, 'aileron' + side, w2.moving, w2.hinge.origin, w2.hinge.axis, { roll: -s * 21 * DEG, flap: 6 * DEG, max: 26 * DEG });
      // the mouth in the wing's root, its trunk swelling out of the wing and gone again before the flap
      const it = K.intake({ sign: s, ...BOX, outer: [[2.4, 0.05, 0], [1.6, 0.42, 0], [0.5, 0.74, 0], [-0.8, 0.95, 0], [-1.8, 1.0, 0.4], [-2.6, 1.0, 0.9], [LIP + 0.06, 1.0, 1], [LIP, 0.965, 1], [LIP + 0.02, 0.92, 1], [LIP + 0.1, 0.89, 1]], duct: [[LIP + 0.1, 0.89, 1], [LIP + 0.4, 0.86, 0.6], [LIP + 0.75, 0.80, 0.3], [LIP + 1.05, 0.72, 0], [LIP + 1.07, 0.03, 0]], uv: uvTop, n: 24, join: { body: BODY, inner: 180, r: 0.1 } });
      { const uv = it.skin.attributes.uv, P = it.skin.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getY(i) > BOX.centre[1] ? uvTop : uvBottom)(P.getX(i), P.getZ(i)); uv.setXY(i, t[0], t[1]); } }
      skin.push(it.skin); dark.push(it.inside);
      const r = boxRamp({ body: BODY, sign: s, box: BOX, lip: LIP, uv: uvTop, ahead: 0.3, gap: 0.055, deep: 1.0 }); skin.push(...r.skin); dark.push(...r.dark);
    }
    yield;
  }
  // the hoop, its leaves, its vanes
  { const h = hoop(far); skin.push(...h.skin); for (const l of h.leaves) F.mover(out, l.name, l.g, l.O, l.A, { brake: 34 * DEG, down: 12 * DEG, max: 36 * DEG }); }          // (with the wheels down only a little: the lowest ones would touch the ground)
  yield;
  for (const [i, a] of VANES.entries()) {
    const at = vaneAt(a), top = Math.sin(a) > 0, v = K.flyingSurface({ at, spans: far ? [0.4, at.len] : [0.4, 0.72, 1.28, at.len], cut: { a: 0.72, b: at.len - 0.12, frac: st => 0.66 }, far, K: far ? 2 : 10, normal: at.normal, uvUp: top ? up : down, uvDown: top ? up : down });
    skin.push(...v.fixed); if (!v.moving) continue;
    const s = Math.cos(a) > 0 ? 1 : -1, t = top ? 1 : -1, n = at.normal;          // (a positive turn swings the rear edge the way the normal looks, or against it: signs below by which way it must go)
    F.mover(out, `vane${i + 1}`, v.moving, v.hinge.origin, v.hinge.axis, { pitch: 1, yaw: 1, max: 24 * DEG }); out.drives[`vane${i + 1}`].want = [n[1], n[0], s, t];
    if (!plain) skin.push(...K.fillet({ body: BODY, at, normal: at.normal, from: 0.4, limit: 0.6, r: 0.07, out: 0.1, K: 10, M: 3, to: 0.7, uvUp: top ? up : down, uvDown: top ? up : down }));
    yield;
  }
  // (which way each vane's rear edge goes for a positive turn, found by turning it: stick back must lift it, right rudder push it to the right)
  for (let i = 1; i <= 4; i++) { const n = `vane${i}`, d = out.drives[n]; if (!d) continue; const ax = out.hinges[n].axis, move = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 0, 1)); delete d.want; d.pitch = Math.sign(move.y) * 15 * DEG; d.yaw = Math.sign(move.x) * 14 * DEG; }
  // the drill in its trough
  { const st = [[DRILL.z0, 0.03], [DRILL.z0 + 0.12, 0.2], [DRILL.z0 + 0.75, 0.62], [DRILL.z0 + 1.35, 0.92], [DRILL.z0 + 1.9, 1], [DRILL.z1 - 0.5, 1], [DRILL.z1 - 0.12, 0.82], [DRILL.z1, 0.55], [DRILL.z1 + 0.01, 0.02]], g = K.pod({ x: 0, y: DRILL.y, rx: DRILL.r, ry: DRILL.r, n: far ? 6 : 12, stations: st, uvTop: steelUp, uvBottom: steelDown }); g.translate(0, -DRILL.y, 0); F.mover(out, 'drill', g, [0, DRILL.y, 0], [1, 0, 0], { brake: 1e-5, trait: 1e-5, max: 1e-4, gone: true }); }
  if (!far) {
    // the trough it leaves behind, with its clamps
    { const zs = [-4.2, -3.6, -2.8, -1.9, -1.0, -0.2, 0.5], rows = zs.map(z => [-1, -0.5, 0, 0.5, 1].map(u => [u * 0.21, bottomY(z, u * 0.21) - 0.005, z])); if (!plain) dark.push(K.surface(rows, wellUV(rows), [0, -1, 0])); }
    // the tip of the nose: bare steel, as a tool's
    skin.push(K.pod({ x: 0, y: -0.195, rx: 0.115, ry: 0.112, n: 9, stations: [[-9.86, 0.03], [-9.83, 0.2], [-9.74, 0.46], [-9.6, 0.76], [-9.47, 0.97], [-9.44, 0.9]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] }));
    // he looks down through the chin: one long dark window; behind it on the right the gun, laid in the skin
    dark.push(chin(-8.75, -7.95, 0.17, 0.004, DARK_UV));
    skin.push(K.fairing({ x: 0.27, z0: -7.75, z1: -5.7, rx: 0.095, ry: 0.075, skinY: bottomY, up: -1, uv: uvBottom, n: 7, rows: 8 })); dark.push(...K.muzzle({ x: 0.27, y: bottomY(-7.6, 0.27) - 0.04, z: -7.62, r: 0.034, skinY: bottomY, up: -1 }));
    dark.push(aerial('shark', 2.2, topY), K.blade(0, bottomY(-5.4, 0), -5.4, -1), ...K.probes(BODY, [-8.6]));
    for (const s of [1, -1]) {
      dark.push(...vents({ x0: s * 0.16, x1: s * 0.44, z: 3.55, n: 5, gap: 0.12, deep: 0.044, rake: 0.1, skinY: topY }));
      const q = scoop({ x: s * 0.4, z: 2.75, long: 0.55, wide: 0.075, high: 0.08, skinY: topY, uv: uvTop }); skin.push(...q.skin); dark.push(...q.dark);
      lights.push(K.bodyStrip(k => [-8.3, -8.15, -8.0, -7.85].map(z => { const x = s * BODY.fus(z).w * k; return [x, topY(z, x), z]; }), 0.9, 0.945));
      // a missile at each wing's end, in line with the wing, on a short shoe
      const y = wingY(TIP_X), zl = LE(TIP_X); skin.push(K.pod({ x: s * (TIP_X + 0.03), y, rx: 0.062, ry: 0.058, n: 8, stations: [[zl - 0.25, 0.04], [zl - 0.05, 0.62], [zl + 0.3, 1], [zl + 1.15, 1], [zl + 1.5, 0.6], [zl + 1.7, 0.05]], uvTop, uvBottom }));
      if (!plain) {
        const at = wingAt(s), wrap = [[-1, 1], [-1, 0.4], [-1, 0.1], [1, 0], [1, 0.1], [1, 0.4], [1, 1]].map(([f, k]) => [5.2, 5.28, 5.36].map(x => { const st = at(x), c = 0.09 * k / K.chordOf(st), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + f * (K.halfThick(st, c) + 0.005), p[2] - 0.005 * (1 - k)]; })); skin.push(K.surface(wrap, () => (s < 0 ? [0.735, 0.975] : [0.605, 0.975]), null, [s * 5.28, wingY(5.28), LE(5.28) + 0.3]));
        const row = x => [0.22, 0.25].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(4.2), row(4.9), [0, 1, 0]));
      }
    }
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.24, rows: far ? 5 : 18, cols: far ? 5 : 19, uvSkin: uvTop, far }), c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: nz.bore, discs: [nz.disc] });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat });
  if (lights.length) out.lights = K.merge(lights);
  const tipZ = TE(TIP_X) - 0.2;
  out.anchors = {
    eye: new THREE.Vector3(...EYE), head: new THREE.Vector3(...HEAD), flames: [[0, PIPE_Y, EXIT - 0.12]], flameWide: 0.515 / 0.66,
    wingtipR: [TIP_X, wingY(TIP_X), tipZ], wingtipL: [-TIP_X, wingY(TIP_X), tipZ], lights: { right: [TIP_X, wingY(TIP_X), LE(TIP_X) + 0.65], left: [-TIP_X, wingY(TIP_X), LE(TIP_X) + 0.65], tail: [0, H.cy + H.ry, frontAt(Math.PI / 2) + H.chord], beacon: [0, topY(0.8, 0) + 0.05, 0.8] },
    gun: [0.27, bottomY(-7.6, 0.27) - 0.04, -7.85], rails: [1, -1].map(s => [s * (TIP_X + 0.27), wingY(TIP_X) + 0.35, LE(TIP_X) - 0.55]),
    trait: [[0, DRILL.y, (DRILL.z0 + DRILL.z1) / 2]],          // (the middle of the drill as it hangs)
    mist: [{ wing: [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [ROOT, TE(ROOT)]], y: 0.0, rise: -0.035 }],
  };
  const WING = [[ROOT, LE(ROOT)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.4, TE(3.4)], [ROOT, TE(ROOT)]], z0 = frontAt(-0.8), z1 = frontAt(0.8), top = H.ry * 1.44;
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.6, LE(0.6)], ...WING, [0.6, TE(0.6)]], STAB: null,
    TAIL: [[z0, 0], [z1, top], [z1 + H.chord, top], [z0 + H.chord, 0]], tailFull: [[z0 - 0.1, -0.2], [z1 + 0.1, top + 0.1], [z1 + H.chord + 0.1, top + 0.1], [z0 + H.chord, -0.2]], finMark: { x: 6.5, y: 1.35, sx: 6.45, sy: 0.75, rx: 6.7, ry: 1.9 },
    soot: [[0, TAIL_Z]], mark: { x: 4.1, z: 2.3, tx: 4.1, tz: 2.4 }, well: CAN.well(EYE[2] - 0.75, EYE[2] + 1.2, 0.045, 8),
    radome: -8.95,
    zones: [
      // the hoop is bare titanium, coloured by the flame that blows through it; so is the body's end inside it
      { kind: 'titanium', on: 'both', from: [0, 8.6], pts: [[0, 5.45], [0.75, 5.2], [1.7, 5.5], [2.1, 6.1], [2.1, 8.7], [0, 8.7]] },
      { kind: 'titanium', on: 'fin', from: [8.6, 1.1], pts: [[5.4, -0.3], [9.2, -0.3], [9.2, 3.0], [5.4, 3.0]] },
      { kind: 'steel', on: 'both', mirror: false, pts: [[SX - 0.4, DRILL.z0 - SZ - 0.1], [SX + 0.4, DRILL.z0 - SZ - 0.1], [SX + 0.4, DRILL.z1 - SZ + 0.1], [SX - 0.4, DRILL.z1 - SZ + 0.1]] },
      { kind: 'walk', on: 'top', pts: [[0.98, -1.2], [1.42, -0.9], [1.42, 2.6], [0.98, 2.6]] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[0.12, -7.4], [0.42, -7.4], [0.48, -5.6], [0.06, -5.6]], from: [0.27, -7.7] },
    ],
    vents: [[0.3, 3.9, 'top', 0.3], [0.4, 3.2, 'top', 0.14], [0.3, 4.6, 'bottom', 0.2]],
    strokes: (g, isTop) => {
      // the drill: grooves that wind round it, a yellow ring where the fuse begins, soot-black tail; and one worn orange ring round the aircraft's own neck
      g.save(); g.beginPath(); g.rect(SX - 0.4, DRILL.z0 - SZ - 0.1, 0.8, DRILL.z1 - DRILL.z0 + 0.2); g.clip(); g.strokeStyle = 'rgba(24,26,30,0.7)'; g.lineWidth = 0.03;
      for (let i = 0; i < 9; i++) { const z = DRILL.z0 - SZ + 0.25 + i * 0.2; g.beginPath(); g.moveTo(SX - 0.32, z + (isTop ? 0 : 0.1)); g.lineTo(SX + 0.32, z + (isTop ? 0.1 : 0)); g.stroke(); }
      g.fillStyle = '#c39a35'; g.fillRect(SX - 0.4, -0.75 - SZ, 0.8, 0.12); g.fillStyle = '#3c4038'; g.fillRect(SX - 0.4, -2.55 - SZ, 0.8, 1.7); g.fillStyle = '#26282a'; g.fillRect(SX - 0.4, 0.2 - SZ, 0.8, 0.8); g.restore();
      g.fillStyle = 'rgba(176,92,42,0.86)'; g.fillRect(-0.7, -7.62, 1.4, 0.16);
    },
    more: [
      ...[-8.95, -7.45, -3.55, -1.7, 0.95, 3.35, 5.3].map(z => ({ pts: [[-BODY.fus(z).w, z], [BODY.fus(z).w, z]] })),
      ...[[0.1, -8.6, 0.3, -7.75], [0.44, -7.1, 0.56, -6.2], [0.4, -4.4, 0.66, -3.6], [0.14, -1.45, 0.52, -0.5], [0.3, 0.1, 0.72, 0.8], [0.14, 1.15, 0.46, 2.1], [0.12, 3.5, 0.6, 5.1]].map(([a, b, c, d]) => ({ pts: [[a, b], [c, b], [c, d], [a, d]], closed: true, mirror: true })),
      { pts: [[1.55, LE(1.55) + 0.5], [5.3, LE(5.3) + 0.3]], mirror: true }, { pts: [[1.3, 1.1], [5.2, 3.05]], mirror: true },
      ...[[1.8, 0.3], [2.9, 1.25], [4.0, 2.0]].map(([x, z]) => ({ pts: [[x, z], [x + 0.7, z + 0.25], [x + 0.7, z + 0.8], [x, z + 0.65]], closed: true, mirror: true })),
    ],
  };
  return out;
}
export const build = K.whole(steps);
