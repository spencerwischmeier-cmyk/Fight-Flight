// Walls of falling ash, seen from outside (mission 54): curtains three thousand feet high from the lid down to the sea, along lines, with ends one can fly round. What they do to whoever flies in is src/ash.js's (and the mission's own sum); this is only the picture: one draw.
//   game.scenery.ashWalls.put([{ x, z, long }, ...], way, { high, wide })   each begins at x, z (metres from the country's middle) and goes `long` metres along way [east, south]      .k 0 to 1: how thick they hang      .flash(x, z, k): lightning in one      .clear()      .clear9: how far the air before them is seen through (0.45; less: they stand blacker)
import { LIT, lightFor, over, MID } from './delta-air.js';
const VERT = /* glsl */`
precision highp float; attribute vec4 aAsh; attribute vec3 aWay; uniform vec4 uBolt; uniform float uHaze9; varying vec4 vAsh; varying vec3 vCol, vAir1; varying float vLeft1, vSeen, vFlash, vFar;      // aAsh: metres along, up (0 to 1), its own throw, metres to the nearer end; aWay: the way it looks (level), 1: a panel across the wall
${LIT}
void main() {
  vec3 p = position; p.xz = nearest(p.xz); vec3 from = p - cameraPosition; float dist = length(from); vFar = dist; vAsh = aAsh; vec2 to = normalize(from.xz + 1e-4); vSeen = smoothstep(0.06, 0.42, abs(dot(to, aWay.xy))) * smoothstep(60.0, aWay.z > 0.5 ? 520.0 : 420.0, dist) * smoothstep(15000.0, 11000.0, dist); if (aAsh.z > 1.5) vSeen = 1.0;
  vec2 b = uBolt.xy - p.xz; vFlash = uBolt.w * exp(-dot(b, b) / 6.4e5); vCol = lightOf(from, 0.30); vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y, 0.0)) * dist, dist); vLeft1 = pow(clamp(dot(left, vec3(0.333)), 0.0, 1.0), uHaze9); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime, uThick; varying vec4 vAsh; varying vec3 vCol, vAir1; varying float vLeft1, vSeen, vFlash, vFar;
void main() {
  if (vSeen < 0.01) discard; float l = vAsh.x, u = vAsh.y, s = vAsh.z; vec2 q = vec2(l + u * 640.0, u * 2100.0);      // (it leans the way the wind goes)
  float big = textureLod(uNoise, q / vec2(1500.0, 1150.0) + vec2(s * 3.1, uTime * 0.0021), 2.0).r, mid = textureLod(uNoise, q / vec2(430.0, 620.0) + vec2(s * 7.7, uTime * 0.013), 1.5).g, fall = textureLod(uNoise, q / vec2(310.0, 3400.0) + vec2(s * 5.3, uTime * 0.030), 1.5).r;
  if (s > 1.5) {          // (the dark of it lying on the water before it)
    float a = smoothstep(1.0, 0.0, abs(u)) * smoothstep(0.0, 600.0, vAsh.w) * uThick * 0.62 * smoothstep(9000.0, 5000.0, vFar) * (0.75 + 0.5 * textureLod(uNoise, vec2(l, u * 700.0) / 330.0, 1.5).r); if (a < 0.008) discard; gl_FragColor = vec4(mix(vAir1 * 0.62, vec3(0.012, 0.010, 0.010) * vCol, vLeft1) * a, a); return; }
  float end = smoothstep(0.0, 520.0, vAsh.w + 620.0 * (mid - 0.5)), thick = 0.52 * big + 0.36 * mid + 0.22 * fall, a = (0.30 + 0.70 * smoothstep(0.40, 0.64, thick + 0.05 * smoothstep(0.55, 0.05, u))) * end * smoothstep(0.98, 0.42, u + 0.55 * (big - 0.5) + 0.25 * (mid - 0.5)) * smoothstep(-0.004, 0.016, u) * mix(0.42, 1.0, smoothstep(0.0, 0.34, u + 0.20 * (big - 0.5) + 0.16 * (fall - 0.5))) * vSeen * uThick * 0.62; if (a < 0.008) discard;
  vec3 col = vec3(0.030, 0.027, 0.026) * (0.45 + 0.6 * mid + 0.4 * fall + 0.75 * u) * vCol + vec3(0.62, 0.66, 0.95) * vFlash * (0.25 + 1.2 * mid * mid) * 1.6; gl_FragColor = vec4(mix(vAir1 * 0.62, col, vLeft1) * a, a);
}`;
export class AshWalls {
  constructor(kit) { this.kit = kit; this.k = 1; this.now = 0; this.bolt = null; this.mesh = null; kit.each((camera, time, dt) => { if (!this.mesh) return; this.now += (this.k - this.now) * Math.min(1, dt * 0.7); this.mesh.visible = this.now > 0.01; const u = this.mesh.material.uniforms; u.uThick.value = this.now; u.uHaze9.value += ((this.clear9 ?? 0.45) - u.uHaze9.value) * Math.min(1, dt * 4); const b = u.uBolt.value; b.w = Math.max(0, b.w - dt * 3.4) * (b.w > 0.3 && Math.random() < 0.18 ? 0.55 : 1); }); }
  flash(x, z, k = 1) { this.mesh?.material.uniforms.uBolt.value.set(x + MID, z + MID, 0, k); }
  clear() { const m = this.mesh; if (!m) return; m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); this.mesh = null; }
  put(lines, way, { high = 2100, wide = 460 } = {}) {
    this.clear(); const T = this.kit.THREE, pos = [], ash = [], look = [], idx = [], [ex, ez] = way, nx = -ez, nz = ex, put = (x, y, z, l, u, s, e, a, b, c) => { pos.push(x + MID, y, z + MID); ash.push(l, u, s, e); look.push(a, b, c); return pos.length / 3 - 1; };
    lines.forEach((L, i) => {
      const N = Math.max(4, Math.round(L.long / 190)); for (const [k, o] of [-0.42, -0.14, 0.14, 0.42].entries()) { let was = null; const seed = (i * 0.618 + k * 0.271) % 1; for (let j = 0; j <= N; j++) { const l = L.long * j / N, sway = 60 * Math.sin(l / 410 + i * 1.7 + k) + 26 * Math.sin(l / 170 + k * 2), x = L.x + ex * l + nx * (o * wide + sway), z = L.z + ez * l + nz * (o * wide + sway), e = Math.min(l, L.long - l), now = [0, 0.22, 0.6, 1].map(u => put(x + nx * 60 * o * u, u * high - 4, z + nz * 60 * o * u, l, u, seed, e, nx, nz, 0)); if (was) for (const m of [0, 1, 2]) idx.push(was[m], now[m], was[m + 1], was[m + 1], now[m], now[m + 1]); was = now; } }
      { let was = null; for (let j = 0; j <= N; j++) { const l = L.long * j / N, x = L.x + ex * l, z = L.z + ez * l, e = Math.min(l, L.long - l), now = [-1, 0, 1].map(s => put(x + nx * s * 760, 1.6, z + nz * s * 760, l, s, 2, e, nx, nz, 0)); if (was) for (const m of [0, 1]) idx.push(was[m], now[m], was[m + 1], was[m + 1], now[m], now[m + 1]); was = now; } }
      for (let l = 170; l < L.long - 100; l += 330) { const w = wide * 0.78, seed = (i * 0.37 + l * 0.00171) % 1, e = Math.min(l, L.long - l), P = (s, u) => put(L.x + ex * l + nx * s * w, u * high - 4, L.z + ez * l + nz * s * w, 900 * i + s * w, u, seed, Math.min(e + 200, (1 - Math.abs(s)) * w * 1.6), ex, ez, 1); let was = null; for (const s of [-1, -0.33, 0.33, 1]) { const now = [P(s, 0), P(s, 1)]; if (was) idx.push(was[0], now[0], was[1], was[1], now[0], now[1]); was = now; } }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aAsh', new T.BufferAttribute(new Float32Array(ash), 4)); g.setAttribute('aWay', new T.BufferAttribute(new Float32Array(look), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
    const m = this.mesh = new T.Mesh(g, new T.ShaderMaterial({ name: 'ash walls', vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...lightFor(this.kit), uThick: { value: 0 }, uHaze9: { value: 0.45 }, uBolt: { value: new T.Vector4(0, 0, 0, 0) } }, ...over(T) })); m.name = 'ash walls'; m.frustumCulled = false; m.renderOrder = 30; this.now = this.k = 1; this.clear9 = 0.45; this.kit.group.add(m); return this;
  }
}
export const SHADERS = [['ash walls', VERT, FRAG]];
