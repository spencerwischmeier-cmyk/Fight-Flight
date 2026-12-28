// Like tools/lookreal.mjs (read its head for the shots), and it looks INTO the drawn picture (JETS, round 27). Two things more in a shot:
//   js "..."      run in the page after the drawing, with G (the game) and THREE; what it returns is printed (tools/edgereal-dots.txt: every single point darker or lighter than all eight round it, and whose it is)
//   dump "path"   the picture before the last pass, as it is (path.hdr: half floats, four a point, the lowest row first; path.json: its size and exposure), to try a last pass on without a browser
//   pre "..."     run before the drawing (an override of G.jet.inputs.target puts brakes, flaps and wheels where one wants them)
//   run it through shot.sh:  VW=844 VH=390 DPR=2 node tools/edgereal.mjs shots/x.jpg "$(node -e "...")"      (a phone's own sharpness: dots do not show at less)
//   flock -w 300 /tmp/chrome.lock timeout 240 node tools/lookreal.mjs shots/x.jpg '[{shot}, ...]' [columns]      one sheet of pictures, 640 wide each
//   (the governor stands still at step 0: let loose at a second a frame it can slide to step 5, where the clouds are 125 points across. GOV=5 to see that step, DPR=2 for a phone's own sharpness: four times the work)
//   ROOT=shots/old: the pictures of another copy of the game (its src/ and tools/ copied there before a change, the rest linked). VW=300 VH=150 DPR=2 with "from" and fov 17.67: the aircraft in just a phone's dots of the 844 x 390 picture, a seventh of the work: 14 aircraft in a minute
// a shot, all but the name optional and kept from the shot before: name, sky "noon", jet "sf26", paint "grey" (or an own design's code), film 2 (seconds into the take-off film; 0: in the air),
//   from [x, y, z], at [x, y, z] (metres in the aircraft's coordinates, nose toward -Z), fov, foe [x, y, z, life 0..1, heading], friend [x, y, z, life], damage 0..100, g 8 (the wings bend), burn 0..1 (the afterburner), high (metres up), seat 1 (from the seat; with from null), inside 0.4 (in the nearest cloud that thick), room 1 (the hangar's showroom, its own camera; put these first; look "cockpit" "nose" "tail" "above" "wheels": from close by), wait (frames drawn first, 14), first (the same for the first picture of all, 90; on a busy machine 20, and VW=640 VH=360 before the command)
import puppeteer from 'puppeteer-core';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { decode, schemeOf } from '../src/paint-own.js';
fs.mkdirSync('shots', { recursive: true });
const [out = 'shots/real.jpg', list = '[]', cols = '3'] = process.argv.slice(2), root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..'));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => {
  if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let errors = 0; const files = [], t0 = Date.now();
const sheet = () => files.length && spawnSync('montage', ['-label', '%t', ...files, '-tile', cols + 'x', '-geometry', '640x+2+2', out]);
process.on('SIGTERM', () => { sheet(); browser.close(); process.exit(1); });
try {
  const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW ?? 844), height: +(process.env.VH ?? 460), deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) { errors++; console.log('[console error]', m.text().slice(0, 600)); } });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&shapes=1&q=best&gov=${process.env.GOV ?? 0}&nowarm=1&takeoff=1`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: +(process.env.READY ?? 100) * 1000 });
  console.log('ready', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const draw = n => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k > n ? r() : requestAnimationFrame(f)); f(); }), n);
  await page.evaluate(() => {
    const G = window.__game, F = G.takeoff, film = F.step, R = G.rig, M = G.camera, C = G.combat, V = M.position.constructor;
    window.S = {}; F.step = dt => film.call(F, Math.min(dt, 0.002));
    const place = (v, a) => v.set(...a).applyQuaternion(G.jet.group.quaternion).add(G.jet.group.position), b = new V();
    const put = () => { const s = window.S; if (!s.from) return; place(M.position, s.from); place(b, s.at ?? [0, 0, 0]); M.up.set(0, 1, 0); if (M.fov !== (s.fov ?? 45)) { M.fov = s.fov ?? 45; M.updateProjectionMatrix(); } M.lookAt(b); M.updateMatrixWorld(); };
    // (with `seat` 1: `down` 46 and `side` -60 say where the pilot looks, in degrees down and to the left, held there)
    const up = R.update, look = F.look; R.update = function (...a) { const q = window.S; if (q.down != null || q.side != null) { R.lookPitch = (q.down ?? 0) / 57.3; R.lookYaw = (q.side ?? 0) / 57.3; } const r = up.apply(this, a); put(); return r; }; F.look = function (...a) { const r = look.apply(this, a); put(); return r; };
    const fight = C.update, stand = (e, a) => { Object.assign(e, { alive: true, hp: (a[3] ?? 0.4) * (e.maxHp || 100), timer: 9, cooldown: 99, turn: 0, bank: 0, speed: G.flight.speed }); place(e.pos, a); e.fwd.copy(G.flight.forward).applyAxisAngle(new V(0, 1, 0), (a[4] ?? 0) / 57.3); e.vel.copy(e.fwd).multiplyScalar(e.speed); };
    C.update = function (...a) { const s = window.S, go = () => { if (s.foe) stand(C.enemies[0], s.foe); if (s.friend) { const f = C.friends.find(x => x.alive) ?? C.spawnFriends(1, { bearing: 0, distance: 60 })?.[0]; if (f) stand(f, s.friend); } }; go(); if (s.damage != null) C.player.damage = s.damage; const r = fight.apply(this, a); go(); return r; };
    const jetGo = G.jet.update; G.jet.update = function (dt, f) { if (window.S.g != null) f.g = window.S.g; if (window.S.burn != null) { f.boost = window.S.burn; f.spool = 1; } if (window.S.damage != null) C.player.damage = window.S.damage; return jetGo.call(this, dt, f); };      // (`g` 8: a hard pull's G, for wings that bend. `damage` here too: the fight stands still while the take-off film runs, and until round 24 no picture in the film had a wound)
    window.film = t => { while (F.on && F.t < t) { film.call(F, 1 / 60); G.jet.update(1 / 60, G.flight); } };
    document.head.insertAdjacentHTML('beforeend', '<style>#hud, #ui, #touch, .btn, button, #radar, canvas ~ * { visibility: hidden !important }</style>');
  });
  let s = { sky: 'noon', film: 2 }, was = {};
  for (const next of JSON.parse(list)) {
    s = { wait: 14, ...s, foe: null, friend: null, hand: null, burn: null, ...next };
    const scheme = /^[\d.]+$/.test(s.paint ?? '') ? schemeOf(decode(s.paint)) : null;
    await page.evaluate(async (s, was, scheme) => {
      const G = window.__game; window.S = s.room ? {} : s;
      if (s.sky !== was.sky) { G.scenery.setHomeSky(s.sky); }
      if (s.film && was.film !== s.film && !s.room) { if (!G.takeoff.on) { G.begin({ mode: 'free' }); } }
      if (s.sky !== was.sky) G.scenery.setSky(s.sky);
      if (!s.film && !s.room && G.takeoff.on) { G.takeoff.skip?.(); }
      if (!s.film && !s.room && was.film !== 0) { G.flight.pos.y = s.high ?? 900; G.flight._sync?.(); }
      if (s.put) { G.flight.pos.set(s.put[0], s.put[1], s.put[2]); G.flight.heading = s.put[3] * Math.PI / 180; G.flight.pitch = (s.put[4] ?? 0) * Math.PI / 180; G.flight.bank = (s.put[5] ?? 0) * Math.PI / 180; G.flight._sync?.(); }      // (find 400 (over cloud with the sun behind, its top 400 m off), put [x, metres up, z, heading, pitch, bank]: anywhere in the world)
      if (s.inside) {      // (LIGHT, round 19: `inside` 0.4: from there out to the nearest place that lies in cloud that thick, and stays in it)
        const q = G.flight.pos, x = q.x, z = q.z, f = G.flight.forward, thick = () => Math.min(...[-20, 40, 100, 170, 240].map(m => G.world.cloudAt(q.x + f.x * m, q.y + f.y * m, q.z + f.z * m)));
        for (let r = 0, a = 0; r < 24000 && thick() < s.inside; r += 12) { a += 0.4; q.x = x + Math.cos(a) * r; q.z = z + Math.sin(a) * r; } G.flight._sync?.(); G.world.reset = true; console.log('in cloud', thick());
      }
      if (!s.film && !s.room) G.rig.mode = s.seat ? 'cockpit' : 'chase';      // (`seat` 1, with "from": null: the pilot's own view)
      if (s.find) {      // (over cloud, with the sun behind and the cloud's top `find` metres off along its light: for the aircraft's shadow and its rings, src/glory.js)
        const { cloudBehind } = await import('/src/glory.js'), W = G.world, S = G.jet.atmo.sunDir, q = G.flight.pos.clone(), low = 1400 + (W.cloudLift ?? 0); let best = 1e9, at = null;
        for (let i = 0; i < 2500 && best > 40; i++) { q.set((i % 50) * 500 + 9000, low + 500 + (i % 3) * 350, Math.floor(i / 50) * 500 + 20000); const d = cloudBehind(W, q, S), g = d ? Math.abs(d - s.find) : 1e9; if (g < best) { best = g; at = q.clone(); } }
        console.log('found', best, at?.toArray().join(' ')); if (at) { G.flight.pos.copy(at); G.flight.heading = Math.atan2(S.x, S.z); G.flight.pitch = -Math.max(0, Math.asin(S.y) - 0.12); G.flight.bank = 0; G.flight._sync?.(); }
      }
      const paint = scheme ?? (s.paint && (await import('/src/paint-own.js')).paintFor(s.paint, s.jet ?? 'sf26')); if (s.jet !== was.jet) G.jet.setAirframe(s.jet ?? 'sf26', paint || undefined); if (!s.room && was.room) G.hangar.close({ snap: true }); if (s.room && !was.room) { G.hangar.open({ snap: true }); await new Promise(r => setTimeout(r, 400)); } if (paint) G.jet.setPaint(paint);
      if (s.room && s.look) { const D = document, near = D.querySelector('#hg-look'); if (near?.getAttribute('aria-pressed') !== 'true') near?.click(); await new Promise(r => setTimeout(r, 350)); D.querySelector(`#hg-looks [data-look="${s.look}"]`)?.click(); }      // (`look` "cockpit", "tail", ...: the hangar's own close looks)
      if (s.hand) G.jet.tub.hand.value.set(...s.hand);
      for (const c of [G.scenery.around]) while (c?.tasks?.length) c.tasks.shift()();
      G.jet.paintNow(); if (s.film && !s.room) window.film(s.film);
    }, s, was, scheme);
    if (s.pre) await page.evaluate(c => { new Function('G', c)(window.__game); }, s.pre);
    await draw(was.film === undefined ? s.first ?? 90 : s.wait); 
    if (s.dump || s.js) {
      const got = await page.evaluate(async (s) => {
        const G = window.__game, r = G.renderer, W = G.world, out = {}; let n = '';
        if (s.js) { const v = await (new Function('G', 'THREE', 'return (async () => {' + s.js + '})()'))(G, await import('three')); out.js = v; }
        if (s.dump) {
          const w = W.hdr.width, h = W.hdr.height, a = new Uint16Array(w * h * 4); r.readRenderTargetPixels(W.hdr, 0, 0, w, h, a);
          const b = new Uint8Array(a.buffer); for (let i = 0; i < b.length; i += 32768) n += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); out.w = w; out.h = h; out.hdr = btoa(n); out.exp = G.post.final.u.uExposure.value; out.sharp = G.post.final.u.uSharp.value; out.corner = G.post.final.u.uCorner.value;
        }
        return out;
      }, s);
      if (got.hdr) { fs.writeFileSync(`${s.dump}.hdr`, Buffer.from(got.hdr, 'base64')); delete got.hdr; fs.writeFileSync(`${s.dump}.json`, JSON.stringify(got)); }
      if (got.js) for (const k in got.js) if (/^k\d+$/.test(k)) { fs.writeFileSync(`${s.dump}-${k}.hdr`, Buffer.from(got.js[k], 'base64')); fs.writeFileSync(`${s.dump}-${k}.json`, JSON.stringify({ w: got.w, h: got.h, exp: got.exp })); delete got.js[k]; }
      console.log('js', JSON.stringify(got).slice(0, +(process.env.LONG ?? 3000)));
    }
    const f = `/tmp/${process.env.TAG ?? 'jetsedge'}-${files.length}-${s.name.replace(/\W+/g, '-')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f); was = s;
    console.log(s.name, ((Date.now() - t0) / 1000).toFixed(1), 's', JSON.stringify(await page.evaluate(() => { const i = window.__game.renderer.info.render, G = window.__game; return { calls: i.calls, tris: i.triangles, y: Math.round(G.flight.pos.y), film: G.takeoff.on, rain: G.scenery.rain, env: +(G.jet.scene.environmentIntensity ?? 0).toFixed(2), day: G.jet.day?.value?.toArray?.().map(v => +v.toFixed(2)), up: G.jet.shared?.uGround?.value?.toArray?.().map(v => +v.toFixed(2)), wet: +(G.jet.soak?.value ?? 0).toFixed(2), turning: !!G.scenery.turning }; })));
  }
} catch (e) { errors++; console.log('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); process.exit(errors ? 1 : 0);
