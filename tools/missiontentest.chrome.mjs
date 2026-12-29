// Round 10 in a browser, in one page load (under two minutes): the campaign's list and report with ten missions, and the
// Nightwharf from its briefing to the way home, one part after another. Screenshots in shots/n-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missiontentest.chrome.mjs [prefix for screenshots, default shots/n]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { MISSIONS } from '../src/mission-data.js';          // (ids and counts come from the data, so one more mission breaks nothing here)
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const t00 = Date.now();                         // (how long the whole run takes is printed at the end: keep it under two minutes)
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/n';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
const tapEl = async sel => { const b = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(250); };
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });
const wait = (js, ms = 90000) => page.waitForFunction(js, { timeout: ms }).then(() => true, () => false);

const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);
const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const fits = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); if (!s) return false; const r = s.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; });
const IDS = MISSIONS.map(m => m.id);
const level = () => page.evaluate(() => { const l = window.__game.arsenal?.level; return (typeof l === 'string' ? l : l?.id) ?? null; });
const box = id => page.evaluate(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), hidden: e.hidden, text: e.textContent, opacity: +getComputedStyle(e).opacity, seen: getComputedStyle(e).visibility !== 'hidden' }; }, id);
const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const upright = () => page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(400));
const sideways = () => page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(400));

await page.evaluateOnNewDocument(ids => { if (!localStorage.getItem('sft-missions')) localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 150 + i }])))); }, IDS);
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&day=2026-12-28`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
const small = () => page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(350));
const sheet = () => page.evaluate(() => { const x = [...document.querySelectorAll('#mission .sheet')].find(e => !e.hidden), r = x?.getBoundingClientRect(); return r ? `${x.id} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}` : 'none'; });

// ---- the list, the report and the briefing
await tapEl('#campaign');
check('the list holds every mission, the daily sortie and the proving flights', await page.evaluate(() => document.querySelectorAll('.m-row').length) === MISSIONS.length + 2);
check('it fits a phone held sideways', await fits(), await sheet());
await shot('0-list');
await upright(); check('and upright', await fits(), await sheet()); await shot('0-list-upright'); 
await small(); check('and the smallest phone', await fits(), await sheet()); await shot('0-list-small');
await tapEl('#list-end');
check('the campaign report lists all ten, and fits the smallest phone', await fits() && await page.evaluate(() => document.getElementById('end-table').children.length) === MISSIONS.length * 5 && /ten missions/.test(await text('end-sub')), await sheet());
await shot('1-report-small');
await tapEl('#end-list');
await page.evaluate(() => document.querySelector('.m-row[data-mission="nightwharf"]').click()); await sleep(300);
check('the briefing fits the smallest phone', await fits(), await sheet());
await shot('2-brief-small');
await upright(); check('and upright', await fits(), await sheet()); await sideways();
check('and the ordinary one', await fits(), await sheet());
await shot('3-brief');
await tapEl('#br-launch');

// ---- the hunt. at(): the jet put down beside the ship, looking at it: metres to its right, above it and behind it
const at = (right, up, back, look = 0) => page.evaluate((r, u, b, l) => { const g = window.__game, F = g.combat.fortress, f = g.flight, s = Math.sin(F.heading), c = Math.cos(F.heading);
  f.pos.set(F.pos.x + c * r + s * b, F.pos.y + u, F.pos.z - s * r + c * b); f.heading = Math.atan2(-(F.pos.x - f.pos.x), -(F.pos.z - f.pos.z)); f.levelOut();
  if (l) f.quat?.multiply?.(f.quat.clone().setFromAxisAngle({ x: 1, y: 0, z: 0 }, l)); g.rig.started = false; g.world.reset = true; g.combat.player.invuln = 600; }, right, up, back, look);
const phase = n => wait(`window.__game.missions.run?.phase === ${n}`, 120000);
check('it begins with an echo to follow', await phase(0) && await text('ob-goal') === 'Find the ship' && /km$/.test(await text('ob-count')), `${await text('ob-goal')} ${await text('ob-count')}`);
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
await sleep(1500); await shot('4-find');
await page.evaluate(() => { const g = window.__game, h = g.missions.hunt, f = g.flight; f.pos.set(h.x + 1200, 2300, h.z + 3900); f.heading = Math.atan2(1200, 3900); f.levelOut(); g.rig.started = false; g.world.reset = true; });
check('near enough it is found: the real ship comes up out of the cloud', await wait('window.__game.combat.fortress.up && window.__game.missions.run.phase === 1', 40000));
await sleep(900); await shot('5-found');
await at(500, 160, 900); await sleep(900); await shot('6-guns');
check('its health is not the fight\'s to give away: guns are counted', /^0\/4$/.test(await text('ob-count')), await text('ob-count'));
await page.evaluate(() => { const c = window.__game.combat; for (const e of c.fortress.slots.filter(e => e.fort.kind === 'turret')) c._hitEnemy(e, 9999); });
check('guns gone: the engines are next', await phase(2) && await text('ob-goal') === 'Take out its engines');
await at(-260, -60, 700); await sleep(900); await shot('7-engines');
await page.evaluate(() => { const c = window.__game.combat; let n = 0; for (const e of c.fortress.slots) if (e.fort.kind === 'engine' && n < 3) { c._hitEnemy(e, 9999); n++; } });
check('three engines gone: it sinks', await phase(3));
await page.evaluate(() => { const F = window.__game.combat.fortress; F.pos.y = 1050; });
await at(150, 120, 600); await sleep(700); await shot('8-sinking');
await page.evaluate(() => { const F = window.__game.combat.fortress; F.pos.y = 800; });
check('under the storm the core opens', await phase(4) && await wait('window.__game.combat.fortress.phase === "open"', 20000));
await at(60, 130, 620); await sleep(900); await shot('9-core');
await page.evaluate(() => { const c = window.__game.combat, e = c.fortress.slots.find(e => e.fort.kind === 'core'); c._hitEnemy(e, 99999); });
check('the core gone, it falls and the job is to get clear', await phase(5) && await text('ob-goal') === 'Get clear of it');
await at(500, 60, 900); await sleep(2500); await shot('10-falling');
await page.evaluate(() => { window.__game.combat.fortress.fallT = 19; });
check('it is in the sea: home, and the page goes pale', await phase(6) && await wait('document.getElementById("m-veil").classList.contains("up")', 20000));
check('the storm breaks behind it', await wait('window.__game.scenery.sky === "dawn"', 30000), await page.evaluate(() => String(window.__game.scenery.sky)));
check('and the paleness lifts', await wait('document.getElementById("m-veil").hidden', 30000));
await sleep(600); await shot('11-home');
console.log('     changing the sky took', await page.evaluate(() => window.__game.scenery.skyMs ?? '?'), 'ms here');
await page.evaluate(() => { const g = window.__game, m = g.missions, f = g.flight; m.speed = 15; f.pos.set(m.goal.x + 2500, 1500, m.goal.z - 9200); f.heading = Math.PI; f.levelOut(); g.rig.started = false; g.world.reset = true; });
check('home: won, and the debrief is up', await wait('!document.getElementById("mission-debrief").hidden', 200000) && await fits(), await sheet());
await sleep(300); await shot('12-debrief');
await small(); check('the debrief fits the smallest phone', await fits(), await sheet()); await shot('13-debrief-small');
await page.evaluate(() => { window.__game.missions.speed = 1; }); await tapEl('#db-menu');

// ---- the daily sortie: ?day= says which (a day of guns only, off Stonewake)
await sideways(); await wait('!document.getElementById("start").hidden');
await tapEl('#campaign');
await page.evaluate(() => document.querySelector('.m-row[data-daily]').click()); await sleep(300);
check('its briefing: the day, the rule and what it pays', /Daily sortie/.test(await text('br-sub')) && /28 December/.test(await text('br-sub')) && /Guns and rockets only/.test(await text('br-words')) && /400 credits/.test(await text('br-expect')) && await fits(), `${await text('br-sub')} | ${await text('br-expect')} | ${await sheet()}`);
await shot('14-daily');
await small(); check('it fits the smallest phone', await fits(), await sheet()); await shot('15-daily-small');
await upright(); check('and upright', await fits(), await sheet()); await sideways();
await tapEl('#br-launch');
check('it is flown with no missiles, and rockets lent', await wait('window.__game.missions.run?.phase === 0 && window.__game.missions.targets.length === 4', 40000) && await page.evaluate(() => window.__game.combat.player.ammo === 0 && window.__game.combat.special?.id === 'cinder'));
await sleep(500); await shot('16-daily-flight');
await page.evaluate(() => { const g = window.__game; g.combat.player.invuln = 600; for (const e of [...g.missions.targets]) g.combat._kill(e, 'rockets'); });
check('won: the debrief counts the day', await wait('!document.getElementById("mission-debrief").hidden', 200000) && /1 day running/.test(await text('db-best')) && await fits(), `${await text('db-best')} ${await sheet()}`);
await sleep(300); await shot('17-daily-debrief');
check('and it is kept', await page.evaluate(() => JSON.parse(localStorage.getItem('sft-daily') ?? '{}').streak) === 1);
console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
