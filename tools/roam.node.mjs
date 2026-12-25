// Does the land cost a hitch when one flies to it? The real scenery.js behind stand-ins for the graphics chip and the jet, flown low over the towns, into the gorge and
// up to the cold north at 340 m/s, frame by frame. The same flight in several processes one after another, and for every frame the least time any of them took: what other programs
// do to a frame falls away, what is built or worked out on the way stays. Prints the longest frames and where they came.
// usage: [TURN=storm,noon] node tools/roam.node.mjs [src folder] [runs, 3] [sky, dusk]      (TURN: two changes of weather in flight as well)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const OUT = '/tmp/ff-roam-' + (process.env.ROAM ?? process.pid) + '.json', SRC = path.resolve(process.argv[2] || new URL('../src', import.meta.url).pathname), runs = +(process.argv[3] ?? 3), sky = process.argv[4] ?? 'dusk', URLS = p => `file://${SRC}/${p}.js`;
if (!process.env.ROAM) {
  const all = []; for (let i = 0; i < runs; i++) { const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, SRC, '1', sky], { env: { ...process.env, ROAM: String(process.pid) }, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status) { console.log(r.stderr.slice(-600)); process.exit(1); } all.push(JSON.parse(fs.readFileSync(OUT, 'utf8'))); }
  let from = 0;
  for (const [k, [name, n]] of all[0].legs.entries()) {
    const best = Array.from({ length: n }, (_, i) => Math.min(...all.map(a => a.ms[from + i]))), sum = best.reduce((a, b) => a + b, 0), s = best.slice().sort((a, b) => a - b), top = [...best.keys()].sort((a, b) => best[b] - best[a]).slice(0, 5);
    console.log(`${name.padEnd(26)} middle ${s[n >> 1].toFixed(3)} ms, over 2 ms in ${best.filter(x => x > 2).length} frames, over 6 in ${best.filter(x => x > 6).length}; the longest ${top.map(i => `${best[i].toFixed(1)} at ${(i / 60).toFixed(1)} s`).join(', ')}`);
    from += n;
  }
  fs.unlinkSync(OUT);
  process.exit(0);
}
const THREE = await import('three');
globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import(URLS('game')), { Atmosphere } = await import(URLS('atmosphere')), { World } = await import(URLS('world'));
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200); world.cloudsOn = false; world.resize(320, 180); world.backdrop = { parent: 1 };
const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged: () => ({}), group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: false, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
(await import(URLS('scenery'))).install();
const G = game.scenery, cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 80000), ms = [], legs = [], near = d => d - 65536 * Math.round(d / 65536); let t = 1, i = 0;
const isle = k => G.islands.find(s => s.kind === k) ?? G.islands.find(s => s.name === k), to = new THREE.Vector3();
if (sky !== 'dusk') G.setSky(sky);
const WHO = process.env.WHO, slow = [];
// (the processor's own time for this thread, where this Node can say: other programs' turns are not in it)
const cpu = process.threadCpuUsage ? () => { const c = process.threadCpuUsage(); return (c.user + c.system) / 1000; } : () => performance.now();
const frame = () => { t += 1 / 60; game.flight.pos.copy(cam.position); cam.updateMatrixWorld(); const h = WHO && process.hrtime.bigint(), a = cpu(); emit('frame', 1 / 60, t); world.render(cam, t, i++); ms.push(cpu() - a); if (WHO && ms.at(-1) > (+WHO || 5) && legs.length) slow.push([legs.length, i, ms.at(-1), Number(h / 1000n), Number(process.hrtime.bigint() / 1000n)]); };
// (the title screen first: so long that all it makes ready is ready, then the flight)
const leg = (name, n, step) => { for (let k = 0; k < n; k++) { step?.(k); frame(); } legs.push([name, n]); };
cam.position.set(25600, 3000, 38400); leg('the title, 20 s', 1200); game.started = true;
const fly = (name, s, secs, high) => {
  const at = { x: cam.position.x, y: cam.position.y, z: cam.position.z }, dx = near(s.x - at.x), dz = near(s.z - at.z), far = Math.hypot(dx, dz), v = 340 / 60;
  leg(name, Math.min(Math.round(far / v), secs * 60), k => { const left = far - k * v; cam.position.x += dx / far * v; cam.position.z += dz / far * v; const y = Math.max(high, (G.heightAt(cam.position.x, cam.position.z) ?? 0) + 60); cam.position.y += (y - cam.position.y) * 0.03; to.set(cam.position.x + dx, cam.position.y - 20, cam.position.z + dz); cam.lookAt(to); });
};
leg('take-off', 120);
// (missions turn the weather: asked for at the briefing, as they do, then turned in flight)
if (process.env.TURN) { const [to1, to2] = process.env.TURN.split(','); game.started = false; for (const n of [to1, to2]) G.prepareSky(n, true); leg('the briefing', 400); game.started = true; for (const n of [to1, to2]) { G.changeSky(n, 20); leg('the weather turns: ' + n, 1500, () => { cam.position.x += 5; }); } }
for (const [name, kind, high] of [['to the great island', 'mountain', 300], ['to the cliffs', 'cliffs', 300], ['to the gorge', 'gorge', 200], ['to the cold north', 'north', 300], ['to the atoll', 'atoll', 100]]) { const s = isle(kind); if (s) fly(name, s, 200, high); }
globalThis.slowFrames = slow;
fs.writeFileSync(OUT, JSON.stringify({ legs, ms: ms.map(x => +x.toFixed(3)) }));
process.exit(0);
