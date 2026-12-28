// The bosses as he sees them, on the real page (docs/BOSSES.md): from 12 km, 4 km, 800 m and from right under them, in their film, in their great blow and in their end. The game flies itself frame by
// frame by our own clock, as in tools/killreal.chrome.mjs, whose kit and runner these are.
//   /home/claude/run/shot.sh 280 env W=844 H=390 node tools/bossreal.chrome.mjs [names, or name*] ...      shots/bossreal.jpg, written again after every fourth picture. COLS; DRY=1 (no browser: does it run?)
//   K.page(name): the page as it is, with the display and the words over the picture; K.pic(name): the picture alone. K.off(metres, bearing off its bow, metres above it): his jet there, looking at it
import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawnSync } from 'child_process';
const root = process.env.ROOT ?? path.resolve(import.meta.dirname, '..'), t0 = Date.now(), w = +(process.env.W ?? 844), h = +(process.env.H ?? 390), DRY = !!process.env.DRY, say = (...a) => console.log(`${Math.round((Date.now() - t0) / 1000)} s`, ...a);
const KIT = `
  const f = G.flight, V = THREE.Vector3, C = G.combat, P = C.player, K = { O: [25600, 1500, 38400] };
  K.at = (x, y, z, h = 0, v = 260) => { f.levelOut?.(); f.pos.set(x, y, z); f.heading = h * Math.PI / 180; f.pitch = f.bank = 0; f._sync?.(); f.path?.copy(f.forward); f.speed = v; P.pos.copy(f.pos); P.vel.copy(f.forward).multiplyScalar(v); };
  K.clean = () => { for (const q of C.enemies) { C._clear?.(q); q.alive = false; q.sink = 0; q.wreck = false; q.fall = 0; } C._sweep?.(); for (const L of [C.bits, C.missiles, C.parts]) for (const b of L) b.alive = false; for (const T of [C.ribbons, C.trails]) for (const r of T.items) { r.used = r.open = false; r.dirty = true; } for (const s of C.jet.moment?.blasts ?? []) s.born = -9, s.seed = -1; C.ends.force = ''; C.target = null; K.see = null; P.damage = 0; P.dead = false; P.invuln = 1e9; G.world.reset = true; let a = 7; Math.random = () => (a = (a * 16807) % 2147483647) / 2147483647; };
  K.foe = (kind, ahead, aside = 0, up = 0, v = 240) => { const e = C.spawn(1, { kind, hold: 99 })[0]; e.pos.copy(f.pos).addScaledVector(f.forward, ahead).add(new V(aside, up, 0)); e.fwd.copy(f.forward); e.speed = v; e.vel.copy(e.fwd).multiplyScalar(v); e.dist = ahead; C.target = e; e.k = { ...e.k, evade: false, flareAt: 0, spoof: 0 }; e.holdCourse = true; e.hp = Math.min(e.hp, 45); return K.e = e; };          // (it flies straight on: he is after the picture, not the chase)
  K.shoot = e => { const r = new V(1, 0, 0).applyQuaternion(f.quat); C._launch(f.pos.clone().addScaledVector(r, 4).add(new V(0, -1.5, 0)), f.forward.clone(), 330, e, true); return C.missiles.find(m => m.alive && m.target === e); };
  K.go = async s => { await TICK(Math.max(1, Math.round(s * 60)), 0, 6); };          // (its last frames are drawn: what is built up from frame to frame, the clouds above all, was squares and crosses, and black specks on the jet)
  K.until = async (test, s) => { for (let i = 0; i < s * 60; i++) { if (test()) return i / 60; await TICK(1, 0); } return -1; };
  K.eye = (where, at, fov = 45) => { K.see = where && { where, at, fov }; };
  K.pic = async name => { await TICK(1, 2); await SHOT(name); };
  G.rig.__up ??= G.rig.update.bind(G.rig); G.rig.update = (...a) => { const r = G.rig.__up(...a), s = K.see, M = G.camera; if (s) { const p = s.where(), [b, u, i] = s.at, e = s.along?.() ?? null; if (e) { const x = -e.z, z = e.x; M.position.set(p.x - e.x * b + x * i, p.y + u, p.z - e.z * b + z * i); } else M.position.set(p.x + i, p.y + u, p.z + b); M.up.set(0, 1, 0); M.lookAt(p.x, p.y, p.z); M.fov = s.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
  K.page = async name => { await TICK(1, 2); if (window.__page) await window.__page(name); };
  K.hold = async s => { await TICK(Math.max(1, Math.round(s * 60)), 0, 6); };
  // his jet so many metres off the ship's middle, at this bearing off its bow (0: before it), so many metres above it, looking at it
  K.off = (F, d, b, up, aside = 0) => { const h = F.heading + b * Math.PI / 180, x = F.pos.x - Math.sin(h) * d, z = F.pos.z - Math.cos(h) * d, y = F.pos.y + up; K.at(x, y, z, 0, 230); f.heading = Math.atan2(x - F.pos.x, z - F.pos.z) + aside * Math.PI / 180; f.pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(-up, d))); f._sync?.(); f.path?.copy(f.forward); P.pos.copy(f.pos); P.vel.copy(f.forward).multiplyScalar(230); G.rig.started = false; G.world.reset = true; };
`;

// from where he sees it: [metres off, bearing off its bow, above it, aside]
const VIEWS = { far: [12000, 60, 0], mid: [4000, 50, 60], near: [1100, 60, 90], under: [420, 20, -230] };
const views = (who, o, list = Object.keys(VIEWS), sky = 'storm', high = 2300) => [sky, `K.clean(); G.boss?.clear?.(); C.fortress.clear?.(); C.cruiser.clear?.(); C.submarine.clear?.(); P.invuln = 1e9; K.at(K.O[0], ${high}, K.O[2]); if (G.scenery.storm) G.scenery.storm.next = 1e9; G.boss && (G.boss.films = false);
  ${who}; const F = K.F; for (let i = 0; i < 30; i++) await TICK(1, 0); for (const [n, a] of ${JSON.stringify(list.map(n => [n, VIEWS[n]]))}) { P.invuln = 1e9; K.off(F, ...a); await K.go(0.5); K.off(F, ...a); await K.go(0.12); await K.page('${o}-' + n); }`];
const WHARF = `K.F = C.spawnFortress({ x: K.O[0], y: 2300, z: K.O[2] - 6000, heading: 60, calm: true, radio: false })`;
// the Long Night over the cold north, at night, under the lights: off Candle Bay, where her mission meets her
const NIGHTAT = `G.boss.clear(); C.fortress.clear?.(); const N = [55500, 2700, 17600]; K.at(N[0], 2700, N[2] + 5000); P.invuln = 1e9; const F = C.spawnLongNight({ x: N[0], y: 2700, z: N[2], heading: 70, calm: true, radio: false, opens: Infinity }); F.height = 2700;`;
const lnviews = { far: [12000, 70, -200], mid: [4000, 60, -60], near: [1000, 70, -30], under: [420, 15, -210], over: [700, 140, 160] };
// what it costs: the calls and the triangles of a frame with it in the picture, and of the same frame without it
const cost = (who, name) => `{ const count = async () => { const i = G.renderer.info; i.autoReset = false; i.reset(); await TICK(1, 2); const r = [i.render.calls, i.render.triangles]; i.autoReset = true; return r; }; const a = await count(), F2 = K.F ?? F, vis = F2.meshes.map(m => m.visible), d = F2.draw; F2.draw = () => { for (const m of F2.meshes) m.visible = false; }; const g = F2.glow; F2.glow = () => {}; const L = G.boss.look; const lay = L.lay; L.lay = () => { for (const m of L.all) m.visible = false; }; const b = await count(); F2.draw = d; F2.glow = g; L.lay = lay; SAY('${name}: with it', a.join(' calls, '), 'triangles; without', b.join(' calls, '), '; so it is', a[0] - b[0], 'calls (over two frames),', a[1] - b[1], 'triangles'); }`;
const SCENES = {
  cost: ['storm', `K.clean(); G.boss?.clear?.(); G.boss.films = false; ${WHARF}; for (let i = 0; i < 20; i++) await TICK(1, 0); K.off(K.F, 1100, 60, 90); await K.go(0.5); ${cost('', 'the Nightwharf at 1,100 m')} K.off(K.F, 6000, 60, 90); await K.go(0.4); ${cost('', 'at 6,000 m')} G.boss.clear(); C.fortress.clear();`],
  costln: ['night', `K.F = null; G.boss.films = false; ${NIGHTAT} for (let i = 0; i < 20; i++) await TICK(1, 0); K.off(F, 1100, 60, 0); await K.go(0.5); ${cost('', 'the Long Night at 1,100 m')} F.unfold(); await K.go(2); K.off(F, 900, 60, 0); await K.go(0.4); ${cost('', 'open, at 900 m')}`],
  ln: ['night', `K.clean(); G.boss.films = false; ${NIGHTAT} for (let i = 0; i < 30; i++) await TICK(1, 0); for (const [n, a] of ${JSON.stringify(Object.entries(lnviews))}) { P.invuln = 1e9; K.off(F, ...a); await K.go(0.5); K.off(F, ...a); await K.go(0.15); await K.page('ln-' + n); }`],
  lnfilm: ['night', `K.clean(); ${NIGHTAT} F.pos.y = 3600; K.off(F, 6500, 60, -900); K.at(f.pos.x, 2700, f.pos.z, f.heading * 57.3); for (let i = 0; i < 20; i++) await TICK(1, 0); G.boss.films = true; G.boss.seen.clear(); G.store.set('boss-longnight', '0'); G.boss.raise({ id: 'longnight', name: 'The Long Night', line: 'The Commodore is aboard', F, film: true }); let was = 0; for (const s of [0.8, 3.4, 4.8, 7.6]) { await K.go(s - was); was = s; await K.page('lnfilm-' + s); }`],
  lnblow: ['night', `K.clean(); G.boss.films = false; ${NIGHTAT} for (let i = 0; i < 20; i++) await TICK(1, 0); const at = () => K.off(F, 1500, 80, 60); at(); await K.go(0.3); at(); G.boss.blow({ wait: 4.6 }); await K.go(3.2); await K.page('lnblow-3.2'); at(); await K.go(2.6); await K.page('lnblow-sweep1'); await K.go(1.2); await K.page('lnblow-sweep2'); await K.go(1.3); await K.page('lnblow-sweep3');`],
  lnopen: ['night', `K.clean(); G.boss.films = false; ${NIGHTAT} for (let i = 0; i < 20; i++) await TICK(1, 0); for (const i of [0, 2, 10, 11, 14]) F.lose(F.slots[i], 'gun'); F.unfold(); await K.go(3); K.off(F, 1100, 65, 20); await K.go(0.3); await K.page('lnopen-1100'); K.off(F, 420, 80, 10); await K.go(0.2); await K.page('lnopen-420');`],
  lnend: ['night', `K.clean(); G.boss.films = false; ${NIGHTAT} F.pos.y = 1500; F.height = 1500; for (let i = 0; i < 20; i++) await TICK(1, 0); F.unfold(); await K.go(2.5); F.lose(F.slots.at(-1), 'gun'); const see = () => K.off(F, 1300, 75, 100); see(); let was = 0; for (const s of [1.9, 5, 9, 13, 20, 29, 32]) { await K.go(s - was - 0.25); see(); await K.go(0.25); was = s; await K.page('lnend-' + s); }`],
  wharf: views(WHARF, 'wharf'),
  // the film of its coming, at these seconds of it
  wharffilm: ['storm', `K.clean(); G.boss?.clear?.(); C.fortress.clear?.(); P.invuln = 1e9; K.at(K.O[0], 2300, K.O[2]); const F = C.spawnFortress({ x: K.O[0] + 900, y: 1900, z: K.O[2] - 5200, heading: 75, calm: true, radio: false }); F.height = 2250; for (let i = 0; i < 20; i++) await TICK(1, 0); G.boss.films = true; G.boss.seen.clear(); G.store.set('boss-nightwharf', '0'); G.boss.raise({ id: 'nightwharf', F, film: true }); let was = 0; for (const s of [0.7, 2.6, 4.2, 6.6]) { await K.go(s - was); was = s; await K.page('wharffilm-' + s); }`],
  // its great blow: gathering, fixed on him, fired
  wharfblow: ['storm', `K.clean(); G.boss?.clear?.(); C.fortress.clear?.(); P.invuln = 1e9; K.at(K.O[0], 2300, K.O[2]); const F = C.spawnFortress({ x: K.O[0], y: 2300, z: K.O[2] - 6000, heading: 60, calm: true, radio: false }); G.boss.films = false; for (let i = 0; i < 20; i++) await TICK(1, 0); K.off(F, 2300, 24, 40); await K.go(0.3); K.off(F, 2300, 24, 40); G.boss.gap = 0; G.boss.blow({ wait: 4.6 }); await K.go(2.2); await K.page('wharfblow-2.2'); await K.go(1.7); await K.page('wharfblow-3.9'); await K.go(0.78); await K.page('wharfblow-fired'); await K.go(0.35); await K.page('wharfblow-after');`],
  wharfend: ['storm', `K.clean(); G.boss?.clear?.(); C.fortress.clear?.(); P.invuln = 1e9; const F = C.spawnFortress({ x: K.O[0], y: 1300, z: K.O[2] - 6000, heading: 60, calm: true, radio: false }); G.boss.films = false; for (let i = 0; i < 20; i++) await TICK(1, 0); for (const e of F.slots) if (e.fort.kind === 'engine' && e.fort.at[0] < 0) F.lose(e, 'gun'); await K.go(2); F.unfold(); await K.go(0.3); F.lose(F.slots.at(-1), 'gun'); const see = () => { K.off(F, 1500, 70, 200); }; see(); let was = 0; for (const s of [2.5, 5.5, 12, 19.6, 21]) { await K.go(s - was - 0.2); see(); await K.go(0.2); was = s; await K.page('wharfend-' + s); }`],
};
const want = process.argv.slice(2), has = q => Object.keys(SCENES).filter(n => q === n || (q.endsWith('*') && n.startsWith(q.slice(0, -1)))), names = want.length ? [...new Set(want.flatMap(has))] : Object.keys(SCENES);          // (in the order asked for)
const BEGIN = `G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.convoys = false;`;

if (DRY) {
  const { openPage, frame } = await import('./wholepage.mjs'); const { doc } = openPage('http://localhost/index.html?nosw=1&nowarm=1&takeoff=0', {}); let bad = 0; const err = console.error; console.error = (...a) => { bad++; say('ERROR', a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); }; console.warn = () => {}; void err;
  await import(root + '/src/main.js'); for (let i = 0; i < 3000 && !doc.body.classList.contains('ready'); i++) await frame();
  const G = globalThis.__game, THREE = await import('three'), run = new (Object.getPrototypeOf(async () => {}).constructor)('G', 'THREE', 'TICK', 'SHOT', 'SAY', 'WHAT', KIT + 'globalThis.K = K; for (const [n, does] of WHAT) { try { await (new (Object.getPrototypeOf(async () => {}).constructor)("K", "G", "C", "f", "P", "V", "TICK", "SAY", does))(K, G, C, f, P, V, TICK, SAY); } catch (e) { console.error(n, e); } }');
  const tick = async (n, lit) => { for (let i = 0; i < n + (lit ? 1 : 0); i++) await frame(); };
  await new Function('G', 'C', BEGIN)(G, G.combat); await tick(20);
  const shot = async name => { const M = G.camera, e = globalThis.K.e, q = e?.pos.clone().project(M); say(name.padEnd(18), G.combat.world.cloudAt(M.position.x, M.position.y, M.position.z) > 0.05 ? 'IN A CLOUD' : '', e ? `${e.kind} ${e.alive ? 'alive' : 'down ' + e.end} ${e.pos.distanceTo(M.position).toFixed(0)} m from the eye, in the picture at ${q.x.toFixed(2)}, ${q.y.toFixed(2)}${q.z > 1 ? ' BEHIND' : ''}, ${e.pos.y.toFixed(0)} m up; the jet ${G.flight.pos.y.toFixed(0)}` : ''); };
  await run(G, THREE, tick, shot, say, names.map(n => [n, SCENES[n][1]])); say(bad ? `${bad} errors` : 'no errors'); process.exit(bad ? 1 : 0);
}

const { default: puppeteer } = await import('puppeteer-core');
const OUT = process.env.OUT ?? 'shots/bossreal'; fs.mkdirSync(OUT, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'text/javascript' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const files = []; let errors = 0;
const sheet = () => files.length && spawnSync('python3', ['-c', `import sys\nfrom PIL import Image, ImageDraw\nf = [Image.open(x) for x in sys.argv[2:]]\nw, h = f[0].size; C = ${+(process.env.COLS ?? 2)}\ns = Image.new('RGB', (w * C, h * -(-len(f) // C)))\nfor i, x in enumerate(f):\n    ImageDraw.Draw(x).text((5, 3), sys.argv[2 + i].split('/')[-1][:-4], fill=(255, 255, 255)); s.paste(x.resize((w, h)), (i % C * w, i // C * h))\ns.save(sys.argv[1], quality=88)`, OUT + '.jpg', ...files]);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage', '--hide-scrollbars'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h, deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; say('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/404|Failed to load/.test(t)) { errors++; say('[console error]', t.slice(0, 300)); } else if (t.startsWith('SAY ')) say(t.slice(4)); });
  await page.exposeFunction('__keep', (name, url) => { const file = `${OUT}/${name}.jpg`; fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); files.push(file); say(name); if (files.length % 4 === 0) sheet(); });
  await page.exposeFunction('__page', async name => { const file = `${OUT}/${name}.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 90 }); files.push(file); say(name); if (files.length % 4 === 0) sheet(); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? 'best'}&nowarm=1&takeoff=0&gov=${process.env.GOV ?? 0}`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 60000 }); say('ready');
  await page.evaluate(async (sky, begin, kit, crop) => {
    const G = window.__game, C = G.combat, B = await import('/src/burst-picture.js'), THREE = await import('three'), wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 400 && !B.READY.burst; i++) await wait(25);
    G.scenery.setHomeSky(sky); new Function('G', 'C', begin)(G, C);
    // our own clock: from here on a frame comes when it is asked for, and is drawn when it is wanted
    const raf = window.requestAnimationFrame.bind(window), R = G.renderer, real = R.render, dark = (s, c) => { if (window.K_SMALL && (R.getRenderTarget()?.width ?? 9e9) <= 256) return real.call(R, s, c); s?.updateMatrixWorld?.(); if (!c?.parent) c?.updateMatrixWorld?.(); }; window.K_REAL = real; let q = [], now = 0; window.requestAnimationFrame = f => q.push(f);
    await new Promise(r => raf(t => { now = t; raf(r); }));
    const TICK = window.__tick = async (n, lit, warm = 0) => { for (let i = 0; i < n + (lit ? 1 : 0); i++) { now += 1000 / 60; const l = q; q = []; R.render = (lit && i >= n - 1) || i >= n - warm ? real : dark; if (R.render === real) G.post?.table?.was.fill(NaN); for (const f of l) f(now); if (i % 8 === 7) await wait(0); } R.render = dark; };
    // (the table of colours, src/tone-table.js, is made anew for every frame that is drawn: it takes note of a change in a frame that is not, and would then never draw it)
    // a new sky draws things of its own as it comes: the picture its paint is lit by, the table of its colours. They are drawn once, so never while nothing is
    // drawn (round 22: noon with no light from its sky and dusk's colours: a ship was black in the shade and every cloud pink, and I took it for the game's fault)
    window.__sky = async s => { R.render = real; G.scenery.setHomeSky(s); for (let i = 0; i < 6; i++) await TICK(1, 1); await TICK(80, 0); for (let i = 0; i < 4; i++) await TICK(1, 1); };
    const SHOT = async name => { const D = R.domElement; if (!crop) { await window.__keep(name, D.toDataURL('image/jpeg', 0.92)); return; }
      const [cw, ch] = crop; const k = window.K_AT?.(); if (window.K_WHOLE) { const c = document.createElement('canvas'), q = Math.min(D.width / cw, D.height / ch); c.width = cw; c.height = ch; c.getContext('2d').drawImage(D, (D.width - cw * q) / 2, (D.height - ch * q) / 2, cw * q, ch * q, 0, 0, cw, ch); await window.__keep(name, c.toDataURL('image/jpeg', 0.93)); return; } const v = k ? k.clone().project(G.camera) : { x: 0, y: 0 }, c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = Math.max(0, Math.min(D.width - cw, (v.x * 0.5 + 0.5) * D.width - cw / 2)), y = Math.max(0, Math.min(D.height - ch, (0.5 - v.y * 0.5) * D.height - ch / 2));
      c.getContext('2d').drawImage(D, x, y, cw, ch, 0, 0, cw, ch); await window.__keep(name, c.toDataURL('image/jpeg', 0.93)); };
    window.__run = async does => { const A = Object.getPrototypeOf(async () => {}).constructor, SAY = (...a) => console.log('SAY', ...a); await new A('G', 'THREE', 'TICK', 'SHOT', 'SAY', 'A', kit + '\nawait (new A("K", "G", "C", "f", "P", "V", "TICK", "SAY", ' + JSON.stringify(does) + '))(K, G, C, f, P, V, TICK, SAY);')(G, THREE, TICK, SHOT, SAY, A); };
    await TICK(6, 2);
  }, SCENES[names[0]][0], BEGIN, KIT, process.env.CROP?.split('x').map(Number) ?? null); say('it flies');
  let sky = SCENES[names[0]][0];
  for (const n of names) {
    const [s, does] = SCENES[n]; try { if (s !== sky) await page.evaluate(async s => { await window.__sky(s); }, sky = s); await page.evaluate(d => window.__run(d), does); } catch (e) { errors++; say('FAIL', n, String(e).slice(0, 400)); }
  }
} catch (e) { errors++; say('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); say(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
