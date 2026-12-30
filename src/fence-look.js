// What is seen of the Fences' bursts (src/fence.js has them as numbers): a flash, a hard black ball with streamers thrown out of it, that rags, drifts with the wind and hangs for a while. One draw of 150 cards. Hung up by src/areas/charter-air.js.
import { SOFT_PARS, softMesh } from './areas/charter-soft.js';
import { POOL } from './fence.js';
export const BURST_VERT = SOFT_PARS + /* glsl */`
attribute vec4 aAt, aHow;      // where (metres from the middle, height over the water) and when; how big, its dice, how long it hangs, 1: one of those meant for him
uniform float uNow; varying vec2 vUv; varying vec4 vHow; varying vec3 vLit, vAmb, vAir, vLeft; varying vec2 vSun;
void main() {
  float t = uNow - aAt.w, last = aHow.z; vUv = position.xy; vHow = vec4(t, aHow.y, t / last, 0.0); vLit = vAmb = vAir = vLeft = vec3(0.0); vSun = vec2(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (t < 0.0 || t > last) return;
  float grown = 1.0 - exp(-t * 7.0), r = aHow.x * (10.0 + 44.0 * grown + 2.6 * t); vec3 at = aAt.xyz + vec3(uWind.x, 0.0, uWind.y) * t * 0.9 + vec3(0.0, 0.5 * t * (aHow.y - 0.6), 0.0), from = fromEye(at); float far = length(from);
  vHow.w = smoothstep(0.5 * r, 2.0 * r, far) * smoothstep(17000.0, 11000.0, far); if (vHow.w <= 0.0) return;
  vec4 mv = vec4(mat3(viewMatrix) * from, 1.0); mv.xy += position.xy * r; vec3 s = mat3(viewMatrix) * uSunDir; vSun = s.xy; float back = max(0.0, -s.z);
  vAir = airBefore(from); float air1 = dot(vAir, vec3(0.30, 0.60, 0.10)); vec3 sun1 = sunWhite(); sun1 /= max(max(sun1.r, sun1.g), max(sun1.b, 0.001));      // (as black as the air behind it allows: under a moon the sun's own share made it white)
  vLit = sun1 * air1 * (0.26 + 0.22 * back * back * back); vAmb = mix(vAir, vec3(air1), 0.5) * mix(0.09, 0.20, aHow.y * aHow.y); vLeft = keeps(from);
  gl_Position = projectionMatrix * mv; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995);
}`;
export const BURST_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; varying vec2 vUv; varying vec4 vHow; varying vec3 vLit, vAmb, vAir, vLeft; varying vec2 vSun;
void main() {
  float r = length(vUv); if (r > 1.0) discard; float t = vHow.x, s = vHow.y, k = vHow.z, ang = atan(vUv.y, vUv.x) * 0.15915494 + s;
  float n = texture2D(uNoise, vUv * 0.21 + s * vec2(7.3, 3.1)).r, m = texture2D(uNoise, vUv * 0.62 + s * vec2(1.7, 9.1)).g, q = texture2D(uNoise, vUv * 1.7 + s * 5.0).b;
  // the ball: hard at first, then it rags
  float edge = r / 0.52 + 1.15 * (0.5 - n) + 0.75 * (0.5 - m) + 0.35 * (0.5 - q), ball = smoothstep(1.02, 0.66 - 0.45 * k, edge); ball *= smoothstep(0.96, 0.60, r) * smoothstep(1.25 * k - 0.35, 1.25 * k + 0.05, 0.55 * n + 0.45 * m + 0.12);
  // the streamers: thin arms out of it, each with a knot at its end
  float arm = texture2D(uNoise, vec2(ang * 2.6 + s * 3.7, 0.13 + s)).g, thin = texture2D(uNoise, vec2(ang * 9.0 + s * 1.9, 0.61)).r, out1 = 0.42 + 0.95 * smoothstep(0.50, 0.80, arm), rays = smoothstep(0.52, 0.68, thin) * smoothstep(out1, out1 * 0.72, r) * smoothstep(0.98, 0.80, r) * (0.55 + 0.45 * m) * exp(-0.55 * t);
  float a = clamp(max(ball, rays * 0.92), 0.0, 1.0) * vHow.w * (1.0 - smoothstep(0.62, 1.0, k)) * mix(1.0, 0.42, smoothstep(0.05, 0.6, k)); if (a < 0.004 && t > 0.4) discard;
  float up = clamp(0.5 + 0.55 * dot(vUv, vSun) + 0.9 * (n - 0.5), 0.0, 1.3), dark = mix(0.60, 1.55, smoothstep(0.0, 0.8, k)); vec3 c = (vLit * up * up + vAmb * (0.55 + 0.45 * vUv.y + 0.5 * (m - 0.5))) * dark;
  c *= mix(vec3(1.0), s < 0.5 ? vec3(1.22, 0.98, 0.76) : vec3(0.94, 1.0, 1.08), smoothstep(0.1, 0.6, k) * abs(s - 0.5) * 2.0);          // (some go brown as they age, some gray)
  c = mix(vAir, c, vLeft) * a;
  // fire in the middle of it, for a third of a second; sparks at the ends of the arms
  float hot = exp(-t * 7.5); c += vLeft * (vec3(7.0, 3.6, 1.2) * smoothstep(0.42, 0.05, r + 0.35 * (0.5 - m)) * hot + vec3(9.0, 7.5, 5.0) * exp(-r * r * 26.0) * exp(-t * 22.0) + vec3(5.0, 2.0, 0.5) * rays * smoothstep(0.55, 0.9, r / max(out1, 0.01)) * exp(-t * 4.0)) * vHow.w;
  gl_FragColor = vec4(c, a);
}`;
export class BurstLook {
  constructor({ T, land, group, own, wind }) {
    this.u = { ...land.u, uWind: wind, uNow: { value: 0 } }; const at = new Float32Array(POOL * 4).fill(1e9), how = new Float32Array(POOL * 4);
    const s = softMesh({ T, u: this.u, name: 'flak', vert: BURST_VERT, frag: BURST_FRAG, count: POOL, attrs: { aAt: [at, 4, true], aHow: [how, 4, true] }, order: 7 }); own(s.geo); own(s.mesh.material); this.mesh = s.mesh; this.a = s.at.aAt; this.h = s.at.aHow; group.add(s.mesh); this.last = -1;
  }
  see(F) {
    if (!F?.on || !F.pool || !F.fired && F.k === 0) { this.mesh.visible = false; this.last = -1; return; } this.u.uNow.value = F.t; if (F !== this.F) { this.F = F; this.last = -1; }
    // (only what is new is written)
    let fresh = this.last < 0; for (let i = 0; i < POOL; i++) { const b = F.pool[i]; if (!fresh && this.a.array[i * 4 + 3] === Math.fround(b.at)) continue; this.a.setXYZW(i, b.x - 32768, b.y, b.z - 32768, b.at); this.h.setXYZW(i, b.size, b.seed, b.last, b.for === 1 ? 1 : 0); this.a.needsUpdate = this.h.needsUpdate = true; } this.last = 0; this.mesh.visible = true;
  }
}
export const SHADERS = [['flak', BURST_VERT, BURST_FRAG]];
