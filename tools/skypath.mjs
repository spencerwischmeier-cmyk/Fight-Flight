// Where in a sky is there a cloud to fly through? Looks (without a browser) for a level line at so many metres up that has clear air before it and so many metres of cloud on it.
// usage: node tools/skypath.mjs noon 2200 [least metres of cloud 500] [most 1500]     prints the places: [x, y, z] where the cloud begins, the heading, how much cloud and how thick
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
const [sky = 'noon', up = '2200', lo = '500', hi = '1500', aim = ''] = process.argv.slice(2), y = +up;
const nothing = new Proxy({}, { get: (_, k) => k === 'readRenderTargetPixels' ? () => {} : () => null });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 }), world = new World(nothing, atmo, {});
const f3 = path.join(import.meta.dirname, '../shots/soft/shape.bin'); if (!fs.existsSync(f3)) { console.log('run tools/skysoft.mjs once first: it makes the noise'); process.exit(1); }
world.shapeData = new Uint8Array(fs.readFileSync(f3).buffer.slice(20)); world.shapeN = 128;
const dusk = { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture.image.data }, p = { dusk: duskFrom(atmo), ...SKIES }[sky];
atmo.use(sky, p); world.applyAtmosphere(p); world.setClouds(makeSkyClouds(p.cloud, dusk, { data: world.noise.image.data, N: world.noise.image.width }), p.cloud);
const s = atmo.sunDir; console.log('the sun: heading', Math.round(Math.atan2(s.x, -s.z) * 57.3), 'height', Math.round(Math.asin(s.y) * 57.3));
let seed = 0.31; const rnd = () => seed = (seed * 9301.7 + 0.2113) % 1; const found = [];
for (let n = 0; n < 60000 && found.length < 12; n++) {
  const x = 20000 + 16000 * rnd(), z = 30000 + 14000 * rnd(), hdg = aim ? +aim + 30 * (rnd() - 0.5) : 360 * rnd(), a = hdg * Math.PI / 180, fx = Math.sin(a), fz = -Math.cos(a);
  if (world.cloudAt(x, y, z) < 0.3 || world.cloudAt(x - fx * 25, y, z - fz * 25) > 0.05) continue;
  let clear = 0; for (let t = 40; t < 2500; t += 40) { if (world.cloudAt(x - fx * t, y, z - fz * t) > 0.02) break; clear = t; }
  if (clear < 1500) continue;
  let thick = 0, end = 0, gaps = 0; for (let t = 0; t < 3000; t += 30) { const d = world.cloudAt(x + fx * t, y, z + fz * t); if (d > 0.1) { thick++; end = t; } else if (t < end + 400) gaps++; else break; }
  if (end < +lo || end > +hi || thick * 30 < end * 0.6) continue;
  found.push(1); console.log(JSON.stringify({ at: [Math.round(x), y, Math.round(z)], hdg: Math.round(hdg), cloud: end, share: +(thick * 30 / end).toFixed(2), clear }));
}
