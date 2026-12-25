// Round 9 in a browser, in one page load (under two minutes): the campaign's list and report with nine missions, the
// escort (its transports, the readout, one of them lost) and the low run (height and radar bar, a beam, being seen,
// the cove), and the debrief that offers a checkpoint. Screenshots in shots/k-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionninetest.chrome.mjs [prefix for screenshots, default shots/k]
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
const prefix = process.argv[2] ?? 'shots/k';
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
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
const small = () => page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(350));
const sheet = () => page.evaluate(() => { const x = [...document.querySelectorAll('#mission .sheet')].find(e => !e.hidden), r = x?.getBoundingClientRect(); return r ? `${x.id} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}` : 'none'; });
await sleep(300);

// ---- the list and the report
await tapEl('#campaign');
check('the list holds every mission', await page.evaluate(() => document.querySelectorAll('.m-row[data-mission]').length) === MISSIONS.length);
check('it fits a phone held sideways', await fits(), await sheet());
check('every row is tall enough for a thumb', await page.evaluate(() => [...document.querySelectorAll('.m-row')].every(b => b.getBoundingClientRect().height >= 44)));
await shot('1-list');
await small();
check('and the smallest phone', await fits(), await sheet());
await shot('2-list-small');
await tapEl('#list-end');
check('the campaign report lists them all, and fits the smallest phone', await fits() && await page.evaluate(() => document.getElementById('end-table').children.length) === MISSIONS.length * 5 && / missions$/.test(await text('end-sub')), await sheet());
await shot('3-report-small');
await sideways();
check('and the ordinary one', await fits(), await sheet());
await tapEl('#end-list');

// ---- Mission 8, Slow Freight
await tapEl('.m-row[data-mission="slow-freight"]');
check('the escort\'s briefing fits sideways', await fits(), await sheet());
await shot('4-brief8');
await small();
check('and the smallest phone', await fits(), await sheet());
await tapEl('#br-back');
await tapEl('.m-row[data-mission="low-tide"]');
check('so does the low run\'s', await fits(), await sheet());
await shot('4-brief9-small');
await sideways();
await tapEl('#br-back');
await tapEl('.m-row[data-mission="slow-freight"]');
await tapEl('#br-launch');
check('three transports are in the sky beside the player', await wait('window.__game.missions.convoy?.alive === 3 && window.__game.missions.run?.phase === 0', 30000));
await page.evaluate(() => { window.__game.combat.player.invuln = 600; });
check('all three are in the picture in front of him as it begins', await wait('window.__game.combat.friends.filter(f => f.alive && f.pilot && f.on).length === 3', 15000), await page.evaluate(() => JSON.stringify(window.__game.combat.friends.map(f => [f.alive, f.on, Math.round(f.sx), Math.round(f.sy), Math.round(f.dist)]))));
check('the readout counts the transports and the time until they are across', /^3\/3$/.test(await text('ob-leaks')) && await text('ob-leak-label') === 'Transports' && /^3:\d\d$/.test(await text('ob-count')), `${await text('ob-leaks')} ${await text('ob-count')}`);
check('no wingman\'s button for aircraft that take no orders', await page.evaluate(() => { const b = document.getElementById('order'); return !b || b.hidden; }));
await shot('5-escort');
check('the first flight comes in, after the transports', await wait('window.__game.combat.enemies.some(e => e.alive && e.prey && e.prey.pilot)', 30000));
// one is lost: the readout and the notice say so
await page.evaluate(() => { const c = window.__game.combat, f = window.__game.missions.convoy.ships[1]; c._hitFriend(f, 999); });
await sleep(900);
check('a transport shot down is said and counted', await text('ob-leaks') === '2/3' && /Drover Two is down/.test(await text('toast')), `${await text('ob-leaks')} ${await text('toast')}`);
await shot('6-escort-lost-one');
await page.evaluate(() => window.__game.end());
await sleep(500);

// ---- Mission 9, Low Tide
await page.evaluate(() => window.__game.missions.start('low-tide'));
check('the low run begins low, with its height and the radars on the readout', await wait('window.__game.missions.run?.phase === 0 && !document.getElementById("ob-low").hidden', 30000) && /^1[0-4]0 m$/.test(await text('ob-high')) && await vis('ob-beam'), await text('ob-high'));
await sleep(1200);
await shot('7-low-start');
// on to the gap between the two platforms, inside the edge of one beam
await page.evaluate(() => { const g = window.__game, f = g.flight, m = g.missions; f.pos.set(m.goal.x + 1500, 110, m.goal.z - 10500); f.heading = Math.PI; f.levelOut(); g.rig.started = false; g.world.reset = true; g.combat.player.invuln = 600; });
check('in a beam the bar fills', await wait('window.__game.missions.watch.m > 0.25', 30000));
await shot('8-low-beam');
await page.evaluate(() => { const g = window.__game; g.flight.pos.y = 420; g.flight.levelOut(); });
check('too high, a radar finds the jet: it is said, a post wakes and a flight is sent', await wait('window.__game.missions.run.seen > 0', 30000) && await page.evaluate(() => window.__game.missions.awake.size) >= 1, String(await page.evaluate(() => window.__game.missions.watch.m)));
await sleep(500);
await shot('9-low-seen');
// the cove, from the south-west and low
await page.evaluate(() => { const g = window.__game, f = g.flight, m = g.missions; f.pos.set(m.goal.x - 2300, 120, m.goal.z + 1500); f.heading = Math.atan2(-2300, 800); f.levelOut(); g.rig.started = false; g.world.reset = true; });
check('near the cove the job is the fuel', await wait('window.__game.missions.run.phase === 1', 30000) && await text('ob-goal') === 'Destroy the fuel');
await sleep(700);
const cove = await page.evaluate(() => window.__game.missions.targets.filter(e => !e.plain).map(e => e.kind).join(' '));
check('and the three tanks side by side carry one name between them', (cove.match(/fuel/g) ?? []).length <= 1, cove);
await shot('10-low-cove');
await upright();
await sleep(500);
await shot('11-low-upright');
await sideways();
// lost here: the debrief offers the checkpoint
await page.evaluate(() => { window.__game.combat.player.losses = 9; });
check('lost past a checkpoint, the debrief offers it', await wait('!document.getElementById("mission-debrief").hidden', 60000) && await vis('db-from') && await text('db-again') === 'From the start' && await fits(), await sheet());
await sleep(300);
await shot('12-debrief');
await small(); await shot('13-debrief-small'); check('and fits the smallest phone', await fits(), await sheet()); await sideways();
await tapEl('#db-from');
check('and it is flown again from there', await wait('window.__game.missions.run?.resumed && window.__game.missions.run.phase === 1', 30000));
await page.evaluate(() => window.__game.end());

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
