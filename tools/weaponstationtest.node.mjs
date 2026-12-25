// Is the wingman in the picture? The player flies hard turns both ways, a bank over and pull, a barrel of quick
// reversals and a loop, seen through the game's own camera (CameraRig in src/flight.js), wide and upright, and the
// share of the time the wingman is on the screen is counted. usage: node tools/weaponstationtest.node.mjs
import * as THREE from 'three';
import { Flight, CameraRig } from '../src/flight.js';
import { Combat } from '../src/combat.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, lookX: 0, lookY: 0 };
const p = new THREE.Vector3();
function fly(aspect, secs, stick, assist = true) {
  const flight = new Flight({ pitch: 0 }); flight.assist = assist;
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
  combat.setEnabled(false);
  const camera = new THREE.PerspectiveCamera(60, aspect, 1, 60000), rig = new CameraRig(camera);
  let now = 0, seen = 0, n = 0, worst = 0, w = null;
  const step = (input, count) => {
    flight.update(dt, input); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
    combat.update(dt, input, now); now += dt; rig.update(dt, flight, input, aspect);
    if (!count) return;
    camera.updateMatrixWorld();
    p.copy(w.pos).project(camera); n++;
    const d = w.pos.distanceTo(flight.pos); worst = Math.max(worst, d);
    if (p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) seen++;
  };
  step(still); [w] = combat.spawnFriends(1);
  for (let i = 0; i < 6 * 60; i++) step(still);
  for (let i = 0; i < secs * 60; i++) step({ ...still, ...stick(i * dt) }, true);
  return { seen: Math.round(seen / n * 100), worst: Math.round(worst) };
}
const MOVES = {
  'level flight': [6, () => ({})],
  'a hard turn to the right': [10, () => ({ x: 1, y: -0.3 })],
  'a hard turn to the left': [10, () => ({ x: -1, y: -0.3 })],
  'a full pull and turn': [8, () => ({ x: 0.8, y: 0.6 })],
  'quick reversals': [12, t => ({ x: Math.sin(t * 1.6) > 0 ? 1 : -1 })],
  'a loop': [10, () => ({ y: 1, boost: 1 })],
  'rolling over and pulling (Expert)': [8, t => (t < 0.5 ? { x: 1 } : { y: 1 }), false],
};
for (const [what, [secs, stick, assist]] of Object.entries(MOVES)) {
  const wide = fly(844 / 390, secs, stick, assist), tall = fly(390 / 844, secs, stick, assist);
  check(`${what}: the wingman stays in the picture`, wide.seen >= (what === 'level flight' ? 99 : 85) && wide.worst < 260, `on screen ${wide.seen}% of the time (upright ${tall.seen}%), at most ${wide.worst} m off`);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
