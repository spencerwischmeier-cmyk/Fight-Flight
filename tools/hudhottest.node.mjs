// The display in a hot fight, in plain Node: one warning at a time and in one place, boxes of far things small, words that
// never lie on one another, a kill said where it happens, the target and the pipper on the head-up glass, the radar's
// reach, and the big map's button. (How it looks: tools/hudlook.mjs.)
// usage: node tools/hudhottest.node.mjs
import * as THREE from 'three';
globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const { Hud } = await import('../src/hud.js'), { game, on, emit } = await import('../src/game.js'), { installSpots } = await import('../src/spots.js'), { installMap, reachFor, TAP } = await import('../src/bigmap.js'), { PLAYER_TARGET, GUN } = await import('../src/combat.js'), { Controls } = await import('../src/controls.js');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const log = [], g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { log.push([k, ...a, t.strokeStyle, t.font]); }, set: (t, k, v) => { t[k] = v; return true; } });
const cv = { clientWidth: 844, clientHeight: 390, width: 844, height: 390, getContext: () => g }, hud = new Hud(cv); hud.resize();
const camera = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000); camera.position.set(0, 2000, 0); camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
const V = (x, y, z) => new THREE.Vector3(x, y, z), flight = { pos: V(0, 2000, 0), quat: new THREE.Quaternion(), forward: V(0, 0, -1), right: V(1, 0, 0), up: V(0, 1, 0), path: V(0, 0, -1), heading: 0, pitch: 0, speed: 250, stalled: false, highG: 0, g: 1, mach: 0.8, floor: 0 };
const jet = (x, y, z, more = {}) => ({ alive: true, pos: V(x, 2000 + y, z), vel: V(0, 0, 250), fwd: V(0, 0, 1), kind: 'fighter', score: 100, ...more });
const toasts = [], fight = { player: { dead: false, vel: V(0, 0, -250), damage: 0 }, enemies: [], friends: [], target: null, locked: false, lock: 0, targetHidden: false, aim: null, missiles: [], firing: false, now: 5, level: { id: 'normal' }, onToast: t => toasts.push(t) };
Object.assign(game, { combat: fight, flight, controls: { on: {} } });
const label = (g, t, x, y) => g.fillText(t, x, y);
installSpots(game, { label }); const map = installMap(game, { label });
let now = 5, seat = false;
const draw = (n = now) => { now = n; fight.now = n; log.length = 0; hud.draw(fight, camera, flight, n, seat); emit('hud', hud, camera, n); return log; };
const texts = () => log.filter(c => c[0] === 'fillText'), words = () => texts().map(c => c[1]);

// ---- one warning at a time
const m = { alive: true, target: PLAYER_TARGET, pos: V(1500, 2000, 1500), vel: V(-400, 0, -400) };
const said = () => { let w = new Set(); for (let i = 0; i < 12; i++) { draw(5 + i * 0.037); for (const t of words()) if (['MISSILE', 'STALL', 'PULL UP', 'TERRAIN', 'HIGH-G'].includes(t)) w.add(t); } return [...w].join('+'); };
flight.stalled = true; flight.highG = 1; const a = said(); fight.missiles = [m]; const b = said(); hud.terrain = true; const c = said(); hud.terrain = false; flight.stalled = false; fight.missiles = []; const d = said(); flight.highG = 0; const e = said();
check('one warning at a time: the ground, then a missile, then a stall, and HIGH-G only when nothing is wrong', a === 'STALL' && b === 'MISSILE' && c === 'TERRAIN' && d === 'HIGH-G' && e === '', [a, b, c, d, e].join(' | '));
const arcs = r => { m.pos.set(r, 2000, r); fight.missiles = [m]; draw(); fight.missiles = []; return log.filter(c => c[0] === 'arc' && Math.abs(c[3] - 156) < 0.5).map(c => c[5] - c[4])[0]; };
check('a missile out of the picture has an arc that grows as it comes', arcs(400) > arcs(1500) * 1.4 && arcs(1500) > arcs(2600), `${arcs(2600).toFixed(2)}, ${arcs(1500).toFixed(2)}, ${arcs(400).toFixed(2)} rad`);

// ---- far things small, words with room
const size = z => { fight.enemies = [jet(0, 0, z)]; draw(); const L = log.filter(c => c[0] === 'moveTo' && Math.abs(c[1] - 422) < 14).map(c => c[1]); return Math.max(...L) - 422; };
fight.enemies = []; const near = size(-1000), far = size(-8000);
check('a box is half the size far off', near > 8 && far < near * 0.65, `${near.toFixed(1)} px at 1 km, ${far.toFixed(1)} px at 8 km`);
{
  let n = 3, clash = 0, frames = 0; const dice = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < 400; k++) {
    fight.enemies = Array.from({ length: 12 }, () => jet((dice() - 0.5) * 3000, (dice() - 0.5) * 1200, -900 - dice() * 7000)); fight.target = fight.enemies[k % 12]; draw(); frames++;
    const T = texts().filter(c => /^\d\.\d$/.test(c[1]));
    for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) if (Math.abs(T[i][2] - T[j][2]) < 20 && Math.abs(T[i][3] - T[j][3]) < 10) clash++;
  }
  check('twelve jets in one patch of sky, 400 times: no distance is written over another', clash === 0, `${clash} in ${frames}`);
  fight.target = null;
}

// ---- somebody on his tail (round 20)
{
  const b = jet(-200, 60, 900), t = jet(300, 100, -1800); b.fwd = V(0.2, 0, -0.98); b.k = { ...b.k, burner: true }; fight.enemies = [b, t]; const was = fight.target; fight.target = t; hud.goal = false;
  let first = 0; for (let i = 0; i < 12; i++) { draw(3 + i * 0.1); if (!first && words().includes('ON YOU 0.5')) first = i * 0.1; } check('an enemy settled behind him is told, after half a second', first >= 0.4 && first < 0.9, `${first.toFixed(1)} s: ${words().join(' ')}`);
  fight.target = b; draw(4.3); draw(4.4); draw(4.5); draw(4.6); draw(4.7); check('...not when he is the chosen target', !words().includes('ON YOU 0.5')); fight.target = was;
}

// ---- a kill where it happens
{
  const v = jet(200, 100, -1500), out = jet(0, 0, 3000); fight.enemies = [v, out]; hud.goal = false; draw(6);
  toasts.length = 0; v.alive = false; emit('kill', 1, 'missile', v); fight.onToast('Destroyed', 'good'); draw(6.1);
  const t = texts().find(c => c[1] === 'DOWN'), p = texts().find(c => c[1] === '+100');
  check('a kill in the picture: DOWN and +100 at the spot, and no notice at the top', t && p && Math.abs(t[2] - v.sx) < 12 && t[3] < v.sy && toasts.length === 0, `${t?.slice(1, 4)} ${p?.[1]} ${toasts}`);
  draw(8); check('...and gone two seconds later', !words().includes('DOWN'));
  out.alive = false; emit('kill', 0, 'gun', out); fight.onToast('Destroyed', 'good'); draw(8.1);
  check('one out of the picture: the notice, and no word', toasts.join() === 'Destroyed' && !words().includes('DOWN'), toasts.join());
  const w = jet(-200, 50, -1500); fight.enemies = [w]; draw(9); toasts.length = 0; fight.onToast('Hit', 'good'); emit('enemyHit', w); draw(9.1);
  const cross = log.filter(c => c[0] === 'moveTo').length; emit('kill', 0, 'friend', w); emit('friend:kill', { name: 'Ember Two' }, w); fight.onToast('Ember Two: got one', 'good'); w.alive = false; draw(9.2);
  check("a friend's kill of one the player hurt first: its name and SHARED KILL, no points", cross > 4 && words().includes('EMBER TWO') && words().includes('SHARED KILL') && !words().some(x => /^\+/.test(x)) && toasts.length === 0, words().join(' '));
  // (round 20) one after another, in the picture and out of it; and the gun striking home, with what is left of him
  { const r = jet(0, 60, -1300); fight.enemies = [r]; draw(9.6); emit('chain', 2, r); emit('kill', 1, 'missile', r); r.alive = false; fight.onToast('Destroyed', 'good'); draw(9.7); check('the second in a row says so under its points', words().includes('2 IN A ROW') && words().includes('+100'), words().join(' '));
    const s = jet(0, 0, 3000); fight.enemies = [s]; draw(11.4); toasts.length = 0; emit('chain', 3, s); emit('kill', 0, 'gun', s); s.alive = false; fight.onToast('Destroyed', 'good'); check('...and out of the picture the notice does', toasts.join() === 'Destroyed: 3 in a row', toasts.join());
    const u = jet(0, 60, -700); fight.enemies = [u]; draw(11.5); const none = log.filter(c => c[0] === 'fillRect').length; u.maxHp = 100; u.hp = 40; emit('gunhit', u.pos, u); draw(11.55); const some = log.filter(c => c[0] === 'fillRect').length; draw(14.2); check('a jet the gun has hit shows what is left of it for two seconds', some >= none + 2 && log.filter(c => c[0] === 'fillRect').length === none, `${none}, ${some}`); toasts.length = 0; }
  game.missions = { run: { killPoints: 0, over: false } }; const y = jet(0, 80, -1200); fight.enemies = [y]; draw(12); game.missions.run.killPoints = 500; emit('kill', 0, 'missile', y); y.alive = false; draw(12.1);
  check('on a mission it is worth what the mission counts', words().includes('+500'), words().join(' ')); game.missions = undefined;
}

// ---- the glass
{
  seat = true; hud.view = 'cockpit'; hud.pane = [V(-0.262, -0.17, -1), V(0.262, -0.17, -1), V(0.245, 0.235, -1), V(-0.245, 0.235, -1)].map(p => p); hud.paneEye = V(0, 2000, 0).sub(flight.pos);
  const t = jet(40, 60, -1000); fight.enemies = [t]; fight.target = t; fight.locked = true; draw(20);
  const lock = texts().find(c => c[1] === 'LOCK');
  check('from the seat the chosen target is on the glass: a green box, LOCK, and the pipper inside gun range', hud.glass && lock && /a8ffc8/i.test(lock[4] ?? '') && hud.pipper === (1000 < GUN.range) && !log.some(c => c[0] === 'stroke' && c[1] === '#ff5c4d'), `${lock?.[4]}, pipper ${hud.pipper}, gun ${GUN.range} m`);
  t.pos.set(900, 2000, -1000); draw(20.1);
  check('...and off the plate it has its usual box', log.some(c => c[0] === 'stroke' && c[1] === '#ff5c4d'));
  t.pos.set(0, 1300, -1000); draw(20.2);
  check('...and nothing is boxed through the instrument panel', t.on === false);
  seat = false; hud.view = 'chase'; fight.target = null; fight.locked = false;
}

// ---- the radar's reach
{
  const settle = (z, v) => { flight.speed = v; fight.enemies = z ? [jet(0, 0, z)] : []; for (let i = 0; i < 300; i++) draw(now + 1 / 60); return Math.round(hud.radar.range / 1852 * 10) / 10; };
  const r = [settle(-2000, 250), settle(-8000, 250), settle(-2000, 700), settle(-16000, 250), settle(0, 250)];
  check('the radar reaches 3 miles in close, 6 with the nearest at 8 km, further when fast or when they are far', r[0] === 3 && r[1] === 6 && r[2] === 12 && r[3] === 12 && r[4] === 6, r.join(', '));
  settle(-2000, 250); fight.enemies[0].pos.z = -12000; draw(now + 1 / 60); const first = hud.radar.range / 1852; draw(now + 1 / 60);
  check('...and slides from one to the next', first > 3 && first < 6 && hud.radar.range / 1852 > first, first.toFixed(2));
  flight.speed = 250; const lines = dy => { fight.enemies = [jet(0, dy, -2000)]; draw(now); return log.filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').length; };
  check('a jet well above has a stem', lines(900) > lines(0));
}

// ---- the big map
{
  fight.enemies = [jet(0, 0, -5000)]; hud.marks = [{ x: 0, y: 0, z: -20000 }]; draw(now + 1);
  check('the map reaches the goal, not the end of the world', reachFor([20000, 9000]) === 24000 && reachFor([200000]) === 16000 && reachFor([]) === 16000, `${reachFor([20000])}`);
  game.controls.on.map(true); draw(now + 0.1); game.controls.on.map(false); draw(now + 0.1); const mid = hud.mapUp && map.range === 24000 && words().includes('N'); draw(now + TAP);
  check('a tap brings it up for two seconds, with north and the goal on it', mid && !hud.mapUp);
  game.controls.on.map(true); draw(now + 4); const held = hud.mapUp; game.controls.on.map(false); draw(now + 0.5); check('held, it stays while it is held', held && !hud.mapUp);
  game.controls.on.map(true); draw(now + 0.1); fight.missiles = [m]; draw(now + 0.1); check('a missile puts it away', !hud.mapUp); fight.missiles = []; game.controls.on.map(false); hud.marks = null;
  // by touch, through the real controls: a tap on the round radar that does not move; a thumb that lands there and steers never
  {
    const heard = {}, picks = [], hear = game.controls, fake = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} } }), wasAdd = globalThis.addEventListener;
    globalThis.addEventListener = () => {};
    const surface = { addEventListener: (n, fn) => { heard[n] = fn; }, getBoundingClientRect: () => ({ left: 0, width: 844 }), setPointerCapture() {} };
    const C = game.controls = new Controls({ surface, stick: fake(), knob: fake(), boost: fake(), brake: fake(), on: { tap: (x, y) => picks.push(x) } });
    const m2 = installMap(game, { label }); globalThis.addEventListener = wasAdd; game.started = true; game.hud = hud;
    let t = 0; const at = d => { now += d; fight.now = now; return m2.up(); }, S = hud.radar;
    const touch = (x, y, path, ms) => { heard.pointerdown({ pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, timeStamp: t, preventDefault() {} }); let out = 0; for (const [dx, dy] of path) { heard.pointermove({ pointerId: 1, clientX: x + dx, clientY: y + dy }); out = Math.max(out, Math.abs(C._t.x)); } const [dx, dy] = path.at(-1) ?? [0, 0]; heard.pointerup({ type: 'pointerup', pointerId: 1, clientX: x + dx, clientY: y + dy, timeStamp: t += ms }); t += 1000; return out; };
    touch(S.x - 20, S.y, [[2, 1]], 120); const a = at(0.1), b = at(1.5), c = at(1);
    touch(S.x - 20, S.y, [], 120); at(0.3); touch(S.x - 20, S.y, [], 120); const d = at(0.05);
    check('by touch: a tap on the radar shows the map for two seconds, a second tap puts it away', a && b && !c && !d, [a, b, c, d].join(' '));
    const s1 = touch(S.x - 20, S.y, [[-40, 0]], 300), e = at(0.05), s2 = touch(S.x - 20, S.y, [[-40, 5], [0, 0]], 300), f = at(0.05); touch(S.x - 20, S.y, [], 900); const h = at(0.05);
    check('...a thumb that lands there and steers never does, nor one that comes back, nor one that rests there; and it steers', !e && !f && !h && s1 > 0.5 && s2 > 0.5, [e, f, h, s1.toFixed(2)].join(' '));
    const n = picks.length; touch(300, 120, [], 100); check('a tap elsewhere picks a target as before', picks.length === n + 1 && !at(0.05)); game.controls = hear; game.started = false;
  }
  // on the controller: a press of the D-pad down is the readouts, a hold is the map
  const heard = [], pad = { connected: true, id: 'p', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ value: 0, pressed: false })) };
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
  const C = Object.create(Controls.prototype);
  try {
    Object.assign(C, { on: { hud: () => heard.push('hud'), map: v => heard.push('map ' + v) }, _keys: new Set(), _btn: { boost: 0, brake: 0 }, _prev: {}, _hold: 0, _orderT: 0, _t: { x: 0, y: 0 }, state: {}, _setPad() {}, pad: true, stick: { hidden: true } });
    const run = (v, n) => { pad.buttons[13].pressed = v; for (let i = 0; i < n; i++) try { C.poll(1 / 60); } catch { /* (the touch half has no page here) */ } };
    run(true, 6); run(false, 2); run(true, 40); run(false, 2);
    check('controller: D-pad down pressed is the readouts, held is the map', heard.join() === 'hud,map true,map false', heard.join());
  } catch (err) { check('controller: D-pad down', false, err.message); }
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
