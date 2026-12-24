// Checks the menus: the title screen and the pause menu fit on a phone (with every button showing), a controller
// and the keyboard can work them, Main menu clears the flight away and Fly works again, and a lost picture says so.
// usage: node tools/menutest.chrome.mjs [prefix for screenshots, default shots/menu]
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
const prefix = process.argv[2] ?? 'shots/menu';
const SIZES = [[844, 390], [667, 375], [390, 844]];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
const size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await size(...SIZES[0]);
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, fails = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|ERR_|Failed to load resource/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
await page.evaluateOnNewDocument(() => {
  window.__pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// (the game is drawn in software here and frames can be slow, so presses are counted in frames, not milliseconds)
const frames = n => page.evaluate(n => new Promise(done => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
const set = (i, v) => page.evaluate((i, v) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, i, v);
const press = async i => { await set(i, true); await frames(2); await set(i, false); await frames(2); };
const CROSS = 0, CIRCLE = 1, OPTIONS = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const show = (ids, on) => page.evaluate((ids, on) => { for (const id of ids) document.getElementById(id).hidden = !on; }, ids, on);
const st = () => page.evaluate(() => {
  const G = window.__game, c = G.combat, f = document.querySelector('.navfocus');
  return { flying: document.body.classList.contains('flying'), started: G.started, paused: G.paused, title: !document.getElementById('start').hidden, menu: !document.getElementById('menu').hidden,
    ring: f ? (f.id || f.textContent.trim()) : null, rings: document.querySelectorAll('.navfocus').length, kills: c.player.kills, shown: document.getElementById('s-kills').textContent,
    alive: c.alive, ammo: c.player.ammo, cam: G.rig.mode, clean: document.body.classList.contains('clean'), busy: G.nav.busy };
});
// every button showing in a panel: big enough for a thumb, on the screen, and not on top of another
const layout = sel => page.evaluate(sel => {
  const W = innerWidth, H = innerHeight, bad = [];
  const boxes = [...document.querySelectorAll(sel + ' button')].filter(b => b.getClientRects().length).map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.textContent.trim(), x: r.left, y: r.top, w: r.width, h: r.height }; });
  for (const b of boxes) {
    if (b.w < 43.5 || b.h < 43.5) bad.push(`${b.id} is only ${Math.round(b.w)}x${Math.round(b.h)}`);
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > W + 0.5 || b.y + b.h > H + 0.5) bad.push(`${b.id} is off the screen`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) bad.push(`${a.id} overlaps ${b.id}`);
  }
  const p = document.querySelector(sel), words = [...p.querySelectorAll('h1, h2, p, .row > span')].filter(e => e.getClientRects().length);
  for (const e of words) { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(`"${e.textContent.trim().slice(0, 24)}" runs off the screen`); }
  return { n: boxes.length, bad, scrolls: p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1 };
}, sel);

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
await frames(3);

// ---- the title screen by controller
await show(['campaign', 'hangar-open'], false);      // (the missions and hangar parts show these at start-up: first, the title with Fly alone)
await press(RIGHT);
check('the first push brings the ring out on Fly', (await st()).ring === 'fly', JSON.stringify(await st()));
await show(['campaign', 'hangar-open', 'install'], true);
await press(LEFT); const t1 = await st();
await press(RIGHT); await press(RIGHT); const t2 = await st();
check('left and right move along the title buttons', t1.ring === 'campaign' && t2.ring === 'hangar-open' && t2.rings === 1, `${t1.ring}, then ${t2.ring}`);
await page.evaluate(() => { dispatchEvent(new Event('pointerdown')); document.activeElement?.blur(); window.__game.nav.forget(document.getElementById('start')); });
const t3 = await st();
await press(DOWN); const t4 = await st();
check('a touch puts the ring away; it comes back on Campaign when Campaign is showing', t3.ring === null && t4.ring === 'campaign', `${t3.ring}, then ${t4.ring}`);
for (const [w, h] of SIZES) {
  await size(w, h); await sleep(700);
  const l = await layout('#start');
  check(`title screen fits at ${w}x${h}`, l.n >= 4 && l.bad.length === 0 && !(w > h && l.scrolls), `${l.n} buttons${l.bad.length ? ': ' + l.bad.join('; ') : ''}${l.scrolls ? ' (needs scrolling)' : ''}`);
  await page.screenshot({ path: `${prefix}-title-${w}x${h}.jpg`, type: 'jpeg', quality: 80 });
}
await size(...SIZES[0]); await sleep(500);
await frames(2);
await press(RIGHT);
await press(CROSS); const f1 = await st();
check('Cross presses the button in the ring: Fly starts free flight', f1.ring === null && f1.flying && f1.started, JSON.stringify(f1));
await show(['campaign', 'hangar-open', 'install'], false);

// ---- a part's own screen (a stand-in for the hangar: a strip along the bottom), opened over the title as the parts do
await page.evaluate(() => window.__game.end());
await frames(2);
await page.evaluate(() => {
  const m = document.getElementById('mission');
  m.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48%;display:grid;place-items:center;gap:6px;background:rgba(10,15,22,.8)';
  m.innerHTML = '<button id="t-back" data-back style="height:44px;padding:0 20px">Back</button><button id="t-a" style="height:44px;padding:0 20px">One</button><button id="t-go" style="height:44px;padding:0 20px">Launch</button>';
  window.__went = 0;
  const back = () => { m.hidden = true; document.getElementById('start').hidden = false; window.__went++; };
  document.getElementById('t-back').onclick = back;
  // (pressing Launch swaps the screen inside the panel for another, as a briefing gives way to the next thing)
  document.getElementById('t-go').onclick = () => { m.innerHTML = '<button id="t-back2" data-back style="height:44px;padding:0 20px">Back</button><button id="t-next" style="height:44px;padding:0 20px">Next</button>'; document.getElementById('t-back2').onclick = back; };
  document.getElementById('start').hidden = true; m.hidden = false;
  document.getElementById('t-go').focus();
});
await frames(3); const m1 = await st();
await press(UP); const m2 = await st();
await press(DOWN); await press(CROSS); await frames(2); const m3 = await st();
check('a part\'s screen: the ring starts on the button it focused, moves, and follows a change of screen', m1.ring === 't-go' && m2.ring === 't-a' && m3.ring === 't-next' && m3.rings === 1, `${m1.ring}, ${m2.ring}, ${m3.ring}`);
await press(CIRCLE); await frames(2); const m4 = await st();
check('...and Circle presses its back button', m4.title && await page.evaluate(() => window.__went === 1 && document.getElementById('mission').hidden), JSON.stringify(m4));
await page.evaluate(() => { const m = document.getElementById('mission'); m.innerHTML = ''; m.style.cssText = ''; });
for (let i = 0; i < 5 && (await st()).ring !== 'fly'; i++) await press((await st()).ring === 'campaign' ? RIGHT : LEFT);
await press(CROSS); await frames(2);
check('back on the title, Cross on Fly flies again', (await st()).flying, JSON.stringify(await st()));

// ---- flying: the menus keep out of the way
await frames(3);
const f2 = await st();
await press(LEFT); await press(RIGHT); const f3 = await st();
check('nothing happens to the menus while flying', !f3.busy && f3.ring === null && f3.flying && !f3.menu, JSON.stringify(f3));

// ---- the pause menu
await press(OPTIONS); const p1 = await st();
check('Options pauses, with the ring on Resume', p1.menu && p1.paused && p1.ring === 'resume', JSON.stringify(p1));
await press(UP); await press(DOWN); const p2 = await st();
check('the D-pad in the pause menu does not change the view or the display', p2.cam === f2.cam && p2.clean === f2.clean && p2.menu, `${f2.cam} -> ${p2.cam}`);
await page.evaluate(() => { window.__pad.axes = [0, -1, 0, 0]; }); await frames(2);
await page.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; }); await frames(2);
const p3 = await st();
check('the left stick moves the ring too', p3.ring !== null && p3.ring !== p2.ring && p3.rings === 1, `${p2.ring} -> ${p3.ring}`);
await show(['restart', 'row-level', 'fullscreen', 'install2'], true);
for (const [w, h] of SIZES) {
  await size(w, h); await sleep(700);
  const l = await layout('#menu');
  check(`pause menu fits at ${w}x${h}`, l.n >= 23 && l.bad.length === 0 && !(w > h && l.scrolls), `${l.n} buttons${l.bad.length ? ': ' + l.bad.join('; ') : ''}${l.scrolls ? ' (needs scrolling)' : ''}`);
  await page.screenshot({ path: `${prefix}-pause-${w}x${h}.jpg`, type: 'jpeg', quality: 80 });
}
await size(...SIZES[0]); await sleep(500);
await show(['restart', 'row-level', 'fullscreen', 'install2'], false);
await frames(2);
const a0 = (await st()).ammo;
await press(CIRCLE); await frames(2); const p4 = await st();
check('Circle resumes, and is not also a missile', !p4.menu && !p4.paused && p4.flying && p4.ammo === a0, JSON.stringify(p4));

// ---- Main menu: the flight is cleared away
await page.evaluate(() => { const c = window.__game.combat; c.spawn(2, {}); c.player.kills = 3; });
await frames(8);
const q0 = await st();
await press(OPTIONS);
await press(LEFT); const q1 = await st();
check('left of Resume is Main menu', q1.ring === 'quit', q1.ring);
await press(CROSS); await frames(3); const q2 = await st();
check('Main menu: the title shows again, the sky is clear, kills are back to 0', q0.alive >= 2 && q0.kills === 3 && q2.title && !q2.flying && !q2.started && !q2.paused && !q2.menu && q2.alive === 0 && q2.kills === 0 && q2.shown === '0',
  `before ${JSON.stringify({ alive: q0.alive, kills: q0.kills })}, after ${JSON.stringify(q2)}`);
const fly = await (await page.$('#fly')).boundingBox();
await page.touchscreen.tap(fly.x + fly.width / 2, fly.y + fly.height / 2); await frames(3);
const q3 = await st();
check('Fly again works (by touch, which puts the ring away)', q3.flying && q3.started && q3.ring === null && q3.kills === 0, JSON.stringify(q3));

// ---- the same by keyboard
await page.keyboard.press('KeyP'); await frames(2);
await page.keyboard.press('ArrowUp'); const k1 = await st();
await page.keyboard.press('Escape'); await frames(2); const k2 = await st();
check('keys: P pauses, an arrow brings the ring out, Escape resumes', k1.menu && k1.ring === 'resume' && !k2.menu && k2.flying && !k2.paused, `${JSON.stringify(k1)} then ${JSON.stringify(k2)}`);
await page.keyboard.press('Escape'); await frames(2);
await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter'); await frames(3); const k3 = await st();
check('keys: Escape pauses, left and Enter go to the main menu', k3.title && !k3.started && !k3.menu, JSON.stringify(k3));
await page.keyboard.press('Enter'); await frames(3); const k4 = await st();
check('keys: Enter on the title flies again', k4.flying && k4.started, JSON.stringify(k4));

// ---- a lost picture says so, pauses the flight, and the page starts again when the picture is back
await page.evaluate(() => { window.__lose = window.__game.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose.loseContext(); });
await page.waitForFunction(() => /picture was lost/i.test(document.getElementById('status').textContent) && !document.getElementById('status').hidden, { timeout: 15000 }).catch(() => {});
const g1 = await page.evaluate(() => ({ words: document.getElementById('status').textContent, hidden: document.getElementById('status').hidden, paused: window.__game.paused }));
check('losing the picture shows a plain message and pauses', /picture was lost/i.test(g1.words) && !g1.hidden && g1.paused, JSON.stringify(g1));
await page.screenshot({ path: `${prefix}-lost.jpg`, type: 'jpeg', quality: 80 });
const again = await Promise.all([
  page.waitForNavigation({ waitUntil: 'load', timeout: 60000 }).then(() => true, () => false),
  page.evaluate(() => { window.__lose.restoreContext(); }).catch(() => {}),
]);
const back = again[0] && await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 }).then(() => true, () => false);
const g2 = back ? await page.evaluate(() => ({ title: !document.getElementById('start').hidden, status: document.getElementById('status').hidden })) : null;
check('when the picture comes back the game starts again by itself', !!back && g2.title && g2.status, JSON.stringify(g2));

console.log(errors ? `${errors} page errors` : 'no page errors', '|', fails ? `${fails} checks FAILED` : 'all checks passed');
await browser.close(); server.close();
process.exit(errors || fails ? 1 : 0);
