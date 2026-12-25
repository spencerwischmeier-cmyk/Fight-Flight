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
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
