// Where the bars of every piece of music are, so that the game can change it on one (src/music-map.js is written by this).
// It finds a steady beat (the tracks keep one tempo), the first beat of the bar, how loud each bar is, and from that: where the
// piece has got going (`in`), and its last bar before it dies away (`out`). Plain Node.   usage: node tools/musicmap.mjs [write] [track ...]
import { decodeBytes, phone, levels } from './soundchip.mjs';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const DIR = new URL('../audio/music/', import.meta.url), HOP = 110, N = 512, FS = 11025, T = HOP / FS;
const args = process.argv.slice(2), write = args[0] === 'write'; if (write) args.shift();
const db = x => 20 * Math.log10(Math.max(x, 1e-9));
const cosT = Float32Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float32Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * i / N)), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= N; l <<= 1) { const h = l >> 1, s = N / l; for (let i = 0; i < N; i += l) for (let k = 0; k < h; k++) { const c = cosT[k * s], d = -sinT[k * s], a = i + k, b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
}
function onsets(x) {      // how much louder each of 24 bands gets from one hundredth of a second to the next: all of them, and the low ones alone
  const F = Math.floor((x.length - N) / HOP), all = new Float32Array(F), low = new Float32Array(F), re = new Float32Array(N), im = new Float32Array(N); let was = null; const spec = [];
  const edge = Array.from({ length: 25 }, (_, i) => Math.round(1 + 254 * Math.pow(i / 24, 2)));
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < N; i++) { re[i] = x[f * HOP + i] * win[i]; im[i] = 0; } fft(re, im);
    const b = new Float32Array(24); for (let k = 0; k < 24; k++) { let e = 0; const hi = Math.max(edge[k] + 1, edge[k + 1]); for (let i = edge[k]; i < hi; i++) e += re[i] * re[i] + im[i] * im[i]; b[k] = Math.log(1 + 100 * Math.sqrt(e)); }
    if (was) for (let k = 0; k < 24; k++) { const up = Math.max(0, b[k] - was[k]); all[f] += up; if (k < 4) low[f] += up; } was = b; spec.push(b);
  }
  return { all, low, spec, F };
}
const at = (a, t) => { const i = t / T, k = Math.floor(i), f = i - k; return k < 0 || k + 1 >= a.length ? 0 : a[k] * (1 - f) + a[k + 1] * f; };
export function mapOf(file) {
  const b = decodeBytes(readFileSync(new URL(file, DIR))), L = b.getChannelData(0), R = b.getChannelData(1), D = L.length / 44100;
  const x = new Float32Array(Math.floor(L.length / 4)); for (let i = 0; i < x.length; i++) { let s = 0; for (let j = 0; j < 4; j++) s += L[i * 4 + j] + R[i * 4 + j]; x[i] = s / 8; }
  const O = onsets(x), mean = O.all.reduce((a, c) => a + c, 0) / O.F, env = O.all.map((v, i) => { let m = 0, n = 0; for (let j = Math.max(0, i - 40); j < Math.min(O.F, i + 41); j += 4) { m += O.all[j]; n++; } return Math.max(0, v - m / n); });
  // the tempo: which spacing do the onsets repeat at? First roughly, by how like itself the track is that much later...
  let best = [0, 0]; const auto = l => { let s = 0; const k = Math.floor(l), f = l - k; for (let i = 0; i + k + 1 < O.F; i++) s += env[i] * (env[i + k] * (1 - f) + env[i + k + 1] * f); return s / (O.F - l); };
  for (let bpm = 72; bpm <= 176; bpm += 0.25) { const p = 60 / bpm / T, s = (auto(p) + 0.6 * auto(p * 2) + 0.8 * auto(p * 4) + 0.3 * auto(p / 2)) * Math.exp(-0.5 * Math.pow(Math.log2(bpm / 118) / 0.7, 2)); if (s > best[1]) best = [bpm, s]; }
  // ...then exactly: the tempo and the start whose beats, laid over the whole length, fall on the most
  let fine = [0, 0, -1]; const beats = (P, t0) => { let s = 0, n = 0; for (let t = t0; t < D - 1; t += P) { s += at(env, t) + 0.5 * at(env, t + T) + 0.5 * at(env, t - T); n++; } return s / n; };
  for (let bpm = best[0] - 0.6; bpm <= best[0] + 0.6; bpm += 0.01) for (let k = 0; k < 40; k++) { const P = 60 / bpm, s = beats(P, k / 40 * P); if (s > fine[2]) fine = [bpm, k / 40 * P, s]; }
  // (these are all made to a round tempo: the nearest whole or half one, when it is within a hair)
  if (Math.abs(fine[0] - Math.round(fine[0] * 2) / 2) < 0.04) fine[0] = Math.round(fine[0] * 2) / 2;
  const P = 60 / fine[0]; let t0 = fine[1] + 0.02;      // (a hit shows in the measure a fiftieth of a second before it is there)
  // does it hold? The best start of each quarter of the track by itself
  const drift = []; for (let q = 0; q < 4; q++) { let bs = [-1, 0]; for (let k = -20; k < 20; k++) { let s = 0; const o = k / 40 * P; for (let t = t0 + o + Math.ceil(q * D / 4 / P) * P; t < (q + 1) * D / 4 - 1; t += P) s += at(env, t); if (s > bs[0]) bs = [s, o]; } drift.push(Math.round(bs[1] * 1000)); }
  // the first beat of the bar: where the low notes start and the harmony changes
  const chord = t => { const h = Math.round(P * 1.8 / T), i = Math.round(t / T); let s = 0; if (i - h < 0 || i + h >= O.F) return 0; for (let k = 0; k < 24; k++) { let a = 0, c = 0; for (let j = 0; j < h; j += 5) { a += O.spec[i - 1 - j][k]; c += O.spec[i + j][k]; } s += Math.abs(a - c) / h * 5; } return s; };
  const score = [0, 1, 2, 3].map(k => { let a = 0, c = 0, n = 0; for (let t = t0 + k * P; t < D - 1; t += 4 * P) { a += at(O.low, t); c += chord(t); n++; } return [a / n, c / n]; }), ma = score.reduce((a, s) => a + s[0], 0) / 4, mc = score.reduce((a, s) => a + s[1], 0) / 4;
  const rate = score.map(s => s[0] / ma + 2 * s[1] / mc), one = rate.indexOf(Math.max(...rate)), bar = 4 * P; t0 += one * P; while (t0 >= bar) t0 -= bar;
  // how loud each bar is, through a phone
  const lv = levels(phone({ L, R }), 0.4, 0.1), loud = []; for (let t = t0; t + bar <= D; t += bar) { let s = 0, n = 0; for (let i = Math.floor(t * 10); i < (t + bar) * 10 - 3 && i < lv.length; i++) { s += Math.pow(10, lv[i] / 10); n++; } loud.push(10 * Math.log10(s / Math.max(n, 1) + 1e-9)); }
  const mid = loud.slice().sort((a, c) => a - c)[loud.length >> 1]; let i0 = loud.findIndex(l => l > mid - 3); if (i0 < 0) i0 = 0; let i1 = loud.length - 1; while (i1 > 0 && loud[i1] < mid - 5) i1--;
  const r = v => +v.toFixed(3); return { bar: r(bar), one: r(t0), in: r(t0 + i0 * bar), out: r(Math.min(D - 0.4, t0 + (i1 + 1) * bar)), long: r(D), bpm: +fine[0].toFixed(2), sure: +(fine[2] / (mean || 1)).toFixed(2), beat: +(Math.max(...rate) / (rate.reduce((a, c) => a + c, 0) / 4)).toFixed(2), drift, loud: loud.map(l => Math.round(l - mid)) };
}
const out = {};
for (const f of readdirSync(DIR).filter(f => f.endsWith('.mp3') && !f.startsWith('sting') && (!args.length || args.some(a => f.includes(a)))).sort()) {
  const m = mapOf(f), k = f.slice(0, -4); out[k] = [m.bar, m.one, m.in, m.out];
  console.log(`${k.padEnd(20)} ${m.bpm} bpm, bar ${m.bar} s, first ${m.one}, in ${m.in}, out ${m.out} of ${m.long}; sure ${m.sure}, downbeat ${m.beat}, drift ms ${m.drift.join(' ')}\n    ${m.loud.join(' ')}`);
}
if (write && !args.length) { writeFileSync(new URL('../src/music-map.js', import.meta.url), `// Written by tools/musicmap.mjs write: run it again when a track is added. Seconds: how long a bar of each track is, where its first
// begins, the bar from which it has got going, and where its last full bar ends.
export const MAP = {\n${Object.entries(out).map(([k, v]) => `  '${k}': [${v.join(', ')}],`).join('\n')}\n};\n`); console.log('written'); }
