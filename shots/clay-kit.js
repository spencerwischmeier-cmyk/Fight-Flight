// Stage one's own few helpers over the kit: a body from smooth unions (a deck, a spine, barrels over the engines, canted trunk sides).
import * as THREE from 'three';
import * as K from '../src/airframe-kit.js';
export { K, THREE };
export const { DEG, lerp, clamp, uvTop, uvBottom } = K;
export const top = (x, y, z) => uvTop(x, z), bottom = (x, y, z) => uvBottom(x, z);
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
export const smin = (a, b, k) => -smax(-a, -b, k);
// a smooth line through [z, v] points: never overshoots, and its bend is evened out over half a metre
export function track(p, soft = 0.45) {
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  const raw = z => { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * p[i][1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * p[i + 1][1] + (w - u) * h * m[i + 1]; };
  const z0 = p[0][0], z1 = p[n - 1][0];
  return z => { const s = soft * clamp(Math.min(z - z0, z1 - z) / (soft * 1.5), 0, 1); return (raw(z - 1.5 * s) + 2 * raw(z - 0.75 * s) + 3 * raw(z) + 2 * raw(z + 0.75 * s) + raw(z + 1.5 * s)) / 9; };
}
// half a barrel seen in section: height above its middle at u = dx / rx (p 2 a circle, 4 a soft box), run on straight past its shoulder
export const barrel = (u, p = 2) => { u = Math.abs(u); return u < 1 ? Math.pow(1 - Math.pow(u, p), 1 / p) : -6 * (u - 1); };
export const bell = u => (Math.abs(u) >= 1 ? 0 : (1 - u * u) ** 2);
// the body's sheets: any { fus, topY, bottomY }
export function sheet(body, side, zs, cols, warp = null) {
  const Y = side > 0 ? body.topY : body.bottomY;
  return zs.map((z0, r) => Array.from({ length: cols }, (_, c) => {
    const k = -Math.cos(Math.PI * c / (cols - 1)); let z = z0, x = k * body.fus(z).w, y = Y(z, x);
    if (warp) for (let i = 0; i < 16; i++) { z = z0 + warp(x, y, r); x = k * body.fus(z).w; y = Y(z, x); }
    return [x, y, z];
  }));
}
export const steps = (a, b, n, bias = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, (i / n) ** bias));
export function endWall(body, pipes, n = 81) {
  const z = body.tailZ, w = body.fus(z).w, lo = [[], []], hi = [[], []];
  for (let c = 0; c < n; c++) {
    const x = -w * Math.cos(Math.PI * c / (n - 1)), yt = body.topY(z, x), yb = body.bottomY(z, x); let d = 0;
    for (const px of pipes.xs) d = Math.max(d, pipes.r * Math.sqrt(Math.max(0, 1 - ((x - px) / pipes.r) ** 2)));
    lo[0].push([x, yb, z]); lo[1].push([x, clamp(pipes.y - d, yb, yt), z]); hi[0].push([x, clamp(pipes.y + d, yb, yt), z]); hi[1].push([x, yt, z]);
  }
  return [K.surface(lo, () => [0.665, 0.975], [0, 0, 1]), K.surface(hi, () => [0.665, 0.975], [0, 0, 1])];
}
// a flat surface (wing, tailplane) from rows of [x, leading edge, trailing edge, y, thickness of the chord]
export const wing = (rows, s, body = null) => {
  const at = x => { let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], t = (x - a[0]) / (b[0] - a[0]), v = j => lerp(a[j], b[j], t); const st = { le: [s * x, v(3), v(1)], te: [s * x, v(3), v(2)], s: x }; st.t = Math.max(0.035, (v(2) - v(1)) * v(4)); return st; };
  return { at, geo: K.flyingSurface({ at, K: 14, normal: [0, 1, 0], spans: rows.map(r => r[0]), uvUp: top, uvDown: bottom }).fixed };
};
// a fin: foot [x, y], cant from upright (outward plus), rows of [height along the fin, leading, trailing, thickness]
export const fin = (foot, cant, rows, s) => {
  const C = Math.cos(cant), S = Math.sin(cant), n = [s * C, -S, 0];
  const at = h => { let i = 0; while (i < rows.length - 2 && h > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], t = (h - a[0]) / (b[0] - a[0]), v = j => lerp(a[j], b[j], t), x = s * (foot[0] + h * S), y = foot[1] + h * C; const st = { le: [x, y, v(1)], te: [x, y, v(2)], s: h }; st.t = Math.max(0.035, (v(2) - v(1)) * v(3)); return st; };
  return { at, normal: n, geo: K.flyingSurface({ at, K: 12, normal: n, spans: rows.map(r => r[0]), uvUp: () => [0.4, 0.4], uvDown: () => [0.4, 0.4] }).fixed };
};
export function finish({ skin, dark, noz, bores, hood, bowZ, slant = 0 }) {
  const can = K.canopy({ hood, bowZ, slant, uvSkin: uvTop }); if (can.fairing) skin.push(can.fairing);
  return { parts: { skin: K.merge(skin), dark: K.merge(dark), nozzles: K.merge(noz), bores: K.merge(bores), frame: can.frame, canopy: can.glass }, movers: [] };
}

// the wing's own upper skin where it lies over the body (so that the body can flow up into it), and how far along the chord that is
export const over = (at, z, x) => { const st = at(Math.max(1e-3, Math.abs(x))), c = (z - st.le[2]) / (st.te[2] - st.le[2]); return c <= 0 || c >= 1 ? null : { y: st.le[1] + K.halfThick(st, c), c }; };
// A trunk whose front edge IS the mouth: the sheet behind starts on the raked lip, a thin rolled edge and a dark duct inside it.
export function mouths({ fore, aft, M, lip, rake, from, skin, dark, tail, cols = 97, fade = 2.4 }) {
  const go = (x, y) => (Math.abs(x) - from[0]) * rake[0] + (from[1] - y) * rake[1], d = [0, 0.05, 0.15, 0.4, 0.8, 1.3, 1.9, ...steps(2.6, tail - lip, 38)], warp = (x, y, r) => (1 - ramp(0.1, fade + 1.6, d[r])) * go(x, y);
  for (const f of [1, -1]) skin.push(K.surface(sheet(aft, f, d.map(q => lip + q), cols, warp), f > 0 ? top : bottom, [0, f, 0]));
  for (const f of [1, -1]) {
    skin.push(K.surface(sheet(fore, f, steps(fore.noseZ, lip + 0.9, 46, 1.2), 45), f > 0 ? top : bottom, [0, f, 0]));
    dark.push(K.surface(sheet(fore, f, steps(lip + 0.85, lip + 2.6, 5), 45).map(r => r.map(([x, y, z]) => [x * 0.985, y * 0.985, z])), bottom, [0, f, 0]));
  }
  for (const s of [1, -1]) {
    const it = K.intake({ sign: s, centre: [M.x, M.y], half: [M.rx, M.ry], square: 2 / M.p, lean: 0, rakeFrom: from, rake, uv: uvTop, n: 40, probe: 2,
      outer: [[lip + 0.05, 1.002, 1], [lip - 0.005, 0.998, 1], [lip - 0.02, 0.975, 1], [lip, 0.95, 1], [lip + 0.35, 0.94, 1]], duct: [[lip + 0.35, 0.94, 1], [lip + 1, 0.9, 0.7], [lip + 2, 0.8, 0.2], [lip + 2.1, 0.03, 0.2]] });
    skin.push(it.skin); dark.push(it.inside);
  }
}
export const rootJoin = (skin, { body, w, x0, x1, ahead, r = 0.26, out = 0.4 }) => skin.push(...K.fillet({ body, at: K.rooted(w.at, x0, x1, ahead), normal: [0, 1, 0], from: x0, r, out, uvUp: top, uvDown: bottom }), ...K.rootBlade({ at: w.at, x0, x1, ahead, uvUp: top, uvDown: bottom }));
// The trunk's side flares out into the wing: past v0 the barrel runs on along its own tangent, and the body's edge is carried `reach` out over the wing.
// (the tangent that leaves the barrel at v0 comes down to its middle line at exactly u = v0 ^ (1 - p): so `r`, the reach in half-widths, says where it leaves)
export const flared = (u, p, r) => { u = Math.abs(u); const v0 = Math.pow(1 + r, -1 / (p - 1)); if (u <= v0 || r < 2e-3) return barrel(u, p); const h = barrel(v0, p); return h - Math.pow(v0, p - 1) * Math.pow(h, 1 - p) * (u - v0); };
export const flange = (at, side, reach, za, zb) => z => { const a = side(z), m = a + reach * (1 - ramp(za, zb, z)); let lo = a, hi = m; if (at(a).le[2] >= z) return a; if (at(m).le[2] <= z) return m; for (let i = 0; i < 18; i++) { const q = (lo + hi) / 2; if (at(q).le[2] <= z) lo = q; else hi = q; } return lo; };
