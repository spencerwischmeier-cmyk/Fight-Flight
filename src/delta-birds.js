// The birds of the Thousand Mouths: `game.scenery.herons` (white, they stand in the shallows and go up in a cloud when somebody comes low: whoever watches the river sees where he is), and parrots that circle over the trees. One draw.
//   herons.sit([{ x, z, n, near }]): these flocks and no others (metres from the country's middle); herons.gone(): the country's own again, as it was      herons.rise(i): flock i goes up now
//   herons.flocks: [{ x, z, n, up (seconds since it went up, -1: it stands) }]      herons.told = f: f(flock, i) as one goes up by itself (it does so under `near` (420) m from him when he is lower than 130 m over the water)
import { LIT, lightFor, wrap, MID } from './delta-air.js';
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const EACH = 60, SLOTS = 12, FROM = { x: 0, z: 0 };
const VERT = /* glsl */`
precision highp float; attribute vec3 aBird; attribute float aSit; uniform vec4 uFlock[${SLOTS}], uGo[${SLOTS}]; uniform float uDim; varying vec3 vCol;      // uDim: by night they are grey; aBird: which flock, its own throw, its number; uFlock: where it stands, seconds since it went up (under 0: it stands); uGo: which way it goes (parrots: how wide they circle), how many they are, kind (0 herons, 1 parrots)
${LIT}
void main() {
  vCol = vec3(0.0); int f = int(aBird.x + 0.5); vec4 F = uFlock[f], G = uGo[f]; float own = aBird.y, kind = G.w; if (aBird.z > G.z) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 c = fract(sin(vec2(own * 127.1, own * 311.7)) * vec2(43.7585, 22.5781)) - 0.5; float t = kind > 0.5 ? 1.0 : max(F.w - 1.4 * fract(own * 3.1), 0.0), beat, s = kind > 0.5 ? 0.46 : 1.05; vec2 way; vec3 p;
  if (kind > 0.5) { float R = G.x, fled = max(F.w, 0.0), a = uTime * 11.0 / R + 0.5 * c.x + (own > 0.5 ? 0.6 : 0.0); way = vec2(-sin(a), cos(a)); p = vec3(F.x, F.y, F.z) + vec3(cos(a) * R * (1.0 + 0.35 * c.y), 9.0 * sin(own * 60.0 + uTime * 0.7), sin(a) * R * (1.0 + 0.35 * c.x)); if (fled > 0.0) { vec2 o = normalize(vec2(cos(a), sin(a)) + vec2(c.y, c.x)); float u = fled * fled / (fled + 0.8) * 15.0; p += vec3(o.x, 0.25 + 0.3 * c.x, o.y) * u; way = o; } beat = 0.75 * sin(uTime * 19.0 + own * 60.0); }
  else {
    float u = t * t / (t + 1.2); way = normalize(G.xy + vec2(c.y, c.x) * 0.9); vec2 stand = vec2(c.x * 70.0 * abs(G.x) + c.x * 12.0 + c.y * 20.0, c.y * 40.0 + c.x * 12.0);
    p = vec3(F.x + stand.x, F.y, F.z + stand.y) + vec3(way.x, 0.0, way.y) * (u * 9.5) + vec3(sin(own * 40.0 + t * 1.1) * 3.0, 0.0, cos(own * 40.0 + t * 0.9) * 3.0) * min(t, 1.0); p.y += min(u * (5.2 + 3.4 * fract(own * 7.7)), 62.0 + 40.0 * c.x); beat = 0.75 * sin(uTime * 7.5 + own * 60.0);
  }
  p.xz = nearest(p.xz); vec3 from = p - cameraPosition; float dist = length(from); if (dist > 3600.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } s *= pow(max(1.0, dist / 200.0), t <= 0.0 ? 0.40 : 0.55) * (t <= 0.0 ? smoothstep(2000.0, 1100.0, dist) : 1.0);      // (from far off a little larger than they are, or nobody would see them go up; those that stand not: each flock was a white blot on its bank from three kilometres)
  if (t <= 0.0) { if (aSit < 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } vec3 r = normalize(vec3(-from.z, 0.0, from.x)); from += r * position.x * s * (own > 0.5 ? 1.0 : -1.0) + vec3(0.0, position.y * s, 0.0); beat = 0.0; }
  else { if (aSit > 0.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } vec3 f3 = vec3(way.x, 0.0, way.y), r = vec3(-way.y, 0.0, way.x); float wing = position.x * s; from += r * wing * cos(beat) + vec3(0.0, abs(wing) * sin(beat), 0.0) + f3 * (position.z * s); }
  vec3 own1 = kind > 0.5 ? (fract(own * 11.0) < 0.55 ? vec3(0.52, 0.035, 0.02) : fract(own * 11.0) < 0.8 ? vec3(0.03, 0.14, 0.50) : vec3(0.50, 0.36, 0.03)) : vec3(0.66, 0.66, 0.63);
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, p.y) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), own1 * uDim * lightOf(from, 0.30 + 0.10 * sin(beat)), left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`, FRAG = 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }';
export class Herons {
  constructor(kit, homes, parrots) {
    const T = this.T = kit.THREE; this.kit = kit; this.homes = homes; this.parrots = parrots; this.told = null; const g = new T.InstancedBufferGeometry();
    // (flying: two wings and a body with trailing legs; standing: a body, a neck, a leg)
    const fly = [0, 0, 0.42, 0, 0, -0.30, 1, 0, -0.10, 0, 0, 0.42, 0, 0, -0.30, -1, 0, -0.10, 0.09, 0, 0.30, -0.09, 0, 0.30, 0, 0, -0.95], sit = [-0.56, 0.60, 0, 0.24, 0.50, 0, 0.22, 1.02, 0, 0.00, 0.92, 0, 0.26, 0.70, 0, 0.30, 1.50, 0, 0.19, 1.50, 0, 0.30, 1.27, 0, 0.74, 1.30, 0, -0.08, 0, 0, 0.06, 0, 0, 0.02, 0.62, 0];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([...fly, ...sit]), 3)); g.setAttribute('aSit', new T.BufferAttribute(new Float32Array(21).fill(0, 0, 9).fill(1, 9), 1)); g.setIndex(Array.from({ length: 21 }, (_, i) => i));
    const b = new Float32Array(EACH * SLOTS * 3); for (let i = 0; i < EACH * SLOTS; i++) b.set([Math.floor(i / EACH), ((i % EACH) * 0.618034 + 0.13) % 1, i % EACH], i * 3); g.setAttribute('aBird', new T.InstancedBufferAttribute(b, 3)); g.instanceCount = 0;
    const V = () => Array.from({ length: SLOTS }, () => new T.Vector4()), u = lightFor(kit); delete u.uNoise; this.u = { ...u, uFlock: { value: V() }, uGo: { value: V() }, uDim: { value: 1 } }; const m = this.m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'herons', side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, blending: T.NoBlending }))); m.name = 'herons'; m.frustumCulled = false; m.visible = false; kit.group.add(m); this.gone();
  }
  sit(list) { this.flocks = list.map(f => ({ n: EACH, up: -1, dx: 0.7, dz: 0.7, ...f })); return this.flocks; }
  gone() { this.sit(this.homes); this.told = null; }
  // those that circle over a rock because something waits behind it: over([{ x, z, y, r }]) (y: metres over the sea), start(i): they scatter, gone()
  get birds() { return this._birds ??= { over: l => (this.flying = l.map(p => ({ r: 60, up: -1, ...p }))), start: i => { const p = this.flying?.[i]; if (p && p.up < 0) p.up = 0; }, gone: () => { this.flying = null; } }; }
  rise(i, from) { const f = this.flocks[i]; if (!f || f.up >= 0) return; f.up = 0; if (from) { const dx = f.x - from.x, dz = f.z - from.z, l = hyp(dx, dz) || 1; f.dx = dx / l; f.dz = dz / l; }
    // (away from him, but not into the trees: turned until there is room, over the water most often)
    const h = this.kit.heightAt, a = Math.atan2(f.dx, f.dz), y = Math.max(0, h(f.x, f.z)) + 9; for (const t of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8]) { const x = Math.sin(a + t), z = Math.cos(a + t); if (h(f.x + x * 45, f.z + z * 45) < y && h(f.x + x * 95, f.z + z * 95) < y + 12) { f.dx = x; f.dz = z; break; } } }
  update(camera, time, dt) {
    const c = camera.position, cx = wrap(c.x - MID), cz = wrap(c.z - MID), F = this.u.uFlock.value, G = this.u.uGo.value, h = this.kit.heightAt; let n = 0;
    for (let i = 0; i < this.flocks.length; i++) {
      const f = this.flocks[i], dx = f.x - cx, dz = f.z - cz, d = hyp(dx, dz); if (f.up >= 0) { f.up += dt; if (f.up > 75 && d > 2500) f.up = -1; } f.y ??= Math.max(0, h(f.x, f.z));
      if (f.up < 0 && d < (f.near ?? 420) && c.y - f.y < 130) { FROM.x = cx; FROM.z = cz; this.rise(i, FROM); this.told?.(f, i); } if (d > 3800 || n >= SLOTS) continue; F[n].set(f.x + MID, f.y, f.z + MID, f.up); G[n].set(f.dx, f.dz, f.n, 0); n++; }
    for (let j = 0, m = this.flying?.length ?? 0; j < m + this.parrots.length; j++) { const p = j < m ? this.flying[j] : this.parrots[j - m]; if (p.up >= 0) p.up += dt; if (n >= SLOTS || p.up > 14 || hyp(p.x - cx, p.z - cz) > (p.r ? 3400 : 1500)) continue; F[n].set(p.x + MID, p.y ??= h(p.x, p.z) + 24, p.z + MID, Math.max(p.up ?? 0, 0)); G[n].set(p.r ?? 90, 0, p.r ? 26 : 11, 1); n++; }
    this.u.uDim.value = this.kit.night?.() ? 0.42 : 1; this.m.visible = n > 0; this.m.geometry.instanceCount = n * EACH;
  }
}
export const SHADERS = [['herons', VERT, FRAG]];
