// The storm, without a browser: where its rain falls, its lightning and thunder, its gusts, and that it sleeps under
// every other sky. usage: node tools/scenerystormtest.node.mjs
import * as THREE from 'three';
import { Storm, rainPlaces, flashAt, gustAt, SOUND } from '../src/storm.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
import { SKIES } from '../src/sky.js';
import { makeWeather, makeNoise2D } from '../src/textures.js';

let fails = 0;
const check = (ok, what, more = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ' (' + more + ')' : ''}`); if (!ok) fails++; };

const w = makeWeather(), noise = makeNoise2D();
const map = makeSkyClouds(SKIES.storm.cloud, { cov: w.cov, top: w.top, N: w.N, data: w.texture.image.data }, { data: noise.image.data, N: noise.image.width });
const places = rainPlaces(map), low = 1400 + SKIES.storm.cloud.lift;
check(low === 950, 'the storm\'s clouds begin at 950 m');
check(places.length >= 20 && places.every(p => p.x >= 0 && p.x <= 65536 && p.r >= 900), 'there are towers all over the map for rain to fall from', `${places.length} of 256 squares`);
let tall = 0; for (const t of map.top) if (t > 0.42) tall++;
check(tall / map.top.length > 0.06 && tall / map.top.length < 0.3, 'most of the sky above the deck is open to fly in', `towers over ${(100 * tall / map.top.length).toFixed(0)}%`);

// a flash: up fast, two pulses, gone in 0.7 s
let peaks = 0, most = 0; for (let t = 0.002; t < 0.8; t += 0.002) { const a = flashAt(t - 0.002), b = flashAt(t), c = flashAt(t + 0.002); if (b > a && b >= c) peaks++; most = Math.max(most, b); }
check(peaks === 2 && most <= 1 && flashAt(-0.1) === 0 && flashAt(0.71) === 0 && flashAt(0.69) < 0.01, 'a flash is two pulses and over in 0.7 s', `peaks ${peaks}`);
const g = {}; let lo = 9, hi = 0, jump = 0, was = null;
for (let t = 0; t < 300; t += 1 / 60) { gustAt(t, g); lo = Math.min(lo, g.k); hi = Math.max(hi, g.k); if (was != null) jump = Math.max(jump, Math.abs(g.k - was)); was = g.k; if (Math.abs(Math.hypot(g.x, g.z) - 1) > 1e-9) jump = 9; }
check(lo >= 0 && hi <= 1 && hi > 0.8 && lo < 0.2 && jump < 0.05, 'gusts run from a breeze to a gale without a jolt', `${lo.toFixed(2)} to ${hi.toFixed(2)}`);

// ten minutes of flying through it, and across the world's seam
const told = [], heard = [], lit = [];
const u = v => ({ value: v }), shared = { uVeilRes: u(new THREE.Vector2(800, 400)), uTime: u(0), uNoise: u(null), uCloudTex: u(null), uSkyLut: u(null), uSunAz: u(null) };
let now = 0;
const world = { qualityName: 'best', setFlash: (x, y, z, k) => { if (k > 0) lit.push(k); } };
const scene = new THREE.Scene(), S = new Storm({ scene, shared, world, heightAt: () => 0, tell: s => told.push({ ...s, at: now }), thunder: d => heard.push({ d, at: now }) });
const cam = { position: new THREE.Vector3(60000, 500, 38400), };
S.update(cam, 1);
check(scene.children.every(m => !m.visible) && scene.children.length === 3, 'asleep: three things in the scene, none of them drawn');
S.set(true, map, low, [0.2, 0.2, 0.2]);
let rainLow = 0, rainHigh = 0, n = 0, bad = 0, curt = 0;
for (let f = 0; f < 36000; f++) {
  now = 20 + f / 60; cam.position.x += 260 / 60; if (cam.position.x > 65536) cam.position.x -= 65536;
  cam.position.y = f < 18000 ? 500 : 2600;
  S.update(cam, now);
  if (f === 17999) rainLow = S.rain; if (f === 19000) rainHigh = S.rain;
  if (!(S.off.x >= 0 && S.off.x <= 1 && S.rel.length() <= 13.001 && isFinite(S.rel.y))) bad++;
  curt = Math.max(curt, S.curtains.geometry.instanceCount); n++;
}
check(rainLow > 0.3 && rainHigh < 0.02, 'it rains below the clouds and not above them', `${rainLow.toFixed(2)}, ${rainHigh.toFixed(2)}`);
check(bad === 0 && curt <= 14, 'the rain keeps its place round the camera, over the world\'s seam too', `at most ${curt} curtains`);
const gaps = told.slice(1).map((s, i) => s.at - told[i].at);
check(told.length > 50 && Math.min(...gaps) > 4.4, 'strikes are never closer than four and a half seconds', `${told.length} in ten minutes`);
check(told.every(s => s.distance >= 2000 && s.distance < 25000 && Math.abs(s.delay - s.distance / SOUND) < 0.01), 'each says how far off it was and how long its thunder takes', `${Math.min(...told.map(s => s.distance))} to ${Math.max(...told.map(s => s.distance))} m`);
check(heard.length >= told.length - 6 && heard.every(h => told.some(s => s.distance === h.d && Math.abs(h.at - s.at - s.delay) < 0.05)), 'thunder is heard that much later, once for each strike', `${heard.length} heard`);
S.rest();
check(S.rain === 0 && S.gust.k === 0 && scene.children.every(m => !m.visible), 'with the hangar\'s showroom open it does not rain on the aircraft');
cam.position.y = 500; S.update(cam, now + 1);
check(S.rain > 0.3 && S.drops.visible, 'and it comes back when the showroom closes');
S.set(false);
check(S.gust.k === 0 && S.rain === 0 && scene.children.every(m => !m.visible), 'and it goes back to sleep');
const tris = scene.children.reduce((a, m) => a + (m.name === 'rain' ? S.drops.geometry.instanceCount : m.name === 'lightning' ? 46 : 14) * 2, 0);
check(tris < 1700, 'what it draws at most', `3 draw calls, ${tris} triangles`);
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
