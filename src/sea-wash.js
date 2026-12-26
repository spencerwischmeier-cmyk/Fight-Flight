// What a jet does to the water it skims (under 45 m, all of it under 20): a strip of sea beaten rough and dark, spray torn up in two lines that run out to
// either side of its way, a boiling line down the middle, and a thin mist over all of it that hangs a second or two. One ribbon laid flat on the sea along the
// way it has come, one draw call, 124 triangles, its foam the same picture as all white water (foam.js). sea-light.js makes it and moves it on once a frame.
import * as THREE from 'three';
import { game } from './game.js';
import { AIR_GLSL } from './air.js';
import { FOAM_GLSL, wantFoam } from './foam.js';

const ROWS = 63, STEP = 13;          // cross rows, and metres of way between them: a little over 800 m, three seconds and more at full speed
const VERT = /* glsl */`
attribute vec4 aWay; attribute vec3 aBorn; uniform float uNow; varying vec4 vAt; varying vec3 vSea; varying vec2 vSide;      // aWay: where the middle was (x, z), and the way across; aBorn: when, how hard, and which side
void main() {
  float age = max(uNow - aBorn.x, 0.0), wide = 7.0 + 15.0 * (1.0 - exp(-0.9 * age));
  vec3 p = vec3(aWay.x + aWay.z * aBorn.z * wide, 0.35, aWay.y + aWay.w * aBorn.z * wide);
  vAt = vec4(aBorn.z * wide, wide, age, aBorn.y); vSea = p; vSide = aWay.zw; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform vec3 uWhite, uSunW, uHaze; uniform float uHazeB; uniform sampler2D uFoam; varying vec4 vAt; varying vec3 vSea; varying vec2 vSide;
${AIR_GLSL}${FOAM_GLSL}
void main() {
  float x = abs(vAt.x), age = vAt.z, k = vAt.w; vec2 dx = dFdx(vSea.xz), dy = dFdy(vSea.xz); float px = sqrt(length(dx) * length(dy)) + 0.15 * max(length(dx), length(dy)), sharp = clamp(1.4 - 0.5 * px, 0.0, 1.0);
  vec4 A = texture2D(uFoam, vSea.xz / 9.3), M = texture2D(uFoam, vSea.zx / 47.0 + 0.2);
  float gust = M.g - 0.5, torn = M.r, out_ = 2.2 + 11.0 * (1.0 - exp(-1.0 * age)) + (2.0 + 5.0 * min(age, 1.0)) * gust * 1.6, thin = 0.8 + 2.2 * age, off = (x - out_) / thin, line = exp(-off * off * (off > 0.0 ? 1.0 : 0.35)), edge = smoothstep(0.98, 0.55, x / vAt.y), in_ = smoothstep(0.04, 0.40, age) * edge * k;
  float want = in_ * (0.92 * line * exp(-0.8 * age) + 0.60 * exp(-pow(x / (1.0 + 1.6 * age), 2.0)) * exp(-1.9 * age)) * smoothstep(0.12, 0.85, 0.65 * torn + 0.5 * (gust + 0.5)) * 1.25;
  float foam = foamCover(want, mix(A.r, A.g, 0.30), sharp) * smoothstep(0.0, 0.05, want) * (0.35 + 0.6 * min(want, 1.0));
  float mist = in_ * 0.40 * exp(-1.2 * age) * exp(-pow((x - out_ * 0.8) / (1.6 + 4.5 * age), 2.0)) * smoothstep(0.30, 0.85, 0.5 * A.g + 0.6 * M.g + 0.1), rough = in_ * smoothstep(out_ + thin, out_ - 2.0 * thin, x) * exp(-0.7 * age) * 0.20 * (0.4 + 1.2 * A.g * torn);
  float lit = 0.34 + 0.52 * mix(0.5, A.g, sharp) + 0.20 * M.g + 0.4 * sharp * dot(A.ba - 0.5, uSunW.xz);
  float a = foam + mist * (1.0 - foam); vec3 col = uWhite * mix(0.80, lit, foam / max(a, 1e-3)); float all = a + rough * (1.0 - a); if (all < 0.004) discard;
  col *= a / all; float dist = length(vSea - cameraPosition);          // (and what is only beaten rough mirrors less of the sky: dark)
  gl_FragColor = vec4(mix(uHaze, col, airLeft(uHazeB * dist * airShare(cameraPosition.y, 0.0), dist)), all);
}`;

export class SeaWash {
  constructor(white, sun) {
    const n = ROWS * 2, g = this.g = new THREE.BufferGeometry(), idx = [], dyn = k => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.way = dyn(4); this.born = dyn(3); g.setAttribute('aWay', this.way); g.setAttribute('aBorn', this.born);
    for (let i = 0; i < ROWS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(idx); for (let i = 0; i < ROWS; i++) { this.born.array[i * 6 + 2] = -1; this.born.array[i * 6 + 5] = 1; }
    const far = game.jet?.far ?? {};
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uNow: { value: 0 }, uWhite: white, uSunW: sun, uHaze: far.uHaze ?? { value: new THREE.Vector3(0.5, 0.6, 0.7) }, uHazeB: far.uHazeB ?? { value: 4.6e-5 }, uFoam: wantFoam() } }));
    this.mesh.name = 'wash on the water'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -0.4; this.mesh.visible = false; this.n = 0; this.now = 0; this.left = 0;
  }
  // one row: at the place, across its heading
  row(i, x, z, cx, cz, k) { const w = this.way.array, b = this.born.array; for (let s = 0; s < 2; s++) { const o = i * 8 + s * 4, q = i * 6 + s * 3; w[o] = x; w[o + 1] = z; w[o + 2] = cx; w[o + 3] = cz; b[q] = this.now; b[q + 1] = k; } }
  // Once a frame: where the aircraft is (pos), which way it goes (way), how hard it works on the water (0 to 1), and by how much the world was shifted under it
  update(dt, pos, way, k, shift) {
    if (dt > 0) this.now += Math.min(dt, 0.1); if (this.now > 4000) { this.now -= 4000; for (let i = 0; i < ROWS * 2; i++) this.born.array[i * 3] -= 4000; this.born.needsUpdate = true; }
    if (k > 0.01) { if (this.left <= 0) this.n = 0; this.left = 4; } else this.left = Math.max(0, this.left - dt);
    this.mesh.visible = this.left > 0; if (!this.mesh.visible) return;
    const w = this.way.array, b = this.born.array, flat = Math.hypot(way.x, way.z) || 1, cx = -way.z / flat, cz = way.x / flat;
    if (shift && (shift.x || shift.z)) for (let i = 0; i < ROWS * 2; i++) { w[i * 4] += shift.x; w[i * 4 + 1] += shift.z; }
    if (this.n && Math.hypot(pos.x - w[0], pos.z - w[1]) > 400) this.n = 0;          // (it is somewhere else: a new flight, a cut)
    if (!this.n) { for (let i = 0; i < ROWS; i++) this.row(i, pos.x, pos.z, cx, cz, 0); this.n = 1; }
    if (Math.hypot(pos.x - w[8], pos.z - w[9]) > STEP) { w.copyWithin(8, 0, (ROWS - 1) * 8); b.copyWithin(6, 0, (ROWS - 1) * 6); }          // (the first row goes with the aircraft; it is laid down for good every few metres)
    this.row(0, pos.x, pos.z, cx, cz, k); this.way.needsUpdate = this.born.needsUpdate = true; this.mesh.material.uniforms.uNow.value = this.now;
  }
}
