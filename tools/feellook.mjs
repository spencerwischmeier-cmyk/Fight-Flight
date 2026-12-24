// One look at what only a browser can show, in one short run of headless Chrome: the head-up glass from the seat
// against a noon and a night sky, photo mode, and how long the frames were around the first missile, gun burst and
// flare of a flight (a shader built in flight shows as one long frame).
// usage: flock -w 300 /tmp/chrome.lock node tools/feellook.mjs ['&extra=query'] [name]   -> shots/<name>-*.jpg and one line of numbers
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const extra = process.argv[2] ?? '', name = process.argv[3] ?? 'look', W = 844, H = 390;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { if (msg.type() === 'error' && !/GPU stall|fallback to software|404/.test(msg.text())) console.log('[console error]', msg.text().slice(0, 300)); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = n => page.screenshot({ path: `shots/${name}-${n}.jpg`, type: 'jpeg', quality: 88 });
const t0 = Date.now(), out = {};
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&perf=1${extra}`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 200000 });
out.loadS = +((Date.now() - t0) / 1000).toFixed(1);
await sleep(400);
// every sky is worked out ahead behind the title, a step a frame (round 6): wait for that, as a player reading the title does
out.skies = await page.evaluate(async () => { const G = window.__game, f = n => new Promise(d => { const s = () => (n-- > 0 ? requestAnimationFrame(s) : d()); s(); }); let n = 0; while (!G.skiesAsked && n++ < 300) await f(1); await f(16);
  if (new URLSearchParams(location.search).has('skywarm')) while (!G.skiesDrawn && n++ < 400) await f(1);      // ('&skywarm=1': an unseen frame under each sky too)
  return { asked: !!G.skiesAsked, drawn: !!G.skiesDrawn, frames: n }; });
const b = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
// every frame's length from here on
await page.evaluate(() => { window.__ft = []; let l = performance.now(); (function f() { const n = performance.now(); window.__ft.push(n - l); l = n; requestAnimationFrame(f); })(); });
const frames = async from => page.evaluate(i => { const a = window.__ft.slice(i).sort((x, y) => x - y); return { n: a.length, median: Math.round(a[a.length >> 1] ?? 0), worst: Math.round(a[a.length - 1] ?? 0), next: Math.round(a[a.length - 2] ?? 0), at: window.__ft.length, programs: window.__game.renderer.info.programs.length, warm: window.__game.warm ?? null }; }, from);
await sleep(2600);
out.settled = await frames(3);
// the first missile, gun burst and flare of the flight
await page.keyboard.press('KeyF'); await sleep(700);
await page.keyboard.down('KeyG'); await sleep(500); await page.keyboard.up('KeyG');
await page.keyboard.press('KeyX'); await sleep(900);
out.firing = await frames(out.settled.at);
out.perf = await page.evaluate(() => document.getElementById('perf')?.textContent ?? '');
// the glass from the seat: noon, then night
await page.evaluate(() => { window.__game.rig.mode = 'cockpit'; window.__game.scenery?.setSky('noon'); });
await sleep(1500); await shot('noon');
out.skyMs = { noon: await page.evaluate(() => window.__game.scenery?.skyMs ?? null) };
// a cockpit of an aircraft's own (made up: a tub of boxes, one screen, four dials, no glass, so a gunsight ring),
// with a friend ahead; then the friend from the chase view; then the aircraft's own cockpit back
out.seat = await page.evaluate(async () => { const m = await import('/src/cockpit.js'), G = window.__game; G.setSeat(m.madeUpSeat(G.jet.eye)); const f = G.combat.spawnFriends?.(1, { bearing: 6, distance: 500 }) ?? []; return { sight: G.hud.sight, pane: G.hud.pane, needles: G.jet.cockpit.needles.length, friends: f.length }; });
await sleep(1300); await shot('seat');
out.seatDrawn = await page.evaluate(() => { const G = window.__game, r = { ring: G.hud.ring, friendMarks: G.hud.friendMarks, drawsFriends: G.hud.drawsFriends }; G.rig.mode = 'chase'; return r; });
await sleep(700); await shot('friend');
out.friendChase = await page.evaluate(() => { const G = window.__game, r = { friendMarks: G.hud.friendMarks, friendBlips: G.hud.friendBlips, loops: G.sound.loopState?.() ?? null }; G.setSeat(); G.rig.mode = 'cockpit'; return r; });
await sleep(300);
await page.evaluate(() => { window.__game.scenery?.setSky('night'); });
await sleep(1500); await shot('night');
out.skyMs.night = await page.evaluate(() => window.__game.scenery?.skyMs ?? null);
out.glass = await page.evaluate(() => ({ on: window.__game.hud.glass, fs: window.__game.hud._fs }));
out.cockpit = await frames(out.firing.at);      // (the first look round the cockpit, and two changes of sky)
out.top = await page.evaluate(() => window.__game.perf?.top ?? null);
// the comfort row: "Shake only" keeps the camera's movement and never greys the picture
out.comfort = await page.evaluate(() => { const G = window.__game, b = document.querySelector('[data-comfort="shake"]'); if (!b) return null; const was = document.querySelector('[data-comfort][aria-pressed="true"]')?.dataset.comfort; b.click(); const r = { feel: G.rig.feel, pressed: b.getAttribute('aria-pressed') }; document.querySelector(`[data-comfort="${was}"]`)?.click(); return r; });
// photo mode
await page.evaluate(() => { window.__game.scenery?.setSky('dusk'); window.__game.rig.mode = 'chase'; });
await sleep(700);
await page.evaluate(() => window.__game.setPaused(true)); await sleep(350); await shot('pause');
// the pause menu with everything it can show (six rows a column since the Wingman row): it must not scroll on a phone
// held sideways, at 390 px high or at 375, and no button may be under 44 px
const menuFit = () => page.evaluate(() => { const m = document.getElementById('menu'), s = m.querySelector('.sheet').getBoundingClientRect(), seen = e => e.getClientRects().length > 0;
  return { h: innerHeight, sheet: [Math.round(s.top), Math.round(s.bottom)], scrolls: m.scrollHeight > m.clientHeight + 1, rows: [...m.querySelectorAll('.col')].map(c => [...c.querySelectorAll('.row')].filter(seen).length),
    small: [...m.querySelectorAll('button')].filter(seen).filter(b => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length }; });
await page.evaluate(() => { for (const id of ['fullscreen', 'install2', 'row-sky']) { const e = document.getElementById(id); if (e) e.hidden = false; } });
out.menu844 = await menuFit(); await shot('pause844');
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(700);
out.menu667 = await menuFit(); await shot('pause667');
await page.evaluate(() => { const e = document.getElementById('row-rumble'); if (e) { e.dataset.was = e.hidden ? '1' : ''; e.hidden = false; } });
out.menu667rumble = await menuFit();
await page.evaluate(() => { const e = document.getElementById('row-rumble'); if (e) e.hidden = e.dataset.was === '1'; });
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(600);
out.photoButton = await page.evaluate(() => { const r = document.getElementById('photo-open')?.getBoundingClientRect(); return r ? [Math.round(r.width), Math.round(r.height)] : null; });
await page.evaluate(() => document.getElementById('photo-open').click()); await sleep(700); await shot('photo1');
await page.evaluate(() => { document.getElementById('photo-burner').click(); document.getElementById('photo-sweep').click(); });
await page.touchscreen.touchStart(300, 150); for (let i = 1; i <= 6; i++) { await page.touchscreen.touchMove(300 + i * 30, 150 + i * 6); await sleep(40); } await page.touchscreen.touchEnd();
await sleep(1100); await shot('photo2');
out.photo = await page.evaluate(() => { const p = window.__game.photo, c = p.cam; return { on: p.on, yaw: +c.yaw.toFixed(2), pitch: +c.pitch.toFixed(2), dist: +c.dist.toFixed(1), burner: p.burner, sweep: p.sweep, paused: window.__game.paused, hudHidden: getComputedStyle(document.getElementById('hud')).display === 'none', row: [...document.querySelectorAll('#photo-row button')].map(b => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }) }; });
await page.evaluate(() => { document.getElementById('photo-sky').click(); document.getElementById('photo-hide').click(); }); await sleep(1300); await shot('photo3');
await page.evaluate(() => document.getElementById('photo-back').click()); await sleep(300);
out.after = await page.evaluate(() => ({ photo: window.__game.photo.on, menuUp: !document.getElementById('menu').hidden, sky: window.__game.scenery?.sky, bodyPhoto: document.body.classList.contains('photo') }));
await page.evaluate(() => window.__game.setPaused(false)); await sleep(500);
out.resumed = await page.evaluate(() => ({ paused: window.__game.paused, mode: window.__game.rig.mode }));
out.tookS = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
console.log(`errors: ${errors}`);
await browser.close(); server.close();
