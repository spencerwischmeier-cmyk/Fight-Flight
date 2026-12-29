// The BK-61 Bodkin: a dragonfly (its trait: SIDESTEP). The first of act 7.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": two pairs of long narrow wings, the front pair low and leaning forward, the hind pair high and
// leaning back, all four sprung from one short deep chest; and behind it nothing but a thin tail, the spine carried on over the pipe and five metres past it, with two small claspers at its end.
// Four wings that push together are why it can jump aside. They are bare metal, too thin to be painted, with a dark cell near each tip. The body and all its curves are bk61-body.js.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { aerial } from './vents.js';
import { spread } from './blend.js';
import { AFT, BODY, BOOM, CLASP, ENGINE, FORE, FRONT, HIND, LENGTHS, NOSE_Z, TAIL_Z, boomY, bottomY, claspAt, fus, shell, topY, wingAt } from './bk61-body.js';

const { DEG, lerp, clamp } = K;
const PIPE = { y: ENGINE.y, start: 2.68, exit: 3.95, r0: 0.5, r1: 0.385, petals: 14 };
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const FORE_FLAP = hinge(1.45, -1.88, 4.45, -2.66), HIND_FLAP = hinge(1.45, 1.98, 4.85, 3.02);
const CAN = K.hood({ topY: FORE.topY, z0: -6.7, z1: -2.0, crown: [-4.45, 0.9], wide: [-4.75, 0.43], end: [-3.0, 0.7, 0.32], lean: 30, bend: 0.9, blunt: 0.62, tail: 0.28 });
const HEAD = [0, 0.645, -4.6], EYE = [0, 0.625, -4.95], BOW_Z = -5.33;
const SUNK = [-2.75, 0.32], GUN = { x: 0.5, z: -4.1 }, BRAKE = { x: 0.3, z0: -0.75, z1: 0.55 };
const boomUV = (x, y, z) => (y > boomY(z) ? F.uvTop : F.uvBottom)(x, z);

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [0], y: ENGINE.y, r: 0.45 } });
  const lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', k = plain ? 8 : 13;
    for (const [W, name, H, spans, drive] of [
      [FRONT, 'foreplane', FORE_FLAP, [0.35, 0.7, 1.05, 1.45, 2.1, 2.8, 3.5, 4.0, 4.45, 4.75, 5.0, 5.16, 5.28, 5.36, FRONT.tip], { pitch: 12 * DEG, roll: -s * 13 * DEG, flap: 14 * DEG, trait: 16 * DEG, max: 27 * DEG }],
      [HIND, 'hindFlap', HIND_FLAP, [0.35, 0.7, 1.05, 1.45, 2.1, 2.8, 3.6, 4.3, 4.85, 5.2, 5.5, 5.7, 5.85, 5.94, HIND.tip], { pitch: -10 * DEG, roll: -s * 15 * DEG, flap: 14 * DEG, trait: 16 * DEG, max: 27 * DEG }]]) {
      const at = wingAt(s, W), p = F.wingPanel({ sign: s, at, spans: far ? [0.35, 1.4, 3.2, 4.8, W.tip] : spans, cut: H, k, far, wicks: 2 }); skin.push(...p.fixed);
      if (p.moving) { dark.push(...p.dark); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); }
      if (!far) { skin.push(...K.fillet({ body: W === FRONT ? FORE : BODY, at, normal: [0, 1, 0], from: 0.35, r: 0.18, out: 0.24, fine: 0.4, to: H.a - 0.04, K: 13, uvUp: F.up, uvDown: F.down })); }
      yield;
    }
    // the clasper turns whole
    const p = [s * (CLASP.foot[0] + 0.02), CLASP.foot[1] + 0.015, 8.75], c = K.flyingSurface({ at: claspAt(s), spans: far ? [0, 0.8, CLASP.reach] : [0, 0.25, 0.5, 0.75, 0.95, 1.12, 1.26, 1.37, CLASP.reach], normal: [-s * Math.sin(CLASP.lie), Math.cos(CLASP.lie), 0], K: far ? 2 : plain ? 6 : 11, rootWall: true, far, uvUp: F.up, uvDown: F.down });
    const g = K.merge(c.fixed); g.translate(-p[0], -p[1], -p[2]);
    F.mover(out, 'clasper' + side, g, p, [Math.cos(CLASP.lie), s * Math.sin(CLASP.lie), 0], { pitch: -13 * DEG, yaw: s * 15 * DEG, max: 26 * DEG });
    yield; if (far) continue;
    lights.push(F.bodyStrip(FORE, s, -6.0, -5.25, 0.8, 0.88));
    if (!plain) {
      for (const [W, H, x] of [[FRONT, FORE_FLAP, 2.9], [HIND, HIND_FLAP, 3.1]]) skin.push(...K.tracks({ sign: s, at: wingAt(s, W), xs: [x], hinge: H.frac, long: 0.5, rx: 0.026, ry: 0.036, uv: F.uvBottom }));
      skin.push(...door({ sign: s, x0: 0.05, x1: 0.46, z0: 1.6, z1: 2.75, body: AFT, uv: F.uvBottom, proud: 0.009 }));
      dark.push(K.inked([0, 0.1].map((q, i) => ({ uv: [F.uvTop(s * (0.46 + q), 0.75 + i * 0.1), F.uvTop(s * (0.46 + q), 1.4 + i * 0.1)], w: 0.034, kind: 'slat' }))));
    }
    yield;
  }
  // the tail: the spine carried on, thinner and thinner, in three lengths with a flush joint between them
  { const n = far ? 8 : plain ? 10 : 20, ring = ([z, a, b]) => Array.from({ length: n + 1 }, (_, i) => { const t = 2 * Math.PI * i / n; return [Math.cos(t) * a, boomY(z) + Math.sin(t) * b, z]; }), rows = far ? LENGTHS.filter((_, i) => i % 3 === 0 || i === LENGTHS.length - 1) : LENGTHS; skin.push(K.surface(rows.map(ring), boomUV, null, [0, 0.45, 5])); }
  const nk = K.nozzle({ x: 0, ...PIPE, pipeEnd: 1.6, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: 0, ...PIPE, kind: 'fluted', count: 15 });
  dark.push(...nz.dark); yield;
  if (!far) {
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop }); F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(FORE, [-7.15]), aerial('mast', 1.35, topY), K.blade(0, bottomY(-4.9, 0), -4.9, -1), gunport());
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.02, slant: 0.22, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });

  const end = (W, s) => [s * W.tip, W.rise(W.tip), W.le(W.tip) + 0.05], edge = (f, x0, x1, n, d = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, f(x) + d]; });
  const leaf = (W, x0, x1, d = 0) => [...edge(W.le, x0, x1, 14, -d), ...edge(W.te, x0, x1, 14, d).reverse()], cell = (W, a, b) => [...edge(W.le, a, b, 5, -0.03), ...edge(x => lerp(W.le(x), W.te(x), 0.3), a, b, 5).reverse()];
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE.y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66, wingtipR: end(HIND, 1), wingtipL: end(HIND, -1),
    trait: [[FRONT, 1], [FRONT, -1], [HIND, 1], [HIND, -1]].map(([W, s]) => end(W, s)),          // (the ends of its four wings: front right, front left, hind right, hind left)
    lights: { right: [5.55, HIND.rise(5.55), HIND.le(5.55) + 0.05], left: [-5.55, HIND.rise(5.55), HIND.le(5.55) + 0.05], tail: [0, boomY(BOOM.end), BOOM.end], beacon: [0, topY(-1.2, 0) + 0.04, -1.2] },
    mist: [FRONT, HIND].map(W => ({ wing: [...edge(W.le, 1.0, W.tip - 0.4, 3), ...edge(W.te, 1.0, W.tip - 0.4, 2).reverse()], y: W.rise(1), rise: W.rise(2) - W.rise(1) })),
    gun: [-GUN.x, FORE.topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1],
    rails: SUNK.map((z, i) => [i ? -0.002 : 0.002, bottomY(z, 0) + 0.13, z]), stores: ['short', 'short'],          // (two missiles half sunk in the belly, one behind the other)
  };
  out.paint = {
    bends: [0.98, 3.0, FRONT.tip - 0.05].map(x => [x, FRONT.rise(x)]),          // (where its wing bends: a wing man's own shadow follows it, foe-shade.js)
    fus, NOSE_Z, TAIL_Z, WING: [[0.98, FRONT.le(0.98)], [FRONT.tip, FRONT.le(FRONT.tip) - 0.2], [FRONT.tip, FRONT.te(FRONT.tip)], [3.2, FRONT.te(3.2)], [0.98, FRONT.te(0.98)]], wingFull: leaf(FRONT, 0.7, FRONT.tip),
    STAB: [[0.9, HIND.le(0.9)], [HIND.tip, HIND.le(HIND.tip) - 0.2], [HIND.tip, HIND.te(HIND.tip)], [0.9, HIND.te(0.9)]], stabHinge: [[HIND_FLAP.a, HIND_FLAP.za], [HIND_FLAP.b, HIND_FLAP.zb]], TAIL: null, soot: [[0, TAIL_Z + 0.2]],
    mark: { x: 3.1, z: 1.95, tx: 3.1, tz: 1.98 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.35, 0.03, 10), finish: 'smooth', radome: -7.0, tally: { from: -4.6, to: -3.2, at: z => { const x = -(CAN.at(z).w + 0.1); return [x, FORE.topY(z, x)]; } },
    zones: [
      // the four wings: bare titanium, coloured in a furnace as a dragonfly's shimmer, blue by the root, violet, straw, grey at the end; and in each, near the end, the dark cell where its lamps and feelers are
      ...[FRONT, HIND].flatMap(W => [{ kind: 'titanium', on: 'both', from: [0.2, W.te(1) - 0.3], pts: leaf(W, 1.02, W.tip, 0.05) }, { kind: 'carbon', on: 'both', pts: cell(W, W.tip * 0.79, W.tip * 0.93) }]),
      // under the tail, where the fire goes by: tiles, sooted
      { kind: 'tiles', on: 'bottom', mirror: false, pts: [[-0.27, 2.95], [0.27, 2.95], [0.27, 4], [0.2, 7.2], [0, 7.6], [-0.2, 7.2], [-0.27, 4]] }, { kind: 'soot', on: 'bottom', mirror: false, from: [0, 3.6], pts: [[-0.27, 3.6], [0.27, 3.6], [0.2, 7.4], [-0.2, 7.4]] },
      { kind: 'titanium', on: 'both', from: [0, 3.0], pts: [[0.2, 2.78], [0.3, 2.66], [0.42, 2.78], [0.54, 2.66], [0.7, 2.78], [0.7, 4.2], [0.3, 4.2], [0.3, 5.2], [0.28, 5.2], [0.28, 2.95], [0.2, 2.95]] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.1, -7.1], [0.1, -7.1], [0.38, -6.0], [0.42, -5.45], [-0.42, -5.45], [-0.38, -6.0]] },
    ],
    more: [
      ...[FORE_FLAP, HIND_FLAP].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: leaf(HIND, 0.9, HIND.tip), closed: true, mirror: true },
      ...[FRONT, HIND].flatMap(W => [0.2, 0.52].map(c => ({ pts: edge(x => lerp(W.le(x), W.te(x), c), 1.1, W.tip * 0.95, 10), mirror: true }))),
      ...[FRONT, HIND].flatMap(W => [1.45, 2.4, 3.4].map(x => ({ pts: [[x, W.le(x)], [x + 0.12, lerp(W.le(x), W.te(x), 0.52)]], mirror: true }))),
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true }, ...[-3.3, 0.9].map(z => ({ pts: [[-fus(z).w, z], [fus(z).w, z]] })), ...[4.9, 7.0].map(z => ({ pts: [[-0.25, z], [0.25, z]] })),
    ],
  };
  return out;
}
// the gun fires through a slit in the left shoulder, flush with it: pointed ahead, square behind
const gunport = () => K.surface([[-0.42, 0.002], [-0.28, 0.01], [-0.05, 0.014], [0.12, 0.014]].map(([dz, w]) => [-w, 0, w].map(d => [-GUN.x + d, FORE.topY(GUN.z + dz, GUN.x - d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
