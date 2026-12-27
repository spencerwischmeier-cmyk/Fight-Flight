// Flight school on the real page, with real touches: the question before the first flight, the card and the lit control, every step
// from the first to the last page, Leave in one tap, and Just fly. The page is started still (no 3D drawn, no loop of its own) and its
// clock is stepped from here, so a flight of over a minute takes seconds. Two pictures of the display (shots/schoolplay-*.png).
// (The flight model of it all, many times over: tools/schooltest.node.mjs.)
// usage: flock -w 300 /tmp/chrome.lock node tools/schoolplaytest.chrome.mjs
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
fs.mkdirSync('shots', { recursive: true });
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio'] });
let fails = 0, errors = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const page = await browser.newPage(), sleep = ms => new Promise(r => setTimeout(r, ms));
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 500)); });
await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&school=1&takeoff=0`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForFunction('window.__ready === true', { timeout: 150000 });
// a pilot who does what is asked: `run(seconds, until step)` steps flight, fight, school and display
await page.evaluate(async () => {
  const { emit, game } = await import('/src/game.js'), G = window.__game = game, C = G.combat, f = G.flight, V = f.pos.constructor, v = new V(), cl = (x, a, b) => Math.min(b, Math.max(a, x));
  const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
  document.getElementById('start').hidden = false; document.getElementById('status').hidden = true;
  let t = C.now ?? 0, cue = '', at = 0, shot = 0;
  window.run = (secs, stop, hands = true) => {
    const from = t, dt = 1 / 40;
    while (t - from < secs && G.started && !document.getElementById('school-ask')) {
      t += dt; Object.assign(inp, { x: 0, y: 0, boost: 0, brake: 0, lookX: 0, highG: false });
      const now = G.school.cue; if (now !== cue) { cue = now; at = t; }
      const go = hands && t - at > 0.8, T = C.target;
      if (hands && cue === 'snap') inp.brake = 1;          // (the brake is still down when the card changes: it says to keep it)
      if (go) {
        if (cue === 'turn') { inp.x = 0.8; inp.y = 0.4; } else if (cue === 'loop') inp.y = 1; else if (cue === 'boost') inp.boost = 1; else if (cue === 'brake' || cue === 'slow') inp.brake = 1; else if (cue === 'snap') { inp.brake = inp.boost = inp.x = 1; inp.highG = true; } else if (cue === 'look') inp.lookX = 0.9;
        else if (cue === 'dodge') { inp.x = 1; inp.y = 1; } else if (cue === 'fire' && t - shot > 1) { shot = t; C.fireMissile(); }
      }
      if (hands && T?.alive && ['gun', 'hold', 'fire', 'fly', 'good', 'choose', 'wing'].includes(cue)) { v.copy(T.pos).sub(f.pos); const d = v.length(); inp.x = cl(Math.atan2(v.dot(f.right), v.dot(f.forward)) * 3, -1, 1); inp.y = cl(Math.asin(cl(v.dot(f.up) / d, -1, 1)) * 3, -1, 1); }
      f.update(dt, inp); if (f.shift.lengthSq() > 0) C.shift(f.shift);
      C.update(dt, inp, t); emit('tick', dt, inp, t);
      G.rig.update(dt, f, inp, innerWidth / innerHeight, null); G.camera.updateMatrixWorld(true); G.hud.draw(C, G.camera, f, t, false); emit('hud', G.hud, G.camera, t);
      if (stop && G.school.step === stop && G.school.cue !== 'good') break;
    }
    return G.school.step;
  };
});
const press = async words => { const h = await page.evaluateHandle(w => [...document.querySelectorAll('#school-ask button')].find(b => b.textContent.startsWith(w)), words), r = await h.asElement().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
const tap = async sel => { const r = await (await page.$(sel)).boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
const run = (s, stop, hands) => page.evaluate((s, stop, hands) => window.run(s, stop, hands), s, stop, hands);
const S = () => page.evaluate(() => { const G = window.__game, q = s => document.querySelector(s); return { mode: G.mode, on: G.school.on, step: G.school.step, words: q('#school p')?.textContent, card: !!q('#school') && !q('#school').hidden, lit: [...document.querySelectorAll('.teach')].map(e => e.id || e.className).join() }; });
const asking = () => page.evaluate(() => [!!document.getElementById('school-ask'), window.__game.started, window.__game.mode]);
await tap('#fly'); let a = await asking(); check('a new pilot is asked first', a[0] && !a[1], a.join(' '));
await press('Learn'); await run(1, ''); let s = await S(); check('it begins, with a card from the first second', s.mode === 'school' && s.card && /One thing/.test(s.words), JSON.stringify(s));
await run(6, 'turn', false); await run(1, '', false); s = await S(); check('the first thing: a turn, the stick lit', s.step === 'turn' && /steer/.test(s.lit), JSON.stringify(s));
await run(60, 'gun'); await run(1.5); s = await S(); const foe = await page.evaluate(() => { const C = window.__game.combat, t = C.target; return { kind: t?.kind, on: t?.on, n: C.alive }; });
check('on to the gun: one drone in front', s.step === 'gun' && foe.kind === 'drone' && foe.n === 1, JSON.stringify(foe)); await page.screenshot({ path: 'shots/schoolplay-gun.png' });
await run(90, 'map'); await run(1, '', false); s = await S(); check('a missile fired and one shaken off, then the map: the radar lit', s.step === 'map' && s.lit === 'radar-map', JSON.stringify(s));
await page.evaluate(() => { window.__p = window.__game.controls; }); { const r = await page.evaluate(() => { const S = window.__game.hud.radar; return [S.x, S.y]; }); await page.touchscreen.tap(...r); }
await run(6, 'special'); s = await S(); check('a tap on the radar does it', s.step === 'special', JSON.stringify(s));
await run(1, '', false); s = await S(); check('the special weapon: its button lit', s.lit === 'special', JSON.stringify(s)); await tap('#special'); await run(60, 'wing'); await run(1, '', false);
s = await S(); check('the wingman: the Wing button lit', s.step === 'wing' && s.lit === 'order', JSON.stringify(s)); await page.screenshot({ path: 'shots/schoolplay-wing.png' });
await tap('#order'); await run(30); a = await asking(); check('...pressed, and the last page is there, over the title: the flight is over', a[0] && !a[1], a.join(' '));
await press('Free flight'); a = await asking(); check('Free flight from the last page', !a[0] && a[1] && a[2] === 'free' && !(await S()).on, a.join(' '));
await page.evaluate(() => { window.__game.end(); window.__game.school.start(); }); await run(5, 'turn', false); await run(0.5, '', false); await tap('#school button'); a = await asking(); s = await S();
check('Leave: one tap, back to the title, nothing lit', !a[1] && !s.on && !s.card && !s.lit && await page.evaluate(() => !document.getElementById('start').hidden), JSON.stringify(s));
await tap('#fly'); await press('Just fly'); a = await asking(); check('Just fly: the free flight that was pressed for', !a[0] && a[1] && a[2] === 'free', a.join(' '));
// what the display knows of the page, and the pause menu with Display size in it (on a mission: no sky to choose)
await page.evaluate(() => { document.getElementById('school')?.remove(); }); await run(1); await new Promise(r => setTimeout(r, 200)); await run(1);
const known = await page.evaluate(() => { const H = window.__game.hud; return { plates: H.plates.map(p => p.map(Math.round)), level: H.glare.level, bright: H.glare.bright.map(v => +v.toFixed(2)), attr: document.body.dataset.glare }; });
check('the display knows where the words of the page lie, and how bright it is behind them', known.plates.length >= 3 && String(known.level) === known.attr, JSON.stringify(known)); console.log(JSON.stringify(known));
const size = await page.evaluate(() => { window.__game.setPaused(true); document.getElementById('row-sky').hidden = true; const r = [...document.querySelectorAll('#row-size button')].map(b => b.getBoundingClientRect()), sh = document.querySelector('#menu .sheet').getBoundingClientRect(); return { w: r.map(q => Math.round(q.width)), h: r.map(q => Math.round(q.height)), in: r.every(q => q.right <= sh.right && q.left >= sh.left), foot: Math.round(sh.bottom), tall: innerHeight }; });
check('the pause menu has Display size, big enough for a thumb, and still fits', size.w.length === 2 && size.w.every(w => w >= 44) && size.h.every(h => h >= 43.5) && size.in && size.foot <= size.tall, JSON.stringify(size)); console.log(JSON.stringify(size));
await page.screenshot({ path: 'shots/schoolplay-pause.png' }); await tap('#row-size [data-size="large"]'); check('...and it works from there', await page.evaluate(() => window.__game.hud.size > 1 && document.body.classList.contains('big-hud')));
check('no page errors', errors === 0);
console.log(fails ? `${fails} FAILED` : 'all passed'); await browser.close(); server.close(); process.exit(fails ? 1 : 0);
