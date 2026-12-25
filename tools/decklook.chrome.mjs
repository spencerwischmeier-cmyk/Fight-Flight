// The ship on the real page: the catapult's three pictures, the way in, the trap, the replay of it. Pictures: shots/deck-*.jpg.
// ONLY=film1,cat4 (in the environment) draws only those pictures. Nothing is waited for: the film and the landing are stepped to where each picture is wanted.
// usage: node tools/decklook.chrome.mjs [what: film,cat,trap,wire,replay,land,prove,row] [sky] [picture: smooth or best]
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), what = (process.argv[2] ?? 'cat,trap,replay').split(','), sky = process.argv[3] ?? '';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const began = Date.now(), at = () => `${Math.round((Date.now() - began) / 1000)} s`;
try {
  const page = await browser.newPage(), size = (w, h) => page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await size(844, 390);
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 300)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.argv[4] ?? 'smooth'}&nowarm=1&takeoff=1&carrier=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 100000 });
  console.log('ready', at());
  const draw = (n = 3) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  const only = process.env.ONLY?.split(','), shot = async (name, n) => { if (only && !only.includes(name)) return; await draw(n); await page.screenshot({ path: `shots/deck-${name}.jpg`, type: 'jpeg', quality: 84 }); console.log(name, at()); };
  await page.evaluate(sky => {
    const G = window.__game, D = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), L = G.landing, F = G.takeoff, step = L.step, film = F.step;
    L.step = (dt, input) => step(Math.min(dt, 0.002), input); F.step = dt => film.call(F, Math.min(dt, 0.002));      // (held all but still while a picture is drawn)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } return { t: +F.t.toFixed(2), shot: F.shot, view: G.rig.mode, y: +G.flight.pos.y.toFixed(1), squat: G.flight.squat, on: F.on }; };
    window.pilot = until => {
      const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, targetHold: false };
      for (let i = 0; i < 9000 && L.on && !until(L.run); i++) {
        const A = L.run, s = A.geo.slope;
        inp.x = clamp((clamp(-A.v / 380, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1); inp.y = clamp((-s - clamp(A.off, -3, 4) * D - A.gam) * 12, -1, 1); inp.brake = A.spd > A.ref + 5 ? 0.6 : 0;
        step(1 / 60, inp); G.jet.update(1 / 60, G.flight);
      }
      return L.run && { d: Math.round(L.run.dist), h: +L.run.h.toFixed(1), phase: L.run.phase, wire: L.run.wire, on: L.on };
    };
    if (sky) G.scenery.setHomeSky(sky);
  }, sky);
  if (what.includes('film')) {          // the airfield's take-off film first: every picture of the one shown first, and the tower's of the other
    await page.evaluate(() => { const G = window.__game; G.params.delete('carrier'); G.takeoff.take = 0; G.begin({ mode: 'free' }); }); await draw(2);
    const cuts = await page.evaluate(() => { const P = window.__game.takeoff.plan; return P && [0, ...P.films[1].cuts, P.end, P.films[0].cuts[2]]; }); check('the take-off film', cuts?.length > 5, JSON.stringify(cuts));
    const tower = cuts.pop(); for (const [name, t, take] of [...cuts.slice(1).map((c, i) => [`film${i + 1}`, c - 0.4 * (c - cuts[i]), 1]), ['film3t', tower - 1, 2]].sort((a, b) => a[1] - b[1])) {
      console.log(name, JSON.stringify(await page.evaluate((t, k) => { window.__game.takeoff.take = k; return window.film(t); }, t, take))); await shot(name, 4);
    }
    await page.evaluate(() => { const G = window.__game; window.film(99); G.end(); G.params.set('carrier', '1'); }); await new Promise(r => setTimeout(r, 400));
  }
  await page.evaluate(() => window.__game.begin({ mode: 'free' }));
  await draw(2);
  const s = await page.evaluate(() => { const G = window.__game, c = G.carrier; return { ship: !!c?.on, film: G.takeoff.on, onShip: !!G.takeoff.plan?.ship, far: c?.on ? Math.round(Math.hypot(c.pos.x - G.flight.pos.x, c.pos.z - G.flight.pos.z)) : -1, calls: G.renderer.info.render.calls }; });
  check('free flight begins on her catapult', s.ship && s.film && s.onShip && s.far < 100, JSON.stringify(s));
  if (what.includes('cat')) for (const [name, t, take] of [['cat1', 1.2, 1], ['cat2', 2.7, 1], ['cat2b', 3.45, 1], ['cat3', 4.6, 1], ['cat4', 6.6, 1], ['cat4d', 6.7, 2]]) { console.log(JSON.stringify(await page.evaluate((t, k) => { const P = window.__game.takeoff.plan; if (P) P.take = k; return window.film(t); }, t, take))); await shot(name, 4); }
  await page.evaluate(() => window.film(99)); await draw(2);
  const off = await page.evaluate(() => { const G = window.__game, c = G.carrier; return { on: G.takeoff.on, y: Math.round(G.flight.pos.y), v: Math.round(G.flight.speed), far: Math.round(Math.hypot(c.pos.x - G.flight.pos.x, c.pos.z - G.flight.pos.z)), dead: G.combat.player.dead, damage: G.combat.player.damage }; });
  check('and goes on from her bow', !off.on && off.far < 1500 && !off.dead && !off.damage, JSON.stringify(off));
  if (what.includes('cat')) await shot('after', 4);
  if (what.some(w => /trap|wire|replay/.test(w))) {
    await page.evaluate(() => { const G = window.__game; for (let i = 0; i < 90; i++) { G.replay.tape.tick(1 / 12, G.flight, G.combat); G.flight.update(1 / 12, { x: 0, y: 0.2, yaw: 0, boost: 0, brake: 0 }); } });      // (a little flight to look back on)
    await page.evaluate(() => { const L = window.__game.landing; L.offer({ why: 'free', at: 'carrier' }); L.begin(); });
    if (what.includes('wire')) for (const [name, t] of [['touch', 0.12], ['wire', 0.9], ['stop', 2.2], ['rest', 4.8]]) { console.log(name, JSON.stringify(await page.evaluate(t => window.pilot(A => A.phase === 'roll' && A.caught && A.since > A.caught + t), t))); await shot(name, 4); }
    if (what.includes('trap')) {
      await shot('begin', 4);
      console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.dist < 700)))); await shot('in', 4);
      await size(390, 844); await draw(3); await shot('tall', 4); await size(844, 390); await draw(3);
      console.log(JSON.stringify(await page.evaluate(() => window.pilot(A => A.dist < 150)))); await shot('low', 4);
      for (const [name, t] of [['touch', 0.12], ['wire', 0.9], ['stop', 2.2], ['rest', 4.8]]) { console.log(name, JSON.stringify(await page.evaluate(t => window.pilot(A => A.phase === 'roll' && A.caught && A.since > A.caught + t), t))); await shot(name, 4); }
    }
    await page.evaluate(() => window.pilot(() => false)); await draw(3);
    const end = await page.evaluate(() => { const G = window.__game; return { started: G.started, on: G.landing.on, result: G.landing.result, ship: G.carrier.on, trap: G.replay.tape.trap }; });
    check('aboard and paid', !end.started && end.result?.landed && end.result.at === 'carrier', JSON.stringify(end));
  }
  if (what.includes('land')) {          // the airfield's, for the replay of it
    await page.evaluate(() => { const G = window.__game; if (!G.started) G.begin({ mode: 'free' }); G.takeoff.skip(); });
    await page.evaluate(() => { const G = window.__game; for (let i = 0; i < 90; i++) { G.replay.tape.tick(1 / 12, G.flight, G.combat); G.flight.update(1 / 12, { x: 0, y: 0.2, yaw: 0, boost: 0, brake: 0 }); } G.landing.offer({ why: 'free', at: 'land' }); G.landing.begin(); });
    for (const [name, t] of [['land-touch', 0.4], ['land-roll', 4.4], ['land-rest', 8]]) { await page.evaluate(t => window.pilot(A => A.phase === 'roll' && A.since > t), t); await shot(name, 4); }
    await page.evaluate(() => window.pilot(() => false)); await draw(3);
  }
  if (what.includes('replay') || what.includes('land')) {
    check('it can be seen again', await page.evaluate(() => { const b = document.getElementById('so-replay'); if (b.hidden) return false; b.click(); return window.__game.replay.on; }));
    await page.evaluate(() => { const G = window.__game, R = G.replay, step = R.step; if (window.to) return; R.step = dt => step.call(R, Math.min(dt, 0.002)); window.to = t => { R._seek(t); return { view: R.view, t: +R.t.toFixed(1), ship: G.carrier?.on, gear: G.flight.gear, hook: G.flight.hook }; }; });
    for (const [name, t] of what.includes('land') ? [['re-land', 0.2], ['re-roll', 4.6]] : [['re-in', -1.6], ['re-wire', 1.2], ['re-stop', 3.4]]) { console.log(name, JSON.stringify(await page.evaluate(t => window.to(window.__game.replay.tape.touch + t), t))); await shot(name, 4); }
  }
  if (what.includes('prove')) {          // a proving flight, flown at its gates for a while and given up: the button on its card, and its gates in the replay
    await page.evaluate(() => { const G = window.__game; if (G.replay.on) G.replay.leave?.(); G.missions.prove(); });
    await draw(2);
    const out = await page.evaluate(async () => {
      const { emit } = await import('./src/game.js'), G = window.__game, f = G.flight, c = G.missions.course, inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0 }; let far = 0;
      for (let i = 0; i < 1500 && G.started; i++) { const n = G.missions.course?.next ?? 0, g = (c?.course ?? c)?.gates?.[n]; if (g) { const dx = g[0] - f.pos.x, dz = g[2] - f.pos.z, dy = g[1] - f.pos.y, h = Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(f.heading - h), Math.cos(f.heading - h)); inp.x = Math.max(-1, Math.min(1, d * 2)); inp.y = Math.max(-1, Math.min(1, (Math.atan2(dy, Math.hypot(dx, dz)) - f.pitch) * 3)); }
        f.update(1 / 60, inp); G.combat.update(1 / 60, inp, i / 60); emit('tick', 1 / 60, inp, i / 60); far++; }
      G.missions.course && emit('proving:end', { course: (c?.course ?? c)?.id }); if (G.started) G.end(); return { far, was: c && Object.keys(c).slice(0, 8) };
    });
    await draw(3); console.log('proving', JSON.stringify(out));
    console.log('card', JSON.stringify(await page.evaluate(() => { const b = document.getElementById('pv-replay'), r = b.getBoundingClientRect(), c = document.getElementById('mission-prove'); return { hidden: b.hidden, card: c.hidden, course: window.__game.replay.tape.course, w: Math.round(r.width), h: Math.round(r.height), in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top >= 0 }; }))); await shot('pv-card', 4);
    check('a proving flight can be seen again', await page.evaluate(() => { const b = document.getElementById('pv-replay'); b.click(); return window.__game.replay.on; }));
    console.log(JSON.stringify(await page.evaluate(() => window.to(window.__game.replay.from + 6)))); await shot('pv-replay', 4);
  }
  if (what.includes('row')) for (const [w, h] of [[667, 375], [390, 844]]) {          // and the row in Settings that says where to take off from
    await size(w, h); const row = await page.evaluate(() => { const m = document.getElementById('menu'), r = document.getElementById('row-takeoff'); m.hidden = false; m.classList.add('settings'); r.hidden = false; r.scrollIntoView({ block: 'center' });
      const R = r.getBoundingClientRect(); return { w: Math.round(R.width), over: r.scrollWidth - r.clientWidth, buttons: [...r.querySelectorAll('button')].map(b => { const q = b.getBoundingClientRect(); return [b.textContent, Math.round(q.width), Math.round(q.height), q.right <= R.right + 1 && b.scrollWidth <= b.clientWidth + 1]; }) }; });
    check(`the row for where to take off from fits ${w} wide`, row.w > 100 && row.over <= 0 && row.buttons.length === 3 && row.buttons.every(b => b[3] && b[2] >= 40), JSON.stringify(row)); await shot(`settings-${w}`, 1);
  }
} catch (e) { fails++; console.log('FAIL', String(e).slice(0, 400)); }
await browser.close(); server.close();
console.log(`${fails} failed, ${errors} page errors, ${at()}`);
process.exit(fails || errors ? 1 : 0);
