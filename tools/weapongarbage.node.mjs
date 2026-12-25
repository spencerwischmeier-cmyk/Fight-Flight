// What laying out the picture of a fight costs in script and garbage (combat.prepare: jets, puffs, trails), steady even on a busy machine: the same still scene,
// 224 puffs, 8 jets, 10 trails, laid out over and over; with several source folders, turn about in one run, so that what else goes on troubles each alike.
// Every second scene has all of it in the picture; the other half looks the other way. usage: node --expose-gc --max-semi-space-size=128 tools/weapongarbage.node.mjs [src folder] [another ...]
import path from 'node:path';
import * as THREE from 'three';
const dirs = process.argv.length > 2 ? process.argv.slice(2).map(d => path.resolve(d)) : [new URL('../src', import.meta.url).pathname], all = [];
let n = 7; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const SRC of dirs) {
  const { Combat } = await import(`${SRC}/combat.js`), { Flight } = await import(`${SRC}/flight.js`); n = 7;
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }); c.setEnabled(false); c.convoys = false; flight.pos.set(20000, 2000, 20000);
  const idle = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let now = 0; const step = () => { c.update(1 / 60, idle, now); now += 1 / 60; };
  c.spawn(8, { kind: 'fighter', distance: 1500, hold: 99 }); step();
  const at = i => new THREE.Vector3().copy(flight.pos).addScaledVector(flight.forward, 300 + i * 110).addScaledVector(flight.right, (i % 5 - 2) * 90);
  for (let i = 0; i < 8; i++) c.explode(at(i), 1);
  for (let k = 0; k < 10; k++) { const r = c.trails.open(9, 1, 9, 0.8, 0.2), p = at(k); for (let i = 0; i < 40; i++) c.trails.feed(r, p.add(new THREE.Vector3(3, 2, 5)), now - 2 + i * 0.05, 0.03); c.trails.close(r); }
  for (let i = 0; i < 24; i++) step();
  const cams = [at(0), at(0).sub(flight.pos).multiplyScalar(-1).add(flight.pos)].map(to => { const cam = new THREE.PerspectiveCamera(52, 844 / 390, 1, 45000); cam.position.copy(flight.pos).addScaledVector(flight.forward, -22); cam.lookAt(to); cam.updateMatrixWorld(); return cam; });
  for (let i = 0; i < 4000; i++) { c.now += 1e-6; c.prepare(cams[(i >> 6) & 1]); }
  all.push({ SRC, c, cams, t: [[], []], heap: 0, seen: [0, 0] });
}
const N = 150, ROUNDS = 40; global.gc?.();
for (let k = 0; k < ROUNDS; k++) for (const A of all) for (const w of [0, 1]) {
  const h = process.memoryUsage().heapUsed, a = process.hrtime.bigint(); for (let i = 0; i < N; i++) { A.c.now += 1e-6; A.c.prepare(A.cams[w]); }
  A.t[w].push(Number(process.hrtime.bigint() - a) / 1e3 / N); const d = process.memoryUsage().heapUsed - h; if (d > 0) A.heap += d / N / ROUNDS / 2; A.seen[w] = A.c.sprites.count;
}
const say = a => { a.sort((x, y) => x - y); return `${a[0].toFixed(0)} us at best, ${a[a.length >> 2].toFixed(0)} in the best quarter`; };
for (const A of all) console.log(`${path.relative(process.cwd(), A.SRC)}: all in the picture ${say(A.t[0])} (${A.seen[0]} puffs) | all behind ${say(A.t[1])} (${A.seen[1]}) | ${A.heap.toFixed(0)} bytes a frame`);
process.exit(0);
