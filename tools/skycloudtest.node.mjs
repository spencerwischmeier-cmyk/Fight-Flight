// The clouds the picture shows and the clouds the fight asks about (world.cloudAt) are the same clouds: the shader's own words for the shape of one
// (solid() in src/shaders.js) are turned into JavaScript here, and both are asked about the same few thousand places under every sky.
// Also: no sky's clouds may cost the fight its room or its hiding places. usage: node tools/skycloudtest.node.mjs
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World } from '../src/world.js';
import { SKIES, duskFrom } from '../src/sky.js';
import { makeSkyClouds } from '../src/sky-clouds.js';
import { CLOUD_FIELD } from '../src/shaders.js';

let bad = 0;
const check = (what, ok) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); };
const nothing = new Proxy({}, { get: () => () => null });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6, msStrength: 1.5 });
const world = new World(nothing, atmo, {}), dusk = { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture.image.data };
// (a stand-in for the noise, which the graphics chip makes: any smooth thing with the same middle and swing will do)
const N = world.shapeN; { const d = world.shapeData, w = 2 * Math.PI / N; for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) for (let k = 0; k < 4; k++) { const f = [3, 4, 8, 16][k]; d[i + k] = 255 * (0.71 + 0.12 * (Math.sin(f * w * x + k) + Math.sin(f * w * y + 2 * k) * Math.cos(f * w * z))); } }

const words = CLOUD_FIELD.match(/float fillAt[^\n]*\n[\s\S]*?float footAt[^\n]*\n/)[0] + CLOUD_FIELD.match(/vec2 solid\([\s\S]*?\n}\n/)[0];
const js = words.replace(/\/\/[^\n]*/g, '').replace(/(?:float|vec2) (\w+)\(([^)]*)\) {/g, (_, n, a) => `function ${n}(${a.replace(/(?:float|vec\d) /g, '')}) {`).replace(/\bfloat /g, 'let ')
  .replace(/n\.gba/g, '[n[1], n[2], n[3]]').replace(/\bn\.([rgba])/g, (_, c) => `n[${'rgba'.indexOf(c)}]`).replace(/\bw\.([rg])/g, (_, c) => `w[${'rg'.indexOf(c)}]`).replace(/LOOK\.([xyzw])/g, (_, c) => `L[${'xyzw'.indexOf(c)}]`)
  .replace(/uDrift\.z/g, 'billow').replace(/vec[23]\(/g, 'list(');
const solid = new Function('n', 'w', 'h', 'hr', 'lod', 'L', 'billow', `
  const min = Math.min, max = Math.max, saturate = x => min(1, max(0, x)), list = (...a) => a, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const mix = (a, b, t) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t, smoothstep = (a, b, x) => { const t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const remap = (x, a, b, c, d) => c + (x - a) / (b - a) * (d - c);
  ${js}
  return solid(n, w, h, hr, lod);`);
const eaten = CLOUD_FIELD.match(/float eaten\(float hr\) { return mix\(([\d.]+), ([\d.]+), uDrift\.z\); }/), firm = CLOUD_FIELD.match(/saturate\(d \* \(1\.0 \+ ([\d.]+) \* uDrift\.z\)\)/);
check('the shader still says these things in the words this check reads', !!eaten && !!firm);

check('the sky the game starts under has its own kind of cloud before anybody has asked for a sky', world.cloudBillow === duskFrom(atmo).cloud.billow && world.cloudBillow > 0);
const skies = { dusk: duskFrom(atmo), ...SKIES }, noise = { data: world.noise.image.data, N: world.noise.image.width };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const [name, p] of Object.entries(skies)) {
  const map = makeSkyClouds(p.cloud, dusk, noise), b = p.cloud.billow ?? 0;
  world.setClouds(map, p.cloud); world.field.uWind.value.set(0, 0, 0);
  const L = world.field.uCloudLook.value.toArray(), d8 = world.weather.texture.image.data, low = 1400 + L[0];
  let worst = 0, inside = 0, asked = 0;
  while (asked < 4000) {
    const ix = Math.floor(rnd() * 512), iz = Math.floor(rnd() * 512), i = (iz * 512 + ix) * 4, w = [d8[i] / 255, d8[i + 1] / 255];
    if (w[0] < 0.05) continue;
    asked++;
    const x = (ix + 0.5) * 128, z = (iz + 0.5) * 128, h = rnd() * Math.max(w[1], 0.04), y = low + h * 5000, hr = h / Math.max(w[1], 0.04);      // (the middle of a square of the map: nothing to blend)
    if (y >= 6400) continue;
    const S = 12 / 65536, n = [...world._shape(x * S, y * S, z * S)], [a, k] = solid(n, w, h, hr, 0, L, b);
    const e = 0.42 * (+eaten[1] + (eaten[2] - eaten[1]) * b), d = (Math.min(1, a / k) - e) / (1 - e);
    const chip = a > 0 && d > 0 ? Math.min(1, d * (1 + firm[1] * b)) * (0.6 + 0.8 * hr) * (1 + L[1]) : 0, fight = world.cloudAt(x, y, z);
    worst = Math.max(worst, Math.abs(chip - fight)); if (fight > 0.05) inside++;
  }
  const share = inside / asked;
  check(`${name}: both see the same cloud (4,000 places, at most ${worst.toFixed(4)} apart), and a column that has cloud is ${(share * 100).toFixed(0)}% cloud`, worst < 0.02 && share > 0.2 && share < 0.98);
}
console.log(bad ? `${bad} checks FAILED` : 'all passed');
