// Every page of the menus, photographed at three sizes (and in a browser with its bars showing), and measured: the real page and the whole real game on a chip that draws nothing (tools/blankchip.js), so it starts in
// seconds; a photograph stands where the world would be. Pictures: shots/ml/*.jpg, joined on shots/ml-wide.jpg and shots/ml-small.jpg (python3 with PIL).
// usage: flock -w 300 /tmp/chrome.lock timeout 200 node tools/menulook.chrome.mjs [only these pages, by name, with commas]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, process.argv[2] ? 'shots/ml-some' : 'shots/ml'), only = process.argv[2]?.split(',');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); }); });
await new Promise(r => server.listen(0, r));
const LIMIT = +(process.env.LIMIT ?? 300), LONG = Math.max(200, LIMIT) * 1000;          // (seconds: past them it takes no more pictures and joins those it has)
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: LONG, args: ['--no-sandbox', '--hide-scrollbars', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio'] });
let bad = 0; const began = Date.now(), said = t => console.log(`${((Date.now() - began) / 1000).toFixed(0)} s  ${t}`), sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZES = { w: [852, 393], s: [667, 375], p: [393, 852], b: [750, 342] }, shots = [], DPR = +(process.env.DPR ?? 1);          // (w and p are Spencer's phone, the game installed, with what it keeps for itself: 59 left and right and 21 below on its side; 59 above and 34 below upright)
try {
  const page = await browser.newPage(); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errs = new Set(); page.on('pageerror', e => errs.add(String(e?.stack ?? e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.add(m.text().slice(0, 300)); });
  await page.evaluateOnNewDocument(fs.readFileSync(path.join(root, 'tools/blankchip.js'), 'utf8'));
  // (WON=20: one who has cleared so many of the campaign, in order)
  const { story } = await import('../src/acts.js'), WON = process.env.WON ? story().slice(0, +process.env.WON).map(m => m.id) : null;
  await page.evaluateOnNewDocument((RAN, WON) => {      // (RAN='{"name":"Salt Road",...}': with "Show frame rate" on, and that said of the last flight: src/how-it-ran.js)
    const c = (rank, score, time) => ({ cleared: true, rank, score, time });
    localStorage.setItem('sft-missions', JSON.stringify({ 'last-light': c('S', 5000, 130), 'harrow-watch': c('A', 4000, 190), 'wasp-season': c('B', 6100, 190), 'salt-road': c('A', 6100, 210), 'midnight-hold': c('S', 9100, 240) }));
    if (WON) localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(WON.map((id, i) => [id, c('SAABA'[i % 5], 5200 + 310 * i, 150 + 17 * i)]))));
    if (RAN) { localStorage.setItem('sft-rate', '1'); localStorage.setItem('sft-ran', RAN); }
    localStorage.setItem('sft-school', 'done'); localStorage.setItem('sft-flown', '1');
    const go = window.requestAnimationFrame.bind(window); window.__slow = 0; window.requestAnimationFrame = f => go(t => (window.__slow ? setTimeout(() => f(performance.now()), window.__slow) : f(t)));          // (once it is up the game takes a few frames a second: the processor is the photographs')
    window.__pad = null; navigator.getGamepads = () => [window.__pad];
  }, process.env.RAN ?? null, WON);
  await page.goto(`http://localhost:${server.address().port}/index.html?menus=1&nosw=1`, { waitUntil: 'domcontentloaded', timeout: LONG });
  await page.waitForFunction('document.body.classList.contains("ready")', { timeout: LONG }); said('ready');
  await page.evaluate(() => {
    window.__slow = 260; window.G = window.__game; window.$ = id => document.getElementById(id); window.up = id => { const e = $(id); return !!e && !e.hidden; };
    window.behind = css => { let i = $('behind-all'); if (!i) { i = document.createElement('div'); i.id = 'behind-all'; i.style.cssText = 'position:fixed;inset:0;z-index:-1'; document.body.prepend(i); document.body.style.background = 'none'; for (const c of document.querySelectorAll('body>canvas')) if (c.__nothing) c.style.opacity = 0; } i.style.background = css; };
    window.put = (id, t) => { $(id).textContent = t; $(id).hidden = false; };
    behind('center/cover url(art/pic-sky-dusk.webp)');
  });
  // what is wrong with what shows in `sel`: too small to touch, off the screen, its words wider than it is, one over another
  const wrong = sel => page.evaluate(sel => {
    const o = [], W = innerWidth, H = innerHeight, all = [...document.querySelectorAll(`${sel} button`)].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => ({ b, r: b.getBoundingClientRect(), slides: b.closest('.strip,.m-rows,.hg-strip,.hg-medals') })), still = all.filter(x => !x.slides);
    for (const { b, r, slides } of all) { const n = b.id || b.textContent.trim().slice(0, 18); if ((r.height < 43.5 || r.width < 43.5) ) o.push(`${n} is ${Math.round(r.width)}x${Math.round(r.height)}`); if (!slides && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) o.push(`${n} off the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`); if (!slides && !b.matches('.ac') && b.scrollWidth > b.clientWidth + 2) o.push(`${n}: words too wide by ${b.scrollWidth - b.clientWidth}`); }
    for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const a = still[i].r, c = still[j].r; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) o.push(`${still[i].b.id || still[i].b.textContent} over ${still[j].b.id || still[j].b.textContent}`); }
    // words that lie over a button they do not belong to, or are cut
    for (const e of document.querySelectorAll(`${sel} :is(p,h2,h3,.won,.db-rank,.db-table,.row>span,#af-figs div,.hn,#hn-rail,#help dd)`)) { if (!e.offsetParent || !e.textContent.trim() || e.closest('button,.m-rows,.strip')) continue; const r = e.getBoundingClientRect(), n = e.id || e.textContent.trim().slice(0, 24); if (r.bottom > H + 1 || r.right > W + 1 || r.left < -1 || r.top < -1) o.push(`${n} runs off (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`); if (getComputedStyle(e).overflow === 'hidden' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) o.push(`${n} is cut`); for (const { b, r: c } of still) if (r.left < c.right - 1 && c.left < r.right - 1 && r.top < c.bottom - 2 && c.top < r.bottom - 2) { o.push(`${n} lies over ${b.id || b.textContent.trim()}`); break; } }
    const P = document.querySelector(sel); if (P && P.scrollHeight > P.clientHeight + 1) o.push(`the page scrolls by ${P.scrollHeight - P.clientHeight}`);
    for (const D of document.querySelectorAll(`${sel} :is(.hg-detail,.hg-body:not([hidden]))`)) if (D.offsetParent && D.scrollHeight > D.clientHeight + 1 && !D.querySelector('#hg-medals')) o.push(`${D.id} slides by ${D.scrollHeight - D.clientHeight}`);
    const T = document.querySelector(`${sel} #db-table`); if (T?.offsetParent && getComputedStyle(T).overflowY === 'auto' && T.scrollHeight > T.clientHeight + 4) o.push(`the score is cut by ${T.scrollHeight - T.clientHeight}`);
    // words smaller than eleven points (a phone's smallest that is read without holding it nearer)
    const small = new Map(), walk = document.createTreeWalker(P ?? document.body, NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const e = walk.currentNode.parentElement; if (!walk.currentNode.data.trim() || !e?.offsetParent || e.closest('svg,[hidden]') || getComputedStyle(e).visibility === 'hidden') continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 10.95) { const n = `${f} ${e.id ? '#' + e.id : (e.parentElement.id ? '#' + e.parentElement.id : '.' + e.parentElement.className) + '>' + e.tagName.toLowerCase() + (e.className ? '.' + e.className : '')}`; small.set(n, walk.currentNode.data.trim().slice(0, 14)); } }
    for (const e of (P ?? document.body).querySelectorAll('*')) for (const w of ['::before', '::after']) { if (!e.offsetParent) continue; const c = getComputedStyle(e, w); if (/^"[^"]*[A-Za-z0-9]/.test(c.content) && c.display !== 'none' && parseFloat(c.fontSize) < 10.95) small.set(`${parseFloat(c.fontSize)} ${e.id ? '#' + e.id : e.className}${w}`, c.content.slice(0, 14)); }
    return [...new Set(o)].slice(0, 6).concat(small.size ? ['SMALL ' + [...small].slice(0, 14).map(([k, t]) => `${k} (${t})`).join(', ')] : []);
  }, sel);
  // (the margins the phone keeps for itself, and its class)
  const cdp = await page.createCDPSession(), upright = async k => { const on = k === 'p' || k === 'w'; await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: k === 'p' ? { top: 59, bottom: 34 } : k === 'w' ? { left: 59, right: 59, bottom: 21 } : {} }).catch(e => said(String(e).slice(0, 120))); await page.evaluate(on => { for (const c of ['ios', 'standalone']) document.documentElement.classList.toggle(c, on); }, on); };
  const shoot = async (name, sel, sizes = 'wspb') => {
    if (only && !only.includes(name)) return;
    for (const k of sizes) { if (process.env.SIZES && !process.env.SIZES.includes(k)) continue;      // (SIZES=p: upright alone)
      const [w, h] = SIZES[k]; await upright(k); await page.setViewport({ width: w, height: h, deviceScaleFactor: DPR, isMobile: true, hasTouch: true }); await sleep(300);
      await page.evaluate(() => { for (const a of document.getAnimations()) try { a.finish(); } catch { /* one that never ends */ } }); const f = path.join(out, `${name}-${k}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 88 }); shots.push([name, k, f]);
      const o = sel ? await wrong(sel) : []; if (o.length) { bad++; console.log(`  !! ${name} ${w}x${h}: ${o.join('; ')}`); }
    }
    await upright(''); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await sleep(120);
  };
  const step = async (name, act, sel, sizes) => { if (Date.now() - began > LIMIT * 1000) return; try { if (act) await page.evaluate(act); await sleep(only && !only.includes(name) ? 90 : 330); await shoot(name, sel, sizes); } catch (e) { bad++; console.log(`  !! ${name}: ${String(e?.message ?? e).slice(0, 240)}`); } };
  await page.waitForFunction('window.__game.menus.honours', { timeout: 30000 }).then(() => page.evaluate(() => { G.menus.honours.off = true; }), () => {}); await sleep(600);          // (its page is opened by hand below)
  if (only) { await page.evaluate(() => { $('front-go').click(); }); await sleep(600); }
  await step('front', null, '#front', 'wp');
  // (one who opens the game for the first time: the main menu as he finds it, and the question before his first press of Campaign)
  await step('new', () => { $('front-go').click(); }, null, ''); await sleep(1100);
  await step('new', () => { const r = G.progress.record, s = r.stats; window.__was = { sorties: s.sorties, get: G.store.get }; const none = { school: '', flown: '0' }; G.store.get = (k, d) => (k in none ? none[k] || d : window.__was.get.call(G.store, k, d)); G.ui.start.hidden = true; }, null, '');
  await step('new', () => { G.ui.start.hidden = false; }, '#start', 'wp'); await step('ask', () => import('/src/school-card.js').then(m => m.installFace({}).ask('New here?', 'Learn to fly in two minutes, one thing at a time, with Sundial on the radio. You can leave whenever you like.', [['Just fly', 'fly'], ['Learn to fly, 2 minutes', 'learn', true]], () => {})), '#school-ask', 'wp');
  await step('main', () => { $('school-ask')?.remove(); G.store.get = window.__was.get; G.ui.start.hidden = true; }, null, ''); await step('main', () => { G.ui.start.hidden = false; }, null, '');
  await step('main', () => { G.toast('Medal earned: Full hangar', 'good'); $('toast').style.cssText = 'animation:none;opacity:1'; const r = $('radio'); r.hidden = false; r.firstChild.textContent = 'Sundial'; r.lastChild.textContent = 'That one\'s going on your record, Ember One.'; }, '#start'); await page.evaluate(() => { $('toast').style.cssText = ''; $('radio').hidden = true; });
  await step('acts', () => $('campaign').click(), '#mission-acts', 'wsp');
  await step('acts2', () => { const s = G.menus.acts.slices; s[1].click(); $('mission-acts').classList.add('still'); }, '#mission-acts', 'wp'); await step('acts5', () => { G.menus.acts.slices[4].click(); }, '#mission-acts', 'wsp'); await step('acts8', () => { G.menus.acts.slices[7].click(); }, '#mission-acts', 'w');
  await step('list', () => G.missions.showAct(1), '#mission-list', 'wp'); await step('list2', () => G.missions.showAct(2), '#mission-list', 'wp'); await step('extras', () => G.missions.showAct('extras'), '#mission-list', 'w'); await step('list3', () => G.missions.showAct(3), '#mission-list', 'wsp'); await step('last', () => { const r = [...document.querySelectorAll('#mission-rows .m-row')].at(-1); r.scrollIntoView(); G.menus.tell(r); }, '#mission-list', 'wsp');
  await step('report', () => { G.missions.showEnd(G.missions.acts.findLast(a => a.won)?.act ?? 1); }, null, ''); await sleep(only && !only.includes('report') ? 0 : 1500); await step('report', null, '#mission-end', 'wsp');
  await step('rivals', () => G.missions.showRivals(), '#mission-list', 'wsp');
  await step('free', () => { $('mission-close').click(); $('ac-back').click(); }, null, ''); await step('free', () => $('fly').click(), '#free', 'wspb');
  await step('pick', () => { $('fr-back').click(); behind('linear-gradient(#8d9391,#c2c5bf 55%,#9b9d98)'); for (const w of G.hangar.weapons) G.progress.give('weapon', w.id); const o = G.progress.record.owned.jets; for (const a of ['dl9', 'st44', 'cj3', 'tb12', 'aj8', 'vg31', 'fs17', 'bw52']) if (!o.includes(a)) o.push(a); G.progress.select('jet', 'fs17'); G.missions.showAct(1); document.querySelector('[data-mission="cold-morning"]').click(); }, null, '');
  await step('pick', () => $('br-next').click(), null, ''); await sleep(500); await step('pick', null, '#pick');
  await step('brief', () => { $('pk-back').click(); }, null, ''); await sleep(500); await step('brief', null, '#mission-brief', 'w');
  await step('plain', () => { document.body.classList.remove('holo'); }, '#mission-brief', 'wsp');
  await step('jets', () => { G.missions.leave(); G.ui.start.hidden = false; G.progress.record.fresh = {}; $('hangar-open').click(); }, '#hangar', 'wp');
  await step('paint', () => document.querySelector('[data-hg-tab="paint"]')?.click(), '#hangar', 'w');
  // (the Jets tab for one of his own, one for sale, one still to be won: the longest words each has)
  const jet = id => `(() => { document.querySelector('[data-hg-tab="jets"]')?.click(); document.querySelector('[data-jet="${id}"]')?.click(); })()`;
  await step('own', jet('st44'), '#hangar', 'wsp'); await step('sale', `(() => { const o = G.progress.record.owned; o.jets = o.jets.filter(x => x !== 'bw52'); document.querySelector('[data-hg-tab="paint"]').click(); ${jet('bw52')}; })()`, '#hangar', 'wsp'); await step('win', jet('qm88'), '#hangar', 'wsp');
  await step('upgrades', () => document.querySelector('[data-hg-tab="upgrades"]')?.click(), '#hangar', 'w');
  await step('record', () => document.querySelector('[data-hg-tab="record"]')?.click(), '#hangar', 'w');
  await step('loadout', () => document.querySelector('[data-hg-tab="loadout"]')?.click(), '#hangar', 'w');
  await step('pilot', () => { $('hg-back').click(); behind('none'); G.ui.start.hidden = false; const r = G.progress.record, t = Date.now() / 1000; Object.assign(r.stats, { missileKills: 212, gunKills: 61, time: 25400, sorties: 74 }); r.jets.fs17 = { sorties: 31, kills: 140, time: 12400 };
    r.log = [['last-light', true, 'S', 9], ['wasp-season', false, null, 4], [null, null, null, 12], ['daily', true, 'A', 7], ['midnight-hold', true, 'B', 11]].map(([id, won, rank, kills], i) => ({ at: t - i * 70000, jet: i % 2 ? 'fs17' : 'sf26', mode: id ? 'mission' : 'free', id, won, rank, kills, time: 200 + i * 31, pay: 100 })); $('pilot-open').click(); }, null, ''); await sleep(900); await step('pilot', null, '#pilot');
  await step('help', () => { $('pl-back').click(); behind('center/cover url(art/pic-sky-dusk.webp)'); $('help-open').click(); document.querySelector('[data-help="pad"]').click(); }, '#help');
  await step('touch', () => document.querySelector('[data-help="touch"]').click(), '#help'); await step('keys', () => document.querySelector('[data-help="keys"]').click(), '#help', 'wsb');
  await step('settings', () => { $('help-back').click(); $('settings-open').click(); $('row-rumble').hidden = false; document.body.classList.add('pad'); }, '#menu');
  await step('sound', () => document.querySelector('[data-set-tab="sound"]').click(), '#menu', 'w'); await step('picture', () => document.querySelector('[data-set-tab="picture"]').click(), '#menu', process.env.RAN ? 'wsp' : 'ws');
  await step('pause', () => { document.body.classList.remove('pad'); $('row-rumble').hidden = true; $('resume').click(); G.missions.start('wasp-season'); }, null, ''); await sleep(1500);
  await step('pause', () => { $('takeoff').hidden = true; G.setPaused(true); }, '#menu');
  // a win that brings everything
  await step('won', () => { G.setPaused(false); behind('none'); const T = G.menus.pages.path?.track, f = G.flight.pos; if (T) { T.clear(); for (let i = 0; i < 12000; i++) { const a = i / 1500, r = 5200 + 2600 * Math.sin(a * 1.7); T.step(1 / 50, f.x + r * Math.cos(a) + i * 0.6, 900 + 700 * Math.sin(a), f.z - 4000 + r * Math.sin(a * 1.31), 240 + 60 * Math.sin(a)); if (i % 1700 === 900) T.mark(i > 9000 ? 'ship' : i > 5000 ? 'site' : 'jet', T.x[T.n - 1] + 500, T.z[T.n - 1] + 300); } T.mark('lost', f.x + 3000, f.z); } G.progress.earn(1240, 'test'); G.progress.record.owned.jets.push('hd90'); G.missions.run._end(true, 'won'); }, null, '');
  await page.waitForFunction('!document.getElementById("mission-debrief").hidden || (document.getElementById("land-no") && document.getElementById("land-no").offsetParent)', { timeout: 20000 }).catch(() => {}); said('the debrief');
  await page.evaluate(() => { if ($('mission-debrief').hidden) G.end(); });
  await sleep(1010); if (!only || only.includes('won')) { const f = path.join(out, 'strike-w.jpg'); await page.screenshot({ path: f, type: 'jpeg', quality: 88 }); shots.push(['strike', 'w', f]); }
  await sleep(2600); await page.evaluate(() => { const r = $('radio'); r.hidden = false; r.firstChild.textContent = 'Sundial'; r.lastChild.textContent = 'All of them down, and not a mark on you. Come home, Ember One, the lamps are lit.'; }); await step('won', null, '#mission-debrief'); await page.evaluate(() => { $('radio').hidden = true; });
  await step('score', () => document.querySelector('[data-db="score"]').click(), '#mission-debrief');
  await step('best', () => { put('db-letter', 'S'); $('mission-debrief').dataset.rank = 'S'; $('db-won').hidden = true; }, '#mission-debrief', 'w');
  // and the worst lost one there can be (tools/missionsheettest.chrome.mjs has the same words)
  await step('lost', () => {
    put('db-sub', 'Mission 5 · Midnight Hold · TL-2 Test Light'); put('db-title', 'Mission failed'); $('db-title').classList.add('lost'); $('db-rank').classList.add('lost'); $('mission-debrief').dataset.won = '0'; $('mission-debrief').dataset.rank = '';
    put('db-letter', 'Lost'); put('db-rank-label', 'Shot down too often'); put('db-total', '6,790 points'); put('db-best', 'Your best: B, 9,010 points.'); $('db-won').hidden = false;
    put('db-note', 'Come in low and keep turning: flak is set for where you will be. Fuel tanks first, for what stands beside them. The checkpoint: part 3 of 4. Flown from there, the best rank is an A.');
    put('db-replay', 'Watch the replay'); put('db-easier', 'Fly it on Normal'); put('db-again', 'From the start'); put('db-from', 'From the checkpoint'); $('db-again').classList.remove('main'); $('db-from').classList.add('main'); $('db-hangar').hidden = $('db-next').hidden = true; if ($('db-rail')) $('db-rail').hidden = true; G.menus.pages.fit();
  }, '#mission-debrief');
  await step('prove', () => { $('db-menu').click(); G.missions.openProving?.(); }, '#mission-prove', 'wp');
  await step('end', () => { $('mission-prove').hidden = true; $('mission-end').hidden = false; put('end-letter', 'A'); put('end-total', '61,240 points'); put('end-best', 'Ranks: 10 A. Quickest times add up to 34:10.'); put('end-sub', 'Ember One \u00b7 act one \u00b7 ten missions'); $('mission-end').querySelector('h2').textContent = 'Act one complete'; { const b = $('end-act'); b.hidden = false; b.textContent = 'Next mission'; b.dataset.say = 'Long Swell'; b.classList.add('main'); $('end-menu').classList.remove('main'); $('end-hard').hidden = false; } $('end-words').innerHTML = '<p>That is the last of them, Ember One. The islands are quiet tonight.</p>'; $('end-table').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="no">${i + 1}</span><span>Midnight Hold</span><b>A</b><span>3:10</span><span>6,100</span>`).join(''); }, '#mission-end', 'wp');
  await step('after', () => { $('mission').hidden = true; behind('none'); const T = G.menus.pages.path?.track; if (T && T.n < 9) for (let i = 0; i < 9000; i++) { const a = i / 1500; T.step(1 / 50, 9000 + 5200 * Math.cos(a) + i * 0.6, 900, 21000 + 5200 * Math.sin(a * 1.31), 240); } G.store.set('freeBest', JSON.stringify({ kills: 9, run: 4, waves: 5, time: 610 }));
    const o = G.progress.record.owned; o.jets = o.jets.filter(x => x !== 'dl9' && x !== 'bw52'); G.progress.record.credits = 4380; G.menus.after.open({ mode: 'free', kills: 12, time: 431, credits: 1840, shotDown: 0, medals: [], jet: 'fs17', trial: false, first: false }); $('af-replay').hidden = false; }, null, ''); await sleep(900); await step('after', null, '#after');
  await step('aftertry', () => { $('af-menu').click(); G.menus.after.open({ mode: 'free', kills: 0, time: 95, credits: 0, shotDown: 0, medals: [], jet: 'dl9', trial: true, first: false }); }, null, ''); await sleep(700); await step('aftertry', null, '#after', 'w');
  // what was won: an aircraft in the hall (which is not drawn here), a rise, one medal, four
  const medals = "[['ten-kills','Ten down'],['first-trap','x'],['campaign','x'],['rival-all','x'],['graduate','x']].map(([id, name], i) => ({ id, name, pay: i * 200 }))";
  await step('wonjet', `(() => { $('after').hidden = true; G.ui.start.hidden = true; behind('linear-gradient(#5d6361,#8d9189 55%,#6b6d68)'); G.menus.honours.open({ hero: 'jet', jets: ['sv21'], grade: { grade: 4, name: 'Section lead', pay: 450 }, medals: ${medals}.slice(0, 2) }); })()`, null, ''); await sleep(900); await step('wonjet', null, '#honours');
  await step('grade', `(() => { G.menus.honours.shut(); G.ui.start.hidden = true; G.menus.honours.open({ hero: 'grade', jets: [], grade: { grade: 4, name: 'Section lead', pay: 450 }, medals: ${medals} }); })()`, null, ''); await sleep(500); await step('grade', null, '#honours');
  await step('medal', `(() => { G.menus.honours.shut(); G.ui.start.hidden = true; G.menus.honours.open({ hero: 'medal', jets: [], grade: null, medals: ${medals}.slice(0, 1) }); })()`, null, ''); await sleep(500); await step('medal', null, '#honours', 'wp');
  await step('medals', `(() => { G.menus.honours.shut(); G.ui.start.hidden = true; G.menus.honours.open({ hero: 'medal', jets: [], grade: null, medals: ${medals} }); })()`, null, ''); await sleep(500); await step('medals', null, '#honours');
  // the card before a duel (it goes by itself: put back once it has, with what it was given)
  await step('versus', () => { G.menus.honours.shut(); G.ui.start.hidden = true; G.menus.pages.launch({ name: 'Lamplighter', pic: 'art/pic2-rival-lamplighter.webp' }, () => {}); }, null, ''); if (!only || only.includes('versus')) await sleep(3600);
  await step('versus', () => { $('go-card').hidden = false; $('go-card').className = 'in duel'; }, '#go-card', 'wspb'); await page.evaluate(() => { $('go-card').hidden = true; });
  for (const e of errs) { bad++; console.log('  !! error:', e); } said('all photographed');
} catch (e) { bad++; console.log('FAIL', String(e?.stack ?? e).slice(0, 600)); }
await browser.close(); server.close();
// two sheets: the wide ones two abreast; the smallest phone and the upright one
const join = `import sys,json
from PIL import Image,ImageDraw
L=json.loads(sys.argv[1]);out=sys.argv[2];cols=int(sys.argv[3]);W=int(sys.argv[4])
ims=[]
for n,k,f in L:
    i=Image.open(f).convert('RGB'); i=i.resize((W,round(i.height*W/i.width)),Image.LANCZOS) if W else i; ImageDraw.Draw(i).text((4,i.height-12),n+' '+k,fill=(120,255,160)); ims.append(i)
rows=[ims[a:a+cols] for a in range(0,len(ims),cols)]
if ims:
    S=Image.new('RGB',(cols*(W+6),sum(max(i.height for i in r)+6 for r in rows)),(60,60,60)); y=0
    for r in rows:
        for c,i in enumerate(r): S.paste(i,(c*(W+6),y))
        y+=max(i.height for i in r)+6
    S.save(out,quality=88)`;
const sheet = (name, keys, cols, W) => { const l = shots.filter(s => keys.includes(s[1])); if (l.length) execFileSync('python3', ['-c', join, JSON.stringify(l), path.join(root, 'shots', name), String(cols), String(W)]); };
sheet('ml-wide.jpg', 'w', 3, 660); sheet('ml-small.jpg', 'sb', 3, 600); sheet('ml-up.jpg', 'p', +(process.env.UPCOLS ?? 8), +(process.env.UPW ?? 240));
console.log(bad ? `${bad} pages with something wrong` : 'every page fits'); process.exit(bad ? 1 : 0);
