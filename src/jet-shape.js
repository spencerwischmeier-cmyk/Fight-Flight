// The jet's shape: an original twin-engine airframe, built from curves instead of loaded from a file.
// Nose points along -Z, right wing along +X, up is +Y. Units are metres.
import * as THREE from 'three';

const DEG = Math.PI / 180;
const gauss = x => Math.exp(-x * x);
const lerp = (a, b, t) => a + (b - a) * t;

// ---- fuselage: half-width, top, bottom and chine height along its length
const KEYS = [
  // z       w     yt     yb     yc     a    b
  [-10.2, 0.02, 0.02, -0.02, 0.00, 2.0, 0.75],
  [-9.6, 0.17, 0.12, -0.13, -0.01, 2.0, 0.75],
  [-8.6, 0.42, 0.27, -0.32, -0.02, 1.9, 0.80],
  [-7.4, 0.66, 0.40, -0.50, -0.03, 1.8, 0.85],
  [-6.2, 0.86, 0.50, -0.66, -0.04, 1.7, 0.95],
  [-4.6, 1.12, 0.60, -0.80, -0.02, 1.7, 1.00],
  [-3.2, 1.56, 0.68, -0.88, 0.02, 2.0, 1.10],
  [-1.6, 2.05, 0.72, -0.92, 0.05, 2.4, 1.25],
  [0.5, 2.32, 0.72, -0.92, 0.06, 2.6, 1.30],
  [3.0, 2.38, 0.66, -0.88, 0.06, 2.6, 1.30],
  [5.5, 2.30, 0.56, -0.80, 0.05, 2.6, 1.30],
  [7.4, 2.08, 0.44, -0.66, 0.04, 2.6, 1.30],
  [8.5, 1.84, 0.34, -0.52, 0.03, 2.6, 1.30],
];
export const NOSE_Z = -10.2, TAIL_Z = 8.5;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
export function fus(z) {
  let i = 0;
  while (i < KEYS.length - 2 && z > KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const t = Math.min(1, Math.max(0, (z - k1[0]) / (k2[0] - k1[0])));
  const v = j => catmull(k0[j], k1[j], k2[j], k3[j], t);
  return { w: Math.max(0.02, v(1)), yt: v(2), yb: v(3), yc: v(4), a: v(5), b: v(6) };
}
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ENGINE_X = 1.02;
export function topY(z, x) {
  const f = fus(z), xh = Math.min(1, Math.abs(x) / f.w);
  let y = f.yc + (f.yt - f.yc) * Math.pow(Math.max(0, 1 - Math.pow(xh, f.a)), f.b);
  const keep = 1 - Math.pow(xh, 5);
  // the two engines show as long humps down the back, with a trough between them
  y += 0.34 * ramp(0.4, 4.5, z) * gauss((Math.abs(x) - ENGINE_X) / 0.6) * keep;
  // the spine running back from the canopy
  y += 0.26 * ramp(-4.6, -2.7, z) * (1 - ramp(-1.2, 3.2, z)) * gauss(x / 0.5) * keep;
  return y;
}
export function bottomY(z, x) {
  const f = fus(z), xh = Math.min(1, Math.abs(x) / f.w);
  return f.yc - (f.yc - f.yb) * Math.pow(Math.max(0, 1 - Math.pow(xh, 2.6)), 0.62);
}

// ---- outlines seen from above, shared by the mesh and the paint
export const WING = [[2.2, -1.6], [6.7, 2.75], [6.52, 4.55], [3.9, 6.9], [2.2, 6.4]];        // x, z
export const STAB = [[1.95, 6.95], [4.55, 9.25], [4.55, 10.2], [1.95, 10.0]];
export const TAIL = [[3.9, 0], [6.7, 2.75], [8.7, 2.75], [8.0, 0]];                         // z, distance up the fin
export const TAIL_ROOT = [1.74, 0.62], TAIL_CANT = 27 * DEG;
export const WINGTIP = new THREE.Vector3(6.6, -0.1, 3.7);

// ---- where each surface lands in the paint sheet
export const uvTop = (x, z) => [0.25 + x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvBottom = (x, z) => [0.75 - x * (0.5 / 14.4), (z + 10.5) * (0.74 / 21.0)];
export const uvTail = (z, s, flip, inner) => {
  let u = (z - 3.4) / 5.8;
  if (flip) u = 1 - u;
  return [(inner ? 0.25 : 0) + u * 0.25, 0.76 + (s / 3.1) * 0.23];
};

// A grid of points turned into a smooth surface. `expect` says which way it should face.
export function surface(rows, uvFn, expect, center, inward = false) {
  const R = rows.length, C = rows[0].length;
  const pos = new Float32Array(R * C * 3), uv = new Float32Array(R * C * 2);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const p = rows[r][c], i = r * C + c;
    pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
    const t = uvFn(p[0], p[1], p[2], r / (R - 1), c / (C - 1));
    uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1];
  }
  const idx = [];
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
    const a = r * C + c, b = a + C, d = a + 1, e = b + 1;
    idx.push(a, b, d, d, b, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  let dot = 0;
  for (let i = 0; i < n.count; i++) {
    const ex = center ? pos[i * 3] - center[0] : expect[0], ey = center ? pos[i * 3 + 1] - center[1] : expect[1], ez = center ? pos[i * 3 + 2] - center[2] : expect[2];
    dot += n.getX(i) * ex + n.getY(i) * ey + n.getZ(i) * ez;
  }
  if (inward ? dot > 0 : dot < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

export function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, ov * 3);
    nor.set(g.attributes.normal.array, ov * 3);
    uv.set(g.attributes.uv.array, ov * 2);
    const src = g.index.array;
    for (let i = 0; i < src.length; i++) idx[oi + i] = src[i] + ov;
    ov += g.attributes.position.count; oi += src.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function fuselage() {
  const rowsTop = [], rowsBot = [], C = 33, R = 72;
  for (let r = 0; r <= R; r++) {
    const t = r / R;
    const z = lerp(NOSE_Z, TAIL_Z, Math.pow(t, 1.25));        // more rings toward the nose, where it curves most
    const w = fus(z).w, top = [], bot = [];
    for (let c = 0; c < C; c++) {
      const x = -w * Math.cos(Math.PI * c / (C - 1));
      top.push([x, topY(z, x), z]);
      bot.push([x, bottomY(z, x), z]);
    }
    rowsTop.push(top); rowsBot.push(bot);
  }
  const g = [
    surface(rowsTop, (x, y, z) => uvTop(x, z), [0, 1, 0]),
    surface(rowsBot, (x, y, z) => uvBottom(x, z), [0, -1, 0]),
  ];
  // close the back end
  const cap = [], z = TAIL_Z, w = fus(z).w;
  for (const side of [1, 0]) {
    const row = [];
    for (let c = 0; c < C; c++) { const x = -w * Math.cos(Math.PI * c / (C - 1)); row.push([x, side ? topY(z, x) : bottomY(z, x), z]); }
    cap.push(row);
  }
  g.push(surface(cap, () => [0.985, 0.985], [0, 0, 1]));
  return g;
}

// A wing-like panel through a list of stations, each with a leading edge, trailing edge and thickness.
export function panel(stations, nrm, uvUp, uvDown) {
  const K = 11, up = [], down = [];
  const peak = Math.pow(0.375, 0.6) * 0.625;
  for (const st of stations) {
    const a = [], b = [];
    for (let k = 0; k <= K; k++) {
      const c = 0.5 - 0.5 * Math.cos(Math.PI * k / K);
      const h = st.t * 0.5 * Math.pow(c, 0.6) * (1 - c) / peak;
      const p = [lerp(st.le[0], st.te[0], c), lerp(st.le[1], st.te[1], c), lerp(st.le[2], st.te[2], c)];
      a.push([p[0] + nrm[0] * h, p[1] + nrm[1] * h, p[2] + nrm[2] * h]);
      b.push([p[0] - nrm[0] * h, p[1] - nrm[1] * h, p[2] - nrm[2] * h]);
    }
    up.push(a); down.push(b);
  }
  return [surface(up, uvUp, nrm), surface(down, uvDown, [-nrm[0], -nrm[1], -nrm[2]])];
}

function wing(sign) {
  const y = x => 0.05 - (x - 2.2) * Math.tan(2 * DEG);
  const le = x => -1.6 + (x - 2.2) * (2.75 + 1.6) / 4.5;
  const te = x => (x < 3.9 ? lerp(6.4, 6.9, (x - 2.2) / 1.7) : lerp(6.9, 4.55, (x - 3.9) / (6.52 - 3.9)));
  const st = [];
  for (const x of [1.6, 2.2, 3.05, 3.9, 4.8, 5.7, 6.4, 6.7]) {
    const xt = Math.min(x, 6.52), zl = le(x), zt = Math.max(zl + 0.2, x > 6.52 ? lerp(4.55, 2.95, (x - 6.52) / 0.18) : te(xt));
    const chord = zt - zl;
    st.push({ le: [sign * x, y(x), zl], te: [sign * x, y(x), zt], t: Math.max(0.03, chord * lerp(0.036, 0.022, (x - 1.6) / 5.1)) });
  }
  return panel(st, [0, 1, 0], (x, y2, z) => uvTop(x, z), (x, y2, z) => uvBottom(x, z));
}

// Tailplanes are built around their own pivot so they can tilt.
export const STAB_PIVOT = new THREE.Vector3(1.95, 0.02, 8.6);
function stabilator(sign) {
  const st = [];
  for (const x of [1.95, 2.8, 3.7, 4.55]) {
    const f = (x - 1.95) / 2.6;
    const zl = lerp(6.95, 9.25, f), zt = lerp(10.0, 10.2, f);
    st.push({ le: [sign * x, 0.02, zl], te: [sign * x, 0.02, zt], t: Math.max(0.03, (zt - zl) * lerp(0.034, 0.024, f)) });
  }
  const g = merge(panel(st, [0, 1, 0], (x, y, z) => uvTop(x, z), (x, y, z) => uvBottom(x, z)));
  g.translate(-sign * STAB_PIVOT.x, -STAB_PIVOT.y, -STAB_PIVOT.z);
  return g;
}

function fin(sign) {
  const sx = Math.sin(TAIL_CANT) * sign, sy = Math.cos(TAIL_CANT);
  const nrm = [Math.cos(TAIL_CANT) * sign, -Math.sin(TAIL_CANT), 0];     // the outward face
  const st = [];
  for (const s of [-0.25, 0, 0.9, 1.8, 2.5, 2.75]) {
    const f = Math.max(0, s) / 2.75;
    const zl = lerp(3.9, 6.7, f), zt = lerp(8.0, 8.7, f);
    const base = [sign * TAIL_ROOT[0] + sx * s, TAIL_ROOT[1] + sy * s];
    st.push({ le: [base[0], base[1], zl], te: [base[0], base[1], zt], t: Math.max(0.03, (zt - zl) * lerp(0.034, 0.024, f)), s });
  }
  const span = (x, y) => (x - sign * TAIL_ROOT[0]) * sx + (y - TAIL_ROOT[1]) * sy;
  // text reads left to right on both outer faces, so the right fin's sheet is mirrored
  return panel(st, nrm, (x, y, z) => uvTail(z, span(x, y), sign > 0, false), (x, y, z) => uvTail(z, span(x, y), sign < 0, true));
}

// Short booms that carry the tailplanes past the engines.
function boom(sign) {
  const rows = [];
  for (const z of [6.6, 7.4, 8.4, 9.3, 9.75]) {
    const k = z > 9.3 ? 0.35 : 1, row = [];
    for (let c = 0; c <= 12; c++) {
      const a = 2 * Math.PI * c / 12;
      row.push([sign * 2.0 + Math.cos(a) * 0.34 * k, 0.02 + Math.sin(a) * 0.2 * k, z]);
    }
    rows.push(row);
  }
  return surface(rows, (x, y, z) => (y > 0.02 ? uvTop(x, z) : uvBottom(x, z)), null, [sign * 2.0, 0.02, 8.2]);
}

// Air intakes: slanted boxes tucked under the leading-edge extension.
function intake(sign) {
  const rows = [], dark = [];
  const ring = (z, grow, slant) => {
    const row = [], n = 20;
    for (let c = 0; c <= n; c++) {
      const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 0.35), ey = Math.sign(sa) * Math.pow(Math.abs(sa), 0.35);
      const x = 1.1 + ex * 0.38 * grow + ey * 0.05, y = -0.47 + ey * 0.34 * grow;
      row.push([sign * x, y, z + slant * ((x - 0.72) * 0.8 + (-0.13 - y) * 0.5)]);
    }
    return row;
  };
  rows.push(ring(-3.55, 1.0, 1), ring(-3.0, 1.03, 0.6), ring(-2.0, 1.08, 0.2), ring(-0.6, 1.1, 0));
  dark.push(ring(-3.5, 0.94, 1), ring(-2.6, 0.5, 0.4));
  const c0 = [sign * 1.1, -0.47, -2];
  return {
    skin: surface(rows, (x, y, z) => uvBottom(x, z), null, c0),
    inside: surface(dark, () => [0.985, 0.985], [0, 0, -1]),
  };
}

// ---- the canopy, and the cockpit under it
export const CANOPY_Z = [-6.75, -2.35];
// The bubble at a station along its length: half-width, height, and the fuselage it sits on.
export function canopyAt(z) {
  const t = Math.min(1, Math.max(0, (z - CANOPY_Z[0]) / (CANOPY_Z[1] - CANOPY_Z[0])));
  // rises quickly at the windscreen, then tapers a long way back into the spine
  const rise = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75);
  const w = 0.03 + 0.47 * rise, h = 0.02 + 0.50 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.9);
  return { w, h, base: topY(z, w) - 0.05, mid: topY(z, 0) };
}
// A point on the bubble: `a` runs from 0 at the left sill, over the top, to PI at the right sill.
export function canopyPoint(z, a) {
  const c = canopyAt(z), s = Math.sin(a);
  return [-c.w * Math.cos(a), lerp(c.base, c.mid, s) + c.h * Math.pow(s, 0.85), z];
}
function canopy() {
  const rows = [], R = 26, C = 17;
  for (let r = 0; r <= R; r++) {
    const z = lerp(CANOPY_Z[0], CANOPY_Z[1], r / R), row = [];
    for (let c = 0; c < C; c++) row.push(canopyPoint(z, Math.PI * c / (C - 1)));
    rows.push(row);
  }
  return surface(rows, (x, y, z, v, u) => [u, v], [0, 1, 0]);
}
// Where the pilot's eyes are, and the well the pilot sits in: an opening in the top of the fuselage,
// inside the line of the canopy, from the instrument panel back to the seat.
export const EYE = new THREE.Vector3(0, 0.84, -5.15);
export const WELL = { z0: -6.0, z1: -4.42, floor: -0.3 };
export const wellHalf = z => canopyAt(z).w - 0.055;
export function wellOutline(n = 14) {          // seen from above: [x, z] all the way round
  const right = [];
  for (let i = 0; i <= n; i++) { const z = lerp(WELL.z0, WELL.z1, i / n); right.push([wellHalf(z), z]); }
  return [...right, ...right.map(p => [-p[0], p[1]]).reverse()];
}

function nozzle(sign) {
  const outer = [], inner = [], n = 28, cx = sign * ENGINE_X, cy = 0.02;
  const ring = (z, rad) => { const row = []; for (let c = 0; c <= n; c++) { const a = 2 * Math.PI * c / n; row.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z]); } return row; };
  outer.push(ring(8.2, 0.66), ring(8.6, 0.66), ring(9.2, 0.60), ring(9.72, 0.50));
  inner.push(ring(9.72, 0.47), ring(9.1, 0.54), ring(8.5, 0.52));
  const uvRing = (x, y, z, v, u) => [u * 7, v];
  const g = surface(outer, uvRing, null, [cx, cy, 9]);
  const bore = surface(inner, uvRing, null, [cx, cy, 9], true);
  // the back wall of the pipe, which glows when the afterburner is lit
  const disc = new THREE.CircleGeometry(0.52, 24);
  disc.translate(cx, cy, 8.64);
  return { shell: g, bore, disc };
}

export function buildJetGeometry() {
  const skin = [...fuselage()];
  const dark = [];
  const noz = [], bores = [], discs = [];
  for (const s of [1, -1]) {
    skin.push(...wing(s), ...fin(s), boom(s));
    const it = intake(s);
    skin.push(it.skin); dark.push(it.inside);
    const nz = nozzle(s);
    noz.push(nz.shell); bores.push(nz.bore); discs.push(nz.disc);
  }
  return {
    skin: merge(skin), dark: merge(dark), canopy: canopy(),
    stabR: stabilator(1), stabL: stabilator(-1),
    nozzles: merge(noz), bores: merge(bores), discs,
  };
}

// Enemy jets are the same airframe folded into one mesh, so a whole flight of them draws in a single call.
// The canopy, jet pipes and dark insides point at small flat patches in a corner of the paint sheet.
export function buildEnemyGeometry() {
  const g = buildJetGeometry();
  const flat = (geo, u, v) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return geo; };
  g.stabR.translate(STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z);
  g.stabL.translate(-STAB_PIVOT.x, STAB_PIVOT.y, STAB_PIVOT.z);
  for (const d of g.discs) d.dispose();
  return merge([g.skin, g.dark, flat(g.canopy, 0.915, 0.975), flat(g.nozzles, 0.855, 0.975), flat(g.bores, 0.975, 0.975), g.stabR, g.stabL]);
}

// A missile: a thin body with four fins, nose along -Z, about 3.4 m long.
export function buildMissileGeometry() {
  const body = new THREE.CylinderGeometry(0.085, 0.085, 3.0, 8, 1, false);
  body.rotateX(Math.PI / 2);
  const nose = new THREE.ConeGeometry(0.085, 0.5, 8);
  nose.rotateX(-Math.PI / 2); nose.translate(0, 0, -1.75);
  const parts = [body, nose];
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.BoxGeometry(0.46, 0.012, 0.42);
    fin.translate(0.2, 0, 1.25); fin.rotateZ(i * Math.PI / 2 + Math.PI / 4);
    parts.push(fin);
  }
  for (const part of parts) { const uv = part.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.5); }
  return merge(parts);
}

// An enemy jet a long way off is drawn from this instead of the full airframe: the same outline and the same
// paint, about a hundredth of the triangles (a five-sided body, flat wings, tailplanes and fins; no canopy, no
// jet pipes). Past a few hundred metres the two cannot be told apart.
export function buildFarEnemyGeometry() {
  const top = [], bot = [];
  for (const z of [NOSE_Z, -8.2, -5.6, -2.6, 1, 4.5, TAIL_Z]) {
    const w = fus(z).w, a = [], b = [];
    for (const u of [-1, -0.55, 0, 0.55, 1]) { const x = u * w; a.push([x, topY(z, x), z]); b.push([x, bottomY(z, x), z]); }
    top.push(a); bot.push(b);
  }
  const g = [surface(top, (x, y, z) => uvTop(x, z), [0, 1, 0]), surface(bot, (x, y, z) => uvBottom(x, z), [0, -1, 0])];
  // a flat panel through stations of [x, y, z at the leading edge, z at the trailing edge], seen from both sides
  const flat = (st, nrm, uvUp, uvDown) => {
    const rows = st.map(s => [[s[0], s[1], s[2]], [s[0], s[1], s[3]]]);
    g.push(surface(rows, uvUp, nrm), surface(rows.map(r => r.map(p => [p[0] - nrm[0] * 0.03, p[1] - nrm[1] * 0.03, p[2]])), uvDown, [-nrm[0], -nrm[1], -nrm[2]]));
  };
  const up = (x, y, z) => uvTop(x, z), down = (x, y, z) => uvBottom(x, z);
  for (const s of [1, -1]) {
    flat([[s * 1.6, 0.06, -2.18, 6.2], [s * 3.9, 0, 0.04, 6.9], [s * 6.6, -0.1, 2.65, 4.4]], [0, 1, 0], up, down);          // wing
    flat([[s * 1.95, 0.02, 6.95, 10.0], [s * 4.55, 0.02, 9.25, 10.2]], [0, 1, 0], up, down);                                // tailplane
    const sx = Math.sin(TAIL_CANT) * s, sy = Math.cos(TAIL_CANT), span = (x, y) => (x - s * TAIL_ROOT[0]) * sx + (y - TAIL_ROOT[1]) * sy;
    flat([[s * TAIL_ROOT[0], TAIL_ROOT[1], 3.9, 8.0], [s * TAIL_ROOT[0] + sx * 2.75, TAIL_ROOT[1] + sy * 2.75, 6.7, 8.7]], [Math.cos(TAIL_CANT) * s, -Math.sin(TAIL_CANT), 0],
      (x, y, z) => uvTail(z, span(x, y), s > 0, false), (x, y, z) => uvTail(z, span(x, y), s < 0, true));                   // fin
  }
  return merge(g);
}
