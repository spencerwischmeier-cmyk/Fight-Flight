// What the ground is made of when one is close to it: one small texture (256 x 256, four unrelated patterns side by side in its
// four channels), so grass, trees seen from above, rock and scattered bushes cost one look-up between them. It repeats, and its
// smaller copies come out at each pattern's own average, so detail grows out of flat colour as one gets near and never sparkles.
//   r  the tops of a wood: about 260 crowns, how high each point of them stands
//   g  grass and heather: tussocks and bare threads
//   b  rock: beds and cracks, wider than they are high (x along the face, y up it)
//   a  bushes and boulders: some fifty, how high each point stands; 0 between them
import * as THREE from 'three';

const N = 256;
function rand(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Soft noise that repeats: a random slope at each corner of a px by py grid over the picture; about -1 to 1.
function layer(out, rnd, px, py, k) {
  const g = Array.from({ length: px * py }, () => rnd() * 6.2832), s = t => t * t * t * (t * (t * 6 - 15) + 10);
  const cs = Float32Array.from(g, Math.cos), sn = Float32Array.from(g, Math.sin), X0 = new Uint16Array(N), X1 = new Uint16Array(N), FX = new Float32Array(N), SX = new Float32Array(N);
  for (let x = 0; x < N; x++) { const u = x / N * px; X0[x] = Math.floor(u); X1[x] = (X0[x] + 1) % px; FX[x] = u - X0[x]; SX[x] = s(FX[x]); }
  for (let y = 0; y < N; y++) {
    const v = y / N * py, y0 = Math.floor(v), fy = v - y0, a = y0 * px, b = ((y0 + 1) % py) * px, sy = s(fy);
    for (let x = 0; x < N; x++) {
      const x0 = X0[x], x1 = X1[x], fx = FX[x], sx = SX[x];
      const p = cs[a + x0] * fx + sn[a + x0] * fy, q = cs[a + x1] * (fx - 1) + sn[a + x1] * fy;
      const r = cs[b + x0] * fx + sn[b + x0] * (fy - 1), t = cs[b + x1] * (fx - 1) + sn[b + x1] * (fy - 1);
      out[y * N + x] += k * 1.5 * ((p + (q - p) * sx) * (1 - sy) + (r + (t - r) * sx) * sy);
    }
  }
}
function fbm(seed, px, py, octaves, gain) {
  const out = new Float32Array(N * N), rnd = rand(seed);
  for (let o = 0, k = 1; o < octaves; o++, k *= gain) layer(out, rnd, px << o, py << o, k);
  return out;
}
// Round things standing on the ground, each no nearer another than the grid makes them: the highest at each point wins.
function domes(seed, cells, share, small, large) {
  const out = new Float32Array(N * N), rnd = rand(seed), c = N / cells;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const x = (i + 0.5 + (rnd() - 0.5) * 0.8) * c, y = (j + 0.5 + (rnd() - 0.5) * 0.8) * c, r = (small + (large - small) * rnd()) * c, top = 0.55 + 0.45 * rnd(), there = rnd() < share;
    if (!there) continue;
    for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) {
      const q = ((a - x) ** 2 + (b - y) ** 2) / (r * r);
      if (q >= 1) continue;
      const o = (b & (N - 1)) * N + (a & (N - 1));
      out[o] = Math.max(out[o], top * Math.sqrt(1 - q));
    }
  }
  return out;
}

export function groundData() {
  const leaf = fbm(11, 32, 32, 1, 0.7), crown = domes(3, 16, 0.96, 0.44, 0.78), bush = domes(29, 11, 0.42, 0.10, 0.26);
  const tuft = fbm(17, 9, 9, 4, 0.9), thread = fbm(23, 20, 20, 2, 0.7), bed = fbm(31, 3, 9, 4, 0.66), crack = fbm(37, 7, 4, 3, 0.6);
  const d = new Uint8Array(N * N * 4), put = (o, v) => { d[o] = Math.max(0, Math.min(255, Math.round(v * 255))); };
  for (let i = 0; i < N * N; i++) {
    put(i * 4, crown[i] * (0.86 + 0.35 * leaf[i]));
    put(i * 4 + 1, 0.5 + 0.30 * tuft[i] + 0.16 * (0.35 - Math.abs(thread[i]) * 1.6));
    put(i * 4 + 2, 0.52 + 0.34 * bed[i] - 0.17 * Math.max(0, 1 - Math.abs(crack[i]) * 6) * (0.5 + bed[i]));
    put(i * 4 + 3, bush[i] * (0.9 + 0.3 * leaf[i]));
  }
  return d;
}
export function makeGround() {
  const t = new THREE.DataTexture(groundData(), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
