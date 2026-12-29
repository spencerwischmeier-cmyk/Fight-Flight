// The river in the Red Stair: one ribbon laid over the canyon's floor along its winding, sixty metres to either side, that carries its own measures (metres along it, metres aside, how wide the water is there). The water, its
// bars of gravel, the wet sand and the green along it are drawn on that in the shader, each torn by the same noise that runs with the stream, and it fades into the floor: no edge of it is a line. The water shows its bed where it is
// shallow, and else what stands over it: the red walls low down, the sky above them.
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN } from '../land-worn.js';
import { BIG_PARS } from '../moment.js';
import { LINE, LONG, meander, floorOf } from './desert-shape.js';
export const wideAt = s => 15 + 5 * Math.sin(s / 230) + 4 * Math.sin(s / 71) + 1.5 * Math.sin(s / 31 + 2);
const VERT = /* glsl */`
precision highp float;
attribute vec3 aRun; uniform sampler2D uWeather; uniform vec3 uDrift, uSunDir; uniform float uShadeLow;
varying vec3 vFrom, vRun; varying vec2 vLand; varying float vCloudy;
${CLOUD_SUN}
void main() { vec2 c = position.xz + 32768.0; c += floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; vec3 w = vec3(c.x, position.y, c.y); vFrom = w - cameraPosition; vRun = aRun; vLand = position.xz; vCloudy = cloudSun(w.xz);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vFrom * 0.990, 1.0); }`;      // (a hundredth nearer than it lies: the far ground's coarser squares would hide it)
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise, uSkyLut, uShade; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uFill, uTime, uHalf, uShadeK; uniform vec4 uDayK;
varying vec3 vFrom, vRun; varying vec2 vLand; varying float vCloudy;
${AIR_GLSL}${BIG_PARS}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
float n1(vec2 at, float size, float px) { return textureLod(uNoise, at / size, max(0.0, log2(px * 256.0 / size))).r; }
float n2(vec2 at, float size, float px) { return textureLod(uNoise, at / size, max(0.0, log2(px * 256.0 / size))).g; }
void main() {
  float dist = length(vFrom), s = vRun.x, o = vRun.y, w = vRun.z; vec3 rd = vFrom / dist; vec2 goX = dFdx(vLand), goY = dFdy(vLand); float px = max(sqrt(abs(goX.x * goY.y - goX.y * goY.x)), 0.02); vec2 run = vec2(s * 0.34, o);      // (all noise is drawn out along the stream)
  float a = n1(run + 7.0, 61.0, px), b = n1(run, 19.0, px), c = n2(run * vec2(1.6, 1.0), 6.3, px), k = n1(vLand, 43.0, px);
  float e = abs(o) - w + 15.0 * (a - 0.5) + 6.0 * (b - 0.5) + 1.4 * (c - 0.5), bar = 40.0 * (n1(vec2(s * 0.30 + 31.0, o * 1.5), 131.0, px) - 0.64) + 4.0 * (b - 0.5); e = max(e, min(bar, 5.0)); float soft = max(0.35, 0.8 * px), wet = 1.0 - smoothstep(-soft, soft, e);
  float alpha = max(wet, 0.92 * (1.0 - smoothstep(6.0, 34.0, e + 52.0 * (k - 0.5)))) * smoothstep(63.0, 50.0, abs(o)) * smoothstep(0.0, 420.0, s) * smoothstep(${(LONG - 480).toFixed(1)}, ${(LONG - 900).toFixed(1)}, s); if (alpha < 0.02) discard;
  float shadow = mix(1.0, clamp((texture2D(uShade, vLand / (2.0 * uHalf) + 0.5).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0), uShadeK) * vCloudy; if (uBigAt.w > 0.0) shadow *= bigShade(vFrom + cameraPosition, uSunDir).x;
  vec3 sunE = uSunLow * uSunK, amb = (uAmbSky * 2.2 + vec3(0.8, 0.95, 1.15) * uFill) * uAmbK * (0.62 + 1.05 * uDayK.w); sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), 0.55 * uDayK.w); vec3 light = sunE * (max(uSunDir.y, 0.0) * shadow * 0.3183) + amb;
  // the banks: mud as dark as chocolate at the water, drying to pale silt and cobbles, and what drinks from it: a green that thickens and gives out
  float stony = n2(vLand, 5.1, px), green = smoothstep(0.36, 0.56, k * 0.55 + b * 0.45 + 0.35 * (stony - 0.5)) * smoothstep(1.6, 4.6, e + 2.0 * (b - 0.5)) * smoothstep(24.0, 9.0, e + 14.0 * (k - 0.5));
  vec3 bank = mix(vec3(0.225, 0.130, 0.072), vec3(0.420, 0.250, 0.142), smoothstep(0.4, 5.0, e + 3.0 * (b - 0.5))) * (0.80 + 0.40 * stony); bank = mix(bank, mix(vec3(0.072, 0.084, 0.026), vec3(0.185, 0.175, 0.066), stony) * (0.7 + 0.6 * c), 0.86 * green);
  vec3 col = bank * light;
  if (wet > 0.0) {
    float deep = max(-e, 0.0); vec3 bed = mix(bank * 0.85, mix(vec3(0.060, 0.078, 0.046), vec3(0.030, 0.058, 0.044), a), smoothstep(0.0, 5.5, deep));
    vec2 flow1 = vec2(s * 0.55 - uTime * 0.9, o); float near1 = smoothstep(1.6, 0.25, px); vec2 r1 = (vec2(n1(flow1, 4.7, px), n2(flow1 + 3.0, 4.1, px)) - 0.5) * 0.16 * near1 + (vec2(n1(flow1, 23.0, px), n2(flow1, 27.0, px)) - 0.5) * 0.05;
    vec3 N = normalize(vec3(r1.x, 1.0, r1.y)), r = reflect(rd, N); r.y = abs(r.y); float f = 0.02 + 0.98 * pow(1.0 - clamp(dot(-rd, N), 0.0, 1.0), 5.0), over1 = smoothstep(0.03, 0.34, r.y + 0.12 * (a - 0.5));
    vec3 wall1 = vec3(0.33, 0.125, 0.056) * (sunE * 0.10 * (0.5 + 0.5 * dot(r.xz, -uSunAz)) + amb), sky1 = skyLow(r.xz, asin(min(r.y, 1.0)));
    vec3 water = bed * light * 0.85 + mix(wall1, sky1, over1) * max(f, 0.07) + sunE * shadow * 0.9 * pow(max(dot(r, uSunDir), 0.0), 240.0);
    float riffle = smoothstep(0.62, 0.74, n2(vec2(s * 0.9 - uTime * 1.6, o * 1.5), 7.7, px) * 0.6 + b * 0.4) * smoothstep(5.0, 0.6, deep) * near1; water = mix(water, vec3(0.55) * light, 0.35 * riffle); col = mix(col, water, wet);
  }
  vec3 left = airLeft(uHazeB * airShare(cameraPosition.y, vFrom.y + cameraPosition.y) * dist, thinAir(dist, cameraPosition.y)); gl_FragColor = vec4(mix(airColor(skyLow(vFrom.xz, 0.004), uAmbSky, dist, uSunDir.y), col, left), alpha);
}`;
export function* buildRiver(kit) {
  // (in lengths of two kilometres, one material: what is not in the picture is not drawn)
  const T = kit.THREE, h = kit.heightAt, SIDE = [-64, -36, -17, 0, 17, 36, 64], W = SIDE.length, u = kit.land.u, pick = {}, LENGTH = 78;
  for (const k of ['uNoise', 'uSkyLut', 'uShade', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uFill', 'uTime', 'uHalf', 'uShadeK', 'uDayK', 'uWeather', 'uDrift', 'uShadeLow', 'uBigAt', 'uBigWay', 'uBigUp']) if (u[k]) pick[k] = u[k];
  const look = kit.use(new T.ShaderMaterial({ name: 'the river', vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, depthWrite: false, uniforms: pick, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }));
  let i = 1; for (let from = 0; from < LONG - 460; from += LENGTH * 26) {
    const pos = [], run = [], idx = []; let mx = 0, mz = 0; const rows = Math.min(LENGTH, Math.floor((LONG - 460 - from) / 26)); if (rows < 1) break;
    for (let j = 0; j <= rows; j++) {
      const s = from + j * 26; while (i > 1 && LINE[i - 1][3] > s) i--; while (i < LINE.length - 1 && LINE[i][3] < s) i++; const a = LINE[i - 1], b = LINE[i], t = (s - a[3]) / (b[3] - a[3]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = meander(s), w = wideAt(s), y = floorOf(s) + 0.8;
      for (const o of SIDE) { const q = m + o, x = a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * q, z = a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * q; pos.push(x, Math.abs(o) < 20 ? y : Math.max(y, h(x, z) + 0.35), z); run.push(s, o, w); if (!o) { mx += x / (rows + 1); mz += z / (rows + 1); } }
      if (j) for (let k = 0; k < W - 1; k++) { const p = j * W + k, q = p - W; idx.push(q, p, q + 1, q + 1, p, p + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aRun', new T.BufferAttribute(new Float32Array(run), 3)); g.setIndex(idx);
    const m = new T.Mesh(g, look); m.name = 'the river'; m.frustumCulled = false; m.renderOrder = 905; kit.add(m, { see: 8000, x: mx, z: mz, r: 1250 }); yield;      // (after the land, which is drawn at 900)
  }
}
export const SHADERS = [['the river', VERT, FRAG]];      // (for tools/desertglsl.node.mjs)
