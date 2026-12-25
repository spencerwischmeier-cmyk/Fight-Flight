// Photo mode's camera, in plain Node: it starts where the flying camera was, a drag turns it round the aircraft,
// a pinch zooms within limits, two fingers slide the view, and it never goes under the sea.
// usage: node tools/phototest.node.mjs
import * as THREE from 'three';
import { PhotoCam } from '../src/photo.js';
let makePhotoAgain = null;          // (a second photo mode on the same stand-in page, set up below)
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const jet = new THREE.Vector3(25600, 3000, 38400), cam = new THREE.PerspectiveCamera(50, 844 / 390, 1, 60000), pc = new PhotoCam();
const fwd = () => new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
const off = () => { const to = jet.clone().sub(cam.position); return Math.acos(Math.min(1, to.normalize().dot(fwd()))) * 180 / Math.PI; };

cam.position.copy(jet).add(new THREE.Vector3(8, 6, 28));
pc.begin(cam, jet, 1, 0); pc.place(cam, jet, 844 / 390);
check('it starts where the flying camera was, looking at the aircraft', cam.position.distanceTo(jet.clone().add(new THREE.Vector3(8, 6, 28))) < 0.01 && off() < 0.01 && Math.abs(cam.fov - 38) < 1e-9, `${cam.position.distanceTo(jet).toFixed(1)} m away, ${off().toFixed(3)} degrees off`);
const y0 = pc.yaw; pc.orbit(200, 0); pc.place(cam, jet, 844 / 390);
check('a drag to the right swings the camera round the aircraft, the same distance away', Math.abs(pc.yaw - y0) > 1 && Math.abs(cam.position.distanceTo(jet) - pc.dist) < 1e-6 && off() < 0.01, `${((y0 - pc.yaw) * 180 / Math.PI).toFixed(0)} degrees for 200 px`);
for (let i = 0; i < 50; i++) pc.orbit(0, 200);
pc.place(cam, jet, 844 / 390);
check('dragged right over the top, it stops short of straight down and still looks at the aircraft', pc.pitch <= 1.4 && off() < 0.01 && Number.isFinite(cam.quaternion.x));
for (let i = 0; i < 60; i++) pc.zoom(1.2);
check('a pinch out comes no nearer than the aircraft allows', Math.abs(pc.dist - 7) < 1e-9, `${pc.dist} m`);
for (let i = 0; i < 60; i++) pc.zoom(0.8);
check('...and a pinch in backs off no further than 150 m', Math.abs(pc.dist - 150) < 1e-9, `${pc.dist} m`);
pc.zoom(NaN); pc.zoom(0); pc.zoom(-2);
check('a nonsense pinch changes nothing', pc.dist === 150);
pc.dist = 30; pc.pitch = 0.1; pc.place(cam, jet, 844 / 390); const p0 = cam.position.clone();
pc.slide(100, 0, 390); pc.place(cam, jet, 844 / 390);
const m = 2 * 30 * Math.tan(19 * Math.PI / 180) / 390 * 100;
check('two fingers slid 100 px move the picture 100 px: the aircraft goes with the fingers', Math.abs(cam.position.distanceTo(p0) - m) < 1e-6 && off() > 1, `${cam.position.distanceTo(p0).toFixed(2)} m at 30 m (${m.toFixed(2)} wanted)`);
pc.px = pc.py = 0; pc.pitch = -1.2; pc.dist = 150; jet.y = 60; pc.place(cam, jet, 844 / 390, 1.5);
check('low over the sea the camera stays above the water', cam.position.y >= 1.5, `${cam.position.y.toFixed(1)} m up`);
jet.y = 3000; cam.position.copy(jet).add(new THREE.Vector3(0, 0.2, 0.4)); pc.begin(cam, jet, 0.8, 1); pc.place(cam, jet, 844 / 390);
// (the jet on heading 1 radian flies toward (-sin 1, 0, -cos 1): the camera should be on that side of it)
const ahead = new THREE.Vector3(-Math.sin(1), 0, -Math.cos(1)), side = cam.position.clone().sub(jet).normalize().dot(ahead);
check('from the cockpit view it starts outside, three quarters on to the nose', Math.abs(pc.dist - 26 * 0.8) < 1e-9 && side > 0.5 && side < 0.95, `${pc.dist.toFixed(1)} m away, ${(Math.acos(side) * 180 / Math.PI).toFixed(0)} degrees off the nose`);
// ---- round 6: a lens and a tilt
{
  const { LENSES, TILTS, makePhoto } = await import('../src/photo.js');
  const pc2 = new PhotoCam(); jet.y = 3000;
  cam.position.copy(jet).add(new THREE.Vector3(0, 5, 30)); pc2.begin(cam, jet, 1, 0); pc2.place(cam, jet, 844 / 390);
  const size = () => 1 / (pc2.dist * Math.tan(pc2.fov * Math.PI / 360)), s0 = size(), d0 = pc2.dist;
  pc2.setLens(62); pc2.place(cam, jet, 844 / 390);
  check('a wide lens goes in close and keeps the aircraft the size it was', cam.fov === 62 && pc2.dist < d0 * 0.65 && Math.abs(size() / s0 - 1) < 1e-9 && off() < 0.01, `${d0.toFixed(1)} m > ${pc2.dist.toFixed(1)} m`);
  pc2.setLens(11); pc2.place(cam, jet, 844 / 390);
  check('a far lens stands well back, the aircraft still the same size', cam.fov === 11 && pc2.dist > d0 * 3 && Math.abs(size() / s0 - 1) < 1e-9, `${pc2.dist.toFixed(1)} m`);
  for (let i = 0; i < 60; i++) pc2.zoom(0.8);
  check('...and may back off further than the normal lens does, for the same picture', pc2.dist > 150 && Math.abs(pc2.dist - pc2.reach) < 1e-9, `${pc2.dist.toFixed(0)} m`);
  pc2.setLens(NaN); pc2.setLens(0); pc2.setLens(500);
  check('a nonsense lens changes nothing', pc2.fov === 11);
  pc2.setLens(38); pc2.dist = 30; pc2.pitch = 0; pc2.yaw = 0; pc2.setTilt(20); pc2.place(cam, jet, 844 / 390);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  check('tilt leans the picture 20 degrees about the line of sight, still looking at the aircraft', Math.abs(Math.asin(right.y) * 180 / Math.PI - 20) < 1e-6 && off() < 0.01);
  pc2.lean(9); check('...and never past 45 degrees', Math.abs(pc2.tilt - Math.PI / 4) < 1e-9);
  pc2.begin(cam, jet, 1, 0);
  check('every visit starts with the normal lens, held level', pc2.fov === LENSES[0].fov && pc2.tilt === 0 && LENSES.length === 4 && TILTS[0] === 0);
  // the buttons, the key and the controller, on a stand-in page
  const els = {}, handlers = {};
  const el = id => (els[id] ??= { id, hidden: false, firstChild: { nodeValue: '' }, attrs: {}, on: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.on[t] = f; }, focus() {}, closest: () => null, setPointerCapture() {} });
  const pad = { connected: false, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  globalThis.document = { getElementById: el, body: { classList: { add() {}, remove() {} } } };
  globalThis.addEventListener = (t, f) => { handlers[t] = f; }; globalThis.innerHeight = 390;
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
  const flight = { pos: jet.clone(), heading: 0, stickX: 0, stickY: 0, yawIn: 0, brake: 0, spool: 0, boost: 0 };
  makePhotoAgain = more => { navigator.canShare = () => true; navigator.share = async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); }; return makePhoto({ game: { started: true, paused: true, scenery: null }, flight, camera: cam, jet: {}, rig: { size: 1 }, world: { width: 844, height: 390 }, menu: el('menu'), redraw() {}, ...more }); };
  const P = makePhoto({ game: { started: true, paused: true, scenery: null }, flight, camera: cam, jet: {}, rig: { size: 1 }, world: { width: 844, height: 390 }, menu: el('menu'), redraw() {} });
  cam.position.copy(jet).add(new THREE.Vector3(0, 5, 30));
  P.enter(); P.frame(0.016);
  els['photo-lens'].on.click(); P.frame(0.016);
  check('the Lens button steps to the wide lens and says so', P.on && cam.fov === 62 && els['photo-lens'].firstChild.nodeValue === 'Wide lens');
  els['photo-tilt'].on.click(); P.frame(0.016);
  check('the Tilt button leans the picture and lights up', Math.abs(P.cam.tilt - 10 * Math.PI / 180) < 1e-9 && els['photo-tilt'].attrs['aria-pressed'] === 'true');
  handlers.keydown({ code: 'KeyL', repeat: false, preventDefault() {}, stopImmediatePropagation() {} }); P.frame(0.016);
  check('the L key steps the lens on', cam.fov === 20);
  pad.connected = true; P.frame(0.016); pad.buttons[5] = { pressed: true, value: 1 }; pad.buttons[15] = { pressed: true, value: 1 }; const t0 = P.cam.tilt; P.frame(0.1);
  check('on the controller R1 steps the lens and the D-pad leans the picture', cam.fov === 11 && P.cam.tilt > t0 + 0.05);
  pad.buttons[5] = { pressed: false, value: 0 }; pad.buttons[15] = { pressed: false, value: 0 }; P.leave(); P.enter(); P.frame(0.016);
  check('leaving and coming back: the normal lens, level, and the buttons say so', cam.fov === 38 && P.cam.fov === 38 && P.cam.tilt === 0 && els['photo-lens'].firstChild.nodeValue === 'Normal lens' && els['photo-tilt'].attrs['aria-pressed'] === 'false');
}
// ---- the shutter: the phone's share sheet when it takes files, a fresh tap when it wants one, else a download
{
  const { handOver, nameOf } = await import('../src/photo.js');
  const blob = new Blob(['x'], { type: 'image/jpeg' }), made = [], doc = { createElement: () => ({ click() { made.push(this.download); }, remove() {} }), body: { append() {} } };
  let got = null; const nav = fail => ({ canShare: d => d.files?.length === 1, share: async d => { got = d.files[0]; if (fail) throw Object.assign(new Error('x'), { name: fail }); } });
  const name = nameOf(new Date(2026, 11, 25, 9, 5, 7));
  check('a picture is named by the day and the time', name === 'fight-flight-2026-12-25-090507.jpg', name);
  check('it goes to the share sheet as a file', await handOver(blob, name, nav(), doc) === 'shared' && got.name === name && got.type === 'image/jpeg' && !made.length);
  check('shutting the sheet is no fault, and saves nothing', await handOver(blob, name, nav('AbortError'), doc) === 'closed' && !made.length);
  check('a browser that wants a tap first says so', await handOver(blob, name, nav('NotAllowedError'), doc) === 'tap' && !made.length);
  check('with no share sheet it is downloaded', await handOver(blob, name, {}, doc) === 'saved' && made[0] === name);
  let drawn = 0, sizes = 0; const P2 = makePhotoAgain({ canvas: { toBlob: f => f(drawn ? blob : null) }, draw: () => drawn++, fine: () => sizes++ });
  P2.enter(); const first = P2.shoot(), second = P2.shoot();
  check('one press, one picture, drawn as it is taken', await first === 'tap' && await second === null && drawn === 1);
  check('...kept for the tap that is wanted, not drawn again', await P2.shoot() === 'tap' && drawn === 1);
  P2.leave(); check('the full-size picture goes on and off with the mode', sizes === 2);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
