// The first take-off film after a cold start, on the real page: Fly is pressed the moment the title is up, and the film goes a sixtieth of a second a drawn frame, as on a phone, however slow this machine is.
// Says at which second of the film the airfield, its crew and its trees were there, and what was still to be made; a picture as the film begins, whenever its shot changes, and when the crew comes.
//   WAIT=8000 (thousandths of a second at the title first) GAME=<another copy> node tools/coldfilm.chrome.mjs [name for shots/cold-<name>-*.jpg] [seconds it may take, 240] [film seconds, 7] [sky]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const here = path.resolve(import.meta.dirname, '..'), root = path.resolve(process.env.GAME ?? here), name = process.argv[2] ?? 'now', limit = +(process.argv[3] ?? 240) * 1000, most = +(process.argv[4] ?? 7), sky = process.argv[5], T0 = Date.now(), W = +(process.env.W ?? 480), H = +(process.env.H ?? 222);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'], protocolTimeout: 200000 });
let errors = 0; const say = s => console.log(`${String(Math.round((Date.now() - T0) / 1000)).padStart(4)} s ${s}`);
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; say('[pageerror] ' + String(e).slice(0, 300)); });
  page.on('console', m => { if (m.type() === 'error' && !/GPU stall|fallback to software|404|service ?worker/i.test(m.text())) { errors++; say('[console error] ' + m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&takeoff=1&gov=0&q=best`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.takeoff', { timeout: 100000, polling: 50 }); say('the title is up'); if (process.env.WAIT) { await new Promise(r => setTimeout(r, +process.env.WAIT)); say(`Fly after ${process.env.WAIT} ms more: ` + JSON.stringify(await page.evaluate(() => ({ warm: !!window.__game.warm, short: window.__game.scenery.fieldShort })))); }
  await page.evaluate(sky => {
    const G = window.__game, F = G.takeoff, step = F.step, named = {}; G.jet.scene.traverse(m => { if (m.name) named[m.name] ??= m; }); window.frames = 0;
    F.step = dt => { window.frames++; return step.call(F, window.still ? 0 : 1 / 60); };
    window.look = () => ({ hold: document.body.classList.contains('holding'), on: F.on, t: +(F.t ?? 0).toFixed(2), shot: F.shot, field: !!named['airfield close to']?.visible, crew: !!named['airfield crew']?.visible, trees: !!named['trees round the airfield']?.visible, held: G.held, made: window.made });
    { const f = G.scenery.fieldSoon; window.made = { goes: 0, ms: 0 }; if (f) G.scenery.fieldSoon = ms => { const t = performance.now(), r = f(ms); if (r) { window.made.goes++; window.made.ms = Math.round(window.made.ms + performance.now() - t); } return r; }; }
    if (sky) G.scenery.setHomeSky(sky);
    G.begin({ mode: 'free' }); document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  }, sky);
  let was = '', n = 0;
  while (Date.now() - T0 < limit - 12000) {
    const l = await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(window.look())))), key = JSON.stringify([l.hold, l.on, l.shot, l.field, l.crew, l.trees]);
    if (key !== was) { was = key; say(JSON.stringify(l)); if (l.on && !l.hold) { await page.evaluate(() => { window.still = 1; return new Promise(r => { let k = 0; const f = () => (++k > 2 ? r() : requestAnimationFrame(f)); f(); }); }); await page.screenshot({ path: path.join(here, `shots/cold-${name}-${n++}-${l.t}.jpg`), type: 'jpeg', quality: 88 }).catch(() => {}); await page.evaluate(() => { window.still = 0; }); } }
    if (l.t > most || !l.on && !l.hold && l.t > 1) break;
  }
  say('ended at ' + JSON.stringify(await page.evaluate(() => ({ ...window.look(), frames: window.frames }))));
} catch (e) { errors++; say('stopped: ' + String(e).slice(0, 300)); }
say(`${errors} page errors`); await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]); server.close(); process.exit(errors ? 1 : 0);
