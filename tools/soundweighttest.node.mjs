// What the sound weighs, with numbers: the real src/audio.js on a stand-in sound chip, with every clip's real length
// (read from the MP3s themselves), a slow phone's network and a slow phone's decoder, on a clock stepped by hand. It
// plays right through: the first tap, a free flight, then every mission and duel in every aircraft, with every line
// said and every effect played. It holds the ceiling, what is always ready, and that nothing is heard late.
// usage: node tools/soundweighttest.node.mjs
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let r = 11; Math.random = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// seconds and channels of an MP3, by walking its frames
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
export function length(b) {
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, n = 0, hz = 44100, ch = 1;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; }
    const k = KBPS[b[i + 2] >> 4]; hz = HZ[b[i + 2] >> 2 & 3]; ch = b[i + 3] >> 6 === 3 ? 1 : 2;
    if (!k || !hz) { i++; continue; }
    i += Math.floor(144000 * k / hz) + (b[i + 2] >> 1 & 1); n++;
  }
  return { seconds: n * 1152 / hz, channels: ch };
}

// ---- the phone: a network of 3 megabits with a tenth of a second's delay, six at a time; a decoder forty times as quick as playing
let now = 0; const due = []; const after = (s, f) => { due.push({ at: now + s, f }); };
const wait = s => new Promise(res => after(s, res)), real = setImmediate;
let lines = 0, down = 0; const got = new Map(), queue = [];
const pump = () => { while (lines < 6 && queue.length) { lines++; const { size, res } = queue.shift(); after(0.1 + size / 375e3 * Math.max(1, lines / 2), () => { lines--; down += size; res(); pump(); }); } };
globalThis.fetch = async u => { const f = path.join(ROOT, u); if (!existsSync(f)) return { ok: false }; const b = readFileSync(f); got.set(u, (got.get(u) ?? 0) + 1); await new Promise(res => { queue.push({ size: b.length, res }); pump(); }); const a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); a.name = u; return { ok: true, arrayBuffer: async () => a }; };
const param = v => ({ value: v, setTargetAtTime(x) { this.value = x; }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setValueCurveAtTime() {}, cancelScheduledValues() {} });
const node = more => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(1), frequency: param(1), Q: param(1), pan: param(0), delayTime: param(0), threshold: param(0), knee: param(0), ratio: param(0), attack: param(0), release: param(0), playbackRate: param(1), ...more });
let decodedLong = 0, half = 0, whole = 0;
class Ctx {
  constructor(a, b, rate) { this.sampleRate = rate ?? 48000; this.state = 'running'; this.destination = node(); }
  get currentTime() { return now; }
  addEventListener() {} resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  createBufferSource() { return node({ start() { this.begun = now; if (this.buffer) this.buffer.begun = now; } }); }
  createBuffer(c, n, hz) { return { length: n, duration: n / hz, numberOfChannels: c, sampleRate: hz, getChannelData: () => new Float32Array(n) }; }
  decodeAudioData(b, ok) {
    const { seconds, channels } = length(Buffer.from(b)); if (seconds > 20) decodedLong++; if (this.sampleRate === 24000) half++; else whole++;
    const buf = { duration: seconds, length: Math.round(seconds * this.sampleRate), numberOfChannels: channels, sampleRate: this.sampleRate, getChannelData: () => new Float32Array(16) };
    return wait(0.004 + seconds / 40).then(() => { ok(buf); return buf; });
  }
}
for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'WaveShaper', 'StereoPanner', 'Oscillator', 'Delay']) Ctx.prototype['create' + k] = () => node();
Ctx.prototype.createMediaElementSource = () => node();
globalThis.window = globalThis; window.AudioContext = Ctx; window.OfflineAudioContext = Ctx; globalThis.document = { addEventListener() {}, hidden: false };
const songs = new Set(); globalThis.Audio = class { addEventListener() {} play() { return Promise.resolve(); } pause() {} set src(u) { this.u = u; songs.add(u); } get src() { return this.u; } };
Object.defineProperty(performance, 'now', { value: () => now * 1000, configurable: true });
globalThis.setTimeout = (f, ms = 0) => { after(ms / 1000, f); return due.length; }; globalThis.clearTimeout = () => {};

const { Sound } = await import('../src/audio.js');
const { SFX, VOICE } = await import('../src/sounds.js');
const { CEILING, KEEP, SHOUTS, PACKS, packOf, offlineList, everywhere } = await import('../src/sound-store.js');
const { MISSIONS } = await import('../src/mission-data.js');
const { DUELS } = await import('../src/mission-rivals.js');
const { NEEDLE } = await import('../src/mission-needle.js');
const { AIRFRAMES } = await import('../src/airframes.js');

const s = new Sound({ store: { get: (k, d) => d, set() {} } }), S = s.clips;
const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const w = { flight: { pos: v(0, 3000, 0), forward: v(0, 0, -1), speed: 300, boost: 0, spool: 0.5, g: 1, agl: 2000, floor: 40 }, combat: { player: { dead: false }, missiles: [], enemies: [], friends: [], now: 0, gunT: -9 }, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 3000, 12, 1] } }, view: 'chase', started: false, input: { brake: 0 }, scenery: { rain: 0 } };
const step = async (secs, stop) => { for (const end = now + secs; now < end && !stop?.();) { now += 1 / 60; for (let i = 0; i < due.length;) if (due[i].at <= now) { const [d] = due.splice(i, 1); d.f(); } else i++; for (let i = 0; i < 3; i++) await new Promise(res => real(res)); s.update(1 / 60, w); } };
// what is late: from the moment a line's turn comes, or an effect is played, to the moment it is given to the chip
const lateV = [], lateE = [], speak = s._speak.bind(s), play = s.play.bind(s);
s._speak = (ch, item) => { const at = now; speak(ch, item); const cur = ch.cur; lateV.push({ key: item.key, at, cur }); };
s.play = (name, o) => { const h = play(name, o); if (h?.src) lateE.push({ name, at: now, src: h.src }); return h; };      // (what is far off is heard later on purpose: it comes through here again when it does)
const MB = x => (x / 1e6).toFixed(1) + ' MB';

// ---- more is wished for than fits, over and over (as the act bosses' fights do): nothing pushes out what was wished for a moment ago, so nothing is made ready twice; and what is needed gets in all the same
{
  const { SoundStore } = await import('../src/sound-store.js'); let t = 0, n = 0; const st = new SoundStore({ decode: async () => { n++; return { length: 250000, duration: 5, numberOfChannels: 1 }; }, ceiling: 20e6, clock: () => t }); for (let i = 0; i < 60; i++) st.bytes.set(`sfx/w${i}`, { byteLength: 73000 });
  const breathe = async () => { for (let i = 0; i < 4; i++) await new Promise(res => real(res)); }; for (; t < 60; t++) { for (let i = 0; i < 40; i++) st.warm('sfx', `w${i}`); await breathe(); } check('wishes that do not fit wait, and nothing is made ready again and again', n <= 21 && st.total <= 20e6 && st.total > 17e6, `${n} made ready in a minute, ${(st.total / 1e6).toFixed(0)} of 20 MB, ${st.waited} waited`);
  const m = n; for (let k = 0; k < 20; k++, t++) { st.need('sfx', `w${45 + (k % 3)}`); for (let i = 0; i < 40; i++) st.warm('sfx', `w${i}`); await breathe(); if (!st.has('sfx', `w${45 + (k % 3)}`)) n = 1e6; } check('what is needed is made ready at once, whatever is wished for', n - m <= 8, `${n - m} more in twenty seconds`);
  t += 30; for (let i = 20; i < 30; i++) st.warm('sfx', `w${i + 28}`); await breathe(); check('what nobody has asked for lately makes room', [...Array(10)].every((_, i) => st.has('sfx', `w${i + 48}`)));
}
// ---- the first tap
s.setScene('title'); s.unlock();
const t0 = now; await step(60, () => s.state === 'ready'); const tReady = now - t0, atReady = S.total, dReady = down;
check('the effects are up', s.state === 'ready', `${tReady.toFixed(0)} s at 3 megabits, ${MB(dReady)} down, ${MB(atReady)} ready to play`);
check('the common ones are ready to play', KEEP.every(k => SFX[k].files.every(f => S.has('sfx', f))));
check('of the rest, only the bytes, and none of another country', Object.entries(SFX).every(([k, x]) => x.files.every(f => !everywhere(k) && !S.near('sfx', f)) || x.files.every(f => S.near('sfx', f) || S.good.has('sfx/' + f) && S.has('sfx', f))) && !S.has('sfx', 'fortressfall-1'));
await step(90, () => s.voicesReady);
const everything = Object.keys(SFX).flatMap(k => SFX[k].files.map(f => `audio/sfx/${f}.mp3`)).concat(Object.values(PACKS).flat().map(f => `audio/voice/${f}.mp3`)).reduce((n, f) => n + statSync(path.join(ROOT, f)).size, 0);
check('the first download is far less than everything', down < 0.62 * everything, `${MB(down)}, all effects and voices are ${MB(everything)}`);
check('what the cockpit shouts is ready', SHOUTS.every(k => VOICE[k].lines.every(l => l.slice(1).every(f => S.has('voice', f)))));

// ---- a free flight, then every mission and duel, a different aircraft each time
w.started = true; s.setScene('fight'); await step(5);
let most = 0; const seen = new Set(), sayAll = async keys => { for (const k of keys) { s.cool[k] = 0; s.last[k] = -1; for (let i = 0; i < VOICE[k].lines.length; i++) { s.cool[k] = 0; s.say(k, { ttl: 30 }); seen.add(k); await step(14, () => !s.radio.cur && !s.radio.queue.length && !s.cockpit.cur && !s.cockpit.queue.length); most = Math.max(most, S.total); } } };
await sayAll(Object.keys(VOICE).filter(k => packOf(k) === 'any'));
const names = Object.keys(SFX).filter(k => !SFX[k].loop && !k.startsWith('ui-')); let at = 0; const flown = [];
for (const m of [...MISSIONS, NEEDLE, ...DUELS]) {
  w.started = false; s.setScene('brief'); s.expect(m); await step(6);
  s.setEngine(AIRFRAMES[at % AIRFRAMES.length]); w.started = true; w.view = at % 2 ? 'cockpit' : 'chase'; w.scenery.rain = m.sky === 'storm' ? 1 : 0; s.chatter.gorgeT = m === NEEDLE ? 5 : 0; w.flight.agl = at % 3 ? 2000 : 100;
  w.combat.fortress = m.id === 'nightwharf' ? { dist: 4000 } : { dist: Infinity }; w.combat.hideout = { on: m === NEEDLE };
  s.setScene('fight'); await step(2);
  const packs = [...s.packs.slice(-3)]; await sayAll(Object.keys(VOICE).filter(k => packs.includes(packOf(k)) && !seen.has(k)));
  for (let i = 0; i < 14; i++) { const n = names[(at * 14 + i) % names.length]; for (const _ of SFX[n].files) { s.play(n, { pos: v(100, 3000, -300) }); await step(0.4); most = Math.max(most, S.total); } }
  s.sting(at % 2 ? 'lose' : 'win'); await step(3); s.endSting(); most = Math.max(most, S.total);
  flown.push(`${m.id} ${(S.total / 1e6).toFixed(0)}`); at++;
}
console.log('ready to play after each (MB):', flown.join(', '));
check('decoded effects, voices and stings stay under the ceiling', S.most <= CEILING && CEILING <= 60e6, `most ${MB(S.most)}, ceiling ${MB(CEILING)}; everything at once would be ${MB(Object.values(PACKS).flat().concat(Object.keys(SFX).flatMap(k => SFX[k].files)).reduce((n, f) => { const p = [`audio/voice/${f}.mp3`, `audio/sfx/${f}.mp3`].map(x => path.join(ROOT, x)).find(existsSync); return n + length(readFileSync(p)).seconds * 192000; }, 0))}`);
s.setScene('hangar'); check('in the hangar only the common ones stay', S.total < 24e6, MB(S.total));
let sum = 0; for (const m of Object.values(S.ready)) for (const b of m.values()) sum += b.length * b.numberOfChannels * 4;
check('the count is the truth', Math.abs(sum - S.total) < 10, MB(sum));
check('the bytes held too', S.weigh().bytes < 20,      // (every country's effects are played here one after another, and nobody changes country: with act 6's and act 7's they are 3 MB more)
  `${S.weigh().bytes} MB`);
check('the common ones were never let go', KEEP.every(k => SFX[k].files.every(f => S.has('sfx', f))), `${S.dropped} others were`);
check('music is never made ready whole', decodedLong === 0 && songs.size > 1, `${songs.size} pieces went through the audio elements`);
const lv = lateV.map(x => ({ k: x.key, l: x.cur.src ? x.cur.src.begun - x.at : 9 })).sort((a, b) => b.l - a.l), le = lateE.map(x => ({ k: x.name, l: x.src.begun === undefined ? 9 : x.src.begun - x.at })).sort((a, b) => b.l - a.l);
check('every line that was asked for was heard', lv.length >= seen.size && lv[0].l < 9, `${lv.length} lines, ${seen.size} keys of ${Object.keys(VOICE).length}`);
// (a clip of eight seconds takes this decoder a fifth of a second: nobody hears that in front of a briefing)
check('no line is late', lv[0].l < 0.25 && lv.filter(x => x.l > 0.1).length < lv.length * 0.1, `the latest ${lv[0].k} ${(lv[0].l * 1000).toFixed(0)} ms; ${lv.filter(x => x.l > 0.034).length} of ${lv.length} by more than two frames`);
check('no effect is late, even with no warning', le[0].l < 0.2 && le.filter(x => x.l > 0.1).length < le.length * 0.06, `the latest ${le[0].k} ${(le[0].l * 1000).toFixed(0)} ms; ${le.filter(x => x.l > 0.034).length} of ${le.length} by more than two frames`);
check('dull clips and voices are made ready at half the rate', half > whole, `${half} against ${whole}`);
check('nothing is fetched over and over', [...got].filter(([u]) => /sfx|voice/.test(u)).every(([, n]) => n <= 3));
const o = offlineList(); check('the list to keep on the device', [...o.now, ...o.later, ...Object.values(o.music).flat()].every(f => existsSync(path.join(ROOT, f))), `now ${MB(o.now.reduce((n, f) => n + statSync(path.join(ROOT, f)).size, 0))}, later ${MB(o.later.reduce((n, f) => n + statSync(path.join(ROOT, f)).size, 0))}, music ${MB(Object.values(o.music).flat().reduce((n, f) => n + statSync(path.join(ROOT, f)).size, 0))}`);
// ---- a browser that will not do half the rate
s.half = undefined; window.OfflineAudioContext = class { constructor() { throw new Error('no'); } };
check('a browser that will not do half the rate does the whole', (await Promise.all([s._decode(readFileSync(path.join(ROOT, 'audio/sfx/burner-1.mp3')), true), step(1)]))[0].sampleRate === 48000);
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
