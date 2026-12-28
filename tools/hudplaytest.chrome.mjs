// The display in the real game, in a browser on a phone-sized page with real touches: a kill said where it happens, the radar
// tapped for the big map, a missile that puts it away, the seat's glass, and that nothing of the page's own words
// lies on another. Keeps three pictures (shots/hudplay-*.jpg). One start of the game, half a minute.
// usage: flock -w 300 /tmp/chrome.lock node tools/hudplaytest.chrome.mjs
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
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&q=low`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 90000 });
const tap = async sel => { const r = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
await tap('#fly'); await page.waitForFunction('window.__game.started && !document.body.classList.contains("holding")', { timeout: 30000 }); await sleep(600);
// what is on the flat display is heard by listening to its own words for a while
const listen = ms => page.evaluate(async ms => { const g = window.__game.hud.g, was = g.fillText, words = new Set(); g.fillText = function (t, x, y) { words.add(String(t)); return was.call(this, t, x, y); }; await new Promise(r => setTimeout(r, ms)); delete g.fillText; return [...words]; }, ms);
const stage = kind => page.evaluate(kind => {
  const G = window.__game, C = G.combat, f = G.flight; C.setEnabled(false); C.player.invuln = 1e9;
  const [e] = C.spawn(1, { kind, hold: 60 }); e.pos.copy(f.pos).addScaledVector(f.forward, 1100).addScaledVector(f.up, 60); e.fwd.copy(f.forward); e.vel.copy(f.forward).multiplyScalar(260); C.target = e; window.__e = e;
}, kind);
await stage('fighter'); await sleep(500);
await page.evaluate(() => { const C = window.__game.combat; C._kill(window.__e, 'missile'); });
const killed = await listen(700), note = await page.evaluate(() => document.getElementById('toast').textContent);
check('a kill is said where it happened, with its points, and not at the top too', killed.includes('DOWN') && killed.some(w => /^\+\d+$/.test(w)) && !/destroyed/i.test(note), `${killed.filter(w => /DOWN|\+/.test(w)).join(' ')} | notice: "${note}"`);
await stage('ace');
await page.evaluate(() => { const S = window.__game.hud.radar, T = document.getElementById('touch'), o = { pointerId: 7, pointerType: 'touch', clientX: S.x, clientY: S.y, bubbles: true, isPrimary: true }; T.dispatchEvent(new PointerEvent('pointerdown', o)); T.dispatchEvent(new PointerEvent('pointerup', o)); }); await sleep(250);
const up = await page.evaluate(() => window.__game.hud.mapUp === true), words = await listen(300); await page.screenshot({ path: 'shots/hudplay-map.jpg', type: 'jpeg', quality: 86 });
check('a tap on the radar brings up the map, with north and names on it', up && words.includes('N') && words.some(w => /^[A-Z][A-Z ]{5,}$/.test(w)), words.filter(w => /^[A-Z ]+$/.test(w)).join(', '));
// (it stays two seconds by the game's own clock, which on a crowded machine runs far behind the real one: so wait by that clock)
const from = await page.evaluate(() => window.__game.combat.now);
await page.waitForFunction(t => window.__game.combat.now > t + 2.6 || window.__game.hud.mapUp === false, { timeout: 60000 }, from).catch(() => {});
const later = await page.evaluate(() => ({ up: window.__game.hud.mapUp, now: window.__game.combat.now }));
check('...and it goes away by itself', later.up === false, `${(later.now - from).toFixed(1)} s of the game's clock`);
await page.evaluate(async () => { const { PLAYER_TARGET } = await import('/src/combat.js'), G = window.__game, C = G.combat, f = G.flight, p = f.pos.clone().addScaledVector(f.right, -1500).addScaledVector(f.forward, -700); C._launch(p, f.pos.clone().sub(p).normalize(), 500, PLAYER_TARGET, false); });
await sleep(200); const warn = await listen(500);
// (the radio's longest kind of line is put up and measured in one breath: a real line ending would take it away)
const boxes = await page.evaluate(() => { const o = {}; window.__game.sound.onSubtitle('enemy', 'Enemy pilot', 'He is on me, I cannot shake him. Somebody get him off my tail!'); for (const [n, s] of [['stat', '#stat'], ['radio', '#radio'], ['tools', '.tools'], ['pads', '.pads'], ['goal', '#objective']]) { const e = document.querySelector(s), r = e.getBoundingClientRect(); if (!e.hidden && r.width) o[n] = [r.left, r.top, r.right, r.bottom].map(Math.round); } return { o, warned: document.body.classList.contains('warned') }; });
await page.screenshot({ path: 'shots/hudplay-missile.jpg', type: 'jpeg', quality: 86 });
const names = Object.keys(boxes.o), over = []; for (let i = 0; i < names.length; i++) for (let j = 0; j < i; j++) { const a = boxes.o[names[i]], b = boxes.o[names[j]]; if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) over.push(`${names[i]} on ${names[j]}`); }
check('a missile: its word is up and the notices wait', warn.includes('MISSILE') && boxes.warned, warn.filter(w => /MISSILE| M$/.test(w)).slice(0, 3).join(', '));
check('the radio, the readouts and the buttons lie clear of each other', !!boxes.o.radio && over.length === 0, over.join(', ') || JSON.stringify(boxes.o));
await page.evaluate(() => { const C = window.__game.combat; for (const m of C.missiles) m.alive = false; const f = window.__game.flight, e = window.__e; window.__game.rig.mode = 'cockpit'; e.pos.copy(f.pos).addScaledVector(f.forward, 900).addScaledVector(f.up, 70); e.vel.copy(f.forward).multiplyScalar(f.speed); C.target = e; C.lock = 0.6; });
await sleep(900); const seat = await page.evaluate(() => ({ glass: window.__game.hud.glass, put: document.body.classList.contains('on-glass'), readouts: getComputedStyle(document.querySelector('.readouts')).display }));
await page.screenshot({ path: 'shots/hudplay-seat.jpg', type: 'jpeg', quality: 86 });
check('from the seat speed and height are on the glass, and the page\'s own are put away', seat.glass && seat.put && seat.readouts === 'none', JSON.stringify(seat));
check('no page errors', errors === 0);
console.log(fails ? `${fails} FAILED` : 'all checks passed');
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
