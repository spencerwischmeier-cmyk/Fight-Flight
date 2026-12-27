// What an iPhone does otherwise (src/phone.js, Sound.rouse in src/audio.js), in the real game in Node (tools/wholepage.mjs) with a sound chip that can be taken away: a controller alone leaves it silent
// and the page says so; a call pauses the flight and the sound comes back by itself; music the phone stopped goes on; a finger on the flying's buttons is dealt with; what is saved is asked to be kept.
import { openPage, startGame, frame, clock } from './wholepage.mjs';
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300));
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', {});
globalThis.matchMedia = q => ({ matches: /coarse/.test(q), addEventListener() {}, removeEventListener() {} });
let persisted = 0; globalThis.navigator.storage = { persisted: async () => false, persist: async () => { persisted++; return true; } };
// a sound chip that starts only from a touch, as Safari's does (`touch`), and can be taken away (`taken`)
let touch = false, taken = false, chip = null, resumed = 0;
const param = () => ({ value: 1, setTargetAtTime() { return this; }, setValueAtTime() { return this; }, linearRampToValueAtTime() { return this; }, exponentialRampToValueAtTime() { return this; }, cancelScheduledValues() { return this; }, setValueCurveAtTime() { return this; } });
const node = () => new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (/^(connect|disconnect|start|stop|addEventListener|removeEventListener|setPosition)$/.test(String(k))) return () => {}; if (/^(gain|frequency|Q|pan|playbackRate|detune|threshold|knee|ratio|attack|release|delayTime|offset)$/.test(String(k))) return (t[k] = param()); return undefined; }, set(t, k, v) { t[k] = v; return true; } });
class Chip { constructor() { chip = this; this.state = 'suspended'; this.sampleRate = 44100; this.on = []; this.destination = node(); } get currentTime() { return clock.now / 1000; } addEventListener(k, f) { this.on.push(f); }
  set(s) { if (this.state === s) return; this.state = s; for (const f of this.on) f(); } async resume() { resumed++; if (taken || (!touch && this.state !== 'interrupted')) { if (taken) throw new Error('InvalidStateError'); return; } this.set('running'); } async suspend() { this.set('suspended'); }
  createBuffer(c, n) { return { duration: n / 44100, length: n, numberOfChannels: c, sampleRate: 44100, getChannelData: () => new Float32Array(n) }; } async decodeAudioData(b, ok) { const x = this.createBuffer(1, 4410); ok?.(x); return x; } }
for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'StereoPanner', 'WaveShaper', 'BufferSource', 'Oscillator', 'Delay', 'MediaElementSource', 'Convolver', 'Panner', 'Analyser', 'ConstantSource', 'ChannelMerger', 'ChannelSplitter']) Chip.prototype['create' + k] = node;
globalThis.AudioContext = Chip; const plays = []; const Real = globalThis.Audio; globalThis.Audio = class extends Real { play() { if (!touch) return Promise.reject(new Error('NotAllowedError')); plays.push(this.src); this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } };
process.on('unhandledRejection', e => errors.push('unhandled ' + String(e?.stack ?? e).slice(0, 300)));
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return !done; }, words = () => { const w = doc.getElementById('tap-sound'); return !!w && !w.hidden; };
await run(3000, () => doc.body.classList.contains('ready')); await run(120);
// ---- a controller alone
check('on the title nothing is said', !words()); doc.body.classList.add('pad'); doc.getElementById('front-go').click(); await run(150);
check('past it with a controller alone: "Tap the screen once for sound"', words() && g().sound.locked, `sound ${g().sound.state}, ${chip?.state}`);
touch = true; globalThis.dispatchEvent({ type: 'touchend' }); await run(60); check('one touch: it is there, and the words are gone', !words() && chip.state === 'running'); check('the music plays', g().sound.deck.calm.el.paused === false || g().sound.deck.fight.el.paused === false);
// ---- a flight
g().begin({ mode: 'free' }); await run(400); check('flying, with music', g().started && !g().paused && g().sound.deck.fight.el.paused === false, g().sound.deck.fight.el.src);
const el = g().sound.deck.fight.el, n = plays.length; el.paused = true; await run(300); check('headphones pulled out stop the music: it goes on within some seconds', el.paused === false && plays.length === n + 1, `${plays.length - n} more`);
let stopped = 0; const ev = () => ({ type: 'touchstart', cancelable: true, preventDefault() { stopped++; }, stopPropagation() {} }); doc.getElementById('missile').dispatchEvent(ev()); doc.getElementById('touch').dispatchEvent(ev()); check('a finger on the picture and on a flying button is dealt with (no magnifying glass, no page turned)', stopped === 2, String(stopped));
taken = true; chip.set('interrupted'); g().sound.deck.fight.el.paused = true; await run(12); check('a glitch of a moment stops nothing', !g().paused); await run(40); check('a call comes in: the flight is paused', g().paused);
doc.getElementById('missile').dispatchEvent(ev()); check('in the pause a finger is the page\'s own again', stopped === 2); await run(200); check('while the call lasts the words stand there', words());
const r = resumed; taken = false; await run(200); check('it is over: the sound is back by itself, without a tap', chip.state === 'running' && resumed > r && !words(), chip.state); await run(150);
check('...and the pause menu\'s music with it', g().sound.deck.calm.el.paused === false); g().setPaused(false); await run(200); check('...and the fight\'s, flying on', g().sound.deck.fight.el.paused === false);
chip.set('interrupted'); chip.set('running'); await run(60); check('one that is over at once does not pause', !g().paused); check('nothing was asked to be kept before there was anything', persisted === 0, String(persisted));
g().end(); await run(60); check('after the first flight Safari is asked to keep what is saved, once', persisted === 1 && g().kept === true); g().begin({ mode: 'free' }); await run(60); g().end(); await run(30); check('...and not again', persisted === 1);
const { firstCorner } = await import('../src/phone.js'); let mode = 0; check('the first corner, where it is offered', firstCorner({ getExtension: () => ({ FIRST_VERTEX_CONVENTION_WEBGL: 0x8E4D, provokingVertexWEBGL: m => { mode = m; } }) }) && mode === 0x8E4D && !firstCorner({ getExtension: () => null }) && !firstCorner(null));
check('nothing thrown', !errors.length, errors.slice(0, 3).join(' | ')); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
