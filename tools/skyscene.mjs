// The whole sky with land, without a browser: the clouds as tools/skysoft.mjs draws them, put behind the island, the ridge clouds, the scud and the rain curtains that
// tools/sceneryview.mjs draws with the machine's own software OpenGL. No aircraft or display (sceneryview's `glare`, `glow`, `sharp`, `dump`, `iris` are handed on). Six pictures of 640 x 300 take about a minute.
//   node tools/skyscene.mjs shots/x.png '[{"sky":"storm","pos":[25600,900,38400],"hdg":0,"pitch":4}, ...]' [w] [h] [cols]       (hdg: 0 looks toward -Z, 90 toward +X; t: seconds)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const [out, list, w = '640', h = '300', cols = '3'] = process.argv.slice(2), views = JSON.parse(list), here = import.meta.dirname, dir = path.join(here, '../shots');
  const soft = views.map((v, i) => ({ frames: 8, scale: 3, ...v, fov: v.fov ?? 52, w: +w, h: +h, blend: 1, dump: `${dir}/scene-${i}.clouds`, out: `${dir}/scene-${i}.png` }));
  const a = spawnSync('node', [path.join(here, 'skysoft.mjs'), JSON.stringify(soft)], { encoding: 'utf8' }); if (a.status) console.log(a.stdout, a.stderr);
  const with1 = import.meta.filename, sc = views.map((v, i) => ({ sky: v.sky, at: v.pos, heading: v.hdg ?? 0, pitch: v.pitch ?? 0, fov: v.fov ?? 52, time: v.t ?? 10, snow: v.snow, low: v.low, fly: v.fly, shed: v.shed, ink: v.ink, with: with1, clouds: `${dir}/scene-${i}.clouds`, towns: 0, photos: 0, worn: v.worn ?? 1, bare: v.bare, turn: v.turn, glare: v.glare, glow: v.glow, sharp: v.sharp, dump: v.dump, iris: v.iris }));
  const b = spawnSync('node', [path.join(here, 'sceneryview.mjs'), out, JSON.stringify(sc), w, h, cols], { encoding: 'utf8' }); console.log(b.stdout.split('\n').map(l => l.slice(0, 200)).join('\n'), b.stderr.slice(0, 2000));
  for (let i = 0; i < views.length; i++) for (const e of ['clouds', 'png']) fs.rmSync(`${dir}/scene-${i}.${e}`, { force: true });
  process.exit(b.status ?? 1);
}
// called by sceneryview for each view: the clouds' picture and its distances, and storm.js as the game would have it there
let storm = null;
const THREE = await import('three'), { game } = await import('../src/game.js'), { Storm } = await import('../src/storm.js'), { SKIES, duskFrom } = await import('../src/sky.js'), { Front } = await import('../src/sky-front.js'), { order } = await import('../src/sky-change.js'), { makeSkyClouds } = await import('../src/sky-clouds.js');
export default ({ scene, world, atmo, cam, v, time }) => {
  const b = fs.readFileSync(v.clouds), w = b.readInt32LE(0), h = b.readInt32LE(4), n = w * h * 4, f = new Float32Array(b.buffer.slice(b.byteOffset + 8, b.byteOffset + 8 + n * 8));
  const tex = a => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
  const far = game.jet.far; far.uCloudTex.value = world.bgPass.u.uClouds.value = tex(f.slice(0, n)); far.uCloudDist.value = tex(f.slice(n));
  const p = { ...(v.sky === 'dusk' ? duskFrom(atmo) : SKIES[v.sky]) }, low = 1400 + (p.cloud?.lift ?? 0), light = atmo.ambSky.map(x => x * 1.5);
  if (!storm) {
    const shared = { uSkyLut: world.shared.uSkyLut, uSunDir: world.shared.uSunDir, uSunAz: world.shared.uSunAz, uNoise: { value: world.noise }, uTime: { value: 0 }, uHazeB: world.haze, uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes };
    storm = new Storm({ scene, shared, world, heightAt: game.scenery.heightAt, tell() {}, thunder() {} }); storm.shared = shared;
  }
  for (const o of scene.children) if (['cloud on the hills', 'rain curtains', 'rain', 'lightning'].includes(o.name) && ![storm.caps.mesh, storm.curtains, storm.drops, storm.bolt].includes(o)) o.visible = false, o.material = new THREE.MeshBasicMaterial();
  storm.set(v.sky === 'storm' || !!p.wall, world.weather, low, light, { night: v.sky === 'night', grey: v.sky === 'overcast', lamps: p.lamps, wall: p.wall }); storm.caps.last = -9; storm.shared.uTime.value = time;
  // (`turn`, as skysoft has it: { to, k, way }. Clouds and rain as they stand then; the light on land and sea is still the old sky's)
  if (v.turn) {
    const w = (v.turn.way ?? v.heading) * Math.PI / 180, q = SKIES[v.turn.to], front = new Front(); front.begin(v.at[0], v.at[2], 0.5 - Math.sin(w), 0.225 + Math.cos(w), v.turn.long ?? 40); front.at(v.turn.k);
    // (the sky's own colours and the daylight on the rain, as far as they have gone over by then: src/sky-change.js)
    const a = p, l = order(a, q, v.turn.k).light, from = atmo.ambSky.slice(), old = atmo.half; atmo.use(v.turn.to, q); const amb = atmo.ambSky.slice(), to = atmo.half; atmo.use(v.sky, a);
    const F = THREE.DataUtils, mixed = new Uint16Array(old.length); for (let i = 0; i < old.length; i++) mixed[i] = F.toHalfFloat(F.fromHalfFloat(old[i]) * (1 - l) + F.fromHalfFloat(to[i]) * l);
    atmo.texture.image.data = mixed; atmo.texture.needsUpdate = true; for (let i = 0; i < 3; i++) light[i] = 1.5 * (from[i] + (amb[i] - from[i]) * l);
    storm.set(v.turn.to === 'storm', makeSkyClouds(q.cloud, { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture.image.data }, { data: world.noise.image.data, N: world.noise.image.width }), 1400 + q.cloud.lift, light, {}); storm.front = front; storm.side = 1; storm.share = 1;
  }
  // (`fly`: metres a second straight ahead for the second and a half before this picture, so that the wisps that stream past the eye are there: src/cloud-wake.js)
  if (v.fly && storm.shreds) {
    const f = path.join(import.meta.dirname, '../shots/soft/shape.bin'), W = storm.shreds; if (fs.existsSync(f)) { world.shapeData = new Uint8Array(fs.readFileSync(f).buffer.slice(20)); world.shapeN = 128; }
    const way = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), p = new THREE.Vector3(); W.world = world; for (let k = 90; k > 0; k--) W.update(p.copy(cam.position).addScaledVector(way, -v.fly * k / 60), time - k / 60);
    if (v.ink) for (let i = 65; i < W.at.count; i++) W.go.setY(i, 0.02); W.at.array = W.at.array.slice(); W.go.array = W.go.array.slice();
    const u = world.cloudPass.u; console.log('wisps standing', [...Array(W.at.count - 65).keys()].filter(i => time - W.at.getW(65 + i) < 0.9).length, 'sun', u.uSunE.value.toArray().map(x => +x.toFixed(2)).join(' '), 'sky', u.uAmbTop.value.toArray().map(x => +x.toFixed(2)).join(' '));
  }
  storm.update(cam, time);
  // (`shed` 1: the shreds an aircraft 22 m ahead has just pulled out of a cloud, for as long as each is before the eye: src/cloud-wake.js)
  if (v.shed && storm.shreds) { const W = storm.shreds, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), q = new THREE.Vector3(), r = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 40; i++) { const age = 0.01 + i / 40 * 0.16; q.set((r(i) - 0.5) * 12, -3 + (r(i + 50) - 0.5) * 3, -26 + 250 * age).applyQuaternion(cam.quaternion).add(cam.position); W.at.setXYZW(i, q.x, q.y, q.z, time - age); W.go.setXYZW(i, d.x * 250, d.y * 250, d.z * 250, r(i + 90)); }
    W.at.array = W.at.array.slice(); W.go.array = W.go.array.slice(); W.mesh.visible = true; }
  if (v.bare) for (const m of [storm.caps.mesh, storm.curtains]) m.visible = false; storm.drops.visible = false;
  for (const m of [storm.caps.mesh, storm.curtains]) for (const k of ['aAt', 'aHow']) { const b = m.geometry.attributes[k]; if (b) b.array = b.array.slice(); }      // (sceneryview keeps a list it has seen once: a fresh copy for each view)
};
