// What moves in the air of the Highstair (SKY, round 36), and the air itself. Three things to see, two draws, laid by the chip as delta-air.js lays its steam: nothing is written and nothing sent but how much of each there is under this sky.
//   strips    mist that lies level in the cold along woods and water, the breath of cloud that comes over the pass at High Halt, and the smoke of the villages, which rises as high as their roofs, finds no way on, and lies flat
//   plumes    snow blown off the ridges, down the wind: they show him which way it blows, and so on which side of a ridge it will lift him; and a banner of cloud a mile long from each of the two great summits
//   the wind  `game.scenery.air` (src/high-air.js): lift, sink, thin air. How hard it blows under each sky: BLOWS
import { AIR_GLSL } from '../air.js';
import { HEIGHTS_GLSL, MID } from './heights.js';
import { HighAir, WAY } from '../high-air.js';
import { game, on } from '../game.js';

// (how thick it stands on the lakes)
const ON_LAKES = { firstlight: 0.7, clear: 0, thin: 0, sleet: 0.35, lakemist: 1.8, cloudburst: 0, lantern: 0.6, haze: 0, blizzard: 0, greymorning: 0.6, redsnow: 0.5 };
export const BLOWS = { firstlight: 0.7, clear: 0.9, thin: 1, sleet: 0.5, lakemist: 0.25, cloudburst: 0.8, lantern: 0.3, haze: 0.6, blizzard: 1, greymorning: 0.9, redsnow: 0.8 };
// (how many of the strips there are, and how white the plumes stand)
const STRIPS = { firstlight: 0.7, clear: 0.08, thin: 0, sleet: 0.85, lakemist: 1, cloudburst: 0.8, lantern: 0.45, haze: 0.12, blizzard: 0.35, greymorning: 0.7, redsnow: 0.35 };
const PLUMES = { firstlight: 0.55, clear: 0.65, thin: 1, sleet: 0, lakemist: 0.15, cloudburst: 0, lantern: 0.4, haze: 0, blizzard: 1, greymorning: 0.9, redsnow: 1 };
// Strips that always lie in the same place: x, z, metres over the ground there, how long. First the smoke of the villages (Stairfoot, Underledge, Overwater, Ironside, High Halt), then the breath of the pass
const SMOKE = [[-2300, 15300, 75, 1500], [-1700, 15900, 60, 1100], [-2250, 780, 60, 620], [8900, -200, 45, 520], [-10700, 3300, 85, 1000], [3050, -12250, 40, 420]], BREATH = [[3500, -12900, 30, 1500], [2300, -12300, 60, 1300], [4100, -13500, 10, 1700], [3100, -11600, 20, 1200]];
// ...and last what stands on the three lakes of a cold morning: x, z, metres over the SEA (their levels, peaks-dams-plan.js, and a man's height over that), how long
const LAKES = [[9250, -2300, 1520, 900], [9450, -3000, 1520, 1100], [9700, -3900, 1520, 1000], [9850, -4900, 1520, 900], [9650, 4000, 1240, 800], [9600, 3300, 1240, 1000], [9300, 2400, 1240, 950], [9050, 1600, 1240, 800], [8600, 9500, 1030, 850], [8950, 8700, 1030, 1000], [9350, 7800, 1030, 1000], [9700, 6800, 1030, 850]].flatMap(([x, z, y, l]) => [[x, z, y + 13, l], [x + 130, z + 260, y + 34, l * 0.7]]), LAID = [...SMOKE, ...BREATH, ...LAKES];
const SUMMITS = [[-1500, -13500, 3850, 2300], [6800, -11500, 3600, 1900]];      // x, z, about how high, how long its banner is
const CELL = 900, SIDE = 13, PC = 1000, PS = 11, f1 = v => v.toFixed(1), wind = `vec2(${WAY[0].toFixed(3)}, ${WAY[1].toFixed(3)})`;

const HEAD = /* glsl */`
precision highp float; precision highp int;
uniform vec3 uEye; uniform float uTime, uHazeB, uSunK, uAmbK, uMany, uBlow; uniform sampler2D uSkyLut, uOpen, uShade, uWeather; uniform vec3 uDrift; uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky; uniform vec2 uSunAz; uniform float uHalf; uniform vec4 uCloudSea;
${HEIGHTS_GLSL}${AIR_GLSL}
varying vec2 vUv; varying vec4 vCol; varying vec4 vHow;
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rolled(ivec2 c, uint k) { return vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), k)) & 65535u) / 65535.0; }
// the light on something white and thin at a height, sun and sky, as the land there has them
vec3 lightAt(vec3 from, float y, float sunny, vec2 at) {
  float toSun = max(dot(normalize(from), uSunDir), 0.0), lit1 = clamp((textureLod(uShade, at / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0) * sunny;
  vec3 sunW = mix(uSunLow, uSunHigh, clamp(y / 1400.0, 0.0, 1.0)) * uSunK; sunW = mix(sunW, vec3(dot(sunW, vec3(0.30, 0.60, 0.10))) * vec3(1.08, 1.0, 0.90), 0.35);
  return sunW * lit1 * (0.075 + 0.20 * toSun * toSun * toSun) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.4) * min(uAmbK, 2.4) * 1.45;
}
`;
export const STRIP_VERT = HEAD + /* glsl */`
uniform vec4 uLaid[${LAID.length}]; uniform float uLakes;
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${SIDE}, fixed1 = ${LAID.length}; vec2 at; vec3 a, b; float here, wide, high, over, brown = 0.0, reach = ${f1(CELL * (SIDE / 2 - 0.6))}, k = 0.5;
  if (gl_InstanceID < fixed1) {      // (one that always lies there)
    vec4 L = uLaid[gl_InstanceID]; a = rolled(ivec2(gl_InstanceID, 7), 5u); b = rolled(ivec2(gl_InstanceID, 9), 6u); at = L.xy; over = L.z; wide = L.w; brown = gl_InstanceID < ${SMOKE.length} ? 1.0 : 0.0; high = brown > 0.5 ? 46.0 : 170.0; here = brown > 0.5 ? 0.8 : min(uMany * 1.3, 1.0); reach = 11000.0;
    bool lake = gl_InstanceID >= ${SMOKE.length + BREATH.length}; if (lake) { k = 0.5 + 0.5 * sin(uTime * 0.021 + a.x * 40.0); at += ${wind} * 60.0 * sin(uTime * 0.013 + a.y * 30.0); over = L.z - landAt(at); high = 34.0 + 26.0 * b.x; wide = L.w * 1.4; here = uLakes * (0.65 + 0.35 * k); }
    else if (brown < 0.5) { k = fract(uTime / 90.0 + a.x); at += ${wind} * (k - 0.5) * 1500.0; here *= smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.7, k); } else at += ${wind} * 0.36 * wide;
  } else {
    int i = gl_InstanceID - fixed1; ivec2 c = ivec2(floor(uEye.xz / ${CELL}.0)) + ivec2(i % n, i / n) - n / 2; a = rolled(c, 71u); b = rolled(c, 72u);
    float life = 100.0 + 80.0 * b.x, t = uTime / life + b.y; k = fract(t); here = step(fract(a.z + floor(t) * 0.618), uMany) * smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k); if (here <= 0.002) return;
    // (of four places in its cell the one that lies lowest and has the most mist: the valleys' floors, the water, the foot of the woods)
    vec2 pick = a.xy; float best = -1e9; for (int j = 0; j < 4; j++) { vec2 q = fract(a.xy + vec2(0.37, 0.61) * float(j) + b.zx * float(j)), w = (vec2(c) + 0.1 + 0.8 * q) * ${CELL}.0; float m = 900.0 * textureLod(uOpen, w / (2.0 * uHalf) + 0.5, 1.0).b - landAt(w); if (m > best) { best = m; pick = q; } }
    at = (vec2(c) + 0.1 + 0.8 * pick) * ${CELL}.0 + ${wind} * (k - 0.5) * life * 1.2; wide = 900.0 + 1300.0 * b.z; high = 38.0 + 46.0 * b.x; over = 14.0 + 90.0 * a.z * a.z;
  }
  if (max(abs(at.x), abs(at.y)) > uHalf - 900.0 || here < 0.003) return; float ground = landAt(at), y0 = ground + over;
  if (uCloudSea.w > 0.5 && ground < uCloudSea.y && (y0 > uCloudSea.x - 80.0 || cameraPosition.y > uCloudSea.x - 40.0) && textureLod(uWeather, (at + 32768.0 - uDrift.xy) / 65536.0, 0.0).r > 0.12) return;      // (in a sea of cloud nobody sees a strip of mist, nor through it one that lies under it)
  vec3 from = vec3(at.x - uEye.x, y0 - cameraPosition.y, at.y - uEye.z); float dist = length(from); if (dist > reach) return;
  // (it lies: a long card, level, across the way to the eye; for whoever looks down on it it leans back until it lies on its back)
  vec3 in1 = normalize(vec3(from.x, 0.0, from.z) + 1e-4), right = vec3(-in1.z, 0.0, in1.x); float down = clamp(-from.y / dist, 0.0, 1.0); vec3 up = normalize(vec3(0.0, 1.0, 0.0) * (1.0 - 0.8 * down) - in1 * (-1.0) * down * 0.9), p;
  // (between two walls it reaches from the one to the other and no further: run into the rock it ended there as if cut with a knife)
  float reach1 = 1.0; for (int j = 1; j <= 5; j++) { float q = float(j) * 0.2; if (landAt(at + right.xz * position.x * q * wide * 0.5) > y0 + 0.35 * high) { reach1 = max(q - 0.12, 0.10); break; } }
  p = from + right * position.x * reach1 * wide * 0.5 + up * position.y * high * (1.0 + 1.6 * down);
  float foot = mix(ground, min(landAt(at + right.xz * position.x * reach1 * wide * 0.5), y0), 0.6); if (gl_InstanceID < fixed1 && gl_InstanceID >= ${SMOKE.length + BREATH.length}) foot = uLaid[gl_InstanceID].z - 13.0 - 21.0 * float((gl_InstanceID - ${SMOKE.length + BREATH.length}) & 1);      // (over a lake: the water. Its ends lie on the banks, and asked of those it was gone)
  vUv = position.xy; vHow = vec4(b.xz, a.x, (p.y + cameraPosition.y - foot) / 22.0);
  float under = uCloudSea.w > 0.5 ? 1.0 - uCloudSea.z * step(y0, uCloudSea.x) : 1.0; vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y) * under, left = airLeft(uHazeB * dist * airShare(cameraPosition.y, y0), thinAir(dist, cameraPosition.y));
  vec3 lit = lightAt(from, y0, step(0.99, under), at) * under * mix(vec3(0.70, 0.735, 0.77), vec3(0.46, 0.45, 0.45), brown);
  vCol = vec4(mix(air, mix(lit, air, 0.30), left), here * smoothstep(180.0, 620.0, dist) * smoothstep(reach, reach * 0.7, dist) * mix(1.0, 0.75, brown));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
export const STRIP_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float e = 1.0 - dot(vUv, vUv); if (e <= 0.0) discard;
  // (the noise eats into it from its rim: rags, threads and holes drawn out along it, and nowhere the outline of a card)
  float n = texture2D(uNoise, vUv * vec2(0.36, 0.030) + vHow.xy * vec2(7.3, 3.1) + vec2(-0.0011 * uTime, 0.0)).r, m = texture2D(uNoise, vUv * vec2(1.05, 0.11) + vHow.zx * 3.7 + vec2(-0.0024 * uTime, 0.0)).g, f = texture2D(uNoise, vUv * vec2(2.9, 0.42) + vHow.yz * 9.1 + vec2(-0.005 * uTime, 0.0)).r;
  float k = clamp((0.46 * n + 0.32 * m + 0.22 * f - 0.36) * 3.4, 0.0, 1.0), a = smoothstep(0.0, 0.95, e * 1.25 - (1.0 - k) * 0.95) * vCol.a * smoothstep(0.0, 1.1, vHow.w);
  if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb * (0.95 + 0.10 * vUv.y), 0.62 * (1.0 - exp(-1.9 * a)));
}`;
// Snow off a ridge. In every cell the sharpest crest of five places, if it is high enough to have snow; from there a card down the wind, turned about the wind's own line toward the eye
export const PLUME_VERT = HEAD + /* glsl */`
uniform vec4 uTops[2];
void main() {
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0); int n = ${PS}; vec2 at, w = ${wind}; vec3 a, b; float long1, high, here, y0, slow = 1.0, reach = ${f1(PC * (PS / 2 - 0.5))};
  if (gl_InstanceID < 2) { vec4 S = uTops[gl_InstanceID]; at = S.xy; y0 = max(landAt(at), S.z - 60.0) - 45.0; long1 = S.w; high = 330.0; a = vec3(0.3, 0.7, 0.2); b = a.zxy; here = 0.85; reach = 40000.0; slow = 0.22; }
  else {
    int i = gl_InstanceID - 2; ivec2 c = ivec2(floor(uEye.xz / ${PC}.0)) + ivec2(i % n, i / n) - n / 2; a = rolled(c, 31u); b = rolled(c, 32u); float best = 9.0, top = 0.0;
    for (int j = 0; j < 7; j++) { vec2 q = (vec2(c) + fract(a.xy + vec2(0.7548777, 0.5698403) * float(j))) * ${PC}.0; q = floor(q / 20.0) * 20.0; float h = landAt(q), d = h - max(landAt(q - w * 130.0), landAt(q + w * 130.0)); if (d * step(2150.0, h) > best) { best = d; at = q; top = h; } }
    if (best < 9.5) return; y0 = top - 4.0; long1 = 260.0 + 520.0 * b.x; high = (26.0 + 46.0 * b.y) * (0.7 + 0.3 * uBlow);
    float puff = 0.55 + 0.45 * sin(uTime * (0.30 + 0.30 * b.z) + a.z * 40.0); here = smoothstep(9.0, 45.0, best) * (0.35 + 0.65 * puff * uBlow);      // (it comes in gusts)
  }
  here *= uMany; vec3 way = normalize(vec3(w.x, 0.05, w.y)), from = vec3(at.x - uEye.x, y0 - cameraPosition.y, at.y - uEye.z), mid1 = from + way * long1 * 0.35; float dist = length(mid1); if (dist > reach || here < 0.01) return;
  float u = position.x * 0.5 + 0.5; vec3 side = cross(normalize(mid1), way); float broad = length(side); vec3 up = side / max(broad, 1e-3); if (up.y < 0.0) up = -up; up = normalize(up + vec3(0.0, 0.35, 0.0));
  vec3 p = from + way * long1 * u + up * position.y * high * (0.22 + 0.95 * u) + vec3(0.0, high * (0.10 + 0.55 * u - 0.75 * u * u), 0.0);
  vUv = vec2(u, position.y); vHow = vec4(b.xz, slow, long1 / 420.0); vec3 air = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), left = airLeft(uHazeB * dist * airShare(cameraPosition.y, y0), thinAir(dist, cameraPosition.y));
  vec3 lit = lightAt(mid1, y0, 1.0, at) * vec3(1.15, 1.17, 1.20); vCol = vec4(mix(air, lit, left), here * smoothstep(0.12, 0.45, broad) * smoothstep(60.0, 300.0, dist) * smoothstep(reach, reach * 0.75, dist));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
}`;
export const PLUME_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying vec4 vCol, vHow;
void main() {
  float u = vUv.x, t = uTime * 0.16 * vHow.z / vHow.w, l = u * vHow.w;
  // (it does not blow out of the ridge like the light out of a lamp: it wavers, billows and tears, more the farther it has come)
  float w = textureLod(uNoise, vec2(l * 0.13 - t * 0.6, 0.31 + vHow.x), 5.0).r - textureLod(uNoise, vec2(l * 0.13 - t * 0.6 + 0.37, 0.63 + vHow.y), 5.0).g, v = vUv.y + 2.2 * w * smoothstep(0.02, 0.50, u), a = smoothstep(1.0, 0.12, abs(v)) * smoothstep(1.0, 0.55, abs(vUv.y)) * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.28, 0.98, u)); if (a <= 0.0) discard;
  float n = texture2D(uNoise, vec2(l * 0.055 - 0.30 * t, v * 0.17 + u * 0.05) + vHow.xy * vec2(5.1, 3.3)).r, m = texture2D(uNoise, vec2(l * 0.12 - 0.6 * t, v * 0.42 - u * 0.10) + vHow.yx * 7.7).g, f = texture2D(uNoise, vec2(l * 0.26 - t, v * 0.95) + vHow.xy * 2.3).r;      // (threads along the wind)
  a *= smoothstep(0.34, 0.74, 0.45 * n + 0.35 * m + 0.20 * f + 0.22 * (1.0 - u) - 0.06) * vCol.a; if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb, min(a * 1.3, 0.86));
}`;
export const SHADERS = [['mist in strips', STRIP_VERT, STRIP_FRAG], ['snow off the ridges', PLUME_VERT, PLUME_FRAG]];

export function* build(kit) {
  const sky = () => kit.lend.sky?.() ?? 'clear', of = (list, name) => list[name] ?? ({ noon: list.clear, dusk: list.redsnow, dawn: list.firstlight, night: list.lantern, overcast: list.sleet, mist: list.lakemist })[name] ?? 0.4;
  const words = { lift: 'Wind off the ridge: it lifts you', thin: 'Thin air: your turns are wider' };
  let began = 0, looked = 0; const now = () => performance.now(), taken = () => { const t = game.ui?.toast; return !!t && typeof getComputedStyle === 'function' && +getComputedStyle(t).opacity > 0.03; };
  // (three flights long, then he knows. Not in a flight's first quarter of a minute, not while a boss has the stage, and never over a word of the mission's)
  const tell = what => { const key = `air-${what}`, n = +(game.store?.get?.(key, '0') ?? 0); if (n >= 3) return true; if (now() - looked < 500) return false; looked = now(); if (now() - began < 15000 || game.boss?.on || taken()) return false; game.store?.set?.(key, String(n + 1)); game.toast?.(words[what], 'info'); return true; };
  const air = kit.scenery.air = new HighAir((x, z) => kit.heightAt(x - MID, z - MID), { strong: () => of(BLOWS, sky()), tell }); kit.later(on('begin', () => { began = performance.now(); air.begin(); }) ?? (() => {}));
  const u = kit.land.u; if (!u) return; const T = kit.THREE, quad = (g, n) => { g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.instanceCount = n; return g; };
  const look = (name, uniforms, vertexShader, fragmentShader) => kit.use(new T.ShaderMaterial({ name, uniforms: { ...u, uBlow: { value: 1 }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }));
  const mesh = (name, n, m, order) => { const g = quad(new T.InstancedBufferGeometry(), n); g.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); const o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; kit.group.add(o); kit.later(() => g.dispose()); return o; };
  const strips = { value: 0 }, plumes = { value: 0 }, lakes = { value: 0 }, vec = (a, b, c, d) => new T.Vector4(a, b, c, d);
  const mist = mesh('mist in strips', SIDE * SIDE + LAID.length, look('mist in strips', { uMany: strips, uLakes: lakes, uLaid: { value: LAID.map(l => vec(...l)) } }, STRIP_VERT, STRIP_FRAG), 5.5); yield;
  const snow = mesh('snow off the ridges', PS * PS + 2, look('snow off the ridges', { uMany: plumes, uTops: { value: SUMMITS.map(l => vec(...l)) } }, PLUME_VERT, PLUME_FRAG), 5.6); yield;
  kit.each(camera => {
    const s = sky(), b = of(BLOWS, s); strips.value = of(STRIPS, s); lakes.value = of(ON_LAKES, s); plumes.value = of(PLUMES, s); mist.material.uniforms.uBlow.value = snow.material.uniforms.uBlow.value = b;
    mist.visible = strips.value + lakes.value > 0; snow.visible = plumes.value > 0 && camera.position.y > 900;
  });
}
