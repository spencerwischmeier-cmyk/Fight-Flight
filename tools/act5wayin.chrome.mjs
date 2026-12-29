// (after tools/mouthswayin.chrome.mjs) The way into the fifth act as a player goes it, on the real page with the act live (whatever src/acts.js says: the two files that hold `ready` are served with it true): the page of the acts, its ten missions, a briefing
// with its table, the aircraft, the act's film, the flight, the debrief, the next mission, the last one's closing page; shut before the Ferryman is won, open when everything is. Pictures: shots/way5-*.jpg and one sheet.
// usage: (through shot.sh, or on a computer with a real chip) OUT=shots/way5.jpg DPR=2 node tools/act5wayin.chrome.mjs [844 390]          LIVE=0: as src/acts.js has it
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { rough, story } from '../src/acts.js';
await rough(5); const root = path.resolve(import.meta.dirname, '..'), W = +(process.argv[2] ?? 844), H = +(process.argv[3] ?? 390), DPR = +(process.env.DPR ?? 1), LIVE = process.env.LIVE !== '0', files = [], got = [], t00 = Date.now(); fs.mkdirSync('shots', { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(root, p); got.push(p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } if (LIVE && /\/src\/(acts|areas\/areas)\.js$/.test(p)) d = String(d).replace(/^(.*id: 'peaks'.*)ready: false/m, '$1ready: true'); r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--disable-dev-shm-usage'] });
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', '3x', '-geometry', '844x+2+2', '-quality', '86', process.env.OUT ?? 'shots/way5.jpg']);
const ONLY = process.env.ONLY?.split(',') ?? ['in', 'end', 'shut', 'all']; let fails = 0; const check = (n, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : x); }, sleep = ms => new Promise(r => setTimeout(r, ms)), ids = story().map(m => m.id), errs = new Set();
let page = null; const js = (f, ...a) => page.evaluate(f, ...a), wait = async (name, f, ms = 60000, ...a) => { const t = Date.now(); try { await page.waitForFunction(f, { timeout: ms, polling: 100 }, ...a); console.log(`     ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); return true; } catch (e) { check(name, false, `not in ${ms / 1000} s; ${await js(() => JSON.stringify({ up: [...document.querySelectorAll('.sheet:not([hidden]),#pick:not([hidden]),#start:not([hidden])')].filter(e => e.offsetParent).map(e => e.id), started: window.__game.started, film: window.__game.takeoff?.on, toast: document.getElementById('toast').textContent, brief: window.__game.missions.briefed }))}`); return false; } };
const pic = async n => { const f = `shots/way5-${n}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 88 }); files.push(f); console.log(`     picture ${n} (${Math.round((Date.now() - t00) / 1000)} s)`); };
const open = async won => {
  await page?.close(); page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errs.add(String(e?.stack ?? e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' && !/404|ERR_|GPU stall/.test(m.text())) errs.add(m.text().slice(0, 400)); });
  await page.evaluateOnNewDocument(won => { localStorage.clear(); localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1'); localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(won.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 200 + i }])))); }, won);
  got.length = 0; await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&menus=1${ONLY.includes('in') ? '&act=1' : ''}`, { waitUntil: 'load' }); await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing && window.__game?.menus?.acts', { timeout: 150000 }); await sleep(600); await js(() => { document.getElementById('front-go')?.click(); }); await sleep(900);
};
const late = () => got.filter(p => /mission-act5|mission-(peaks|weather|timetable|bells|keeper)|mission-lines-5|areas\/peaks-|src\/(peaks|keeper|bells)-/.test(p))          // (the country's own plan, its heights and sky, comes at the start as the desert's does)
 , tap = css => js(css => { const e = document.querySelector(css); if (!e || e.hidden) return false; e.click(); return true; }, css);
const win = async () => { for (let i = 0; i < 60; i++) { const over = await js(() => { const G = window.__game, r = G.missions.run, J = G.missions.job; if (!r || r.over) return true; G.combat.player.invuln = 999; if (J && !J.__won) { J.__won = true; Object.defineProperty(J.facts, 'complete', { get: () => true, set() {}, configurable: true }); Object.defineProperty(J.facts, 'failed', { get: () => undefined, set() {}, configurable: true }); } return false; }); if (over) break; await sleep(500); } };
try {
  if (ONLY.includes('in')) {
    await open(ids.slice(0, 40)); check('before the title nothing of the act was fetched', !late().length, late().join(' ')); await pic('title');
    await tap('#campaign'); await wait('the page of the acts', () => { const e = document.getElementById('mission-acts'); return e && !e.hidden && e.offsetParent !== null || getComputedStyle(e).display !== 'none' && !e.hidden; }); await sleep(900); await pic('acts');
    console.log('     its slice:', await js(() => window.__game.menus.acts.slices[4].innerText.replace(/\n/g, ' | '))); check('the fifth act is open', await js(() => { const a = window.__game.missions.acts[4]; return a.open && a.made; }));
    await js(() => { const b = window.__game.menus.acts.slices[4]; if (window.__game.menus.acts.at !== 5) b.click(); b.click(); }); await wait('the ten missions', () => document.querySelectorAll('#mission-rows .m-row').length === 10); await sleep(1200); await pic('list');
    await js(() => document.querySelector('#mission-rows .m-row').click()); await wait('the briefing of 41', () => !document.getElementById('mission-brief').hidden && !!window.__game.missions.briefed?.phases, 40000); await sleep(3500); await pic('brief1'); await sleep(7000); await pic('brief2');
    if (await js(() => { const b = document.getElementById('br-next'); return !!b && !b.hidden; })) { await tap('#br-next'); await sleep(1800); await pic('pick'); await tap('#pk-go'); } else await tap('#br-launch');
    if (await wait('it goes there and begins', () => window.__game.started && window.__game.areas.at === 'peaks', 90000)) {
      await wait('the film of the act', () => window.__game.takeoff.on && window.__game.takeoff.plan?.act, 30000); for (const [i, s] of [1.4, 2.6, 2.6].entries()) { await sleep(s * 1000); await pic(`film${i + 1}`); } await wait('the flight itself', () => !window.__game.takeoff.on && window.__game.missions.run?.phase >= 0, 90000); await sleep(4000); await pic('flight');
      await win(); await wait('the debrief', () => !document.getElementById('mission-debrief').hidden, 40000); await sleep(4000); await pic('debrief'); await tap('#db-next') || await js(() => { [...document.querySelectorAll('#mission-debrief button')].find(b => /Next mission/.test(b.textContent))?.click(); });
      await wait('the briefing of 42', () => !document.getElementById('mission-brief').hidden && window.__game.missions.briefed?.id === 'the-timetable', 30000); await sleep(6000); await pic('next');
    }
  }
  if (ONLY.includes('end')) {
    await open(ids.slice(0, 49)); await js(() => window.__game.missions.brief('the-stairkeeper')); await wait('the briefing of 50', () => !document.getElementById('mission-brief').hidden && !!window.__game.missions.briefed?.phases, 40000); await sleep(6000); await pic('brief50'); await js(() => { window.__game.missions.leave(); window.__game.missions.start('the-stairkeeper'); });
    await wait('the last mission begins', () => window.__game.started && window.__game.missions.run?.phase >= 0 && !window.__game.takeoff.on, 120000); await sleep(3000); await pic('last'); await win(); await wait('its debrief', () => !document.getElementById('mission-debrief').hidden, 90000); await sleep(4000); await pic('lastdebrief');
    await js(() => { [...document.querySelectorAll('#mission-debrief button')].find(b => /report/i.test(b.textContent))?.click(); }); await wait('the act report', () => !document.getElementById('mission-end').hidden, 30000); await sleep(5000); await pic('end'); console.log('     it says:', await js(() => document.getElementById('mission-end').innerText.replace(/\n+/g, ' | ').slice(0, 500)));
  }
  if (ONLY.includes('shut')) {
    await open(ids.slice(0, 39)); await tap('#campaign'); await sleep(900); await js(() => { const A = window.__game.menus.acts; if (A.at !== 5) A.slices[4].click(); }); await sleep(700); await pic('shut'); const say = await js(() => window.__game.menus.acts.slices[4].innerText.replace(/\n/g, ' | ')); check('before the Ferryman is won it is shut and says what opens it', /Ferryman|Win /.test(say) && !(await js(() => window.__game.missions.acts[4].open)), say); console.log('     ', say);
    await js(() => window.__game.missions.showAct(5)); await sleep(700); check('and its missions are shut', await js(() => [...document.querySelectorAll('#mission-rows .m-row')].every(b => b.disabled))); await pic('shutlist');
  }
  if (ONLY.includes('all')) {
    await open([]); await js(() => { const G = window.__game; G.progress.openAll(true, (G.arsenal?.weapons ?? []).map(w => w.id)); }); await tap('#campaign'); await sleep(900); check('with everything opened the fifth act is open as well', await js(() => window.__game.missions.acts[4].open)); await js(() => window.__game.missions.showAct(5)); await sleep(700); check('and all ten of it', await js(() => { const b = [...document.querySelectorAll('#mission-rows .m-row')]; return b.length === 10 && b.every(x => !x.disabled); }));
  }
} catch (e) { fails++; console.log('FAIL', String(e?.stack ?? e).slice(0, 600)); }
await browser.close(); server.close(); sheet(); check('no page errors', !errs.size, [...errs].join('\n')); console.log(`     ${Math.round((Date.now() - t00) / 1000)} s`); process.exit(fails ? 1 : 0);
