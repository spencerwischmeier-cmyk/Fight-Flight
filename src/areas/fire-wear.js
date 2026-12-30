// How Smokeholm's land comes to be (LAND, round 43), in the order a volcano does it: the lie of the ground, the cones, ash gullies cut by rain down their flanks, tongues of lava that ran down and froze one over the other, small red cones,
// the cliffs the sea has cut; last the beds the fire runs in today and the ground people have levelled. Worked out once (`node tools/wornland.mjs fire`) and read out of a file after that (fire-shape.js, worn.js). Plain numbers, no page.
// `wear(C)`: a generator that stops for breath; C: metres between two points. Its end: { H: heights, K: what lies there }, both n x n.
//   K: what it is (0 ash and old ground, 1 rough lava, 2 smooth lava, 3 red cinder, 4 black sand, 5 green, 6 sinter) times 16, and how old (0 fresh and black, 15 old)
import { noise } from './desert-shape.js';
import { SMOKE, THUMB, HEARTH, KILN, BASINS, SISTERS, NEWBORN, LAVA, VEINS, SEAM, COAST, STRAND, LAMB, STOKERS, EYELET, CONES, KETTLE } from './fire-lines.js';
import { LEVEL, WET, GREYLING } from './fire-things-plan.js';

export const SIZE = 40960, HALF = SIZE / 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h); };
const fbm = (x, z, n) => { let s = 0, a = 1; for (let i = 0; i < n; i++) { s += a * noise(x, z); a *= 0.5; x = x * 2.03 + 17.3; z = z * 2.03 - 9.1; } return s; };
const ridged = (x, z, n) => { let s = 0, a = 0.6; for (let i = 0; i < n; i++) { s += a * (1 - 2.4 * Math.abs(noise(x, z))); a *= 0.5; x = x * 2.07 + 11.3; z = z * 2.07 - 5.1; } return s; };
function dicer(s) { return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; }; }
// a coast: metres to it (over 0 on land), and how much it frays there; on a coarse net, for the whole of it is smooth
function coastNet(P, x0, z0, n, cell) {
  const d = new Float32Array(n * n), f = new Float32Array(n * n), m = P.length;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * cell, z = z0 + j * cell; let best = 1e18, fr = 0, inside = false;
    for (let a = 0, b = m - 1; a < m; b = a++) { const p = P[b], q = P[a], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), ex = x - p[0] - dx * t, ez = z - p[1] - dz * t, l = ex * ex + ez * ez; if (l < best) { best = l; fr = mix(p[2], q[2], t); }
      if ((q[1] > z) !== (p[1] > z) && x < (p[0] - q[0]) * (z - q[1]) / (p[1] - q[1]) + q[0]) inside = !inside; }
    d[j * n + i] = (inside ? 1 : -1) * Math.sqrt(best); f[j * n + i] = fr; }
  const at = (A, x, z) => { const u = clamp((x - x0) / cell, 0, n - 1.001), v = clamp((z - z0) / cell, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * n + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + n] * (1 - a) + A[o + n + 1] * a) * b; };
  return { d: (x, z) => at(d, x, z), f: (x, z) => at(f, x, z) };
}
// heights told at points, and everywhere between them
const LIE = [
  [-9500, -9000, 175], [-8300, -11200, 215], [-5500, -12700, 235], [-2500, -12900, 215], [-300, -11700, 175], [1800, -11200, 150], [4300, -10700, 165], [6500, -10000, 150], [8200, -8700, 120], [9200, -7000, 95], [9500, -4900, 80], [8700, -2900, 62], [8300, -1000, 44], [7500, 300, 26], [6300, 1300, 22], [5400, 1700, 16], [4600, 1500, 14], [3500, 1500, 12], [2000, 1700, 20], [1200, 2300, 46], [200, 2600, 62], [-900, 2500, 70], [-1700, 2600, 84], [-2300, 2900, 96], [-2900, 2300, 60],
  [-4000, 1700, 34], [-6000, 1200, 30], [-8000, 900, 30], [-10000, 300, 34], [-11100, -800, 58], [-10900, -3000, 92], [-11000, -4700, 118], [-10400, -6200, 160],
  [-9900, -3600, 104], [-8250, -2800, 86], [-7000, -2000, 78], [-5900, -1300, 74], [-9600, -1600, 74], [-8000, -900, 66], [-6400, -300, 62], [-8200, -4600, 118], [-6200, -3300, 112], [-4600, -1400, 112], [-4300, 200, 78], [-2600, -600, 150], [-2700, 1200, 104], [-1000, 900, 122], [300, 700, 98], [-1100, -2500, 262], [-600, -1500, 152], [-2700, -2700, 262],
  [300, -2700, 272], [900, -1700, 190], [1700, -600, 114], [2200, 700, 48], [-250, -3300, 352], [-800, -3900, 440], [1300, -3100, 244], [2100, -1900, 166], [3000, -700, 94], [1700, -4400, 262], [4600, 400, 44], [4600, -1600, 92], [4300, -3200, 116], [6400, -2600, 84], [6900, -900, 40], [2200, -6200, 292], [1500, -8200, 335], [3000, -9500, 215], [8300, -5600, 120], [7900, -3900, 104]];

const frayed = (x, z) => 520 * noise(x / 1900 + 2, z / 1900) + 250 * noise(x / 620, z / 620 + 4) + 90 * noise(x / 210, z / 210) + 26 * noise(x / 80 + 6, z / 80);      // (a coast of lava: bays, and noses where a stream once ran out into the sea)

export function* wear(C = 20) {
  const N = SIZE / C, H = new Float32Array(N * N).fill(-70), K = new Uint8Array(N * N), X = i => i * C - HALF, idx = v => Math.round((v + HALF) / C);
  const span = (x0, x1, z0, z1) => [clamp(idx(x0), 1, N - 2), clamp(idx(x1), 1, N - 2), clamp(idx(z0), 1, N - 2), clamp(idx(z1), 1, N - 2)];
  const sample = (x, z) => { const u = clamp((x + HALF) / C, 1, N - 2.001), v = clamp((z + HALF) / C, 1, N - 2.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * b; };
  // ---- 1. the sea's floor, and the islands over it
  for (let j = 0; j < N; j++) { const z = X(j); for (let i = 0; i < N; i++) { const x = X(i); H[j * N + i] = -58 + 9 * noise(x / 4200 + 3, z / 4200) + 3 * noise(x / 900, z / 900 + 8); } if (j % 32 === 31) yield; }
  const holm = coastNet(COAST, -12800, -14800, 150, 160), lamb = coastNet(LAMB, -16000, 8600, 100, 70); yield;
  // (Holm's lie, from the points of LIE)
  const LC = 80, LN = 300, lie = new Float32Array(LN * LN); for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) { const x = -12800 + i * LC, z = -14800 + j * LC; let s = 0, w = 0; for (const [a, b, h] of LIE) { const r = (x - a) ** 2 + (z - b) ** 2 + 90000, k = 1 / (r * r); s += h * k; w += k; } lie[j * LN + i] = s / w; } yield;
  const lieAt = (x, z) => { const u = clamp((x + 12800) / LC, 0, LN - 1.001), v = clamp((z + 14800) / LC, 0, LN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * LN + i; return (lie[o] * (1 - a) + lie[o + 1] * a) * (1 - b) + (lie[o + LN] * (1 - a) + lie[o + LN + 1] * a) * b; };
  const D = new Float32Array(N * N).fill(-3000);      // (metres to the coast, over 0 on land)
  const cone = r => { const e = r - SMOKE.crater; return e < 1150 ? 2100 - 0.645 * e : 2100 - 742 - 0.645 * 1900 * (1 - Math.exp(-(e - 1150) / 1900)); };
  // ribs: gullies that rain has cut into ash, down a cone, like the ribs of a shell. th: which way, r: how far; 0 at the ridge to 1 in the gully's floor
  const rib = (x, z, th, r, many, w) => { const u = th / 6.283185 * many + w * noise(x / 620 + many, z / 620) + 0.35 * noise(x / 210, z / 210 + many), f = u - Math.floor(u), a = Math.abs(f - 0.5) * 2; return 1 - Math.pow(a, 0.85); };
  let [i0, i1, j0, j1] = span(-12700, 11000, -14700, 4200);
  for (let j = j0; j <= j1; j++) {
    const z = X(j); for (let i = i0; i <= i1; i++) {
      const x = X(i), fr = holm.f(x, z), d0 = holm.d(x, z); if (d0 < -1400) continue; const d = d0 + fr * frayed(x, z), o = j * N + i; D[o] = d;
      if (d < -900) continue;
      const calm = 1 - 0.8 * smooth(3600, 1200, Math.abs(x - 2400) * 0.75) * smooth(-4600, -3200, z), low = smooth(0, 1500, d); let h = lieAt(x, z) + (60 * fbm(x / 1900, z / 1900 + 5, 4) + 24 * ridged(x / 760, z / 760, 3) + 9 * ridged(x / 210, z / 210 + 4, 2)) * low * calm;
      { const fx = x + 1470, fz = z + 4655, s = fx * 0.545 + fz * 0.838, t = -fx * 0.838 + fz * 0.545 + 90 * noise(x / 300, z / 300); if (Math.abs(s) < 1500 && Math.abs(t) < 1100) h += 58 * smooth(26, -26, s + 40 * noise(x / 190, z / 190)) * smooth(1050, 250, Math.abs(t)) * smooth(-1450, -300, s) - 34 * smooth(-26, 26, s) * smooth(900, 60, s) * smooth(1050, 250, Math.abs(t)); }      // (a scarp across the valley: the Red Fall comes over it)
      // Old Smoke
      const dx = x - SMOKE.x, dz = z - SMOKE.z, r = Math.hypot(dx, dz); let ash = 0;
      if (r < 6200) {
        const th = Math.atan2(dz, dx), wob = 1 + 0.035 * Math.sin(th * 2 + 1) + 0.03 * noise(dx / 1500, dz / 1500); let c = cone(Math.max(r * wob, SMOKE.crater)) + 40 * noise(x / 900, z / 900) * smooth(700, 2400, r);
        const A = 58 * smooth(420, 1500, r) * smooth(5600, 2700, r); c -= A * (rib(x, z, th, r, 23, 1.1) - 0.45) + 0.36 * A * (rib(x, z, th, r, 61, 0.9) - 0.4);
        c -= 260 * smooth(4300, 6100, r); ash = smooth(4700, 3300, r + 900 * noise(x / 800, z / 800 + 9)); h = smax(h, c, 60 * smooth(6200, 5200, r) + 1);
      }
      // the Thumb on its shoulder
      const tx = x - THUMB.x, tz = z - THUMB.z, tr = Math.hypot(tx, tz); if (tr < 2200) { const th = Math.atan2(tz, tx), e = Math.max(tr - THUMB.crater, 0), c = THUMB.top + 14 * Math.sin(th * 3 + 0.6) + 10 * noise(x / 140, z / 140) - 0.60 * e + 0.00010 * e * e - 260 * smooth(900, 1900, e) - 26 * smooth(60, 600, e) * (rib(x, z, th, tr, 17, 0.8) - 0.4); h = smax(h, c, 34); }
      // the Hearth: a ring of tuff with its wall broken off inside
      const hx = x - HEARTH.x, hz = z - HEARTH.z, hr = Math.hypot(hx, hz); if (hr < 4200) {
        const th = Math.atan2(hz, hx), top = 655 + 78 * Math.sin(th * 2 + 2.2) + 34 * noise(hx / 620, hz / 620) + 26 * noise(x / 210, z / 210), rr = hr + 62 * noise(x / 520, z / 520) + 24 * noise(x / 170, z / 170), e = Math.max(rr - 1790, 0);
        const A = 40 * smooth(120, 700, e) * smooth(2300, 1100, e); h = smax(h, top - 0.52 * e + 0.000092 * e * e - A * (rib(x, z, th, hr, 41, 1.0) - 0.45), 40); ash = Math.max(ash, 0.7 * smooth(3600, 2600, hr + 700 * noise(x / 700, z / 700)));
        if (rr < 1800) h = top - 8;
      }
      H[o] = h; K[o] = ash > 0.5 ? 6 : 16 + 9;
    } if (j % 8 === 7) yield;
  }
  // ---- 2. the rain: drops that run down the ash, take it from where it is steep and lay it where it is not
  yield* rain(H, N, C, SMOKE.x, SMOKE.z, 460, 5200, 20 / C, 7); yield* rain(H, N, C, HEARTH.x, HEARTH.z, 1850, 3300, 0.6 * 20 / C, 11);
  // ---- 3. tongues of lava: each looks for its way down over what lies there already, and freezes with steep sides, a steep front and ropes across its back
  const nose = new Uint8Array(N * N), S0 = new Float32Array(N * N).fill(9), S1 = new Float32Array(N * N), dice = dicer(4711);
  const tongue = function (x, z, dir, long, wide, thick, kind, age, o = {}) {
    const seen = [], P = []; let vx = Math.cos(dir), vz = Math.sin(dir), s = 0, w = wide * 0.45, seed = dice() * 100, wet = 0; const g = 70;
    while (s < long && wet < 5) {
      const gx = (sample(x + g, z) - sample(x - g, z)) / (2 * g), gz = (sample(x, z + g) - sample(x, z - g)) / (2 * g), lean = Math.hypot(gx, gz), k = Math.min(1, lean * 7), j = 0.42 * noise(s / 330 + seed, seed);
      vx = vx * 0.72 - (gx / (lean + 1e-4)) * k * 0.55 - vz * j * 0.5; vz = vz * 0.72 - (gz / (lean + 1e-4)) * k * 0.55 + vx * j * 0.5; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
      w = mix(w, wide * (1.35 - 1.1 * Math.min(0.7, lean * 1.7)) * (0.82 + 0.5 * noise(s / 260 + seed, 3)) * (s > long - wide * 2 ? 1.25 : 1), 0.18);
      P.push([x, z, s, Math.max(w, C * 1.2), lean]); x += vx * 28; z += vz * 28; s += 28; if (sample(x, z) < -16) wet++; }
    for (const [px, pz, ps, pw] of P) { const R = pw * 1.25, a0 = clamp(Math.ceil((px - R + HALF) / C), 1, N - 2), a1 = clamp(Math.floor((px + R + HALF) / C), 1, N - 2), b0 = clamp(Math.ceil((pz - R + HALF) / C), 1, N - 2), b1 = clamp(Math.floor((pz + R + HALF) / C), 1, N - 2);
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const X1 = X(i) - px, Z1 = X(j) - pz, q = Math.sqrt(X1 * X1 + Z1 * Z1) / pw, n = j * N + i; if (q < 1.25 && q < S0[n]) { if (S0[n] === 9) seen.push(n); S0[n] = q; S1[n] = ps + 0.45 * pw * q * q; } } }
    for (const n of seen) {
      const x1 = X(n % N), z1 = X((n / N) | 0), q = S0[n] + 0.22 * noise(x1 / 95 + seed, z1 / 95) + 0.10 * noise(x1 / 47, z1 / 47 + seed); S0[n] = 9; if (q >= 1) continue; const e = 1 - q, st = S1[n], grow = 0.72 + 0.6 * st / long;
      let t = thick * grow * smooth(0, Math.min(0.5, 26 / wide), e); if (kind === 1) t += thick * 0.20 * Math.exp(-(((e - 0.26) / 0.13) ** 2)) - thick * 0.16 * smooth(0.45, 0.9, e) * smooth(0, 0.3, 1 - st / long);
      t += Math.min(1.7, thick * 0.11) * Math.sin(st / (kind === 1 ? 13.5 : 10) + 3.4 * noise(x1 / 150, z1 / 150)) * smooth(0.12, 0.35, e) * smooth(-0.25, 0.3, noise(x1 / 320 + seed, z1 / 320)) + 1.6 * noise(x1 / 55, z1 / 55); const h = H[n]; let h1 = h + t; if (h < 0) nose[n] = 1; if (h < 0) h1 = Math.max(h1, Math.min(6, (e - 0.15) * thick * 1.2) + 1.5 * noise(x1 / 60, z1 / 60));
      H[n] = h1; if (e > 0.06) K[n] = kind * 16 + age; }
  };
  const TURN = 6.283185;
  // (first the old fields: broad, thick, grey, one lobe over the other, from the mountain and from low swells in the east that nobody has given a name)
  for (let k = 0; k < 34; k++) { const a = (k * 0.6180339 % 1) * TURN + 0.2, r = 2500 + 1700 * dice(); tongue(SMOKE.x + Math.cos(a) * r, SMOKE.z + Math.sin(a) * r, a, 1900 + 3000 * dice(), 230 + 210 * dice(), 9 + 11 * dice(), 1, 15 - Math.floor(k / 9)); if (k % 3 === 2) yield; }
  for (let k = 0; k < 76; k++) { const S = [[3600, 300], [5600, 200], [3400, -1900], [-2900, -500], [-1500, 400], [5900, -1900], [3700, -4300], [-3600, -1900], [1700, -9300], [2600, -7900], [2300, -10300], [7300, -2200], [-700, -300], [7600, -1200], [-9900, -8200], [1300, -6300]][k % 16], a = dice() * TURN; tongue(S[0] + 700 * (dice() - 0.5), S[1] + 700 * (dice() - 0.5), a, 900 + 2300 * dice(), 150 + 210 * dice(), 7 + 10 * dice(), 1, 15 - Math.floor(k / 9)); if (k % 3 === 2) yield; }
  // (from the mountain's flanks, old ones first; on the west side fewer: there stands the Thumb)
  for (let k = 0; k < 58; k++) { const a = (k * 0.6180339 % 1) * TURN, r = 1300 + 2300 * dice() * dice(), age = Math.max(0, 13 - Math.floor(k / 4.4)); tongue(SMOKE.x + Math.cos(a) * r, SMOKE.z + Math.sin(a) * r, a, 1700 + 5200 * dice(), 70 + 130 * dice(), 10 + 15 * dice(), 1, age); if (k % 3 === 2) yield; }
  // (off the Hearth's outer side and out of the low hills south of it)
  for (let k = 0; k < 18; k++) { const a = (k * 0.7548777 % 1) * TURN; tongue(HEARTH.x + Math.cos(a) * 2550, HEARTH.z + Math.sin(a) * 2550, a, 1100 + 2300 * dice(), 80 + 120 * dice(), 8 + 11 * dice(), 1, 11 - Math.floor(k / 2.4)); if (k % 3 === 2) yield; }
  // (the black plain: broad sheets of smooth lava out of the crack, both ways, and rough ones over them)
  for (let k = 0; k < 64; k++) { const p = SEAM[1 + Math.floor(dice() * (SEAM.length - 2))], side = k % 2 ? 1 : -1, a = side > 0 ? 2.2 + 0.7 * (dice() - 0.5) : -0.95 + 0.7 * (dice() - 0.5); tongue(p[0] + 160 * (dice() - 0.5), p[1] + 160 * (dice() - 0.5), a, 700 + (side > 0 ? 3200 : 1300) * dice(), 120 + 200 * dice(), 3 + 4 * dice(), k % 4 === 3 ? 1 : 2, Math.max(1, 11 - Math.floor(k / 5.8))); if (k % 3 === 2) yield; }
  // (and down the valley of the Burn, to both sides of it: what ran over its banks before)
  for (let k = 0; k < 26; k++) { const L = LAVA[0].line, p = L[6 + Math.floor(dice() * 8)], side = k % 2 ? 1 : -1; tongue(p[0] + side * 140, p[1], side > 0 ? 0.6 : 2.4, 900 + 1700 * dice(), 70 + 100 * dice(), 6 + 9 * dice(), 1, Math.max(0, 8 - Math.floor(k / 3))); if (k % 3 === 2) yield; }
  // ---- 4. small red cones on the plain, each with its hole; and the crack itself
  const dotted = (x0, z0, r, high, seed, inner = 0.34) => { const [a0, a1, b0, b1] = span(x0 - r * 1.3, x0 + r * 1.3, z0 - r * 1.3, z0 + r * 1.3), base = sample(x0, z0); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const dx = X(i) - x0, dz = X(j) - z0, t = Math.atan2(dz, dx), q = Math.hypot(dx, dz) / r * (1 + 0.10 * Math.sin(t * 2 + seed) + 0.09 * noise(X(i) / 90, X(j) / 90 + seed)); if (q >= 1.12) continue; const n = j * N + i, gap = 0.55 * smooth(0.75, 1, Math.cos(t - seed)); let c = q < inner ? 1 - 0.62 * smooth(inner, inner * 0.25, q) : Math.pow(Math.max(0, 1 - (q - inner) / (1 - inner)), 1.12); c *= 1 - gap * smooth(0.9, 0.2, q); const h = mix(H[n], base, 0.6 * smooth(1.1, 0.5, q)) + high * c; if (c > 0.02) { H[n] = h; K[n] = 48 + clamp(Math.round(5 + 4 * noise(seed, 2.5)), 0, 12); } } };
  CONES.forEach(([x, z, r, h], k) => dotted(x, z, r, h, k * 1.7)); for (let k = 0; k < 16; k++) { const a = dice() * TURN, r = 3300 + 1500 * dice(), x = SMOKE.x + Math.cos(a) * r, z = SMOKE.z + Math.sin(a) * r; if (x > -2600 && z > -6800) continue; dotted(x, z, 110 + 110 * dice(), 38 + 60 * dice(), k + 40); } yield;
  { const Q = KETTLE, [a0, a1, b0, b1] = span(Q.x - 520, Q.x + 520, Q.z - 520, Q.z + 520); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = X(i), z = X(j), n = j * N + i, r = Math.hypot(x - Q.x, z - Q.z) + 16 * noise(x / 130, z / 130) + 6 * noise(x / 45, z / 45), top = Q.top + 7 * noise(x / 90, z / 90); if (r > 500) continue;
    const c = top - 0.52 * (r - Q.mouth) + 0.0003 * (r - Q.mouth) ** 2; if (r > Q.mouth) { if (c > H[n]) { H[n] = c; K[n] = 48 + 4; } } else { H[n] = Q.floor + (top - Q.floor) * smooth(Q.r - 4, Q.mouth - 2, r); K[n] = r < Q.r ? 16 : 48 + 2; } } }
  yield* along([{ line: SEAM.map(p => [p[0], p[1], 15]) }], 260, (n, a, w, u, x, z) => { const b = a + 16 * noise(x / 60, z / 60); // (in its middle, between (-9300, -3500) and (-7000, -2000), it is a slot he can fly down: 130 m wide at its floor, that lies at 12 m; ramps at both ends)
    const deep = smooth(-9650, -9150, x) * smooth(-6700, -7200, x), wide = 26 + 44 * deep, lip = wide + 26 + 14 * deep; H[n] += 10 * Math.exp(-(((b - lip - 14) / 28) ** 2)) * (0.6 + 0.8 * noise(x / 110 + 4, z / 110)); const floor = mix(H[n] - 32, 12 + 2 * noise(x / 40, z / 40), deep), k = smooth(lip, wide, b); H[n] = H[n] + (floor - H[n]) * (0.55 * smooth(0, 0.42, k) + 0.45 * smooth(0.5, 0.95, k)); if (b < wide + 8) K[n] = 32 + 1; else if (b < lip + 34) K[n] = 48 + 3; else if (b < 200 && noise(x / 120, z / 120) > -0.1) K[n] = 16; });
  // ---- 5. the sea at work: cliffs, boulders at their foot, a shelf before them
  [i0, i1, j0, j1] = span(-12700, 11000, -14700, 4200);
  for (let j = j0; j <= j1; j++) { const z = X(j); for (let i = i0; i <= i1; i++) { const n = j * N + i, d = D[n]; if (d < -2500) continue; const x = X(i), h = H[n], fr = holm.f(x, z);
    if (d < 0) { const under = -2.2 - 0.075 * -d - 9 * smooth(0, 60, -d) * smooth(0.2, 0.6, fr) + 2.5 * noise(x / 120, z / 120); if (h > -50 || d > -900) H[n] = Math.max(Math.max(under, -58), nose[n] && d > -260 ? h : -58); continue; }
    if (d < 420) { const lip = 58 + 20 * noise(x / 150, z / 150), foot = Math.min(h, 0.6 + 0.10 * d + 2.6 * Math.max(0, noise(x / 34, z / 34)) * fr), cl = smooth(12, lip, d); H[n] = foot + (h - foot) * mix(1, cl, smooth(0.05, 0.4, fr)); if (d < 14) K[n] = 16 + 3; } } if (j % 16 === 15) yield; }
  // the beach: 8 kilometres of black sand, 300 metres wide, then the edge of the plain
  [i0, i1, j0, j1] = span(-11200, -2500, 200, 4200);
  for (let j = j0; j <= j1; j++) { const z = X(j); for (let i = i0; i <= i1; i++) { const x = X(i), n = j * N + i, k = smooth(-10950, -10350, x) * smooth(-2950, -3300, x) * (1 - smooth(0.12, 0.35, holm.f(x, z))); if (k <= 0) continue; const d = holm.d(x, z) + 26 * noise(x / 700, z / 700) + 7 * noise(x / 160, z / 160); if (d > 700 || d < -1300) continue;
    const berm = d < 0 ? -0.021 * -d - 1.6 * smooth(40, 90, -d) + 1.4 * smooth(95, 130, -d) * smooth(240, 150, -d) - 0.012 * Math.max(0, -d - 200) : 0.021 * d + 0.9 * smooth(60, 85, d) + 2.2 * Math.max(0, noise(x / 70, z / 45)) * smooth(170, 260, d), edge = 285 + 34 * noise(x / 240, z / 240) + 12 * noise(x / 70, z / 70), h = d > edge ? Math.max(berm, mix(berm, H[n], smooth(edge, edge + 70, d))) : berm;
    H[n] = mix(H[n], h, k * smooth(-1300, -500, d)); if (d < edge + 14 && k > 0.5 + 0.4 * noise(x / 60, z / 60)) K[n] = 64 + 2; } if (j % 16 === 15) yield; }
  // stacks: off the beach, and what the sea has left of the cliffs
  const stack = (x0, z0, r, high, seed) => { const [a0, a1, b0, b1] = span(x0 - r * 1.8, x0 + r * 1.8, z0 - r * 1.8, z0 + r * 1.8); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const dx = X(i) - x0, dz = X(j) - z0, q = Math.hypot(dx * (1 + 0.25 * Math.sin(seed)), dz * (1 - 0.2 * Math.sin(seed))) / r + 0.22 * noise(X(i) / 44 + seed, X(j) / 44); if (q > 1.7) continue; const n = j * N + i, h = q < 1 ? high * (0.86 + 0.14 * smooth(1, 0.5, q) + 0.10 * noise(X(i) / 30, X(j) / 30 + seed)) * smooth(1.0, 0.90, q) + 3 * smooth(1.0, 0.9, q) : 0; const sk = 1.5 - 60 * smooth(1.0, 1.5, q); H[n] = Math.max(H[n], h > 1 ? h : sk); if (q < 1.1) K[n] = 32 + 9; } };
  STOKERS.forEach(([x, z, w, h], k) => stack(x, z, w, h, k * 2.3));
  { const d2 = dicer(99); for (let k = 0, made = 0; made < 90 && k < 4000; k++) { const x = -12600 + 23000 * d2(), z = -14600 + 18000 * d2(), d = holm.d(x, z) + frayed(x, z); if (d > -40 || d < -330 || holm.f(x, z) < 0.9) continue; const w = 16 + 30 * d2() * d2(); stack(x, z, Math.max(w, C * 1.1), 9 + w * (0.8 + 1.6 * d2()), k); made++; } } yield;
  // the Staves: a cliff of columns, its top level, and the pillar the bridge of the Eyelet stands on
  [i0, i1, j0, j1] = span(-3000, -1500, 2700, 3900);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, k = smooth(-2980, -2820, x) * smooth(-1560, -1720, x) * smooth(2750, 2840, z), d = holm.d(x, z) + 5 * noise(x / 40, z / 40); if (k > 0 && d > -200) { const top = 100 + 5 * noise(x / 160, z / 160) - 24 * smooth(-2450, -2900, x) - 14 * smooth(-2150, -1650, x), step = d < 4 ? -14 : d < 26 ? 4 + 7 * Math.max(0, noise(x / 26, z / 26)) + (d > 15 ? 26 : 0) : top; H[n] = mix(H[n], d < 4 ? Math.min(H[n], -14 - 0.05 * -d) : Math.max(step, d > 40 ? Math.min(H[n], top) : 0), k); if (d > 0) K[n] = 32 + 8; }
    const [px, pz, pw, ph] = EYELET.pillar, ex = Math.abs(x - px) / pw, ez = Math.abs(z - pz) / (pw * 0.92), q = Math.pow(ex ** 4 + ez ** 4, 0.25) + 0.05 * noise(x / 40, z / 40); if (q < 1.6) { H[n] = Math.max(H[n], q < 1 ? ph + 4 * noise(x / 60, z / 60) : 5 - 26 * smooth(1, 1.35, q)); if (q < 1.05) K[n] = 32 + 8; } } yield;
  // ---- 6. the other islands
  yield* others({ H, K, N, C, X, span, lamb, dice, sample });
  // ---- 7. the craters
  [i0, i1, j0, j1] = span(SMOKE.x - 760, SMOKE.x + 760, SMOKE.z - 760, SMOKE.z + 760);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, dx = x - SMOKE.x, dz = z - SMOKE.z, th = Math.atan2(dz, dx), r = Math.hypot(dx, dz) + 26 * noise(x / 130, z / 130) + 9 * noise(x / 50, z / 50), lip = SMOKE.top + 24 * Math.sin(th * 2 + 0.8) + 15 * Math.sin(th * 5 + 2) + 14 * noise(x / 90, z / 90) - 0.62 * Math.max(0, r - SMOKE.crater);
    if (r > SMOKE.crater) { if (r < SMOKE.crater + 330) { H[n] = mix(lip, H[n], smooth(SMOKE.crater + 40, SMOKE.crater + 330, r)); if (r < SMOKE.crater + 60) K[n] = 6; } continue; } const t = clamp((r - SMOKE.lake) / (SMOKE.crater - SMOKE.lake), 0, 1);
    H[n] = r < SMOKE.lake ? SMOKE.floor : SMOKE.floor + 4 + (lip - SMOKE.floor - 4) * (0.10 * smooth(0, 0.12, t) + 0.30 * smooth(0.14, 0.34, t) + 0.08 * smooth(0.36, 0.5, t) + 0.30 * smooth(0.5, 0.72, t) + 0.22 * smooth(0.76, 1, t)); K[n] = r < SMOKE.lake ? 32 : 16 + 8; }
  [i0, i1, j0, j1] = span(THUMB.x - 330, THUMB.x + 330, THUMB.z - 330, THUMB.z + 330);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, r = Math.hypot(x - THUMB.x, z - THUMB.z) + 14 * noise(x / 80, z / 80); if (r < THUMB.crater) { const t = r / THUMB.crater; H[n] = Math.min(H[n], THUMB.floor + (H[n] - THUMB.floor) * (0.35 * smooth(0.30, 0.62, t) + 0.65 * smooth(0.62, 0.97, t)) + 3 * noise(x / 60, z / 60)); K[n] = t < 0.5 ? 8 : 48 + 11; } }
  // (the Hearth's wall: beds of rock, some hard and some soft, so it goes up in sheer steps; its floor, the ring of fire, the level place in the middle)
  [i0, i1, j0, j1] = span(HEARTH.x - 2100, HEARTH.x + 2100, HEARTH.z - 2100, HEARTH.z + 2100);
  for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, dx = x - HEARTH.x, dz = z - HEARTH.z, r0 = Math.hypot(dx, dz), th = Math.atan2(dz, dx), butt = 46 * noise(Math.cos(th) * 7 + 3, Math.sin(th) * 7) + 24 * noise(Math.cos(th) * 19, Math.sin(th) * 19 + 5), r = r0 + butt; if (r > 1840) continue; const top = H[n];
    const t = clamp((r - 1590) / 215, 0, 1), up = 0.07 * smooth(0, 0.10, t) + 0.22 * smooth(0.12, 0.26, t) + 0.05 * smooth(0.26, 0.40, t) + 0.26 * smooth(0.40, 0.55, t) + 0.05 * smooth(0.55, 0.68, t) + 0.35 * smooth(0.68, 0.96, t), fan = 0.55 * Math.max(0, r - 1430 + 70 * noise(x / 120, z / 120)); const floor = 61 + 2.5 * noise(x / 160, z / 160) + 3.5 * smooth(1030, 1300, r0);
    H[n] = r > 1805 ? top : Math.max(floor + (Math.max(top, 420) - floor) * up, r < 1640 ? floor + Math.min(fan, 90) : 0); if (r < 1600) K[n] = r0 < 1010 ? 32 : 16 + 2; else K[n] = 0 + 9;
    if (r0 < 1120) { const s = Math.min(r0 - HEARTH.ring[0], HEARTH.ring[1] - r0) + 22 * noise(x / 130, z / 130) + 8 * noise(x / 50, z / 50); H[n] = r0 < 484 ? HEARTH.floor : s > 0 ? HEARTH.level : mix(HEARTH.level + 5.5, HEARTH.floor + (r0 > 750 ? 1.5 : 0), smooth(0, 40, -s)); } } if (j % 24 === 23) yield; }
  // (the Grate: a gap broken through its south side)
  [i0, i1, j0, j1] = span(4300, 6500, -5000, -3000);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, mid = 5310 + 0.05 * (z + 4350), a = Math.abs(x - mid) + 34 * noise(x / 150, z / 150) + 12 * noise(x / 55, z / 55), k = smooth(-4900, -4760, z) * smooth(-3050, -3500, z), wide = 345 + 260 * smooth(-4000, -3200, z); if (k <= 0) continue; const fl = 64 - 0.012 * (z + 4900) + 2 * noise(x / 90, z / 90), w = Math.max(0, a - wide), c = fl + 34 * smooth(0, 20, w) + 0.95 * w + 60 * smooth(70, 105, w) + 90 * smooth(170, 215, w); if (c < H[n]) { H[n] = mix(H[n], c, k); if (w < 20) K[n] = 16 + 5; else K[n] = 9; } }
  yield;
  // ---- 8. ground that people have levelled; then the beds of the fire with the banks it has built itself; then water deep enough for ships
  for (const L of LEVEL) level(L);
  function level({ x, z, a, half: [hu, hv], y, soft }) { const c = Math.cos(a), s = Math.sin(a), R = Math.hypot(hu, hv) + soft * 2.2, [a0, a1, b0, b1] = span(x - R, x + R, z - R, z + R); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const dx = X(i) - x, dz = X(j) - z, u = Math.abs(dx * c + dz * s) - hu, v = Math.abs(-dx * s + dz * c) - hv, d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0), n = j * N + i; const far = d <= C * 0.5 ? 0 : d - C * 0.5; if (far > soft * 2) continue; const h = H[n]; if (h < 0 && far > 0) continue; H[n] = mix(y, h, smooth(0, soft * (1 + Math.min(1, Math.abs(h - y) / 90)), far)); if (far < soft * 0.3) K[n] = 16 * (K[n] >> 4 === 5 ? 5 : 1) + 7; } }
  const soft = new Uint8Array(N * N);
  yield* along(LAVA, 520, (n, a, w, y, x, z, big, L) => {
    const minor = L.open < 1 || L.name.startsWith('tongue') || L.name.startsWith('loop') || L.name === 'mouth2', bank = minor ? 4.5 : 7, k = L.name === 'grate' ? smooth(150, 20, a - w) : smooth(minor ? 150 : 460, minor ? 20 : 60, a - w), h = H[n], sea = y < 6 ? smooth(6, 0, y) : 0; if (a > w + 480) return;
    const lev = y + bank * (1 - sea) * Math.exp(-(((a - w - 20) / 20) ** 2)) + (a > w + 20 ? bank * 0.55 * (1 - sea) + 0.035 * (a - w - 20) : 0) + 2.2 * noise(x / 60, z / 60) * smooth(8, 40, a - w) * (1 - sea);
    if (a < w + 6) H[n] = L.open < 1 && h < y ? h : y < 3 && h < 0 ? Math.min(h, -4) : y < 0 ? Math.min(y, -5) : y; else H[n] = mix(h, lev, k); soft[n] = 255 * smooth(w + 34, w + 70, a) * smooth(w + 480, w + 380, a) * (L.open < 1 ? 0.5 : 1); if (a < w + 70) K[n] = 16 + (a < w + 40 ? 0 : 1); });
  // (a river that winds leaves scratches in the slopes on the inner side of its bends, where one piece of it takes over from the next: rubbed out)
  { const [a0, a1, b0, b1] = span(-3300, 8200, -6200, 1900), T = new Float32Array(N); for (let turn = 0; turn < 3; turn++) { for (let j = b0; j <= b1; j++) { const was = H.slice((j - 1) * N, j * N); for (let i = a0; i <= a1; i++) { const n = j * N + i, k = soft[n]; if (k) T[i] = H[n] * 0.4 + 0.15 * (H[n - 1] + H[n + 1] + was[i] + H[n + N]); } for (let i = a0; i <= a1; i++) { const n = j * N + i, k = soft[n]; if (k) H[n] = mix(H[n], T[i], k / 255); } } yield; } }
  yield* along(VEINS, 90, (n, a, w) => { H[n] -= 13 * smooth(46, 6, a) - 5 * Math.exp(-(((a - 52) / 18) ** 2)); if (a < 60) K[n] = 16; });
  for (const { x, z, r, deep } of WET) { const [a0, a1, b0, b1] = span(x - r * 1.4, x + r * 1.4, z - r * 1.4, z + r * 1.4); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const q = Math.hypot(X(i) - x, X(j) - z), n = j * N + i; if (X(j) < 2150 && z < 3000 && z > 2000) continue; if (H[n] < 0.3 && q < r * 1.35) H[n] = Math.min(H[n], mix(-deep - 2, H[n], smooth(r, r * 1.35, q))); } }
  // (the quays' edges: the land ends there as a wall)
  { const G = GREYLING, c = Math.cos(G.a), s = Math.sin(G.a), [a0, a1, b0, b1] = span(G.x - 420, G.x + 420, G.z - 420, G.z + 420); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const dx = X(i) - G.x, dz = X(j) - G.z, u = dx * c + dz * s, v = -dx * s + dz * c, n = j * N + i; if (v < -30 && v > -330 && Math.abs(u) < 215 - 0.12 * v) H[n] = Math.min(H[n], -7.5 - 0.01 * -v); else if (v >= -30 && v < 60 && Math.abs(u) < 260 && H[n] < 3) H[n] = 3; } }
  { const [a0, a1, b0, b1] = span(4080, 5120, 2150, 2260); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) H[j * N + i] = Math.min(H[j * N + i], -12); }
  yield;
  return { H, K, N, D };

  // what lies within R metres of lines: f(point, metres to the line's middle, half its width there, its bed's height, x, z, null, the line), for the nearest line alone
  function* along(lines, R, f) {
    const best = new Map(); for (const L of lines) { const P = L.line; for (let q = 1; q < P.length; q++) { const a = P[q - 1], b = P[q], dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz, [a0, a1, b0, b1] = span(Math.min(a[0], b[0]) - R, Math.max(a[0], b[0]) + R, Math.min(a[1], b[1]) - R, Math.max(a[1], b[1]) + R);
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = X(i), z = X(j), t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ll, 0, 1), e = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), w = mix(a[2], b[2], t), key = e - w + (L.open < 1 ? 14 : 0); if (e > R + w) continue; const n = j * N + i, had = best.get(n); if (!had || key < had[0]) best.set(n, [key, e, w, a[3] == null ? 0 : mix(a[3], b[3], t), L]); } } yield; }
    for (const [n, [, e, w, y, L]] of best) f(n, e, w, y, X(n % N), X((n / N) | 0), null, L); }
}

// Rain on a round piece of country: `k`: so many drops for a cone the size of Old Smoke
function* rain(H, N, C, cx, cz, r0, r1, k, seed) {
  const many = Math.round(210000 * k * k * ((r1 * r1 - r0 * r0) / (5200 ** 2))), d = dicer(seed * 7919), B = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const w = 2.4 - Math.hypot(i, j); if (w > 0) B.push([j * N + i, w]); } const sum = B.reduce((s, b) => s + b[1], 0); for (const b of B) b[1] /= sum;
  const at = (x, z) => { const i = x | 0, j = z | 0, a = x - i, b = z - j, o = j * N + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * b; };
  for (let q = 0; q < many; q++) {
    const a = d() * 6.283185, r = Math.sqrt(r0 * r0 + d() * (r1 * r1 - r0 * r0) * 0.75); let x = (cx + Math.cos(a) * r + HALF) / C, z = (cz + Math.sin(a) * r + HALF) / C, vx = 0, vz = 0, sp = 1, water = 1, load = 0; if (x < 4 || z < 4 || x > N - 5 || z > N - 5) continue;
    for (let s = 0; s < 70; s++) {
      const i = x | 0, j = z | 0, u = x - i, v = z - j, o = j * N + i, h00 = H[o], h10 = H[o + 1], h01 = H[o + N], h11 = H[o + N + 1], gx = (h10 - h00) * (1 - v) + (h11 - h01) * v, gz = (h01 - h00) * (1 - u) + (h11 - h10) * u, h = h00 * (1 - u) * (1 - v) + h10 * u * (1 - v) + h01 * (1 - u) * v + h11 * u * v;
      vx = vx * 0.10 - gx * 0.90; vz = vz * 0.10 - gz * 0.90; const l = Math.hypot(vx, vz); if (l < 1e-5) break; vx /= l; vz /= l; const x1 = x + vx, z1 = z + vz; if (x1 < 4 || z1 < 4 || x1 > N - 5 || z1 > N - 5) break; const dh = at(x1, z1) - h, can = Math.max(-dh, 0.15) * sp * water * 0.62;
      if (load > can || dh > 0) { const put = dh > 0 ? Math.min(dh, load) : (load - can) * 0.22; load -= put; H[o] += put * (1 - u) * (1 - v); H[o + 1] += put * u * (1 - v); H[o + N] += put * (1 - u) * v; H[o + N + 1] += put * u * v; }
      else { const take = Math.min((can - load) * 0.16, -dh); for (let b = 0; b < B.length; b++) H[o + B[b][0]] -= take * B[b][1]; load += take; }
      sp = Math.min(3, Math.sqrt(Math.max(0.2, sp * sp - dh * 0.09))); water *= 0.985; x = x1; z = z1; }
    if (q % 3000 === 2999) yield; }
}

// The green island, the dead cone, the pale table, the two that puff, and the place where one is to be born
function* others({ H, K, N, C, X, span, lamb, sample }) {
  let [i0, i1, j0, j1] = span(-15900, -9100, 8700, 14600);
  for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) {
    const x = X(i), z = X(j), n = j * N + i, fr = lamb.f(x, z), d = lamb.d(x, z) + fr * (120 * noise(x / 800 + 9, z / 800) + 50 * noise(x / 260, z / 260) + 18 * noise(x / 90, z / 90)); if (d < -1100) continue; if (d < 0) { H[n] = Math.max(H[n], Math.max(-52, -2.2 + d * 0.055 - 5 * fr)); continue; }
    // (hills old enough to be round, a scarp across them where the waterfall comes over, valleys that open to the south)
    const hill = (hx, hz, r, h) => { const q = Math.hypot(x - hx, z - hz) / r + 0.14 * noise(x / 600, z / 600); return q < 1 ? h * (1 - q * q) ** 1.5 : 0; }; let g = 26 + 0.055 * Math.min(d, 1400) + Math.max(hill(-13300, 10900, 1700, 235), hill(-11700, 10750, 1300, 175), hill(-14100, 11900, 1000, 120)) + 40 * fbm(x / 620, z / 620, 4) + 13 * ridged(x / 300, z / 300, 3);
    { const step = smooth(-60, 60, z - 11480 - 0.10 * (x + 12100) - 170 * noise(x / 420, 4) - 50 * noise(x / 110, 9)); g -= 44 * step * smooth(1250, 250, z - 11480) * smooth(1100, 200, Math.abs(x + 12250 + 160 * noise(z / 300, 7))); }      // (the scarp of the fall)
    const v = smooth(420, 60, Math.sqrt((x + 12140 + 0.18 * (z - 12000) + 150 * noise(z / 520, 3.3) + 60 * Math.sin(z / 320)) ** 2 + 2500)); g -= v * 46 * smooth(10700, 11500, z); const vx = x - GREYLING.x, vz = z - GREYLING.z; { const k = smooth(760, 330, Math.hypot(vx * 0.9, vz + 170)); if (k > 0) g = mix(g, clamp(3 + 0.135 * Math.max(0, d - 34), 3, 90), k); }
    const cliff = smooth(4, 40 + 14 * noise(x / 120, z / 120), d), foot = Math.min(g, 0.8 + 0.05 * d); H[n] = foot + (g - foot) * mix(1, cliff, smooth(0.05, 0.4, fr)); K[n] = 80 + clamp(Math.round(7 + 9 * noise(x / 420, z / 420)), 0, 15); } if (j % 16 === 15) yield; }
  // Kiln: a dead cone, its south side gone, the sea in it
  [i0, i1, j0, j1] = span(KILN.x - 2300, KILN.x + 2300, KILN.z - 2300, KILN.z + 2300);
  for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, dx = x - KILN.x, dz = z - KILN.z, th = Math.atan2(dz, dx), r = Math.hypot(dx, dz) + 60 * noise(x / 420, z / 420) + 22 * noise(x / 140, z / 140); if (r > 2200) continue; const south = smooth(0.80, 0.985, Math.sin(th)), rim = (KILN.top - 40 + 60 * Math.sin(th * 2 - 0.6) + 20 * noise(x / 170, z / 170)) * (1 - 0.82 * smooth(0.55, 0.93, Math.sin(th))), e = Math.max(0, r - 700), u = th / 6.283185 * 29 + 0.9 * noise(x / 420, z / 420), f = 1 - Math.abs((u - Math.floor(u)) - 0.5) * 2;
    let h = r > 700 ? rim - 0.86 * e + 0.00026 * e * e - 34 * smooth(40, 300, e) * smooth(1000, 500, e) * (f - 0.45) : -24 + (rim + 24) * (0.42 * smooth(KILN.inner - 20, KILN.inner + 30, r) + 0.18 * smooth(KILN.inner + 34, KILN.inner + 70, r) + 0.40 * smooth(KILN.inner + 74, 696, r)); if (h < 34 && e > 0) h = h > 0 ? h * smooth(0, 34, h) : h; h -= (h + 26) * south * smooth(-1, 1, 1); h = Math.max(h, -52); if (r < KILN.inner - 20) h = Math.min(h, -24); if (h > H[n] || r < 720) { H[n] = h; if (h > 0) K[n] = r < 720 ? 9 : 48 + 11; } } if (j % 24 === 23) yield; }
  // the Basins: a low table of sinter, pools in steps
  [i0, i1, j0, j1] = span(BASINS.x - 2100, BASINS.x + 2100, BASINS.z - 2100, BASINS.z + 2100);
  for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, r = Math.hypot(x - BASINS.x, z - BASINS.z) + 170 * noise(x / 900, z / 900) + 60 * noise(x / 300, z / 300) + 16 * noise(x / 90, z / 90), d = BASINS.r - r; if (d < -700) continue; if (d < 0) { H[n] = Math.max(H[n], Math.max(-50, -3 + d * 0.09)); continue; }
    let g = 62 + 30 * smooth(0, 900, d) + 9 * noise(x / 700, z / 700); const st = 3.2, q = g / st, f = q - Math.floor(q); g = (Math.floor(q) + smooth(0.62, 1, f)) * st; H[n] = mix(0.8 + 0.05 * d, g, smooth(6, 52 + 16 * noise(x / 130, z / 130), d)); K[n] = 96 + clamp(Math.round(6 + 10 * noise(x / 300, z / 300)), 0, 15); } if (j % 24 === 23) yield; }
  // the Sisters
  for (const S of SISTERS) { [i0, i1, j0, j1] = span(S.x - S.r * 1.9, S.x + S.r * 1.9, S.z - S.r * 1.9, S.z + S.r * 1.9); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, dx = x - S.x, dz = z - S.z, th = Math.atan2(dz, dx), r = Math.hypot(dx, dz) + 40 * noise(x / 330, z / 330) + 14 * noise(x / 110, z / 110), cr = S.r * 0.16, e = Math.max(0, r - cr), u = th / 6.283185 * 21 + 0.8 * noise(x / 330, z / 330), f = 1 - Math.abs((u - Math.floor(u)) - 0.5) * 2; let h = S.top + 10 * Math.sin(th * 2 + S.top) - 0.60 * e + 0.6 * e * e / (4.4 * S.r) - 22 * smooth(80, 400, e) * smooth(S.r, S.r * 0.6, r) * (f - 0.45); if (r < cr) h -= 75 * smooth(cr, cr * 0.4, r); if (h < 14) h = h > 0 ? h * smooth(0, 14, h) : h * 0.7; h = Math.max(h, -54); if (h > H[n]) { H[n] = h; if (h > 0) K[n] = r < cr * 1.6 ? 48 + 4 : e < S.r * 0.5 ? 7 : 16 + 9; } } yield; }
  // the Shallows, with the Newborn as high as it will be (while it is not born yet the land is drawn, and asked, without it: areas.js, `born`)
  { const B = NEWBORN; [i0, i1, j0, j1] = span(B.x - 2400, B.x + 2400, B.z - 2400, B.z + 2400); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), n = j * N + i, dx = x - B.x, dz = z - B.z, r0 = Math.hypot(dx, dz), th = Math.atan2(dz, dx), r = r0 + 70 * noise(x / 330, z / 330) + 28 * noise(x / 110, z / 110) + 9 * noise(x / 45, z / 45); H[n] = mix(B.bank, H[n], smooth(1350, 2300, r0)); if (r0 > B.far) continue; const gap = smooth(0.80, 0.98, Math.cos(th - 0.9)); let h = r < 130 ? 118 - 40 * smooth(130, 60, r) : B.top + 14 * Math.sin(th * 3) - 0.46 * (r - 130) + 0.00018 * (r - 130) ** 2; h = mix(h, Math.min(h, 46 - 0.06 * r), gap * smooth(40, 120, r)); h += 5 * noise(x / 70, z / 70) - 8 * Math.max(0, noise(dx / 90 * 0.4 + dz / 400, dz / 90 * 0.4)); h = Math.max(h, B.bank - 0.012 * Math.max(0, r - B.r)); const k = smooth(B.far, B.far - 320, r0); H[n] = mix(H[n], h, k); if (h > 0) K[n] = r < 210 + 60 * noise(x / 90, z / 90) ? 48 + 3 : gap > 0.45 + 0.7 * noise(x / 120, z / 120) || noise(x / 260, z / 260) > 0.18 ? 16 : 2; } yield; }
}
