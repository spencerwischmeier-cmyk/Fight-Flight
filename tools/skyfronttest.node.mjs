// The weather front (src/sky-front.js) and what the world does with it, checked without a browser.
// usage: node tools/skyfronttest.node.mjs
import * as THREE from 'three';
import { Front, MixedMap, TALL, Standing } from '../src/sky-front.js';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
import { order, sameHeight } from '../src/sky-change.js';
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };

const f = new Front().begin(25600, 38400, 0, 1, 40), spots = []; for (let i = 0; i < 400; i++) spots.push([Math.random() * 65536, Math.random() * 65536]);
f.at(0); check('a front that has not begun has changed nothing anywhere', spots.every(p => f.share(...p) === 0));
f.at(1); check('one that is over has changed all the world', spots.every(p => f.share(...p) === 1));
f.at(0.5); check('it stands over the place it began at, at half time', Math.abs(f.line) < 1 && Math.abs(f.share(25600, 38400) - 0.5) < 1e-6);
let fast = 0, back = false, was = null; for (let k = 0.3; k <= 0.7; k += 1 / 2400) { f.at(k); if (was != null) { if (f.line < was) back = true; if (Math.abs(f.line) < 2500) fast = Math.max(fast, (f.line - was) * 60); } was = f.line; }
check(`in a change of 40 s it goes by at ${Math.round(fast)} m/s at most within 2.5 km (it can be watched)`, !back && fast < 1000 && fast > 200);
f.at(0.42); { const z = 38400 + f.line, w = f.wide; check('the line and its width, as the sea reads them, are where the clouds change', Math.abs(f.share(25600, z) - 0.5) < 0.02 && f.share(25600, z - w * 1.15) > 0.97 && f.share(25600, z + w * 1.15) < 0.03); }

const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), W = new World(new Proxy({}, { get: () => () => null }), atmo, { shapeSize: 4 }), all = { dusk: duskFrom(atmo), ...SKIES };
const dusk = { cov: W.weather.cov, top: W.weather.top, N: 512, data: W.weather.texture.image.data }, noise = { data: W.noise.image.data, N: W.noise.image.width }, maps = {}; for (const n in all) maps[n] = makeSkyClouds(all[n].cloud, dusk, noise);
// the ray's two promises, under a mixed map: no cloud nearer than it says, and none taller near by
const M = new MixedMap(maps.overcast, maps.storm, 5, -3, f, noise, 1); M.rows(512, 0, 0);
let near = 0, tall = 0, wall = 0; for (let i = 0; i < 6000; i++) {
  const x = Math.floor(Math.random() * 512), z = Math.floor(Math.random() * 512), o = z * 512 + x, d = M.data[o * 4 + 2] / 2, a = Math.random() * 6.28, r = Math.random() * Math.max(0, d - 1.5);
  const q = ((z + Math.round(Math.sin(a) * r)) & 511) * 512 + ((x + Math.round(Math.cos(a) * r)) & 511); if (d > 2 && M.cov[q] > 0.004) near++;
  const p = ((z + Math.round(Math.sin(a) * 5)) & 511) * 512 + ((x + Math.round(Math.cos(a) * 5)) & 511); if (M.cov[p] > 0.004 && M.top[p] * 255 > M.data[o * 4 + 3] + 1.01) tall++;
}
for (let x = 0; x < 512; x++) for (let j = -8; j < 8; j++) wall = Math.max(wall, M.top[((Math.floor((38400 + f.line) / 128) + j) & 511) * 512 + x]);
check(`a ray may trust the mixed map (${near} clouds nearer than it says, ${tall} taller)`, near === 0 && tall === 0);
check(`along the line stand towers (${wall.toFixed(2)} of 5,000 m)`, wall > TALL * 0.8);
for (let i = 0; i < 64; i++) M.rows(16, 0, 0); const c0 = process.cpuUsage(); for (let i = 0; i < 256; i++) M.rows(16, 0, 0); const ms = process.cpuUsage(c0).user / 256e3; check(`sixteen rows, a frame's worth, take ${ms.toFixed(2)} ms of the processor`, ms < 1.2);

// the world: from one sky's clouds to the other's with no jump in where they are or in their shape
const cam = new THREE.PerspectiveCamera(60, 2, 1, 80000); cam.position.set(25600, 1500, 38400); W.cloudsOn = false; W.resize(320, 160); W.backdrop = { parent: 1 };
const part = d => Math.abs(d - Math.round(d)), pairs = [['overcast', 'storm'], ['storm', 'rainbow'], ['dusk', 'noon'], ['night', 'overcast'], ['mist', 'dawn']]; let slide = 0, swirl = 0, end = true, t = 900;
for (const [a, b] of pairs) {
  W.setClouds(maps[a], all[a].cloud); W.render(cam, t, 0); const u = W.field, front = new Front().begin(25600, 38400, 1, 0, 30);
  W.meetClouds(maps[a], maps[b], all[a].cloud, all[b].cloud, front, 0, !sameHeight(all[a], all[b])); W.meet.sea[1] = 1; let d0 = u.uDrift.value.clone(), w0 = u.uWind.value.clone();
  const look = () => { const d = u.uDrift.value, w = u.uWind.value; slide = Math.max(slide, Math.abs(d.x - d0.x), Math.abs(d.y - d0.y)); swirl = Math.max(swirl, part(w.x - w0.x), part(w.z - w0.z)); d0 = d.clone(); w0 = w.clone(); };
  for (let i = 1; i <= 1800; i++) { W.meetAt(i / 1800); t += 1 / 60; W.render(cam, t, i); look(); }
  // (where the new sky's own map has a cloud, the mixed one has it too: the same spot of the world, a cell's rounding apart)
  const dx = u.uDrift.value.x, mixed = []; for (let x = 0; x < 65536; x += 128) mixed.push(W.weather.cov[(Math.floor((38400 - u.uDrift.value.y) / 128) & 511) * 512 + (Math.floor((x + 64 - dx) / 128) & 511)]);
  W.setClouds(maps[b], all[b].cloud); t += 1 / 60; W.render(cam, t, 0); const ex = u.uDrift.value; let n = 0; for (let x = 0; x < 65536; x += 128) if (Math.abs(mixed[x / 128] - W.weather.cov[(Math.floor((38400 - ex.y) / 128) & 511) * 512 + (Math.floor((x + 64 - ex.x) / 128) & 511)]) > 0.25) n++;
  d0.x -= 128 * Math.round((d0.x - ex.x) / 128); d0.y -= 128 * Math.round((d0.y - ex.y) / 128); look(); if (n > 12 || W.meet) { end = false; console.log(a, b, n); }
}
check(`the clouds slide ${slide.toFixed(2)} m a frame at most, their shapes ${(swirl * 5461).toFixed(2)} m, over five changes and at their ends`, slide < 1 && swirl * 5461 < 1.5);
check('and at the end the new sky\'s clouds stand where its own map has them', end);
{ const o = order(all.overcast, all.storm, 0.35), p = order(all.storm, all.rainbow, 0.35), q = order(all.storm, all.rainbow, 0.38); check(`the light goes before the storm (${o.light.toFixed(2)} at 0.35) and comes after it (${p.light.toFixed(2)}); the sun is in its place before it shines (${q.place.toFixed(2)}, ${q.sun.toFixed(3)})`, o.light > 0.5 && p.light < 0.05 && q.place > 0.98 && q.sun < 0.01); }
W._shape = function () { this._n[0] = 0.86; this._n[1] = this._n[2] = this._n[3] = 0.7; return this._n; };      // (lumpy enough for cloud wherever the map allows it)
// (a cloud's edge, half way to a clear square of the map, may take that square's height for a few metres: hence the room above)
// two layers at two heights: each has its own on its own side of the line, and the strip between them is clear
for (const [a, b, foul, na, nb] of [['mist', 'dawn', 0, [25, 260], [4000, 5600]], ['dawn', 'storm', 1, [4000, 5600], [950, 6400]]]) {
  const g = new Front().begin(25600, 38400, 0, 1, 40); W.setClouds(maps[a], all[a].cloud); W.render(cam, t, 0); W.meetClouds(maps[a], maps[b], all[a].cloud, all[b].cloud, g, foul, true);
  for (let i = 0; i <= 32; i++) { W.meetAt(0.45); W.render(cam, t, i); }
  let wrong = 0, strip = 0, old = 0, fresh = 0; const m = W.meet.map;
  for (let i = 0; i < 40000; i++) {
    const s = (Math.random() * 2 - 1) * 12000 + g.line, x = 25600 + (Math.random() * 2 - 1) * 12000, y = Math.random() * 6500, d = W.cloudAt(x, y, 38400 + s); if (d <= 0) continue;
    const mine = s < g.line ? nb : na; if (s < g.line) fresh++; else old++; if (y < mine[0] || y > mine[1]) wrong++; if (Math.abs(s - g.line) < 150) strip++;
  }
  let near = 0; for (let i = 0; i < 6000; i++) {
    const x = Math.floor(Math.random() * 512), z = Math.floor(Math.random() * 512), d = m.data[(z * 512 + x) * 4 + 2] / 2, w = Math.random() * 6.28, r = Math.random() * Math.max(0, d - 1.5);
    if (d > 2 && m.cov[((z + Math.round(Math.sin(w) * r)) & 511) * 512 + ((x + Math.round(Math.cos(w) * r)) & 511)] > 0.004) near++;
  }
  const u = W.cloudPass.u, off = g.line - g.along(u.uCamPos.value.x, u.uCamPos.value.z), here = off > 0 ? b : a, there = off > 0 ? a : b;
  const told = Math.abs(u.uSplit.value.z - off) < 1e-6 && u.uSplit.value.w > 0 && W.field.uCloudLook.value.x === (all[here].cloud.lift ?? 0) && u.uLookB.value.x === (all[there].cloud.lift ?? 0);
  check(`${a} to ${b}: every cloud at its own sky's height (${old} old and ${fresh} new looked into, ${wrong} wrong), none at the line itself (${strip}), rays may trust the map (${near}), the shader is told which is which`, old > 20 && fresh > 20 && !wrong && !strip && !near && told);
  W.setClouds(maps[b], all[b].cloud); check(`...and when it is over there is one layer again`, u.uSplit.value.w === 0 && !W.meet && W.cloudLift === (all[b].cloud.lift ?? 0));
}
check('dawn\'s high sheets and the mist do not run into the rest', !sameHeight(all.dawn, all.noon) && !sameHeight(all.mist, all.storm) && sameHeight(all.overcast, all.storm) && sameHeight(all.storm, all.rainbow));
// the front that stands (the sky 'front')
{
  const p = all.front, S = new Standing(p.wall), dusk = { cov: W.weather.cov, top: W.weather.top, N: 512, data: W.weather.texture.image.data }, m = makeSkyClouds(p.cloud, dusk, { data: W.noise.image.data, N: W.noise.image.width });
  check(`a flight starts in the clear, ${Math.round(S.along(25600, 38400))} m from the line`, S.along(25600, 38400) > 9000 && S.share(25600, 38400) === 0);
  let wrap = 0; for (const [x, z] of spots) wrap = Math.max(wrap, Math.abs(S.along(x, z) - S.along(x + 65536, z)), Math.abs(S.along(x, z) - S.along(x, z - 65536)), Math.abs(S.along(x, z)) - 23171); check('the line meets itself where the world repeats', wrap < 1e-3);
  const rain = S.curtains(); check(`its ${rain.length} curtains all hang on its rainy side`, rain.length > 60 && rain.every(c => S.along(c.x, c.z) < 0 && S.along(c.x, c.z) > -p.wall.wide - 1500 && c.x >= 0 && c.x < 65536 && c.z >= 0 && c.z < 65536));
  let wet = 0, under = 0, dry = 0, blue = 0, tall = 0; for (let i = 0; i < 512 * 512; i++) { const s = S.along((i % 512 + 0.5) * 128, (Math.floor(i / 512) + 0.5) * 128), c = m.cov[i]; if (s < -3000 && s > -9000) { wet++; if (c > 0.3) under++; if (m.top[i] > tall) tall = m.top[i]; } else if (s > 5000 && s < 13000) { dry++; if (c > 0.3) blue++; } }
  check(`cloud over ${Math.round(100 * under / wet)}% of the bad side, up to ${Math.round(tall * 5000)} m thick, and over ${Math.round(100 * blue / dry)}% of the clear one`, under / wet > 0.95 && blue / dry < 0.2 && tall > 0.8);
  const gale = (x, z) => { W.shared.uCamPos.value.set(x, 300, z); W._walled(); return W.bgPass.u.uFront.value.z; }, on = d => [p.wall.at[0] + S.dx * d, p.wall.at[1] + S.dz * d];
  W.applyAtmosphere(p); check('the sea is rough behind the line and past it calm again', gale(...on(5000)) <= 0 && Math.abs(gale(...on(0)) - 0.5) < 1e-6 && gale(...on(-4000)) >= 1 && gale(...on(-8000)) >= 1 && gale(...on(-p.wall.wide - 3000)) <= 0);
  W.applyAtmosphere(all.noon); check('and it is gone with its sky', W.wall === null && W.bgPass.u.uFront.value.z === 0);
}
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
