// The BR-83 Bradawl: a gun with an aircraft round it (its trait: BOLT). Won with 'clear-old-patience'.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": the bow is split into two thin blades, five metres of daylight between them, and in the throat of
// that fork is the muzzle of the gun that is its backbone: nine coils stand out of the back in a row, copper on graphite, and its tail comes out between the pipes. Small cropped wings, and four
// feathers behind in a cross, as on a bolt: the upper pair long, the lower short. The body, the fork and the mouths are br83-body.js.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { boatTail } from './boattail.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { aerial } from './vents.js';
import { ductUV } from './duct-look.js';
import { spread } from './blend.js';
import { AFT, BODY, ENGINE, FORE, FORK, GUN, LE, NOSE_Z, SLOT, TAIL_Z, TE, TIP_X, WALL, bottomY, fus, shell, topY, wallUV, wingAt, wingY } from './br83-body.js';

const { DEG, lerp, clamp } = K;
const PIPE = { y: ENGINE.y, start: 7.35, exit: 8.7, r0: 0.57, r1: 0.43, petals: 16 };
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const FLAP = hinge(1.75, 4.4, 3.05, 4.32), AILERON = hinge(3.3, 4.32, 4.6, 4.28);
const CAN = K.hood({ topY, z0: -5.05, z1: 0.2, crown: [-3.05, 0.9], wide: [-3.4, 0.44], end: [-1.6, 0.73, 0.35], lean: 31, bend: 0.9, blunt: 0.65, tail: 0.32 });
const HEAD = [0, 0.645, -3.4], EYE = [0, 0.625, -3.75], BOW_Z = -4.12;
// four feathers, as on a bolt: where each stands, how it lies, how long it is, and its edges: [front at the foot, back at the foot, front at the tip, back at the tip]
const FEATHERS = [{ name: 'feather', lie: 42 * DEG, foot: [1.12, 0.3], reach: 2.4, z: [5.2, 7.9, 8.0, 8.95], pivot: 7.0 }, { name: 'spur', lie: -40 * DEG, foot: [1.14, -0.26], reach: 1.12, z: [5.7, 7.8, 7.15, 8.2], pivot: 7.0 }];
const featherAt = (sign, f) => s => { const t = s / f.reach, c = Math.cos(f.lie), q = Math.sin(f.lie), x = sign * (f.foot[0] + s * c), y = f.foot[1] + s * q, st = { le: [x, y, lerp(f.z[0], f.z[2], t)], te: [x, y, lerp(f.z[1], f.z[3], t)], s }; st.t = Math.max(0.028, K.chordOf(st) * lerp(0.05, 0.036, t)); return st; };
const BAY = { x0: -0.62, x1: 0.62, z0: -1.1, z1: 5.85, deep: 0.74 }, GILL = { x0: 0.52, x1: 1.02, z0: 0.5, z1: 3.1 }, COILS = Array.from({ length: 9 }, (_, i) => -0.45 + i * 0.79), RING = GUN.r * 1.06;

const circle = (y, z, r, n, x = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
// the throat of the fork: a wall across it, and out of the wall the barrel's end, thick-lipped, with the dark behind
function muzzle(far) {
  const y = MUZZLE.y, n = far ? 10 : 20, z = FORK, uv = wallUV(F.uvTop), w = SLOT(z) + 0.004, wall = [], skin = [];
  const rim = Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)), x = c / m * w, yt = topY(z, x), yb = FORE.bottomY(z, x); return [x, s >= 0 ? lerp(y, yt, s / m) : lerp(y, yb, -s / m), z]; });
  skin.push(K.surface([rim, circle(y, z - 0.03, 0.16, n)], uv, [0, 0, -1]));
  skin.push(K.surface([circle(y, z - 0.03, 0.16, n), circle(y, z - 0.12, 0.135, n), circle(y, z - 0.42, 0.125, n), circle(y, z - 0.44, 0.15, n), circle(y, z - 0.6, 0.15, n), circle(y, z - 0.62, 0.135, n), circle(y, z - 0.615, 0.085, n)], uv, null, [0, y, z - 0.3], false, 5));
  return { skin, dark: [K.surface([circle(y, z - 0.615, 0.085, n), circle(y, z - 0.3, 0.08, n), circle(y, z + 0.4, 0.07, n), circle(y, z + 0.5, 0.004, n)], far || K.GRADE.plain ? K.DARK_UV : ductUV([0, 0.3, 1, 1.1]), null, [0, y, z], true)] };
}
const MUZZLE = { y: -0.03 };
// a coil: a band round the gun's back, two centimetres of shoulder and then the winding; its copper and its shoulders are paint (`strokes`)
const coil = z => { const a0 = 20 * DEG, n = 12, arc = (dz, r) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, Math.PI - a0, i / n); return [Math.cos(a) * r, GUN.y + Math.sin(a) * r, z + dz]; }), R = RING; return K.surface([arc(-0.2, R - 0.03), arc(-0.18, R + 0.03), arc(-0.12, R + 0.046), arc(0.12, R + 0.046), arc(0.18, R + 0.03), arc(0.2, R - 0.03)], F.up, [0, 1, 0]); };
// the gun's tail: a tube between the pipes with two collars and a slotted end, that takes up the kick
function tail(far) {
  const y = 0.1, n = far ? 8 : 16, line = [[7.2, 0.2], [7.9, 0.19], [8.3, 0.165], [8.34, 0.19], [8.46, 0.19], [8.5, 0.16], [9.0, 0.155], [9.04, 0.18], [9.32, 0.18], [9.36, 0.165], [9.355, 0.11]], uv = (x, py, z) => F.uvTop(x * 0.8, z);
  return { skin: [K.surface(line.map(([z, r]) => circle(y, z, r, n)), uv, null, [0, y, 8.3], false, 8)], dark: [K.surface([circle(y, 9.355, 0.11, n), circle(y, 8.9, 0.1, n), circle(y, 8.7, 0.004, n)], far ? K.DARK_UV : K.SOOT_UV, null, [0, y, 9], true)] };
}
export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [ENGINE.x, -ENGINE.x], y: ENGINE.y, r: 0.52 } });
  const noz = [], bores = [], discs = [], lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 9 : 13;
    const piece = (name, spans, cut, drive, wicks = 0) => { const p = F.wingPanel({ sign: s, at, spans, cut, k, wicks, far }); skin.push(...p.fixed); if (p.moving) { dark.push(...p.dark); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); } };
    piece('flap', far ? [1.0, 1.95, 3.18] : [1.0, 1.25, 1.5, 1.75, 1.95, 2.5, 3.05, 3.18], FLAP, { flap: 28 * DEG, max: 32 * DEG }); yield;
    piece('aileron', far ? [3.18, TIP_X] : [3.18, 3.3, 3.9, 4.6, TIP_X], AILERON, { roll: -s * 20 * DEG, flap: 7 * DEG, max: 26 * DEG }, 2); yield;
    if (!far) { skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 1.0, r: 0.2, out: 0.28, fine: 0.5, to: FLAP.a - 0.05, K: 13, uvUp: F.up, uvDown: F.down })); yield; }
    // the feathers turn whole
    for (const f of FEATHERS) {
      const up = f.lie > 0 ? 1 : -1, n = [-s * Math.sin(f.lie), Math.cos(f.lie), 0], o = 0.12, p = [s * (f.foot[0] + o * Math.cos(f.lie)), f.foot[1] + o * Math.sin(f.lie), f.pivot];
      F.mover(out, f.name + side, F.allMoving({ at: featherAt(s, f), spans: far ? [0.1, f.reach] : [0.1, 0.3, f.reach * 0.6, f.reach - 0.12, f.reach], pivot: p, far, normal: n }), p, [Math.cos(f.lie), s * Math.sin(f.lie), 0], { pitch: -14 * DEG, yaw: up * s * 12 * DEG, roll: -s * 4 * DEG, max: 24 * DEG });
      // each stands on a slim shoulder that carries its spindle
      if (!far) skin.push(K.pod({ x: s * (f.foot[0] + 0.03), y: f.foot[1] - up * 0.03, rx: 0.17, ry: 0.13, n: 10, stations: [[f.z[0] - 0.5, 0.03], [f.z[0] + 0.1, 0.55], [f.pivot - 0.5, 0.95], [f.pivot + 0.2, 1], [f.z[1] - 0.1, 0.6], [f.z[1] + 0.25, 0.05]], uvTop: F.uvTop, uvBottom: F.uvBottom }));
    }
    yield;
    const nk = K.nozzle({ x: s * ENGINE.x, ...PIPE, pipeEnd: 6.35, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, s * ENGINE.x, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: s * ENGINE.x, ...PIPE, kind: 'feathers', count: 18 });
    noz.push(...nz.shell); bores.push(nz.bore); discs.push(nz.disc); dark.push(...nz.dark); yield;
    if (far) continue;
    // a long gill beside the coils: it stands open while they are charged, and is the air brake as well
    { const rows = [0, 0.16, 0.5, 0.84, 1].map(t => [0, 0.35, 0.7, 1].map(u => { const z = lerp(GILL.z0, GILL.z1, t), x = s * lerp(GILL.x0, GILL.x1, u); return [x, topY(z, x), z]; })), o = [s * GILL.x0, topY(1.8, GILL.x0), 1.8], d = F.door(rows, [0, 1, 0], F.up, o); F.mover(out, 'gill' + side, d.panel, o, [0, 0, s], { trait: 34 * DEG, brake: 58 * DEG, max: 60 * DEG }); if (!plain) dark.push(d.well); }
    lights.push(F.bodyStrip(BODY, s, -4.7, -3.9, 0.84, 0.905));
    { const row = x => [0.3, 0.38].map(c => { const st = at(x), p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; }); lights.push(K.strip(row(2.1), row(2.65), [0, 1, 0])); }
    if (!plain) {
      for (const [x, h] of [[2.4, FLAP], [3.95, AILERON]]) skin.push(...K.tracks({ sign: s, at, xs: [x], hinge: h.frac, long: 0.8, rx: 0.04, ry: 0.055, uv: F.uvBottom }));
      for (const [z0, z1] of [[3.6, 5.0], [5.05, 6.6]]) skin.push(...door({ sign: s, x0: 0.78, x1: 1.2, z0, z1, body: AFT, uv: F.uvBottom, proud: 0.01 }));
    }
    yield;
  }
  { const m = muzzle(far), t = tail(far); skin.push(...m.skin, ...t.skin); dark.push(...m.dark, ...t.dark); }
  if (!far) {
    skin.push(...COILS.map(coil));
    const b = boatTail({ body: BODY, x: ENGINE.x, y: ENGINE.y, r0: PIPE.r0, r1: PIPE.r1, start: PIPE.start, exit: PIPE.exit, z0: TAIL_Z, z1: 8.25, edge: 0.05, wide: 0.3, uvTop: F.uvTop, uvBottom: F.uvBottom }); for (const i of [1, 2, 5, 6]) K.flat(b[i], 0.665, 0.975); skin.push(...b); yield;
    dark.push(aerial('puck', -0.95, topY), K.blade(0, bottomY(-3.2, 0), -3.2, -1), ...K.probes(BODY, [-4.75], 0.93));
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.021, slant: 0.22, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(noz), bores: K.merge(bores), discs });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });
  if (!far && !plain) out.bays = [BAY];

  const tip = s => [s * TIP_X, wingY(TIP_X), TE(TIP_X) - 0.1], f0 = FEATHERS[0];
  out.anchors = {
    eye: EYE, head: HEAD, flames: [1, -1].map(s => [s * ENGINE.x, ENGINE.y, PIPE.exit - 0.12]), flameWide: PIPE.r0 / 0.66, wingtipR: tip(1), wingtipL: tip(-1),
    // the muzzle in the throat of the fork; then the coils, from the breech forward, as they light one after the other
    trait: [[0, MUZZLE.y, FORK - 0.7], ...COILS.slice().reverse().map(z => [0, GUN.y + RING + 0.07, z])],
    lights: { right: [TIP_X - 0.06, wingY(TIP_X), LE(TIP_X) + 0.08], left: [-TIP_X + 0.06, wingY(TIP_X), LE(TIP_X) + 0.08], tail: [0, 0.1, 9.38], beacon: [0, topY(-1.1, 0) + 0.04, -1.25] },
    mist: [{ wing: [[1.4, LE(1.4)], [1.95, LE(1.95)], [4.7, LE(4.7)], [4.7, TE(4.7)], [1.4, TE(1.4)]], y: wingY(1.4), rise: -0.06 }],
    gun: [0, MUZZLE.y, FORK - 0.65],
    rails: [[0.33, 4.25], [-0.33, 4.25], [0.3, 1.1], [-0.3, 1.1]].map(([x, z]) => ({ at: [x, bottomY(z, x) + (z > 3 ? 0.44 : 0.55), z], bay: true, leave: [x, bottomY(z, x) - 0.75, z - 0.4] })),
  };
  const line = (a, b, n, k) => spread(a, b, n).map(z => [fus(z).w + k, z]), stab = s => { const st = featherAt(1, f0)(s); return [[st.le[0], st.le[2]], [st.te[0], st.te[2]]]; }, [r0, r1] = stab(0.1), [t0, t1] = stab(f0.reach);
  out.paint = {
    fus, NOSE_Z, TAIL_Z, WING: [[1.4, LE(1.4)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [3.18, TE(3.18)], [1.4, TE(1.4)]], wingFull: [[1.0, LE(1.0)], [1.95, LE(1.95)], [TIP_X, LE(TIP_X)], [TIP_X, TE(TIP_X)], [1.5, TE(1.5)], [1.0, TE(1.0)]],
    STAB: [r0, t0, t1, r1], stabHinge: [[1.2, f0.pivot], [2.6, f0.pivot + 1.2]], TAIL: null, soot: [1, -1].map(s => [s * ENGINE.x, TAIL_Z + 0.2]), mark: { x: 3.35, z: 2.75, tx: 3.35, tz: 3.0 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.35, 0.045, 10), finish: 'smooth', radome: false,
    tally: { from: -2.2, to: -0.9, at: z => [-0.45, topY(z, -0.45)] },
    zones: [
      // the walls of the slot, laid flat beside the nose: bare metal, blued by every bolt that has gone between them, most of all by the muzzle; the rails polished
      { kind: 'titanium', on: 'top', from: [WALL.x, FORK], pts: [[WALL.x - 0.6, NOSE_Z - 0.1], [WALL.x + 0.6, NOSE_Z - 0.1], [WALL.x + 0.6, FORK + 0.5], [WALL.x - 0.6, FORK + 0.5]] },
      { kind: 'steel', on: 'top', pts: [[WALL.x + 0.7, NOSE_Z - 0.1], [WALL.x + 1.1, NOSE_Z - 0.1], [WALL.x + 1.1, FORK + 0.3], [WALL.x + 0.7, FORK + 0.3]] },
      // the gun's back: graphite from behind the seat to the stern, its front end a point
      { kind: 'carbon', on: 'top', mirror: false, pts: [[0, -1.75], [0.3, -1.1], [RING + 0.03, -0.75], [RING + 0.03, 6.6], [0.3, 7.0], [-0.3, 7.0], [-RING - 0.03, 6.6], [-RING - 0.03, -0.75], [-0.3, -1.1]] },
      // the blades' points and outer edges, and the body's edge as far as the wing: dark, baked hard
      { kind: 'radome', on: 'both', pts: [...line(-10.35, -2.2, 12, 0.05), ...line(-2.2, -10.35, 12, -0.075)] },
      { kind: 'carbon', on: 'both', pts: [[0.1, -10.5], [0.6, -10.5], [0.6, -9.75], [0.1, -9.55]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-1.4, 7.15], [-1.05, 6.85], [-0.7, 7.15], [-0.35, 6.85], [0, 7.15], [0.35, 6.85], [0.7, 7.15], [1.05, 6.85], [1.4, 7.15], [1.4, 8.4], [0.25, 8.4], [0.25, 10.4], [-0.25, 10.4], [-0.25, 8.4], [-1.4, 8.4]], from: [0, 7.75] },          // (the far corner behind the aircraft stretches the painter's heat: its blue and violet, not its straw, lie on the skin),
    ],
    // the coils' copper: a band of fine turns between two dark shoulders, browned toward the middle by its own heat
    strokes: (g, isTop, R) => {
      if (!isTop) return; for (const z of COILS) { const w = RING + 0.045; g.fillStyle = '#1d1f21'; g.fillRect(-w, z - 0.2, 2 * w, 0.4); const gr = g.createLinearGradient(-w, 0, w, 0); for (const [t, c] of [[0, '#6d4129'], [0.3, '#9a6440'], [0.5, '#7c4a35'], [0.7, '#9a6440'], [1, '#6d4129']]) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(-w, z - 0.125, 2 * w, 0.25);
        for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(40,22,14,0.35)' : 'rgba(226,170,126,0.16)'; g.fillRect(-w, z - 0.12 + i * 0.036, 2 * w, 0.014); } g.fillStyle = `rgba(20,18,18,${(0.1 + 0.2 * R()).toFixed(2)})`; g.fillRect(-w * R(), z - 0.12, w, 0.24); }
    },
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[3.18, LE(3.18)], [3.18, TE(3.18)]], mirror: true },
      { pts: [[GILL.x0, GILL.z0], [GILL.x1, GILL.z0], [GILL.x1, GILL.z1], [GILL.x0, GILL.z1]], closed: true, mirror: true },
      ...[-8.6, -7.0].map(z => ({ pts: [[SLOT(z), z], [fus(z).w, z + 0.12]], mirror: true })), ...[-2.6, -0.4, 3.4, 6.2].map(z => ({ pts: [[0.5, z], [fus(z).w, z]], mirror: true })),
      { pts: [[1.9, 1.1], [3.0, 2.2], [3.0, 3.9], [1.9, 3.9]], closed: true, mirror: true }, { pts: [[0.78, 3.6], [1.2, 3.6], [1.2, 6.6], [0.78, 6.6]], closed: true, mirror: true },
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
