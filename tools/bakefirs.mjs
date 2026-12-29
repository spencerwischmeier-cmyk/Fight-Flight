// The firs of the Highstair, grown twig by twig and looked at from the side, from half above and from above (FIR, round 36):
//   node tools/bakefirs.mjs [heads] [roof] [look]      writes art/peaks-heads.webp (sixteen pictures, four by four) and art/peaks-roof.webp (200 m of forest seen from above that goes on where it began). look: shots/firs-*.png as well, lit
// Python with Pillow packs them. Each picture is four grey ones, two by two (src/picture-slices.js takes them apart): which way a twig faces (right, up; of the roof: east, south), how much sky it sees, and (heads) how much of the point
// it covers or (roof) how high it stands: 0 the ground, 255 twenty-six metres.
// heads: across: a slender spruce, a broad one, a ragged old one, a larch. Row 0 from the side (8 degrees down), row 1 from 38, row 2 from 72; row 3: three young ones together, a dead one, a stone pine, a bent one of the tree line.
// Every picture is 12 m wide and 24 m high, its middle on the tree's own axis eleven metres up.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
process.chdir(path.join(import.meta.dirname, '..')); fs.mkdirSync('shots', { recursive: true });
let seed = 36; const r = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, g = () => (r() + r() + r() - 1.5) * 1.15;
const F = 12;      // x y z, how it faces, which way it points, its length, its light, 1: wood
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
class Tree { constructor() { this.L = []; } add(p, n, d, size, tone, wood = 0) { const a = unit(...n), b = unit(...d); this.L.push(p[0], p[1], p[2], a[0], a[1], a[2], b[0], b[1], b[2], size, tone, wood); } done() { return Float32Array.from(this.L); } }
function stem(t, x, z, high, wide, tone, lean = 0) { for (let y = 0; y < high; y += 0.10) for (let k = 0; k < 5; k++) { const a = r() * 6.283, w = wide * (1 - 0.92 * y / high); t.add([x + Math.cos(a) * w + lean * y * y / high, y, z + Math.sin(a) * w], [Math.cos(a), 0.1, Math.sin(a)], [0, 1, 0], Math.max(0.10, w * 0.8), tone * (0.7 + 0.6 * r()), 1); } }
// one conifer: whorl over whorl of boughs, each hung to both sides with twigs. wide: metres of its lowest boughs; hang: how much they droop; thin: gaps; tuft: metres of a twig
function conifer(t, { x = 0, z = 0, high = 22, wide = 3.5, foot = 1.2, hang = 0.5, thin = 0, step = 0.52, tuft = 0.34, light = 1, form = 0.85, lean = 0, ragged = 0.2, one = 0 }) {
  stem(t, x, z, high * 0.985, high * 0.012 + 0.03, 0.55, lean);
  for (let y = foot; y < high - 0.25; y += step * (0.75 + 0.5 * r()) * (0.6 + 0.4 * (1 - y / high))) {
    const u = y / high, R = wide * Math.pow(1 - u, form) * (0.90 + 0.10 * Math.sin(y * 2.1)) + 0.12, many = Math.max(3, Math.round(4 + 4.5 * (1 - u))), at0 = r() * 6.283, bald = r() < thin * 0.5;
    for (let k = 0; k < many; k++) {
      if (r() < thin || (bald && r() < 0.6)) continue; let a = at0 + (k + 0.6 * r()) * 6.283 / many; if (one && Math.cos(a) * one < -0.2 && r() < 0.75) continue; const l = R * (1 - ragged + 1.5 * ragged * r()), c = Math.cos(a), s = Math.sin(a), rise = 0.55 * u - hang * (1 - u) * 0.9 + 0.12 * g(), tone = light * (0.82 + 0.36 * r());
      const n = Math.max(3, Math.ceil(l / 0.17)); for (let i = 1; i <= n; i++) {
        const q = i / n, d = l * q, by = y + d * rise - hang * 0.10 * d * d * (1 - 0.55 * q) + 0.10 * d * q * q, bx = x + c * d + lean * y * y / high, bz = z + s * d, w = (0.20 + 0.42 * Math.sin(Math.PI * Math.min(1, 0.18 + q * 0.80))) * Math.min(1, l / 2.0) * 1.25;
        for (let m = 0; m < 3; m++) { const e = (m - 1) * w * (0.55 + 0.7 * r()), droop = Math.abs(e) * (0.25 + 0.55 * hang) + 0.10 * r(); t.add([bx - s * e + 0.05 * g(), by - droop, bz + c * e + 0.05 * g()], [c * 0.55 - s * e * 0.9 + 0.35 * g(), 0.85 + 0.25 * g(), s * 0.55 + c * e * 0.9 + 0.35 * g()], [c * 0.7 - s * Math.sign(e || g()) * 0.8, -0.45 - 0.5 * hang, s * 0.7 + c * Math.sign(e || g()) * 0.8], tuft * (0.7 + 0.6 * r()) * (0.65 + 0.35 * (1 - u)), tone * (0.62 + 0.42 * q) * (0.85 + 0.3 * r())); }
      }
    }
  }
  for (let k = 0; k < 14; k++) t.add([x + lean * high + 0.05 * g(), high - 0.6 * r(), z + 0.05 * g()], [g(), 0.6, g()], [0.3 * g(), 1, 0.3 * g()], 0.20, light);
}
const KINDS = [
  t => conifer(t, { high: 22.5, wide: 2.7, hang: 0.62, ragged: 0.22, form: 0.80 }),
  t => conifer(t, { high: 21.0, wide: 4.1, hang: 0.50, ragged: 0.24, form: 0.90, foot: 0.8 }),
  t => conifer(t, { high: 22.8, wide: 3.5, hang: 0.55, thin: 0.24, ragged: 0.46, form: 0.72, foot: 3.2, step: 0.60 }),
  t => conifer(t, { high: 21.5, wide: 3.7, hang: 0.22, thin: 0.16, ragged: 0.34, form: 0.82, foot: 2.4, step: 0.58, tuft: 0.25, light: 1.1 }),
  t => { conifer(t, { x: -2.6, z: 0.4, high: 12.5, wide: 2.2, step: 0.45 }); conifer(t, { x: 1.4, z: -0.5, high: 16.5, wide: 2.6, step: 0.48 }); conifer(t, { x: 3.7, z: 1.0, high: 8.6, wide: 1.7, step: 0.40 }); conifer(t, { x: -0.4, z: 1.9, high: 6.2, wide: 1.5, step: 0.38 }); },
  t => { stem(t, 0, 0, 17, 0.30, 1.25, 0.03); for (let k = 0; k < 34; k++) { const y = 3 + 12.5 * r(), a = r() * 6.283, l = (0.5 + 2.2 * r()) * (1 - 0.5 * y / 17); for (let q = 0; q < 1; q += 0.05) t.add([Math.cos(a) * l * q, y - 0.35 * l * q * q + 0.12 * l * q, Math.sin(a) * l * q], [g(), 0.6, g() + 0.3], [Math.cos(a), -0.2, Math.sin(a)], 0.09, 1.1, 1); } conifer(t, { high: 6, wide: 1.4, x: 2.4, step: 0.4 }); },
  t => { stem(t, 0, 0, 15.5, 0.36, 0.8, 0.02); for (let k = 0; k < 46; k++) { const u = k / 46, y = 4 + 12.2 * u, a = k * 2.4 + r(), d = 3.1 * Math.sqrt(Math.max(0.05, 1 - u * 0.92)) * (0.35 + 0.65 * r()), R = 0.75 + 0.75 * r(); for (let q = 0; q < 150 * R; q++) { const v = unit(g(), g() + 0.3, g()), e = 0.75 + 0.3 * r(); t.add([Math.cos(a) * d + v[0] * R * e, y + v[1] * R * 0.7 * e, Math.sin(a) * d + v[2] * R * e], [v[0], v[1] + 0.45, v[2]], [v[0] + 0.4 * g(), v[1] + 0.8, v[2] + 0.4 * g()], 0.27, 0.8 + 0.4 * r()); } } },
  t => conifer(t, { high: 13.5, wide: 2.6, hang: 0.35, thin: 0.22, ragged: 0.45, form: 0.7, foot: 0.4, step: 0.42, lean: 0.10, one: 1 }),
];
// how much sky a twig sees: through a grid of how many twigs there are
const RAYS = (() => { const n = 20, out = []; let sum = 0; for (let k = 0; k < n; k++) { const y = 0.10 + 0.90 * (k + 0.5) / n, a = k * 2.39996, q = Math.sqrt(1 - y * y), w = 0.35 + 0.65 * y; sum += w; out.push([Math.cos(a) * q, y, Math.sin(a) * q, w]); } return out.map(v => [v[0], v[1], v[2], v[3] / sum]); })();
function fill(L, G) { for (let o = 0; o < L.length; o += F) { let x = Math.floor((L[o] - G.x) / G.cell), y = Math.floor((L[o + 1] - G.y) / G.cell), z = Math.floor((L[o + 2] - G.z) / G.cell); if (G.wrap) { x = ((x % G.a) + G.a) % G.a; z = ((z % G.c) + G.c) % G.c; } if (x >= 0 && y >= 0 && z >= 0 && x < G.a && y < G.b && z < G.c) G.v[(y * G.c + z) * G.a + x] += L[o + 9] * L[o + 9] * 1.3; } }
function skyOf(L, G, steps, thick) {
  const out = new Float32Array(L.length / F), k0 = thick / (G.cell * G.cell);
  for (let i = 0, o = 0; o < L.length; o += F, i++) { let s = 0; for (const d of RAYS) { let t = 0; for (let q = 1; q <= steps; q++) { const w = G.cell * (0.6 + q * 0.9); let x = Math.floor((L[o] + d[0] * w - G.x) / G.cell), y = Math.floor((L[o + 1] + d[1] * w - G.y) / G.cell), z = Math.floor((L[o + 2] + d[2] * w - G.z) / G.cell); if (G.wrap) { x = ((x % G.a) + G.a) % G.a; z = ((z % G.c) + G.c) % G.c; } if (x < 0 || y < 0 || z < 0 || x >= G.a || y >= G.b || z >= G.c) break; t += G.v[(y * G.c + z) * G.a + x]; } s += d[3] * Math.exp(-t * k0); } out[i] = s; }
  return out;
}
const grid = (x, y, z, a, b, c, cell, wrap = false) => ({ x, y, z, a, b, c, cell, wrap, v: new Float32Array(a * b * c) });
// twig by twig on to the picture, the nearest in front
function lay(L, S, own, u, v, w, W, H, px, py, ox, oy, Z, out, wrap) {
  for (let i = 0, o = 0; o < L.length; o += F, i++) {
    const X = L[o], Y = L[o + 1], Q = L[o + 2], x = (X * u[0] + Y * u[1] + Q * u[2] - ox) / px, y = (X * v[0] + Y * v[1] + Q * v[2] - oy) / py, z = X * w[0] + Y * w[1] + Q * w[2];
    let nu = L[o + 3] * u[0] + L[o + 4] * u[1] + L[o + 5] * u[2], nv = L[o + 3] * v[0] + L[o + 4] * v[1] + L[o + 5] * v[2], nw = L[o + 3] * w[0] + L[o + 4] * w[1] + L[o + 5] * w[2]; if (nw < 0) { nu = -nu; nv = -nv; nw = -nw; }
    let du = L[o + 6] * u[0] + L[o + 7] * u[1] + L[o + 8] * u[2], dv = L[o + 6] * v[0] + L[o + 7] * v[1] + L[o + 8] * v[2]; const l = Math.hypot(du, dv); if (l < 1e-3) { du = 1; dv = 0; } else { du /= l; dv /= l; }
    const R = L[o + 9], a = Math.max(R * Math.max(l, 0.45), 0.8 * px), b = Math.max(R * (L[o + 11] ? 0.6 : 0.36 * (0.4 + 0.6 * nw)), 0.7 * px), mx = Math.ceil(a / px + 1), my = Math.ceil(a / py + 1);
    for (let j = Math.floor(y) - my; j <= Math.floor(y) + my; j++) for (let k = Math.floor(x) - mx; k <= Math.floor(x) + mx; k++) {
      const p = (k + 0.5 - x) * px, q = (j + 0.5 - y) * py, s = (p * du + q * dv) / a, t = (q * du - p * dv) / b; if (s < -1 || s > 1) continue; const e = 1 - s * s; if (t < -e || t > e) continue;
      let jj = j, kk = k; if (wrap) { jj = ((j % H) + H) % H; kk = ((k % W) + W) % W; } else if (j < 0 || k < 0 || j >= H || k >= W) continue;
      const at = jj * W + kk, zz = z + 0.02 * t; if (zz > Z[at]) { Z[at] = zz; out[at * 4] = nu; out[at * 4 + 1] = nv; out[at * 4 + 2] = S[i] * L[o + 10] * (0.92 + 0.12 * t); out[at * 4 + 3] = own; }
    }
  }
}
const eye = deg => { const a = deg * Math.PI / 180; return [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]]; };
const N = 256, SS = 3, clamp = x => (x < 0 ? 0 : x > 1 ? 1 : x);
function head(L, deg) {
  const G = grid(-7, -1, -7, 28, 52, 28, 0.5); fill(L, G); const S = skyOf(L, G, 11, 0.55).map(s => Math.pow(clamp(s), 1.25) * 1.45), [u, v, w] = eye(deg), n = N * SS, Z = new Float32Array(n * n).fill(-1e9), out = new Float32Array(n * n * 4), mid = 11 * v[1];
  lay(L, S, 1, u, v, w, n, n, 12 / n, 24 / n, -6, mid - 12, Z, out, false); const f = new Float32Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let c = 0, a = 0, b = 0, d = 0; for (let q = 0; q < SS; q++) for (let k = 0; k < SS; k++) { const o = ((j * SS + q) * n + i * SS + k) * 4; if (out[o + 3]) { c++; a += out[o]; b += out[o + 1]; d += out[o + 2]; } } const o = (j * N + i) * 4; if (c) { f[o] = a / c * 0.5 + 0.5; f[o + 1] = b / c * 0.5 + 0.5; f[o + 2] = clamp(d / c); } f[o + 3] = i < 2 || j < 2 || i > N - 3 || j > N - 3 ? 0 : Math.pow(c / SS / SS, 0.8); }
  // (round the outline the nearest twigs' own numbers, so that no smaller picture of it has a rim)
  let done = new Uint8Array(N * N); for (let o = 0; o < N * N; o++) done[o] = f[o * 4 + 3] > 0.15 ? 1 : 0;
  for (let turn = 0; turn < 90; turn++) { const next = done.slice(); let any = false; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; if (done[o]) continue; let c = 0, s = [0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N || !done[y * N + x]) continue; c++; for (let q = 0; q < 3; q++) s[q] += f[(y * N + x) * 4 + q]; } if (c) { for (let q = 0; q < 3; q++) f[o * 4 + q] = s[q] / c; next[o] = 1; any = true; } } done = next; if (!any) break; }
  for (let o = 0; o < N * N; o++) if (!done[o]) { f[o * 4] = f[o * 4 + 1] = 0.5; f[o * 4 + 2] = 0.3; } return f;
}
function heads() {
  const T = KINDS.map(k => { const t = new Tree(); k(t); return t.done(); }), W = N * 4, out = new Float32Array(W * W * 4), put = (f, col, row) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) out[((row * N + j) * W + col * N + i) * 4 + q] = f[(j * N + i) * 4 + q]; };
  console.log('twigs', T.map(t => t.length / F).join(' ')); for (let c = 0; c < 4; c++) { put(head(T[c], 8), c, 0); put(head(T[c], 38), c, 1); put(head(T[c], 72), c, 2); put(head(T[c + 4], 8), c, 3); } return { f: out, n: W };
}
const TALL = 26;
function roof(n = 768, wide = 200) {
  const T = KINDS.slice(0, 4).map(k => { const t = new Tree(); k(t); return t.done(); }), cell = 5.1, m = Math.round(wide / cell), step = wide / m, parts = [], ss = 2;
  // (stands: here close and even, there with gaps and old ones; every tree of a height of its own)
  const wave = (x, z) => Math.sin(x / wide * 6.283 * 2 + 1.3 + 1.4 * Math.sin(z / wide * 6.283)) * Math.cos(z / wide * 6.283 * 2 + 0.4 + 1.1 * Math.sin(x / wide * 6.283));
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = (i + 0.5 + 0.86 * (r() - 0.5)) * step, z = (j + 0.5 + 0.86 * (r() - 0.5)) * step, w = wave(x, z); if (r() < 0.05 + 0.10 * clamp(-w)) continue; const q = r(), k = q < 0.40 ? 0 : q < 0.74 ? 1 : q < 0.93 ? 2 : 3, s = Math.min(1.12, (0.62 + 0.42 * Math.sqrt(r()) + 0.10 * w) * (r() < 0.12 ? 0.55 : 1)), L = T[k], keep = 2100 * s * s / (L.length / F), c = Math.cos(q * 97), e = Math.sin(q * 97), out = [], fat = 1.22 + 0.25 * r();
    for (let o = 0; o < L.length; o += F) { if (r() > keep) continue; for (let f = 0; f < F; f++) out.push(L[o + f]); const a = out.length - F; for (const f of [0, 3, 6]) { const u = out[a + f] * c - out[a + f + 2] * e; out[a + f + 2] = out[a + f] * e + out[a + f + 2] * c; out[a + f] = u; } out[a] = out[a] * s * fat + x; out[a + 1] *= s; out[a + 2] = out[a + 2] * s * fat + z; out[a + 9] = out[a + 9] * 0.9 + 0.16; out[a + 10] *= 1; out[a + 11] = 0; }
    parts.push([Float32Array.from(out), 0.80 + 0.40 * r()]);
  }
  const G = grid(0, 0, 0, wide, 28, wide, 1, true); for (const [L] of parts) fill(L, G); const M = n * ss, Z = new Float32Array(M * M).fill(-1), out = new Float32Array(M * M * 4); console.log('trees', parts.length);
  for (const [L, tone] of parts) lay(L, skyOf(L, G, 9, 0.75).map(s => Math.pow(clamp(s), 1.2) * 1.5 * tone), 1, [1, 0, 0], [0, 0, 1], [0, 1, 0], M, M, wide / M, wide / M, 0, 0, Z, out, true);
  const f = new Float32Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; let h = 0; for (let q = 0; q < ss; q++) for (let k = 0; k < ss; k++) { const a = (j * ss + q) * M + i * ss + k; f[o] += (out[a * 4] * 0.5 + 0.5) / 4; f[o + 1] += (out[a * 4 + 1] * 0.5 + 0.5) / 4; f[o + 2] += clamp(out[a * 4 + 3] ? out[a * 4 + 2] : 0.10) / 4; h += Math.max(0, Z[a]) / 4; } f[o + 3] = clamp(h / TALL); }
  return { f, n };
}
const PY = `import sys, numpy as np
from PIL import Image
raw, n, file, q = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4]); b = np.fromfile(raw, np.uint8).reshape(n, n, 4)
if file.endswith('.png'): Image.fromarray(b[::-1, :, :3]).save(file)
else: Image.fromarray(np.vstack([np.hstack([b[..., 0], b[..., 1]]), np.hstack([b[..., 2], b[..., 3]])])).convert('L').save(file, quality=q, method=6)
import os; print(file, os.path.getsize(file) >> 10, 'KB')`;
function pack({ f, n }, file, q) { const b = new Uint8Array(n * n * 4); for (let o = 0; o < b.length; o++) b[o] = Math.min(255, Math.max(0, f[o] * 255 + 0.5)); const raw = `/tmp/firs-${process.pid}.raw`; fs.writeFileSync(raw, b); const p = spawnSync('python3', ['-c', PY, raw, String(n), file, String(q)], { encoding: 'utf8' }); console.log(p.stdout.trim(), p.stderr.trim()); fs.unlinkSync(raw); }
function show({ f, n }, file, cut) { const g = new Float32Array(n * n * 4), sun = [0.55, 0.62, 0.56]; for (let o = 0; o < n * n * 4; o += 4) { const a = f[o] * 2 - 1, b = f[o + 1] * 2 - 1, z = Math.sqrt(Math.max(0, 1 - a * a - b * b)), d = Math.max(0, a * sun[0] + (cut ? b : z) * sun[1] + (cut ? z : b) * sun[2]), k = f[o + 2], l = d * Math.min(1, k * 1.6) + 0.35 * k; for (let q = 0; q < 3; q++) g[o + q] = cut && f[o + 3] < 0.42 ? [0.35, 0.45, 0.55][q] : Math.pow(clamp([0.045, 0.075, 0.028][q] * 7 * l), 1 / 2.2); } pack({ f: g, n }, file, 0); }
const what = process.argv.slice(2), look = what.includes('look'), all = !what.includes('heads') && !what.includes('roof');
if (all || what.includes('heads')) { const h = heads(); pack(h, 'art/peaks-heads.webp', 38); if (look) show(h, 'shots/firs-heads.png', true); }
if (all || what.includes('roof')) { const h = roof(); pack(h, 'art/peaks-roof.webp', 36); if (look) show(h, 'shots/firs-roof.png', false); }
