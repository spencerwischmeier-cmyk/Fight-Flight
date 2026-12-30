// The seabirds of Smokeholm: white clouds of them over the stacks, the Staves, the cliffs of Lamb Holm and wherever the boats come in; they go up all at once when he comes low, and they are gone before the mountain blows. One draw.
//   birds.over([{ x, z, y, r, n, kind }])   these and no others (kind 0 gulls, 1 puffins: small, dark, fast, close to the water); birds.home(): the country's own again      birds.start(i): those scatter      birds.leave(on): every bird in the country goes, out to sea, or comes back
//   birds.told = f(i): as a flock goes up by itself
import { LIT, lightFor, wrap, MID } from './delta-air.js';
import { game } from './game.js';
const EACH = 84, SLOTS = 9;
const VERT = /* glsl */`
precision highp float; attribute vec3 aBird; uniform vec4 uFlock[${SLOTS}], uGo[${SLOTS}]; uniform float uAway; varying vec3 vCol;      // aBird: which flock, its own throw, its number; uFlock: where, how long ago they scattered (under 0: not); uGo: how wide, how many, kind; uAway: seconds since all of them left
${LIT}
void main() {
  vCol = vec3(0.0); int f = int(aBird.x + 0.5); vec4 F = uFlock[f], G = uGo[f]; float own = aBird.y, puffin = G.z; if (aBird.z >= G.y) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 c = fract(sin(vec2(own * 127.1, own * 311.7)) * vec2(43.7585, 22.5781)) - 0.5; float turn1 = fract(own * 17.3) > 0.7 ? -1.0 : 1.0, R = G.x * (0.35 + 0.95 * fract(own * 5.7)), v = mix(11.0, 17.0, puffin) * (0.8 + 0.4 * fract(own * 9.1)), a = uTime * v / R * turn1 + own * 6.2832 * 7.0, s = mix(0.72, 0.36, puffin);
  vec2 way = vec2(-sin(a), cos(a)) * turn1; vec3 p = F.xyz + vec3(cos(a) * R, mix(46.0, 12.0, puffin) * c.x + 7.0 * sin(uTime * 0.37 + own * 50.0), sin(a) * R * 0.8); float fled = max(F.w, 0.0); if (fled > 0.0) { vec2 o = normalize(vec2(cos(a), sin(a)) + vec2(c.y, c.x)); float u = fled * fled / (fled + 0.8) * 17.0; p += vec3(o.x, 0.35 + 0.5 * c.x, o.y) * u; way = o; }
  if (uAway > 0.0) { float t = max(uAway - 3.0 * fract(own * 3.7), 0.0), u = t * t / (t + 2.0) * 21.0; vec2 o = normalize(vec2(-0.62, 0.78) + 0.35 * c); p += vec3(o.x, 0.10 + 0.10 * c.x, o.y) * u; way = normalize(mix(way, o, clamp(t, 0.0, 1.0))); }
  float glide = step(0.35, sin(uTime * 0.7 + own * 20.0)) * (1.0 - puffin) * step(fled + uAway, 0.0), beat = mix(0.62 * sin(uTime * mix(mix(9.0, 13.0, step(0.01, fled)), 26.0, puffin) + own * 60.0), 0.16, glide);
  p.xz = nearest(p.xz); p.y = max(p.y, 3.0); vec3 from = p - cameraPosition; float dist = length(from); if (dist > mix(3400.0, 1300.0, puffin)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } s *= max(1.35, dist / mix(210.0, 110.0, puffin));      // (true to size nobody would see one: a speck has to be two points wide)
  float lean = 0.32 * turn1; vec3 f3 = vec3(way.x, 0.0, way.y), r = normalize(vec3(-way.y, -lean, way.x)), up = cross(r, f3); float wing = position.x * s; from += r * wing * cos(beat) + up * abs(wing) * sin(beat) + f3 * (position.z * s);
  vec3 own1 = puffin > 0.5 ? mix(vec3(0.02), vec3(0.42, 0.40, 0.36), step(abs(position.x), 0.03) * step(0.0, position.z)) : mix(vec3(0.62, 0.62, 0.60), vec3(0.16, 0.17, 0.19), step(0.75, abs(position.x))) * (0.8 + 0.2 * fract(own * 7.0)); vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, p.y) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), own1 * lightOf(from, 0.42), left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`, FRAG = 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }';
export class Seabirds {
  constructor(kit, own) {
    const T = kit.THREE; this.kit = kit; this.own = own; this.told = null; this.away = -1; const g = new T.InstancedBufferGeometry();
    // (long narrow wings of two parts each, a body that ends in a fan)
    const fly = [0, 0, 0.16, 0, 0, -0.12, 0.52, 0, 0.20, 0.52, 0, 0.20, 0, 0, -0.12, 0.52, 0, -0.02, 0.52, 0, 0.20, 0.52, 0, -0.02, 1.05, 0, -0.16, 0, 0, 0.16, 0, 0, -0.12, -0.52, 0, 0.20, -0.52, 0, 0.20, 0, 0, -0.12, -0.52, 0, -0.02, -0.52, 0, 0.20, -0.52, 0, -0.02, -1.05, 0, -0.16, 0, 0, 0.44, 0.09, 0, 0, -0.09, 0, 0, 0, 0, 0.06, 0.13, 0, -0.42, -0.13, 0, -0.42];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(fly), 3)); g.setIndex(Array.from({ length: fly.length / 3 }, (_, i) => i)); const b = new Float32Array(EACH * SLOTS * 3); for (let i = 0; i < EACH * SLOTS; i++) b.set([Math.floor(i / EACH), ((i % EACH) * 0.618034 + 0.13) % 1, i % EACH], i * 3); g.setAttribute('aBird', new T.InstancedBufferAttribute(b, 3)); g.instanceCount = 0;
    const V = () => Array.from({ length: SLOTS }, () => new T.Vector4()), u = lightFor(kit); delete u.uNoise; this.u = { ...u, uFlock: { value: V() }, uGo: { value: V() }, uAway: { value: 0 } }; const m = this.m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'seabirds', side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, blending: T.NoBlending }))); m.name = 'seabirds'; m.frustumCulled = false; m.visible = false; kit.group.add(m); this.home();
  }
  over(list) { this.list = list.map(p => ({ r: 90, n: 30, kind: 0, up: -1, ...p })); return this.list; }
  home() { this.over(this.own); this.told = null; this.away = -1; }
  leave(on = true) { if (on && this.away < 0) { this.away = 0; const c = this.near; if (c) this.hear(c, 1.2, 500); } if (!on) this.away = -1; }
  start(i) { const p = this.list[i]; if (p && p.up < 0) { p.up = 0; this.hear(p, 0.9, 260); this.told?.(i); } }
  hear(p, gain, ref) { try { game.sound?.play?.('gulls', { pos: (this.v ??= new this.kit.THREE.Vector3()).set(p.x + MID, p.y ?? 0, p.z + MID), gain, ref }); } catch (e) { /* only silence */ } }
  update(camera, time, dt) {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), F = this.u.uFlock.value, G = this.u.uGo.value; let n = 0, best = 1e9; this.near = null; if (this.away >= 0) this.away += dt; this.u.uAway.value = Math.max(0, this.away); if (this.away > 45) { this.m.visible = false; return; }
    for (let i = 0; i < this.list.length && n < SLOTS; i++) { const p = this.list[i]; if (p.up >= 0) p.up += dt; const dx = p.x - x, dz = p.z - z, d = Math.sqrt(dx * dx + dz * dz); if (p.up > 40 && d > 2500) p.up = -1; if (d > (p.kind ? 1500 : 3600) || p.up > 16) continue; p.y ??= Math.max(0, this.kit.heightAt(p.x, p.z)) + (p.kind ? 14 : 60); if (d < best) { best = d; this.near = p; }
      if (p.up < 0 && d < p.r + 130 && Math.abs(c.y - p.y) < 90) this.start(i); F[n].set(p.x + MID, p.y, p.z + MID, p.up); G[n].set(p.r, Math.min(EACH, p.n), p.kind, 0); n++; }
    this.m.visible = n > 0; this.m.geometry.instanceCount = n * EACH;
  }
}
export const SHADERS = [['seabirds', VERT, FRAG]];
