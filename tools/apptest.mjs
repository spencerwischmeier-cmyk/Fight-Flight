// Checks the game as an installable app: the manifest, the icons, the saved copy, and a start with no connection.
// It talks to the real three.js and font servers, so it needs a way out to the internet (set PROXY if the browser needs one).
// usage: node tools/apptest.mjs            (this folder, served from this computer)
//        SITE=https://example.com/ node tools/apptest.mjs      (the game where it is hosted)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { offlineList, everywhere } from '../src/sound-store.js';
import { SFX } from '../src/sounds.js';
const root = path.resolve(import.meta.dirname, '..');
if (!process.env.SITE && !/window\.__joined = \{/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))) { console.log('FAIL this page names no joined files: node tools/preload.mjs join first'); process.exit(1); }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const proxy = process.env.PROXY ?? process.env.HTTPS_PROXY ?? '';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 300)); } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const site = process.env.SITE ?? `http://localhost:${server.address().port}/`, base = site + (process.env.SITE ? '' : '?joined=1');      // (what a player gets: the joined files of game/)
console.log('checking', base);

await page.goto(base, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
check('the game starts', true);
const cdp = await page.createCDPSession();
const man = await cdp.send('Page.getAppManifest');
const parsed = JSON.parse(man.data || '{}');
check('manifest reads without errors', man.errors.length === 0 && parsed.name === 'Fight Flight', JSON.stringify(man.errors).slice(0, 200));
check('manifest asks for full screen, landscape', parsed.display === 'fullscreen' && parsed.orientation === 'landscape');
for (const icon of parsed.icons ?? []) {
  const dim = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; }, icon.src);
  check(`icon ${icon.src} (${icon.purpose})`, dim === icon.sizes, dim);
}
const head = await page.evaluate(() => ({ touch: document.querySelector('link[rel="apple-touch-icon"]')?.href, capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,
  bar: document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content, cover: document.querySelector('meta[name="viewport"]').content.includes('viewport-fit=cover') }));
check('iPhone Home Screen tags', !!head.touch && head.capable === 'yes' && head.bar === 'black-translucent' && head.cover);

// the saved copy
await page.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(r => !!r.active), { timeout: 30000 });
// (counted, not read: reading all of it back while it is still being kept has hung this machine's browser for minutes)
const counts = async () => page.evaluate(async () => { const out = {}; for (const name of await caches.keys()) out[name] = (await (await caches.open(name)).keys()).length; return { out }; });
await sleep(3000); await page.evaluate(() => window.__game.saveEverything());      // (the sounds and music are kept once a flight has been flown: asked for here)
let saved, wanted = offlineList().now.length + offlineList().later.length;      // (and any track of music that has been heard by then)
for (let i = 0; i < 150; i++) { saved = await counts(); const n = await page.evaluate(async () => { let n = 0; for (const name of await caches.keys()) for (const k of await (await caches.open(name)).keys()) if (k.url.includes('/audio/')) n++; return n; }); if (n >= wanted) break; await sleep(1000); }
console.log('  saved copy:', JSON.stringify(saved), `(${wanted} sound files wanted)`);
const list = await page.evaluate(async () => { const all = []; for (const name of await caches.keys()) for (const k of await (await caches.open(name)).keys()) all.push(k.url); return all; });
const joined = await page.evaluate(() => window.__joined.files.map(f => f[0])); check('the page and every joined file saved', joined.length > 20 && joined.every(n => list.includes(site + 'game/' + n)) && list.includes(site), `${joined.length} files`);
check('fonts saved', list.some(u => u.includes('fonts.googleapis.com')) && list.some(u => u.includes('fonts.gstatic.com')), list.filter(u => u.includes('fonts.g')).map(u => u.split('/')[2]).join(' '));
check('sounds saved', list.filter(u => u.includes('/audio/')).length >= wanted, `${list.filter(u => u.includes('/audio/')).length} of ${wanted}`);
const inst = await cdp.send('Page.getInstallabilityErrors');
check('the browser finds nothing against installing it', inst.installabilityErrors.length === 0, JSON.stringify(inst.installabilityErrors).slice(0, 300));

// no connection: reload and play
await page.reload({ waitUntil: 'load' });           // once more with the saved copy in charge
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await page.setOfflineMode(true);
server.close(); server.closeAllConnections?.();          // (and for a hosted site, offline mode cuts it off)
await page.reload({ waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
check('starts with no connection', await page.evaluate(() => !!navigator.serviceWorker.controller));
const font = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('300 30px "Saira Extra Condensed"'); });
check('its typeface is there offline', font);
const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
await page.waitForFunction('window.__game.sound.state === "ready"', { timeout: 30000 });
check('sound effects load offline', await page.evaluate(files => files.every(f => window.__game.sound.clips.near('sfx', f) || window.__game.sound.clips.has('sfx', f)), Object.keys(SFX).filter(everywhere).flatMap(k => SFX[k].files)));      // (a country's own come with its briefing)
const part = await page.evaluate(async () => { const r = await fetch('audio/sfx/gun-1.mp3', { headers: { Range: 'bytes=100-299' } }); return { status: r.status, len: (await r.arrayBuffer()).byteLength, range: r.headers.get('content-range') }; });
check('a slice of a sound file comes from the saved copy', part.status === 206 && part.len === 200, JSON.stringify(part));
await sleep(2500);
const line = await page.evaluate(async () => { const S = window.__game.sound; S.trace = []; S.event('wave', 2); await new Promise(r => setTimeout(r, 2500)); return { said: S.trace, clip: S.clips.ready.voice.size }; });
check('radio lines play offline', line.clip > 0, JSON.stringify(line));
check('flying offline', await page.evaluate(() => document.body.classList.contains('flying') && window.__game.flight.speed > 100));
const tune = await page.evaluate(async () => { const el = window.__game.sound.deck.fight.el; if (!el.src) return null; const t0 = el.currentTime; await new Promise(r => setTimeout(r, 2500)); return { file: el.src.split('/').pop(), from: +t0.toFixed(1), to: +el.currentTime.toFixed(1), paused: el.paused, error: el.error?.code ?? null }; });
if (tune) check('music plays offline, from the saved copy', !tune.paused && tune.to > tune.from && tune.error === null, JSON.stringify(tune));
await page.screenshot({ path: 'shots/app-offline.jpg', type: 'jpeg', quality: 85 });
console.log(errors ? `${errors} page errors` : 'no page errors', '|', fails ? `${fails} checks FAILED` : 'all checks passed');
await browser.close();
