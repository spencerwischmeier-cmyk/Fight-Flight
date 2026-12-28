// What lives and moves in the Cinnabar beside the pumps and the train: threads of smoke, steam and dust (one draw), birds (one draw), and the numbers the loops of its sounds go by. All of it is moved by the chip.
import { AIR_GLSL } from '../air.js';
import { HEIGHTS_GLSL, MID } from './heights.js';
import { ARCH, PATIENCE, JETTIES } from './desert-shape.js';
const WIND = 'vec3(0.927, 0.0, 0.375)', wrap = d => d - 65536 * Math.round(d / 65536), clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const LIT = /* glsl */`
uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uTime;
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
vec2 nearest(vec2 c) { return c + floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; }
vec3 lightOf(vec3 from, float round1) { float toSun = max(dot(normalize(from), uSunDir), 0.0); vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.5) * uSunK; return sunW * (round1 + 0.36 * toSun * toSun * toSun) * smoothstep(-0.02, 0.10, uSunDir.y) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.6) * uAmbK * 2.2; }
`;
// ---- threads: 0 the smoke of a cooking fire, 1 steam, 2 the black that rolls off a flare, 3 a dust devil (it wanders, and stands on whatever ground it comes to), 4 what a lorry throws up behind it (x: which lorry)
const AIRS_VERT = cars => /* glsl */`
precision highp float; precision highp int;
attribute vec4 aAt, aHow; uniform vec4 uTrain[${cars}]; varying vec3 vCol, vAirCol, vLeft; varying vec4 vHow; varying vec2 vAt;      // aAt: where (the world's metres), what; aHow: how long, how wide at the foot and at the end, its own throw
${LIT}${HEIGHTS_GLSL}
vec3 on(float t) {      // the line it goes along, from the eye
  float own = aHow.w * 6.2832, k = aAt.w; vec3 p;
  if (k > 3.5) { vec4 c = uTrain[int(aAt.x + 0.5)]; vec2 way = vec2(cos(c.w), sin(c.w)); p = vec3(c.x, c.y + 0.6 + 6.0 * t, c.z) - vec3(way.x, 0.0, way.y) * (3.0 + t * aHow.x) + ${WIND} * (26.0 * t * t); }
  else if (k > 2.5) { vec2 c = aAt.xz + 620.0 * vec2(sin(uTime * 0.021 + own), cos(uTime * 0.016 + own * 3.0)); p = vec3(c.x, max(landAt(c - ${MID}.0), 0.0) - 2.0 + aHow.x * t, c.y); p.xz += (0.3 + t) * aHow.y * 1.7 * vec2(sin(t * 5.0 - uTime * 0.9 + own), cos(t * 4.0 - uTime * 0.7)) + vec2(0.927, 0.375) * (t * t * aHow.x * 0.35); }
  else { p = aAt.xyz + ${WIND} * (aHow.x * t * t * (0.9 + 0.12 * sin(uTime * 0.31 + own))) + vec3(0.0, aHow.x * t * (0.62 - 0.12 * t), 0.0); p.xz += t * aHow.z * 0.5 * vec2(sin(t * 6.0 - uTime * 0.5 + own), cos(t * 5.0 - uTime * 0.4)); }
  p.xz = nearest(p.xz); return p - cameraPosition;
}
void main() {
  float t = position.y, k = aAt.w; vec3 a = on(t), b = on(t + 0.03); float dist = length(a); if (dist > (k > 1.5 && k < 3.5 ? 26000.0 : 9000.0)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float wide = mix(aHow.y, aHow.z, pow(t, k > 2.5 && k < 3.5 ? 1.4 : 0.7)); vec3 side = cross(normalize(b - a), a / dist); side /= max(length(side), 0.15); vec3 p = a + side * position.x * wide; if (k > 2.5 && k < 3.5) p += side * position.x * aHow.y * 2.2 * smoothstep(0.10, 0.0, t);
  vec3 own = k < 0.5 ? vec3(0.42, 0.42, 0.44) : k < 1.5 ? vec3(0.80, 0.80, 0.80) : k < 2.5 ? vec3(0.036, 0.030, 0.027) : vec3(0.56, 0.355, 0.205);
  vCol = own * lightOf(a, 0.20); vAirCol = airColor(skyLow(a.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y + cameraPosition.y, 0.0)) * dist, dist);
  vAt = vec2(position.x, t); vHow = vec4(t * aHow.x, wide, k, aHow.w); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const AIRS_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec3 vCol, vAirCol, vLeft; varying vec4 vHow; varying vec2 vAt;
void main() {
  float k = vHow.z, t = vAt.y, x = vAt.x, size = max(vHow.y * 2.6, 5.0), up = k < 0.5 ? 2.2 : k < 1.5 ? 5.0 : k < 2.5 ? 7.0 : k < 3.5 ? 9.0 : -1.0; vec2 q = vec2(x * vHow.y, vHow.x - uTime * up); if (k > 2.5 && k < 3.5) q = vec2(asin(clamp(x, -1.0, 1.0)) * vHow.y * 0.8 + uTime * 7.0 + vHow.x * 0.7, vHow.x - uTime * up);
  float n = textureLod(uNoise, q / (size * 3.1) + vHow.w * 7.0, 1.5).r, m = textureLod(uNoise, q / (size * 1.1) + vHow.w * 3.0, 1.5).g, e = abs(x) + 1.05 * (n - 0.5) + 0.5 * (m - 0.5), a = smoothstep(0.92, 0.18, e);
  float ends = k < 0.5 ? smoothstep(0.0, 0.03, t) * (1.0 - t) * 0.50 : k < 1.5 ? smoothstep(0.0, 0.04, t) * pow(1.0 - t, 1.4) * 0.75 : k < 2.5 ? smoothstep(0.0, 0.08, t) * pow(1.0 - t, 0.8) * 0.62 : k < 3.5 ? smoothstep(1.0, 0.55, t) * (0.40 + 0.35 * abs(x) + 0.5 * smoothstep(0.12, 0.0, t)) : smoothstep(0.0, 0.03, t) * pow(1.0 - t, 1.6) * 0.70;
  a *= ends * smoothstep(1.0, 0.86, abs(x)); if (a < 0.006) discard; gl_FragColor = vec4(mix(vAirCol, vCol * (0.78 + 0.5 * m), vLeft), a);
}`;
// ---- birds: 0 swallows and doves over the pool, 1 gulls, 2 vultures that hang over the canyon, 3 a flock that stands at the salt's edge until something comes that makes the ground shake
const BIRDS_VERT = /* glsl */`
precision highp float;
attribute vec4 aAt, aHow; uniform float uFlee; varying vec3 vCol;      // aAt: the middle of the flock, what; aHow: how wide it goes round, its own throw, how wide the wings are (half), metres a second
${LIT}
void main() {
  float k = aAt.w, own = aHow.y, a = own * 47.0 + uTime * aHow.w / aHow.x * (fract(own * 13.0) < 0.75 ? 1.0 : 0.86), r = aHow.x * (0.55 + 0.75 * fract(own * 7.3)) * (1.0 + 0.22 * sin(uTime * 0.23 + own * 30.0)); vec2 out1 = vec2(cos(a), sin(a)), way = vec2(-out1.y, out1.x);
  vec3 p = aAt.xyz + vec3(out1.x * r, aHow.x * 0.22 * sin(own * 91.0 + uTime * 0.31), out1.y * r); float beat = k > 1.5 && k < 2.5 ? 0.32 + 0.05 * sin(uTime * 0.8 + own * 20.0) : sin(uTime * (k < 0.5 ? 17.0 : 8.5) * (0.85 + 0.3 * fract(own * 3.7)) + own * 60.0) * (sin(uTime * 0.6 + own * 40.0) > 0.3 ? 0.15 : 0.7), bank = 0.35;
  if (k > 2.5) { vec2 c = vec2(fract(own * 17.3), fract(own * 5.9)) - 0.5; float t = max(uFlee - 5.0 * fract(own * 3.1) - 2.0, 0.0), u = t / (1.0 + 2.0 / max(t, 0.01)); way = normalize(vec2(-0.86 + 0.5 * c.y, 0.50 + 0.9 * c.x)); p = aAt.xyz + vec3(c.x * 2.0 * aHow.x, 0.9, c.y * aHow.x) + vec3(way.x, 0.0, way.y) * (u * 15.0) + vec3(0.0, min(u * 3.6, 130.0 + 60.0 * c.x), 0.0); beat = t > 0.0 ? 0.62 * sin(uTime * 8.0 + own * 60.0) : -1.15; bank = 0.0; }
  p.xz += floor((cameraPosition.xz - p.xz) / 65536.0 + 0.5) * 65536.0; vec3 from = p - cameraPosition; float dist = length(from); if (dist > 4200.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float s = aHow.z * max(1.0, dist / 1500.0), wing = position.x * s; vec3 f = vec3(way.x, 0.0, way.y), right = vec3(-way.y, 0.0, way.x), up = normalize(vec3(0.0, 1.0, 0.0) - right * bank); right = cross(f, up);
  from += right * wing * cos(beat) + up * (abs(wing) * sin(beat)) + f * (position.z * s);
  vec3 own1 = k < 0.5 ? vec3(0.20, 0.17, 0.14) : k < 1.5 ? vec3(0.78, 0.78, 0.76) : k < 2.5 ? vec3(0.035, 0.028, 0.024) : mix(vec3(0.80, 0.34, 0.30), vec3(0.10, 0.05, 0.05), step(0.7, abs(position.x))); vec3 col = own1 * lightOf(from, 0.22 + 0.10 * sin(beat));
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, p.y) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
export const HEARD = { sand: 0, flares: 0, dunes: 0 };      // how loud each of its three loops is, 0 to 1 (audio.js reads game.scenery.heard)

// `cars`: where the train's and the lorries' places are kept (desert-things.js, moving), `first`: the first lorry among them, `lorries`: how many; `fires`: the flares, `hearths`: roofs in Tamar with a fire under them
export function life(kit, { cars, first, lorries, fires, hearths, pool }) {
  const T = kit.THREE, h = kit.heightAt, U = kit.uniforms, L = kit.land.u ?? {}, at = [], how = [], put = (x, y, z, kind, long, a, b, own) => { at.push(kind === 4 ? x : kit.X(x), y, kind === 4 ? 0 : kit.Z(z), kind); how.push(long, a, b, own); };
  hearths.forEach(([x, z], i) => put(x, h(x, z) + 3.5, z, 0, 62 + 11 * (i % 4), 0.35, 4.6, i * 0.37 % 1)); for (const [x, z, y, l] of [[-2952, 12556, 28, 46], [-2944, 12556, 20, 34], [-2988, 12544, 6, 30], [-3060, 12470, 14, 24], [-13128, 13756, 11, 34]]) put(x, h(x, z) + y, z, 1, l, 0.6, 6.5, x * 0.013 % 1 + 1);
  fires.forEach((f, i) => put(f.x + f.high * 0.18, h(f.x, f.z) + f.high * 1.42, f.z + f.high * 0.07, 2, 620, 4, 64, 0.2 + 0.5 * i));
  [[-7600, 9300, 330, 9], [2600, 13800, 420, 12], [6200, -8600, 380, 10], [-14600, -6200, 300, 8], [8200, 10900, 460, 13], [15800, 1200, 400, 11], [-10500, 1500, 340, 9]].forEach(([x, z, l, w], i) => put(x, 0, z, 3, l, w * 0.55, w * 3.4, i * 0.171 % 1)); for (let i = 0; i < lorries; i++) put(first + i, 0, 0, 4, 190, 1.2, 9, i * 0.31 % 1);
  const pick = names => Object.fromEntries(names.map(k => [k, U[k] ?? L[k]]).filter(e => e[1])), light = ['uSkyLut', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uTime', 'uNoise'];
  { const g = new T.InstancedBufferGeometry(), N = 12, pos = [], idx = []; for (let j = 0; j <= N; j++) pos.push(-1, j / N, 0, 1, j / N, 0); for (let j = 0; j < N; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aHow', new T.InstancedBufferAttribute(new Float32Array(how), 4)); g.instanceCount = at.length / 4;
    const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'smoke and dust', transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: AIRS_VERT(cars.length), fragmentShader: AIRS_FRAG, uniforms: { ...pick([...light, 'uHeights', 'uFar', 'uGrid']), uTrain: { value: cars } }, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })));
    m.name = 'smoke and dust'; m.frustumCulled = false; m.renderOrder = 39; kit.add(m, { see: 20000, x: 0, z: 0, r: 20000 }); }
  const b1 = [], b2 = [], flock = (n, x, y, z, kind, wide, half, speed) => { for (let i = 0; i < n; i++) { b1.push(kit.X(x), y, kit.Z(z), kind); b2.push(wide, (i + 0.5) / n, half, speed); } }, J = JETTIES;
  flock(26, pool[0], h(pool[0], pool[1]) + 34, pool[1], 0, 62, 0.34, 13); flock(9, -11600, h(-11600, -9600) + 70, -9600, 0, 110, 0.45, 12); flock(20, J[0].to[0] + 30, 24, J[0].to[1], 1, 95, 0.72, 11); flock(16, J[1].to[0], 30, J[1].to[1] + 40, 1, 120, 0.72, 11); flock(8, -13500, h(-13500, 13900) + 30, 13900, 1, 140, 0.72, 10);
  flock(7, ARCH.x - 700, ARCH.floor + 330, ARCH.z + 620, 2, 170, 1.5, 11); flock(6, -5200, 340, 2300, 2, 210, 1.5, 11); flock(5, -2600, h(-2600, 11500) + 190, 11500, 2, 160, 1.4, 11);
  const S = [PATIENCE[0][0] + (PATIENCE[1][0] - PATIENCE[0][0]) * 0.55, PATIENCE[0][1] + (PATIENCE[1][1] - PATIENCE[0][1]) * 0.55]; flock(54, S[0], 40, S[1], 3, 46, 0.85, 1);
  const flee = { value: 0 };
  { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(0, 0, 0.42, 0, 0, -0.34, 1, 0, -0.16, 0, 0, 0.42, 0, 0, -0.34, -1, 0, -0.16, 0, -0.10, -0.62, 0, 0.10, 0.10, 0, -0.08, 0.60), 3)); g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(b1), 4)); g.setAttribute('aHow', new T.InstancedBufferAttribute(new Float32Array(b2), 4)); g.instanceCount = b1.length / 4;
    const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'birds', side: T.DoubleSide, vertexShader: BIRDS_VERT, fragmentShader: 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }', uniforms: { ...pick(light.slice(0, -1)), uFlee: flee }, blending: T.NoBlending }))); m.name = 'birds of the desert'; m.frustumCulled = false; kit.add(m, { see: 20000, x: 0, z: 0, r: 20000 }); }
  // (the flock on the salt goes up when the great ship is a mile off, or he comes over low; and is back when nobody has been there for a while) and what is heard where he is
  kit.each((camera, time, dt) => {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), G = kit.land.great; let near = Math.hypot(x - S[0], z - S[1], c.y - 40) < 420; if (G?.on && G.was && Math.hypot(G.was[0] - S[0], G.was[2] - S[1]) < 2300) near = true;
    if (near || flee.value > 0) flee.value += dt; if (flee.value > 150 && !near && Math.hypot(x - S[0], z - S[1]) > 5000) flee.value = 0;
    const low = Math.max(0, 1 - Math.max(0, c.y - h(x, z)) / 420), dx = (x - 13500) / 6200, dz = (z + 9500) / 6200; let f = 0; for (const q of fires) f = Math.max(f, 1 - Math.hypot(x - q.x, z - q.z, c.y - (q.y ?? 100)) / 1100);
    HEARD.flares = clamp01(f) ** 2; HEARD.dunes = clamp01((1.25 - Math.hypot(dx, dz)) * 3) * low; HEARD.sand = kit.scenery.dust?.inside ?? 0;
  }); kit.scenery.heard = HEARD; kit.later(() => { HEARD.sand = HEARD.flares = HEARD.dunes = 0; });
}
