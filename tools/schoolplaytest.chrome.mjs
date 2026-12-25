// Flight school in the real game, on a phone-sized page with real touches: the question before the first flight, the card and
// the lit control, practice jets in front of the player, Leave in one tap, and Just fly. Two pictures (shots/schoolplay-*.jpg).
// (The whole flight, start to end, is flown in plain Node: tools/schooltest.node.mjs.) One start of the game, about a minute.
// usage: flock -w 300 /tmp/chrome.lock node tools/schoolplaytest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const page = await browser.newPage(), sleep = ms => new Promise(r => setTimeout(r, ms));
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 500)); });
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=low&school=1&takeoff=0`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 90000 });
const tap = async sel => { const r = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
const press = async words => { const h = await page.evaluateHandle(w => [...document.querySelectorAll('#school-ask button')].find(b => b.textContent.startsWith(w)), words); const r = await h.asElement().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
const until = (js, ms = 40000) => page.waitForFunction(js, { timeout: ms }).then(() => true, () => false), S = () => page.evaluate(() => { const G = window.__game, q = s => document.querySelector(s); return { mode: G.mode, on: G.school.on, step: G.school.step, words: q('#school p')?.textContent, card: !!q('#school') && !q('#school').hidden, lit: [...document.querySelectorAll('.teach')].map(e => e.id || e.className).join() }; });
await tap('#fly'); const asked = await until('!!document.getElementById("school-ask") && !window.__game.started', 5000);
check('a new pilot is asked first', asked);
await press('Learn'); const began = await until('window.__game.started && window.__game.school.step === "turn"');
let s = await S(); check('the first thing: a turn, the stick lit', began && s.mode === 'school' && s.card && /steer/.test(s.lit), JSON.stringify(s));
await page.evaluate(() => window.__game.school.jump('gun')); await until('window.__game.combat.target && window.__game.combat.target.on'); await sleep(900);
s = await S(); const foe = await page.evaluate(() => { const C = window.__game.combat, t = C.target; return { kind: t?.kind, dist: Math.round(t?.dist ?? 0), hurt: C.player.damage, n: C.alive }; });
check('the gun: one drone in front, in reach', s.step === 'gun' && foe.kind === 'drone' && foe.n === 1 && foe.dist < 2600, JSON.stringify(foe)); await page.screenshot({ path: 'shots/schoolplay-gun.jpg', type: 'jpeg', quality: 86 });
await page.evaluate(() => window.__game.school.jump('wing')); await until('window.__game.combat.friendsAlive > 0 && !document.getElementById("order").hidden'); await sleep(1200);
s = await S(); check('the wingman: the Wing button lit', s.step === 'wing' && s.lit === 'order', JSON.stringify(s)); await page.screenshot({ path: 'shots/schoolplay-wing.jpg', type: 'jpeg', quality: 86 });
await tap('#order'); await sleep(1200); s = await S(); check('...and pressed, it is done', s.lit !== 'order', JSON.stringify(s));
await tap('#school button'); const left = await until('!window.__game.started', 8000); s = await S();
check('Leave: one tap, back to the title, nothing lit', left && !s.on && !s.card && !s.lit && await page.evaluate(() => !document.getElementById('start').hidden), JSON.stringify(s));
await sleep(500); await tap('#fly'); await until('!!document.getElementById("school-ask")', 5000); await press('Just fly'); const free = await until('window.__game.started && window.__game.mode === "free"', 15000);
check('Just fly: the free flight that was pressed for', free && !(await S()).on);
check('no page errors', errors === 0);
console.log(fails ? `${fails} FAILED` : 'all passed'); await browser.close(); server.close(); process.exit(fails ? 1 : 0);
