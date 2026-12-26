// What only the GW-34 Riptide has (src/aircraft/gw34.js): its mouth, the joint its outer wings fold at, and the strong
// fittings a deck asks for. Pieces come back ready for `skin` (painted from the sheet) and `dark`.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';

const { DEG, lerp, clamp } = K;
// (flat patches in the corner of the paint sheet: bare metal, primer, red)
export const METAL = [0.855, 0.975], PALE = [0.795, 0.975], RED = [0.735, 0.975];

// ---- the mouth: one wide crescent wrapped under the chin, its corners turned up. The kit's intakes are straight rings;
// this one is bent: every point goes up by `smile` x (its share of the half-width) squared.
//   rows   [z, grow, slant] from the back of the trunk forward, round the lip and a little way inside (as K.intake's `outer`)
//   duct   the same, on inside, in the dark
export function mouth({ body, y, half, smile, square = 0.62, rake = 0.55, rows, duct, uv, n = 40, probe = 5, join = true, back = null }) {
  const [hx, hy] = half;
  const at = (a, [z, g, slant], roof) => {
    const ca = Math.cos(a), sa = Math.sin(a), ex = Math.sign(ca) * Math.abs(ca) ** square, ey = Math.sign(sa) * Math.abs(sa) ** square;
    const x = ex * hx * g, low = back ? back(z) : 0, zz = z + slant * (1 - ey) * hy * rake;
    let py = y + low + ey * hy * g + smile * (x / hx) ** 2;
    if (roof) py = Math.min(py, body.bottomY(zz, x) - 0.015);
    return [x, py, zz];
  };
  const ring = (k, roof = false) => Array.from({ length: n + 1 }, (_, c) => at(2 * Math.PI * c / n, k, roof));
  const zm = (rows[0][0] + rows[rows.length - 1][0]) / 2, zd = (duct[0][0] + duct[duct.length - 1][0]) / 2;
  const skin = [K.surface(rows.map(k => ring(k)), (px, py, pz) => uv(px, pz), null, [0, y + smile * 0.3, zm], false, probe)];
  const dark = [K.surface(duct.map(k => ring(k, true)), K.DARK_UV, null, [0, y - hy * 0.3, zd], true)];
  if (join) {
    let lip = 0; rows.forEach((o, i) => { if (o[0] < rows[lip][0]) lip = i; });
    const R = rows.slice(0, lip).reverse(), N = R.length - 1;
    for (const turn of [1, -1]) skin.push(...K.fillet({
      body, normal: [0, 1, 0], from: 0, limit: 2.6, faces: [1], r: 0.13, out: 0.13, M: 3, uvUp: (px, py, pz) => uv(px, pz), own: R.map((_, i) => i / N), lead: 0.3, trail: 0.3,
      away: J => { const v = [J[0], J[1] - y - 0.35, 0], l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l, 0]; },
      skinAt: (s, c) => { const i = Math.min(N - 1, Math.floor(c * N)); return at(90 * DEG + turn * s, K.mix3(R[i], R[i + 1], c * N - i)); },
    }));
  }
  return { skin, dark, at };
}

// a plain cylinder between two points in one flat paint
const pin = (p, q, r, paint, n = 8) => K.flat(K.rod(p, q, r, n), ...paint);
const onTop = (st, c) => { const p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; };
const under = (st, c) => { const p = K.mix3(st.le, st.te, c); return [p[0], p[1] - K.halfThick(st, c), p[2]]; };

// ---- the joint an outer wing folds at. The two halves stop a hand's width apart: between them dark, and across it, above, the
// hinge's knuckles on a long pin, below, the locking lugs; a red flag stands up beside each lock while it is not home (flush: a red tab).
//   a, b    the stations of the two wing ends that face each other (inner and outer, both lists of { le, te, t })
export function foldJoint({ sign, inner, outer }) {
  const skin = [], dark = [], cs = [0.2, 0.36, 0.52, 0.68], mid = (p, q, t = 0.5) => K.mix3(p, q, t);
  // the dark inside of the gap: a wall a little lower than both skins, from the front to the back
  const wall = [0.03, 0.12, 0.25, 0.4, 0.6, 0.8, 0.96].map(c => [onTop(inner, c), under(inner, c)]).map(([u, d]) => { const x = (inner.le[0] + outer.le[0]) / 2; return [[x, u[1] - 0.012, u[2]], [x, d[1] + 0.012, d[2]]]; });
  const half = Math.abs(outer.le[0] - inner.le[0]) / 2 + 0.004;
  for (const e of [0, 1]) {
    const face = e ? -1 : 1, line = wall.map(w => w[e]);
    dark.push(K.surface([line.map(p => [p[0] - half, p[1], p[2]]), line.map(p => [p[0] + half, p[1], p[2]])], K.DARK_UV, [0, face, 0]));
  }
  cs.forEach((c, i) => {
    // the hinge above: three knuckles in a row on their pin, half sunk into the skins
    const u = mid(onTop(inner, c), onTop(outer, c)), d = mid(under(inner, c), under(outer, c)), y = u[1] - 0.006, L = 0.15;
    for (const [k, w, r] of [[-1, 0.09, 0.03], [0, 0.1, 0.036], [1, 0.09, 0.03]]) skin.push(pin([u[0], y, u[2] + k * L * 0.66 - w / 2], [u[0], y + 1e-4, u[2] + k * L * 0.66 + w / 2], r, k ? METAL : PALE, 6));
    for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.11, 0.022, 0.2); g.translate(u[0] + s * 0.085, y + 0.006, u[2]); skin.push(F.painted(g, F.up)); }
    // the lock below: a square lug across the gap with its bolt
    const g = new THREE.BoxGeometry(0.2, 0.04, 0.1); g.translate(d[0], d[1] + 0.004, d[2]); skin.push(K.flat(g, ...METAL));
    if (i % 2) return;
    // the red tab that says whether it is locked, lying in its slot on the inner side
    const at = onTop(inner, c + 0.07), t = new THREE.BoxGeometry(0.13, 0.012, 0.045); t.translate(at[0] - sign * 0.12, at[1] + 0.004, at[2]); skin.push(K.flat(t, ...RED));
  });
  return { skin, dark };
}

// ---- a row of small round-headed bolts along a line of points (strength made visible: they catch the light one by one)
export function bolts(points, normal, r = 0.013) {
  const out = [];
  for (const p of points) { const g = new THREE.ConeGeometry(r, r * 0.7, 5, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...normal))); g.translate(p[0] + normal[0] * r * 0.3, p[1] + normal[1] * r * 0.3, p[2] + normal[2] * r * 0.3); out.push(K.flat(g, ...METAL)); }
  return out;
}

// ---- the cone's flutes: the pipe's outer shell pressed into shallow waves, `count` round it, from nothing at the ring to
// `deep` at the lip. Works on the finished pieces in place.
export function flute(pieces, { x, y, z0, z1, count, deep }) {
  for (const g of pieces) {
    const P = g.attributes.position, was = g.attributes.normal.array.slice(); let hit = false;
    for (let i = 0; i < P.count; i++) {
      const dx = P.getX(i) - x, dy = P.getY(i) - y, t = clamp((P.getZ(i) - z0) / (z1 - z0), 0, 1); if (!t) continue;
      const k = 1 - deep * t * (0.5 + 0.5 * Math.cos(Math.atan2(dy, dx) * count)) / Math.max(0.1, Math.hypot(dx, dy)); P.setXY(i, x + dx * k, y + dy * k); hit = true;
    }
    if (!hit) continue;
    g.computeVertexNormals(); const N = g.attributes.normal.array; let dot = 0; for (let i = 0; i < N.length; i++) dot += N[i] * was[i];
    if (dot < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i];
  }
  return pieces;
}

// ---- a spar strap: a doubler of thick plate lying along a wing's upper skin from span s0 to s1 between the chord shares c0 and
// c1, bevelled all round, with a row of bolts down each edge
export function strap({ at, s0, s1, bend = null, c0, c1, high = 0.011, every = 0.2 }) {
  const e = 0.03, ss = [s0, s0 + e, ...(bend ? [bend - 0.06, bend, bend + 0.06] : []), s1 - e, s1], S = ss.length - 1;
  const on = (s, c, h) => { const st = at(s), p = onTop(st, c); return [p[0], p[1] + h, p[2]]; };
  const rows = ss.map((s, i) => { const k = 0.02 / K.chordOf(at(s)); return [[c0, -0.004], [c0 + k, high], [c1 - k, high], [c1, -0.004]].map(([c, h]) => on(s, c, i && i < S ? h : -0.004)); });
  const n = Math.round((s1 - s0) / every), pts = [];
  for (let i = 0; i <= n; i++) { const s = lerp(s0 + 0.06, s1 - 0.06, i / n), k = 0.045 / K.chordOf(at(s)); pts.push(on(s, c0 + k, high), on(s, c1 - k, high)); }
  return [K.surface(rows, F.up, [0, 1, 0]), ...bolts(pts, [0, 1, 0])];
}

// ---- a dark patch let into a body's skin between z0..z1 and the section angles a0..a1 (degrees: 0 the right flank, 90 the top):
// a kick-in step, a vent, a drain
export const patch = (body, z0, z1, a0, a1) => K.surface([z0, z1].map(z => [0, 0.5, 1].map(t => {
  const a = lerp(a0, a1, t) * DEG, x = body.fus(z).w * Math.cos(a), y = Math.sin(a) >= 0 ? body.topY(z, x) : body.bottomY(z, x), n = K.bodyNormal(body, z, a);
  return [x + n[0] * 0.006, y + n[1] * 0.006, z + n[2] * 0.006];
})), K.DARK_UV, K.bodyNormal(body, (z0 + z1) / 2, (a0 + a1) / 2 * DEG));

// ---- a tie-down ring hanging in its bracket under the skin at p
export function ring(p) {
  const t = new THREE.TorusGeometry(0.05, 0.011, 4, 8); t.rotateY(Math.PI / 2); t.translate(p[0], p[1] - 0.045, p[2]);
  const g = new THREE.BoxGeometry(0.05, 0.05, 0.09); g.translate(p[0], p[1] + 0.005, p[2]);
  return [K.flat(t, ...METAL), K.flat(g, ...PALE)];
}
