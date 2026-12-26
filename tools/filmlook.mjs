// The take-off film on the real page at full quality (takeofflook.mjs flies on "Smoothest"), field or ship: pictures shots/film-<name>-<seconds>.jpg.
//   node tools/filmlook.mjs <name> [sky] [quality] [seconds,seconds,...] [aircraft] [frames drawn before each picture] [ship]
// A second may be written sky/film/second (dusk/1/6.2: film 0, 1 or 2 of the three that take turns): both films under several skies in one run.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const [name = 'x', sky = '', quality = 'best', times = '1,2.5,4,5.5,7,8.5', id = '', frames = '10', ship = ''] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0;
try {
  const page = await browser.newPage(); const SIZE = [+(process.env.W ?? 844), +(process.env.H ?? 390)], see = (width, height) => page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await see(210, 97);      // (small while everything is made: a slow machine draws that ten times as fast)
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${quality}&nowarm=1&takeoff=1${ship ? '&carrier=1' : ''}`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate((sky, id) => {
    const G = window.__game, F = G.takeoff, film = F.step; if (id) G.jet.setModel?.(id);
    F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return `t ${F.t.toFixed(2)} shot ${F.shot} on ${F.on}`; };
    if (sky) G.scenery.setHomeSky(sky);
    for (const c of [G.scenery.around, G.carrier?.close]) while (c?.tasks?.length) c.tasks.shift()();
    G.begin({ mode: 'free' });
  }, sky, id);
  await draw(4);
  for (let k = 0; k < 40; k++) { const left = await page.evaluate(() => { const K = window.__game.carrier?.close; if (K?.job) { const r = K.job.next(); if (r.done) K.job = null; } return document.body.className; }); if (k > 38) console.log(left); }
  await draw(110 - 0);      // (the airfield is made a piece a frame)
  await see(...SIZE); await draw(3);
  let was = sky;
  for (const what of times.split(',')) {
    const [t, take, sk] = what.split('/').reverse();
    if (sk && sk !== was) { was = sk; await page.evaluate(sk => window.__game.scenery.setHomeSky(sk), sk); await draw(6); }
    if (take) await page.evaluate((take, t) => { const F = window.__game.takeoff; F.take = +take; if (F.t > t) F.t = Math.max(0, t - 0.4); }, take, +t);
    console.log(what, await page.evaluate(t => window.film(t), +t)); await draw(+frames); await page.screenshot({ path: `shots/film-${name}-${what.replaceAll('/', '-')}.jpg`, type: 'jpeg', quality: 86 }); }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close(); process.exit(errors ? 1 : 0);
