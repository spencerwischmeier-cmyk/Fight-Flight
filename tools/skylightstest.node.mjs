// The sky's small moving things, without a browser: the lights of far aircraft (src/far-lights.js), the wet glass in a cloud and
// the far lightning of the night (src/storm.js), and that a cloud's question on the processor follows the shader's numbers.
// usage: node tools/skylightstest.node.mjs
import * as THREE from 'three';
import fs from 'node:fs';
import { game } from '../src/game.js';
import { FarLights, sideSeen, strobe, GREEN, RED, WHITE } from '../src/far-lights.js';
import { Storm } from '../src/storm.js';
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
const v = (x, y, z) => new THREE.Vector3(x, y, z);
check('its right wing toward you shows green, its left red, from behind white', sideSeen(1, 0, 0, v(1, 0, 0), v(0, 0, -1)) === GREEN && sideSeen(-1, 0, 0, v(1, 0, 0), v(0, 0, -1)) === RED && sideSeen(0, 0, 1, v(1, 0, 0), v(0, 0, -1)) === WHITE);
let lit = 0, both = 0; for (let t = 0; t < 14; t += 0.01) { if (strobe(t, 0)) lit++; if (strobe(t, 0) && strobe(t, 1)) both++; }
check(`a flash is lit a small part of the time (${(lit / 14).toFixed(1)}%), and two aircraft are not in step`, lit > 60 && lit < 200 && both === 0);
const far = { uCloudTex: { value: null }, uCloudDist: { value: null }, uVeilRes: { value: new THREE.Vector2(844, 390) } }, scene = new THREE.Scene(), L = new FarLights(scene, far);
const craft = (x, o = {}) => ({ alive: true, pos: v(x, 3000, 0), fwd: v(0, 0, -1), right: v(1, 0, 0), ...o });
game.combat = { enemies: [craft(2000), craft(-2500), craft(0, { alive: false }), craft(900, { ship: true })], friends: [craft(500)] };
L.update(v(0, 3000, 5000), 0.8, 1); const n = L.mesh.geometry.drawRange.count;
check(`at night three aircraft are lit, not the dead one nor the ship (${n} points)`, L.mesh.visible && n >= 3 && n <= 6);
L.update(v(0, 3000, 5000), 0.8, 0); check('at noon none is drawn', !L.mesh.visible);
game.combat.enemies = Array.from({ length: 60 }, (_, i) => craft(i * 10)); L.update(v(0, 3000, 5000), 0, 1);
check('sixty aircraft do not overrun the buffer', L.mesh.geometry.drawRange.count <= 64);
// the storm's object under other skies
let thick = 0, flash = [0, 0, 0, 0, 1];
const world = { cloudAt: () => thick, setFlash: (...a) => { flash = a; }, qualityName: 'best' }, u = x => ({ value: x });
const shared = { ...far, uTime: u(0), uNoise: u(null), uSkyLut: u(null), uSunAz: u(new THREE.Vector2()) };
const S = new Storm({ scene, shared, world, heightAt: () => 0, tell: () => { told++; }, thunder: () => { told++; } }); let told = 0;
const N = 512, map = { N, cov: new Float32Array(N * N), top: new Float32Array(N * N) }; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = (y * 32 + 9) * N + x * 32 + 9; map.cov[i] = 0.9; map.top[i] = 0.8; }
const cam = { position: v(25600, 3000, 38400) };
S.set(false, map, 1400, [1, 1, 1], { night: false, lamps: 0 });
S.update(cam, 1); check('in clear air nothing is drawn', !S.drops.visible && S.wet === 0);
thick = 0.9; for (let t = 1; t < 4; t += 0.016) S.update(cam, t);
check(`in a cloud the glass gets wet (${S.wet.toFixed(2)}), with no rain`, S.wet > 0.8 && S.drops.visible && S.rain === 0 && S.u.uRain.value === 0);
thick = 0; for (let t = 4; t < 14; t += 0.016) S.update(cam, t);
check('and dries outside', S.wet === 0 && !S.drops.visible && told === 0);
S.set(false, map, 1400, [1, 1, 1], { night: true, lamps: 1 }); let most = 0, nearest = 1e9, flashes = 0, was = 0, glow = 1;
for (let t = 20; t < 140; t += 0.016) { S.update(cam, t); const k = flash[3]; if (k > 0.3) { nearest = Math.min(nearest, Math.hypot(flash[0] - cam.position.x, flash[2] - cam.position.z)); glow = flash[4]; } if (k > 0.3 && was <= 0.3) flashes++; was = k; most = Math.max(most, k); }
check(`at night a tower far off is lit now and then (${flashes} pulses in two minutes, the nearest ${(nearest / 1000).toFixed(1)} km), next to none of it here, nobody told`, flashes >= 8 && flashes <= 48 && nearest >= 16900 && glow < 0.1 && told === 0 && most < 2);
// the processor's cloud and the chip's: the same numbers in both
const gl = fs.readFileSync(new URL('../src/shaders.js', import.meta.url), 'utf8'), js = fs.readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
const a = gl.match(/return mix\(torn, ([\d.]+) \+ \(n\.g \* ([\d.]+) \+ n\.b \* ([\d.]+) \+ n\.a \* ([\d.]+) - ([\d.]+)\) \* ([\d.]+)/), b = js.match(/torn \+ \(([\d.]+) \+ \(n\[1\] \* ([\d.]+) \+ n\[2\] \* ([\d.]+) \+ n\[3\] \* ([\d.]+) - ([\d.]+)\) \* ([\d.]+)/);
check('cloudAt() reads the billows as the shader does', !!a && !!b && a.slice(1).every((x, i) => +x === +b[i + 1]));
// one sky turning into another (src/sky-change.js), with the real atmosphere and the real world behind a stand-in for the chip
const { Atmosphere } = await import('../src/atmosphere.js'), { World } = await import('../src/world.js'), { SKIES, duskFrom } = await import('../src/sky.js'), { makeSkyClouds } = await import('../src/sky-clouds.js');
const { makeSkyChange, mixLook, solid, sunLeft } = await import('../src/sky-change.js');
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), W = new World(new Proxy({}, { get: () => () => null }), atmo, { shapeSize: 4 }), all = { dusk: duskFrom(atmo), ...SKIES };
atmo.keep('dusk'); const duskMap = { cov: W.weather.cov, top: W.weather.top, N: W.weather.N, data: W.weather.texture.image.data }, maps = new Map([['dusk', duskMap]]), mapOf = name => { if (!maps.has(name)) maps.set(name, makeSkyClouds(all[name].cloud, duskMap, { data: W.noise.image.data, N: W.noise.image.width })); return maps.get(name); };
let up = 'dusk', sets = 0, land = null; const foul = { on: false, share: 1 };
const setSky = name => { sets++; atmo.use(name, all[name]); W.applyAtmosphere(all[name]); W.setClouds(mapOf(name), all[name].cloud); foul.on = name === 'storm'; up = name; };
const C = makeSkyChange({ atmo, world: W, skies: all, setSky, prepareSky: n => { atmo.prepare(n, all[n]); }, now: () => up, storm: foul, clouds: mapOf, turned: n => { up = n; }, weather: n => { foul.on = n === 'storm'; }, light: p => { land = { sun: p.landSun, amb: p.landAmb, env: p.env }; } });
const seen = () => { const b = W.bgPass.u, c = W.cloudPass.u, L = atmo.half, px = i => THREE.DataUtils.fromHalfFloat(L[i]); return [...c.uSunE.value.toArray(), ...c.uAmbTop.value.toArray(), ...b.uAmbSky.value.toArray(), ...b.uWater.value.toArray(), ...b.uVeil.value.toArray(), b.uVeilLook.value.w, b.uStars.value, b.uGlint.value, b.uBow.value, b.uSea.value, b.uFront.value.z, atmo.sunDir.x, atmo.sunDir.y, atmo.sunDir.z, px(4 * 640), px(4 * 3000 + 1), px(4 * 6000 + 2), W.meet?.split ? NaN : W.cloudDense]; };      // (two layers at two heights: the camera goes from one to the other in the clear strip between, `open` below)
const overhead = () => { const c = W.shared.uCamPos.value, d = W.field.uDrift.value, m = v => Math.floor(v / 128) & 511; return W.weather.cov[m(c.z - d.y) * 512 + m(c.x - d.x)]; };
const names = ['dusk', 'noon', 'storm', 'night', 'mist', 'rainbow', 'overcast', 'dawn', 'dusk']; let jump = 0, where = '', swapped = 1, exact = true, open = true, parted = 0, t = 100;
for (let n = 1; n < names.length; n++) {
  const first = seen(); setSky(names[n]); const last = seen(); setSky(names[n - 1]);
  const span = first.map((x, i) => Math.max(Math.abs(x - last[i]), i > 20 ? 1 : 0.02, 0.3 * Math.max(Math.abs(x), Math.abs(last[i]))));
  C.start(names[n], 16); let old = seen(), map = W.weather.cov;
  for (let k = 0; k < 60 * 17; k++) {
    const lift = W.cloudLift; t += 1 / 60; C.step(t); W.meet?.map.rows(16, W.field.uDrift.value.x, W.field.uDrift.value.y); const v = seen();
    if (W.meet?.split && W.cloudLift !== lift) { parted++; if (overhead() > 0.004) open = false; }
    if (W.weather.cov !== map && !C.front && C.to) swapped = Math.min(swapped, 1 - W.cloudDense);
    map = W.weather.cov;
    v.forEach((x, i) => { const j = Math.abs(x - old[i]) / span[i]; if (j > jump) { jump = j; where = `${names[n - 1]} to ${names[n]}, number ${i}, ${(k / 60).toFixed(1)} s`; } }); old = v;
  }
  if (up !== names[n] || C.to || old.some((x, i) => Math.abs(x - last[i]) > 1e-6)) exact = false;
}
check(`eight skies turn one into the next with no jump: the most in a frame is ${(100 * jump).toFixed(1)}% of the way (${where})`, jump < 0.035);
check(`and each ends exactly as its preset has it; between two layers at two heights the camera changes over with no cloud above or below it, once a change (${parted})`, exact && swapped === 1 && open && parted === 4);
C.start('noon', 10); for (let k = 0; k < 120; k++) C.step(t += 1 / 60); C.stop(); setSky('night'); C.step(t += 1 / 60);
check('dropped half way, another sky can be put up at once', !C.to && up === 'night' && W.cloudDense === 1 && atmo.sunElevation === SKIES.night.el * Math.PI / 180);
check('a sky nobody knows is refused, and the one that is up is no work', !C.start('fog') && C.start('night') && !C.to);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
