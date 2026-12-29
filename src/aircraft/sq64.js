// The SQ-64 Squall: the arsenal (its trait: SALVO). The third of act 7.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": an albatross: the longest and thinnest wing of all, held by a strut a side, so that from ahead there
// is a triangle of sky under each; and a back as flat as a deck with twelve square doors in two rows. A blunt round head, a wide low vee for a tail, the fire out of two flat slots under its
// root. The air goes in at the front of two sponsons low on the flanks, which carry the wheels and the struts as well. The body and all its curves are sq64-body.js.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { boxed, lips } from './slot.js';
import { door } from './ashwing.js';
import { aerial } from './vents.js';
import { spread } from './blend.js';
import { BACK_Y, BODY, ENGINE, LE, NOSE_Z, SPONSON, STRUT, TAIL_Z, TE, TIP_X, VEE, bottomY, fus, shell, topY, veeAt, wingAt, wingY } from './sq64-body.js';

const { DEG, lerp, clamp, mix3 } = K, under = K.under(wingAt(1));
const EXIT = 6.95, WIDE = 0.96, FLAT = 0.42, PIPE = { y: ENGINE.y, start: 5.8, exit: EXIT, r0: 0.5, r1: 0.42, petals: 10 };
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const FLAP = hinge(1.55, 0.1, 3.9, 0.1), AILERON = hinge(4.45, 0.2, 6.0, 0.62), RUDDER = { a: 0.35, b: 2.45, frac: st => 1 - lerp(0.62, 0.34, st.s / VEE.reach) / K.chordOf(st) };
const CAN = K.hood({ topY, z0: -7.9, z1: -2.9, crown: [-5.8, 0.98], wide: [-6.1, 0.52], end: [-4.4, 0.77, 0.42], lean: 28, bend: 0.9, blunt: 0.8, tail: 0.4 });
const HEAD = [0, 0.71, -6.0], EYE = [0, 0.69, -6.35], BOW_Z = -6.72;
// the twelve doors: two rows of six, each a square hinged on its outer edge
const DOOR = { x0: 0.07, x1: 0.83, long: 0.92, zs: Array.from({ length: 6 }, (_, i) => -2.5 + i * 1.12) }, BAY = { x0: -0.72, x1: 0.72, z0: -2.95, z1: 4.0, deep: 0.84 }, BRAKE = { x0: 0.18, x1: 0.62, z0: 4.5, z1: 5.6 };

function sponson(sign, far) {
  const { centre, half, lip: L, end } = SPONSON;
  return K.intake({ join: far ? null : { body: BODY, inner: 180, r: 0.14 }, sign, centre, half, square: 0.62, lean: 0.03, rakeFrom: [0.95, -0.06], rake: [0.35, 0.55], uv: F.uvBottom, n: far ? 6 : 24, probe: far ? 0 : 6,
    outer: far ? [[end, 0.05, 0], [L, 0.98, 1]] : [[end, 0.03, 0], [3.3, 0.42, 0], [2.0, 0.82, 0], [0.4, 1.02, 0], [-1.3, 1.04, 0.5], [L + 0.12, 1.0, 1], [L + 0.02, 0.98, 1], [L, 0.955, 1], [L + 0.03, 0.92, 1], [L + 0.2, 0.9, 0.95]],
    duct: far ? [[L + 0.02, 0.93, 1], [L + 0.1, 0.03, 1]] : [[L + 0.2, 0.9, 0.95], [-2.0, 0.86, 0.5], [-1.3, 0.78, 0.2], [-0.6, 0.6, 0], [-0.5, 0.03, 0]] });
}
// a strut: thin, streamlined, swelling a little into what it holds at either end
const strutAt = sign => t => { const { from: a, to: b, chord } = STRUT, yb = under(b[2], b[0]) + 0.04, x = lerp(a[0], b[0], t), y = lerp(a[1], yb, t), z = lerp(a[2], b[2], t), swell = 1 + 0.55 * (Math.max(0, 1 - t / 0.12) ** 2 + Math.max(0, (t - 0.88) / 0.12) ** 2), c = lerp(chord[0], chord[1], t) * swell / 2; return { le: [sign * x, y, z - c], te: [sign * x, y, z + c], t: 0.1 * swell, s: t }; };

export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: PIPE.r0 * WIDE * 0.9, ry: PIPE.r0 * FLAT * 0.9 } });
  const noz = [], bores = [], discs = [], lights = [], caps = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 8 : 13;
    const piece = (name, spans, cut, drive, wicks = 0) => { const p = F.wingPanel({ sign: s, at, spans, cut, k, wicks, far }); skin.push(...p.fixed); if (p.moving) { dark.push(...p.dark); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); } };
    piece('flap', far ? [0.5, 2.6, 4.15] : [0.5, 0.85, 1.2, 1.55, 2.1, 2.7, 3.3, 3.9, 4.15], FLAP, { flap: 28 * DEG, brake: 8 * DEG, max: 34 * DEG }); yield;
    piece('aileron', far ? [4.15, 5.6, 6.5, TIP_X] : [4.15, 4.45, 5.0, 5.5, 6.0, 6.3, 6.6, 6.85, 7.02, 7.12, TIP_X], AILERON, { roll: -s * 18 * DEG, flap: 6 * DEG, brake: -14 * DEG, max: 26 * DEG }, 3); yield;
    if (!far) { skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.5, r: 0.14, out: 0.26, fine: 0.4, to: FLAP.a - 0.05, K: 13, uvUp: F.up, uvDown: F.down })); yield; }
    // the vee: each blade with its rudder
    { const v = veeAt(s), n = veeAt.normal(s), p = K.flyingSurface({ at: v, spans: far ? [-0.1, 1.5, VEE.reach] : [-0.1, 0.35, 1.0, 1.7, 2.45, 2.65, 2.8, 2.92, VEE.reach], cut: RUDDER, normal: n, K: far ? 2 : plain ? 7 : 12, far, wicks: 2, uvUp: F.up, uvDown: F.down }); skin.push(...p.fixed);
      if (p.moving) { if (s < 0) p.hinge.axis.negate(); dark.push(...p.dark); F.mover(out, 'ruddervator' + side, p.moving, p.hinge.origin, p.hinge.axis, { pitch: -21 * DEG, yaw: s * 19 * DEG, max: 32 * DEG }); }
      if (!far) skin.push(...K.fillet({ body: BODY, at: v, normal: n, from: -0.1, r: 0.16, out: 0.2, fine: 0.4, to: RUDDER.a - 0.04, K: 12, uvUp: F.up, uvDown: F.down })); }
    yield;
    const it = sponson(s, far); skin.push(it.skin); dark.push(it.inside); yield;
    { const d = [STRUT.to[0] - STRUT.from[0], 0.95], l = Math.hypot(...d); skin.push(...K.foil((far ? [0, 1] : [0, 0.05, 0.12, 0.35, 0.65, 0.88, 0.95, 1]).map(strutAt(s)), [-s * d[1] / l, d[0] / l, 0], F.up, F.down, () => 0, () => 1, far ? 2 : plain ? 5 : 9)); }
    yield;
    const nz = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: 4.9, n: far ? 8 : 20, far }); boxed([...nz.shell, nz.bore, nz.disc, ...nz.dark], s * ENGINE.x, ENGINE.y, { wide: WIDE, flat: FLAT });
    if (!far) skin.push(...lips({ body: BODY, sign: s, x: ENGINE.x, y: ENGINE.y, half: 0.52, h: PIPE.r1 * FLAT, z0: TAIL_Z, over: 7.1, under: 7.55, point: 0.3, uvTop: F.uvTop, uvBottom: F.uvBottom }));
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark); yield;
    if (far) continue;
    // its six doors, one piece on one hinge line; under them the wells
    const panels = [], o = [s * DOOR.x1, topY(0, DOOR.x1), 0];
    for (const z0 of DOOR.zs) { const rows = [0, 0.5, 1].map(t => [0, 0.5, 1].map(u => { const x = s * lerp(DOOR.x0, DOOR.x1, u), z = z0 + DOOR.long * t; return [x, topY(z, x), z]; })), d = F.door(rows, [0, 1, 0], F.up, o, { lift: 0 }); panels.push(d.panel); if (!plain) dark.push(d.well);
      if (!plain) for (const [dx, dz] of [[-0.18, -0.21], [0.18, -0.21], [-0.18, 0.21], [0.18, 0.21]]) { const x = s * (lerp(DOOR.x0, DOOR.x1, 0.5) + dx), z = z0 + DOOR.long / 2 + dz, y = topY(z, x) - 0.2, ring = (r, h) => Array.from({ length: 10 }, (_, i) => { const a = 2 * Math.PI * i / 9; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; }); caps.push(K.surface([ring(0.118, 0), ring(0.09, 0.07), ring(0.004, 0.1)], () => [0.795, 0.975], [0, 1, 0])); } }
    F.mover(out, 'doors' + side, K.merge(panels), o, [0, 0, -s], { trait: 84 * DEG, max: 86 * DEG });
    const b = K.airbrake({ x0: s > 0 ? BRAKE.x0 : -BRAKE.x1, x1: s > 0 ? BRAKE.x1 : -BRAKE.x0, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop, nx: 3 }); F.mover(out, 'brake' + side, b.moving, b.hinge.origin, b.hinge.axis, { brake: 48 * DEG, max: 54 * DEG }); if (!plain) dark.push(b.well);
    lights.push(F.bodyStrip(BODY, s, -5.3, -4.4, 0.9, 0.95));
    { const row = x => [0.28, 0.36].map(c => { const st = at(x), p = mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(5.0), row(5.6), [0, 1, 0])); }
    if (!plain) {
      for (const [x, h] of [[2.1, FLAP], [3.3, FLAP], [5.2, AILERON]]) skin.push(...K.tracks({ sign: s, at, xs: [x], hinge: h.frac, long: 0.6, rx: 0.035, ry: 0.05, uv: F.uvBottom }));
      skin.push(...door({ sign: s, x0: 0.1, x1: 0.62, z0: 5.25, z1: 6.2, body: BODY, uv: F.uvBottom, proud: 0.009 }));
    }
    yield;
  }
  // the noses of the missiles, four under each door. They lie a hand deep under the skin and rise with the doors: a turn of a sixth of a degree about a hinge sixty metres ahead
  if (caps.length) { const g = K.merge(caps); g.translate(0, -BACK_Y, 60); F.mover(out, 'caps', g, [0, BACK_Y, -60], [-1, 0, 0], { trait: 0.0035, max: 0.0035 }); }
  if (!far) dark.push(...K.probes(BODY, [-7.9], 0.8), aerial('puck', -3.1, topY), K.blade(0, bottomY(-5.6, 0), -5.6, -1), ...K.muzzle({ x: 0.5, y: bottomY(-7.1, 0.5) - 0.02, z: -7.2, skinY: bottomY, up: -1 }));
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.024, slant: 0.2, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = [BAY];

  const tip = s => [s * TIP_X, wingY(TIP_X), TE(TIP_X) - 0.04], edge = (f, x0, x1, n, d = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, f(x) + d]; }), v = q => veeAt(1)(q), xz = p => [p[0], p[2]];
  out.anchors = {
    eye: EYE, head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, EXIT - 0.1]), flameWide: PIPE.r0 * 0.94 / 0.66, flameFlat: 0.5, wingtipR: tip(1), wingtipL: tip(-1),
    trait: DOOR.zs.flatMap(z => [1, -1].map(s => [s * (DOOR.x0 + DOOR.x1) / 2, BACK_Y + 0.05, z + DOOR.long / 2])),          // (the middles of its twelve doors, front pair first, right then left)
    lights: { right: [6.9, wingY(6.9), LE(6.9) + 0.04], left: [-6.9, wingY(6.9), LE(6.9) + 0.04], tail: [0, ENGINE.y, 7.45], beacon: [0, topY(4.35, 0) + 0.04, 4.35] },
    mist: [{ wing: [...edge(LE, 1.2, 6.4, 4), ...edge(TE, 1.2, 6.4, 3).reverse()], y: wingY(1.2), rise: 0.03 }],
    gun: [0.5, bottomY(-7.25, 0.5) - 0.02, -7.3],
    rails: [[0.36, 2.52], [-0.36, 2.52], [0.33, -0.78], [-0.33, -0.78]].map(([x, z]) => ({ at: [x, bottomY(z, x) + (z > 1 ? 0.56 : 0.63), z], bay: true, leave: [x, bottomY(z, x) - 0.75, z - 0.4] })),
  };
  out.paint = {
    bends: [1.2, 4.6, 6.4, TIP_X - 0.05].map(x => [x, wingY(x)]),          // (where its wing bends: a wing man's own shadow follows it, foe-shade.js)
    fus, NOSE_Z, TAIL_Z, WING: [[1.2, LE(1.2)], [TIP_X, LE(TIP_X) - 0.9], [TIP_X, TE(TIP_X)], [3.4, TE(3.4)], [1.2, TE(1.2)]], wingFull: [...edge(LE, 0.9, TIP_X, 14), ...edge(TE, 0.9, TIP_X, 14).reverse()],
    STAB: [xz(v(0.1).le), xz(v(VEE.reach).le), xz(v(VEE.reach).te), xz(v(0.1).te)], stabHinge: [RUDDER.a, RUDDER.b].map(q => { const st = v(q); return xz(mix3(st.le, st.te, RUDDER.frac(st))); }), TAIL: null, soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z + 0.3]),
    mark: { x: 3.7, z: -0.12, tx: 3.7, tz: -0.1 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.4, 0.03, 10), finish: 'plain', radome: -8.0, tally: { from: -5.4, to: -3.9, at: z => { const x = -(CAN.at(z).w + 0.12); return [x, topY(z, x)]; } },
    zones: [
      { kind: 'titanium', on: 'both', mirror: false, from: [0, 6.6], pts: [[-1.05, 6.0], [1.05, 6.0], [1.05, 7.6], [0.2, 7.6], [0.2, 9.6], [-0.2, 9.6], [-0.2, 7.6], [-1.05, 7.6]] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.16, -8.2], [0.16, -8.2], [0.48, -7.4], [0.52, -6.8], [-0.52, -6.8], [-0.48, -7.4]] },
      { kind: 'carbon', on: 'both', pts: [...edge(LE, 6.05, TIP_X, 8, -0.06), ...edge(TE, 6.3, TIP_X, 8, 0.06).reverse()] },          // (black ends to the wings: they last longest)
      // walkways either side of the doors, for whoever loads them
      { kind: 'walk', on: 'top', pts: [[0.87, -2.6], [1.05, -2.6], [1.05, 4.2], [0.87, 4.2]] },
    ],
    // the doors: a dark line round each, a ring of soot where the last salvo went out, and its number as bars, one to six, beside the row
    strokes: (g, isTop, R) => {
      if (!isTop) return; DOOR.zs.forEach((z, i) => { for (const s of [1, -1]) {
        const x = s * (DOOR.x0 + DOOR.x1) / 2, zc = z + DOOR.long / 2, w = (DOOR.x1 - DOOR.x0) / 2, gr = g.createRadialGradient(x, zc, 0.2, x, zc, 0.85); gr.addColorStop(0, 'rgba(24,22,20,0)'); gr.addColorStop(0.5, `rgba(24,22,20,${(0.16 + 0.12 * R()).toFixed(2)})`); gr.addColorStop(1, 'rgba(24,22,20,0)'); g.fillStyle = gr; g.fillRect(x - 0.9, zc - 0.9, 1.8, 1.8);
        g.strokeStyle = 'rgba(196,120,44,0.75)'; g.lineWidth = 0.022; g.strokeRect(x - w + 0.055, z + 0.055, 2 * w - 0.11, DOOR.long - 0.11);
        g.fillStyle = 'rgba(34,36,40,0.8)'; for (let b = 0; b <= i; b++) g.fillRect(x + s * (w - 0.17) - 0.045, z + 0.13 + b * 0.055, 0.09, 0.028);
      } });
    },
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[4.15, LE(4.15)], [4.15, TE(4.15)]], mirror: true },
      ...[0.18, 0.5].map(q => ({ pts: edge(x => lerp(LE(x), TE(x), q), 1.3, 6.6, 10), mirror: true })), ...[2.2, 3.1, 5.3].map(x => ({ pts: [[x, LE(x)], [x, lerp(LE(x), TE(x), 0.5)]], mirror: true })),
      ...[-5.2, -3.3, 4.35].map(z => ({ pts: [[-fus(z).w, z], [fus(z).w, z]] })), { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true, mirror: true },
      { pts: [[0.5, -6.9], [0.78, -6.3], [0.84, -5.4], [0.62, -5.4]], closed: true, mirror: true },
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
