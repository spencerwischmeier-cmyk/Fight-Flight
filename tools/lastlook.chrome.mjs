// The whole game as a player meets it, in the real page, once, in some four minutes: the start (how long until the title, the longest stop on the way, how many shaders were ordered ahead), Fly pressed at
// once, the hangar, a mission; then staged pictures of every kind of view. One sheet, and every error the page made. For the end of a round, on the merged tree.
//   [GAME=<another copy>] timeout 285 node tools/lastlook.chrome.mjs [shots/last.jpg] [seconds, 275]      (OLD=1: the start once more with ?noorder=1, to set beside it)
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const [out = 'shots/last.jpg', secs = '275'] = process.argv.slice(2), here = path.resolve(import.meta.dirname, '..'), root = path.resolve(process.env.GAME ?? here), T0 = Date.now(), left = () => +secs * 1000 - (Date.now() - T0), W = +(process.env.W ?? 640), H = +(process.env.H ?? 300);
fs.mkdirSync(path.join(here, 'shots'), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(d); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars'] });
let errors = 0; const files = [], url = `http://localhost:${server.address().port}/index.html`, say = t => console.log(`${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s  ${t}`), rest = ms => new Promise(r => setTimeout(r, Math.max(0, Math.min(ms, left() - 6000))));
const sheet = () => { if (files.length) spawnSync('montage', [...files.flatMap(f => ['-label', path.basename(f, '.png').slice(5), f]), '-tile', '3x', '-geometry', `${W}x${H}+2+2`, '-quality', '86', path.resolve(here, out)]); };
let going = false; const bye = async () => { if (going) return; going = true; sheet(); console.log(`${files.length} pictures, errors: ${errors}`); await browser.close().catch(() => {}); server.close(); process.exit(errors ? 1 : 0); };
process.on('SIGTERM', bye); setTimeout(bye, +secs * 1000);
const listen = p => { p.on('pageerror', e => { errors++; say('[pageerror] ' + String(e).slice(0, 400)); }); p.on('console', m => { if (m.type() === 'error' && !/GPU stall|software|404|Failed to load/i.test(m.text())) { errors++; say('[console error] ' + m.text().slice(0, 500)); } else if (m.type() === 'warn' && /ahead|warm/.test(m.text())) say('[warning] ' + m.text().slice(0, 200)); }); };
const start = async more => {
  const p = await browser.newPage(); listen(p); await p.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(() => { let was = 0; window.__gaps = []; const f = t => { if (was) window.__gaps.push([Math.round(was), Math.round(t - was)]); was = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const t = Date.now(); await p.goto(url + '?nosw=1&q=smooth' + more, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction('window.__game && !document.getElementById("start").hidden', { timeout: Math.max(1000, left() - 15000), polling: 100 }); const up = Date.now() - t;
  await p.waitForFunction('document.body.classList.contains("ready")', { timeout: Math.max(1000, left() - 15000), polling: 100 });
  const s = await p.evaluate(() => ({ first: window.__game.orderedFirst ?? null, gaps: window.__gaps.sort((a, b) => b[1] - a[1]).slice(0, 5) })); say(`the start${more}: the title after ${(up / 1000).toFixed(1)} s, its buttons after ${((Date.now() - t) / 1000).toFixed(1)}; ${JSON.stringify(s.first)}; the longest stops (when, ms) ${JSON.stringify(s.gaps)}`); return p;
};
try {
  if (process.env.OLD) await (await start('&noorder=1')).close();
  const p = await start(''), snap = async name => { const f = path.join(here, `shots/last-${name}.png`); await p.screenshot({ path: f }); files.push(f); say(name); };
  await snap('title'); await p.evaluate(() => document.getElementById('fly').click()); await rest(7000); await snap('Fly at once'); await rest(9000); await snap('a little later');
  say(await p.evaluate(() => { const g = window.__game; return `in flight: ${g.started}, ${g.renderer.info.programs.length} shaders, ${JSON.stringify(g.warm)}, step ${g.pace?.step}`; }));
  await p.evaluate(() => { window.__game.end(); window.__game.hangar.open(); }); await rest(6000); await snap('hangar'); await p.evaluate(() => { const g = window.__game; g.hangar.close(); g.missions.start('last-light'); }); await rest(9000); await snap('mission'); await p.close();
  const page = await browser.newPage(); listen(page); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 }); await page.goto(url + '?nosw=1&still=1', { waitUntil: 'load', timeout: 120000 }); await page.waitForFunction('window.__ready === true', { timeout: Math.max(1000, left() - 9000) }); say('the staged page');
  const take = async (name, a) => {
    if (left() < 14000) return; const t = Date.now(); await page.evaluate(sky => { if (sky && window.SKY !== sky) { window.SKY = sky; __flight.game.scenery.setSky(sky); } }, a.sky);
    await page.evaluate(o => window.__flight.still(o), { w: W, h: H, frames: 4, rung: 2, ...a }); const f = path.join(here, `shots/last-${name}.png`); await (await page.$('#view')).screenshot({ path: f }); files.push(f); say(`${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  };
  await take('noon clouds', { sky: 'noon', pos: [25600, 1500, 38400], hdg: 20, pitch: 2 }); await take('low over land', { sky: 'noon', pos: [34800, 330, 31600], hdg: 20, pitch: -5 }); await take('noon sea', { sky: 'noon', pos: [30000, 40, 60000], hdg: 40, pitch: 0 });
  await take('dusk', { sky: 'dusk', pos: [25600, 900, 38400], hdg: 20, pitch: -4, boost: 1 }); await take('dusk clouds', { sky: 'dusk', pos: [25600, 1500, 38400], hdg: 60, pitch: 3 }); await take('from the seat', { sky: 'dusk', cam: 'cockpit', pos: [25600, 900, 38400], hdg: 20, pitch: 0 });
  await page.evaluate(() => { const g = __flight.game; try { g.carrier.place({ x: 25600, z: 60000, heading: 0, speed: 12 }); } catch (e) { console.warn('ahead: no ship: ' + e); } });
  await take('ship by night', { sky: 'night', pos: [25600 + 420, 95, 60000 + 520], hdg: -40, pitch: -6 });
  await take('storm', { sky: 'storm', pos: [25600, 400, 38400], hdg: 20, pitch: 2 }); await take('mist', { sky: 'mist', pos: [30500, 900, 33500], hdg: 48, pitch: -6 }); await take('night', { sky: 'night', pos: [34800, 500, 34800], hdg: 0, pitch: -6 });
} catch (e) { errors++; say('stopped: ' + String(e).slice(0, 300)); }
await bye();
