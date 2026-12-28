// LAND's own eye on the real page, all in one run: the first take-off film, a landing on the field, the town, low flight over Harrow, and the ship. One page, one sheet a group.
//   (W=844 H=390 DPR=2: as sharp as his phone; SHIP='astern,wake' or a list of one's own; SHARE=0.95 with PLACES='[[name, sky, x, up, z, heading, pitch, 1 (over the ground)], ...]' for places of one's own)
//   timeout 440 node tools/landreal.chrome.mjs [seconds it may take: 425] [group,group]        groups: film, places, field, duskfilm, ship (in that order)
// Pictures as they come lie in shots/landreal/; shots/landreal-<group>.jpg are laid out as each group ends. A slow machine leaves pictures out between, never the ends of a row.
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { TOWNS, spotOf } from '../src/town.js';
const LIMIT = +(process.argv[2] ?? 425) * 1000, only = process.argv[3]?.split(','), began = Date.now(), gone = () => Date.now() - began, W = +(process.env.W ?? 560), H = +(process.env.H ?? 262);
const T = TOWNS[0], uv = (u, v, y) => { const p = spotOf(T, u, v); return [p.x, y, p.z]; };
// [name, sky, eye x, metres up (over the ground when `over`), z, heading, pitch, over]
const to = (name, sky, e, l) => { const d = l.map((x, k) => x - e[k]), L = Math.hypot(...d); return [name, sky, ...e, Math.atan2(-d[0], -d[2]) * 57.2958, Math.asin(d[1] / L) * 57.2958]; };
const PLACES = JSON.parse(process.env.PLACES ?? 'null') ?? [
  to('town 1500', 'noon', uv(-250, -1000, 1500), uv(-60, 400, 0)), to('town 400', 'noon', uv(-60, -900, 400), uv(-40, 200, 0)),
  ['low wood', 'noon', 37700, 60, 30700, -20, -5, 1], ['low field', 'noon', 33800, 60, 29900, -60, -4, 1], ['low farm', 'noon', 34700, 50, 30200, -100, -6, 1], ['low crag', 'noon', 38700, 60, 29900, 60, -4, 1], ['bridge', 'noon', 34650, 75, 31080, -64, -6, 1], ['low edge', 'noon', 35700, 70, 26300, -170, -3, 1]];
const FILM = JSON.parse(process.env.FILM ?? '[0.6,2.2,4.0,5.6,7.2,8.8,10.4,12.0]'), LAND = JSON.parse(process.env.LAND ?? '[-28,0.1,0.8,3.0]');      // (LAND: under 0 the height he is at on the way in, else the seconds since the wheels came down)
const SHIP = (all => process.env.SHIP?.startsWith('[') ? JSON.parse(process.env.SHIP) : process.env.SHIP ? all.filter(q => process.env.SHIP.split(',').includes(q[0])) : all)([['astern', 'dusk', { at: [34, 27, 300], look: [0, 14, 150], fov: 45 }], ['wake', 'noon', { at: [8, 95, 560], look: [0, 18, 60], fov: 40 }], ['stern', 'noon', { at: [-150, 70, 330], look: [0, 5, 210], fov: 45 }], ['escortdusk', 'dusk', { at: [-1590, 22, -1010], look: [-1750, 18, -905], fov: 48 }], ['nightdeck', 'night', { at: [-14, 24, 30], look: [20, 22, 4], fov: 60 }],
  ['escortnight', 'night', { at: [-1600, 40, -700], look: [-1750, 18, -905], fov: 45 }], ['stormdeck', 'storm', { at: [-14, 23, 60], look: [14, 20, 20], fov: 60, wet: 1 }], ['stormbow', 'storm', { at: [-70, 34, -215], look: [4, 18, -110], fov: 48, wet: 1, hour: 9.35 }],
  ['approach', 'dusk', { trap: 'A.dist < 420' }], ['trap', 'dusk', { trap: 'A.phase === "roll" && A.caught && A.since > A.caught + 0.35' }]]);
const root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..')), dir = path.join(import.meta.dirname, '../shots', process.env.OUT ?? 'landreal');      // (ROOT: another copy of the game to look at; OUT: a folder of its own for it)
 fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'] });
let errors = 0; const log = path.join(dir, 'log.txt'), say = what => { const s = `${String(Math.round(gone() / 1000)).padStart(4)} s ${what}`; console.log(s); fs.appendFileSync(log, s + '\n'); };
const lay = (group, names) => { const list = names.filter(n => fs.existsSync(n)); if (list.length) spawnSync('montage', ['-label', '%t', ...list, '-tile', group.includes('film') || group === 'field' ? '4x' : '2x', '-geometry', `${W}x+2+2`, '-quality', '88', path.join(root, `shots/landreal-${group}.jpg`)]); };
let now = [], group = ''; process.on('SIGTERM', () => { lay(group, now); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; say('[pageerror] ' + String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; say('[console error] ' + m.text().slice(0, 400)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=best&gov=${process.env.GOV ?? 0}&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 150000 }); say('ready');
  const draw = async n => { for (; n > 0 && gone() < LIMIT; n -= 4) await page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), Math.min(4, n)); };
  const shot = async name => { const p = path.join(dir, `${group}-${now.length}-${name.replace(/[^\w.-]+/g, '-')}.jpg`); await page.screenshot({ path: p, type: 'jpeg', quality: 90 }); now.push(p); say(`${group} ${name}`); };
  say('pieces made without drawing: ' + await page.evaluate(async () => { const { emit } = await import('/src/game.js'); const t = performance.now(); let k = 0; for (; k < 520 && performance.now() - t < 25000; k++) emit('frame', 0); return k; }).catch(e => String(e).slice(0, 160)));
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, L = G.landing, R = G.rig, M = G.camera, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = L.step, film = F.step, up = R.update, look = F.look, V = M.position.constructor, a = new V(), b = new V(), N = { x: 0, z: 0 };
    window.__eye = window.__put = null;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input); F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    const put = () => {
      const e = window.__eye, p = window.__put;
      if (p) { const y = p[1] + (p[5] ? Math.max(0, G.scenery.heightAt(p[0], p[2])) : 0); M.position.set(p[0], y, p[2]); M.rotation.set(p[4] * D, p[3] * D, 0, 'YXZ'); if (M.fov !== 58) { M.fov = 58; M.updateProjectionMatrix(); } M.updateMatrixWorld(); G.flight.pos.set(p[0] + 300 * Math.sin(p[3] * D), y + 60, p[2] + 300 * Math.cos(p[3] * D)); return; }      // (himself 300 m behind the eye)
      if (!e) return; G.carrier.toWorld(e.at, a); G.carrier.toWorld(e.look, b); M.position.copy(a); M.up.set(0, 1, 0); M.lookAt(b); if (M.fov !== e.fov) { M.fov = e.fov; M.updateProjectionMatrix(); } M.updateMatrixWorld();
    };
    R.update = function (...q) { const r = up.apply(this, q); put(); return r; }; F.look = function (...q) { const r = look.apply(this, q); put(); return r; };
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return F.on; };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, s = A.geo?.slope, want = A.deck ? -s - clamp(A.off, -3, 4) * D : A.h < 13 ? -(1.2 + 2 * clamp((A.h - 1) / 12, 0, 1)) * D : -3.2 * D - clamp(A.off, -3, 4) * D;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((want - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0; step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { h: +(L.run.h ?? 0).toFixed(1), d: Math.round(L.run.dist ?? 0), phase: L.run.phase, since: +(L.run.since ?? 0).toFixed(2), on: L.on };
    };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
    window.fly = (sky, take, ship) => { G.scenery.setHomeSky(sky); for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()(); G.scenery.finishTowns?.(true); F.ship = !!ship; F.take = take; G.begin({ mode: 'free' }); G.combat.enabled = false; };
  });
  const again = async (sky, take, ship) => { await page.evaluate(() => { const G = window.__game; window.__eye = window.__put = null; if (G.takeoff.on) G.takeoff.skip(); G.end(); }); await new Promise(r => setTimeout(r, 420)); await page.evaluate((s, t, h) => window.fly(s, t, h), sky, take, ship); };
  const row = async (list, until, one) => { const t0 = gone(); for (let k = 0, n = 0; k < list.length && gone() < Math.min(until, LIMIT);) { await one(list[k]); n++; const more = Math.max(1, Math.floor((until - gone()) / ((gone() - t0) / n))); k += Math.max(1, Math.ceil((list.length - k - 1) / more)); } };
  const want = g => (!only || only.includes(g)) && gone() < LIMIT - 8000, start = g => { group = g; now = []; }, share = f => gone() + f * (LIMIT - gone());
  await page.evaluate(() => window.fly('noon', 0, false)); { const stop = gone() + 45000; for (let k = 0; k < 60 && gone() < stop; k += 4) await draw(4); } say('first pictures drawn');
  if (want('film')) { start('film'); await row(FILM, share(+(process.env.FSHARE ?? 0.25)), async t => { const on = await page.evaluate(t => window.film(t), t); await draw(3); await shot(`${t}${on ? '' : ' over'}`); }); lay(group, now); }
  if (want('places')) {
    start('places'); let was = 'noon'; await page.evaluate(() => { const F = window.__game.takeoff; if (F.on) F.skip(); });
    await row(PLACES, share(+(process.env.SHARE ?? 0.36)), async ([name, sky, ...p]) => { if (sky !== was) await page.evaluate(s => window.__game.scenery.setHomeSky(s), was = sky); await page.evaluate(p => { const G = window.__game; window.__put = p; G.world.reset = true; }, p); if (name.startsWith('harbour')) { await draw(3); say(await page.evaluate(() => { const C = window.__game.combat; if (!window.__hulls) { window.__hulls = C.spawnShips([[55550, 45270, 88], [55750, 45720, 95]].map(([x, z, heading]) => ({ kind: 'cargo', x, z, heading, speed: 0, calm: true }))); } return 'hulls: ' + window.__hulls.map(e => [e.alive, Math.round(e.pos.x), Math.round(e.pos.z)].join(' ')).join(', '); })); } await draw(+(process.env.DRAW ?? 7)); await shot(name); }); lay(group, now);
  }
  if (want('field')) {
    start('field'); await again('noon', 0, false); await page.evaluate(() => { const G = window.__game; G.takeoff.skip(); G.landing.offer({ why: 'free', at: 'land' }); G.landing.begin(); G.rig.mode = 'chase'; }); await draw(2);
    await row(LAND, share(+(process.env.LSHARE ?? 0.2)), async t => { const how = t < 0 ? await page.evaluate(h => window.pilot(A => A.h < h), -t) : await page.evaluate(t => window.pilot(A => A.phase !== 'air' && A.since > t), t); await draw(3); await shot(`${t}`); say(JSON.stringify(how)); }); lay(group, now);
  }
  if (want('duskfilm')) { start('duskfilm'); await again('dusk', 0, false); await draw(4); await row(FILM, share(0.32), async t => { await page.evaluate(t => window.film(t), t); await draw(3); await shot(`${t}`); }); lay(group, now); }
  if (want('ship')) {
    start('ship'); await again('dusk', 0, true); await page.evaluate(() => { const G = window.__game, K = G.carrier.close; for (const _ of K.steps()) void _; for (const _ of G.carrier._finer()) void _; const glow = K.glow; K.glow = (S, cam, now) => glow.call(K, S, cam, window.__hour ?? now); }); let sky = 'dusk';
    await row(SHIP, LIMIT, async ([name, s, v]) => {
      if (s !== sky) { await page.evaluate(s => { const G = window.__game; G.scenery.setHomeSky(s); G.scenery.setSky(s); }, sky = s); await draw(3); }
      const says = await page.evaluate(v => {
        const G = window.__game, K = G.carrier.close; window.__eye = v.at ? v : null; window.__hour = v.hour; if (v.wet) K.u.uWet.value = v.wet; let r = '';
        if (v.trap) { if (G.takeoff.on) window.film(99); if (!G.landing.on) { G.landing.offer({ why: 'free', at: 'carrier' }); G.landing.begin(); } G.rig.mode = 'chase'; r = JSON.stringify(window.pilot(new Function('A', 'return ' + v.trap))); }
        let n = 0; while (K.job && n++ < 1e5) if (K.job.next().done) K.job = null; return r;
      }, v);
      await draw(4); await shot(name); if (says) say(says);
    }); lay(group, now);
  }
} catch (e) { errors++; say('FAIL ' + String(e).slice(0, 400)); lay(group, now); }
say(`${errors} page errors`); await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]); server.close(); process.exit(errors ? 1 : 0);
