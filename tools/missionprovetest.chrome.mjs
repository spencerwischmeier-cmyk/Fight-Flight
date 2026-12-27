// Proving flights in headless Chrome, and last round's late work that had never been in a browser: the mission
// list's top line and "Best" lines, the campaign report's aircraft line, the row that leads to the proving flights,
// the card before a flight, a speed run from the first ring to the end card, the knife edge at dusk and at night,
// and the card on a phone held upright. One page load; screenshots in shots/p-*.jpg; it prints how long it took.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionprovetest.chrome.mjs [prefix for screenshots, default shots/p]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { MISSIONS } from '../src/mission-data.js';          // (counts come from the data: one more mission breaks nothing here)
import { COURSES } from '../src/mission-proving.js';
fs.mkdirSync('shots', { recursive: true });      // screenshots land here
const t00 = Date.now();                         // (how long the whole run takes is printed at the end: keep it under two minutes)
const root = path.resolve(import.meta.dirname, '..'), threeDir = path.resolve(import.meta.dirname, '../node_modules/three/build');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise(r => server.listen(0, r));
const prefix = process.argv[2] ?? 'shots/p';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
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
const tapEl = async sel => { const h = await page.$(sel); await h.evaluate(e => e.scrollIntoView({ block: 'nearest' })); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(250); };
const shot = name => page.screenshot({ path: `${prefix}-${name}.jpg`, type: 'jpeg', quality: 88 });
const wait = (js, ms = 90000) => page.waitForFunction(js, { timeout: ms }).then(() => true, () => false);

const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0; }, id);
const text = id => page.evaluate(i => document.getElementById(i)?.textContent ?? '', id);
const fits = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); if (!s) return false; const r = s.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; });

// every mission cleared: six of them in the first jet, the first also (and better) in another aircraft, the last
// only in that other one. And one proving flight already flown. (Set before the page first reads its records.)
await page.evaluateOnNewDocument(() => {
  if (localStorage.getItem('sft-missions')) return;
  const a = (rank, score, time) => ({ name: 'Ashwing', rank, score, time, fast: time }), w = (rank, score, time) => ({ name: 'Wishbone', rank, score, time, fast: time });
  const rec = (rank, score, time, by) => ({ cleared: true, rank, score, time, fast: time, by });
  localStorage.setItem('sft-missions', JSON.stringify({
    'last-light': rec('S', 9100, 96, { sf26: a('A', 8200, 131), tb12: w('S', 9100, 96) }), 'harrow-watch': rec('B', 9300, 140, { sf26: a('B', 9300, 140) }), 'wasp-season': rec('A', 10100, 171, { sf26: a('A', 10100, 171) }),
    'salt-road': rec('C', 6900, 150, { sf26: a('C', 6900, 150) }), 'midnight-hold': rec('A', 12000, 185, { sf26: a('A', 12000, 185) }), 'cold-morning': rec('B', 11800, 160, { sf26: a('B', 11800, 160) }),
    'long-shadows': rec('A', 13100, 130, { tb12: w('A', 13100, 130) }), 'slow-freight': rec('A', 14000, 204, { sf26: a('A', 14000, 204) }), 'low-tide': rec('B', 4000, 130, { sf26: a('B', 4000, 130) }), 'nightwharf': rec('A', 15000, 400, { sf26: a('A', 15000, 400) }),
  }));
  localStorage.setItem('sft-proving', JSON.stringify({ sf26: { dash: 33.2 } }));
});
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; on('proving:end', d => window.__news.push(d)); });
const sheet = () => page.evaluate(() => { const s = [...document.querySelectorAll('#mission .sheet')].find(x => !x.hidden); const r = s?.getBoundingClientRect(); return r ? `${s.id} ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}` : 'none'; });
const rings = () => page.evaluate(() => { const m = window.__game.jet.scene.getObjectByName('proving gates'); return m ? { on: m.visible, n: m.count } : null; });
const lap = () => page.evaluate(() => { const g = window.__game, l = g.missions.course; return { flying: g.started, mode: g.mode, sky: g.scenery?.sky, next: l?.next ?? -1, over: l?.over ?? null, id: l?.course.id ?? null, banner: document.getElementById('mission-banner').hidden ? '' : document.getElementById('mission-banner').textContent }; });

// ---- last round's late work: the list's top line and "Best" lines, and the way to the proving flights
await tapEl('#campaign');
const rows = await page.evaluate(() => [...document.querySelectorAll('.m-row[data-mission]')].map(b => b.querySelector('.best').textContent).join(' | '));
check('the list says whose ranks these are', new RegExp(`^Complete · .*Ashwing: ${MISSIONS.length - 1} of ${MISSIONS.length} cleared$`).test(await text('list-sub')), await text('list-sub'));
check('each mission shows this aircraft\'s own best, with the best in any aircraft under it when that is better', /^A2:11Best S 1:36 \| B2:20 \| A2:51 \| C2:30 \| A3:05 \| B2:40 \| NewBest A 2:10 \| A3:24 \| B2:10 \| A6:40$/.test(rows), rows);
await tapEl('#list-flip');          // (round 11: the proving flights stand after the rivals, on the list's other side)
const pr = await page.evaluate(() => { const b = document.querySelector('.m-row[data-prove]'); return b ? `${b.querySelector('.name').textContent}/${b.querySelector('.line').textContent}/${b.querySelector('.best').textContent}/${Math.round(b.getBoundingClientRect().height)}` : null; });
check('after the rivals comes a row for the proving flights, with this aircraft\'s time and medal', /^Proving flights\/.*Ashwing: speed run\.\/33\.2Bronze\/(4[4-9]|[5-9]\d)$/.test(pr ?? ''), pr);
check('that side fits a phone held sideways', await fits(), await sheet());
await tapEl('#list-flip');
check('and so does the missions\' side', await fits(), await sheet());
await shot('1-list');
await tapEl('#list-end');
check('the campaign report says which aircraft is closest to flying them all', await vis('mission-end') && (await text('end-jets')).includes(`No single aircraft has flown all ${MISSIONS.length} yet: the Ashwing has ${MISSIONS.length - 1}.`) && await vis('end-jets'), await text('end-jets'));
check('the report fits', await fits(), await sheet());
await shot('2-report');
await tapEl('#end-list');

// ---- the card before a proving flight
await tapEl('#list-flip'); await tapEl('.m-row[data-prove]');
const card = async () => ({ name: await text('pv-name'), sub: await text('pv-sub'), words: await text('pv-words'), note: await text('pv-note'), table: await text('pv-table'), fly: await text('pv-fly'), picks: await page.evaluate(() => [...document.querySelectorAll('#pv-picks button')].map(b => `${b.dataset.course}${b.disabled ? '(off)' : ''}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`).join(' ')) });
let c = await card();
check('the card names the course, the aircraft and what the course asks', await vis('mission-prove') && c.name === 'Speed run' && /Ashwing/.test(c.sub) && /all 8 gates/.test(c.words) && /clock starts at the first gate/.test(c.words) && c.fly === 'Fly', JSON.stringify(c));
check('it gives the medal times and this aircraft\'s best, and says whose course it is', /Gold26\.6 s/.test(c.table) && /Bronze39\.5 sEarned/.test(c.table) && /33\.2 s/.test(c.table) && /own course/.test(c.note), `${c.table} / ${c.note}`);
check('four courses to pick from, all built: the range in the gun run\'s place', c.picks === 'dash* slalom range roll', c.picks);
check('the card fits, and every button on it is big enough for a thumb', await fits() && await page.evaluate(() => [...document.querySelectorAll('#mission-prove button')].every(b => b.getClientRects().length === 0 || b.getBoundingClientRect().height >= 44)), await sheet());
await shot('3-card');
await tapEl('#pv-picks button[data-course="roll"]');
c = await card();
check('picking another course shows what that one asks', c.name === 'Knife edge' && /too flat costs 3 seconds/.test(c.words) && /roll\*/.test(c.picks) && /own course is the Speed run/.test(c.note), JSON.stringify(c));
await shot('4-card-knife');
await tapEl('#pv-picks button[data-course="dash"]');

// ---- the flight: rings in the world, gates counted, then the end card
await tapEl('#pv-fly');
await wait('document.body.classList.contains("flying")', 20000);
await sleep(1500);
let l = await lap();
check('Fly starts the speed run under its own sky, with what it asks on screen for the run-in', l.flying && l.mode === 'proving' && l.id === 'dash' && l.sky === 'noon' && /Speed run/.test(l.banner) && /8 gates · gold 26\.6 s/.test(l.banner), JSON.stringify(l));
check('eight rings stand in the world', JSON.stringify(await rings()) === '{"on":true,"n":8}', JSON.stringify(await rings()));
check('the readout counts gates', await vis('objective') && /Speed run: gates\s*0\/8/.test(await text('objective')), await text('objective'));
await shot('5-run-in');
// fly the gates by putting the jet in each in turn (the pilot is not what is being tested here)
const through = async i => { await page.evaluate(n => { const g = window.__game, p = g.missions.course.course.gates[n]; g.flight.pos.set(p[0], p[1], p[2]); }, i); return wait(`!window.__game.missions.course || window.__game.missions.course.next > ${i} || window.__game.missions.course.over`, 20000); };
await through(0);
await sleep(600);
l = await lap();
check('the first gate starts the clock, takes the words away and its ring with them', l.next === 1 && l.banner === '' && /1\/8/.test(await text('objective')), JSON.stringify(l));
await shot('6-gate-two');
for (let i = 1; i < 8; i++) await through(i);
await sleep(300);
l = await lap();
check('the last gate ends it: the banner gives the time, and the rings are gone', l.over === true && /Course complete/.test(l.banner) && (await rings()).on === false, JSON.stringify(l));
await page.evaluate(() => window.__game.end());          // (the moment before the card, skipped)
await sleep(500);
const news = await page.evaluate(() => window.__news.at(-1));
const done = { name: await text('pv-name'), time: await text('pv-time'), medal: await text('pv-medal'), best: await text('pv-best'), words: await text('pv-words'), fly: await text('pv-fly'), back: await text('pv-back') };
check('then the end card: time, medal, and the aircraft\'s best', await vis('mission-prove') && await vis('pv-result') && done.name === 'Course complete' && done.time === news.time.toFixed(1) && /medal/i.test(done.medal) && /best/i.test(done.best) && done.fly === 'Fly again' && done.back === 'Proving flights', JSON.stringify(done));
check('the news of it went out, and the time was kept if it was quicker', news.course === 'dash' && news.won && news.gates === 8 && news.jet === 'sf26' && await page.evaluate(t => JSON.parse(localStorage.getItem('sft-proving')).sf26.dash === Math.min(33.2, t), news.time), JSON.stringify(news));
check('the end card fits', await fits(), await sheet());
await shot('7-end-card');

// ---- the knife edge at dusk, then the same rings at night
await tapEl('#pv-back');
await tapEl('#pv-picks button[data-course="roll"]');
await tapEl('#pv-fly');
await wait('document.body.classList.contains("flying")', 20000);
await sleep(2500);
l = await lap();
check('the knife edge flies at dusk with ten rings', l.id === 'roll' && l.sky === 'dusk' && JSON.stringify(await rings()) === '{"on":true,"n":10}' && /on your side/.test(l.banner), JSON.stringify(l));
await shot('8-knife-dusk');
await page.evaluate(() => window.__game.scenery?.setSky?.('night'));
await sleep(2500);
await shot('9-knife-night');
await page.evaluate(() => window.__game.end());
await sleep(500);
check('leaving a flight early goes to the title with no card', await vis('start') && !(await vis('mission')) && !(await page.evaluate(() => window.__game.started)));

// ---- the slalom at dawn: its wider gates, and the opening words set below the first ring
await page.evaluate(() => window.__game.missions.prove('slalom'));
await wait('document.body.classList.contains("flying")', 20000);
await sleep(1500);
l = await lap();
check('the slalom flies at dawn with ten rings', l.id === 'slalom' && l.sky === 'dawn' && JSON.stringify(await rings()) === '{"on":true,"n":10}' && /10 gates · gold/.test(l.banner), JSON.stringify(l));
// (where the words sit on the screen, and where the middle of the first ring is drawn)
const where = await page.evaluate(() => { const g = window.__game, b = document.getElementById('mission-banner').getBoundingClientRect(), p = g.missions.course.course.gates[0]; const v = new (g.flight.pos.constructor)(p[0], p[1], p[2]).project(g.camera); return { top: Math.round(b.top), bottom: Math.round(b.bottom), ringX: Math.round((v.x + 1) / 2 * innerWidth), ringY: Math.round((1 - v.y) / 2 * innerHeight), tall: innerHeight }; });
console.log(`     the opening words and the first ring: ${JSON.stringify(where)}`);
check('the opening words sit above the first ring, clear of it and of the jet below it', where.bottom < where.ringY && where.top > 0, JSON.stringify(where));
await shot('11-slalom-run-in');
await page.evaluate(() => { const g = window.__game, p = g.missions.course.course.gates[0]; g.flight.pos.set(p[0] - 700, p[1], p[2]); });
await sleep(700);
await shot('12-slalom-gate');
await page.evaluate(() => window.__game.end());
await sleep(500);

// ---- the range (round 7): eighteen targets, ships at anchor ahead and the island behind them
await page.evaluate(() => window.__game.missions.prove('range'));
await wait('document.body.classList.contains("flying")', 20000);
await sleep(1500);
l = await lap();
const rg = await page.evaluate(() => { const g = window.__game, t = g.missions.targets; return { n: t.length, ships: t.filter(e => !e.site).length, ammo: g.combat.player.ammo, count: document.getElementById('m-count')?.textContent ?? null }; });
check('the range puts out its eighteen targets, six of them ships, and says so as it begins', l.id === 'range' && rg.n === 18 && rg.ships === 6 && /18 targets · gold 190/.test(l.banner), JSON.stringify({ l, rg }));
await shot('13-range-run-in');
await page.evaluate(() => { const g = window.__game; g.flight.pos.x += 5200; });
await sleep(1200);
await shot('14-range-ships');
await page.evaluate(() => window.__game.end());
await sleep(500);
check('the range card says what it asks and gives its medal times', await page.evaluate(() => window.__game.missions.openProving('range')) === true && await text('pv-name') === 'The range' && /18 targets/.test(await text('pv-words')) && new RegExp(`Gold${COURSES.range.medals.gold}\\.0 s`).test(await text('pv-table')), `${await text('pv-words')} / ${await text('pv-table')}`);
await shot('15-range-card');
await page.evaluate(() => document.getElementById('pv-back').click());
await sleep(300);

// ---- the card on a phone held upright
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await sleep(400);
check('the card opens from anywhere and fits a phone held upright', await page.evaluate(() => window.__game.missions.openProving('slalom')) === true && await vis('mission-prove') && await text('pv-name') === 'Stack slalom' && await fits(), await sheet());
await shot('10-card-upright');

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
