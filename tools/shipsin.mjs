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
varying vec4 vTinted; varying vec3 vN; varying vec3 vW; uniform vec3 uSunTo, uSunIs, uUp, uDown; uniform float uRough, uMetal, uEnv; uniform vec2 uGives;
#define vColor vTinted.rgb
uniform float uPlain;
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
  float nl = max(dot(normal, uSunTo), 0.0), a = roughnessFactor * roughnessFactor, d = max(dot(normal, H), 0.0); d = d * d * (a * a - 1.0) + 1.0;
  
  #ifdef HAS_SHADE
  nl *= sunlit;
  #endif
  vec3 col = uGives.x * uSunIs * nl * (base / 3.14159 + F0 * a * a / (3.14159 * d * d) * 0.25);
  vec3 sky = mix(uDown, uUp, normal.y * 0.5 + 0.5), R = reflect(-V, normal); float fr = pow(1.0 - max(dot(normal, V), 0.0), 5.0);
  col += uGives.y * uEnv * (sky * base + mix(uDown, uUp, smoothstep(-0.2, 0.3, R.y)) * (F0 + (1.0 - F0) * fr * (1.0 - a) * 0.6) * (1.0 - 0.5 * a));
  if (uPlain > 0.5) col = diffuseColor.rgb;
  gl_FragColor = vec4(col + totalEmissiveRadiance, diffuseColor.a);
  #include <dithering_fragment>
}`;
const REST = { common: '', beginnormal_vertex: 'vec3 objectNormal = normal;', begin_vertex: 'vec3 transformed = position;', project_vertex: '', color_vertex: '', alphamap_fragment: '', color_fragment: '', roughnessmap_fragment: '', normal_fragment_maps: '', emissivemap_fragment: '', dithering_fragment: '' };
let fight = null, put = null; const light = { uSunTo: { value: new THREE.Vector3() }, uSunIs: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uDown: { value: new THREE.Vector3() } }, gives = { value: new THREE.Vector2(1, 1) }, whole = { value: new THREE.Vector2(1, 1) };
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
  const s = new THREE.ShaderMaterial({ uniforms: { ...sh.uniforms, ...light, uRough: { value: m.roughness ?? 1 }, uMetal: { value: m.metalness ?? 0 }, uEnv: { value: 1 }, uGives: m.metalness > 0.1 ? gives : whole, uPlain: { value: m.isMeshBasicMaterial ? 1 : 0 } }, vertexShader: sh.vertexShader, fragmentShader: sh.fragmentShader, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side });
  known.set(m, s); return s;
}
// before each picture: v.ship places the carrier, v.does (a line of JavaScript with C, G) does anything else to the fight
export default function prepare({ scene, world, atmo, cam, v, time }) {
  if (!fight) {
    const flight = new Flight({ pitch: 0 }), far = game.jet.far; far.uHaze = { value: new THREE.Color() }; far.uSmoke = { value: new THREE.Vector3() }; far.uDay = gives; far.uSunTo = light.uSunTo; { const L = scene.children.find(o => o.material?.uniforms?.uWeather && o.material.uniforms.uDrift)?.material.uniforms; if (L) Object.assign(far, { uFarMap: L.uWeather, uFarDrift: L.uDrift, uFarSun: light.uSunTo, uFarLow: { value: 1400 }, uFarBelow: { value: new THREE.Vector3() } }); }
    const jet = { far, paint: { map: null, orm: null }, scene: new THREE.Scene() };
    fight = new Combat({ jet, world: { noise: world.noise ?? null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } } }, flight }); Object.assign(game, { flight, combat: fight }); put = jet.scene; fight.setPlume(buildPlume({ kind: 'classic', count: 24 }));
  }
  const e = atmo.sunIrradiance(2.6), a = atmo.ambSky, h = atmo.ambHorizon, F = game.jet.far, env = v.env ?? 2.6;
  F.uHaze.value.setRGB(h[0], h[1], h[2]); F.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085);
  game.jet.sun = { color: { r: e[0], g: e[1], b: e[2] }, intensity: 1 }; if (game.carrier?.close?.u?.uSunDir) game.carrier.close.u.uSunDir.value.copy(atmo.sunDir);          // (DECK's close-up lights itself: the same sun)
  light.uSunTo.value.copy(atmo.sunDir); light.uSunIs.value.set(e[0], e[1], e[2]); light.uUp.value.set(a[0], a[1], a[2]).multiplyScalar(env); light.uDown.value.set(h[0] * 0.25 + 0.01, h[1] * 0.3 + 0.02, h[2] * 0.35 + 0.03).multiplyScalar(env * 0.6);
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
