// "How it ran" (src/how-it-ran.js), the line he photographs for us: Settings and the pause menu, Picture, on the real page at a phone's sizes with what the phone keeps for itself (the notch, the home
// bar), a white and a black world behind, with the longest words that can come and with ordinary ones. Measured: all of it on the glass, nothing over or under another thing, nothing cut, how strongly
// the letters stand out from what is behind them. The game on a chip that draws nothing (tools/blankchip.js). Pictures: shots/ran/*.jpg, joined on shots/ran.jpg.
//   /home/claude/run/shot.sh 280 node tools/ranlook.chrome.mjs [name of the joined picture]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
const root = path.resolve(process.env.GAME ?? path.resolve(import.meta.dirname, '..')), here = path.resolve(import.meta.dirname, '..'), name = process.argv[2] ?? 'ran', out = path.join(here, 'shots', name); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--hide-scrollbars', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio'] });
const LONGEST = { name: 'Midnight Hold', n: 40000, ms: 1514000, late: 4983, low: -1, high: 7, held: 1214000, top: [{ ms: 1684, t: 1398, why: 'missile camera' }, { ms: 1151, t: 1202, why: 'special weapon' }, { ms: 1044, t: 611, why: 'change of sky' }] };
const PLAIN = { name: 'Salt Road', n: 22000, ms: 372000, late: 80, low: 1, high: 3, held: 0, top: [{ ms: 84, t: 214, why: 'blast' }, { ms: 51, t: 2, why: 'take-off' }, { ms: 44, t: 301, why: 'lightning' }] };
const SIZES = { up: [390, 844, { top: 59, bottom: 34 }], side: [844, 390, { left: 59, right: 59, bottom: 21 }], small: [667, 375, {}], smallup: [375, 667, { top: 20 }] };
let bad = 0; const sleep = ms => new Promise(r => setTimeout(r, ms)), shots = [], t0 = Date.now(), said = t => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${t}`);
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); page.on('pageerror', e => said('page error ' + e.message));
  await page.evaluateOnNewDocument(fs.readFileSync(path.join(here, 'tools/blankchip.js'), 'utf8'));
  await page.evaluateOnNewDocument(() => { const c = (rank, score, time) => ({ cleared: true, rank, score, time }); localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': c('S', 5000, 130), 'harrow-watch': c('A', 4000, 190), 'wasp-season': c('B', 6100, 190), 'salt-road': c('A', 6100, 210) }));
    localStorage.setItem('sft-rate', '1'); localStorage.setItem('sft-ran-paint', '0'); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
    const go = window.requestAnimationFrame.bind(window); window.__slow = 0; window.requestAnimationFrame = f => go(t => (window.__slow ? setTimeout(() => f(performance.now()), window.__slow) : f(t))); });
  await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded', timeout: 200000 }); await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 }); said('ready');
  await page.evaluate(() => { window.__slow = 260; window.G = window.__game; window.$ = id => document.getElementById(id); let i = document.createElement('div'); i.id = 'behind-all'; i.style.cssText = 'position:fixed;inset:0;z-index:-1'; document.body.prepend(i); document.body.style.background = 'none'; for (const c of document.querySelectorAll('body>canvas')) c.style.opacity = 0; window.behind = css => { i.style.background = css; }; $('front-go').click(); });
  await sleep(700); const cdp = await page.createCDPSession();
  const put = o => page.evaluate(o => { const R = G.ran; R.old = o; R.clear(); Object.assign(R, o); R.at = performance.now(); G.upAfter = 12934; G.net ??= {}; G.net.say = () => (o.held ? 'short words: numbers in full; 110 of 110 shaders as before' : 'short words'); G.world.light = o.held ? null : {}; }, o);
  const wrong = on => page.evaluate(on => { if (on) G.net.say = () => 'all words: 1282, hangar, both ways'; G.errors.list = on ? [{ t: Date.now() - 864e5, m: "undefined is not an object (evaluating 'this.enemies[k].turrets.of.position.distanceToSquared')", w: 'main 3:188213 < NVXA 214:120334', p: 'Midnight Hold 23:18 landing', n: 12, v: 'x' }, { t: Date.now(), m: 'b', w: '', p: '', n: 1, v: 'x' }] : []; G.errors.turn = 0; G.errors.onChange?.(); $('rate-said').textContent = `${G.started ? '' : 'Last flight: '}98.6% on time \u00b7 sharpest \u00b7 2059\u00d7951 \u00b7 phone held at 30`; }, on);
  const measure = inset => page.evaluate(inset => { const e = $('rate-ran'), o = []; if (!e || e.hidden || !e.offsetParent) return ['not there']; const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight, l = inset.left ?? 0, R = W - (inset.right ?? 0), t = inset.top ?? 0, b = H - (inset.bottom ?? 0);
    const g = document.createRange(); g.selectNodeContents(e); const q = [...g.getClientRects()], x0 = Math.min(...q.map(k => k.left)), x1 = Math.max(...q.map(k => k.right)), y0 = Math.min(...q.map(k => k.top)), y1 = Math.max(...q.map(k => k.bottom)); if (x0 < l || x1 > R || y0 < t || y1 > b) o.push(`outside: ${[x0, y0, x1, y1].map(Math.round)} in ${[l, t, R, b]}`);
    for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p), k = p.getBoundingClientRect(); if (/auto|scroll|hidden/.test(c.overflowY + c.overflowX) && (y1 > k.bottom + 1 || y0 < k.top - 1 || x1 > k.right + 1)) o.push(`cut by ${p.id || p.className}: its foot ${Math.round(k.bottom)}, the words' ${Math.round(y1)}`); }
    for (const k of document.querySelectorAll('#menu :is(button,.row,h2,p,span)')) { if (k === e || k.contains(e) || e.contains(k) || !k.offsetParent || getComputedStyle(k).visibility === 'hidden') continue; const z = k.getBoundingClientRect(); if (z.width && z.left < x1 - 1 && z.right > x0 + 1 && z.top < y1 - 1 && z.bottom > y0 + 1) o.push(`over ${k.id || k.textContent.trim().slice(0, 20)}`); }
    const f = getComputedStyle(e); o.unshift(`${Math.round(x1 - x0)}x${Math.round(y1 - y0)}, ${f.fontSize}, ${new Set(q.map(k => Math.round(k.top))).size} lines`); return o; }, inset);
  const shoot = async (what, k, only) => { const [w, h, inset] = SIZES[k]; await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: inset }); await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await sleep(350);
    { const w = await page.evaluate(() => { const e = $('menu-where'); return e.offsetParent ? e.offsetHeight : -1; }); if (w > 0 && w < 15) { bad++; console.log(`!!  the word under the heading is squeezed to ${w}`); } }
    for (const [light, css] of only ?? [['light', '#f4f6f7'], ['dark', '#04060a']]) { await page.evaluate(css => { behind(css); for (const a of document.getAnimations()) try { a.finish(); } catch { /* one that never ends */ } }, css); const f = path.join(out, `${what}-${k}-${light}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); shots.push(f); }
    const m = await measure(inset); if (m.length > 1 || m[0] === 'not there') bad++; console.log(`${m.length > 1 || m[0] === 'not there' ? '!!  ' : '    '}${what} ${w}x${h}: ${m.join('; ')}`); };
  for (const [what, o] of [['settings', LONGEST], ['settings-plain', PLAIN]]) { await put(o); await page.evaluate(() => { if (!$('menu').hidden) $('resume').click(); $('settings-open').click(); }); await sleep(300); await page.evaluate(() => document.querySelector('[data-set-tab="picture"]').click()); await sleep(200); for (const k of what === 'settings' ? ['up', 'side', 'small', 'smallup'] : ['up', 'side']) await shoot(what, k, what === 'settings' ? undefined : [['dark', '#04060a']]); }
  console.log('     ' + await page.evaluate(() => $('rate-ran').innerText));
  await put(LONGEST); await page.evaluate(() => { $('resume').click(); $('settings-open').click(); }); await sleep(300); await wrong(true); await page.evaluate(() => { $('resume').click(); $('settings-open').click(); }); await sleep(300); await page.evaluate(() => document.querySelector('[data-set-tab="picture"]').click()); await sleep(200); await wrong(true); for (const k of ['up', 'side', 'small']) await shoot('settings-wrong', k, [['dark', '#04060a']]);
  await page.evaluate(() => { $('resume').click(); G.missions.start('last-light'); }); await sleep(2500); await put(LONGEST); await page.evaluate(() => { $('takeoff').hidden = true; G.setPaused(true); document.querySelector('[data-set-tab="picture"]').click(); }); await sleep(400);
  for (const k of ['up', 'side', 'small', 'smallup']) await shoot('pause', k);
  console.log('     ' + await page.evaluate(() => $('rate-ran').innerText));
  await page.evaluate(() => { G.setPaused(false); G.end(); $('mission').hidden = true; G.begin({ mode: 'free' }); }); await sleep(2500); await put(LONGEST); await page.evaluate(() => { $('takeoff').hidden = true; G.setPaused(true); document.querySelector('[data-set-tab="picture"]').click(); }); await sleep(400);
  for (const k of ['up', 'side', 'small', 'smallup']) await shoot('pausefree', k, [['light', '#f4f6f7']]);
  await wrong(false); for (const k of ['up', 'side']) await shoot('pausefree-right', k, [['light', '#f4f6f7']]);
} catch (e) { bad++; console.log('!! ' + (e?.stack ?? e)); }
await browser.close(); server.close();
execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
fs=sys.argv[2:]; ups=[f for f in fs if '-up-' in f or '-smallup-' in f]; sides=[f for f in fs if f not in ups]
for tag,l,w,cols in (('up',ups,560,5),('side',sides,900,3)):
    ims=[]
    for f in l:
        i=Image.open(f); k=w/i.width; i=i.resize((w,int(i.height*k)),Image.LANCZOS); ImageDraw.Draw(i).text((6,4),f.split('/')[-1],fill=(255,0,90)); ims.append(i)
    if not ims: continue
    h=max(i.height for i in ims); rows=(len(ims)+cols-1)//cols; s=Image.new('RGB',(cols*(w+8),rows*(h+8)),(90,0,60))
    for n,i in enumerate(ims): s.paste(i,((n%cols)*(w+8),(n//cols)*(h+8)))
    s.save(sys.argv[1]+'-'+tag+'.jpg',quality=88)
`, path.join(here, 'shots', name), ...shots]);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
