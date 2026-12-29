// The clouds the picture shows and the clouds the fight asks about (world.cloudAt) are the same clouds: the shader's own words for the shape of one
// (solid() in src/shaders.js) are turned into JavaScript here, and both are asked about the same few thousand places under every sky.
// Also: no sky's clouds may cost the fight its room or its hiding places. usage: node tools/skycloudtest.node.mjs
import * as THREE from 'three';
import { Atmosphere } from '../src/atmosphere.js';
import { World, heave } from '../src/world.js';
import { drawWisps, WISPS } from '../src/sky-wisps.js';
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

const words = CLOUD_FIELD.match(/float fillAt[^\n]*\n/)[0] + CLOUD_FIELD.match(/vec2 solid\([\s\S]*?\n}\n/)[0];
const js = words.replace(/\/\/[^\n]*/g, '').replace(/(?:float|vec2) (\w+)\(([^)]*)\) {/g, (_, n, a) => `function ${n}(${a.replace(/(?:float|vec\d) /g, '')}) {`).replace(/\bfloat /g, 'let ')
  .replace(/n\.gba/g, '[n[1], n[2], n[3]]').replace(/\bn\.([rgba])/g, (_, c) => `n[${'rgba'.indexOf(c)}]`).replace(/\bw\.([rg])/g, (_, c) => `w[${'rg'.indexOf(c)}]`).replace(/LOOK\.([xyzw])/g, (_, c) => `L[${'xyzw'.indexOf(c)}]`)
  .replace(/uDrift\.z/g, 'billow').replace(/\bDECK\b/g, '(L[3] > 0.02)').replace(/vec[23]\(/g, 'list(');
const solid = new Function('n', 'w', 'h', 'hr', 'lod', 'L', 'billow', `
  const min = Math.min, max = Math.max, sqrt = Math.sqrt, saturate = x => min(1, max(0, x)), list = (...a) => a, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const mix = (a, b, t) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t, smoothstep = (a, b, x) => { const t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const remap = (x, a, b, c, d) => c + (x - a) / (b - a) * (d - c);
  ${js}
  return solid(n, w, h, hr, lod);`);
const eaten = CLOUD_FIELD.match(/float eaten\(float hr\) { return mix\(([\d.]+), DECK \? ([\d.]+) : ([\d.]+), uDrift\.z\); }/), firm = CLOUD_FIELD.match(/saturate\(d \* \(1\.0 \+ ([\d.]+) \* uDrift\.z \* \(1\.0 - [\d.]+ \* soft1\)\)\)/) && /float soft1 = 0\.0;/.test(CLOUD_FIELD) && CLOUD_FIELD.match(/saturate\(d \* \(1\.0 \+ ([\d.]+) \* uDrift/);      // (soft1: only the clouds' own picture softens an edge close to the eye; the fight asks about the cloud as it is)
const lean = CLOUD_FIELD.match(/const vec2 LEAN = vec2\(([\d.]+), ([\d.]+)\)/)?.slice(1).map(Number);      // (how far a cloud leans down the wind for every metre up)
// (and how it swells out and draws in on the way up: leant(), its own numbers, and the place that a square of the map has come to stand at so many metres up)
const sway = [/sway = sin\(q\.yx \* ([\d.]+) \+ up \* vec2\(([-\d.]+), ([-\d.]+)\)\);/, /sway \+= ([\d.]+) \* sin\(q \* ([\d.]+) \+ up \* vec2\(([-\d.]+), ([-\d.]+)\) \+ ([\d.]+)\);/, /min\(up \* ([\d.]+), ([\d.]+)\) \* sway;/].flatMap(q => CLOUD_FIELD.match(q)?.slice(1).map(Number) ?? [NaN]);
const bend = CLOUD_FIELD.match(/if \(LOOK\.w > 0\.0\) return q \+ ([\d.]+) \* sway \+ ([\d.]+) \* sin\(q\.yx \* ([\d.]+) \+ vec2\(([\d.]+), ([\d.]+)\) \+ ([\d.]+) \* sin\(q \* ([\d.]+)\)\);/)?.slice(1).map(Number) ?? [];      // (a deck's own, from its foot on, with a shorter wave: round 39)
const stands = (mx, mz, up, deck = false) => { const [k1, u1, v1, s2, k2, u2, v2, p, a, most] = sway, A = deck ? bend[0] : Math.min(up * a, most), [, B, k3, p3, q3, s3, k4] = bend, short = deck ? B : 0; let x = mx, z = mz; for (let i = 0; i < 80; i++) { const nx = mx - A * (Math.sin(z * k1 + up * u1) + s2 * Math.sin(x * k2 + up * u2 + p)) - short * Math.sin(z * k3 + p3 + s3 * Math.sin(x * k4)), nz = mz - A * (Math.sin(x * k1 + up * v1) + s2 * Math.sin(z * k2 + up * v2 + p)) - short * Math.sin(x * k3 + q3 + s3 * Math.sin(z * k4)); x = nx; z = nz; } return [x + lean[0] * up, z + lean[1] * up]; };
check('the shader still says these things in the words this check reads', /#define DECK \(LOOK\.w > 0\.02\)/.test(CLOUD_FIELD) && !!eaten && !!firm && !!lean && sway.length === 10 && bend.length === 7);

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
    const h = rnd() * Math.max(w[1], 0.04), [x, z] = stands((ix + 0.5) * 128, (iz + 0.5) * 128, h * 5000, L[3] > 0), y = low + (L[3] > 0 || L[0] < -1000 ? 0 : heave(x, z)) + h * 5000, hr = h / Math.max(w[1], 0.04);      // (the middle of a square of the map: nothing to blend)
    if (y >= 6400) continue;
    const S = 12 / 65536, n = [...(L[0] < -1000 ? world._aslant(x, y, z, S, { x: 0, y: 0, z: 0 }) : world._shape(x * S, y * S, z * S))], [a, k] = solid(n, w, h, hr, 0, L, b);
    const e = 0.42 * (+eaten[1] + (eaten[L[3] > 0.02 ? 2 : 3] - eaten[1]) * b), d = (Math.min(1, a / k) - e) / (1 - e);
    const chip = a > 0 && d > 0 ? Math.min(1, d * (1 + firm[1] * b)) * (0.6 + 0.8 * hr) * (1 + L[1]) : 0, fight = world.cloudAt(x, y, z);
    worst = Math.max(worst, Math.abs(chip - fight)); if (fight > 0.05) inside++;
  }
  const share = inside / asked;
  check(`${name}: both see the same cloud (4,000 places, at most ${worst.toFixed(4)} apart), and a column that has cloud is ${(share * 100).toFixed(0)}% cloud`, worst < 0.02 && share > 0.2 && share < 0.98);
}
// noon's families: heaps of every size, and empty sky between them (each heap: squares of the map that touch and have cloud)
{
  const m = makeSkyClouds(SKIES.noon.cloud, dusk, noise), M = m.N, seen = new Uint8Array(M * M), sizes = [];
  for (let i = 0; i < M * M; i++) if (!seen[i] && m.data[i * 4] > 25) {
    const todo = [i]; seen[i] = 1; let n = 0;
    while (todo.length) { const j = todo.pop(), x = j % M, y = (j - x) / M; n++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = ((y + b) & M - 1) * M + ((x + a) & M - 1); if (!seen[k] && m.data[k * 4] > 25) seen[k] = 1, todo.push(k); } }
    sizes.push(n);
  }
  const small = sizes.filter(n => n < 40).length, middling = sizes.filter(n => n >= 40 && n < 300).length, great = sizes.filter(n => n >= 300).length;
  check(`noon has families: ${small} small heaps, ${middling} middling, ${great} great or grown together`, small > 300 && middling > 40 && great > 3 && great < 60 && small > middling * 2);
}
// no chimneys: under dusk, the rainbow and the night what stands high stands on cloud about as broad as it is tall
for (const name of ['dusk', 'night', 'rainbow']) {
  const m = makeSkyClouds(skies[name].cloud, dusk, noise), M = m.N, R = 8; let high = 0, thin = 0;
  for (let i = 0; i < M * M; i += 7) if (m.data[i * 4 + 1] > 128 && m.data[i * 4] > 60) { high++; let n = 0; for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2) if (m.data[((((i / M | 0) + b) & M - 1) * M + ((i % M + a) & M - 1)) * 4] > 40) n++; if (n < 20) thin++; }
  check(`${name}: no lone pillars (${thin} of ${high} places over 2,500 m tall have little cloud for a kilometre round them)`, high > 200 && thin < high * 0.02);
}
// the high wisps: strands with much empty sky between them, and no seam where their picture meets itself
{
  const d = drawWisps(), { w, h } = WISPS; let empty = 0, white = 0, usual = 0, seam = 0; for (const v of d) { if (v < 8) empty++; if (v > 90) white++; }
  for (let y = 0; y < h; y++) { seam += Math.abs(d[y * w] - d[y * w + w - 1]) / h; for (let x = 40; x < 60; x++) usual += Math.abs(d[y * w + x] - d[y * w + x - 1]) / h / 20; }
  check(`the high wisps: ${(empty / d.length * 100).toFixed(0)}% of their sky is empty, ${(white / d.length * 100).toFixed(0)}% is white; at the seam ${seam.toFixed(1)}, usually ${usual.toFixed(1)}`, empty > d.length * 0.3 && white > d.length * 0.02 && white < d.length * 0.25 && seam < usual * 2);
}
// no seam where a sky's map meets itself at the edge of the world, or where rolls and swells are laid again after half of it
for (const name of ['noon', 'mist', 'overcast', 'storm']) {
  const { data: d, N: M } = makeSkyClouds(SKIES[name].cloud, dusk, noise), step = x => { let s = 0; for (let y = 0; y < M; y++) for (const c of [0, 1]) s += Math.abs(d[(y * M + (x & M - 1)) * 4 + c] - d[(y * M + ((x - 1) & M - 1)) * 4 + c]); return s / M; };
  let usual = 0; for (let x = 5; x < 105; x++) usual += step(x) / 100;
  check(`${name}: no seam at the world's edge or its middle (${step(0).toFixed(1)} and ${step(M / 2).toFixed(1)} from one square to the next, usually ${usual.toFixed(1)})`, step(0) < usual * 1.8 && step(M / 2) < usual * 1.8);
}
console.log(bad ? `${bad} checks FAILED` : 'all passed');
