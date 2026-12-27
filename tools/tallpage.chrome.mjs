// The installed page on an iPhone held upright, laid out one status bar too short (393 x 793 on a glass of 393 x 852): does every page reach the foot of the glass (src/shell.js, fillScreen)?
//   /home/claude/run/shot.sh 120 node tools/tallpage.chrome.mjs          picture: shots/tall.jpg (the main menu and the hangar, down to the 852nd point)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, defaultViewport: null, args: ['--no-sandbox', '--hide-scrollbars', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio'] });
let bad = 0; const ok = (what, good, got = '') => { if (!good) bad++; console.log(good ? 'PASS' : 'FAIL', what, got); };
try {
  const page = await browser.newPage(), cdp = await page.createCDPSession(); await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148');
  const size = async (w, h, sw, sh, top) => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: top ? { top: 59, bottom: 34 } : { left: 59, right: 59, bottom: 21 } }); await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true, screenWidth: sw, screenHeight: sh }); await new Promise(r => setTimeout(r, 700)); };
  await page.evaluateOnNewDocument(fs.readFileSync(path.join(root, 'tools/blankchip.js'), 'utf8')); await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
  await size(393, 793, 393, 852, true); await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 90000 }); await new Promise(r => setTimeout(r, 1800));
  const foot = sel => page.evaluate(q => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); return r ? Math.round(r.bottom) : null; }, sel), shoot = async f => { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 393, height: 852, scale: 1 }, captureBeyondViewport: true }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); };          // (the driver's own way puts a size of its own in place of the phone's)
  ok('the page knows its true height', await page.evaluate(() => innerHeight === 852 && document.documentElement.classList.contains('tall')));
  for (const s of ['body', '#view', '#hudc', '#front']) ok(`${s} reaches the foot of the glass`, await foot(s) === 852, await foot(s));
  ok('the picture is made for that height', await page.evaluate(() => { const c = document.getElementById('view'); return Math.abs(c.width / c.height - 393 / 852) < 0.01; }));
  await page.evaluate(() => document.getElementById('front-go').click()); await new Promise(r => setTimeout(r, 900)); ok('the main menu too', await foot('#start') === 852, await foot('#start')); await shoot('shots/tall-1.jpg');
  await page.evaluate(() => document.getElementById('hangar-open').click()); await new Promise(r => setTimeout(r, 900)); ok('the hangar\u2019s buttons stand over the phone\u2019s own line', await foot('#hg-back') === 818, await foot('#hg-back')); await shoot('shots/tall-2.jpg');
  await size(852, 393, 393, 852, false); ok('turned on its side: as it always was', await page.evaluate(() => innerHeight === 393 && !document.documentElement.classList.contains('tall') && document.body.clientHeight === 393), await foot('body'));
  await size(393, 793, 393, 852, true); ok('and upright again', await foot('#hangar') === 852, await foot('#hangar'));
  spawnSync('montage', ['shots/tall-1.jpg', 'shots/tall-2.jpg', '-tile', '2x', '-geometry', '+4+4', 'shots/tall.jpg']);
} catch (e) { bad++; console.log('FAIL', String(e).slice(0, 300)); }
await browser.close(); server.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
