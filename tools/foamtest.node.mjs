// The picture of foam (art/foam-2.webp, src/foam.js) and what is drawn from it: that the net covers just as much as it is asked to, that it is seamless, and that the
// jet's wash (src/sea-wash.js) lies where the jet has been.   node tools/foamtest.node.mjs
import * as THREE from 'three';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ART } from '../src/shell.js';
import { unpack } from '../src/land-worn.js';
import { SeaWash } from '../src/sea-wash.js';
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); }, N = 512;
const p = spawnSync('python3', ['-c', 'import sys; from PIL import Image; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("L").tobytes())', path.join(import.meta.dirname, '../art/foam-2.webp')], { maxBuffer: 1 << 23 }).stdout;
check('the picture is there, four pages of 512 points, and kept for playing with no signal', p.length === N * N * 4 && ART.includes('art/foam-2.webp'));
const d = unpack(p, N), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// (foamCover in foam.js, sharp 1)
const cover = w => { let s = 0; for (let i = 0; i < d.length; i += 4) s += ss(-0.10, 0.14, d[i] / 255 - 1 + w * 1.08); return s / (N * N); }, all = [0.1, 0.3, 0.5, 0.7, 0.9].map(w => [w, cover(w)]);
check('asked for so much foam it covers so much of the water, a tenth either way', all.every(([w, c]) => Math.abs(w - c) < 0.1), all.map(([w, c]) => `${w}: ${c.toFixed(2)}`).join(', '));
const at = (x, y, k) => d[((y & 511) * N + (x & 511)) * 4 + k], step = (x, k) => { let s = 0; for (let y = 0; y < N; y++) s += Math.abs(at(x, y, k) - at(x + 1, y, k)) + Math.abs(at(y, x, k) - at(y, x + 1, k)); return s / N; };
check('no seam where the square meets itself', [0, 1].every(k => step(511, k) < 1.5 * (step(100, k) + step(300, k)) / 2), [0, 1].map(k => `${step(511, k).toFixed(1)} beside ${step(300, k).toFixed(1)}`).join(', '));
const lean = [2, 3].map(k => { let s = 0; for (let i = k; i < d.length; i += 4) s += d[i]; return s / (N * N) / 255; }); check('level on the whole: no side of it is always lit', lean.every(v => Math.abs(v - 0.5) < 0.02), lean.map(v => v.toFixed(3)).join(' '));

const W = new SeaWash({ value: new THREE.Vector3(1, 1, 1) }, { value: new THREE.Vector3(0, 1, 0) }), q = new THREE.Vector3(1000, 18, 1000), v = new THREE.Vector3(0, 0, -240), none = new THREE.Vector3(), w = W.way.array, b = W.born.array;
W.update(1 / 60, q, v, 0, none); check('high up there is none', !W.mesh.visible);
for (let i = 0; i < 300; i++) { q.addScaledVector(v, 1 / 60); W.update(1 / 60, q, v, 1, none); }
check('it lies along the way the jet has come, the first row under it', Math.abs(w[1] - q.z) < 1e-3 && w[9] > q.z && w[9] - q.z < 18 && w[62 * 8 + 1] - q.z > 700 && w[0] === 1000, `${(w[62 * 8 + 1] - q.z).toFixed(0)} m long`);
check('older the farther behind', b[62 * 6] < b[30 * 6] && b[30 * 6] < b[0]); const was = w[41];
W.update(1 / 60, q.add({ x: 65536, y: 0, z: -65536 }), v, 1, new THREE.Vector3(65536, 0, -65536)); check('it is shifted with the world', Math.abs(w[41] - (was - 65536)) < 20 && Math.abs(w[40] - 66536) < 0.1);
for (let i = 0; i < 300; i++) W.update(1 / 60, q, v, 0, none); check('and gone four seconds after', !W.mesh.visible); check('all numbers', w.every(Number.isFinite) && b.every(Number.isFinite));
{ const t = process.cpuUsage(); for (let i = 0; i < 20000; i++) { q.addScaledVector(v, 1 / 60); W.update(1 / 60, q, v, 1, none); } const c = process.cpuUsage(t); check('cheap', c.user / 20000 < 60, `${(c.user / 2e7).toFixed(4)} ms a frame`); }
// ...and hung up in the game as it is there: the real Flight hands it what it needs
{ globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} }; const { game } = await import('../src/game.js'), { World } = await import('../src/world.js'), { Atmosphere } = await import('../src/atmosphere.js'), { Flight } = await import('../src/flight.js');
  const nothing = new Proxy({}, { get: () => () => null }), J = game.jet = { scene: new THREE.Scene(), far: {}, studio: false }, world = new World(nothing, new Atmosphere(), {}); world.seaLight.update(); const f = new Flight({}); f.pos.set(3000, 18, 3000);
  for (let i = 0; i < 90; i++) { f.pos.addScaledVector(f.forward, 4); J.seaWash(1 / 60, f, 1); world.seaLight.update(); } const m = J.scene.children.find(o => o.name === 'wash on the water');
  check('with the game\'s own flight it is laid behind the jet, all numbers', m?.visible && m.geometry.attributes.aWay.array.every(Number.isFinite) && Math.hypot(m.geometry.attributes.aWay.array[0] - f.pos.x, m.geometry.attributes.aWay.array[1] - f.pos.z) < 0.01); J.studio = true; world.seaLight.update(); check('not in the hangar', !m.visible); }
console.log(bad ? `${bad} FAILED` : 'foamtest: all passed'); process.exit(bad ? 1 : 0);
