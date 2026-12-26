// The shape of the sea: one square of wind waves that tiles, made at start-up and read by the sea's shader at three sizes
// (ocean() in shaders.js). It is worked out the way the sea itself is described: some thousands of small waves of every length
// from a third of the square down, most of them running with the wind, the short ones every way, each with its own height and
// phase, added up at once by a fast Fourier transform. Then the water is drawn together at the crests and apart in the troughs
// (each drop goes round, not only up and down), which is what makes crests sharp and troughs flat. Where it is drawn together
// so far that it would fold over, a wave breaks: that is where the foam is born, and it is left behind up the wind as lace.
import * as THREE from 'three';

export const N = 512;
const TAU = Math.PI * 2;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function dice(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// A square of complex numbers from wave numbers to places, in place, rows and then columns.
function unfold(re, im) {
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), rev = new Uint16Array(N), bits = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(TAU * i / N); sin[i] = Math.sin(TAU * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const a = new Float32Array(N), c = new Float32Array(N);
  const line = (from, step) => {
    let any = 0;
    for (let i = 0; i < N; i++) { const j = from + rev[i] * step; a[i] = re[j]; c[i] = im[j]; any += Math.abs(a[i]) + Math.abs(c[i]); }
    if (!any) return;                          // (most rows hold no wave at all)
    for (let half = 1; half < N; half *= 2) {
      const turn = N / 2 / half;
      for (let s = 0; s < N; s += half * 2) for (let k = 0; k < half; k++) {
        const w = k * turn, i = s + k, j = i + half, x = a[j] * cos[w] - c[j] * sin[w], y = a[j] * sin[w] + c[j] * cos[w];
        a[j] = a[i] - x; c[j] = c[i] - y; a[i] += x; c[i] += y;
      }
    }
    for (let i = 0; i < N; i++) { re[from + i * step] = a[i]; im[from + i * step] = c[i]; }
  };
  for (let y = 0; y < N; y++) line(y * N, 1);
  for (let x = 0; x < N; x++) line(x, N);
}

// r, g: slope along the wind and across it (0.25 on average, packed as 0.5 + 0.5 s); b: height; a: foam (its root), 0 clear water to 1 a crest just breaking.
// The wind blows along +x of the square.
export function waveField(seed = 11) {
  const rnd = dice(seed), M = N - 1, re = new Float32Array(N * N), im = new Float32Array(N * N), re2 = new Float32Array(N * N), im2 = new Float32Array(N * N);
  const TOP = 112;
  let power = 0;
  for (let kx = 0; kx <= TOP; kx++) for (let kz = -TOP; kz <= TOP; kz++) {
    if (kx === 0 && kz <= 0) continue;
    const k = Math.hypot(kx, kz); if (k > TOP || k < 2) continue;
    // as much slope in every octave, rounded off at both ends; long waves keep together, short ones run every way
    const along = kx / k, tight = 1.0 + 3.2 / (1 + (k / 9) ** 1.5);
    const size = k ** -2.08 * Math.exp(-0.5 * (3.4 / k) ** 4 - (k / 92) ** 4) * Math.sqrt(along ** tight + 0.05);
    const g = Math.sqrt(-2 * Math.log(1 - rnd())) * size, ph = rnd() * TAU, cr = g * Math.cos(ph) / 2, ci = g * Math.sin(ph) / 2;
    power += (g * k * TAU) ** 2 / 4;
    // height and the pull along x share one transform (as the real and the imaginary part), the pull along z has the other
    const i = (kz & M) * N + kx, j = (-kz & M) * N + (-kx & M), wx = kx / k, wz = kz / k;
    re[i] += cr * (1 - wx); im[i] += ci * (1 - wx); re[j] += cr * (1 + wx); im[j] -= ci * (1 + wx);
    re2[i] -= wz * ci; im2[i] += wz * cr; re2[j] -= wz * ci; im2[j] -= wz * cr;
  }
  unfold(re, im); unfold(re2, im2);
  const up = 0.27 / Math.sqrt(power), pull = up * N * 0.92;            // (heights in squares; the pull in texels)
  // draw the crests together: which bit of water ends up at each texel is found by a few steps back along the pull
  const H = new Float32Array(N * N), fold = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let u = x, v = y, i00, i10, i01, i11, fu, fv;
    for (let s = 0; s < 4; s++) {
      const x0 = Math.floor(u), y0 = Math.floor(v), xa = x0 & M, ya = (y0 & M) * N, xb = (x0 + 1) & M, yb = ((y0 + 1) & M) * N; fu = u - x0; fv = v - y0;
      i00 = ya + xa; i10 = ya + xb; i01 = yb + xa; i11 = yb + xb;
      if (s === 3) break;
      const p = (im[i00] * (1 - fu) + im[i10] * fu) * (1 - fv) + (im[i01] * (1 - fu) + im[i11] * fu) * fv;
      const q = (re2[i00] * (1 - fu) + re2[i10] * fu) * (1 - fv) + (re2[i01] * (1 - fu) + re2[i11] * fu) * fv;
      u += (x - p * pull - u) * 0.8; v += (y - q * pull - v) * 0.8;
    }
    const o = y * N + x;
    H[o] = ((re[i00] * (1 - fu) + re[i10] * fu) * (1 - fv) + (re[i01] * (1 - fu) + re[i11] * fu) * fv) * up;
    // how far the water is drawn together here: 1 at rest, 0 where it folds over
    const a = (im[i10] - im[i00]) * pull, b = (re2[i10] - re2[i00]) * pull, c = (im[i01] - im[i00]) * pull, d = (re2[i01] - re2[i00]) * pull;
    fold[o] = (1 + a) * (1 + d) - b * c;
  }
  return { H, fold };
}

// Foam: born where the water folds, then left behind the crest, spreading and thinning as it ages, torn by the small waves and drawn
// together into a lace round the bubbles' cells. H lends its small shapes for the tearing, so nothing in it is ruled or repeats.
function foamOf(H, fold, seed) {
  const rnd = dice(seed), M = N - 1, F = new Float32Array(N * N), G = new Float32Array(N * N);
  let h2 = 0; for (let i = 0; i < N * N; i += 7) h2 += H[i] * H[i];
  const hk = 1 / Math.sqrt(h2 * 7 / (N * N)), torn = (x, y) => H[((y & M) * N) + (x & M)] * hk;          // -2 to 2 or so
  let old = new Float32Array(N), next = new Float32Array(N);
  for (let s = N + 150; s >= 0; s--) {                       // column by column up the wind, once round and a little more
    const x = s & M;
    for (let y = 0; y < N; y++) {
      const spread = (old[(y - 1) & M] + old[(y + 1) & M]) * 0.22 + old[y] * 0.56, last = 0.950 + 0.014 * torn(y * 5 + 31, x * 2 + (y >> 2));
      const f = fold[y * N + x], birth = f < 0.7 ? smoothstep(0.50, 0.02, f + 0.05 * torn(x * 9 + 7, y * 9)) : 0;
      next[y] = Math.max(birth, spread * Math.min(last, 0.985));
      if (s < N) F[y * N + x] = next[y];
    }
    [old, next] = [next, old];
  }
  const CX = 56, CY = 80, px = new Float32Array(CX * CY), py = new Float32Array(CX * CY);          // cells drawn out along the wind
  for (let i = 0; i < CX * CY; i++) { px[i] = rnd(); py[i] = rnd(); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, f = F[i];
    if (f < 0.03) { G[i] = f; continue; }
    const gx = (x + 5 * torn(x * 2 + 90, y * 2) + N) / N * CX, gy = (y + 5 * torn(x * 2, y * 2 + 200) + N) / N * CY, cx = Math.floor(gx), cy = Math.floor(gy); let d1 = 9, d2 = 9;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const j = ((cy + b + 2 * CY) % CY) * CX + (cx + a + 2 * CX) % CX, dx = cx + a + px[j] - gx, dy = cy + b + py[j] - gy, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const lace = 1 - smoothstep(0.0, 0.42, Math.sqrt(d2) - Math.sqrt(d1)), ragged = 0.5 + 0.17 * torn(x * 3 + 11, y * 5 + 77) + 0.14 * torn(x * 7, y * 11);
    G[i] = f * Math.min(1, Math.max(0, 0.34 + 0.40 * lace + 0.5 * (ragged - 0.5)) + smoothstep(0.55, 1, f) * 0.6);
  }
  return G;
}

export function makeWaves(seed = 11) {
  const { H, fold } = waveField(seed), foam = foamOf(H, fold, seed + 5), M = N - 1, data = new Uint8Array(N * N * 4);
  let s2 = 0, h2 = 0, flat = 0;
  for (let i = 0; i < N * N; i++) flat += H[i]; flat /= N * N; for (let i = 0; i < N * N; i++) H[i] -= flat;          // (drawn together, the crests take up less room than the troughs)
  const at = (x, y) => H[(y & M) * N + (x & M)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = at(x + 1, y) - at(x - 1, y), b = at(x, y + 1) - at(x, y - 1); s2 += a * a + b * b; h2 += H[y * N + x] ** 2; }
  const k = 0.25 / Math.sqrt(s2 / (2 * N * N)), hk = 0.155 / Math.sqrt(h2 / (N * N)), byte = v => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    data[o] = byte(0.5 + 0.5 * k * (at(x + 1, y) - at(x - 1, y)));
    data[o + 1] = byte(0.5 + 0.5 * k * (at(x, y + 1) - at(x, y - 1)));
    data[o + 2] = byte(0.5 + hk * at(x, y));
    data[o + 3] = byte(Math.sqrt(foam[y * N + x]));          // (the root: old thin foam keeps its shades)
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;            // (seen slantwise a wave keeps its edge: the shader hands over the true shape of a pixel's patch)
  tex.needsUpdate = true;
  tex.tall = k * 2 / (hk * N);   // how high the b channel's 0 to 1 stands, in squares, for slopes as steep as r and g say
  return tex;
}
