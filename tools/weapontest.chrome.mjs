// The arsenal in the real game, in headless Chrome (slow here: one run does everything). Starts free flight, stages
// one of each kind of enemy in front of the jet, works the weapon switch by touch, keyboard and a stand-in
// controller, sets the difficulty from the pause menu, and checks the buttons fit three phone screens.
// usage: flock /tmp/chrome.lock node tools/weapontest.chrome.mjs [prefix for screenshots, default shots/arsenal]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/arsenal';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
await page.evaluateOnNewDocument(() => {
  // a pilot who owns all three special weapons (a new pilot owns only the first, and Swap skips what is not owned)
  try { if (!localStorage.getItem('sft-pilot')) localStorage.setItem('sft-pilot', JSON.stringify({ owned: { weapons: ['quartet', 'sunlance', 'cinder'] }, selected: { weapon: 'quartet' } })); } catch (e) { /* no storage: the test will say so */ }
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tapEl = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(350); };
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });
const state = () => page.evaluate(() => {
  const G = window.__game, c = G.combat;
  return { weapon: c.weapon, special: c.special.id, rounds: { ...c.rounds }, locks: c.sp.locks, locked: c.locked, level: c.level.id, alive: c.alive, ammo: c.player.ammo,
    cls: document.body.className, fire: document.getElementById('missile').textContent, sp: document.getElementById('missile').dataset.sp,
    line: document.getElementById('s-sp').innerText.replace(/\s+/g, ' ').trim(), button: document.getElementById('special').innerText.replace(/\s+/g, ' ').trim(),
    arsenal: { current: G.arsenal.current.id, selected: G.arsenal.selected, ammo: G.arsenal.ammo, level: G.arsenal.level, kinds: [...G.arsenal.kinds], weapons: G.arsenal.weapons.map(w => w.name) } };
});
// keep a staged group of enemies sitting in front of the jet, flying along with it, so there is something to look at
const stage = kinds => page.evaluate(kinds => {
  const G = window.__game, c = G.combat, f = G.flight;
  c.enabled = false; c.reset();
  f.levelOut(); f.pos.y = 3000;
  window.__staged = kinds.map(([kind, x, y, z]) => { const e = c.spawn(1, { kind, hold: 9999 })[0]; e.at = [x, y, z]; return e; });
  clearInterval(window.__hold);
  const put = () => { for (const e of window.__staged) { if (!e.alive) continue; e.pos.set(e.at[0], e.at[1], -e.at[2]).applyQuaternion(f.quat).add(f.pos); e.fwd.copy(f.forward); e.cx = f.forward.x; e.cz = f.forward.z; e.cooldown = 9999; e.state = 'attack'; } };
  put(); window.__hold = setInterval(put, 16);
  return c.alive;
}, kinds);
const pads = () => page.evaluate(() => {
  const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return { id, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  const list = ['special', 'swap', 'target', 'flare', 'brake', 'boost', 'missile'].map(box);
  const over = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b) over.push(a.id + '+' + b.id); }
  const tools = [...document.querySelectorAll('.tools button')].map(b => b.getBoundingClientRect());
  const top = Math.min(...list.map(b => b.y)), toolsBottom = Math.max(...tools.map(r => r.bottom));
  return { W: innerWidth, H: innerHeight, left: Math.min(...list.map(b => b.x)), top, toolsBottom: Math.round(toolsBottom), small: list.filter(b => b.w < 44 || b.h < 44).map(b => b.id), over,
    special: list[0], swap: list[1], line: document.getElementById('s-sp').getBoundingClientRect().width > 0 };
});

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&calls=0&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await sleep(500);
await tapEl('#fly');
await page.waitForFunction(() => window.__game.started && !document.body.classList.contains('holding'), { timeout: 30000 }).catch(() => {}); await new Promise(r => setTimeout(r, 600));
await sleep(600);
let s = await state();
check('flying, on the standard missile, with the arsenal published', s.cls.includes('flying') && s.weapon === 'standard' && !s.cls.includes('sp-on') && s.arsenal.kinds.join().startsWith('fighter,ace,heavy,drone') && s.arsenal.weapons.join().startsWith('Quartet,Sunlance,Cinder') && s.arsenal.level === 'normal', JSON.stringify(s.arsenal));
check('the special weapon has its line in the readouts and its button', /^quartet 16$/i.test(s.line) && /^quartet\s*16$/i.test(s.button) && s.fire === 'Missile', `line "${s.line}", button "${s.button}"`);

// one of each kind, side by side
await stage([['fighter', -150, 10, 420], ['ace', -60, 10, 420], ['heavy', 60, 20, 520], ['drone', 150, 30, 420], ['drone', 175, 5, 420], ['drone', 200, 30, 420], ['drone', 225, 5, 420]]);
await sleep(1500);
await shot('1-kinds');
// the same, close enough to see their size and paint
await stage([['fighter', -42, 6, 95], ['ace', -14, 6, 95], ['heavy', 26, 12, 130], ['drone', 62, 4, 95], ['drone', 74, 12, 95]]);
await sleep(1500);
await shot('1b-close');
await stage([['fighter', -150, 10, 420], ['ace', -60, 10, 420], ['heavy', 60, 20, 520], ['drone', 150, 30, 420], ['drone', 175, 5, 420], ['drone', 200, 30, 420], ['drone', 225, 5, 420]]);
await sleep(600);
await tapEl('#special');
s = await state();
check('the switch selects the special weapon', s.weapon === 'special' && s.cls.includes('sp-on') && s.fire === 'Quartet' && s.arsenal.selected === 'special', JSON.stringify({ weapon: s.weapon, fire: s.fire, sp: s.sp }));
await page.waitForFunction('window.__game.combat.sp.locks >= 3', { timeout: 30000 }).catch(() => {});
s = await state();
check('Quartet locks several jets at once', s.locks >= 3 && s.sp === 'lock', `locks ${s.locks}, fire button ${s.sp}`);
await shot('2-multilock');
await tapEl('#missile');
await page.waitForFunction('window.__game.combat.sp.burst === 0', { timeout: 30000 }).catch(() => {});
s = await state();
check('the fire button fires the salvo', s.rounds.quartet <= 13 && s.ammo === 60, `Quartet rounds ${s.rounds.quartet}, missiles ${s.ammo}, line "${s.line}"`);
await sleep(1200);
await shot('3-salvo');
await tapEl('#swap');
s = await state();
check('Swap carries the next special weapon', s.special === 'sunlance' && s.weapon === 'special' && s.fire === 'Sunlance' && /^sunlance 6$/i.test(s.line), `line "${s.line}"`);
await tapEl('#swap');
await page.evaluate(() => { window.__game.combat.sp.ready = 0; });
await tapEl('#missile');
await page.waitForFunction('window.__game.combat.rounds.cinder <= 30', { timeout: 30000 }).catch(() => {});
s = await state();
check('rockets: one press, six rounds', s.special === 'cinder' && s.rounds.cinder === 30, `Cinder rounds ${s.rounds.cinder}, alive ${s.alive}`);
await sleep(700);
await shot('4-rockets');
// keyboard: R switches, Z swaps, 1 to 3 pick
await page.keyboard.press('KeyR'); await sleep(200);
s = await state();
check('R switches back to the missile', s.weapon === 'standard' && s.fire === 'Missile' && !s.cls.includes('sp-on'));
await page.keyboard.press('Digit1'); await sleep(200);
s = await state();
check('1 picks the first special weapon', s.special === 'quartet' && s.weapon === 'special');
await page.keyboard.press('KeyZ'); await sleep(200);
check('Z carries the next one', (await state()).special === 'sunlance');
// controller: D-pad right switches, D-pad left swaps
const press = async i => { await page.evaluate(i => { window.__pad.buttons[i] = { pressed: true, value: 1 }; }, i); await sleep(350); await page.evaluate(i => { window.__pad.buttons[i] = { pressed: false, value: 0 }; }, i); await sleep(350); };
await press(15);
s = await state();
check('D-pad right switches weapon', s.weapon === 'standard', s.weapon);
await press(14);
s = await state();
check('D-pad left carries the next special weapon', s.special === 'cinder' && s.weapon === 'special', `${s.special}, ${s.weapon}`);
// back to touch (a tap on the picture), then the pause menu's difficulty row
await page.touchscreen.tap(300, 120); await sleep(300);
await tapEl('#btn-menu'); await sleep(300);
const row = () => page.evaluate(() => ({ hidden: document.getElementById('row-level').hidden, pressed: [...document.querySelectorAll('[data-level]')].map(b => b.dataset.level + ':' + b.getAttribute('aria-pressed')).join(' '),
  h: Math.round(document.querySelector('[data-level]').getBoundingClientRect().height), fits: document.querySelector('#menu .sheet').getBoundingClientRect().bottom <= innerHeight + 1, saved: localStorage.getItem('sft-level') }));
let r = await row();
check('the pause menu shows the difficulty row, on Normal', !r.hidden && r.pressed === 'easy:false normal:true hard:false' && r.fits, JSON.stringify(r));
await tapEl('[data-level="hard"]');
r = await row(); s = await state();
check('Hard: set, shown and saved', s.level === 'hard' && r.pressed === 'easy:false normal:false hard:true' && r.saved === 'hard', JSON.stringify(r));
await shot('5-menu');
await tapEl('[data-level="easy"]');
check('Easy', (await state()).level === 'easy' && (await row()).saved === 'easy');
await tapEl('[data-level="normal"]');
await tapEl('#resume');
// the pad on three phone screens: every button at least 44 px, none overlapping, clear of the left thumb's half
for (const [W, H] of [[844, 390], [667, 375], [390, 844]]) {
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await sleep(900);
  const p = await pads();
  check(`${W}x${H}: the pad fits`, p.small.length === 0 && p.over.length === 0 && (H > W || p.left > W / 2) && p.top > p.toolsBottom && p.line, JSON.stringify(p));
  await shot(`6-${W}x${H}`);
}
console.log('final', JSON.stringify(await state()));
console.log(`errors: ${errors}`);
console.log(fails ? `${fails} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(fails || errors ? 1 : 0);
