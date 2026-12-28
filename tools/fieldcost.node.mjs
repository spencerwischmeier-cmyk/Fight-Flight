// What the place of take-off and landing costs to draw: the real scenery behind stand-ins, looked at from five spots of a take-off and a landing.
// Prints, for each, the drawings and triangles in view, the scenery's own script a frame, and the dearest drawings (the aircraft, the clouds and the passes over the whole picture are not in it).
// Compare two copies: a frame at the runway should not be dearer than one over the towns.
// usage: node tools/fieldcost.node.mjs [src folder] [sky, noon] [all] [spare=0 to 3]      (all: every drawing by name, not the dearest eight)
import path from 'node:path';
const SRC = path.resolve(process.argv[2] || new URL('../src', import.meta.url).pathname), sky = process.argv[3] ?? 'noon', all = process.argv.includes('all'), URLS = p => `file://${SRC}/${p}.js`;
const THREE = await import('three');
globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import(URLS('game')), { Atmosphere } = await import(URLS('atmosphere')), { World } = await import(URLS('world'));
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200); world.cloudsOn = false; world.resize(1688, 780); world.backdrop = { parent: 1 };
const jet = { scene, studio: false, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged: () => ({}), group: new THREE.Group() };
Object.assign(game, { renderer: chip, world, atmo, jet, flight: { pos: new THREE.Vector3(25600, 3000, 38400) }, params: new URLSearchParams(''), started: false, paused: false, mode: 'free', combat: { enemies: [], friends: [] } });
(await import(URLS('scenery'))).install();
const G = game.scenery, cam = new THREE.PerspectiveCamera(52, 844 / 390, 1, 80000), S = 65536; let t = 1, i = 0; world.spare = Number((process.argv.find(a => a.startsWith('spare=')) ?? 'spare=0').slice(6));      // (spare=0 to 3: with that much of the small things given up, governor.js)
if (sky !== 'dusk') G.setSky(sky);
const b = G.base, at = b?.pos ?? b, { FIELD } = await import(URLS('base'));
if (!Number.isFinite(at?.x) || !Number.isFinite(b.heading ?? b.ax)) { console.log('no airfield here'); process.exit(1); }
const L = FIELD.runL /* (half its length) */, dx = b.ax ?? Math.cos(b.heading), dz = b.az ?? Math.sin(b.heading), y0 = b.height ?? G.heightAt(at.x, at.z) ?? 0;
const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // (not threadCpuUsage: it moves in steps of up to 4 ms)
// (gives the middle and the longest time of its script a frame, the longest of the later ones: the first frames at a spot are a jump no flight makes)
const frames = n => { const ms = []; for (let k = 0; k < n; k++) { t += 1 / 60; game.flight.pos.copy(cam.position); cam.updateMatrixWorld(); const a = cpu(); emit('frame', 1 / 60, t); world.render(cam, t, i++); if (k >= 40) ms.push(cpu() - a); } ms.sort((x, y) => x - y); return [ms[ms.length >> 1], ms.at(-1)]; };
// (where the camera is along the runway, beside it and above it, and where it looks the same way)
const SPOTS = [['over the runway, low', [0, 0, 600], [0, 0, 0]], ['behind the aircraft, about to roll', [-L - 22, 0, 7], [L, 0, 0]], ['half-way down the runway', [0, 0, 6], [L, 0, 0]], ['on the apron side, looking across', [0, -160, 9], [120, 200, 0]], ['on the way down, 1.5 km out', [-L - 1500, 0, 90], [0, 0, 0]], ['on the way down, 300 m out', [-L - 300, 0, 24], [0, 0, 0]]];
const box = new THREE.Frustum(), M = new THREE.Matrix4(), put = (o, [a, s, up]) => o.set(at.x + dx * a - dz * s, y0 + up, at.z + dz * a + dx * s), look = new THREE.Vector3();
put(cam.position, [-L, 0, 300]); frames(300); game.started = true;
for (const [name, from, to] of SPOTS) {
  put(cam.position, from); cam.lookAt(put(look, to)); cam.updateMatrixWorld(); const [mid, top] = frames(240);
  scene.updateMatrixWorld(true); cam.updateProjectionMatrix(); box.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const list = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine) || !o.layers.test(cam.layers) || (o.frustumCulled && !box.intersectsObject(o))) return;
    const g = o.geometry, all = g.index?.count ?? g.attributes.position?.count ?? 0, n = o.userData.sight?.n ? o.userData.sight.triangles * 3 : Math.max(0, Math.min(all - g.drawRange.start, g.drawRange.count)), times = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (Number.isFinite(g.instanceCount) ? g.instanceCount : 1) : 1;
    let label = o.name; for (let p = o.parent; !label && p; p = p.parent) label = p.name;
    if (n * times > 0) list.push([o.isMesh ? n / 3 * times : 0, `${label || o.type}${times > 1 ? ' x' + times : ''}`]);
  });
  list.sort((a, c) => c[0] - a[0]);
  console.log(`${name.padEnd(36)} ${String(list.length).padStart(3)} draws ${(list.reduce((n, l) => n + l[0], 0) / 1000).toFixed(1).padStart(7)}k triangles   script ${mid.toFixed(2)} ms, at most ${top.toFixed(1)}   ${list.slice(0, all ? 999 : 8).map(([n, k]) => `${k} ${(n / 1000).toFixed(1)}k`).join(', ')}`);
}
process.exit(0);
