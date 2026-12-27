// On the real page: Fly pressed the moment the menus can be pressed (the flight waits for its shaders under the title's picture: main.js, hold); nothing is drawn while an opaque page lies over the world; and
// the graphics are taken away for good (as an iPhone does to a page put aside): the game starts itself again, from the copy the service worker keeps. Two to three minutes without a graphics chip.
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/hurry.chrome.mjs [folder for pictures, shots]      LOSE=0: without the last part
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), to = process.argv[2] ?? path.join(root, 'shots'), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
let asked = []; const server = http.createServer((req, res) => { const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(root, p === '/' ? 'index.html' : p); asked.push(req.url); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'public, max-age=0' }); res.end(data); }); });
await new Promise(r => server.listen(0, r)); fs.mkdirSync(to, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let bad = 0; const T = performance.now(), at = () => `${((performance.now() - T) / 1000).toFixed(0)} s`, check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, more, `(${at()})`); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { bad++; console.log('[pageerror]', String(e).slice(0, 400)); }); page.on('console', m => { if (m.type() === 'error' && !/404|GPU stall|ERR_|CONTEXT_LOST|context lost/i.test(m.text())) { bad++; console.log('[console error]', m.text().slice(0, 300)); } });
const shot = async n => { try { await page.screenshot({ path: path.join(to, n + '.jpg'), type: 'jpeg', quality: 88 }); } catch (e) { console.log('no picture', n, String(e).slice(0, 100)); } }, ready = () => page.waitForFunction('document.body.classList.contains("ready")', { timeout: 100000, polling: 60 });
await page.evaluateOnNewDocument(() => { localStorage.setItem('sft-school', 'done'); });
await page.goto(`http://localhost:${server.address().port}/?menus=1`, { waitUntil: 'domcontentloaded' }); await ready(); console.log('the title is up', at());
await page.evaluate(() => { window.__saw = []; new MutationObserver(() => __saw.push([Math.round(performance.now()), document.body.classList.contains('holding')])).observe(document.body, { attributes: true, attributeFilter: ['class'] }); document.getElementById('front-go').click(); __game.menus.free(); document.getElementById('fr-go').click(); });
await shot('hurry-wait'); await page.waitForFunction('__game.held || !document.body.classList.contains("holding")', { timeout: 60000 }).catch(() => {});
const held = await page.evaluate(() => ({ held: __game.held ?? null, saw: __saw.filter((x, i, a) => !i || x[1] !== a[i - 1][1]), started: __game.started, programs: __game.renderer.info.programs.length, status: document.getElementById('status').hidden }));
check('Fly pressed at once waits for its shaders, then flies', held.started && held.status && (!!held.held || !held.saw.some(x => x[1])), JSON.stringify(held)); await sleep(1500); await shot('hurry-flight');
await page.evaluate(() => { __game.end(); document.getElementById('campaign').click(); }); await sleep(900);
const drawn = await page.evaluate(async () => { const r = __game.renderer.info.render, a = r.frame; await new Promise(q => setTimeout(q, 1200)); return [r.frame - a, !document.getElementById('mission-list').hidden]; }); check('nothing is drawn behind the list of missions', drawn[0] === 0 && drawn[1], drawn.join(' ')); await shot('hurry-list');
if (process.env.LOSE !== '0') {
  const kept = await page.waitForFunction(async () => { for (const n of await caches.keys()) if (/code/.test(n)) { const k = await (await caches.open(n)).keys(); if (k.length > 200 && !k.some(r => r.url.endsWith('?coming'))) return k.length; } return 0; }, { timeout: 40000, polling: 1000 }).then(h => h.jsonValue()).catch(() => 0); check('the service worker has kept the scripts', kept > 200, `${kept}`);
  asked = []; const again = page.waitForNavigation({ timeout: 20000, waitUntil: 'domcontentloaded' }).then(() => true, () => false); await page.evaluate(() => { __game.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  check('the graphics gone for good, the game starts itself again', await again); await ready().catch(() => {}); const code = asked.filter(u => /\.js(\?|$)/.test(u)); check('...and comes up, its scripts from the saved copy', await page.evaluate(() => document.body.classList.contains('ready')) && code.length <= 4, `asked for ${code.length}: ${code.slice(0, 5).join(' ')}`); await shot('hurry-again');
}
console.log(bad ? `${bad} FAILED` : 'all passed'); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
