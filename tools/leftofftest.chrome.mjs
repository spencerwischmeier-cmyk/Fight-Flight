// A mission the page went away in the middle of, on the real page (src/left-off.js; tools/leftofftest.node.mjs has the cases, this one the page itself): a mission is flown past its first checkpoint and the
// picture is taken away (as a phone short of graphics memory does): the page says so and begins again by itself; on the main menu he is asked, and "From the checkpoint" puts him back in part 2. Then the page is
// simply begun again in the middle of a flight (as after a crash), held upright: asked again; "Not now" leaves him on the menu and asks no more. Pictures: shots/left-*.jpg.
//   usage: (through shot.sh, or on a computer with a real chip) node tools/leftofftest.chrome.mjs
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
import { MISSIONS } from '../src/mission-data.js';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), ID = 'slow-freight', t00 = Date.now();
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'], protocolTimeout: 230000 });
let errors = 0, failed = 0; const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)); }, sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall|WebGL: CONTEXT_LOST|context lost|loseContext|net::ERR_/i.test(t)) { errors++; console.log('[console error]', t.slice(0, 600)); } });
  await page.evaluateOnNewDocument(ids => { if (!localStorage.getItem('sft-missions')) { localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map(id => [id, { cleared: true, rank: 'B', score: 9000, time: 200, fast: 190 }])))); localStorage.setItem('sft-school', 'done'); } }, MISSIONS.map(m => m.id));
  const ready = () => page.waitForFunction('document.body.classList.contains("ready") && window.__game?.missions && window.__game?.menus', { timeout: 170000 });
  const tap = async sel => { const b = await (await page.$(sel))?.boundingBox(); if (!b) return false; await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(400); return true; };
  const toMenu = async () => { await ready(); await sleep(800); await tap('#front-go'); await sleep(1200); if (await page.evaluate(() => { const h = document.getElementById('honours'); return !!h && !h.hidden; })) { await tap('#hn-menu'); await sleep(900); } };
  const note = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('sft-left-off') || 'null'); } catch (e) { return 'unreadable'; } });
  const intoPartTwo = async () => {
    await page.evaluate(async id => { const G = window.__game; for (let i = 0; i < 200; i++) { if (G.missions.start(id) || G.started) return; await new Promise(r => setTimeout(r, 300)); } }, ID);
    await page.waitForFunction('window.__game.started && !window.__game.takeoff?.on', { timeout: 120000, polling: 200 }); await page.evaluate(() => { window.__game.combat.player.invuln = 999; });
    await page.waitForFunction(() => { const G = window.__game, c = G.combat, r = G.missions.run; if (r?.phase >= 1) return true; const e = c.enemies.find(e => e.alive); if (e) c._kill(e, 'missile'); return false; }, { timeout: 150000, polling: 150 }); await sleep(700);
  };
  const asked = () => page.waitForFunction(() => { const p = document.getElementById('left-ask'); return !!p && p.getBoundingClientRect().height > 0; }, { timeout: 15000, polling: 200 }).then(() => true, () => false);
  const fits = () => page.evaluate(() => { const s = document.querySelector('#left-ask .sheet').getBoundingClientRect(), B = [...document.querySelectorAll('#left-ask button')].map(b => b.getBoundingClientRect()); return { in: s.left >= 0 && s.top >= 0 && s.right <= innerWidth && s.bottom <= innerHeight, buttons: B.map(b => [Math.round(b.width), Math.round(b.height)]), tall: B.every(b => b.height >= 44 && b.width >= 80), words: document.getElementById('left-ask').textContent, ring: document.activeElement?.textContent ?? '' }; });

  // ---- the picture is taken away in part 2
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&menus=1&q=smooth`, { waitUntil: 'load' }); await toMenu();
  check('nothing is asked of somebody who left nothing', !(await page.$('#left-ask')) && (await note()) === null);
  await intoPartTwo(); let n = await note();
  check('part 2 of the mission is written down as he flies', n?.id === ID && n.c?.phase === 1, n);
  const again = page.waitForNavigation({ waitUntil: 'load', timeout: 60000 }).then(() => true, () => false);
  await page.evaluate(() => { window.__game.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); }); await sleep(1200);
  const words = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /picture was lost/i.test(e.textContent) && e.getBoundingClientRect().height > 0).map(e => e.textContent.trim())[0] ?? '');
  check('the picture is gone: the page says so', /picture was lost/i.test(words), words); await page.screenshot({ path: 'shots/left-1-lost.jpg', type: 'jpeg', quality: 80 });
  check('and begins again by itself', await again); n = await note(); check('with the note still there', n?.id === ID && n.c?.phase === 1, n);
  await toMenu(); check('on the main menu he is asked', await asked()); await sleep(300); let f = await fits(); await page.screenshot({ path: 'shots/left-2-asked.jpg', type: 'jpeg', quality: 80 });
  check('the question names the mission and its part, fits the glass, its buttons are a thumb high, the ring is on the way back in', /Slow Freight, part 2/.test(f.words) && f.in && f.tall && /checkpoint/i.test(f.ring), f);
  await tap('#left-ask .main'); await page.waitForFunction('window.__game.started && !window.__game.takeoff?.on && window.__game.missions.run?.phase >= 1', { timeout: 120000, polling: 200 }).catch(() => {}); await sleep(1500);
  const R = await page.evaluate(() => { const G = window.__game, r = G.missions.run; return { started: G.started, id: r?.mission.id, phase: r?.phase, resumed: !!r?.resumed, page: !!document.getElementById('left-ask'), lost: G.renderer.getContext().isContextLost() }; });
  check('"From the checkpoint": he is in part 2 again, drawn, and the question is gone', R.started && R.id === ID && R.phase === 1 && R.resumed && !R.page && !R.lost, R); await page.screenshot({ path: 'shots/left-3-back-in.jpg', type: 'jpeg', quality: 80 });
  // ---- the page simply begins again in the middle (a crash), the phone held upright; this time he says no
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(600);
  await page.reload({ waitUntil: 'load' }); await toMenu(); check('begun again in the middle of the flight, held upright: asked again', await asked()); await sleep(300); f = await fits(); await page.screenshot({ path: 'shots/left-4-upright.jpg', type: 'jpeg', quality: 80 });
  check('upright it fits too', /Slow Freight, part 2/.test(f.words) && f.in && f.tall, f);
  await tap('#left-ask [data-back]'); await sleep(700); n = await note();
  check('"Not now": he stays on the menu, and the note is gone', n === null && !(await page.$('#left-ask')) && !(await page.evaluate(() => window.__game.started)), n);
  await page.reload({ waitUntil: 'load' }); await toMenu(); await sleep(1500); check('and at the next start nothing is asked', !(await page.$('#left-ask')));
  // ---- a mission flown to its end leaves nothing behind
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(400);
  await page.evaluate(async () => { const G = window.__game; for (let i = 0; i < 200; i++) { if (G.missions.start('last-light') || G.started) return; await new Promise(r => setTimeout(r, 300)); } });
  await page.waitForFunction('window.__game.started && !window.__game.takeoff?.on', { timeout: 120000, polling: 200 }); n = await note(); check('another mission: written down from its start', n?.id === 'last-light' && n.c === null, n);
  await page.evaluate(() => window.__game.end()); await sleep(900); check('left by the menu: nothing is kept', (await note()) === null);
} catch (e) { failed++; console.log('FAIL the test itself:', String(e.stack ?? e).slice(0, 700)); }
console.log(`errors: ${errors}${failed ? `, ${failed} FAILED` : ' all passed'}, ${Math.round((Date.now() - t00) / 1000)} s`); await browser.close(); server.close(); process.exit(failed || errors ? 1 : 0);
