// Textures the scene is built from. Nothing is downloaded: each one is generated at start-up.
import * as THREE from 'three';

// Lamps that are out (round 29). three.js works the whole of its shine out for every lamp of the scene at every point of every lit material, whether the lamp burns, reaches there, shines
// on that side or not: some 250 sums a lamp and a point. The game has two that are nearly always out (the burner's, the cockpit's) and must keep them, or every shader is built again; and half of what is
// seen is turned from the sun or in its shadow. So it is asked first whether any light falls there: what came of the sum was nought, to the last bit. And what is turned from the sun does not look five
// times into the picture of the shadows to learn that it lies in its own. Here, for this file runs before any that opens that text.
const CALL = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', LAMP = 'getPointLightInfo( pointLight, geometryPosition, directLight );', SUN = 'getDirectionalLightInfo( directionalLight, directLight );';
export function onlyWhatFalls(text) {
  if (!text?.includes(CALL) || !text.includes(LAMP)) return text;      // (three.js words it otherwise one day: then as it was)
  const on = c => `${c}.r + ${c}.g + ${c}.b > 0.0`;
  return `#if defined( STANDARD ) && ! defined( USE_CLEARCOAT )
	#define LIGHT_FALLS ( ${on('directLight.color')} && dot( geometryNormal, directLight.direction ) > 0.0 )
#else
	#define LIGHT_FALLS ( ${on('directLight.color')} )
#endif
${text}`.replaceAll(CALL, `if ( LIGHT_FALLS ) { ${CALL} }`).replace(LAMP, `directLight.color = vec3( 0.0 ); directLight.direction = geometryNormal; directLight.visible = false;
		if ( ${on('pointLight.color')} ) { ${LAMP} }`).replace(SUN, `${SUN}
		#if defined( STANDARD ) && defined( USE_SHADOWMAP ) && ! defined( USE_CLEARCOAT )
		if ( receiveShadow && dot( geometryNormal, directLight.direction ) < - 0.02 ) { directLight.visible = false; directLight.color = vec3( 0.0 ); }
		#endif`);
}
if (THREE.ShaderChunk?.lights_fragment_begin) THREE.ShaderChunk.lights_fragment_begin = onlyWhatFalls(THREE.ShaderChunk.lights_fragment_begin);
// (round 30) And the way in which a point looks at its surroundings was drawn out to a length of one three times over, at every point of every lit thing: a picture that lies all round is asked for a way, and
// does not care how long it is. The same picture for sixty sums a point less.
export function anyLength(text) {
  const n = 'vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );', r = /reflectVec = normalize\( (mix\( reflectVec, normal, pow4\( roughness \) \)) \);\s*reflectVec = transformDirectionByInverseViewMatrix\( reflectVec, viewMatrix \);/;
  return text?.includes(n) && r.test(text) ? text.replace(n, 'vec3 worldNormal = normal * mat3( viewMatrix );').replace(r, 'reflectVec = $1 * mat3( viewMatrix );') : text;
}
if (THREE.ShaderChunk?.envmap_physical_pars_fragment) THREE.ShaderChunk.envmap_physical_pars_fragment = anyLength(THREE.ShaderChunk.envmap_physical_pars_fragment);

// Everything that tiles, tiles on this many metres, so the world can wrap without a seam.
export const WORLD = 65536;

export function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tileable 2D gradient noise (period up to 256 cells).
class Perlin2 {
  constructor(seed) {
    const rnd = mulberry32(seed);
    const perm = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    this.p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = perm[i & 255];
    this.gx = new Float32Array(256); this.gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const a = rnd() * Math.PI * 2; this.gx[i] = Math.cos(a); this.gy[i] = Math.sin(a); }
  }
  noise(x, y, period) {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const ix0 = x0 >= 0 && x0 < period ? x0 : ((x0 % period) + period) % period, iy0 = y0 >= 0 && y0 < period ? y0 : ((y0 % period) + period) % period;
    const ix1 = ix0 + 1 < period ? ix0 + 1 : 0, iy1 = iy0 + 1 < period ? iy0 + 1 : 0;
    const p = this.p, gx = this.gx, gy = this.gy;
    const h00 = p[p[ix0] + iy0], h10 = p[p[ix1] + iy0], h01 = p[p[ix0] + iy1], h11 = p[p[ix1] + iy1];
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = gx[h00] * fx + gy[h00] * fy, b = gx[h10] * (fx - 1) + gy[h10] * fy;
    const c = gx[h01] * fx + gy[h01] * (fy - 1), d = gx[h11] * (fx - 1) + gy[h11] * (fy - 1);
    return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * 1.5;
  }
  // u, v in [0, 1); returns about -1..1
  fbm(u, v, period, octaves, gain = 0.5) {
    let a = 1, s = 0, n = 0, f = period;
    for (let o = 0; o < octaves; o++) { s += a * this.noise(u * f, v * f, f); n += a; a *= gain; f *= 2; }
    return s / n;
  }
}

// Where the clouds are. R = cover, G = how tall the column grows, B = distance to the nearest cloud,
// A = the tallest top nearby.
// (pack false: only cover and tops, the picture left empty for whoever fills it: World, with dusk's families)
export function makeWeather(seed = 1337, pack = true) {
  const N = 512;
  const A = new Perlin2(seed), B = new Perlin2(seed + 11), C = new Perlin2(seed + 23), D = new Perlin2(seed + 37);
  const cov = new Float32Array(N * N), top = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = y * N + x;
      const cells = A.fbm(u, v, 11, 5, 0.5);             // individual cloud groups, about 6 km apart
      const regions = B.fbm(u, v, 3, 3, 0.5);            // broad clear and busy areas
      let c = cells * 0.86 + 0.5 + regions * 0.30;
      c = 0.88 * smoothstep(0.575, 0.80, c);
      cov[i] = c;
      if (c === 0) { top[i] = 0.24; continue; }          // (no cloud here: how tall it would be is asked by nobody, and was a third of the work)
      const tall = C.fbm(u, v, 5, 3, 0.5) * 0.5 + 0.5;
      const ragged = smoothstep(0.28, 0.74, D.fbm(u, v, 22, 3, 0.5) * 0.5 + 0.5);      // (shoulders and turrets, about a kilometre across)
      top[i] = Math.min(1, 0.07 + 1.14 * Math.pow(c, 0.95) * (0.42 + 0.58 * smoothstep(0.25, 0.75, tall)) * (0.60 + 0.54 * ragged));
    }
  }
  const picture = data => {
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    return { texture: tex, cov, top, N };
  };
  if (!pack) return picture(new Uint8Array(N * N * 4));
  // Distance to the nearest covered texel (chamfer, wrapped), so rays can jump across clear air.
  const d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = cov[i] > 0.03 ? 0 : 1e9;
  const M = N - 1;          // (N is a power of two: `& M` wraps round, a good deal quicker than a remainder)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, row = y * N, up = ((y - 1) & M) * N, l = (x - 1) & M, r = (x + 1) & M;
      if (d[i] > 0) d[i] = Math.min(d[i], d[row + l] + 1, d[up + x] + 1, d[up + l] + 1.4142, d[up + r] + 1.4142);
    }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) {
      const i = y * N + x, row = y * N, dn = ((y + 1) & M) * N, l = (x - 1) & M, r = (x + 1) & M;
      if (d[i] > 0) d[i] = Math.min(d[i], d[row + r] + 1, d[dn + x] + 1, d[dn + r] + 1.4142, d[dn + l] + 1.4142);
    }
  }
  // Tallest top within about a kilometre, so rays above the cloud deck can take long strides too.
  const R = 9, tmp = new Float32Array(N * N), maxTop = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = 0;
    for (let k = -R; k <= R; k++) { const j = y * N + ((x + k) & M); if (cov[j] > 0.03 && top[j] > m) m = top[j]; }
    tmp[y * N + x] = m;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = 0;
    for (let k = -R; k <= R; k++) { const v = tmp[((y + k) & M) * N + x]; if (v > m) m = v; }
    maxTop[y * N + x] = m;
  }
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = Math.round(cov[i] * 255);
    data[i * 4 + 1] = Math.round(top[i] * 255);
    data[i * 4 + 2] = Math.min(255, Math.floor(d[i] * 2));     // 64 m steps
    data[i * 4 + 3] = Math.min(255, Math.ceil(maxTop[i] * 255));
  }
  return picture(data);
}

export { makeWaves } from './ocean-waves.js';          // (the shape of the sea)

// General-purpose soft noise: R, G = two unrelated cloudy fields, B = ridged, A = static.
export function makeNoise2D(seed = 5) {
  const N = 256, A = new Perlin2(seed), B = new Perlin2(seed + 3), C = new Perlin2(seed + 9), rnd = mulberry32(seed + 77);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    data[i] = Math.round(Math.min(1, Math.max(0, A.fbm(u, v, 4, 6, 0.55) * 0.5 + 0.5)) * 255);
    data[i + 1] = Math.round(Math.min(1, Math.max(0, B.fbm(u, v, 8, 5, 0.5) * 0.5 + 0.5)) * 255);
    data[i + 2] = Math.round(Math.min(1, Math.abs(C.fbm(u, v, 6, 5, 0.5)) * 1.6) * 255);
    data[i + 3] = Math.floor(rnd() * 256);
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const NOISE3D_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 o;
uniform float uZ;
uniform int uKind;

vec3 hash33(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673U, 3812015801U, 2798796415U);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673U, 3812015801U, 2798796415U);
  return -1.0 + 2.0 * vec3(q) * (1.0 / 4294967295.0);
}
float remap(float x, float a, float b, float c, float d) { return (((x - a) / (b - a)) * (d - c)) + c; }

float gradientNoise(vec3 x, float freq) {
  vec3 p = floor(x), w = fract(x);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  vec3 ga = hash33(mod(p + vec3(0, 0, 0), freq)), gb = hash33(mod(p + vec3(1, 0, 0), freq));
  vec3 gc = hash33(mod(p + vec3(0, 1, 0), freq)), gd = hash33(mod(p + vec3(1, 1, 0), freq));
  vec3 ge = hash33(mod(p + vec3(0, 0, 1), freq)), gf = hash33(mod(p + vec3(1, 0, 1), freq));
  vec3 gg = hash33(mod(p + vec3(0, 1, 1), freq)), gh = hash33(mod(p + vec3(1, 1, 1), freq));
  float va = dot(ga, w - vec3(0, 0, 0)), vb = dot(gb, w - vec3(1, 0, 0));
  float vc = dot(gc, w - vec3(0, 1, 0)), vd = dot(gd, w - vec3(1, 1, 0));
  float ve = dot(ge, w - vec3(0, 0, 1)), vf = dot(gf, w - vec3(1, 0, 1));
  float vg = dot(gg, w - vec3(0, 1, 1)), vh = dot(gh, w - vec3(1, 1, 1));
  return va + u.x * (vb - va) + u.y * (vc - va) + u.z * (ve - va) + u.x * u.y * (va - vb - vc + vd)
       + u.y * u.z * (va - vc - ve + vg) + u.z * u.x * (va - vb - ve + vf)
       + u.x * u.y * u.z * (-va + vb + vc - vd + ve - vf - vg + vh);
}
float worley(vec3 uv, float freq) {
  vec3 id = floor(uv), p = fract(uv);
  float minDist = 10000.0;
  for (float x = -1.0; x <= 1.0; x += 1.0) for (float y = -1.0; y <= 1.0; y += 1.0) for (float z = -1.0; z <= 1.0; z += 1.0) {
    vec3 offset = vec3(x, y, z);
    vec3 h = hash33(mod(id + offset, vec3(freq))) * 0.5 + 0.5;
    h += offset;
    vec3 d = p - h;
    minDist = min(minDist, dot(d, d));
  }
  return 1.0 - minDist;
}
float perlinFbm(vec3 p, float freq, int octaves) {
  float G = exp2(-0.85), amp = 1.0, n = 0.0;
  for (int i = 0; i < octaves; ++i) { n += amp * gradientNoise(p * freq, freq); freq *= 2.0; amp *= G; }
  return n;
}
float worleyFbm(vec3 p, float freq) {
  return worley(p * freq, freq) * 0.625 + worley(p * freq * 2.0, freq * 2.0) * 0.25 + worley(p * freq * 4.0, freq * 4.0) * 0.125;
}
void main() {
  vec3 p = vec3(vUv, uZ);
  if (uKind == 0) {
    float pf = mix(1.0, perlinFbm(p, 4.0, 6), 0.5);
    pf = abs(pf * 2.0 - 1.0);
    float g = worleyFbm(p, 4.0), b = worleyFbm(p, 8.0), a = worleyFbm(p, 16.0);
    o = vec4(clamp(remap(pf, 0.0, 1.0, g, 1.0), 0.0, 1.0), g, b, a);
  } else {
    float r = worleyFbm(p, 2.0), g = worleyFbm(p, 4.0), b = worleyFbm(p, 8.0);
    o = vec4(r * 0.625 + g * 0.25 + b * 0.125, r, g, b);
  }
}`;

export const FS_VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

let fsGeo = null;
export function fullscreenGeometry() {
  if (!fsGeo) {
    fsGeo = new THREE.BufferGeometry();
    fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  }
  return fsGeo;
}

// One full-screen shader drawn into a target.
export class Pass {
  constructor(fragmentShader, uniforms = {}, opts = {}) {
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: FS_VERT, fragmentShader: /precision highp sampler2D/.test(fragmentShader) ? fragmentShader : 'precision highp sampler2D;\n' + fragmentShader, uniforms,      // (left unsaid, a picture's numbers may be read in half precision: a phone's chip may do it, a computer's never does)
      depthTest: false, depthWrite: false, ...opts,
    });
    this.mesh = new THREE.Mesh(fullscreenGeometry(), this.material);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  get u() { return this.material.uniforms; }
  render(renderer, target = null) {
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }
}

// ---- light in half the bytes. The picture the whole scene is drawn into takes eight bytes a point (half floats, and an alpha nobody reads); red, green and blue as small floats take four (R11F_G11F_B10F). A phone's
// chip writes that picture out once a frame and reads it twice (the glow's first step, the last pass): some 30 of the 53 MB a frame carries at 1688x780 (tools/passes.node.mjs), and half of them for nothing.
// But six bits of fraction for red and green and five for blue are steps of one to three in a hundred, and a sky or thin smoke would show them. So two things:
// - at the end of the scene, in the same pass, all of it is shaken by half a step (World.finish): in the mean every shade stays what it was, and what is left is finer than the film's grain;
// - that only helps where the chip blends finer than it keeps: most phones' chips work on a small tile of the picture in memory of their own, with more bits, and round once, as the tile is put away. One that rounds at every
//   layer would lose thin smoke altogether. So the chip is asked, once: forty layers are laid over each other, each thinner than half a step. Only where all of them arrive is the small picture used.
// null (eight bytes, as ever), or { type, format, cut }: cut, whether it rounds down and not to the nearest. ?light=small or full: whatever the chip says.
export const SMALL_LIGHT = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat };
export function lightFormat(renderer, store) {
  const said = /[?&]light=(small|cut|full)/.exec(globalThis.location?.search ?? '')?.[1], who = `2 ${globalThis.navigator?.userAgent ?? ''}`, small = cut => ({ ...SMALL_LIGHT, cut });
  if (said) return said === 'full' ? null : small(said === 'cut');
  if (!SMALL_LIGHT.type || !renderer.extensions?.has?.('EXT_color_buffer_float')) return null;
  try { const k = JSON.parse(store?.get('light', '') || 'null'); if (k?.who === who) return k.is ? small(k.is === 'cut') : null; } catch (e) { /* asked again, then */ }      // (a chip answers the same every time: asked once for each version of the browser)
  let is = '';
  try { is = askChip(renderer); } catch (e) { console.warn('light in four bytes', e); }
  try { store?.set('light', JSON.stringify({ who, is })); } catch (e) { /* full: asked again next time */ }
  return is ? small(is === 'cut') : null;
}
const LAYERS = 40, THIN = 0.006;
export function askChip(renderer, kind = SMALL_LIGHT) {
  const was = renderer.getRenderTarget(), wiped = renderer.autoClear, opt = { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }, rt = new THREE.WebGLRenderTarget(4, 4, { ...kind, ...opt }), out = new THREE.WebGLRenderTarget(4, 4, opt), got = new Uint8Array(64);
  // (the left half: a grey of 1, and forty layers of 2 over it, each 0.6 % solid: the last step a small float can tell from 1 is 0.8 %. The right half: three quarters of a step above 1, once)
  const base = new Pass(`precision highp float; out vec4 fragColor; void main() { fragColor = vec4(gl_FragCoord.x < 2.0 ? vec3(1.0) : 1.0 + 0.75 * vec3(0.015625, 0.015625, 0.03125), 1.0); }`);
  const thin = new Pass(`precision highp float; out vec4 fragColor; void main() { float a = gl_FragCoord.x < 2.0 ? ${THIN} : 0.0; fragColor = vec4(vec3(2.0 * a), a); }`, {}, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const read = new Pass(`precision highp float; uniform sampler2D uSeen; out vec4 fragColor; void main() { vec3 c = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0).rgb - 1.0; fragColor = vec4(gl_FragCoord.x < 2.0 ? c : c * 32.0, 1.0); }`, { uSeen: { value: rt.texture } });
  const g = new THREE.BufferGeometry(), one = [-1, -1, 0, 3, -1, 0, -1, 3, 0]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: LAYERS }, () => one).flat()), 3)); thin.mesh.geometry = g;
  try {
    renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.clear(true, false, false); base.render(renderer, rt); thin.render(renderer, rt);
    const gl = renderer.getContext(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return '';
    read.render(renderer, out); renderer.readRenderTargetPixels(out, 0, 0, 4, 4, got);
  } finally { renderer.setRenderTarget(was); renderer.autoClear = wiped; rt.dispose(); out.dispose(); g.dispose(); for (const p of [base, thin, read]) p.material.dispose(); }
  askChip.got = [...got.slice(20, 23), ...got.slice(28, 31)];
  const all = 255 * (1 - (1 - THIN) ** LAYERS), arrived = [0, 1, 2].every(i => Math.abs(got[20 + i] - all) < 12), up = got[28] > 64 && got[30] > 128;      // (all of them: 55 of 255; none: 0. A point of the second row: x 1, and x 3)
  return arrived ? (up ? 'near' : 'cut') : '';
}
// ...and the shake itself: laid over the finished scene, each point times one and a little, another little every frame, for red, green and blue each its own
export function shakePass(cut) {
  return new Pass(`precision highp float; uniform float uTurn; out vec4 fragColor;
void main() { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uTurn, vec2(0.06711056, 0.00583715)))); fragColor = vec4(1.0 + (fract(n + vec3(0.0, 0.333, 0.667)) - ${cut ? '0.0' : '0.5'}) * vec3(0.0115, 0.0115, 0.0230), 1.0); }`, { uTurn: { value: 0 } },
  { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
}

// Cloud-shaped 3D noise, drawn a slice at a time and read back into a volume texture. (Sixteen slices or more stand over each other in one picture, in the order the volume has them, and are read in one go: until round 32 each
// was read by itself, and each reading makes the script stand still until the chip has caught up, a hundred and sixty times before the title)
export function makeNoise3D(renderer, size, kind) {
  const pass = new Pass(NOISE3D_FRAG, { uZ: { value: 0 }, uKind: { value: kind } }), high = Math.min(size, Math.max(1, Math.floor(2048 / size))), bytes = size * size * 4;
  const rt = new THREE.WebGLRenderTarget(size, size * high, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
  rt.texture.minFilter = rt.texture.magFilter = THREE.NearestFilter;
  const data = new Uint8Array(size * bytes);
  for (let z = 0; z < size; z += high) {
    const n = Math.min(high, size - z);
    for (let k = 0; k < n; k++) { pass.u.uZ.value = (z + k + 0.5) / size; rt.viewport.set(0, k * size, size, size); pass.render(renderer, rt); }
    renderer.readRenderTargetPixels(rt, 0, 0, size, size * n, data.subarray(z * bytes, (z + n) * bytes));
  }
  renderer.setRenderTarget(null);
  rt.dispose(); pass.material.dispose();
  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}

// A sky's map of the clouds, { cov, top, N, data }, without its two tables of 1 MB: the picture's own bytes (`data`) say the same. Whoever still asks for
// `cov` or `top` gets them, worked out from the bytes the first time and kept from then on.
export function leanMap(m) {
  ['cov', 'top'].forEach((name, k) => {
    let table = null; const d = m.data;
    Object.defineProperty(m, name, { configurable: true, get() { if (!table) { table = new Float32Array(d.length / 4); for (let i = 0; i < table.length; i++) table[i] = d[i * 4 + k] / 255; } return table; } });
  });
  return m;
}
// The weather in use shows the tables of the map it wears, without having them worked out for that.
export function lendTables(weather, map) {
  for (const name of ['cov', 'top']) Object.defineProperty(weather, name, { configurable: true, get: () => map[name], set(v) { Object.defineProperty(weather, name, { configurable: true, writable: true, value: v }); } });
}
