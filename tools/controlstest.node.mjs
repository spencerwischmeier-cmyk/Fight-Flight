// Works every control in plain Node, no browser: the real controls (src/controls.js), the real jet (src/flight.js),
// the real camera rig and the real fight (src/combat.js) behind a stand-in page, fed stand-in touches, a stand-in
// controller and stand-in keys, with the clock stepped by hand (a five second loop takes a few milliseconds).
// This is what tools/touch.mjs, tools/pad2.mjs and most of tools/viewtest.mjs used to need three Chrome pages for.
// What only a real page can show (the buttons on the screen reaching the fight) is in tools/playtest.chrome.mjs.
// usage: node tools/controlstest.node.mjs
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';

// ---- a stand-in page: elements that remember who is listening, a window that does the same, and a controller
const heard = new Map();
globalThis.addEventListener = (type, fn) => { if (!heard.has(type)) heard.set(type, []); heard.get(type).push(fn); };
globalThis.HTMLElement = class {};
const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true, writable: true });
const W = 844, H = 390;
const el = () => {
  const L = {};
  return { hidden: true, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    addEventListener(type, fn) { (L[type] ??= []).push(fn); },
    fire(type, e = {}) { for (const fn of L[type] ?? []) fn({ type, pointerType: 'touch', button: 0, pointerId: 1, clientX: 0, clientY: 0, timeStamp: clock * 1000, preventDefault() {}, ...e }); } };
};
const key = (type, code, more = {}) => { for (const fn of heard.get(type) ?? []) fn({ type, code, repeat: false, target: null, preventDefault() {}, ...more }); };

const { Controls } = await import('../src/controls.js');
const { Flight, CameraRig, CAMERA_MODES } = await import('../src/flight.js');
const { Combat } = await import('../src/combat.js');

let fails = 0, clock = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const dt = 1 / 60;

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = () => {};
combat.setEnabled(false);
const camera = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000), rig = new CameraRig(camera);

// the same wiring as src/main.js gives the real page (checked against its text at the end)
const calls = [], ui = { surface: el(), stick: el(), knob: el(), boost: el(), brake: el(), missile: el(), flare: el(), target: el() };
const note = name => (...a) => { calls.push(a.length ? `${name}:${a.join(',')}` : name); };
const controls = new Controls({ ...ui, on: {
  camera: note('camera'), hud: note('hud'), pause: note('pause'), start: note('start'), weapon: note('weapon'), swap: note('swap'), pick: note('pick'), tap: note('tap'),
  pad: v => { calls.push(v ? 'pad:on' : 'pad:off'); },
  missile: () => { calls.push('missile'); combat.fireMissile(); },
  flare: () => { calls.push('flare'); combat.flare(); },
  target: () => { calls.push('target'); combat.nextTarget(); },
} });

let state = controls.state;
const frame = () => {
  state = controls.poll(dt);
  flight.update(dt, combat.player.dead ? { ...state, x: 0, y: 0 } : state);
  if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
  combat.update(dt, state, clock);
  rig.update(dt, flight, state, W / H, state.targetHold ? combat.target?.pos ?? null : null);
  clock += dt;
};
const run = (seconds, each) => { for (let n = Math.round(seconds / dt); n > 0; n--) { frame(); each?.(); } };
const fresh = (height = 4000) => {        // straight and level, high up, nobody shooting, hands off everything
  combat.reset(); combat.setEnabled(false); combat.player.invuln = 1e9;
  flight.levelOut(); flight.pos.y = height; flight.speed = 260;
  pad.axes = [0, 0, 0, 0]; for (const b of pad.buttons) { b.pressed = false; b.value = 0; }
  run(0.2); calls.length = 0;
};
const btn = (i, v) => { pad.buttons[i] = { pressed: !!v, value: v ? 1 : 0 }; };
const press = (i, seconds = 0.1) => { btn(i, true); run(seconds); btn(i, false); run(0.1); };
const said = name => calls.includes(name);
const twoJets = () => { combat.spawn(2, { distance: 2500, bearing: 20, hold: true }); run(0.1); if (!combat.target) combat.nextTarget(); };
const tracers = () => combat.tracers.items.filter(t => t.alive).length;

// ================================================================ the controller
fresh();
check('pad: a controller lying untouched does not take over from touch', controls.pad === false && !said('pad:on'));
press(12);
check('pad: the first press switches to the controller (the page hides its touch buttons), and D-pad up changes the view', controls.pad === true && said('pad:on') && said('camera'), calls.join(' '));
calls.length = 0; press(13); press(9); press(15); press(14);
check('pad: D-pad down is the display, Options is pause, D-pad right the weapon, D-pad left the swap', calls.join(' ') === 'hud pause weapon swap', calls.join(' '));
twoJets();
let t0 = combat.target, a0 = combat.player.ammo, f0 = combat.player.flares;
press(3, 0.1);
check('pad: a tap of Triangle picks the next target', !!t0 && combat.target !== t0 && !!combat.target, `${combat.enemies.indexOf(t0)} -> ${combat.enemies.indexOf(combat.target)}`);
t0 = combat.target; pad.axes = [1, 0, 0, 0]; run(1.2); pad.axes = [0, 0, 0, 0];
btn(3, true); run(1.2); const held = state.targetHold, yaw = rig.lookYaw; btn(3, false); run(0.1);
check('pad: holding Triangle swings the view to the target and does not change target', held && Math.abs(yaw) > 0.3 && combat.target === t0, `look ${yaw.toFixed(2)} rad`);
calls.length = 0; press(1);
check('pad: Circle fires a missile', combat.player.ammo === a0 - 1 && said('missile'), `${a0} -> ${combat.player.ammo}`);
press(2);
check('pad: Square drops flares', combat.player.flares === f0 - 1, `${f0} -> ${combat.player.flares}`);
run(1); calls.length = 0;
btn(10, true); btn(11, true); run(0.15); btn(10, false); btn(11, false); run(0.2);
check('pad: both sticks clicked drops flares, and is not taken for a change of view', combat.player.flares === f0 - 2 && !said('camera'), calls.join(' '));
press(11);
check('pad: the right stick clicked alone changes the view', said('camera'), calls.join(' '));
btn(0, true); run(0.7); const gun = state.gun, shots = tracers(); btn(0, false); run(0.1);
check('pad: holding Cross fires the gun', gun && shots > 2, `${shots} rounds in the air`);
check('pad: Cross also tells the title screen to start', said('start'));

fresh();
let minUp = 1;
pad.axes = [0, 1, 0, 0]; run(6, () => { minUp = Math.min(minUp, flight.up.y); });
check('pad: the stick held back takes the jet over the top of a loop', minUp < -0.9, `most upside down: up.y ${minUp.toFixed(2)}`);
pad.axes = [0.6, 0.5, 0, 0]; run(0.9); pad.axes = [0, 0, 0, 0];
btn(4, true); btn(5, true); run(3.2); const lv = { level: state.level, bank: flight.bank * 57.3, nose: flight.pitch * 57.3, up: flight.up.y }; btn(4, false); btn(5, false);
check('pad: L1 and R1 together level the jet out', lv.level && Math.abs(lv.bank) < 10 && Math.abs(lv.nose) < 10 && lv.up > 0.9, JSON.stringify(lv, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
fresh();
let v0 = flight.speed;
pad.axes = [1, 0, 0, 0]; btn(6, true); btn(7, true); run(1.2);
const hg = { highG: flight.highG, v: flight.speed }; btn(6, false); btn(7, false); pad.axes = [0, 0, 0, 0];
check('pad: R2 and L2 together in a turn is a high-G turn that costs speed', state.highG && hg.highG > 0.8 && hg.v < v0 - 30, `speed ${Math.round(v0)} -> ${Math.round(hg.v)} m/s, highG ${hg.highG.toFixed(2)}`);
btn(7, true); v0 = flight.speed; run(1.5); btn(7, false);
check('pad: R2 by itself is the afterburner', flight.speed > v0 + 20, `${Math.round(v0)} -> ${Math.round(flight.speed)} m/s`);

// ================================================================ touch
fresh();
const S = ui.surface, sx = W * 0.2, sy = H * 0.7;
S.fire('pointerdown', { pointerId: 1, clientX: sx, clientY: sy });
check('touch: a thumb on the screen takes over from the controller', controls.pad === false && said('pad:off'), calls.join(' '));
S.fire('pointermove', { pointerId: 1, clientX: sx + 55, clientY: sy });
ui.boost.fire('pointerdown', { pointerId: 2 });
let h0 = flight.heading; v0 = flight.speed;
run(1.8);
// (the heading is compared the short way round: the turn may carry it through south, where the number wraps)
check('touch: the thumb stick pushed right turns the jet right', state.x > 0.5 && Math.atan2(Math.sin(h0 - flight.heading), Math.cos(h0 - flight.heading)) > 0.05, `stick ${state.x.toFixed(2)}, heading ${h0.toFixed(2)} -> ${flight.heading.toFixed(2)}`);
check('touch: Boost held with the other thumb speeds up', state.boost === 1 && flight.speed > v0 + 20, `${Math.round(v0)} -> ${Math.round(flight.speed)} m/s`);
ui.boost.fire('pointerup', { pointerId: 2 }); S.fire('pointerup', { pointerId: 1, clientX: sx + 55, clientY: sy });
run(0.3);
check('touch: letting go centres the stick and stops the boost', state.x === 0 && state.y === 0 && state.boost === 0);
fresh();
v0 = flight.speed;
S.fire('pointerdown', { pointerId: 1, clientX: sx, clientY: sy }); S.fire('pointermove', { pointerId: 1, clientX: sx + 56, clientY: sy });
ui.brake.fire('pointerdown', { pointerId: 2 });
run(1.3);
check('touch: Brake with the stick hard over is a high-G turn', state.highG && flight.highG > 0.8 && flight.speed < v0 - 25, `speed ${Math.round(v0)} -> ${Math.round(flight.speed)} m/s, highG ${flight.highG.toFixed(2)}`);
ui.brake.fire('pointerup', { pointerId: 2 }); S.fire('pointerup', { pointerId: 1, clientX: sx + 56, clientY: sy });
fresh();
minUp = 1;
S.fire('pointerdown', { pointerId: 1, clientX: sx, clientY: sy }); S.fire('pointermove', { pointerId: 1, clientX: sx, clientY: sy + 56 });
run(6, () => { minUp = Math.min(minUp, flight.up.y); });
check('touch: the thumb held back flies over the top of a loop', minUp < -0.9, `most upside down: up.y ${minUp.toFixed(2)}`);
S.fire('pointermove', { pointerId: 1, clientX: sx + 40, clientY: sy + 30 }); run(0.8);
S.fire('pointerup', { pointerId: 1, clientX: sx + 40, clientY: sy + 30 });
run(2.5);
check('touch: let go, and Standard controls bring the jet upright', flight.assist && flight.up.y > 0.8, `up.y ${flight.up.y.toFixed(2)}, bank ${Math.round(flight.bank * 57.3)}`);
// a quick touch that does not move is a tap (it picks the jet under it); a slow one, or one that slides, is not
calls.length = 0;
S.fire('pointerdown', { pointerId: 7, clientX: 610, clientY: 140, timeStamp: 1000 }); S.fire('pointerup', { pointerId: 7, clientX: 611, clientY: 141, timeStamp: 1070 });
S.fire('pointerdown', { pointerId: 8, clientX: 610, clientY: 140, timeStamp: 2000 }); S.fire('pointerup', { pointerId: 8, clientX: 611, clientY: 141, timeStamp: 2700 });
S.fire('pointerdown', { pointerId: 9, clientX: 610, clientY: 140, timeStamp: 3000 }); S.fire('pointerup', { pointerId: 9, clientX: 650, clientY: 141, timeStamp: 3070 });
check('touch: a quick touch is a tap at that spot; a slow one or a slide is not', calls.filter(c => c.startsWith('tap')).join(' ') === 'tap:611,141', calls.join(' '));
// a drag on the right half of the screen turns the pilot's head
fresh(); rig.mode = 'cockpit';
S.fire('pointerdown', { pointerId: 3, clientX: 600, clientY: 150 });
for (let i = 1; i <= 8; i++) { S.fire('pointermove', { pointerId: 3, clientX: 600 - i * 35, clientY: 150 + i * 6 }); run(0.04); }
run(0.3);
check('touch: dragging the right side of the screen turns the pilot\'s head', Math.abs(rig.lookYaw) > 0.5, `${(rig.lookYaw * 57.3).toFixed(0)} degrees`);
S.fire('pointerup', { pointerId: 3, clientX: 320, clientY: 198 }); rig.mode = 'chase';
// the three fight buttons
fresh(); twoJets();
t0 = combat.target; a0 = combat.player.ammo; f0 = combat.player.flares;
ui.target.fire('pointerdown'); run(0.1); const same = combat.target === t0; ui.target.fire('pointerup'); const t1 = combat.target;
check('touch: Target picks as the finger comes off it', same);
ui.target.fire('pointerdown'); run(0.9); { const looks = state.targetHold && Math.abs(rig.lookYaw) + Math.abs(rig.lookPitch) > 0.02 && combat.target === t1; ui.target.fire('pointerup'); run(0.05); check('touch: held, it looks at the target and does not change it', looks && !state.targetHold && combat.target === t1, `look ${rig.lookYaw.toFixed(2)}`); }
if (combat.target !== t1) combat.target = t1;
ui.flare.fire('pointerdown'); run(0.1); ui.missile.fire('pointerdown'); run(0.1);
check('touch: Target moves to another jet, Flare drops one, Missile fires one', !!t0 && t1 !== t0 && combat.player.flares === f0 - 1 && combat.player.ammo === a0 - 1, `target ${combat.enemies.indexOf(t0)} -> ${combat.enemies.indexOf(t1)}, flares ${f0} -> ${combat.player.flares}, missiles ${a0} -> ${combat.player.ammo}`);

// a tap on a boxed jet picks that jet: the real display says where each box is, the real fight picks from them
{
  globalThis.innerWidth = W; globalThis.innerHeight = H; globalThis.devicePixelRatio = 1;
  const { Hud } = await import('../src/hud.js');
  const ink = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const hud = new Hud({ clientWidth: W, clientHeight: H, width: W, height: H, getContext: () => ink });
  hud.resize();
  fresh(); rig.mode = 'chase'; twoJets(); run(0.5);
  // put the two where they are sure to be in view and apart: ahead, one to each side
  const [a, b] = combat.enemies.filter(e => e.alive);
  a.pos.copy(flight.pos).addScaledVector(flight.forward, 2500).addScaledVector(flight.right, -500);
  b.pos.copy(flight.pos).addScaledVector(flight.forward, 2500).addScaledVector(flight.right, 500);
  camera.updateMatrixWorld(true);
  combat.target = a;
  hud.draw(combat, camera, flight, clock);
  const picked = combat.selectAt(b.sx, b.sy), t1 = combat.target;
  const missed = combat.selectAt(W / 2, 20);
  check('touch: a tap on a jet\'s box picks that jet, a tap on empty sky picks nothing', a.on && b.on && Math.abs(a.sx - b.sx) > 60 && picked !== false && t1 === b && missed === false && combat.target === b,
    JSON.stringify({ a: [Math.round(a.sx), Math.round(a.sy), a.on], b: [Math.round(b.sx), Math.round(b.sy), b.on], picked: t1 === b, missed }));
}

// ================================================================ keys
fresh(); calls.length = 0;
for (const code of ['KeyC', 'KeyH', 'KeyP', 'Escape', 'Enter', 'KeyF', 'KeyX', 'KeyT', 'Tab', 'KeyR', 'KeyZ', 'Digit2']) { key('keydown', code); key('keyup', code); }
check('keys: C view, H display, P and Escape pause, Enter start, F missile, X flare, T and Tab target, R weapon, Z swap, 2 picks the second special weapon',
  calls.join(' ') === 'camera hud pause pause start missile flare target target weapon swap pick:1', calls.join(' '));
calls.length = 0;
key('keydown', 'KeyF', { repeat: true }); key('keydown', 'KeyF', { target: Object.assign(new HTMLElement(), { tagName: 'INPUT' }) });
check('keys: a key held down does not repeat, and typing in a box is left alone', calls.length === 0, calls.join(' '));
h0 = flight.heading; v0 = flight.speed;
key('keydown', 'ArrowRight'); key('keydown', 'ShiftLeft'); key('keydown', 'KeyG'); run(1.5);
const kg = state.gun;
check('keys: right arrow turns right, Shift is the afterburner, G the gun', state.x === 1 && flight.heading < h0 - 0.05 && flight.speed > v0 + 20 && kg, `heading ${h0.toFixed(2)} -> ${flight.heading.toFixed(2)}, ${Math.round(v0)} -> ${Math.round(flight.speed)} m/s`);
for (const fn of heard.get('blur') ?? []) fn({});
run(0.1);
check('keys: when the page loses the keyboard every key is let go', state.x === 0 && state.boost === 0 && !state.gun);
key('keydown', 'KeyQ'); key('keydown', 'KeyE'); run(0.1); const ql = state.level && state.yaw === 0; key('keyup', 'KeyQ'); run(0.1); const qy = state.yaw; key('keyup', 'KeyE');
key('keydown', 'Space'); key('keydown', 'ArrowDown'); key('keydown', 'KeyV'); run(0.1);
check('keys: Q and E together level out, E alone yaws right, Space brakes, down arrow pulls up, V looks at the target', ql && qy === 1 && state.brake === 1 && state.y === 1 && state.targetHold, JSON.stringify({ ql, qy, brake: state.brake, y: state.y }));
for (const code of ['Space', 'ArrowDown', 'KeyV']) key('keyup', code);

// ================================================================ the views
check('views: the camera button steps through chase, close, cockpit, nose and circling', CAMERA_MODES.join(' ') === 'chase close cockpit nose orbit', CAMERA_MODES.join(' > '));
fresh(); rig.mode = 'cockpit'; run(1.2);
const eye = camera.position.distanceTo(flight.pos);
check('views: in the cockpit view the camera sits in the seat', camera.near < 0.2 && eye > 4.5 && eye < 6, `near ${camera.near}, ${eye.toFixed(2)} m from the middle of the jet`);

// ================================================================ and the real page gives the controls the same jobs
const main = fs.readFileSync(path.resolve(import.meta.dirname, '../src/main.js'), 'utf8');
const wired = { camera: /camera: live\(nextCamera\)/, hud: /hud: live\(toggleHud\)/, pause: /pause: \(\) => \{ if \(started\) setPaused\(!paused\)/, missile: /missile: live\(\(\) => combat\.fireMissile\(\)\)/,
  flare: /flare: live\(\(\) => combat\.flare\(\)\)/, target: /target: live\(\(\) => combat\.nextTarget\(\)\)/, tap: /tap: \(x, y\) => .*combat\.selectAt\(/, view: /store\.set\('view', rig\.mode\)/, kept: /rig\.mode = CAMERA_MODES\.includes\(store\.get\('view'/ };
const loose = Object.entries(wired).filter(([, re]) => !re.test(main)).map(([k]) => k);
check('src/main.js gives each control its job in the fight, and keeps the chosen view for next time', loose.length === 0, loose.join(' '));

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
