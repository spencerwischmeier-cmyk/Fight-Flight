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
function* read(h, W, H, wrap, px, out, alpha) {
  const near = new Float32Array(W * H), r = Math.round(1.5 / px), at = (i, j) => { if (wrap) { i = ((i % W) + W) % W; j = ((j % H) + H) % H; } else { i = i < 0 ? 0 : i >= W ? W - 1 : i; j = j < 0 ? 0 : j >= H ? H - 1 : j; } return h[j * W + i]; }, floor = v => (v < -4 ? -4 : v);
  { const t = new Float32Array(W * H), n = 2 * r + 1; for (let j = 0; j < H; j++) { let s = 0; for (let i = -r; i <= r; i++) s += floor(at(i, j)); for (let i = 0; i < W; i++) { t[j * W + i] = s / n; s += floor(at(i + r + 1, j)) - floor(at(i - r, j)); } if (j % 64 === 63) yield; }
    const g = (i, j) => t[(wrap ? ((j % H) + H) % H : j < 0 ? 0 : j >= H ? H - 1 : j) * W + i]; for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += g(i, j); for (let j = 0; j < H; j++) { near[j * W + i] = s / n; s += g(i, j + r + 1) - g(i, j - r); } if (i % 64 === 63) yield; } }
  for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) {
    const o = j * W + i, y = floor(h[o]), dx = (floor(at(i + 1, j)) - floor(at(i - 1, j))) / (2 * px), dz = (floor(at(i, j + 1)) - floor(at(i, j - 1))) / (2 * px), l = Math.sqrt(1 + dx * dx + dz * dz), k = 0.42 + (y - near[o]) * 0.34 + (y - 4) * 0.045;
    out[o * 4] = 127.5 - 127 * dx / l; out[o * 4 + 1] = 127.5 - 127 * dz / l; out[o * 4 + 2] = k < 0.04 ? 10 : k > 1 ? 255 : k * 255; out[o * 4 + 3] = alpha(o);
  } if (j % 48 === 47) yield; }
}
export function* carpet(N = 512) {
  const px = CARPET / N, h = new Float32Array(N * N).fill(-1e9), id = new Uint8Array(N * N), n = 13, cell = CARPET / n, r = dicer(4711), out = new Uint8Array(N * N * 4);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + 0.7 * (r() - 0.5)) * cell, z = (j + 0.5 + 0.7 * (r() - 0.5)) * cell, big = r(), R = 5.2 + 4.6 * big * big, top = 3 + 4.5 * big + 2 * r(), who = Math.floor(r() * 256), many = Math.round(16 + 3.0 * R);
    for (let k = 0; k < many; k++) { const a = r() * 6.2832, q = Math.sqrt(r()), d = q * R; tuft(h, id, N, N, true, px, x + Math.cos(a) * d, z + Math.sin(a) * d, top - q * q * R * 0.52 - 0.8 * r(), 1.1 + 1.25 * r(), who); }
  } yield; }
  yield* read(h, N, N, true, px, out, o => id[o]); return out;
}
export function* heads(N = 256, many = 4) {
  const W = N * many, out = new Uint8Array(W * N * 4), r = dicer(99), px = 14 / N;      // (a crown fourteen metres wide)
  for (let k = 0; k < many; k++) {
    const h = new Float32Array(N * N).fill(-1e9), id = new Uint8Array(N * N), one = new Uint8Array(N * N * 4), lobes = Array.from({ length: 5 + k }, () => [r() * 6.2832, 1.5 + 2.6 * r(), 1.6 + 1.7 * r()]);
    // (some great boughs, each a heap of tufts; small ones hang out all round the rim, so that it ends in leaves and not in a ring)
    for (const [a, d, R] of lobes) for (let q = 0; q < 34; q++) { const b = r() * 6.2832, e = Math.sqrt(r()) * R, x = Math.cos(a) * d + Math.cos(b) * e, z = Math.sin(a) * d * 0.86 + Math.sin(b) * e * 0.9, f = Math.hypot(x, z); if (f < 6.1) tuft(h, id, N, N, false, px, 7 + x, 7 + z, 5.5 - f * f * 0.12 - 0.7 * r(), 0.55 + 0.6 * r(), 1); } yield;
    for (let q = 0; q < 420; q++) { const [a, d, R] = lobes[q % lobes.length], b = r() * 6.2832, e = R * (0.8 + 0.45 * r()), x = Math.cos(a) * d + Math.cos(b) * e, z = Math.sin(a) * d * 0.86 + Math.sin(b) * e * 0.9, f = Math.hypot(x, z); if (f < 6.6) tuft(h, id, N, N, false, px, 7 + x, 7 + z, 4.6 - f * f * 0.11 - r(), 0.16 + 0.24 * r(), 1); } yield;
    yield* read(h, N, N, false, px, one, o => (h[o] > -100 ? 255 : 0));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, p = (j * W + k * N + i) * 4; out[p] = one[o]; out[p + 1] = one[o + 1]; out[p + 2] = one[o + 3] ? one[o + 2] : 110; out[p + 3] = one[o + 3]; } yield;
  }
  return out;
}
