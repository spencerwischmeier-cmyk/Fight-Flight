// The searchlights in plain Node: after dark a jet caught in one is shot at straighter, and a lamp shot out is out.
//   node tools/searchlighttest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { game } from '../src/game.js';
import { LIT, DARK, OUT, lamplit } from '../src/searchlight.js';
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const flight = new Flight({ pitch: 0 }), c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = []; let now = 0;
c.onEvent = (name, a) => { if (/^light/.test(name)) news.push([name, a]); }; c.setEnabled(false); c.setLevel('normal'); c.reset(); c.player.invuln = 1e9;
const s = c.spawnCruiser({ x: flight.pos.x, z: flight.pos.z - 3000, heading: 90, radio: false }), at = new THREE.Vector3(), step = (n, p) => { for (let i = 0; i < n; i++) { flight.pos.copy(p()); c.player.pos.copy(flight.pos); c.update(dt, still, now); now += dt; } };
game.scenery = { sky: 'noon' }; step(120, () => s.world([600, 160, 0], at)); check('by day they are off and nothing changes', !s.lamps.burning && s.lamps.wide === 1);
game.scenery.sky = 'night'; step(5, () => s.world([3000, 900, 0], at)); check('after dark they burn; out of their reach the guns shoot wider than by day', s.lamps.burning && !s.lamps.caught && s.lamps.wide === DARK);
let t = 0; while (!s.lamps.caught && t < 60) { step(1, () => s.world([600, 160, -30], at)); t += dt; } check('a jet that hangs about beside it is found, and shot at straighter', s.lamps.caught && s.lamps.wide === LIT && news.some(q => q[0] === 'light' && q[1] === true), `${t.toFixed(1)} s`);
step(240, () => s.world([600, 160, -30], at)); check('and the beam stays on it', s.lamps.caught);
step(90, () => s.world([2500, 1500, 0], at)); check('away from it, it is lost again', !s.lamps.caught && news.at(-1)[1] === false);
const k = s.S.kinds.turret; check('a gun has one copy a light, made once', lamplit(k, LIT) === lamplit(k, LIT) && lamplit(k, 1) === k && lamplit(k, LIT).gunSpread < k.gunSpread && lamplit(k, OUT).gunSpread > lamplit(k, DARK).gunSpread);
for (let i = 0; i < 2; i++) { const L = s.lampAt[i].clone(), from = L.clone().add(new THREE.Vector3(80, 40, 10)); c.cruiser.stops({ prev: from, pos: L.clone().add(new THREE.Vector3(-10, -5, 0)), fat: 1 }); check(`lamp ${i + 1} shot out by the gun`, s.lamps.lamps[i].out && s.lamps.left === 1 - i); }
step(2, () => s.world([600, 160, 0], at)); check('with none left they are guessing', s.lamps.wide === OUT && news.filter(q => q[0] === 'light:out').length === 2);
{ const cam = new THREE.PerspectiveCamera(); cam.position.copy(flight.pos); s.draw(cam); check('no lamp, no beam, no draw call', !s.look.beams.visible); c.spawnCruiser({ x: flight.pos.x, z: flight.pos.z - 1500 }); step(3, () => at.copy(flight.pos)); s.draw(cam); check('sent again it has them back: one draw call for both', s.lamps.left === 2 && s.look.beams.visible && s.look.beams.count === 2); }
console.log(`searchlights: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
