// The net under the few words (src/word-net.js) in a real browser, with faults put in on purpose between the game and the chip: does the page begin again by itself, once, and is the picture right after it?
//   /home/claude/run/shot.sh 290 node tools/wordnet.chrome.mjs [none,text,count,sums,slots,throw,draw,flight] [copy]      (Q=joined=1: with the joined files)
// none: as it is. text: every ninth short text is spoilt. count: one list goes over with too few numbers (the chip says so). sums: every list loses its last four (nobody says so). slots: the upper sixteen slots hold nothing (nobody says so). throw: sending a list throws, from the first. draw: the same, but only once the title is up. flight: as `count`, in a flight: nothing may happen before he is on the menu again and has touched nothing for a while.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, '..')), mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' }, FAULTS = (process.argv[2] ?? 'none,text,count,sums,slots,throw,draw,flight').split(',');
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 280000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), ...a); let bad = 0;
for (const fault of FAULTS) {
  const room = await browser.createBrowserContext(), page = await room.newPage(), told = []; page.on('console', m => { if (/refused|proof|one list|GL_INVALID|Shader Error/.test(m.text())) told.push(m.text().slice(0, 160)); }); page.on('pageerror', e => { bad++; say('[pageerror]', String(e).slice(0, 300)); });
  await page.setViewport({ width: 320, height: 148, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(fault => {
    sessionStorage.starts = +(sessionStorage.starts ?? 0) + 1; const P = WebGL2RenderingContext.prototype, f4 = P.uniform4fv, bind = P.bindTexture, active = P.activeTexture, text = P.shaderSource; let n = 0, k = 0, unit = 0;
    if (fault === 'text') P.shaderSource = function (s, t) { return text.call(this, s, t.includes('uList[') && ++k % 9 === 0 ? t + '\nspoilt on purpose' : t); };
    if (fault === 'count' || fault === 'flight') P.uniform4fv = function (l, d, ...r) { return r.length === 2 && ++n >= 900 && (fault === 'count' ? n === 900 : window.__spoil && !(window.__spoil = false)) ? f4.call(this, l, d, 0, 3) : f4.call(this, l, d, ...r); };
    if (fault === 'sums') P.uniform4fv = function (l, d, ...r) { return r.length === 2 && r[1] > 4 ? f4.call(this, l, d, 0, r[1] - 4) : f4.call(this, l, d, ...r); };
    if (fault === 'throw' || fault === 'draw') P.uniform4fv = function (l, d, ...r) { if (r.length === 2 && (fault === 'throw' || document.body?.classList.contains('ready'))) throw new TypeError('put in on purpose'); return f4.call(this, l, d, ...r); };
    if (fault === 'slots') { P.activeTexture = function (u) { unit = u - 0x84C0; return active.call(this, u); }; P.bindTexture = function (w, t) { return bind.call(this, w, unit >= 16 ? null : t); }; }
  }, fault);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&menus=1&q=smooth${process.env.Q ? '&' + process.env.Q : ''}`, { waitUntil: 'domcontentloaded' });
  // (until the proof is made, or the page has begun again and is through with it there)
  const wants = fault === 'none' || fault === 'text' ? 1 : 2, look = () => page.evaluate(() => { const g = window.__game, n = g?.net; return n ? { starts: +sessionStorage.starts, warm: !!g.warm, proved: n.proved ?? '', asks: n.asks, full: n.full, layer: !!g.words, back: g.words?.list?.back ?? 0, shaders: g.words?.list?.shaders ?? 0, say: n.say(), mark: n.mark, errors: g.errors.list.map(e => e.m) } : null; }).catch(() => null);
  if (fault === 'flight') {
    const at = f => page.evaluate(f).catch(() => null), till = async (f, n) => { for (let i = 0; i < n; i++) { if (await at(f)) return true; await new Promise(r => setTimeout(r, 500)); } return false; };
    await till(() => window.__game?.net?.proved, 120); const before = await look(); await at(() => { __game.begin({ mode: 'free' }); setTimeout(() => { window.__spoil = true; }, 1500); }); await new Promise(r => setTimeout(r, 14000)); const flying = await look(); await at(() => { __game.end(); }); await new Promise(r => setTimeout(r, 7000)); const reading = await look(), page_ = await at(() => { const a = document.getElementById('after'), up = !a.hidden; if (up) document.getElementById('af-menu').click(); return up; }); const t = Date.now(), went = await till(() => +sessionStorage.starts === 2, 80);
    say('  title', before?.say, '| in the flight:', flying?.starts, 'start,', flying?.asks, 'asks,', flying?.say, `| ${page_ ? 'the flight\u2019s own page' : 'no page'}, seven seconds:`, reading?.starts, 'start | on the menu', went ? `begun again after ${((Date.now() - t) / 1000).toFixed(1)} s` : 'NOT begun again'); if (flying?.starts !== 1 || reading?.starts !== 1 || !went) bad++;
  }
  let s = null; for (let i = 0; i < 90; i++) { await new Promise(r => setTimeout(r, 1000)); const q = await look(); if (q) s = q; if (q?.warm && q.starts >= wants && (q.proved || q.mark.ok || q.full) && q.asks >= 2) break; }
  await new Promise(r => setTimeout(r, 2500)); s = (await look()) ?? s; await page.screenshot({ path: path.join(import.meta.dirname, '..', 'shots', `net-${fault}.png`) });
  const right = s && (fault === 'none' ? s.starts === 1 && s.layer && s.proved === 'right' && !s.back : fault === 'text' ? s.starts === 1 && s.layer && s.back > 5 && s.proved === 'right' : s.starts === 2 && s.full && !s.layer); if (!right) bad++;
  say(right ? 'PASS' : 'FAIL', fault, JSON.stringify(s), told.slice(0, 3).join(' | ')); await room.close();
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
