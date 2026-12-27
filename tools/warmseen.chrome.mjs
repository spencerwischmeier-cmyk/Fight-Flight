// The pieces of src/warm-bits.js on the real page: is any of it seen, does the chip complain, is the first picture of a flight whole (shadows on the aircraft, sky, sea, land)? Pictures of the title before, during and after it, of
// the first frames of a flight and of the seat, on one sheet; every frame's length while it goes on; errors of the page and of WebGL.      W=640 H=300 timeout 440 node tools/warmseen.chrome.mjs [name for shots/warm-<name>.jpg] [seconds, 400]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..')), here = path.resolve(import.meta.dirname, '..'), name = process.argv[2] ?? 'now', T0 = performance.now(), limit = +(process.argv[3] ?? 400) * 1000, left = () => limit - (performance.now() - T0), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300);
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r)); const said = m => console.log(`${Math.round((performance.now() - T0) / 1000)} s  ${m}`);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'], protocolTimeout: 200000 });
let errors = 0; const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; said('[pageerror] ' + String(e).slice(0, 300)); });
page.on('console', m => { if ((m.type() === 'error' || /warm-up|WebGL|GL_|INVALID/.test(m.text())) && !/GPU stall|fallback to software|404|service ?worker/i.test(m.text())) { errors++; said('[console] ' + m.text().slice(0, 300)); } });
await page.evaluateOnNewDocument(() => { const F = window.__long = [], raf = window.requestAnimationFrame.bind(window); let was = 0; const tick = t => { if (was) F.push(t - was); was = t; raf(tick); }; raf(tick); });
const pics = [], rest = ms => new Promise(r => setTimeout(r, Math.max(0, Math.min(ms, left()))));
const shoot = async what => { const f = path.join(here, `shots/warm-${name}-${pics.length}.png`); await Promise.race([page.screenshot({ path: f }).then(() => pics.push([f, what])).catch(e => said('no picture: ' + e)), rest(15000)]); said(what); };
const until = (js, ms) => page.waitForFunction(js, { timeout: Math.max(1, Math.min(ms, left())), polling: 200 }).then(() => true, () => { said('gave up on ' + js.slice(0, 90)); return false; });
const gl = what => page.evaluate(() => { const g = window.__game, c = g.renderer.getContext(), l = window.__long.splice(0).sort((a, b) => b - a); return { gl: c.getError(), warm: g.warm, bits: { drawn: g.bits?.drawn, frames: g.bits?.frames, said: g.bits?.said }, programs: g.renderer.info.programs.length, frames: l.length, longest: l.slice(0, 4).map(Math.round), middle: Math.round(l[l.length >> 1] ?? 0) }; }).then(s => { if (s.gl) { errors++; } said(`${what}: ${JSON.stringify(s)}`); }, e => { errors++; said(String(e).slice(0, 200)); });
try {
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await until('window.__game && document.body.classList.contains("ready")', 120000); await shoot('title, ready'); await gl('ready');
  await until('window.__game.bits?.drawn > 60 || window.__game.warm', 90000); await shoot('title, among the pieces'); await until('window.__game.warm', 90000); await gl('the pieces are drawn'); await shoot('title, after them');
  await page.evaluate(() => { const g = window.__game; g.begin({ mode: 'free' }); }); await until('window.__game.started && !document.body.classList.contains("holding")', 30000); await rest(2500); await shoot('a flight begins');
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }))); await rest(9000); await shoot('in the air'); await gl('in the air');
  await page.evaluate(() => { window.__game.rig.mode = 'cockpit'; }); await rest(5000); await shoot('from the seat'); await page.evaluate(() => { window.__game.rig.mode = 'chase'; window.__game.combat.fireMissile?.(); }); await rest(4000); await shoot('a missile away'); await gl('the end');
} catch (e) { errors++; said('stopped: ' + String(e).slice(0, 300)); }
await browser.close().catch(() => {}); server.close(); console.log(`errors: ${errors}`);
const { spawnSync } = await import('node:child_process'); if (pics.length) { const r = spawnSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
P = sys.argv[2:]; I = [Image.open(p).convert('RGB') for p in P[::2]]; w, h = I[0].size; C = 2; S = Image.new('RGB', (w * C, (h + 16) * ((len(I) + 1) // C))); D = ImageDraw.Draw(S)
for i, (im, t) in enumerate(zip(I, P[1::2])): S.paste(im, (i % C * w, i // C * (h + 16) + 16)); D.text((i % C * w + 4, i // C * (h + 16) + 2), t, fill='white')
S.save(sys.argv[1], quality=88)`, path.join(here, `shots/warm-${name}.jpg`), ...pics.flat()], { encoding: 'utf8' }); console.log(r.status === 0 ? `shots/warm-${name}.jpg` : r.stderr.slice(0, 300)); }
process.exit(errors ? 1 : 0);
