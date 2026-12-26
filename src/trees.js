// The woods of the islands, close to: one set of instances that goes with the camera. Nothing is worked out in
// JavaScript and nothing is sent to the graphics chip as the jet moves: each instance is a place in a grid round the
// camera, and its vertex shader asks the island's own heights (a small texture, made once), the lie of the land (land-worn.js) and the woods
// the ground is painted with (COUNTRY_GLSL in town.js) whether a tree stands there, how high the ground is, and lights it there.
// Beyond the grid the painted woods carry on by themselves.
//
// Each is a picture of a tree that turns to the camera (two triangles; the pictures are those round the airfield, around.js) and leans back
// for whoever looks down on it. Two rings, both pushed out ahead of the camera, where they are seen: every tree to about 260 m, and one in
// nine from there to 930 m, standing up out of the painted crowns. One draw call, about 14,100 triangles, and only below 2,600 m.
import * as THREE from 'three';
import { COUNTRY_GLSL } from './town.js';
import { STAND_FRAG } from './around.js';
import { MOMENT_PARS } from './moment.js';

const WORLD = 65536;
const near = d => d - WORLD * Math.round(d / WORLD);
// [instances each way from the ring's middle, metres between them, how far ahead of the camera the middle is pushed]
const RINGS = [{ half: 31, step: 8.5, ahead: 140 }, { half: 36, step: 26, ahead: 620 }];
const REACH = RINGS[1].half * RINGS[1].step, INNER = RINGS[0].half * RINGS[0].step;

const VERT = /* glsl */`
attribute vec3 aCell;            // which place in the grid, and which ring (0 or 1)
uniform sampler2D uGround, uNoise, uWeather, uSkyLut, uWorn;
uniform float uWornAt, uTime;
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
varying vec2 vPic;
varying vec3 vSide, vSun, vSunE, vAmb, vAlb, vAir;
varying vec4 vRest;              // up the tree; how much light comes through it; how far off; whether cloud may lie in front
${COUNTRY_GLSL}
// (as in around.js, AIR: air in the shadow of the hills does not glow, or a tree stands out orange before a dark slope)
vec3 airBefore(vec3 air, float dist, float lit) { return mix(min(air, uAmbSky * 2.0), air, max(max(0.25 * lit, smoothstep(1800.0, 7000.0, dist)), smoothstep(0.10, 0.30, uSunDir.y))); }
vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}
vec4 ground(vec2 p) { return texture2D(uGround, ((p + uGrid.x) / uGrid.y + 0.5) / uGrid.z); }
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vPic = vec2(0.0); vSide = vSun = vSunE = vAmb = vAlb = vAir = vec3(0.0); vRest = vec4(0.0);
  float step2 = aCell.z < 0.5 ? ${RINGS[0].step.toFixed(1)} : ${RINGS[1].step.toFixed(1)};
  vec2 cell = floor((aCell.z < 0.5 ? uMid.xy : uMid.zw) / step2) + aCell.xy;
  vec3 r = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9))) + aCell.z * 17.0) * vec3(43758.5453, 22578.1459, 19642.3490));
  vec2 p = (cell + 0.5 + (r.xy - 0.5) * 0.9) * step2;              // where this tree stands, in the island's own metres
  if (max(abs(p.x), abs(p.y)) > uGrid.x - 2.0 * uGrid.y) return;
  float d = length(p - uMid.xy), d1 = length(p - uMid.zw);
  // the rings hand over to each other round the edge of the inner one, and the outer one shrinks into the painted woods
  float size = aCell.z < 0.5 ? 1.0 - smoothstep(${(INNER - 75).toFixed(1)}, ${(INNER - 12).toFixed(1)}, d) : smoothstep(${(INNER - 85).toFixed(1)}, ${(INNER - 25).toFixed(1)}, d) * (1.0 - smoothstep(${(REACH * 0.76).toFixed(1)}, ${(REACH - 40).toFixed(1)}, d1));
  if (size < 0.03) return;
  vec4 g = ground(p);
  if (g.r < 9.0 || g.r > 620.0) return;
  vec4 worn = textureLod(uWorn, p * uWornAt + 0.5, 0.0); vec2 lie = (worn.rg - 0.50196) * 2.008; lie *= abs(lie) * 6.0;
  float steep = 1.0 - 1.0 / sqrt(1.0 + dot(lie, lie)), spur = (worn.b - 0.50196) * 2.0;
  vec2 w = uIsle + p, f = townUV(p);
  float busy = inTown(f);
  if (uGrid.w > 0.5) { vec2 b = p - uField.xy; b = vec2(dot(b, uField.zw), dot(b, vec2(-uField.w, uField.z)) + 60.0); if (uStood > 0.5 && b.x > -1500.0 && b.x < 1700.0 && b.y > -1500.0 && b.y < 720.0) return; busy = max(busy, 1.0 - smoothstep(0.85, 1.05, length(b / vec2(760.0, 330.0)))); }
  float farm = farmland(f, g.r, steep), n = textureLod(uNoise, WOOD_AT(w), 0.0).r - 0.030 * spur + 0.05 * (r.x - 0.5);      // (RAGGED in scenery.js)
  float wood = woodland(n, g.r, steep, farm, busy);
  // outside the woods a few stand alone on the open hillsides and along the hedges
  float alone = (0.020 + 0.10 * max(-spur, 0.0)) * (1.0 - busy) * step(steep, 0.24);
  if (r.z > max(wood, alone)) return;
  bool lone = r.z > wood || wood < 0.4;
  float own = fract(r.z * 91.7 + r.x * 13.0), own2 = fract(own * 57.3 + r.y), firs = smoothstep(0.40, 0.60, textureLod(uNoise, w / 870.0 + 0.37, 2.0).r);
  // (which picture: 0 fir, 1 pine, 2 birch, 3 gorse, 4 old fir, 5 bent by the wind)
  float kind = lone && own2 < 0.55 ? 3.0 : own2 < 0.15 + 0.75 * firs ? (own < 0.7 ? 0.0 : 4.0) : own2 < 0.5 + 0.4 * firs ? 1.0 : own < 0.8 ? 2.0 : 5.0;
  bool bush = kind == 3.0;
  float tall = (bush ? 1.6 + 1.6 * own : 7.0 + 10.0 * own * (lone ? 0.6 : 1.0) + (kind == 0.0 ? 3.0 : 0.0)) * size;
  if (aCell.z > 0.5) tall *= bush ? 1.6 : 1.18;
  vec3 foot = vec3(cameraPosition.x + p.x - uEye.x, g.r - 0.4 - 0.05 * tall - 0.8 * length(lie), cameraPosition.z + p.y - uEye.y), to = foot - cameraPosition;
  float dist = length(to);
  { vec4 c = projectionMatrix * viewMatrix * vec4(foot, 1.0); if (dist > 90.0 && (c.w < 0.0 || abs(c.x) > 1.06 * c.w + 40.0)) return; }      // (not in the picture: nothing to work out)
  vec3 in1 = to / dist, right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.72 * smoothstep(0.15, 0.85, -in1.y)));
  float wide = tall * (bush ? 1.55 : 0.5 + 0.16 * step(1.5, kind) * step(kind, 2.5)) * (0.88 + 0.24 * r.y) * (aCell.z > 0.5 ? 1.25 : 1.0), side = position.x * (own < 0.5 ? 1.0 : -1.0);
  float sway = position.y * position.y * tall * 0.011 * (sin(uTime * 1.3 + p.x * 0.021 + own * 3.0) + 0.5 * sin(uTime * 3.1 + own * 40.0));
  vec3 wp = foot + right * (position.x * wide + sway) + up * position.y * tall;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vPic = vec2((kind + 0.5 + side * 0.97) / 8.0, position.y * (bush ? 0.49 : 0.985) + 0.004);
  vSide = vec3(position.x * 2.0, position.y, own); vSun = vec3(dot(uSunDir, right), uSunDir.y, -dot(uSunDir.xz, normalize(in1.xz + 1e-5)));
  // light, as the land under it is lit (LAND_FRAG in scenery.js)
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.0244);
  float shade = g.g * (1.0 - 0.9 * textureLod(uWeather, (w - uDrift.xy + az * (uShadeLow + 300.0)) / 65536.0, 0.0).r);
  vAlb = kind < 0.5 ? mix(vec3(0.025, 0.041, 0.016), vec3(0.047, 0.062, 0.020), own2) : kind < 1.5 ? mix(vec3(0.042, 0.060, 0.029), vec3(0.066, 0.080, 0.032), own2) : kind < 2.5 ? mix(vec3(0.052, 0.070, 0.024), vec3(0.100, 0.100, 0.034), own2 * own2)
    : kind < 3.5 ? mix(vec3(0.048, 0.062, 0.024), vec3(0.120, 0.098, 0.036), own2 * own2) : kind < 4.5 ? mix(vec3(0.030, 0.043, 0.022), vec3(0.056, 0.064, 0.029), own2) : mix(vec3(0.052, 0.072, 0.026), vec3(0.096, 0.104, 0.040), own2);
  vSunE = uSunLow * uSunK * shade * 0.3183;
  vAmb = (uAmbSky * 0.62 * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * 0.72) * uAmbK * (bush ? 1.9 : 1.0) * (1.0 + 0.55 * (1.0 - smoothstep(0.04, 0.22, uSunDir.y)));
  if (uMoAc.x + uMoBc.x > 0.0) vAmb += momentLand(foot + vec3(0.0, 0.6 * tall, 0.0), normalize(vec3(-in1.x, 0.6, -in1.z))) * 0.3183;      // (LIGHT: src/moment.js)
  float h0 = cameraPosition.y, h1 = max(wp.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0), haze = exp(-uHazeB * dist * thick);
  vAir = airBefore(skyLut(normalize(vec3(in1.x, 0.004, in1.z))), dist, g.g) * (1.0 - haze);
  vAlb *= 3.1; vAmb *= haze; vSunE *= haze;
  vRest = vec4(position.y, 0.55 * pow(max(dot(in1, uSunDir), 0.0), 6.0), dist, 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 120.0, uCloudLow + 240.0, wp.y));      // (the last: a hill above a sea mist has none of it in front)
}`;
const FRAG = STAND_FRAG.replaceAll('vSunE_', 'vSunE');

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
  // `homes`: [{ isl, shade, uTown, field, lie }] the islands that have woods; `shared` the land's own uniforms; `pics` the pictures of trees, once around.js has painted them
  constructor({ scene, shared, homes, pics }) {
    this.homes = homes; this.step = 0; this.now = null;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const cells = treeCells(), a = new Float32Array(cells.length * 3);
    cells.forEach((c, i) => a.set(c, i * 3));
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 3));
    this.count = cells.length; g.instanceCount = this.count;
    this.u = { ...shared, uGround: { value: null }, uGrid: { value: new THREE.Vector4() }, uIsle: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector4() },
      uField: { value: new THREE.Vector4(0, 0, 1, 0) }, uTown: { value: new THREE.Vector4() }, uStood: { value: 0 }, uWorn: { value: null }, uWornAt: { value: 1 }, uPics: pics ?? { value: null } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.mesh.name = 'trees'; this.mesh.frustumCulled = false; this.mesh.visible = false;
    scene.add(this.mesh);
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
    const painted = this.u.uPics.value?.image?.width > 1; if (home && !painted) this.wanting?.();
    this.mesh.visible = !!(home && home.tex && painted);
    if (this.inside && home?.field) this.mesh.visible = false;
    if (!this.mesh.visible) { if (!this.u.uGround.value) this._wear(this.homes[0]); return; }
    if (this.now !== home) this._wear(home);
    this.u.uEye.value.set(dx, dz); if (this.lie) { this.u.uWorn.value = this.lie.uWorn.value; this.u.uWornAt.value = this.lie.uWornAt.value; }
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], b = RINGS[1].ahead;      // (looking straight down, the rings sit round the camera)
    // (from the ground of the airfield, where no tree stands within 250 m, the full-grown trees are wanted further out: at its edge)
    let out = 0;
    if (home.field) { const f = home.field, x = dx - f.x, z = dz - f.y; out = Math.min(1, Math.max(0, (90 - c.y) / 45)) * Math.min(1, Math.max(0, 3.4 - 3.4 * Math.hypot((x * f.z + z * f.w) / 760, (z * f.z - x * f.w + 60) / 330))); }
    const a = RINGS[0].ahead + 200 * out;
    this.u.uMid.value.set(dx + fx * a, dz + fz * a, dx + fx * b, dz + fz * b);
    this.mesh.geometry.instanceCount = Math.round(this.count * (smooth ? 0.6 : 1 - 0.1 * spare));
  }
  // the trees round the airfield are drawn by around.js: none of these there, and none at all for whoever is well inside that country
  stood(yes, c) {
    const h = yes && this.homes.find(h => h.field); this.u.uStood.value = yes ? 1 : 0; this.inside = false;
    if (h) { const x = near(c.x - h.isl.x) - h.field.x, z = near(c.z - h.isl.z) - h.field.y, u = x * h.field.z + z * h.field.w, v = z * h.field.z - x * h.field.w; this.inside = u > -900 && u < 1000 && v > -800 && v < 1000; }
  }
  _wear(h) {
    if (!h?.tex) return;
    this.now = h; this.u.uGround.value = h.tex; this.u.uIsle.value.set(h.isl.x, h.isl.z); this.u.uTown.value.copy(h.uTown); this.lie = h.lie;
    this.u.uGrid.value.set(h.isl.radius, h.isl.cell, h.isl.n + 1, h.field ? 1 : 0); if (h.field) this.u.uField.value.copy(h.field);
  }
}
