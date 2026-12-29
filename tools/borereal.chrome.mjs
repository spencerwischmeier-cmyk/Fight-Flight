// Missions 44, 48 and 49 on the real page: the steps of tools/boreshots.mjs, each picture shots/b-*.jpg and all of them on one sheet, shots/b.jpg (OUT). After tools/veilreal.chrome.mjs.
// usage: ONLY=48,w49 node tools/borereal.chrome.mjs [width 844] [height 390]          SHOTS=./othershots.mjs: somebody else's steps (his missions need a pilot in PILOTS=climb,bore,steps,bells)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { MISSIONS } from '../src/mission-data.js';
const { chosen, SKIES } = await import(process.env.SHOTS ?? './boreshots.mjs');
fs.mkdirSync('shots', { recursive: true });
const t00 = Date.now(), W = +(process.argv[2] ?? 844), H = +(process.argv[3] ?? 390), root = path.resolve(import.meta.dirname, '..'), threeDir = path.join(root, 'node_modules/three/build'), files = [];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio'], protocolTimeout: 230000 });
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', (process.env.COLS ?? 3) + 'x', '-geometry', `${W}x+2+2`, process.env.OUT ?? 'shots/b.jpg']);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
let errors = 0, failed = 0; const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); }, said = n => console.log(`     ${n} (${Math.round((Date.now() - t00) / 1000)} s)`);
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true }); await page.setRequestInterception(true);
  page.on('request', req => { const m = req.url().match(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/(.+)$/); if (m) return req.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(threeDir, m[1])) }); req.continue(); });
  page.on('pageerror', err => { errors++; console.log('[pageerror]', String(err).slice(0, 600)); });
  page.on('console', msg => { const t = msg.text(); if (t.startsWith('AT ')) console.log('     ' + t); if (msg.type() === 'error' && !/404|GPU stall/.test(t)) { errors++; console.log('[console error]', t.slice(0, 900)); } });
  await page.evaluateOnNewDocument(ids => localStorage.setItem('sft-missions', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { cleared: true, rank: 'SAB'[i % 3], score: 9000 + i, time: 200 + i, fast: 190 + i }])))), [...MISSIONS.map(m => m.id), 'long-swell', 'small-light', 'following-sea', 'lights-out', 'evensong']);
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=smooth&nowarm=1&rough=5&area=peaks`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing && window.__game.areas?.at === "peaks"', { timeout: 150000 }); said('the page is ready');
  await page.evaluate(async who => {
    const G = window.__game, R = G.renderer, f = G.flight, c = G.combat, M = G.camera, V = M.position.constructor, off = () => {};
    const parts = [[R, 'render', R.render], ...[[G.world, 'render'], [G.post, 'render'], [G.jet, 'render'], [G.hud, 'draw']].map(([o, k]) => [o, k, o[k]])];
    // (with the lights off nothing goes to the screen; but what is drawn into a picture of its own still is: a new sky's surroundings, which every aircraft
    // mirrors, are made with this very call, and left out they were black: round 20's sheet had four black aircraft)
    const dark = function (...a) { if (R.getRenderTarget()) return parts[0][2].apply(R, a); };
    const lights = on => { for (const [o, k, was] of parts) o[k] = on ? was : o === R ? dark : off; if (on) G.world.reset = true; };
    let q = [], now = performance.now(), n = 0; window.requestAnimationFrame = fn => { q.push(fn); return ++n; }; while (!q.length) await new Promise(r => setTimeout(r, 20));
    const one = (hz = 60) => { now += 1000 / hz; const l = q; q = []; for (const fn of l) fn(now); };
    const [{ sandPilots }, { PLAYER_TARGET }, { wrap }, ...own] = await Promise.all([import('./tools/sandspilots.mjs'), import('./src/combat.js'), import('./src/mission-logic.js'), ...who.map(w => import(`./tools/${w}pilots.mjs`))]), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v = f.pos.clone(), inp = { ...G.landing.input };
    const toward = p => { v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; };
    const ctx = { game: G, combat: c, flight: f, inp, toward, skill: () => ({ stick: 0.9 }), fire: () => c.fireMissile(), flares: () => { if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; } } }, base = sandPilots(ctx), T = base.tools, s1 = {}, by = {}, tools = { ...T, s1, ctx, it: G.scenery.area, MID: 32768, M: () => G.missions, P: f.pos, clamp, wrap, toward, fire: ctx.fire, flares: ctx.flares, skill: ctx.skill, inp, c, f, game: G };
    tools.mark = () => { const k = G.missions.marks[0]; if (k) { T.go(k, Math.max(k.y ?? 0, T.G(k.x, k.z) + 500)); inp.boost = 0; T.hills(); } else { T.go(G.missions.goal, 2600); T.hills(); } }; tools.any = tools.mark; for (const o of own) Object.assign(by, o.pilots(tools));
    const P = { reset() { base.reset(); for (const k in s1) delete s1[k]; }, of: (m, how) => () => { T.calm(); inp.highG = false; (by[m.id] ?? tools.mark)(how); if (!s1.keepFlares) ctx.flares(); } };
    let fly = null; const poll = G.controls.poll.bind(G.controls); G.controls.poll = dt => { poll(dt); inp.x = inp.y = inp.yaw = inp.boost = inp.brake = 0; inp.gun = false; if (fly && G.missions.run && !G.missions.run.over && !c.player.dead && !G.takeoff.on) fly(); return inp; };
    // a camera of its own: at `from`, looking at `at` (world metres, or a function that gives them); null: the game's own
    let cam = null; const up = G.rig.update; G.rig.update = function (...a) { const r = up.apply(this, a); if (cam) { const [p, at, fov] = cam(); M.position.set(...p); M.up.set(0, 1, 0); if (M.fov !== fov) { M.fov = fov; M.updateProjectionMatrix(); } M.lookAt(new V(...at)); M.updateMatrixWorld(); } return r; };
    window.__t = {
      pilot(how) { fly = how === false ? null : P.of(G.missions.run.mission, how); P.reset(); },
      cam(js) { cam = js ? new Function('G', `const J = G.missions.job, C = G.combat; return (${js})`).bind(null, G) : null; document.body.classList.toggle('bare', !!js); },
      async until(js, secs) { const test = new Function('G', `const J = G.missions.job, C = G.combat; return (${js})`), last = Math.round(secs * 40); lights(false); for (let i = 0; i < last; i++) { if (test(G)) return i / 40 || 0.01; one(40); G.scenery.ropeway?.step(1 / 40); if (i % 40 === 39) await new Promise(r => setTimeout(r, 0)); } return test(G) ? secs : 0; },
      async draw(k) { lights(true); for (let i = 0; i < k; i++) { one(); await new Promise(r => setTimeout(r, 0)); } lights(false); },
    };
    document.head.insertAdjacentHTML('beforeend', '<style>.bare #hud, .bare #ui, .bare #touch, .bare button, .bare #objective, .bare #toast, .bare canvas ~ * { visibility: hidden !important }</style>');
  }, (process.env.PILOTS ?? 'bore').split(','));
  const until = (js, secs) => page.evaluate((js, s) => window.__t.until(js, s), js, secs), pass = secs => until('false', secs), cam = js => page.evaluate(j => window.__t.cam(j), js), js = code => page.evaluate(c => { const G = window.__game; new Function('G', 'J', 'C', c)(G, G.missions.job, G.combat); }, code);
  const pic = async (name, k = 3) => { await page.evaluate(k => window.__t.draw(k), k); const p = `shots/b-${name}.jpg`; await page.screenshot({ path: p, type: 'jpeg', quality: 88 }); files.push(p); said(name); };
  const start = (id, phase, job = null, tally = {}, sites = []) => page.evaluate(async (id, phase, job, tally, sites, sky) => { const G = window.__game; window.__t.pilot(false); window.__t.cam(null); if (G.started) G.end(); for (const s of document.querySelectorAll('#mission .sheet')) s.hidden = true; document.getElementById('mission').hidden = true;
    await (await import('./src/behind.js')).wantBehind('act3'); await (await import('./src/behind.js')).wantBehind('act2'); if (G.areas?.go && G.areas.at !== 'peaks') { let done = false; G.areas.go('peaks').then(() => { done = true; }); for (let i = 0; i < 4000 && !done; i++) { await window.__t.draw(0); await window.__t.until('false', 0.05); } } G.scenery.setSky(sky);
    G.begin({ mode: 'mission', mission: id, from: phase == null ? undefined : { id, phase, at: 0, tally: { sites: 0, placed: {}, time: 200, ...tally }, keep: { sites, awake: [], chased: 0, job } } }); }, id, phase, job, tally, sites, SKIES[id]);
  let lost = false;
  for (const x of chosen(process.env.ONLY)) {
    if (x.begin) { lost = false; await start(...x.begin); await pass(0.1); await page.evaluate(() => { window.__game.combat.player.invuln = 999; }); continue; } if (lost && !x.size) continue;
    if (x.until) { const t = await until(...x.until); check(x.until[2], t > 0, `${x.until[1]} s`); if (!(t > 0)) lost = true; await page.evaluate(() => { window.__game.combat.player.invuln = 999; }); } else if (x.pass) await pass(x.pass); else if (x.log) { for (let i = 0; i < (x.n ?? 10); i++) { await pass(x.every ?? 1); console.log('     ', x.log, await page.evaluate(c => { const G = window.__game, J = G.missions.job; try { return String(new Function('G', 'J', 'return ' + c)(G, J)); } catch (e) { return String(e); } }, x.log)); } } else if (x.js) await js(x.js); else if ('pilot' in x) await page.evaluate(p => window.__t.pilot(p ? null : false), x.pilot); else if ('cam' in x) await cam(x.cam); else if (x.pic) await pic(x.pic, x.k ?? 3); else if (x.size) await page.setViewport({ width: x.size[0], height: x.size[1], deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  }
} catch (e) { failed++; console.log('FAIL', String(e?.stack ?? e).slice(0, 900)); }
await browser.close(); server.close(); sheet(); check('no page errors', errors === 0, String(errors)); console.log(`     ${Math.round((Date.now() - t00) / 1000)} s`); process.exit(failed ? 1 : 0);
