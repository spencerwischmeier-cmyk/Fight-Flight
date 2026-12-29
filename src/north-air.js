// What the wind does over Hoarfell where it can be seen: snow torn off the ridges in long banners, and the smoke of the stoves of Candle Bay and Thole (NORTH, round 37). One draw of some forty cards, laid by the chip; nothing is written or sent
// from frame to frame. The kin of the plumes of act 5 (areas/peaks-air.js), which has its heights on the chip; here the crests are looked for once, in the grid of heights.
import { AIR_GLSL } from './air.js';
import { TOWN, THOLE } from './north.js';
import { BAY_HOUSES } from './north-built.js';

const WIND = [0.80, 0.60];      // (the way it blows: the ridges in the snow lie along it, north-ground.js)
// How much snow flies and how many stoves are seen to smoke under each sky (by a grey sky and in a storm nothing of it could be seen against the falling snow; and in "White Silence" smoke means a listening post)
const BANNERS = { noon: 0.8, dawn: 0.75, dusk: 1, night: 0.6, moonless: 0.4 }, STOVES = { noon: 0.8, dawn: 1, dusk: 1, night: 0.55, moonless: 0.5 };
const NONE = [0, 0], EACH = Object.fromEntries(Object.keys(BANNERS).map(n => [n, [BANNERS[n], STOVES[n] ?? 0]]));
export const airOf = sky => EACH[sky] ?? NONE;          // (nothing new is made from frame to frame)

// The sharpest crests across the wind, high up, none within 420 m of another. [x, height, z, how long, how high, seed, 0]; then the stoves, whose last number is 1
export function placesOf(isl, most = 30) {
  const { n, cell, h, radius } = isl, n1 = n + 1, found = [], di = Math.round(WIND[0] * 3), dj = Math.round(WIND[1] * 3);
  for (let j = 4; j < n - 3; j += 2) for (let i = 4; i < n - 3; i += 2) {
    const y = h[j * n1 + i]; if (y < 420) continue;
    const a = h[(j - dj) * n1 + i - di], b = h[(j + dj) * n1 + i + di], sharp = y - Math.max(a, b); if (sharp > 26 && y >= h[(j - 1) * n1 + i] - 12 && y >= h[(j + 1) * n1 + i] - 12) found.push([i * cell - radius, y, j * cell - radius, sharp * (0.4 + y / 1000)]);
  }
  found.sort((a, b) => b[3] - a[3]); const out = [];
  for (const q of found) { if (out.length >= most) break; if (out.some(p => Math.hypot(p[0] - q[0], p[2] - q[2]) < 420)) continue; const k = (q[0] * 0.0137 + q[2] * 0.0291 + 299) % 1, s = Math.min(1, q[3] / 420) * (0.5 + 0.5 * k); out.push([q[0], q[1], q[2], 260 + 520 * s, 52 + 96 * s, (k * 7.7) % 1, 0]); }
  const at = (t, u, v, y) => { const c = Math.cos(t.inland), s = Math.sin(t.inland), x = t.x + s * u + c * v, z = t.z - c * u + s * v; out.push([x, y ?? Math.max(4, isl.h[Math.round((z + radius) / cell) * n1 + Math.round((x + radius) / cell)] + 8), z, 60 + 34 * ((u * 0.37 + 90) % 1), 7, (u * 0.173 + 90) % 1, 1]); };
  for (let k = 2, m = 0; m < 9; k += 5, m++) { const h = BAY_HOUSES[k % BAY_HOUSES.length]; at(TOWN, h.u, h.v, TOWN.height + h.eaves + 4 + (h.v > 180 ? 6 : 0)); }
  for (const [u, v] of [[-58, -98], [4, -92], [66, -90], [98, -62]]) at(THOLE, u, v);
  return out;
}
export const BANNER_VERT = /* glsl */`
attribute vec4 aAt, aHow;           // (where it begins, metres of the island, and how long it is; how high, a number of its own, 1 for smoke)
uniform float uTime, uHazeB, uSunK, uAmbK, uFade; uniform vec2 uMany; uniform sampler2D uSkyLut; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform vec2 uSunAz;
${AIR_GLSL}
varying vec2 vUv; varying vec4 vCol, vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); float smoke = aHow.z, own = aHow.y, here = mix(uMany.x, step(own, uMany.y) * uMany.y, smoke); if (here < 0.01) return;
  vec3 base = (modelMatrix * vec4(aAt.xyz - (1.0 - smoke) * vec3(34.0 * ${WIND[0]}, 16.0, 34.0 * ${WIND[1]}), 1.0)).xyz, from = base - cameraPosition, way = smoke > 0.5 ? normalize(vec3(0.62 * ${WIND[0]}, 0.78, 0.62 * ${WIND[1]})) : normalize(vec3(${WIND[0]}, 0.05, ${WIND[1]})); float long1 = aAt.w, high = aHow.x;
  if (smoke < 0.5) here *= 0.45 + 0.55 * sin(uTime * (0.30 + 0.30 * own) + own * 40.0);      // (the wind comes in gusts)
  vec3 mid1 = from + way * long1 * 0.35; float dist = length(mid1), reach = mix(14000.0, 5200.0, smoke); if (dist > reach || here < 0.01) return;
  // (a card along the wind, turned about it toward the eye; it spreads as it goes, rises over the ridge and sinks behind it)
  float u = position.x * 0.5 + 0.5; vec3 side = cross(normalize(mid1), way); float broad = length(side); vec3 up = side / max(broad, 1e-3); if (up.y < 0.0) up = -up; if (smoke < 0.5) up = normalize(up + vec3(0.0, 0.35, 0.0));
  vec3 p = from + way * long1 * u + up * position.y * high * mix(0.34 + 0.80 * u, 0.28 + 2.10 * u, smoke) + (smoke < 0.5 ? vec3(0.0, high * (0.16 + 0.42 * u - 0.80 * u * u) - 7.0, 0.0) : vec3(${WIND[0]}, -0.35, ${WIND[1]}) * long1 * 0.45 * u * u);
  vUv = vec2(u, position.y); vHow = vec4(own, fract(own * 7.31), smoke, long1 / 420.0); float y0 = base.y;
  vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, y0), thinAir(dist, cameraPosition.y));
  float toSun = max(dot(normalize(mid1), uSunDir), 0.0); vec3 sunW = mix(uSunLow, uSunHigh, clamp(y0 / 1400.0, 0.0, 1.0)) * uSunK; sunW = mix(sunW, vec3(dot(sunW, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.90), mix(0.35, 0.98, smoke));
  vec3 lit = sunW * (0.085 + 0.20 * toSun * toSun * toSun) * mix(1.0, 0.95, smoke) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * min(uAmbK, 2.4) * 1.45; lit *= mix(vec3(1.12, 1.15, 1.20), vec3(0.84, 0.87, 0.93), smoke);
  vCol = vec4(mix(air, lit, left), here * uFade * smoothstep(0.12, 0.45, broad) * smoothstep(mix(60.0, 25.0, smoke), mix(300.0, 120.0, smoke), dist) * smoothstep(reach, reach * 0.7, dist));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
export const BANNER_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  // (smoke: puffs that leave the chimney one after another, swell, sway and drift off, some five metres a second. With the banners' numbers its noise was as good as one grey the length of it: a ruled dark line over every house, round 38)
  if (vHow.z > 0.5) {
    float q = vUv.x, s = q - 0.075 * uTime + 9.0 * vHow.x, w1 = textureLod(uNoise, vec2(s * 0.19, 0.31 + vHow.x), 5.0).r - 0.5, w2 = textureLod(uNoise, vec2(s * 0.62, 0.77 + vHow.y), 4.0).g - 0.5, y = (vUv.y - 0.40 * sin(3.1416 * pow(q, 0.7)) + (1.5 * w1 + 0.7 * w2) * smoothstep(0.02, 0.55, q)) * 1.9;      // (it goes up from the chimney and then lies down along the wind: the card is one flat piece, so the bend is drawn in it)
   
    float n1 = texture2D(uNoise, vec2(s * 0.34, y * 0.085 + vHow.y)).r, n2 = texture2D(uNoise, vec2(s * 1.10, y * 0.26 + vHow.x)).g, body = smoothstep(1.0, 0.10, abs(y)) * smoothstep(1.0, 0.70, abs(vUv.y)) * mix(0.45, 1.0, smoothstep(0.0, 0.16, q)) * smoothstep(0.0, 0.02, q) * (1.0 - smoothstep(0.22, 0.98, q));
    float b = body * smoothstep(0.34, 0.66, 0.56 * n1 + 0.44 * n2 + 0.24 * (1.0 - q) - 0.04) * vCol.a; if (b < 0.004) discard; gl_FragColor = vec4(vCol.rgb * (0.90 + 0.35 * (n2 - 0.5)), min(0.62 * b, 0.42)); return;
  }
  float u = vUv.x, t = uTime * mix(0.16, 0.30, vHow.z) / vHow.w, l = u * vHow.w;
  // (it wavers, billows and tears, more the farther it has come)
  float w = textureLod(uNoise, vec2(l * 0.13 - t * 0.6, 0.31 + vHow.x), 5.0).r - 0.5, v = vUv.y + mix(2.2, 1.7, vHow.z) * w * smoothstep(0.02, 0.50, u), a = smoothstep(1.0, 0.12, abs(v)) * smoothstep(1.0, 0.55, abs(vUv.y)) * smoothstep(0.0, mix(0.16, 0.05, vHow.z), u) * (1.0 - smoothstep(0.24, 0.96, u));
  if (a < 0.01) discard; float k = mix(1.0, 3.4, vHow.z);
  float n = texture2D(uNoise, vec2(l * 0.055 * k - 0.30 * t, v * 0.17 + u * 0.05) + vHow.xy * vec2(5.1, 3.3)).r, f = texture2D(uNoise, vec2(l * 0.21 * k - t, v * 0.80) + vHow.xy * 2.3).g;      // (threads along the wind)
  a *= smoothstep(0.34, 0.72, 0.58 * n + 0.42 * f + 0.20 * (1.0 - u) - 0.05) * vCol.a; if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb, min(a * mix(0.85, 0.75, vHow.z), mix(0.50, 0.42, vHow.z)));
}`;
// Its mesh, once the heights are there (scenery.js: `extras` of the north)
export function banners(THREE, isl) {
  const at = placesOf(isl), g = new THREE.InstancedBufferGeometry(); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.instanceCount = at.length;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap(q => [q[0], q[1], q[2], q[3]])), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap(q => [q[4], q[5], q[6], 0])), 4));
  return g;
}
export const bannerLook = (THREE, uniforms) => new THREE.ShaderMaterial({ name: 'snow off the ridges, stoves', uniforms: { ...uniforms, uMany: { value: new THREE.Vector2(0, 0) } }, vertexShader: BANNER_VERT, fragmentShader: BANNER_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
