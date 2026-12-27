// His own jet stands aside in the picture for the chosen target (WAY in src/flight.js): the real camera rig in plain Node. A target two kilometres off drifts through the place behind the jet, from any side.
// usage: node tools/makewaytest.node.mjs        (what it does in a whole fight: tools/hudcover.node.mjs, with OLD=1 and without)
import * as THREE from 'three';
import { Flight, CameraRig } from '../src/flight.js';
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const DEG = Math.PI / 180, W = 844, H = 390, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, lookX: 0, lookY: 0, lookActive: false };
// from (x, y) to (x, y) in degrees off the nose, in `secs`: how long the target lies behind the jet, the quickest the jet moves (points a frame), and how far the view turned
function pass(a, b, secs, on, o = {}) {
  const f = new Flight({ pitch: 0 }), cam = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000), rig = new CameraRig(cam), v = new THREE.Vector3(), T = new THREE.Vector3(), q0 = new THREE.Quaternion(); rig.mode = o.mode ?? 'chase'; rig.started = true; if (o.feel != null) rig.feel = o.feel;
  f.pos.set(30000, 3000, 30000); f.speed = 260; f._sync?.(); f.path.copy(f.forward); const R = { behind: 0, fast: 0, turned: 0, most: 0 }; let was = null; f.update(1 / 60, still); for (let i = 0; i < 180; i++) rig.update(1 / 60, f, still, W / H); q0.copy(cam.quaternion);
  for (let i = 0; i < (secs + 2) * 60; i++) {
    const k = Math.min(1, i / 60 / secs), x = (a[0] + (b[0] - a[0]) * k) * DEG, y = (a[1] + (b[1] - a[1]) * k) * DEG; T.set(Math.sin(x) * Math.cos(y), Math.sin(y), -Math.cos(x) * Math.cos(y)).multiplyScalar(2000).applyQuaternion(f.quat).add(f.pos);
    rig.quarry = on ? T : null; rig.update(1 / 60, f, still, W / H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const at = p => { v.copy(p).project(cam); return [v.x * W / 2, -v.y * H / 2]; }, me = at(f.pos), he = at(T), d = cam.position.distanceTo(f.pos), F = H / 2 / Math.tan(cam.fov * DEG / 2), wide = 9 / d * F, high = 2.9 / d * F;
    if (Math.abs(he[0] - me[0]) < wide && Math.abs(he[1] - me[1]) < high && k < 1) R.behind += 1 / 60;
    if (was) R.fast = Math.max(R.fast, Math.hypot(me[0] - was[0], me[1] - was[1])); was = me; R.most = Math.max(R.most, Math.abs(rig.way)); R.turned = Math.max(R.turned, cam.quaternion.angleTo(q0) / DEG);
  }
  return Object.assign(R, { end: Math.abs(rig.way) });
}
const ways = [[[-3, -20], [3, 0], 'from below to the sight'], [[0, 0], [0, -20], 'from the sight down'], [[-20, -8], [20, -8], 'across, low'], [[-20, -5], [20, -12], 'aslant'], [[2, -9], [-2, -11], 'hanging there']], N = {};
for (const [a, b, name] of ways) { const old = pass(a, b, 3, false), now = pass(a, b, 3, true); N[name] = [old, now]; check(`${name}: the target is seen where the jet hid it`, now.behind < Math.max(0.35, old.behind * (/sight/.test(name) ? 0.3 : 0.2)), `behind the jet for ${now.behind.toFixed(1)} s of 3, was ${old.behind.toFixed(1)}`); }
const all = Object.values(N).map(x => x[1]), max = k => Math.max(...all.map(r => r[k]));
check('it slides, it does not jump: no more than eight points of the screen in a frame, three metres and a half in all', max('fast') < 8 && max('most') <= 3.61, `${max('fast').toFixed(1)} points, ${max('most').toFixed(1)} m`);
check('the view itself does not turn for it', max('turned') < 0.6, `${max('turned').toFixed(2)} degrees`);
check('and with nothing behind it the jet stands where it always stood', N['from below to the sight'][1].end < 0.1 && pass([0, 12], [5, 14], 1, true).most === 0);
check('with "Shake and darkening" at none it stays put, and from the seat there is nothing to move', pass([0, -9], [0, -9], 1, true, { feel: 0 }).most === 0 && pass([0, -9], [0, -9], 1, true, { mode: 'cockpit' }).most === 0);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
