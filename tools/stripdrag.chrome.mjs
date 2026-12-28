// The rows of tiles under a finger: the aircraft before a mission, the skies of a free flight, the aircraft won. A real touch that begins ON a tile must move the row (`button{touch-action:none}` once held them fast, so that
// only the first five of twenty aircraft could be reached), the tap after it takes the tile under the finger, and the last tile can be reached. And in every page: nothing inside a list that scrolls holds the finger fast.
//   (through run/shot.sh) [JOINED=1] node tools/stripdrag.chrome.mjs [copy: .]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }); await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'] });
let pass = 0, fail = 0; const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (x === '' ? '' : `   [${x}]`)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage(); await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); page.on('pageerror', e => ok('no error', false, String(e).slice(0, 200)));
await page.evaluateOnNewDocument(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'blankchip.js'), 'utf8'));
await page.evaluateOnNewDocument(() => { localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); });
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1${process.env.JOINED ? '&joined=1' : ''}`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000, polling: 200 });
await page.evaluate(() => window.__game.progress.openAll()); const cdp = await page.createCDPSession();
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 12, radiusY: 12, force: 1 }] });
const swipe = async (x0, x1, y, slant = 0) => { await touch('touchStart', x0, y); for (let i = 1; i <= 10; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 10, y + slant * i / 10); await wait(16); } await wait(60); await touch('touchEnd'); await wait(700); };
const tap = async (x, y) => { await touch('touchStart', x, y); await wait(60); await touch('touchEnd'); await wait(900); };
const row = id => page.evaluate(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(), on = [...e.children].find(b => b.getAttribute('aria-pressed') === 'true')?.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width, at: Math.round(e.scrollLeft), most: e.scrollWidth - e.clientWidth, n: e.children.length, on: [...e.children].findIndex(b => b.getAttribute('aria-pressed') === 'true'), whole: !!on && on.left >= r.left - 1 && on.right <= r.right + 1 }; }, id);
const under = (id, x) => page.evaluate((id, x) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), t = document.elementFromPoint(x, r.y + r.height / 2)?.closest('button'); return [...e.children].indexOf(t); }, id, x);
async function strip(id, name) {
  let r = await row(id); if (r.most < 20) { ok(`${name}: all of it is in sight`, true, `${r.n} tiles`); return; }
  await page.evaluate(id => { document.getElementById(id).scrollLeft = 0; }, id); await wait(200); r = await row(id); const X = f => r.x + r.w * f;
  await swipe(X(.8), X(.2), r.y); const a = await row(id); ok(`${name}: a drag that begins on a tile moves the row`, a.at > r.w * .3, `${r.at} to ${a.at} of ${a.most}`); ok(`${name}: and takes no tile by the way`, a.on === r.on, `${r.on} ${a.on}`);
  const x = X(.55), t = await under(id, x), t2 = t >= 0 ? t : await under(id, x + 12), px = t >= 0 ? x : x + 12; await tap(px, r.y); const b = await row(id); ok(`${name}: a tap then takes the tile under the finger`, b.on === t2, `${t2}, taken ${b.on}`); ok(`${name}: and it is in sight whole`, b.whole);
  await swipe(X(.7), X(.3), r.y, 14); const c = await row(id); ok(`${name}: a drag a little aslant moves it too`, c.at > b.at + 20 || c.at >= c.most - 2, `${b.at} to ${c.at}`);
  for (let k = 0; k < 24 && (await row(id)).at < r.most - 2; k++) await swipe(X(.92), X(.08), r.y); const e = await row(id); ok(`${name}: the end can be reached`, e.at >= e.most - 2, `${e.at} of ${e.most}`);
  const last = await page.evaluate(id => { const q = document.getElementById(id).lastElementChild.getBoundingClientRect(); return q.x + q.width / 2; }, id); await tap(last, r.y); const f = await row(id); ok(`${name}: the last tile can be taken`, f.on === f.n - 1, `${f.on} of ${f.n}`);
  await swipe(X(.2), X(.8), r.y); ok(`${name}: and back again`, (await row(id)).at < f.at - 20);
}
const click = async id => { await page.evaluate(i => document.getElementById(i)?.click(), id); await wait(1500); };
await wait(1500); await click('front-go'); await wait(800);
for (const [W, H] of [[852, 393], [393, 852]]) {
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await wait(700); const how = W > H ? 'on its side' : 'upright';
  await page.evaluate(() => window.__game.missions.brief('long-swell')); await wait(2500); await click('br-next'); await wait(1500); await strip('pk-jets', `the aircraft before a mission, ${how}`); await click('pk-back'); await wait(600); await page.evaluate(() => document.getElementById('br-back')?.click()); await wait(800);
  await page.evaluate(() => { (document.getElementById('ml-back') ?? document.getElementById('mission-back'))?.click(); }); await wait(800); await click('free-open'); if (await page.evaluate(() => document.getElementById('free').hidden)) await page.evaluate(() => [...document.querySelectorAll('#start button')].find(b => /free/i.test(b.textContent))?.click()); await wait(1200);
  if (await page.evaluate(() => !document.getElementById('free').hidden)) { await strip('fr-skies', `the skies of a free flight, ${how}`); await page.evaluate(() => document.querySelector('#free [data-back]')?.click()); await wait(800); } else ok('the page of free flight opens', false, how);
  const held = await page.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e), x = /auto|scroll/.test(s.overflowX) && (!/pan-y$/.test(s.touchAction)), y = /auto|scroll/.test(s.overflowY) && !/^pan-x$/.test(s.touchAction); for (const k of [e, ...e.querySelectorAll('*')]) { const t = getComputedStyle(k).touchAction; if (t === 'none' && (x || y)) { bad.push(`${e.id || e.className}: ${k.tagName.toLowerCase()}.${k.className}`); break; } } } return bad; });
  ok(`no list in any page holds the finger fast, ${how}`, !held.length, held.join(', '));
}
console.log(`${pass} passed, ${fail} failed`); await browser.close(); server.close(); process.exit(fail ? 1 : 0);
