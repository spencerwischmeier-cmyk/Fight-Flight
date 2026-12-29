// Lamps over water: the long broken streak each of them draws on it at night, and the lamps of what moves (boats). One draw for all of the country's. The lamps that stand still show themselves as the airfield's do (kit.lamp).
//   gleam.lamp(x, y, z, colour, size)   one that stands over the water, y metres over the sea: its streak      gleam.moving(f): f(put) every frame, put(x, y, z, colour, size, k, water): a lamp that moves, with its streak
import { LIT, lightFor, many, sent, over, lens, MID, clamp01 } from './delta-air.js';
const MOST = 620;
const VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aLit; attribute vec2 aMore; varying vec2 vAt; varying vec4 vLit; varying float vSort, vOwn, vDist;      // aAt: the lamp (the world's metres), its size; aLit: its colour, how brightly; aMore: how high the water is, 0 the streak, 1 the lamp itself, 2 the pool it throws on the ground, 3 the lit air over a whole place
${LIT}
void main() {
  vec3 lamp = vec3(nearest(aAt.xz), aAt.y).xzy - cameraPosition; float dist = length(lamp), left = exp(-uHazeB * dist); vAt = position.xy; vSort = aMore.y; vOwn = fract(aAt.x * 0.137 + aAt.z * 0.071); vDist = dist; vec3 p; float bright = aLit.a * left;
  if (aMore.y > 2.5) { vec3 f = lamp / dist, r = normalize(vec3(-f.z, 0.0, f.x) + 1e-5); p = (lamp + r * position.x * aAt.w + cross(r, f) * (position.y + 0.25 * (1.0 + f.y)) * mix(aMore.x, aAt.w * 0.72, clamp(-f.y * 1.2, 0.0, 1.0))) * 0.55; bright *= smoothstep(150.0, 900.0, dist);      // (square to the look, and drawn before whatever stands there: the ground cut it off along a line) }
  else if (aMore.y > 1.5) { p = (lamp + vec3(position.x * aAt.w, 0.4, position.y * aAt.w)) * 0.99; bright *= smoothstep(5200.0, 3000.0, dist); }
  else if (aMore.y > 0.5) { float s = max(aAt.w * 1.5, dist * 0.0026 * (1.0 + 0.5 * aAt.w)); vec3 f = lamp / dist, r = normalize(vec3(-f.z, 0.0, f.x) + 1e-5), u = cross(r, f); p = (lamp + r * position.x * s + u * position.y * s) * (1.0 - min(0.10, 1.5 * aAt.w / dist)); bright *= min(1.0, 260.0 / dist + 0.25); }
  else {
    // (what is seen is the lamp turned over in the water, as deep under it as it hangs above, drawn out up and down by the ripples: a strip square to the look, laid on the water where each of its corners is seen)
    float up = max(cameraPosition.y - aMore.x, 0.3), hang = max(aAt.y - aMore.x, 0.2); vec3 deep = vec3(lamp.x, -up - hang, lamp.z); float far = length(deep), high = max(hang * 0.95 + aAt.w * 0.5, far * 0.004), wide = max(aAt.w * 0.30 + 0.035 * hang, far * 0.0011); vec3 r = normalize(vec3(-lamp.z, 0.0, lamp.x) + 1e-5);
    vec3 d = deep + r * position.x * wide + vec3(0.0, position.y * high, 0.0); d.y = min(d.y, -0.004 * far); p = d * (up / -d.y) * 0.994; float low = up / far; bright *= 0.85 * smoothstep(0.85, 0.10, low) * min(1.0, 700.0 / far); dist = far;
  }
  vLit = vec4(aLit.rgb, bright); if (bright < 0.004) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vAt; varying vec4 vLit; varying float vSort, vOwn, vDist;
void main() {
  float a; if (vSort > 1.5) { float r = length(vAt); a = smoothstep(1.0, 0.0, r); a *= vSort > 2.5 ? a : 1.0; } else if (vSort > 0.5) { float r = length(vAt); a = smoothstep(1.0, 0.0, r); a = a * a * a * 0.8 + 2.4 * smoothstep(0.20, 0.08, r); }
  else { float n = textureLod(uNoise, vec2(vOwn * 9.0 + vAt.x * 0.05, vAt.y * 0.55 + uTime * 0.09), 1.0).r, m = textureLod(uNoise, vec2(vOwn * 5.0, vAt.y * 1.7 - uTime * 0.21), 1.0).g, x = abs(vAt.x + (n - 0.5) * 1.3); a = smoothstep(0.85, 0.05, x) * smoothstep(1.0, 0.1, abs(vAt.y)) * (0.35 + 1.1 * smoothstep(0.38, 0.62, mix(m, 0.55, smoothstep(700.0, 2500.0, vDist)))); }
  a *= vLit.a; if (a < 0.003) discard; gl_FragColor = vec4(vLit.rgb * a, 0.0);
}`;
export class Gleam {
  constructor(kit) { this.kit = kit; this.still = []; this.movers = []; const T = kit.THREE, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = many(T, g, 'aAt', 4, MOST); this.l = many(T, g, 'aLit', 4, MOST); this.m = many(T, g, 'aMore', 2, MOST); g.instanceCount = 0;
    const m = this.mesh = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'lamps in the water', vertexShader: VERT, fragmentShader: FRAG, uniforms: lightFor(kit), ...over(T) }))); m.name = 'lamps in the water'; m.frustumCulled = false; m.renderOrder = 21; m.visible = false; kit.group.add(m); }
  lamp(x, y, z, colour, size = 1, group = null, water = Math.max(0, this.kit.heightAt(x, z))) { this.still.push({ x, y, z, c: colour, size, water, group }); }
  // one that is not kit.lamp's but its own (a group's `k` dims it): the lamp, its streak if it hangs over water, a pool of light `pool` metres wide on the ground under it
  own(x, y, z, colour, size, group, { pool = 0, ground = 0, wet = false } = {}) { this.still.push({ x, y, z, c: colour, size, water: wet ? Math.max(0, this.kit.heightAt(x, z)) : null, group, own: true, pool, ground }); }
  // the lit air over a place seen from afar: so wide, so high
  air(x, y, z, colour, wide, high, group, k) { this.still.push({ x, y, z, c: colour, size: wide, high, group, air: k }); }
  moving(f) { this.movers.push(f); }
  // (one more into the lists the chip is sent: a lamp and its streak are two)
  _put(x, y, z, c, size, k, water, sort) { if (this.n >= MOST) return; const n = this.n++, o = n * 4, A = this.a.array, L = this.l.array, M = this.m.array; A[o] = x + MID; A[o + 1] = y; A[o + 2] = z + MID; A[o + 3] = size; L[o] = c[0]; L[o + 1] = c[1]; L[o + 2] = c[2]; L[o + 3] = k; M[n * 2] = water; M[n * 2 + 1] = sort; }
  _moving = (x, y, z, c, size, k, water) => { if (this.see(x, y, z, 40, 9000) < 0) return; this._put(x, y, z, c, size, k * this.dark * 1.3, water ?? 0, 1); if (water !== null) this._put(x, y, z, c, size, k * this.dark, water, 0); };
  update(camera) {
    const dark = this.dark = clamp01((this.kit.lamps?.value ?? 0) / 4.5), see = this.see = lens(camera); this.n = 0;
    if (dark > 0.02) {
      for (const f of this.movers) f(this._moving);
      for (const s of this.still) {
        const k = s.group ? s.group.k : 1; if (k < 0.02) continue; if (s.air) { if (see(s.x, s.y, s.z, s.size, 12000) >= 0) this._put(s.x, s.y, s.z, s.c, s.size, k * dark * s.air, s.high, 3); continue; }
        const d = see(s.x, s.y, s.z, 90, s.own ? 9000 : 5200); if (d < 0) continue; if (s.own) this._put(s.x, s.y, s.z, s.c, s.size, k * dark * 1.4, 0, 1); if (s.pool && d < 5200) this._put(s.x, s.ground, s.z, s.c, s.pool, k * dark * 0.11, 0, 2); if (s.water !== null && d < 5200) this._put(s.x, s.y, s.z, s.c, s.size, k * dark, s.water, 0);
      }
    }
    const n = this.n; this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n; if (n) { sent(this.a, n); sent(this.l, n); sent(this.m, n); }
  }
}
export const SHADERS = [['lamps in the water', VERT, FRAG]];
