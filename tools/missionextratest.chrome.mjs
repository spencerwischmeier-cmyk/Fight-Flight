// The two sea missions among the extras in a browser, in one page load: the list, their briefings, Heavy Weather from its start to
// the way home and the debrief, and Long Arms with the submarine up. Screenshots in shots/x-*.jpg.
// usage: flock -w 300 /tmp/chrome.lock node tools/missionextratest.chrome.mjs [prefix for screenshots, default shots/x]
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
const near = (what, right, up, back) => page.evaluate((w, r, u, b) => { const g = window.__game, c = g.combat, o = w === 'ship' ? c.cruiser : c.submarine ?? g.missions.boat.own, f = g.flight, s = Math.sin(o.heading), k = Math.cos(o.heading);
  c.player.invuln = 600; f.pos.set(o.pos.x + k * r + s * b, u, o.pos.z - s * r + k * b); f.heading = Math.atan2(-(o.pos.x - f.pos.x), -(o.pos.z - f.pos.z)); f.levelOut(); f.pitch = -Math.atan2(u - 30, Math.hypot(r, b)); f._sync?.(); g.rig.started = false; g.world.reset = true; }, what, right, up, back);
const light = () => page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }).then(() => sleep(300));

await tapEl('#campaign'); await all('the missions', '0-list');
check('the extras, in the order of their story', await page.evaluate(() => [...document.querySelectorAll('[data-extra]')].map(b => b.dataset.extra + b.querySelector('.no').textContent).join(' ')) === 'needles-eye+1 long-arms+2 ironwake+3 hard-frost+4 white-water+5');
await page.evaluate(() => { document.querySelector('[data-extra="ironwake"]').scrollIntoView(); }); await sideways(); await shot('0-extras');
await click('.m-row[data-extra="long-arms"]'); await all('Long Arms\' briefing', '1-brief');
await click('#br-back'); await click('.m-row[data-extra="ironwake"]'); await all('Heavy Weather\'s briefing', '2-brief');
await light(); await click('#br-launch');
check('Heavy Weather begins: she is out there, unseen, and the weather is turning', await wait('window.__game.missions.run?.phase === 0 && window.__game.missions.hunt?.state === "up" && window.__game.missions.marks[0]?.name === "Ironwake"', 40000) && await vis('ob-low'), await text('ob-goal'));
await page.evaluate(() => { window.__game.scenery.setSky('storm'); }); await near('ship', 700, 330, 900); await sleep(2500); await shot('3-storm');
check('close in: her parts are to be broken', await wait('window.__game.missions.run?.phase === 1', 20000), await text('ob-goal'));
await page.evaluate(() => { const c = window.__game.combat; for (const e of [...c.cruiser.slots]) if (e.alive && e.fort.kind !== 'core' && c.cruiser.phase === 'armoured') c._hitEnemy(e, 1e6, 'missile'); });
check('broken open', await wait('window.__game.missions.run?.phase === 2', 30000), await text('ob-goal') + ' ' + await page.evaluate(() => window.__game.combat.cruiser.phase));
await near('ship', 420, 300, 760); await sleep(1500); await shot('4-open');
await page.evaluate(() => { const c = window.__game.combat, F = c.cruiser; c._hitEnemy(F.slots.find(e => e.fort.kind === 'core'), 1e6, 'missile'); });
check('she goes down, and the way home begins', await wait('window.__game.missions.run?.phase === 3', 60000), await text('ob-goal'));
await page.evaluate(() => { window.__game.scenery.setSky('rainbow'); }); await sleep(1500); await shot('5-home');
console.log('     over the sea:', JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer?.info?.render ?? {}; return { calls: i.calls, triangles: i.triangles }; })));
await page.evaluate(() => { window.__game.missions.run._end(true, 'won'); });
const offered = await wait('(window.__game.landing?.offered) || !document.getElementById("mission-debrief").hidden', 60000);
if (await page.evaluate(() => !!window.__game.landing?.offered)) { await shot('6-land'); await page.evaluate(() => window.__game.landing.withdraw('no')); }
check('won: the landing is offered (where there is one), then the debrief', offered && await wait('!document.getElementById("mission-debrief").hidden', 60000) && /Ironwake|Heavy Weather/.test(await text('db-sub')), await text('db-sub'));
await all('its debrief', '7-debrief');
await page.evaluate(() => window.__game.missions.start('long-arms')); await light();
check('Long Arms begins, the quay marked', await wait('window.__game.missions.run?.phase === 0 && window.__game.missions.marks.some(m => m.name === "Harrow Quay")', 40000));
await page.evaluate(() => { const s = window.__game.combat.submarine; if (s?.stT > 0.5) s.stT = 0.5; });
await near('boat', 520, 210, 900); await wait('window.__game.missions.boat?.facts.fired > 0', 45000); await near('boat', 420, 170, 760); await sleep(900); await shot('8-boat');
console.log('     Long Arms:', JSON.stringify(await page.evaluate(() => ({ ...window.__game.missions.boat.facts, real: !!window.__game.combat.submarine }))));
console.log(`     took ${Math.round((Date.now() - t00) / 1000)} s of Chrome`);
console.log('errors:', errors, failed ? `${failed} FAILED` : 'all passed');
await browser.close(); server.close();
process.exit(failed || errors ? 1 : 0);
