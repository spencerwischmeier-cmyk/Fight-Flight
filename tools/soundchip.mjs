// A sound chip in plain Node: enough of the Web Audio API, worked out sample by sample, to HEAR src/audio.js without
// a browser. The real Sound class runs on it, with the real clips (decoded by ffmpeg, kept in shots/pcm), on a clock
// that is stepped by hand; what comes out is measured or written to a WAV. The limiter is the browsers' own method
// (WebKit's and Chrome's are the same), so the make-up gain it adds is in here too. Used by tools/mixlab.mjs and
// tools/mixtest.node.mjs. Parameters are read once every 128 samples, as fast as anything in the game moves them.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PCM = path.join(ROOT, 'shots', 'pcm');
export const RATE = 44100, BLOCK = 128;
const dB = x => 20 * Math.log10(Math.max(1e-9, x));

// ---- clips
const held = new Map();      // (what has been read once: every short clip, and the last three pieces of music)
export function decodeBytes(bytes) {
  mkdirSync(PCM, { recursive: true });
  const b = Buffer.from(bytes), key = createHash('sha1').update(b).digest('hex'), f = path.join(PCM, key + '.f32');
  if (held.has(key)) return held.get(key);
  if (!existsSync(f)) {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-ac', '2', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], { input: b, maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr);
    writeFileSync(f, r.stdout);
  }
  const raw = readFileSync(f), all = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2), n = all.length >> 1;
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = all[2 * i]; R[i] = all[2 * i + 1]; }
  const buf = { duration: n / RATE, length: n, sampleRate: RATE, numberOfChannels: 2, getChannelData: c => (c ? R : L) };
  held.set(key, buf); const big = [...held].filter(([, x]) => x.duration > 25); if (big.length > 3) held.delete(big[0][0]);
  return buf;
}
export const clip = file => decodeBytes(readFileSync(path.join(ROOT, 'audio', file)));

// ---- parameters
class Param {
  constructor(ctx, v) { this.ctx = ctx; this.v = v; this.at = 0; this.go = null; this.ev = []; this.mods = []; }
  get value() { return this.read(this.ctx.currentTime); }
  set value(x) { this.go = null; this.v = x; this.at = this.ctx.currentTime; }
  _add(e) { if (!Number.isFinite(e.t) || (e.v != null && !Number.isFinite(e.v))) throw new TypeError('not a finite number'); let i = this.ev.length; while (i && this.ev[i - 1].t > e.t) i--; this.ev.splice(i, 0, e); return this; }
  setValueAtTime(v, t) { return this._add({ k: 'set', v, t }); }
  linearRampToValueAtTime(v, t) { return this._add({ k: 'lin', v, t }); }
  exponentialRampToValueAtTime(v, t) { return this._add({ k: 'exp', v, t }); }
  setTargetAtTime(v, t, tau) { return this._add({ k: 'to', v, t, tau }); }
  setValueCurveAtTime(c, t, d) { return this._add({ k: 'curve', c, t, d }); }
  cancelScheduledValues(t) { this.ev = this.ev.filter(e => e.t < t); if (this.go && this.go.t >= t) { this.v = this._go(this.ctx.currentTime); this.go = null; } return this; }
  _go(t) {
    const g = this.go;
    if (!g) return this.v;
    if (g.k === 'to') return g.v + (g.from - g.v) * Math.exp(-(t - g.t) / Math.max(1e-6, g.tau));
    const x = Math.min(1, (t - g.t) / g.d) * (g.c.length - 1), i = Math.min(g.c.length - 2, Math.floor(x));
    return g.c[i] + (g.c[i + 1] - g.c[i]) * (x - i);
  }
  read(t) {
    while (this.ev.length && this.ev[0].t <= t) {
      const e = this.ev.shift(), was = this._go(e.t);
      if (e.k === 'to' || e.k === 'curve') { this.go = { ...e, from: was }; this.v = was; } else { this.go = null; this.v = e.v; }
      this.at = e.t;
    }
    const n = this.ev[0], base = this._go(t);
    if (!n || (n.k !== 'lin' && n.k !== 'exp')) return base;
    const x = (t - this.at) / Math.max(1e-9, n.t - this.at);
    return n.k === 'lin' ? this.v + (n.v - this.v) * x : this.v * Math.pow(n.v / this.v, x);
  }
  now(t) { let v = this.read(t); for (const m of this.mods) v += m.pull(this.ctx.frame)[0][0]; return v; }
}

// ---- nodes: pull(frame) gives the block's two channels, worked out once
const SILENT = [new Float32Array(BLOCK), new Float32Array(BLOCK)];
class Node_ {
  constructor(ctx) { this.ctx = ctx; this.in = []; this.frame = -1; this.out = [new Float32Array(BLOCK), new Float32Array(BLOCK)]; this.sum = [new Float32Array(BLOCK), new Float32Array(BLOCK)]; ctx.made++; if (ctx.desk) this.keep = true; }
  connect(to) { (to instanceof Param ? to.mods : to.in).push(this); this.to = (this.to ?? []).concat(to); return to; }
  disconnect(only) { for (const to of this.to ?? []) { if (only && to !== only) continue; const l = to instanceof Param ? to.mods : to.in, i = l.indexOf(this); if (i >= 0) l.splice(i, 1); } this.to = only ? this.to.filter(to => to !== only) : []; }
  gather(frame) {
    const [L, R] = this.sum; let any = false;
    for (const n of this.in) { const o = n.pull(frame); if (o === SILENT) continue; if (!any) { any = true; L.set(o[0]); R.set(o[1]); continue; } const a = o[0], b = o[1]; for (let i = 0; i < BLOCK; i++) { L[i] += a[i]; R[i] += b[i]; } }
    return any ? this.sum : SILENT;
  }
  pull(frame) { if (this.frame !== frame) { this.frame = frame; this.res = this.run(frame, frame * BLOCK / RATE); } return this.res; }
}
class Gain extends Node_ {
  constructor(c) { super(c); this.gain = new Param(c, 1); this.was = null; }
  run(f, t) {
    const s = this.gather(f), g = this.gain.now(t), a = this.was ?? g, d = (g - a) / BLOCK; this.was = g;
    if (s === SILENT || (Math.abs(g) < 1e-6 && Math.abs(a) < 1e-6)) return SILENT;
    for (let i = 0; i < BLOCK; i++) { const k = a + d * i; this.out[0][i] = s[0][i] * k; this.out[1][i] = s[1][i] * k; }
    return this.out;
  }
}
export function biquad(type, f0, Q, gain) {
  const w = 2 * Math.PI * Math.min(f0, RATE / 2 - 1) / RATE, c = Math.cos(w), s = Math.sin(w), A = Math.pow(10, gain / 40);
  const al = type === 'lowpass' || type === 'highpass' ? s / (2 * Math.pow(10, Q / 20)) : s / (2 * Q);      // (the first two take their Q in decibels)
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lowpass') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'highpass') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
  else if (type === 'bandpass') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'peaking') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  else {                                        // the two shelves, slope 1
    const S = s * Math.SQRT2 * Math.sqrt(A), hi = type === 'highshelf' ? -1 : 1;
    b0 = A * (A + 1 - hi * (A - 1) * c + S); b1 = hi * 2 * A * (A - 1 - hi * (A + 1) * c); b2 = A * (A + 1 - hi * (A - 1) * c - S);
    a0 = A + 1 + hi * (A - 1) * c + S; a1 = -hi * 2 * (A - 1 + hi * (A + 1) * c); a2 = A + 1 + hi * (A - 1) * c - S;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
export function runBiquad(k, x, y, z) { let [a, b] = z; for (let i = 0; i < x.length; i++) { const v = x[i], o = k[0] * v + a; a = k[1] * v - k[3] * o + b; b = k[2] * v - k[4] * o; y[i] = o; } z[0] = Math.abs(a) < 1e-15 ? 0 : a; z[1] = Math.abs(b) < 1e-15 ? 0 : b; }      // (numbers that small are a hundred times slower to work with)
class Biquad extends Node_ {
  constructor(c) { super(c); this.type = 'lowpass'; this.frequency = new Param(c, 350); this.Q = new Param(c, 1); this.gain = new Param(c, 0); this.z = [[0, 0], [0, 0]]; this.key = ''; }
  run(f, t) {
    const s = this.gather(f), F = this.frequency.now(t), Q = this.Q.now(t), G = this.gain.now(t), key = this.type + F + ',' + Q + ',' + G;
    if (key !== this.key) { this.key = key; this.k = biquad(this.type, F, Q, G); }
    if (s === SILENT) { if (!this.ringing) return SILENT; if (--this.ringing === 0) { this.z[0].fill(0); this.z[1].fill(0); } } else this.ringing = 60;
    for (const c of [0, 1]) runBiquad(this.k, s[c], this.out[c], this.z[c]);
    return this.out;
  }
}
class Shaper extends Node_ {
  run(f) {
    const s = this.gather(f), k = this.curve, n = k?.length;
    if (s === SILENT && (!k || Math.abs(k[(n - 1) >> 1]) < 0.01)) return SILENT;
    for (const c of [0, 1]) for (let i = 0; i < BLOCK; i++) { if (!k) { this.out[c][i] = s[c][i]; continue; } const x = Math.min(1, Math.max(-1, s[c][i])) * 0.5 + 0.5, p = x * (n - 1), j = Math.min(n - 2, Math.floor(p)); this.out[c][i] = k[j] + (k[j + 1] - k[j]) * (p - j); }
    return this.out;
  }
}
class Panner extends Node_ {
  constructor(c) { super(c); this.pan = new Param(c, 0); }
  run(f, t) {      // (what comes in counts as mono, which is what the game's one-shots are)
    const s = this.gather(f); if (s === SILENT) return SILENT;
    const x = (Math.min(1, Math.max(-1, this.pan.now(t))) + 1) * Math.PI / 4, l = Math.cos(x), r = Math.sin(x);
    for (let i = 0; i < BLOCK; i++) { const m = (s[0][i] + s[1][i]) / 2; this.out[0][i] = m * l; this.out[1][i] = m * r; }
    return this.out;
  }
}
class Delay extends Node_ {      // (a whole number of samples: near enough)
  constructor(c, longest = 1) { super(c); this.delayTime = new Param(c, 0); let n = 8192; while (n < longest * RATE + BLOCK) n *= 2; this.buf = [new Float32Array(n), new Float32Array(n)]; this.w = 0; }
  run(f, t) {
    const s = this.gather(f); if (s === SILENT) { if (!this.tail) return SILENT; this.tail--; } else this.tail = this.buf[0].length / BLOCK;
    const n = Math.round(this.delayTime.now(t) * RATE), M = this.buf[0].length - 1;
    for (let i = 0; i < BLOCK; i++, this.w = (this.w + 1) & M) for (const c of [0, 1]) { this.buf[c][this.w] = s[c][i]; this.out[c][i] = this.buf[c][(this.w - n + M + 1) & M]; }
    return this.out;
  }
}
class Source extends Node_ {
  constructor(c) { super(c); this.playbackRate = new Param(c, 1); this.loop = false; this.buffer = null; this.startAt = Infinity; this.stopAt = Infinity; }
  start(t = 0, from = 0) { if (!Number.isFinite(t)) throw new TypeError('start'); this.startAt = Math.max(t, this.ctx.currentTime); this.pos = from * RATE; this.ctx.live.add(this); this.ctx.started++; }
  stop(t = 0) { this.stopAt = t; }
  over(t) { if (t < this.stopAt && !(this.done)) return false; this.ctx.live.delete(this); this.ended = true; this.onended?.(); this.ctx.gone(this); return true; }
  run(f, t) {
    if (t + BLOCK / RATE <= this.startAt || this.ended || !this.buffer) return SILENT;
    if (t >= this.stopAt || this.done) return SILENT;
    const L = this.buffer.getChannelData(0), R = this.buffer.numberOfChannels > 1 ? this.buffer.getChannelData(1) : L, r = this.playbackRate.now(t) * (this.buffer.sampleRate ?? RATE) / RATE, n = L.length;
    const skip = Math.max(0, Math.round((this.startAt - t) * RATE));
    for (let i = 0; i < BLOCK; i++) {
      if (i < skip) { this.out[0][i] = this.out[1][i] = 0; continue; }
      if (this.pos >= n - 1) { if (this.loop) this.pos -= n - 1; else { this.done = true; this.out[0].fill(0, i); this.out[1].fill(0, i); break; } }
      const j = Math.floor(this.pos), x = this.pos - j; this.out[0][i] = L[j] + (L[j + 1] - L[j]) * x; this.out[1][i] = R[j] + (R[j + 1] - R[j]) * x; this.pos += r;
    }
    return this.out;
  }
}
class Osc extends Node_ {
  constructor(c) { super(c); this.type = 'sine'; this.frequency = new Param(c, 440); this.ph = 0; this.startAt = Infinity; this.stopAt = Infinity; }
  start(t = 0) { this.startAt = t; this.ctx.live.add(this); this.ctx.started++; }
  stop(t = 0) { this.stopAt = t; }
  over(t) { if (t < this.stopAt) return false; this.ctx.live.delete(this); this.onended?.(); this.ctx.gone(this); return true; }
  run(f, t) {
    if (t + BLOCK / RATE <= this.startAt || t >= this.stopAt) return SILENT;
    const d = this.frequency.now(t) / RATE, blep = p => (p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0);
    for (let i = 0; i < BLOCK; i++) {
      const p = this.ph; let v;
      if (this.type === 'sine') v = Math.sin(2 * Math.PI * p); else if (this.type === 'sawtooth') v = 2 * p - 1 - blep(p);
      else if (this.type === 'square') v = (p < 0.5 ? 1 : -1) + blep(p) - blep((p + 0.5) % 1); else v = 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5);
      this.out[0][i] = this.out[1][i] = v; this.ph = (p + d) % 1;
    }
    return this.out;
  }
}
// the browsers' compressor: a soft knee, an envelope that lets go faster the harder it holds, 6 ms of look-ahead, and
// a make-up gain of its own that nobody asked for (3 dB on the game's limiter, 11 on the radio's)
class Comp extends Node_ {
  constructor(c) { super(c); for (const [k, v] of Object.entries({ threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 })) this[k] = new Param(c, v); this.avg = 0; this.g = 1; this.most = -1; this.buf = [new Float32Array(1024), new Float32Array(1024)]; this.w = 0; this.least = 1; this.reduction = 0; }
  curve() {
    const T = this.threshold.value, K = this.knee.value, r = this.ratio.value, lin = Math.pow(10, T / 20), sat = (x, k) => (x < lin ? x : lin + (1 - Math.exp(-k * (x - lin))) / k);
    const slope = (x, k) => { if (x < lin) return 1; const x2 = x * 1.001; return (dB(sat(x2, k)) - dB(sat(x, k))) / (dB(x2) - dB(x)); };
    let lo = 0.1, hi = 10000, k = 5; const xk = Math.pow(10, (T + K) / 20);
    for (let i = 0; i < 15; i++) { if (slope(xk, k) < 1 / r) hi = k; else lo = k; k = Math.sqrt(lo * hi); }
    const kd = T + K, yk = dB(sat(xk, k));
    this.sat = x => (x < xk ? sat(x, k) : Math.pow(10, (yk + (dB(x) - kd) / r) / 20));
    this.make = Math.pow(1 / this.sat(1), 0.6);
    const R = this.release.value * RATE, y1 = R * 0.09, y2 = R * 0.16, y3 = R * 0.42, y4 = R * 0.98;
    this.rel = [0.9999999999999998 * y1 + 1.8432219684323923e-16 * y2 - 1.9373394351676423e-16 * y3 + 8.824516011816245e-18 * y4, -1.5788320352845888 * y1 + 2.3305837032074286 * y2 - 0.9141194204840429 * y3 + 0.1623677525612032 * y4, 0.5334142869106424 * y1 - 1.272736789213631 * y2 + 0.9258856042207512 * y3 - 0.18656310191776226 * y4, 0.08783463138207234 * y1 - 0.1694162967925622 * y2 + 0.08588057951595272 * y3 - 0.00429891410546283 * y4, -0.042416883008123074 * y1 + 0.1115693827987602 * y2 - 0.09764676325265872 * y3 + 0.028494263462021576 * y4];
    this.ready = true;
  }
  run(f) {
    if (!this.ready) this.curve();
    const s = this.gather(f); if (s === SILENT) { if (!this.tail) { this.trace?.push(0); return SILENT; } this.tail--; } else this.tail = 40;
    const hp = Math.PI / 2, delay = Math.round(0.006 * RATE), A = Math.max(0.001, this.attack.value) * RATE, satF = 0.0025 * RATE; let least = 1;
    for (let b = 0; b < BLOCK; b += 32) {
      const want = Math.asin(Math.min(1, this.avg)) / hp, rising = want > this.g; let diff = dB(this.g / Math.max(1e-6, want)), rate;
      if (!Number.isFinite(diff)) diff = -1;
      if (rising) { this.most = -1; const x = 0.25 * (Math.min(0, Math.max(-12, diff)) + 12), e = this.rel; rate = Math.pow(10, 5 / (e[0] + e[1] * x + e[2] * x * x + e[3] * x ** 3 + e[4] * x ** 4) / 20); }
      else { if (this.most === -1 || this.most < diff) this.most = diff; rate = 1 - Math.pow(0.25 / Math.max(0.5, this.most), 1 / A); }
      for (let i = b; i < b + 32; i++) {
        const l = s[0][i], r = s[1][i], x = Math.max(Math.abs(l), Math.abs(r)), at = x <= 0.0001 ? 1 : this.sat(x) / x;
        const back = Math.pow(10, Math.max(2, -dB(at)) / satF / 20) - 1;
        this.avg += (at - this.avg) * (at > this.avg ? back : 1); if (this.avg > 1) this.avg = 1; if (!(this.avg > 0)) this.avg = at;
        if (rate < 1) this.g += (want - this.g) * rate; else this.g = Math.min(1, this.g * rate);
        this.buf[0][this.w] = l; this.buf[1][this.w] = r; const rd = (this.w - delay + 1024) & 1023; this.w = (this.w + 1) & 1023;
        const g = Math.sin(hp * this.g); if (g < least) least = g;
        this.out[0][i] = this.buf[0][rd] * g * this.make; this.out[1][i] = this.buf[1][rd] * g * this.make;
      }
    }
    this.reduction = dB(least); if (this.trace) this.trace.push(this.reduction);
    return this.out;
  }
}
// an <audio> element's sound: the track `el.src` names, from where it had got to
class Element_ extends Node_ {
  constructor(c, el) { super(c); this.el = el; }
  run() {
    const el = this.el; if (!el.playing || el.muted || !el.buf) return SILENT;
    const L = el.buf.getChannelData(0), R = el.buf.getChannelData(1); let p = el.pos;
    for (let i = 0; i < BLOCK; i++, p++) { if (p >= L.length) { p = 0; if (!el.loop) { el.done = true; el.playing = false; for (const f of el.on.ended ?? []) f(); } } this.out[0][i] = L[p]; this.out[1][i] = R[p]; }
    el.pos = p; return this.out;
  }
}

export class Chip {
  constructor() { this.frame = 0; this.sampleRate = RATE; this.state = 'running'; this.live = new Set(); this.made = 0; this.started = 0; this.destination = new Gain(this); this.taps = {}; this.desk = true; Chip.last = this; }
  get currentTime() { return this.frame * BLOCK / RATE; }
  createGain() { return new Gain(this); } createBiquadFilter() { return new Biquad(this); } createWaveShaper() { return new Shaper(this); }
  createDynamicsCompressor() { return new Comp(this); } createStereoPanner() { return new Panner(this); } createBufferSource() { return new Source(this); }
  createDelay(longest) { return new Delay(this, longest); }
  createOscillator() { return new Osc(this); } createMediaElementSource(el) { return new Element_(this, el); }
  createBuffer(ch, n, rate) { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { duration: n / rate, length: n, sampleRate: rate, numberOfChannels: ch, getChannelData: c => d[c] }; }
  decodeAudioData(b, ok) { const d = decodeBytes(b); ok?.(d); return Promise.resolve(d); }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } addEventListener() {}
  // a source that has ended, and the nodes only it was feeding, are let go (as the browser's collector does), after a moment to ring out
  gone(n) { for (const to of [...(n.to ?? [])]) { n.disconnect(); if (!(to instanceof Param) && !to.in.length && !to.keep) this.gone(to); } }
  tap(name, node) { this.taps[name] = { node, L: [], R: [] }; }
  // work out `secs` more of sound
  run(secs) {
    for (let k = Math.round(secs * RATE / BLOCK); k > 0; k--) {
      const t = this.currentTime;
      this.destination.pull(this.frame);
      for (const n in this.taps) { const T = this.taps[n], o = T.node.pull(this.frame); T.L.push(o === SILENT ? o[0] : o[0].slice()); T.R.push(o === SILENT ? o[1] : o[1].slice()); }
      for (const s of this.live) s.over(t);
      this.frame++;
    }
  }
  take(name) { const T = this.taps[name], n = T.L.length * BLOCK, L = new Float32Array(n), R = new Float32Array(n); T.L.forEach((b, i) => L.set(b, i * BLOCK)); T.R.forEach((b, i) => R.set(b, i * BLOCK)); return { L, R }; }
}

// ---- how loud: the broadcasters' K-weighting; `phone` first puts it through a phone's small loudspeaker (300 Hz to 8 kHz)
const K1 = (() => { const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / RATE), Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K; return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; })();
const K2 = (() => { const f0 = 38.13547087602444, Q = 0.5003270373238773, K = Math.tan(Math.PI * f0 / RATE), a0 = 1 + K / Q + K * K; return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; })();
const PHONE = [biquad('highpass', 300, 0, 0), biquad('highpass', 300, 0, 0), biquad('lowpass', 8000, 0, 0), biquad('lowpass', 8000, 0, 0)];
export function phone({ L, R }) { const go = x => { let y = Float32Array.from(x); for (const k of PHONE) runBiquad(k, y, y, [0, 0]); return y; }; return { L: go(L), R: go(R) }; }
export function levels({ L, R }, win = 0.4, hop = 0.1) {
  const kw = x => { const y = Float32Array.from(x); runBiquad(K1, y, y, [0, 0]); runBiquad(K2, y, y, [0, 0]); return y; };
  const l = kw(L), r = kw(R), n = Math.round(win * RATE), h = Math.round(hop * RATE), out = [];
  const sum = new Float64Array(l.length + 1); for (let i = 0; i < l.length; i++) sum[i + 1] = sum[i] + l[i] * l[i] + r[i] * r[i];
  for (let a = 0; a === 0 || a + n <= l.length; a += h) { const e = Math.min(l.length, a + n); out.push(-0.691 + 10 * Math.log10((sum[e] - sum[a]) / n + 1e-12)); }
  return out;
}
// { max: the loudest 0.4 s, avg: the gated average (as ebur128 gives), peak: the highest sample, all in decibels }
export function loud(s) {
  const m = levels(s), mean = a => (a.length ? 10 * Math.log10(a.reduce((t, x) => t + Math.pow(10, x / 10), 0) / a.length) : -120);
  let g = m.filter(x => x > -70); const rel = mean(g) - 10; g = g.filter(x => x > rel); let p = 0;
  for (const x of [s.L, s.R]) for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; }
  return { max: Math.max(...m), avg: mean(g), peak: dB(p) };
}
export function wav({ L, R }, file) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  const q = x => Math.round(Math.min(1, Math.max(-1, x)) * 32767); for (let i = 0; i < n; i++) { b.writeInt16LE(q(L[i]), 44 + i * 4); b.writeInt16LE(q(R[i]), 46 + i * 4); }
  mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, b);
}

// ---- the page the Sound class expects, on a clock stepped by hand
// (from: at what second a piece of music starts; 20 lies past every quiet beginning, for measuring)
export async function bench({ store = {}, seed = 7, ...opts } = {}) {
  let r = seed; Math.random = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  let now = 0; const timers = new Map(); let id = 1; const realImmediate = setImmediate;
  globalThis.document = { addEventListener() {}, hidden: false }; globalThis.window = globalThis; window.AudioContext = Chip;
  Object.defineProperty(performance, 'now', { value: () => now * 1000, configurable: true });
  globalThis.setTimeout = (f, ms = 0) => { timers.set(id, { f, at: now + ms / 1000 }); return id++; }; globalThis.clearTimeout = i => timers.delete(i);
  globalThis.Audio = class {
    constructor() { this.pos = 0; this.playing = false; this.muted = false; this.on = {}; } addEventListener(n, f) { (this.on[n] ??= []).push(f); } play() { this.playing = true; this.done = false; return Promise.resolve(); } pause() { this.playing = false; }
    set src(u) { this.url = u; this.done = false; this.playing = false; if (u.startsWith('data:')) { this.buf = null; this.pos = 0; return; } this.buf = clip(u.replace(/^audio\//, '')); this.pos = Math.round((opts.from ?? 20) * RATE); } get src() { return this.url; }
    get paused() { return !this.playing; } get ended() { return !!this.done; } get readyState() { return this.buf ? 4 : 0; } get duration() { return this.buf?.duration ?? 0; }
    get currentTime() { return this.pos / RATE; } set currentTime(t) { this.pos = Math.round(t * RATE); }
  };
  globalThis.fetch = async u => { const f = path.join(ROOT, String(u)); if (!existsSync(f)) return { ok: false }; const b = readFileSync(f); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  const { Sound } = await import('../src/audio.js');
  const keep = { ...store }, s = new Sound({ store: { get: (k, d) => keep[k] ?? d, set: (k, v) => { keep[k] = v; } } });
  s._soon = f => f(); s.unlock(); const chip = Chip.last; chip.desk = false;      // (what was made up to here is the mixing desk, and stays)
  const breathe = () => new Promise(res => realImmediate(res));
  while (s.state !== 'ready') await breathe();
  // one step of `dt`: the game's update, then that much sound
  let owed = 0;
  const step = async (dt, state) => { s.update(dt, state); await breathe(); owed += dt; const k = Math.round(owed * RATE / BLOCK) * BLOCK / RATE; owed -= k; chip.run(k); now += dt; for (const [i, t] of [...timers]) if (t.at <= now) { timers.delete(i); t.f(); } };
  return { s, chip, step, now: () => now };
}
