// The jet: paint, materials, afterburners, wingtip trails, and how cloud and sunlight fall on it.
import * as THREE from 'three';
import { Pass } from './textures.js';
import { CLOUD_FIELD } from './shaders.js';
import { EYE } from './jet-shape.js';
import { Cockpit } from './cockpit.js';
import { buildAircraft } from './aircraft/index.js';
import { game, emit } from './game.js';
import { SKIES } from './sky.js';
import { SHEET, paintJet, paintCanopy, paintNozzle } from './jet-paint.js';
import { mountAircraft, Inputs, poseMovers } from './jet-mount.js';

// The aircraft drawn first, whose plain grey sheet the enemy jets borrow. Nothing below knows any other aircraft
// by name: every one is drawn from what buildAircraft(id) gives (src/aircraft/index.js, docs/AIRCRAFT.md).
const FIRST = buildAircraft().id;

// ---------------------------------------------------------------- cloud and sunlight on the jet
const VEIL_PARS = /* glsl */`
varying vec3 vVeilWorld;
uniform sampler2D uCloudTex, uProbe;
uniform vec2 uVeilRes;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD;
const VEIL_LIGHT = /* glsl */`
{ // a cloud between the jet and the sun dims the direct light
  float sunVis = texture2D(uProbe, vec2(0.5)).r;
  reflectedLight.directDiffuse *= sunVis; reflectedLight.directSpecular *= sunVis;
}`;
const VEIL_MAIN = /* glsl */`
{ // mist between the camera and this bit of the jet
  vec3 toFrag = vVeilWorld - cameraPosition;
  float jv = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float od = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 q = cameraPosition + toFrag * ((float(i) + jv) / 3.0);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 0.0, true);
  }
  if (od > 0.0) {
    float tv = exp(-od / 3.0 * length(toFrag) * SIGMA);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
    gl_FragColor.rgb = mix(cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv);
  }
}`;

function withVeil(mat, shared) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVeilWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVeilWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VEIL_PARS)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + VEIL_LIGHT)
      .replace('#include <dithering_fragment>', VEIL_MAIN + '\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'veil-' + mat.type;
  return mat;
}

const PROBE_FRAG = /* glsl */`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
#define saturate(x) clamp(x, 0.0, 1.0)
in vec2 vUv;
out vec4 fragColor;
uniform vec3 uSunDir, uCamPos, uJetPos;
float remap(float x, float a, float b, float c, float d) { return c + (x - a) / (b - a) * (d - c); }
` + CLOUD_FIELD + /* glsl */`
void main() {
  // how much sun reaches the jet, and how thick the air is at the camera
  float od = 0.0, s = 40.0, t = 0.0;
  for (int i = 0; i < 9; i++) {
    vec3 q = uJetPos + uSunDir * (t + s * 0.5);
    vec4 w = weatherAt(q.xz);
    if (w.r > 0.004) od += cloudDensity(q, w, 1.0, false) * s;
    t += s; s *= 1.6;
  }
  vec4 wc = weatherAt(uCamPos.xz);
  float dc = wc.r > 0.004 ? cloudDensity(uCamPos, wc, 0.0, true) : 0.0;
  fragColor = vec4(exp(-od * SIGMA * 0.5), saturate(dc * 4.0), 0.0, 1.0);
}`;

// The sky as the jet's paint and canopy see it, for reflections.
function makeEnvironment(renderer, atmo) {
  const scene = new THREE.Scene();
  const a = atmo.ambSky, e = atmo.sunIrradiance(2.6);
  const sea = new THREE.Vector3(0.010 * (a[0] * 2.6 + e[0] * 0.14), 0.060 * (a[1] * 2.6 + e[1] * 0.14), 0.085 * (a[2] * 2.6 + e[2] * 0.14));
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSkyLut: { value: atmo.texture }, uSunAz: { value: atmo.sunAz }, uSea: { value: sea } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSea; varying vec3 vDir;
      vec3 skyLut(vec3 d) {
        float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
        vec2 h = d.xz / max(length(d.xz), 1e-5);
        float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
        return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
      }
      void main() {
        vec3 d = normalize(vDir), c;
        if (d.y >= 0.0) c = skyLut(d);
        else {
          vec3 hz = skyLut(normalize(vec3(d.x, 0.004, d.z)));
          vec3 up = skyLut(normalize(vec3(d.x, -d.y + 0.05, d.z)));
          float graze = pow(1.0 + d.y, 6.0);
          c = mix(uSea + up * (0.03 + 0.5 * graze), hz, graze * 0.85);
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 0.1, 200);
  pmrem.dispose(); mat.dispose();
  return rt.texture;
}

// ---------------------------------------------------------------- the canopy's glass
// Glass you see into: what is behind it shows through, dimmed by the tint, and the sky and the sun reflect off
// it at full strength with the gold of its coating (strongest where the glass curves away from the eye). It is one
// blended layer: no copy of the picture is taken. `map` is a painted frame (dark is frame), or null.
const GLASS = /* glsl */`
{
  float gFrame = 0.0;
  #ifdef USE_MAP
    gFrame = 1.0 - smoothstep(0.25, 0.7, texture2D(map, vMapUv).g);
  #endif
  float gNdv = saturate(dot(normal, normalize(vViewPosition)));
  float gFres = 0.05 + 0.95 * pow(1.0 - gNdv, 4.0);
  float gShine = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b));
  float gThrough = (1.0 - gFres) * 0.6 / (1.0 + gShine * 0.6);      // how much of what is behind gets through
  outgoingLight = mix(totalSpecular + totalDiffuse * 0.1, totalDiffuse * 0.22, gFrame);
  diffuseColor.a = mix(1.0 - gThrough, 1.0, gFrame);
}`;
function makeGlass(veil, map) {
  const m = veil(new THREE.MeshStandardMaterial({
    map, color: 0xb98a3a, metalness: 0.42, roughness: 0.05, envMapIntensity: 1.25, transparent: true, depthWrite: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', GLASS + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'veil-glass-' + (map ? 'framed' : 'clear');
  return m;
}

// ---------------------------------------------------------------- nozzle petals
// The mouth of each jet pipe closes down at cruise and opens wide in afterburner. The petals are not separate
// pieces on most aircraft, so the last metre of the pipe is drawn in toward its own middle line as it is drawn
// (outside and inside alike). `U.uPipe` holds each pipe's middle and where it ends; `U.uPinch` how far closed.
function withPetals(m, U) {
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.uniforms.uPipe = U.uPipe; sh.uniforms.uPinch = U.uPinch;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uPipe[4]; uniform float uPinch;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ax = uPipe[0]; float best = abs(transformed.x - ax.x);
          for (int i = 1; i < 4; i++) { float d = abs(transformed.x - uPipe[i].x); if (d < best) { best = d; ax = uPipe[i]; } }
          transformed.xy = mix(transformed.xy, ax.xy, smoothstep(ax.z - 1.1, ax.z + 0.15, transformed.z) * uPinch); }`);
  };
  m.customProgramCacheKey = () => 'veil-petals-' + m.type;
  return m;
}

// ---------------------------------------------------------------- afterburner flame
// Two shells in one mesh: a thin bright core with the rings a supersonic jet shows, inside a wide soft halo that
// fades to nothing at its edge. Not a white cone: most of the flame is see-through.
let flameGeo = null;
function flameGeometry() {
  if (flameGeo) return flameGeo;
  const shells = [[0.03, 0.2, 0], [0.2, 0.47, 1]], pos = [], nor = [], uv = [], layer = [], idx = [];
  for (const [tip, mouth, which] of shells) {
    const g = new THREE.CylinderGeometry(tip, mouth, 1, 20, 12, true);
    g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5);
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (let i = 0; i < g.attributes.position.count; i++) layer.push(which);
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  }
  flameGeo = new THREE.BufferGeometry();
  flameGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  flameGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  flameGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  flameGeo.setAttribute('aLayer', new THREE.Float32BufferAttribute(layer, 1));
  flameGeo.setIndex(idx);
  return flameGeo;
}
function makeFlame() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uLength: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float aLayer;
      varying vec2 vUv; varying vec3 vN, vV; varying float vLayer;
      void main() {
        vUv = uv; vLayer = aLayer; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uPower, uLength; varying vec2 vUv; varying vec3 vN, vV; varying float vLayer;
      void main() {
        float along = vUv.y;                  // 0 at the nozzle, 1 at the tip of the flame
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float flick = 0.9 + 0.1 * sin(uTime * 83.0 + along * 31.0) * sin(uTime * 47.0);
        vec3 col;
        if (vLayer < 0.5) {
          // the core: blue-white at the nozzle, orange further back, brightest where the shock waves cross
          float body = pow(facing, 1.1) * pow(1.0 - along, 1.5);
          float rings = 0.5 + 0.9 * pow(abs(sin(along * uLength * 3.4 + 0.5)), 6.0) * (1.0 - along);
          col = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.5, 0.15), smoothstep(0.0, 0.5, along)) * body * rings * 1.6;
        } else {
          // the halo: only its middle shows; toward its edge and its end it fades right out
          float body = pow(facing, 3.0) * pow(1.0 - along, 2.6) * smoothstep(0.0, 0.05, along);
          col = mix(vec3(0.5, 0.46, 0.95), vec3(1.0, 0.3, 0.07), smoothstep(0.0, 0.3, along)) * body * 0.2;
        }
        gl_FragColor = vec4(col * flick * uPower, 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide,
  });
  return new THREE.Mesh(flameGeometry(), mat);
}

// How tall each pipe's mouth is against its width (1 for a round pipe, about 0.4 for a flat exhaust), from the
// lit disc at the back of the pipe nearest each flame: the flame is squashed to match, whatever the aircraft.
function pipeShapes(model) {
  const discs = (model.discs ?? []).map(d => { if (!d.boundingBox) d.computeBoundingBox(); return d.boundingBox; });
  return (model.anchors.flames ?? []).map(at => {
    let best = null, near = Infinity;
    for (const b of discs) {
      const d = Math.hypot((b.min.x + b.max.x) / 2 - at.x, (b.min.y + b.max.y) / 2 - at.y);
      if (d < near) { near = d; best = b; }
    }
    const w = best ? best.max.x - best.min.x : 0, h = best ? best.max.y - best.min.y : 0;
    return w > 0.01 && h > 0.01 ? Math.min(1.5, Math.max(0.3, h / w)) : 1;
  });
}

// ---------------------------------------------------------------- lamps
// Navigation lights: green on the right wingtip, red on the left, white at the tail, and a red beacon that
// flashes. Four soft points drawn in one go. `uOn` is how dark the sky is (0 at noon: no lamps at all).
function makeLamps() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.15, 1, 0.35, 1, 0.1, 0.08, 1, 0.95, 0.85, 1, 0.12, 0.08]), 3));
  g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1]), 1));      // 1: the beacon
  g.setAttribute('aOn', new THREE.BufferAttribute(new Float32Array(4), 1));                   // 0: this aircraft has no such lamp
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uScale: { value: 400 } },
    vertexShader: /* glsl */`
      attribute vec3 color; attribute float aKind, aOn; uniform float uTime, uOn, uScale; varying vec3 vCol;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float flash = mix(1.0, smoothstep(0.9, 0.96, fract(uTime * 0.85)) * 2.4, aKind);
        vCol = color * flash * uOn * aOn;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uScale * 0.34 / max(0.5, -mv.z), 2.0, 46.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.3, 0.0, d), halo = pow(max(0.0, 1.0 - d), 2.4);
        gl_FragColor = vec4(vCol * (core * 5.0 + halo * 1.1), 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

// ---------------------------------------------------------------- vapour over the wings
// In a hard pull the air over the wings turns to mist for a moment. One soft sheet a wing, shaped like the wing
// and lying just above it, thickest in the middle and fading to nothing at its edge.
function makeVapour() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uColor: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: /* glsl */`
      attribute float aSoft; varying float vSoft; varying vec3 vP;
      void main() { vSoft = aSoft; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uAmount; uniform vec3 uColor; varying float vSoft; varying vec3 vP;
      void main() {
        // streaming back over the wing, never still
        float w = 0.62 + 0.38 * sin(vP.z * 2.3 - uTime * 31.0 + sin(vP.x * 1.7 + uTime * 5.0) * 1.5) * sin(vP.x * 3.1 + uTime * 9.0);
        gl_FragColor = vec4(uColor, pow(vSoft, 1.5) * w * uAmount);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
  mesh.frustumCulled = false; mesh.visible = false;
  return mesh;
}
// The collar of mist that stands round an aircraft for a moment as it goes through the speed of sound: a short
// cone opening backward round the wing roots, thickest in its middle and where its wall is seen edge on.
function makeCollar() {
  const g = new THREE.CylinderGeometry(5.0, 1.7, 2.8, 28, 4, true);
  g.rotateX(Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { uAmount: { value: 0 }, uColor: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: /* glsl */`
      uniform float uAmount; uniform vec3 uColor; varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(sin(3.14159 * vUv.y), 1.4) * (0.3 + 0.7 * pow(1.0 - facing, 1.5));
        gl_FragColor = vec4(uColor, a * uAmount);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.visible = false;
  return mesh;
}
// the sheets' shape for one aircraft: a fan from the middle of each wing out to its outline, lifted off the skin
function vapourGeometry(geo, wing, y) {
  const ok = Array.isArray(wing) && wing.length >= 3 && wing.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const pos = [], soft = [], idx = [];
  if (ok) for (const s of [1, -1]) {
    const base = pos.length / 3, n = wing.length;
    const cx = wing.reduce((a, p) => a + p[0], 0) / n, cz = wing.reduce((a, p) => a + p[1], 0) / n;
    pos.push(s * cx, y + 0.34, cz - 0.2); soft.push(1);
    for (const p of wing) { pos.push(s * (cx + (p[0] - cx) * 0.94), y + 0.1, cz + (p[1] - cz) * 0.94); soft.push(0); }
    for (let i = 0; i < n; i++) idx.push(base, base + 1 + i, base + 1 + (i + 1) % n);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aSoft', new THREE.Float32BufferAttribute(soft, 1));
  geo.setIndex(idx);
  return ok;
}

// ---------------------------------------------------------------- vapour trails off the wingtips
class Trail {
  constructor(n = 56, thin = 0.08, spread = 1.5) {
    this.n = n; this.thin = thin; this.spread = spread;      // how wide it starts, and how much wider it gets
    this.pts = new Float32Array(n * 3); this.str = new Float32Array(n); this.count = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.misc = new Float32Array(n * 2 * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aMisc', new THREE.BufferAttribute(this.misc, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(idx);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: 'attribute vec2 aMisc; varying vec2 vMisc; void main() { vMisc = aMisc; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uColor; varying vec2 vMisc; void main() { float soft = sin(3.14159 * vMisc.x); gl_FragColor = vec4(uColor, vMisc.y * soft * soft); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this._t = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Vector3();
  }
  push(p, strength) {
    this.pts.copyWithin(3, 0, (this.n - 1) * 3); this.str.copyWithin(1, 0, this.n - 1);
    this.pts[0] = p.x; this.pts[1] = p.y; this.pts[2] = p.z; this.str[0] = strength;
    this.count = Math.min(this.n, this.count + 1);
  }
  shift(v) { for (let i = 0; i < this.n; i++) { this.pts[i * 3] += v.x; this.pts[i * 3 + 2] += v.z; } }
  rebuild(cam) {
    const n = this.n, P = this.pts;
    for (let i = 0; i < n; i++) {
      const last = Math.max(0, this.count - 1), j = Math.min(i, last), a = Math.max(0, j - 1), b = Math.min(last, j + 1);
      const px = P[j * 3], py = P[j * 3 + 1], pz = P[j * 3 + 2];
      this._t.set(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
      this._c.set(cam.x - px, cam.y - py, cam.z - pz);
      this._s.crossVectors(this._t, this._c);
      const l = this._s.length() || 1, age = i / (n - 1), w = (this.thin + this.spread * age) / l;
      const o = i * 6;
      this.pos[o] = px + this._s.x * w; this.pos[o + 1] = py + this._s.y * w; this.pos[o + 2] = pz + this._s.z * w;
      this.pos[o + 3] = px - this._s.x * w; this.pos[o + 4] = py - this._s.y * w; this.pos[o + 5] = pz - this._s.z * w;
      const alpha = i < this.count ? this.str[j] * Math.pow(1 - age, 2.2) * Math.min(1, i / 2) : 0;
      this.misc[i * 4] = 0; this.misc[i * 4 + 1] = alpha; this.misc[i * 4 + 2] = 1; this.misc[i * 4 + 3] = alpha;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aMisc.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- materials
// Every kind of surface a model can name. `veil` adds the jet's own handling of cloud and sunlight to a material
// (the model viewer passes one that changes nothing); `paint` is the three sheets from paintJet.
// The pilot is one piece (helmet and shoulders): everything within a helmet's reach of `uHead` is the pale,
// glossy helmet, the rest a dull olive flying suit with a dark harness across it.
function makePilot(veil, head) {
  const m = veil(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.0, roughness: 0.5 }));
  const veiled = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    veiled(sh);
    sh.uniforms.uHead = head;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPilot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPilot = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPilot; uniform vec3 uHead;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float helmet = 1.0 - smoothstep(0.17, 0.185, distance(vPilot, uHead));
          float strap = step(0.045, abs(abs(vPilot.x - uHead.x) - 0.1)) * 0.6 + 0.4;
          diffuseColor.rgb = mix(vec3(0.16, 0.17, 0.11) * strap, vec3(0.62, 0.64, 0.61), helmet); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.85, 0.3, 1.0 - smoothstep(0.17, 0.185, distance(vPilot, uHead)));`);
  };
  m.customProgramCacheKey = () => 'veil-pilot';
  return m;
}

function makeMaterials(veil, paint, petals, head = { value: new THREE.Vector3(0, 0.86, -4.8) }) {
  const skin = veil(new THREE.MeshStandardMaterial({
    map: paint.map, roughnessMap: paint.orm, metalnessMap: paint.orm, normalMap: paint.normal,
    roughness: 1, metalness: 1, envMapIntensity: 1.0,
  }));
  // The cockpit opening is painted with a low alpha (see paintJet). From the pilot's seat it is cut out of the
  // skin (alpha under 0.5 goes); from outside it stays, as the dark floor under the glass. See render().
  skin.alphaTest = 0.15;
  return {
    skin,
    dark: veil(new THREE.MeshBasicMaterial({ color: 0x040405 })),
    // the canopy: glass you see into. One for an aircraft that brings its own frame, one with a frame painted on.
    canopy: makeGlass(veil, null), canopyFramed: makeGlass(veil, paintCanopy()),
    nozzles: withPetals(veil(new THREE.MeshStandardMaterial({ map: paintNozzle(), color: 0xffffff, metalness: 0.9, roughness: 0.48, side: THREE.DoubleSide })), petals),
    bores: withPetals(veil(new THREE.MeshStandardMaterial({ color: 0x1b1614, metalness: 0.2, roughness: 0.9, envMapIntensity: 0.08 })), petals),
    // under the glass: the canopy's frame, the seat, and a pilot in a pale helmet
    frame: veil(new THREE.MeshStandardMaterial({ color: 0x1d2024, metalness: 0.6, roughness: 0.45 })),
    seat: veil(new THREE.MeshStandardMaterial({ color: 0x1b1c20, metalness: 0.1, roughness: 0.8 })),
    pilot: makePilot(veil, head),
    // formation-light strips: pale and dull by day, glowing when the sky is dark (see render)
    lights: veil(new THREE.MeshStandardMaterial({ color: 0xb9c29a, metalness: 0, roughness: 0.6, emissive: 0xc8ff9a, emissiveIntensity: 0 })),
  };
}

// One aircraft as the game paints it, standing still: for the model viewer, which needs no world or sky.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/jet.js:lookPreview shots/x.png '{"args":["sf26",{"paint":"grey"}],"ownMaterials":true}'
// opts: paint (a scheme's id from paint.js, or a scheme), input (what turns the moving parts, see poseOf), dark (0 to 1: light strips)
export async function lookPreview(id, opts = {}) {
  const { paintById } = await import('./paint.js');
  const model = buildAircraft(id), gun = model.anchors.gun;
  const scheme = typeof opts.paint === 'string' ? paintById(opts.paint) ?? {} : opts.paint ?? {};
  const paint = paintJet({ capabilities: { getMaxAnisotropy: () => 8 } }, scheme, null, { ...model.paint, gun: gun ? [gun.x, gun.z] : null });
  const plain = m => { m.onBeforeCompile = () => {}; return m; };
  const petals = { uPipe: { value: [0, 1, 2, 3].map(i => (model.anchors.flames[Math.min(i, model.anchors.flames.length - 1)] ?? new THREE.Vector3(0, 0, 99)).clone()) }, uPinch: { value: opts.pinch ?? 0.2 } };
  const mats = makeMaterials(plain, paint, petals, { value: (model.anchors.head ?? model.anchors.eye).clone() });
  mats.skin.envMapIntensity = scheme.shine ?? 1;
  mats.lights.emissiveIntensity = 1.3 * (opts.dark ?? 0);
  if (!model.parts.frame) mats.canopy = mats.canopyFramed;
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.2, 0.06) });
  const body = mountAircraft(model, mats, glow);
  poseMovers(model, body.movers, opts.input ?? {}, {});
  if (body.mesh.canopy) body.mesh.canopy.renderOrder = 1;
  const b = opts.boost ?? 0, wide = (model.anchors.flameWide ?? 1) * (1 - petals.uPinch.value * (1 - b));
  glow.color.setRGB(0.05 + 9 * b * b, 0.42 * (0.05 + 9 * b * b), 0.12 * (0.05 + 9 * b * b));
  petals.uPinch.value *= 1 - b;
  const tall = pipeShapes(model);
  if (b > 0) for (const [i, at] of model.anchors.flames.entries()) {      // the afterburners, as update() sets them
    const f = makeFlame(); f.name = 'flame'; f.position.copy(at); f.scale.set(wide, wide * tall[i], 0.5 + 5.6 * b);
    f.material.uniforms.uPower.value = 0.05 + 2.3 * b * b; f.material.uniforms.uLength.value = 0.5 + 5.6 * b;
    body.group.add(f);
  }
  if (opts.shock) {                                          // the collar of mist at the speed of sound
    const c = makeCollar(); c.name = 'collar'; c.visible = true; c.material.uniforms.uAmount.value = opts.shock;
    c.position.set(0, 0, (model.size.box.min.z + model.size.box.max.z) / 2 + 1.2); c.scale.setScalar(model.size.span / 13.4);
    body.group.add(c);
  }
  if (opts.mist) {                                           // the mist over the wings in a hard pull
    const v = makeVapour(); v.name = 'mist'; v.visible = true; v.material.uniforms.uAmount.value = opts.mist;
    if (vapourGeometry(v.geometry, model.paint.WING, model.anchors.wingtips[0]?.y ?? 0)) body.group.add(v);
  }
  return body.group;
}

// ---------------------------------------------------------------- the jet itself
export class Jet {
  constructor(renderer, world, atmo) {
    this.atmo = atmo;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const model = buildAircraft(FIRST);
    // The plain grey sheet. The enemy jets borrow it (combat.js), so it stays as it is whatever the player
    // chooses: setPaint() below gives the player's jet a colour sheet of its own.
    const gun0 = model.anchors.gun;
    const paint = paintJet(renderer, {}, null, { ...model.paint, gun: gun0 ? [gun0.x, gun0.z] : null });
    this.paint = paint;
    this.renderer = renderer;
    this.paintId = 'grey'; this.ownSheet = null; this.ownMap = null;
    this.scene = new THREE.Scene();
    this.scene.environment = makeEnvironment(renderer, atmo);
    this.scene.environmentIntensity = 2.6;      // a little fill light, so the jet reads against a bright sky
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.probeRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.probeRT.texture.minFilter = this.probeRT.texture.magFilter = THREE.NearestFilter;
    this.probe = new Pass(PROBE_FRAG, { uSunDir: world.shared.uSunDir, uCamPos: world.shared.uCamPos, uJetPos: { value: new THREE.Vector3() }, ...world.field });
    this.shared = { uCloudTex: { value: null }, uProbe: { value: this.probeRT.texture }, uVeilRes: { value: new THREE.Vector2(1, 1) }, ...world.field };
    // for everything further away than the player's own jet: enemies, missiles, smoke
    this.far = {
      uCloudTex: this.shared.uCloudTex, uVeilRes: this.shared.uVeilRes, uCloudDist: { value: null },
      uHaze: { value: new THREE.Vector3() }, uSmoke: { value: new THREE.Vector3(1, 1, 1) },
    };

    const veil = m => withVeil(m, this.shared);
    this.petals = { uPipe: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, 99)) }, uPinch: { value: 0 } };
    this.glow = new THREE.MeshBasicMaterial({ color: 0x000000 });
    // every kind of surface a model can name (anything else is drawn like skin)
    this.head = { value: new THREE.Vector3() };                  // the middle of the pilot's helmet, for the pilot's colours
    this.mats = makeMaterials(veil, paint, this.petals, this.head);
    this.skin = this.mats.skin;
    this.glass = { clear: this.mats.canopy, framed: this.mats.canopyFramed };

    // what the pilot sees around them, shown only in the cockpit view. It was built round the first jet's seat:
    // on another aircraft it moves with the pilot's eye (see _mount)
    this.cockpit = new Cockpit(veil, model.parts.canopy);
    this.group.add(this.cockpit.group);

    this.flames = [];                           // as many as the aircraft has engines (made when first needed)

    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);

    this.trails = [new Trail(), new Trail()];
    // high up the engines leave a short white trail of their own, wider than the wingtips'
    this.contrail = new Trail(64, 0.5, 3.4);
    for (const t of [...this.trails, this.contrail]) this.scene.add(t.mesh);
    this.lamps = makeLamps(); this.group.add(this.lamps);
    this.vapour = makeVapour(); this.group.add(this.vapour);
    this.collar = makeCollar(); this.group.add(this.collar);
    // the afterburners light the tail (it shows at dusk and at night; by day the sun drowns it)
    // (it sits in the scene, not on the jet: hiding the jet must not change how many lights the shaders are built for)
    this.burn = new THREE.PointLight(new THREE.Color(1, 0.5, 0.2), 0, 11, 1.6);
    this.burnAt = new THREE.Vector3();
    this.scene.add(this.burn);
    this.dark = 0.7;                            // how dark the sky is, 0 (noon) to 1 (night): lamps and light strips
    this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    this.time = 0;
    this.scheme = null;
    this.ownOrm = null; this.ownNormal = null; this.ownFor = null;
    this.inputs = new Inputs(); this.pose = {};
    this.eye = new THREE.Vector3();
    this._mount(model);
  }

  // Put an aircraft's pieces on the jet: the fixed parts, the lit backs of the pipes, every mover on its hinge,
  // a flame at each engine. It also says where the trails start and where the pilot's eye is.
  _mount(model) {
    if (this.body) this.group.remove(this.body.group);      // (the geometries are buildAircraft's, kept for next time)
    this.mats.canopy = model.parts.frame ? this.glass.clear : this.glass.framed;
    const gun = model.anchors.gun;
    this.outlines = { ...model.paint, gun: gun ? [gun.x, gun.z] : null };      // what the painter works from
    const body = this.body = mountAircraft(model, this.mats, this.glow);
    this.group.add(body.group);
    this.mesh = { ...body.mesh, discs: body.discs }; this.movers = body.movers;
    // what sits under the glass (by its material, whatever the piece is called): hidden in the cockpit view
    const M = this.mats;
    this.under = body.group.children.filter(m => m.material === M.frame || m.material === M.pilot || m.material === M.seat);
    // the glass (a fixed canopy, or one that opens) goes down before the smoke and the trails
    for (const m of body.group.children) if (m.material === this.glass.clear || m.material === this.glass.framed) m.renderOrder = -1;
    this.model = model;
    this.airframe = this.airframeId = model.id;             // (airframeId is the older name: the hangar reads it)
    this.eye.copy(model.anchors.eye);
    this.head.value.copy(model.anchors.head ?? model.anchors.eye);
    const at = model.anchors.flames ?? [];
    while (this.flames.length < at.length) { const f = makeFlame(); this.group.add(f); this.flames.push(f); }
    const tall = pipeShapes(model);
    this.flames.forEach((f, i) => { f.visible = i < at.length; f.userData.tall = tall[i] ?? 1; if (f.visible) f.position.copy(at[i]); });
    this.flameWide = model.anchors.flameWide ?? 1;
    this.wingtips = model.anchors.wingtips;
    for (const t of this.trails) t.count = 0;
    this.contrail.count = 0;
    // the middle of the jet pipes: the engines' trail starts here, and the burners' light sits just behind it
    this.pipes = at.length ? at.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / at.length) : new THREE.Vector3(0, 0, model.size?.box?.max.z ?? 9);
    this.burnAt.copy(this.pipes); this.burnAt.z += 1.6; this.burnAt.y += 0.5;
    // the petals: each pipe's middle line and end. An aircraft whose petals are real moving pieces (driven by
    // `thrust`) closes its own, so the pipes are left alone there.
    this.petals.uPipe.value.forEach((v, i) => v.copy(at[Math.min(i, at.length - 1)] ?? v.set(0, 0, 99)));
    // (also left alone with more than four pipes, or two pipes one above the other: each bit of pipe is drawn in
    // toward the pipe nearest to it across the aircraft, and there that would be the wrong one)
    const stacked = at.some((p, i) => at.some((q, j) => j > i && Math.abs(p.x - q.x) < 0.3));
    this.pinch = at.length && at.length <= 4 && !stacked && !model.movers.some(m => m.by?.thrust) ? 0.2 : 0;
    const L = model.anchors.lights ?? {}, lp = this.lamps.geometry.attributes.position, lo = this.lamps.geometry.attributes.aOn;
    [L.right, L.left, L.tail, L.beacon].forEach((p, i) => { lo.setX(i, p ? 1 : 0); if (p) lp.setXYZ(i, p.x * 1.01, p.y + (i === 3 ? 0.06 : 0), p.z); });
    lp.needsUpdate = lo.needsUpdate = true;
    this.vapour.userData.ok = vapourGeometry(this.vapour.geometry, model.paint.WING, this.wingtips[0]?.y ?? 0);
    const box = model.size?.box;
    this.collar.position.set(0, 0, box ? (box.min.z + box.max.z) / 2 + 1.2 : 1.2);
    this.collar.scale.setScalar((model.size?.span ?? 13.4) / 13.4);
    this.shock = 0; this.wasFast = null;
    // the cockpit's inside goes where this pilot sits. A cockpit that can do that itself (setEye, called by its
    // own listener for the news 'airframe') is left to it, so it is never moved twice.
    if (typeof this.cockpit.setEye !== 'function') this.cockpit.group.position.copy(this.eye).sub(EYE);
    this.inputs.fresh = true;                               // the moving parts start where they should be, not from zero
  }

  // Change the jet's shape to another airframe (an id from airframes.js; anything unknown gives the first jet).
  // Like setPaint() this is for when the choice changes, never for every frame: it builds the shape the first time
  // it is asked for and paints the sheets again to fit it. The enemy jets are not touched.
  setAirframe(id, scheme = this.scheme) {
    const model = buildAircraft(id);
    if (model.id === this.airframeId) return;
    this._mount(model);
    // the paint has to be laid out again for this shape
    this.paintId = null;
    this.setPaint(scheme ?? { id: 'grey', plain: true });
    emit('airframe', model.id);
  }

  // Put a paint scheme from paint.js on the player's jet. This repaints a 2048 x 2048 sheet, so it is for when
  // the choice changes (the hangar, start-up), never for every frame. The enemy jets are not touched.
  setPaint(scheme) {
    if (!scheme || scheme.id === this.paintId) return;
    this.scheme = scheme;
    const skin = this.skin, other = this.model.id !== FIRST;      // other: not the first jet, so every sheet is its own
    const sheet = (n, srgb) => {
      const c = document.createElement('canvas'); c.width = c.height = n;
      const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = this.paint.map.anisotropy;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    if (scheme.plain && !other) skin.map = this.paint.map;
    else {
      if (!this.ownMap) { this.ownMap = sheet(SHEET, true); this.ownSheet = this.ownMap.image; }
      if (other && !this.ownOrm) { this.ownOrm = sheet(1024, false); this.ownNormal = sheet(SHEET, false); }
      // the roughness and normal sheets depend on the aircraft only, so they are painted when it changes, not for every scheme
      const stale = other && this.ownFor !== this.model.id;
      paintJet(this.renderer, scheme, this.ownSheet, this.outlines, stale ? { o: this.ownOrm.image, n: this.ownNormal.image } : null);
      if (stale) { this.ownOrm.needsUpdate = this.ownNormal.needsUpdate = true; this.ownFor = this.model.id; }
      this.ownMap.needsUpdate = true;
      skin.map = this.ownMap;
    }
    // the roughness and normal sheets: the first jet shares the plain grey one's, another jet has its own
    const orm = other ? this.ownOrm : this.paint.orm, normal = other ? this.ownNormal : this.paint.normal;
    if (skin.roughnessMap !== orm) { skin.roughnessMap = skin.metalnessMap = orm; skin.normalMap = normal; }
    this.skin.envMapIntensity = scheme.shine ?? 1.0;      // a matt night scheme, a polished display one
    this.paintId = scheme.id;
  }

  update(dt, flight) {
    this.time += dt;
    this.group.position.copy(flight.pos);
    this.group.quaternion.copy(flight.quat);
    // every moving part follows the pilot and the air: the stick's surfaces at once, the heavy ones slowly
    const input = this.inputs.update(dt, flight);
    poseMovers(this.model, this.movers, input, this.pose);
    // (the engine's own power as it winds up, where the flight model gives it; else the throttle)
    const b = flight.spool ?? flight.boost, shut = this.pinch * (1 - input.thrust), wide = this.flameWide * (1 - shut);
    this.petals.uPinch.value = shut;
    for (const f of this.flames) {
      if (!f.visible) continue;
      f.scale.set(wide, wide * f.userData.tall, 0.5 + 5.6 * b);
      f.material.uniforms.uTime.value = this.time;
      f.material.uniforms.uPower.value = 0.05 + 2.3 * b * b;
      f.material.uniforms.uLength.value = 0.5 + 5.6 * b;
    }
    // the back wall of each pipe: a dull red at cruise, white-hot in afterburner
    this.glow.color.setRGB(1.0 * (0.05 + 9 * b * b), 0.42 * (0.05 + 9 * b * b), 0.12 * (0.05 + 9 * b * b));
    this.burn.intensity = 7 * b * b * (0.92 + 0.08 * Math.sin(this.time * 61));
    this.burn.position.copy(this.burnAt).applyQuaternion(flight.quat).add(flight.pos);
    this.lamps.material.uniforms.uTime.value = this.time;
    this.vapour.material.uniforms.uTime.value = this.time;
    // vapour: trails off the wingtips when the jet is pulled hard, mist over the wings when it is pulled harder
    // still (more readily low down, where the air is damp), and high up a short white trail behind the engines
    // (how hard: from the G through the seat where the flight model gives it, 1 level and about 6 in a full pull,
    // with a little more when the nose leads the flight path; else from how hard the jet is being turned)
    const pull = flight.g != null ? Math.max(0, (Math.abs(flight.g) - 1) / 6.5) + Math.min(0.25, Math.abs(flight.aoa ?? 0)) : flight.turn ?? 0, alt = flight.pos.y;
    // going through the speed of sound, either way: a collar of mist round the wing roots for a moment
    const fast = !!flight.supersonic;
    if (fast !== this.wasFast) { if (this.wasFast != null) this.shock = 1; this.wasFast = fast; }
    this.shock = Math.max(0, (this.shock ?? 0) - dt / 0.9);
    this.collar.visible = this.shock > 0.01;
    this.collar.material.uniforms.uAmount.value = Math.sin(Math.PI * Math.min(1, this.shock * 1.15)) * 0.5;
    const s = Math.min(1, Math.max(0, (pull - 0.3) / 0.5)) * 0.4;
    const damp = 1 - 0.5 * Math.min(1, Math.max(0, (alt - 2500) / 6000));
    const mist = Math.min(1, Math.max(0, (pull - 0.62) / 0.45)) * damp * 0.55;
    this.mist = (this.mist ?? 0) + (mist - (this.mist ?? 0)) * Math.min(1, dt * (mist > (this.mist ?? 0) ? 7 : 2.5));      // it forms fast and thins slowly
    this.vapour.visible = !!this.vapour.userData.ok && this.mist > 0.004;
    this.vapour.material.uniforms.uAmount.value = this.mist;
    const high = Math.min(1, Math.max(0, (alt - 6500) / 1500)) * 0.55;
    if (flight.shift.lengthSq() > 0) for (const t of [...this.trails, this.contrail]) t.shift(flight.shift);
    if (dt > 0.0005) {
      for (let i = 0; i < 2; i++) this.trails[i].push(this._v.copy(this.wingtips[i]).applyQuaternion(flight.quat).add(flight.pos), s);
      this.contrail.push(this._v.copy(this.pipes).applyQuaternion(flight.quat).add(flight.pos), high);
    }
  }

  // The sky has changed (scenery.js, setSky): paint the jets' reflections again from the new one.
  skyChanged() { return (this.scene.environment = makeEnvironment(this.renderer, this.atmo)); }

  // Draws the jet on top of the scenery already in world.hdr. `inside` is the view from the pilot's seat.
  render(renderer, camera, world, visible = true, inside = false) {
    const pos = this.group.position, e = world.sunAtCamera, a = this.atmo.ambSky, hz = this.atmo.ambHorizon;
    this.group.visible = visible;
    this.cockpit.group.visible = inside;
    // from the pilot's seat the outside model's canopy frame, pilot and seat are in the way (a bow across the
    // panel, a helmet round the camera): the cockpit has its own inside, so they are hidden, on every aircraft
    for (const m of this.under) m.visible = !inside;
    this.skin.alphaTest = inside ? 0.5 : 0.15;               // the opening in the skin: cut out from the seat, a dark floor from outside
    // shadows: drawn tight round the cockpit from the pilot's seat, so the canopy frame's shadow is crisp; wide otherwise
    const sh = this.sun.shadow, half = inside ? 3 : 13;
    if (sh.camera.right !== half) {
      Object.assign(sh.camera, { left: -half, right: half, top: half, bottom: -half });
      sh.camera.updateProjectionMatrix();
      sh.bias = inside ? -0.0003 : -0.0006; sh.normalBias = inside ? 0.006 : 0.035;
    }
    const focus = inside ? this._f.copy(this.eye).applyQuaternion(this.group.quaternion).add(pos) : pos;
    this.cockpit.light(inside, hz, e);
    this.probe.u.uJetPos.value.copy(pos);
    this.probe.render(renderer, this.probeRT);
    this.shared.uCloudTex.value = world.cloudTexture;
    this.shared.uVeilRes.value.set(world.width, world.height);
    this.far.uCloudDist.value = world.cloudRT.textures[1];
    this.far.uHaze.value.set(hz[0], hz[1], hz[2]);
    this.far.uSmoke.value.set(a[0] * 3.2 + e[0] * 0.085, a[1] * 3.2 + e[1] * 0.085, a[2] * 3.2 + e[2] * 0.085);
    this.sun.color.setRGB(e[0], e[1], e[2]);
    this.sun.position.copy(focus).addScaledVector(this.atmo.sunDir, 40);
    this.sun.target.position.copy(focus);
    for (const t of this.trails) {
      t.rebuild(camera.position);
      t.material.uniforms.uColor.value.set(a[0] * 3 + e[0] * 0.1, a[1] * 3 + e[1] * 0.1, a[2] * 3 + e[2] * 0.1);
    }
    this.contrail.mesh.visible = pos.y > 6000;               // (nothing to draw lower down)
    if (this.contrail.mesh.visible) this.contrail.rebuild(camera.position);
    this.contrail.material.uniforms.uColor.value.set(a[0] * 3.4 + e[0] * 0.13, a[1] * 3.4 + e[1] * 0.13, a[2] * 3.4 + e[2] * 0.13);
    this.vapour.material.uniforms.uColor.value.set(a[0] * 3.2 + e[0] * 0.12, a[1] * 3.2 + e[1] * 0.12, a[2] * 3.2 + e[2] * 0.12);
    this.collar.material.uniforms.uColor.value.copy(this.vapour.material.uniforms.uColor.value);
    // lamps and formation strips: lit by how dark the sky is (the scenery's own number for its lamps), off at noon
    const dark = SKIES[game.scenery?.sky]?.lamps ?? 0.7;
    this.dark = dark;
    this.lamps.visible = dark > 0.01 && !inside;
    this.lamps.material.uniforms.uOn.value = 0.55 + 0.45 * dark;
    this.lamps.material.uniforms.uScale.value = world.height ?? 400;
    this.mats.lights.emissiveIntensity = 1.3 * dark;
    renderer.setRenderTarget(world.hdr);
    renderer.clear(false, true, false);
    renderer.render(this.scene, camera);
  }
}
