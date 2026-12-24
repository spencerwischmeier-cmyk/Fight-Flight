// Opens the hangar in headless Chrome: looks at every paint scheme on the jet, the screen at phone sizes, then
// works it by touch on the real page (choose, try on, buy, record, back, fly). Slow here: run it sparingly.
// usage: flock /tmp/chrome.lock node tools/hangartest.chrome.mjs [looks|flow|all]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const what = process.argv[2] ?? 'all';
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function newPage(w, h) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
    if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
    req.continue();
  });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
  return page;
}

// ---- looks: single frames through the test hook in main.js, so nothing has to run in real time
if (what !== 'flow') {
  const page = await newPage(640, 360);
  await page.goto(`${base}?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  const ids = await page.evaluate(async () => { const m = await import('./src/paint.js'); window.__paints = m.PAINTS; return m.PAINTS.map(p => p.id); });
  // every scheme from above and from below
  for (const id of ids) {
    for (const [name, orbit] of [['top', 2.45], ['under', -2.62]]) {
      const ms = await page.evaluate((id, orbit) => {
        const t = performance.now(), F = window.__flight;
        F.game.jet.setPaint(window.__paints.find(p => p.id === id));
        const paintMs = performance.now() - t;
        F.still({ w: 640, h: 360, cam: 'orbit', orbit, dist: 25, height: 2 });
        return Math.round(paintMs);
      }, id, orbit);
      await (await page.$('#view')).screenshot({ path: `shots/paint-${id}-${name}.png` });
      if (name === 'top') console.log(`painted ${id} in ${ms} ms`);
    }
  }
  // an enemy beside the player in the boldest scheme: it must still be the sand-coloured grey it always was
  await page.evaluate(() => window.__flight.still({ w: 640, h: 360, cam: 'chase', enemies: [[14, 2, 30, 0, 'extend']] }));
  await (await page.$('#view')).screenshot({ path: 'shots/paint-enemy.png' });
  const same = await page.evaluate(() => { const g = window.__flight.game; return g.combat.enemyMesh.material.map === g.jet.paint.map && g.jet.skin.map !== g.jet.paint.map; });
  check('enemy jets keep the plain sheet while the player wears another', same);
  // the hangar screen at phone sizes
  await page.evaluate(() => { const g = window.__flight.game; g.progress.wipe(); g.progress.earn(1800, 'test'); g.progress.kill(1, 'gun'); g.jet.setPaint(window.__paints[0]); });
  for (const [name, w, h] of [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.evaluate((w, h) => { const g = window.__flight.game; g.hangar.close(); g.hangar.open({ snap: true }); window.__flight.still({ w, h, cam: 'orbit', orbit: 2.45 }); }, w, h);
    await page.screenshot({ path: `shots/hangar-${name}-paint.png` });
    const box = await page.evaluate(() => {
      const r = document.querySelector('#hangar .sheet').getBoundingClientRect(), small = [];
      for (const b of document.querySelectorAll('#hangar button')) { const q = b.getBoundingClientRect(); if (q.width && (q.width < 43.5 || q.height < 43.5)) small.push(`${b.id || b.dataset.paint || b.dataset.medal || b.textContent} ${Math.round(q.width)}x${Math.round(q.height)}`); }
      const body = document.querySelector('#hg-paint');
      return { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), small, scrolls: body.scrollHeight - body.clientHeight, focus: document.activeElement?.dataset?.paint ?? document.activeElement?.id };
    });
    check(`${name}: buttons are at least 44 px and the paint tab fits`, box.small.length === 0 && box.scrolls <= 0, JSON.stringify(box));
    await page.evaluate(() => { document.querySelector('[data-paint="night"]').click(); document.querySelector('[data-hg-tab="record"]').click(); document.querySelector('[data-medal="gun-kill"]').click(); });
    await page.screenshot({ path: `shots/hangar-${name}-record.png` });
    const rec = await page.evaluate(() => { const body = document.querySelector('#hg-record'); return { scrolls: body.scrollHeight - body.clientHeight, info: document.querySelector('#hg-medal-info').textContent, worn: window.__flight.game.jet.paintId }; });
    check(`${name}: the record tab fits`, rec.scrolls <= 0, JSON.stringify(rec));
  }
  await page.close();
}

// ---- flow: the real page, worked by touch
if (what !== 'looks') {
  const page = await newPage(844, 390);
  const tap = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
  const state = () => page.evaluate(() => {
    const g = window.__game, p = g.progress, v = g.camera.view;
    return { open: !document.getElementById('hangar').hidden, start: !document.getElementById('start').hidden, flying: document.body.classList.contains('flying'), worn: g.jet.paintId, chosen: p.selected.paint,
      credits: p.credits, owned: p.owned.paints.join(), buy: document.getElementById('hg-buy').hidden ? 'hidden' : document.getElementById('hg-buy').textContent + (document.getElementById('hg-buy').disabled ? ' (off)' : ''),
      slid: !!(v && v.enabled), toast: document.getElementById('toast').textContent, saved: localStorage.getItem('sft-pilot'), focus: document.activeElement?.dataset?.paint ?? document.activeElement?.id ?? '' };
  });
  await page.goto(`${base}?nosw=1&q=smooth`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  await sleep(600);
  await page.screenshot({ path: 'shots/flow-1-title.jpg', type: 'jpeg', quality: 86 });
  let s = await state();
  check('the title screen shows the Hangar button', await page.evaluate(() => !document.getElementById('hangar-open').hidden) && s.start && !s.open);
  await tap('#hangar-open'); s = await state();
  check('Hangar opens over the title screen', s.open && !s.start && s.focus === 'grey', JSON.stringify({ ...s, saved: undefined }));
  await tap('[data-paint="storm"]'); s = await state();
  check('tapping a free scheme puts it on and saves it', s.worn === 'storm' && s.chosen === 'storm' && JSON.parse(s.saved).selected.paint === 'storm', `${s.worn} ${s.chosen}`);
  await tap('[data-paint="night"]'); s = await state();
  check('tapping a locked scheme tries it on but does not choose it', s.worn === 'night' && s.chosen === 'storm' && /Need 1,500 more \(off\)/.test(s.buy), `${s.worn} ${s.chosen} ${s.buy}`);
  await page.evaluate(() => window.__game.progress.earn(2000, 'test')); await sleep(200); s = await state();
  check('with the credits, it can be bought', s.buy === 'Buy for 1,500', s.buy);
  await sleep(2500);
  await page.screenshot({ path: 'shots/flow-2-hangar.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-buy'); s = await state();
  check('buying takes the credits and puts the paint on', s.credits === 500 && s.chosen === 'night' && s.worn === 'night' && s.buy === 'hidden' && s.focus === 'night', JSON.stringify({ ...s, saved: undefined }));
  await tap('[data-paint="display"]'); await tap('[data-hg-tab="record"]'); await tap('[data-medal="new-colours"]');
  await sleep(2200); s = await state();
  check('the medal for buying paint is announced', /Medal earned: New colours/.test(s.toast), s.toast);
  await page.screenshot({ path: 'shots/flow-3-record.jpg', type: 'jpeg', quality: 86 });
  await tap('#hg-back'); s = await state();
  check('Back returns to the title screen, wearing the paint that is owned', !s.open && s.start && s.worn === 'night' && s.focus === 'hangar-open', JSON.stringify({ ...s, saved: undefined }));
  await page.keyboard.press('Enter'); await sleep(400); s = await state();
  check('Enter on the Hangar button opens the hangar and does not start a flight', s.open && !s.flying && !s.start);
  await page.keyboard.press('Escape'); await sleep(400); s = await state();
  check('Escape goes back', !s.open && s.start);
  await sleep(2500);
  await tap('#fly'); await sleep(1500); s = await state();
  check('Fly still starts the game, with the picture back in the middle', s.flying && !s.open && !s.slid, JSON.stringify({ flying: s.flying, slid: s.slid }));
  await page.evaluate(() => { const c = window.__game.combat; c.onEvent('kill', 1, 'gun'); c.onEvent('kill', 0, 'missile'); c.onEvent('clear'); });
  await sleep(2400); s = await state();
  check('kills in flight pay credits and earn medals', s.credits === 500 + 150 + 100 + 150 && /Medal earned/.test(s.toast) && JSON.parse(s.saved).stats.gunKills === 1, `${s.credits} "${s.toast}"`);
  await page.screenshot({ path: 'shots/flow-4-fly.jpg', type: 'jpeg', quality: 86 });
  await page.evaluate(() => window.__game.end()); await sleep(400);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
  s = await state();
  check('after a restart the paint and the record are still there', s.worn === 'night' && s.chosen === 'night' && s.credits === 900 && s.owned === 'grey,storm,night', JSON.stringify({ worn: s.worn, credits: s.credits, owned: s.owned }));
  await page.close();
}

console.log('errors:', errors);
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
