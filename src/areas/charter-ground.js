// What lies on the ground of the Charterlands (LAND, round 45): strips of field side by side in nine kinds, their furrows, tramlines, bales and swaths, tracks, hedges with the long shadow they throw, the roof of the autumn wood, roads, cobbles, brick and soot.
// All of it is painted by the land's own shader, no draw of its own. Which field it is, is a sum (FIELD_GLSL in charter-forest.js, the same as fieldAt in charter-plan.js), so its edge is as sharp as a ruler from any height; what lies on it says a small picture.
// Plain numbers and words: runs in Node and in the threads that make the country; `maps(kit)` alone needs a page.
import { lieOf } from './charter-shape.js';
import { PARISHES, PARISH, PN, TURNS, ROADS, RAILS, VILLAGES, hash, woods, SPOKES, PARADE, BASE, outOf, fieldAt } from './charter-plan.js';
import { FIELD_GLSL } from './charter-forest.js';
import { SIGNET_SHADE } from './charter-shade.js';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, f = v => Number(v).toFixed(1);

/** how much of each of its four grounds: open country (fields), what people have built over, rock, wood */
export function ground(x, z, h, slope, out) {
  const g = lieOf(x, z); out[0] = out[1] = out[2] = out[3] = 0; if (g.built) { out[1] = 1; return; }
  const wood = g.wood > 0.4 ? 1 : g.wood > 0.05 ? 0.4 : 0, rock = wood ? 0 : smooth(0.75, 1.1, slope) * smooth(150, 320, h); out[3] = wood; out[2] = rock * (1 - wood); out[0] = 1 - wood - out[2];
}
// (four numbers for a shader without three.js: this file runs in the threads too)
const v4 = () => ({ x: 0, y: 0, z: 0, w: 0, isVector4: true, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }, toArray(a = [], o = 0) { a[o] = this.x; a[o + 1] = this.y; a[o + 2] = this.z; a[o + 3] = this.w; return a; } });
/** the sky's frost on it (77) and how it stands with the wind: set by charter.js */
export const UNIFORMS = { uParish: { value: null }, uNearPar: { value: null }, uKinds: { value: null }, uWays8: { value: null }, uFrost8: { value: 0 }, uWind8: { value: { x: 0, y: 0 } }, uSign8: { value: [v4(), v4(), v4()] }, uSignIs8: { value: [v4(), v4(), v4()] }, uSignWord: { value: null }, uSigShade: { value: null }, uSigShadeOn: { value: 0 } };

export function* maps(kit) {
  const { THREE } = kit, hang = (name, d, w, h, type, look) => { const t = new THREE.DataTexture(d, w, h, look === 'one' ? THREE.RedFormat : THREE.RGBAFormat, type ?? THREE.UnsignedByteType), l = look === 'soft'; t.minFilter = l ? THREE.LinearFilter : THREE.NearestFilter; t.magFilter = l ? THREE.LinearFilter : THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; kit.use(t); UNIFORMS[name].value = t; kit.land.lend.renderer?.initTexture?.(t); };
  { const P = new Float32Array(PN * PN * 8); for (const p of PARISHES) P.set([p.x, p.z, p.c, p.s, p.wide, p.long, p.kind, 0], (p.j + 14) * PN * 8 + (p.i + 14) * 8); hang('uParish', P, PN * 2, PN, THREE.FloatType); } yield;
  // which parishes can be the nearest anywhere in a square of 200 m
  { const N = 256, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const x = i * 200 - 25500, z = j * 200 - 25500, I = Math.floor(x / PARISH), J = Math.floor(z / PARISH), L = []; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const p = PARISHES[Math.min(PN - 1, Math.max(0, J + v + 14)) * PN + Math.min(PN - 1, Math.max(0, I + u + 14))]; L.push([Math.hypot(p.x - x, p.z - z), (v + 2) * 5 + u + 2, p]); }
    L.sort((a, b) => a[0] - b[0]); const most = L[0][0] + 2 * 141.5, seen = new Set(), codes = []; for (const [e, c, p] of L) { if (e > most || codes.length === 4) break; if (seen.has(p)) continue; seen.add(p); codes.push(c); } while (codes.length < 2) codes.push(L.find(l => !seen.has(l[2]))[1]); for (let k = 0; k < 4; k++) d[(j * N + i) * 4 + k] = codes[Math.min(k, codes.length - 1)]; } if (j % 6 === 5) yield; } hang('uNearPar', d, N, N); } yield;
  // what lies on every strip: 64 strips and 8 furlongs of every parish. The same words as in fieldAt
  { const W = PN * 64, H = PN * 8, d = new Uint8Array(W * H), cut = (n, i, step, k) => (i + 0.6 * (hash(n, i, k) - 0.5)) * step; let t = 0;
    for (const p of PARISHES) { for (let j = -4; j < 4; j++) { const row = p.n * 64 + j + 32, b0 = cut(p.n, j, p.long, 7), b1 = cut(p.n, j + 1, p.long, 7), mu = (b0 + b1) / 2; if (Math.abs(mu) > 2100) continue; const from = Math.floor(hash(row, 0, 11) * 16);
      for (let i = -32; i < 32; i++) { const mv = (cut(row, i, p.wide, 8) + cut(row, i + 1, p.wide, 8)) / 2; if (Math.abs(mv) > 2000) continue; const x = p.x + mu * p.c - mv * p.s, z = p.z + mu * p.s + mv * p.c, wood = hash(row, i, 12) > 0.045 && woods(x, z) > 0.30 + 0.4 * hash(row, i, 10); d[((p.j + 14) * 8 + j + 4) * W + (p.i + 14) * 64 + i + 32] = wood ? 9 : TURNS[p.kind][(i * 5 + from) & 15]; if (++t % 400 === 0) yield; } } } hang('uKinds', d, W, H, null, 'one'); } yield;
  // roads and railways: metres to the middle, over 128 on the one side and under it on the other, half a metre a step; and where people live
  { const N = 1024, C = 40, HA = 20480, d = new Uint8Array(N * N * 4), near = new Float32Array(N * N * 2).fill(101); for (let o = 0; o < d.length; o += 4) { d[o] = d[o + 1] = 255; d[o + 3] = 255; } yield; let t = 0;      // (a: metres to the nearer of the two, four steps a metre: where it is large the two others mean nothing)
    const line = function* (ch, x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / l, uz = (z1 - z0) / l, R = 100; for (let j = Math.max(0, Math.floor((Math.min(z0, z1) - R + HA) / C)); j <= Math.min(N - 1, Math.ceil((Math.max(z0, z1) + R + HA) / C)); j++) { const z = j * C - HA; let i0 = 0, i1 = N - 1; if (Math.abs(uz) > 0.02) { const m = x0 + (z - z0) / uz * ux, w = R / Math.abs(uz) + C; i0 = Math.floor((m - w + HA) / C); i1 = Math.ceil((m + w + HA) / C); } i0 = Math.max(0, i0, Math.floor((Math.min(x0, x1) - R + HA) / C)); i1 = Math.min(N - 1, i1, Math.ceil((Math.max(x0, x1) + R + HA) / C));
      for (let i = i0; i <= i1; i++) { const x = i * C - HA, s = (x - x0) * ux + (z - z0) * uz, e = Math.max(-s, s - l, 0), v = (z - z0) * ux - (x - x0) * uz, a = Math.hypot(v, e), k = (j * N + i); if (a >= near[k * 2 + ch] || a > R) continue; near[k * 2 + ch] = a; d[k * 4 + 3] = Math.min(d[k * 4 + 3], a * 4); d[k * 4 + ch] = Math.round(128 + Math.max(-127, Math.min(127, (e > 0 ? (v < 0 ? -a : a) : v) * 2))); } if (++t % 500 === 0) yield; } };
    for (const r of ROADS) yield* line(0, r.x0, r.z0, r.x1, r.z1); for (const r of RAILS) for (let i = 4; i < r.line.length + 3; i += 4) { const a = r.line[i - 4], b = r.line[Math.min(i, r.line.length - 1)]; yield* line(1, a[0], a[1], b[0], b[1]); }
    for (const v of VILLAGES) for (let j = Math.floor((v.z - v.r - 80 + HA) / C); j <= (v.z + v.r + 80 + HA) / C; j++) for (let i = Math.floor((v.x - v.r - 80 + HA) / C); i <= (v.x + v.r + 80 + HA) / C; i++) d[(j * N + i) * 4 + 2] = 255 * smooth(v.r + 60, v.r - 60, Math.hypot(i * C - HA - v.x, j * C - HA - v.z)); hang('uWays8', d, N, N, null, 'soft'); }
}

const v3 = c => `vec3(${c.map(v => Number(v).toFixed(4)).join(', ')})`;
//                      stubble                barley                 plough                 winter green           pasture                maize                  pumpkins               meadow                 orchard
export const TONES = [[0.215, 0.143, 0.060], [0.270, 0.148, 0.026], [0.050, 0.027, 0.017], [0.030, 0.070, 0.017], [0.062, 0.076, 0.022], [0.125, 0.064, 0.021], [0.090, 0.052, 0.020], [0.094, 0.100, 0.031], [0.056, 0.064, 0.020], [0.058, 0.050, 0.018]];
const SIGN_GLSL = /* glsl */`
uniform vec4 uSign8[3], uSignIs8[3]; uniform sampler2D uSignWord;
// what people have mown and laid out: charter-signs.js
void sign8(vec2 land, float fine, inout vec3 c) {
  for (int i = 0; i < 3; i++) { vec4 s8 = uSignIs8[i]; if (s8.x <= 0.0) continue; vec2 d = land - uSign8[i].xy; float L = s8.x; if (dot(d, d) > L * L * 1.25) continue; vec2 q = vec2(dot(d, uSign8[i].zw), dot(d, vec2(-uSign8[i].w, uSign8[i].z))); float px = max(0.3, 0.8 * wide8); int k = int(s8.z + 0.5);
    if (k == 0) { float shaft = min(0.13 * L - abs(q.y), min(q.x + L, 0.36 * L - q.x)), head = min(((L - q.x) * 0.60 - abs(q.y)) * 0.857, q.x - 0.28 * L), m = max(shaft, head); vec3 mown = vec3(0.360, 0.285, 0.112) * (1.0 + 0.16 * bands8(q.y, 4.5, metres)) * (0.85 + 0.3 * fine); c = mix(c, vec3(0.024, 0.030, 0.010), 0.72 * smoothstep(-15.0 - px, -2.0, m)); c = mix(c, mown, smoothstep(-px, px, m)); }
    else if (k == 1) { float e = q.x + abs(q.y) * 0.85, u = e / (0.62 * L) + 1.4, a = (fract(u) - 0.5) * 0.62 * L, m = min(0.105 * L - abs(a), 0.62 * L - abs(q.y)); if (u < 0.0 || u > 3.0) m = -99.0; c = mix(c, c * 0.55, 0.6 * smoothstep(-6.0 - px, 0.0, m)); float cloth = 1.0; if (wide8 < 1.6) { vec2 h = abs(fract(vec2(q.y / 9.0, a / 6.5)) - 0.5); cloth = mix(1.0 - smoothstep(0.42, 0.46, max(h.x, h.y)), 0.86, smoothstep(0.5, 1.6, wide8)); } c = mix(c, vec3(0.62, 0.63, 0.64) * (0.88 + 0.24 * fine), smoothstep(-px, px, m) * cloth); }
    else if (k == 2) { vec2 u = vec2(q.x / (2.0 * L) + 0.5, q.y / (0.6875 * L) + 0.5); if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) { float a = textureGrad(uSignWord, u, vec2(wide8 / (2.0 * L), 0.0), vec2(0.0, wide8 / (0.6875 * L))).r; c = mix(c, c * 0.50, 0.65); c = mix(c, vec3(0.66, 0.66, 0.65) * (0.88 + 0.24 * fine), smoothstep(0.35, 0.65, a)); } }
    else { float r = length(q), w = 0.075 * L + 1.2 * wide8, m = 1.0 - smoothstep(w * 0.5, w, abs(r - 0.86 * L)), dash = 0.45 + 0.55 * step(0.5, fract(atan(q.y, q.x) * 3.8197 + uTime * 0.25)); c = mix(c, s8.w > 1.0 ? vec3(0.16, 0.95, 0.22) : vec3(1.05, 0.98, 0.85), m * dash * 0.92 * min(s8.w, 1.0)); if (s8.w > 1.0) c = mix(c, vec3(0.16, 0.95, 0.22), 0.16 * (1.0 - smoothstep(0.80 * L, 0.86 * L, r))); }
  }
}
`;
const PARS = FIELD_GLSL + SIGNET_SHADE + /* glsl */`
uniform sampler2D uWays8, uRills; uniform float uFrost8; uniform vec2 uWind8;
const vec3 TONE8[10] = vec3[10](${TONES.map(v3).join(', ')});
float shade8 = 0.0, wide8 = 1.0; Field8 F8; vec2 way8 = vec2(63.0); float town8 = 0.0;
float grey8(sampler2D t, int c, vec2 at, vec2 x, vec2 y, float size) { return textureGrad(t, at / size, x / size, y / size)[c] - 0.5; }
// a line every 'gap' metres, 'half1' wide to each side, at 'v' across; it goes over into its mean before it shimmers (px: metres of ground under a point, across the lines)
float rows8(float v, float gap, float half1, float px) { float d = abs(fract(v / gap + 0.5) - 0.5) * gap, s = max(px * 0.6, 0.03), mean = 2.0 * half1 / gap; return mix(mean, (1.0 - smoothstep(half1 - s, half1 + s, d)) * min(1.0, half1 / (0.6 * px + 0.001) + 0.0001), 1.0 - smoothstep(gap * 0.20, gap * 0.42, px)); }
float bands8(float v, float gap, float px) { float a = fract(v / (2.0 * gap)); float s = clamp(px / gap, 0.02, 0.5); return (smoothstep(0.0, s, a) - smoothstep(0.5, 0.5 + s, a) - 0.5) * (1.0 - smoothstep(0.35, 0.8, px / gap)); }
vec3 field9(vec2 land, float mid, float fine, float big, float night) {
  int k = F8.kind; if (k == 9 && land.x < -9200.0 && land.x > -12900.0 && land.y > 900.0 && land.y < 2100.0) k = 4; vec2 side = vec2(-F8.up.y, F8.up.x), at = F8.at, gx = vec2(dot(goX, F8.up), dot(goX, side)), gy = vec2(dot(goY, F8.up), dot(goY, side)); float edge = min(F8.side, min(F8.end, F8.border));
  // (the last twelve metres before a field's short end are worked across: where they turned the plough)
  if (F8.end < 12.0 && k != 7 && k != 4 && k != 8) { at = at.yx; gx = gx.yx; gy = gy.yx; }
  float px = max(length(vec2(gx.y, gy.y)), 0.02), all = max(length(gx), length(gy)); vec2 st = at.yx, sx = gx.yx, sy = gy.yx; vec3 c = TONE8[k]; float g = 0.0, one = F8.seed;
  c *= mix(vec3(0.86, 0.90, 0.96), vec3(1.15, 1.08, 0.98), fract(one * 7.13)); c *= 0.90 + 0.20 * mid;
  if (k == 0) { g = all < 2.4 ? 1.1 * grey8(uOwn, 1, st, sx, sy, 30.0) : 0.0; c *= 1.0 + 0.16 * bands8(at.y, 9.0, px); c = mix(c, vec3(0.125, 0.085, 0.040), 0.40 * rows8(at.y + 3.0, 27.0, 0.45, px));
    // (bales: round ones, in rows as the machine dropped them, each with its shadow)
    if (one > 0.30 && all < 3.2 && edge > 9.0) { vec2 b = vec2(at.x / 37.0, at.y / 27.0), i = floor(b), q = (b - i - 0.5) * vec2(37.0, 27.0); q.x += 22.0 * (dice8(int(i.x), int(i.y), F8.n + 31) - 0.5); float there = step(dice8(int(i.x), int(i.y), F8.n + 32), 0.85), soft = max(0.18, all * 0.6), fade = 1.0 - smoothstep(1.4, 3.2, all); vec2 s8 = vec2(dot(uSunAz, F8.up), dot(uSunAz, side)); float run = min(1.7 * length(uSunDir.xz) / max(uSunDir.y, 0.04), 13.0); vec2 e = q + s8 * clamp(dot(q, -s8), 0.0, run);
      shade8 = max(shade8, there * fade * (1.0 - smoothstep(0.95 - soft, 1.0 + soft, length(e)))); float in1 = there * fade * (1.0 - smoothstep(0.95 - soft, 1.0 + soft, max(abs(q.x) * 1.05, abs(q.y) * 0.8))); c = mix(c, vec3(0.33, 0.225, 0.088) * (0.85 + 0.35 * dot(q, s8)), in1); if (in1 > 0.4) shade8 = 0.0; } }
  else if (k == 1) { g = all < 2.4 ? 1.25 * grey8(uOwn, 0, st, sx, sy, 34.0) : 0.0; c = mix(c, vec3(0.080, 0.046, 0.013), 0.75 * rows8(at.y, 24.0, 0.55, px));      // (the wind in it: broad waves that run, pale where the ears lie over)
    if (all < 14.0) { vec2 wind = p - uWind8; float wave = textureLod(uNoise, wind / 210.0, max(0.0, log2(all * 128.0 / 210.0))).r - 0.5 + 0.7 * (textureLod(uNoise, wind / 63.0 + 0.4, max(0.0, log2(all * 128.0 / 63.0))).g - 0.5); c *= 1.0 + 0.85 * wave * (1.0 - smoothstep(6.0, 14.0, all)); } }
  else if (k == 2) { g = all < 1.2 ? 1.3 * grey8(uOwn, 2, st, sx, sy, 13.0) : 0.0; c *= 1.0 + 0.30 * bands8(at.y, 7.0, px) * (0.5 + abs(dot(uSunAz, side))); c = mix(c, c * vec3(1.35, 1.25, 1.15), smoothstep(0.45, 0.62, mid) * 0.6); }
  else if (k == 3) { g = all < 1.8 ? 1.15 * grey8(uOwn, 3, st, sx, sy, 22.0) : 0.0; c = mix(c, vec3(0.066, 0.047, 0.027), 0.8 * rows8(at.y, 24.0, 0.5, px)); c = mix(c, vec3(0.068, 0.055, 0.025), 0.35 * smoothstep(0.50, 0.66, mid)); }
  else if (k == 4) { g = all < 3.0 ? 1.2 * grey8(uRills, 1, land, goX, goY, 60.0) : 0.0; c = mix(c, vec3(0.100, 0.078, 0.030), 0.6 * smoothstep(0.42, 0.64, fine * 0.5 + mid * 0.5)); }
  else if (k == 5) { g = all < 0.9 ? 0.9 * grey8(uRills, 3, st, sx, sy, 27.0) * (1.0 - smoothstep(0.35, 0.9, all)) : 0.0; c *= 1.0 - 0.45 * rows8(at.y, 3.0, 0.55, px) + 0.16; c *= 1.0 + 0.14 * bands8(at.y, 24.0, px); }
  else if (k == 6) { g = all < 1.6 ? 0.9 * grey8(uRills, 1, land, goX, goY, 40.0) : 0.0; c = mix(c, vec3(0.032, 0.046, 0.014), 0.50 * rows8(at.y, 4.0, 1.1, px)); if (all < 1.1) { vec2 b = at / vec2(2.3, 2.0), i = floor(b); float o = dice8(int(i.x), int(i.y), F8.n + 41); vec2 q = (b - i - 0.5) * vec2(2.3, 2.0) + 0.9 * vec2(fract(o * 17.0) - 0.5, fract(o * 91.0) - 0.5); float soft = max(0.08, all * 0.6); c = mix(c, vec3(0.46, 0.105, 0.006), step(o, 0.42) * (1.0 - smoothstep(0.42 - soft, 0.42 + soft, length(q)))); } else c = mix(c, vec3(0.24, 0.072, 0.009), 0.24); }
  else if (k == 7) { g = all < 3.0 ? 1.0 * grey8(uRills, 1, land, goX, goY, 60.0) : 0.0; c *= 1.0 + 0.26 * bands8(at.y, 11.0, px); }
  else { g = all < 3.0 ? 1.1 * grey8(uRills, 1, land, goX, goY, 60.0) : 0.0; if (k == 8 && all < 4.0) { vec2 b = at / 9.0, i = floor(b), q = (b - i - 0.5) * 9.0; float o = dice8(int(i.x), int(i.y), 51), soft = max(0.2, all * 0.6), r1 = length(q) + 1.6 * grey8(uRills, 3, land, goX, goY, 21.0); vec2 s8 = vec2(dot(uSunAz, F8.up), dot(uSunAz, side)), e = q + s8 * 3.2; shade8 = max(shade8, 0.8 * (1.0 - smoothstep(2.3 - soft, 2.6 + soft, length(e)))); float in1 = step(o, 0.93) * (1.0 - smoothstep(2.4 - soft, 2.5 + soft, r1)); c = mix(c, mix(vec3(0.16, 0.12, 0.03), vec3(0.23, 0.09, 0.025), fract(o * 5.0)) * (0.8 + 0.25 * dot(q, s8)), in1); if (in1 > 0.4) shade8 = 0.0; } else if (k == 8) c = mix(c, vec3(0.11, 0.062, 0.016), 0.3); }
  c *= clamp(1.0 + 1.55 * g + 0.40 * (fine - 0.5) + 0.35 * (big - 0.5), 0.35, 1.75);
  // (from far off no single strip is told any more: the parish has the mean of them)
  return mix(c, vec3(0.122, 0.084, 0.030) * (0.86 + 0.28 * mid), smoothstep(0.30, 0.75, px / F8.wide)); }
`;
// which of the two, wood or field, a place is, to the metre: what the picture of the grounds says is twenty metres wide
const WEIGH = /* glsl */`
  { wide8 = max(metres, 0.45 * max(length(goX), length(goY))); F8 = field8(land); float all1 = w.x + w.w; if (inside < 1.0) { float w1 = max(smoothstep(-18500.0, -20500.0, land.x + 900.0 * (mid - 0.5)), smoothstep(-18500.0, -20500.0, land.y + 900.0 * (mid - 0.5))); w = mix(vec4(1.0 - w1, 0.0, 0.0, w1), w, inside); all1 = 1.0; }
    else { float tree1 = w.w / max(all1, 0.01), soft1 = 0.10 + smoothstep(8.0, 40.0, metres); tree1 = clamp((tree1 - 0.42) / soft1 + 0.5, 0.0, 1.0); w.w = all1 * tree1; w.x = all1 - w.w; }
    vec4 y8 = textureLod(uWays8, land / 40960.0 + 0.5 + 0.5 / 1024.0, 0.0); way8 = (y8.rg - 0.50196) * 127.5; if (y8.a > 0.72 || inside < 1.0) way8 = vec2(63.0); town8 = clamp(1.25 * y8.b - 0.25 + 0.7 * (mid - 0.5), 0.0, 1.0) * step(0.004, y8.b); }
`;
const WORDS = /* glsl */`
  float night8 = smoothstep(4.0, 9.0, uAmbK);
  if (w.x > 0.01) {
    vec3 c8 = abs(land.x) < 24500.0 && abs(land.y) < 24500.0 ? field9(land, mid, fine, big, night8) : vec3(0.122, 0.084, 0.030) * (0.86 + 0.28 * mid); vec2 side8 = vec2(-F8.up.y, F8.up.x);
    // what lies between two fields: a strip of rough grass, a track with two ruts along the short ends, and hedges: where one stands it has its foot here, and throws its shadow into the field behind it
    float px8 = max(0.12, 0.7 * metres), hs8 = hedgeSide8(F8), he8 = hedgeEnd8(F8), hb8 = hedgeBorder8(F8), few8 = smoothstep(9.0, 26.0, metres), dw8 = textureLod(uNoise, land / 53.0, max(0.0, log2(wide8 * 128.0 / 53.0))).g; vec3 rough8 = mix(vec3(0.050, 0.050, 0.017), vec3(0.098, 0.070, 0.026), dw8);
    c8 = mix(c8, rough8, (1.0 - smoothstep(0.7 - px8, 0.9 + px8, F8.side)) * min(1.0, 1.6 / (0.7 + metres)) * 0.85); if (he8 < 0.5) { float t8 = F8.end; c8 = mix(c8, mix(rough8, vec3(0.125, 0.098, 0.062), 1.0 - smoothstep(0.35, 0.55 + px8, abs(t8 - 0.9))), (1.0 - smoothstep(2.0 - px8, 2.3 + px8, t8)) * min(1.0, 3.2 / (1.0 + metres))); }
    float low8 = clamp(length(uSunDir.xz) / max(uSunDir.y, 0.05), 0.0, 12.0), high8 = (3.0 + 2.6 * dw8 + 11.0 * smoothstep(0.60, 0.72, textureLod(uNoise, land / 97.0 + 0.3, max(0.0, log2(wide8 * 128.0 / 97.0))).r)) * low8, k8s = dot(side8 * F8.sideWay, -uSunAz), k8e = dot(F8.up * F8.endWay, -uSunAz), k8b = dot(F8.borderWay, -uSunAz), up8 = smoothstep(0.02, 0.10, uSunDir.y);
    float hedge8 = max(max(hs8 * (1.0 - smoothstep(1.5 - px8, 1.7 + px8, F8.side)), he8 * (1.0 - smoothstep(1.6 - px8, 1.8 + px8, F8.end))), hb8 * (1.0 - smoothstep(2.0 - px8, 2.3 + px8, F8.border))) * min(1.0, 3.4 / (0.8 + metres));
    float cast8 = max(max(hs8 * step(0.02, k8s) * (1.0 - smoothstep(high8 * k8s - px8, high8 * k8s + 1.2 + px8, F8.side)), he8 * step(0.02, k8e) * (1.0 - smoothstep(high8 * k8e - px8, high8 * k8e + 1.2 + px8, F8.end))), hb8 * step(0.02, k8b) * (1.0 - smoothstep(high8 * k8b - px8, high8 * k8b + 1.2 + px8, F8.border)));
    c8 = mix(c8, mix(vec3(0.030, 0.029, 0.010), vec3(0.078, 0.036, 0.012), dw8), 0.92 * hedge8 * (1.0 - town8)); shade8 = max(shade8, cast8 * 0.80 * up8 * (1.0 - 0.6 * few8) * (1.0 - town8));
    // meadows by the river, reeds at its edge
    float wet8 = smoothstep(-150.0, -90.0, shoreM + 40.0 * (mid - 0.5)); if (wet8 > 0.0) c8 = mix(c8, mix(vec3(0.052, 0.068, 0.021), vec3(0.108, 0.090, 0.033), smoothstep(0.35, 0.65, 0.6 * fine + 0.4 * dw8)) * (1.0 + 1.2 * (metres < 3.0 ? grey8(uRills, 1, land, goX, goY, 60.0) : 0.0)), wet8); c8 = mix(c8, vec3(0.17, 0.110, 0.045) * (0.6 + 0.8 * dw8), smoothstep(-16.0 - 9.0 * dw8, -7.0, shoreM));
    // villages: gardens, orchards and yards between the houses
    if (town8 > 0.01) { vec2 g8 = vec2(dot(land, F8.up), dot(land, side8)) / vec2(31.0, 24.0), i8 = floor(g8), e8 = (0.5 - abs(g8 - i8 - 0.5)) * vec2(31.0, 24.0); float o8 = dice8(int(i8.x), int(i8.y), 61); vec3 y8 = o8 < 0.35 ? vec3(0.044, 0.062, 0.018) : o8 < 0.55 ? vec3(0.092, 0.062, 0.030) : o8 < 0.75 ? vec3(0.076, 0.050, 0.020) : vec3(0.036, 0.048, 0.015); y8 *= 0.75 + 0.5 * fine; y8 = mix(y8, vec3(0.032, 0.028, 0.011), (1.0 - smoothstep(0.5, 0.9 + px8, min(e8.x, e8.y))) * min(1.0, 1.4 / (0.6 + metres))); c8 = mix(c8, y8, smoothstep(0.35, 0.6, town8 + 0.25 * (mid - 0.5))); }
    // roads: stone and gravel between two verges
    { float d8 = abs(way8.x), half8 = 3.4; bool field8r = abs(land.y - ${f(BASE.z)}) < 62.0 && land.x > ${f(BASE.x - 1520)} && land.x < ${f(BASE.x + 1520)}; if (field8r) half8 = 13.0; if (d8 < 24.0) { c8 = mix(c8, rough8 * 1.05, (1.0 - smoothstep(half8 + 4.0, half8 + 5.5 + px8, d8)) * 0.9); vec3 road8 = field8r ? vec3(0.105, 0.102, 0.098) * (0.85 + 0.3 * fine) : mix(vec3(0.150, 0.130, 0.098), vec3(0.108, 0.097, 0.078), smoothstep(0.5, 1.1, abs(d8 - 1.4))) * (0.8 + 0.4 * fine); if (field8r) { road8 = mix(road8, vec3(0.42), rows8(land.x, 30.0, 7.0, metres) * (1.0 - smoothstep(0.22, 0.30 + px8, d8)) * min(1.0, 0.5 / (0.1 + metres))); road8 = mix(road8, vec3(0.38), (1.0 - smoothstep(0.3, 0.45 + px8, abs(d8 - 12.0))) * min(1.0, 0.7 / (0.1 + metres))); }
      c8 = mix(c8, road8, (1.0 - smoothstep(half8 - px8, half8 + px8, d8)) * min(1.0, 2.0 * half8 / (0.4 * half8 + metres))); if (!field8r) shade8 = max(shade8, 0.5 * up8 * (1.0 - smoothstep(6.0, 12.0, d8)) * smoothstep(0.35, 0.65, dw8)); } }
    { float d8 = abs(way8.y); if (d8 < 20.0) { c8 = mix(c8, rough8, 1.0 - smoothstep(9.0, 16.0, d8)); c8 = mix(c8, vec3(0.105, 0.095, 0.088), (1.0 - smoothstep(4.6 - px8, 5.2 + px8, d8)) * min(1.0, 9.0 / (4.0 + metres))); } }
    sign8(land, fine, c8);
    // Parade Field: its runway, the way beside it, the apron
    { vec2 e8 = land - vec2(${f(PARADE.x)}, ${f(PARADE.z)}), q8 = vec2(e8.x * 0.8660254 + e8.y * 0.5, e8.y * 0.8660254 - e8.x * 0.5); if (abs(q8.x) < 1560.0 && abs(q8.y) < 480.0) { float m8 = max(0.15, 0.7 * metres); vec3 lawn8 = vec3(0.118, 0.122, 0.046) * (0.8 + 0.4 * fine) * (1.0 + 0.10 * bands8(q8.y, 14.0, metres)); c8 = mix(c8, lawn8, smoothstep(480.0, 420.0, abs(q8.y)) * smoothstep(1560.0, 1500.0, abs(q8.x))); vec3 slab8 = vec3(0.155, 0.150, 0.140) * (0.86 + 0.28 * mid) * (1.0 - 0.14 * max(rows8(q8.x, 12.0, 0.12, metres), rows8(q8.y, 12.0, 0.12, metres))), tar8 = vec3(0.072, 0.071, 0.072) * (0.8 + 0.4 * fine);
      float run8 = (1.0 - smoothstep(23.0 - m8, 23.0 + m8, abs(q8.y))) * step(abs(q8.x), ${f(PARADE.length / 2)}), taxi8 = (1.0 - smoothstep(9.0 - m8, 9.0 + m8, abs(q8.y - 84.0))) * step(abs(q8.x), ${f(PARADE.length / 2)}), link8 = step(abs(q8.y - 42.0), 44.0) * (1.0 - smoothstep(9.0 - m8, 9.0 + m8, min(abs(abs(q8.x) - ${f(PARADE.length / 2 - 12)}), abs(q8.x + 200.0)))), apron8 = step(abs(q8.x), 700.0) * step(92.0, q8.y) * step(q8.y, 250.0);
      c8 = mix(c8, slab8, max(apron8, max(taxi8, link8))); c8 = mix(c8, tar8, run8); if (run8 > 0.1) { c8 = mix(c8, vec3(0.44), run8 * min(1.0, 0.9 / (0.3 + metres)) * max(rows8(q8.x, 60.0, 15.0, metres) * (1.0 - smoothstep(0.45, 0.6 + m8, abs(q8.y))), 1.0 - smoothstep(0.45, 0.6 + m8, abs(abs(q8.y) - 21.5)))); float z8 = ${f(PARADE.length / 2)} - abs(q8.x); c8 = mix(c8, vec3(0.42), step(12.0, z8) * step(z8, 42.0) * rows8(q8.y + 1.8, 3.6, 0.9, metres) * 0.9); } shade8 *= 1.0 - max(run8, apron8); } }
    alb = mix(alb, c8, w.x); N = normalize(mix(N, Ng, 0.4 * w.x)); shade8 *= w.x;
  }
  if (w.y > 0.01) { // stone, brick and soot
    vec2 e8 = land - vec2(9000.0, -2000.0); float r8 = length(e8), px8 = max(0.12, 0.7 * metres); vec3 c8;
    if (r8 < 6100.0) { float cob8 = metres < 0.5 ? 1.3 * grey8(uRills, 0, land, goX, goY, 11.0) : 0.0, dw8 = textureLod(uNoise, land / 53.0, max(0.0, log2(wide8 * 128.0 / 53.0))).g; c8 = mix(vec3(0.070, 0.068, 0.067), vec3(0.098, 0.088, 0.074), mid) * (1.0 + cob8) * (0.78 + 0.44 * fine); c8 = mix(c8, vec3(0.215, 0.120, 0.022), 0.45 * smoothstep(0.56, 0.74, dw8 + 0.25 * (mid - 0.5)));      // (leaves that the wind has swept together)
      float sub8 = smoothstep(4180.0, 4240.0, r8); if (sub8 > 0.0) { vec3 yard8 = mix(vec3(0.046, 0.058, 0.018), vec3(0.088, 0.062, 0.028), smoothstep(0.40, 0.60, dw8)) * (0.75 + 0.5 * fine); c8 = mix(c8, yard8, sub8 * 0.85); }
      if (abs(r8 - 3475.0) < 24.0) { float d8 = abs(r8 - 3475.0); c8 = mix(c8, vec3(0.092, 0.090, 0.090) * (0.85 + 0.3 * fine), 1.0 - smoothstep(8.0 - px8, 8.0 + px8, d8)); }
      // (the avenues: a wide way of worn stone between two walks under yellow trees)
      { float a8 = 1e4; ${SPOKES.map(s => `{ vec2 b = land - vec2(${f(s.x0)}, ${f(s.z0)}), d = vec2(${Math.cos(s.a).toFixed(6)}, ${Math.sin(s.a).toFixed(6)}); float u = dot(b, d); if (u > -30.0 && u < ${f(Math.hypot(s.x1 - s.x0, s.z1 - s.z0))}) a8 = min(a8, abs(b.y * d.x - b.x * d.y) * ${(22 / (s.wide / 2)).toFixed(3)}); }`).join(' ')}
        if (a8 < 22.0) { vec3 way9 = vec3(0.100, 0.097, 0.095) * (0.85 + 0.3 * fine); c8 = mix(c8, way9, 1.0 - smoothstep(9.0 - px8, 9.0 + px8, a8)); c8 = mix(c8, vec3(0.42, 0.255, 0.050), 0.75 * smoothstep(3.6 + px8, 2.0, abs(a8 - 14.5)) * smoothstep(0.30, 0.52, dw8) * (1.0 - 0.5 * night8)); } }
    } else { // Overtime and Carry
      float soot8 = 0.5 * mid + 0.5 * fine; c8 = mix(vec3(0.060, 0.053, 0.047), vec3(0.096, 0.086, 0.074), smoothstep(0.36, 0.62, soot8)); bool yard9 = land.x > 690.0; vec2 q8 = land - vec2(2450.0, -6800.0);
      if (yard9 && abs(q8.y) < 120.0 && abs(q8.x) < 1560.0) { c8 = mix(vec3(0.092, 0.080, 0.070), vec3(0.120, 0.104, 0.090), soot8); c8 = mix(c8, vec3(0.055, 0.044, 0.036), 0.6 * rows8(q8.y, 6.0, 1.5, metres)); c8 = mix(c8, vec3(0.26, 0.25, 0.25), 0.8 * rows8(abs(fract(q8.y / 6.0 + 0.5) - 0.5) * 6.0 - 0.72, 90.0, 0.06, metres) * (1.0 - smoothstep(0.3, 1.2, metres))); }
      else { float slab8 = max(rows8(land.x, 24.0, 0.15, metres), rows8(land.y, 24.0, 0.15, metres)); c8 *= 1.0 - 0.35 * slab8; c8 = mix(c8, vec3(0.095, 0.098, 0.045), 0.7 * smoothstep(0.55, 0.66, mid) * smoothstep(0.42, 0.55, fine)); if (land.x < -4400.0 && abs(land.y + 7600.0) < 70.0 || land.x > -2720.0 && land.x < -1000.0 && abs(land.y + 7600.0) < 65.0) { float d8 = abs(land.y + 7600.0); c8 = vec3(0.150, 0.146, 0.138) * (0.85 + 0.3 * fine); c8 = mix(c8, vec3(0.070), 1.0 - smoothstep(24.0 - px8, 24.0 + px8, d8)); c8 = mix(c8, vec3(0.40), rows8(land.x, 60.0, 15.0, metres) * (1.0 - smoothstep(0.45, 0.6 + px8, d8)) * min(1.0, 0.9 / (0.3 + metres))); } }
    }
    alb = mix(alb, c8, w.y);
  }
  if (uFrost8 > 0.0) { float f8 = uFrost8 * (1.0 - river) * smoothstep(0.25, 0.60, 0.5 * fine + 0.5 * mid + 0.15) * (1.0 - 0.45 * w.w - 0.35 * w.y); alb = mix(alb, vec3(0.50, 0.53, 0.58), 0.62 * f8); }
`;
const v = x => Number(x).toFixed(4);
// the roof of the wood: the photograph of one from above, twice over itself, larger and turned; stands of fir in it by the same noise that chooses the trees which stand in it near by (treeVert)
const ROOF = /* glsl */`
  vec3 leafy = vec3(0.0), lean5 = vec3(0.0); float roof = w.w, reach5 = 1.0;
  if (roof > 0.02) {
    vec2 p5 = p, x5 = goX, y5 = goY; if (flat1.y < 0.80) { bool east5 = abs(flat1.x) > abs(flat1.z); float d5 = 0.35, h5 = 1.1; p5 = east5 ? vec2(p.y, vWorld.y * h5 + p.x * d5) : vec2(p.x, vWorld.y * h5 + p.y * d5); x5 = east5 ? vec2(goX.y, goX3.y * h5 + goX.x * d5) : vec2(goX.x, goX3.y * h5 + goX.y * d5); y5 = east5 ? vec2(goY.y, goY3.y * h5 + goY.x * d5) : vec2(goY.x, goY3.y * h5 + goY.y * d5); }
    const float s5 = 150.0; const mat2 t5 = mat2(0.81, 0.586, -0.586, 0.81) / 1.31; float pick5 = smoothstep(0.45, 0.55, vSlow.y + 0.35 * (mid - 0.5)); vec4 c5 = vec4(0.0);
    if (pick5 < 1.0) c5 = textureGrad(uCrowns, p5 / s5, x5 * (0.75 / s5), y5 * (0.75 / s5)) * (1.0 - pick5); if (pick5 > 0.0) c5 += textureGrad(uCrowns, t5 * p5 / s5, t5 * x5 * (0.75 / s5), t5 * y5 * (0.75 / s5)) * pick5;
    float across5 = max(2.0 * min(length(goX), length(goY)), 0.35 * metres), far5 = smoothstep(1.2, 5.0, metres), deep5 = c5.a; vec3 leaf5 = c5.rgb * c5.rgb; float l5 = dot(leaf5, vec3(0.30, 0.60, 0.10));
    float n1 = textureLod(uNoise, land / 610.0 + 0.23, max(0.0, log2(metres * 128.0 / 610.0))).g, n2 = textureLod(uNoise, land / 230.0 + 0.61, max(0.0, log2(metres * 128.0 / 230.0))).r, n3 = vVeil.z, fir5 = 0.22 + 0.78 * smoothstep(0.52, 0.66, n1 + 0.20 * (n2 - 0.5)), gold5 = smoothstep(0.40, 0.62, n3 + 0.5 * (n2 - 0.5)), wine5 = smoothstep(0.55, 0.72, 1.0 - n3 + 0.5 * (n1 - 0.5));
    // (stands: copper beech, gold birch and larch, wine-red maple, dark fir)
    leaf5 = mix(leaf5, l5 * vec3(2.15, 0.94, 0.30), 0.30); leaf5 *= mix(vec3(1.0), vec3(1.10, 1.24, 0.80), 0.75 * gold5) * mix(vec3(1.0), vec3(1.06, 0.66, 0.62), 0.7 * wine5); leaf5 = mix(leaf5, l5 * vec3(0.42, 0.66, 0.40) * 0.85, 0.80 * fir5);
    vec3 slow5 = textureLod(uNoise, mat2(0.94, 0.34, -0.34, 0.94) * p / 143.0 + 0.13, max(0.0, log2(across5 * 128.0 / 143.0))).rgb; float n5a = 0.95 * (slow5.b - 0.30), n5b = 0.0, emb5 = 0.0;
    if (far5 > 0.0) { const mat2 e5 = mat2(0.39, 0.92, -0.92, 0.39) / 73.0; float l5b = max(0.0, log2(across5 * 128.0 / 73.0)); n5b = textureLod(uNoise, e5 * p + 0.3, l5b).g - 0.5; emb5 = n5b + 0.5 - textureLod(uNoise, e5 * (p + uSunAz * 7.0) + 0.3, l5b).g; }
    leafy = leaf5 * vec3(0.74, 0.70, 0.62) * mix(0.42 + 1.05 * deep5, 0.86 + 0.5 * (deep5 - 0.45), far5 * 0.6) * max(1.0 + 0.30 * (fine - 0.5) + n5a * (0.25 + 0.9 * far5) + n5b * 0.9 * far5 + emb5 * 1.7 * far5, 0.25); leafy *= mix(0.62, 1.0, smoothstep(300.0, 900.0, dist));      // (near by the trees stand on it, and what is seen of it lies between them)
    float side5 = smoothstep(0.10, 0.35, 1.0 - flat1.y); leafy *= 1.0 - 0.45 * side5; vec2 heap5 = 1.35 * (slow5.rg - 0.5) - 0.16; float e5b = deep5 - 0.47; lean5 = vec3(heap5.x * (0.5 + 1.1 * far5), 0.0, heap5.y * (0.5 + 1.1 * far5)) * roof; reach5 = mix(1.0, smoothstep(0.05, 0.50, deep5) * 1.12, roof * (1.0 - 0.6 * far5)); reach5 *= 1.0 - 0.45 * roof * side5;
    if (uDayK.w > 0.0) reach5 *= 1.0 - 0.72 * uDayK.w * roof * smoothstep(0.05, 0.80, dot(rd.xz / max(length(rd.xz), 1e-3), uSunAz));
  }`;
const SHADE = /* glsl */`  { vec2 e8 = land - vec2(9000.0, -2000.0); if (dot(e8, e8) < 3.9e7) { vec2 s8 = signetShade(land, vWorld.y + 0.6, vec2(0.0)); sun *= s8.x; open *= s8.y; } }
  if (shade8 > 0.0) { sun *= 1.0 - min(shade8, 1.0); open *= 1.0 - (0.20 + 0.34 * uDayK.w) * min(shade8, 1.0); }
`;
export const groundOf = () => ({ ground,
  grounds: [{ name: 'fields', colour: [0.2, 0.142, 0.06], picture: 'fields', scale: 0.01, strong: 0, patchy: 0 }, { name: 'stone', colour: [0.13, 0.125, 0.12], picture: 'stones', scale: 0.01, strong: 0, patchy: 0.5 }, { name: 'rock', colour: [0.150, 0.138, 0.124], picture: 'rock', scale: 26 }, { name: 'wood', colour: [0.130, 0.070, 0.022], picture: 'crowns', scale: 150, words: ROOF }],
  picture: 'art/charter-ground.webp', drawn: 'art/charter-ground-2.webp', trees: [['art/charter-roof.webp', 768], ['art/charter-trees.webp', 896]], rimGround: [1, 0, 0, 0],
  glsl: { pars: PARS + SIGN_GLSL, weigh: WEIGH, ground: WORDS, shade: SHADE },
});
/** what is where, for the scatter: hedges near the edge of an open field; the wood */
export const hedgeWhere = (x, z) => { const g = lieOf(x, z); if (g.built || g.wood > 0 || g.river > -14 || g.still > -12 || g.rail < 20 || g.road < 8 || outOf(x, z) < 6100) return 0; const f1 = fieldAt(x, z); return f1.kind !== 9 && f1.p.kind !== 1 && Math.min(f1.side, f1.end, f1.border) < 42 ? 1 : 0; };
export const woodWhere = (x, z) => (lieOf(x, z).wood > 0.35 ? 1 : 0);
