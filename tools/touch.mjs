// Works the fight controls by touch, the way a thumb would, and reports what each one did.
// usage: node tools/touch.mjs <w> <h> <dpr> <prefix>
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { gameClock, intoRock } from './gameclock.mjs';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const [w, h, dpr, prefix] = [+(process.argv[2] ?? 844), +(process.argv[3] ?? 390), +(process.argv[4] ?? 2), process.argv[5] ?? 'shots/touch'];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
let clock = null;
const sleep = ms => clock.pass(ms);                // (by the game's clock, not the wall's: gameclock.mjs)
const tapEl = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(250); };
const state = () => page.evaluate(() => {
  const c = window.__game.combat, P = c.player;
  return { now: +c.now.toFixed(2), wave: c.wave, alive: c.alive, enabled: c.enabled, target: c.enemies.indexOf(c.target), ammo: P.ammo, flares: P.flares, dmg: P.damage,
    boxes: c.enemies.map((e, i) => e.alive && e.on ? [i, Math.round(e.sx), Math.round(e.sy)] : null).filter(Boolean), cls: document.body.className,
    stat: document.getElementById('stat').innerText.replace(/\s+/g, ' '), menu: !document.getElementById('menu').hidden };
});
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
clock = await gameClock(page);
await sleep(800);
await clock.shot(`${prefix}-1-start.jpg`);
await tapEl('#fly');
await sleep(600);
check('Fly starts the game', (await state()).cls.includes('flying'));
// wait for the first wave to show up as boxes on screen
await clock.until('window.__game.combat.alive >= 2 && window.__game.combat.target', 60);
const seen = await clock.until('window.__game.combat.enemies.filter(e => e.alive && e.on).length >= 2', 20);
let s = await state();
await clock.shot(`${prefix}-2-wave.jpg`);
let s2 = s;
if (seen) {
  const other = s.boxes.find(b => b[0] !== s.target) ?? s.boxes[0];
  // a 70 ms tap, stamped by hand: this test rig can otherwise take half a second to deliver the lift-off
  const c0 = await page.createCDPSession(), now = Date.now() / 1000;
  await c0.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: other[1], y: other[2], id: 7 }], timestamp: now });
  await c0.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: now + 0.07 });
  await sleep(300);
  s2 = await state();
  check('tapping a jet picks one', s2.target !== s.target && s2.target >= 0, `was ${s.target}, tapped ${other[0]}, now ${s2.target}; boxes ${JSON.stringify(s.boxes)}`);
} else console.log('SKIP tapping a jet (fewer than two boxes in view on this run)');
await tapEl('#target'); let s3 = await state();
check('Target moves to another jet', s3.target !== s2.target, `${s2.target} -> ${s3.target}`);
await tapEl('#flare'); let s4 = await state();
check('Flare drops one', s4.flares === s3.flares - 1, `${s3.flares} -> ${s4.flares} (time ${s3.now} -> ${s4.now}, wave ${s3.wave} -> ${s4.wave}, first seen at ${s.now} wave ${s.wave})`);
await tapEl('#missile'); let s5 = await state();
check('Missile fires one', s5.ammo === s4.ammo - 1, `${s4.ammo} -> ${s5.ammo}`);
await sleep(700);
await clock.shot(`${prefix}-3-fired.jpg`);
// thumb stick and a held Boost together still work with the new buttons around
const cdp = await page.createCDPSession();
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const hdg0 = await page.evaluate(() => window.__game.flight.heading), spd0 = await page.evaluate(() => window.__game.flight.speed);
const bb = await (await page.$('#boost')).boundingBox(), sx = w * 0.2, sy = h * 0.7;
await touch('touchStart', [{ x: sx, y: sy, id: 1 }]);
await touch('touchMove', [{ x: sx + 55, y: sy, id: 1 }]);
await touch('touchStart', [{ x: sx + 55, y: sy, id: 1 }, { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, id: 2 }]);
await sleep(1800);
const hdg1 = await page.evaluate(() => window.__game.flight.heading), spd1 = await page.evaluate(() => window.__game.flight.speed);
await clock.shot(`${prefix}-4-turn.jpg`);
await touch('touchEnd', []);
check('stick turns right', hdg1 < hdg0 - 0.05, `${hdg0.toFixed(2)} -> ${hdg1.toFixed(2)}`);
check('Boost speeds up', spd1 > spd0 + 20, `${Math.round(spd0)} -> ${Math.round(spd1)} m/s`);
await sleep(600);
// one thumb cannot hold two buttons: Brake with the stick well over is the high-G turn
const kb = await (await page.$('#brake')).boundingBox();
const v0 = await page.evaluate(() => window.__game.flight.speed);
await touch('touchStart', [{ x: sx, y: sy, id: 1 }]);
await touch('touchMove', [{ x: sx + 56, y: sy, id: 1 }]);
await touch('touchStart', [{ x: sx + 56, y: sy, id: 1 }, { x: kb.x + kb.width / 2, y: kb.y + kb.height / 2, id: 2 }]);
await sleep(1300);
const hg = await page.evaluate(() => ({ highG: +window.__game.flight.highG.toFixed(2), v: Math.round(window.__game.flight.speed), bank: Math.round(window.__game.flight.bank * 57.3) }));
await clock.shot(`${prefix}-4b-highg.jpg`);
await touch('touchEnd', []);
check('Brake with the stick hard over is a high-G turn', hg.highG > 0.8 && hg.v < v0 - 25, `speed ${Math.round(v0)} -> ${hg.v} m/s, ${JSON.stringify(hg)}`);
// and the stick held right back takes the jet over the top
await page.evaluate(() => { window.__game.combat.setEnabled(false); window.__game.flight.levelOut(); window.__game.flight.pos.y = 4000; window.__minUp = 1; window.__spin = setInterval(() => { window.__minUp = Math.min(window.__minUp, window.__game.flight.up.y); }, 30); });
await touch('touchStart', [{ x: sx, y: sy, id: 1 }]);
await touch('touchMove', [{ x: sx, y: sy + 56, id: 1 }]);
await clock.until('window.__minUp < -0.9', 20);
const top = await page.evaluate(() => { clearInterval(window.__spin); return window.__minUp; });
await touch('touchEnd', []);
check('thumb held back flies over the top of a loop', top < -0.9, `most upside down: up.y ${top.toFixed(2)}`);
await sleep(2500);
const after = await page.evaluate(() => ({ upY: +window.__game.flight.up.y.toFixed(2), bank: Math.round(window.__game.flight.bank * 57.3) }));
check('let go, and Standard controls bring it upright', after.upY > 0.8, JSON.stringify(after));
// a thumb that holds the jet against the gorge's wall: sparks and a little armour, seen from behind (the last picture but one)
await intoRock(page, 0.3, 120);
await touch('touchStart', [{ x: sx, y: sy, id: 1 }]);
await touch('touchMove', [{ x: sx + 30, y: sy, id: 1 }]);
await clock.until('window.__game.combat.player.damage > 0', 3);
await clock.shot(`${prefix}-6-rock.jpg`);
const rock = await page.evaluate(() => { const G = window.__game, c = G.combat; return { armourLost: c.player.damage, dead: c.player.dead, sparks: c.parts.filter(p => p.alive && p.kind === 'spark').length, toast: document.getElementById('toast').textContent, warned: G.hud.terrain }; });
await touch('touchEnd', []);
check('held against the rock: sparks, and some armour gone', rock.armourLost > 0 && !rock.dead && rock.sparks > 0, JSON.stringify(rock));
await page.evaluate(() => { const f = window.__game.flight; f.pos.y = 3000; f.levelOut(); });
await sleep(300);
await tapEl('#btn-menu'); await sleep(300);
check('pause opens the menu', (await state()).menu);
await clock.shot(`${prefix}-5-menu.jpg`);
await tapEl('[data-enemies="0"]');
let s6 = await state();
check('Enemy jets Off clears the sky', !s6.enabled && s6.alive === 0, JSON.stringify({ enabled: s6.enabled, alive: s6.alive }));
await tapEl('[data-enemies="1"]');
check('Enemy jets On', (await state()).enabled);
await tapEl('#resume');
check('Resume closes the menu', !(await state()).menu);
console.log('final', JSON.stringify(await state()), 'errors:', errors);
await browser.close(); server.close(); process.exit(fails || errors ? 1 : 0);
