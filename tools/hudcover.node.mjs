// What lies over the enemy? A whole middling fight (the stand-in of pilotwatch.node.mjs), the real display drawn on a canvas that only remembers where each word stands, the page's own buttons, readouts and
// goal where index.html puts them, and the player's own jet as the camera behind it sees it. For the chosen target, and for every jet within three kilometres that is in the picture: how much of the time is it covered, by what?
// usage: node tools/hudcover.node.mjs [seconds, 150] [dice, 3] [normal|large] [844x390]      (WAVE=6: beginning with that wave)
import * as THREE from 'three';
const [secs = '150', dice = '3', size = 'normal', px = '844x390'] = process.argv.slice(2), [W, H] = px.split('x').map(Number), dt = 1 / 60;
const el = () => ({ hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, getAttribute() {}, addEventListener() {}, append() {}, appendChild() {}, querySelector: () => el(), querySelectorAll: () => [], getContext: () => new Words(), get firstChild() { return el(); }, get lastChild() { return el(); } });
class Words {
  constructor() { this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.list = []; this.f = '11px sans-serif'; this.globalAlpha = 1; this.textAlign = 'start'; }
  get font() { return this.f; } set font(v) { this.f = v; }
  save() { this.stack.push([[...this.m], this.f, this.globalAlpha, this.textAlign]); } restore() { const s = this.stack.pop(); if (s) [this.m, this.f, this.globalAlpha, this.textAlign] = s; }
  setTransform(...m) { this.m = m; } mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.mul(1, 0, 0, 1, x, y); } scale(x, y) { this.mul(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.mul(c, s, -s, c, 0, 0); }
  size() { return +(/(\d+(?:\.\d+)?)px/.exec(this.f)?.[1] ?? 11); } measureText(t) { return { width: String(t).length * this.size() * 0.56 }; }
  fillText(t, x, y) { if (this.globalAlpha < 0.2) return; const m = this.m, w = this.measureText(t).width, h = this.size(), l = this.textAlign === 'center' ? w / 2 : this.textAlign === 'right' || this.textAlign === 'end' ? w : 0, X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; this.list.push([X - l, Y - h * 0.4, X - l + w, Y + h * 0.4, String(t)]); }
  clearRect() { this.list.length = 0; } createLinearGradient() { return { addColorStop() {} }; } createRadialGradient() { return { addColorStop() {} }; }
}
for (const k of ['beginPath', 'moveTo', 'lineTo', 'closePath', 'rect', 'arc', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'roundRect', 'stroke', 'fill', 'clip', 'fillRect', 'strokeRect', 'setLineDash', 'drawImage', 'strokeText', 'putImageData']) Words.prototype[k] ??= () => {};
Object.assign(globalThis, { innerWidth: W, innerHeight: H, devicePixelRatio: 1 }); globalThis.document = { getElementById: () => el(), createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [] };
const { setup, pilot, seed } = await import('./pilotwatch.node.mjs'), { game, emit } = await import('../src/game.js'), { Hud } = await import('../src/hud.js'), { CameraRig } = await import('../src/flight.js');
seed(+dice); const F = setup('normal', [34149, 2000, 42500]), C = F.combat, f = F.flight, ctx = new Words(), canvas = { clientWidth: W, clientHeight: H, width: W, height: H, getContext: () => ctx }; let t = 0, said = null; const kept = {};
C.onEvent = (n, a, b, c) => emit(n, a, b, c);
Object.assign(game, { combat: C, flight: f, mode: 'free', params: new URLSearchParams(''), controls: { on: {}, pad: false, bind() {} }, store: { get: (k, d) => (k === 'missile-lesson' ? '6,6' : k === 'free-best' ? '5' : d), set() {} }, sound: { say() {}, play() {}, click() {}, beep() {} }, toast(text) { said = [text, t]; kept[text] = (kept[text] ?? 0) + 1; }, scenery: { base: { x: 36900, z: 27700 }, islands: [] } });
Object.defineProperties(game, { started: { get: () => true, configurable: true }, paused: { get: () => false, configurable: true }, time: { get: () => C.now, configurable: true } });
const hud = game.hud = new Hud(canvas); hud.resize?.(); hud.land = []; (await import('../src/arsenal.js')).install(game); if (size === 'large') hud.setSize?.('large');
const cam = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000), rig = new CameraRig(cam), v = new THREE.Vector3(), up = new THREE.Vector3(); rig.mode = 'chase'; rig.started = true;
C.reset(); C.enabled = true; C.waveTimer = 3.5; emit('begin', { mode: 'free' }); if (process.env.WAVE) C.wave = +process.env.WAVE - 1; const spoken = C.onToast; C.onToast = (text, k) => { said = [text, t]; kept[text] = (kept[text] ?? 0) + 1; };
// (the page over it, in the same places as hudlook.mjs sketches them: the six buttons, the readouts, the goal, the three at the top)
const big = size === 'large' ? 1.2 : 1, rounds = [[W - 60, H - 60, 44, 'Missile'], [W - 157, H - 57, 41, 'Boost'], [W - 243, H - 49, 33, 'Brake'], [W - 60, H - 139, 27, 'Flare'], [W - 157, H - 134, 27, 'Target'], [W - 243, H - 139, 27, 'Quartet'], [W / 2, H - 56, 48, 'radar'], [W - 45, 48, 28, 'pause'], [W - 115, 48, 28, 'view'], [W - 185, 48, 28, 'replay']], plates = [[16, 12, 330 * big, 72 * big, 'readouts'], [16, 76 * big, 280 * big, 146 * big, 'readouts'], [W - 440, 14, W - 218, 60, 'goal']];
const T = { target: 0, near: 0, by: {}, byNear: {}, words: 0, frames: 0, own: 0, most: 0 };
for (let i = 0; i < +secs * 60; i++) {
  pilot(F, 'fight'); f.update(dt, C.player.dead ? { ...F.inp, x: 0, y: 0 } : F.inp); if (f.shift.lengthSq() > 0) { C.shift(f.shift); rig.shift?.(f.shift); } C.update(dt, F.inp, t); t += dt; F.now = t; emit('tick', dt, F.inp, t);
  if (!process.env.OLD) rig.quarry = C.target?.alive && !C.player.dead ? C.target.pos : null; rig.update(dt, f, { ...F.inp, lookX: 0, lookY: 0, lookActive: false }, W / H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); C.render?.(cam);
  if (i % 4 || C.player.dead) continue;
  ctx.list.length = 0; hud.view = 'chase'; hud.goal = false; hud.marks = null; hud.draw(C, cam, f, t, false); emit('hud', hud, cam, t); T.frames++; T.words += ctx.list.length; T.most = Math.max(T.most, ctx.list.length);
  const focal = H / 2 / Math.tan(cam.fov * Math.PI / 360), at = p => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; return z < 1 ? null : [W / 2 + v.x / z * focal, H / 2 - v.y / z * focal, z]; }, me = at(f.pos), span = 9 / me[2] * focal; up.set(0, 1, 0).applyQuaternion(cam.quaternion);
  T.me = [Math.round(me[0]), Math.round(me[1]), +me[2].toFixed(1), Math.round(span)];
  for (const e of C.enemies) {
    if (!e.alive || e.ship || e.site) continue; const p = at(e.pos); if (!p || p[2] > 3000 || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue;
    const r = Math.max(5, 7 / p[2] * focal), isT = e === C.target, hits = new Set();
    for (const w of ctx.list) if (p[0] + r * 0.7 > w[0] && p[0] - r * 0.7 < w[2] && p[1] + r * 0.7 > w[1] && p[1] - r * 0.7 < w[3]) hits.add(w[4].replace(/[\d.,]+/g, '#'));
    for (const c of rounds) if (Math.hypot(p[0] - c[0], p[1] - c[1]) < c[2]) hits.add(`[${c[3]}]`);
    for (const c of plates) if (p[0] > c[0] && p[0] < c[2] && p[1] > c[1] && p[1] < c[3]) hits.add(`[${c[4]}]`);
    if (said && t - said[1] < 1.6 && !hud.word) { const w = said[0].length * 4.6 + 13; if (Math.abs(p[0] - W / 2) < w && p[1] > 47 && p[1] < 71) hits.add('[notice]'); }
    { const dx = p[0] - me[0], dy = p[1] - me[1], q = f.right.clone().applyQuaternion(cam.quaternion.clone().invert()), n = Math.hypot(q.x, q.y) || 1, c = q.x / n, s = -q.y / n; if (Math.abs(dx * c + dy * s) < span && Math.abs(-dx * s + dy * c) < span * 0.33) hits.add('[his own jet]'); }
    if (isT) { T.target++; for (const h of hits) T.by[h] = (T.by[h] ?? 0) + 1; if (hits.size) T.cover = (T.cover ?? 0) + 1; } else { T.near++; for (const h of hits) T.byNear[h] = (T.byNear[h] ?? 0) + 1; if (hits.size) T.coverNear = (T.coverNear ?? 0) + 1; }
  }
}
if (process.env.WHERE) console.log('fov', cam.fov.toFixed(1), 'his jet', JSON.stringify(T.me));
const list = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, c]) => `${k} ${(c / n * 100).toFixed(1)}%`).join(', ');
console.log(`${px} ${size}, ${secs} s, wave ${C.wave}: ${(T.words / T.frames).toFixed(1)} words on the display as a rule, ${T.most} at most`);
console.log(`the target, in the picture ${(T.target / T.frames * 100).toFixed(0)}% of the time, is covered ${((T.cover ?? 0) / T.target * 100).toFixed(1)}% of that: ${list(T.by, T.target)}`);
console.log(`the others within 3 km (${(T.near / T.frames).toFixed(1)} of them as a rule) ${((T.coverNear ?? 0) / T.near * 100).toFixed(1)}%: ${list(T.byNear, T.near)}`);
console.log('notices:', Object.entries(kept).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => `${k} ${n}`).join(' | '));
process.exit(0);
