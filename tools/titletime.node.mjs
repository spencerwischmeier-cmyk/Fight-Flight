// What is made a piece a frame behind the title screen, once somebody is near the airfield: how many frames that takes, and the longest pieces. A player who presses Fly
// before it is done has the rest made while flying: a piece must then be short (a frame at 60 a second is 16.7 ms, and a phone is some two or three times slower than this machine).
// The same frames are run in several fresh programs and for each the least time counts: what others do to this machine falls away.
// usage: node tools/titletime.node.mjs [src folder] [runs, 5] [frames, 900]
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const [src = new URL('../src', import.meta.url).pathname, runs = '5', frames = '900', child] = process.argv.slice(2), SRC = path.resolve(src), N = +frames;
if (!child) {
  const best = new Float64Array(N).fill(1e9); let left = null, named = null;
  for (let r = 0; r < +runs; r++) {
    const o = spawnSync(process.execPath, [process.argv[1], SRC, '1', frames, 'child'], { encoding: 'utf8', maxBuffer: 1e8 }), line = o.stdout?.split('\n').find(l => l.startsWith('{')); if (!line) { console.log('no answer', (o.stderr ?? '').slice(0, 600)); process.exit(1); }
    const j = JSON.parse(line); j.ms.forEach((m, i) => { if (m < best[i]) best[i] = m; }); left = j.left; named = j.named;
  }
  const order = [...best.keys()].sort((a, b) => best[b] - best[a]), over = k => best.filter(m => m > k).length, all = left.findIndex(n => n === 0);
  console.log(`all made after ${all < 0 ? 'more than ' + N : all} frames (${((all < 0 ? N : all) / 60).toFixed(1)} s at 60 a second); ${over(4)} frames over 4 ms, ${over(8)} over 8; all of it ${best.reduce((a, b) => a + b, 0).toFixed(0)} ms`);
  for (const i of order.slice(0, 22)) console.log(`${best[i].toFixed(1).padStart(6)} ms  frame ${String(i).padStart(4)}  ${named[i]}`);
  process.exit(0);
}
const THREE = await import('three'), URLS = p => `file://${SRC}/${p}.js`; globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import(URLS('game')), { Atmosphere } = await import(URLS('atmosphere')), { World } = await import(URLS('world'));
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200); world.cloudsOn = false; world.resize(320, 180); world.backdrop = { parent: 1 };
const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged: () => ({}), group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: false, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
// (whoever takes the next piece off a list calls it at once: which one it was is told by its words)
let said = '', n = 0; const shift = Array.prototype.shift; Array.prototype.shift = function () { const x = shift.call(this); if (typeof x === 'function') said = String(x).replace(/\s+/g, ' ').slice(0, 130) + ' ' + (n++); return x; };
(await import(URLS('scenery'))).install();
const G = game.scenery, cam = new THREE.PerspectiveCamera(52, 844 / 390, 1, 80000), b = G.base; cam.position.set(b.x + 300, b.height + 60, b.z + 200); cam.updateMatrixWorld();
const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (the lesser of the two: the clock counts other programs in, the processor's own count the tidying of memory beside it)
const ms = [], left = [], named = []; let t = 1, idle = 0;
for (let i = 0; i < N; i++) {
  t += 1 / 60; said = ''; const a = performance.now(), c = cpu(); emit('frame', 1 / 60, t); world.render(cam, t, i); ms.push(+Math.min(performance.now() - a, cpu() - c).toFixed(3)); named.push(said); idle = said ? 0 : idle + 1; left.push(idle > 30 ? 0 : 1);
}
console.log(JSON.stringify({ ms, left, named })); process.exit(0);
