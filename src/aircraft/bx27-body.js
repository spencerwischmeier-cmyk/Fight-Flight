// The BX-27's own pieces (docs/AIRCRAFT.md): a body made of round things under one skin, and intakes that grow out of it.
//   curve(rows)      a smooth line through [z, a, b, ...] that never overshoots them
//   blended(...)     a body as the kit knows one (fus, sec, topY, bottomY): a flat section with tubes in it, all run together
//   skinOf(...)      its skin between two stations, with the light of the true curve; endWall(...) closes it round the pipes
//   cowl(...)        an intake whose trunk starts as the mouth's own frame and ends as the body's own shoulder: no edge between them
import * as K from '../airframe-kit.js';
import { ductUV } from './duct-look.js';

const { DEG, lerp, clamp, uvTop, uvBottom } = K;

export function curve(rows) {
  const n = rows.length, m = rows[0].length - 1, S = rows.map(() => new Float64Array(m));
  for (let j = 0; j < m; j++) {
    const d = rows.slice(1).map((r, i) => (r[j + 1] - rows[i][j + 1]) / (r[0] - rows[i][0]));
    for (let i = 0; i < n; i++) {
      if (i === 0) S[i][j] = d[0]; else if (i === n - 1) S[i][j] = d[n - 2]; else if (d[i - 1] * d[i] <= 0) S[i][j] = 0;
      else { const h0 = rows[i][0] - rows[i - 1][0], h1 = rows[i + 1][0] - rows[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; S[i][j] = (a + b) / (a / d[i - 1] + b / d[i]); }
    }
  }
  return z => {
    let i = 0; while (i < n - 2 && z > rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h, 0, 1), u = 1 - t, c0 = u * u * (1 + 2 * t), c1 = h * t * u * u, c2 = t * t * (3 - 2 * t), c3 = h * t * t * u, out = new Array(m);
    for (let j = 0; j < m; j++) out[j] = a[j + 1] * c0 + S[i][j] * c1 + b[j + 1] * c2 - S[i + 1][j] * c3;
    return out;
  };
}
export const line1 = rows => { const f = curve(rows); return x => f(x)[0]; };

// The higher of two heights, with the corner between them filled in over `k` metres.
const both = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
// A tube's height across it, 1 on its crown, and on down past its side in a straight line (so that the corner there can be filled).
const D = 0.95, round = (d, p) => { if (d <= D) return (1 - d ** p) ** (1 / p); const q = 1 - D ** p; return q ** (1 / p) - (D ** (p - 1)) * q ** (1 / p - 1) * (d - D); };

// base rows: [z, half-width, top, bottom, height of the side's edge, a, b, a and b underneath] (a high: boxy; b high: peaky)
// `spine` rows: [z, half-width, height]: a soft ridge along the middle of the back
// tubes: { rows: [z, x, y, half-width, up, down, p above, p below], k above, kDown below }, one on each side where x is not 0
export function blended({ base, spine = null, tubes = [], sharp = 30 }) {
  const B = curve(base), R = spine && curve(spine), T = tubes.map(t => ({ k: t.k, kDown: t.kDown ?? t.k, at: curve(t.rows), z0: t.rows[0][0] }));
  const at = [NaN, NaN, NaN, NaN], held = [null, null, null, null]; let next = 0;
  const sec = z => {
    for (let i = 0; i < 4; i++) if (at[i] === z) return held[i];
    const [w, yt, yb, yc, a, b, au, bu] = B(z), s = { w: Math.max(0.02, w), yt, yb, yc, a, b, au, bu, R: R && R(z), T: T.filter(t => z >= t.z0).map(t => ({ k: t.k, kDown: t.kDown, v: t.at(z) })) };
    at[next] = z; held[next] = s; next = (next + 1) % 4; return s;
  };
  const high = (z, x, up) => {
    const s = sec(z), xh = Math.min(1, Math.abs(x) / s.w); if (xh >= 1) return 0;
    let H = (up ? s.yt - s.yc : s.yc - s.yb) * Math.max(0, 1 - xh ** (up ? s.a : s.au)) ** (up ? s.b : s.bu);
    if (up && s.R) H += s.R[1] * Math.exp(-((x / s.R[0]) ** 2)) * (1 - xh ** 4);
    for (const { k, kDown, v } of s.T) {
      const [cx, cy, rx, ru, rd, p, pd] = v, q = side => round(Math.abs(x - side * cx) / rx, up ? p : pd) * (up ? ru : rd) + (up ? cy - s.yc : s.yc - cy);
      H = both(H, cx > 0.01 ? both(q(1), q(-1), 0.12) : q(1), up ? k : kDown);
    }
    return H * (1 - xh ** sharp) ** 0.7;
  };
  return { sec, fus: sec, topY: (z, x) => sec(z).yc + high(z, x, true), bottomY: (z, x) => sec(z).yc - high(z, x, false), noseZ: base[0][0], tailZ: base[base.length - 1][0] };
}
// Two bodies, the slim one ahead turning into the broad one between z0 and z1 (hidden inside the intakes).
export function joined(fore, aft, z0, z1) {
  const r = z => { const t = clamp((z - z0) / (z1 - z0), 0, 1); return t * t * (3 - 2 * t); }, kept = [NaN, null];
  const sec = z => { if (kept[0] === z) return kept[1]; const k = r(z), a = k < 1 && fore.sec(z), b = k > 0 && aft.sec(z), s = !a ? b : !b ? a : { w: lerp(a.w, b.w, k), yt: lerp(a.yt, b.yt, k), yb: lerp(a.yb, b.yb, k), yc: lerp(a.yc, b.yc, k) }; kept[0] = z; kept[1] = s; return s; };
  const mix = f => (z, x) => { const k = r(z); return k <= 0 ? fore[f](z, x) : k >= 1 ? aft[f](z, x) : lerp(fore[f](z, x), aft[f](z, x), k); };
  return { sec, fus: sec, topY: mix('topY'), bottomY: mix('bottomY'), noseZ: fore.noseZ, tailZ: aft.tailZ };
}

// The skin over the stations `zs`, `cols` points across; every point looks the way the body's own curve does there.
export function skinOf(body, zs, cols) {
  return [1, -1].map(up => {
    const rows = zs.map(z => { const w = body.sec(z).w; return Array.from({ length: cols }, (_, c) => { const x = -w * Math.cos(Math.PI * c / (cols - 1)); return [x, (up > 0 ? body.topY : body.bottomY)(z, x), z]; }); });
    const g = K.surface(rows, (x, y, z) => (up > 0 ? uvTop : uvBottom)(x, z), [0, up, 0]), N = g.attributes.normal;
    if (!K.GRADE.plain) zs.forEach((z, r) => { for (let c = 0; c < cols; c++) { const n = K.bodyNormal(body, z, up * Math.PI * (1 - c / (cols - 1)), up > 0); N.setXYZ(r * cols + c, n[0], n[1], n[2]); } });
    return g;
  });
}
// The scorched wall round the pipes at the body's end (as the kit's fuselage has it).
export function endWall(body, { x, y, r, cols = 61 }) {
  const z = body.tailZ, w = body.sec(z).w, lo = [[], []], hi = [[], []];
  for (let c = 0; c < cols; c++) {
    const px = -w * Math.cos(Math.PI * c / (cols - 1)), yt = body.topY(z, px), yb = body.bottomY(z, px), d = r * Math.sqrt(Math.max(0, 1 - ((Math.abs(px) - x) / r) ** 2));
    lo[0].push([px, yb, z]); lo[1].push([px, clamp(y - d, yb, yt), z]); hi[0].push([px, clamp(y + d, yb, yt), z]); hi[1].push([px, yt, z]);
  }
  return [lo, hi].map(g => K.surface(g, () => [0.665, 0.975], [0, 0, 1]));
}

// The intake. `mouth`: { x, y, w, h, square, lean } its middle, half its width and height, how square, how far its roof leans out; `lip` where its
// frame stands, cut at a slant by `rake` (metres back for each metre out, and for each metre down); `to` where its skin has become the body's.
// From the middle of the mouth every line of the trunk runs back from the frame to the body's own skin (`body`, the broad one) in the same direction.
export function cowl({ body, sign, mouth: M, lip, rake, to, uv, n = 40, rows = 9, far = false }) {
  const ring = Array.from({ length: n + 1 }, (_, c) => { const a = 2 * Math.PI * c / n, ca = Math.cos(a), sa = Math.sin(a), ex = Math.sign(ca) * Math.abs(ca) ** M.square, ey = Math.sign(sa) * Math.abs(sa) ** M.square; return [ex * M.w + ey * M.lean, ey * M.h]; });
  const lipZ = p => lip + p[0] * rake[0] - p[1] * rake[1], inside = (x, y, z) => x < body.sec(z).w && y < body.topY(z, x) && y > body.bottomY(z, x);
  const onBody = (p, z) => { const l = Math.hypot(p[0], p[1]), top = l + 0.24; let a = 0, b = top; if (inside(M.x + p[0] * top / l, M.y + p[1] * top / l, z)) return top / l; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (inside(M.x + p[0] * m / l, M.y + p[1] * m / l, z)) a = m; else b = m; } return a / l; };
  const skin = [], put = (p, k, z) => [sign * (M.x + p[0] * k), M.y + p[1] * k, z];
  for (let r = 0; r <= rows; r++) {
    const u = 1 - r / rows, s = u * u * (3 - 2 * u);          // from the back forward
    skin.push(ring.map(p => { const z = lerp(lipZ(p) + 0.05, to, u); return put(p, lerp(1, u > 0 ? onBody(p, z) : 1, s), z); }));
  }
  const thin = 0.016;          // the frame's edge: a few centimetres round, not a knife
  if (!far) for (const [dz, k] of [[0.018, -0.002], [0, -0.35 * thin], [0.006, -1.2 * thin], [0.05, -2 * thin], [0.15, -2.4 * thin]]) skin.push(ring.map(p => { const l = Math.min(1, 0.4 / Math.hypot(p[0], p[1])) ; return put(p, 1 + k * 2.2 * l, lipZ(p) + dz); }));
  const g = K.surface(skin, (x, y, z) => uv(x, z), null, [sign * M.x, M.y, (lip + to) / 2], false, rows + 1), N = g.attributes.normal;
  // the last row lies on the body and takes its light from it
  if (!far && !K.GRADE.plain) ring.forEach((p, c) => {
    const k = onBody(p, to), x = M.x + p[0] * k, y = M.y + p[1] * k, w = body.sec(to).w; if (k * Math.hypot(p[0], p[1]) > Math.hypot(p[0], p[1]) + 0.235) return;
    const a = Math.acos(clamp(x / w, -1, 1)) * (y >= body.sec(to).yc ? 1 : -1), m = K.bodyNormal(body, to, a, y >= body.sec(to).yc); N.setXYZ(c, sign * m[0], m[1], m[2]);
  });
  const duct = (far ? [[0.02, 0.95, 1], [0.1, 0.03, 1]] : [[0.14, 0.945, 1], [0.3, 0.92, 1], [0.55, 0.9, 0.7], [0.8, 0.8, 0.3], [0.95, 0.62, 0], [0.98, 0.03, 0]]).map(([dz, k, tilt]) => ring.map(p => put(p, k, lip + dz + (lipZ(p) - lip) * tilt)));
  return { skin: g, inside: K.surface(duct, ductUV(duct.map(r => r.reduce((a, p) => a + p[2], 0) / r.length)), null, [sign * M.x, M.y, lip + 0.6], true) };
}
