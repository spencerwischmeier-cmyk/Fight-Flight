// Round 11 in a browser, in one page load: both sides of the list, a rival's briefing, a duel begun and won, the daily
// sortie's card, and Needle's Eye from its briefing into the gorge. Screenshots in shots/r-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionrivaltest.chrome.mjs [prefix for screenshots, default shots/r]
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
const prefix = process.argv[2] ?? 'shots/r';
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

await page.evaluateOnNewDocument(ids => { if (localStorage.getItem('sft-missions')) return; localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 200 + i, fast: 190 + i }]))));
  localStorage.setItem('sft-daily', JSON.stringify({ day: '2026-12-27', best: 5200, rank: 'A', won: true, last: '2026-12-27', streak: 2, longest: 3, days: 6, log: [['2026-12-23', 'B', 4000], ['2026-12-26', 'S', 7000], ['2026-12-27', 'A', 5200]] })); }, IDS);
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&day=2026-12-28`, { waitUntil: 'load' });
await page.waitForFunction('document.body.classList.contains("ready")', { timeout: 240000 });
console.log(`     the page was ready after ${Math.round((Date.now() - t00) / 1000)} s`);
const small = () => page.setViewport({ width: 667, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true }).then(() => sleep(350));
const sheet = () => page.evaluate(() => { const x = [...document.querySelectorAll('#mission .sheet')].find(e => !e.hidden), r = x?.getBoundingClientRect(); return r ? `${x.id} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}` : 'none'; });
const click = js => page.evaluate(s => document.querySelector(s).click(), js).then(() => sleep(300));
const all = async (what, name) => { await sideways(); check(`${what} fits a phone held sideways`, await fits(), await sheet()); await upright(); check(`${what}, upright`, await fits(), await sheet()); await small(); check(`${what}, on the smallest`, await fits(), await sheet()); if (name) await shot(name); };          // (a picture of the tightest only: each costs seconds)

await tapEl('#campaign'); await all('the missions', '0-list');
await click('#list-flip'); await all('the rivals', '1-rivals');
check('six rivals and the proving flights, the first alone open', await page.evaluate(() => { const r = [...document.querySelectorAll('.m-row.rival')]; return r.length === 6 && !r[0].disabled && r[1].disabled && !!document.querySelector('[data-prove]'); }));
await click('.m-row[data-mission="rival-magpie"]'); await all('a rival\'s briefing', '2-brief');
await sideways(); await click('#br-launch');
check('the duel begins, one against one', await wait('window.__game.missions.rivals.foe?.alive && window.__game.combat.alive === 1', 40000) && /%$/.test(await text('ob-count')), await text('ob-count'));
await page.evaluate(() => { const g = window.__game, e = g.missions.rivals.foe, f = g.flight; g.combat.player.invuln = 600; e.pos.copy(f.pos).addScaledVector(f.forward, 260); e.fwd.copy(f.forward); e.vel.copy(f.forward).multiplyScalar(f.speed); });
await shot('3-duel');
await page.evaluate(() => { const g = window.__game, e = g.missions.rivals.foe; g.combat._hitEnemy(e, e.hp * 0.6); }); await sleep(400);
await page.evaluate(() => { const g = window.__game; g.combat._kill(g.missions.rivals.foe, 'missile'); });
check('beaten: the debrief, the paint, the next one', await wait('!document.getElementById("mission-debrief").hidden', 60000) && /Magpie paint/.test(await text('db-earned')) && /Next rival/.test(await text('db-next')), await text('db-earned'));
await all('a duel\'s debrief', '4-debrief');
await click('#db-menu'); await wait('!document.getElementById("start").hidden');
await tapEl('#campaign'); await click('.m-row[data-daily]'); await all('the daily sortie\'s card', '5-daily');
check('seven days, three of them won', await page.evaluate(() => document.querySelectorAll('.m-week span').length === 7 && [...document.querySelectorAll('.m-week b')].map(b => b.textContent).join('') === '\u2013B\u2013\u2013SA\u2013'));
for (const id of ['cold-morning', 'slow-freight']) { await click('#br-back'); await click(`.m-row[data-mission="${id}"]`); await all(`the briefing of ${id}`, null); }
await click('#br-back'); await click('.m-row[data-extra="needles-eye"]'); await all('Needle\'s Eye\'s briefing', '6-needle');
await sideways(); await click('#br-launch');
check('Needle\'s Eye begins, its marks up the gorge', await wait('window.__game.missions.run?.phase === 0 && window.__game.missions.marks[0]?.name === "The gorge"', 40000));
// put down on a line of the gorge (null: the main one, 0: the falls' arm), at one of its points, looking along it
for (const [arm, i, name] of [[null, 20, '7-arch'], [0, 9, '8-yard']]) {
  await page.evaluate((n, k) => { const g = window.__game, G = g.scenery.gorge, L = n == null ? G : G.arms[n].line, a = L[k], b = L[k + 2], f = g.flight; g.combat.player.invuln = 600; f.pos.set(a.x, 110, a.z); f.heading = Math.atan2(-(b.x - a.x), -(b.z - a.z)); f.levelOut(); g.rig.started = false; g.world.reset = true; }, arm, i);
  await sleep(1200); await shot(name);
  if (arm == null) { const m = await page.evaluate(() => { const g = window.__game, k = g.missions.marks[0], f = g.flight; return (k.x - f.pos.x) * f.forward.x + (k.z - f.pos.z) * f.forward.z; }); check('put down in the middle of it, the mark is ahead of him', m > 0, String(m)); }
}
console.log('     in the gorge:', JSON.stringify(await page.evaluate(() => { const g = window.__game, i = g.renderer?.info?.render ?? {}; return { targets: g.missions.targets.map(e => e.kind).join(' '), calls: i.calls, triangles: i.triangles }; })));
console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
