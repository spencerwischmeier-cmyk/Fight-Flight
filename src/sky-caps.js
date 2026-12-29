// Cloud that clings to the land: caps and torn banks along the highest ridges of the nearest island, rags of scud over its shoulders under a storm, and mist
// lying in its valleys at first light. It forms on one side, slides over and is gone on the other, as such cloud does. How much of either a sky has: `caps` in sky.js.
//
// And over the open sea, scud: torn scraps that hang from a storm's deck and drift under it, within 10 km of the camera (`scud` below). They stand in the world (one to a square of
// its own of 2.3 km, or none), so one flies past them; without them the deck seen from just below ended in one ruled line.
//
// One draw call of at most 44 small soft quads, 70 under a deck (140 triangles; five texture reads for each of their pixels), none of it further than 30 km or while the hangar is
// open. The places are looked for once for each island, a few rows a frame. storm.js makes one and calls update() once a frame. tools/skycapstest.node.mjs checks it.
import * as THREE from 'three';
import { game } from './game.js';
import { FAR_PARS } from './effects.js';
import { AIR_GLSL } from './air.js';
import { COMMON } from './shaders.js';

export const RIDGE = 28, VALLEY = 16, MOST = RIDGE + VALLEY, SCUD = 26, FAR = 30000;
const SQUARE = 65536 / 28, REACH = 10200;
const GRID = 56, near = d => d - 65536 * Math.round(d / 65536);

// Where on an island cloud would hang: along what stands high (kind 0) and in hollows between high ground (kind 1). `h` is a grid of heights, GRID + 1 a side, over
// 2 `half` metres. Best places first, none of them on top of each other; the same island always gives the same. [{ x, z (from its middle), y, size, kind }]
export function capPlaces(h, half) {
  const n = GRID + 1, cell = 2 * half / GRID, all = [[], []], out = [];
  let peak = 0; for (const v of h) if (v > peak) peak = v;
  if (peak < 220) return out;
  const at = (i, j) => h[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))], step = Math.max(1, Math.round(420 / cell));
  for (let j = 1; j < GRID; j++) for (let i = 1; i < GRID; i++) {
    const y = at(i, j); if (y < 30) continue;
    const a = at(i - step, j), b = at(i + step, j), c = at(i, j - step), d = at(i, j + step), odd = ((i * 73 + j * 151) % 97) / 97, x = -half + i * cell, z = -half + j * cell;
    const ridge = Math.max(Math.min(y - a, y - b), Math.min(y - c, y - d)), hollow = Math.max(Math.min(a, b), Math.min(c, d)) - y;
    if (y > 0.42 * peak && ridge > 0.07 * peak) all[0].push({ x, z, y, kind: 0, odd, worth: (y / peak) ** 2 + 0.35 * Math.min(1, ridge / 200) + 0.25 * odd });
    if (hollow > 30 && y < 0.6 * peak) all[1].push({ x, z, y, kind: 1, odd, worth: Math.min(1, hollow / 180) + 0.25 * odd });
  }
  // (round 38: a low island with a flat top has few: with as many as a mountain it wore a white pancake that hid all of it)
  const most = Math.round(RIDGE * Math.min(1, Math.max(0.16, (peak - 250) / 800)));
  all.forEach((list, k) => {
    list.sort((p, q) => q.worth - p.worth); let got = 0;
    for (const p of list) {
      if (got >= (k ? VALLEY : most)) break;
      if (out.some(o => o.kind === k && Math.hypot(o.x - p.x, o.z - p.z) < (k ? 300 : 230))) continue;
      out.push(p); got++; p.size = (k ? 400 : 310) + 325 * p.odd; delete p.worth;
    }
  });
  return out;
}

// The scraps under a deck round (x, z): [{ x, z, y, size, odd, d }], furthest first. `low` is the deck's foot; `cov(x, z)` how much cloud there is there, 0 to 1.
export function scudPlaces(x, z, low, cov) {
  const out = [], ci = Math.floor(x / SQUARE), cj = Math.floor(z / SQUARE), h = (i, j, k) => { const v = Math.sin(((i % 28) + 28) % 28 * 127.1 + ((j % 28) + 28) % 28 * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let j = cj - 5; j <= cj + 5; j++) for (let i = ci - 5; i <= ci + 5; i++) {
    if (h(i, j, 0) > 0.52) continue;
    const px = (i + 0.15 + 0.7 * h(i, j, 1)) * SQUARE, pz = (j + 0.15 + 0.7 * h(i, j, 2)) * SQUARE, d = Math.hypot(px - x, pz - z);
    if (d > REACH || cov(px, pz) < 0.45) continue;
    const odd = h(i, j, 3), size = 620 + 900 * h(i, j, 4) * h(i, j, 5); out.push({ x: px, z: pz, y: low + 75 - 95 * odd, size, odd, d });      // (its upper half is in the deck)
  }
  out.sort((a, b) => a.d - b.d); if (out.length > SCUD) out.length = SCUD;
  return out.reverse();
}

const VERT = COMMON + AIR_GLSL + /* glsl */`
attribute vec4 aAt; attribute vec3 aHow;      // where (the ground there) and how big; its own number, its kind (0 ridge, 1 valley, 2 scud under a deck), how far it lies in the shade of a front (Caps._place)
uniform float uTime, uOn, uScud, uHazeB;
uniform vec2 uCaps;                           // how much of either kind this sky has
varying vec4 vC;                              // across, up, how solid, its own number
varying vec3 vSun, vAir, vLeft; varying float vDist, vLow, vShade;      // (the air before it and its colour: worked out at a puff's four corners, not for every point of it)
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec4(0.0); vAir = vLeft = vSun = vec3(0.0); vDist = 0.0; vLow = aHow.y; vShade = aHow.z;
  float scud = step(1.5, aHow.y), valley = aHow.y * (1.0 - scud), k = scud > 0.5 ? uScud : uOn * mix(uCaps.x, uCaps.y, valley);
  if (k < 0.01 || aAt.w <= 0.0) return;
  float part = fract(uTime * mix(0.011, 0.004, valley) * (1.0 - 0.45 * scud) * (0.7 + 0.6 * aHow.x) + aHow.x * 7.3), life = smoothstep(0.0, 0.3, part) * smoothstep(1.0, 0.62, part);
  vec2 wind = vec2(0.913, 0.408);
  vec3 c = aAt.xyz; c.xz += wind * ((part - 0.45) * mix(420.0, 160.0, valley) * (1.0 + 1.6 * scud));
  if (scud < 0.5) c.y += mix(aAt.w * (0.10 * aHow.x - 0.026) - 240.0 * (part - 0.45) * (part - 0.45), aAt.w * 0.085, valley);      // (over the ridge and down behind it)
  c.xz = cameraPosition.xz + mod(c.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vec4 v = viewMatrix * vec4(c, 1.0);
  float dist = length(v.xyz), size = aAt.w * (0.75 + 0.5 * part) * mix(1.0, 1.15, valley), a = k * life * smoothstep(450.0, 1700.0, dist) * (1.0 - smoothstep(${(FAR * 0.7).toFixed(1)}, ${FAR.toFixed(1)}, dist)) * (1.0 - scud * smoothstep(${(REACH - 3000).toFixed(1)}, ${(REACH - 400).toFixed(1)}, dist));
  if (a < 0.004 || -v.z < 10.0) return;
  vec2 up = normalize((mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)).xy + vec2(0.0, 1e-3));      // (level with the horizon however the aircraft banks)
  v.xy += vec2(up.y, -up.x) * position.x * size + up * position.y * size * mix(0.42, 0.22, max(valley, scud * 0.8));
  // (each corner's own way: the puff's middle and as far to either side as it reaches)
  vec3 at = c + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * (position.x * size) + vec3(0.0, position.y * size * 0.4, 0.0); vAir = hazeColor(normalize(at - cameraPosition)); vLeft = airLeft(uHazeB * dist * airShare(cameraPosition.y, at.y), dist);
  if (scud > 0.5) vLeft *= exp(-dist / 22000.0);      // (the rain in the air under a deck: murk in CLOUDS_FRAG)
  vDist = dist; vC = vec4(position.xy, a, aHow.x);
  vSun = vec3(dot((mat3(viewMatrix) * uSunDir).xy, vec2(up.y, -up.x)), dot((mat3(viewMatrix) * uSunDir).xy, up), dot(mat3(viewMatrix) * uSunDir, vec3(0.0, 0.0, 1.0)));
  // (drawn nearer than it is by half its size, at the same place in the picture: the ridge it lies on does not cut it off in a hard line)
  gl_Position = projectionMatrix * vec4(v.xyz * (1.0 - min(size * 0.55 / dist, 0.5)), 1.0);
}`;
const FRAG = FAR_PARS + /* glsl */`
uniform sampler2D uNoise;
uniform vec3 uSunE, uAmbTop;
uniform float uTime, uGrey;
varying vec4 vC;
varying vec3 vSun, vAir, vLeft; varying float vDist, vLow, vShade;
void main() {
  vec2 q = vC.xy; float r = length(q);
  if (r > 1.0) discard;
  vec2 at = q * vec2(0.13, mix(0.075, 0.050, min(vLow, 1.0))) + vec2(vC.w * 7.31, vC.w * 3.17);
  float n = texture2D(uNoise, at - vec2(uTime * 0.0009, 0.0)).g, m = texture2D(uNoise, at * 3.3 + n * 0.16 - vec2(uTime * 0.0021, 0.0)).g;
  float body = smoothstep(0.95, 0.05, r * 0.95 + (n - 0.5) * 2.6 + (m - 0.5) * 1.7 + 0.2 * max(-q.y, 0.0)) * (1.0 - smoothstep(0.62, 1.0, r));      // (mostly noise: with less of it they were a fleet of saucers)
  float a = vC.z * body; if (a < 0.003) discard;
  if (vLow < 1.5) a *= 1.0 - cloudInFront(vDist);      // (scud hangs under the deck: there is no cloud before it, and the deck's own distance is a ragged thing at its edge)
  if (a < 0.003) discard;
  // (lit as a round thing is, its lumps by the noise; a little light through its thin parts when the sun is behind it: with more, each was a ring)
  vec3 nrm = normalize(vec3(q + (vec2(n, m) - 0.5) * 1.4, 0.75)); float day = clamp(0.45 + 0.6 * dot(nrm, vSun), 0.0, 1.0), thin = pow(clamp(-vSun.z, 0.0, 1.0), 5.0) * (1.0 - 0.7 * body);
  vec3 c = uAmbTop * ((1.5 + 0.7 * q.y + 0.9 * (m - 0.5)) * (1.0 - 0.50 * vShade)) + uSunE * (1.0 - vShade) * (0.018 + 0.105 * day * day + 0.035 * thin);
  if (vLow > 1.5) c = mix(uAmbTop, vec3(dot(uAmbTop, vec3(0.3, 0.5, 0.2))), 0.4) * (0.72 + 0.55 * (m - 0.5) - 0.30 * q.y), a *= 0.85;      // (in the deck's shade: a little paler toward its foot, where the light from the sea reaches it)
  else c = max(c, vAir * (0.74 + 0.30 * (m - 0.5)) * uGrey);      // (under a grey sky cloud on a hill is as pale as the air behind it: lit by the little sun there is it was soot)
  gl_FragColor = vec4(mix(vAir, c, vLeft) * a, a);
}`;

export class Caps {
  constructor(scene, shared, world) {
    this.world = world; this.last = -9; this.on = 0; this.found = new Map(); this.isl = null; this.job = null; this.scud = 0; this.square = null; this.count = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', this.at = new THREE.InstancedBufferAttribute(new Float32Array((MOST + SCUD) * 4), 4)); g.setAttribute('aHow', this.how = new THREE.InstancedBufferAttribute(new Float32Array((MOST + SCUD) * 3), 3));
    g.instanceCount = 0;
    const cu = world.cloudPass?.u ?? {}, zero = { value: new THREE.Vector3() }, u = shared;
    this.u = { uTime: { value: 0 }, uOn: { value: 0 }, uScud: { value: 0 }, uGrey: { value: 0 }, uCaps: { value: new THREE.Vector2() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: VERT, fragmentShader: FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { ...this.u, uSkyLut: u.uSkyLut, uSunDir: u.uSunDir, uSunAz: u.uSunAz, uCloudTex: u.uCloudTex, uCloudDist: u.uCloudDist, uVeilRes: u.uVeilRes, uNoise: u.uNoise, uHazeB: world.haze ?? { value: 0 }, uSunE: cu.uSunE ?? zero, uAmbTop: cu.uAmbTop ?? zero },
    }));
    this.shut = 0; this.mesh.name = 'cloud on the hills'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = -6;      // (behind the rain's curtains, smoke, flames and trails)
    scene.add(this.mesh);
  }
  // Scud: laid out afresh whenever the camera has come into another square of the world (once in eight seconds or so); those at the edge are not to be seen yet. (Not under an overcast's
  // cousin, the mist: its deck lies on the sea.) A storm has all of it, an overcast a third.
  _scud(eye, cut, dt) {
    const w = this.world, L = w.field?.uCloudLook?.value, un = w.cloudPass?.u?.uUnder?.value, low = 1400 + (L?.x ?? 0);
    const want = L && un && L.z > 0.33 && low > 700 && eye.y < low + 150 ? Math.min(1, un.x + 0.35 * un.y) * Math.min(1, (low + 150 - eye.y) / 150) : 0, u = this.u.uScud;
    this.u.uGrey.value = un ? Math.min(1, 0.55 * un.x + un.y) * (1 - 0.5 * Math.min(1, Math.max(0, (eye.y - low + 200) / 900))) : 0;      // (seen from over the deck they lie in its shade)
    u.value = cut ? want : u.value + Math.max(-dt, Math.min(dt, want - u.value));
    if (u.value < 0.01) { this.scud = 0; this.square = null; return; }
    const id = Math.floor(eye.x / SQUARE) * 4096 + Math.floor(eye.z / SQUARE) + low * 1e-5; if (id === this.square) return;
    this.square = id;
    const map = w.weather, d = map?.texture?.image?.data, N = map?.N, off = w.field.uDrift?.value, cov = (x, z) => !d ? 1 : d[((Math.floor((z - (off?.y ?? 0)) / 128) & (N - 1)) * N + (Math.floor((x - (off?.x ?? 0)) / 128) & (N - 1))) * 4] / 255;
    const list = scudPlaces(eye.x, eye.z, low, cov); this.scud = list.length;
    list.forEach((p, i) => { this.at.setXYZW(MOST + i, p.x, p.y, p.z, p.size); this.how.setXYZ(MOST + i, p.odd, 2, 0); });
    this.at.needsUpdate = this.how.needsUpdate = true;
  }

  rest() { this.mesh.visible = false; this.last = -9; }

  // The places on this island: a few rows of heights a frame (all of them at the start of a flight, behind the cut), then kept for good.
  _look(isl, rows) {
    if (this.job?.isl !== isl) this.job = { isl, j: 0, h: new Float32Array((GRID + 1) * (GRID + 1)), half: Math.min(isl.radius, (isl.land ?? isl.radius) * 1.05) };
    const J = this.job, H = game.scenery?.heightAt; if (!H) return;
    for (let k = 0; k < rows && J.j <= GRID; k++, J.j++) for (let i = 0; i <= GRID; i++) J.h[J.j * (GRID + 1) + i] = H(isl.x - J.half + 2 * J.half * i / GRID, isl.z - J.half + 2 * J.half * J.j / GRID) || 0;
    if (J.j > GRID) { this.found.set(isl, capPlaces(J.h, J.half)); this.job = null; }
  }
  _place(isl) {
    const list = this.found.get(isl), wall = this.world.wall, k = wall ? this.shut : 0; let n = 0;
    // (a low sun shines in under a front for two kilometres; further in the cloud on a hill is slate as everything there: it was snow-white under a black deck)
    const shade = (x, z) => { if (!k) return 0; const s = -wall.along(x, z), a = Math.min(1, Math.max(0, (s - 900) / 2200)) * Math.min(1, Math.max(0, (wall.wide + 1500 - s) / 3000)); return a * a * (3 - 2 * a) * k; };
    for (const p of list) { this.at.setXYZW(n, isl.x + p.x, p.y, isl.z + p.z, p.size); this.how.setXYZ(n, p.odd, p.kind, shade(isl.x + p.x, isl.z + p.z)); n++; }
    for (let i = n; i < MOST; i++) this.at.setW(i, 0);      // (nothing left standing of the island before)
    this.at.needsUpdate = this.how.needsUpdate = true; this.mesh.geometry.instanceCount = this.count = n; this.isl = isl;
  }

  update(eye, time) {
    const cut = Math.abs(time - this.last) > 0.5, dt = cut ? 0 : Math.max(0, time - this.last); this.last = this.u.uTime.value = time;
    const want = this.world.caps, all = game.scenery?.islands, spare = this.world.spare ?? 0;
    let best = null, off = FAR; if (all && want && want[0] + want[1] > 0.01) for (const s of all) { const d = Math.hypot(near(s.x - eye.x), near(s.z - eye.z)) - (s.land ?? 0); if ((s.peak ?? 0) > 220 && s.kind !== 'north' && !s.place && d < off) { off = d; best = s; } }
    if (best && !this.found.has(best)) this._look(best, cut ? 99 : 4);
    const ready = best && this.found.has(best), same = ready && this.isl === best, shut = this.world.wall ? Math.round(6 * (this.world.wallIn ?? 1)) / 6 : 0;
    if (shut !== this.shut) { this.shut = shut; if (same) this._place(best); }
    if (ready && !same && (cut || this.on <= 0)) this._place(best);
    const here = ready && this.isl === best; this.on = cut ? +!!here : Math.min(1, Math.max(0, this.on + (here ? 1 : -1) * dt * 0.7));      // (there at once at the start of a flight)
    this.u.uOn.value = this.on; if (want) this.u.uCaps.value.set(want[0], want[1]);
    this._scud(eye, cut, dt);
    const g = this.mesh.geometry, some = k => spare > 2 ? Math.ceil(k * 0.6) : k, n = this.scud ? MOST + some(this.scud) : some(this.count); if (g.instanceCount !== n) g.instanceCount = n;
    const show = (this.on > 0 && this.count > 0) || this.scud > 0; if (this.mesh.visible !== show) this.mesh.visible = show;
  }
}
