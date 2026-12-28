// The film at the beginning of an act (src/act-film.js) on the real page, photographed at the seconds asked for, one sheet. (through shot.sh)
// usage: node tools/actfilm.chrome.mjs shots/x.jpg <first mission's id> '0.6,1.8,3.6,5,6.5,8' [columns]          VW, VH: the screen; TAKEOFF=1: with the take-off after it
//        PIC=desert VW=1600 VH=800 node tools/actfilm.chrome.mjs shots/x.jpg landfall 5.6      the act's picture on the page of the eight acts (art/pic-act-desert.webp and pic2-): that moment of the film, without the words
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const [out = 'shots/actfilm.jpg', id = 'last-light', times = '0.6,2,3.6,5,6.5,8', cols = '3'] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r)); fs.mkdirSync('shots', { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const files = [], t0 = Date.now(); let errors = 0;
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW ?? 844), height: +(process.env.VH ?? 390), deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); }); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 500)); } });
  await page.evaluateOnNewDocument(id => { localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); if (id !== 'last-light') localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(['nightwharf', 'evensong'].map(k => [k, { cleared: true, rank: 'A', score: 5000, time: 200 }])))); }, id);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&gov=0&nowarm=1&act=1${process.env.TAKEOFF ? '&takeoff=1' : ''}`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing && window.__game?.actFilm', { timeout: 100000 }); console.log('ready', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(async id => { const G = window.__game, a = G.missions.list.find(x => x.id === id); if (G.areas && (await import('/src/acts.js')).actOf(id).act > 2) await G.areas.go((await import('/src/acts.js')).actOf(id).id); G.missions.start(id); return a?.unlocked; }, id);
  for (const t of times.split(',').map(Number)) {
    const on = await page.evaluate(t => { const F = window.__game.takeoff; if (!F.on || !F.plan?.act) return `no film (${F.on}, ${window.__game.started})`; F.t = t; return `shot ${F.plan.shot}`; }, t); if (/no/.test(on)) { console.log(t, on); break; }
    // (held there while it is drawn: the clouds need some pictures)
    await page.evaluate(t => new Promise(r => { const F = window.__game.takeoff; let k = 0; const f = () => { F.t = t; if (++k > 14) r(); else requestAnimationFrame(f); }; f(); }), t);
    await page.evaluate(() => { for (const a of document.getAnimations()) try { a.finish(); } catch { /* one that never ends */ } }); const f = `shots/actfilm-${String(t).replace('.', '_')}.png`; if (process.env.PIC) await page.evaluate(() => { for (const e of document.querySelectorAll('body>:not(#view)')) e.style.visibility = 'hidden'; }); await page.screenshot({ path: f }); files.push(f); console.log(t, on, ((Date.now() - t0) / 1000).toFixed(1), 's');
  }
  await page.evaluate(() => { const F = window.__game.takeoff; F.skip(); }); await draw(4); console.log('after it:', await page.evaluate(() => { const G = window.__game, f = G.flight; return JSON.stringify({ film: G.takeoff.on, ship: !!G.takeoff.plan?.ship && !G.takeoff.plan?.act, started: G.started, at: [f.pos.x, f.pos.y, f.pos.z].map(Math.round), card: document.getElementById('act-card').hidden }); }));
} catch (e) { console.log(String(e).slice(0, 400)); errors++; }
if (process.env.PIC && files.length) spawnSync('python3', ['-c', `from PIL import Image
im = Image.open('${files[0]}').convert('RGB')
im.resize((1600, 800), Image.LANCZOS).save('art/pic2-act-${process.env.PIC}.webp', quality=82, method=6); im.resize((1040, 520), Image.LANCZOS).save('art/pic-act-${process.env.PIC}.webp', quality=80, method=6)`], { stdio: 'inherit' });
sheet(); await browser.close(); server.close(); console.log(errors ? `${errors} errors` : 'no page errors'); process.exit(errors ? 1 : 0);
