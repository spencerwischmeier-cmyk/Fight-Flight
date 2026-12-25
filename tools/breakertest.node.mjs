// The icebreaker in plain Node: its shape, how it sails, shoots and sinks in the real fight, and the ice it leaves.
//   node tools/breakertest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { SHIPS } from '../src/weapon-data.js';
import { buildBreaker, buildFloe } from '../src/hideout-breaker.js';
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let fails = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, tri = g => g.attributes.position.count / 3;
{ const g = buildBreaker(), f = buildFloe(); g.computeBoundingBox(); const b = g.boundingBox; check('its shape', tri(g) < 700 && tri(f) <= 20 && [...g.attributes.position.array, ...g.attributes.normal.array, ...f.attributes.normal.array].every(Number.isFinite) && b.max.z - b.min.z > 118 && b.max.z - b.min.z < 126, `${tri(g)} triangles, a floe ${tri(f)}, ${(b.max.z - b.min.z).toFixed(0)} m as modelled`); }
const flight = new Flight({ pitch: 0 }), jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, c = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight }), news = []; let now = 0;
c.onEvent = (name, a, b) => news.push([name, a, b]); c.setEnabled(false); c.setLevel('normal'); c.reset(); c.player.invuln = 1e9;
const step = n => { for (let i = 0; i < n; i++) { c.update(dt, still, now); now += dt; } }, B = c.breakers;
check('nothing of it is there until one is sent', !B.built && !B.ship.visible && !B.floe.visible);
flight.pos.set(0, 300, 0); c.player.pos.copy(flight.pos); const [e] = c.spawnShips([{ kind: 'breaker', x: 0, z: -1500, heading: 90 }]), x0 = e.pos.x;
check('a ship like the others', e.kind === 'breaker' && e.ship && !e.site && c.shipsAlive === 1 && e.k === SHIPS.breaker && e.hp === Math.round(420 * c.level.armour));
let shots = 0; const foe = c._foeRound; c._foeRound = function (...a) { shots++; return foe.apply(this, a); }; let msl = 0; const launch = c._launch; c._launch = function (...a) { msl++; return launch.apply(this, a); };
c.player.invuln = 0; c._hurt = () => {}; for (let i = 0; i < 40; i++) { step(60); flight.pos.set(e.pos.x, 300, e.pos.z + 1200); c.player.pos.copy(flight.pos); }
check('it sails, slowly, and leaves broken ice', x0 - e.pos.x > 200 && x0 - e.pos.x < 320 && B.list.filter(f => f.on).length > 60, `${(x0 - e.pos.x).toFixed(0)} m in 40 s, ${B.list.filter(f => f.on).length} floes`);
check('light guns, no missiles', shots > 20 && msl === 0, `${shots} rounds`);
const cam = new THREE.PerspectiveCamera(); cam.position.set(e.pos.x, 200, e.pos.z + 500); c.fleet.begin(); c.fleet.add(e); c.fleet.finish(); B.draw(now); check('drawn: the ship and the floes, two calls', B.ship.visible && B.ship.count === 1 && B.floe.count > 60);
{ const v = new THREE.Vector3(65536, 0, 0), f = B.list.find(q => q.on), was = f.x; c.shift(v); check('the world wrapped round: the ice comes along', f.x === was + 65536); }
{ let t = 1e9; for (let q = 0; q < 6; q++) { const a = process.cpuUsage().user; for (let i = 0; i < 500; i++) { B.update(dt); B.draw(now); } t = Math.min(t, (process.cpuUsage().user - a) / 5e5); } check('script a frame', t < 0.12, `${t.toFixed(3)} ms with every floe`); }
c._hitEnemy(e, 9999); step(60 * 30); check('sunk like any other', !e.alive && e.sink <= 0 && news.some(n => n[0] === 'kill'));
c.reset(); { const kinds = () => { c.reset(); c.alarm = true; const L = c._convoy() ?? []; return L.map(q => q.kind).join(); }, warm = kinds(); game.scenery = { north: { mouth: { x: flight.pos.x + 3000, z: flight.pos.z } } }; const cold = kinds(); game.scenery = null; check('a convoy up north has one for its escort', /escort/.test(warm) && !/breaker/.test(warm) && /breaker/.test(cold) && !/escort/.test(cold), `${warm} | ${cold}`); }
c.reset(); check('cleared away', !B.any && !B.floe.visible);
console.log(`breaker: ${passed} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
