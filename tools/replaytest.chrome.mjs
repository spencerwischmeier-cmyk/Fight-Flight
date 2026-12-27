// The replay, the kill camera and photo mode's shutter on the real page: a mission flown (its time run through quickly, not
// waited for), the debrief's button, the cameras, leaving, the free-flight card's button; a kill seen from the missile; a
// picture taken; and whether the new buttons and the Settings row fit. Pictures go to shots/replay-*.jpg.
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
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&q=smooth&nowarm=1`, { waitUntil: 'load' });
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
    // (the kill with the least cloud about it)
    let m = null, best = 1e9;
    for (const x of R.moments) if (x.missile >= 0 && x.launch > R.from + 3) { R._seek(x.t - 0.6); const e = window.__game.combat.enemies[x.slot], c = window.__game.world.cloudBetween(window.__game.flight.pos, e.pos); if (c < best) { best = c; m = x; } }
    m ??= R.moments.at(-1);
    if (view === 'missile') R._seek(m.t - ahead);
    else if (view === 'target') R._seek(m.t + 0.06);
    else { R._seek(m.t - 9 + ahead); R.moment = null; R._cut(view, R.t + 60); }
    for (let i = 0; i < on * 60; i++) { step.call(R, 1 / 60); window.__game.combat.shift(window.__game.flight.shift); R.run(); }
    return { view: R.view, t: +(R.t - R.from).toFixed(1), kind: window.__game.combat.enemies[m.slot]?.kind };
  }; });
  for (const [name, view, ahead, on] of [['low', 'low', 0, 1], ['fly', 'fly', 0, 1.2], ['missile', 'missile', 0.45, 0.05], ['target', 'target', 0, 0.9]]) {
    const s = await page.evaluate((v, a, o) => window.stage(v, a, o), view, ahead, on);
    await page.evaluate(() => new Promise(r => { let n = 0; const f = () => (++n > 7 ? r() : requestAnimationFrame(f)); f(); }));
    console.log(name, JSON.stringify(s));
    await page.screenshot({ path: `shots/replay-${name}.jpg`, type: 'jpeg', quality: 84 });
  }
  const fit = (w, h, sel) => page.evaluate((sel, w, h) => { const out = []; for (const b of document.querySelectorAll(sel)) { const r = b.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > w + 0.5 || r.top < 0 || r.bottom > h + 0.5 || r.height < 43.5)) out.push(b.id || b.textContent); } return out; }, sel, w, h);
  const size = async (w, h) => { await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(700); };
  await page.evaluate(() => document.getElementById('rp-back').click());
  await sleep(500);
  const back = await page.evaluate(() => { const G = window.__game; return { on: G.replay.on, sky: G.scenery.sky, debrief: document.getElementById('mission-debrief').getBoundingClientRect().width > 100, tidy: G.combat.enemies.every(e => !e.alive), body: document.body.className }; });
  check('Back is back at the debrief, with the sky clear', !back.on && back.debrief && back.tidy, JSON.stringify(back));
  await size(667, 375); await page.evaluate(() => { document.getElementById('db-from').hidden = false; });
  const small = await fit(667, 375, '#mission-debrief button'); check('the debrief\'s six buttons fit the smallest phone', !small.length, small.join(', '));
  await page.screenshot({ path: 'shots/replay-debrief667.jpg', type: 'jpeg', quality: 80 });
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
  check('it runs upright too', await page.evaluate(() => window.__game.replay.on) && !(await fit(390, 844, '#replay button')).length);
  await page.evaluate(() => document.getElementById('rp-back').click());
  // the kill camera: an ace put in front of the jet, one hit from the end
  await size(844, 390);
  const cut = await page.evaluate(() => {
    const G = window.__game, C = G.combat, f = G.flight; G.begin(); C.setEnabled(false); G.killcam.wanted = true; f.pos.y = 5200; f.levelOut();
    const [e] = C.spawn(1, { kind: 'ace', hold: 999 }); e.pos.copy(f.pos).addScaledVector(f.forward, 2200); e.fwd.copy(f.forward); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.hp = 30; e.k = { ...e.k, spoof: 0, evade: false };
    C._launch(f.pos.clone().addScaledVector(f.forward, 12), f.forward, 400, e, true);
    window.fly(6, () => G.killcam.on);
    const K = G.killcam, tick = K.tick; K.tick = dt => tick.call(K, Math.min(dt, 0.001)); C.missiles.forEach(m => { if (m.alive) m.max = m.speed; });
    return { on: K.on, view: G.rig.mode, body: document.body.className };
  });
  check('a kill is seen from the missile', cut.on && cut.body.includes('killcam'), JSON.stringify(cut));
  await page.screenshot({ path: 'shots/replay-killcam.jpg', type: 'jpeg', quality: 84 });
  const over = await page.evaluate(() => { const G = window.__game; delete G.killcam.tick; window.fly(4, () => !G.killcam.on); return { on: G.killcam.on, body: document.body.className, kills: G.combat.player.kills }; });
  check('and the picture comes back', !over.on && !over.body.includes('killcam'), JSON.stringify(over));
  // photo mode: the round button takes a picture
  const shot = await page.evaluate(async () => {
    const G = window.__game; G.setPaused(true); document.getElementById('photo-open').click(); await new Promise(r => setTimeout(r, 1500));
    let file = null; navigator.canShare = d => !!d.files; navigator.share = async d => { file = d.files[0]; };
    const came = await G.photo.shoot(); if (!file) return { came };
    const b = await createImageBitmap(file), c = new OffscreenCanvas(32, 32), g = c.getContext('2d'); g.drawImage(b, 0, 0, 32, 32);
    const px = g.getImageData(0, 0, 32, 32).data; let lo = 255, hi = 0; for (let i = 0; i < px.length; i += 4) { lo = Math.min(lo, px[i]); hi = Math.max(hi, px[i]); }
    document.getElementById('photo-lines').click();
    return { came, name: file.name, kb: Math.round(file.size / 1024), w: b.width, h: b.height, lo, hi };
  });
  check('the shutter hands over a real picture', shot.came === 'shared' && shot.hi - shot.lo > 20, JSON.stringify(shot));
  await sleep(500);
  check('photo mode fits, held sideways', !(await fit(844, 390, '#photo button')).length); await page.screenshot({ path: 'shots/replay-photo.jpg', type: 'jpeg', quality: 80 });
  await size(390, 844); check('and upright', !(await fit(390, 844, '#photo button')).length); await page.screenshot({ path: 'shots/replay-photo-up.jpg', type: 'jpeg', quality: 80 });
  // Settings: the new row, on the title screen only
  await page.evaluate(() => { document.getElementById('photo-back').click(); });
  const inPause = await page.evaluate(() => document.getElementById('row-killcam').getBoundingClientRect().height);
  await page.evaluate(() => { window.__game.end(); document.getElementById('settings-open').click(); }); await sleep(400); await page.evaluate(() => { document.querySelector('[data-set-tab="picture"]').click(); });
  for (const [w, h] of [[390, 844], [667, 375], [844, 390]]) {
    await size(w, h);
    const r = await page.evaluate(() => { const m = document.getElementById('menu'); return { row: document.getElementById('row-killcam').getBoundingClientRect().height, over: m.scrollHeight - m.clientHeight, wide: Math.round(m.querySelector('.sheet').getBoundingClientRect().right - innerWidth) }; });
    check(`Settings at ${w}x${h}: the row is there and nothing scrolls`, r.row >= 44 && r.over <= 1 && r.wide <= 0 && inPause === 0, JSON.stringify(r));
    if (w !== 844) await page.screenshot({ path: `shots/replay-settings${w}.jpg`, type: 'jpeg', quality: 80 });
  }
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
console.log(`errors: ${errors}, ${Math.round((Date.now() - began) / 1000)} s`);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
