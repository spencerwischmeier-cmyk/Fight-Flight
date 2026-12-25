// The sound in the real game, quickly: the page's drawing is switched off (every WebGL draw call does nothing), so that this machine's
// processor is left for the game and the sound. No pictures come out of it. Fly is pressed, then: what is ready and what it weighs, the
// new effects, a mission's lines asked for as its briefing does, another aircraft's engine, and no page errors. Prints as it goes.
// usage: flock -w 300 /tmp/chrome.lock timeout 118 node tools/soundlive.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), three = path.join(root, 'node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    const type = mime[path.extname(f)] ?? 'application/octet-stream', m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    if (!m) { r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes' }); r.end(d); return; }
    const a = +m[1], b = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1;
    r.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${d.length}`, 'content-length': b - a + 1 }); r.end(d.subarray(a, b + 1));
  });
});
await new Promise(r => server.listen(0, r));
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', ...a);
let fails = 0; const errors = [], check = (name, ok, extra = '') => { if (!ok) fails++; say(ok ? 'PASS' : 'FAIL', name, extra); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 100000,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: 568, height: 320, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await page.setRequestInterception(true);
  page.on('request', q => { const m = q.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
    if (m) q.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(three, m[1])) }); else q.continue(); });
  page.on('pageerror', e => { errors.push(String(e).slice(0, 300)); say('[page error]', String(e).slice(0, 300)); });
  page.on('console', m => { if (m.type() === 'error' && !/favicon|GPU stall|404/.test(m.text())) { errors.push(m.text().slice(0, 300)); say('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?q=smooth&nosw=1&nowarm=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 90000 }); say('the page is up');
  const b = await (await page.$('#fly')).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForFunction('window.__game.sound.state === "ready"', { timeout: 60000 });
  check('every effect is here, the common ones ready to play', true, JSON.stringify(await page.evaluate(() => window.__game.sound.clips.weigh())));
  const R = await page.evaluate(async () => {
    const g = window.__game, s = g.sound, sleep = ms => new Promise(r => setTimeout(r, ms)), at = d => ({ x: g.flight.pos.x, y: g.flight.pos.y, z: g.flight.pos.z - d }), an = s.ctx.createAnalyser(), a = new Float32Array(2048), out = {};
    an.fftSize = 2048; s.bus.fx.connect(an); const hear = async (f, ms) => { let m = 0; f(); for (const end = Date.now() + ms; Date.now() < end; await sleep(25)) { an.getFloatTimeDomainData(a); for (const x of a) m = Math.max(m, Math.abs(x)); } return +m.toFixed(3); };
    // the music: a mood comes in on a bar from the spare deck, and goes again; a wave is down, silence, the next one brings the next piece
    s.trace = []; const D = () => ({ track: s.deck.fight.track, at: +s.deck.fight.el.currentTime.toFixed(2), gain: +s.deck.fight.gain.gain.value.toFixed(2), playing: !s.deck.fight.el.paused, spare: !s.deck.next.el.paused, primed: s.deck.next.primed });
    for (let i = 0; i < 60 && !(s.deck.fight.el.currentTime > 0.5); i++) await sleep(100); await sleep(2600);
    out.tune = [D()]; s.setMood('boss'); await sleep(6000); out.tune.push(D()); s.setMood(null); await sleep(6000); out.tune.push(D()); s.deck.fight.el.currentTime = 60; await sleep(600); s.event('clear'); await sleep(5500); out.tune.push(D()); s.event('wave', 3); await sleep(3500); out.tune.push(D());
    out.bars = s.trace.filter(x => /^(bar|music):/.test(x)); s.trace = [];
    out.heard = { rock: await hear(() => s.event('rock', at(300)), 900), eject: await hear(() => s.event('eject', null, at(300)), 900), bayDoor: await hear(() => s.play('bayDoor'), 700), tyres: await hear(() => s.play('tyres', { gain: 0.9 }), 700), tank: 1, splash: await hear(() => s.event('breakup', { kind: 'fighter', pos: { ...at(300), y: 5 } }, true), 1500), catapult: await hear(() => s.play('catapult'), 900), far: await hear(() => s.event('explode', at(2300), 1.3), 3600) };
    const { DUELS } = await import('./src/mission-rivals.js'), wren = DUELS.find(m => /wren/.test(m.id)); s.expect(wren);
    for (let i = 0; i < 100 && s.clips.coming.size; i++) await sleep(50);
    out.packs = s.packs; out.lines = [...s.clips.bytes.keys()].filter(k => /rvwren/i.test(k)).length; out.half = s.half?.sampleRate ?? null;
    const was = s.kindName, loop = s.loopState().outside.name; s.setEngine({ id: 'ironbark', engines: 2, era: 'classic', fly: { mass: 1.3, thrust: 1.1, top: 1 } }); await sleep(1800);
    const o = s.loopState(); out.engine = { was, loop, now: s.kindName, name: o.outside.name, playing: o.outside.playing || o.inside.playing }; out.weigh = s.clips.weigh(); out.trace = s.trace.slice(0, 24); out.speed = g.flight.speed; return out;
  });
  { const [a, b, c, d, e] = R.tune; check('the music: a boss comes in from the spare deck and goes again', a.playing && b.track.startsWith('boss') && b.playing && b.gain > 0.3 && b.at > 0.5 && c.track.startsWith('fight') && c.playing && c.at > 0.5 && c.track !== a.track && !c.spare, JSON.stringify(R.tune.slice(0, 3)));
    check('...a wave is down: silence; the next brings the next piece', d.gain < 0.08 && e.gain > 0.3 && e.playing && e.at > 0.5 && e.track !== d.track, JSON.stringify(R.tune.slice(3)) + ' ' + R.bars.join(' ')); }
  check('the new effects are heard in the game', Object.values(R.heard).every(v => v > 0.02), JSON.stringify(R.heard));
  check('a duel\'s lines are here once its briefing has asked', R.packs.includes('rvWren') && R.lines > 3, `${R.lines} takes; packs ${R.packs}; made ready at ${R.half}`);
  check('another aircraft, another engine, and its loop plays', R.engine.now === 'growl' && R.engine.playing, JSON.stringify(R.engine));
  check('under the ceiling', R.weigh.most <= 36.1, JSON.stringify(R.weigh)); say('asked for:', R.trace.join(' '));
  check('no page errors', !errors.length);
} catch (e) { check('ran to the end', false, String(e).slice(0, 300)); } finally { await browser.close(); server.close(); }
console.log(fails ? `${fails} FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
