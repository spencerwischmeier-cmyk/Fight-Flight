// What only the GW-34 Riptide has (src/aircraft/gw34.js): its mouth, the joint its outer wings fold at, and the strong
// fittings a deck asks for. Pieces come back ready for `skin` (painted from the sheet) and `dark`.
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import { ductUV } from './duct-look.js';
import * as F from './foes-kit.js';

const { DEG, lerp, clamp } = K;
// (flat patches in the corner of the paint sheet: bare metal, primer, red)
export const METAL = [0.855, 0.975], PALE = [0.795, 0.975], RED = [0.735, 0.975], PRIMER = [0.795, 0.975], DARK = K.DARK_UV(0, 0, 0);

// ---- the mouth: one wide crescent wrapped under the chin, its corners turned up. The kit's intakes are straight rings;
// this one is bent: every point goes up by `smile` x (its share of the half-width) squared. Its trunk IS the belly: from the
// lip back to `melt` every point of the ring slides along its own line from the body's middle until it lies in the body's skin.
//   rows   [z, grow, slant] from the back of the trunk forward, round the lip and a little way inside (as K.intake's `outer`)
//   duct   the same, on inside, in the dark
export function mouth({ body, y, half, smile, square = 0.62, rake = 0.55, rows, duct, uv, n = 40, probe = 5, melt = [-3.7, -0.3] }) {
  const [hx, hy] = half, cy = -0.55;
  const inBody = (x, py, z) => Math.abs(x) < body.sec(z).w && py > body.bottomY(z, x) && py < body.topY(z, x);
  const skinFrom = (x, py, z) => {          // the body's skin on the line from its middle through this point
    const l = Math.hypot(x, py - cy) || 1, dx = x / l, dy = (py - cy) / l; let a = 0.1, b = 2.6;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (inBody(dx * m, cy + dy * m, z)) a = m; else b = m; }
    return [dx * a, cy + dy * a, a / l];
  };
  // (the points stand half by angle and half by the length of the edge: by angle alone the middle of the lower lip was one long straight piece)
  const edge = a => { const c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** square * hx; return [x, Math.sign(s) * Math.abs(s) ** square * hy + smile * (x / hx) ** 2]; };
  const fine = [[0, 0]]; for (let i = 1, p = edge(0); i <= 720; i++) { const a = Math.PI * i / 360, q = edge(a); fine.push([a, fine[i - 1][1] + Math.hypot(q[0] - p[0], q[1] - p[1])]); p = q; }
  const all = fine[720][1], angles = Array.from({ length: n + 1 }, (_, c) => { const t = c / n; let i = 1; while (i < 720 && 0.5 * fine[i][0] / (2 * Math.PI) + 0.5 * fine[i][1] / all < t) i++; const f = k => 0.5 * fine[k][0] / (2 * Math.PI) + 0.5 * fine[k][1] / all, u = clamp((t - f(i - 1)) / (f(i) - f(i - 1)), 0, 1); return lerp(fine[i - 1][0], fine[i][0], u); });
  const at = (a, [z, g, slant], inside) => {
    const ca = Math.cos(a), sa = Math.sin(a), ex = Math.sign(ca) * Math.abs(ca) ** square, ey = Math.sign(sa) * Math.abs(sa) ** square;
    let x = ex * hx * g, py = y + ey * hy * (g < 1 ? 1 - (1 - g) * 1.9 : g) + smile * (x / hx) ** 2; const zz = z + slant * (1 - ey) * hy * rake;
    if (inside) return [x, Math.min(py, body.bottomY(zz, x) - 0.015), zz];
    // (round 23: where the upper lip comes within a hand of the belly it goes up into it, out of sight: the plate is the roof there. It lay a finger under the skin, a bright crescent of scraps)
    if (sa > 0 && zz < melt[0] + 0.4) { const b = body.bottomY(zz, x); if (Math.abs(x) < body.sec(zz).w - 0.03) { const w = (1 - F.ramp(0.1, 0.2, b - py)) * (1 - F.ramp(0.52, 0.84, Math.abs(x) / hx)); if (w > 0) py = lerp(py, Math.max(py, b + 0.05), w); } }
    const t = F.ramp(melt[0], melt[1], zz);
    if (t) { const s = skinFrom(x, py, zz), k = Math.min(1, (1 - 0.014 / Math.hypot(s[0], s[1] - cy))); x = lerp(x, s[0] * k, t); py = lerp(py, cy + (s[1] - cy) * k, t); }
    return [x, py, zz];
  };
  const ring = (k, inside = false) => angles.map(a => at(a, k, inside));          // (the lip is as thick below, where the mouth is low, as at its sides)
  const zm = (rows[0][0] + rows[rows.length - 1][0]) / 2, zd = (duct[0][0] + duct[duct.length - 1][0]) / 2;
  return {
    skin: [K.surface(rows.map(k => ring(k)), (px, py, pz) => uv(px, pz), null, [0, y + smile * 0.3, zm], false, probe)],
    dark: [K.surface(duct.map(k => ring(k, true)), duct.length > 3 ? ductUV(duct.map(k => k[0])) : K.DARK_UV, null, [0, y - hy * 0.3, zd], true)],
  };
}
// The plate that keeps the slow air along the belly out of it: a thin sheet `gap` off the skin whose two ends come down onto it,
// from `ahead` of the lip (z) back into the mouth, the dark slot behind it, and its row of bleed holes. `wide`: half its width.
export function diverter({ body, z, wide, gap = 0.06, ahead = 0.2, back = 0.5, uv, n = 14 }) {
  const put = (dz, k, off) => { const x = k * wide, zz = z + dz + (dz < 0 ? 0.1 * k * k + 0.07 * k ** 8 : 0), a = -Math.acos(clamp(x / body.fus(zz).w, -1, 1)), m = K.bodyNormal(body, zz, a, false); return [x + m[0] * off, body.bottomY(zz, x) + m[1] * off, zz + m[2] * off]; };
  const ks = Array.from({ length: n + 1 }, (_, i) => Math.sin((i / n - 0.5) * Math.PI)), high = k => gap * Math.sqrt(Math.max(0, 1 - k ** 6));
  const sheet = (zs, extra) => zs.map(dz => ks.map(k => put(dz, k, high(k) + extra))), paint = (px, py, pz) => uv(px, pz);
  const outer = sheet([-ahead, 0, back], 0.012), plate = K.surface(outer, paint, [0, -1, 0]), inner = sheet([-ahead, 0, back], -0.004), holes = [];
  for (let i = -6; i <= 6; i++) { const k = i / 8, q = [[-0.13, -0.012], [-0.13, 0.012], [-0.1, -0.012], [-0.1, 0.012]].map(([dz, d]) => put(dz, k + d, high(k) + 0.0145)); holes.push(K.surface([[q[0], q[1]], [q[2], q[3]]], K.DARK_UV, [0, -1, 0])); }
  return {
    skin: [plate, K.surface(inner, K.DARK_UV, [0, 1, 0]), K.litAs(K.surface([inner[0], outer[0]], paint, [0, 0, -1]), plate)],          // (its edge lit as the plate: it was a white line with a horn at each end)
    dark: [K.surface([-ahead * 0.5, back].map(dz => ks.map(k => put(dz, k * 0.96, 0.006))), K.DARK_UV, [0, -1, 0]), ...holes],
  };
}

// a plain cylinder between two points in one flat paint
const pin = (p, q, r, paint, n = 8) => K.flat(K.rod(p, q, r, n), ...paint);
const onTop = (st, c) => { const p = K.mix3(st.le, st.te, c); return [p[0], p[1] + K.halfThick(st, c), p[2]]; };
const under = (st, c) => { const p = K.mix3(st.le, st.te, c); return [p[0], p[1] - K.halfThick(st, c), p[2]]; };

// ---- the joint an outer wing folds at. The two halves stop a hand's width apart: between them dark, and across it, above, the
// hinge's knuckles on a long pin, below, the locking lugs; a red flag stands up beside each lock while it is not home (flush: a red tab).
//   inner, outer    the stations of the two wing ends that face each other; tilt: how the wing climbs there; folds: it is to fold in earnest:
//   then what goes up with the outer wing comes back as `outer`, and the two ends are made as the ribs they are, for they will be seen
export const foldPin = ({ inner, outer }) => { const u = K.mix3(onTop(inner, 0.4), onTop(outer, 0.4), 0.5); return [u[0], u[1] - 0.004, u[2]]; };          // (the line it turns about: through the knuckles)
export function foldJoint({ sign, inner, outer, folds = false, tilt = 11 * DEG }) {
  const skin = [], dark = [], over = folds ? [] : skin, cs = [0.2, 0.36, 0.52, 0.68], mid = (p, q, t = 0.5) => K.mix3(p, q, t);
  // (round 20: the halves meet within two centimetres when it is spread, as they do on any carrier aircraft that flies, and what closes the gap wears the coat; it goes up with the outer
  // wing. A trench a hand wide, pale inside, with steel beads in it, was the first thing one saw from the chase camera, dotted black along both sides. Each edge of this strip lies on its own
  // half's skin: the outer wing stands a centimetre higher here, and level with the inner one the strip left that step bare)
  const dir = Math.sign(outer.le[0] - inner.le[0]);
  for (const e of [0, 1]) {
    const on = e ? under : onTop, d = e ? -0.0015 : 0.0015, row = st => [0.006, 0.03, 0.08, 0.16, 0.28, 0.42, 0.58, 0.74, 0.88, 0.985].map(c => { const p = on(st, c); return [p[0] + (st === inner ? -1 : 1) * dir * 0.004, p[1] + d, p[2]]; });
    const g = F.painted(K.surface([row(inner), row(outer)], F.up, [0, e ? -1 : 1, 0]), e ? F.down : F.up), N = g.attributes.normal, t = Math.tan(tilt) * sign, l = Math.hypot(1, t); for (let i = 0; i < N.count; i++) N.setXYZ(i, (e ? 1 : -1) * t / l, (e ? -1 : 1) / l, 0);      // (lit as the wing, not as the little slope it is)
    over.push(g);
  }
  cs.forEach((c, i) => {
    // the hinge above: three knuckles in a row on their pin, half sunk into the skins
    const u = mid(onTop(inner, c), onTop(outer, c)), d = mid(under(inner, c), under(outer, c)), y = u[1] - 0.019, L = 0.15;      // (round 20: a centimetre and a half stands out, not three: their flanks were black rings from the chase camera)
    for (const [k, w, r] of [[-1, 0.1, 0.028], [0, 0.11, 0.033], [1, 0.1, 0.028]]) skin.push(F.painted(pin([u[0], y, u[2] + k * L * 0.66 - w / 2], [u[0], y + 1e-4, u[2] + k * L * 0.66 + w / 2], r, PALE, 8), F.up));
    // the lock below: a square lug across the joint
    const g = new THREE.BoxGeometry(0.16, 0.03, 0.09); g.rotateZ(sign * tilt); g.translate(d[0], d[1] + 0.002, d[2]); over.push(F.painted(g, F.down));
    if (i % 2) return;
    // the red tab that says whether it is locked, lying in its slot on the inner side
    const at = onTop(inner, c + 0.07), t = new THREE.BoxGeometry(0.13, 0.014, 0.045); t.rotateZ(sign * tilt); t.translate(at[0] - sign * 0.12, at[1] - 0.002 - 0.12 * Math.tan(tilt), at[2]); skin.push(K.flat(t, ...RED));
  });
  // the two ribs: primer, with the holes that lighten them and a spar's end at the front and the back
  if (folds) for (const [st, face, to] of [[inner, sign, skin], [outer, -sign, over]]) {
    const x = st.le[0] + face * 0.006, at = (c, k, off = 0) => { const u = onTop(st, c), d = under(st, c); return [x + face * off, lerp(d[1], u[1], k), u[2]]; };
    to.push(K.flat(K.surface([0.05, 0.2, 0.45, 0.7, 0.9].map(c => [at(c, 0.1), at(c, 0.9)]), F.up, [face, 0, 0]), ...PRIMER));
    for (const [a, b] of [[0.09, 0.17], [0.25, 0.34], [0.4, 0.5], [0.56, 0.65], [0.72, 0.82]]) to.push(K.flat(K.surface([a, b].map(c => [at(c, 0.28, 0.004), at(c, 0.72, 0.004)]), F.up, [face, 0, 0]), ...DARK));
  }
  return { skin, dark, outer: folds ? over : [] };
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
export function strap({ at, s0, s1, bend = null, c0, c1, high = 0.011, every = 0.4 }) {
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

// ---- a wingtip's lamp: a small smooth glass let into the tip's edge from z0 to z1 at (x, y), polished like the metal behind it
export const lampGlass = (x, y, z0, z1, r = 0.034) => K.pod({ x, y, rx: r, ry: r * 0.8, n: 6, stations: [[z0, 0.1], [lerp(z0, z1, 0.25), 0.8], [lerp(z0, z1, 0.6), 1], [z1, 0.35]], uvTop: () => [0.605, 0.975], uvBottom: () => [0.605, 0.975] });

// The same as a row of thin slats from z on, `n` of them `gap` apart: the painter's lines where the kit knows how to hand them over (a slat is
// narrower than a dot of the picture from the chase camera, and as triangles it came out as dashes), else dark patches.
export function slats(body, { z, n, gap = 0.1, wide = 0.05, a0, a1 }) {
  const row = i => z + i * gap;
  if (!K.inked) return Array.from({ length: n }, (_, i) => patch(body, row(i), row(i) + wide, a0, a1));
  return [K.inked(Array.from({ length: n }, (_, i) => ({ uv: [0, 0.5, 1].map(t => F.uvTop(body.fus(row(i)).w * Math.cos(lerp(a0, a1, t) * DEG), row(i) + wide / 2)), w: wide * 0.9, kind: 'slat' })))];
}

// ---- a tie-down ring hanging in its bracket under the skin at p
export function ring(p) {
  const t = new THREE.TorusGeometry(0.05, 0.011, 4, 8); t.rotateY(Math.PI / 2); t.translate(p[0], p[1] - 0.045, p[2]);
  const g = new THREE.BoxGeometry(0.05, 0.05, 0.09); g.translate(p[0], p[1] + 0.005, p[2]);
  return [K.flat(t, ...METAL), K.flat(g, ...PALE)];
}
