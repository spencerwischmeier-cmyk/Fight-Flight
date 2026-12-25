// Ten engines, measured (round 12): each aircraft flown six seconds at cruise and six in burner on tools/soundchip.mjs, music
// off. Prints for each how loud it is through a phone's loudspeaker, where its sound lies (the middle of what a phone plays, in Hz),
// how much of it is under 500 Hz and over 2 kHz (dB against the whole), and how deep it flutters. Can write a WAV of all ten in a row.
// usage: node tools/enginelab.mjs [chase|cockpit] [out.wav]
import { fly, cut, DESK } from './mixlab.mjs';
import { levels, phone, wav, RATE } from './soundchip.mjs';
import { AIRFRAMES } from '../src/airframes.js';

export function spectrum(x) {      // power by frequency, averaged over windows of 4096
  const N = 4096, P = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N); let n = 0;
  for (let a = 0; a + N <= x.length; a += N, n++) {
    for (let i = 0; i < N; i++) { let j = 0; for (let b = i, k = N >> 1; k; k >>= 1, b >>= 1) if (b & 1) j |= k; re[j] = x[a + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[j] = 0; }
    for (let s = 2; s <= N; s <<= 1) { const w = -2 * Math.PI / s; for (let k = 0; k < s / 2; k++) { const c = Math.cos(w * k), d = Math.sin(w * k); for (let i = k; i < N; i += s) { const j = i + s / 2, p = re[j] * c - im[j] * d, q = re[j] * d + im[j] * c; re[j] = re[i] - p; im[j] = im[i] - q; re[i] += p; im[i] += q; } } }
    for (let i = 0; i < N / 2; i++) P[i] += re[i] * re[i] + im[i] * im[i];
  }
  return { P, hz: RATE / N, n };
}
export function shape(both) {
  const { P, hz } = spectrum(both.L); let all = 0, mid = 0, low = 0, high = 0;
  for (let i = 1; i < P.length; i++) { const f = i * hz; all += P[i]; mid += P[i] * Math.log(f); if (f < 500) low += P[i]; if (f > 2000) high += P[i]; }
  // flutter: how much the loudness moves 15 to 50 times a second
  const w = Math.round(RATE / 200), env = []; for (let i = 0; i + w < both.L.length; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += both.L[j] ** 2; env.push(Math.sqrt(e / w)); }
  const mean = env.reduce((a, b) => a + b, 0) / env.length; let best = 0;
  for (let f = 15; f <= 50; f += 0.2) { let c = 0, s = 0; env.forEach((e, i) => { c += (e - mean) * Math.cos(2 * Math.PI * f * i / 200); s += (e - mean) * Math.sin(2 * Math.PI * f * i / 200); }); best = Math.max(best, 2 * Math.hypot(c, s) / env.length / mean); }
  return { hz: Math.exp(mid / all), low: 10 * Math.log10(low / all), high: 10 * Math.log10(high / all), flutter: best };
}
export async function engine(a, view = 'chase') {
  const B = await fly({ view, secs: 11, script: [[5, 'burner', (s, w) => { w.flight.boost = 1; }]], setup: s => s.setEngine(a) });
  // (the engine's two ways to the desk and the one-shots, added up: no music, no limiter)
  const k = 10 ** (DESK(B.s) / 20), parts = ['engine', 'seat', 'fx'].map(p => B.chip.take(p)), out = { L: new Float32Array(parts[0].L.length), R: new Float32Array(parts[0].L.length) };
  for (const p of parts) for (let i = 0; i < out.L.length; i++) { out.L[i] += p.L[i] * k; out.R[i] += p.R[i] * k; }
  const small = phone(out), at = (x, y) => Math.max(...levels(cut(small, x, y)));
  return { out, kind: B.s.kindName, cruise: at(2, 5), light: at(5, 6.5), burn: at(8, 11), sc: shape(cut(small, 2, 5)), sb: shape(cut(small, 8, 11)) };
}
if (process.argv[1]?.endsWith('enginelab.mjs')) {
  const view = process.argv[2] || 'chase', all = [];
  console.log(`${view}: through a phone's loudspeaker                 cruise: LUFS  middle  under 500  over 2k  flutter | lights | burner: LUFS  middle  under 500  over 2k  flutter`);
  for (const a of AIRFRAMES) {
    const r = await engine(a, view), S = s => `${s.hz.toFixed(0).padStart(7)}${s.low.toFixed(1).padStart(10)}${s.high.toFixed(1).padStart(10)}${s.flutter.toFixed(2).padStart(8)}`; all.push(r.out);
    console.log(`${a.short.padEnd(12)} ${r.kind.padEnd(9)} ${r.cruise.toFixed(1).padStart(44)}${S(r.sc)} | ${r.light.toFixed(1)}  | ${r.burn.toFixed(1).padStart(9)}${S(r.sb)}`);
  }
  if (process.argv[3]) { const n = all.reduce((x, o) => x + o.L.length, 0), L = new Float32Array(n), R = new Float32Array(n); let i = 0; for (const o of all) { L.set(o.L, i); R.set(o.R, i); i += o.L.length; } wav({ L, R }, process.argv[3]); }
}
