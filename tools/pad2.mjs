// Checks the fight buttons on a stand-in controller: target, look-at-target, missile, flares, gun, view, display, pause.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { gameClock } from './gameclock.mjs';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 640, height: 296, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
await page.evaluateOnNewDocument(() => {
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
let clock = null;
const sleep = ms => clock.pass(ms);                // (by the game's clock, not the wall's: gameclock.mjs)
const set = (i, v) => page.evaluate((i, v) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, i, v);
const press = async (i, ms = 120) => { await set(i, true); await sleep(ms); await set(i, false); await sleep(200); };
const st = () => page.evaluate(() => {
  const G = window.__game, c = G.combat, P = c.player;
  return { target: c.enemies.indexOf(c.target), ammo: P.ammo, flares: P.flares, yaw: +G.rig.lookYaw.toFixed(2), cam: G.rig.mode, cls: document.body.className, menu: !document.getElementById('menu').hidden,
    tracers: c.tracers.items.filter(t => t.alive).length };
});
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
clock = await gameClock(page);
await sleep(500);
// Cross presses the button in the menu's ring (src/padnav.js). The ring starts on Campaign when there is one,
// so walk it along to Fly first: the first push only brings the ring out.
for (let i = 0; i < 5 && !(await page.evaluate(() => document.querySelector('.navfocus')?.id === 'fly')); i++) await press(15);
check('the D-pad puts the ring on Fly', await page.evaluate(() => document.querySelector('.navfocus')?.id === 'fly'));
await press(0);
check('Cross starts', (await st()).cls.includes('flying'));
check('controller hides the touch buttons', (await st()).cls.includes('pad'));
await clock.until('window.__game.combat.alive >= 2 && window.__game.combat.target', 60);
// turn away so the target is well off to one side, then hold triangle to look at it
await page.evaluate(() => { window.__pad.axes = [1, 0, 0, 0]; });
await sleep(2500);
await page.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; });
let a = await st();
await press(3, 100); let b = await st();
check('Triangle tap picks the next target', b.target !== a.target, `${a.target} -> ${b.target}`);
await set(3, true); await sleep(1500); let c = await st();
await clock.shot('shots/pad-look.jpg');
await set(3, false); await sleep(200); let d = await st();
check('holding Triangle swings the view to the target', Math.abs(c.yaw) > 0.3, `look angle ${a.yaw} -> ${c.yaw} rad`);
check('...and does not change target', d.target === b.target, `${b.target} -> ${d.target}`);
await press(1); let e = await st();
check('Circle fires a missile', e.ammo === d.ammo - 1, `${d.ammo} -> ${e.ammo}`);
await press(2); let f = await st();
check('Square drops flares', f.flares === e.flares - 1, `${e.flares} -> ${f.flares}`);
await sleep(900);
await set(10, true); await set(11, true); await sleep(150); await set(10, false); await set(11, false); await sleep(200); let g = await st();
check('both sticks clicked drops flares', g.flares === f.flares - 1, `${f.flares} -> ${g.flares}`);
check('...without changing the view', g.cam === f.cam, `${f.cam} -> ${g.cam}`);
await set(0, true); await sleep(700); let h = await st(); await set(0, false);
check('holding Cross fires the gun', h.tracers > 2, `${h.tracers} rounds in the air`);
await press(12); let i = await st();
check('D-pad up changes the view', i.cam !== h.cam, `${h.cam} -> ${i.cam}`);
await press(11); const r3 = await st();
check('right stick click alone changes the view too', r3.cam !== i.cam, `${i.cam} -> ${r3.cam}`);
check('...and the third view is the cockpit', r3.cam === 'cockpit', r3.cam);
await sleep(1200);
await clock.shot('shots/pad-cockpit.jpg');
const seat = await page.evaluate(() => { const G = window.__game, j = G.rig.camera; return { near: j.near, shown: G.jet.cockpit.group.visible, eye: +j.position.distanceTo(G.flight.pos).toFixed(2) }; });
check('the camera sits in the seat with the cockpit drawn', seat.shown && seat.near < 0.2 && seat.eye > 4.5 && seat.eye < 6, JSON.stringify(seat));
await press(13); let j = await st();
check('D-pad down hides the display', j.cls.includes('clean'));
await press(13);
await press(9); let k = await st();
check('Options pauses', k.menu);
await press(9);
check('Options again resumes', !(await st()).menu);
// ---- the new flying: loop, level-out, high-G turn
const fl = () => page.evaluate(() => { const f = window.__game.flight; return { upY: +f.up.y.toFixed(2), nose: Math.round(f.pitch * 57.3), bank: Math.round(f.bank * 57.3), v: Math.round(f.speed), highG: +f.highG.toFixed(2), stalled: f.stalled, alt: Math.round(f.pos.y) }; });
await page.evaluate(() => { window.__game.combat.setEnabled(false); window.__game.flight.pos.y = 4000; });
await page.evaluate(() => { window.__pad.axes = [0, 1, 0, 0]; window.__minUp = 1; window.__spin = setInterval(() => { window.__minUp = Math.min(window.__minUp, window.__game.flight.up.y); }, 30); });
await clock.until('window.__minUp < -0.9', 12);
const top = await page.evaluate(() => window.__minUp);
await clock.shot('shots/pad-loop.jpg');
check('stick held back goes over the top', top < -0.9, `most upside down: up.y ${top.toFixed(2)}; now ${JSON.stringify(await fl())}`);
await page.evaluate(() => { window.__pad.axes = [0.6, 0.5, 0, 0]; });
await sleep(900);
await page.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; clearInterval(window.__spin); });
await set(4, true); await set(5, true); await sleep(3200); const lv = await fl(); await set(4, false); await set(5, false);
check('L1+R1 levels the jet out', Math.abs(lv.bank) < 10 && Math.abs(lv.nose) < 10 && lv.upY > 0.9, JSON.stringify(lv));
await sleep(1500);
const v0 = (await fl()).v;
await page.evaluate(() => { window.__pad.axes = [1, 0, 0, 0]; });
await set(6, true); await set(7, true); await sleep(1200); const hg = await fl();
await clock.shot('shots/pad-highg.jpg');
await set(6, false); await set(7, false); await page.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; });
check('R2+L2 in a turn is a high-G turn', hg.highG > 0.8 && hg.v < v0 - 30, `speed ${v0} -> ${hg.v} m/s, ${JSON.stringify(hg)}`);
// ---- the gorge: along its wall at a slant. The rock costs armour, throws sparks and is felt in the hands; then head on, and it is the end
await page.evaluate(() => { window.__pad.vibrationActuator = { type: 'dual-rumble', playEffect: (t, e) => { window.__rumble = Math.max(window.__rumble ?? 0, e.strongMagnitude); return Promise.resolve(); }, reset: () => Promise.resolve() }; });
const intoRock = (angle, short) => page.evaluate((angle, short) => {
  const G = window.__game, f = G.flight, L = G.scenery.gorge, H = G.scenery.heightAt, p = L[30], nx = -Math.sin(p.heading), nz = Math.cos(p.heading); let d = 60; while (d < 400 && H(p.x + nx * d, p.z + nz * d) < 70) d += 4;
  const a = p.heading + angle, x = Math.cos(a), z = Math.sin(a);
  f.levelOut(); f.pos.set(p.x + nx * d - x * short, 100, p.z + nz * d - z * short); f.heading = Math.atan2(-x, -z); f.pitch = f.bank = 0; f._sync(); f.path.copy(f.forward); f.speed = 250; G.combat.player.damage = 0; G.combat.player.invuln = 0; G.combat.player.dead = false; window.__rumble = 0;
}, angle, short);
await intoRock(0.3, 120); const hitRock = await clock.until('window.__game.combat.player.damage > 0', 3); await sleep(60);
await clock.shot('shots/pad-rock.jpg');
const rub = await page.evaluate(() => { const G = window.__game, c = G.combat; return { armourLost: c.player.damage, dead: c.player.dead, sparks: c.parts.filter(p => p.alive && p.kind === 'spark').length, dust: c.parts.filter(p => p.alive && p.kind === 'dust').length, rumble: +(window.__rumble ?? 0).toFixed(2), rocky: G.flight.rocky, toast: document.getElementById('toast')?.textContent }; });
check('a wing along the rock costs some armour, with sparks, dust and a rumble', hitRock && rub.armourLost > 0 && rub.armourLost < 60 && !rub.dead && rub.sparks + rub.dust > 0 && rub.rumble > 0.3, JSON.stringify(rub));
await intoRock(1.4, 260); await clock.until('window.__game.combat.player.dead', 4);
check('flown straight into it the jet is lost', await page.evaluate(() => window.__game.combat.player.dead));
console.log('errors:', errors);
await browser.close(); server.close(); process.exit(fails || errors ? 1 : 0);
