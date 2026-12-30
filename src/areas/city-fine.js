// What is too thin and too many for shapes: ropes (the hangers of the Long One, a bridge's stays, a crane's ropes, washing lines) and lamps with the streak each draws on the water. One draw each for all of the city.
//   fine.rope([x, y, z], [x, y, z], r, colour)      r: half as thick as it is, metres. Never thinner in the picture than a pixel: past that there is less of it (no shimmer)
//   fine.lamp(x, y, z, colour, { size, blink, phase, streak })   streak: it stands over water and is seen in it (true: the sea; a number: that height)
//   fine.moving(n) -> { put(i, x, y, z, colour, size, k), hide(i), n }     lamps that move: written every frame, in a draw of their own
//   yield* fine.done()
import { LIT, lightFor, over } from '../delta-air.js';
import { LIT_GLSL } from '../city-light.js';
import { cityNow } from './city-works-look.js';
const MID = 32768;
const ROPE_VERT = /* glsl */`
precision highp float; attribute vec4 aFrom, aTo; attribute vec3 aHue; varying vec4 vCol; varying float vAcross;
${LIT}
void main() {
  vec2 o = nearest(aFrom.xz); vec3 p = vec3(o.x, aFrom.y, o.y) - cameraPosition, q = p + vec3(aTo.x - aFrom.x, aTo.y - aFrom.y, aTo.z - aFrom.z), at = mix(p, q, position.x), way = normalize(q - p); float dist = length(at), wide = aFrom.w, least = dist * uPixel * 0.62; float w = max(wide, least);
  vec3 s = cross(way, at / dist); s = length(s) < 1e-3 ? vec3(0.0) : normalize(s); vec3 pos = at + s * position.y * w * 1.25; vAcross = position.y; vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, max(at.y + cameraPosition.y, 0.0)) * dist, dist);
  vec3 sun1 = lightOf(at, 0.30 + 0.45 * sqrt(max(0.0, 1.0 - pow(dot(way, uSunDir), 2.0)))); float share = min(1.0, wide / least); share *= smoothstep(aTo.w, aTo.w * 0.55, dist);
  vCol = vec4(mix(airColor(skyLow(at.xz, 0.004), uAmbSky, dist, uSunDir.y), aHue * 0.55 * sun1, left), share); gl_Position = share < 0.02 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * pos, 1.0);
}`;
const ROPE_FRAG = /* glsl */`precision highp float; varying vec4 vCol; varying float vAcross; void main() { float a = vCol.a * clamp((1.0 - abs(vAcross)) * 2.6, 0.0, 1.0); if (a < 0.01) discard; gl_FragColor = vec4(vCol.rgb * (0.72 + 0.4 * (1.0 - vAcross * vAcross)) * a, a); }`;
const LAMP_VERT = /* glsl */`
precision highp float; attribute vec4 aAt, aLit; attribute vec3 aMore; varying vec2 vAt; varying vec4 vLit; varying float vSort, vOwn, vDist; uniform float uLamps, uHers;      // aAt: the world's metres, its size; aLit: colour, how strong; aMore: blink (seconds, 0 none, -1: it burns when its quarter is dark as well), phase, water under it (-99: none: the lamp itself)
${LIT}
${LIT_GLSL}
void main() {
  vec3 lamp = vec3(nearest(aAt.xz), aAt.y).xzy - cameraPosition; float dist = length(lamp), left = exp(-uHazeB * airShare(cameraPosition.y, aAt.y) * dist); vAt = position.xy; vSort = aMore.z > -90.0 ? 0.0 : 1.0; vOwn = fract(aAt.x * 0.137 + aAt.z * 0.071); vDist = dist; vec3 p; float bright = aLit.a * left * smoothstep(0.02, 2.5, uLamps) * (aMore.x < -0.5 ? uHers : cityLit(mod(aAt.xz, 65536.0) - 32768.0));
  if (aMore.x > 0.0) bright *= smoothstep(0.42, 0.5, fract(uTime / aMore.x + aMore.y));
  if (vSort > 0.5) { float s = max(aAt.w * 1.7, dist * 0.0032 * (0.8 + 0.5 * aAt.w)); vec3 f = lamp / dist, r = normalize(vec3(-f.z, 0.0, f.x) + 1e-5), u = cross(r, f); p = (lamp + r * position.x * s + u * position.y * s) * (1.0 - min(0.10, 1.5 * aAt.w / dist)); bright *= 1.5 * min(1.0, 700.0 / dist + 0.34); }
  else { float up = max(cameraPosition.y - aMore.z, 0.3), hang = max(aAt.y - aMore.z, 0.2); vec3 deep = vec3(lamp.x, -up - hang, lamp.z); float far = length(deep), high = max(hang * 0.80 + aAt.w * 0.5, far * 0.004), wide = max(aAt.w * 0.45 + 0.035 * hang, far * 0.0016); vec3 r = normalize(vec3(-lamp.z, 0.0, lamp.x) + 1e-5);
    vec3 d = deep + r * position.x * wide + vec3(0.0, position.y * high, 0.0); d.y = min(d.y, -0.004 * far); p = d * (up / -d.y) * 0.994; float low = up / far; bright *= 0.30 * smoothstep(0.85, 0.10, low) * min(1.0, 900.0 / far); }
  vLit = vec4(aLit.rgb, bright); gl_Position = bright < 0.004 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const LAMP_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vAt; varying vec4 vLit; varying float vSort, vOwn, vDist;
void main() {
  float a; if (vSort > 0.5) { float r = length(vAt); a = smoothstep(1.0, 0.0, r); a = a * a * a * 0.7 + 2.4 * smoothstep(0.20, 0.08, r); }
  else { float n = textureLod(uNoise, vec2(vOwn * 9.0 + vAt.x * 0.05, vAt.y * 0.55 + uTime * 0.09), 1.0).r, m = textureLod(uNoise, vec2(vOwn * 5.0, vAt.y * 1.7 - uTime * 0.21), 1.0).g, x = abs(vAt.x + (n - 0.5) * 1.3); a = smoothstep(0.85, 0.05, x) * smoothstep(1.0, 0.1, abs(vAt.y)) * (0.35 + 1.1 * smoothstep(0.38, 0.62, mix(m, 0.55, smoothstep(700.0, 2500.0, vDist)))); }
  a *= vLit.a; if (a < 0.003) discard; gl_FragColor = vec4(vLit.rgb * a, 0.0);
}`;
// Only what is in the picture: the list lies place by place (2 km), and the chip gets the places before the lens. It's written again only when a place comes in or has gone well out of it (a few times a turn), into the same arrays.
const CELL = 2048;
class Places {
  constructor(g, n, at) {          // at: the attribute whose x and z say where; all of g's instanced ones are put in order
    const list = Object.values(g.attributes).filter(a => a.isInstancedBufferAttribute), P = at.array, S = at.itemSize, by = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor(P[i * S] / CELL) * 4096 + Math.floor(P[i * S + 2] / CELL); let c = by.get(k); if (!c) by.set(k, c = []); c.push(i); }
    this.g = g; this.list = list; this.cells = []; const all = list.map(a => a.array.slice()); let from = 0;
    for (const c of by.values()) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of c) { const x = P[i * S], z = P[i * S + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const parts = list.map((a, k) => { const q = new Float32Array(c.length * a.itemSize); for (let j = 0; j < c.length; j++) for (let m = 0; m < a.itemSize; m++) q[j * a.itemSize + m] = all[k][c[j] * a.itemSize + m]; return q; }); this.cells.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 420, n: c.length, on: false, parts }); from += c.length; }
    for (const a of list) a.setUsage(35048); g.instanceCount = 0;
  }
  see(camera) {
    const e = camera.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], px = e[12], py = e[13], pz = e[14], h = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1), half = Math.atan(h * Math.hypot(1, camera.aspect || 2)); let news = false;
    for (const c of this.cells) { let dx = c.x - px, dz = c.z - pz; dx -= 65536 * Math.round(dx / 65536); dz -= 65536 * Math.round(dz / 65536); const d = Math.hypot(dx, py, dz), a = d < c.r * 1.05 ? 0 : Math.acos(Math.max(-1, Math.min(1, (dx * fx - py * fy + dz * fz) / d))) - Math.asin(Math.min(1, c.r / d)), on = a < half + (c.on ? 0.45 : 0.10); if (on !== c.on) { c.on = on; news = true; } }
    if (!news) return this.g.instanceCount; let n = 0;
    for (const c of this.cells) if (c.on) { for (let k = 0; k < this.list.length; k++) this.list[k].array.set(c.parts[k], n * this.list[k].itemSize); n += c.n; }
    for (const a of this.list) { a.clearUpdateRanges?.(); a.addUpdateRange?.(0, n * a.itemSize); a.needsUpdate = true; } return this.g.instanceCount = n;
  }
}
export class Fine {
  constructor(kit) { this.kit = kit; this.ropes = []; this.lamps = []; this.pixel = { value: 0.0016 }; }
  rope(p, q, r = 0.1, col = [0.10, 0.10, 0.105], see = 9000) { this.ropes.push(p[0] + MID, p[1], p[2] + MID, r, q[0] + MID, q[1], q[2] + MID, see, col[0], col[1], col[2]); return this; }
  lamp(x, y, z, colour, { size = 1, blink = 0, phase = 0, streak = false, k = 1 } = {}) { const a = [x + MID, y, z + MID, size, colour[0], colour[1], colour[2], k, blink, phase]; this.lamps.push([...a, -99]); if (streak !== false) this.lamps.push([...a, streak === true ? 0 : streak]); return this; }
  _quad(n, lists, data, stride) {      // lists: [name, size] in the order they lie in `data`
    const T = this.kit.THREE, g = new T.InstancedBufferGeometry(); let o = 0; for (const [name, size] of lists) { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) a[i * size + k] = data[i * stride + o + k]; g.setAttribute(name, new T.InstancedBufferAttribute(a, size)); o += size; } g.instanceCount = n; return g;
  }
  *done() {
    const kit = this.kit, T = kit.THREE; if (!kit.land.u) return; const U = kit.scenery.city.lights.uniforms;
    if (this.ropes.length) { const g = this._quad(this.ropes.length / 11, [['aFrom', 4], ['aTo', 4], ['aHue', 3]], this.ropes, 11); yield; g.setAttribute('position', new T.BufferAttribute(Float32Array.of(0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'ropes of the city', vertexShader: ROPE_VERT.replace('uniform sampler2D uSkyLut;', 'uniform float uPixel; uniform sampler2D uSkyLut;'), fragmentShader: ROPE_FRAG, uniforms: { ...lightFor(kit), uPixel: this.pixel }, ...over(T) }))); m.name = 'ropes of the city'; m.frustumCulled = false; m.renderOrder = 4; m.matrixAutoUpdate = false; kit.group.add(m); const near = new Places(g, this.ropes.length / 11, g.attributes.aFrom); kit.each(camera => { m.visible = near.see(camera) > 0; }); this.ropes = []; yield; }
    kit.each(camera => { this.pixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1) / Math.max(300, (globalThis.innerHeight || 400) * Math.min(2, globalThis.devicePixelRatio || 1)); });
    if (this.lamps.length) { const L = this.lamps, m = this._lampMesh(this._quad(L.length, [['aAt', 4], ['aLit', 4], ['aMore', 3]], L.flat(), 11), 'lamps of the city'); this.lit = m; yield; const near = new Places(m.geometry, L.length, m.geometry.attributes.aAt); kit.each(camera => { m.visible = kit.lamps.value > 0.02 && near.see(camera) > 0; }); this.lamps = []; yield; } void U;
  }
  _lampMesh(g, name) { const kit = this.kit, T = kit.THREE; g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); const m = new T.Mesh(g, this.mat ??= kit.use(new T.ShaderMaterial({ name: 'lamps of the city', vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, uniforms: { ...lightFor(kit), uLamps: kit.lamps, uHers: (kit.cityNow ??= cityNow(kit)).uHers, ...kit.scenery.city.lights.uniforms }, ...over(T) }))); m.name = name; m.frustumCulled = false; m.renderOrder = 21; m.matrixAutoUpdate = false; kit.group.add(m); return m; }
  moving(n, streak = true) {
    const kit = this.kit, T = kit.THREE, all = streak ? n * 2 : n; if (!kit.land.u) return { n, put() {}, hide() {} }; const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(all * 4), 4), lit = new T.InstancedBufferAttribute(new Float32Array(all * 4), 4), more = new T.InstancedBufferAttribute(new Float32Array(all * 3), 3); for (const [k, a] of [['aAt', at], ['aLit', lit], ['aMore', more]]) { a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = all; for (let i = 0; i < all; i++) more.array[i * 3 + 2] = i < n ? -99 : 0; const m = this._lampMesh(g, 'lamps that move'); kit.each(() => { m.visible = kit.lamps.value > 0.02; });
    return { n, mesh: m, put(i, x, y, z, c, size = 1, k = 1) { for (const j of streak ? [i, i + n] : [i]) { at.setXYZW(j, x + MID, y, z + MID, size); lit.setXYZW(j, c[0], c[1], c[2], k); } at.needsUpdate = lit.needsUpdate = true; }, hide(i) { lit.setW(i, 0); if (streak) lit.setW(i + n, 0); lit.needsUpdate = true; } };
  }
}
