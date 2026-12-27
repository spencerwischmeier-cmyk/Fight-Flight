// Pictures of the hologram table on the real page, words and all, for as many minutes as there are (LIMIT=400 seconds): the debrief with the flight told again, an objective looked at, the second act, a rival,
// the day; and with them what only a browser can say: does a finger turn it, does the controller's ring take the eye along the list. usage: node tools/tablepics.chrome.mjs [folder]   (wide.jpg and up.jpg are the sheets)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 240000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let errors = 0, fails = 0; const t0 = Date.now(), out = process.argv[2] ?? 'shots/pics', LIMIT = +(process.env.LIMIT ?? 400) * 1000, said = w => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, w); fs.mkdirSync(out, { recursive: true });
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 500)); });
page.on('console', m => { if (m.type() === 'error' && !/404|GPU stall|ERR_/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries('last-light harrow-watch wasp-season salt-road midnight-hold cold-morning long-shadows slow-freight low-tide nightwharf needles-eye long-arms ironwake hard-frost rival-magpie rival-tollgate rival-wren rival-lamplighter rival-daybreak rival-oldseven long-swell small-light following-sea lights-out evensong'.split(' ').map(id => [id, { cleared: true, rank: 'A', score: 4000, time: 190 }]))));
  localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
  window.__pads = [null]; navigator.getGamepads = () => window.__pads;
  window.__press = async (i, ms = 140) => { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), p = { connected: true, mapping: 'standard', id: 'test pad', index: 0, axes: [0, 0, 0, 0], buttons: b, timestamp: performance.now() }; window.__pads = [p]; await new Promise(r => setTimeout(r, 120)); b[i] = { pressed: true, touched: true, value: 1 }; p.timestamp = performance.now(); await new Promise(r => setTimeout(r, ms)); b[i] = { pressed: false, touched: false, value: 0 }; await new Promise(r => setTimeout(r, 120)); };
});
await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1&gov=2`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 320000 }); said('the title');
await page.waitForFunction('window.__game?.menus?.honours', { timeout: 60000 }).then(() => page.evaluate(() => { const H = window.__game.menus.honours; H.off = true; if (H.up) H.shut(); })).catch(() => {});          // (what was won has a page before the main menu: not here)
const up = () => page.evaluate(() => ['front', 'start', 'free', 'pick', 'mission', 'hangar'].filter(id => { const e = document.getElementById(id); return !e.hidden && getComputedStyle(e).visibility !== 'hidden'; }).join(' '));
const tap = async sel => { const h = await page.$(sel); if (!h) throw new Error(`no ${sel}`); await h.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await sleep(120); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const text = sel => page.$eval(sel, e => e.textContent.trim());
const press = async (i, n = 1) => { for (let k = 0; k < n; k++) await page.evaluate(b => window.__press(b), i); await sleep(250); };
// ---- the pictures, one after another for as long as there is time
await page.evaluate(() => { document.querySelector('#front-go')?.click(); }); await page.waitForFunction('!!window.__game.table', { timeout: 60000 }); said('the table is there');
const shots = [], left = () => LIMIT - (Date.now() - t0), T = f => page.evaluate(`(t => (${f}))(window.__game.table)`);
const view = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const shoot = async name => { const f = path.join(out, `${String(shots.length).padStart(2, '0')}-${name}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); shots.push(f); said(name); };
const steps = (t, pick) => page.evaluate(async (t, pick) => { const T = window.__game.table, frame = () => new Promise(r => requestAnimationFrame(() => r())); await frame(); await frame(); for (let k = 0; k < 400 && !T.ground.ready; k++) T.ground.work(20); for (let s = 0; s < t; s += 0.05) { T.step(0.05); T.aim(); T.label(0.05); } if (pick != null) { document.querySelectorAll('#br-plan li')[pick].click(); for (let s = 0; s < 3.5; s += 0.05) { T.step(0.05); T.aim(); T.label(0.05); } } await frame(); await frame(); await frame(); }, t, pick);
const brief = async (id, t, w = 844, h = 390, pick = null) => { if (left() < 25000) { console.log('no time for', id); return; } await view(w, h); await page.evaluate(async id => { const G = window.__game, T = G.table, frame = () => new Promise(r => requestAnimationFrame(() => r())); if (!document.getElementById('mission-brief').hidden) document.getElementById('br-back').click(); G.missions.brief(id, true); for (let k = 0; k < 8 && !T.on; k++) await frame(); await frame(); await frame(); }, id); await steps(t, pick); await shoot(`${id}-${t}${pick != null ? '-pick' : ''}-${w}`); };
// the debrief first: it is new. A mission begun, a flight made up round its island, and won
await page.evaluate(() => window.__game.missions.start('cold-morning')); await page.waitForFunction('window.__game.started', { timeout: 30000 }).catch(() => {}); await sleep(400); said('flying');
await page.evaluate(() => {
  const G = window.__game, L = G.table.log, i = G.scenery.islands.find(i => i.name === 'Stonewake'), track = G.menus?.pages?.path?.track; L.clear('cold-morning'); let x = i.x - 9500, z = i.z + 8500, a = -0.7, y = 1500; const E = ['radar', 'gun', 'missile', 'fighter', 'gun', 'fuel', 'fighter'];
  for (let k = 0; k < 430; k++) { const d = Math.hypot(i.x - x, i.z - z), to = Math.atan2(i.z - z, i.x - x) + (d < 2600 ? 2.2 : k % 130 > 80 ? 1.2 : 0.1); a += Math.max(-0.16, Math.min(0.16, Math.atan2(Math.sin(to - a), Math.cos(to - a)))); const v = 95 + 60 * Math.sin(k * 0.06); x += Math.cos(a) * v; z += Math.sin(a) * v; y = Math.max(420, 1500 + 1100 * Math.sin(k * 0.045)); L.look(0.5, { x, y, z }); track?.step?.(0.5, x, y, z, v * 2); if (k % 55 === 48) { const e = E[(k / 55) | 0], air = e === 'fighter'; L.fell(air ? { x: x + 900 * Math.cos(a), y, z: z + 900 * Math.sin(a) } : { x: i.x + 700 * Math.cos(k), y: 200, z: i.z + 700 * Math.sin(k) }, e); } if (k === 215 || k === 330) L.hit({ x, y, z }); }
  G.missions.run._end(true, 'won'); });
await page.waitForFunction('!document.getElementById("mission-debrief").hidden || (document.getElementById("land-no") && document.getElementById("land-no").offsetParent)', { timeout: 25000 }).catch(() => {}); await page.evaluate(() => { if (document.getElementById('mission-debrief').hidden) window.__game.end(); });
await page.waitForFunction('window.__game.table.telling', { timeout: 15000 }).catch(() => {}); check('the debrief brings the table', await T('t.telling')); await sleep(1500);
console.log('its room', JSON.stringify(await T('t.free')), JSON.stringify(await page.evaluate(() => ['db-tabs', 'db-path', 'db-flown', 'db-next'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, r.left, r.top, r.right, r.bottom].map(v => (typeof v === 'number' ? Math.round(v) : v)); }))));
if (await T('t.telling')) { await steps(4); await shoot('debrief-early'); await steps(6); await shoot('debrief-later'); await steps(12); await shoot('debrief-all'); const yaw = await T('t.hand.yaw'); await page.touchscreen.touchStart(640, 190); for (let k = 1; k < 6; k++) await page.touchscreen.touchMove(640 - k * 20, 190); await page.touchscreen.touchEnd(); check('a finger turns it', Math.abs(await T('t.hand.yaw') - yaw) > 15, await T('t.hand.yaw'));
  await page.evaluate(() => document.querySelector('[data-db="score"]').click()); await sleep(900); await shoot('debrief-score'); await page.evaluate(() => document.querySelector('[data-db="path"]').click()); await view(667, 375); await sleep(300); await steps(6); await shoot('debrief-667'); await view(390, 844); await sleep(300); await steps(6); await shoot('debrief-up'); await view(844, 390); }
await page.evaluate(() => document.getElementById('db-menu').click()); await page.waitForFunction('!window.__game.table.on', { timeout: 8000 }).catch(() => {}); check('it goes with the page', !(await T('t.on')) && !(await page.evaluate(() => document.body.classList.contains('holo'))));
// the briefings: an objective looked at, the second act, a rival, the day
await brief('cold-morning', 9, 844, 390, 0);
check('a tap on an objective takes the eye there', (await T('t.pick && t.pick.i')) === 0);
await page.evaluate(() => { window.__game.table.release(); document.getElementById('br-back').focus(); }); await press(12); await press(12); const p1 = await T('t.pick && t.pick.i'); await press(15); const p2 = await T('t.pick && t.pick.i'); await press(14); const p3 = await T('t.pick && t.pick.i'); check('with a controller the ring takes it there, and left and right go along the list', p1 != null && p2 != null && p1 !== p2 || p2 !== p3, JSON.stringify([p1, p2, p3, await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent.slice(0, 30))])); await page.evaluate(() => { window.__pads = [null]; });
for (const [id, t, w, h, pick] of [['long-swell', 17], ['small-light', 27], ['following-sea', 15], ['lights-out', 16], ['lights-out', 21, 667, 375], ['evensong', 26], ['rival-wren', 16, 667, 375], ['daily', 14, 390, 844], ['nightwharf', 34, 667, 375, 4], ['harrow-watch', 24]]) await brief(id, t, w, h, pick);
if (left() > 60000) { await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await steps(1); await shoot('sharp'); }
console.log(`${fails} fail, page errors: ${errors}`); await browser.close(); server.close();
{ const { spawnSync } = await import('node:child_process'); const r = spawnSync('python3', ['-c', `
import sys; from PIL import Image
f=[Image.open(p).convert('RGB') for p in sys.argv[2:]]; wide=[i for i in f if i.width>i.height]; up=[i for i in f if i.width<=i.height]
def sheet(l,cols,w,name):
    if not l: return
    h=max(round(i.height*w/i.width) for i in l); s=Image.new('RGB',(cols*w,h*((len(l)+cols-1)//cols)))
    for n,i in enumerate(l): s.paste(i.resize((w,round(i.height*w/i.width))),((n%cols)*w,(n//cols)*h))
    s.save(sys.argv[1]+name,quality=88)
sheet(wide,2,844,'/wide.jpg'); sheet(up,3,390,'/up.jpg')`, out, ...shots], { encoding: 'utf8' }); if (r.status) console.log(r.stderr); }
process.exit(fails || errors ? 1 : 0);
