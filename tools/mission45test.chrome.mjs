// Missions 4 and 5 in headless Chrome, as short as it can be made (about a minute): the mission list with all nine,
// the convoy's briefing, the convoy flown (ships on the sea, one put through by hand, the rest sunk for it), the
// debrief and its way into the hangar, then the night hold with its clock run fast. Screenshots in shots/n-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/mission45test.chrome.mjs [prefix for screenshots, default shots/n]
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
const fly = () => page.evaluate(() => {
  const g = window.__game, m = g.missions, c = g.combat;
  return { flying: document.body.classList.contains('flying'), current: m.current?.id ?? null, sky: g.scenery?.sky, ships: c.shipsAlive, jets: c.alive, cargo: m.cargo.length, marks: m.marks.map(p => p.name).join(','),
    goal: m.goal ? { name: m.goal.name, base: m.goal.base } : null, over: !m.run || m.run.over };
});
// sink and shoot down whatever there is, the way the fight itself would, until the mission is over
const sweep = async (ms = 60000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const over = await page.evaluate(() => { const g = window.__game, c = g.combat; for (const e of c.enemies) if (e.alive) c._kill(e, 'missile'); return !g.missions.run || g.missions.run.over; });
    if (over) return true;
    await sleep(200);
  }
  return false;
};

await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&mspeed=6`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
// the first three missions already cleared, so the fourth is open
await page.evaluate(() => localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': { cleared: true, rank: 'S', score: 9100, time: 110, fast: 96 }, 'harrow-watch': { cleared: true, rank: 'B', score: 9300, time: 140 }, 'wasp-season': { cleared: true, rank: 'A', score: 10100, time: 171, fast: 171 } })));
await page.reload({ waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
await page.evaluate(async () => { const { on } = await import('/src/game.js'); window.__news = []; for (const n of ['mission:objective', 'mission:end']) on(n, d => window.__news.push([n, n === 'mission:objective' ? { text: d.text, done: d.done, total: d.total, at: (d.at ?? []).map(p => p.name) } : d])); });
await sleep(400);

// ---- the list: five missions, best rank and quickest time
await tapEl('#campaign');
const rows = await page.evaluate(() => [...document.querySelectorAll('.m-row[data-mission]')].map(b => `${b.disabled ? 'locked' : 'open'}:${b.querySelector('.best').textContent}`).join(' '));
check('the list has every mission, with best rank and quickest time, the fourth open and the rest locked', rows === 'open:S1:36 open:B2:20 open:A2:51 open:New' + ' locked:Locked'.repeat(MISSIONS.length - 4), rows);
check('the ring starts on the newest mission', await page.evaluate(() => document.activeElement?.dataset?.mission) === 'salt-road');
check('the list of nine fits a phone held sideways', await fits());
check('controller hints stay out of sight until a controller is used', await page.evaluate(() => { const p = document.querySelector('#mission-list .padhint'), off = getComputedStyle(p).display === 'none'; document.body.classList.add('pad'); const on = getComputedStyle(p).display !== 'none'; return off && on; }));
check('with the hint showing the list still fits', await fits());
await shot('1-list');
await page.evaluate(() => document.body.classList.remove('pad'));

// ---- the convoy's briefing
await tapEl('.m-row[data-mission="salt-road"]');
const tip = await text('br-tip'), lim = await text('br-limits');
check('the briefing teaches the ship weapon', await vis('br-tip') && /Cinder rockets/.test(tip) && /Cinder rockets/.test(await text('br-words')), tip);
check('and says how many cargo ships may get through', /Lost if 2 cargo ships get through/.test(lim) && /shot down 4 times/.test(lim), lim);
check('the briefing fits', await fits());
await shot('2-brief4');
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await sleep(400);
check('the briefing fits a phone held upright', await fits());
await shot('3-brief4-portrait');
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await sleep(400);

// ---- the convoy flown
await tapEl('#br-launch');
check('the convoy is on the sea', await wait('window.__game.combat.shipsAlive === 3 && window.__game.missions.cargo.length === 2', 30000), JSON.stringify(await fly()));
await sleep(700);
let f = await fly();
check('Mission 4: noon, two cargo ships under way, and the display is told where they and Kiln Head are', f.current === 'salt-road' && f.sky === 'noon' && f.marks === 'Cargo ship,Cargo ship,Kiln Head' && f.goal?.name === 'Kiln Head' && f.goal.base === false, JSON.stringify(f));
check('the readout counts cargo ships sunk and ships through', await text('ob-goal') === 'Sink the cargo ships' && await text('ob-count') === '0/2' && await vis('ob-leak-box') && await text('ob-leak-label') === 'Ships through' && await text('ob-leaks') === '0/2', `${await text('ob-goal')} ${await text('ob-count')} ${await text('ob-leak-label')} ${await text('ob-leaks')}`);
// the jet is put where the ships can be seen, low and close astern, for the picture
await page.evaluate(() => { const g = window.__game, e = g.missions.cargo[0], fl = g.flight; fl.pos.set(e.pos.x - e.fwd.x * 1500, 420, e.pos.z - e.fwd.z * 1500); fl.heading = Math.atan2(-e.fwd.x, -e.fwd.z); fl.levelOut(); if (g.rig) g.rig.started = false; g.combat.player.invuln = 60; });
await sleep(900);
await shot('4-convoy');
await page.evaluate(() => { const m = window.__game.missions, e = m.cargo[0]; e.pos.x = m.goal.x + 900; e.pos.z = m.goal.z; });
check('a cargo ship that reaches Kiln Head is counted through', await wait('document.getElementById("ob-leaks").textContent === "1/2"', 15000), await text('ob-leaks'));
f = await fly();
check('and is gone from the sea and from the marks', f.ships === 2 && f.cargo === 1 && f.marks === 'Cargo ship,Kiln Head', JSON.stringify(f));
check('the rest sunk wins it, second convoy and all', await sweep() && /Mission accomplished/.test(await text('mission-banner')), await text('mission-banner'));
const end4 = await page.evaluate(() => window.__news.filter(n => n[0] === 'mission:end').at(-1)?.[1]);
check('mission:end says what was sunk and what got through', end4?.id === 'salt-road' && end4.won && end4.sunk >= 5 && end4.leaks === 1, JSON.stringify(end4));
check('the second convoy was called', await page.evaluate(() => window.__news.some(n => n[1].text === 'Sink the second convoy' && n[1].at?.length === 3)));
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(400);
const table = await text('db-table');
check('the debrief counts ships sunk and ships through', /Ships sunk\d/.test(table) && /Ships through1/.test(table) && !/Bombers/.test(table), table);
check('the debrief fits, with its extra button', await fits());
await shot('5-debrief4');
if (await vis('db-hangar')) {
  await tapEl('#db-hangar'); await sleep(500);
  check('credits were earned: Hangar on the debrief opens the hangar', await vis('hangar') && !(await vis('mission')));
  await shot('6-hangar');
  await page.evaluate(() => window.__game.hangar.close()); await sleep(400);
  await tapEl('#campaign');
} else {
  console.log('     (no credits were paid, so no Hangar button: ' + (await text('db-earned')) + ')');
  await tapEl('#db-next'); await tapEl('#br-back');
}

// ---- the night hold
check('Mission 5 is open now', await page.evaluate(() => { const b = document.querySelector('.m-row[data-mission="midnight-hold"]'); return !!b && !b.disabled && document.activeElement === b; }));
await tapEl('.m-row[data-mission="midnight-hold"]');
check('its briefing gives the limits', /shot down 4 times/.test(await text('br-limits')) && !(await vis('br-tip')) && await fits(), await text('br-limits'));
await tapEl('#br-launch');
check('the first of them arrive', await wait('window.__game.combat.alive >= 2', 30000));
await sleep(600);
f = await fly();
check('Mission 5: night, over the base, nothing extra to point at', f.current === 'midnight-hold' && f.sky === 'night' && f.goal?.name === 'Harrow' && f.marks === '' && f.ships === 0, JSON.stringify(f));
check('the readout counts the hold down', await text('ob-goal') === 'Hold the sky' && /^[0-2]:\d\d$/.test(await text('ob-count')) && !(await vis('ob-leak-box')), `${await text('ob-goal')} ${await text('ob-count')}`);
await shot('7-night');
await page.evaluate(() => { const g = window.__game; g.missions.speed = 45; g.combat.player.invuln = 60; });
check('three minutes held: relieved', await wait('!document.getElementById("mission-banner").hidden', 90000) && /Mission accomplished/.test(await text('mission-banner')), await text('mission-banner'));
check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000));
await sleep(300);
check('the strike is open now: Next mission is the main button', await vis('db-next') && await text('db-next') === 'Next mission' && /Cold Morning is now open/.test(await text('db-note')) && await page.evaluate(() => document.activeElement?.id) === 'db-next' && await fits(), await text('db-note'));
await shot('8-debrief5');
await tapEl('#db-menu'); await sleep(400);
check('back on the title, under the home sky', await vis('start') && await page.evaluate(() => window.__game.scenery?.sky) !== 'night');

console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
