// What makes the ground on the hologram table a country and not a map (src/briefing-ground.js draws it): worked out once for a mission, in small steps, from the country's own numbers.
//   grit     one small picture for all countries, that goes on where it began: how broken rock leans (r, g), a roof of trees with the light on it (b), patches (a)
//   skin     a point of it for every point of the ground's own picture: how much sun gets there past the hills (r), ridge or hollow (g: half is level), rivers and lakes (b: over a half is water), trees (a)
//   tint     what lies there, as light: sand a little amber, forest a little green, salt and snow pale; one family, cold
// No page, no three.js.
export const GRIT = 256, MID = 32768;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// the table's light comes from one side (toward it: LIGHT), low enough that every hill throws a shadow
const L0 = Math.hypot(0.62, 0.46, 0.60); export const LIGHT = [-0.62 / L0, 0.46 / L0, -0.60 / L0];

const dice = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
let grit = null; export const gritOf = () => grit;
export function* gritSteps() {
  if (grit) return grit; const G = GRIT, H = new Float32Array(G * G), P = new Float32Array(G * G), out = new Uint8Array(G * G * 4); let w = 0.5;
  for (const n of [4, 8, 16, 32, 64, 128]) { const c = G / n; for (let j = 0; j < G; j++) { const v = Math.floor(j / c), b = j / c - v, t = b * b * (3 - 2 * b); for (let i = 0; i < G; i++) { const u = Math.floor(i / c), a = i / c - u, s = a * a * (3 - 2 * a), M = n - 1, u1 = (u + 1) & M, v1 = (v + 1) & M, p = dice(u, v, n), q = dice(u1, v, n), r = dice(u, v1, n), o = dice(u1, v1, n), y = (p + (q - p) * s) * (1 - t) + (r + (o - r) * s) * t; P[j * G + i] += y * w; H[j * G + i] += (1 - Math.abs(2 * y - 1)) * w; } if (j % 48 === 47) yield; } w *= n < 8 ? 0.6 : 0.56; }
  let lo = 9, hi = -9; for (const v of P) { if (v < lo) lo = v; if (v > hi) hi = v; } yield;
  const n = 32, c = G / n, M = G - 1; for (let j = 0; j < G; j++) { for (let i = 0; i < G; i++) { const o = j * G + i;
    out[o * 4] = clamp(128 + (H[j * G + ((i + 1) & M)] - H[j * G + ((i - 1) & M)]) * 1300, 0, 255); out[o * 4 + 1] = clamp(128 + (H[((j + 1) & M) * G + i] - H[((j - 1) & M) * G + i]) * 1300, 0, 255); out[o * 4 + 3] = (P[o] - lo) / (hi - lo) * 255;
    // (a roof of trees: heads side by side, each round, light on the side the light comes from and dark between them)
    let best = 0, lit = 0; const u = Math.floor(i / c), v = Math.floor(j / c); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const U = (u + a + n) % n, V = (v + b + n) % n, x = (u + a + 0.15 + 0.7 * dice(U, V, 7)) * c, z = (v + b + 0.15 + 0.7 * dice(U, V, 8)) * c, r = c * (0.52 + 0.42 * dice(U, V, 9)), dx = (i + 0.5 - x) / r, dz = (j + 0.5 - z) / r, y = 1 - dx * dx - dz * dz; if (y > 0) { const t = Math.sqrt(y) * (0.6 + 0.4 * dice(U, V, 10)); if (t > best) { best = t; lit = 0.42 * t + 0.58 * clamp(0.5 - 0.52 * dx - 0.50 * dz, 0, 1) * (0.6 + 0.4 * dice(U, V, 11)); } } }
    out[o * 4 + 2] = lit * 255; } if (j % 16 === 15) yield; }
  return grit = out;
}

// What each kind of ground is on the table, as light
const HOLO = { sand: [0.66, 0.355, 0.125], rock: [0.215, 0.300, 0.335], gravel: [0.44, 0.290, 0.165], salt: [0.60, 0.735, 0.80], forest: [0.050, 0.250, 0.200], firs: [0.050, 0.235, 0.215], grass: [0.190, 0.390, 0.290], mud: [0.41, 0.385, 0.290], scree: [0.27, 0.345, 0.365], field: [0.36, 0.47, 0.26] }, SHORE = [0.60, 0.50, 0.35], RED = [0.54, 0.250, 0.130];
// How the snow lies: from, to (metres over the sea), how far that line swings
export const snowOf = (area, north) => (area === 'peaks' ? [1900, 2520, 620] : north ? [-300, -200, 0] : [1e6, 2e6, 0]);
const patch = (x, z, per) => { if (!grit) return 0.5; const G = GRIT, u = x / per * G, v = z / per * G, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, M = G - 1, q = (p, r) => grit[((r & M) * G + (p & M)) * 4 + 3]; return ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) / 255; };
// (no wood is one green: old and dark in one place, young and light in another, blue in the wet)
function woods(x, z, h, out) { const a = smooth(0.30, 0.72, patch(x, z + 1700, 6100)), b = smooth(0.35, 0.70, patch(x + 5300, z, 2300)), k = 0.66 + 0.50 * a + 0.34 * b, w = out[3]; out[0] = out[0] * (1 - w) + w * (0.036 + 0.075 * a * b + 0.018 * b) * k; out[1] = out[1] * (1 - w) + w * (0.225 + 0.050 * a) * k; out[2] = out[2] * (1 - w) + w * (0.205 - 0.055 * a) * k; }
const S4 = [0, 0, 0, 0], round = d => d - 65536 * Math.round(d / 65536);
// at x, z (the world's metres), h high, `slope` metres up a metre: out[0..2] its light, out[3] how much of it is trees
export function coverAt(lie, x, z, h, slope, out, north) {
  const A = lie?.area; out[0] = out[1] = out[2] = out[3] = 0;
  if (A?.ground) { S4[0] = S4[1] = S4[2] = S4[3] = 0; const g = A.ground(round(x - MID), round(z - MID), h, slope, S4) ?? S4; let sum = 1e-4; for (let i = 0; i < 4; i++) { const n = A.grounds[i]?.name, c = n === 'rock' && A.id === 'desert' ? RED : HOLO[n] ?? HOLO.rock, w = g[i]; sum += w; out[0] += c[0] * w; out[1] += c[1] * w; out[2] += c[2] * w; if (n === 'forest' || n === 'firs') out[3] += w; } for (let i = 0; i < 4; i++) out[i] /= sum; if (out[3] > 0.05) woods(x, z, h, out); return out; }
  const steep = smooth(0.42, 0.85, slope), beach = (1 - smooth(3, 9, h)) * (1 - steep), wood = north ? 0 : smooth(14, 40, h) * (1 - smooth(420, 760, h)) * (1 - smooth(0.42, 0.72, slope)) * smooth(0.42, 0.52, patch(x, z, 5200) * 0.7 + patch(x, z, 1500) * 0.3 + 0.02), grass = (1 - steep) * (1 - beach) * (1 - smooth(700, 1050, h));
  for (let i = 0; i < 3; i++) { let c = HOLO.rock[i]; c += (HOLO.grass[i] - c) * grass; c += (HOLO.forest[i] - c) * wood; out[i] = c + (SHORE[i] - c) * beach; } out[3] = wood; if (wood > 0.05) woods(x, z, h, out); return out;
}

// ---- the sea of cloud in the valleys of the Highstair (src/areas/peaks-sky.js: `firstlight` with its one hole over the Door, `thin`, `lantern`). top: metres over the sea, a little lower than it is, so that what is spoken of
// stands out of it; until: from which line on it thins out and is gone, or what lies under it could never be shown
const LIDS = { firstlight: { top: 1560, hole: [1400, 8000, 1500], until: 2 }, thin: { top: 2210 }, lantern: { top: 1440 } };
export const lidOf = (area, sky) => (area === 'peaks' ? LIDS[sky] ?? null : null);
// at x, z (metres from the country's middle): out[0] how high it lies there, out[1] how much of it there is
export function lidAt(L, x, z, out) { const n = patch(x + 9000, z, 7300), m = patch(x, z + 4000, 2100), H = L.hole; out[0] = L.top + 150 * (n - 0.5) + 110 * (m - 0.5); out[1] = H ? smooth(0.72, 1.22, Math.hypot(x - H[0], z - H[1]) / H[2] + 0.42 * (m - 0.5)) : 1; return out; }
// how dark it is outside: at night the land stands darker, and windows and lamps brighter
const DARK = { night: 1, moonless: 1, lantern: 0.8, deluge: 0.8, storm: 0.45, cloudburst: 0.35, redsnow: 0.4, dusk: 0.3, blizzard: 0.35 };
export const darkOf = sky => DARK[sky] ?? 0;

// ---- box blur, both ways (r points to either side), stopping for breath
export function* blur(from, to, S, r, tmp) {
  const R = 1 / (r * 2 + 1);
  for (let j = 0; j < S; j++) { let s = 0; const o = j * S; for (let i = -r; i < S; i++) { if (i + r < S) s += from[o + i + r]; if (i - r - 1 >= 0) s -= from[o + i - r - 1]; if (i >= 0) tmp[o + i] = s * R; } if (j % 96 === 95) yield; }
  const s = new Float32Array(S); for (let j = -r; j < S; j++) { if (j + r < S) { const o = (j + r) * S; for (let i = 0; i < S; i++) s[i] += tmp[o + i]; } if (j - r - 1 >= 0) { const o = (j - r - 1) * S; for (let i = 0; i < S; i++) s[i] -= tmp[o + i]; } if (j >= 0) { const o = j * S; for (let i = 0; i < S; i++) to[o + i] = s[i] * R; } if (j % 96 === 95) yield; }
}
// ---- how much sun comes past the hills, point by point: along the way to the light, in steps that grow. h: heights, k: metres to the table's own measure; xs, zs: where the picture's columns and rows lie on the table
const STEPS = Array.from({ length: 13 }, (_, i) => 0.0065 * 1.36 ** i);
export function* sunSteps(h, S, xs, zs, k, out, o4) {
  const N = 1024, R = 1.03, inv = a => { const t = new Uint16Array(N); let i = 0; for (let q = 0; q < N; q++) { const v = (q / (N - 1) * 2 - 1) * R; while (i < S - 1 && a[i + 1] < v) i++; t[q] = i < S - 1 && v - a[i] > a[i + 1] - v ? i + 1 : i; } return t; }, IX = inv(xs), IZ = inv(zs), l = Math.hypot(LIGHT[0], LIGHT[2]), dx = LIGHT[0] / l, dz = LIGHT[2] / l, tan = LIGHT[1] / l, to = (N - 1) / 2 / R;
  for (let j = 0; j < S; j++) { const z = zs[j]; for (let i = 0; i < S; i++) {
    const x = xs[i], q = j * S + i; if (x * x + z * z > 1.06 || h[q] <= 0) { out[q * 4 + o4] = 255; continue; } const y = h[q]; let most = -9;
    for (const t of STEPS) { const X = x + dx * t, Z = z + dz * t; if (X * X + Z * Z > 1.04) break; const e = (h[IZ[(Z + R) * to | 0] * S + IX[(X + R) * to | 0]] - y) * k / t; if (e > most) most = e; }
    out[q * 4 + o4] = 255 * (1 - smooth(tan - 0.20, tan + 0.06, most)); } if (j % 12 === 11) yield; }
}
