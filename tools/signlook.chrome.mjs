// The landing's signs and the films on the real page: field and ship, each sky, wide, small and upright, in one run of a minute or two; and what of the
// display is left on the picture in each film (nothing should be). Sheets: shots/signs-<sky>.jpg, shots/signs-films.jpg. Without a browser: tools/hudland.mjs.
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/signlook.chrome.mjs [noon,dusk,mist]
import { execFileSync } from 'child_process';
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), skies = (process.argv[2] ?? 'noon,dusk,mist').split(',');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const began = Date.now(), at = () => `${Math.round((Date.now() - began) / 1000)} s`;
try {
  const page = await browser.newPage(), size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await size(844, 390);
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&nowarm=1&takeoff=1&carrier=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', at());
  const draw = (n = 3) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const shots = {}, shot = async (sheet, name) => { await draw(3); const f = `shots/_s-${sheet}-${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 86 }); (shots[sheet] ??= []).push(f); };
  // what of the display can be seen just now
  const left = () => page.evaluate(() => ['.hud', '.pads', '.steer', '.tools', '#objective', '#toast', '#school', '#land', '#land-bar', '#hudc', '#radio', '#film-skip', '#land-card'].filter(q => { const e = document.querySelector(q); if (!e || e.hidden) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && (q !== '#hudc' || window.__game.hud.inked) && (q !== '#toast' || e.classList.contains('show')); }));
  await page.addStyleTag({ content: '#toast{animation:none!important}#toast.show{opacity:1!important;visibility:visible!important}' });
  await page.evaluate(async () => {
    const { flare } = await import('/src/approach.js'), G = window.__game, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L = G.landing, F = G.takeoff, step = L.step, film = F.step;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input); F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    window.land = (to, sky) => { if (L.on) L.stop('left'); if (sky) G.scenery.setHomeSky(sky); L.offer({ why: 'free', at: to }); L.begin(); document.getElementById('toast').classList.remove('show'); return L.on; };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, s = A.geo.slope, low = !A.deck && A.h < 13;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp(((low ? flare(A.h) : -s - clamp(A.off, -3, 4) * D) - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { d: Math.round(L.run.dist), h: +L.run.h.toFixed(1), phase: L.run.phase };
    };
    G.begin({ mode: 'free' });
  });
  await draw(2); await page.evaluate(() => { window.film(1.5); window.__game.toast('Wave one', 'info'); });
  await shot('films', 'takeoff'); const l1 = await left(); check('the take-off film: only the words to skip it, and the radio', l1.every(q => /film-skip|radio/.test(q)), l1.join(' '));
  await page.evaluate(() => { window.film(99); document.body.classList.add('killcam'); window.__game.toast('Ace down', 'good'); });
  await draw(2); const l2 = await left(); check('the kill camera: nothing but the radio', l2.every(q => /radio/.test(q)), l2.join(' ')); await page.evaluate(() => document.body.classList.remove('killcam'));
  const near = d => page.evaluate(d => window.pilot(A => A.dist < d), d), begin = (to, sky) => page.evaluate((to, sky) => window.land(to, sky), to, sky);
  for (const sky of skies) {
    check(`${sky}: the field`, await begin('land', sky)); await size(844, 390); await near(900); await shot(sky, 'f1');
    await near(130); await shot(sky, 'f2'); await size(667, 375); await shot(sky, 'f3'); await size(390, 844); await shot(sky, 'g1');
    check(`${sky}: the ship`, await begin('carrier')); await size(844, 390); await near(420); await shot(sky, 'f4');
    await near(70); await shot(sky, 'f5'); await size(667, 375); await shot(sky, 'f6'); await size(390, 844); await shot(sky, 'g2'); console.log(sky, at());
  }
  await size(844, 390); await begin('land', skies[0]); await near(60); await page.evaluate(() => { window.pilot(A => A.phase === 'roll' && A.since > 0.5); window.__game.toast('Medal earned', 'good'); });
  await shot('films', 'roll'); const l3 = await left(); check('the roll-out: only its card, and the radio', l3.every(q => /land-card|radio/.test(q)), l3.join(' ')); console.log('card:', JSON.stringify(await page.evaluate(() => document.getElementById('land-rows').textContent)));
  await begin('land'); await page.evaluate(() => { const L = window.__game.landing, A = L.run; window.pilot(a => a.dist < 1500); A.h = 2; A.u = A.way.aim - 1500; window.pilot(a => a.phase !== 'air'); });
  await shot('films', 'wreck'); const l4 = await left(); check('a wreck: one notice, and the radio', l4.every(q => /toast|radio/.test(q)), l4.join(' ') + ' ' + await page.evaluate(() => window.__game.landing.run.phase));
  await page.evaluate(() => { window.__game.landing.stop('left'); window.__game.hud.inked = false; }); await draw(3); const l5 = await left(); check('and all of it is back in the sky', ['.hud', '.pads', '.tools'].every(q => l5.includes(q)), l5.join(' '));
  for (const [k, f] of Object.entries(shots)) execFileSync('montage', [...f, '-tile', k === 'films' ? '3x' : '4x', '-geometry', k === 'films' ? '+4+4' : '640x620>+4+4', '-gravity', 'north', '-background', '#333', `shots/signs-${k}.jpg`]);
  for (const f of Object.values(shots).flat()) fs.unlinkSync(f);
  check('no page errors', errors === 0);
} catch (e) { fails++; console.log('stopped:', String(e).slice(0, 500)); }
console.log(fails ? `${fails} FAILED` : 'all passed', at()); await browser.close(); server.close(); process.exit(fails ? 1 : 0);
