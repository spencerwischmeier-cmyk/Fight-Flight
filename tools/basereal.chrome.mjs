// The airfield on the real page in one go, for a machine where a browser is scarce: a row of frames from a take-off film, a row from a landing (how it
// moves: what jumps, what is missing) and a page of stills from cameras of one's own. Two sheets: shots/base-motion.jpg and shots/base-stills.jpg.
//   timeout 280 node tools/basereal.chrome.mjs [seconds it may take: 255]
// What is wanted is in FILM, LAND and STILLS below. It keeps its own clock: when time runs out it stops where it is and lays out what it has.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const LIMIT = +(process.argv[2] ?? 255) * 1000, began = Date.now(), gone = () => Date.now() - began, left = () => gone() < LIMIT;
const FILM = [2, 'noon', [1, 2.6, 3.4, 4.5, 6.8, 7.6, 8.4, 9.6]];                                                    // which film, under which sky, seconds into it
const LAND = [-0.1, 0.06, 0.2, 0.4, 0.8, 1.6, 3.6, 7.6];                                                      // seconds after the wheels touch (under 0: before)
// [sky, stands at u, up, v, looks at u, up, v, how wide the lens]
const STILLS = [['noon', 84, 3, -120, 100, 1, -150, 50], ['noon', 29.8, 1.6, -104.6, 32, 1.35, -102, 28], ['noon', -173, 1.8, -108, -183, 1.3, -117, 40], ['noon', 106.5, 1.7, -140, 101, 1.6, -148, 45],
  ['storm', 61, 1.5, -142.6, 64.2, 1.0, -146, 45], ['storm', 196, 2.2, 29, 200, 0, 40, 55], ['night', 84, 1.8, -134, 94, 1.7, -149, 45], ['rainbow', 84, 3, -120, 100, 1, -150, 50]];
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/basereal'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const rows = { film: [], land: [], still: [] };
const say = what => console.log(String(Math.round(gone() / 1000)).padStart(4), 's', what);
try {
  const page = await browser.newPage(), see = (width, height) => page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await see(210, 97);
  page.on('pageerror', e => { errors++; say('[pageerror] ' + String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; say('[console error] ' + m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 }); say('ready');
  // (a few at a time: with a dozen others at work on the machine a hundred frames took longer than the browser waits for an answer, and round 18's one run was lost)
  const draw = async n => { for (; n > 0 && gone() < LIMIT + 8000; n -= 4) await page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), Math.min(4, n)); };
  // the airfield is made a piece a frame on the title screen: here its first half without drawing those frames (its people and vehicles are made as frames are drawn)
  say('pieces made without drawing: ' + await page.evaluate(async () => { const { emit } = await import('/src/game.js'); const t = performance.now(); let k = 0; for (; k < 420 && performance.now() - t < 25000; k++) emit('frame', 0); return k; }).catch(e => String(e).slice(0, 120)));
  const shot = async (row, name) => { const p = path.join(dir, `${row}-${rows[row].length}.jpg`); await page.screenshot({ path: p, type: 'jpeg', quality: 88 }); rows[row].push(p); say(`${row} ${name}`); };
  await page.evaluate(sky => {
    const G = window.__game, F = G.takeoff, film = F.step, L = G.landing, step = L.step, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    F.step = dt => film.call(F, Math.min(dt, 0.002)); L.step = (dt, input) => step(Math.min(dt, 0.002), input);      // (held all but still while a picture is drawn)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return F.on; };
    const look = F.look; F.look = (cam, asp) => {
      const q = window.stand; if (!q) return look.call(F, cam, asp); const b = G.scenery.base, c = Math.cos(b.heading), s = Math.sin(b.heading), at = (u, y, v) => [b.x + c * u - s * v, b.height + y, b.z + s * u + c * v];
      cam.position.set(...at(q[0], q[1], q[2])); cam.up.set(0, 1, 0); cam.lookAt(...at(q[3], q[4], q[5])); cam.fov = q[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, want = A.h < 13 ? -(1.2 + 2 * clamp((A.h - 1) / 12, 0, 1)) * D : -3.2 * D - clamp(A.off, -3, 4) * D;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((want - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { h: +L.run.h.toFixed(1), phase: L.run.phase, since: +(L.run.since ?? 0).toFixed(2), on: L.on };
    };
    G.scenery.setHomeSky(sky); for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
    G.begin({ mode: 'free' });
  }, FILM[1]);
  { const stop = gone() + 55000; for (let k = 0; k < 112 && gone() < stop; k += 4) await draw(4); } say('airfield made');
  // what is left is shared: a third each for the film, the stills and the landing. On a slow machine a row keeps its two ends and leaves some out between
  const rest = LIMIT - gone(), row = async (list, until, one) => { const t0 = gone(); for (let k = 0, n = 0; k < list.length && gone() < until;) { await one(list[k]); n++; const more = Math.max(1, Math.floor((until - gone()) / ((gone() - t0) / n))); k += Math.max(1, Math.ceil((list.length - k - 1) / more)); } };
  const filmEnd = gone() + 0.36 * rest, stillEnd = gone() + 0.68 * rest;
  // the film
  await page.evaluate(n => { const F = window.__game.takeoff; F.take = n; }, FILM[0]); await see(480, 225); await draw(3);
  await row(FILM[2], filmEnd, async t => { await page.evaluate(t => window.film(t), t); await draw(3); await shot('film', t); });
  // the stills, while the film stands
  await see(560, 262); let was = FILM[1];
  for (const [sky, ...q] of STILLS) {
    if (gone() > stillEnd) { say('no more stills: the landing needs the rest'); break; }
    if (sky !== was) { was = sky; await page.evaluate(s => window.__game.scenery.setHomeSky(s), sky); await draw(4); } await page.evaluate(q => { window.stand = q; }, q); await draw(5); await shot('still', [sky, ...q].join(' '));
  }
  // the landing
  await see(480, 225); await page.evaluate(sky => { const G = window.__game; window.stand = null; G.takeoff.skip(); G.scenery.setHomeSky(sky); }, FILM[1]); await draw(2);
  await page.evaluate(() => { const G = window.__game; G.landing.offer({ why: 'free', at: 'land' }); G.landing.begin(); }); await draw(2);
  say(JSON.stringify(await page.evaluate(() => window.pilot(A => A.h < 0.35))));
  await row(LAND, LIMIT, async t => { const how = t < 0 ? await page.evaluate(() => window.pilot(() => true)) : await page.evaluate(t => window.pilot(A => A.phase !== 'air' && A.since > t), t); await draw(2); await shot('land', t + ' ' + JSON.stringify(how)); });
} catch (e) { errors++; say('FAIL ' + String(e).slice(0, 400)); }
const lay = (list, out, cols) => list.length && spawnSync('python3', ['-c', `import sys
from PIL import Image
out, cols, *names = sys.argv[1:]; cols = int(cols); im = [Image.open(n).convert('RGB') for n in names]; w = max(i.width for i in im); h = max(i.height for i in im); s = Image.new('RGB', (cols * (w + 4), -(-len(im) // cols) * (h + 4)))
for k, i in enumerate(im): s.paste(i, (k % cols * (w + 4), k // cols * (h + 4)))
s.save(out, quality=88)`, out, String(cols), ...list], { stdio: 'inherit' });
lay([...rows.film, ...rows.land], path.join(root, 'shots/base-motion.jpg'), 4); lay(rows.still, path.join(root, 'shots/base-stills.jpg'), 2);
say(`${errors} page errors`); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
