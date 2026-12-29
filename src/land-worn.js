// What rain and rivers have made of the land. All of it is worked out once on the build machine (tools/bakeland.mjs), so a phone pays for nothing but
// the reading. Two things come of it:
//   the heights of Harrow's grid, every 30 m where the shape in island-shape.js has 60 (land-worn-data.js, laid over the shape by `wear`);
//   a picture for each larger island (art/worn-*.webp, `LandPictures`), which the land's shader reads once a pixel: r, g the slope of the ground
//   as it is every 9 to 15 metres, b hollow or spur (0.1 the middle of a burn, 1 the back of a ridge), a how much of the sky the ground there sees.
import * as THREE from 'three';
import { WORN } from './land-worn-data.js';
import { inSlices } from './picture-slices.js';

const bytes = s => { if (typeof Buffer !== 'undefined' && !globalThis.atob) return Buffer.from(s, 'base64'); const a = atob(s), out = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) out[i] = a.charCodeAt(i); return out; };

// Lays the worn heights over an island's grid, which becomes finer by it. Call it when the airfield and the towns have been levelled and everything has
// been placed by the old grid (findBase, findHeadland): nothing that stands on the ground was moved by the rain, so all of that stays true.
export function wear(isl) {
  const w = WORN[isl.name];
  if (!w || isl.worn || (w.n !== isl.n * 2 && w.n !== isl.n)) return false;
  if (isl.grow) {                                            // (the north fills its grid later, from the height at one point: that is what is moved)
    const by = new Int8Array(bytes(w.moved).buffer), n1 = w.n + 1, one = isl.one, off = o => { const q = by[o] / 127; return q * Math.abs(q) * w.top; };
    isl.one = (x, z) => {
      const v = one(x, z), a = (x + isl.radius) / isl.cell, b = (z + isl.radius) / isl.cell;
      if (a < 0 || b < 0 || a > w.n || b > w.n) return v;
      const i = Math.min(w.n - 1, Math.floor(a)), j = Math.min(w.n - 1, Math.floor(b)), r = a - i, d = b - j, o = j * n1 + i;
      return v + (off(o) * (1 - r) + off(o + 1) * r) * (1 - d) + (off(o + n1) * (1 - r) + off(o + n1 + 1) * r) * d;
    };
    return isl.worn = true;
  }
  // (Harrow is given twice as many points a side; the others keep their grid, so they cost no more to draw than they did)
  const n = w.n, n1 = n + 1, m1 = isl.n + 1, half = n === isl.n ? 0 : 1, h = new Float32Array(n1 * n1), H = isl.h, by = new Int8Array(bytes(w.moved).buffer);
  let peak = 0;
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const a = i >> half, b = j >> half, o = b * m1 + a, r = half & i, d = half & j, q = by[j * n1 + i] / 127;
    const was = half ? (H[o] + H[o + r] + H[o + d * m1] + H[o + d * m1 + r]) / 4 : H[o], v = was + q * Math.abs(q) * w.top;
    h[j * n1 + i] = v; if (v > peak) peak = v;
  }
  isl.h = h; isl.n = n; isl.cell /= 1 + half; isl.worn = true; isl.peak = peak;
  return true;
}

export const PICTURES = { Harrow: 768, Stonewake: 448, 'Kiln Head': 384, Cleftmoor: 640, Hoarfell: 640 };      // texels along a side
export const fileOf = name => `art/${name === 'Hoarfell' ? 'worn' : 'brook'}-${name.toLowerCase().replace(/\W+/g, '-')}.webp`;      // (brook: with the lines of its burns in it, tools/bakeburns.mjs)
// (the four are laid side by side in one grey picture, two by two: a photograph's way of packing keeps grey sharp and blurs colour)
export function unpack(grey, n, stride = 1) {
  const out = new Uint8Array(n * n * 4), w = n * 2;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const a = (y * w + x) * stride, b = ((y + n) * w + x) * stride;
    out[o] = grey[a]; out[o + 1] = grey[a + n * stride]; out[o + 2] = grey[b]; out[o + 3] = grey[b + n * stride];
  }
  return out;
}
export class LandPictures {
  constructor() { this.of = new Map(); const t = new THREE.DataTexture(Uint8Array.of(128, 128, 128, 128), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; this.soil = { value: t }; }
  // the uniforms of one island's material; until its picture is there `uWornK` is 0 and the ground is lit by the grid alone
  uniforms(isl) {
    const t = new THREE.DataTexture(Uint8Array.of(128, 128, 128, 255), 1, 1, THREE.RGBAFormat); t.needsUpdate = true;
    const u = { uWorn: { value: t }, uWornAt: { value: 1 / (isl.radius * 2) }, uWornK: { value: 0 } };
    if (PICTURES[isl.name]) this.of.set(isl.name, { u, asked: false });
    return u;
  }
  put(name, data) {
    const it = this.of.get(name), n = PICTURES[name], t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.needsUpdate = true;
    it.u.uWorn.value.dispose(); it.u.uWorn.value = t; it.u.uWornK.value = 1;
  }
  ground(data) {
    const n = Math.sqrt(data.length / 4), t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    this.soil.value.dispose(); this.soil.value = t;
  }
  // one at a time, each when it is wanted: the first three behind the title, the two far countries as somebody comes near; and the photographs of the ground
  want(name) {
    const it = this.of.get(name);
    if (!it || it.asked || this.busy || typeof Image === 'undefined' || typeof document.createElement !== 'function') return;
    it.asked = true; this._fetch(fileOf(name), PICTURES[name], d => { this.put(name, d); if (!this.dug) { this.dug = true; this._fetch('art/soil-2.webp', 512, d => this.ground(d)); this.also?.(); } });
  }
  _fetch(file, n, then) {
    const im = new Image(), free = () => { this.busy = false; }; this.busy = true;
    im.src = file; inSlices(im, n, d => { free(); then(d); }, free);      // (a strip a frame: src/picture-slices.js. If it does not come, the grid's own slopes stay)
  }
}

// ---- for the land's shader (LAND_FRAG in scenery.js; nothing of it for what people have built)
// (RAMPS, round 39: a soft step between two plain numbers costs nine sums, a straight one three, and where what goes in is grain, noise or the lean of the ground nobody can tell them apart. There were forty of them at a point
// of a snowy slope. Only steps with two plain numbers are changed; the straight one runs from a tenth after the first to a tenth before the last, which is as near as it can lie to the soft one: three hundredths off at most)
const plain9 = v => { const t = String(+v.toPrecision(6)); return /[.e]/.test(t) ? t : t + '.0'; };
export const ramps = text => text.replace(/\bsmoothstep\((-?[\d.]+), (-?[\d.]+), /g, (m, a, b) => { const w = (b - a) * 0.1; return `RAMP9(${plain9(+a + w)}, ${plain9(1 / (b - a - 2 * w))}, `; });
// (the same for all that stands between two marks of a longer text)
export const rampsIn = (text, ...marks) => marks.reduce((t, [from, to]) => { const i = t.indexOf(from), j = t.indexOf(to, i); if (i < 0 || j < 0) throw new Error('ramps: no such place: ' + from); return t.slice(0, i) + ramps(t.slice(i, j)) + t.slice(j); }, text);
export const RAMP = '#define RAMP9(a, k, x) clamp(((x) - (a)) * (k), 0.0, 1.0)\n';
export const WORN_PARS = /* glsl */`
uniform sampler2D uWorn, uSoil;           // (uSoil: four photographs in one, light and dark only: r a wood from above, 95 m; g hill grass, 12 m; b broken stone, 12 m; a beach stones)
uniform float uWornK, uWornAt, uPlain, uEase;     // (uPlain 1 on "Smoothest": the small look-ups are left out; uEase, a third at a time, how much of them the governor wants spared)
varying vec2 vIsle;                        // the island's own metres`;
export const WORN_LEAN = /* glsl */`
  vec4 worn = vec4(0.50196, 0.50196, 0.50196, 1.0); vec3 Ng;
  if (uWornK > 0.0) {
    worn = texture2D(uWorn, vIsle * uWornAt + 0.5, -0.6);
    vec2 ws = (worn.rg - 0.50196) * 2.008; ws *= abs(ws) * 6.0;
    Ng = normalize(vec3(-ws.x, 1.0, -ws.y));
  } else Ng = normalize(vNormal);
  float spur = (worn.b - 0.50196) * 2.0;     // -1 where water runs, 1 on the back of a ridge
  // (under 0.2 b is no lie of the land but the 40 m to either side of a burn's line. Taken for a hollow it was a band 80 m wide, straight, dark and green across the fields:
  // wet along the water, and away from it in tongues and patches as far as the ground lets it creep)
#ifndef NORTH
  if (worn.b < 0.215 && uWornK > 0.0) spur = -0.62 + (0.62 - 0.45 * smoothstep(0.015, 0.09, 1.0 - Ng.y)) * smoothstep(0.05, 0.62, 10.0 * abs(worn.b - 0.1) + 1.5 * (mid - 0.5) + 1.1 * (fine - 0.5));      // (on a hill a burn runs in a gully, and its 40 m are as deep a hollow as what lies beside them: taken for level ground they were a pale band with a ruled edge down every gully, round 25. trees.js has the same)
#endif
`;
// One light for the land, its trees and all that stands on it (LAND_VERT, LAND_FRAG in scenery.js, trees.js, around.js; round 17).
// How much of the sun comes past the clouds at a place in the world: the sea's own sum (ocean() in shaders.js, `uShade` in sea-light.js), so a cloud's
// shadow runs over the shore unbroken; and never none of it: a bright day's shadow is a third of the light, not a hundredth. (Land once asked the map twice and
// trees once: under a cloud the trees were ten times as bright as the hill they stood on.)
export const CLOUD_SUN = /* glsl */`
float cloudSun(vec2 at) {
  vec2 w = textureLod(uWeather, (at - uDrift.xy + uSunDir.xz * ((uShadeLow + 350.0) / max(uSunDir.y, 0.0244))) / 65536.0, 0.0).rg;
  return 1.0 - smoothstep(0.05, 0.55, w.r) * min(0.65 + 1.2 * w.g, 0.90);
}
`;
// Shade by day: a camera set for sunlight still sees grey stone there, not navy; the clouds about are white, and the sunlit ground before a slope lights it
// from below, the more the steeper it is (up: how much it faces the sky; past: how much sun reaches the country round it). None of it with a low sun.
export const DAY_SHADE = /* glsl */`
vec3 dayShade(vec3 amb, vec3 sunE, float up, float open, float past) {
#ifdef DAY_K
  float day = DAY_K;      // (who has it from the script)
#else
  float day = smoothstep(0.08, 0.34, uSunDir.y);
#endif
  amb = mix(amb, dot(amb, vec3(0.25, 0.60, 0.15)) * vec3(1.03, 1.0, 0.94), SHADE_GREY * day);
  return amb + vec3(0.120, 0.106, 0.076) * sunE * (day * uSunDir.y * 0.3183 * (0.16 + 0.75 * (1.0 - up)) * (0.35 + 0.65 * past) * open);
}
`;
// Leaves and needles: what the photograph of a wood from above has of blue (0.6 of its green) and of red, which the painted greens had not: they came out lime in the sun.
export const LEAF = 'vec3(0.66, 0.76, 0.96)';
// Boulders that stand on the ground without one triangle (round 38): the glance is followed back from where it meets the ground, cell by cell (11 m), and asks each whether a stone stands in its way: a lump half sunk in, never two alike.
// at: the island's metres; rd: the glance (or the way to the sun, for its shadow); n: the ground's own lean; much: how many of a hundred cells have one, 0 to 1; px: metres a point covers. Gives the stone's lean there and how far it covers the point
export const BOULDERS = /* glsl */`
#define CELL9 11.0
bool stoneIn(vec2 id, vec2 at, vec3 n, float much, out vec3 c, out vec3 s, out float r) {
  float k0 = fract(sin(dot(id, vec2(12.71, 31.17))) * 4375.5453); if (k0 > much) return false;      // (one throw of the dice for each cell; the rest only for a stone that is there)
  vec3 k = fract(vec3(k0 * 917.31, k0 * 3571.7, k0 * 211.13));
  r = 0.45 + 0.6 * k.z + 2.6 * k.x * k.x * k.x * k.x; vec2 d = (id + 0.32 + 0.36 * k.yz) * CELL9 - at; s = vec3(0.80 + 0.45 * k.y, 0.95 + 0.55 * k.z, 0.80 + 0.45 * k.x);
  c = vec3(d.x, -dot(n.xz, d) / max(n.y, 0.3), d.y) - 0.30 * r * n; return true;
}
vec4 boulder(vec2 at, vec3 rd, vec3 n, float much, float px) {
  vec4 got = vec4(0.0); float k = max(-dot(rd, n), 0.05), far = 0.0, thick = px * sqrt(k); vec2 was = vec2(9e5), from = at / CELL9, by = rd.xz * (min(0.95 / k, 7.5) / CELL9);
  for (int i = 0; i < 3; i++) {
    vec2 id = floor(from); from -= by; if (id == was) continue; was = id; vec3 c, s; float r; if (!stoneIn(id, at, n, much, c, s, r)) continue;
    vec3 v = -rd * s, w = c * s; float l = length(v); v /= l; float b = dot(v, w); vec3 q = (v * b - w) / r; float lump = 1.0 + 0.17 * sin(q.x * 4.1 + 11.0 * s.x) * sin(q.y * 4.7 + 17.0 * s.z) + 0.12 * sin(q.z * 7.3 + 23.0 * s.y), on = clamp((lump - length(q)) * r / thick + 0.5, 0.0, 1.0), e = b + r * sqrt(max(lump * lump - dot(q, q), 0.0));
    if (on > 0.0 && e > far) { far = e; vec3 m = normalize((v * e - w) * s); m = normalize(m + 0.45 * (floor(m * 2.2 + 3.0 * s.zxy) - m * 2.2 - 3.0 * s.zxy + 0.5)); got = vec4(m, on); }
  }
  return got;
}
float boulderShade(vec2 at, vec3 sun, vec3 n, float much) {
  sun = normalize(sun + n * max(0.0, 0.60 - dot(sun, n)));      // (never longer than a stone and a half, measured on the slope they lie on: where it falls away from a low moon they were black blades stuck into the snow)
  float dark = 0.0; vec2 was = vec2(9e5);
  for (int i = 0; i < 2; i++) {
    vec2 id = floor((at + sun.xz * (9.0 * float(i))) / CELL9); if (id == was) continue; was = id; vec3 c, s; float r; if (!stoneIn(id, at, n, much, c, s, r)) continue;
    vec3 w = c - sun * dot(sun, c); if (dot(sun, c) > -0.5 * r) dark = max(dark, (1.0 - smoothstep(0.45, 1.10, length(w) / r)) * smoothstep(0.35, 0.95, r));
  }
  return dark;
}
`;
// Rock (art/crag.webp, made by tools/bakecrag.py): facets, joints and ledges with their own slopes, so that the sun and the sky light every one of them for
// itself. r how it leans along the face, g how it leans up it, b light and dark, a ledges. Laid 380 metres across from anywhere, 61 from nearer and 9.7 from
// close by, along whichever way the face runs; each size turned another way (round 17: with the beds of all three level, rock seen from 60 m was a smear of streaks). X, Y: the two level directions, DX, DY: the same as arrows in the world; facing: the face's own, in them
export const ROCK_PARS = /* glsl */`
#define TURN2 mat2(0.777, 0.629, -0.629, 0.777)
#define TURN3 mat2(0.423, -0.906, 0.906, 0.423)
#define NEAR2 mat2(0.0127377, 0.0103115, -0.0103115, 0.0127377)      // (TURN2 / 61)
#define NEAR3 mat2(0.0436082, -0.0934021, 0.0934021, 0.0436082)      // (TURN3 / 9.7)
vec4 rockAt(vec2 at, vec2 ax, vec2 ay, float seen, float big1) {      // ax, ay: from one pixel to the next, across and up the picture; seen: log2 of the metres a pixel covers
  vec4 t = (textureGrad(uCliff, at / 380.0 + big1 * 0.37, ax / 380.0, ay / 380.0) - 0.50196) * vec4(1.0, 1.0, 1.05, 1.0);
  // (and from far off, where the 61 metres are spent, once 1,540 metres across: the buttresses and gullies of a whole face. Without them a great wall was one flat even weave)
  if (seen > 0.9 && uEase < 0.6) { float k = 0.80 * smoothstep(0.9, 2.1, seen); vec4 u = textureGrad(uCliff, TURN2 * at / 1540.0 + big1 * 0.23, TURN2 * ax / 1540.0, TURN2 * ay / 1540.0) - 0.50196; t += vec4(0.777 * u.x + 0.629 * u.y, 0.777 * u.y - 0.629 * u.x, 0.9 * u.b, 0.45 * (u.a + 0.42)) * k; }
  if (seen < 0.9) { float k = 0.95 * smoothstep(0.9, -0.2, seen); vec4 u = textureGrad(uCliff, NEAR2 * at + big1 * 0.61, NEAR2 * ax, NEAR2 * ay) - 0.50196; t += vec4(0.777 * u.x + 0.629 * u.y, 0.777 * u.y - 0.629 * u.x, u.b, 0.45 * (u.a + 0.42)) * k; }
#ifdef CRISP9      // (act 1 and Hoarfell, LAND_FRAG: the smallest size sooner and stronger and the middle one weaker as one comes close, round 39: drawn far larger than it is fine, the middle one was wisps of smoke on the stone. It asks its picture from twice as far, so the other countries keep theirs)
  if (seen < -0.9 - uEase && uPlain < 0.5) { float k = smoothstep(-0.9 - uEase, -2.4 - uEase, seen); vec4 u = textureGrad(uCliff, NEAR3 * at + 0.3, NEAR3 * ax, NEAR3 * ay) - 0.50196; u.xyz *= 1.35 - 1.4 * abs(u.xyz); t.rgb = t.rgb * (1.0 - 0.25 * k) + vec3(0.423 * u.x - 0.906 * u.y, 0.906 * u.x + 0.423 * u.y, u.b) * k; }
#else
  if (seen < -1.6 - uEase && uPlain < 0.5) { float k = 0.9 * smoothstep(-1.6 - uEase, -2.8 - uEase, seen); vec4 u = textureGrad(uCliff, NEAR3 * at + 0.3, NEAR3 * ax, NEAR3 * ay) - 0.50196; t.rgb += vec3(0.423 * u.x - 0.906 * u.y, 0.906 * u.x + 0.423 * u.y, u.b) * k; }
#endif
  return t;
}
`;
export const ROCK = /* glsl */`
    {
      // (it is laid along one of four level lines, whichever runs nearest to the way the face does, and the seam between two of them is torn, but narrow (torn wide, half a hillside was crumbs of both): one look a size. With two lines to
      // choose from, a slope that ran between them had the picture drawn out to twice its length and more. Asked of the mesh it is laid on, not of the finer lean of the ground)
      float turn1 = floor(atan(vNormal.z, vNormal.x) * 1.2732395 + 0.5 + 0.45 * (mid - 0.5) + 0.07 * (fine - 0.5) + 0.55 * (strata - 0.5)), side = floor(big * 9.0 + 0.30 * (mid - 0.5) + 0.03 * (fine - 0.5) + 0.30 * (strata - 0.5)) + 0.37 * turn1;
      // (strata: the uneven beds of the gorge and of Hoarfell, 0.5 elsewhere. On their tall straight walls the seam ran from top to bottom as if drawn with a ruler)
      vec2 run = vec2(-sin(turn1 * 0.7853982), cos(turn1 * 0.7853982));
      float dip = 0.36 * (fract(side * 0.618) - 0.5), x1 = dot(p, run), up0 = hit9.y + dip * x1 + 22.0 * (vSlow.y - 0.5);
      // (neither from above nor from the side is a slope of 45 degrees as long as it is: each way is given a share of the other, 0.41, which makes both true there, and rock no longer drawn out down the hill)
      vec2 fallsTo = 0.41 * vec2(run.y, -run.x); float up = up0 - dot(p, fallsTo);      // (bent by a slow wave only: a quick one combs the picture into fur. The beds dip, one way on this side of a fault and another on that)
      vec4 t; bool flat1 = vNormal.y > 0.71 + 0.05 * (mid - 0.5) + 0.012 * (fine - 0.5);
      // (the chip looks things up four points at a time: where a seam runs between those four they must ask with one and the same shape, or black specks string along it)
      bool seam = fwidth(side + (flat1 ? 31.0 : 0.0)) > 0.0; vec2 oneX = vec2(metres, 0.0), oneY = vec2(0.0, metres);
      if (flat1) { t = rockAt(p - fallsTo * hit9.y, seam ? oneX : goX3.xz - fallsTo * goX3.y, seam ? oneY : goY3.xz - fallsTo * goY3.y, far, side) * (1.0 + 0.5 * uBare); cut = vec3(t.x, 0.0, t.y) * 5.0; }      // (nearly level: from above)
      else { float gx = dot(goX3.xz, run), gy = dot(goY3.xz, run), dx1 = dot(goX3.xz, fallsTo), dy1 = dot(goY3.xz, fallsTo); t = rockAt(vec2(x1, up), seam ? oneX : vec2(gx, goX3.y + dip * gx - dx1), seam ? oneY : vec2(gy, goY3.y + dip * gy - dy1), far, side); cut = vec3(run.x * t.x, t.y, run.y * t.x) * 5.0; }
      ledge = max(t.a + 0.42, 0.0); { float whole = 0.40 + 1.05 * smoothstep(0.32, 0.70, mid + 0.30 * (big - 0.5) + 0.10 * (fine - 0.5)); t *= whole; cut *= whole * (1.0 - 0.26 * smoothstep(0.20, 0.60, uSunDir.y));
#ifndef NORTH
        t.b *= 0.55 + 0.45 * smoothstep(0.06, 0.42, abs(dot(rd, Ng)));      // (looked along, light and dark are drawn out into hair: less of them there, round 39)
#endif
      }          // (smooth slabs here, shattered there: broken alike all over, a cliff by day was black and white crumbs from top to bottom and had no size, round 25. By a high sun the facets lean less, or half of them are black)
#ifndef NORTH
      { float lies9 = smoothstep(0.52, 0.36, steep); cut *= 1.0 - 0.08 * lies9; t.b = mix(t.b, 1.20 * t.b + 0.45 * min(t.b + 0.03, 0.0) + 0.30 * (soil.b - 0.5) + 0.40 * (fine - 0.5), lies9 * smoothstep(5.0, 2.0, metres)); }      // (the picture of a wall has a grain: on a slope that lies back it was hair combed one way; broken stone lies about there, round 38)
#endif
      face = t.b;
#ifndef NORTH
      rock = mix(vec3(0.112, 0.104, 0.094), vec3(0.218, 0.202, 0.178), clamp(0.5 + 1.5 * (mid - 0.5) + 1.1 * (big - 0.5), 0.0, 1.0));
      rock = mix(rock, vec3(0.205, 0.158, 0.108), 0.45 * smoothstep(0.54, 0.66, fine * 0.5 + mid * 0.5));      // (iron in it, here and there)
      rock *= clamp(1.0 + 1.65 * t.b, 0.42, 1.75);
#endif
      crag = 1.3 * t.b;
#if !defined(GORGE) && !defined(NORTH)
      // Benches (round 23): the hills are laid down in beds of 20 to 50 metres, and where a softer one has worn back there is a shelf: grass and bushes on it, a pale worn lip, the dark under
      // the lip. They run along the whole face, dip with its joints, come and go, and no two are as far apart: what tells the eye how big a wall is. (No look-up: sums, on rock alone.)
      if (steep > 0.22 && metres < 9.0) {
        float at9 = (up + 34.0 * (mid - 0.5) + 6.0 * (fine - 0.5)) / 29.0 + 1.1 * sin(up / 137.0 + 9.0 * big) + 0.5 * sin(up / 51.0), bed9 = floor(at9), k9 = fract(sin(bed9 * 12.9898 + floor(side) * 4.1) * 4375.85), px9 = exp2(far), s9 = (at9 - bed9 - 0.16 - 0.62 * k9) * 24.0;
        float on9 = smoothstep(0.22, 0.32, steep) * smoothstep(-0.05, 0.07, mid - 0.5 + 0.40 * (fract(k9 * 7.3) - 0.34)) * (1.0 - smoothstep(3.0, 9.0, px9)) * (0.25 + 0.75 * smoothstep(0.30, 0.75, fract(k9 * 11.7))), deep9 = 1.6 + 7.0 * fract(k9 * 3.1) * smoothstep(0.25, 0.70, fine), soft9 = max(0.35, 0.7 * px9);
        rock *= 0.84 + 0.32 * fract(k9 * 5.7);
        rock *= 1.0 + on9 * (0.30 * smoothstep(-1.3 - soft9, -0.5, s9) * smoothstep(0.3 + soft9, 0.0, s9) - 0.62 * smoothstep(-7.0 - soft9, -1.6, s9) * smoothstep(-0.7 + soft9, -1.5, s9));
        shelf9 = on9 * smoothstep(-soft9, soft9, s9) * smoothstep(deep9 + soft9, deep9 - soft9, s9); ledge += 0.62 * shelf9; crag -= 0.25 * shelf9;
      }
#endif
    }
`;
