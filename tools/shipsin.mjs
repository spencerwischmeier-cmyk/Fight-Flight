// The ships in a picture without a browser: tools/sceneryview.mjs draws the sea and the land with our own shaders; this puts the
// carrier (or the cruiser's kit: any mesh of the fight's) into it, with the ships' own shader and a plain light (sun, sky, sea).
//   node tools/sceneryview.mjs shots/x.png '[{"with":"./shipsin.mjs","ship":{"x":25600,"z":37000,"heading":0,"speed":12},"sky":"noon","at":[25700,60,37300],"look":[25600,20,37000]}]' 844 390 2
// The sunlight and the ambient are the game's; what is missing against the browser: shadows, the sky's picture in shiny paint, glow.
import * as THREE from 'three';
import { game } from '../src/game.js';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { wantShape } from '../src/aircraft/shapes.js';
import { gradeFor } from '../src/grade.js';
import { SKIES } from '../src/sky.js';
import { buildPlume } from '../src/plume.js';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { putSmoke } from '../src/smoke-picture.js';
import { putBoil } from '../src/boil-picture.js';
import { putBurst, putHeat } from '../src/burst-picture.js';

// (the pictures of smoke and fire, which a page would load by itself: each file is four grey pages side by side)
for (const [file, n, give] of [['smoke', 1024, putSmoke], ['boil', 512, putBoil], ['burst', 1024, putBurst], ['burst-heat', 512, putHeat]]) {
  const p = spawnSync('python3', ['-c', "import sys, numpy as np; from PIL import Image; P = np.asarray(Image.open(sys.argv[1]).convert('L')); N = int(sys.argv[2]); sys.stdout.buffer.write(np.stack([P[:N, :N], P[:N, N:], P[N:, :N], P[N:, N:]], -1).tobytes())", fileURLToPath(new URL(`../art/${file}.webp`, import.meta.url)), String(n)], { maxBuffer: 1 << 24 });
  if (p.stdout?.length === n * n * 4) give(new Uint8Array(p.stdout)); else console.log('no picture', file, String(p.stderr).slice(0, 200));
}

// (SHAPES=gw34,cd33: the player's aircraft that friends or aces in the picture fly)
for (const id of (process.env.SHAPES ?? '').split(',').filter(Boolean)) await wantShape(id);

const VERT = `#include <common>
attribute vec4 color; varying vec4 vTinted; varying vec3 vN; varying vec3 vW;
#ifdef USE_INSTANCING
attribute vec3 instanceColor;
#endif
void main() {
  #include <beginnormal_vertex>
  vTinted = color;
  #define vColor vTinted
  #include <color_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vec3 n = objectNormal;
  vec4 p = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n; vTinted.rgb *= instanceColor;
  #endif
  vN = mat3(modelMatrix) * n; vW = (modelMatrix * p).xyz; gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const FRAG = `#include <common>
varying vec4 vTinted; varying vec3 vN; varying vec3 vW; uniform vec3 uSunTo, uSunIs, uAround[6], uBelow; uniform float uRough, uMetal; uniform vec2 uGives;
#define vColor vTinted.rgb
uniform float uPlain;
vec3 around(vec3 n) { vec3 q = n * n; return q.x * uAround[n.x > 0.0 ? 0 : 1] + q.y * uAround[n.y > 0.0 ? 2 : 3] + q.z * uAround[n.z > 0.0 ? 4 : 5]; }
void main() {
  vec4 diffuseColor = vTinted; vec3 totalEmissiveRadiance = vec3(0.0);
  #include <color_fragment>
  #include <alphamap_fragment>
  float roughnessFactor = uRough, metalnessFactor = uMetal;
  #include <roughnessmap_fragment>
  vec3 normal = normalize(mat3(viewMatrix) * normalize(vN)), vViewPosition = -(viewMatrix * vec4(vW, 1.0)).xyz;          // (in the camera's space, as Three has it)
  #include <normal_fragment_maps>
  #include <emissivemap_fragment>
  normal = normalize(transpose(mat3(viewMatrix)) * normal); vec3 V = normalize(cameraPosition - vW), H = normalize(V + uSunTo), base = diffuseColor.rgb * (1.0 - uMetal), F0 = mix(vec3(0.04), diffuseColor.rgb, uMetal);
  { vec3 q = normalize(vN), w = max(abs(dFdx(q)), abs(dFdy(q))); roughnessFactor = min(max(roughnessFactor, 0.0525) + max(max(w.x, w.y), w.z), 1.0); }          // (as three.js does it: far off a canopy is many ways turned within one point, and no lamp)
  float nl = max(dot(normal, uSunTo), 0.0), a = roughnessFactor * roughnessFactor, d = max(dot(normal, H), 0.0); d = d * d * (a * a - 1.0) + 1.0;
  
  #ifdef HAS_SHADE
  nl *= sunlit;
  #endif
  vec3 col = uGives.x * uSunIs * nl * (base / 3.14159 + F0 * a * a / (3.14159 * d * d) * 0.25);
  vec3 sky = around(normal), R = reflect(-V, normal); float fr = pow(1.0 - max(dot(normal, V), 0.0), 5.0);
  float down = 0.5 - 0.5 * normal.y, share = mix(uGives.y, 1.0, 0.25), belowK = uGives.x / max(uGives.y, 0.1);          // (as in withFar, src/effects.js)
  #ifdef HAS_SHADE
  share = 1.0; belowK = 0.0;          // (a ship and a site hold it back in their colour, and take nothing from below)
  #endif
  col += share * sky * base + uBelow * down * down * belowK * base / 3.14159 + (0.25 + 0.75 * uGives.y) * around(R) * (F0 + (1.0 - F0) * fr * (1.0 - a) * 0.6) * (1.0 - 0.5 * a);
  if (uPlain > 0.5) col = diffuseColor.rgb;
  gl_FragColor = vec4(col + totalEmissiveRadiance, diffuseColor.a);
  #include <dithering_fragment>
}`;
// What the sky, its clouds and the sea send to a wall that faces each of six ways: the same sums as the picture the game's paint is lit by (makeEnvironment in src/jet.js), added up over a thousand directions.
// (round 23: until then the lab had the clear sky's mean from above and a guess from below, and a shaded side that was black on the real page was navy here)
const rounds = new Map();
function roundAbout(atmo, name) {
  if (rounds.has(name)) return rounds.get(name);
  const a = atmo.ambSky, e = atmo.sunIrradiance(2.6), S = atmo.sunDir, up = Math.max(S.y, 0), ss = THREE.MathUtils.smoothstep, low = 1 - ss(up, 0.02, 0.30), water = SKIES[name]?.water ?? [0.010, 0.060, 0.085], cloudy = gradeFor(name).cloudy;
  const sea = water.map((v, i) => v * [1 + 0.75 * low, 1 - 0.26 * low, 1 + 0.02 * low][i] * (a[i] * (2.6 + 1.8 * low) + e[i] * (0.10 - 0.09 * low + 0.45 * up)) * (1 + 1.9 * cloudy * (1 - low)) + 0.009 * e[i] * up), k = 0.2546 * (0.15 + 0.35 * ss(up, 0.05, 0.5));
  const fr = x => x - Math.floor(x), hash = (x, y) => fr(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453), lump = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
  const out = Array.from({ length: 6 }, () => [0, 0, 0]), o = [0, 0, 0], q = [0, 0, 0], N = 1500, mix = (x, y, t) => x + (y - x) * t;
  for (let n = 0; n < N; n++) { const y = 1 - 2 * (n + 0.5) / N, r = Math.sqrt(1 - y * y), t = n * 2.399963, x = Math.cos(t) * r, z = Math.sin(t) * r; let c;
    const l = Math.hypot(x, 0.004, z), look = (dx, dy, dz, to) => { const m = Math.hypot(dx, dy, dz); atmo.sample(dx / m, dy / m, dz / m, to); return to; };
    if (y >= 0) c = [...look(x, y, z, o)]; else { const g = Math.pow(1 + y, 6), hz = [...look(x, 0.004, z, o)], u = look(x, -y + 0.05, z, q); c = sea.map((v, i) => mix(v + u[i] * (0.03 + 0.5 * g), hz[i], g * 0.85)); }
    if (y > 0) { const px = x / (y + 0.16) * 1.7, pz = z / (y + 0.16) * 1.7, h = 0.55 * lump(px, pz) + 0.28 * lump(px * 2.3 + 7.1, pz * 2.3 + 7.1) + 0.17 * lump(px * 5.1 + 3.7, pz * 5.1 + 3.7), there = 0.9 * ss(h - 0.70 + 0.62 * cloudy, 0, 0.10) * ss(y, 0.03, 0.16), front = 0.5 - 0.5 * (x * S.x + y * S.y + z * S.z);
      c = c.map((v, i) => mix(v, e[i] * k * mix(0.30, 1, front) * mix(1, 0.45, ss(y, 0.25, 0.9)) + a[i] * 2, there)); }
    const lu = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, grey = 0.55 * ss((c[2] - c[0]) / Math.max(c[2], 1e-5), 0.1, 0.7); c = c.map(v => mix(v, lu, grey));
    [x, -x, y, -y, z, -z].forEach((d, i) => { if (d > 0) for (let j = 0; j < 3; j++) out[i][j] += c[j] * d * 4 / N; }); }
  const v = out.map(c => new THREE.Vector3(...c)); rounds.set(name, v); return v;
}
const REST = { common: '', beginnormal_vertex: 'vec3 objectNormal = normal;', begin_vertex: 'vec3 transformed = position;', project_vertex: '', color_vertex: '', alphamap_fragment: '', color_fragment: '', roughnessmap_fragment: '', normal_fragment_maps: '', emissivemap_fragment: '', dithering_fragment: '' };
let fight = null, put = null; const light = { uSunTo: { value: new THREE.Vector3() }, uSunIs: { value: new THREE.Vector3() }, uAround: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uBelow: { value: new THREE.Vector3() } }, gives = { value: new THREE.Vector2(1, 1) }, whole = { value: new THREE.Vector2(1, 1) };
// (numbers that lie woven together, a body of smoke's: each attribute by itself, or the graphics library here reads rubbish)
function apart(g) {
  if (!Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) return g;
  const out = new THREE.InstancedBufferGeometry(); out.setIndex(g.index); out.instanceCount = g.instanceCount; out.drawRange = g.drawRange;
  for (const k in g.attributes) { const a = g.attributes[k]; if (!a.isInterleavedBufferAttribute) { out.setAttribute(k, a); continue; }
    const D = a.data, n = D.count, w = a.itemSize, v = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) v[i * w + j] = D.array[i * D.stride + a.offset + j];
    out.setAttribute(k, D.isInstancedInterleavedBuffer ? new THREE.InstancedBufferAttribute(v, w) : new THREE.BufferAttribute(v, w)); }
  return out;
}
const known = new Map();
function drawn(m) {
  if (m.isShaderMaterial) return m; if (known.has(m)) return known.get(m);
  const sh = { uniforms: {}, vertexShader: VERT, fragmentShader: FRAG }; m.onBeforeCompile(sh);
  // (a broken aircraft, src/ends.js: its parts' places, a list there, come with each corner here)
  sh.vertexShader = sh.vertexShader.replace(/uniform mat4 uPart\[\d+\]; uniform vec3 uTint\[\d+\];/, 'attribute vec4 pA, pB, pC, pD; attribute vec3 pT;').replace(/uPart\[gl_InstanceID[^;]*\];/, 'mat4(pA, pB, pC, pD);').replace('uTint[gl_InstanceID]', 'pT');
  if (sh.fragmentShader.includes('float sunlit')) sh.fragmentShader = '#define HAS_SHADE\n' + sh.fragmentShader; game.jet.far.uSunTo = light.uSunTo;
  for (const k of ['vertexShader', 'fragmentShader']) sh[k] = sh[k].replace(/#include <(\w+)>/g, (_, n) => REST[n] ?? '');
  const s = new THREE.ShaderMaterial({ uniforms: { ...sh.uniforms, ...light, uRough: { value: m.roughness ?? 1 }, uMetal: { value: m.metalness ?? 0 }, uGives: m.metalness > 0.1 ? gives : whole, uPlain: { value: m.isMeshBasicMaterial ? 1 : 0 } }, vertexShader: sh.vertexShader, fragmentShader: sh.fragmentShader, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side });
  known.set(m, s); return s;
}
// before each picture: v.ship places the carrier, v.does (a line of JavaScript with C, G) does anything else to the fight
export default function prepare({ scene, world, atmo, cam, v, time }) {
  if (!fight) {
    const flight = new Flight({ pitch: 0 }), far = game.jet.far; far.uHaze = { value: new THREE.Color() }; far.uSmoke = { value: new THREE.Vector3() }; far.uSmokeSun = { value: new THREE.Vector3() }; far.uSmokeSky = { value: new THREE.Vector3() }; far.uFireK = { value: 1 }; far.uDay = gives; far.uSunTo = light.uSunTo; { const L = scene.children.find(o => o.material?.uniforms?.uWeather && o.material.uniforms.uDrift)?.material.uniforms; if (L) Object.assign(far, { uFarMap: L.uWeather, uFarDrift: L.uDrift, uFarSun: light.uSunTo, uFarLow: { value: 1400 }, uFarBelow: { value: new THREE.Vector3() } }); }
    const jet = { far, paint: { map: null, orm: null }, scene: new THREE.Scene() };
    fight = new Combat({ jet, world: { noise: world.noise ?? null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } } }, flight }); Object.assign(game, { flight, combat: fight }); put = jet.scene; fight.setPlume(buildPlume({ kind: 'classic', count: 24 }));
  }
  const e = atmo.sunIrradiance(2.6), a = atmo.ambSky, h = atmo.ambHorizon, F = game.jet.far, env = v.env ?? 2.6;
  F.uHaze.value.setRGB(h[0], h[1], h[2]); F.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085); { const put3 = (k, m, f) => F[k].value.set(m[0] * f, m[1] * f, m[2] * f); put3('uSmokeSun', e, 0.105); put3('uSmokeSky', a, 3.2); F.uFireK.value = 0.48 + 0.52 * Math.min(1, (0.3 * e[0] + 0.6 * e[1] + 0.1 * e[2]) / 13); }          // (as jet.js sets them each frame. They stood at white here until round 23, and every trail at dusk was a chalk line: the lab's fault, not the game's)
  game.jet.sun = { color: { r: e[0], g: e[1], b: e[2] }, intensity: 1 }; if (game.carrier?.close?.u?.uSunDir) game.carrier.close.u.uSunDir.value.copy(atmo.sunDir);          // (DECK's close-up lights itself: the same sun)
  light.uSunTo.value.copy(atmo.sunDir); fight.world.shared.uSunDir.value.copy(atmo.sunDir);          // (it stood overhead here: trails were lit from the top at dusk)
  light.uSunIs.value.set(e[0], e[1], e[2]); { const sky = v.sky ?? 'dusk', R = roundAbout(atmo, sky), envK = SKIES[sky]?.env ?? env, y = Math.max(0.06, atmo.sunDir.y), k = (gradeFor(sky).under ?? 0.06) * 0.8; R.forEach((c, i) => light.uAround.value[i].copy(c).multiplyScalar(envK)); light.uBelow.value.set((e[0] * y + a[0] * 3) * 0.88 * k, (e[1] * y + a[1] * 3) * 0.98 * k, (e[2] * y + a[2] * 3) * 1.04 * k); if (process.env.LIGHT) console.log(sky, 'sun', e.map(x => +(x / Math.PI).toFixed(3)), 'round', light.uAround.value.map(c => c.toArray().map(x => +x.toFixed(3)).join(' ')).join(' | '), 'below', light.uBelow.value.toArray().map(x => +x.toFixed(3)), 'gives', gives.value.toArray()); }
  { const G = gradeFor(v.sky ?? 'dusk'); gives.value.fromArray(G.day).multiplyScalar(G.others ?? 0.8); }          // (aircraft give back less of a high sun: src/effects.js, `uDay`)
  if (fight.outposts?.earth) fight.outposts.earth.land = scene.children.find(o => o.material?.uniforms?.uSunLow && o.material.uniforms.uFill)?.material.uniforms ?? null;          // (the ground round a site takes the land's own light)
  if (v.does) new Function('C', 'G', 'THREE', v.does)(fight, game, THREE);
  fight.player.pos.copy(cam.position); fight.lights = v.lights ?? (e[0] + e[1] < 1.2 || v.sky === 'night' || v.sky === 'dusk');
  if (v.ship) { fight.carrier ?? 0; game.carrier.place(v.ship); game.carrier.speed = v.ship.speed ?? 12; }
  if (v.ship) game.carrier.draw(cam, time); v.then && new Function('C', 'G', 'cam', 't', v.then)(fight, game, cam, time);
  scene.children.filter(o => o.userData.ship).forEach(o => scene.remove(o));
  put.updateMatrixWorld(); const all = []; put.traverse(o => { if (o.isMesh && o.geometry?.attributes.position) all.push(o); });
  for (const o of all) {
    let on = o.visible; for (let q = o.parent; q; q = q.parent) on &&= q.visible; if (!on || (o.isInstancedMesh && !o.count)) continue;
    if (v.only ? !v.only.includes(o.name) : !(game.carrier.all.includes(o) || v.fight)) continue;
    if (o.at && o.tint) { for (let n = 0; n < o.geometry.instanceCount; n++) {
      const g = new THREE.BufferGeometry(), A = o.geometry.attributes, N = A.position.count; g.setIndex(o.geometry.index); for (const k in A) if (!A[k].isInstancedBufferAttribute) g.setAttribute(k, A[k]);
      for (const [k, i] of [['pA', 0], ['pB', 4], ['pC', 8], ['pD', 12]]) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: N * 4 }, (_, q) => o.at[n * (o.at.length / 6) + A.aPart.array[q >> 2]].elements[i + (q & 3)]), 4));
      g.setAttribute('pT', new THREE.BufferAttribute(Float32Array.from({ length: N * 3 }, (_, q) => o.tint[n * 3 + q % 3]), 3)); for (const k in A) if (A[k].isInstancedBufferAttribute) { const w = A[k].itemSize; g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: N * w }, (_, q) => A[k].array[n * w + q % w]), w)); }
      const c = new THREE.Mesh(g, drawn(o.material)); c.name = 'broken'; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.frustumCulled = false; c.userData.ship = true; scene.add(c);
    } continue; }
    const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry.clone(), drawn(o.material), 1) : new THREE.Mesh(apart(o.geometry), drawn(o.material));
    if (o.isInstancedMesh) { c.instanceMatrix = o.instanceMatrix.clone(); c.count = o.count; c.geometry.setAttribute('instanceColor', new THREE.InstancedBufferAttribute((o.instanceColor?.array ?? new Float32Array(o.count * 3).fill(1)).slice(), 3)); }
    c.name = o.name || 'ship'; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.matrixWorld.copy(o.matrixWorld); c.frustumCulled = false; c.renderOrder = o.renderOrder; c.userData.ship = true; scene.add(c);
  }
}
