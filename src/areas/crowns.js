// A closed forest seen from the air, worked out once in a tenth of a second and in small steps: two pictures out of the same sum, so that the one goes over into the other.
//   carpet   160 m of roof, tree beside tree, goes on where it began: what the land's shader paints on a ground whose picture is 'crowns' (land-shader.js), to the horizon
//   heads    four single crowns, for the ones that stand out of it near by (scatter.js, kind 'crown')
// Both: red and green the way the leaves face (east and south; right and up), blue how much light gets there (dark between the crowns), alpha the tree's own tone (carpet) or its outline (heads). No page, no three.js.
const dicer = s => () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
export const CARPET = 160;      // metres

// a heap of round tufts of leaves: every point keeps the highest
function tuft(h, id, W, H, wrap, px, x, z, y, r, who) {
  const cx = x / px, cz = z / px, R = r / px, i0 = Math.ceil(cx - R), i1 = Math.floor(cx + R), j0 = Math.ceil(cz - R), j1 = Math.floor(cz + R);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (!wrap && (i < 0 || j < 0 || i >= W || j >= H)) continue; const a = i - cx, b = j - cz, d = R * R - a * a - b * b; if (d <= 0) continue;
    const o = (wrap ? ((j % H) + H) % H : j) * W + (wrap ? ((i % W) + W) % W : i), v = y + Math.sqrt(d) * px * 0.8; if (v > h[o]) { h[o] = v; id[o] = who; }
  }
}
// ...and what is read off it: how it faces, and how deep it lies under what stands round it
function* read(h, W, H, wrap, px, out, alpha, low = -4) {
  const near = new Float32Array(W * H), r = Math.round(1.5 / px), at = (i, j) => { if (wrap) { i = ((i % W) + W) % W; j = ((j % H) + H) % H; } else { i = i < 0 ? 0 : i >= W ? W - 1 : i; j = j < 0 ? 0 : j >= H ? H - 1 : j; } return h[j * W + i]; }, floor = v => (v < low ? low : v);      // (low: how deep it counts to be where nothing stands. Round a single crown not deep, or its rim would shine)
  { const t = new Float32Array(W * H), n = 2 * r + 1; for (let j = 0; j < H; j++) { let s = 0; for (let i = -r; i <= r; i++) s += floor(at(i, j)); for (let i = 0; i < W; i++) { t[j * W + i] = s / n; s += floor(at(i + r + 1, j)) - floor(at(i - r, j)); } if (j % 32 === 31) yield; }
    const g = (i, j) => t[(wrap ? ((j % H) + H) % H : j < 0 ? 0 : j >= H ? H - 1 : j) * W + i]; for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += g(i, j); for (let j = 0; j < H; j++) { near[j * W + i] = s / n; s += g(i, j + r + 1) - g(i, j - r); } if (i % 32 === 31) yield; } }
  for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) {
    const o = j * W + i, y = floor(h[o]), dx = (floor(at(i + 1, j)) - floor(at(i - 1, j))) / (2 * px), dz = (floor(at(i, j + 1)) - floor(at(i, j - 1))) / (2 * px), l = Math.sqrt(1 + dx * dx + dz * dz), k = 0.42 + (y - near[o]) * 0.34 + (y - 4) * 0.075;
    out[o * 4] = 127.5 - 127 * dx / l; out[o * 4 + 1] = 127.5 - 127 * dz / l; out[o * 4 + 2] = k < 0.04 ? 10 : k > 1 ? 255 : k * 255; out[o * 4 + 3] = alpha(o);
  } if (j % 24 === 23) yield; }
}
// (leaves: no tuft is a smooth ball)
function* grain(h, r, k) { for (let o = 0; o < h.length; o++) { h[o] += (r() + r() - 1) * k; if ((o & 32767) === 32767) yield; } }
export function* carpet(N = 512) {
  const px = CARPET / N, h = new Float32Array(N * N).fill(-1e9), id = new Uint8Array(N * N), n = 13, cell = CARPET / n, r = dicer(4711), out = new Uint8Array(N * N * 4); yield;
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + 0.7 * (r() - 0.5)) * cell, z = (j + 0.5 + 0.7 * (r() - 0.5)) * cell, big = r(), R = 7.4 + 3.6 * big * big, top = 3 + 4.0 * big + 2 * r(), who = Math.floor(r() * 256), many = Math.round(R * R * 1.05), lobe = Math.floor(3 + 3 * r()), at = r() * 6;
    // (boughs: the rim goes in and out as many times as it has, and between them it lies lower)
    for (let k = 0; k < many; k++) { const a = r() * 6.2832, q = Math.sqrt(r()), l = Math.cos(a * lobe + at), d = q * R * (0.88 + 0.12 * l); tuft(h, id, N, N, true, px, x + Math.cos(a) * d, z + Math.sin(a) * d, top - q * q * R * 0.42 + 0.9 * q * l - 0.9 * r(), 0.75 + 0.75 * r(), who); } if (i % 4 === 3) yield;
  } yield; }
  yield* grain(h, r, 0.55); yield* read(h, N, N, true, px, out, o => id[o]); return out;
}
export function* heads(N = 256, many = 4) {
  const W = N * many, out = new Uint8Array(W * N * 4), r = dicer(99), px = 14 / N;      // (a crown fourteen metres wide)
  for (let k = 0; k < many; k++) {
    const h = new Float32Array(N * N).fill(-1e9), id = new Uint8Array(N * N), one = new Uint8Array(N * N * 4), lobes = Array.from({ length: 8 + k }, (_, i) => { const a = (i + 0.8 * r()) * 2.4, d = i ? 1.5 + 2.5 * r() : 0; return [Math.cos(a) * d, Math.sin(a) * d * 0.84, 1.7 + 1.1 * r()]; });
    // (some great boughs, each a heap of tufts; small ones hang out all round the rim, so that it ends in leaves and not in a ring)
    for (const [u, v, R] of lobes) { for (let q = 0; q < 90; q++) { const b = r() * 6.2832, e = Math.sqrt(r()), x = u + Math.cos(b) * e * R, z = v + Math.sin(b) * e * R * 0.9, f = Math.hypot(x, z); if (f < 6.2) tuft(h, id, N, N, false, px, 7 + x, 7 + z, 5.5 - f * f * 0.085 - e * e * 1.1 - 0.6 * r(), 0.30 + 0.38 * r(), 1); } yield; }
    for (let q = 0; q < 900; q++) { const [u, v, R] = lobes[q % lobes.length], b = r() * 6.2832, e = R * (0.85 + 0.35 * r()), x = u + Math.cos(b) * e, z = v + Math.sin(b) * e * 0.9, f = Math.hypot(x, z); if (f < 6.6) tuft(h, id, N, N, false, px, 7 + x, 7 + z, 3.6 - f * f * 0.07 - r(), 0.10 + 0.17 * r(), 1); } yield; yield* grain(h, r, 0.22);
    yield* read(h, N, N, false, px, one, o => (h[o] > -100 ? 255 : 0), 2.6);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, p = (j * W + k * N + i) * 4; out[p] = one[o]; out[p + 1] = one[o + 1]; out[p + 2] = one[o + 3] ? one[o + 2] : 110; out[p + 3] = one[o + 3]; } yield;
  }
  return out;
}
