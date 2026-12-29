// The TH-92 Thornback: a ray. An invented design (round 42).
// One skin from tip to tip: a thick smooth back that runs out in one curve, without a corner, to long drooping points, and from the middle of its hollow rear edge a whip of a tail with a
// small fork at its end. Its two mouths are the ray's two horns, blunt tubes that grow out of the front edge either side of the glass. On its back lie six thorns in two rows, small
// darts that fly out by themselves and meet what comes (`trait`). The wing and body are leaf.js, docs/AIRCRAFT.md says what build() must return.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import * as B from './bx27-body.js';
import { endWall, leaf, light, line, ramp, relit, smax } from './leaf.js';
import { tipped, tipSpans } from './tips.js';
import { boxed } from './slot.js';
import { boatTail } from './boattail.js';
import { door } from './ashwing.js';
import { hatches } from './trim.js';
import { aerial, scoop } from './vents.js';
import { ductUV } from './duct-look.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

// ---- the plan: a blunt brow, then one long curve out and back to the tip; behind, hollow from the tip in to the pipes
const NOSE_Z = -6.35, TAIL_Z = 5.0, JOINT = 3.0, TIP_X = 7.05, ENGINE = { x: 0.7, y: 0.03, rx: 0.56, ry: 0.4 };
const EDGE = [[NOSE_Z, 0.02], [-6.33, 0.4], [-6.25, 0.82], [-6.08, 1.2], [-5.78, 1.55], [-5.3, 1.9], [-4.6, 2.28], [-3.6, 2.76], [-2.3, 3.38], [-0.9, 4.12], [0.5, 5.08], [1.7, 6.1], [2.35, 6.74], [2.62, TIP_X]];
const REAR = [[1.3, 5.7], [1.33, 5.0], [1.45, 4.45], [1.75, 3.9], [2.3, 3.4], [3.0, 3.05], [4.0, 2.86], [5.0, 2.86], [6.0, 3.0], [TIP_X, 3.3]];
const over = line([[NOSE_Z, 0], [-5.6, 0.08], [-4.4, 0.24], [-3.0, 0.4], [-1.2, 0.44], [1, 0.34], [3, 0.2], [5, 0.08]], 0.6), under = line([[NOSE_Z, 0], [-5.4, 0.06], [-4, 0.14], [-2, 0.22], [1.5, 0.24], [3.6, 0.2], [5, 0.12]], 0.6);
const swell = line([[-1.5, 0.0], [0.2, 0.3], [2.0, 0.5], [3.8, 0.5], [5, ENGINE.ry + 0.04]], 0.5), ridge = line([[-1.5, 0], [1, 0.06], [3, 0.2], [5, 0.34]], 0.5);
const barrel = (x, q) => { const u = Math.abs(x - ENGINE.x) / (ENGINE.rx + 0.02); return ENGINE.y + (u < 1 ? q * Math.sqrt(1 - u * u) : -4 * q * (u - 1)); }, dies = u => 1 - ramp(0.8, 1, u);
// the horns: blunt tubes, toed in, that open out of the brow; from there on each is a low ridge that runs back and out along the front edge and is lost in the wing, as on the fish.
// [z, middle x, middle y, half-width, half-height]
const HORNS = [[-6.9, 0.99, -0.09, 0.335, 0.2], [-6.5, 1.03, -0.06, 0.37, 0.255], [-6.1, 1.07, -0.03, 0.395, 0.295], [-5.6, 1.13, 0.01, 0.42, 0.33], [-5.0, 1.27, 0.04, 0.47, 0.35], [-4.0, 1.62, 0.08, 0.56, 0.34], [-2.4, 2.15, 0.1, 0.6, 0.3]], hornAt = [1, 2, 3, 4].map(k => line(HORNS.map(r => [r[0], r[k]]), 0.35)), HP = 2.5;
const horn = (q, x, up) => { const cx = hornAt[0](q), cy = hornAt[1](q), w = hornAt[2](q), h = hornAt[3](q), u = Math.abs(x - cx) / w; return up * cy + (u < 0.96 ? h * (1 - u ** HP) ** (1 / HP) : h * ((1 - 0.96 ** HP) ** (1 / HP) - 3.4 * (u - 0.96))); }, sunk = q => ramp(-6.2, -5.75, q) * (1 - ramp(-4.8, -2.6, q));
const withHorn = (y, q, x, u, up) => { const k = sunk(q); if (k <= 0 || x < 0.4) return y; return lerp(y, smax(y, horn(q, x, up), 0.34), k * (1 - ramp(0.93, 1, u))); };
const RAY = leaf({
  edge: EDGE, rear: REAR, joint: JOINT, tail: TAIL_Z, soft: 0.45,
  thick: [[0, 1.08], [0.8, 1.04], [1.6, 0.9], [2.4, 0.64], [3.0, 0.46], [4.0, 0.26], [5.2, 0.145], [6.3, 0.08], [TIP_X, 0.045]],
  lie: [[0, 0], [1.4, 0.02], [3.0, 0.17], [4.2, 0.25], [5.4, 0.14], [6.3, -0.06], [TIP_X, -0.3]], droop: [[NOSE_Z, -0.06], [-4.5, 0]],
  top: (q, x, u, f) => { const y = withHorn(f + over(q) * (1 - u * u) ** 2, q, x, u, 1), b = q > -1.5 ? barrel(x, swell(q)) : -1, m = q > -1.5 ? ridge(q) * Math.max(0, 1 - (x / 0.34) ** 2) ** 2 : 0; return (b > -1 ? smax(y, b, 0.34) * dies(u) + y * (1 - dies(u)) : y) + m - f; },
  bottom: (q, x, u, f) => { const y = withHorn(f + under(q) * (1 - u ** 3) ** 1.6, q, x, u, -1), b = q > 0 ? barrel(x, swell(q) * ramp(0, 3.4, q)) - 2 * ENGINE.y : -1; return (b > -1 ? smax(y, b, 0.34) * dies(u) + y * (1 - dies(u)) : y) - f; },
});
export const BODY = RAY.body;
// its sheets: rows of z; across, one set of lines keeps to the engines' barrels, the other to the front edge and the ridges that run along it (a ridge that wanders from line to line is a row of teeth)
function sheets({ zs, inner, outer }) {
  const xb = q => lerp(0.42 * RAY.wide(q), Math.min(1.31, RAY.wide(q) - 0.02), ramp(-3.6, -0.4, q)), half = q => { const w = RAY.wide(q), b = xb(q); return [...Array.from({ length: inner }, (_, i) => b * (i + 1) / inner), ...Array.from({ length: outer }, (_, i) => b + (w - b) * Math.sin(Math.PI / 2 * (i + 1) / outer) ** 0.92)]; };
  return [1, -1].map(side => {
    const Y = side > 0 ? BODY.topY : BODY.bottomY, rows = zs.map(q => { const h = half(q); return [...h.slice().reverse().map(x => -x), 0, ...h].map(x => [x, Y(q, x), q]); });
    const g = K.surface(rows, (x, y, z) => (side > 0 ? uvTop : uvBottom)(x, z), [0, side, 0]), N = g.attributes.normal; let i = 0;
    for (const r of rows) for (const [x, , q] of r) N.setXYZ(i++, ...light(RAY, q, x, side)); return g;
  });
}
const rowsOf = (fore, mid, aft) => [...Array.from({ length: fore }, (_, i) => lerp(NOSE_Z, RAY.zj, (i / fore) ** 1.5)), ...Array.from({ length: mid + 1 }, (_, i) => lerp(RAY.zj, RAY.zk, 0.5 - 0.5 * Math.cos(Math.PI * i / mid))), ...Array.from({ length: aft }, (_, i) => lerp(RAY.zk, TAIL_Z, (i + 1) / aft))];
const { topY, bottomY } = BODY, wingAt = s => tipped(x => RAY.at(s * x), TIP_X, { run: 0.5, lead: 0.42, trail: 0.1 });

const CAN = K.hood({ topY, z0: -5.55, z1: 0.9, crown: [-3.3, 1.2], wide: [-3.4, 0.46], end: [-1.85, 1.05, 0.32], lean: 31, bend: 0.95, blunt: 0.7, tail: 0.3 });
const BOW_Z = -4.2, HEAD = [0, 0.93, -3.45], EYE_Z = -3.8;
const RAKE = [0.3, 0.42];
// a horn: from inside the brow forward to its lip, over the lip and down the duct
function hornPiece(sign, { far, plain }) {
  const n = far ? 8 : plain ? 18 : 34, L = HORNS[0][0], ring = (q, k, slant = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n, c = Math.cos(a), t = Math.sin(a), [cx, cy, w, h] = hornAt.map(f => f(q)), e = 1 / (Math.abs(c) ** HP + Math.abs(t) ** HP) ** (1 / HP), x = c * e * w * k, y = t * e * h * k; return [sign * (cx + x), cy + y, q + slant * (x * RAKE[0] - y * RAKE[1])]; });
  const rows = far ? [ring(-5.0, 1), ring(L, 1, 1)] : [ring(-4.9, 0.94), ring(-5.3, 0.975), ring(-5.6, 0.995), ring(-5.9, 1, 0.12), ring(-6.25, 1, 0.45), ring(-6.55, 1, 0.8), ring(-6.8, 1, 0.96), ring(L + 0.06, 1, 1), ring(L + 0.012, 0.985, 1), ring(L, 0.955, 1), ring(L + 0.012, 0.922, 1), ring(L + 0.12, 0.895, 1)];
  const duct = far ? [[0.03, 0.9], [0.1, 0.03]] : [[0.12, 0.895], [0.4, 0.88], [0.9, 0.86], [1.5, 0.84], [2.0, 0.8], [2.02, 0.02]], mid = [sign * hornAt[0](L), hornAt[1](L), L + 1.2];
  return { skin: K.surface(rows, (x, y, z) => (y > hornAt[1](z) ? uvTop : uvBottom)(x, z), null, mid, false, far ? 2 : 7), inside: K.surface(duct.map(([d, k]) => ring(L + d, k, Math.max(0, 1 - d / 1.4))), ductUV(duct.map(d => d[0])), null, mid, true) };
}
const PIPE = { start: TAIL_Z - 0.3, exit: TAIL_Z + 0.9, r0: 0.43, r1: 0.34, petals: 12 }, WIDE = 1.22, FLAT = 0.84, SQUARE = 2.7;
const skinFor = (x, y) => { const edge = K.edgeOf(BODY, TAIL_Z, x, y); return a => { const c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** SQUARE + Math.abs(s) ** SQUARE) ** (1 / SQUARE), u = c * WIDE, v = s * FLAT, l = Math.hypot(u, v), mid = x * u < 0 ? (Math.abs(x) - 0.2) * l / Math.abs(u) : 9; return Math.min(edge(Math.atan2(v, u)), mid) / (k * l); }; };
// ---- the whip, and the fork at its end
const WHIP = B.blended({ base: [[3.4, 0.2, 0.34, -0.22, 0.08, 2, 0.6, 2, 0.6], [TAIL_Z, 0.19, 0.36, -0.14, 0.12, 2, 0.6, 2, 0.6], [6.2, 0.155, 0.31, -0.05, 0.13, 2, 0.6, 2, 0.6], [7.8, 0.11, 0.235, 0.03, 0.135, 2, 0.6, 2, 0.6], [9.3, 0.082, 0.2, 0.065, 0.135, 2, 0.6, 2, 0.6], [9.95, 0.03, 0.16, 0.11, 0.135, 2, 0.6, 2, 0.6]] });
const FORK = { h: 1.05, cant: 52 * DEG, le0: 8.5, te0: 9.55, le1: 9.45, te1: 9.95, pivot: 9.15 };
const forkAt = s => tipped(F.finSections(s, [0.04, 0.15], FORK.cant, [[0, FORK.le0, FORK.te0, 0.05], [FORK.h, FORK.le1, FORK.te1, 0.05]]), FORK.h, { run: 0.2, lead: 0.2, trail: 0.03 });

const forkUV = (at, s) => (x, y, z) => uvTop(s * (3.6 + Math.max(0, at.up(x, y))), z - 2.6);          // (painted beside the engines on the sheet, where nothing else lies)
// ---- what moves on the wing: two straight hinge lines a side, no more than a hair in the skin
const hinge = (a, b, da, db) => { const za = RAY.te(a) - da, zb = RAY.te(b) - db; return { a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) }; };
const INNER = hinge(3.2, 4.55, 0.66, 0.6), OUTER = hinge(4.72, 6.15, 0.56, 0.4);
// ---- the thorns: a dart each, needle in front, with one long swept spine on its back; they lie on the shoulders in two rows. [x, z]
const THORNS = [[1.52, -1.75], [1.66, -0.2], [1.78, 1.35]], BONE = () => [0.795, 0.975], TL = 1.45;
function thorn(s, [x, z]) {
  const X = s * x, slope = (topY(z + 0.4, x) - topY(z - 0.4, x)) / 0.8, y0 = topY(z, x) + 0.055, tilt = Math.atan(slope), n = 8;
  const ring = (d, r, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.cos(a) * r, Math.sin(a) * r * k, d]; });
  const spine = [[-0.12, 0.3], [0.2, 0.52], [0.52, 0.66]], blade = side => K.surface([[-0.12, 0.05], [0.56, 0.05]].map(([d, h], i) => (i ? [[side * 0.004, 0.05, 0.62], [side * 0.003, 0.17, 0.665], [0, 0.29, 0.72]] : [[side * 0.012, 0.05, -0.2], [side * 0.008, 0.15, 0.24], [0, 0.29, 0.68]])), BONE, [side, 0.2, 0]);
  const g = K.merge([K.surface([ring(-TL / 2, 0.004), ring(-0.5, 0.028), ring(-0.2, 0.055), ring(0.15, 0.066), ring(0.52, 0.056), ring(0.68, 0.04)], BONE, null, [0, 0, 0]), K.surface([ring(0.68, 0.04), ring(0.6, 0.002)], K.DARK_UV, [0, 0, 1]), blade(1), blade(-1),
    ...[1, -1].map(q => K.surface([[[q * 0.05, -0.01, 0.3], [q * 0.05, -0.01, 0.62]], [[q * 0.19, -0.03, 0.56], [q * 0.19, -0.03, 0.66]]], BONE, [0, 1, 0]))]);
  g.rotateZ(-s * 0.12); g.rotateX(tilt); return { geo: g, at: [X, y0, z] };
}
const BAYS = [{ x0: -0.55, x1: 0.55, z0: -3.98, z1: -0.95, deep: 0.66, every: 0.8, pipes: 3, nz: 6 }, { x0: -0.55, x1: 0.55, z0: -0.83, z1: 3.49, deep: 0.8, every: 0.8, pipes: 3, nz: 6 }], inBay = ([x, y, z]) => [1, -1].map(s => ({ at: [s * x, y, z], bay: true, leave: [s * x, -1.6, z - 0.4] }));
const GUN = { x: -0.62, z: -4.7 }, BRAKE = { x: 0.95, z0: 0.6, z1: 2.1 };
const gunport = () => K.surface([[-0.46, 0.002], [-0.3, 0.011], [-0.05, 0.016], [0.14, 0.016]].map(([dz, w]) => [-w, 0, w].map(d => [GUN.x + d, topY(GUN.z + dz, GUN.x + d) + 0.008, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, dark = [], noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  const skin = sheets(far ? { zs: rowsOf(6, 5, 3), inner: 2, outer: 3 } : plain ? { zs: rowsOf(14, 9, 8), inner: 5, outer: 7 } : { zs: rowsOf(22, 17, 10), inner: 8, outer: 9 });
  yield;
  skin.push(...endWall(RAY, far ? [] : [1, -1].map(s => ({ x: s * ENGINE.x, y: ENGINE.y, rx: 0.42, ry: 0.28 })), far ? 9 : 81));
  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', at = wingAt(s);
    // ---- the outer wing, in two lengths, each with its elevon
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [JOINT, 4.4, 5.8, TIP_X] }).fixed);
    else for (const [name, spans, cut, drive, wicks] of [
      ['flaperon', [JOINT - 0.002, 3.2, 3.6, 4.1, 4.63], INNER, { pitch: -16 * DEG, roll: -s * 7 * DEG, flap: 13 * DEG, max: 26 * DEG }, 0],
      ['elevon', [4.63, 4.72, 5.2, 5.7, 6.15, ...tipSpans(TIP_X, 0.5)], OUTER, { pitch: -9 * DEG, roll: -s * 20 * DEG, flap: 4 * DEG, max: 28 * DEG }, 2]]) {
      const w = F.wingPanel({ sign: s, at, k: plain ? 9 : 18, spans, cut, wicks }), o = w.hinge.origin;
      skin.push(...w.fixed.map(g => relit(g, RAY))); relit(w.moving, RAY, [o.x, o.y, o.z]); F.mover(out, name + side, w.moving, o, w.hinge.axis, drive); yield;
    }
    // ---- the horn, and the pipe
    const it = hornPiece(s, { far, plain }); skin.push(it.skin); dark.push(it.inside);
    const kit = K.nozzle({ x: s * ENGINE.x, y: ENGINE.y, ...PIPE, pipeEnd: 3.9, tail: TAIL_Z, skin: skinFor(s * ENGINE.x, ENGINE.y), n: far ? 8 : 24, far });
    boxed([...kit.shell, kit.bore, kit.disc, ...kit.dark], s * ENGINE.x, ENGINE.y, { wide: WIDE, flat: FLAT, p: SQUARE });
    noz.push(...kit.shell); bores.push(kit.bore); discs.push(kit.disc); dark.push(...kit.dark);
    yield;
    // ---- the fork at the whip's end: each blade turns whole, together for the nose, against each other to turn
    const fa = forkAt(s), fk = K.flyingSurface({ at: fa, far, K: far ? 2 : 9, normal: fa.normal, rootWall: true, spans: far ? [0, FORK.h] : [0, 0.5, ...tipSpans(FORK.h, 0.2)], uvUp: forkUV(fa, s), uvDown: forkUV(fa, s) }), sw = K.swing(fk.fixed, [0, 0.135, FORK.pivot], [Math.sin(FORK.cant), s * Math.cos(FORK.cant), 0].map((v, i) => (i === 1 ? v : v)));
    F.mover(out, 'fork' + side, sw.moving, sw.hinge.origin, sw.hinge.axis, { pitch: -17 * DEG, yaw: s * 17 * DEG, max: 27 * DEG });
    if (far) continue;
    // ---- three thorns a side. Each is a piece of its own and is gone when it has flown: the hindmost left one first (`trait` is the share of the six that are away)
    if (!plain) THORNS.forEach((p, i) => { const t = thorn(s, p); F.mover(out, `thorn${i + 1}${side}`, t.geo, t.at, [1, 0, 0], { trait: -0.03, gone: 0.92 - (i * 2 + (s > 0 ? 0 : 1)) / 6, max: 0.03 }); });
    { const lampRow = x => [0.3, 0.34].map(c => { const st = RAY.at(x), q = K.mix3(st.le, st.te, c); return [s * q[0], q[1] + K.halfThick(st, c), q[2]]; }); lights.push(K.strip(lampRow(5.25), lampRow(5.7), [0, 1, 0])); }
    if (plain) continue;
    // the air brakes: a plate over each engine
    const b = K.airbrake({ x0: s * 0.46, x1: s * BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: uvTop, nx: 4 }); F.mover(out, 'brake' + side, b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); dark.push(b.well);
    for (const [z0, z1] of [[3.76, 4.72]]) skin.push(...door({ sign: s, x0: 0.36, x1: 1.02, z0, z1, body: BODY, uv: uvBottom, proud: 0.01 }));
    const sc = scoop({ x: s * 0.66, z: 2.55, long: 0.6, wide: 0.09, high: 0.055, skinY: topY, uv: uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
    // (it breathes through gills, as it should: five slits on each shoulder, in ink)
    for (let i = 0; i < 5; i++) dark.push(K.inked([{ uv: [uvTop(s * 1.0, 3.0 + i * 0.17), uvTop(s * 1.16, 3.05 + i * 0.17), uvTop(s * 1.36, 3.16 + i * 0.17)], w: 0.036, kind: 'slat' }]));
  }
  yield;
  skin.push(...B.skinOf(WHIP, far ? [3.4, TAIL_Z, 7.8, 9.95] : [3.4, 4.2, TAIL_Z, 5.6, 6.2, 7.0, 7.8, 8.6, 9.3, 9.7, 9.95], far ? 5 : plain ? 9 : 13));
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0 * WIDE, r1: PIPE.r1 * WIDE, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: TAIL_Z + 0.72, edge: 0.05, wide: 0.3, flat: FLAT / WIDE, p: SQUARE, uvTop, uvBottom });
    for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
    dark.push(gunport(), aerial('shark', 1.2, topY), K.blade(0, bottomY(-4.2, 0), -4.2, -1));
    if (!plain) dark.push(hatches([[0.62, 1.0, -3.4, -2.4], [2.05, 2.6, -0.6, 0.6]]), hatches([[0.75, 1.3, -2.6, -1.4]], -1));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.018, slant: 0.3, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = BAYS;

  const LE = RAY.le, TE = RAY.te, tip = [TIP_X - 0.05, RAY.at(TIP_X).le[1], TE(TIP_X) - 0.15], lamp = [6.55, RAY.at(6.55).le[1] + 0.02, LE(6.55) + 0.05];
  out.anchors = {
    eye: [0, HEAD[1] - 0.02, EYE_Z], head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 * WIDE / 0.66, flameFlat: 0.7,
    wingtipR: tip, wingtipL: [-tip[0], tip[1], tip[2]],
    lights: { right: lamp, left: [-lamp[0], lamp[1], lamp[2]], tail: [0, 0.135, 9.97], beacon: [0, topY(1.9, 0) + 0.05, 1.9] },
    mist: [{ wing: [[1.8, LE(1.8)], [3.4, LE(3.4)], [5.1, LE(5.1)], [6.4, LE(6.4)], [6.4, TE(6.4)], [4, TE(4)], [1.8, 3.6]], y: 0.35, rise: -0.05 }],
    gun: [GUN.x, topY(GUN.z, -GUN.x) + 0.01, GUN.z - 0.15],
    // the thorns where they lie, from the front pair back, the right one first
    trait: THORNS.flatMap(p => [1, -1].map(s => thorn(s, p).at)),
    rails: [...inBay([0.32, -0.08, -2.47]), ...inBay([0.27, 0.08, 1.27])],
  };
  const WING = [[1.9, LE(1.9)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [4.0, TE(4.0)], [1.9, TE(1.9)]], xs = [1.5, 1.9, 2.3, 2.8, 3.4, 4.1, 5.1, 6.1, 6.75, TIP_X];
  out.paint = {
    fus: z => (z > TAIL_Z ? { w: WHIP.sec(Math.min(z, 9.95)).w, yc: 0.13 } : { w: Math.min(BODY.fus(z).w, 1.9), yc: 0 }), NOSE_Z, TAIL_Z, WING, wingFull: [...xs.map(x => [x, LE(x)]), ...xs.slice().reverse().map(x => [x, TE(x)])],
    STAB: [[3.6, FORK.le0 - 2.6], [3.6 + FORK.h, FORK.le1 - 2.6], [3.6 + FORK.h, FORK.te1 - 2.6], [3.6, FORK.te0 - 2.6]], stabHinge: [[3.6, FORK.pivot - 2.6], [3.62, FORK.pivot - 2.6]],
    bends: [2.0, 3.8, 5.6, 6.95].map(x => [x, wingAt(1)(x).le[1]]),          // (for a wing man's own shade: src/foe-shade.js)
    TAIL: null, soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z + 0.2]), mark: { x: 3.75, z: 1.0, tx: 3.75, tz: 1.1 }, well: CAN.well(EYE_Z - 0.96, EYE_Z + 1.4, 0.045, 10),
    finish: 'smooth', radome: false,
    zones: [
      { kind: 'tiles', on: 'both', mirror: false, pts: [[-1.34, 4.72], [-0.98, 4.54], [-0.7, 4.72], [-0.36, 4.54], [0, 4.72], [0.36, 4.54], [0.7, 4.72], [0.98, 4.54], [1.34, 4.72], [1.36, 5.95], [-1.36, 5.95]], from: [0, 5.8] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.16, -5.95], [0.16, -5.95], [0.44, -4.7], [0.48, -4.1], [-0.48, -4.1], [-0.44, -4.7]] },
      { kind: 'soot', on: 'top', mirror: false, pts: [[GUN.x - 0.05, GUN.z - 0.4], [GUN.x + 0.05, GUN.z - 0.4], [GUN.x + 0.08, GUN.z + 0.8], [GUN.x - 0.08, GUN.z + 0.8]], from: [GUN.x, GUN.z - 0.4] },
    ],
    vents: [[1.2, 3.8, 'top', 0.3], [-1.2, 3.8, 'top', 0.3], [0.66, 3.1, 'top', 0.12], [-0.66, 3.1, 'top', 0.12]],
    more: [
      ...[INNER, OUTER].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[JOINT, LE(JOINT) + 0.12], [JOINT, TE(JOINT)]], mirror: true },
      { pts: [2.1, 2.6, 3.2, 4.0, 5.0, 6.0, 6.7].map(x => [x, LE(x) + 0.36]), mirror: true },                       // the front edge, one long piece that comes off
      { pts: [[0.62, -5.85], [1.0, -5.66], [1.5, -5.6]], mirror: true },                                              // where the horns are let into the brow
      { pts: [[2.0, -1.2], [2.8, -0.4], [2.8, 1.8], [2.0, 1.9]], closed: true, mirror: true }, { pts: [[3.3, 0.2], [4.3, 1.2], [4.3, 1.95], [3.3, 1.95]], closed: true, mirror: true },
      { pts: [[0.4, 2.3], [1.2, 2.3], [1.2, 4.2], [0.4, 4.2]], closed: true, mirror: true }, { pts: [[-1.9, -1.9], [1.9, -1.9]] }, { pts: [[-0.15, 7.0], [0.15, 7.0]] }, { pts: [[-0.12, 8.3], [0.12, 8.3]] },
    ],
  };
  return out;
}
export const build = K.whole(steps);
