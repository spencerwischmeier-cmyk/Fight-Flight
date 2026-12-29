// The hologram table on the real page (src/briefing-table.js): it comes up for a campaign briefing and goes with it, follows the lines, can be
// skipped, replayed and turned by hand, stands as it was left after choosing an aircraft; and every mission's facts fit beside it, at three sizes.
// PICS=<folder> before it: first a dozen pictures of it as the page has it, words and all.
// usage: flock -w 300 /tmp/chrome.lock node tools/briefingtest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 240000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let errors = 0, fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 500)); });
page.on('console', m => { if (m.type() === 'error' && !/404|GPU stall|ERR_/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries('last-light harrow-watch wasp-season salt-road midnight-hold cold-morning long-shadows slow-freight low-tide nightwharf needles-eye long-arms ironwake hard-frost rival-magpie rival-tollgate rival-wren rival-lamplighter rival-daybreak rival-oldseven long-swell small-light following-sea lights-out evensong'.split(' ').map(id => [id, { cleared: true, rank: 'A', score: 4000, time: 190 }]))));
  localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
  window.__pads = [null]; navigator.getGamepads = () => window.__pads;
  window.__press = async (i, ms = 140) => { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), p = { connected: true, mapping: 'standard', id: 'test pad', index: 0, axes: [0, 0, 0, 0], buttons: b, timestamp: performance.now() }; window.__pads = [p]; await new Promise(r => setTimeout(r, 120)); b[i] = { pressed: true, touched: true, value: 1 }; p.timestamp = performance.now(); await new Promise(r => setTimeout(r, ms)); b[i] = { pressed: false, touched: false, value: 0 }; await new Promise(r => setTimeout(r, 120)); };
});
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
await page.waitForFunction('window.__game?.menus?.honours', { timeout: 60000 }).then(() => page.evaluate(() => { const H = window.__game.menus.honours; H.off = true; if (H.up) H.shut(); })).catch(() => {});          // (what was won has a page before the main menu: not here)
const up = () => page.evaluate(() => ['front', 'start', 'free', 'pick', 'mission', 'hangar'].filter(id => { const e = document.getElementById(id); return !e.hidden && getComputedStyle(e).visibility !== 'hidden'; }).join(' '));
const tap = async sel => { const h = await page.$(sel); if (!h) throw new Error(`no ${sel}`); await h.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await sleep(120); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const text = sel => page.$eval(sel, e => e.textContent.trim());
const press = async (i, n = 1) => { for (let k = 0; k < n; k++) await page.evaluate(b => window.__press(b), i); await sleep(250); };
// Every button that shows is at least 44 px each way and on the screen (one in a strip or list that slides may run off its end), and none lies over another.
const fits = async (what, box) => {
  for (const [w, h] of [[844, 390], [667, 375], [390, 844]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(700);
    const bad = await page.evaluate(sel => {
      const out = [], W = innerWidth, H = innerHeight, all = [...document.querySelectorAll(`${sel} button`)].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => ({ b, r: b.getBoundingClientRect(), slides: b.closest('.strip,.m-rows') }));
      for (const { b, r, slides } of all) {
        const name = b.id || b.textContent.trim().slice(0, 18);
        if (r.height < 43.5 || r.width < 43.5) out.push(`${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (!slides && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) out.push(`${name} off the screen ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)}`);
        if (!slides && b.scrollWidth > b.clientWidth + 2) out.push(`${name}: its words are wider than it is`);
      }
      const still = all.filter(x => !x.slides);
      for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const a = still[i].r, c = still[j].r; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(`${still[i].b.id} over ${still[j].b.id}`); }
      if (document.scrollingElement.scrollHeight > H + 1) out.push('the page scrolls');
      for (const s of document.querySelectorAll(`${sel} :is(.strip,.m-rows)`)) { const r = s.getBoundingClientRect(); if (r.width && (r.bottom > H + 1 || r.right > W + 1)) out.push(`${s.id} runs off`); }
      return out;
    }, box);
    check(`${what} fits ${w}x${h}`, !bad.length, bad.join('; '));
  }
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(500);
};
// ---- it comes, and goes
await tap('#front-go'); await page.waitForFunction('!!window.__game.table', { timeout: 60000 });
const T = f => page.evaluate(`(t => (${f}))(window.__game.table)`), run = s => page.evaluate(n => { const t = window.__game.table; for (let i = 0; i < n * 20; i++) t.step(0.05); }, s);
if (process.env.PICS) {
  fs.mkdirSync(process.env.PICS, { recursive: true }); const t0 = Date.now();
  for (const [id, t, w, h, intel] of [['cold-morning', 7, 844, 390], ['cold-morning', 17, 844, 390], ['harrow-watch', 9, 844, 390], ['harrow-watch', 24, 844, 390], ['salt-road', 14, 667, 375], ['needles-eye', 12, 844, 390], ['nightwharf', 19, 844, 390], ['rival-magpie', 12, 667, 375], ['daily', 14, 844, 390], ['low-tide', 19, 390, 844], ['rival-wren', 16, 390, 844], ['daily', 16, 667, 375, 1]]) {
    if (Date.now() - t0 > 170000) { console.log('no time for', id, w); continue; }
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const ms = await page.evaluate(async (id, t, intel) => {
      const G = window.__game, T = G.table, frame = () => new Promise(r => requestAnimationFrame(() => r())); if (!document.getElementById('mission-brief').hidden) document.getElementById('br-back').click(); G.missions.brief(id, true); for (let k = 0; k < 8 && !T.on; k++) await frame(); await frame();
      const a = performance.now(); let n = 0; for (let s = 0; s < t; s += 0.05) { T.step(0.05); T.aim(); T.label(0.05); n++; } const b = (performance.now() - a) / n; if (intel) document.querySelector('#br-tabs [data-br="intel"]').click(); await frame(); await frame(); return b;
    }, id, t, !!intel);
    await page.screenshot({ path: path.join(process.env.PICS, `${id}-${t}-${w}.png`) }); console.log(id, w, `${ms.toFixed(2)} ms of script a frame`, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await page.evaluate(() => { document.querySelector('#br-tabs [data-br="plan"]').click(); document.getElementById('br-back').click(); document.getElementById('mission-close').click(); }); await sleep(600);
}
await tap('#campaign'); if (await page.$eval('#mission-acts', e => !e.hidden)) { await tap('#ac-row [aria-pressed="true"]'); await page.waitForSelector('[data-mission="harrow-watch"]', { visible: true, timeout: 30000 }).catch(() => {}); } await tap('[data-mission="harrow-watch"]'); if (await page.$eval('#mission-brief', e => e.hidden)) await tap('[data-mission="harrow-watch"]');
await page.waitForFunction('window.__game.table.on', { timeout: 20000 }).catch(() => {});
check('a campaign briefing brings up the table', await T('t.on') && await page.evaluate(() => document.body.classList.contains('holo')));
check('with nothing on it yet', await T('t.marks') === 0, await T('t.marks'));
await page.waitForFunction('window.__game.table.line === 0 && window.__game.table.marks > 0', { timeout: 60000 }).catch(() => {});
check('the first line begins, and what it speaks of comes up', await T('t.line') === 0 && await T('t.marks') > 0, `${await T('t.line')} ${await T('t.marks')}`);
await page.waitForFunction('document.getElementById("br-cap").textContent.length > 12', { timeout: 20000 }).catch(() => {});
check('its words write themselves', /^Sundial to/.test(await text('#br-cap')), await text('#br-cap'));
check('the names stand on the table', (await page.$$eval('#holo-tags b', l => l.map(b => b.textContent))).includes('Harrow base'));
await page.waitForFunction('window.__game.table.over', { timeout: 120000 }).catch(() => {});
check('it goes on by itself to the end', await T('t.over') && await T('t.line') === 1, `${await T('t.line')} over ${await T('t.over')}`);
check('and every objective is up', await page.$$eval('#br-plan li', l => l.length > 0 && l.every(e => !e.classList.contains('wait'))));
const n = await T('t.marks'); await tap('#br-skip');
check('Replay begins it again', !(await T('t.over')) && await T('t.marks') < n);
await tap('#br-skip'); check('and Skip ends it, with all of it there', await T('t.over') && await T('t.marks') === n, `${await T('t.marks')} of ${n}`);
const yaw = await T('t.hand.yaw'); await page.touchscreen.touchStart(560, 170); for (let k = 1; k < 8; k++) await page.touchscreen.touchMove(560 - k * 20, 170); await page.touchscreen.touchEnd(); await sleep(200);
check('a finger turns it', Math.abs(await T('t.hand.yaw') - yaw) > 20, `${yaw} ${await T('t.hand.yaw')}`);
await tap('#br-plan li:nth-child(2)'); check('a tap on an objective takes the eye there', await T('t.pick && t.pick.i') === 1 && await page.$eval('#br-plan li:nth-child(2)', e => e.classList.contains('on'))); await sleep(500); await tap('#br-plan li:nth-child(2)'); check('and another lets it go', !(await T('t.pick && 1')));
await tap('#br-tabs [data-br="intel"]'); check('Intel has what is known', (await page.$eval('#br-expect', e => e.offsetHeight)) > 10 && await page.$eval('#br-plan', e => e.offsetHeight) === 0); await tap('#br-tabs [data-br="plan"]');
await tap('#br-next'); await sleep(1200); await page.waitForFunction('!window.__game.table.on', { timeout: 9000 }).catch(() => {}); check('choosing an aircraft puts it away', !(await T('t.on')) && await T('t.marks') === 0);
await tap('#pk-back'); await page.waitForFunction('window.__game.table.on', { timeout: 20000 }).catch(() => {}); await sleep(300);
check('and Back finds it as it was left', await T('t.over') && await T('t.marks') === n, `${await T('t.over')} ${await T('t.marks')}`);
// ---- every mission, at every size: its facts whole beside the table, nothing over anything
const ids = await page.evaluate(() => { const m = window.__game.missions; return [...m.list, ...m.extras].map(x => x.id); });
check('fourteen missions, nineteen with the second act, twenty with White Water', [14, 19, 20].includes(ids.length), ids.length); ids.push('rival-magpie', 'rival-tollgate', 'rival-wren', 'rival-lamplighter', 'rival-daybreak', 'rival-oldseven', 'daily');
for (const [w, h] of [[844, 390], [667, 375], [390, 844]]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(600); const bad = [];
  for (const id of ids) {
    await page.evaluate(id => { document.getElementById('br-back').click(); window.__game.missions.brief(id, true); }, id); await page.waitForFunction('window.__game.table.on', { timeout: 20000 }).catch(() => bad.push(`${id}: no table`)); await sleep(150);
    bad.push(...await page.evaluate(id => {
      window.__game.table.finish(); const out = [], f = document.getElementById('br-facts'), sheet = document.getElementById('mission-brief'), cap = document.getElementById('br-cap').getBoundingClientRect();
      for (const tab of ['plan', 'intel']) { sheet.dataset.tab = tab; if (f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 2) out.push(`${id} ${tab}: ${f.scrollHeight - f.clientHeight} px too tall, ${f.scrollWidth - f.clientWidth} too wide`); }
      sheet.dataset.tab = 'plan'; const R = q => document.querySelector(q).getBoundingClientRect(), own = ['#br-back', '#br-tabs', '#br-skip', '#br-launch', '#br-next'].map(R).filter(r => r.width), up = innerHeight > innerWidth, btn = { top: Math.min(...own.map(r => r.top)), bottom: Math.max(...own.map(r => r.bottom)) }, name = document.getElementById('br-name');
      if (cap.bottom > btn.top + 1) out.push(`${id}: the words reach the buttons`); own.forEach((a, i) => own.slice(i + 1).forEach(b => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`${id}: a button lies on another`); })); if (own.some(r => r.right > innerWidth - 4 || r.left < 4)) out.push(`${id}: a button runs off`); if (!up && f.getBoundingClientRect().bottom > cap.top + 1) out.push(`${id}: the objectives reach the words`); if (btn.bottom > innerHeight + 0.5) out.push(`${id}: the buttons run off`); if (name.scrollWidth > innerWidth - 24) out.push(`${id}: its name runs off`); if (document.getElementById('br-cap').scrollHeight > cap.height + 1) out.push(`${id}: words cut`);
      return out;
    }, id));
  }
  check(`every briefing fits ${w}x${h}`, !bad.length, bad.join('; ')); await fits(`a briefing over the table`, '#mission-brief'); await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
}
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(400);
await page.evaluate(() => { document.getElementById('br-back').click(); }); await sleep(400); check('the list puts it away', !(await T('t.on')) && !(await page.evaluate(() => document.body.classList.contains('holo'))));
await page.evaluate(() => window.__game.missions.brief('daily', true)); await sleep(900); check('the daily sortie has the table too, and says its rule', await T('t.on') && await page.$eval('#br-more .rule', e => e.offsetHeight > 0 && e.textContent.length > 4));
await page.evaluate(() => { document.getElementById('br-back').click(); window.__game.missions.brief('rival-magpie', true); }); await sleep(900); check('a rival his badge', await T('t.on') && await page.$eval('#br-more svg', e => e.getBoundingClientRect().height > 30).catch(() => false));
await page.evaluate(() => { document.getElementById('br-back').click(); window.__game.missions.brief('salt-road', true); }); await sleep(900); await tap('#br-launch'); await sleep(1500);
check('Launch flies it, and the table is gone', await page.evaluate(() => window.__game.started && window.__game.missions.current?.id === 'salt-road' && !window.__game.table.on && !document.body.classList.contains('holo')));
console.log(`${fails} fail, page errors: ${errors}`);
await browser.close(); server.close(); process.exit(fails || errors ? 1 : 0);
