// The shapes of the other jets: the DL-9 Quickthorn (a small single-engine delta with foreplanes) and the ST-44
// Bulwark (a big twin-engine striker). Original designs, built from curves like the first jet in jet-shape.js and
// from the same pieces (a fuselage from stations, wing-like panels, intakes, jet pipes), each from its own
// measurements. Nose along -Z, right wing along +X, up is +Y, metres.
//
// All three share the nose and the cockpit (so the view from the pilot's seat is the same in each) and the same
// paint sheet layout: everything must stay inside x -7.2 to 7.2 and z -10.5 to 10.5, and a fin inside z 3.4 to 9.2
// and 3.1 m tall, or the paint runs off the sheet. buildAirframeGeometry(id) gives the same parts as
// buildJetGeometry(); airframeShape(id) adds what jet.js needs to mount and paint them.
import * as THREE from 'three';
import { surface, panel, merge, uvTop, uvBottom, uvTail, CANOPY_Z } from './jet-shape.js';
import { airframeById } from './airframes.js';

const DEG = Math.PI / 180;
const gauss = x => Math.exp(-x * x);
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

// the nose and cockpit stations every jet shares (z, half-width, top, bottom, chine height, and two shape numbers)
const NOSE = [
  [-10.2, 0.02, 0.02, -0.02, 0.00, 2.0, 0.75],
  [-9.6, 0.17, 0.12, -0.13, -0.01, 2.0, 0.75],
  [-8.6, 0.42, 0.27, -0.32, -0.02, 1.9, 0.80],
  [-7.4, 0.66, 0.40, -0.50, -0.03, 1.8, 0.85],
  [-6.2, 0.86, 0.50, -0.66, -0.04, 1.7, 0.95],
  [-4.6, 1.12, 0.60, -0.80, -0.02, 1.7, 1.00],
];

// ---- the measurements
//   keys     fuselage stations behind the shared nose
//   humps    what stands up along the back: the spine behind the canopy, the engines (h high, w wide, at x, rising
//            between z0 and z1, and falling away again between end[0] and end[1] if given)
//   wing     stations [x, leading edge z, trailing edge z] from inside the body out to the tip
//   stab     the surfaces that tilt with the stick (tailplanes, or foreplanes), built round their pivot
//   fins     one on the centre line (mid) or a pair; stations [distance up the fin, leading z, trailing z]
//   paint    the same outlines as jet.js's painter wants them (see P0 there)
const SPECS = {
  dl9: {
    tailZ: 8.6,
    keys: [
      [-3.2, 1.24, 0.66, -0.90, -0.02, 2.0, 0.95],
      [-1.6, 1.32, 0.70, -1.06, -0.02, 2.1, 0.85],
      [0.5, 1.36, 0.72, -1.36, -0.02, 2.1, 0.80],
      [3.0, 1.30, 0.70, -1.20, -0.02, 2.1, 0.75],
      [5.5, 1.12, 0.66, -0.90, -0.02, 2.0, 0.70],
      [7.4, 0.90, 0.62, -0.70, -0.02, 2.0, 0.60],
      [8.6, 0.72, 0.60, -0.62, -0.02, 2.0, 0.55],
    ],
    humps: [{ h: 0.24, w: 0.55, x: 0, z0: -4.6, z1: -2.7, end: [3.0, 7.6] }],
    wing: { y0: -0.05, tilt: 1.5 * DEG, thick: [0.034, 0.02],
      st: [[0.8, -1.95, 7.66], [1.2, -1.2, 7.6], [2.2, 0.63, 7.47], [3.2, 2.46, 7.33], [4.2, 4.29, 7.18], [5.0, 5.75, 7.05], [5.3, 6.3, 7.0], [5.42, 6.6, 6.92]] },
    stab: { y: 0.16, pivot: [1.1, 0.16, -2.55], pitch: -0.8, roll: 0,
      st: [[1.0, -3.5, -1.9], [1.6, -3.0, -1.84], [2.2, -2.56, -1.79], [2.75, -2.15, -1.75]] },
    fins: [{ mid: true, x: 0, y: 0.5, cant: 0, st: [[-0.25, 3.6, 8.3], [0, 3.6, 8.3], [1.0, 4.83, 8.37], [2.0, 6.07, 8.43], [2.7, 6.93, 8.48], [3.0, 7.3, 8.5]] }],
    intakes: [{ x: 0, y: -1.08, hw: 0.6, hh: 0.26, lean: 0, rake: [0, 0.9], z0: -3.5, z1: 0.4, end: 0.8, one: true }],
    booms: [],
    pipes: { xs: [0], y: -0.01, z: 8.3, r: 0.63 },
    wingtip: [5.3, -0.16, 6.7],
    paint: {
      WING: [[1.2, -1.2], [5.3, 6.3], [5.3, 7.0], [3.2, 7.33], [1.2, 7.6]], wingIn: [[0.8, -2.0], [0.8, 7.4]],
      STAB: [[1.0, -3.5], [2.75, -2.15], [2.75, -1.75], [1.0, -1.9]], stabHinge: [[1.0, -2.6], [2.8, -1.95]],
      TAIL: [[3.6, 0], [7.3, 3.0], [8.5, 3.0], [8.3, 0]], tailIn: [[3.0, -0.4], [8.4, -0.4]],
      soot: [[0, 8.6]], mark: { x: 3.5, z: 5.75, tx: 3.5, tz: 5.85 },
      finMark: { x: 6.95, y: 1.3, sx: 6.85, sy: 0.62, rx: 7.65, ry: 2.2 },
    },
  },
  st44: {
    tailZ: 9.0,
    keys: [
      [-3.2, 1.66, 0.70, -0.94, 0.02, 2.2, 1.10],
      [-1.6, 2.26, 0.76, -1.02, 0.04, 2.9, 1.20],
      [0.5, 2.58, 0.78, -1.06, 0.05, 3.2, 1.25],
      [3.0, 2.64, 0.74, -1.04, 0.05, 3.2, 1.25],
      [5.5, 2.6, 0.66, -0.96, 0.05, 3.0, 1.25],
      [7.6, 2.46, 0.54, -0.82, 0.04, 2.8, 1.25],
      [9.0, 2.26, 0.42, -0.64, 0.03, 2.8, 1.25],
    ],
    humps: [
      { h: 0.26, w: 0.55, x: 0, z0: -4.6, z1: -2.7, end: [-1.0, 2.6] },
      { h: 0.42, w: 0.7, x: 1.5, z0: 0.2, z1: 4.2 },
    ],
    wing: { y0: 0.06, tilt: -1 * DEG, thick: [0.04, 0.026],
      st: [[1.7, -2.4, 4.7], [2.4, -1.9, 4.6], [3.4, -1.18, 4.45], [4.4, -0.47, 4.3], [5.4, 0.25, 3.9], [6.4, 0.96, 3.5], [7.0, 1.39, 3.26], [7.15, 1.75, 3.05]] },
    stab: { y: 0.03, pivot: [2.3, 0.03, 8.7], pitch: 1, roll: 1,
      st: [[2.3, 6.3, 9.9], [3.4, 7.17, 9.9], [4.5, 8.03, 9.9], [5.6, 8.9, 9.9]] },
    fins: [{ x: 1.55, y: 0.6, cant: 5 * DEG, st: [[-0.25, 4.4, 8.6], [0, 4.4, 8.6], [1.0, 5.27, 8.73], [2.0, 6.13, 8.87], [2.7, 6.74, 8.96], [3.0, 7.0, 9.0]] }],
    intakes: [{ x: 1.3, y: -0.52, hw: 0.55, hh: 0.4, lean: 0.04, rake: [0.8, 0.5], z0: -3.4, z1: -0.5 }],
    booms: [{ x: 2.3, y: 0.03, r: [0.36, 0.2], z: [7.0, 7.8, 8.8, 9.6, 10.05] }],
    pipes: { xs: [1.5, -1.5], y: 0.02, z: 8.7, r: 0.72 },
    wingtip: [7.05, 0.14, 2.5],
    paint: {
      WING: [[2.4, -1.9], [7.15, 1.5], [7.15, 3.2], [4.4, 4.3], [2.4, 4.6]], wingIn: [[1.6, -2.7], [1.6, 4.4]],
      STAB: [[2.3, 6.3], [5.6, 8.9], [5.6, 9.9], [2.3, 9.9]], stabHinge: [[2.3, 8.3], [5.65, 9.5]],
      TAIL: [[4.4, 0], [7.0, 3.0], [9.0, 3.0], [8.6, 0]], tailIn: [[3.7, -0.4], [8.8, -0.4]],
      soot: [[1.5, 9.0], [-1.5, 9.0]], mark: { x: 5.3, z: 2.1, tx: 5.3, tz: 2.2 },
      finMark: { x: 7.1, y: 1.3, sx: 7.0, sy: 0.62, rx: 7.9, ry: 2.25 },
    },
  },
};

// ---- the fuselage of one of them, as three functions like fus, topY and bottomY in jet-shape.js
function fuselageOf(S) {
  const K = [...NOSE, ...S.keys];
  const fus = z => {
    let i = 0;
    while (i < K.length - 2 && z > K[i + 1][0]) i++;
    const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(K.length - 1, i + 2)];
    const t = Math.min(1, Math.max(0, (z - k1[0]) / (k2[0] - k1[0])));
    const v = j => catmull(k0[j], k1[j], k2[j], k3[j], t);
    return { w: Math.max(0.02, v(1)), yt: v(2), yb: v(3), yc: v(4), a: v(5), b: v(6) };
  };
  const top = (z, x) => {
    const f = fus(z), xh = Math.min(1, Math.abs(x) / f.w);
    let y = f.yc + (f.yt - f.yc) * Math.pow(Math.max(0, 1 - Math.pow(xh, f.a)), f.b);
    const keep = 1 - Math.pow(xh, 5);
    for (const h of S.humps) y += h.h * ramp(h.z0, h.z1, z) * (h.end ? 1 - ramp(h.end[0], h.end[1], z) : 1) * gauss((Math.abs(x) - h.x) / h.w) * keep;
    return y;
  };
  const bottom = (z, x) => {
    const f = fus(z), xh = Math.min(1, Math.abs(x) / f.w);
    return f.yc - (f.yc - f.yb) * Math.pow(Math.max(0, 1 - Math.pow(xh, 2.6)), 0.62);
  };
  return { fus, top, bottom };
}

const NOSE_Z = NOSE[0][0];
function body(S, F) {
  const rowsTop = [], rowsBot = [], C = 33, R = 72;
  const ring = (z, into) => {
    const w = F.fus(z).w, top = [], bot = [];
    for (let c = 0; c < C; c++) { const x = -w * Math.cos(Math.PI * c / (C - 1)); top.push([x, F.top(z, x), z]); bot.push([x, F.bottom(z, x), z]); }
    into[0].push(top); into[1].push(bot);
  };
  for (let r = 0; r <= R; r++) ring(lerp(NOSE_Z, S.tailZ, Math.pow(r / R, 1.25)), [rowsTop, rowsBot]);
  const cap = [[], []];
  ring(S.tailZ, cap);
  return [
    surface(rowsTop, (x, y, z) => uvTop(x, z), [0, 1, 0]),
    surface(rowsBot, (x, y, z) => uvBottom(x, z), [0, -1, 0]),
    surface([cap[0][0], cap[1][0]], () => [0.985, 0.985], [0, 0, 1]),      // the back end, closed
  ];
}

function wing(W, sign) {
  const x0 = W.st[1][0], x1 = W.st[W.st.length - 1][0];
  const st = W.st.map(([x, zl, zt]) => {
    const y = W.y0 - (x - x0) * Math.tan(W.tilt), f = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    return { le: [sign * x, y, zl], te: [sign * x, y, zt], t: Math.max(0.03, (zt - zl) * lerp(W.thick[0], W.thick[1], f)) };
  });
  return panel(st, [0, 1, 0], (x, y, z) => uvTop(x, z), (x, y, z) => uvBottom(x, z));
}

function stabilator(T, sign) {
  const n = T.st.length - 1;
  const st = T.st.map(([x, zl, zt], i) => ({ le: [sign * x, T.y, zl], te: [sign * x, T.y, zt], t: Math.max(0.03, (zt - zl) * lerp(0.034, 0.024, i / n)) }));
  const g = merge(panel(st, [0, 1, 0], (x, y, z) => uvTop(x, z), (x, y, z) => uvBottom(x, z)));
  g.translate(-sign * T.pivot[0], -T.pivot[1], -T.pivot[2]);
  return g;
}

function fin(N, sign) {
  const sx = Math.sin(N.cant) * sign, sy = Math.cos(N.cant);
  const nrm = [Math.cos(N.cant) * sign, -Math.sin(N.cant), 0];            // the outward face
  const tall = N.st[N.st.length - 1][0];
  const st = N.st.map(([s, zl, zt]) => {
    const f = Math.max(0, s) / tall, bx = sign * N.x + sx * s, by = N.y + sy * s;
    return { le: [bx, by, zl], te: [bx, by, zt], t: Math.max(0.03, (zt - zl) * lerp(0.034, 0.024, f)) };
  });
  const span = (x, y) => (x - sign * N.x) * sx + (y - N.y) * sy;
  // the number reads left to right on both outer faces; a single fin shows its outer face on both sides
  return panel(st, nrm, (x, y, z) => uvTail(z, span(x, y), sign > 0, false), (x, y, z) => uvTail(z, span(x, y), sign < 0, !N.mid));
}

function boom(B, sign) {
  const rows = [], last = B.z.length - 1;
  B.z.forEach((z, i) => {
    const k = i === last ? 0.35 : 1, row = [];
    for (let c = 0; c <= 12; c++) { const a = 2 * Math.PI * c / 12; row.push([sign * B.x + Math.cos(a) * B.r[0] * k, B.y + Math.sin(a) * B.r[1] * k, z]); }
    rows.push(row);
  });
  return surface(rows, (x, y, z) => (y > B.y ? uvTop(x, z) : uvBottom(x, z)), null, [sign * B.x, B.y, (B.z[0] + B.z[last]) / 2]);
}

// An air intake: a squared-off mouth, raked back, fairing into the body behind it.
function intake(I, sign) {
  const ring = (z, grow, slant) => {
    const row = [], n = 20;
    for (let c = 0; c <= n; c++) {
      const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 0.35), ey = Math.sign(sa) * Math.pow(Math.abs(sa), 0.35);
      const x = I.x + ex * I.hw * grow + ey * I.lean, y = I.y + ey * I.hh * grow;
      row.push([sign * x, y, z + slant * ((x - (I.x - I.hw)) * I.rake[0] + ((I.y + I.hh) - y) * I.rake[1])]);
    }
    return row;
  };
  const z0 = I.z0, rows = [ring(z0, 1.0, 1), ring(z0 + 0.55, 1.03, 0.6), ring(z0 + 1.55, 1.08, 0.2), ring(I.z1, I.end ?? 1.1, 0)];
  const dark = [ring(z0 + 0.05, 0.94, 1), ring(z0 + 0.95, 0.5, 0.4)];
  return {
    skin: surface(rows, (x, y, z) => uvBottom(x, z), null, [sign * I.x, I.y, z0 + 1.5]),
    inside: surface(dark, () => [0.985, 0.985], [0, 0, -1]),
  };
}

function nozzle(P, cx) {
  const n = 28, cy = P.y, k = P.r / 0.66, z = P.z;
  const ring = (zz, rad) => { const row = []; for (let c = 0; c <= n; c++) { const a = 2 * Math.PI * c / n; row.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, zz]); } return row; };
  const outer = [ring(z, 0.66 * k), ring(z + 0.4, 0.66 * k), ring(z + 1.0, 0.60 * k), ring(z + 1.52, 0.50 * k)];
  const inner = [ring(z + 1.52, 0.47 * k), ring(z + 0.9, 0.54 * k), ring(z + 0.3, 0.52 * k)];
  const uvRing = (x, y, zz, v, u) => [u * 7, v];
  const disc = new THREE.CircleGeometry(0.52 * k, 24);        // the back wall of the pipe, which glows when the afterburner is lit
  disc.translate(cx, cy, z + 0.44);
  return { shell: surface(outer, uvRing, null, [cx, cy, z + 0.8]), bore: surface(inner, uvRing, null, [cx, cy, z + 0.8], true), disc };
}

// The same bubble as the first jet's, sat on this fuselage.
function canopy(F) {
  const rows = [], R = 26, C = 17;
  for (let r = 0; r <= R; r++) {
    const t = r / R, z = lerp(CANOPY_Z[0], CANOPY_Z[1], t), row = [];
    const w = 0.03 + 0.47 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75), h = 0.02 + 0.50 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.9);
    const base = F.top(z, w) - 0.05, mid = F.top(z, 0);
    for (let c = 0; c < C; c++) { const a = Math.PI * c / (C - 1), s = Math.sin(a); row.push([-w * Math.cos(a), lerp(base, mid, s) + h * Math.pow(s, 0.85), z]); }
    rows.push(row);
  }
  return surface(rows, (x, y, z, v, u) => [u, v], [0, 1, 0]);
}

export const SHAPED = Object.keys(SPECS);      // the jets whose shapes are in this file (the first is in jet-shape.js)

// The parts of a jet, as buildJetGeometry() gives them for the first one.
export function buildAirframeGeometry(id) {
  const S = SPECS[id];
  if (!S) return null;
  const F = fuselageOf(S);
  const skin = [...body(S, F)], dark = [], noz = [], bores = [], discs = [];
  for (const s of [1, -1]) {
    skin.push(...wing(S.wing, s));
    for (const N of S.fins) if (!N.mid || s > 0) skin.push(...fin(N, s));
    for (const B of S.booms) skin.push(boom(B, s));
    for (const I of S.intakes) if (!I.one || s > 0) { const it = intake(I, s); skin.push(it.skin); dark.push(it.inside); }
  }
  for (const x of S.pipes.xs) { const nz = nozzle(S.pipes, x); noz.push(nz.shell); bores.push(nz.bore); discs.push(nz.disc); }
  return {
    skin: merge(skin), dark: merge(dark), canopy: canopy(F),
    stabR: stabilator(S.stab, 1), stabL: stabilator(S.stab, -1),
    nozzles: merge(noz), bores: merge(bores), discs,
  };
}

// What jet.js needs to mount and paint one of these: where the tilting surfaces pivot and how they answer the
// stick, where the flames and the wingtip trails start, and the outlines for the painter.
export function airframeShape(id) {
  const S = SPECS[id];
  if (!S) return null;
  const F = fuselageOf(S), p = S.paint, P = S.pipes;
  return {
    id, serial: airframeById(id)?.serial ?? '',
    pivot: new THREE.Vector3(...S.stab.pivot), stabPitch: S.stab.pitch, stabRoll: S.stab.roll,
    flames: P.xs.map(x => [x, P.y, P.z + 1.4]), flameWide: P.r / 0.66,
    wingtip: new THREE.Vector3(...S.wingtip),
    paint: {
      fus: F.fus, NOSE_Z, TAIL_Z: S.tailZ, WING: p.WING, wingFull: [p.wingIn[0], ...p.WING, p.wingIn[1]],
      STAB: p.STAB, stabHinge: p.stabHinge, TAIL: p.TAIL, tailFull: [p.tailIn[0], ...p.TAIL, p.tailIn[1]],
      soot: p.soot, mark: p.mark, finMark: p.finMark,
    },
  };
}
