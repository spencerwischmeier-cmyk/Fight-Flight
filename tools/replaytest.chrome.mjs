// The replay on the real page: a mission flown (its time run through quickly, not waited for), the debrief's button, the
// cameras, leaving, and the free-flight card's button. Pictures go to shots/replay-*.jpg.
// usage: node tools/replaytest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const began = Date.now(), sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&nowarm=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 100000 });
  // fly by itself for a while, with no pictures: the same steps main.js takes, one after another
  await page.evaluate(async () => {
    const { emit } = await import('./src/game.js'), G = window.__game, dt = 1 / 60;
    window.fly = (secs, done) => {
      const f = G.flight, C = G.combat, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, inp = { ...still };
      let t = 0;
      for (; t < secs && G.started && !done?.(); t += dt) {
        Object.assign(inp, still); C.player.damage = Math.min(C.player.damage, 40);
        if (!C.target?.alive) C.nextTarget();
        const g = C.target;
        if (g) {
          const v = g.pos.clone().sub(f.pos), d = v.length();
          inp.x = Math.max(-1, Math.min(1, Math.atan2(v.dot(f.right), v.dot(f.forward)) * 3)); inp.y = Math.max(-1, Math.min(1, Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / d))) * 3));
          if (d > 2500) inp.boost = 1;
          if (C.locked) C.fireMissile();
        }
        f.update(dt, C.player.dead ? still : inp);
        if (f.shift.lengthSq() > 0) C.shift(f.shift);
        C.update(dt, inp, C.now + dt); emit('tick', dt, inp, C.now);
      }
      return { t: Math.round(t), kills: C.player.kills, started: G.started };
    };
  });
  const flown = await page.evaluate(() => { const G = window.__game; G.missions.start('last-light'); return window.fly(420); });
  await sleep(1500);
  const seen = await page.evaluate(() => { const b = document.getElementById('db-replay'), r = b.getBoundingClientRect(); return { debrief: !document.getElementById('mission-debrief').hidden, shown: !b.hidden && r.width > 60 && r.height >= 44, bottom: Math.round(r.bottom), h: innerHeight, n: window.__game.replay.moments.length }; });
  check('the debrief offers the replay', seen.debrief && seen.shown, JSON.stringify({ flown, seen }));
  await page.screenshot({ path: 'shots/replay-debrief.jpg', type: 'jpeg', quality: 80 });
  await page.evaluate(() => document.getElementById('db-replay').click());
  await sleep(400);
  const open = await page.evaluate(() => { const G = window.__game, R = G.replay; return { on: R.on, sky: G.scenery.sky, moments: R.moments.length, len: +(R.to - R.from).toFixed(1), panel: G.nav.panel?.id, debrief: document.getElementById('mission-debrief').getBoundingClientRect().width }; });
  check('it plays, over everything else', open.on && open.debrief === 0, JSON.stringify(open));
  // hold the recording all but still while each picture is drawn (the clouds take a few frames)
  await page.evaluate(() => { const R = window.__game.replay, step = R.step; R.step = dt => step.call(R, Math.min(dt, 0.002)); window.stage = (view, ahead, on) => {
    const m = R.moments.filter(x => x.missile >= 0 && x.launch > R.from + 3).at(-1) ?? R.moments.at(-1);
    if (view === 'missile') R._seek(m.t - ahead);
    else if (view === 'target') R._seek(m.t + 0.06);
    else { R._seek(m.t - 9 + ahead); R.moment = null; R._cut(view, R.t + 60); }
    for (let i = 0; i < on * 60; i++) { step.call(R, 1 / 60); window.__game.combat.shift(window.__game.flight.shift); R.run(); }
    return { view: R.view, t: +(R.t - R.from).toFixed(1), kind: window.__game.combat.enemies[m.slot]?.kind };
  }; });
  for (const [name, view, ahead, on] of [['low', 'low', 0, 1], ['fly', 'fly', 0, 1.2], ['side', 'side', 1, 1], ['lead', 'lead', 3, 1], ['missile', 'missile', 0.9, 0.1], ['target', 'target', 0, 0.9]]) {
    const s = await page.evaluate((v, a, o) => window.stage(v, a, o), view, ahead, on);
    await page.evaluate(() => new Promise(r => { let n = 0; const f = () => (++n > 7 ? r() : requestAnimationFrame(f)); f(); }));
    console.log(name, JSON.stringify(s));
    await page.screenshot({ path: `shots/replay-${name}.jpg`, type: 'jpeg', quality: 84 });
  }
  await page.evaluate(() => document.getElementById('rp-back').click());
  await sleep(500);
  const back = await page.evaluate(() => { const G = window.__game; return { on: G.replay.on, sky: G.scenery.sky, debrief: document.getElementById('mission-debrief').getBoundingClientRect().width > 100, tidy: G.combat.enemies.every(e => !e.alive), body: document.body.className }; });
  check('Back is back at the debrief, with the sky clear', !back.on && back.debrief && back.tidy, JSON.stringify(back));
  // a free flight, held upright
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluate(() => { document.getElementById('db-menu').click(); });
  await sleep(900);
  const free = await page.evaluate(() => { const G = window.__game; G.begin(); const r = window.fly(40); G.end(); return r; });
  await sleep(700);
  const card = await page.evaluate(() => { const b = document.getElementById('so-replay'), r = b.getBoundingClientRect(); return { shown: !b.hidden && r.width > 60 && r.height >= 44, left: Math.round(r.left), right: Math.round(r.right) }; });
  check('so does the free-flight card', card.shown && card.left >= 0 && card.right <= 390, JSON.stringify({ free, card }));
  await page.screenshot({ path: 'shots/replay-card.jpg', type: 'jpeg', quality: 80 });
  await page.evaluate(() => document.getElementById('so-replay').click());
  await page.evaluate(() => { const R = window.__game.replay; window.stage('low', 0, 1); });
  await sleep(2500);
  await page.screenshot({ path: 'shots/replay-upright.jpg', type: 'jpeg', quality: 80 });
  check('it runs upright too', await page.evaluate(() => window.__game.replay.on));
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
console.log(`errors: ${errors}, ${Math.round((Date.now() - began) / 1000)} s`);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
