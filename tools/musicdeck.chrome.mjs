// The music's two decks in a real browser, without the game (a bare page, half a minute): the real pieces in real audio elements, one tap to
// start them. A boss comes and goes, a piece runs out in the middle of a fight, a wave goes down and the next one comes: is each change on a bar,
// is there ever a hole, does the piece start where it was told to? (tools/conductortest.node.mjs has all the cases, on made-up elements.)
// usage: flock -w 300 /tmp/chrome.lock timeout 100 node tools/musicdeck.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), map = /<script type="importmap">[\s\S]*?<\/script>/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[0];
const mime = { '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html>${map}<body style="height:100vh">`); return; }
  fs.readFile(path.join(root, u), (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    const type = mime[path.extname(u)] ?? 'application/octet-stream', m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    if (!m) { r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': d.length }); r.end(d); return; }
    const a = +m[1], b = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1;
    r.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${d.length}`, 'content-length': b - a + 1 }); r.end(d.subarray(a, b + 1));
  });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--mute-audio', '--disable-gpu'], protocolTimeout: 90000 });
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
try {
  const page = await browser.newPage(), errors = []; await page.setViewport({ width: 400, height: 300, hasTouch: true }); page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.evaluate(async () => {
    const { Sound } = await import('/src/audio.js'), { MAP } = await import('/src/music-map.js');
    const s = window.s = new Sound({ store: { get: (k, d) => d, set() {} } }); window.MAP = MAP; s._load = async () => { s.state = 'ready'; }; s.trace = [];      // (the music only)
    addEventListener('pointerup', () => { s.unlock(); s.setScene('fight'); }, { once: true });
  });
  await page.touchscreen.tap(200, 150);
  const R = await page.evaluate(async () => {
    const s = window.s, MAP = window.MAP, sleep = ms => new Promise(r => setTimeout(r, ms)), v = (x, y, z) => ({ x, y, z }), P = v(0, 1000, 0), out = { bars: [], holes: 0 };
    const cb = { player: { dead: false, pos: P }, enemies: [], friends: [], missiles: [], target: null, now: 0 }, foe = (d, n) => Array.from({ length: n }, () => ({ kind: 'fighter', alive: true, pos: v(0, 1000, -d), fwd: v(0, 0, 1), speed: 200 }));
    const w = { flight: { pos: P, forward: v(0, 0, -1), speed: 250, mach: 0.8, boost: 0, g: 1, agl: 900, floor: 0, highG: 0, aoa: 0 }, combat: cb, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1000, 0, 1] } }, view: 'chase', started: true, input: null, scenery: {} };
    const note = s._note.bind(s); s._note = (k, n) => { note(k, n); if (k === 'bar') { const a = s.deck.next, b = s.deck.fight, m = MAP[a.track], bar = m[0] > 2.2 ? m[0] / 2 : m[0], k2 = (a.el.currentTime - m[1]) / bar; out.bars.push({ of: a.track, to: b.track, off: +(Math.abs(k2 - Math.round(k2)) * bar).toFixed(3), from: +b.el.currentTime.toFixed(2), want: MAP[b.track][2], still: !!a.still }); } };
    const an = s.ctx.createAnalyser(), a = new Float32Array(2048); an.fftSize = 2048; s.tune.heat.connect(an); let hole = 0, watch = false, last = performance.now();
    const tick = () => { const t = performance.now(); s.update((t - last) / 1000, w); an.getFloatTimeDomainData(a); let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); hole = m < 0.004 ? hole + t - last : 0; if (watch) out.holes = Math.max(out.holes, hole); last = t; }; const id = setInterval(tick, 16);
    const now = () => ({ track: s.deck.fight.track, at: +s.deck.fight.el.currentTime.toFixed(1), gain: +s.deck.fight.gain.gain.value.toFixed(2), playing: !s.deck.fight.el.paused, spare: !s.deck.next.el.paused });
    for (let i = 0; i < 80 && !(s.deck.fight.el.currentTime > 1); i++) await sleep(100);
    out.start = { ...now(), primed: s.deck.next.primed, ctx: s.ctx.state }; cb.enemies = foe(3000, 3); s.deck.fight.el.currentTime = 40; await sleep(2600); watch = true;
    s.setMood('boss'); await sleep(5000); out.boss = now(); s.setMood(null); await sleep(5500); out.gone = now(); watch = false;
    s.deck.fight.el.currentTime = MAP[s.deck.fight.track][3] - 3; await sleep(700); watch = true; await sleep(5500); out.ran = now(); watch = false;
    s.deck.fight.el.currentTime = 70; await sleep(400); cb.enemies = []; s.event('kill', 0, 'missile'); s.event('clear'); await sleep(5500); out.still = now(); s.event('wave', 3); cb.enemies = foe(9000, 4); await sleep(3000); out.next = now();
    s.setPaused(true); await sleep(1800); out.paused = { fight: !s.deck.fight.el.paused, calm: !s.deck.calm.el.paused, calmGain: +s.deck.calm.gain.gain.value.toFixed(2) }; s.setPaused(false); await sleep(1200); out.back = now(); clearInterval(id); return out;
  });
  const [x, y, z] = R.bars;
  check('no page errors', !errors.length, errors.join(' '));
  check('one tap: the piece plays and the spare deck is awake', R.start.playing && R.start.primed && R.start.ctx === 'running', JSON.stringify(R.start));
  check('a boss comes in on a bar, and goes again', R.boss.track.startsWith('boss') && R.boss.gain > 0.3 && R.gone.track.startsWith('fight') && R.gone.playing && x?.off < 0.12 && y?.off < 0.12, JSON.stringify([x, y]));
  check('a piece runs out in the middle of a fight: the next starts where it has got going', !!z && z.to !== z.of && Math.abs(z.from - z.want) < 0.4 && z.off < 0.12 && R.ran.playing && R.ran.gain > 0.3, JSON.stringify(z));
  check('...and there was no hole in any of it', R.holes < 260, `${R.holes.toFixed(0)} ms at most`);
  check('a wave is down: silence; the next brings the next piece from its beginning', R.still.gain < 0.08 && R.next.gain > 0.3 && R.next.playing && R.next.at < 4 && R.next.track !== R.still.track, JSON.stringify([R.still, R.next]));
  check('the pause menu has the calm music, and gives the fight\'s back', !R.paused.fight && R.paused.calm && R.paused.calmGain > 0.4 && R.back.playing && R.back.track === R.next.track, JSON.stringify([R.paused, R.back]));
} catch (e) { check('ran to the end', false, String(e).slice(0, 300)); } finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
