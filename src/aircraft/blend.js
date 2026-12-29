// Bodies that flow (round 42): what the kit's makeBody cannot say, for the aircraft whose wing, edge and intakes are one skin. Learnt from sj50-body.js, made general.
//   track(points, soft)     a smooth line through [z, value] points that never overshoots them, its bend evened out over `soft` metres
//   flow({ lines, top, bottom, noseZ, tailZ })   a body as the kit wants one ({ fus, sec, topY, bottomY, noseZ, tailZ }) from any number of such lines; top(o, x, z, h), bottom(o, x, z, h): heights,
//                           o: the lines' values there, h: 0 on the middle line to 1 at the edge
//   lune(o, h, high, a, b)  one half of a section: `high` in the middle, 0 at the edge ((1 - h^a)^b: a flat back or belly with a large a, a sharp edge with b near 1, a round flank with b 0.5)
//   sheet(...)              its skin, lit by the curve and not by the triangles
//   mouth(...)              an intake that is the skin itself: a second underside (or back) that begins on a raked line; rolled lip, painted throat, dark duct
//   endWall(...)            the body's end round its pipes
import * as K from '../airframe-kit.js';
import { wallUV } from './duct-look.js';

const { lerp, clamp } = K;
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; }, smin = (a, b, k) => -smax(-a, -b, k);
export const bell = u => (Math.abs(u) >= 1 ? 0 : (1 - u * u) ** 2);
// half a round barrel in section: its height over its middle, u in radii; steeply down past its side
export const barrel = u => { u = Math.abs(u); return u < 1 ? Math.sqrt(1 - u * u) : -6 * (u - 1); };
export const lune = (h, high, a, b) => high * Math.pow(Math.max(0, 1 - Math.pow(h, a)), b);
export const spread = (a, b, n, bias = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, (i / n) ** bias));

export function track(p, soft = 0.45) {
  const n = p.length, d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))), z0 = p[0][0], z1 = p[n - 1][0];
  const raw = z => { if (z <= z0) return p[0][1]; if (z >= z1) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * p[i][1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * p[i + 1][1] + (w - u) * h * m[i + 1]; };
  return z => { const s = soft * clamp(Math.min(z - z0, z1 - z) / (soft * 1.5), 0, 1); return s ? (raw(z - 1.5 * s) + 2 * raw(z - 0.75 * s) + 3 * raw(z) + 2 * raw(z + 0.75 * s) + raw(z + 1.5 * s)) / 9 : raw(z); };
}
export function flow({ lines, top, bottom, noseZ, tailZ }) {
  const names = Object.keys(lines), kept = new Float64Array(8).fill(NaN), held = Array(8); let next = 0;
  const at = z => { for (let i = 0; i < 8; i++) if (kept[i] === z) return held[i]; const o = {}; for (const n of names) o[n] = lines[n](z); kept[next] = z; held[next] = o; next = (next + 1) % 8; return o; };
  const fus = z => { const o = at(z); return { w: o.w, yc: o.yc }; }, side = f => (z, x) => { const o = at(z); return f(o, x, z, Math.min(1, Math.abs(x) / o.w)); };
  return { at, fus, sec: fus, topY: side(top), bottomY: side(bottom), noseZ, tailZ };
}

// One half of a body's skin: rows at `zs`, `cols` points across (closer toward the edge). `back(x, y, r)`: how far behind its row's z a point lies; `Y`: another height than the body's own.
// `at`: where across the points lie, from -1 to 1, in place of the even turns (a crease wants a line of points to run in it).
export function sheet({ body, side, zs, cols, uv, back = null, across = null, from = -1, to = 1 }) {
  const Y = side > 0 ? body.topY : body.bottomY, A = [], a0 = Math.acos(from), a1 = Math.acos(to);
  const rows = zs.map((z0, r) => Array.from({ length: cols }, (_, c) => {
    const a = lerp(a0, a1, c / (cols - 1)); let k = across ? across(Math.cos(a), z0) : c * 2 === cols - 1 && from === -to ? 0 : Math.cos(a), z = z0, x = k * body.fus(z).w, y = Y(z, x);
    if (back) for (let i = 0; i < 9; i++) { const n = z0 + back(x, y, r); if (Math.abs(n - z) < 1e-4) break; z = n; x = k * body.fus(z).w; y = Y(z, x); }
    A.push(side * Math.acos(clamp(k, -1, 1))); return [x, y, z];
  }));
  const g = K.surface(rows, (x, y, z) => uv(x, z), [0, side, 0]), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) N.setXYZ(i, ...K.bodyNormal(body, clamp(P.getZ(i), body.noseZ + 1e-3, body.tailZ), A[i], side > 0));
  g.userData.rows = rows; return g;
}
// Inside the lip of a trunk (`edge`: the trunk's first row of points): the skin rolls over, goes in as painted metal and on as a dark duct that closes against the forward body. `inner(z, x)`: the
// forward body's height inside; `sign` -1 for a mouth in the belly, 1 for one in the back; `reach`: how deep; `parts`: where on the row there is a mouth at all (a list of [from x, to x]).
export function mouth({ edge, inner, sign = -1, thick = 0.045, reach = 2.6, uv, plain = false, parts = [[-9, 9]] }) {
  const skin = [], dark = [], put = (x, y, z) => uv(x, z);
  for (const [x0, x1] of parts) {
    const line = edge.filter(p => p[0] >= x0 && p[0] <= x1 && (p[1] - inner(p[2], p[0])) * sign > -0.004); if (line.length < 3) continue;
    const nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return n; }), turn = nrm.reduce((q, n) => q + n[1] * sign, 0) > 0 ? -1 : 1; for (const n of nrm) { n[0] *= turn; n[1] *= turn; }      // (inward by the way the whole line runs, not point by point: where it stands upright in a corner a point alone took the wrong side, and the lip came out through the skin)
    // (never past the forward body: where the mouth closes to a corner the lip runs out to nothing)
    const roll = (t, dz, k = 1) => line.map(([x, y, z], i) => { const px = (x + nrm[i][0] * t) * k, pz = z + dz, q = inner(pz, px), py = y + nrm[i][1] * t; return [px, sign < 0 ? Math.min(py, q - 0.002) : Math.max(py, q + 0.002), pz]; });
    const T = thick, rolled = plain ? [line, roll(T * 0.5, -0.012), roll(T, 0.3)] : [line, roll(T * 0.12, -0.012), roll(T * 0.4, -0.017), roll(T * 0.75, -0.004), roll(T * 0.95, 0.05), roll(T * 1.1, 0.35)];
    skin.push(K.surface(rolled, put, [0, -sign, 0]));
    const zs = [0.35, 1.0, reach * 0.65, reach], wall = zs.map((d, i) => { const k = i / 3; return line.map((p, j) => { const q = rolled.at(-1)[j], z = p[2] + d, x = q[0] * lerp(1, 0.72, k), y1 = inner(z, x); return [x, lerp(q[1], y1, k * k * 0.98), z]; }); });
    dark.push(K.surface(wall, plain ? K.DARK_UV : wallUV(0, 0.99), [0, -sign, 0]));          // (into the dark, and no engine's face at its end: drawn out along a closing slit its blades were a row of teeth)
  }
  return { skin, dark };
}
// The roof (`side` -1; the floor for a mouth in the back, 1) of the duct behind such a mouth: the forward body's line carried on inside, from where its skin ends (`from`) to where the duct has closed (`to`). Without it one looked
// in at the mouth from low ahead and out through the back into the sky (round 42: Celandine, Levanter, Bradawl, Moonwort).
export function roof({ body, side = -1, from, to, plain = false }) {
  const Y = side > 0 ? body.topY : body.bottomY, zs = spread(from, to, plain ? 2 : 5), n = plain ? 8 : 16;
  return K.surface(zs.map(z => Array.from({ length: n + 1 }, (_, c) => { const x = Math.sin((c / n - 0.5) * Math.PI) * 0.97 * body.fus(z).w; return [x, Y(z, x) - side * 0.03, z]; })), plain ? K.DARK_UV : wallUV(0.3, 0.99), [0, side, 0]);
}
// A weapon bay that stands in such a duct: a prow ahead of it parts the air, and nobody looks into the bay (or at the noses in it) from in front. `half`: its half width, `z0` where the bay begins, `z1` how far back its sides go.
export const prow = ({ fore, aft, half, z0, z1, long = 0.6 }) => { const side = [[half, z1], [half, (z0 + z1) / 2], [half, z0 + 0.05], [half * 0.78, z0 - long * 0.5], [half * 0.42, z0 - long * 0.87]], path = [...side.map(([x, z]) => [-x, z]), [0, z0 - long], ...side.reverse()];
  return K.surface([0, 1].map(k => path.map(([x, z]) => [x, lerp(fore.bottomY(z, x) + 0.03, aft.bottomY(z, x) + 0.012, k), z])), (x, y, z, v, u) => [2 + 0.98 * u, 0.5 + 0.3 * Math.abs(2 * u - 1)], [0, 0, -1]); };
// The very point of a nose: the first row of a body's skin is a ring four centimetres wide, and from straight ahead one saw the sky through it.
export const point = (body, uv, long = 0.035) => { const z = body.noseZ, { w, yc } = body.fus(z), ring = Array.from({ length: 13 }, (_, i) => { const a = 2 * Math.PI * i / 12, x = Math.cos(a) * w; return [x, i % 12 === 0 || i === 6 ? yc : Math.sin(a) > 0 ? body.topY(z, x) : body.bottomY(z, x), z]; }); return K.surface([ring, ring.map(p => [p[0] * 0.55, yc + (p[1] - yc) * 0.55, z - long * 0.75]), ring.map(() => [0, yc, z - long])], (x, y, q) => uv(x, Math.max(q, z)), [0, 0, -1]); };
// The body's end, closed but for its pipes ({ xs, y, r, ry }), in soot (the picture's patch for it); `coat`: in the coat.
export function endWall({ body, n = 81, pipes = null, coat = null }) {
  const z = body.tailZ, w = body.fus(z).w, lo = [[], []], hi = [[], []], cy = pipes?.y ?? body.fus(z).yc;
  for (let c = 0; c < n; c++) {
    const x = -w * Math.cos(Math.PI * c / (n - 1)), yt = body.topY(z, x), yb = body.bottomY(z, x); let d = 0;
    if (pipes) for (const px of pipes.xs) d = Math.max(d, (pipes.ry ?? pipes.r) * Math.sqrt(Math.max(0, 1 - ((x - px) / pipes.r) ** 2)));
    lo[0].push([x, yb, z]); lo[1].push([x, clamp(cy - d, yb, yt), z]); hi[0].push([x, clamp(cy + d, yb, yt), z]); hi[1].push([x, yt, z]);
  }
  const wall = () => [0.665, 0.975]; return [K.surface(lo, coat ? (x, y) => coat(x, z - 0.3 - 0.4 * Math.abs(y)) : wall, [0, 0, 1]), K.surface(hi, coat ? (x, y) => coat(x, z - 0.3 - 0.4 * Math.abs(y)) : wall, [0, 0, 1])];
}
// A smooth line through points in a plane, by the way walked along it: `curve(points)(t)`, t 0 to 1 (Catmull and Rom, spaced by distance).
export function curve(P) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])) ** 0.8); const E = L.at(-1), n = P.length;
  const g = i => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return P[i].map((_, k) => { if (a === i || b === i) return (P[b][k] - P[a][k]) / (L[b] - L[a]); const h0 = L[i] - L[a], h1 = L[b] - L[i]; return ((P[i][k] - P[a][k]) / h0 * h1 + (P[b][k] - P[i][k]) / h1 * h0) / (h0 + h1); }); }, G = P.map((_, i) => g(i));
  return t => { const l = clamp(t, 0, 1) * E; let i = 0; while (i < n - 2 && l > L[i + 1]) i++; const h = L[i + 1] - L[i], u = (l - L[i]) / h, u2 = u * u, u3 = u2 * u; return P[i].map((v, k) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * G[i][k] + (3 * u2 - 2 * u3) * P[i + 1][k] + (u3 - u2) * h * G[i + 1][k]); };
}
// The same line as a height over x, for an edge that never turns back on itself: `over(points)(x)`, points [x, z] with x growing. (A wing given so has its stations along the airflow, as the kit's own parts want them.)
export function over(P, n = 400) {
  const c = curve(P), T = Array.from({ length: n + 1 }, (_, i) => c(i / n)), x0 = P[0][0], x1 = P.at(-1)[0];
  return x => { if (x <= x0) { const a = T[0], b = T[4]; return a[1] + (b[1] - a[1]) / (b[0] - a[0]) * (x - a[0]); } if (x >= x1) return P.at(-1)[1]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][0] <= x) a = m; else b = m; } const p = T[a], q = T[b]; return lerp(p[1], q[1], (x - p[0]) / Math.max(1e-9, q[0] - p[0])); };
}
