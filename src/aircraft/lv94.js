// The LV-94 Levanter: an interceptor that runs ahead of its own thunder (its trait: CLAP). Won with 'clear-evensong'.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": a bow that is a straight edge and no point, flanks drawn with a ruler from there into the wing,
// and the outer third of each wing on a hinge: flat for the runway, hanging 52 degrees at speed, two talons that ride the shock it makes and keep it straight. So there is no fin at all. Over and
// between the two pipes the spine ends in the small bell of a rocket. The body and its mouth are lv94-body.js.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { boatTail } from './boattail.js';
import { petalled } from './pipes.js';
import { flatScreen, pane } from './panes.js';
import { door } from './ashwing.js';
import { aerial, vents } from './vents.js';
import { spread } from './blend.js';
import { AFT, BODY, ENGINE, HX, LE, LIP, NOSE_Z, ROCKET, TAIL_Z, TE, TIP_X, WY, bottomY, fus, shell, topY, wingAt } from './lv94-body.js';

const { DEG, lerp, clamp } = K, right = wingAt(1);
const PIPE = { y: ENGINE.y, start: 7.02, exit: 8.5, r0: 0.6, r1: 0.46, petals: 16 }, HANG = 52 * DEG;
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const ELEVON = hinge(1.82, 6.12, 3.2, 5.42), TALON = hinge(3.85, 5.72, 5.3, 6.93);
const CAN = flatScreen(K.hood({ topY, z0: -7.1, z1: -0.6, crown: [-4.55, 0.9], wide: [-4.95, 0.45], end: [-3.0, 0.77, 0.36], lean: 32, bend: 0.9, blunt: 0.75, tail: 0.3 }), { bowZ: -5.32, zF: -6.4, low: 0.09, high: 0.35, split: true });
const HEAD = [0, 0.675, -4.62], EYE = [0, 0.655, -4.95];
const BAY = { x0: -0.7, x1: 0.7, z0: -0.2, z1: 6.7, deep: 0.8 }, BRAKE = { x0: 0.46, x1: 1.0, z0: 1.3, z1: 2.9 }, GUN = { x: 0.62, z: -6.2 };

// the rocket's bell: thin, its wall flaring as a bell's does, three hoops round it, black inside
function bell(far) {
  const y = ROCKET.y, line = [[7.306, 0.10], [7.44, 0.105], [7.62, 0.14], [7.86, 0.178], [8.12, 0.202], [8.3, 0.21]], n = far ? 8 : 24, ring = (z, r) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }), C = [0, y, 7.7];
  const uv = (px, py, pz, v, u) => [0.05 + 0.4 * Math.abs(((u * 6) % 1) * 2 - 1), 0.34 + 0.3 * (pz - 7.2)], hoops = far ? [] : [7.7, 7.92, 8.14].map(z => { const r = K.lerp(0.155, 0.204, (z - 7.7) / 0.44); return K.surface([ring(z - 0.018, r - 0.004), ring(z - 0.012, r + 0.012), ring(z + 0.012, r + 0.014), ring(z + 0.018, r)], uv, null, C); });
  const shell = [K.surface(line.map(([z, r]) => ring(z, r)), uv, null, C), ...hoops, K.surface([ring(8.3, 0.21), ring(8.3, 0.193)], (px, py, pz, v, u) => [u * 7, 0.94], [0, 0, 1])];
  shell.push(K.surface([[8.3, 0.193], [8.12, 0.187], [7.9, 0.168], [7.7, 0.13]].map(([z, r]) => ring(z, r)), (px, py, pz, v, u) => [u * 7, lerp(0.97, 0.74, v)], null, C, true));          // (the bell's inside: baked pale, as a pipe's inner plates are)
  const bore = K.surface([[7.7, 0.13], [7.6, 0.11], [7.44, 0.07]].map(([z, r]) => ring(z, r)), (px, py, pz, v, u) => [u * 7, 0.4 + 0.6 * v], null, C, true), disc = new THREE.CircleGeometry(0.072, far ? 8 : 16); disc.translate(0, y, 7.45);
  return { shell, bore, disc };
}
export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: 0.545 } });
  const noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 9 : 13, pin = [s * HX, WY + 0.05, 0];
    // the inner wing with its elevon
    const inner = F.wingPanel({ sign: s, at, far, k, spans: far ? [1.05, 2.2, HX] : [1.05, 1.35, 1.55, 1.82, 2.2, 2.7, 3.2, HX], cut: ELEVON }); skin.push(...inner.fixed);
    if (inner.moving) { dark.push(...inner.dark); F.mover(out, 'elevon' + side, inner.moving, inner.hinge.origin, inner.hinge.axis, { pitch: -13 * DEG, roll: -s * 12 * DEG, flap: 8 * DEG, max: 26 * DEG }); }
    yield;
    // the talon: it hangs from the hinge, and carries a rudder of its own (hanging, that is what it is)
    const outer = F.wingPanel({ sign: s, at, far, k, spans: far ? [HX, 4.6, TIP_X] : [HX, 3.85, 4.4, 4.9, 5.3, 5.6, TIP_X], cut: TALON, rootWall: true, wicks: 2 }), hung = K.merge([...outer.fixed, ...outer.dark ?? []]); hung.translate(-pin[0], -pin[1], -pin[2]);
    F.mover(out, 'talon' + side, hung, pin, [0, 0, -s], { sweep: HANG, trait: HANG, max: HANG });
    if (outer.moving) F.mover(out, 'splitClaw' + side, outer.moving, outer.hinge.origin.clone().sub(new THREE.Vector3(...pin)), outer.hinge.axis, { yaw: s > 0 ? [0, -20 * DEG] : [20 * DEG, 0], roll: -s * 12 * DEG, pitch: -5 * DEG, max: 24 * DEG, parent: 'talon' + side });
    yield;
    if (!far) {
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 1.05, r: 0.24, out: 0.34, fine: 0.5, to: ELEVON.a - 0.05, K: 13, uvUp: F.up, uvDown: F.down })); yield;
      // the hinge's long knuckle, a hand thick
      skin.push(K.pod({ x: s * HX, y: WY, rx: 0.075, ry: 0.095, n: 9, stations: [[LE(HX) - 0.32, 0.03], [LE(HX) - 0.05, 0.62], [LE(HX) + 0.5, 1], [5.3, 1], [5.85, 0.66], [6.2, 0.05]], uvTop: F.uvTop, uvBottom: F.uvBottom }));
      const b = K.airbrake({ x0: s > 0 ? BRAKE.x0 : -BRAKE.x1, x1: s > 0 ? BRAKE.x1 : -BRAKE.x0, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop, nx: 3 });
      F.mover(out, 'brake' + side, b.moving, b.hinge.origin, b.hinge.axis, { brake: 46 * DEG, max: 52 * DEG }); if (!plain) dark.push(b.well);
      lights.push(F.bodyStrip(BODY, s, -8.2, -7.3, 0.8, 0.87));
      { const row = x => [0.3, 0.36].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(2.4), row(3.1), [0, 1, 0])); }
      if (!plain) {
        for (const x of [2.15, 2.9]) skin.push(...K.tracks({ sign: s, at, xs: [x], hinge: ELEVON.frac, long: 0.95, rx: 0.045, ry: 0.06, uv: F.uvBottom }));
        for (const [z0, z1] of [[3.2, 4.7], [4.75, 6.4]]) skin.push(...door({ sign: s, x0: 0.86, x1: 1.28, z0, z1, body: AFT, uv: F.uvBottom, proud: 0.01 }));
        dark.push(...vents({ x0: s * 0.72, x1: s * 1.02, z: 4.7, n: 7, gap: 0.11, deep: 0.05, skinY: topY }));
      }
    }
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: 6.0, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'broad', count: 12 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark); yield;
  }
  if (!far) {
    const tail = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: 8.05, edge: 0.04, wide: 0.3, uvTop: F.uvTop, uvBottom: F.uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(tail[i], 0.665, 0.975); skin.push(...tail);
  }
  const r = bell(far); noz.push(...r.shell); bores.push(r.bore); dark.push(K.flat(r.disc, 5, 0.5));          // (its own fire is the trait's: cold, it is a black hole)
  if (!far) {
    dark.push(...K.probes(BODY, [-8.7]), aerial('puck', -0.9, topY), K.blade(0, bottomY(-4.2, 0), -4.3, -1), gunport());
    // a dark slot across the flat of the chin, that it looks through: no wider than a hand
    if (!plain) dark.push(K.surface([[0.27, -7.42], [0.3, -7.36], [0.31, -7.27]].map(([x, z]) => [-1, -0.33, 0.33, 1].map(k => [k * -x, bottomY(z, x * k) - 0.006, z])), K.DARK_UV, [0, -1, 0]));
  }
  yield;
  const can = pane({ hood: CAN, bow: 0.036, post: 0.022, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: K.merge([c.seat, ...can.struts]), lights: K.merge(lights) });
  if (!far && !plain) out.bays = [BAY];

  const on = (s, p) => ({ on: s > 0 ? 'talonR' : 'talonL', at: p }), tip = s => on(s, [s * TIP_X, WY, TE(TIP_X) - 0.1]);
  out.sweepAt = [175, 350];                       // metres a second: when the talons begin to hang, and when they hang all the way (at a cruise of 260 they hang half way: it is known by them)
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[ENGINE.x, ENGINE.y, PIPE.exit - 0.12], [-ENGINE.x, ENGINE.y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66,
    trait: [[0, ROCKET.y, 8.36]],          // (the rocket's mouth: its fire is lit there, src/traits/lv94.js)
    wingtipR: tip(1), wingtipL: tip(-1),
    lights: { right: on(1, [TIP_X - 0.08, WY, LE(TIP_X) + 0.06]), left: on(-1, [-TIP_X + 0.08, WY, LE(TIP_X) + 0.06]), tail: [0, ENGINE.y, 8.07], beacon: [0, topY(0.4, 0) + 0.04, 0.4] },
    gun: [-GUN.x, bottomY(GUN.z, GUN.x) - 0.01, GUN.z - 0.1],
    rails: [[0.36, 4.95], [-0.36, 4.95], [0.33, 1.7], [-0.33, 1.7]].map(([x, z]) => ({ at: [x, bottomY(z, x) + (z > 3 ? 0.44 : 0.55), z], bay: true, leave: [x, bottomY(z, x) - 0.75, z - 0.4] })),
  };
  const rim = n => Array.from({ length: n + 1 }, (_, i) => lerp(-9.6, -2.1, i / n));
  out.paint = {
    bends: [[1.45, WY], [HX - 0.05, WY]],          // (a wing man's own shadow: the inner wing lies flat, and the talons hang below any sheet of it)
    fus, NOSE_Z, TAIL_Z, WING: [[1.45, LE(1.45)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [HX, TE(HX)], [1.45, TE(1.45)]], wingFull: [[1.1, LE(1.1)], [HX, LE(HX)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [HX, TE(HX)], [1.55, TE(1.55)], [1.1, TE(1.1)]],
    STAB: null, TAIL: null, soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z + 0.2]), mark: { x: 2.55, z: 3.2, tx: 2.5, tz: 3.7 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.35, 0.03, 10), finish: 'tiles', radome: false,
    tally: { from: -3.2, to: -1.8, at: z => [-0.42, topY(z, -0.42)] },
    zones: [
      // the edges that meet the air first are dark ceramic: the bow a hand deep, the flanks and the wing three fingers
      { kind: 'carbon', on: 'both', mirror: false, pts: [[-0.6, -9.8], [0.6, -9.8], [0.62, -9.38], [0.3, -9.3], [-0.3, -9.3], [-0.62, -9.38]] },
      { kind: 'carbon', on: 'both', pts: [...rim(10).map(z => [fus(z).w + 0.05, z]), ...rim(10).reverse().map(z => [fus(z).w - 0.07, z])] },
      { kind: 'carbon', on: 'both', pts: [[1.3, LE(1.3) - 0.1], [HX, LE(HX) - 0.1], [TIP_X, LE(TIP_X) - 0.1], [TIP_X, LE(TIP_X) + 0.13], [HX, LE(HX) + 0.17], [1.3, LE(1.3) + 0.2]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.5, 6.85], [-1.15, 6.55], [-0.75, 6.85], [-0.38, 6.55], [0, 6.85], [0.38, 6.55], [0.75, 6.85], [1.15, 6.55], [1.5, 6.85], [1.5, 8.2], [-1.5, 8.2]], from: [0, 8.2] },
    ],
    vents: [[0.87, 5.2, 'top', 0.26], [-0.87, 5.2, 'top', 0.26]],
    more: [
      ...[ELEVON, TALON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[HX, LE(HX)], [HX, TE(HX)]], mirror: true },
      { pts: [[BRAKE.x0, BRAKE.z0], [BRAKE.x1, BRAKE.z0], [BRAKE.x1, BRAKE.z1], [BRAKE.x0, BRAKE.z1]], closed: true, mirror: true },
      ...[-8.2, -7.1, -3.1, -0.9, 3.4].map(z => ({ pts: [[-fus(z).w, z], [fus(z).w, z]] })), { pts: [[0.86, 3.2], [1.28, 3.2], [1.28, 6.4], [0.86, 6.4]], closed: true, mirror: true },
      { pts: [[1.75, 0.6], [2.9, 3.0], [2.9, 4.9], [1.75, 5.4]], closed: true, mirror: true }, { pts: [[0.34, -0.6], [0.34, 6.4]], mirror: true },
    ],
  };
  return out;
}
// the gun: a slit in the flat of the chin on the left, square behind
const gunport = () => K.surface([[-0.42, 0.002], [-0.28, 0.011], [-0.05, 0.015], [0.12, 0.015]].map(([dz, w]) => [-w, 0, w].map(d => [-GUN.x + d, bottomY(GUN.z + dz, GUN.x - d) - 0.007, GUN.z + dz])), K.DARK_UV, [0, -1, 0]);
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
