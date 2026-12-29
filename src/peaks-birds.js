// The birds of the Highstair: eagles that hang in the wind along a ridge and circle, jackdaws round towers and cliffs. One draw.
//   birds.over([{ x, z, y, r, n, kind }])   these and no others (kind 0 eagles, 1 jackdaws; r how wide they circle); birds.gone(): the country's own again      birds.start(i): those scatter      birds.told = f(i): as they scatter by themselves (he came nearer than 90 m)
import { LIT, lightFor, wrap, MID } from './delta-air.js';
import { game } from './game.js';
const EACH = 40, SLOTS = 10;
const VERT = /* glsl */`
precision highp float; attribute vec3 aBird; uniform vec4 uFlock[${SLOTS}], uGo[${SLOTS}]; varying vec3 vCol;      // aBird: which flock, its own throw, its number; uFlock: where, how long ago they scattered (under 0: not); uGo: how wide, how many, kind
${LIT}
void main() {
  vCol = vec3(0.0); int f = int(aBird.x + 0.5); vec4 F = uFlock[f], G = uGo[f]; float own = aBird.y, eagle = 1.0 - G.z; if (aBird.z >= G.y) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 c = fract(sin(vec2(own * 127.1, own * 311.7)) * vec2(43.7585, 22.5781)) - 0.5; float R = G.x * (1.0 + (eagle > 0.5 ? 0.5 : 0.9) * c.y), v = eagle > 0.5 ? 13.0 : 10.0, a = uTime * v / R * (own > 0.8 ? -1.0 : 1.0) + own * 6.2832 * (eagle > 0.5 ? 1.0 : 0.5), s = eagle > 0.5 ? 1.25 : 0.42;
  vec2 way = vec2(-sin(a), cos(a)) * (own > 0.8 ? -1.0 : 1.0); vec3 p = F.xyz + vec3(cos(a) * R, (eagle > 0.5 ? 30.0 : 14.0) * c.x + 6.0 * sin(uTime * 0.31 + own * 50.0), sin(a) * R); float fled = max(F.w, 0.0); if (fled > 0.0) { vec2 o = normalize(vec2(cos(a), sin(a)) + vec2(c.y, c.x)); float u = fled * fled / (fled + 0.8) * 16.0; p += vec3(o.x, 0.2 + 0.5 * c.x, o.y) * u; way = o; }
  float beat = eagle > 0.5 ? 0.16 + 0.42 * max(sin(uTime * 7.0 + own * 60.0), 0.0) * smoothstep(0.75, 0.95, sin(uTime * 0.23 + own * 30.0)) : 0.7 * sin(uTime * (fled > 0.0 ? 24.0 : 13.0) + own * 60.0) * (0.35 + 0.65 * step(0.2, sin(uTime * 0.9 + own * 20.0)));
  p.xz = nearest(p.xz); vec3 from = p - cameraPosition; float dist = length(from); if (dist > (eagle > 0.5 ? 2600.0 : 1500.0)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } s *= eagle > 0.5 ? max(1.5, dist / 150.0) : max(1.5, dist / 80.0);      // (true to size nobody would see one: a speck has to be two points wide)
  float lean = (eagle > 0.5 ? 0.45 : 0.3) * (own > 0.8 ? 1.0 : -1.0); vec3 f3 = vec3(way.x, 0.0, way.y), r = normalize(vec3(-way.y, -lean, way.x)), up = cross(r, f3); float wing = position.x * s; from += r * wing * cos(beat) + up * abs(wing) * sin(beat) + f3 * (position.z * s);
  vec3 own1 = eagle > 0.5 ? mix(vec3(0.060, 0.038, 0.022), vec3(0.13, 0.085, 0.045), step(0.55, abs(position.x)) * 0.6) : vec3(0.014, 0.014, 0.018); vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, p.y) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), own1 * lightOf(from, 0.34), left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`, FRAG = 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }';
export class Birds {
  constructor(kit, own) {
    const T = kit.THREE; this.kit = kit; this.own = own; this.told = null; const g = new T.InstancedBufferGeometry();
    // (wings of two parts each, broad for the eagle; a body with a fan of a tail)
    const fly = [0, 0, 0.30, 0, 0, -0.16, 0.55, 0, 0.26, 0.55, 0, 0.26, 0, 0, -0.16, 0.55, 0, -0.14, 0.55, 0, 0.26, 0.55, 0, -0.14, 1, 0, -0.08, 0, 0, 0.30, 0, 0, -0.16, -0.55, 0, 0.26, -0.55, 0, 0.26, 0, 0, -0.16, -0.55, 0, -0.14, -0.55, 0, 0.26, -0.55, 0, -0.14, -1, 0, -0.08, 0, 0, 0.52, 0.08, 0, 0, -0.08, 0, 0, 0, 0, 0.1, 0.17, 0, -0.56, -0.17, 0, -0.56]; for (let i = 0; i < fly.length; i += 3) fly[i + 2] -= 0.06;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(fly), 3)); g.setIndex(Array.from({ length: fly.length / 3 }, (_, i) => i)); const b = new Float32Array(EACH * SLOTS * 3); for (let i = 0; i < EACH * SLOTS; i++) b.set([Math.floor(i / EACH), ((i % EACH) * 0.618034 + 0.13) % 1, i % EACH], i * 3); g.setAttribute('aBird', new T.InstancedBufferAttribute(b, 3)); g.instanceCount = 0;
    const V = () => Array.from({ length: SLOTS }, () => new T.Vector4()), u = lightFor(kit); delete u.uNoise; this.u = { ...u, uFlock: { value: V() }, uGo: { value: V() } }; const m = this.m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'eagles and jackdaws', side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, blending: T.NoBlending }))); m.name = 'birds'; m.frustumCulled = false; m.visible = false; kit.group.add(m); this.gone();
  }
  over(list) { this.list = list.map(p => ({ r: 90, n: 6, kind: 0, up: -1, ...p })); return this.list; }
  gone() { this.over(this.own); this.told = null; }
  start(i) { const p = this.list[i]; if (p && p.up < 0) { p.up = 0; if (p.kind) this.hear('jackdaws', p, 0.8, 260); this.told?.(i); } }
  hear(name, p, gain, ref) { try { game.sound?.play?.(name, { pos: (this.v ??= new this.kit.THREE.Vector3()).set(p.x + MID, p.y ?? 0, p.z + MID), gain, ref }); } catch (e) { /* only silence */ } }
  update(camera, time, dt) {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), F = this.u.uFlock.value, G = this.u.uGo.value, dark = this.kit.night?.(); let n = 0;
    if (!dark) for (let i = 0; i < this.list.length && n < SLOTS; i++) { const p = this.list[i]; if (p.up >= 0) p.up += dt; const dx = p.x - x, dz = p.z - z, d = Math.sqrt(dx * dx + dz * dz); if (p.up > 40 && d > 2500) p.up = -1; if (d > (p.kind ? 1700 : 2900) || p.up > 16) continue; p.y ??= this.kit.heightAt(p.x, p.z) + (p.kind ? 30 : 90); if (!p.kind && p.up < 0 && d < 900 && time > (this.cry ?? 0)) { this.cry = time + 45 + 50 * ((time * 7.31) % 1); this.hear('eagleCry', p, 0.9, 420); }
      if (p.up < 0 && d < p.r + 90 && Math.abs(c.y - p.y) < 70) this.start(i); F[n].set(p.x + MID, p.y, p.z + MID, p.up); G[n].set(p.r, Math.min(EACH, p.n), p.kind, 0); n++; }
    this.m.visible = n > 0; this.m.geometry.instanceCount = n * EACH;
  }
}
export const SHADERS = [['eagles and jackdaws', VERT, FRAG]];
