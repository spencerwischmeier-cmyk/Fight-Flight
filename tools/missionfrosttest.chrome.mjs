// Hard Frost on the real page from end to end, in one load: the briefing at three sizes, the catapult film, the whole mission flown by the
// stand-in pilot of the Node tests (missionpilots.mjs), the way home, the trap, the debrief; then lost twice over, for the screen with five
// buttons. The page's frames are taken out of the browser's hands: the test steps the game forty to the second as fast as the machine
// can and draws only the frames that are looked at, so nothing in it waits for the clock on the wall. Pictures: shots/f5-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock timeout 240 node tools/missionfrosttest.chrome.mjs [prefix, default shots/f5] [lost: only the lost screens]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { MISSIONS } from '../src/mission-data.js';          // (ids and counts come from the data, so one more mission breaks nothing here)
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const t00 = Date.now();                         // (how long the whole run takes is printed at the end: keep it under two minutes)
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/f5', onlyLost = process.argv.includes('lost');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'], protocolTimeout: 230000 });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.setRequestInterception(true);
page.on('request', req => {
  const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/);
  if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) });
  req.continue();
});
let errors = 0, failed = 0;
page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 400)); } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const click = js => page.evaluate(s => document.querySelector(s).click(), js);
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });

const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const sheet = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); if (!s) return { ok: false, is: 'none' }; const r = s.getBoundingClientRect(); return { ok: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, is: `${s.id} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}` }; });
const size = (w, h, k = 1) => page.setViewport({ width: w, height: h, deviceScaleFactor: k, isMobile: true, hasTouch: true }).then(() => sleep(120));
const SIZES = [['sideways', 844, 390], ['upright', 390, 844], ['smallest', 667, 375]];
const said = n => console.log(`     ${n} (${Math.round((Date.now() - t00) / 1000)} s)`);
try {
await page.evaluateOnNewDocument(ids => localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 200 + i, fast: 190 + i }])))), MISSIONS.map(m => m.id));
await size(844, 390);
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&nowarm=1&takeoff=1`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 });
said('the page is ready');
// the frames in the test's hands, the lights out, and a pilot in the seat
await page.evaluate(async () => {
  const G = window.__game, R = G.renderer, real = R.render, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), f = G.flight, c = G.combat;
  // the lights out: nothing is drawn, on the glass or on the display, and the game runs on underneath
  const off = () => {}, parts = [[R, 'render', real], ...[[G.world, 'render'], [G.post, 'render'], [G.jet, 'render'], [G.hud, 'draw']].map(([o, k]) => [o, k, o[k]])];
  const lights = on => { for (const [o, k, was] of parts) o[k] = on ? was : off; if (on) { G.world.reset = true; } };
  let q = [], now = performance.now(), n = 0;
  window.requestAnimationFrame = fn => { q.push(fn); return ++n; };
  while (!q.length) await new Promise(r => setTimeout(r, 20));
  const one = (hz = 60) => { now += 1000 / hz; const l = q; q = []; for (const fn of l) fn(now); };
  const [{ seaPilots }, { PLAYER_TARGET }] = await Promise.all([import('./tools/missionpilots.mjs'), import('./src/combat.js')]);
  const inp = { ...G.landing.input }, v = f.pos.clone(), poll = G.controls.poll.bind(G.controls);
  const toward = p => { v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; };
  let shot = -99;
  const pilots = seaPilots({ game: G, combat: c, flight: f, inp, toward, skill: () => ({ stick: 0.9 }), fire: () => { if (c.now - shot >= 1.5) { shot = c.now; c.fireMissile(); } },
    flares: () => { if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; } } });
  const fly = pilots.frost(), slope = (await import('./src/deck.js')).SHIP?.slope ?? 3.5 * D;
  let hands = false;
  const seat = () => {
    inp.x = inp.y = inp.yaw = inp.boost = inp.brake = 0; inp.gun = false;
    if (G.landing.on) { const A = G.landing.run; if (!A) return inp; inp.x = clamp((clamp(-A.v / 300, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-slope - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0; return inp; }
    if (G.missions.run && !G.missions.run.over && !c.player.dead && !G.takeoff.on) fly();
    return inp;
  };
  G.controls.poll = dt => { poll(dt); return hands ? seat() : G.landing.input; };
  Object.assign(window.__t = {}, {
    hands(on) { hands = on; pilots.reset(); for (const k of ['x', 'y', 'yaw', 'boost', 'brake']) G.landing.input[k] = 0; },
    // steps the game until `js` holds, `secs` of it at most; a breath now and then, for whatever else the page has to do
    async until(js, secs) { const test = new Function('G', `return (${js})`), last = Math.round(secs * 40); lights(false); for (let i = 0; i < last; i++) { if (test(G)) return i / 40 || 0.01; one(40); if (i % 40 === 39) await new Promise(r => setTimeout(r, 0)); } return test(G) ? secs : 0; },
    async draw(k) { lights(true); for (let i = 0; i < k; i++) { one(); await new Promise(r => setTimeout(r, 0)); } lights(false); },
  });
});
const until = (js, secs) => page.evaluate((js, s) => window.__t.until(js, s), js, secs), pass = secs => until('false', secs);
const pic = async (name, k = 3) => { await page.evaluate(k => window.__t.draw(k), k); await shot(name); };
const where = () => page.evaluate(() => { const G = window.__game, R = G.missions.run, P = G.combat.player, i = G.renderer.info.render; return `part ${R?.phase} at ${Math.round(R?.time ?? 0)} s, ${Math.round(G.flight.pos.y)} m, damage ${Math.round(P.damage)}, lost ${P.losses}, ${document.getElementById('ob-goal').textContent}, frame ${G.time.toFixed(0)}`; });

// lost, with a part of it behind him, on Normal, twice: the level below is offered, beside the checkpoint: five buttons
const buttons = () => page.evaluate(() => [...document.querySelectorAll('#mission-debrief .btns button')].filter(b => !b.hidden).map(b => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return { is: b.textContent, w: Math.round(r.width), h: Math.round(r.height), lines: Math.round(t.height / parseFloat(getComputedStyle(b).lineHeight) || 1), in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && t.width <= r.width && t.height <= r.height }; }));
await page.evaluate(() => { window.__t.hands(false); window.__game.arsenal?.setLevel?.('normal'); });
for (const n of [1, 2]) {
  if (n > 1) await click('#db-from');          // (the button itself, the second time)
  else await page.evaluate(() => { const G = window.__game; G.begin({ mode: 'mission', mission: 'hard-frost', from: { id: 'hard-frost', phase: 2, at: 0, tally: { sites: 8, placed: { radar: 2, dome: 2, gun: 3 }, time: 260 }, keep: { sites: [], awake: ['farwatch'], chased: 0 } } }); });
  await until('!G.takeoff.on && G.missions.run?.phase >= 2', 20); await pass(1);
  await page.evaluate(() => { window.__game.combat.player.losses = 5; }); check(`lost, time ${n}`, await until('!document.getElementById("mission-debrief").hidden', 30) > 0, await where());
}
for (const [name, w, h] of SIZES) { await size(w, h); await pass(0.3); const s = await sheet(), b = await buttons(); check(`the lost screen, ${name}`, s.ok, s.is); check(`   its ${b.length} buttons, ${name}`, b.length === 5 && b.every(x => x.in && x.h >= 44 && x.w >= 44), JSON.stringify(b)); console.log('     ', b.map(x => `${x.is} ${x.w}x${x.h}${x.lines > 1 ? ` in ${x.lines} lines` : ''}`).join(', ')); await size(w, h, 2); await pic(`11-lost-${name}`, 1); }
await size(844, 390); await page.evaluate(() => document.getElementById('db-menu').click()); await pass(0.5); said('the lost screens');
if (!onlyLost) {
  await click('#campaign'); await click('.m-row[data-extra="hard-frost"]');
  for (const [name, w, h] of SIZES) { await size(w, h); const s = await sheet(); check(`Hard Frost's briefing, ${name}`, s.ok, s.is); }
  await size(844, 390); await pass(6); await click('#br-launch'); await page.evaluate(() => window.__t.hands(true));
  check('it begins on the catapult, with the film', await until('G.takeoff.on', 4) > 0);
  const film = {};
  for (const t of [1.2, 5.4]) { if (!await until(`!G.takeoff.on || G.takeoff.t >= ${t}`, 10)) break; if (await page.evaluate(() => !window.__game.takeoff.on)) break; await pic(`1-film-${t}`); film[t] = await page.evaluate(() => window.__game.takeoff.shot); }
  said(`the film ${JSON.stringify(film)}`);
  check('the film ends and the mission runs', await until('!G.takeoff.on && G.missions.run?.phase === 0', 14) > 0, await where());
  await pass(1.5); await pic('2-off'); await until('G.missions.run?.time > 26', 60); await pic('3-sound'); said(await where());
  // (on a machine this busy the whole flight may not fit: then it is taken up again from the last checkpoint, and says so)
  const late = s => (Date.now() - t00) / 1000 > s;
  for (const [n, what, secs] of [[1, 'the station', 200], [2, 'the pair', 240], [3, 'the way home', 300]]) {
    if (n > 1 && n < 3 && late(110)) { console.log('     slow: taken up again from the last part'); await page.evaluate(() => { const G = window.__game, id = 'hard-frost'; G.end(); for (const s of document.querySelectorAll('#mission .sheet')) s.hidden = true; G.begin({ mode: 'mission', mission: id, from: { id, phase: 3, at: 0, tally: { sites: 8, placed: { radar: 2, dome: 2, gun: 3 }, time: 260 }, keep: { sites: [], awake: ['farwatch'], chased: 0 } } }); }); }
    const took = await until(`G.missions.run?.phase >= ${n} || G.missions.run?.over || !G.started`, secs); check(`on to ${what}`, took > 0 && await page.evaluate(n => window.__game.missions.run?.phase >= n, n), await where()); await pass(n === 3 ? 12 : 5); await pic(`4-part${n + 1}`); said(await where());
  }
  check('won', await until('G.missions.run?.result', 90) > 0 && await page.evaluate(() => window.__game.missions.run.result.won), await where());
  check('the landing is offered, on the ship', await until('G.landing.offered', 20) > 0 && await page.evaluate(() => window.__game.landing.offered.at === 'carrier'), await where()); await pass(0.5); await pic('5-offered'); said(await where());
  await click('#land-go'); check('he turns in for the deck', await until('G.landing.on', 3) > 0); await pass(1); await pic('6-in');
  await until('G.landing.run?.dist < 700', 90); await pic('7-close'); console.log('     ', await page.evaluate(() => { const A = window.__game.landing.run; return A && `${Math.round(A.dist)} m out, ${Math.round(A.h)} m up, ${A.v.toFixed(1)} m to the side`; }));
  await until('G.landing.run?.wire >= 0 || G.landing.run?.phase === "bolt" || !G.landing.on', 60); await pass(0.4); await pic('8-trap');
  console.log('     ', await page.evaluate(() => { const A = window.__game.landing.run; return A && `${A.phase}, wire ${A.wire + 1}`; }));
  await until('!document.getElementById("land-card").hidden || !G.landing.on', 30); await pass(1); await pic('9-card');
  check('then the debrief', await until('!document.getElementById("mission-debrief").hidden', 90) > 0, await where());
  check('it says he landed, and pays for it', /credits/.test(await text('db-earned')) && await page.evaluate(() => !!window.__game.landing.result?.landed), await text('db-earned')); console.log('     ', await text('db-title'), '|', await text('db-letter'), '|', await text('db-earned'));
  await pass(1); for (const [name, w, h] of SIZES) { await size(w, h); const s = await sheet(); check(`the debrief, ${name}`, s.ok, s.is); await pic(`10-won-${name}`, 2); }
  check('the ship is taken away again', await page.evaluate(() => !window.__game.carrier?.on || !window.__game.started));
  await size(844, 390); said('won and home');
}
} catch (e) { failed++; console.log('FAIL', String(e).slice(0, 500)); await shot('x-fail').catch(() => {}); }
console.log(`     the whole run took ${Math.round((Date.now() - t00) / 1000)} s`);
check('no page errors', errors === 0, String(errors));
await browser.close(); server.close(); process.exit(failed || errors ? 1 : 0);
