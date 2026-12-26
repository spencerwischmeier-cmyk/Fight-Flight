// The SJ-50 Slipjib's body: one sharp edge that runs from the needle nose into the wing without a corner, two barrels that rise out of a flat back over the
// engines, and under the edge two trunks whose raked front edges ARE the intakes. What the kit's makeBody cannot say, said here: sections made of
// smooth unions (a deck, a spine, a barrel over each engine, the wing's own skin), and a skin whose front edge is a mouth.
//   BODY        the whole body behind the mouths, as the kit wants one: fus(z), topY(z, x), bottomY(z, x), noseZ, tailZ
//   FORE        the body ahead of them (and on inside them): the same back, a keel of its own underneath
//   shell(...)  its skin, with the light of the curve itself and not of the triangles; the mouths' lips, plates and ducts
import * as K from '../airframe-kit.js';
import { wallUV } from './duct-look.js';
import { sections } from './foes-kit.js';

const { DEG, lerp, clamp } = K;
export const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; }, smin = (a, b, k) => -smax(-a, -b, k);
const bell = u => (Math.abs(u) >= 1 ? 0 : (1 - u * u) ** 2);
// half a round barrel in section: its height over its middle, u in radii; steeply down past its side
const barrel = u => { u = Math.abs(u); return u < 1 ? Math.sqrt(1 - u * u) : -6 * (u - 1); };

export const NOSE_Z = -9.45, TAIL_Z = 7.3, LIP = -3.75, ENGINE = { x: 0.66, y: 0.02 };
// ---- the wing's outline, [out, leading edge, trailing edge, height, thickness]: 69 degrees to the crank, 49 outside it; behind, a W whose strokes run
// along the leading edges' own directions, its middle points the tail flaps beside the pipes
export const WY = 0.13, WING = [
  [1.0, -3.5, 6.24, WY, 0.0165], [1.31, -3.0, 6.95, WY, 0.0172], [1.34, -2.95, 7.92, WY, 0.0172], [1.5, -2.5, 8.07, WY, 0.009], [1.58, -2.15, 8.145, WY - 0.002, 0.0125], [1.67, -1.8, 8.23, WY - 0.004, 0.0165],
  [1.83, -1.32, 7.836, WY - 0.005, 0.022], [2.0, -0.86, 7.413, WY - 0.006, 0.0245], [2.72, 0.95, 5.62, WY - 0.01, 0.033], [2.85, 1.11, 5.76, WY - 0.012, 0.034],
  [3.75, 2.14, 6.73, WY - 0.024, 0.036], [3.86, 2.27, 6.66, WY - 0.026, 0.036], [5.14, 3.73, 5.27, WY - 0.044, 0.042], [5.38, 4.42, 5.02, WY - 0.047, 0.044], [5.5, 4.78, 4.93, WY - 0.049, 0.05],
];
export const wingAt = sign => sections(sign, WING);
const right = wingAt(1);

// ---- the lines the sections follow: smooth, never past their points, their bend evened out over half a metre
function track(p, soft = 0.45) {
  const n = p.length, d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))), z0 = p[0][0], z1 = p[n - 1][0];
  const raw = z => { if (z <= z0) return p[0][1]; if (z >= z1) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * p[i][1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * p[i + 1][1] + (w - u) * h * m[i + 1]; };
  return z => { const s = soft * clamp(Math.min(z - z0, z1 - z) / (soft * 1.5), 0, 1); return s ? (raw(z - 1.5 * s) + 2 * raw(z - 0.75 * s) + 3 * raw(z) + 2 * raw(z + 0.75 * s) + raw(z + 1.5 * s)) / 9 : raw(z); };
}
const LINES = {
  w: track([[NOSE_Z, 0.02], [-8.9, 0.165], [-7.8, 0.415], [-6.3, 0.685], [-4.8, 0.95], [-3.6, 1.27], [-2.2, 1.57], [-0.5, 1.73], [2, 1.78], [4.5, 1.72], [6.2, 1.56], [TAIL_Z, 1.36]]),      // the edge
  yc: track([[NOSE_Z, -0.18], [-8.7, -0.135], [-7, -0.05], [-4, 0.08], [0, 0.14], [4, 0.12], [TAIL_Z, 0.06]]),
  deck: track([[NOSE_Z, 0.018], [-8.75, 0.165], [-7.3, 0.36], [-5.7, 0.5], [-4, 0.55], [-1, 0.6], [3, 0.5], [6, 0.3], [TAIL_Z, 0.12]]),
  spine: track([[-5.5, 0], [-3.6, 0.2], [-2, 0.26], [1, 0.16], [4.5, 0.02], [TAIL_Z, 0]]),
  barrel: track([[-3, 0.2], [-1, 0.42], [1.5, 0.58], [4, 0.66], [6, 0.665], [TAIL_Z, 0.635]]),
  keel: track([[NOSE_Z, 0.018], [-8.75, 0.165], [-7.2, 0.37], [-5.4, 0.62], [LIP, 0.892], [-3.1, 0.908], [-2.6, 0.87], [-1.5, 0.85]]),          // how deep the forward body is under the edge
  trunk: track([[LIP - 0.6, 0.86], [-2.8, 0.905], [-1.5, 0.935], [0.5, 0.94], [3, 0.86], [5.5, 0.72], [TAIL_Z, 0.5]]),        // ...and the trunks
  lean: track([[LIP - 0.6, 0.34], [0, 0.55], [4, 0.6], [TAIL_Z, 0.5]]),                                      // how far in a trunk's side leans
};
const NAMES = Object.keys(LINES), kept = new Float64Array(8).fill(NaN), held = Array(8); let next = 0;
export const at = z => { for (let i = 0; i < 8; i++) if (kept[i] === z) return held[i]; const o = {}; for (const n of NAMES) o[n] = LINES[n](z); kept[next] = z; held[next] = o; next = (next + 1) % 8; return o; };

export const fus = z => { const o = at(z); return { w: o.w, yc: o.yc }; };
export function topY(z, x) {
  const o = at(z), h = Math.min(1, Math.abs(x) / o.w); let y = o.yc + o.deck * Math.pow(1 - h * h, lerp(0.8, 1.8, ramp(-7, -1.5, z))) + o.spine * bell(x / 0.62);
  // it flows up into the wing's own skin, and lies on it by the edge
  if (h > 0.35 && z > -3) { const st = right(Math.abs(x)), c = (z - st.le[2]) / (st.te[2] - st.le[2]); if (c > 0 && c < 1) y = smax(y, st.le[1] + K.halfThick(st, c), 0.01 + 0.4 * ramp(1, 0.72, h) * ramp(0, 0.12, c)) - 0.014 * ramp(0.95, 1, h) * ramp(0.02, 0.08, c); }
  return z < -3 ? y : smax(y, ENGINE.y + o.barrel * barrel((Math.abs(x) - ENGINE.x) / o.barrel) - 0.35 * (1 - ramp(-3, 1, z)), 0.34);
}
// The keel under the forward body: round at the nose, then narrower than the edge above it, with a hollow sweep out to the edge (`narrow`: at what share of
// the half-width it is half gone)
const NARROW = 0.45, hollow = z => ramp(-8.2, -5.6, z);
const keelY = (z, x) => { const o = at(z), h = Math.min(1, Math.abs(x) / o.w), v = hollow(z), r = Math.pow(1 - Math.pow(h, 2.2), 0.62); return o.yc - o.keel * (v ? lerp(r, (1 - h ** lerp(2, 4, ramp(-6.4, LIP, z))) / (1 + Math.pow(h / lerp(0.9, NARROW, ramp(-7.6, LIP, z)), lerp(5, 8, ramp(-6, LIP, z)))), v) : r); };
export function bottomY(z, x) {
  const o = at(z), y = o.yc - o.trunk * Math.min(1, smin((o.w - Math.abs(x)) / o.lean, 1, 0.5));
  return z < 1 ? y : smin(y, ENGINE.y - o.barrel * barrel((Math.abs(x) - ENGINE.x) / o.barrel) + 0.25 * (1 - ramp(1, 5, z)), 0.18);
}
export const FORE = { fus, topY, bottomY: keelY, noseZ: NOSE_Z, tailZ: 0 };
// (as one body for whoever asks: the keel ahead of the mouths, the trunks behind)
export const BODY = { fus, sec: fus, topY, bottomY: (z, x) => (z < LIP + 0.4 ? keelY(z, x) : bottomY(z, x)), noseZ: NOSE_Z, tailZ: TAIL_Z };
const AFT = { fus, topY, bottomY, noseZ: NOSE_Z, tailZ: TAIL_Z };

// (near their front edge the trunks lie a finger's width inside the keel's skin, and come out from under it at its shoulder: so each lip ends against the keel)
const TRUNK = { ...AFT, bottomY: (z, x) => { const y = bottomY(z, x), k = 1 - ramp(-2.95, -1.8, z); if (!k) return y; const q = keelY(z, x) + 0.012 * clamp((at(z).yc - y) * 4, 0, 1); return lerp(y, Math.max(y, q), k * (1 - ramp(0.05, 0.13, q - y))); } };

// ---- its skin. A sheet from rows of z (each point may lie further back by `back(x, y, r)`), lit by the curve
// (round 17: over the engines one line of points runs in the crease where a barrel meets the flat beside it: the crease crossed from line to line, and its light
// was a row of teeth beside the fin)
function sheet(body, side, zs, cols, uv, back = null, crease = false) {
  const mark = Math.cos(Math.PI * 7 / 36), along = (k, z) => { const t = crease ? ramp(-1.1, 1.2, z) : 0; if (!t) return k; const u = lerp(mark, Math.min(0.955, (ENGINE.x + at(z).barrel) / at(z).w), t), q = Math.abs(k); return Math.sign(k) * (q <= mark ? q * u / mark : 1 - (1 - q) * (1 - u) / (1 - mark)); };
  const Y = side > 0 ? body.topY : body.bottomY, A = [];
  const rows = zs.map((z0, r) => Array.from({ length: cols }, (_, c) => {
    const k = c * 2 === cols - 1 ? 0 : along(Math.cos(Math.PI * (1 - c / (cols - 1))), z0), a = Math.acos(k); let z = z0, x = k * fus(z).w, y = Y(z, x);
    if (back) for (let i = 0; i < 9; i++) { const n = z0 + back(x, y, r); if (Math.abs(n - z) < 1e-4) break; z = n; x = k * fus(z).w; y = Y(z, x); }
    A.push(side * a); return [x, y, z];
  }));
  const g = K.surface(rows, (x, y, z) => uv(x, z), [0, side, 0]), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) N.setXYZ(i, ...K.bodyNormal(body, clamp(P.getZ(i), NOSE_Z + 1e-3, TAIL_Z), A[i], side > 0));
  g.userData.rows = rows; return g;
}
const spread = (a, b, n, bias = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, (i / n) ** bias));
// the lips' rake: the upper corner first, the floor far behind it. How far back a point of the lip lies
const RAKE = 0.95, rake = y => RAKE * (at(LIP).yc - y);

export function* shell({ far = false, plain = false, uvTop, uvBottom, pipes }) {
  const skin = [], dark = [], cols = far ? 9 : plain ? 25 : 37;
  if (far) return { skin: [sheet(AFT, 1, spread(NOSE_Z, TAIL_Z, 12), cols, uvTop), sheet(AFT, -1, spread(NOSE_Z, TAIL_Z, 12), cols, uvBottom), ...wall(9, null)], dark };
  // (closer rows where the wing's front edge comes out of the body's: there the two are one skin)
  skin.push(sheet(AFT, 1, [...spread(NOSE_Z, -2.7, plain ? 13 : 19, 1.15), ...(plain ? [] : spread(-2.7, -1.2, 9).slice(1))], cols, uvTop)); yield;
  skin.push(sheet(AFT, 1, spread(plain ? -2.7 : -1.2, TAIL_Z, plain ? 17 : 22), cols, uvTop, null, !plain)); yield;
  skin.push(sheet(FORE, -1, spread(NOSE_Z, LIP + 1.05, plain ? 14 : 24, 1.1), plain ? 21 : 29, uvBottom)); yield;
  dark.push(sheet(FORE, -1, spread(LIP + 1.0, LIP + 2.9, 3), 21, uvBottom));
  for (const g of dark) { K.flat(g); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + 0.2 * clamp(at(P.getZ(i)).yc - P.getY(i), 0, 0.35)); }      // (a hand's width inside the skins that follow)
  // the trunks: row by row the rake of the lip dies away, and they are the body
  const d = [0, 0.05, 0.3, 0.9, 1.6, 2.4, ...spread(3.2, TAIL_Z - LIP, plain ? 11 : 17)];
  const trunks = sheet(TRUNK, -1, d.map(q => LIP + q), plain ? 29 : 45, uvBottom, (x, y, r) => (1 - ramp(0.2, 5, d[r])) * rake(y));
  skin.push(trunks); yield;
  mouths(trunks.userData.rows[0], { skin, dark, plain, uv: uvBottom });
  yield;
  skin.push(...wall(81, pipes));
  return { skin, dark };
}
// Inside the lip. On each side a closed ring: out along the trunk's floor and up its side to the sharp corner under the edge, and back along a plate that
// stands a hand's width off the keel, so that the slow air along the skin goes by in the slot between them.
function mouths(edge, { skin, dark, plain, uv }) {
  const n = plain ? 8 : 16, SLOT = 0.05, up = (x, y, z) => uv(x, z);
  for (const s of [1, -1]) {
    // the rolled lip: from where the floor comes out from under the keel, round the lower corner and up the trunk's side
    const line = edge.filter(p => p[0] * s > 0.3), nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const roll = (t, dz) => line.map(([x, y, z], i) => [x + nrm[i][0] * t, Math.min(y + nrm[i][1] * t, at(z).yc - 0.012), z + dz]);
    skin.push(K.surface(plain ? [line, roll(0.02, -0.01), roll(0.04, 0.3)] : [line, roll(0.006, -0.011), roll(0.018, -0.013), roll(0.03, 0.004), roll(0.038, 0.09), roll(0.045, 0.4)], up, [0, 1, 0]));
    dark.push(K.surface([roll(0.045, 0.4), roll(0.09, 1.2), roll(0.16, 2.2)], plain ? K.DARK_UV : wallUV(0.06, 0.99), [0, 1, 0]), K.surface([roll(0.08, 1.7), line.map(([x, , z]) => [x * 0.94, at(LIP).yc + 0.02, z + 1.7])], plain ? K.DARK_UV : wallUV(0.8, 0.95), [0, 0, -1]));
  }
  // the plates: laid along the keel's side from just under the edge to just over the trunk's floor, evenly by the way walked
  const o = at(LIP), walk = [[0.9 * o.w, 0]]; for (let i = 1; i <= 90; i++) { const x = lerp(0.9, 0.2, i / 90) * o.w, q = walk[i - 1]; if (o.yc - keelY(LIP, x) > o.trunk - 0.075) break; walk.push([x, q[1] + Math.hypot(x - q[0], keelY(LIP, x) - keelY(LIP, q[0]))]); }
  const xAt = f => { const e = walk.length - 1, l = f * walk[e][1]; let i = 1; while (i < e && walk[i][1] < l) i++; return lerp(walk[i - 1][0], walk[i][0], (l - walk[i - 1][1]) / (walk[i][1] - walk[i - 1][1])) / o.w; };
  for (const s of [1, -1]) {
    const row = (dz, off, trim = 0) => Array.from({ length: n + 1 }, (_, i) => {
      const h = xAt(lerp(trim, 1 - trim, i / n)); let z = LIP + dz, p = null;
      for (let q = 0; q < 8; q++) { const x = fus(z).w * h, y = keelY(z, x), e = 2e-3, g = (keelY(z, x + e) - keelY(z, x - e)) / (2 * e), l = Math.hypot(g, 1); p = [x + off * g / l, y - off / l, z]; z = LIP + dz + rake(p[1]); }
      return [s * p[0], p[1], z];
    });
    const face = [s * 0.8, -0.6, 0];
    skin.push(K.surface([row(-0.16, SLOT + 0.004, 0.05), row(0, SLOT + 0.012), row(0.35, SLOT + 0.012)], up, face), K.surface([row(-0.16, SLOT + 0.004, 0.05), row(-0.155, SLOT - 0.006, 0.05), row(0.1, SLOT - 0.008)], K.DARK_UV, [-face[0], 0.6, 0]));
    dark.push(K.surface([row(0.35, SLOT + 0.012), row(1.0, SLOT + 0.012)], plain ? K.DARK_UV : wallUV(0.06, 0.45), face), K.surface([row(-0.06, 0.006, 0.05), row(0.5, 0.006)], K.DARK_UV, face));
  }
}
// the end wall round the pipes
function wall(n, pipes) {
  const z = TAIL_Z, w = fus(z).w, lo = [[], []], hi = [[], []], y = ENGINE.y;
  for (let c = 0; c < n; c++) {
    const x = -w * Math.cos(Math.PI * c / (n - 1)), yt = topY(z, x), yb = bottomY(z, x); let d = 0;
    if (pipes) for (const s of [1, -1]) d = Math.max(d, pipes.r * Math.sqrt(Math.max(0, 1 - ((x - s * ENGINE.x) / pipes.r) ** 2)));
    lo[0].push([x, yb, z]); lo[1].push([x, clamp(y - d, yb, yt), z]); hi[0].push([x, clamp(y + d, yb, yt), z]); hi[1].push([x, yt, z]);
  }
  const uv = pipes ? () => [0.665, 0.975] : K.DARK_UV; return [K.surface(lo, uv, [0, 0, 1]), K.surface(hi, uv, [0, 0, 1])];
}
