// The SJ-50 Slipjib: a record-breaker with ONE long straight wing on a pivot on top of a slender round body. Slow, the
// wing stands square across; as speed builds the whole of it turns askew, right tip forward, left tip back, to 60 degrees.
// An invented design, and meant to look like no aircraft that ever flew: a needle nose with a boom, half-round intakes with
// half-cones on the body's sides, a waist where the wing rides (the body gives way where the wing takes room), a swell
// behind it, low tailplanes that turn whole, one tall thin fin standing in a long bullet, one long pipe with two rows of petals.
// The wing is ONE mover, `wing`; its flaps, ailerons and slats ride it. It turns on a round drum: a saddle grows out of the
// back up to a polished ring, then a finger's width of dark (the brush seal), then the wing's own round foot.
// docs/AIRCRAFT.md says what build() must return; the kit in src/airframe-kit.js makes the pieces.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { aerial, plate, scoop, vents } from './vents.js';
import { throat } from './throat.js';

const { DEG, lerp, clamp } = K, { gauss, ramp } = F;

// ---- the body: round all the way, fat where the intakes' trunks are, thin under the wing, fat again before the tail
const KEYS = [
  // z       w     yt     yb     yc     a    b     (a 2, b 0.5 with the belly below: ovals)
  [-6.9, 0.02, -0.13, -0.17, -0.15, 2, 0.5],
  [-6.45, 0.115, -0.03, -0.26, -0.145, 2, 0.5],
  [-5.7, 0.265, 0.15, -0.39, -0.12, 2, 0.5],
  [-4.8, 0.43, 0.36, -0.51, -0.08, 2, 0.5],
  [-3.8, 0.57, 0.54, -0.60, -0.03, 2, 0.5],
  [-2.7, 0.64, 0.63, -0.65, 0.00, 2, 0.5],
  [-2.0, 0.76, 0.65, -0.67, 0.00, 2.1, 0.5],            // (from here to -1.2 it widens inside the intakes' cowls: the trunk is the body)
  [-1.1, 1.00, 0.66, -0.68, 0.00, 2.3, 0.5],
  [-0.2, 1.01, 0.66, -0.68, 0.00, 2.3, 0.5],
  [1.0, 0.80, 0.65, -0.65, 0.00, 2.1, 0.5],
  [2.0, 0.725, 0.65, -0.63, 0.00, 2, 0.5],              // the waist
  [3.0, 0.76, 0.67, -0.65, 0.00, 2, 0.5],
  [4.1, 0.83, 0.70, -0.68, 0.01, 2, 0.5],               // the swell round the engine
  [5.2, 0.76, 0.67, -0.62, 0.02, 2, 0.5],
  [6.35, 0.585, 0.605, -0.545, 0.03, 2, 0.5],
];
const NOSE_Z = -6.9, TAIL_Z = 6.35, PIPE_Y = 0.03, EXIT = 7.5;
// a low spine from the hood's end back under the wing to the fin's bullet
const BODY = K.makeBody(KEYS, (z, x, xh) => (0.15 + 0.13 * (1 - ramp(-2.3, -0.5, z))) * ramp(-3.3, -2.2, z) * (1 - ramp(5.5, 7.3, z)) * gauss(x / 0.27) * (1 - Math.pow(xh, 5)), [2, 0.5]);
const { topY, bottomY } = BODY;

// ---- the wing, drawn where it sits when square. s: metres out from the pivot
const WY = 1.045, PZ = 0.75, HALF = 6.6, SPAR = 0.4, SWEEP = 60 * DEG;
const chord = s => lerp(1.56, 0.66, s / HALF), rise = s => WY + 0.11 * (s / HALF) ** 2;      // (its ends bend up a hand's width)
const wingAt = sign => tipped(s => { const c = chord(s), y = rise(s); return { le: [sign * s, y, PZ - SPAR * c], te: [sign * s, y, PZ + (1 - SPAR) * c], s, t: c * lerp(0.118, 0.085, s / HALF) }; }, HALF, { run: 0.5, lead: 0.34, trail: 0.12 });
const FLAP = { a: 0.78, b: 3.42, frac: () => 0.745 }, AILERON = { a: 3.62, b: 5.95, frac: () => 0.72 }, SLAT = { a: 0.8, b: 6.0, frac: 0.13, under: 0.06 };
// the drum it turns on: r the ring's radius, y where the saddle ends, `gap` the brush seal above it
const DRUM = { r: 0.53, y: 0.872, gap: 0.03 };

// ---- tail
const FIN_Y = 0.77, FIN_H = 2.75;
const finAt = tipped(F.finSections(1, [0, FIN_Y], 0, [[-0.1, 4.32, 7.02, 0.045], [0, 4.4, 7.03, 0.045], [FIN_H, 6.3, 7.42, 0.04]]), FIN_H, { run: 0.3, lead: 0.5, trail: 0.1 });
const RUDDER = { a: 0.3, b: 2.35, frac: st => 1 - lerp(0.72, 0.42, st.s / FIN_H) / K.chordOf(st) };
const BULLET = { x: 0, y: FIN_Y, rx: 0.145, ry: 0.15, stations: [[3.05, 0.04], [3.4, 0.45], [4.1, 0.9], [4.9, 1], [6.7, 1], [7.25, 0.84], [7.56, 0.6], [7.6, 0.5]] };
const STAB = [[0.55, 5.02], [2.4, 6.78], [2.4, 7.42], [0.55, 6.72]], STAB_Y = -0.14, STAB_PIVOT = [0.56, STAB_Y, 6.12], ANHEDRAL = Math.tan(6 * DEG);
const stabAt = sign => tipped(F.sections(sign, [[0.3, 4.78, 6.64, STAB_Y + 0.25 * ANHEDRAL, 0.045], [2.4, 6.78, 7.42, STAB_Y - 1.85 * ANHEDRAL, 0.04]]), 2.4, { run: 0.3, lead: 0.36, trail: 0.12 });

// ---- the seat: a narrow hood that goes on into the spine: a windscreen of flat panes, then two metal-framed panes that slide back
const CAN = flatScreen(K.hood({ topY, z0: -5.25, z1: -1.05, crown: [-3.4, 1.07], wide: [-3.7, 0.455], end: [-2.3, 0.94, 0.36], lean: 18, bend: 0.9, blunt: 0.95, tail: 0.26 }), { bowZ: -4.1, zF: -4.82, low: 0.12, high: 0.14 });
const WELL_Z = [-4.78, -2.62], EYE = [0, 0.785, -3.62], HEAD = [0, 0.805, -3.32];

const MOUTH = { z: -2.62, x: 0.70, half: [0.41, 0.46] };
const THROAT = throat({ x: 4.2, z: -7.2 });         // (beside the nose, where the paint sheet is empty)
const BRAKE = { z0: 3.75, z1: 4.95, arc: 30 * DEG };
const BELLY = { x: 0.33, z: -1.05, z0: -3.2, z1: 1.1, r: 0.125 };           // the two troughs the belly missiles lie in
const SHOULDER = { x: 1.24, y: 0.3, z: -0.6, z0: -1.45, z1: 0.35 };

// The wing's middle lies over the body on the paint sheet, and would wear the body's frames and door lines. It takes the paint of
// the wing's own inner stretch instead, turned about the flap's end (so that the lines meet there), at the chord it has there.
const along = (x, z, y) => PZ + (z - PZ) * chord(y) / chord(x);
function ownPaint(geo, s) {
  const P = geo.attributes.position, U = geo.attributes.uv, e = FLAP.a;
  for (let i = 0; i < P.count; i++) {
    const x = Math.abs(P.getX(i)), y = 2 * e - x; if (x >= e - 1e-4 || U.getY(i) > 0.745) continue;
    U.setXY(i, ...(U.getX(i) < 0.5 ? F.uvTop : F.uvBottom)(s * y, along(x, P.getZ(i), y)));
  }
  return geo;
}
const capTop = (x, y, z) => F.uvTop(1.6 + x, along(0, z, 1.6)), capUnder = (x, y, z) => F.uvBottom(1.6 + x, along(0, z, 1.6));      // (its round cap and foot: one piece of it, from side to side)
// a ring round the pivot at height y
const ring = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => { const a = 2 * Math.PI * i / n; return [r * Math.sin(a), y, PZ + r * Math.cos(a)]; });

export function* steps({ far = false } = {}) {
  const body = K.fuselage(BODY, { rings: far ? 13 : 52, cols: far ? 9 : 23, capCols: far ? 9 : 53, bias: 1.1, uvTop: F.uvTop, uvBottom: F.uvBottom, pipes: far ? null : { xs: [0], y: PIPE_Y, r: 0.47 } });
  const plain = K.GRADE.plain, dark = [], out = { wing: null, hinges: { wing: null }, drives: { wing: null } };      // (the wing stands first in the lists: what rides it comes after it)
  yield;
  if (!far && !plain) {
    // two troughs in the belly, each as deep as half a missile
    const T = BELLY, box = s => ({ x0: s * T.x - T.r, x1: s * T.x + T.r, z0: T.z0, z1: T.z1, floor: () => -9, roof: () => 0 });
    const cut = K.openings(body[1], [box(1), box(-1)]); cut.setIndex(new THREE.BufferAttribute(cut.index.array.slice(0, cut.userData.open.gear), 1)); cut.userData = {};
    body[1] = cut;
    for (const s of [1, -1]) {
      // (with a thin lip all round that lies on the skin outside the cut, so that no daylight comes through the joint)
      const zs = [0, 0, 0.05, 0.12, 0.5, 0.88, 0.95, 1, 1].map((t, i) => lerp(T.z0, T.z1, t) + (i === 0 ? -0.014 : i === 8 ? 0.014 : 0)), deep = [0, 0, 0.7, 1, 1, 1, 0.7, 0, 0];
      body.push(K.surface(zs.map((z, i) => Array.from({ length: 10 }, (_, q) => {
        const lip = i === 0 || i === 8 || q === 0 || q === 9, a = Math.PI * clamp(q - 1, 0, 7) / 7, x = s * T.x - Math.cos(a) * T.r + (q === 0 ? -0.014 : q === 9 ? 0.014 : 0);
        return [x, bottomY(z, x) + (lip ? -0.005 : Math.sin(a) * T.r * 1.15 * deep[i]), z];
      })), F.down, [0, -1, 0]));
    }
  }
  const skin = [...body], W = [], Wdark = [];
  yield;

  for (const s of [1, -1]) {
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), k = plain ? 10 : 12;
    // ---- the wing's halves: one blade from tip to tip (they meet under the drum's cap)
    const inner = F.wingPanel({ sign: s, at, far, k, spans: far ? [0, 3.52] : [0, 0.6, 3.52], cut: FLAP });
    const outer = F.wingPanel({ sign: s, at, far, k, spans: far ? [3.52, HALF] : [3.52, 6.05, ...tipSpans(HALF, 0.5)], wicks: 3, cut: AILERON });
    W.push(...inner.fixed.map(g => ownPaint(g, s)), ...outer.fixed); Wdark.push(...(inner.dark ?? []), ...(outer.dark ?? []));
    yield;
    if (outer.moving) {
      const on = (name, m, drive) => F.mover(out, name + side, m.moving ?? m.geo, new THREE.Vector3(...(m.hinge?.origin ?? m.origin)).sub(new THREE.Vector3(0, WY, PZ)), m.hinge?.axis ?? m.axis, { ...drive, parent: 'wing' });
      on('aileron', outer, { roll: -s * 19 * DEG, flap: 6 * DEG, max: 25 * DEG });
      on('flap', inner, { flap: 32 * DEG, max: 35 * DEG });
      const sl = F.slat({ sign: s, at, ...SLAT }); if (s > 0) out.slatLine = sl.line;
      on('slat', sl, { flap: -17 * DEG, max: 19 * DEG });
      // the flap's tracks under the wing, slim as pencils
      W.push(...K.tracks({ sign: s, at, xs: [1.35, 2.75], hinge: () => 0.745, long: 0.62, rx: 0.032, ry: 0.05, uv: F.uvBottom }));
    }
    yield;

    // ---- the tailplane turns whole, on a pivot in a slim blister
    F.mover(out, 'stab' + side, F.allMoving({ at: stabAt(s), spans: far ? [0.3, 2.4] : [0.42, 0.9, 1.6, ...tipSpans(2.4, 0.3)], wicks: 2, pivot: [s * STAB_PIVOT[0], STAB_PIVOT[1], STAB_PIVOT[2]], far }), [s * STAB_PIVOT[0], STAB_PIVOT[1], STAB_PIVOT[2]], [1, 0, 0], { pitch: -16 * DEG, roll: -s * 6 * DEG, max: 23 * DEG });
    if (!far) skin.push(K.pod({ x: s * 0.6, y: STAB_Y, rx: 0.15, ry: 0.095, n: 10, uvTop: F.uvTop, uvBottom: F.uvBottom, stations: [[4.5, 0.04], [4.95, 0.7], [5.6, 1], [6.35, 0.9], [6.85, 0.05]] }));

    // ---- the intakes: a half round standing on the body's side, a half-cone in its mouth
    yield;
    const it = K.intake({
      join: far ? null : { body: BODY, inner: 180, r: 0.07 }, sign: s, centre: [MOUTH.x, 0], half: MOUTH.half, square: 1, lean: 0, rakeFrom: [0.4, 0.4], rake: [0.42, 0], uv: F.uvTop, n: far ? 6 : 28, probe: far ? 0 : 5,
      outer: far ? [[-1.1, 0.8, 0], [MOUTH.z, 0.95, 1]] : [[-0.75, 0.72, 0], [-1.3, 0.92, 0], [-1.85, 1.0, 0.2], [-2.35, 0.99, 0.8], [-2.54, 0.965, 1], [-2.6, 0.945, 1], [MOUTH.z, 0.925, 1], [-2.6, 0.905, 1], [-2.45, 0.89, 1]],
      duct: far ? [[MOUTH.z + 0.02, 0.9, 1], [MOUTH.z + 0.08, 0.03, 1]] : [[-2.45, 0.89, 1], [-2.1, 0.86, 0.6], [-1.7, 0.78, 0.2], [-1.35, 0.6, 0], [-1.3, 0.03, 0]],
    });
    // (the coat goes on inside, sootier a hand at a time, until nothing is left of it: throat.js)
    skin.push(it.skin); if (far || plain) dark.push(it.inside); else skin.push(F.painted(it.inside, (x, y, z) => THROAT.uv(0.06 + (z + 2.45) / 0.9, 0.5 + y / 0.9)));
    if (!far) {
      const sp = K.splitter({ body: BODY, lip: MOUTH.z, sign: s, centre: [MOUTH.x, 0], half: MOUTH.half, rakeFrom: [0.4, 0.4], rake: [0.42, 0], gap: 0.05, ahead: 0.34, back: 0.7, deep: 1.0, uv: F.uvTop }); skin.push(...sp.skin); dark.push(...sp.dark);
      // the half-cone: straight-sided to its shoulder, then falling away inside
      const cone = (stations, up, down) => K.pod({ x: s * 0.68, y: 0, rx: 0.21, ry: 0.235, n: plain ? 10 : 18, uvTop: up, uvBottom: down, stations });
      if (plain) skin.push(cone([[-3.12, 0.02], [-2.92, 0.28], [-2.62, 0.7], [-2.36, 0.98], [-2.1, 1], [-1.7, 0.6]], F.uvTop, F.uvBottom));
      else { const deep = (x, z) => THROAT.uv(0.1 + (z + 2.36) / 0.7, 0.5 + (x - s * 0.68)); skin.push(cone([[-3.12, 0.02], [-2.92, 0.28], [-2.62, 0.7], [-2.36, 0.98]], F.uvTop, F.uvBottom), cone([[-2.36, 0.98], [-2.1, 1], [-1.7, 0.6]], deep, deep)); }
      // the shoulder rails: two short swept struts out of the trunk's flank carry each
      for (const z of [-0.95, -0.1]) skin.push(...K.flyingSurface({ at: q => ({ le: [s * q, SHOULDER.y - 0.01, z - 0.2 + (q - 0.85) * 0.5], te: [s * q, SHOULDER.y - 0.01, z + 0.16 + (q - 0.85) * 0.2], t: 0.07, s: q }), spans: [0.8, SHOULDER.x], normal: [0, 1, 0], K: 6, uvUp: F.up, uvDown: F.down }).fixed);
      skin.push(...K.launcher({ x: s * SHOULDER.x, y: SHOULDER.y, z0: SHOULDER.z0, z1: SHOULDER.z1, uv: F.uvBottom, uvOn: F.uvTop }));
      if (!plain) {
        // low blisters beside the saddle, over the two motors that turn the wing; a cooling scoop behind each
        skin.push(K.fairing({ x: s * 0.36, z0: 2.05, z1: 3.15, rx: 0.085, ry: 0.05, skinY: topY, uv: F.uvTop, n: 6, rows: 7 }));
        const sc = scoop({ x: s * 0.34, z: 3.45, long: 0.62, wide: 0.075, high: 0.075, skinY: topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);
        // the engine's doors under the swell, standing a finger's thickness proud
        for (const [z0, z1] of [[2.75, 4.0], [4.06, 5.2]]) skin.push(plate({ body: BODY, sign: s, z0, z1, a0: -78, a1: -46, proud: 0.012, bevel: 0.022, across: 2, along: 2, uv: F.uvBottom }));
      }
    }
    yield;

    // ---- an air-brake door on each flank, over the swell, hinged at its front edge
    if (far) continue;
    const rows = [];
    for (let i = 0; i <= 5; i++) {
      const z = lerp(BRAKE.z0, BRAKE.z1, i / 5), w = BODY.fus(z).w, row = [];
      for (let c = 0; c <= 6; c++) { const a = lerp(BRAKE.arc, -BRAKE.arc, c / 6), x = s * w * Math.cos(a); row.push([x, a >= 0 ? topY(z, x) : bottomY(z, x), z]); }
      rows.push(row);
    }
    const o = [s * BODY.fus(BRAKE.z0).w, BODY.fus(BRAKE.z0).yc, BRAKE.z0], d = F.door(rows, [s, 0, 0], s > 0 ? F.up : F.down, o);
    if (!plain) dark.push(d.well);
    F.mover(out, 'brake' + side, d.panel, o, [0, s, 0], { brake: 50 * DEG, max: 55 * DEG });
  }

  // ---- the drum. On the body: a saddle that grows out of the back, its foot long and pointed fore and aft, then the ring.
  yield;
  if (!far) {
    const N = plain ? 16 : 40, D = DRUM, foot = i => { const a = 2 * Math.PI * i / N, c = Math.cos(a), x = 0.66 * Math.sin(a) * (1 - 0.18 * c * c), z = PZ + (c > 0 ? 1.55 : 1.45) * Math.sign(c) * Math.pow(Math.abs(c), 1.25); return [x, topY(z, x) - 0.012, z]; };
    // (each row lies over the back by a height that dies away smoothly toward the foot, so that no seam shows where they meet)
    const top = ring(D.r, D.y, N), low = top.map((_, i) => foot(i)), M = plain ? 3 : 7;
    const saddle = Array.from({ length: M + 1 }, (_, r) => { const t = (r / M) ** 1.25; return top.map((p, i) => { const q = low[i], x = lerp(p[0], q[0], t), z = lerp(p[2], q[2], t); return [x, topY(z, x) + (D.y - topY(p[2], p[0]) + 0.006) * Math.pow(1 - t, 2.6) - 0.006, z]; }); });
    const sad = K.surface(saddle, F.up, null, [0, 0, PZ]), SN = sad.attributes.normal, e = 2e-3;
    // (toward its foot it takes the light the back has there: all of it by the line where it goes under the skin)
    const SP = sad.attributes.position;
    for (let i = 0; i <= N; i++) { const gone = 1 - Math.pow(0.006 / (D.y - topY(top[i][2], top[i][0]) + 0.006), 1 / 2.6); for (let r = 1; r <= M; r++) {
      const w = ramp(gone * 0.45, gone * 0.97, (r / M) ** 1.25), k = r * (N + 1) + i; if (!w) continue;
      const x = SP.getX(k), z = SP.getZ(k), nx = -(topY(z, x + e) - topY(z, x - e)) / (2 * e), nz = -(topY(z + e, x) - topY(z - e, x)) / (2 * e), l = Math.hypot(nx, 1, nz), v = [[SN.getX(k), nx / l], [SN.getY(k), 1 / l], [SN.getZ(k), nz / l]].map(q => lerp(q[0], q[1], w)), m = Math.hypot(...v);
      SN.setXYZ(k, v[0] / m, v[1] / m, v[2] / m);
    } }
    skin.push(sad);
    // the polished ring (bare steel on the paint sheet), the dark gap with the brush seal in it, and the bearing's flat
    const steel = () => [0.605, 0.975];
    skin.push(K.surface([ring(D.r - 0.03, D.y + 0.004, N), ring(D.r + 0.008, D.y + 0.004, N)], steel, [0, 1, 0]), K.surface([ring(D.r + 0.008, D.y + 0.004, N), ring(D.r + 0.008, D.y - 0.045, N)], steel, null, [0, D.y, PZ]));
    // a scale of degrees engraved in the saddle under it, every ten, a long line at none and at sixty, and the pointer over it
    if (!plain) for (let i = -1; i <= 7; i++) for (const back of [0, Math.PI]) {
      const a = Math.PI / 2 + i * 10 * DEG + back, long = i % 6 === 0 ? 0.075 : 0.045, w = 0.006, at = (r, o) => { const x = r * Math.sin(a) + o * Math.cos(a), z = r * Math.cos(a) - o * Math.sin(a); return [x, D.y - 0.047 - Math.max(0, r - D.r - 0.012) * 1.7, PZ + z]; };
      dark.push(K.surface([[at(D.r + 0.012, -w), at(D.r + 0.012, w)], [at(D.r + 0.012 + long, -w), at(D.r + 0.012 + long, w)]], K.DARK_UV, [0, 1, 0]));
    }
    dark.push(K.surface([ring(D.r - 0.045, D.y - 0.01, N), ring(D.r - 0.045, D.y + D.gap + 0.02, N)], K.DARK_UV, null, [0, D.y, PZ]), K.surface([ring(0.02, D.y - 0.006, N), ring(D.r - 0.03, D.y - 0.006, N)], K.DARK_UV, [0, 1, 0]));
    // on the wing: its round foot, and a low cap over the bearing with a rim
    const under = (r, x0) => ring(r, 0, N).map(p => [p[0], x0, p[2]]), f = D.y + D.gap;
    W.push(K.surface([under(0.03, f), under(D.r - 0.02, f)], capUnder, [0, -1, 0]), K.surface([under(D.r - 0.02, f), under(D.r, f + 0.015), under(D.r, WY - 0.02)], capUnder, null, [0, WY, PZ]));
    const st0 = wingAt(1), up = (x, z) => { const st = st0(Math.abs(x)), c = clamp((z - st.le[2]) / (st.te[2] - st.le[2]), 0, 1); return st.le[1] + K.halfThick(st, c); };
    const cap = [[0.54, -0.004], [0.535, 0.012], [0.5, 0.02], [0.36, 0.034], [0.18, 0.042], [0.015, 0.045]].map(([r, h]) => ring(r, 0, N).map(p => [p[0], up(p[0], p[2]) + h, p[2]]));
    W.push(K.surface(cap, capTop, [0, 1, 0]));
    if (!plain) Wdark.push(K.surface([ring(0.355, 0, N), ring(0.345, 0, N)].map(r => r.map(p => [p[0], up(p[0], p[2]) + 0.0365, p[2]])), K.DARK_UV, [0, 1, 0]));      // the joint round its middle plate
    // twelve bolts round the cap, each in its own dark countersink
    if (!plain) for (let i = 0; i < 12; i++) { const a = (i + 0.5) * Math.PI / 6, x = 0.43 * Math.sin(a), z = 0.43 * Math.cos(a), y = up(x, PZ + z) + 0.034, d = 0.012; Wdark.push(K.surface([[[x - d, y, PZ + z], [x, y, PZ + z - d]], [[x, y, PZ + z + d], [x + d, y, PZ + z]]], K.DARK_UV, [0, 1, 0])); }
  }
  const turn = K.swing([...W, ...Wdark], [0, WY, PZ], [0, 1, 0]);          // (about +Y a positive angle carries the right tip forward)
  F.mover(out, 'wing', turn.moving, [0, WY, PZ], [0, 1, 0], { sweep: SWEEP, max: 62 * DEG });

  // ---- the fin, its rudder and the bullet it stands in
  yield;
  const f = F.fin({ at: finAt, far, single: true, spans: far ? [-0.1, FIN_H] : [-0.1, 1.0, 2.0, ...tipSpans(FIN_H, 0.3)], wicks: 2, cut: RUDDER });
  skin.push(...f.fixed);
  if (f.moving) { dark.push(...f.dark); F.mover(out, 'rudder', f.moving, f.hinge.origin, f.hinge.axis, { yaw: 22 * DEG, max: 26 * DEG }); }
  skin.push(K.pod({ ...BULLET, n: far ? 5 : plain ? 8 : 16, uvTop: F.uvTop, uvBottom: F.uvTop }));
  if (!far && !plain) skin.push(...K.fillet({ body: K.podBody(BULLET), at: finAt, normal: [1, 0, 0], from: 0, r: 0.1, out: 0.11, to: RUDDER.a - 0.03, K: 10, M: 3, uvUp: F.up, uvDown: F.up }));      // the soft join along the fin's foot
  if (!far) {
    // the rudder's two jacks, a slim blister on each face over the hinge, and the fuel vent under the fin's cap
    if (!plain) for (const n of [1, -1]) for (const h of [0.62, 1.55]) {
      const st = finAt(h), z = lerp(st.le[2], st.te[2], RUDDER.frac(st)), y = FIN_Y + h;
      const jack = K.pod({ x: n * 0.022, y, rx: 0.05, ry: 0.032, n: 6, uvTop: F.uvTop, uvBottom: F.uvTop, stations: [[z - 0.5, 0.05], [z - 0.34, 0.8], [z - 0.12, 1], [z - 0.015, 0.75]] });
      skin.push(F.painted(jack, (px, py, pz) => F.uvTail(pz, py - FIN_Y, n > 0, false)));      // (in the fin's own paint)
    }
    // the bullet's end is the brake parachute's lid: a dark joint and a flat plate
    const e = BULLET.stations.at(-1), disc = (r, z) => Array.from({ length: (plain ? 8 : 16) + 1 }, (_, i, a = 2 * Math.PI * i / (plain ? 8 : 16)) => [Math.cos(a) * BULLET.rx * r, BULLET.y + Math.sin(a) * BULLET.ry * r, z]);
    skin.push(K.surface([disc(0.01, e[0] - 0.004), disc(e[1], e[0] - 0.004)], F.up, [0, 0, 1]));
    if (!plain) dark.push(K.surface([disc(0.86, 7.24), disc(0.862, 7.25), disc(0.85, 7.26)], K.DARK_UV, null, [0, BULLET.y, 7.2]));
  }

  // ---- the pipe: long, a first row of short plates over the joint, then the long petals
  yield;
  const PIPE = { x: 0, y: PIPE_Y, start: 5.95, exit: EXIT, r0: 0.515, r1: 0.40 }, nz = K.nozzle({ ...PIPE, pipeEnd: 5.0, tail: TAIL_Z, petals: 14, n: far ? 8 : 28, far });
  const shell = [...nz.shell];
  if (!far && !plain) for (const p of K.petals({ y: PIPE_Y, start: 5.98, exit: 6.86, r0: 0.561, r1: 0.541, count: 14, thick: 0.012 })) shell.push(p.geo.translate(p.hinge.origin.x, p.hinge.origin.y, p.hinge.origin.z));
  dark.push(...nz.dark);

  yield;
  const can = pane({ hood: CAN, hoops: [-3.3, -2.72], bow: 0.042, hoop: 0.03, thrift: true, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (!far) {
    if (can.fairing) skin.push(can.fairing);
    dark.push(...K.probes(BODY, [-5.35]), ...K.muzzle({ x: 0.36, y: bottomY(-4.35, 0.36) - 0.02, z: -4.45, r: 0.032, trough: 0.45, skinY: bottomY, up: -1 }),
      // (spring doors on the trunks' shoulders, that let more air in on the ground)
      ...[1, -1].flatMap(s => vents({ x0: s * 0.62, x1: s * 0.8, z: -1.3, n: 3, gap: 0.17, deep: 0.035, skinY: topY })),
      ...[1, -1].flatMap(s => vents({ x0: s * 0.34, x1: s * 0.5, z: 5.25, n: 5, gap: 0.09, deep: 0.03, skinY: topY })),
      aerial('shark', -1.55, topY), K.blade(0, bottomY(-2.2, 0), -2.2, -1));
    // the two rails the hood slides back on, let into the back behind it
    if (!plain) for (const s of [1, -1]) { const e = q => [-2.34, -2.2, -2.05, -1.9, -1.75, -1.6, -1.45, -1.3].map(z => [s * q, topY(z, q), z]); dark.push(K.strip(e(0.385), e(0.402), [0, 1, 0], K.DARK_UV, 0.014)); }
    out.frame = can.frame; out.seat = K.merge([c.seat, ...can.struts]);
  }
  // the nose boom, banded red and pale as on an aircraft that is flown to be measured, with two little vanes that feel the air
  if (!far) {
    const RED = [0.735, 0.975], PALE = [0.795, 0.975], y = -0.15, z0 = NOSE_Z + 0.1, L = 0.7, at = f => [0, y, z0 - L * f], cuts = [0, 0.2, 0.38, 0.54, 0.7, 0.84, 1], nb = plain ? 2 : 6;
    for (let i = 0; i < nb; i++) { const a = plain ? i / nb : cuts[i], b = plain ? (i + 1) / nb : cuts[i + 1]; skin.push(K.flat(K.rod(at(a), at(b), lerp(0.021, 0.011, a), 7, i < nb - 1), ...(i % 2 ? PALE : RED))); }
    if (!plain) for (const [dx, dy, f] of [[1, 0, 0.6], [0, -1, 0.44]]) { const [, , z] = at(f); dark.push(K.flat(K.rod([0, y, z], [dx * 0.1, y + dy * 0.1, z], 0.004, 4)), K.flat(K.bar([dx * 0.09, y + dy * 0.09, z - 0.03], [dx * 0.09, y + dy * 0.09, z + 0.1], 0.006 + 0.03 * dx, 0.006 - 0.03 * dy))); }
  }
  yield;
  const slatLine = out.slatLine; delete out.slatLine;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(shell), bores: nz.bore, discs: [nz.disc] });

  // Lamps, trails and vapour RIDE the wing: each is given where it is with the wing square across.
  const tip = (s, x, back) => ({ on: 'wing', at: [s * x, rise(HALF), PZ + back] });
  out.sweepAt = [150, 400];          // (at cruise, 260 metres a second, it stands some 25 degrees askew: the player sees at once what he is flying)
  const LE = s => PZ - SPAR * chord(s), TE = s => PZ + (1 - SPAR) * chord(s);
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, PIPE_Y, EXIT - 0.12]], flameWide: 0.76,
    wingtipR: tip(1, HALF - 0.05, 0.3), wingtipL: tip(-1, HALF - 0.05, 0.3),
    lights: { right: tip(1, HALF - 0.12, -0.12), left: tip(-1, HALF - 0.12, -0.12), tail: [0, FIN_Y, 7.62], beacon: [0, topY(-1.0, 0) + 0.05, -1.0] },
    mist: [{ wing: [[0.5, LE(0.5) - PZ], [HALF, LE(HALF) - PZ], [HALF, TE(HALF) - PZ], [0.5, TE(0.5) - PZ]], y: WY, rise: 0.017, on: 'wing' }],
    gun: [0.36, bottomY(-4.5, 0.36) - 0.02, -4.55],
    // (the outer pair under the shoulder rails; the belly pair with half of each missile in its trough)
    rails: [...[1, -1].map(s => [s * SHOULDER.x, SHOULDER.y - 0.0595, SHOULDER.z]), ...[1, -1].map(s => [s * BELLY.x, bottomY(-1, BELLY.x) + 0.2, BELLY.z])],
  };
  const WING = [[0.8, LE(0.8)], [HALF, LE(HALF)], [HALF, TE(HALF)], [3.52, TE(3.52)], [0.8, TE(0.8)]], TAIL = [[4.4, 0], [6.3, FIN_H], [7.42, FIN_H], [7.03, 0]];
  const band = (a, b, f0, f1) => [[a, f0(a)], [b, f0(b)], [b, f1(b)], [a, f1(a)]];
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0, LE(0)], ...WING, [0, TE(0)]],
    STAB, stabHinge: [[0.55, 6.12], [2.4, 7.12]],
    TAIL, tailFull: [[4.3, -0.1], ...TAIL, [7.02, -0.1]], finMark: { x: 6.2, y: 1.4, sx: 5.85, sy: 0.6, rx: 6.6, ry: 2.2 },
    soot: [[0, 6.2]], mark: { x: 4.6, z: 0.72, tx: 2.6, tz: 0.72 }, well: CAN.well(WELL_Z[0], WELL_Z[1], 0.03, 10),
    finish: 'smooth', radome: -5.75,
    // (seen from above the wing square across lies over the body on the same part of the sheet: what is painted on it starts outside the body)
    // bare metal: the wing's, the tailplanes' and the fin's leading edges polished, the tail unpainted and stained by its own heat
    zones: [
      ...THROAT.zones,
      { kind: 'steel', on: 'both', pts: band(0.97, HALF, x => LE(x) - 0.05, x => LE(x) + 0.13 * chord(x)) },
      { kind: 'carbon', on: 'top', mirror: false, pts: [[-0.17, -5.72], [0.17, -5.72], [0.4, -4.75], [0.3, -4.7], [-0.3, -4.7], [-0.4, -4.75]] },      // (matt black ahead of the windscreen, against glare)
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.77, 5.3], [0.77, 5.3], [0.6, 6.4], [0.6, 6.6], [-0.6, 6.6], [-0.6, 6.4]], from: [0, 6.6] },
      { kind: 'steel', on: 'both', pts: [[0.55, 5.0], [2.4, 6.76], [2.4, 6.86], [0.55, 5.16]] },
      { kind: 'steel', on: 'fin', pts: [[4.38, 0], [6.28, FIN_H], [6.4, FIN_H], [4.52, 0]] },
    ],
    vents: [[0.42, 5.25, 'top', 0.16], [-0.42, 5.25, 'top', 0.16]],
    more: [
      { pts: [[FLAP.a, PZ + 0.345 * chord(FLAP.a)], [FLAP.b, PZ + 0.345 * chord(FLAP.b)]], mirror: true }, { pts: [[AILERON.a, PZ + 0.32 * chord(AILERON.a)], [AILERON.b, PZ + 0.32 * chord(AILERON.b)]], mirror: true },      // hinges
      ...(slatLine ? [{ pts: slatLine, mirror: true }] : []),
      { pts: [[1.2, PZ + 0.16 * chord(1.2)], [3.3, PZ + 0.16 * chord(3.3)]], mirror: true },                              // a spoiler ahead of the flap
      { pts: [[-0.6, 5.3], [0.6, 5.3]] },                                                                                // where the paint stops and the bare tail begins
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
