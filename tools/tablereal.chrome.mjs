// The hologram table as the player sees it: a briefing opened on the real page (?menus=1), its clock stepped to a moment, a picture taken.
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
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'] });
const files = [], t0 = Date.now(), sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', `${W}x+2+2`, out]); let errors = 0;
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
const ids = ['last-light', 'harrow-watch', 'wasp-season', 'salt-road', 'midnight-hold', 'cold-morning', 'long-shadows', 'slow-freight', 'low-tide', 'nightwharf', 'long-swell', 'small-light', 'following-sea', 'lights-out', 'evensong'];
await page.evaluateOnNewDocument(l => { localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(l.map(id => [id, { cleared: true, rank: 'A', score: 6000, time: 200 }])))); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); }, ids);
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1&nowarm=1`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.table', { timeout: 330000 }); await page.keyboard.press('Enter'); console.log('ready', Math.round((Date.now() - t0) / 1000), 's');
for (const s of JSON.parse(list)) {
  await page.evaluate(id => { const b = document.getElementById('br-back'); if (!document.getElementById('mission-brief').hidden) b.click(); if (document.getElementById('mission').hidden) document.getElementById('campaign').click(); window.__game.missions.brief(id); }, s.id);
  await page.waitForFunction('window.__game.table.on', { timeout: 40000 }).catch(() => console.log('no table for', s.id));
  await page.evaluate(async (t, turn) => { const T = window.__game.table, frame = () => new Promise(r => requestAnimationFrame(r)); await frame(); for (let i = 0; i < t * 20; i++) { T.step(0.05); if (i % 40 === 0) await frame(); } for (let i = 0; i < 3; i++) await frame(); }, s.t ?? 9);
  const f = `/tmp/table-${files.length}-${s.id}-${s.t ?? 9}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); console.log(s.id, s.t ?? 9, Math.round((Date.now() - t0) / 1000), 's');
}
sheet(); console.log(`${files.length} pictures, ${errors} page errors`); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
