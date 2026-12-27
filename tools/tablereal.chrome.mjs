// The hologram table as the player sees it: a briefing opened on the real page (?menus=1), its clock stepped to a moment, a picture taken.
// Besides briefings: {"debrief":"cold-morning","t":10} a mission begun and won with a real flight (tools/tableflights.mjs first) told again; {"more":5} so many seconds more of what is up; {"size":[390,844]} the
// screen turned; {"tap":"#br-plan li:nth-child(2)"} pressed first; {"fall":0.6} the launch, so much of its fall; {"launch":"#br-launch"} the launch itself, pressed and timed.
// usage: timeout 440 node tools/tablereal.chrome.mjs shots/table.jpg '[{"id":"cold-morning","t":9},{"id":"evensong","t":16}, ...]' [columns 2]      env VW, VH (844, 390)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const [out = 'shots/table.jpg', list = '[{"id":"cold-morning","t":9}]', cols = '2'] = process.argv.slice(2), W = +(process.env.VW ?? 844), H = +(process.env.VH ?? 390), root = path.resolve(import.meta.dirname, '..');
fs.mkdirSync('shots', { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(d); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 900000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'] });
const files = [], t0 = Date.now(), sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', `${W}x+2+2`, out]); let errors = 0;
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
const ids = ['last-light', 'harrow-watch', 'wasp-season', 'salt-road', 'midnight-hold', 'cold-morning', 'long-shadows', 'slow-freight', 'low-tide', 'nightwharf', 'long-swell', 'small-light', 'following-sea', 'lights-out', 'evensong', 'rival-magpie', 'rival-tollgate', 'rival-wren', 'rival-lamplighter', 'rival-daybreak'];
await page.evaluateOnNewDocument(l => { localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(l.map(id => [id, { cleared: true, rank: 'A', score: 6000, time: 200 }])))); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); }, ids);
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1&nowarm=1`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.table', { timeout: 390000 }).catch(async e => { console.log('not ready:', await page.evaluate(() => [document.body.className, !!window.__game, !!window.__game?.menus, !!window.__game?.table].join(' ')).catch(() => 'no answer')); throw e; }); await page.keyboard.press('Enter'); console.log('ready', Math.round((Date.now() - t0) / 1000), 's');
const flights = fs.existsSync('shots/flights.json') ? JSON.parse(fs.readFileSync('shots/flights.json', 'utf8')) : {}, said = (...a) => console.log(Math.round((Date.now() - t0) / 1000), 's', ...a);
const pass = t => page.evaluate(async t => { const T = window.__game.table, frame = () => new Promise(r => requestAnimationFrame(r)); await frame(); for (let k = 0; k < 400 && !T.ground.ready; k++) T.ground.work(20); for (let i = 0; i < t * 20; i++) { T.measure(); T.step(0.05); T.aim(); T.label(0.05); } for (let i = 0; i < 3; i++) await frame(); }, t);
for (const s of JSON.parse(list)) try {
  if (s.size) { await page.setViewport({ width: s.size[0], height: s.size[1], deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await new Promise(r => setTimeout(r, 400)); }
  if (s.debrief) {
    await page.evaluate((id, F) => { const G = window.__game, L = G.table.log; G.missions.start(id); const track = G.menus?.pages?.path?.track; if (F) { L.clear(id); L.P.set(F.P); Object.assign(L, { n: F.n, time: F.time, step: F.step }); L.falls.push(...F.falls); if (F.O) { L.two = true; L.O.set(F.O.map(v => v ?? NaN)); } for (let i = 1; i < F.n; i++) { const v = Math.hypot(F.P[i * 3] - F.P[i * 3 - 3], F.P[i * 3 + 1] - F.P[i * 3 - 2], F.P[i * 3 + 2] - F.P[i * 3 - 1]) / F.step, q = v < 700 ? v : 250; if (q > L.fast) { L.fast = q; L.fastAt = i * F.step; } track?.step?.(F.step, F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2], q); } } G.missions.run._end(true, 'won'); }, s.debrief, flights[s.debrief]);
    await page.waitForFunction('!document.getElementById("mission-debrief").hidden', { timeout: 20000 }).catch(() => page.evaluate(() => window.__game.end())); await page.waitForFunction('window.__game.table.telling', { timeout: 20000 }).catch(() => said('no telling')); }
  else if (s.id) {
    await page.evaluate(id => { const b = document.getElementById('br-back'); if (!document.getElementById('mission-brief').hidden) b.click(); if (document.getElementById('mission').hidden) document.getElementById('campaign').click(); window.__game.missions.brief(id); }, s.id);
    await page.waitForFunction('window.__game.table.on', { timeout: 40000 }).catch(() => said('no table for', s.id)); }
  if (s.tap) await page.evaluate(q => document.querySelector(q).click(), s.tap);
  if (s.launch) {
    const r = await page.evaluate(async q => { const G = window.__game, t0 = performance.now(), L = []; let was = t0; document.querySelector(q).click(); const light = document.getElementById('dive'); for (let i = 0; i < 400; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); L.push([Math.round(t - t0), Math.round(t - was), G.started ? 'flying' : '', document.body.classList.contains('dive') ? 'dive' : '', light.hidden ? '' : +(+getComputedStyle(light).opacity).toFixed(2), G.table.eye.d.toFixed(2)].join(' ')); was = t; if (G.started && light.hidden) break; } return L; }, s.launch); said('the launch (ms, frame, ...):\n   ' + r.join('\n   ')); }
  else if (s.fall != null) await page.evaluate(async f => { const G = window.__game, T = G.table, m = T.mission, frame = () => new Promise(r => requestAnimationFrame(r)), c = document.getElementById('go-card'); document.getElementById('gc-name').textContent = m.name; document.getElementById('gc-say').textContent = m.place ?? ''; c.className = 'in dive'; c.hidden = false; document.body.classList.add('dive'); if (!T.plunge(m, 1e6)) console.error('no fall'); T.step(f * 1e6); T.aim(); await frame(); await frame(); await new Promise(r => setTimeout(r, 300)); await frame(); }, s.fall);
  else if (s.t || s.more) await pass(s.t ?? s.more);
  const f = `/tmp/table-${String(files.length).padStart(2, '0')}-${s.id ?? s.debrief ?? (s.launch ? 'launch' : s.fall ? 'fall' : 'more')}-${s.t ?? s.more ?? s.fall ?? ''}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); said(path.basename(f)); if (s.fall != null) await page.evaluate(() => { window.__game.table.landed(); document.body.classList.remove('dive'); document.getElementById('go-card').hidden = true; });
} catch (e) { said('failed:', JSON.stringify(s), String(e).slice(0, 200)); }
sheet(); console.log(`${files.length} pictures, ${errors} page errors`); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
