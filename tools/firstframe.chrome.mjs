// The first frames of a flight, and of another sky by the button, in the real page: how long each took, and what was in the long ones (Chrome's own profiler, with what each function calls).
//   node tools/firstframe.chrome.mjs <copy> [<copy> ...] [runs=3] [top=22] [most=6] [only=free,another]     (through shot.sh; a fresh page every run, the copies turn about; for every frame the least of the runs)
// The page has its own clock (a sixtieth of a second a frame) and the chip is told to draw nothing: script, style and layout only. Shaders are all built before.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const A = process.argv.slice(2), opt = Object.fromEntries(A.filter(a => /^\w+=/.test(a)).map(a => a.split('='))), folders = A.filter(a => !/=/.test(a)), RUNS = +(opt.runs ?? 3), TOP = +(opt.top ?? 22), MOST = +(opt.most ?? 6);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const serve = root => new Promise(done => { const s = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(q.url.split('?')[0])] ?? 'application/octet-stream' }); r.end(e ? undefined : d); })).listen(0, () => done(s)); });
const EARLY = () => {
  let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const real = performance.now.bind(performance), C = window.__clock = { now: 0, began: 0, on: false, frames: [], real, hush: false }, raf = window.requestAnimationFrame.bind(window);
  performance.now = () => (C.on ? C.now + (C.began ? Math.min(real() - C.began, 50) : 0) : real()); window.requestAnimationFrame = f => { if (!C.on) return raf(f); C.frames.push(f); return 1e9 + C.frames.length; };
  C.take = () => { C.now = real(); C.on = true; }; C.step = (n, first) => { const ms = []; for (let i = 0; i < n; i++) { C.now += 1000 / 60; const a = C.began = real(); if (!i) first?.(); for (const f of C.frames.splice(0)) f(C.now); document.body.offsetHeight; ms.push(real() - a); C.began = 0; } return ms; };
  const P = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[k]; P[k] = function (...a) { if (!C.hush) f.apply(this, a); }; }
};
const DO = { 'free flight': () => window.__game.begin({ mode: 'free' }), 'another sky': () => document.getElementById('sky-next').click(), 'a third sky': () => document.getElementById('sky-next').click(), 'a flight again': () => window.__game.begin({ mode: 'free' }) };
const BEFORE = { 'another sky': () => { window.__game.takeoff?.skip?.(); }, 'a flight again': () => { window.__game.end(); } };
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const got = {}, what = {}, t0 = Date.now(), servers = new Map(); for (const f of folders) servers.set(f, await serve(path.resolve(f)));
for (let r = 0; r < RUNS; r++) for (const f of folders) {
  const tag = path.basename(path.resolve(f)), prof = r === RUNS - 1, page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(EARLY); page.on('pageerror', e => console.log(tag, 'page error', String(e).slice(0, 300)));
  await page.setRequestInterception(true); page.on('request', q => (/^(http:\/\/localhost|data:|blob:)/.test(q.url()) ? q.continue() : q.abort()));
  await page.goto(`http://localhost:${servers.get(f).address().port}/index.html?nosw=1&gov=0`, { waitUntil: 'load' }); await page.bringToFront(); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000, polling: 200 });
  const go = async n => { for (let i = 0; i < n; i += 60) { await page.evaluate(() => { const C = window.__clock; C.hush = true; C.step(60); C.hush = false; }); await new Promise(q => setTimeout(q, 5)); } };
  await page.evaluate(() => window.__clock.take()); for (let i = 0; i < 24; i++) { await go(120); if (await page.evaluate(() => window.__game.warm && window.__game.skiesAsked && !window.__game.ahead?.jobs?.length)) break; } await go(240);
  const cdp = await page.createCDPSession(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  for (const [name, act] of Object.entries(DO)) {
    if (opt.only && !opt.only.split(',').some(w => name.startsWith(w))) continue; if (BEFORE[name]) { await page.evaluate(BEFORE[name]); await go(300); }
    const key = `${name}|${tag}`, ms = []; for (const [n, first] of [[1, act], [1, null], [10, null]]) { if (prof) await cdp.send('Profiler.start');
    ms.push(...await page.evaluate(`(() => { const C = window.__clock; C.hush = true; try { return C.step(${n}, ${first}); } finally { C.hush = false; } })()`));
    if (prof) {
      const { profile: P } = await cdp.send('Profiler.stop'), up = new Map(), at = new Map(P.nodes.map(n => [n.id, n])), sum = {}, own = {}; for (const n of P.nodes) for (const k of n.children ?? []) up.set(k, n.id); const nm = n => `${n.callFrame.functionName || '(top)'} ${n.callFrame.url.split('/').pop().replace('.js', '')}:${n.callFrame.lineNumber + 1}`;
      P.samples.forEach((id, i) => { const us = P.timeDeltas[i + 1] ?? 0, seen = new Set(); own[nm(at.get(id))] = (own[nm(at.get(id))] ?? 0) + us; for (let k = id; k; k = up.get(k)) { const w = nm(at.get(k)); if (!seen.has(w)) { seen.add(w); sum[w] = (sum[w] ?? 0) + us; } } }); what[key] = (what[key] ? what[key] + '\n     ' : '') + `(frame ${ms.length}) ` + Object.entries(sum).filter(([w]) => !/\((root|program|idle)\)|pptr|^\(top\) :|step :|C\.step/.test(w)).sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([w, us]) => `${w} ${(us / 1000).toFixed(1)}${own[w] > 800 ? `(${(own[w] / 1000).toFixed(1)} itself)` : ''}`).join(', ');
    } }
    const b = got[key]; if (!b) got[key] = ms; else ms.forEach((m, i) => { if (m < b[i]) b[i] = m; });
    if (name === 'free flight') await go(120);
  }
  await page.close();
}
for (const [k, ms] of Object.entries(got).sort((a, b) => (a[0] < b[0] ? -1 : 1))) { console.log(`${k.replace('|', ', ')}: ${ms.slice(0, MOST).map(m => m.toFixed(1)).join(' ')} ms`); console.log('     ' + (what[k] ?? '')); }
console.log(((Date.now() - t0) / 1000).toFixed(0), 's'); await browser.close(); process.exit(0);
