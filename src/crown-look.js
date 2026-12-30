// How the Crown is drawn: one mesh for all that is solid (near by in full, twelve pieces round the ring of which only those in the picture are drawn; far off a tenth of it), and its strings, the harp in its middle and the cables of its Needles, as ribbons that are never thinner than the picture can show.
// The chip moves the spires, the Needles and the leaves of the Counting Room by a list of bones (src/crown-shape.js, `pose`). What it is made of is worked out where it is looked at, out of the game's own noise: no pictures.
// Black iron and dark glass, wet. Its own lamps are cold and small; what it has drunk is warm, runs along its inner side and its strings to the middle, and stands there in jars.
import * as THREE from 'three';
import { withFar, FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';
import { PART_SLOTS } from './fortress-look.js';
import { BONES, B, LENSES, JARS, NEEDLES, crownSteps, makeBones, strings, SLICES, sliceAt, MIDR } from './crown-shape.js';

export const WARM = 'vec3(1.0, 0.60, 0.25)', COLD = 'vec3(0.62, 0.84, 1.12)';
const VERT = `#include <common>
  attribute vec4 aLook; attribute vec3 aWho; uniform vec4 uBone[${BONES * 3}]; uniform vec2 uJar[${JARS}]; varying vec4 vLook; varying vec3 vWho; varying vec3 vOwn;`;
const PLACE = `vec3 own9, face9; vWho = aWho; vLook = aLook; vOwn = position;
  { int i = int(aWho.x + 0.5) * 3; vec4 p = vec4(position, 1.0);
    if (aLook.x > 5.5 && aLook.x < 6.5) {          // (a lid that has come off: up, out and over, and gone in four seconds)
      float t = uJar[int(aWho.z + 0.5)].y; if (t >= 0.0) { vec3 mid = vec3(0.0); float w = aWho.z / ${JARS.toFixed(1)} * 6.28319; vec3 o = vec3(sin(w), 0.0, -cos(w)); vec3 c = o * 60.0 + vec3(0.0, 20.0, 0.0); vec3 q = p.xyz - c; float a = t * 5.0, s = sin(a), k = cos(a); q = vec3(q.x, q.y * k - q.z * s, q.y * s + q.z * k) * (1.0 - smoothstep(3.0, 4.2, t)); p.xyz = c + q + o * 75.0 * t + vec3(0.0, 40.0 * t - 24.0 * t * t, 0.0); } }
    own9 = vec3(dot(uBone[i], p), dot(uBone[i + 1], p), dot(uBone[i + 2], p)); face9 = vec3(dot(uBone[i].xyz, normal), dot(uBone[i + 1].xyz, normal), dot(uBone[i + 2].xyz, normal)); }
  objectNormal = face9;`;
const FRAG = `
  if (vFarWorld.y < 0.0) discard;          // (the sea is not in the picture's depth: what is under it is left out here)
  vec3 glow9 = vec3(0.0); float rough9 = 0.42, bare9 = 1.0;
  { int kind = int(vLook.x + 0.5), tag = int(vWho.y + 0.5); vec2 uv = vLook.yz; float pm = max(length(dFdx(vOwn)), length(dFdy(vOwn))) + 1e-4, now = uGlow.w, ex = vWho.z, cold = uGlow.x, full = uGlow.y;
    float life = tag > 0 ? uLife[tag] : 1.0; vec4 a = texture2D(uGrit, uv * 0.0057 + vOwn.xz * 0.0013), b = texture2D(uGrit, uv * 0.031 + 0.6), c = texture2D(uGrit, uv * 0.17 + 0.1), d = texture2D(uGrit, vec2(uv.x * 0.043, uv.y * 0.0051) + 0.2); float fine = 1.0 - smoothstep(0.6, 2.4, pm);
    vec3 iron = vec3(0.0150, 0.0165, 0.0205) * (0.5 + 1.0 * a.r) * (0.7 + 0.6 * c.g); float wet = smoothstep(0.40, 0.66, d.r * 0.6 + b.g * 0.4); rough9 = mix(0.52, 0.20, wet); iron *= 1.0 - 0.35 * wet;
    if (kind == 0 || kind == 6) {
      // plates, laid like scales of slate, their edges eaten; ribs of shadow between; a grey bloom where the rain runs off
      float row = floor(uv.y / 5.6), cx = uv.x / 8.4 + 0.5 * mod(row, 2.0); vec2 id = vec2(floor(cx), row), q = vec2(fract(cx), fract(uv.y / 5.6)), e = min(q, 1.0 - q) * vec2(8.4, 5.6); float edge = min(e.x, e.y + 1.2 * (0.5 - abs(q.x - 0.5))), one = rnd9(id);
      iron *= 0.70 + 0.65 * one; iron *= 1.0 - 0.75 * fine * (1.0 - smoothstep(0.08, 0.20 + pm, edge)); iron *= 1.0 + 0.7 * fine * smoothstep(0.20, 0.32, edge) * (1.0 - smoothstep(0.4, 0.7 + pm, edge)); iron = mix(iron, vec3(0.045, 0.052, 0.060) * (0.5 + c.r), 0.5 * smoothstep(0.56, 0.80, d.g)); rough9 += 0.18 * (one - 0.5);
      if (kind == 6) { vec2 J = uJar[int(ex + 0.5)]; float s = smoothstep(3.0, 0.0, uv.y) + 0.35 * (1.0 - smoothstep(0.0, 0.05, abs(b.r - 0.5))); glow9 += ${WARM} * s * J.x * (0.35 + 0.65 * uHeart.x) * (0.30 + 0.55 * uHeart.y * (1.0 - step(0.0, J.y))); iron *= 1.8; }
    } else if (kind == 1) {
      // dark glass between thin bars, and something pale that moves behind it, slowly
      vec2 w = uv / vec2(6.2, 9.0), i = floor(w), q = (fract(w) - 0.5) * vec2(6.2, 9.0); float bar = min(3.1 - abs(q.x), 4.5 - abs(q.y)), pane = smoothstep(0.16, 0.30 + pm, bar), room = rnd9(i + 3.0); iron = mix(iron, vec3(0.006, 0.008, 0.011), pane); rough9 = mix(rough9, 0.07 + 0.05 * room, pane * fine); float n = texture2D(uGrit, uv * vec2(0.004, 0.011) + vec2(now * 0.004, 0.0)).r; glow9 += ${COLD} * cold * mix(0.03, pane, fine) * (0.018 + 0.10 * smoothstep(0.55, 0.75, n) * room) + ${WARM} * full * pane * 0.10 * smoothstep(0.5, 0.75, n);
    } else if (kind == 2) {
      // a gallery: arch beside arch, a lamp hung in every second one, and a slow wave of light that goes round the whole ring
      vec2 w = uv / vec2(6.6, 23.0); w.y = fract(w.y); float i = floor(w.x), x = (fract(w.x) - 0.5) * 6.6, y = uv.y, room = rnd9(vec2(i, 7.0)), arch = max(abs(x) - 2.3, 0.0), wave = 0.62 + 0.38 * sin(now * 0.42 - uv.x * 0.0050); float open = 1.0 - smoothstep(0.0, 0.25 + pm, arch); iron = mix(iron * 1.3, vec3(0.004), open * fine);
      float lamp = exp(-dot(vec2(x, (w.y - 0.55) * 23.0), vec2(x, (w.y - 0.55) * 23.0)) / 3.2), on = step(0.40, room) * (0.45 + 0.55 * fract(room * 17.0)); float near = lamp * on * 6.0 + open * on * 0.16; glow9 += ${COLD} * cold * wave * mix(near, 0.24, smoothstep(0.9, 3.2, pm)) + ${WARM} * full * open * 0.12; void0(y);
    } else if (kind == 3) {
      // the walls of a spire: tall lancets, few of them lit; stone ribs between
      vec2 w = uv / vec2(4.9, 15.0), i = floor(w), q = (fract(w) - 0.5) * vec2(4.9, 15.0); float room = rnd9(i + ex * 91.0), dq = max(abs(q.x) - 0.85, max(-4.6 - q.y, q.y > 2.6 ? length(vec2(q.x, (q.y - 2.6) * 0.62)) - 0.85 : -9.0)), pane = clamp(0.5 - dq / (pm + 0.05), 0.0, 1.0), far = smoothstep(0.7, 2.6, pm), rib = smoothstep(1.4, 2.2, abs(q.x)); iron *= 0.65 + 0.9 * rib * fine; iron = mix(iron, vec3(0.005, 0.006, 0.008), pane * (1.0 - far)); rough9 = mix(rough9, 0.10, pane * (1.0 - far));
      glow9 += mix(${COLD}, vec3(0.86, 0.94, 1.0), fract(room * 7.0)) * cold * mix(pane * step(0.70, room) * (0.5 + 1.4 * fract(room * 31.0)), 0.016, far) * 1.5; if (tag > 0) glow9 += ${WARM} * full * 0.35 * mix(pane, 0.12, far);
    } else if (kind == 4) {
      // an eye: ring in ring of ground glass, and a light behind it that is not kind
      float r = clamp(uv.y / 21.0, 0.0, 1.0), out9 = 1.0 - r, on = uLens[int(ex + 0.5)], iris = 0.55 + 0.45 * sin(out9 * 46.0), ray = 0.6 + 0.4 * texture2D(uGrit, vec2(uv.x * 0.03, out9 * 0.3)).r; iron = vec3(0.004, 0.007, 0.012); rough9 = 0.05; float core = exp(-out9 * out9 * 9.0); glow9 += ${COLD} * (0.10 + 0.25 * core) * cold + mix(${COLD}, vec3(1.0), core) * on * (0.7 * iris * ray + 6.5 * core); if (life < 0.5) { float k = 1.0 - smoothstep(0.0, 0.06, abs(b.r - 0.5)); glow9 = vec3(0.0); iron = vec3(0.012) + 0.05 * k; rough9 = 0.4; } else if (life > 1.0) glow9 += vec3(1.6, 0.9, 0.6);
    } else if (kind == 5) {
      // a jar: a whole city's evening behind glass. Streets below, towers over them, every window as it was the night it was taken
      vec2 J = uJar[int(ex + 0.5)]; float col = floor(uv.x / 2.3), hi = 6.0 + 34.0 * pow(rnd9(vec2(col, ex * 3.1)), 1.7), col2 = floor(uv.x / 3.7 + 0.4), hi2 = 12.0 + 40.0 * pow(rnd9(vec2(col2, ex * 5.3 + 2.0)), 1.5), y = uv.y; vec2 w = uv / vec2(0.62, 1.05), i = floor(w), q = fract(w); float pane = step(0.22, q.x) * step(q.x, 0.80) * step(0.25, q.y) * step(q.y, 0.78), far = smoothstep(0.18, 0.75, pm), lit = step(0.38, rnd9(i + ex * 7.0)); float tower = step(y, hi), back = step(y, hi2) * (1.0 - tower);
      vec3 tint = mix(${WARM}, vec3(1.0, 0.80, 0.52), rnd9(i * 1.7)); vec3 town = tint * (tower * mix(pane * lit * 2.6, 0.62, far) + back * mix(pane * lit, 0.25, far) * 0.55) + ${WARM} * (1.1 * exp(-y * 0.16) + 0.20 * exp(-y * 0.03)); float glass = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      iron = vec3(0.006, 0.008, 0.010); rough9 = 0.04; glow9 += town * J.x * 0.52 * (0.94 + 0.06 * sin(now * 1.3 + ex * 2.0)) + ${WARM} * J.x * 0.16 * glass * glass + ${COLD} * 0.05 * glass * glass * glass; bare9 = 0.4;
    } else if (kind == 7) {
      // where what it has drunk runs: seams in the iron, gold, moving toward the middle
      float s = abs(fract(uv.y / 6.0) - 0.5) * 6.0, n = texture2D(uGrit, vec2(uv.x * 0.0045 - now * 0.05, floor(uv.y / 6.0) * 0.17)).r, seam = 1.0 - smoothstep(0.35, 0.75 + pm, abs(s - 1.5)); iron *= 0.8; glow9 += ${WARM} * full * mix(seam, 0.09, smoothstep(1.0, 4.0, pm)) * (0.25 + 3.2 * smoothstep(0.50, 0.72, n)); glow9 += ${COLD} * cold * 0.06 * seam;
    } else if (kind == 9) {
      float r = clamp(uv.y / 100.0, 0.0, 1.0), n = texture2D(uGrit, vec2(uv.x * 0.008, uv.y * 0.012 + now * 0.35)).r; iron = vec3(0.01); glow9 += ${COLD} * (0.05 + uGlow.z * (0.6 + 1.6 * n) * (0.5 + 1.8 * r)) * (0.75 + 0.25 * sin(uv.y * 0.9)) + ${WARM} * full * 0.10;
    } else if (kind == 10) {
      // the inside of the room: ruled like a ledger, line under line
      float line = 1.0 - smoothstep(0.05, 0.12 + pm, abs(fract(uv.y / 2.2) - 0.5) * 2.2), word = step(0.35, rnd9(floor(vec2(uv.x / 0.9, uv.y / 2.2)))) * step(0.30, rnd9(vec2(floor(uv.x / 14.0), floor(uv.y / 2.2)))); iron *= 0.9; rough9 = 0.22; glow9 += ${WARM} * (0.05 + 0.5 * line * word * (1.0 - smoothstep(0.3, 1.2, pm))) * uHeart.x * 0.55; iron += ${WARM} * 0.02 * uHeart.x;
    }
    if (tag > 0 && tag <= ${NEEDLES} && life > 1.0) glow9 += vec3(0.9, 0.42, 0.16) * (life - 1.0) * 0.6;
    if (life < 0.5 && kind != 4) { iron *= 0.6; glow9 *= 0.15; }
    diffuseColor.rgb = iron * vLook.w; glow9 *= uHeart.z; { float f9 = (1.0 - smoothstep(2.0, 16.0 + 14.0 * b.r, vFarWorld.y)) * smoothstep(0.35, 0.65, c.r * 0.5 + b.g * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55), f9 * 0.8); rough9 = mix(rough9, 0.9, f9); }
  }`;
// the city under it lights it from below, warm, the less the more of it is dark; and its edges take the light of the air behind
const LIGHT = `
  { vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float under = 0.5 - 0.5 * N.y, low = exp(-max(vFarWorld.y - 250.0, 0.0) / 900.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.66, 0.38) * uCity.x * (0.25 + 0.75 * low) * (0.05 + 1.9 * under * under);
    float edge = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += (uHaze * 0.30 + vec3(0.006, 0.008, 0.011)) * edge * edge * edge * bare9 * uCity.y; totalEmissiveRadiance += glow9; }`;
// (inside its cloud it comes out of the grey like a wreck out of the sea)
const MIST = `{ float dm = length(vFarWorld - cameraPosition); gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist.rgb, 1.0 - exp(-pow(dm * uMist.w, 1.6))); }
        #include <dithering_fragment>`;

export function crownMaterial(far, U) {
  const mat = withFar(new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.35, side: THREE.FrontSide }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\n' + PLACE).replace('#include <begin_vertex>', 'vec3 transformed = own9;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLook; varying vec3 vWho; varying vec3 vOwn; uniform float uLife[${PART_SLOTS}]; uniform float uLens[${LENSES}]; uniform vec2 uJar[${JARS}]; uniform vec4 uGlow, uHeart, uCity, uMist; uniform float uThin9; uniform sampler2D uGrit;\nfloat rnd9(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nvoid void0(float x) {}`)
      .replace('#include <color_fragment>', FRAG).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(rough9, 0.05, 1.0);').replace('#include <emissivemap_fragment>', LIGHT)
      .replace('airLeft(uHazeB * dist', 'airLeft(uHazeB * uThin9 * dist').replace(', cloudInFront(dist));', ', cloudInFront(dist) * mix(1.0, uThin9, smoothstep(700.0, 2600.0, dist)));').replace('#include <dithering_fragment>', MIST)
      // (it is the blackest thing in any sky: it gives back a third of what is about it, and the wet on it a little more)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= 0.34; reflectedLight.indirectSpecular *= 0.42; reflectedLight.directDiffuse *= 0.8;');
  };
  mat.customProgramCacheKey = () => 'far-crown'; return mat;
}

// The strings. aFrom: xyz, a number of its own; aTo: xyz, kind (0 the harp, 1 + k the cables of needle k); aCut: seconds of the ship's clock at which he flew through it (-1: whole)
const STRING_V = `attribute vec4 aFrom, aTo; attribute float aCut; uniform vec4 uHead[${NEEDLES}]; uniform vec4 uGlow; uniform float uPixel; varying float vS, vA, vK, vN; varying vec3 vP; varying float vU;
  void main() { float s = position.y, kind = aTo.w, alive = 1.0; vec3 a = aFrom.xyz, b = aTo.xyz; float wide = 0.45, sag = 0.0, len; if (kind > 0.5) { vec4 h = uHead[int(kind - 0.5)]; b = h.xyz + aTo.xyz * vec3(1.0, 1.0, 1.0); wide = 1.5; len = distance(a, b); sag = h.w * len * 0.055; } else { len = distance(a, b); float slack = aCut >= 0.0 ? max(uGlow.w - aCut, 0.0) : 0.0; if (slack > 0.0) { alive = 1.0 - smoothstep(1.2, 3.0, slack); float w = (1.0 - s) * 0.0 + s; b = mix(b, a + vec3(0.0, -len * 0.55, 0.0), smoothstep(0.0, 1.6, slack)); sag = 26.0 * sin(slack * 9.0 + w * 9.0) * exp(-slack); } sag += 3.0; }
    vec3 p = mix(a, b, s); p.y -= sag * 4.0 * s * (1.0 - s); vec4 wp = modelMatrix * vec4(p, 1.0); vec3 way = normalize((modelMatrix * vec4(b - a, 0.0)).xyz), eye = cameraPosition - wp.xyz; float d = length(eye); vec3 side = normalize(cross(way, eye) + vec3(1e-5)); float least = d * uPixel * 0.75, w = max(wide, least); vA = alive * min(1.0, wide / w * 1.5 + 0.10); vS = position.x; vK = kind; vN = aFrom.w; vU = s; vP = wp.xyz + side * position.x * w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const STRING_F = `precision highp float; uniform vec3 uHaze; uniform float uHazeB, uPull[${NEEDLES}]; uniform vec4 uGlow, uHeart, uMist; varying float vS, vA, vK, vN, vU; varying vec3 vP;\n${AIR_GLSL}${FAR_PARS}
  void main() { if (vP.y < 0.0) discard; float r = abs(vS), body = 1.0 - smoothstep(0.55, 1.0, r), now = uGlow.w; if (vA < 0.01) discard; vec3 c = vec3(0.010, 0.012, 0.015) + vec3(0.05, 0.06, 0.075) * exp(-pow((vS + 0.35) * 3.4, 2.0)); float run = 0.0;
    // (what runs along them: up out of the streets, and from the band to the middle, bead behind bead)
    if (vK > 0.5) { float k = uPull[int(vK - 0.5)], t = fract(vU * 7.0 + now * 1.15 + vN * 3.0); run = k * (0.10 + 1.5 * exp(-pow((t - 0.5) * 5.0, 2.0))); } else { float t = fract(vU * 2.2 - now * 0.22 + vN * 11.0); run = uGlow.y * (0.10 + 1.7 * exp(-pow((t - 0.5) * 9.0, 2.0)) * step(0.35, fract(vN * 7.0))); }
    c += ${WARM} * run * 1.4 * uHeart.z; float d = length(vP - cameraPosition); c = mix(uHaze, c, airLeft(uHazeB * d * airShare(cameraPosition.y, vP.y), d)); c = mix(c, uMist.rgb, 1.0 - exp(-pow(d * uMist.w, 1.6))); float a = body * vA * (1.0 - 0.7 * cloudInFront(d)); gl_FragColor = vec4(c * a, a * (1.0 - 0.55 * clamp(run, 0.0, 1.0))); }`;

const _f = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fs = new THREE.Sphere(), v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export class CrownMeshes {
  constructor(far) {
    // glow: [its cold lamps, how much stolen light runs in it, the mouth, the time]; heart: [how bright the jars light their room, how hot the lids are, everything at once (0: dead)]; city: [the light from below, its edges]; mist: [colour, how thick (1 / metres)]
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.bones = makeBones(); this.glow = v4(1, 0.2, 0, 0); this.heart = v4(0.6, 0, 1, 0); this.city = v4(1, 1, 0, 0); this.mist = v4(0, 0, 0, 0); this.thin = { value: 0.55 }; this.pixel = { value: 0.002 };
    this.lens = { value: new Float32Array(LENSES) }; this.jar = { value: Array.from({ length: JARS }, (_, k) => new THREE.Vector2(k < JARS - 1 ? 1 : 0, -1)) }; this.head = { value: Array.from({ length: NEEDLES }, () => new THREE.Vector4()) }; this.pull = { value: new Float32Array(NEEDLES) };
    const rows = this.rows = Array.from({ length: BONES * 3 }, () => new THREE.Vector4()), grit = far?.uGrit ?? { value: null }; const U = this.uniforms = { uBone: { value: rows }, uLife: this.life, uLens: this.lens, uJar: this.jar, uGlow: this.glow, uHeart: this.heart, uCity: this.city, uMist: this.mist, uThin9: this.thin, uGrit: grit };
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aLook', 4], ['aWho', 3]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); this.mat = crownMaterial(far, U);
    const one = name => { const m = new THREE.Mesh(speck, this.mat); m.name = name; m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; }; this.hull = one('crown'); this.arc = one('crown-arc'); this.mid = one('crown-room'); this.simple = one('crown-far');          // (hull and arc: the pieces of the ring that are in the picture, in one run or in two)
    const g = new THREE.InstancedBufferGeometry(), N = 8, P = [], ix = []; for (let i = 0; i <= N; i++) { P.push(-1, i / N, 0, 1, i / N, 0); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix); const [A, C] = strings(); this.nStrings = A.length / 4; g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aTo', new THREE.InstancedBufferAttribute(C, 4)); this.cut = new THREE.InstancedBufferAttribute(new Float32Array(this.nStrings).fill(-1), 1); g.setAttribute('aCut', this.cut); g.instanceCount = this.nStrings;
    this.stringMat = new THREE.ShaderMaterial({ name: 'crown-strings', uniforms: { uHead: this.head, uPull: this.pull, uGlow: this.glow, uHeart: this.heart, uMist: this.mist, uPixel: this.pixel, uHaze: far.uHaze, uHazeB: far.uHazeB, uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes }, vertexShader: STRING_V, fragmentShader: STRING_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.strings = new THREE.Mesh(g, this.stringMat); Object.assign(this.strings, { name: 'crown-strings', visible: false, matrixAutoUpdate: false, matrixWorldAutoUpdate: false, frustumCulled: false, renderOrder: 3 });
    this.all = [this.hull, this.arc, this.mid, this.simple, this.strings]; this.near = false; this.farBuilt = false;
  }
  *farAhead() { if (this.farBuilt) return; const g = yield* crownSteps(true); this.simple.geometry = g; this.farBuilt = true; yield; }
  *ahead() { yield* this.farAhead(); if (this.near) return; const g = yield* crownSteps(false); this.marks = g.userData.marks; const like = () => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); return o; }; this.hull.geometry = g; this.arc.geometry = like(); this.mid.geometry = like(); this.near = true; yield; }
  build(near = true) { for (const _ of near ? this.ahead() : this.farAhead()) void _; }
  hide() { for (const m of this.all) m.visible = false; }
  seen(camera, at, r = 1150) { if (!camera?.projectionMatrix) return true; _f.setFromProjectionMatrix(_fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); _fs.center.copy(at); _fs.radius = r; return _f.intersectsSphere(_fs); }
  // body: a Matrix4 (where its middle is, how it is turned and leans); near: in full
  draw(body, near, camera, tall = 390) {
    const R = this.rows, M = this.bones; for (let i = 0; i < BONES; i++) { const e = M[i].elements; R[i * 3].set(e[0], e[4], e[8], e[12]); R[i * 3 + 1].set(e[1], e[5], e[9], e[13]); R[i * 3 + 2].set(e[2], e[6], e[10], e[14]); }
    for (let k = 0; k < NEEDLES; k++) { const e = M[B.needle + k].elements, h = this.head.value[k]; h.set(e[12], e[13], e[14], h.w); } near &&= this.near; this.pixel.value = 2 * Math.tan((camera?.fov ?? 50) * Math.PI / 360) / tall;
    if (near) this._cut(body, camera); else this.hull.visible = this.arc.visible = this.mid.visible = false; this.simple.visible = !near && this.farBuilt; this.strings.visible = near || this.farBuilt; for (const m of this.all) if (m.visible) m.matrixWorld.copy(body);
  }
  // which of the twelve pieces round the ring the eye can see: drawn in one run, or in two where the run goes over the end of the list
  _cut(body, camera) {
    const M = this.marks, on = this.on9 ??= new Array(SLICES).fill(true); let all = !camera?.projectionMatrix, n = 0; if (!all) { _f.setFromProjectionMatrix(_fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (let k = 0; k < SLICES; k++) { const w = sliceAt(k); _fs.center.set(Math.sin(w) * MIDR, 0, -Math.cos(w) * MIDR).applyMatrix4(body); _fs.radius = 345; on[k] = !!this.loose?.[k] || _f.intersectsSphere(_fs); if (on[k]) n++; } }
    // (the Needles, wherever they are, and what is in the middle)
    { let nee = all, room = all; if (!all) { _fs.center.set(0, 90, 0).applyMatrix4(body); _fs.radius = 280; room = _f.intersectsSphere(_fs); for (let k = 0; k < NEEDLES && !nee; k++) { const h = this.head.value[k]; _fs.center.set(h.x, h.y - 125, h.z).applyMatrix4(body); _fs.radius = 150; nee = _f.intersectsSphere(_fs); } } const a = nee ? M[SLICES] : M[SLICES + 1], b = room ? M[SLICES + 2] : M[SLICES + 1]; this.mid.visible = b > a; if (b > a) this.mid.geometry.setDrawRange(a, b - a); }
    if (all || n === SLICES) { this.hull.geometry.setDrawRange(0, M[SLICES]); this.hull.visible = true; this.arc.visible = false; return; } if (!n) { this.hull.visible = this.arc.visible = false; return; }
    // (the longest gap is left out; short ones inside the run are drawn along)
    let from = 0, most = 0; for (let k = 0; k < SLICES; k++) { if (on[k]) continue; let l = 0; while (l < SLICES && !on[(k + l) % SLICES]) l++; if (l > most) { most = l; from = k; } } const a = (from + most) % SLICES, len = SLICES - most, b = a + len; this.hull.geometry.setDrawRange(M[a], M[Math.min(b, SLICES)] - M[a]); this.hull.visible = true; this.arc.visible = b > SLICES; if (b > SLICES) this.arc.geometry.setDrawRange(0, M[b - SLICES]);
  }
  // he has flown through string i; or all of them are whole again
  snap(i, now) { if (this.cut.array[i] >= 0) return false; this.cut.array[i] = now; this.cut.needsUpdate = true; return true; }
  mend() { this.cut.array.fill(-1); this.cut.needsUpdate = true; }
  gone() { for (const m of this.all) { m.parent?.remove(m); m.geometry.dispose(); } this.mat.dispose(); this.stringMat.dispose(); }
}
