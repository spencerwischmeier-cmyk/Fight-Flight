// A sheet of ground mist from edge to edge, seen from above by a low moon (76, Class Reunion): two layers of it, one draw, worked out by the chip. lay(eye, how high the lower one lies (metres over the sea), how thick (0 to 1), now)
import * as THREE from 'three';
import { FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';
export class MistSheet {
  constructor(far) {
    const P = [], ix = [], R = [0, 200, 450, 800, 1300, 2000, 3000, 4500, 6600, 9600, 14000, 21000], N = 36; for (const k of [0, 1]) { const o = P.length / 3; for (let j = 0; j < R.length; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; P.push(Math.sin(a) * R[j], k, Math.cos(a) * R[j]); } for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i, b = a + N + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix); const u = this.u = { uHaze: far.uHaze, uHazeB: far.uHazeB, uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes, uSun9: far.uFarSun ?? { value: new THREE.Vector3(0, 1, 0) }, uLitSun: far.uSmokeSun ?? { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uLitSky: far.uSmokeSky ?? { value: new THREE.Vector3(0.1, 0.12, 0.16) }, uGrit: far.uGrit, uAt: { value: new THREE.Vector4() }, uClock: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ name: 'mist-sheet', uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'uniform vec4 uAt; varying vec3 vP; varying float vK; void main() { vK = position.y; vP = vec3(uAt.x + position.x, uAt.y + 34.0 * position.y, uAt.z + position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: `precision highp float; uniform vec3 uHaze, uSun9, uLitSun, uLitSky; uniform float uHazeB, uClock; uniform vec4 uAt; uniform sampler2D uGrit; varying vec3 vP; varying float vK;\n${AIR_GLSL}${FAR_PARS}
      void main() { vec3 e = vP - cameraPosition; float d = length(e); vec2 p = vP.xz + vec2(uClock * 3.0, uClock * 1.6) * (1.0 + vK); float n = texture2D(uGrit, p / 9100.0).r * 0.34 + texture2D(uGrit, p / 2900.0 + 0.3).r * 0.34 + texture2D(uGrit, p / 830.0 - uClock * 0.0008).r * 0.20 + texture2D(uGrit, p / 240.0).r * 0.12 * (1.0 - smoothstep(1500.0, 5000.0, d));
        float a = smoothstep(mix(0.36, 0.46, vK), mix(0.60, 0.68, vK), n) * mix(0.86, 0.62, vK) * uAt.w * smoothstep(8.0, 90.0, abs(e.y)) * smoothstep(20.0, 240.0, d); float h = texture2D(uGrit, (p + normalize(uSun9.xz + 1e-3) * 160.0) / 830.0 - uClock * 0.0008).r * 0.6 + texture2D(uGrit, (p + normalize(uSun9.xz + 1e-3) * 160.0) / 2900.0 + 0.3).r * 0.4, lit = clamp(0.62 + 2.6 * (n - h), 0.25, 1.25), fs = pow(max(dot(e / d, uSun9), 0.0), 5.0);
        vec3 c = uLitSky * 1.15 + uLitSun * (0.20 + 0.42 * lit + 1.1 * fs * lit); c = mix(uHaze, c, airLeft(uHazeB * d * airShare(cameraPosition.y, vP.y), d)); a *= 1.0 - smoothstep(15000.0, 20500.0, d); if (a < 0.004) discard; gl_FragColor = vec4(c, a * (1.0 - cloudInFront(d))); }` });
    const m = this.mesh = new THREE.Mesh(g, this.mat); m.name = 'mist-sheet'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 4; m.visible = false;
  }
  lay(eye, y, thick, now) { this.mesh.visible = thick > 0.01; if (!this.mesh.visible) return; this.u.uAt.value.set(eye.x, y, eye.z, thick); this.u.uClock.value = now % 4000; }
  hide() { this.mesh.visible = false; } gone() { this.mesh.parent?.remove(this.mesh); this.g.dispose(); this.mat.dispose(); }
}
