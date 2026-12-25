// The clip store in a real browser, without the game (a bare page, a few seconds): the real recordings made ready by a real
// decoder, at half the rate where that is asked for; what it weighs; how long the decoder takes; every new effect and a line on each radio
// played, with a meter on the way out. (tools/soundweighttest.node.mjs has the whole career, with a made-up decoder.)
// usage: flock -w 300 /tmp/chrome.lock node tools/soundweight.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), map = /<script type="importmap">[\s\S]*?<\/script>/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[0];
const mime = { '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html>${map}<body>`); return; }
  fs.readFile(path.join(root, decodeURIComponent(u)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(u)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio'], protocolTimeout: 90000 });
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
try {
  const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    const { Sound } = await import('/src/audio.js'), { SFX } = await import('/src/sounds.js'), { DULL, KEEP } = await import('/src/sound-store.js'), { sky, v3 } = { sky: () => ({ flight: { boost: 0, speed: 300, spool: 0.3, g: 1, agl: 2000, floor: 40, pos: { x: 0, y: 2000, z: 0 }, forward: { x: 0, y: 0, z: -1 } }, combat: { player: { dead: false }, enemies: [], friends: [], missiles: [], gunT: null, now: 0 }, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2000, 12, 1] } }, view: 'chase', started: true, input: { brake: 0 }, scenery: { rain: 0, wet: 0 } }) };
    const s = new Sound({ store: { get: (k, d) => d, set() {} } }), sleep = ms => new Promise(r => setTimeout(r, ms)), t0 = performance.now(), took = [];
    const real = s._decode.bind(s); s.clips.decode = async (b, d) => { const t = performance.now(), x = await real(b, d); took.push([performance.now() - t, x.duration, x.sampleRate]); return x; };
    s.unlock(); while (s.state !== 'ready' && performance.now() - t0 < 40000) await sleep(50);
    const R = { ready: s.state, secs: (performance.now() - t0) / 1000, rate: s.ctx.sampleRate, run: s.ctx.state, start: s.clips.weigh(), kept: KEEP.every(k => SFX[k].files.every(f => s.clips.has('sfx', f))), half: [...s.buffers].filter(([f, b]) => DULL.has(f)).every(([, b]) => b.sampleRate === 24000), whole: [...s.buffers].filter(([f]) => !DULL.has(f)).every(([, b]) => b.sampleRate === s.ctx.sampleRate), channels: Math.max(...[...s.buffers.values()].map(b => b.numberOfChannels)) };
    while (!s.voicesReady && performance.now() - t0 < 60000) await sleep(50);
    R.voices = s.clips.weigh(); s.setMusic(0);
    const an = s.ctx.createAnalyser(); an.fftSize = 2048; s.out.connect(an); const a = new Float32Array(2048), meter = () => { an.getFloatTimeDomainData(a); let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); return m; };
    const w = sky(); w.started = false; let on = true, peak = 0; const tick = () => { if (!on) return; s.update(1 / 60, w); peak = Math.max(peak, meter()); setTimeout(tick, 16); }; tick();
    const hear = async (f, ms) => { peak = 0; f(); await sleep(ms); return +peak.toFixed(3); }; R.heard = {};
    s.bus.engine.gain.value = 0; s.bus.seat.gain.value = 0.0001;
    R.heard.nothing = await hear(() => {}, 300); s.bus.seat.gain.value = 1;
    for (const k of ['bayDoor', 'gates', 'eject', 'rockHit', 'touchDown', 'gearDown']) { s.cool = {}; R.heard[k] = await hear(() => s.play(k, { gain: 1 }), k === 'gearDown' ? 2900 : 700); }
    for (const k of ['rvMagpieHalf', 'rvWrenHalf', 'rvOldsevenHalf', 'chFirst1']) { R.heard[k] = await hear(() => s.say(k, { pri: 9 }), 1500); s.hush(); await sleep(120); }
    s.setMusic(1); s.sting('win'); for (let i = 0; i < 60 && !s.clips.has('music', 'sting-win'); i++) await sleep(50); R.sting = s.clips.has('music', 'sting-win'); s.endSting(0.1);
    R.end = s.clips.weigh(); on = false; took.sort((x, y) => y[0] / y[1] - x[0] / x[1]); R.slow = Math.max(...took.map(x => x[0])); R.mid = took[took.length >> 1][0]; R.n = took.length; return R;
  });
  check('no page errors', !errors.length, errors.join(' '));
  check('ready, the common ones to play at once', out.ready === 'ready' && out.kept, `${out.secs.toFixed(1)} s, chip at ${out.rate}, ${JSON.stringify(out.start)}`);
  check('dull ones at half the rate, the rest whole, all of one channel', out.half && out.whole && out.channels === 1);
  check('the radio\'s own lines are down, not made ready', out.voices.ready < 26, JSON.stringify(out.voices));
  const quiet = out.heard.nothing; check('each new effect and each radio is heard', Object.entries(out.heard).every(([k, v]) => k === 'nothing' || v > quiet + 0.03), JSON.stringify(out.heard));
  check('a sting is held, under the ceiling', out.sting && out.end.most < 36.1, JSON.stringify(out.end));
  console.log(`the decoder: ${out.n} clips, middle ${out.mid.toFixed(0)} ms, slowest ${out.slow.toFixed(0)} ms (on this crowded machine)`);
} finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
