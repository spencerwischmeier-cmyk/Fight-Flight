// What hangs, drifts and burns in the air of the Charterlands and is drawn as soft cards (act 8, SKIES): the light on it and the haze before it, for every shader of ours. Works with the land's own uniforms (land.u: uEye, uTime, uHazeB ...).
//   softMesh({ T, u, name, vert, frag, count, attrs, order, add })   one draw of `count` cards
import { AIR_GLSL } from '../air.js';
export const SOFT_PARS = /* glsl */`
precision highp float; precision highp int;
uniform vec3 uEye, uSunDir, uSunLow, uAmbSky; uniform float uTime, uHazeB, uSunK, uAmbK; uniform sampler2D uSkyLut, uNoise; uniform vec2 uSunAz; uniform vec4 uWind;
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
// from the eye to a place given in metres from the country's middle, the shortest way round the world
vec3 fromEye(vec3 at) { return vec3(mod(at.x - uEye.x + 32768.0, 65536.0) - 32768.0, at.y - cameraPosition.y, mod(at.z - uEye.z + 32768.0, 65536.0) - 32768.0); }
vec3 airBefore(vec3 from) { return airColor(skyLow(from.xz, 0.004), uAmbSky, length(from), uSunDir.y); }
vec3 keeps(vec3 from) { float dist = length(from); return airLeft(uHazeB * dist * airShare(cameraPosition.y, max(from.y + cameraPosition.y, 0.0)), thinAir(dist, cameraPosition.y)); }
vec3 sunWhite() { return mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.45) * uSunK * smoothstep(-0.02, 0.10, uSunDir.y); }
vec3 skyWhite() { return mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.6) * uAmbK * 2.6; }
`;
export function softMesh({ T, u, name, vert, frag, count, attrs = {}, order = 6, add = false, corners = null }) {
  const g = new T.InstancedBufferGeometry(), A = {}; g.setAttribute('position', new T.BufferAttribute(corners?.pos ?? Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new T.BufferAttribute(corners?.idx ?? Uint16Array.of(0, 1, 2, 0, 2, 3), 1));
  for (const k in attrs) { const [list, size, moves] = attrs[k]; const a = A[k] = new T.InstancedBufferAttribute(list, size); if (moves) a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = count;
  // (everything is laid on ready multiplied: what shines adds, what is thick hides)
  const m = new T.Mesh(g, new T.ShaderMaterial({ name, uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: add ? T.OneFactor : T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }));
  m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; return { mesh: m, geo: g, at: A };
}
