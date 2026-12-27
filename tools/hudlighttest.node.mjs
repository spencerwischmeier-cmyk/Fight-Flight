// The display's judgement, without a browser: how bright it is behind the words (src/glare.js), marks that give way to the page's
// own words (hud.give, faint), and a missile out of the picture: the arc's side and its word in ten staged cases, outside and
// from the seat; the carrier's and the submarine's marks.   node tools/hudlighttest.node.mjs
import * as THREE from 'three';
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, ok ? '' : more); };
// a canvas that remembers its arcs, words and paths
class Ctx {
  constructor() { this.m = [1, 0, 0, 1, 0, 0]; this.st = []; this.wipe(); Object.assign(this, { strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, font: '11px x' }); }
  wipe() { this.arcs = []; this.words = []; this.path = []; this.calls = 0; } clearRect() { this.wipe(); }
  save() { this.st.push([[...this.m], this.strokeStyle, this.fillStyle, this.lineWidth, this.globalAlpha, this.font]); } restore() { const s = this.st.pop(); if (s) [this.m, this.strokeStyle, this.fillStyle, this.lineWidth, this.globalAlpha, this.font] = s; }
  setTransform(...m) { this.m = m; } translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; } rotate(a) { const [A, B, C, D, E, F] = this.m, c = Math.cos(a), s = Math.sin(a); this.m = [A * c + C * s, B * c + D * s, C * c - A * s, D * c - B * s, E, F]; }
  scale() {} beginPath() { this.path = []; this.last = null; } moveTo(x, y) { const m = this.m; this.path.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); } lineTo(x, y) { this.moveTo(x, y); } closePath() {} rect() {} clip() {} fillRect() {} drawImage() {}
  quadraticCurveTo() {}
  arc(x, y, r, a, b) { this.last = [x, y, r, a, b]; } stroke() { this.calls++; if (this.last) this.arcs.push([...this.last, this.strokeStyle, this.lineWidth, this.globalAlpha]); } fill() { this.calls++; }
  fillText(t, x, y) { this.calls++; const m = this.m; this.words.push({ t: String(t), x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5], ink: this.fillStyle, a: this.globalAlpha }); } strokeText() { this.calls++; this.edge = [this.strokeStyle, this.lineWidth]; }
}
globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const { Atmosphere } = await import('../src/atmosphere.js'), S = await import('../src/sky.js'), { gradeFor } = await import('../src/grade.js'), G = await import('../src/glare.js');
const { Hud } = await import('../src/hud.js'), { PLAYER_TARGET } = await import('../src/combat.js'), { game, on, emit } = await import('../src/game.js'), { Flight } = await import('../src/flight.js'), { installPartMarks } = await import('../src/marks.js');

// ---- how bright it is
const atmo = new Atmosphere({}), skies = { dusk: S.duskFrom(atmo), ...S.SKIES }, expo = { value: 0.5 }, world = { c: 0, cloudAt() { return this.c; } };
const lit = { atmo, world, post: { final: { u: { uExposure: expo } } }, scenery: {} }, cam = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000), gl = new G.Glare(lit);
const under = (sky, { pitch = 0, off = 90, alt = 900, cloud = 0 } = {}) => { atmo.use(sky, skies[sky]); expo.value = gradeFor(sky).exposure; world.c = cloud; cam.position.set(0, alt, 0); cam.rotation.set(pitch * Math.PI / 180, -(atmo.sunAzimuth + off * Math.PI / 180), 0, 'YXZ'); cam.updateMatrixWorld(); return Math.max(...G.SPOTS.map(s => gl.at(cam, ...s))); };
{
  const inMist = under('mist', { cloud: 1, alt: 130 }), noonCloud = under('noon', { cloud: 1 }), high = under('dusk', { pitch: 25 }), night = under('night');
  check('inside sea mist and in white cloud at noon: a dark edge', G.stepOf(inMist) >= 2 && G.stepOf(noonCloud) === 3, `${inMist} ${noonCloud}`);
  check('looking up into a dusk sky: as it always was', G.stepOf(high) === 0, high);
  gl.level = 0; gl.t = 0; gl.low = 0; atmo.use('night', skies.night); world.c = 1; let top = 0; for (let t = 0; t < 5; t += 1 / 60) top = Math.max(top, gl.look(cam, t)); check('night: nothing changes, even in cloud', top === 0, top);
  atmo.use('noon', skies.noon); let n = 0, upAt = 0, was = 0; for (let t = 5; t < 9; t += 1 / 60) { const l = gl.look(cam, t); if (l !== was) { n++; was = l; upAt = t; } }
  check('into a white cloud: there within half a second, and then still', was === 3 && upAt < 5.6 && n <= 3, `${was} ${upAt} ${n}`);
  world.c = 0; cam.rotation.set(0.5, 0, 0, 'YXZ'); cam.updateMatrixWorld(); let first = 0; for (let t = 9; t < 24; t += 1 / 60) { const l = gl.look(cam, t); if (l !== was) { first ||= t; was = l; } }
  check('out of it: slowly, a step at a time', first > 11 && was <= 1, `${first} ${was}`);
  const t0 = performance.now(); for (let i = 0; i < 3000; i++) gl.at(cam, 0.2, 0.2); const ms = (performance.now() - t0) / 3000; check('one look costs next to nothing (ten a second)', ms < 0.2, ms); console.log('  one look', ms.toFixed(4), 'ms');
}

// ---- marks that give way
const ctx = new Ctx(), canvas = { clientWidth: 844, clientHeight: 390, width: 844, height: 390, getContext: () => ctx }, hud = new Hud(canvas); hud.resize();
hud.plates = [[13, 13, 236, 80], [13, 84, 206, 136], [505, 13, 667, 64], [674, 13, 830, 61]];
{
  const free = hud.give(400, 200, 30, 35, -8); check('a mark in the clear stays where it is', free.ok && !free.moved && free.x === 400);
  let ok = true, far = 0; for (let x = 20; x < 830; x += 13) for (let y = 10; y < 150; y += 7) { const q = hud.give(x, y, 30, 35, -8); if (!q.ok) continue; if (hud.faint(q.x, q.y - 21.5, 30, 13.5)) ok = false; far = Math.max(far, Math.hypot(q.x - x, q.y - y)); }
  check('one behind the readouts slides clear of all of them, never far', ok && far < 175, far);
  const b = hud.give(660, 39, 30, 35, -8), bx = b.x, by = b.y; check('the base mark behind the goal comes out under it', b.ok && by > 64 && Math.abs(bx - 660) < 1, `${bx} ${by}`);
}

// ---- a missile out of the picture, ten cases, outside and from the seat
const flight = new Flight({ pitch: 0 }); flight.pos.set(0, 2600, 0); flight.heading = 0.7; flight.pitch = 0; flight.bank = 0; flight.speed = 270; flight._sync();
const player = { pos: flight.pos, vel: flight.forward.clone().multiplyScalar(270), fwd: flight.forward, damage: 0, dead: false }, combat = { player, enemies: [], friends: [], missiles: [], target: null, now: 1, lock: 0, friendsUp: 0 };
const eye = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000), local = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
Object.assign(game, { combat, flight }); installPartMarks(game, { label: (g, t, x, y) => g.fillText(t, x, y) });
const look = seat => { eye.quaternion.copy(flight.quat); eye.position.copy(seat ? flight.pos : local(0, 5, -22)); eye.updateMatrixWorld(true); hud.view = seat ? 'cockpit' : 'chase'; hud.draw(combat, eye, flight, 1.05, seat); emit('hud', hud, eye, 1.05); };
const CASES = [ // name, right, up, ahead, where the arc's middle must be (degrees, 0 right, 90 the foot), the word
  ['dead astern', 0, 0, -1500, 90, 'BEHIND'], ['dead astern, a hair left', -6, 3, -1500, 90, 'BEHIND'], ['astern, a hair right', 6, -3, -1500, 90, 'BEHIND'], ['behind and left', -1000, 0, -1000, 135, null], ['behind and right', 1000, 100, -1000, 42, null],
  ['abeam left', -1500, 0, 0, 180, ''], ['abeam right', 1500, 0, 0, 0, ''], ['straight below', 0, -1400, 60, 90, 'BELOW'], ['straight above', 0, 1400, 60, -90, 'ABOVE'], ['behind and below', 0, -600, -1200, 90, 'BEHIND'],
];
for (const seat of [false, true]) {
  const wrong = [];
  for (const [name, x, y, z, deg, word] of CASES) {
    combat.missiles = [{ alive: true, target: PLAYER_TARGET, pos: local(x, y, z), vel: new THREE.Vector3() }];
    look(seat);
    const arc = ctx.arcs.find(a => a[5] === '#ff5c4d' && Math.abs(a[2] - 156) < 0.5), mid = arc && (arc[3] + arc[4]) / 2 * 180 / Math.PI, d = arc ? Math.abs(((mid - deg + 540) % 360) - 180) : 999, said = ctx.words.filter(w => /^(BEHIND|BELOW|ABOVE)$/.test(w.t)).map(w => w.t).join();
    const foot = arc ? arc[1] + arc[2] * Math.max(Math.sin(arc[3]), Math.sin((arc[3] + arc[4]) / 2)) : 0, S = hud.radar;
    if (d > 9 || (word !== null && said !== word) || (!seat && foot > S.y - S.r - 4 && Math.abs(Math.cos(mid / 57.3)) < 0.35)) wrong.push(`${name}: ${mid?.toFixed(0)} "${said}" foot ${foot.toFixed(0)}`);
    if (hud.word !== 'MISSILE') wrong.push(`${name}: no word`);
  }
  check(`ten missiles out of the picture, ${seat ? 'from the seat' : 'from outside'}: the side, the word, clear of the radar`, !wrong.length, wrong.join(' | '));
}
{ // upright: over the radio's words, not through them
  const W0 = hud.w, H0 = hud.h, keep = hud.plates; hud.w = 390; hud.h = 844; hud.plates = [[20, 570, 370, 606]];
  const down = hud._lift(Math.PI / 2, 156, false), side = hud._lift(0, 156, false); hud.plates = []; const none = hud._lift(Math.PI / 2, 156, false); hud.w = W0; hud.h = H0; hud.plates = keep;
  check('upright: the arc at the foot stays above the radio, and is not moved when nobody speaks', 422 + 156 - down <= 570 - 10 && side === 0 && none === 0, `${down} ${side} ${none}`);
}
combat.missiles = [];

// ---- guns at the player (src/warning.js): places kept apart, forgotten, bright at first, and only rounds at him
{
  const { newGuns, GUNS } = await import('../src/warning.js'), q = newGuns(THREE.Vector3), me = new THREE.Vector3(0, 1000, 0), v = (x, y, z) => new THREE.Vector3(x, y, z), live = now => q.spots.filter(s => now >= s.t && now - s.t < GUNS.hold).length;
  q.at(v(-900, 1000, 0), me, 5); q.at(v(-880, 1050, 100), me, 5.5); const one = live(5.6); q.at(v(900, 800, 200), me, 6); q.at(v(0, 1000, 900), me, 6.4); const three = live(6.4);
  check('guns: a box of bombers is one place, three sides are three', one === 1 && three === 3, `${one} ${three}`);
  check('guns: bright at first, then plain, then forgotten', q.fresh(6.4) && !q.fresh(8) && live(8.1) === 0);
  q.at(v(0, 1000, 900), me, 9); const same = q.fresh(9); q.at(v(0, 1000, 900), me, 25); const anew = q.fresh(25.1); q.at(v(0, 1000, 900), me, 1); check('guns: a pause of two seconds is the same spell, sixteen a new one; and a new sortie starts clean', !same && anew && q.fresh(1.1) && live(1.1) === 1, `${same} ${anew} ${live(1.1)}`);
  // ships all round him, for a long time: each place is shown, then known, and comes back for a moment when he is hit from there
  const w = newGuns(THREE.Vector3), at = [v(-900, 900, 0), v(900, 900, 0)]; let up = 0, all = 0, back = 0; w.at(at[0], me, 99.9);
  for (let i = 0; i < 1200; i++) { const now = 100 + i / 20; if (i % 10 === 0) w.at(at[i / 10 % 2], me, now); const n = w.spots.filter(q => w.seen(q, now) > 0).length; all++; if (n) up++; if (i > 200 && i < 600 && n) back++; if (i > 600 && i % 8 === 0) w.hit(now); }
  check('guns: a place is known after a few seconds, and stays quiet while he is not hit', back === 0, back); check('guns: under steady fire the dashes are up less than half of the time', up / all > 0.1 && up / all < 0.45, (up / all).toFixed(2));
}

// ---- the carrier and the submarine
{
  const at = local(300, 0, 6000); at.y = 0; game.carrier = { on: true, pos: at, heading: 1.2, name: 'Morrow' }; look(false);
  const w = ctx.words.find(w => w.t === 'MORROW'); check('the carrier: her name in blue and how far', w?.ink === '#7fc4ff' && ctx.words.some(q => q.t === '3.5' || q.t === '3.6' || q.t === '3.4'), ctx.words.map(q => q.t).join());
  const n0 = ctx.calls; game.carrier.on = false; look(false); check('...and nothing when she is not there', !ctx.words.some(q => q.t === 'MORROW')); console.log('  the carrier costs', n0 - ctx.calls, 'canvas calls');
  combat.submarine = { C: combat, slots: [], S: { name: 'x', say: {} }, health: 1, busy: true, under: true, st: 'deep', goal: local(-800, 0, 2500), pos: local(0, 0, 3000) }; const n1 = ctx.calls; look(false); const deep = ctx.arcs.filter(a => a[5] === '#9fd8d0'); check('a submarine under water: a soft ring on the radar where it will come up', deep.length === 1 && Math.hypot(deep[0][0] - hud.radar.x, deep[0][1] - hud.radar.y) < hud.radar.r, deep.length);
  console.log('  the ring costs', ctx.calls - n1, 'canvas calls'); combat.submarine.under = false; look(false); check('...gone once it is up', !ctx.arcs.some(a => a[5] === '#9fd8d0'));
}
// ---- the inks
{
  hud.glare = { look: () => 3, level: 3 }; look(false); const dark = ctx.edge.join(); hud.glare = { look: () => 0, level: 0 }; look(false); const soft = ctx.edge.join();
  check('on white the edge is darker and wider, and back again', (([a, b], [c, d]) => a > 0.8 && c < 0.55 && b > d)(...[dark, soft].map(t => { const m = /([\d.]+)\),([\d.]+)/.exec(t); return [+m[1], +m[2]]; })), `${dark} ${soft}`);
}
{ // a landing in sea mist: nobody draws the display, and the signs' edge still goes dark
  let told = 0; atmo.use('mist', skies.mist); expo.value = gradeFor('mist').exposure; world.c = 1; gl.fixed = null; gl.level = 0; gl.t = 0; lit.hud = { lit() { told++; } };
  G.inkFor(0); emit('camera', cam); const before = G.EDGE; lit.landing = { on: true }; const real = performance.now, t = performance.now(); let k = 0; performance.now = () => t + 200 * ++k; for (let i = 0; i < 12; i++) emit('camera', cam); performance.now = real;
  check('landing in mist: the signs get the dark edge too, and only while landing', before !== G.EDGE && gl.level >= 2 && told === 12, `${gl.level} ${told}`);
}
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
