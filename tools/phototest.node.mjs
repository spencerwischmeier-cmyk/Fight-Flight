// Photo mode's camera, in plain Node: it starts where the flying camera was, a drag turns it round the aircraft,
// a pinch zooms within limits, two fingers slide the view, and it never goes under the sea.
// usage: node tools/phototest.node.mjs
import * as THREE from 'three';
import { PhotoCam } from '../src/photo.js';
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
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
