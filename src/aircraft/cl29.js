// The CL-29 Celandine: the swallow: a light fighter that gives its pilot time (its trait: FOCUS). Won with 'clear-long-shadows'.
// An invented design (round 42; docs/AIRCRAFT.md is the contract). What says "this one and no other": two thin wings curved like a drawn bow, and a tail of two long narrow blades that trail
// far behind the pipe, open sky between them. The blades are the whole of the tail: there is no fin and no tailplane. They bend: each has two joints across it, and answers the stick like
// a swallow's streamers. The body is small and has one sharp edge, which runs into the wing without a corner; the air goes in either side of a narrow throat (cl29-body.js).
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { petalled } from './pipes.js';
import { door } from './ashwing.js';
import { aerial, scoop } from './vents.js';
import { boss } from './trim.js';
import { ramp, spread } from './blend.js';
import { BENDS, BODY, ENGINE, FORE, LE, LONG, NOSE_Z, RISE, TAIL_Z, TE, TIP_X, bladeAt, bladeNormal, bottomY, fus, shell, topY, wingAt } from './cl29-body.js';

const { DEG, lerp, clamp } = K, under = K.under(wingAt(1));
// ---- what moves on the wing: a straight hinge line for each, from (a, za) to (b, zb)
const hinge = (a, za, b, zb) => ({ a, b, za, zb, frac: st => (lerp(za, zb, (st.s - a) / (b - a)) - st.le[2]) / K.chordOf(st) });
const FLAP = hinge(1.55, 0.5, 2.95, 0.2), AILERON = hinge(3.3, 0.24, 5.1, 0.92), MID = 3.12;
const PIPE = { y: ENGINE.y, start: 3.25, exit: 4.6, r0: 0.55, r1: 0.415, petals: 14 };
const CAN = K.hood({ topY, z0: -6.35, z1: -0.5, crown: [-4.15, 0.9], wide: [-4.35, 0.435], end: [-2.5, 0.7, 0.33], lean: 30, bend: 0.9, blunt: 0.62, tail: 0.3 });
const BOW_Z = -5.02, HEAD = [0, 0.645, -4.27], EYE = [0, 0.625, -4.62];
const EYE_UNDER = { z: -5.4, w: 0.135, l: 0.36 };
const BRAKE = { x: 0.27, z0: 0.35, z1: 1.75 }, GUN = { x: 0.62, z: -3.35 }, SUNK = [-2.2, 0.85];

// one length of a blade, from s0 to s1 along it. `lap`: its front end reaches so far into the length ahead of it, a hair thinner, so that no slit opens as it bends
function blade(sign, s0, s1, far, lap = 0) {
  const at = bladeAt(sign), n = far ? 2 : K.GRADE.plain ? 4 : 8, thin = s => { const st = at(s); return s < s0 ? { ...st, t: st.t * 0.86, le: K.mix3(st.le, st.te, 0.02), te: K.mix3(st.le, st.te, 0.98) } : st; };
  return K.flyingSurface({ at: thin, spans: [...(lap ? [s0 - lap] : []), ...spread(s0, s1, n)], normal: bladeNormal(sign), K: far ? 2 : K.GRADE.plain ? 6 : 10, rootWall: true, far, uvUp: F.up, uvDown: F.down }).fixed;
}
export function* steps({ far = false } = {}) {
  const plain = K.GRADE.plain, { skin, dark } = yield* shell({ far, plain, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: { xs: [0], y: ENGINE.y, r: 0.5 } });
  const lights = [], out = { hinges: {}, drives: {} };
  yield;
  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 9 : 14;
    if (far) skin.push(...F.wingPanel({ sign: s, at, far, spans: [0.6, 1.5, 3.1, 4.6, 5.8, TIP_X] }).fixed, ...blade(s, 0, LONG, true));
    else {
      const piece = (name, spans, cut, drive, wicks = 0) => { const p = F.wingPanel({ sign: s, at, spans, cut, k, wicks }); skin.push(...p.fixed); dark.push(...p.dark); F.mover(out, name + side, p.moving, p.hinge.origin, p.hinge.axis, drive); };
      piece('flap', [0.6, 0.85, 1.1, 1.3, 1.5, 1.85, 2.2, 2.6, 2.95, MID], FLAP, { flap: 26 * DEG, pitch: -5 * DEG, max: 30 * DEG }); yield;
      piece('aileron', [MID, 3.3, 3.7, 4.1, 4.5, 4.9, 5.1, 5.4, 5.7, 5.95, 6.15, 6.32, 6.46, 6.56, TIP_X], AILERON, { roll: -s * 20 * DEG, flap: 6 * DEG, brake: -8 * DEG, max: 26 * DEG }, 2); yield;
      skin.push(...K.fillet({ body: BODY, at, normal: [0, 1, 0], from: 0.6, r: 0.24, out: 0.34, fine: 0.4, to: FLAP.a - 0.04, K: 14, uvUp: F.up, uvDown: F.down })); yield;
      // the blade in three lengths, each riding the one ahead of it
      skin.push(...blade(s, 0, BENDS[0], false));
      const joint = i => { const st = bladeAt(s)(BENDS[i]), p = K.mix3(st.le, st.te, 0.5); return p; }, a = joint(0), b = joint(1), across = [Math.cos(33 * DEG), s * Math.sin(33 * DEG), 0], ride = { pitch: -8 * DEG, yaw: s * 7 * DEG, roll: -s * 2 * DEG, flap: -2 * DEG, max: 14 * DEG };
      const mid = K.merge(blade(s, BENDS[0], BENDS[1], false, 0.06)); mid.translate(-a[0], -a[1], -a[2]);
      const end = K.merge(blade(s, BENDS[1], LONG, false, 0.05)); end.translate(-b[0], -b[1], -b[2]);
      if (!plain) for (const [g, i] of [[mid, 0], [end, 1]]) { const st = bladeAt(s)(BENDS[i]); g.userData.gaps = [F.uvTop, F.uvBottom].map(uv => ({ uv: [0, 0.5, 1].map(c => { const p = K.mix3(st.le, st.te, c); return uv(p[0], p[2]); }), w: 0.022, kind: 'hinge' })); }
      F.mover(out, 'blade' + side, mid, a, across, ride); F.mover(out, 'tip' + side, end, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], across, { ...ride, parent: 'blade' + side }); yield;
      lights.push(F.bodyStrip(BODY, s, -5.75, -4.95, 0.76, 0.835));
      { const st = x => { const q = at(x); return [0.3, 0.42].map(c => { const p = K.mix3(q.le, q.te, c); return [p[0], p[1] + K.halfThick(q, c), p[2]]; }); }; lights.push(K.strip(st(4.75), st(5.3), [0, 1, 0])); }
      { const n = bladeNormal(s), st = q => { const b = bladeAt(s)(q); return [0.45, 0.56].map(c => { const p = K.mix3(b.le, b.te, c), h = K.halfThick(b, c) + 0.004; return [p[0] + n[0] * h, p[1] + n[1] * h, p[2]]; }); }; lights.push(K.strip(st(4.3), st(5.7), n)); }      // (a glowing strip on each blade: they are what one knows it by from behind)
      if (!plain) {
        for (const [x, h] of [[2.2, FLAP], [4.2, AILERON]]) skin.push(...K.tracks({ sign: s, at, xs: [x], hinge: h.frac, long: 0.62, rx: 0.03, ry: 0.045, uv: F.uvBottom }));
        const sc = scoop({ x: s * 0.36, z: -0.85, long: 0.6, wide: 0.08, high: 0.065, skinY: topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
        // gills over the engine, its two doors underneath
        dark.push(K.inked([-0.11, 0, 0.11].map((q, i) => ({ uv: [F.uvTop(s * (0.3 + q), 1.95 + i * 0.1), F.uvTop(s * (0.3 + q), 2.6 + i * 0.1)], w: 0.036, kind: 'slat' }))));
        skin.push(...door({ sign: s, x0: 0.06, x1: 0.46, z0: 1.75, z1: 3.1, body: BODY, uv: F.uvBottom, proud: 0.009 }));
      }
    }
    yield;
  }
  const nk = K.nozzle({ x: 0, ...PIPE, pipeEnd: 2.2, tail: TAIL_Z, skin: K.edgeOf(BODY, TAIL_Z, 0, PIPE.y), n: far ? 8 : 26, far }), nz = far ? nk : petalled(nk, { x: 0, ...PIPE, kind: 'double', count: 13 });
  dark.push(...nz.dark); yield;
  if (!far) {
    const b = K.airbrake({ x0: -BRAKE.x, x1: BRAKE.x, z0: BRAKE.z0, z1: BRAKE.z1, skinY: topY, uv: F.uvTop });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 50 * DEG, max: 55 * DEG }); if (!plain) dark.push(b.well);
    dark.push(...K.probes(BODY, [-6.55]), aerial('shark', -0.35, topY), K.blade(0, bottomY(2.0, 0), 1.55, -1), gunport());
    if (!plain) {
      // the eye under the chin: dark gold glass in a rusty frame, as a swallow's throat is (its paint: `zones` below)
      const eye = (r, k, uv) => K.surface([0.02, 0.35, 0.7, 1].map(q => Array.from({ length: 25 }, (_, i) => { const a = 2 * Math.PI * i / 24, x = Math.sin(a) * EYE_UNDER.w * q * r, z = EYE_UNDER.z - Math.cos(a) * EYE_UNDER.l * (1 + 0.25 * Math.cos(a)) * q * r; return [x, bottomY(z, x) - k * (1 - q * q) - 0.005 * (q < 1 ? 1 : -1), z]; })), uv, [0, -1, 0]);
      skin.push(eye(1, 0.008, () => [0.915, 0.975])); dark.push(K.inked([{ uv: Array.from({ length: 25 }, (_, i) => { const a = 2 * Math.PI * i / 24; return F.uvBottom(Math.sin(a) * EYE_UNDER.w, EYE_UNDER.z - Math.cos(a) * EYE_UNDER.l * (1 + 0.25 * Math.cos(a))); }), w: 0.02, kind: 'edge' }]));
    }
  }
  yield;
  const can = K.canopy({ hood: CAN, bowZ: BOW_Z, bow: 0.02, slant: 0.22, rows: far ? 5 : 20, cols: far ? 5 : 21, uvSkin: F.uvTop, far }); yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN }); if (can.fairing) skin.push(can.fairing);
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, nozzles: K.merge(nz.shell), bores: nz.bore, discs: [nz.disc] });
  if (!far) Object.assign(out, { frame: can.frame, pilot: c.pilot, seat: c.seat, lights: K.merge(lights) });

  const tip = s => [s * (TIP_X - 0.02), RISE(TIP_X), TE(TIP_X) - 0.03];
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, ENGINE.y, PIPE.exit - 0.12]], flameWide: PIPE.r0 / 0.66, wingtipR: tip(1), wingtipL: tip(-1),
    lights: { right: [6.1, RISE(6.1), LE(6.1) + 0.05], left: [-6.1, RISE(6.1), LE(6.1) + 0.05], tail: [0, topY(TAIL_Z - 0.12, 0) + 0.03, TAIL_Z - 0.1], beacon: [0, topY(-0.9, 0) + 0.04, -0.9] },
    mist: [{ wing: [[1.0, LE(1.0)], [2.3, LE(2.3)], [4.6, LE(4.6)], [6.0, LE(6.0)], [6.0, TE(6.0)], [3.0, TE(3.0)], [1.0, TE(1.0)]], y: RISE(1), rise: 0.04 }],
    gun: [-GUN.x, topY(GUN.z, GUN.x) + 0.01, GUN.z - 0.1],
    rails: SUNK.map((z, i) => [i ? -0.002 : 0.002, bottomY(z, 0) + 0.13, z]), stores: ['short', 'short'],          // (nothing hangs on this wing: two missiles lie half sunk in the belly, one behind the other)
  };
  const edge = (f, x0, x1, n, d = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, f(x) + d]; });
  const blades = [0.6, 2.4, 4.2, 5.9, 7.6, LONG].map(q => bladeAt(1)(q)), xz = p => [p[0], p[2]];
  out.paint = {
    bends: [1.0, 2.6, 4.6, TIP_X - 0.05].map(x => [x, RISE(x)]),          // (where its wing bends: a wing man's own shadow follows it, foe-shade.js)
    fus, NOSE_Z, TAIL_Z, WING: [[1.0, LE(1.0) - 0.42], [TIP_X, LE(TIP_X) - 0.5], [TIP_X, TE(TIP_X)], [3.0, TE(3.0)], [1.0, TE(1.0)]], wingFull: [...edge(LE, 0.7, TIP_X, 14), ...edge(TE, 0.7, TIP_X, 14).reverse()],
    STAB: [xz(blades[0].le), xz(blades[5].le), xz(blades[5].te), xz(blades[0].te)], stabHinge: [0, 1].map(k => { const st = bladeAt(1)(BENDS[0]); return xz(k ? st.te : st.le); }), TAIL: null,
    soot: [[0, TAIL_Z + 0.2]], mark: { x: 3.5, z: -0.12, tx: 3.5, tz: -0.1 }, well: CAN.well(EYE[2] - 0.96, EYE[2] + 1.25, 0.03, 10), finish: 'smooth', radome: -6.3,
    tally: { from: -2.95, to: -1.6, at: z => [-0.4, topY(z, -0.4)] },          // (kill marks: on the shoulder behind the glass: beside it the skin is too narrow)
    // (the painter knows a wing's front edge as one straight line: it lies along the crown of the bow here, and the dark band on the true edge is a piece of its own)
    zones: [
      { kind: 'radome', on: 'both', pts: [...edge(LE, 0.98, TIP_X, 20, -0.06), ...edge(LE, 0.98, TIP_X, 20, 0.085).reverse()] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.6, 3.3], [-0.4, 3.1], [-0.2, 3.3], [0, 3.1], [0.2, 3.3], [0.4, 3.1], [0.6, 3.3], [0.6, 4.4], [0.3, 4.4], [0.3, 6.8], [-0.3, 6.8], [-0.3, 4.4], [-0.6, 4.4]], from: [0, 3.65] },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.12, -6.75], [0.12, -6.75], [0.4, -5.6], [0.44, -5.0], [-0.44, -5.0], [-0.4, -5.6]] },
    ],
    // its throat: baked ceramic the colour of rust round the window, no wider than three fingers, dying away behind it
    strokes: (g, isTop, R) => {
      if (isTop) {      // (the ends of the tail blades fade to chalk, as a swallow's have their white: dark on a dark sea nobody saw them)
        for (const m of [1, -1]) { const G = g.createLinearGradient(0, blades[2].le[2] + 0.6, 0, blades[4].le[2]); G.addColorStop(0, 'rgba(196,195,186,0)'); G.addColorStop(1, 'rgba(196,195,186,0.92)'); g.fillStyle = G; g.beginPath(); [...blades.map(q => [q.le[0] + 0.03, q.le[2]]), ...blades.slice().reverse().map(q => [q.te[0] - 0.03, q.te[2] + 0.02])].forEach((q, i) => (i ? g.lineTo(m * q[0], q[1]) : g.moveTo(m * q[0], q[1]))); g.closePath(); g.fill(); }
        return;
      }
      const { z, w, l } = EYE_UNDER, line = k => { g.beginPath(); for (let i = 0; i <= 36; i++) { const a = 2 * Math.PI * i / 36, x = Math.sin(a) * (w + k), y = z - Math.cos(a) * (l + k * (Math.cos(a) > 0 ? 1.6 : 4)) * (1 + 0.25 * Math.cos(a)); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
      g.save(); for (const [k, c] of [[0.07, 'rgba(116,60,40,0.35)'], [0.055, 'rgba(116,60,40,0.55)'], [0.04, 'rgba(122,64,42,0.85)']]) { line(k); g.fillStyle = c; g.fill(); } g.restore();
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(96,56,42,0.10)'; g.fillRect((R() - 0.5) * 0.24, z + l * 0.7 + R() * 0.2, 0.012 + R() * 0.025, 0.2 + R() * 0.5); }
    },
    vents: [[0.3, 2.3, 'top', 0.2], [-0.3, 2.3, 'top', 0.2]],
    more: [
      ...[FLAP, AILERON].map(h => ({ pts: [[h.a, h.za], [h.b, h.zb]], mirror: true })), { pts: [[MID, LE(MID)], [MID, TE(MID)]], mirror: true },
      { pts: [[-BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z0], [BRAKE.x, BRAKE.z1], [-BRAKE.x, BRAKE.z1]], closed: true },
      { pts: [...blades.map(q => xz(q.le)), ...blades.slice().reverse().map(q => xz(q.te))], mirror: true },
      { pts: [[-0.98, -2.0], [0.98, -2.0]] }, { pts: [[-0.95, 1.9], [0.95, 1.9]] }, { pts: [[0.42, -5.9], [0.56, -5.2], [0.52, -4.5], [0.4, -4.5]], closed: true, mirror: true },
    ],
  };
  return out;
}
// the gun fires through a slit in the left shoulder, flush with it: pointed ahead, square behind
const gunport = () => K.surface([[-0.42, 0.002], [-0.28, 0.01], [-0.05, 0.014], [0.12, 0.014]].map(([dz, w]) => [-w, 0, w].map(d => [-GUN.x + d, topY(GUN.z + dz, GUN.x - d) + 0.007, GUN.z + dz])), K.DARK_UV, [0, 1, 0]);
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
