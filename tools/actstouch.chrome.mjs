// The page of the eight acts under a finger and a controller, on the real page with a chip that draws nothing (tools/blankchip.js): a tap opens a slice and does not go in, the next goes in, a drag that begins on a slice turns from one to
// the next and opens nothing, on its side and upright; Continue is one press from the briefing; an act in the making stays. (through shot.sh) usage: node tools/actstouch.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r)); let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(more)); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--hide-scrollbars', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio'] });
try {
  const page = await browser.newPage(), errs = new Set(); page.on('pageerror', e => errs.add(String(e?.stack ?? e).slice(0, 300))); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(fs.readFileSync(path.join(root, 'tools/blankchip.js'), 'utf8'));
  await page.evaluateOnNewDocument(() => { const c = { cleared: true, rank: 'A', score: 5000, time: 200 }; localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': c, 'harrow-watch': c })); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); });
  await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.menus?.acts', { timeout: 120000 });
  const at = () => page.evaluate(() => ({ act: window.__game.menus.acts.at, page: ['mission-acts', 'mission-list', 'mission-brief'].filter(i => { const e = document.getElementById(i); return e && !e.hidden && !document.getElementById('mission').hidden; }).join(), name: document.getElementById('br-name').textContent }));
  const box = n => page.evaluate(n => { const r = window.__game.menus.acts.slices[n - 1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4, w: r.width, h: r.height }; }, n), tap = async n => { const b = await box(n); await page.touchscreen.tap(b.x, b.y); await sleep(500); };
  const drag = async (from, dx, dy) => { const b = await box(from); await page.touchscreen.touchStart(b.x, b.y); for (let i = 1; i <= 12; i++) { await page.touchscreen.touchMove(b.x + dx * i / 12, b.y + dy * i / 12); await sleep(16); } await page.touchscreen.touchEnd(); await sleep(500); };
  await page.evaluate(() => { window.__game.menus.honours && (window.__game.menus.honours.off = true); document.getElementById('front-go').click(); }); await sleep(900);
  for (const [name, w, h] of [['on its side', 844, 390], ['upright', 390, 844], ['the smallest', 667, 375]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await page.evaluate(() => { document.getElementById('mission').hidden = true; document.getElementById('campaign').click(); }); await sleep(600);
    let a = await at(); check(`${name}: Campaign opens on the acts, his own act open`, a.page === 'mission-acts' && a.act === 1, a);
    const thin = await box(5), late = await page.evaluate(() => window.__game.missions.acts.findIndex(a => !a.made) + 1);          // (the first that is still in the making)
    check('   each slice is wide enough for a finger', Math.min(thin.w, thin.h) >= 44, thin);
    await tap(late); a = await at(); check('   a tap opens a slice', a.page === 'mission-acts' && a.act === late, a); await tap(late); a = await at(); check('   one in the making stays', a.page === 'mission-acts' && a.act === late, a); await tap(4); a = await at();
    const up = h > w; await drag(4, up ? 0 : 135, up ? 120 : 0); a = await at(); check('   a drag across turns back two', a.page === 'mission-acts' && a.act === 2, a); await drag(2, up ? 0 : -135, up ? -120 : 0); a = await at(); check('   and the other way, two on', a.page === 'mission-acts' && a.act === 4, a);
    await tap(1); await tap(1); a = await at(); check('   a second tap goes in', a.page === 'mission-list', a); await page.evaluate(() => document.getElementById('mission-close').click()); await sleep(400); a = await at(); check('   Back is the acts', a.page === 'mission-acts' && a.act === 1, a);
    const go = await page.evaluate(() => { const r = document.getElementById('ac-go').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.touchscreen.tap(...go); await sleep(700); a = await at(); check('   Continue is his next briefing', a.page === 'mission-brief' && a.name === 'Wasp Season', a);
    await page.evaluate(() => document.getElementById('br-back').click()); await sleep(400); a = await at(); check('   and Back from it the acts', a.page === 'mission-acts', a);
  }
  if (errs.size) { bad++; console.log('errors:', [...errs].slice(0, 4).join('\n')); }
} catch (e) { bad++; console.log(String(e?.stack ?? e).slice(0, 500)); }
await browser.close(); server.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
