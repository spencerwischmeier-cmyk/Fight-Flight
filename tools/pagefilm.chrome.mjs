// From page to page, filmed on the real page (round 27): the page's own clock (performance.now, requestAnimationFrame, timers, every animation and transition of the styles) is taken over, so that a frame that
// takes this machine a second still shows what a phone shows 1/60 s later. One row of pictures for each crossing.
//   /home/claude/run/shot.sh 290 node tools/pagefilm.chrome.mjs shots/film.jpg [front,hangar,brief,pick,launch]      env VW, VH (852, 393), DPR (1), SKY (dusk), FRESH=1 (an aircraft just won waits in the hangar), VISIT=1 (what stands behind the title as he sees it, src/hangar-visit.js: a test has the plain drift)
// or stills of the title and the main menu, each {"page":"front"|"start","sky":"dusk","w":852,"h":393,"jet":"hd90"}:   STILLS='[...]' node tools/pagefilm.chrome.mjs shots/stills.jpg      (COLS: how many side by side)
// what is looked for: one motion, nothing flashes (a picture far darker or lighter than those round it is named), nothing jumps.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
const [out = 'shots/film.jpg', only = ''] = process.argv.slice(2), W = +(process.env.VW ?? 852), H = +(process.env.VH ?? 393), DPR = +(process.env.DPR ?? 1), root = path.resolve(import.meta.dirname, '..'), t0 = Date.now(), secs = () => `${Math.round((Date.now() - t0) / 1000)} s`;
const FILMS = [
  { id: 'front', do: `document.getElementById('front-go').click()`, at: [0, 50, 100, 150, 200, 250, 300, 600] },
  { id: 'hangar', do: `document.getElementById('hangar-open').click()`, at: [0, 33, 100, 150, 200, 300, 500, 900] },
  { id: 'home', do: `document.getElementById('hg-back').click()`, at: [0, 33, 100, 150, 200, 300, 500, 900] },
  { id: 'list', do: `document.getElementById('campaign').click()`, at: [0, 33, 66, 100, 150, 200, 300, 600] },
  { id: 'brief', do: `document.getElementById('ml-open').click()`, at: [0, 33, 66, 100, 200, 300, 500, 1200] },
  { id: 'pick', do: `document.getElementById('br-next').click()`, at: [0, 33, 100, 150, 200, 300, 400, 900] },
  { id: 'back', do: `document.getElementById('pk-back').click()`, at: [0, 33, 100, 150, 200, 300, 400, 900] },
  { id: 'launch', do: `document.getElementById('br-launch').click()`, at: [0, 200, 400, 600, 800, 1000, 1200, 2000] },
];
if (process.env.AT) for (const F of FILMS) if (only.split(',').includes(F.id)) F.at = JSON.parse(process.env.AT);          // (AT='[0,600,660,720]': other moments of the one crossing asked for)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 280000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio', '--hide-scrollbars'] });
const files = []; let errors = 0, cols = 8; const dir = `/tmp/film-${process.pid}`; fs.mkdirSync(dir, { recursive: true });
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '+3+2', '-background', '#333', '-fill', 'white', '-quality', '88', out]);
process.on('SIGTERM', () => { sheet(); process.exit(1); });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e?.stack ?? e).slice(0, 400)); });
const cdp = await page.createCDPSession(); if (H > W || W === 852) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: H > W ? { top: 59, bottom: 34 } : { left: 59, right: 59, bottom: 21 } });
await page.evaluateOnNewDocument(up => {
  const ids = ['last-light', 'harrow-watch', 'wasp-season', 'salt-road', 'midnight-hold']; localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map(id => [id, { cleared: true, rank: 'A', score: 6000, time: 200 }])))); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
  if (up) addEventListener('DOMContentLoaded', () => setInterval(() => document.documentElement.classList.add('ios', 'standalone'), 200));
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window), C = window.__film = { held: false, t: 0, cbs: [], timers: new Map(), n: 1e8, known: new WeakSet(), sleep: ms => new Promise(r => st(r, ms)) };
  performance.now = () => (C.held ? C.t : now()); const D0 = Date.now, d0 = D0() - now(); Date.now = () => (C.held ? Math.round(d0 + C.t) : D0());
  window.requestAnimationFrame = f => (C.held ? (C.cbs.push(f), C.n++) : raf(t => (C.held ? C.cbs.push(f) : f(t))));
  window.setTimeout = (f, ms = 0, ...a) => { if (!C.held || typeof f !== 'function') return st(f, ms, ...a); C.timers.set(++C.n, { at: C.t + ms, f: () => f(...a) }); return C.n; };
  window.clearTimeout = i => { if (!C.timers.delete(i)) ct(i); };
  C.hold = () => { C.t = now(); C.held = true; C.catch(); };
  C.catch = () => { for (const a of document.getAnimations()) if (!C.known.has(a)) { C.known.add(a); try { a.pause(); a.currentTime = 0; } catch { /* one that cannot be held */ } } };
  C.step = async ms => {
    C.catch(); C.t += ms;
    for (const a of document.getAnimations()) try { const e = a.effect?.getComputedTiming().endTime ?? 0, c = (a.currentTime ?? 0) + ms; if (Number.isFinite(e) && c >= e) a.finish(); else a.currentTime = c; } catch { /* gone meanwhile */ }
    for (const [i, x] of [...C.timers].sort((a, b) => a[1].at - b[1].at)) if (x.at <= C.t && C.timers.delete(i)) try { x.f(); } catch (e) { console.error(e); }
    const l = C.cbs; C.cbs = []; for (const f of l) try { f(C.t); } catch (e) { reportError(e); }
    await C.sleep(0); C.catch();
  };
}, true);
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1&nowarm=1${process.env.VISIT ? `&visit=${process.env.VISIT}` : ''}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.table', { timeout: 200000 }); console.log('ready', secs());
await page.evaluate(async sky => { const G = window.__game; if (sky) G.scenery.setHomeSky?.(sky); await G.hangar.works.fetchHall?.(); }, process.env.SKY ?? 'dusk'); await new Promise(r => setTimeout(r, 2500));
await page.evaluate(FRESH => { const G = window.__game, R = G.renderer, real = R.render.bind(R), C = window.__film; C.dark = false; if (G.menus.honours) G.menus.honours.off = true; if (G.progress) { G.progress.news = []; if (!FRESH) G.progress.record.fresh = {}; } const dark = (s, c) => { s?.updateMatrixWorld?.(); if (!c?.parent) c?.updateMatrixWorld?.(); }; R.render = (s, c) => (C.dark ? dark(s, c) : real(s, c)); const sky = G.jet.skyChanged; G.jet.skyChanged = function (...a) { const was = C.dark; C.dark = false; try { return sky.apply(this, a); } finally { C.dark = was; } }; C.hold(); }, !!process.env.FRESH);      // (the light of a new sky on the aircraft is a picture too, drawn once: left out, he was a black cut-out at dawn, in mist and by night)
// so many milliseconds of the page, a sixtieth at a time, and only the last of them drawn (`every`: all of them)
const pass = (ms, step = 1000 / 60) => page.evaluate(async (ms, step) => { const C = window.__film; let left = ms; while (left > 0.5) { const d = Math.min(step, left); left -= d; C.dark = left > 0.5; await C.step(d); } C.dark = false; }, ms, step);
await pass(3000, 100);
const mean = f => +spawnSync('convert', [f, '-resize', '32x16!', '-colorspace', 'Gray', '-format', '%[fx:mean*255]', 'info:']).stdout.toString();
const size = async (w, h) => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: h > w ? { top: 59, bottom: 34 } : w === 852 ? { left: 59, right: 59, bottom: 21 } : {} }); await page.setViewport({ width: w, height: h, deviceScaleFactor: DPR, isMobile: true, hasTouch: true }); };
const STILLS = process.env.STILLS ? JSON.parse(process.env.STILLS) : null;
for (const s of STILLS ?? []) try {
  await size(s.w ?? W, s.h ?? H);
  await page.evaluate(s => { const G = window.__game, F = document.getElementById('front'); document.documentElement.classList.add('ios', 'standalone'); if (s.sky) G.scenery.setHomeSky?.(s.sky); if (s.jet) G.jet.setAirframe(s.jet); if (s.visit) G.visit?.show(...s.visit); if (s.page === 'front' && F.hidden) G.menus.front.show(); if (s.page === 'start' && !F.hidden) document.getElementById('front-go').click(); }, s);
  if (s.jet) await page.evaluate(async id => { for (let i = 0; i < 100 && window.__game.jet.airframeId !== id; i++) await window.__film.sleep(100); }, s.jet);
  for (let i = 0; i < 24; i++) { await pass(600, 50); await page.evaluate(() => window.__film.sleep(120)); if (i > 2 && (!process.env.VISIT || await page.evaluate(() => window.__game.visit?.phase === 'show'))) break; } if (process.env.VISIT) await pass(1500, 50); if (s.js) { await page.evaluate(js => new Function(js)(), s.js); await pass(600, 50); await page.evaluate(() => window.__film.sleep(300)); } await page.evaluate(async () => { const C = window.__film; for (let i = 0; i < 14; i++) { C.dark = false; await C.step(16.7); } });      // (all drawn: the clouds are made over several pictures)
  const f = `${dir}/${String(files.length).padStart(2, '0')}-${s.name ?? s.jet ?? s.page}-${s.sky ?? ''}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 92 }); files.push(f); console.log(path.basename(f), secs());
} catch (e) { console.log('no', JSON.stringify(s), String(e).slice(0, 300)); }
if (STILLS) cols = +(process.env.COLS ?? 2); else for (const F of FILMS) try {
  const go = !only || only.split(',').includes(F.id), seen = [];
  if (go) { const f = `${dir}/${String(files.length).padStart(2, '0')}-${F.id}-before.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); seen.push(mean(f)); }
  await page.evaluate(js => { new Function(js)(); window.__film.catch(); }, F.do); await page.evaluate(() => window.__film.sleep(60)); let at = 0;
  if (F.id === 'brief') await page.evaluate(async () => { for (let i = 0; i < 80 && !window.__game.table.on; i++) await window.__film.sleep(50); });
  for (const t of go ? F.at.slice(1) : []) { await pass(t - at); at = t; const f = `${dir}/${String(files.length).padStart(2, '0')}-${F.id}-${t}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); seen.push(mean(f)); }
  if (go && seen.length < 6) while (seen.length % cols) seen.push(NaN);
  console.log(F.id, secs(), seen.map(v => v.toFixed(0)).join(' '), await page.evaluate(() => [window.__game.menus?.at, [...document.querySelectorAll('body>section:not([hidden])')].map(s => s.id).join('+')].join(' ')));
  await pass(1500, 50); await page.evaluate(() => window.__film.sleep(120));
} catch (e) { console.log('no', F.id, String(e).slice(0, 300)); }
sheet(); console.log(files.length, 'pictures,', errors, 'page errors', dir); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
