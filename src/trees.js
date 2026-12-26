// The woods on the two big islands, close to: one set of instances that goes with the camera. Nothing is worked out in
// JavaScript and nothing is sent to the graphics chip as the jet moves: each instance is a place in a grid round the
// camera, and its vertex shader asks the island's own heights (a small texture, made once) and the woods the ground is
// painted with (COUNTRY_GLSL in town.js) whether a tree stands there, how high the ground is, and lights it there.
// Beyond the grid the painted woods carry on by themselves.
//
// Two rings, both pushed out ahead of the camera, where they are seen: single trees to about 400 m, and clumps two to
// three trees wide from there to 1,400 m. One draw call, about 14,200 triangles (8,500 on "Smoothest"), and only within reach of one of those islands below 2,600 m.
// The nearest, to about 180 m ahead, are drawn a second way instead: firs of three skirts of boughs with torn edges, and round crowns
// (18 triangles each, 5,100 in all, one more draw call, not on "Smoothest"). It is the same tree in the same place either way.
import * as THREE from 'three';
import { COUNTRY_GLSL } from './town.js';
import { MOMENT_PARS } from './moment.js';

const WORLD = 65536;
const near = d => d - WORLD * Math.round(d / WORLD);
// [instances each way from the ring's middle, metres between them, how far ahead of the camera the middle is pushed]
const RINGS = [{ half: 20, step: 14, ahead: 130 }, { half: 21, step: 47, ahead: 460 }];
const REACH = RINGS[1].half * RINGS[1].step, INNER = RINGS[0].half * RINGS[0].step;
const CLOSE = { half: 9, ahead: 60 };                        // (the nearest: in the inner ring's own grid)

const VERT = /* glsl */`
attribute vec3 aCell;            // which place in the grid, and which ring (0 or 1)
uniform vec3 uClose;             // the middle of the nearest trees in the island's own metres, and how far they reach (0: none)
#ifdef CLOSE_UP
attribute vec4 aRound;           // the same corner for a round crown; w is 1 on the hem of a skirt and 0 at its top
varying float vHem;
#endif
uniform sampler2D uGround, uNoise, uWeather, uSkyLut;
uniform vec3 uDrift;
uniform vec4 uGrid;              // the island: half its size, metres to a grid square, points to a side; and 1 when it holds the airfield
uniform vec2 uIsle, uEye;        // the island's middle in the world, and the camera in the island's own metres
uniform vec4 uMid;               // the middle of each ring, likewise
uniform vec4 uField;             // the airfield, as the land's shader has it
uniform float uStood;            // 1 when the trees round it are drawn by around.js
uniform vec3 uSunDir, uSunLow, uAmbSky;
uniform vec2 uSunAz;
uniform float uAmbK, uSunK, uFill, uFade, uCloudLow, uShadeLow, uHazeB;
${MOMENT_PARS}
varying vec3 vCol;
varying float vHaze;
varying vec3 vAir;
varying vec2 vLeaf;
${COUNTRY_GLSL}
// (as in around.js, AIR: air in the shadow of the hills does not glow, or a tree stands out orange before a dark slope)
vec3 airBefore(vec3 air, float dist, float lit) { return mix(min(air, uAmbSky * 2.0), air, max(max(0.5 * lit, smoothstep(1500.0, 6000.0, dist)), smoothstep(0.10, 0.30, uSunDir.y))); }
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
vec4 ground(vec2 p) { return texture2D(uGround, ((p + uGrid.x) / uGrid.y + 0.5) / uGrid.z); }
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0); vAir = vec3(0.0); vHaze = 0.0; vLeaf = vec2(0.0);
#ifdef CLOSE_UP
  vHem = 0.0;
#endif
  float step2 = aCell.z < 0.5 ? ${RINGS[0].step.toFixed(1)} : ${RINGS[1].step.toFixed(1)};
#ifdef CLOSE_UP
  vec2 cell = floor(uClose.xy / step2) + aCell.xy;
#else
  vec2 cell = floor((aCell.z < 0.5 ? uMid.xy : uMid.zw) / step2) + aCell.xy;
#endif
  vec3 r = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9))) + aCell.z * 17.0) * vec3(43758.5453, 22578.1459, 19642.3490));
  vec2 p = (cell + 0.5 + (r.xy - 0.5) * 0.9) * step2;              // where this tree stands, in the island's own metres
  if (max(abs(p.x), abs(p.y)) > uGrid.x - 2.0 * uGrid.y) return;
  float d = length(p - uMid.xy), d1 = length(p - uMid.zw);
#ifdef CLOSE_UP
  if (length(p - uClose.xy) >= uClose.z) return;
#else
  if (aCell.z < 0.5 && length(p - uClose.xy) < uClose.z) return;      // (drawn the other way)
#endif
  // the rings hand over to each other round the edge of the inner one, and the outer one shrinks into the painted woods
  float size = aCell.z < 0.5 ? 1.0 - smoothstep(${(INNER - 75).toFixed(1)}, ${(INNER - 12).toFixed(1)}, d) : smoothstep(${(INNER - 85).toFixed(1)}, ${(INNER - 25).toFixed(1)}, d) * (1.0 - smoothstep(${(REACH * 0.76).toFixed(1)}, ${(REACH - 40).toFixed(1)}, d1));
  if (size < 0.03) return;
  vec4 g = ground(p);
  if (g.r < 9.0 || g.r > 620.0) return;
  float dx = (ground(p + vec2(uGrid.y, 0.0)).r - g.r) / uGrid.y, dz = (ground(p + vec2(0.0, uGrid.y)).r - g.r) / uGrid.y;
  float steep = 1.0 - 1.0 / sqrt(1.0 + dx * dx + dz * dz);
  vec2 w = uIsle + p, f = townUV(p);
  float busy = inTown(f);
  if (uGrid.w > 0.5) { vec2 b = p - uField.xy; b = vec2(dot(b, uField.zw), dot(b, vec2(-uField.w, uField.z)) + 60.0); if (uStood > 0.5 && b.x > -1500.0 && b.x < 1700.0 && b.y > -1500.0 && b.y < 720.0) return; busy = max(busy, 1.0 - smoothstep(0.85, 1.05, length(b / vec2(760.0, 330.0)))); }
  float farm = farmland(f, g.r, steep), n = textureLod(uNoise, WOOD_AT(w), 0.0).r;
  float wood = woodland(n, g.r, steep, farm, busy);
  // outside the woods a few stand alone on the open hillsides and along the hedges
  float alone = 0.035 * (1.0 - busy) * step(steep, 0.2);
  if (r.z > max(wood, alone)) return;
  float kind = fract(r.x * 7.31 + r.y * 3.7), tall = (aCell.z < 0.5 ? 9.0 + 7.0 * fract(r.z * 91.7 + r.x) : 11.0 + 6.0 * r.x) * size;
  float wide = (kind < 0.6 ? 0.36 : 0.54) * tall * (aCell.z < 0.5 ? 1.0 : mix(1.25, 2.7, smoothstep(30.0, 170.0, cameraPosition.y - g.r)));      // (seen level a clump would be a hill: one tall tree stands for it)
  if (kind >= 0.6) tall *= 0.8;
  if (aCell.z > 0.5) tall *= mix(1.25, 1.0, smoothstep(30.0, 170.0, cameraPosition.y - g.r));
  vec3 at = vec3(p.x, g.r - 2.2, p.y);
  float turn = r.y * 6.2832, c = cos(turn), s = sin(turn);
#ifdef CLOSE_UP
  vec3 form = kind >= 0.6 ? aRound.xyz : position;
  // (no two alike: every corner of a hem hangs a little further out or in, higher or lower)
  float rag = fract(sin(dot(position.xz, vec2(41.3, 27.9)) + position.y * 61.0 + r.x * 90.0) * 4375.85) - 0.5;
  form.xz *= 1.0 + 0.36 * rag; form.y += 0.05 * rag * aRound.w;
  vHem = aRound.w;
#else
  vec3 form = position;
#endif
  vec3 q = vec3(form.x * c - form.z * s, form.y, form.x * s + form.z * c);
#ifndef CLOSE_UP
  if (kind >= 0.6 && position.y > 0.9) q.y = 0.92;
#endif
  vec3 wp = vec3(cameraPosition.x + at.x - uEye.x + q.x * wide, at.y + q.y * (tall + 2.2), cameraPosition.z + at.z - uEye.y + q.z * wide);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vLeaf = r.xy * 7.0 + vec2((q.x + 0.6 * q.z) * wide, q.y * tall) / 15.0;      // (for the boughs: FRAG)
  // light, as the land under it is lit (LAND_FRAG in scenery.js), worked out at the corners: dark at the skirt
  vec3 N = normalize(vec3(q.x, 0.55, q.z));
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.0244);
  float shade = g.g * (1.0 - 0.9 * textureLod(uWeather, (w - uDrift.xy + az * (uShadeLow + 300.0)) / 65536.0, 0.0).r);
  vec3 alb = mix(vec3(0.030, 0.052, 0.022), vec3(0.060, 0.080, 0.030), fract(r.z * 37.0 + r.y)) * (0.45 + 0.75 * position.y);
#ifdef CLOSE_UP
  alb *= 0.55 + 0.75 * aRound.w;                            // (dark in under the skirt above)
#endif
  if (kind >= 0.6) alb *= vec3(1.12, 1.08, 0.9);
  vec3 amb = (uAmbSky * 0.65 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.75) * uAmbK;
  vec3 col = alb * (uSunLow * uSunK * max(dot(N, uSunDir) * 0.68 + 0.08, 0.0) * shade * 0.3183 + amb);
  if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(wp, N) * 0.3183;      // (LIGHT: src/moment.js)
  vec3 to = wp - cameraPosition;
  float dist = length(to), h0 = cameraPosition.y, h1 = max(wp.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0);
  vHaze = exp(-uHazeB * dist * thick);
  vAir = airBefore(skyLut(normalize(vec3(to.x / dist, 0.004, to.z / dist))), dist, g.g) * (1.0 - vHaze);
  vCol = col * vHaze;
  vHaze = 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 120.0, uCloudLow + 240.0, wp.y);      // (from here on: how much of the cloud on the way may lie in front of it; none, on a hill above a sea mist)
}`;
const FRAG = /* glsl */`
uniform sampler2D uCloudTex, uNoise;
uniform vec2 uVeilRes;
uniform float uCloudLow;
varying vec3 vCol, vAir;
varying vec2 vLeaf;
varying float vHaze;
#ifdef CLOSE_UP
varying float vHem;
#endif
void main() {
#ifdef CLOSE_UP
  if (vHem > 0.62 + 1.1 * (texture2D(uNoise, vLeaf * 2.3).r - 0.28)) discard;      // boughs: the hem of each skirt is torn
#endif
  // boughs: light and dark in clumps, which breaks up the five flat faces; far off the noise is down to its average, 1
  vec3 col = vCol * (0.05 + 1.9 * texture2D(uNoise, vLeaf).g) + vAir;
  float above = vHaze * smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y);
  if (above > 0.0) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = mix(col, col * cl.a + cl.rgb, above); }
  gl_FragColor = vec4(col, 1.0);
}`;

// The heights of an island and how much sun each spot gets past the hills, as a texture the trees can ask. `step` 2
// gives the heights the coarser land of "Smoothest" is drawn at, so no tree floats.
export function groundTexture(isl, lit, step, toHalf = THREE.DataUtils.toHalfFloat) {
  const n1 = isl.n + 1, d = new Uint16Array(n1 * n1 * 2), h = isl.h, n = isl.n;
  const one = toHalf(1), litHalf = Array.from({ length: 256 }, (_, v) => toHalf(v / 255));
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const o = j * n1 + i;
    let v = h[o];
    if (step === 2 && (i & 1 || j & 1)) {
      const i0 = i & ~1, j0 = j & ~1, i1 = Math.min(i0 + 2, n), j1 = Math.min(j0 + 2, n), a = (i & 1) / 2, b = (j & 1) / 2;
      v = (h[j0 * n1 + i0] * (1 - a) + h[j0 * n1 + i1] * a) * (1 - b) + (h[j1 * n1 + i0] * (1 - a) + h[j1 * n1 + i1] * a) * b;
    }
    d[o * 2] = toHalf(Math.max(v, -20)); d[o * 2 + 1] = lit ? litHalf[lit[o]] : one;
  }
  const t = new THREE.DataTexture(d, n1, n1, THREE.RGFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

export function treeCells() {                 // every place in the two rings, in a shuffled order (so fewer can be drawn by drawing fewer of the list)
  const out = [];
  RINGS.forEach((r, k) => { for (let z = -r.half; z < r.half; z++) for (let x = -r.half; x < r.half; x++) {
    const d = Math.hypot(x + 0.5, z + 0.5) * r.step;
    if (d > r.half * r.step + r.step) continue;             // (the corners)
    out.push([x, z, k]);
  } });
  let s = 12345;
  for (let i = out.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export class Trees {
  // `homes`: [{ isl, shade, uTown, field }] the islands that have woods; `shared` the land's own uniforms
  constructor({ scene, shared, homes }) {
    this.homes = homes; this.step = 0; this.now = null;
    const g = new THREE.InstancedBufferGeometry(), pos = [0, 1, 0], idx = [], S = 5;
    for (let k = 0; k < S; k++) { const a = k / S * 6.2832; pos.push(Math.cos(a), 0, Math.sin(a)); idx.push(0, 1 + (k + 1) % S, 1 + k); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    const cells = treeCells(), a = new Float32Array(cells.length * 3);
    cells.forEach((c, i) => a.set(c, i * 3));
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 3));
    this.count = cells.length; g.instanceCount = this.count;
    this.u = { ...shared, uGround: { value: null }, uGrid: { value: new THREE.Vector4() }, uIsle: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector4() },
      uField: { value: new THREE.Vector4(0, 0, 1, 0) }, uTown: { value: new THREE.Vector4() }, uClose: { value: new THREE.Vector3() }, uStood: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.mesh.name = 'trees'; this.mesh.frustumCulled = false; this.mesh.visible = false;
    scene.add(this.mesh);
    // the nearest: three skirts of six sides, one over the other; the same corners make a round crown
    const c = new THREE.InstancedBufferGeometry(), N = 6, P = [], R = [], I = [];
    for (const [hem, wide, top, hem2, wide2, top2] of [[0.15, 1.0, 0.56, 0.24, 0.84, 0.94], [0.36, 0.76, 0.80, 0.48, 1.0, 1.02], [0.60, 0.50, 1.02, 0.74, 0.76, 1.05]]) {
      const o = P.length / 3; P.push(0, top, 0); R.push(0, top2, 0, 0);
      for (let k = 0; k < N; k++) { const a = (k + hem) / N * 6.2832; P.push(Math.cos(a) * wide, hem, Math.sin(a) * wide); R.push(Math.cos(a) * wide2, hem2, Math.sin(a) * wide2, 1); I.push(o, o + 1 + (k + 1) % N, o + 1 + k); }
    }
    c.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); c.setAttribute('aRound', new THREE.BufferAttribute(new Float32Array(R), 4)); c.setIndex(I);
    const spots = []; for (let z = -CLOSE.half; z < CLOSE.half; z++) for (let x = -CLOSE.half; x < CLOSE.half; x++) if (Math.hypot(x + 0.5, z + 0.5) < CLOSE.half + 0.8) spots.push(x, z, 0);
    c.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(spots), 3)); c.instanceCount = spots.length / 3;
    const m = this.mesh.material.clone(); m.uniforms = this.u; m.defines = { CLOSE_UP: 1 };
    this.close = new THREE.Mesh(c, m); this.close.name = 'trees close to'; this.close.frustumCulled = false; this.close.visible = false;
    scene.add(this.close);
  }
  // The light has moved (a new sky) or the land is drawn coarser or finer: the ground textures follow, one at a time.
  refresh(step) { this.step = step; for (const h of this.homes) h.stale = true; }
  // `spare`, 0 to 3: how much the governor wants given up (governor.js): fewer trees, and the near ones only from lower down
  update(camera, smooth, spare = 0) {
    const c = camera.position;
    let home = null, dx = 0, dz = 0;
    if (c.y < 2600) for (const h of this.homes) {
      const x = near(c.x - h.isl.x), z = near(c.z - h.isl.z), out = h.isl.radius + REACH * 0.7;
      if (Math.abs(x) < out && Math.abs(z) < out) { home = h; dx = x; dz = z; break; }
    }
    // (made ready ahead of being needed: at most one a frame, about a millisecond)
    for (const h of this.homes) if (h.stale) { const old = h.tex; h.tex = groundTexture(h.isl, h.shade?.().lit, h.fine ? 1 : this.step); h.stale = false; old?.dispose(); if (this.now === h) this.now = null; break; }
    this.mesh.visible = !!(home && home.tex); this.close.visible = this.mesh.visible && !smooth && spare < 3 && c.y < 1700 - 350 * spare;
    if (this.inside && home?.field) this.mesh.visible = this.close.visible = false;
    if (!this.mesh.visible) { if (!this.u.uGround.value) this._wear(this.homes[0]); return; }
    if (this.now !== home) this._wear(home);
    this.u.uEye.value.set(dx, dz);
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], b = RINGS[1].ahead;      // (looking straight down, the rings sit round the camera)
    // (from the ground of the airfield, where no tree stands within 250 m, the full-grown trees are wanted further out: at its edge)
    let out = 0;
    if (home.field) { const f = home.field, x = dx - f.x, z = dz - f.y; out = Math.min(1, Math.max(0, (90 - c.y) / 45)) * Math.min(1, Math.max(0, 3.4 - 3.4 * Math.hypot((x * f.z + z * f.w) / 760, (z * f.z - x * f.w + 60) / 330))); }
    const a = RINGS[0].ahead + 200 * out, near2 = CLOSE.ahead + 270 * out;
    this.u.uMid.value.set(dx + fx * a, dz + fz * a, dx + fx * b, dz + fz * b);
    this.u.uClose.value.set(dx + fx * near2, dz + fz * near2, this.close.visible ? (CLOSE.half - 1) * RINGS[0].step : 0);
    this.mesh.geometry.instanceCount = Math.round(this.count * (smooth ? 0.6 : 1 - 0.1 * spare));
  }
  // the trees round the airfield are drawn by around.js: none of these there, and none at all for whoever is well inside that country
  stood(yes, c) {
    const h = yes && this.homes.find(h => h.field); this.u.uStood.value = yes ? 1 : 0; this.inside = false;
    if (h) { const x = near(c.x - h.isl.x) - h.field.x, z = near(c.z - h.isl.z) - h.field.y, u = x * h.field.z + z * h.field.w, v = z * h.field.z - x * h.field.w; this.inside = u > -900 && u < 1000 && v > -800 && v < 1000; }
  }
  _wear(h) {
    if (!h?.tex) return;
    this.now = h; this.u.uGround.value = h.tex; this.u.uIsle.value.set(h.isl.x, h.isl.z); this.u.uTown.value.copy(h.uTown);
    this.u.uGrid.value.set(h.isl.radius, h.isl.cell, h.isl.n + 1, h.field ? 1 : 0); if (h.field) this.u.uField.value.copy(h.field);
  }
}
