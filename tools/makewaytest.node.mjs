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
    const at = p => { v.copy(p).project(cam); return [v.x * W / 2, -v.y * H / 2]; }, me = at(f.pos), he = at(T), d = cam.position.distanceTo(f.pos), F = H / 2 / Math.tan(cam.fov * DEG / 2), dx = Math.abs(he[0] - me[0]) / F * d, dy = (me[1] - he[1]) / F * d;
    if (k < 1 && ((dx < 2.4 && Math.abs(dy) < 1.3) || (dx < 6.7 && Math.abs(dy) < 0.35) || (dx > 1.4 && dx < 3.2 && dy > 0 && dy < 2.7))) R.behind += 1 / 60;          // (the jet as it is seen from behind: body, wings, fins)
    if (was) R.fast = Math.max(R.fast, Math.hypot(me[0] - was[0], me[1] - was[1])); was = me; R.most = Math.max(R.most, Math.abs(rig.way)); R.turned = Math.max(R.turned, cam.quaternion.angleTo(q0) / DEG);
  }
  return Object.assign(R, { end: Math.abs(rig.way) });
}
const ways = [[[-3, -20], [3, 0], 'from below to the sight'], [[0, 0], [0, -20], 'from the sight down'], [[-20, -8], [20, -8], 'across, low'], [[-20, -5], [20, -12], 'aslant'], [[2, -9], [-2, -11], 'hanging there']], N = {}; let sumOld = 0, sumNow = 0;
for (const [a, b, name] of ways) { const old = pass(a, b, 3, false), now = pass(a, b, 3, true); N[name] = [old, now]; sumOld += old.behind; sumNow += now.behind; check(`${name}: seen at least as long as without it`, now.behind <= old.behind + 0.1, `behind the jet for ${now.behind.toFixed(1)} s of 3, was ${old.behind.toFixed(1)}`); }
check('and in all five a good deal longer', sumNow < sumOld * 0.7, `hidden ${sumNow.toFixed(1)} s, was ${sumOld.toFixed(1)}`);
const all = Object.values(N).map(x => x[1]), max = k => Math.max(...all.map(r => r[k]));
check('it slides, it does not jump: two points of the screen in a frame at most, 1.8 metres in all', max('fast') < 2 && max('most') <= 1.81, `${max('fast').toFixed(1)} points, ${max('most').toFixed(1)} m`);
check('the view itself does not turn for it', max('turned') < 0.6, `${max('turned').toFixed(2)} degrees`);
check('and with nothing behind it the jet stands where it always stood', N['from below to the sight'][1].end < 0.1 && pass([0, 12], [5, 14], 1, true).most === 0);
check('nor does it move for one he is aiming at', pass([-2.5, -1], [2.5, 1], 3, true).most === 0 && pass([0, -2.9], [0, 2.9], 1, true).most === 0);
check('with "Shake and darkening" at none it stays put, and from the seat there is nothing to move', pass([0, -9], [0, -9], 1, true, { feel: 0 }).most === 0 && pass([0, -9], [0, -9], 1, true, { mode: 'cockpit' }).most === 0);
// a target that trembles about the jet's middle, and targets that change every half second, one above the jet's middle and one below: no swinging across; and the same at twenty pictures a second
{ const go = (hz, y) => { const f = new Flight({ pitch: 0 }), cam = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000), rig = new CameraRig(cam), T = new THREE.Vector3(); rig.mode = 'chase'; rig.started = true; f.pos.set(30000, 3000, 30000); f.speed = 260; f._sync?.(); f.path.copy(f.forward); f.update(1 / 60, still); let was = 0, sp = 0; const R = { sides: new Set(), jerk: 0, way: [] };
    for (let i = 0; i < 6 * hz; i++) { const e = y(i / hz) * DEG; T.set(0, Math.sin(e), -Math.cos(e)).multiplyScalar(1500).applyQuaternion(f.quat).add(f.pos); rig.quarry = T; rig.update(1 / hz, f, still, W / H); const s = (rig.way - was) * hz; R.jerk = Math.max(R.jerk, Math.abs(s - sp)); was = rig.way; sp = s; if (Math.abs(was) > 0.3) R.sides.add(Math.sign(was)); if ((i + 1) % (hz / 20) === 0) R.way.push(was); } return R; };
  for (const [name, y] of [['a target trembling about the middle of the jet', t => -10.5 + 1.5 * Math.sin(t * 5)], ['targets that change every half second', t => (Math.floor(t * 2) % 2 ? -8 : -13)]]) { const a = go(60, y), b = go(20, y), off = Math.max(...a.way.map((w, i) => Math.abs(w - b.way[i]))); check(`${name}: it keeps to its side, softly, and alike at 20 pictures a second`, a.sides.size <= 1 && b.sides.size <= 1 && a.jerk < 2.5 && b.jerk < 5 && off < 0.35, `sides ${a.sides.size}, ${b.sides.size}; sharpest change ${a.jerk.toFixed(1)}, ${b.jerk.toFixed(1)} m/s in one picture; ${off.toFixed(2)} m apart`); } }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
