// The landing on the real page (src/landing.js): offered in free flight, taken by a tap, flown down by a rough pilot (its time run
// through quickly, not waited for), the touch and the roll-out, the card, the pay, the end of the flight; a wreck; and whether the
// new buttons fit. Pictures go to shots/landing-*.jpg.
// usage: node tools/landingtest.chrome.mjs [sky]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const began = Date.now(), sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&nowarm=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 100000 });
  const draw = (n = 7) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const shot = async (name, n) => { await draw(n); await page.screenshot({ path: `shots/landing-${name}.jpg`, type: 'jpeg', quality: 84 }); };
  const box = ids => page.evaluate(ids => ids.map(id => { const r = document.getElementById(id).getBoundingClientRect(); return { id, w: Math.round(r.width), h: Math.round(r.height), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }), ids);
  await page.evaluate(sky => {
    const G = window.__game, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L = G.landing, step = L.step;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input);      // (held all but still while a picture is drawn)
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, want = A.h < 13 ? -(1.2 + 2 * clamp((A.h - 1) / 12, 0, 1)) * D : -3.2 * D - clamp(A.off, -3, 4) * D;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((want - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { d: Math.round(L.run.dist), h: Math.round(L.run.h), phase: L.run.phase, on: L.on };
    };
    if (sky) G.scenery.setHomeSky(sky);
    G.begin({ mode: 'free' });
  }, process.argv[2] ?? '');
  await page.evaluate(async () => { const { emit } = await import('./src/game.js'); emit('clear'); });
  await draw(3);
  const [go] = await box(['land-go']);
  check('offered, with a button for a thumb', go.w >= 44 && go.h >= 44 && go.in, JSON.stringify(go));
  await shot('offer', 6);
  const purse = await page.evaluate(() => window.__game.progress.credits);
  await page.evaluate(() => document.getElementById('land-go').click());
  await draw(2);
  const [a, b] = await box(['land-round', 'land-skip']);
  check('on the way in, both buttons fit', a.h >= 44 && a.in && b.h >= 44 && b.in, JSON.stringify([a, b]));
  await shot('begin', 8);
  console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.dist < 1500)))); await shot('mid', 8);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await draw(6); await shot('tall', 8);
  const tall = await box(['land-round', 'land-skip']); check('upright too', tall.every(r => r.in && r.h >= 44), JSON.stringify(tall));
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await draw(4);
  console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.h < 9)))); await shot('low', 8);
  console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.phase === 'roll' && A.since > 0.35)))); await shot('touch', 6);
  console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.phase === 'roll' && A.since > 4.6)))); await shot('roll', 6);
  const [card] = await box(['land-card']); check('the card fits', card.in && card.w > 100, JSON.stringify(card));
  await page.evaluate(() => window.pilot(() => false)); await draw(4);
  const end = await page.evaluate(() => { const G = window.__game; return { started: G.started, on: G.landing.on, result: G.landing.result, credits: G.progress.credits, gear: G.flight.gear, body: document.body.className }; });
  check('landed, paid, and the flight is over', !end.started && !end.on && end.result?.landed && end.credits - purse >= end.result.pay && end.gear === 0 && !/landing|rolling/.test(end.body), JSON.stringify(end));
  await shot('after', 4);
  // a wreck
  await page.evaluate(() => { const G = window.__game; G.begin({ mode: 'free' }); G.landing.offer({ why: 'free' }); G.landing.begin(); Object.assign(G.landing.run, { u: -480, h: 6, v: 0, gam: -0.19, spd: 130 }); window.pilot(A => A.phase === 'crash' && A.since > 0.5); });
  await shot('wreck', 6);
  await page.evaluate(() => window.pilot(() => false)); await draw(3);
  check('and after a wreck the flight goes on', await page.evaluate(() => { const G = window.__game; return G.started && !G.landing.on && !G.combat.player.dead && G.flight.pos.y > 500; }));
  // seen again: the wheels touching, from the runway's edge, and the roll-out; the button on the card of a proving flight
  await page.evaluate(() => { const G = window.__game; G.landing.offer({ why: 'free' }); G.landing.begin(); window.pilot(() => false); });
  await draw(4);
  check('the landing can be seen again', await page.evaluate(() => { const b = document.getElementById('so-replay'); if (b.hidden) return false; b.click(); return window.__game.replay.on; }));
  await page.evaluate(sky => { const G = window.__game, R = G.replay, step = R.step; if (sky !== 'dusk') G.scenery.setSky('noon'); R.step = dt => step.call(R, Math.min(dt, 0.002)); window.to = (t, v) => { R._seek(t); if (v) R._cut(v, t + 9); for (let i = 0; i < 6; i++) { step.call(R, 1 / 60); G.jet.update(1 / 60, G.flight); R.run(); } return { view: R.view, gear: G.flight.gear, t: +(R.t - R.tape.touch).toFixed(1) }; }; }, process.argv[2] ?? '');
  for (const [name, t, v] of [['re-before', -1.6, ''], ['re-touch', 0.3, ''], ['re-roll', 4.6, '']]) { console.log(name, JSON.stringify(await page.evaluate((t, v) => window.to(window.__game.replay.tape.touch + t, v), t, v))); await shot(name, 6); }
  await page.evaluate(() => { const G = window.__game; document.getElementById('rp-back').click(); G.missions.showProving?.() ?? G.missions.proving?.(); document.getElementById('pv-replay').hidden = false; document.getElementById('mission-prove').hidden = false; });
  const pv = await page.evaluate(() => { const b = document.getElementById('pv-replay').getBoundingClientRect(), c = document.getElementById('mission-prove'); return { w: Math.round(b.width), h: Math.round(b.height), over: c.scrollWidth - c.clientWidth, in: b.right <= innerWidth && b.bottom <= innerHeight + 1 }; });
  console.log('proving card', JSON.stringify(pv));
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close();
console.log(`${fails} failed, ${errors} page errors, ${Math.round((Date.now() - began) / 1000)} s`);
process.exit(fails || errors ? 1 : 0);
