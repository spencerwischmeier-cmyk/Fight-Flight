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
// ---- threads: 0 the smoke of a cooking fire, 1 steam, 2 the black that rolls off a flare, 3 a dust devil (it wanders, and stands on whatever ground it comes to), 4 what a lorry throws up behind it (x: which lorry), 5 the sand that the wind takes off a dune's crest: a veil that leaves it level and sinks over the lee side, in gusts
const AIRS_VERT = cars => /* glsl */`
precision highp float; precision highp int;
attribute vec4 aAt, aHow; uniform float uCalm; uniform vec4 uTrain[${cars}]; varying vec3 vCol, vAirCol, vLeft; varying vec4 vHow; varying vec2 vAt;      // aAt: where (the world's metres), what; aHow: how long, how wide at the foot and at the end, its own throw
${LIT}${HEIGHTS_GLSL}
vec3 on(float t) {      // the line it goes along, from the eye
  float own = aHow.w * 6.2832, k = aAt.w; vec3 p;
  if (k > 4.5) p = aAt.xyz + ${WIND} * (aHow.x * t) + vec3(-0.375, 0.0, 0.927) * (9.0 * t * sin(uTime * 0.8 + own + 3.0 * t)) + vec3(0.0, 0.8 + aHow.x * t * (0.10 - 0.16 * t), 0.0);
  else if (k > 3.5) { vec4 c = uTrain[int(aAt.x + 0.5)]; vec2 way = vec2(cos(c.w), sin(c.w)); p = vec3(c.x, c.y + 0.6 + 6.0 * t, c.z) - vec3(way.x, 0.0, way.y) * (3.0 + t * aHow.x) + ${WIND} * (26.0 * t * t); }
  else if (k > 2.5) { vec2 c = aAt.xz + 620.0 * vec2(sin(uTime * 0.021 + own), cos(uTime * 0.016 + own * 3.0)); p = vec3(c.x, max(landAt(c - ${MID}.0), 0.0) - 2.0 + aHow.x * t, c.y); p.xz += (0.3 + t) * aHow.y * 1.7 * vec2(sin(t * 5.0 - uTime * 0.9 + own), cos(t * 4.0 - uTime * 0.7)) + vec2(0.927, 0.375) * (t * t * aHow.x * 0.35); }
  else { p = aAt.xyz + ${WIND} * (aHow.x * t * t * (0.9 + 0.12 * sin(uTime * 0.31 + own))) + vec3(0.0, aHow.x * t * (0.62 - 0.12 * t), 0.0); p.xz += t * aHow.z * 0.5 * vec2(sin(t * 6.0 - uTime * 0.5 + own), cos(t * 5.0 - uTime * 0.4)); }
  p.xz = nearest(p.xz); return p - cameraPosition;
}
void main() {
  float t = position.y, k = aAt.w; vec3 a = on(t), b = on(t + 0.03); float dist = length(a); if (dist > (k > 1.5 && k < 3.5 ? 26000.0 : 9000.0) || (k > 2.5 && k < 3.5 && uCalm < 0.5)) {      // (no dust devils round a storm)
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float wide = mix(aHow.y, aHow.z, pow(t, k > 2.5 && k < 3.5 ? 1.4 : 0.7)); vec3 side = cross(normalize(b - a), a / dist); side /= max(length(side), 0.15); vec3 p = a + side * position.x * wide; if (k > 2.5 && k < 3.5) p += side * position.x * aHow.y * 2.2 * smoothstep(0.10, 0.0, t);
  vec3 own = k < 0.5 ? vec3(0.42, 0.42, 0.44) : k < 1.5 ? vec3(0.80, 0.80, 0.80) : k < 2.5 ? vec3(0.036, 0.030, 0.027) : k < 3.5 ? vec3(0.40, 0.300, 0.215) : vec3(0.56, 0.355, 0.205);
  vCol = own * lightOf(a, 0.20); vAirCol = airColor(skyLow(a.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, max(p.y + cameraPosition.y, 0.0)) * dist, dist);
  vAt = vec2(position.x, t); vHow = vec4(t * aHow.x, wide, k, aHow.w); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
const AIRS_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec3 vCol, vAirCol, vLeft; varying vec4 vHow; varying vec2 vAt;
void main() {
  float k = vHow.z, t = vAt.y, x = vAt.x, size = max(vHow.y * 2.6, 5.0), up = k < 0.5 ? 2.2 : k < 1.5 ? 5.0 : k < 2.5 ? 7.0 : k < 3.5 ? 9.0 : k < 4.5 ? -1.0 : 15.0; vec2 q = vec2(x * vHow.y, vHow.x - uTime * up); if (k > 2.5 && k < 3.5) q = vec2(asin(clamp(x, -1.0, 1.0)) * vHow.y * 0.8 + uTime * 7.0 + vHow.x * 0.7, vHow.x - uTime * up);
  float n = textureLod(uNoise, q / (size * 3.1) + vHow.w * 7.0, 1.5).r, m = textureLod(uNoise, q / (size * 1.1) + vHow.w * 3.0, 1.5).g, e = abs(x) + 1.05 * (n - 0.5) + 0.5 * (m - 0.5), a = smoothstep(0.92, 0.18, e);
  float rest = max(1.0 - t, 0.0);      // (a hair under nought at its very end, and the power of that is no number: a black square on the picture)
  float ends = k < 0.5 ? smoothstep(0.0, 0.03, t) * rest * 0.50 : k < 1.5 ? smoothstep(0.0, 0.04, t) * pow(rest, 1.4) * 0.75 : k < 2.5 ? smoothstep(0.0, 0.08, t) * pow(rest, 0.8) * 0.62 : k < 3.5 ? smoothstep(1.0, 0.30, t) * (0.20 + 0.22 * abs(x) + 0.42 * smoothstep(0.14, 0.0, t)) : k < 4.5 ? smoothstep(0.0, 0.03, t) * pow(rest, 1.6) * 0.70 : smoothstep(0.0, 0.34, t) * pow(rest, 1.2) * 0.46 * smoothstep(-0.5, 0.7, sin(uTime * 0.31 + vHow.w * 40.0) + 0.6 * sin(uTime * 0.83 + vHow.w * 97.0));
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
  p.xz += floor((cameraPosition.xz - p.xz) / 65536.0 + 0.5) * 65536.0; vec3 from = p - cameraPosition; float dist = length(from); if (dist > 3000.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float s = aHow.z * max(1.0, dist / 230.0), wing = position.x * s; vec3 f = vec3(way.x, 0.0, way.y), right = vec3(-way.y, 0.0, way.x), up = normalize(vec3(0.0, 1.0, 0.0) - right * bank); right = cross(f, up);
  from += right * wing * cos(beat) + up * (abs(wing) * sin(beat)) + f * (position.z * s);
  vec3 own1 = k < 0.5 ? vec3(0.20, 0.17, 0.14) : k < 1.5 ? vec3(0.78, 0.78, 0.76) : k < 2.5 ? vec3(0.035, 0.028, 0.024) : mix(vec3(0.80, 0.34, 0.30), vec3(0.10, 0.05, 0.05), step(0.7, abs(position.x))); vec3 col = own1 * lightOf(from, 0.22 + 0.10 * sin(beat));
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, p.y) * dist, dist); vCol = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const BIRDS_FRAG = 'precision highp float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }';
const PALM_VERT = /* glsl */`
precision highp float;
attribute vec4 aPalm; attribute float aFoot; uniform sampler2D uShade; uniform float uHalf; uniform vec4 uDayK; varying vec2 vUv; varying vec3 vSun, vLitUp, vAmb, vAir1, vLeft; varying float vPic, vTone;
${LIT}
void main() {
  vec2 c = nearest(aPalm.xy + ${MID}.0); vec3 foot = vec3(c.x, aFoot, c.y) - cameraPosition, in1 = normalize(foot), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.55 * smoothstep(0.15, 0.85, -in1.y))); float high = aPalm.z * 1.12;
  vec3 from = foot + right * position.x * high * 0.36 + up * position.y * high; float dist = length(from), shade = clamp((textureLod(uShade, aPalm.xy / (2.0 * uHalf) + 0.5, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0); vUv = vec2(position.x, max(position.y, 0.0)); vPic = floor(aPalm.w * 3.999); vTone = 0.72 + 0.56 * fract(aPalm.w * 17.0);
  vSun = vec3(dot(uSunDir, right), uSunDir.y, -dot(uSunDir.xz, normalize(in1.xz + 1e-5))); vec3 sunE = uSunLow * uSunK; sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * uDayK.w); vLitUp = sunE * (shade * 0.3183); vAmb = uAmbSky * uAmbK * (1.7 + 1.6 * uDayK.w) + vec3(0.42, 0.22, 0.11) * sunE * (max(uSunDir.y, 0.0) * shade * 0.20);
  vAir1 = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); vLeft = airLeft(uHazeB * airShare(cameraPosition.y, aFoot) * dist, dist); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`, PALM_FRAG = /* glsl */`
precision highp float; uniform sampler2D uPics; varying vec2 vUv; varying vec3 vSun, vLitUp, vAmb, vAir1, vLeft; varying float vPic, vTone;
void main() {
  vec4 t = texture2D(uPics, vec2((vPic + 0.5 + vUv.x * 0.485) / 4.0, vUv.y * 0.985 + 0.004)); if (t.a < 0.30) discard; vec3 c = t.rgb * t.rgb * 10.0; float bright = dot(c, vec3(0.2126, 0.7152, 0.0722)), l = min(0.12 + 0.30 * bright, 0.95); c = mix(vec3(bright), c, 0.45);
  vec3 n = normalize(vec3(vUv.x * 0.62 + (l - 0.4) * 0.9, 0.30 + 0.9 * l, 0.75)); float stem = smoothstep(0.62, 0.50, vUv.y) * step(abs(vUv.x), 0.42), sun = max(dot(n, vSun), 0.0) * (0.34 + 1.20 * l); vec3 col = mix(vec3(0.060, 0.082, 0.026), vec3(0.100, 0.072, 0.045), stem) * vTone * c * 2.17 * (vLitUp * sun * 0.70 + vAmb * (0.40 + 0.90 * l) * mix(0.75, 1.0, vUv.y));
  gl_FragColor = vec4(mix(vAir1, col, vLeft), 1.0);
}`;
// Four date palms, drawn here once: a thin stem in rings, forty fronds that spring from one point, the young ones up, the old ones hanging, each a rib with its leaflets and air between them. Above clear; row 0 the foot;
// the root of a colour whose mean is 0.10, as the islands' sheet of trees has it
function* datePalms(T) {
  const W = 256, H = 384, n = 4, c = document.createElement('canvas'); c.width = W * n; c.height = H; const g = c.getContext?.('2d'); if (!g?.getImageData) return null; let seed = 29; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, tone = (l, warm = 0) => `rgb(${Math.min(255, l * (1.0 + 0.5 * warm)) | 0},${Math.min(255, l) | 0},${Math.min(255, l * 0.66) | 0})`; g.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const x0 = W * (k + 0.5), lean = (dice() - 0.5) * 60, cx = x0 + lean, cy = 118 + 16 * dice(), at = t => [x0 + lean * t * t, H - 2 + (cy + 6 - H) * t]; for (let t = 0; t < 1; t += 0.005) { const [x, y] = at(t), w = 4.6 - 1.2 * t + 4 * Math.max(0, 0.05 - t) * 16 + 2.2 * Math.max(0, t - 0.86) * 7; for (let q = -1; q < 1; q += 0.25) { g.fillStyle = tone((64 + 40 * (q + 1) * 0.5) * (0.8 + 0.4 * dice()) * (Math.floor(t * 60) & 1 ? 0.82 : 1), 0.8); g.fillRect(x + q * w, y - 1.6, w * 0.27 + 0.6, 2.8); } }
    const list = Array.from({ length: 44 }, (_, i) => { const z = dice(), old = i / 44; return { a: dice() * 6.2832, e: 1.25 - 2.05 * old + 0.3 * (dice() - 0.5), l: 88 + 26 * dice() - 16 * old, z, old }; }).sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
    let nth = 0; yield; for (const f of list) { if (nth++ % 8 === 7) yield;      // (each springs up at its own angle to the sky, turned about the stem, and bows: older ones hang)
      const side = Math.cos(f.a) * Math.cos(f.e), front = Math.sin(f.a), rib = t => [cx + side * f.l * t * (1 - 0.10 * t), cy - Math.sin(f.e) * f.l * t + (0.42 + 0.35 * f.old) * f.l * t * t], light = (58 + 58 * (1 - f.old) + 22 * front) * (0.85 + 0.3 * dice());
      for (let t = 0.10; t < 1; t += 0.030) { const [x, y] = rib(t), [u, v] = rib(Math.min(1, t + 0.02)), q = Math.hypot(u - x, v - y) || 1, ex = (u - x) / q, ey = (v - y) / q, long = 21 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) + 3; for (const s of [-1, 1]) { const px = x + (ex * 0.80 - ey * s * 0.52) * long, py = y + (ey * 0.80 + ex * s * 0.52) * long + long * 0.20; g.strokeStyle = tone(light * (0.66 + 0.5 * dice()) * (s * ex > 0 ? 0.80 : 1.15), 0.2 * f.old); g.lineWidth = 1.7 - 0.7 * t; g.beginPath(); g.moveTo(x, y); g.lineTo(px, py); g.stroke(); } }
      g.strokeStyle = tone(light * 1.2, 0.5); g.lineWidth = 1.4; g.beginPath(); for (let t = 0; t <= 1.001; t += 0.1) { const [x, y] = rib(t); if (t) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    }
  }
  yield; const im = g.getImageData(0, 0, W * n, H).data; yield; const out = new Uint8Array(im.length); let sum = 0, many = 0; for (let o = 0; o < im.length; o += 4) { if (o % 262144 === 0) yield; if (im[o + 3] > 128) { sum += (im[o + 1] / 255) ** 2; many++; } } const k = Math.sqrt(0.10 / (sum / Math.max(1, many)));
  for (let y = 0; y < H; y++) { if (y % 40 === 39) yield; for (let x = 0; x < W * n; x++) { const a = ((H - 1 - y) * W * n + x) * 4, o = (y * W * n + x) * 4, clear = im[a + 3] < 20; for (let q = 0; q < 3; q++) out[o + q] = clear ? 70 : Math.min(255, im[a + q] * k); out[o + 3] = Math.min(255, im[a + 3] * 1.25); } }
  c.width = c.height = 1; const t = new T.DataTexture(out, W * n, H, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const HEARD = { sand: 0, flares: 0, dunes: 0 };      // how loud each of its three loops is, 0 to 1 (audio.js reads game.scenery.heard)

// `cars`: where the train's and the lorries' places are kept (desert-things.js, moving), `first`: the first lorry among them, `lorries`: how many; `fires`: the flares, `hearths`: roofs in Tamar with a fire under them
export function* life(kit, { cars, first, lorries, fires, hearths, pool, palms }) {
  const T = kit.THREE, h = kit.heightAt, U = kit.uniforms, L = kit.land.u ?? {}, at = [], how = [], put = (x, y, z, kind, long, a, b, own) => { at.push(kind === 4 ? x : kit.X(x), y, kind === 4 ? 0 : kit.Z(z), kind); how.push(long, a, b, own); };
  hearths.forEach(([x, z], i) => put(x, h(x, z) + 3.5, z, 0, 62 + 11 * (i % 4), 0.35, 4.6, i * 0.37 % 1)); for (const [x, z, y, l] of [[-2952, 12556, 28, 46], [-2944, 12556, 20, 34], [-2988, 12544, 6, 30], [-3060, 12470, 14, 24], [-13128, 13756, 11, 34]]) put(x, h(x, z) + y, z, 1, l, 0.6, 6.5, x * 0.013 % 1 + 1);
  fires.forEach((f, i) => put(f.x + f.high * 0.18, h(f.x, f.z) + f.high * 1.42, f.z + f.high * 0.07, 2, 620, 4, 64, 0.2 + 0.5 * i));
  [[-7600, 9300, 330, 9], [2600, 13800, 420, 12], [6200, -8600, 380, 10], [-14600, -6200, 300, 8], [8200, 10900, 460, 13], [15800, 1200, 400, 11], [-10500, 1500, 340, 9]].forEach(([x, z, l, w], i) => put(x, 0, z, 3, l * 0.8, w * 1.1, w * 6.5, i * 0.171 % 1)); for (let i = 0; i < lorries; i++) put(first + i, 0, 0, 4, 190, 1.2, 9, i * 0.31 % 1);
  const airs = at.length / 4; let veils = null;
  // (the crests are looked for along the wind: the highest point of a back behind which the ground falls away; not two within five hundred metres. Last in the list: they are drawn only for whoever is near the dunes)
  { const crests = []; for (let j = -19; j <= 19; j++) { yield; let was = -1e9; for (let i = -130; i <= 130; i++) { const a = i * 40, b = j * 270 + 90 * Math.sin(i * 0.7 + j), x = 13500 + a * 0.927 - b * 0.375, z = -9500 + a * 0.375 + b * 0.927, y = h(x, z); if (y > was && y > h(x + 37, z + 15) && y - h(x + 83, z + 34) > 17 && crests.every(q => Math.hypot(q[0] - x, q[1] - z) > 520)) crests.push([x, z, y]); was = y; } }
    crests.forEach(([x, z, y], i) => put(x, y, z, 5, 120 + 16 * (i % 5), 6, 50, i * 0.618 % 1)); }
  const calm = { value: 1 }, pick = names => Object.fromEntries(names.map(k => [k, U[k] ?? L[k]]).filter(e => e[1])), light = ['uSkyLut', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uTime', 'uNoise'];
  { const g = new T.InstancedBufferGeometry(), N = 12, pos = [], idx = []; for (let j = 0; j <= N; j++) pos.push(-1, j / N, 0, 1, j / N, 0); for (let j = 0; j < N; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 2, j * 2 + 1, j * 2 + 3); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aHow', new T.InstancedBufferAttribute(new Float32Array(how), 4)); g.instanceCount = airs; veils = g;
    const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'smoke and dust', transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: AIRS_VERT(cars.length), fragmentShader: AIRS_FRAG, uniforms: { ...pick([...light, 'uHeights', 'uFar', 'uGrid']), uTrain: { value: cars }, uCalm: calm }, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })));
    m.name = 'smoke and dust'; m.frustumCulled = false; m.renderOrder = 39; kit.add(m, { see: 20000, x: 0, z: 0, r: 20000 }); }
  const b1 = [], b2 = [], flock = (n, x, y, z, kind, wide, half, speed) => { for (let i = 0; i < n; i++) { b1.push(kit.X(x), y, kit.Z(z), kind); b2.push(wide, (i + 0.5) / n, half, speed); } }, J = JETTIES;
  flock(38, pool[0], h(pool[0], pool[1]) + 34, pool[1], 0, 62, 0.40, 13); flock(9, -11600, h(-11600, -9600) + 70, -9600, 0, 110, 0.45, 12); flock(20, J[0].to[0] + 30, 24, J[0].to[1], 1, 95, 0.72, 11); flock(16, J[1].to[0], 30, J[1].to[1] + 40, 1, 120, 0.72, 11); flock(8, -13500, h(-13500, 13900) + 30, 13900, 1, 140, 0.72, 10);
  flock(7, ARCH.x - 700, ARCH.floor + 330, ARCH.z + 620, 2, 170, 1.5, 11); flock(6, -5200, 340, 2300, 2, 210, 1.5, 11); flock(5, -2600, h(-2600, 11500) + 190, 11500, 2, 160, 1.4, 11);
  const S = [PATIENCE[0][0] + (PATIENCE[1][0] - PATIENCE[0][0]) * 0.55, PATIENCE[0][1] + (PATIENCE[1][1] - PATIENCE[0][1]) * 0.55]; flock(54, S[0], 40, S[1], 3, 46, 0.85, 1);
  const flee = { value: 0 };
  { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(0, 0, 0.42, 0, 0, -0.34, 1, 0, -0.16, 0, 0, 0.42, 0, 0, -0.34, -1, 0, -0.16, 0.10, 0, 0.12, -0.10, 0, 0.12, 0, 0, -0.62), 3)); g.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]); g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(b1), 4)); g.setAttribute('aHow', new T.InstancedBufferAttribute(new Float32Array(b2), 4)); g.instanceCount = b1.length / 4;
    const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'birds', side: T.DoubleSide, vertexShader: BIRDS_VERT, fragmentShader: BIRDS_FRAG, uniforms: { ...pick(light.slice(0, -1)), uFlee: flee }, blending: T.NoBlending }))); m.name = 'birds of the desert'; m.frustumCulled = false; kit.add(m, { see: 20000, x: 0, z: 0, r: 20000 }); }
  // the palms of Tamar: cards that face the eye, with LAND's own picture of palms (scatter.js); the dark under them is the ground's (desert.js)
  if (palms.length && typeof document !== 'undefined') { const list = new Float32Array(palms.length * 4), p1 = yield* datePalms(T); palms.forEach(([x, z, tall, own], i) => list.set([x, z, tall, own], i * 4)); kit.use(p1 ?? { dispose() {} }); const tops = new Float32Array(palms.map(([x, z]) => h(x, z)));
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -0.04, 0, 1, -0.04, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aPalm', new T.InstancedBufferAttribute(list, 4)); g.setAttribute('aFoot', new T.InstancedBufferAttribute(tops, 1)); g.instanceCount = palms.length;
    const m = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'palms', side: T.DoubleSide, vertexShader: PALM_VERT, fragmentShader: PALM_FRAG, uniforms: { ...pick([...light.slice(0, -1), 'uShade', 'uHalf', 'uDayK']), uPics: { value: p1 } }, blending: T.NoBlending }))); m.name = 'palms of Tamar'; m.frustumCulled = false; kit.add(m, { see: 4600, x: pool[0], z: pool[1], r: 1100 }); }
  // (the flock on the salt goes up when the great ship is a mile off, or he comes over low; and is back when nobody has been there for a while) and what is heard where he is
  kit.each((camera, time, dt) => {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), G = kit.land.great; let near = Math.hypot(x - S[0], z - S[1], c.y - 40) < 420; if (G?.on && G.was && Math.hypot(G.was[0] - S[0], G.was[2] - S[1]) < 1900 + kit.land.great.o.long) near = true;
    if (near || flee.value > 0) flee.value += dt; if (flee.value > 150 && !near && Math.hypot(x - S[0], z - S[1]) > 5000) flee.value = 0;
    const low = Math.max(0, 1 - Math.max(0, c.y - h(x, z)) / 420), dx = (x - 13500) / 6200, dz = (z + 9500) / 6200; let f = 0; for (const q of fires) f = Math.max(f, 1 - Math.hypot(x - q.x, z - q.z, c.y - (q.y ?? 100)) / 1100);
    veils.instanceCount = Math.hypot(dx, dz) < 2.1 ? veils.attributes.aAt.count : airs; HEARD.flares = clamp01(f) ** 2; HEARD.dunes = clamp01((1.25 - Math.hypot(dx, dz)) * 3) * low; HEARD.sand = kit.scenery.dust?.inside ?? 0; calm.value = kit.scenery.dust?.share > 0 ? 0 : 1;
  }); kit.scenery.heard = HEARD; kit.later(() => { HEARD.sand = HEARD.flares = HEARD.dunes = 0; });
}
export const SHADERS = [['smoke and dust', AIRS_VERT(22), AIRS_FRAG], ['birds', BIRDS_VERT, BIRDS_FRAG], ['palms of Tamar', PALM_VERT, PALM_FRAG]];      // (for tools/desertglsl.node.mjs)
