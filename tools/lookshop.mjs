// The paint shop in the real hangar, in headless Chrome: its pages at three phone sizes (everything on screen, 44 px,
// no page errors), how long a tap takes, and new schemes on several aircraft under the showroom's lights.
// usage: flock -w 300 /tmp/chrome.lock node tools/lookshop.mjs [pages] [marks] [coats '[["sf26","saltpan"],["vg31","0.9.20.3.2.7.2.1"]]']
// Pictures: shots/shop-<size>-<part>.png and shots/coat-<aircraft>-<n>.png
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), want = process.argv.slice(2), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let bad = 0; const check = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const page = await browser.newPage();
page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 500)); });
page.on('console', m => { const t = m.text(); if (['error', 'warn'].includes(m.type()) && !/404|GPU stall|ERR_|readback/.test(t)) console.log(`[${m.type()}]`, t.slice(0, 300)); });
try {
  const size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await size(844, 390);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 300000 });
  const draw = () => page.evaluate(() => { const g = window.__flight.game; window.__flight.still({ w: innerWidth, h: innerHeight, cam: 'orbit', orbit: g.rig.orbit, dt: 0.05 }); });
  await page.evaluate(() => { const g = window.__flight.game; window.G = g; g.hangar.open({ tab: 'paint', snap: true }); });
  if (!want.length || want.includes('pages')) {
    for (const [name, w, h] of [['land', 844, 390], ['small', 667, 375], ['port', 390, 844]]) {
      await size(w, h);
      const fits = () => page.evaluate(() => { const s = document.querySelector('#hangar .sheet').getBoundingClientRect(), bs = [...document.querySelectorAll('#hangar .sheet button')].filter(b => b.getClientRects().length), rs = bs.map(b => b.getBoundingClientRect());
        const shop = document.querySelector('#hg-shop'), body = shop && !shop.hidden ? shop : document.querySelector('#hg-paint');
        return { inside: s.top >= 0 && s.bottom <= innerHeight + 0.5 && s.right <= innerWidth + 0.5, small: rs.filter(r => r.width < 43.4 || r.height < 43.4).length, scroll: body.scrollHeight - body.clientHeight, n: bs.length }; });
      const tab = await fits(); check(`${name}: the Paint tab`, tab.inside && !tab.small, JSON.stringify(tab));
      if (name === 'land') { await draw(); await page.screenshot({ path: 'shots/shop-land-tab.png' }); }
      await page.click('#hg-mix');
      if (name === 'land') {
        await page.waitForFunction('!!G.hangar.shop.live?.wear', { timeout: 60000 });
        const ms = await page.evaluate(() => { const out = []; for (const n of [1, 8, 9]) { const t = performance.now(); document.querySelector(`#hg-shop [data-pick="${n}"]`).click(); out.push(Math.round(performance.now() - t)); } return out; });
        console.log('a tap on a colour, ms:', ms.join(' '));
      }
      for (const part of ['main', 'pattern', 'number', 'badge', 'edge']) {
        await page.click(`#hg-shop [data-part="${part}"]`);
        if (part === 'pattern') await page.click('#hg-shop [data-pick="2"]');
        const f = await fits(); check(`${name}: ${part}`, f.inside && !f.small, JSON.stringify(f));
        if (part === 'main' || (part === 'badge' && name !== 'port') || (part === 'pattern' && name === 'land')) { await draw(); await page.screenshot({ path: `shots/shop-${name}-${part}.png` }); }
      }
      await page.click('#hg-shop [data-back]');
      check(`${name}: Done leads back to the tab`, await page.evaluate(() => !document.querySelector('#hg-paint').hidden && document.querySelector('#hg-shop').hidden && !document.querySelector('#hg-back').hidden && G.progress.selected.paint === 'own1' && G.jet.paintId === 'own1' && G.jet.skin.map.userData.sent === true));
    }
  }
  const coats = want.includes('coats') ? JSON.parse(want[want.indexOf('coats') + 1]) : [];
  if (coats.length) await size(620, 390);
  let n = 0;
  for (const [jet, coat, az = 2.45, el = 0.35] of coats) {
    await page.evaluate(async (jet, coat, az, el) => {
      const { paintById } = await import('/src/paint.js'), { decode, schemeOf } = await import('/src/paint-own.js');
      document.querySelector('#hangar .sheet').style.visibility = 'hidden'; document.querySelector('.hg-title').style.display = 'none';
      const s = paintById(coat) ?? schemeOf(decode(coat)); G.jet.setAirframe(jet, s); G.jet.setPaint(s); G.jet.paintNow();
      G.hangar.view.tilt = el; for (let k = 0; k < 2; k++) window.__flight.still({ w: innerWidth, h: innerHeight, cam: 'orbit', orbit: az, dt: 0.05 });
    }, jet, coat, az, el);
    await page.screenshot({ path: `shots/coat-${n++}-${jet}.png` });
  }
  // the marks a flight leaves (round 12): kill marks from a made-up record in the showroom, then damage from the chase view and close by
  if (want.includes('marks')) {
    await page.evaluate(async () => {
      const r = G.progress.record; r.stats.missileKills = 214; r.stats.gunKills = 33; r.stats.gunships = 2;
      for (const id of ['rival-magpie', 'rival-tollgate', 'rival-wren', 'rival-lamplighter', 'rival-oldseven', 'nightwharf', 'long-arms']) r.missions[id] = { cleared: 1, rank: null, score: 0 };
      if (!G.hangar.isOpen && !G.jet.studio) G.hangar.open({ tab: 'paint', snap: true });
    });
    const s = await page.evaluate(async () => { const { paintById } = await import('/src/paint.js'), s = paintById('rival-tollgate'); G.jet.setAirframe('sf26', s); G.jet.setPaint(s); G.jet.paintNow(); document.querySelector('#hangar .sheet').style.visibility = 'hidden'; G.hangar.lookFrom('cockpit', true);
      for (let k = 0; k < 3; k++) window.__flight.still({ w: innerWidth, h: innerHeight, cam: 'orbit', orbit: -1.75, dt: 0.05 }); return [G.jet.tally.shown, G.jet.tally.mesh.visible, G.jet.studio]; });
    check('the kill marks show in the hangar', s[0] === 15 && s[1], s.join()); await page.screenshot({ path: 'shots/marks-hangar.png' });
    await page.evaluate(() => { G.hangar.lookFrom(null); G.hangar.view.zoom = 0; G.hangar.close?.(); G.scenery?.setSky?.('noon'); });
    for (const [name, jet, coat, o] of [['chase', 'sf26', 'grey', { damage: 85 }], ['near', 'sf26', 'grey', { damage: 85, cam: 'orbit', orbit: 2.4, dist: 13 }], ['half', 'st44', 'saltpan', { damage: 55, cam: 'orbit', orbit: 0.7, dist: 14, height: 5 }], ['whole', 'st44', 'saltpan', { damage: 0 }]]) {
      const m = await page.evaluate(async (jet, coat, o) => { const { paintById } = await import('/src/paint.js'), s = paintById(coat); G.jet.setAirframe(jet, s); G.jet.setPaint(s); G.jet.paintNow();
        for (let k = 0; k < 2; k++) window.__flight.still({ w: innerWidth, h: innerHeight, pos: [25600, 2600, 38400], dt: 0.7, ...o });
        const J = G.jet; return [J.hurt.value, J.hurt.wounds.value.filter(w => w.w !== 0).length, J.tally.mesh.visible, G.renderer?.info?.render?.calls ?? window.__flight.renderer.info.render.calls]; }, jet, coat, o);
      check(`damage ${o.damage} in flight, ${name}`, Math.abs(m[0] - o.damage / 100) < 0.01 && (m[1] > 0) === (o.damage > 0) && !(name === 'chase' && m[2]), m.join());
      await page.screenshot({ path: `shots/marks-${name}.png` });
    }
  }
  console.log(bad ? `${bad} failed` : 'all passed');
} finally { await browser.close(); server.close(); }
