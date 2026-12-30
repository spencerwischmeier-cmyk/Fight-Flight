// The ground round a gun site, a launcher, a radar or a tank farm (round 18): the track the lorries cut coming to it, the grass worn off about its pad, and the
// shade it throws over the field when the sun is low. Before, each stood on the turf as a toy does on a carpet: its shade stopped at its own earth, and nobody had ever driven there.
//
// One sheet for all of them, one draw, laid on the land at the height the land has there: a square of cells about each site and a strip that finds its own
// way out (from the gap at its back, over the easiest ground, never into the sea). Earth is laid over what is there, in the land's
// own light; shade only takes away from it, so grass, sand, snow and rock keep their grain. Built once a site, one a frame; drawn within REACH metres.
import * as THREE from 'three';
import { game } from './game.js';
import { MAX_SITES } from './weapon-data.js';
import { AIR_GLSL } from './air.js';
import { FAR_PARS } from './effects.js';
import { CLOUD_OVER } from './foe-worn.js';

const REACH = 3600, SIDE = 17, HALF = 58, ROAD = 34, STEP = 8, WIDE = 4.6, V = SIDE * SIDE + ROAD * 3, W = 65536;
export const PADS = { gun: [15, 15], missile: [16.5, 16.5], radar: [13.5, 13.5], fuel: [22.5, 18] };          // (half its pad, metres: `pad` in src/sites.js times SITE_SCALE)
const KINDS = Object.keys(PADS), DRUMS = 4;

const VERT = /* glsl */`
attribute vec4 aAt; attribute vec2 aLean; varying vec3 vUp; uniform vec4 uAt[${MAX_SITES}], uTurn[${MAX_SITES}]; varying vec3 vP; varying vec4 vOn; varying float vFar; flat varying vec4 vKind; varying vec3 vFarWorld; varying float vSunAt; uniform float uSunAt[${MAX_SITES}]; uniform vec3 uSunDir;
${CLOUD_OVER}
void main() {
  int i = int(aAt.w + 0.5); vUp = vec3(-aLean.x, 1.0, -aLean.y); vec4 S = uAt[i], T = uTurn[i]; vec3 w = S.xyz + position; vFarWorld = w; vSunAt = uSunAt[i] * cloudOver(w.xz, uSunDir);
  vP = vec3(position.x * T.x - position.z * T.y, position.y, position.x * T.y + position.z * T.x);      // (in the site's own frame, as src/sites.js has it: metres)
  vOn = vec4(aAt.xyz, S.w); vKind = vec4(T.zw, T.xy); vec4 v = viewMatrix * vec4(w, 1.0); float d = length(v.xyz); vFar = d;
  v.xyz *= 1.0 - (0.006 + 0.9 / max(d, 12.0));      // (a hair nearer the eye, at the same spot of the picture: it never fights the land for the pixel)
  gl_Position = S.w < -0.5 || d > ${REACH.toFixed(1)} + 200.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v;
}`;
const FRAG = /* glsl */`
varying vec3 vP, vUp; varying vec4 vOn; varying float vFar; flat varying vec4 vKind; varying vec3 vFarWorld; varying float vSunAt; uniform sampler2D uGrit; uniform vec4 uDrum[${KINDS.length * DRUMS}]; uniform vec2 uPad[${KINDS.length}];
uniform vec3 uSunDir, uSunLow, uAmbSky, uHaze; uniform float uAmbK, uSunK, uFillIn, uHazeB;
${AIR_GLSL}${FAR_PARS}
void main() {
  float cover = 0.0, dim = 1.0, px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz))), snow = max(vKind.y, 0.0), ash = max(-vKind.y, 0.0); vec2 at = vFarWorld.xz; vec3 earth = vec3(0.0);
  vec4 a = texture2D(uGrit, at * 0.021), b = texture2D(uGrit, at * 0.13 + 0.37);
  float rag = (a.r - 0.5) * 1.3 + (b.r - 0.5) * 0.7;
  vec3 dust = mix(vec3(0.225, 0.182, 0.122), vec3(0.44, 0.45, 0.47), snow) * (0.72 + 0.56 * b.g), mud = mix(vec3(0.092, 0.070, 0.047), vec3(0.24, 0.23, 0.22), snow) * (0.7 + 0.6 * a.a);      // (bare earth, and where wheels have broken it; churned snow)
  dust = mix(dust, vec3(0.021, 0.0195, 0.0185) * (0.6 + 0.8 * b.g), ash); mud = mix(mud, vec3(0.010, 0.0095, 0.0095) * (0.7 + 0.6 * a.a), ash);      // (cinders, trodden: act 6)
  if (vOn.z > 0.5) {      // the track: worn between, two ruts, and a strip of grass that is left in the middle
    float x = vOn.x + (a.g - 0.5) * 1.4, r = abs(x), e = 0.18 + px * 0.6, end = smoothstep(2.0, 80.0, vOn.y + (a.b - 0.5) * 40.0 * step(2.0, vOn.y));      // (it is lost in the grass by and by)
    float body = (1.0 - smoothstep(1.6 - px * 0.4, 2.5 + px * 0.6, r + rag * 1.6)) * (0.62 + 0.38 * smoothstep(0.35, 0.6, b.g)), mid = 1.0 - smoothstep(0.3, 0.62 + px, r + rag * 0.5), rut = (1.0 - smoothstep(0.24, 0.24 + e, abs(r - 1.02))) * (0.24 / (0.24 + px * 0.5)) * (0.45 + 0.55 * smoothstep(0.3, 0.55, a.a * 0.4 + b.g * 0.6));
    cover = max(body * (1.0 - 0.8 * mid), rut) * end; earth = mix(dust, mud, rut * 0.85);
  } else {
    int n = int(vKind.x + 0.5); vec2 pad = uPad[n]; vec2 o = abs(vP.xz) - pad; float off = length(max(o, 0.0)) + min(max(o.x, o.y), 0.0), rim = 1.0 - smoothstep(0.72, 1.0, max(abs(vOn.x), abs(vOn.y)));
    // the grass is worn off about the pad, most by the gap at its back, in tongues
    float use = 1.0 - smoothstep(4.0, 11.0 + 13.0 * smoothstep(-0.1, 1.0, normalize(vP.xz + 0.001).y), off + rag * 15.0);
    cover = use * (0.5 + 0.4 * smoothstep(0.3, 0.6, b.g)); earth = mix(dust, mud, smoothstep(0.50, 0.66, a.a * 0.5 + b.a * 0.5) * 0.8);
    // and what stands on it keeps the sun off the field behind it
    vec3 L = vec3(uSunDir.x * vKind.z - uSunDir.z * vKind.w, uSunDir.y, uSunDir.x * vKind.w + uSunDir.z * vKind.z);
    float level = max(length(L.xz), 1e-3), rise = max(L.y, 0.02) / level, hid = 0.0; vec2 to = L.xz / level;
    for (int i = 0; i < ${DRUMS}; i++) { vec4 c = uDrum[n * ${DRUMS} + i]; if (c.z <= 0.0) break;
      vec2 q = vP.xz - c.xy; float h = dot(q, to), by = sqrt(max(dot(q, q) - h * h, 0.0)), t = -h; if (t < 0.0) continue;
      float s = 0.25 + 0.012 * t + px * 0.6; hid = max(hid, (1.0 - smoothstep(c.z - s, c.z + s, by)) * smoothstep(-s, s, c.w * vOn.w - vP.y - t * rise)); }
    // (the earth wall and the pad's own edge: a low dark line on the side away from the sun)
    float wall = 1.8 - vP.y - max(off, 0.0) * rise * 1.1; hid = max(hid, smoothstep(0.0, 0.7, wall) * step(0.0, -dot(vP.xz, to)) * 0.8);
    dim = 1.0 - hid * smoothstep(2.6, 5.5, off) * rim; cover *= rim * smoothstep(1.8, 4.5, off) * (1.0 - 0.55 * ash);
  }
  // (the land's own sums for level ground, src/scenery.js: sun and sky)
  vec3 S = uSunLow * (uSunK * max(dot(normalize(vUp), uSunDir), 0.0) * 0.3183 * vSunAt), A = (uAmbSky * 2.6 + vec3(0.8, 0.95, 1.15) * uFillIn) * uAmbK + 1e-4;
  earth *= mix(0.55, 1.0, smoothstep(0.01, 0.16, dot(S, vec3(0.3333))));      // (by night and in deep shade bare earth stands out less: it is no paler than the grass)
  float left = dot((S * dim + A) / (S + A), vec3(0.3333)); vec3 air = airLeft(uHazeB * vFar * airShare(cameraPosition.y, vFarWorld.y), vFar);
  float see = (1.0 - cloudInFront(vFar)) * (1.0 - smoothstep(${(REACH * 0.6).toFixed(1)}, ${REACH.toFixed(1)}, vFar)); cover *= see; left = mix(1.0, left, see * air.g);
  gl_FragColor = vec4(mix(uHaze, earth * (S * dim + A), air) * cover, 1.0 - (1.0 - cover) * left);
}`;

// The land as it is DRAWN there: its mesh is triangles between points up to forty metres apart, and `heightAt` a smooth surface through the same points, so on a round hill a sheet
// laid by the one went in under the other for half its length. The higher of the fine mesh and of every other point of it (the land far off: landGeometry in src/scenery.js).
export function drawnHeight(H, x, z) {
  const h0 = H(x, z); let best = h0, s = null; for (const q of game.scenery?.islands ?? []) { const dx = x - q.x - W * Math.round((x - q.x) / W), dz = z - q.z - W * Math.round((z - q.z) / W); if (q.n && Math.abs(dx) < q.radius && Math.abs(dz) < q.radius) { s = { q, dx: dx + q.radius, dz: dz + q.radius }; break; } }
  if (!s) return h0;
  for (const step of [1, 2]) {
    const c = s.q.radius * 2 / s.q.n * step, i = Math.floor(s.dx / c), j = Math.floor(s.dz / c), u = s.dx / c - i, v = s.dz / c - j, at = (a, b) => H(x + (i + a) * c - s.dx, z + (j + b) * c - s.dz), A = at(0, 0), B = at(1, 0), C = at(0, 1), D = at(1, 1);
    const y = Math.abs(A - D) < Math.abs(B - C) ? (u > v ? A + (B - A) * u + (D - B) * v : A + (C - A) * v + (D - C) * u) : (u + v < 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v)); if (y > best) best = y;
  }
  return best;
}

export class SiteGround {
  // shade: what stands on each kind (`SHADE` in src/sites.js: drums [x, z, radius, top] in the model's metres), scale: the model's size
  constructor(far, noise, shade, scale) {
    const n = MAX_SITES * V, g = this.geo = new THREE.BufferGeometry(), idx = [], u = value => ({ value });
    this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 4); this.L = new Float32Array(n * 2);
    for (let s = 0; s < MAX_SITES; s++) {
      const o = s * V, r = o + SIDE * SIDE;
      for (let i = 0; i < SIDE - 1; i++) for (let j = 0; j < SIDE - 1; j++) { const a = o + i * SIDE + j; idx.push(a, a + SIDE, a + 1, a + 1, a + SIDE, a + SIDE + 1); }
      for (let i = 0; i < ROAD - 1; i++) for (let j = 0; j < 2; j++) { const a = r + i * 3 + j; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
      for (let v = 0; v < V; v++) this.A[(o + v) * 4 + 3] = s;
    }
    for (const [k, a, w] of [['position', this.P, 3], ['aAt', this.A, 4], ['aLean', this.L, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, w).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);      // (written again for every new site: said so, or src/spent.js lets go of them behind the title, and what is laid here later never reaches the chip)
    const drums = []; for (const k of KINDS) for (let i = 0; i < DRUMS; i++) { const d = shade[k][0][i]; drums.push(d ? new THREE.Vector4(d[0] * scale, d[1] * scale, d[2] * scale, d[3] * scale) : new THREE.Vector4()); }
    this.U = { uAt: u(Array.from({ length: MAX_SITES }, () => new THREE.Vector4(0, 0, 0, -1))), uTurn: u(Array.from({ length: MAX_SITES }, () => new THREE.Vector4(1, 0, 0, 0))), uSunAt: u(new Array(MAX_SITES).fill(1)), uDrum: u(drums), ...(far?.uFarMap ? { uFarMap: far.uFarMap, uFarDrift: far.uFarDrift, uFarLow: far.uFarLow } : null), uPad: u(KINDS.map(k => new THREE.Vector2(...PADS[k]))),
      uGrit: u(noise), uSunDir: far?.uSunTo ?? u(new THREE.Vector3(0, 1, 0)), uSunLow: u(new THREE.Vector3(1, 1, 1)), uAmbSky: u(new THREE.Vector3(0.2, 0.25, 0.3)), uAmbK: u(1), uSunK: u(1), uFillIn: u(0.13),
      uHaze: far?.uHaze ?? u(new THREE.Vector3()), uHazeB: far?.uHazeB ?? u(4.6e-5), uCloudTex: far?.uCloudTex ?? u(null), uCloudDist: far?.uCloudDist ?? u(null), uVeilRes: far?.uVeilRes ?? u(new THREE.Vector2(1, 1)) };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'the ground round a site', uniforms: this.U, defines: far?.uFarMap ? { UNDER_CLOUD: '' } : {}, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.mesh.name = 'the ground round a site'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -7; this.mesh.visible = false;      // (after the land, before anything that is seen through)
    this.slots = Array.from({ length: MAX_SITES }, () => ({ of: null, key: '', used: false })); this.land = null; this.frames = 0;
  }
  begin() { for (let i = 0; i < MAX_SITES; i++) this.slots[i].used = false; this.made = 0; }
  _of(e) { const S = this.slots; for (let i = 0; i < MAX_SITES; i++) if (S[i].of === e) return i; return -1; }
  // one site for this frame: the one drawn by Outposts.add, with the same things known of it
  add(e) {
    const H = this.height ?? game.scenery?.heightAt; if (!H || !PADS[e.kind] || e.roof) return;          // (a gun on a roof has no ground round it)
    let i = this._of(e); if (i < 0) i = this.slots.findIndex(s => !s.of); if (i < 0) i = this.slots.findIndex(s => !s.used); if (i < 0) return;
    const s = this.slots[i], x = ((e.pos.x % W) + W) % W, z = ((e.pos.z % W) + W) % W, S = this.U.uAt.value[i], T = this.U.uTurn.value[i];
    if (s.of !== e || Math.abs(s.x - x) > 1 && Math.abs(s.x - x) < W - 1 || Math.abs(s.z - z) > 1 && Math.abs(s.z - z) < W - 1 || s.kind !== e.kind) {
      if (this.made++) return;      // (one a frame)
      s.of = e; s.x = x; s.z = z; s.kind = e.kind; this._lay(i, e, H);
      T.set(Math.cos(e.heading), Math.sin(e.heading), KINDS.indexOf(e.kind), !e.tint ? 0 : e.tint[2] > 1.15 ? 1 : e.tint.ash ? -1 : 0);
    }
    s.used = true; this.U.uSunAt.value[i] = 1 - this.hill(e, H); S.set(e.pos.x, e.base, e.pos.z, e.alive ? 1 : 0.35);      // (what has fallen throws a short shade)
  }
  // how much of the sun the hills keep off a site (0 none, 1 all of it): asked along the way to the sun, again only when the sun has moved (combat.js draws them all every frame)
  hill(e, H = this.height ?? game.scenery?.heightAt) {
    const L = this.U.uSunDir.value, k = this._of(e), s = k < 0 ? null : this.slots[k]; if (!s || !H) return 0; const mark = Math.round(L.x * 200) * 1e3 + Math.round(L.z * 200) + L.y; if (s.sun === mark && s.lit === e.base) return s.dark;
    s.sun = mark; s.lit = e.base; const h = Math.hypot(L.x, L.z) || 1e-6, rise = Math.max(L.y, 0) / h; let most = -9;
    if (rise < 1.2) for (let t = 45; t < 7000; t *= 1.33) most = Math.max(most, (H(e.pos.x + L.x / h * t, e.pos.z + L.z / h * t) - (e.base + 5 + rise * t)) / (2 + t * 0.012));
    return s.dark = Math.min(1, Math.max(0, 0.5 + most * 0.5));
  }
  finish(eye = null) {
    let near = false; for (let i = 0; i < MAX_SITES; i++) { const s = this.slots[i], S = this.U.uAt.value[i]; if (!s.used) { S.w = -1; continue; } if (!eye || Math.hypot(S.x - eye.x, S.z - eye.z) < REACH + 100) near = true; }
    const L = this.land ??= this.mesh.parent?.children.find(o => o.material?.uniforms?.uSunHigh && o.material.uniforms.uFill)?.material.uniforms ?? null;      // (the land's own light: src/scenery.js; known by `uSunHigh`. Nothing here may be called `uFill`: src/ground-shade.js looks for the land by that name, and found this)
    if (L) for (const k of ['uSunLow', 'uAmbSky', 'uAmbK', 'uSunK', 'uFill']) { const v = L[k]?.value, U = this.U[k === 'uFill' ? 'uFillIn' : k]; if (v == null) continue; if (typeof v === 'number') U.value = v; else U.value.set(v.x ?? v.r, v.y ?? v.g, v.z ?? v.b); }
    this.mesh.visible = near || this.frames++ < 6;      // (in the picture, empty, for the first few frames: its shader is built on the title screen)
  }
  // the corners of one site's square and of its track, in metres from its foot
  _lay(i, e, H) {
    const P = this.P, A = this.A, x0 = e.pos.x, z0 = e.pos.z, y0 = e.base; let v = i * V;
    const put = (x, z, a, b, c) => { P[v * 3] = x; P[v * 3 + 1] = Math.max(0.2, drawnHeight(H, x0 + x, z0 + z)) - y0; P[v * 3 + 2] = z; A[v * 4] = a; A[v * 4 + 1] = b; A[v * 4 + 2] = c; this.L[v * 2] = (H(x0 + x + 5, z0 + z) - H(x0 + x - 5, z0 + z)) / 10; this.L[v * 2 + 1] = (H(x0 + x, z0 + z + 5) - H(x0 + x, z0 + z - 5)) / 10; v++; };          // (and how the land leans there)
    for (let a = 0; a < SIDE; a++) for (let b = 0; b < SIDE; b++) { const u = a / (SIDE - 1) * 2 - 1, w = b / (SIDE - 1) * 2 - 1; put(u * HALF, w * HALF, u, w, 0); }
    // the track: out of the gap at the back, then step by step whichever of seven ways ahead is easiest, a little inclined to go on as it was
    let way = e.heading, r = PADS[e.kind][1] + 1.5, x = Math.sin(way) * r, z = Math.cos(way) * r, y = H(x0 + x, z0 + z), turn = 0, stop = false, last = ROAD - 1; const line = [[x, z]];
    for (let n = 1; n < ROAD; n++) {
      if (stop) { line.push([x, z]); continue; }
      let best = null; for (let q = -3; q <= 3; q++) { if (n < 4 && q) continue; const t = turn * 0.5 + q * 0.07, c = way + t, hx = H(x0 + x + Math.sin(c) * STEP * 2, z0 + z + Math.cos(c) * STEP * 2), h = H(x0 + x + Math.sin(c) * STEP, z0 + z + Math.cos(c) * STEP), cost = Math.abs(h - y) * 1.4 + Math.abs(hx - y) * 0.8 + Math.abs(t) * 5 + (h < 2.5 || hx < 2 ? 500 : 0) + Math.sin(n * 0.7 + i * 2 + q) * 0.12; if (!best || cost < best[0]) best = [cost, t, h]; }
      if (best[0] > 400 || Math.abs(best[2] - y) > STEP * 0.55) { stop = true; last = n - 1; line.push([x, z]); continue; }
      turn = best[1]; way += turn; x += Math.sin(way) * STEP; z += Math.cos(way) * STEP; y = best[2]; line.push([x, z]);
    }
    for (let n = 0; n < ROAD; n++) { const a = line[Math.max(0, n - 1)], b = line[Math.min(ROAD - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, [cx, cz] = line[n]; for (const s of [-1, 0, 1]) put(cx + dz * s * WIDE, cz - dx * s * WIDE, s * WIDE, Math.max(0, last - n) * STEP, 1); }
    this.track = last; this.geo.attributes.aLean.needsUpdate = this.geo.attributes.position.needsUpdate = this.geo.attributes.aAt.needsUpdate = true;
  }
}
