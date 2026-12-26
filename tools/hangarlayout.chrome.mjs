// The hangar's page without the game: the real index.html and the real src/hangar.js in a browser, over stand-ins for the flying and
// the picture (a painted backdrop where the aircraft would stand). Five seconds, no 3D: for looking at the layout of every tab, of
// the title's cards, and for measuring that nothing is cut off. The aircraft itself: hangartest.chrome.mjs.
// usage: flock -w 300 /tmp/chrome.lock node tools/hangarlayout.chrome.mjs [out folder] ['{"kills":31,"credits":5200,"own":["cj3"]}']
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), out = process.argv[2] ?? 'shots/layout', save = process.argv[3] ?? '{}';
fs.mkdirSync(path.join(root, out), { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2' };
const STUB = `<script type="module">
import { game, emit } from './src/game.js'; import * as THREE from 'three'; import { MISSIONS } from './src/mission-data.js'; import { PadNav } from './src/padnav.js'; import { install } from './src/hangar.js'; import { COURSES } from './src/mission-proving.js';
const want = ${save}, kept = new Map(), $ = id => document.getElementById(id);
kept.set('pilot', ''); const V = v => ({ x: 0, y: 0, z: 0, isVector3: true });
document.body.style.background = 'radial-gradient(60% 40% at 26% 55%, #4a5560, #12171d 70%)'; document.querySelectorAll('canvas').forEach(c => c.remove());
document.body.classList.add('ready');
const done = want.cleared ?? 2;
Object.assign(game, { started: false, time: 0, params: new URLSearchParams(''), camera: new THREE.PerspectiveCamera(), rig: { orbit: 0 }, flight: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), setAirframe() {}, setUpgrades() {} }, combat: null, ui: { start: $('start'), toast: $('toast') ?? document.createElement('i') },
  store: { get: (k, d) => localStorage.getItem('lay.' + k) ?? d, set: (k, v) => localStorage.setItem('lay.' + k, v) }, jet: { airframe: 'sf26', paintId: 'grey', setStudio() {}, setPaint(s) { this.paintId = s.id; }, setAirframe(id, s) { this.airframe = id; if (s) this.paintId = s.id; } },
  toast() {}, sound: { say() {}, play() {}, setScene() {}, click() {}, sting() {}, ui() {} }, begin() {}, end() {}, school: { steps: ['a', 'b', 'c', 'd', 'e', 'f'], names: [] }, landing: {}, carrier: {},
  arsenal: { weapons: [{ id: 'quartet', name: 'Quartet', carried: 16, burst: 4, about: 'Four at once.' }, { id: 'sunlance', name: 'Sunlance', carried: 6, burst: 1, about: 'One fast missile.' }], current: { id: 'quartet' }, select() {} },
  missions: { open() {}, prove() {}, list: MISSIONS.map((m, i) => ({ id: m.id, name: m.name, unlocked: i <= done, cleared: i < done })), proving: { courses: COURSES, best: { sf26: { dash: 30.2 } } } } });
window.__game = game; window.__emit = emit;
if (want.save) localStorage.setItem('lay.' + (want.key ?? 'progress'), JSON.stringify(want.save));
$('start').hidden = true; install(); $('start').hidden = false;
const p = game.progress; if (want.credits) p.record.credits = want.credits; for (const id of want.own ?? []) p.record.owned.jets.push(id); if (want.kills) p.record.stats.missileKills = want.kills; if (want.landings) p.record.stats.landings = want.landings;
game.nav = new PadNav({}); window.__ready = true;
</script>`;
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), f = path.join(root, decodeURIComponent(u.pathname));
  fs.readFile(u.pathname === '/' ? path.join(root, 'index.html') : f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    if (u.pathname === '/') d = String(d).replace(/<script type="module" src="src\/main\.js[^>]*><\/script>/, STUB).replace(/<link rel="modulepreload"[^>]*>/g, '');
    r.writeHead(200, { 'content-type': u.pathname === '/' ? 'text/html' : mime[path.extname(f)] ?? 'application/octet-stream' }); r.end(d);
  });
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars'] });
let fails = 0; const check = (n, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const page = await browser.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 300)); });
const SIZES = [['side', 844, 390], ['small', 667, 375], ['tall', 390, 844]];
const go = async (w, h) => { await page.setViewport({ width: w, height: h, deviceScaleFactor: 2 }); await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', { timeout: 60000 }); };
const pic = name => page.screenshot({ path: path.join(root, out, name + '.png') });
const run = (f, ...a) => page.evaluate(f, ...a), step = (n = 1, dt = 0.1) => run((n, dt) => { for (let i = 0; i < n; i++) window.__emit('frame', dt); }, n, dt);
for (const [name, w, h] of SIZES) {
  await go(w, h);
  // the title's card: one won, then six at once
  await step(30); await run(() => { const p = window.__game.progress; p.news.length = 0; document.getElementById('rise-card').click(); }); await step(12);
  await run(() => { const p = window.__game.progress; window.__game.hangar.close(); p.record.owned.jets.push('cd33'); p.record.fresh.cd33 = 1; p.news.push({ prize: 'cd33' }); }); await step(12); await pic(`${name}-won-one`);
  await run(() => { document.getElementById('rise-card').click(); }); await step(5); await new Promise(r => setTimeout(r, 500)); await pic(`${name}-lights`); await new Promise(r => setTimeout(r, 1500));
  await run(() => { const g = window.__game, p = g.progress; g.hangar.close(); for (const id of ['lb09', 'gw34', 'bx27', 'sj50', 'sv21']) { p.record.owned.jets.push(id); p.record.fresh[id] = 1; p.news.push({ prize: id }); } }); await step(12); await pic(`${name}-won-many`);
  const many = await run(() => { const r = document.getElementById('rise').getBoundingClientRect(), g = document.querySelector('#start .go').getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth + 0.5, top: r.top, bottom: r.bottom, go: g.top }; });
  check(`${name}: the card for six aircraft is on the page, clear of the title's buttons`, many.in && many.bottom <= many.go + 1, JSON.stringify(many));
  await go(w, h);
  // the Jets tab: each kind of aircraft, and that nothing about it is cut off
  await run(() => { const p = window.__game.progress; p.news.length = 0; window.__game.hangar.open({ tab: 'jets' }); }); await step(12, 0.05);
  const cut = [];
  for (const id of await run(() => [...document.querySelectorAll('#hg-jet-tiles button')].map(b => b.dataset.jet))) {
    const m = await run(id => { const b = document.querySelector(`#hg-jet-tiles [data-jet="${id}"]`); b.focus(); const d = document.getElementById('hg-jet-detail'), s = document.getElementById('hg-jet-tiles').getBoundingClientRect(), t = b.getBoundingClientRect(), n = document.getElementById('hg-jet-name'), f = [...document.querySelectorAll('#hg-foot button')].filter(x => x.offsetWidth);
      return { over: d.scrollHeight - d.clientHeight, seen: t.left >= s.left - 1 && t.right <= s.right + 1, name: n.scrollWidth > n.clientWidth + 1, era: n.parentElement.scrollWidth > n.parentElement.clientWidth + 1, foot: f.filter(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1 || x.offsetHeight < 44).map(x => x.textContent) }; }, id);
    if (m.over > 1 || !m.seen || m.name || m.era || m.foot.length) cut.push(`${id} ${JSON.stringify(m)}`);
    if (['sf26', 'vg31', 'cd33', 'vt70', 'pa60', 'qm88', 'tb12'].includes(id) && (name !== 'small' || id !== 'sf26')) { await step(12, 0.05); await pic(`${name}-${id}`); }
  }
  check(`${name}: every aircraft's words, picture and buttons fit`, !cut.length, cut.slice(0, 6).join('\n     '));
  for (const t of ['paint', 'record']) { await run(t => document.querySelector(`[data-hg-tab="${t}"]`).click(), t); if (name === 'side') await pic(`${name}-${t}`); }
}
check('no errors on the page', !errs.length, errs.slice(0, 4).join(' | '));
console.log(fails ? `${fails} FAILED` : 'all passed');
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
