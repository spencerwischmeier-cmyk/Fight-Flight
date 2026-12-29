// The second act on the real page, in one load: its rows in the list and a briefing, then the moments of Long Swell and Small Light that only a
// picture can show (a flight leaving a tender, the Morrow hit, the raft and its dye, Drover coming down, sitting, and off again), and the
// debrief. The page's frames are in the test's hands (as tools/missionfrosttest.chrome.mjs does it): the game is stepped as fast as the machine
// can, and only what is looked at is drawn. Pictures: shots/a2-*.jpg, and all of them on one sheet, shots/a2.jpg.
// usage: timeout 440 node tools/missionact2test.chrome.mjs [width 640] [height 300] [few | moments | shots]      (moments: round 21's: the courier's turn back, the raid, the last battle, Drover on fire; shots: round 22's, the list in tools/missionshots.mjs, FROM=44 to begin at a picture)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { MISSIONS } from '../src/mission-data.js';
import { ACT_TWO } from '../src/mission-act2.js';
const { SHOTS, LOOKS } = await import(process.env.LIST ?? './missionshots.mjs'), PICK = process.env.PICK?.split(',');          // (LIST: another list of pictures, tools/northshots.mjs; PICK: only of these missions)
fs.mkdirSync('shots', { recursive: true });
const t00 = Date.now(), W = +(process.argv[2] ?? 640), H = +(process.argv[3] ?? 300), root = path.resolve(import.meta.dirname, '..'), threeDir = path.join(root, 'node_modules/three/build'), files = [];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'], protocolTimeout: 230000 });
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', '3x', '-geometry', `${W}x+2+2`, 'shots/a2.jpg']);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
let errors = 0, failed = 0; const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); }, said = n => console.log(`     ${n} (${Math.round((Date.now() - t00) / 1000)} s)`);
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await page.setRequestInterception(true);
  page.on('request', req => { const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/); if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); req.continue(); });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 900)); } });
  await page.evaluateOnNewDocument(ids => localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 200 + i, fast: 190 + i }])))), [...MISSIONS.map(m => m.id), ...ACT_TWO.map(m => m.id), 'rival-oldseven', 'rival-magpie']);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? "smooth"}&nowarm=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 }); said('the page is ready');
  await page.evaluate(async () => {
    const G = window.__game, R = G.renderer, f = G.flight, c = G.combat, M = G.camera, V = M.position.constructor, off = () => {};
    const parts = [[R, 'render', R.render], ...[[G.world, 'render'], [G.post, 'render'], [G.jet, 'render'], [G.hud, 'draw']].map(([o, k]) => [o, k, o[k]])];
    // (with the lights off nothing goes to the screen; but what is drawn into a picture of its own still is: a new sky's surroundings, which every aircraft
    // mirrors, are made with this very call, and left out they were black: round 20's sheet had four black aircraft)
    const dark = function (...a) { if (R.getRenderTarget()) return parts[0][2].apply(R, a); };
    const lights = on => { for (const [o, k, was] of parts) o[k] = on ? was : o === R ? dark : off; if (on) G.world.reset = true; };
    let q = [], now = performance.now(), n = 0; window.requestAnimationFrame = fn => { q.push(fn); return ++n; }; while (!q.length) await new Promise(r => setTimeout(r, 20));
    const one = (hz = 60) => { now += 1000 / hz; const l = q; q = []; for (const fn of l) fn(now); };
    const [{ act2Pilots }, { PLAYER_TARGET }] = await Promise.all([import('./tools/missionpilots.mjs'), import('./src/combat.js')]), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v = f.pos.clone(), inp = { ...G.landing.input };
    const toward = p => { v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; };
    const P = act2Pilots({ game: G, combat: c, flight: f, inp, toward, skill: () => ({ stick: 0.9 }), fire: () => c.fireMissile(), flares: () => { if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; } } });
    let fly = null; const poll = G.controls.poll.bind(G.controls); G.controls.poll = dt => { poll(dt); inp.x = inp.y = inp.yaw = inp.boost = inp.brake = 0; inp.gun = false; if (fly && G.missions.run && !G.missions.run.over && !c.player.dead && !G.takeoff.on) fly(); return inp; };
    // a camera of its own: at `from`, looking at `at` (world metres, or a function that gives them); null: the game's own
    let cam = null; const up = G.rig.update; G.rig.update = function (...a) { const r = up.apply(this, a); if (cam) { const [p, at, fov] = cam(); M.position.set(...p); M.up.set(0, 1, 0); if (M.fov !== fov) { M.fov = fov; M.updateProjectionMatrix(); } M.lookAt(new V(...at)); M.updateMatrixWorld(); } return r; };
    window.__t = {
      pilot(how) { fly = how === false ? null : P.of(G.missions.run.mission, how); P.reset(); },
      cam(js) { cam = js ? new Function('G', `const J = G.missions.job, C = G.combat; return (${js})`).bind(null, G) : null; document.body.classList.toggle('bare', !!js); },
      async until(js, secs) { const test = new Function('G', `const J = G.missions.job, C = G.combat; return (${js})`), last = Math.round(secs * 40); lights(false); for (let i = 0; i < last; i++) { if (test(G)) return i / 40 || 0.01; one(40); if (i % 40 === 39) await new Promise(r => setTimeout(r, 0)); } return test(G) ? secs : 0; },
      async draw(k) { lights(true); for (let i = 0; i < k; i++) { one(); await new Promise(r => setTimeout(r, 0)); } lights(false); },
    };
    document.head.insertAdjacentHTML('beforeend', '<style>.bare #hud, .bare #ui, .bare #touch, .bare button, .bare #objective, .bare #toast, .bare canvas ~ * { visibility: hidden !important }</style>');
  });
  const until = (js, secs) => page.evaluate((js, s) => window.__t.until(js, s), js, secs), pass = secs => until('false', secs), cam = js => page.evaluate(j => window.__t.cam(j), js);
  const pic = async (name, k = 3) => { await page.evaluate(k => window.__t.draw(k), k); const p = `shots/a2-${name}.jpg`; await page.screenshot({ path: p, type: 'jpeg', quality: 88 }); files.push(p); said(name); };
  const begin = (id, phase, job, tally = {}) => page.evaluate((id, phase, job, tally) => { const G = window.__game; window.__t.pilot(false); if (G.started) G.end(); for (const s of document.querySelectorAll('#mission .sheet')) s.hidden = true; document.getElementById('mission').hidden = true; G.scenery.setSky(id === 'long-swell' ? 'dawn' : id === 'following-sea' ? 'storm' : id === 'lights-out' || id === 'midnight-hold' ? 'night' : id === 'evensong' ? (phase > 0 ? 'dawn' : 'night') : phase > 1 ? 'dusk' : 'mist');
    G.begin({ mode: 'mission', mission: id, from: phase == null ? undefined : { id, phase, at: 0, tally: { sites: 0, placed: {}, time: 200, ...tally }, keep: { sites: [], awake: [], chased: 0, job } } }); }, id, phase, job, tally);
  const start = (id, phase, job = null, tally = {}, sites = []) => page.evaluate((id, phase, job, tally, sites, sky) => { const G = window.__game; window.__t.pilot(false); window.__t.cam(null); if (G.started) G.end(); for (const s of document.querySelectorAll('#mission .sheet')) s.hidden = true; document.getElementById('mission').hidden = true; G.scenery.light?.(window.__acts?.find(m => m.id === id)); G.scenery.setSky(sky);
    G.begin({ mode: 'mission', mission: id, from: phase == null ? undefined : { id, phase, at: 0, tally: { sites: 0, placed: {}, time: 200, ...tally }, keep: { sites, awake: [], chased: 0, job } } }); }, id, phase, job, tally, sites, LOOKS[id]);
  const safe = () => page.evaluate(() => { window.__game.combat.player.invuln = 999; });

  await page.evaluate(async () => { window.__acts = (await import('./src/mission-act2.js')).ACT_TWO; });          // (their own hours: `light`)
  await page.evaluate(() => import('./src/behind.js').then(m => m.wantBehind('act2')));          // (what a briefing asks for: here there is none)
  const ALL = !process.argv.includes('few');          // (`few`: only the pictures that say most, in half the time)
  if (process.argv.includes('shots')) {
    let picked = true; const all = SHOTS.map(x => ({ ...x })).filter(x => { if (x.begin) picked = !PICK || PICK.includes(x.begin[0]); return picked; }), from = process.env.FROM ? all.findLastIndex((x, i) => x.begin && i <= all.findIndex(y => y.pic?.startsWith(process.env.FROM))) : 0;
    let lost = false;          // (a mission whose moment does not come is left for the next one: seven minutes are all there are)
    for (const x of all.slice(from)) {
      if (x.begin) { lost = false; await start(...x.begin); await pass(0.1); await safe(); continue; } if (lost && !x.size) continue;
      try {
        if (x.until) { const ok = await until(x.until[0], x.until[1]) > 0; check(x.until[2], ok); await safe(); if (!ok) lost = true; }
        else if (x.js) await page.evaluate(new Function(`const G = window.__game, J = G.missions.job, C = G.combat; ${x.js}`)); else if (x.pass) await pass(x.pass); else if ('pilot' in x) await page.evaluate(on => window.__t.pilot(on ? null : false), x.pilot);
        else if ('cam' in x) await cam(x.cam); else if (x.pic) await pic(x.pic, x.k ?? 3); else if (x.size) await page.setViewport({ width: x.size[0], height: x.size[1], deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      } catch (e) { check('a step', false, `${JSON.stringify(x).slice(0, 120)}: ${String(e).slice(0, 200)}`); lost = true; }
    }
    throw new Error('done');
  }
  if (process.argv.includes('moments')) {
    const js = f => page.evaluate(new Function(`const G = window.__game, J = G.missions.job, C = G.combat; ${f}`)), pilot = () => page.evaluate(() => window.__t.pilot(null)), round = (o, a, u, s, fov = 36) => `(() => { const p = ${o}.pos, f = ${o}.fwd, h = Math.hypot(f.x, f.z) || 1, x = f.x / h, z = f.z / h; return [[p.x + x * ${a} - z * ${s}, Math.max(p.y + ${u}, 4), p.z + z * ${a} + x * ${s}], [p.x, p.y, p.z], ${fov}]; })()`;
    // the courier turns back: its light coming at him, low over the water; then from beside it
    await begin('following-sea', 3, { leg: 7, kept: 100, all: 100, noticed: 0 }); await until('J?.courier', 8); await safe(); await pilot(); check('it turns back', await until('J.back === 2 && J.facing', 40) > 0); await pic('20-turned', 3); await cam(round('J.courier', 40, 5, 26)); await pic('21-courier'); await cam(null);
    await begin('lights-out', null); await until('!G.takeoff.on && G.missions.run?.phase === 0 && J?.moored', 30); await safe(); await pilot(); await until('C.player.pos.distanceTo(J.mole) < 2600', 90); await pic('22-raid', 4); await cam('[[J.goal.x + 300, 120, J.goal.z + 900], [J.goal.x - 1500, 70, J.goal.z + 100], 56]'); await pic('23-harbour', 4); await cam(null);
    // the last battle: some of them turning for home at first light; the old ones beside him; and the Commodore
    await begin('evensong', 1, { spared: 0 }); await until('G.missions.run?.phase === 1', 8); await safe(); await pilot(); check('some turn for home', await until('J.leaving.size > 1', 60) > 0); await pic('24-dawn'); await js('window.__l = [...J.leaving].find(e => e.alive)'); await cam(round('window.__l', -46, 8, 22)); await pic('25-leaving'); await cam(null);
    await begin('evensong', 2, { spared: 5 }); await until('J?.old.length || J?.wait > 9', 14); await safe(); await js('for (const [i, f] of [...J.old, ...J.wings].entries()) { const P = C.player; f.pos.copy(P.pos).addScaledVector(P.fwd, 60 - i * 24); f.pos.x += -P.fwd.z * (i % 2 ? -46 : 46); f.pos.z += P.fwd.x * (i % 2 ? -46 : 46); f.fwd.copy(P.fwd); f.vel.copy(P.vel); }'); await pass(0.2); await pic('26-old', 2);
    await begin('evensong', 3, { spared: 5 }); await until('J?.boss', 14); await safe(); await pilot(); await pass(3); await cam(round('J.boss', 34, 6, 24)); await pic('27-commodore'); await cam(null); await until('C.player.pos.distanceTo(J.boss.pos) < 1500', 30); await pic('28-hud');
    // the hold: a light from the sea, on fire; and the runway
    await begin('midnight-hold', 0, { t: 70, state: 'in', s: -7000, hp: 1, two: true }); await until('J?.f', 8); await safe(); await pass(3); await cam(round('J.f', 95, 6, 60, 40)); await pic('29-drover'); await cam(round('J.f', 1500, -40, 420, 40)); await pic('30-light'); await js('J.s = -250; J.v = 80'); await until('J.state === "down"', 20); await pass(1.4); await cam(round('J.f', 60, 4, 40, 44)); await pic('31-belly', 4); await cam(null);
    await begin('long-swell', null); await until('!G.takeoff.on && G.missions.run?.phase === 0', 30); await safe(); await js('J.hits = 3; J._screen()'); await pass(9); await cam('[[J.deck.pos.x + 330, 60, J.deck.pos.z + 330], [J.deck.pos.x - 40, 40, J.deck.pos.z], 48]'); await pic('32-smoke');
    await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); await page.evaluate(() => { window.__t.cam(null); const G = window.__game; G.end(); G.missions.open(); }); await pass(0.4); await page.evaluate(() => document.getElementById('list-end')?.click()); await pass(0.4); await pic('33-report', 1);
    throw new Error('done');
  }
  // ---- the raft and Drover
  await begin('small-light', 1, { spot: 3, tookFind: 50, hp: 1 }); await until('G.missions.run?.phase === 1 && J?.drover', 8); await page.evaluate(() => window.__t.pilot(null)); await safe();
  await cam('[[J.raft.x - 26, 9, J.raft.z + 34], [J.raft.x, 0, J.raft.z], 34]'); await pic('1-raft', 4);
  if (ALL) { await cam('[[J.raft.x - 200, 90, J.raft.z + 260], [J.raft.x + 30, 0, J.raft.z], 40]'); await pic('2-dye'); }
  check('Drover comes down', await until('J.wet', 90) > 0, await page.evaluate(() => window.__game.missions.job?.stage)); await safe(); await pass(1.2);
  if (ALL) { await cam('[[J.drover.pos.x + 62, 7, J.drover.pos.z + 40], [J.drover.pos.x, 4, J.drover.pos.z], 38]'); await pic('3-touch'); }
  check('he sits beside the raft', await until('J.stage === "sat"', 60) > 0); await pass(2);
  await cam('[[J.raft.x + 46, 5, J.raft.z + 44], [J.drover.pos.x * 0.6 + J.raft.x * 0.4, 3, J.drover.pos.z * 0.6 + J.raft.z * 0.4], 40]'); await pic('4-alongside', 4);
  await cam(null); await pic('5-hud');
  if (ALL) { await until('J.stage === "up"', 90); await pass(1.5); await cam('[[J.drover.pos.x + 75, 12, J.drover.pos.z - 30], [J.drover.pos.x, J.drover.pos.y, J.drover.pos.z], 38]'); await pic('6-up'); await cam(null); }
  // ---- the search, from the seat of it
  if (ALL) { await begin('small-light', null); check('the search begins', await until('!G.takeoff.on && G.missions.run?.phase === 0', 30) > 0); await page.evaluate(() => window.__t.pilot(null)); await pass(14); await pic('7-search'); }
  // ---- Long Swell
  await begin('long-swell', null); check('Long Swell begins', await until('!G.takeoff.on && G.missions.run?.phase === 0', 30) > 0); await safe(); await page.evaluate(() => window.__t.pilot(false));
  check('a flight goes up from a tender', await until('J.sent >= 2', 60) > 0); await pass(0.5); await cam('[[J.tenders[1].pos.x + 330, 45, J.tenders[1].pos.z + 260], [J.tenders[1].pos.x + 60, 40, J.tenders[1].pos.z], 45]'); await pic('8-tender');
  check('the Morrow is hit', await until('J.hits >= 1', 200) > 0, await page.evaluate(() => window.__game.missions.job?.hits)); await safe(); await pass(0.25); await cam('[[J.deck.pos.x + 260, 60, J.deck.pos.z + 330], [J.deck.pos.x, 25, J.deck.pos.z], 48]'); await pic('9-hit');
  await cam(null); await pic('10-hud');
  // ---- Following Sea: two kilometres behind it in the storm; and what lies under the cliff
  const keepF = { kept: 100, all: 100, noticed: 0 };
  if (ALL) { await begin('following-sea', 1, { leg: 4, ...keepF }); await until('G.missions.run?.phase === 1 && J?.courier', 8); await page.evaluate(() => window.__t.pilot(null)); await pass(6); await pic('11-behind'); await cam('[[J.courier.pos.x + 26, J.courier.pos.y + 7, J.courier.pos.z + 34], [J.courier.pos.x, J.courier.pos.y, J.courier.pos.z], 34]'); await pic('12-courier'); await cam(null); }
  if (ALL) { await begin('following-sea', 3, { leg: 8, ...keepF }); await until('J?.moored', 8); await pass(1); await cam('[[J._place(8).x + 1500, 420, J._place(8).z + 900], [J._place(8).x - 700, 0, J._place(8).z - 100], 50]'); await pic('13-anchorage'); await cam(null); }
  // ---- Lights Out: the harbour and its lamps from the sea, from over the cliff, and the screen as he goes in
  await begin('lights-out', null); check('Lights Out begins', await until('!G.takeoff.on && G.missions.run?.phase === 0 && J?.moored', 30) > 0); await safe(); await page.evaluate(() => window.__t.pilot(null)); await until('C.player.pos.distanceTo(J.mole) < 3400', 60);
  await cam('[[J.goal.x + 1500, 260, J.goal.z + 1500], [J.goal.x - 1500, 60, J.goal.z + 200], 52]'); await pic('14-harbour', 4); await cam(null); await pic('15-raid');
  // ---- the list, a briefing, and the debrief of one won
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await begin('long-swell', 1, { hits: 1, spared: 2 }); await until('G.missions.run?.phase === 1', 8);
  await page.evaluate(() => { const G = window.__game, r = G.missions.run; r.phase = 2; r.st = null; r._end(true, 'won'); }); await until('G.landing.offered || !document.getElementById("mission-debrief").hidden', 20); await page.evaluate(() => document.getElementById('land-no')?.click()); check('the debrief', await until('!document.getElementById("mission-debrief").hidden', 40) > 0); await pic('16-debrief', 1);
  await page.evaluate(() => { document.getElementById('db-menu').click(); }); await pass(0.5); await page.evaluate(() => window.__game.missions.open()); await pass(0.3);
  await page.evaluate(() => document.querySelector('.m-row[data-mission="lights-out"]')?.scrollIntoView({ block: 'center' })); await pic('17-list', 1);
  await page.evaluate(() => document.getElementById('list-end')?.click()); await pass(0.4); await pic('18-end', 1);
  await page.evaluate(() => window.__game.missions.brief('long-swell')); await pass(0.5); await pic('19-brief', 2);
} catch (e) { if (e.message !== 'done') { failed++; console.log('FAIL', String(e).slice(0, 600)); } }
sheet(); check('no page errors', errors === 0, String(errors)); console.log(`     ${Math.round((Date.now() - t00) / 1000)} s`);
await browser.close(); server.close(); process.exit(failed || errors ? 1 : 0);
