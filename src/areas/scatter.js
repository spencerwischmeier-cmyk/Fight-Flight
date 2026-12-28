// Small things by the thousand on a great land: bushes, stones, palms, tufts (AREA.scatter: { kind, per, where, size, colour?, reach? }). The chip lays them itself: round the eye lies a net of cells, and each cell
// throws the same dice every time (where in it, how large, whether at all: the picture `grows` says how thickly they lie there), and asks the land's own sum how high the ground is. The script says which patches of cells are in the picture:
// nothing is written, nothing is sent, and nothing is made while he flies. Each kind is two draws: the things, and the dark they throw on the ground. Out to `reach` metres they grow out of the ground; farther off the land's own
// shader has them as specks (land-shader.js, SPECKS).
import * as THREE from 'three';
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN, DAY_SHADE } from '../land-worn.js';
import { BIG_PARS } from '../moment.js';
import { HEIGHTS_GLSL } from './heights.js';

// a kind: its shape, its size over its width, its colour (linear), how much of the sun comes through it
export const SHAPES = {
  bush: { form: 'puff', high: 0.85, colour: [0.092, 0.088, 0.040], thin: 0.35, reach: 700 },
  tuft: { form: 'puff', high: 0.7, colour: [0.24, 0.19, 0.085], thin: 0.5, reach: 380 },
  stone: { form: 'stone', high: 0.62, colour: null, thin: 0, reach: 620 },      // (no colour of its own: the bare rock's)
  palm: { form: 'palm', high: 1, colour: [0.060, 0.082, 0.026], thin: 0.4, reach: 1500 },
  tree: { form: 'puff', high: 1.15, colour: [0.034, 0.056, 0.016], thin: 0.4, reach: 1500 },
};

const TILES = 120, SIDE = 6;                 // patches in the picture at most; cells a side of one
const HEAD = `#define TILES ${TILES}
` + /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform vec3 uEye; uniform vec4 uCells, uTiles[TILES / 2];      // (uCells.z: metres to a cell. uTiles: the first cells, east and south, of the patches of 6 by 6 that are in the picture, two to each)
uniform vec4 uSize; uniform float uWhich, uHalf, uHigh, uReachOut;
uniform sampler2D uGrows, uShade, uOpen, uWeather, uSkyLut, uNoise;
uniform vec3 uDrift, uSunDir, uSunLow, uSunHigh, uAmbSky; uniform vec2 uSunAz; uniform float uShadeLow, uSunK, uHazeB, uTime;
${CLOUD_SUN}${HEIGHTS_GLSL}${AIR_GLSL}${BIG_PARS}
vec3 skyLow(vec2 d, float e) { float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989; return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
uvec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 throwOf(ivec2 c, int k) { return vec3(dice(uvec3(uint(c.x + 32768), uint(c.y + 32768), uint(k))) & 65535u) / 65535.0; }
// whether anything stands in this cell; where, how wide, and three more throws
bool stands(out vec2 at, out float wide, out vec3 own) {
  int patch1 = gl_InstanceID / 36, in1 = gl_InstanceID % 36; vec4 two = uTiles[patch1 / 2]; ivec2 c = ivec2((patch1 & 1) == 0 ? two.xy : two.zw) + ivec2(in1 % 6, in1 / 6); int dice1 = (int(uWhich) + (uSize.z > 0.5 ? 4 : 0)) * 2; vec3 a = throwOf(c, dice1); own = throwOf(c, dice1 + 1);
  at = (vec2(c) + 0.08 + 0.84 * a.xy) * uCells.z; if (max(abs(at.x), abs(at.y)) > uHalf - 700.0) return false;
  vec2 d = at - uEye.xz; float far = length(vec3(d, uEye.y)); if (far > uReachOut || dot(d, vec2(-viewMatrix[0][2], -viewMatrix[2][2])) < -30.0 - abs(uEye.y)) return false;
  vec4 g = textureLod(uGrows, at / (2.0 * uHalf) + 0.5, 0.0); if (a.z >= g[int(uWhich)]) return false;
  wide = mix(uSize.x, uSize.y, own.x * own.x) * smoothstep(1.0, 0.82, far / uReachOut); return wide > 0.02;
}
`;
const BODY_VERT = HEAD + /* glsl */`
varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vOwn; varying vec2 vUv; varying float vTone;
void main() {
  vec2 at; float wide; vec3 own; if (!stands(at, wide, own)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float ground = landAt(at), high = wide * uHigh * (0.8 + 0.4 * own.y); vec3 foot = vec3(at.x - uEye.x, ground - cameraPosition.y, at.y - uEye.z), from;
#ifdef STONE
  float turn = own.z * 6.2832, c = cos(turn), s = sin(turn); vec3 q = position * (0.78 + 0.44 * fract(own.yzx * 7.3 + position.zxy * 3.1)); q.xz *= vec2(1.0, 0.62 + 0.5 * own.y);
  from = foot + vec3((c * q.x - s * q.z) * wide * 0.5, (q.y * 0.5 + 0.30) * high, (s * q.x + c * q.z) * wide * 0.5); vUv = q.xz;
#else
  // (a card that faces the eye, and leans back for whoever looks down on it)
  vec3 in1 = normalize(foot), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(right, in1), 0.75 * smoothstep(0.10, 0.80, -in1.y)));
  from = foot + right * position.x * wide * 0.62 + up * (position.y * 0.5 + 0.42) * high; vUv = position.xy;
#endif
  vFrom = from; vOwn = own; vec3 w = cameraPosition + from; float dist = length(from); vec2 uv = at / (2.0 * uHalf) + 0.5; float open = textureLod(uOpen, uv, 0.0).r, sun = clamp((textureLod(uShade, uv, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0) * cloudSun(w.xz); if (uBigAt.w > 0.0) sun *= bigShade(w, uSunDir).x;
  vLit = mix(uSunLow, uSunHigh, clamp(ground / 1400.0, 0.0, 1.0)) * (uSunK * sun * 0.3183); vAmb = uAmbSky * (1.5 * mix(0.45, 1.0, open)) + vLit * 0.16 * max(uSunDir.y, 0.0); vTone = 0.72 + 0.56 * own.z;
  float haze = uHazeB * airShare(cameraPosition.y, ground); vLeft = airLeft(haze * dist, thinAir(dist, cameraPosition.y)); vAir = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const BODY_FRAG = /* glsl */`
precision highp float; uniform sampler2D uNoise, uCloudTex; uniform vec3 uSunDir, uColour; uniform vec2 uVeilRes; uniform float uThin, uCloudLow;
varying vec3 vFrom, vLit, vAmb, vLeft, vAir, vOwn; varying vec2 vUv; varying float vTone;
void main() {
  vec3 alb = uColour * vTone, col;
#ifdef STONE
  vec3 N = normalize(cross(dFdx(vFrom), dFdy(vFrom))); if (dot(N, vFrom) > 0.0) N = -N; float n = texture2D(uNoise, vUv * 0.21 + vOwn.xy).g; alb *= 0.72 + 0.56 * n;
  col = alb * (vLit * max(dot(N, uSunDir), 0.0) + vAmb * (0.62 + 0.38 * N.y));
#else
  // (leaves in bunches: a round of them with torn edges, light where it faces the sun, dark in its middle and underneath)
  float a = texture2D(uNoise, vUv * 0.055 + vOwn.xy).g, b = texture2D(uNoise, vUv * 0.17 + vOwn.yz).g, r = length(vUv * vec2(1.0, 1.0 - 0.10 * vUv.y)) + 1.30 * (a - 0.5) + 0.75 * (b - 0.5); if (r > 0.80) discard;
  vec3 in1 = normalize(vFrom), right = normalize(vec3(-in1.z, 0.0, in1.x) + 1e-5), up = cross(right, in1), N = normalize(right * vUv.x + up * (vUv.y + 0.25) - in1 * 0.7 + (vec3(a, b, a) - 0.5) * 1.2);
  float lit = max(dot(N, uSunDir), 0.0) * (1.0 - uThin) + uThin * 0.5; alb *= 0.45 + 1.1 * b; col = alb * (vLit * lit * (0.55 + 0.45 * smoothstep(-0.8, 0.3, vUv.y)) * 1.5 + vAmb * (0.45 + 0.55 * smoothstep(-0.9, 0.6, vUv.y)));
#endif
  col = mix(vAir, col, vLeft);
  if (cameraPosition.y > uCloudLow) { vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * cl.a + cl.rgb; }
  gl_FragColor = vec4(col, 1.0);
}`;
// ...and the dark beside each: a soft patch on the ground, drawn out away from a low sun
const DARK_VERT = HEAD + /* glsl */`
varying vec2 vUv; varying float vDark;
void main() {
  vec2 at; float wide; vec3 own; if (!stands(at, wide, own)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float sun = clamp((textureLod(uShade, at / (2.0 * uHalf) + 0.5, 0.0).r - 0.50196) / 0.03 + 0.5, 0.0, 1.0) * cloudSun(at + 32768.0) * smoothstep(0.02, 0.12, uSunDir.y);
  vec2 way = -uSunDir.xz / max(length(uSunDir.xz), 1e-3), side = vec2(-way.y, way.x); float run = min(wide * uHigh * length(uSunDir.xz) / max(uSunDir.y, 0.03), wide * 5.0) * sun; vec2 p = side * position.x * wide * 0.62 + way * (position.y * (0.60 * wide + 0.5 * run) + 0.5 * run);
  float h = landAt(at + p); vec3 from = vec3(at.x + p.x - uEye.x, h - cameraPosition.y, at.y + p.y - uEye.z); from *= 0.985; vUv = position.xy; float dist = length(from);
  vDark = mix(0.40, 0.72, sun) * airLeft(uHazeB * airShare(cameraPosition.y, h) * dist, thinAir(dist, cameraPosition.y)).g;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
}`;
const DARK_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; varying float vDark;
void main() { float d = 1.0 - smoothstep(0.35, 1.0, length(vUv)); if (d <= 0.0) discard; gl_FragColor = vec4(vec3(1.0 - vDark * d), 1.0); }`;

export class Scatter {
  constructor(land) {
    this.land = land; this.kinds = []; const A = land.A, list = (A.scatter ?? []).slice(0, 4), stone = A.grounds.find(g => g.picture === 'rock' || g.picture === 'crag')?.colour ?? [0.2, 0.18, 0.16];
    // (and between those the country speaks of, near the eye, half as many metres apart, the small ones: of every bush there are three little ones, of every stone a handful of cobbles)
    const lay = (s, k, S, per, size, reach0, near) => {
      const colour = s.colour ?? S.colour ?? stone.map(v => v * 0.92 + 0.01), n = Math.min(66, Math.ceil(2 * reach0 / per)), reach = n * per / 2 - per;
      const cells = { value: new THREE.Vector4(0, 0, per, n) }, tiles = { value: Array.from({ length: TILES / 2 }, () => new THREE.Vector4()) }, u = { ...land.u, uGrows: { value: land.T.grows }, uCells: cells, uTiles: tiles, uSize: { value: new THREE.Vector4(size[0], size[1], near ? 1 : 0, 0) }, uWhich: { value: k }, uHigh: { value: S.high }, uReachOut: { value: reach }, uColour: { value: new THREE.Vector3(...colour) }, uThin: { value: S.thin } };
      const look = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...more }), stony = S.form === 'stone', tag = near ? ' small' : '';
      const body = this._mesh(stony ? stoneShape() : card(), 0, look(BODY_VERT, BODY_FRAG, { name: 'small things', defines: stony ? { STONE: 1 } : {}, blending: THREE.NoBlending, side: THREE.DoubleSide }), s.kind + tag, 800 + k);
      const dark = this._mesh(card(), 0, look(DARK_VERT, DARK_FRAG, { name: 'their dark', depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), s.kind + tag + ' dark', 910);
      this.kinds.push({ body, dark, tiles: tiles.value, per, reach, near, level: 1 + Math.max(0, Math.ceil(Math.log2(per * SIDE / 160))) });
    };
    list.forEach((s, k) => {
      const S = { ...(SHAPES[s.kind] ?? SHAPES.bush), ...(s.reach ? { reach: s.reach } : {}) }, size = s.size ?? [1, 2]; lay(s, k, S, s.per, size, S.reach, false);
      if (S.form !== 'palm' && s.per > 8) lay(s, k, S, s.per * 0.42, [size[0] * 0.45, size[0] + (size[1] - size[0]) * 0.18], S.reach * 0.5, true);
    });
  }
  _mesh(g, count, material, name, order) { g.instanceCount = count; const m = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.visible = false; this.land.group.add(m); return m; }
  see(ex, ez, up, thrift) {
    for (const k of this.kinds) {
      let n = 0; const s = k.per * SIDE, far = k.reach + s * 0.5, m = Math.ceil(far / s), i0 = Math.floor(ex / s), j0 = Math.floor(ez / s);
      // (the patches of cells that lie in the picture, the nearest rings first)
      if (up < k.reach * (thrift ? 0.5 : 0.92) && !(thrift && k.near)) for (let r = 0; r <= m && n < TILES; r++) for (let j = -r; j <= r && n < TILES; j++) for (let i = -r; i <= r && n < TILES; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) {
        const x = (i0 + i) * s, z = (j0 + j) * s, dx = Math.max(x - ex, ex - x - s, 0), dz = Math.max(z - ez, ez - z - s, 0); if (dx * dx + dz * dz > k.reach * k.reach || !this.land._seen(x, z, s, k.level)) continue;
        const t = k.tiles[n >> 1]; if (n++ & 1) { t.z = (i0 + i) * SIDE; t.w = (j0 + j) * SIDE; } else { t.x = (i0 + i) * SIDE; t.y = (j0 + j) * SIDE; }
      }
      k.body.visible = n > 0; k.dark.visible = n > 0 && !thrift; k.body.geometry.instanceCount = k.dark.geometry.instanceCount = n * SIDE * SIDE;
    }
  }
}
const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); return g; };
const stoneShape = () => { const s = new THREE.IcosahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry(), P = s.attributes.position, pos = [], at = new Map(), idx = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); let o = at.get(k); if (o === undefined) { at.set(k, o = pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(o); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); s.dispose(); return g; };
