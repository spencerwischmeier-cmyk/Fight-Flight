// What the moving things of the Thousand Mouths (boats, fires, birds, people, lamps on the water: src/delta-*.js) have in common: the light of the hour and the air between, as the land's own shader has them, and small helpers.
// Fetched with the country (src/areas/delta-things.js), never before.
import { AIR_GLSL } from './air.js';
import { MID } from './areas/heights.js';
export { MID };
export const wrap = d => d - 65536 * Math.round(d / 65536), clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LIT = /* glsl */`
uniform sampler2D uSkyLut; uniform vec2 uSunAz; uniform vec3 uSunDir, uSunLow, uAmbSky; uniform float uSunK, uAmbK, uHazeB, uTime;
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
vec2 nearest(vec2 c) { return c + floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; }
vec3 lightOf(vec3 from, float round1) { float toSun = max(dot(normalize(from), uSunDir), 0.0); vec3 sunW = mix(uSunLow, vec3(dot(uSunLow, vec3(0.30, 0.60, 0.10))) * vec3(1.15, 1.0, 0.82), 0.5) * uSunK; return sunW * (round1 + 0.36 * toSun * toSun * toSun) * smoothstep(-0.02, 0.10, uSunDir.y) + mix(uAmbSky, vec3(dot(uAmbSky, vec3(0.25, 0.60, 0.15))), 0.6) * uAmbK * 2.2; }
`;
const LIGHT = ['uSkyLut', 'uSunAz', 'uSunDir', 'uSunLow', 'uAmbSky', 'uSunK', 'uAmbK', 'uHazeB', 'uTime', 'uNoise'];
export const lightFor = (kit, more = []) => { const U = kit.uniforms, L = kit.land.u ?? {}; return Object.fromEntries([...LIGHT, ...more].map(k => [k, U[k] ?? L[k]]).filter(e => e[1])); };
// a list the chip has a number of its own for each copy of; `most` copies; sent again as far as it is written
export function many(T, g, name, size, most, Kind = Float32Array, norm = false) { const a = new T.InstancedBufferAttribute(new Kind(most * size), size, norm); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; }
export const sent = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
// drawn over what is there: its colour already weighed by how much of it there is, so that one draw can both cover and shine
export const over = T => ({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
// is a ball of radius r at (x, y, z), metres from the country's middle, in the picture? (the lens's side planes, near enough: a cone)
// (one for all who ask in a frame, and nothing made anew: its numbers lie in E)
const E = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, sin: 0, cos: 1 };
const seen = (x, y, z, r, far) => { const dx = wrap(x + MID - E.x), dy = y - E.y, dz = wrap(z + MID - E.z), d2 = dx * dx + dy * dy + dz * dz; if (d2 > (far + r) * (far + r)) return -1; const f = -(dx * E.a + dy * E.b + dz * E.c), s = Math.sqrt(Math.max(0, d2 - f * f)); return s * E.cos - f * E.sin > r ? -1 : Math.sqrt(d2); };
export function lens(camera) { const e = camera.matrixWorld.elements, c = camera.position, t = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1) * Math.hypot(1, camera.aspect); E.cos = 1 / Math.hypot(1, t); E.sin = t * E.cos; E.x = c.x; E.y = c.y; E.z = c.z; E.a = e[8]; E.b = e[9]; E.c = e[10]; return seen; }
