// Hard Frost in a browser, in one page load: the list and the briefing at three sizes, off the ship, the Long Sound in the dark, the
// station, the pair, the way home as it gets light, the landing offered, the debrief. Screenshots in shots/f4-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionfrosttest.chrome.mjs [prefix for screenshots, default shots/f4]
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
const prefix = process.argv[2] ?? 'shots/x';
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
const light = () => page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }).then(() => sleep(300));

// the jet somewhere (metres from the middle of Hoarfell), looking at somewhere else; nothing can hurt it
const stand = (x, y, z, tx, ty, tz) => page.evaluate((x, y, z, tx, ty, tz) => { const g = window.__game, f = g.flight, G = g.missions.goal; g.combat.player.invuln = 600; f.pos.set(G.x + x, y, G.z + z); f.heading = Math.atan2(-(tx - x), -(tz - z)); f.levelOut(); f.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); f._sync?.(); g.rig.started = false; g.world.reset = true; }, x, y, z, tx, ty, tz);
const cost = () => page.evaluate(() => { const i = window.__game.renderer?.info?.render ?? {}; return `${i.calls} calls, ${i.triangles} triangles`; });
await tapEl('#campaign'); await sleep(300);
check('the fourth extra is on the list', await page.evaluate(() => [...document.querySelectorAll('[data-extra]')].map(b => b.dataset.extra + b.querySelector('.no').textContent).join(' ')).then(t => t.endsWith('hard-frost+4')));
await page.evaluate(() => document.querySelector('[data-extra="hard-frost"]').scrollIntoView()); await sideways(); await shot('0-list');
await click('.m-row[data-extra="hard-frost"]'); await all('Hard Frost\'s briefing', '1-brief'); await sleep(4000);
await light(); await click('#br-launch');
check('it begins, off the ship', await wait('window.__game.missions.run?.phase === 0 && window.__game.missions.marks[0]?.name === "The Sound"', 60000), await text('ob-goal'));
console.log('     ship', await page.evaluate(() => !!window.__game.carrier?.on), 'station', await page.evaluate(() => !!window.__game.combat.station?.on), 'helicopters', await page.evaluate(() => window.__game.combat.enemies.filter(e => e.alive && /heli|lifter/.test(e.kind)).length));
await stand(-9330, 90, 7770, -9000, 40, 7500); await sleep(1800); await shot('2-ship'); console.log('     by the ship:', await cost());
await stand(-2133, 110, 2453, -1145, 110, 1942); await sleep(1800); await shot('3-sound'); console.log('     in the Sound:', await cost());
await stand(80, 420, -480, 900, 80, 440); check('the station is next', await wait('window.__game.missions.run?.phase === 1', 30000), await text('ob-goal')); await stand(80, 420, -480, 900, 80, 440); await sleep(1200); await shot('4-station'); console.log('     at the station:', await cost());
await page.evaluate(() => { const c = window.__game.combat; for (const e of [...window.__game.missions.targets]) if (e.alive && (e.kind === 'dome' || e.kind === 'radar')) c._hitEnemy(e, 1e6, 'missile'); });
check('both domes down: out over the glacier, and there are two', await wait('window.__game.missions.run?.phase === 2 && window.__game.missions.pair.left === 2', 40000), await text('ob-goal')); await sleep(1500); await shot('5-pair');
await page.evaluate(() => { const c = window.__game.combat; for (const e of [...window.__game.missions.pair.list]) for (let k = 0; k < 8 && e.alive; k++) c._hitEnemy(e, 1e6, 'missile'); });
check('the way home', await wait('window.__game.missions.run?.phase === 3', 40000), await text('ob-goal'));
await stand(-1500, 1100, -600, -9000, 400, 7500); await sleep(9000); await shot('6-home');
await stand(-5500, 500, 4600, -9000, 100, 7500);
check('won', await wait('window.__game.missions.run?.result?.won === true', 40000), await text('ob-goal'));
const offered = await wait('window.__game.landing?.offered || !document.getElementById("mission-debrief").hidden', 60000);
check('won: the landing is offered, on the ship where there is one', offered, ''); console.log('     offered at', await page.evaluate(() => window.__game.landing?.offered?.at ?? null)); await shot('7-land');
await page.evaluate(() => window.__game.landing?.withdraw?.('no')); check('then the debrief', await wait('!document.getElementById("mission-debrief").hidden', 60000)); await shot('8-debrief');
console.log(`     the whole run took ${Math.round((Date.now() - t00) / 1000)} s`);
check('no page errors', errors === 0, String(errors));
await browser.close(); server.close(); process.exit(failed || errors ? 1 : 0);
