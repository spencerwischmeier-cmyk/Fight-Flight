// A look at the display in the worst moments of a fight (tools/hudscenes.mjs), two ways.
//   node tools/hudlook.mjs [scene,scene] [chase,cockpit] [844x390,667x375,390x844]        no browser, two seconds: the real fight,
//     the real display (hud.js and everything that draws on it) on a stand-in canvas that writes an SVG, over a plain sky,
//     with the page's own readouts sketched in where index.html puts them -> shots/hud-<scene>.png, one sheet a scene
//   flock -w 300 /tmp/chrome.lock node tools/hudlook.mjs chrome [the same]                the real page -> shots/hudc-<scene>.png
// `large` sets Display size to Large; `white` puts a white sky behind it and the darkest edges on;
// `map` as a fourth word draws the big map up; `kill` stages two kills a moment before.
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { SCENES, PLACE } from './hudscenes.mjs';
fs.mkdirSync('shots', { recursive: true });
const args = process.argv.slice(2), chrome = args[0] === 'chrome'; if (chrome) args.shift();
const want = (args[0] || Object.keys(SCENES).join()).split(','), cams = (args[1] || 'chase,cockpit').split(','), sizes = (args[2] || '844x390,667x375,390x844').split(',').map(s => s.split('x').map(Number)), extra = args.slice(3);
const DEG = Math.PI / 180, sheets = {};
const sheet = (name, files) => { execFileSync('montage', [...files, '-tile', `${cams.length > 1 ? 2 : 3}x`, '-geometry', '+6+6', '-gravity', 'north', '-background', '#333', name]); console.log(name); };

if (!chrome) {
  // ---- a canvas that writes SVG
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  class Ctx {
    constructor() { this.out = []; this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.d = ''; this.n = 0; this.calls = 0; Object.assign(this, { strokeStyle: '#fff', fillStyle: '#fff', lineWidth: 1, globalAlpha: 1, font: '11px sans-serif', textAlign: 'center', textBaseline: 'middle', clipId: '' }); }
    save() { this.stack.push({ m: [...this.m], s: this.strokeStyle, f: this.fillStyle, w: this.lineWidth, a: this.globalAlpha, t: this._font, l: this.textAlign, b: this.textBaseline, c: this.clipId }); }
    restore() { const o = this.stack.pop(); if (o) Object.assign(this, { m: o.m, strokeStyle: o.s, fillStyle: o.f, lineWidth: o.w, globalAlpha: o.a, _font: o.t, textAlign: o.l, textBaseline: o.b, clipId: o.c }); }
    get font() { return this._font; } set font(f) { this._font = f; }          // (as a real canvas has it: src/hud-size.js puts its own in front)
    setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
    _mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
    translate(x, y) { this._mul(1, 0, 0, 1, x, y); } scale(x, y) { this._mul(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this._mul(c, s, -s, c, 0, 0); }
    P(x, y) { const m = this.m; return `${(m[0] * x + m[2] * y + m[4]).toFixed(1)} ${(m[1] * x + m[3] * y + m[5]).toFixed(1)}`; }
    beginPath() { this.d = ''; } moveTo(x, y) { this.d += `M${this.P(x, y)}`; } lineTo(x, y) { this.d += (this.d ? 'L' : 'M') + this.P(x, y); } closePath() { this.d += 'Z'; }
    rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
    arc(x, y, r, a, b, ccw) { if (b - a > 6.28) b = a + 6.28; const k = Math.max(6, Math.ceil(Math.abs(b - a) * 5)); for (let i = 0; i <= k; i++) { const t = a + (b - a) * i / k; this.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } }
    ellipse(x, y, rx, ry) { for (let i = 0; i <= 24; i++) this.lineTo(x + Math.cos(i / 24 * 6.283) * rx, y + Math.sin(i / 24 * 6.283) * ry); }
    quadraticCurveTo(a, b, x, y) { this.lineTo(x, y); }
    _w() { return this.lineWidth * Math.hypot(this.m[0], this.m[1]); } _c() { return `opacity="${this.globalAlpha}"${this.clipId ? ` clip-path="url(#${this.clipId})"` : ''}`; }
    stroke() { this.calls++; if (this.d) this.out.push(`<path d="${this.d}" fill="none" stroke="${this.strokeStyle}" stroke-width="${this._w().toFixed(2)}" ${this._c()}/>`); }
    fill() { this.calls++; if (this.d) this.out.push(`<path d="${this.d}" fill="${this.fillStyle}" ${this._c()}/>`); }
    clip() { this.clipId = `c${Ctx.id = (Ctx.id ?? 0) + 1}`; this.out.push(`<clipPath id="${this.clipId}"><path d="${this.d}"/></clipPath>`); }
    fillRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.fill(); this.d = d; } strokeRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.stroke(); this.d = d; }
    clearRect() { this.out = []; this.calls = 0; } setLineDash() {} drawImage(im, x, y, w, h) { const a = this.globalAlpha, f = this.fillStyle; this.calls++; this.fillStyle = 'rgba(168,186,140,0.5)'; this.beginPath(); this.arc(x + w / 2, y + h / 2, w * 0.33, 0, 7); this.fill(); this.fillStyle = f; this.globalAlpha = a; }
    measureText(t) { return { width: String(t).length * this._px() * 0.6 }; } _px() { return +(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 11); }
    _t(t, x, y, how) { this.calls++; const m = this.m, up = this.textBaseline === 'middle' ? this._px() * 0.35 : this.textBaseline === 'top' ? this._px() * 0.8 : 0; this.out.push(`<text transform="matrix(${m.join(' ')})" x="${x}" y="${y + up}" font-family="DejaVu Sans Condensed,Arial" font-size="${this._px()}" font-weight="${/^\d+/.exec(this.font)?.[0] ?? 400}" text-anchor="${{ left: 'start', right: 'end' }[this.textAlign] ?? 'middle'}" ${how} ${this._c()}>${esc(t)}</text>`); }
    fillText(t, x, y) { this._t(t, x, y, `fill="${this.fillStyle}"`); } strokeText(t, x, y) { this._t(t, x, y, `fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}"`); }
  }
  // ---- the game behind a stand-in page
  globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
  const el = () => ({ hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, kids: [], classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, getAttribute() {}, addEventListener() {}, append() {}, appendChild() {}, querySelector: () => el(), querySelectorAll: () => [], get firstChild() { return el(); }, get lastChild() { return el(); }, set innerHTML(v) {} });
  globalThis.document ??= { getElementById: () => el(), createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [] };
  const { Flight, CameraRig } = await import('../src/flight.js'), { Combat, PLAYER_TARGET } = await import('../src/combat.js'), { game, on, emit } = await import('../src/game.js'), { Hud } = await import('../src/hud.js');
  const { AIRFRAMES } = await import('../src/airframes.js').catch(() => ({}));
  const flight = new Flight({ pitch: 0 });
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
  combat.setEnabled(false); combat.onEvent = (n, a, b, c) => emit(n, a, b, c);
  Object.assign(game, { combat, flight, params: new URLSearchParams(''), controls: { on: {}, pad: false, bind() {} }, store: { get: (k, d) => d, set() {} }, sound: { say() {}, play() {}, click() {}, beep() {} }, toast() {} });
  Object.defineProperties(game, { started: { get: () => true, configurable: true }, paused: { get: () => false, configurable: true }, time: { get: () => combat.now, configurable: true } });
  const hudc = { clientWidth: 844, clientHeight: 390, width: 844, height: 390, getContext: () => ctx }, ctx = new Ctx(), hud = game.hud = new Hud(hudc);
  hud.land = [{ x: 27600, z: 33500, radius: 1500 }, { x: 22000, z: 36800, radius: 900 }];
  const isles = (await import('../src/island-shape.js')).ISLANDS ?? [];
  game.scenery = { islands: isles.map(i => ({ name: i.name, x: i.x, z: i.z, radius: i.size / 2 })) }; if (isles.length) hud.land = game.scenery.islands;
  (await import('../src/arsenal.js')).install(game);
  if (extra.includes('large')) hud.setSize?.('large');
  const white = extra.includes('white'); if (white) hud.glare.fixed = 3;          // (as in sea mist or over snow: src/glare.js)
  const camera = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000), rig = new CameraRig(camera), inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
  const FIRST_PANE = [[-0.262, -0.17, -1], [0.262, -0.17, -1], [0.245, 0.235, -1], [-0.245, 0.235, -1]];          // (a plate about as wide and as high as the first jet's from its eye)
  let gorgeIs = null;          // (the gorge is worked out only for the scenes in it: a second)
  const gorgeFor = async name => {
    if (!/hideout|gates/.test(name)) return null;
    if (gorgeIs) return gorgeIs;
    const { airMesh, publish } = await import('../src/gorge.js'), { buildIslands, heightAt } = await import('../src/island-shape.js'), all = buildIslands(), isl = all.find(i => i.kind === 'gorge'), G = (x, z) => heightAt(all, x, z);
    combat.ground = G; return gorgeIs = publish(isl, G, airMesh((x, z) => G(isl.x + x, isl.z + z)).falls);
  };
  for (const name of want) {
    const files = [];
    for (const [W, H] of sizes) for (const cam of cams) {
      hudc.clientWidth = globalThis.innerWidth = W; hudc.clientHeight = globalThis.innerHeight = H; hud.resize();
      combat.reset(); flight.pos.set(...PLACE.pos); flight.heading = PLACE.hdg * DEG; flight.pitch = 4 * DEG; flight.bank = -18 * DEG; flight.speed = 270; flight._sync(); flight.g = 2.4; flight.mach = 0.84; flight.path.copy(flight.forward).applyAxisAngle(flight.right, -2.2 * DEG);
      combat.update(1 / 60, inp, 10);
      Object.assign(combat.player, { damage: 12, flares: 3 }); combat.player.invuln = 0;
      let goal = null, radio = null, toast = null;
      const s = { combat, flight, hud, gorge: await gorgeFor(name), player: PLAYER_TARGET, up: new THREE.Vector3(0, 1, 0), local: (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos),
        friend: (at, aircraft, i) => { const [f] = combat.spawnFriends(1, aircraft ? { aircraft } : {}); if (f) { f.pos.copy(s.local(...at)); f.dist = f.pos.distanceTo(flight.pos); if (aircraft) f.name = `Lantern ${i + 1}`; } },
        goal: (a, b) => { goal = [a, b]; }, radio: (w, n, t) => { radio = [w, n, t]; }, toast: (t, k) => { toast = [t, k]; } };
      SCENES[name](s);
      camera.aspect = W / H; rig.mode = cam; rig.started = false; rig.update(1 / 60, flight, { ...inp, lookX: 0, lookY: 0, lookActive: false }, W / H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      hud.view = cam; hud.goal = true; hud.paneEye = cam === 'cockpit' ? new THREE.Vector3() : null; hud.pane = FIRST_PANE.map(p => new THREE.Vector3(...p)); hud.paneAt = null;
      if (cam === 'cockpit') { camera.position.copy(flight.pos); camera.quaternion.copy(flight.quat); camera.updateMatrixWorld(true); }
      const seat = cam === 'cockpit', look = t => { hud.draw(combat, camera, flight, t, seat); emit('hud', hud, camera, t); };
      look(10); s.after?.();
      if (extra.includes('kill')) { const [a, b] = combat.enemies.filter(e => e.alive && e.on && !e.fort && e !== combat.target); if (a) combat._kill(a, 'missile'); if (b) combat._kill(b, 'gun', combat.friends.find(f => f.alive)); }
      if (extra.includes('map')) { for (const m of combat.missiles) m.alive = false; hud.marks = [{ x: 29500, y: 0, z: 25500 }]; game.controls.on.map?.(true); } else hud.marks = null;
      look(10.02); for (let i = 0; i < 25; i++) emit('tick', 1 / 60); look(10.45);
      const calls = ctx.calls, dom = [], T = (x, y, px, t, c = '#f6ecda', an = 'start', w = 600) => dom.push(`<text x="${x}" y="${y}" font-size="${px}" font-weight="${w}" text-anchor="${an}" fill="${c}" font-family="DejaVu Sans Condensed,Arial">${esc(t)}</text>`);
      const tall = H > W, big = Math.min(46, Math.max(30, Math.min(W, H) * 0.085)), glass = seat, top = glass ? 24 : 76;
      // the page's own words, sketched where index.html puts them
      if (!glass) ['525', '8,530', '020'].slice(0, W <= 520 ? 2 : 3).forEach((t, i) => { T(16 + i * big * 2.35, 24, 10, ['SPEED', 'ALTITUDE', 'HEADING'][i], '#bbb'); T(16 + i * big * 2.35, 24 + big, big * 0.8, t, '#f6ecda', 'start', 300); });
      T(16, top + 14, 10, 'MISSILES 58   FLARES 3', '#bbb'); T(16, top + 32, 10, `DAMAGE ${combat.player.damage}%   KILLS 4`, '#bbb'); T(16, top + 50, 10, 'QUARTET 16', '#bbb');
      if (goal) { const gx = tall ? 16 : W - 180, gy = tall ? 176 : 24; T(gx, gy, 11, goal.join('  ').toUpperCase(), '#f6ecda', tall ? 'start' : 'end'); T(gx, gy + 14, 10, 'TIME 3:12  SCORE 1,450', '#bbb', tall ? 'start' : 'end'); }
      if (!tall) for (const [x, y, r] of [[W - 60, H - 60, 44], [W - 157, H - 57, 41], [W - 243, H - 49, 33], [W - 60, H - 139, 27], [W - 157, H - 134, 27], [W - 243, H - 139, 27]]) dom.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(16,20,28,.44)" stroke="rgba(246,236,218,.32)"/>`);
      else dom.push(`<rect x="150" y="644" width="224" height="184" fill="rgba(16,20,28,.3)"/>`);
      if (toast && !hud.word) { const y = tall ? 232 : 74, w = toast[0].length * 9 + 26; dom.push(`<rect x="${W / 2 - w / 2}" y="${y - 12}" width="${w}" height="24" rx="12" fill="rgba(16,20,28,.44)" stroke="#ffb45e"/>`); T(W / 2, y + 4, 11, toast[0].toUpperCase(), '#ffb45e', 'middle'); }
      if (radio) {
        const wide = tall ? W * 0.84 : Math.max(150, W / 2 - 0.43 * H - 16), per = Math.floor(wide / 6.3), rows = tall ? [] : [radio[1].toUpperCase()]; let r = tall ? `${radio[1].toUpperCase()}  ` : '';
        for (const w of radio[2].split(' ')) { if ((r + w).length > per) { rows.push(r); r = ''; } r += w + ' '; } rows.push(r);
        rows.forEach((r, i) => tall ? T(W / 2, H - 238 - (rows.length - 1 - i) * 16, 12.5, r, '#fff', 'middle', 400) : T(16, 155 + i * 15.6, i ? 12 : 10, r, i ? '#fff' : '#ff5c4d', 'start', i ? 400 : 600));
      }
      const svg = `shots/_h.svg`, file = `shots/_h-${name}-${W}-${cam}.png`;
      fs.writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${white ? '#cfd2d6' : '#3c5a80'}"/><stop offset=".5" stop-color="${white ? '#e6dcd8' : '#c9a98c'}"/><stop offset=".52" stop-color="#5a6f80"/><stop offset="1" stop-color="${white ? '#d9d4d2' : '#27384a'}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>${seat ? `<path d="${(() => { const c = hud._c; return `M${c[0]} ${c[1]}L${c[2]} ${c[3]}L${c[4]} ${c[5]}L${c[6]} ${c[7]}Z`; })()}" fill="rgba(60,160,110,.12)" stroke="#223"/>` : ''}${dom.join('')}${ctx.out.join('')}</svg>`);
      execFileSync('rsvg-convert', [svg, '-o', file]); files.push(file);
      sheets[`${name} ${W} ${cam}`] = calls;
    }
    sheet(`shots/hud-${name}${extra.length ? '-' + extra.join('-') : ''}.png`, files); files.forEach(f => fs.unlinkSync(f));
  }
  console.log('canvas calls a frame:', JSON.stringify(sheets));
  process.exit(0);
}

// ---- the real page
const { default: puppeteer } = await import('puppeteer-core'), { default: http } = await import('http');
const root = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => fs.readFile(path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(new URL(req.url, 'http://x').pathname)] ?? 'application/octet-stream' }); res.end(data); }));
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const page = await browser.newPage(), t0 = Date.now();
let errors = 0;
page.on('pageerror', e => { errors++; console.log('[pageerror]', String(e).slice(0, 500)); });
page.on('console', m => { if (m.type() === 'error' && !/GPU|fallback|404|ERR_/.test(m.text())) console.log('[console]', m.text().slice(0, 300)); });
await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&still=1&q=low`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction('window.__ready === true', { timeout: 100000 });
console.log('ready', Date.now() - t0, 'ms');
await page.addStyleTag({ content: '#toast{animation:none!important}#toast.show{opacity:1!important}.hud,.tools,.pads,.steer{transition:none!important}' });
for (const name of want) {
  const files = [];
  for (const [W, H] of sizes) for (const cam of cams) {
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    const boxes = await page.evaluate(async (name, cam, W, H, extra) => {
      const { SCENES, PLACE } = await import('/tools/hudscenes.mjs'), F = window.__flight, { combat, flight, game, rig, camera } = F, hud = game.hud, $ = id => document.getElementById(id);
      const base = { ui: true, w: W, h: H, cam, ...PLACE, pitch: 4, bank: -18, speed: 270, aoa: 2.2, g: 2.4, goal: true, damage: 12, q: 'low' };
      combat.reset(); F.still(base); combat.enabled = false;
      const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
      const V = flight.pos.constructor, s = { combat, flight, hud, player: window.__player ??= (await import('/src/combat.js')).PLAYER_TARGET, up: new V(0, 1, 0), local: (x, y, z) => new V(x, y, -z).applyQuaternion(flight.quat).add(flight.pos),
        friend: (at, aircraft, i) => { const [f] = combat.spawnFriends(1, aircraft ? { aircraft } : {}); if (f) { f.pos.copy(s.local(...at)); f.dist = f.pos.distanceTo(flight.pos); if (aircraft) f.name = `Lantern ${i + 1}`; } },
        goal: (a, b) => { const o = $('objective'); o.hidden = false; const g = o.querySelector('.goal'); g.innerHTML = `<span>${a}</span><b>${b}</b>`; },
        radio: (who, n, t) => F.sound.onSubtitle(who, n, t), toast: (t, k) => game.toast(t, k) };
      $('toast').classList.remove('show'); SCENES[name](s);
      const look = t => { hud.draw(combat, camera, flight, t, rig.mode === 'cockpit'); for (const fn of game.hudHooks ?? []) fn(); };
      const { emit } = await import('/src/game.js');
      hud.goal = true; look(10); s.after?.();
      if (extra.includes('kill')) { const [a, b] = combat.enemies.filter(e => e.alive && e.on && !e.fort && e !== combat.target); if (a) combat._kill(a, 'missile'); if (b) combat._kill(b, 'gun', combat.friends.find(f => f.alive)); }
      if (extra.includes('map')) { for (const m of combat.missiles) m.alive = false; hud.marks = [{ x: 29500, y: 0, z: 25500 }]; game.controls.on.map?.(true); } else hud.marks = null;
      F.combat.render?.(camera); F.draw?.();
      look(10.02); for (let i = 0; i < 25; i++) emit('tick', 1 / 60); look(10.45); emit('hud', hud, camera, 10.45);
      const at = id => { const e = typeof id === 'string' ? document.querySelector(id) : id; if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
      return { hud: at('#hud'), stat: at('#stat'), objective: at('#objective'), toast: at('#toast'), radio: at('#radio'), tools: at('.tools'), pads: at('.pads') };
    }, name, cam, W, H, extra);
    const file = `shots/_c-${name}-${W}-${cam}.png`;
    await page.screenshot({ path: file }); files.push(file);
    if (name === want[0]) console.log(cam, W, JSON.stringify(boxes));
  }
  sheet(`shots/hudc-${name}${extra.length ? '-' + extra.join('-') : ''}.png`, files); files.forEach(f => fs.unlinkSync(f));
}
console.log('page errors:', errors, 'in', Date.now() - t0, 'ms');
await browser.close(); server.close();
