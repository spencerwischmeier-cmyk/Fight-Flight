// The tunnels of the line from inside (act 5, RAIL): lining, floor with its rails, two rows of lamps that run past him, and in the Great Bore a hall at the side, half way, where the works are: two cranes, crates, sparks, and something
// enormous under tarpaulins. From outside the opening of every mouth is one surface that shows the depth behind it (ray by ray, the same sums). The mountain in the heights stays whole; who flies in there is held by LAND's `under` and `hold`,
// by the numbers of peaks-line.js (tube, room). In a tunnel's own metres: s along the line, u to the right hand going up, v over the rails.
// On game.scenery.line.bore: lamps(k) all of them 0 to 1 (soft, in half a second); dark(a, b) out between a and b (metres of s; dark() lit again); red(k) red lamps that beat; inside: the tunnel he is in, or null; s; hall { from, to, u, v }: the
// middle of the thing; sparks(k); at(s, u, v) = a place in the world's metres from the country's middle.
import { LINE, TUNNELS, BORE, at } from './peaks-line.js';
import { lampMesh } from './peaks-rail-look.js';
import { SEA_VEILS } from './cloud-sea.js';
import { line } from '../train.js';
import { game } from '../game.js';
const MID = 32768, { sin, cos, PI, abs, hypot, min, max, floor, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = d => d - 65536 * round(d / 65536);
const EVERY = 40, LAMP_V = 36, LAMP_IN = 2.4;          // lamps: metres from one to the next, over the rails, out from the wall
const INNER = /* glsl */`
precision highp float; uniform sampler2D uNoise; uniform vec4 uTun, uHall, uGo; uniform vec3 uDayIn, uFlashAt; uniform float uTime, uCurve;      // uTun: from, to, half the width, how high the wall stands before the vault begins; uHall: from, to, how deep, how high (0: none); uGo: lamps, red, dark from, dark to; uCurve: how the tunnel bends, a metre
vec3 beamL = vec3(0.0);      // (what his own lamps lay on this point, when the others are out)
float texl(vec2 p, float scale, float px) { return log2(max(px, 0.002) * 256.0 / scale); }
vec3 lampHue(float s) { float beat = 0.62 + 0.38 * sin(uTime * 5.0 - s * 0.012); vec3 c = mix(vec3(1.0, 0.63, 0.30), vec3(1.0, 0.07, 0.02) * beat, uGo.y); return c * uGo.x * (1.0 - step(uGo.z, s) * step(s, uGo.w)); }
// the light that falls on a place p (u, v, s) that looks along n, and what of it a wet face throws back along r
vec3 lampsOn(vec3 p, vec3 n, vec3 r, out vec3 back) {
  vec3 sum = vec3(0.0); back = vec3(0.0); float first = floor((p.z - uTun.x - 20.0) / ${EVERY}.0);
  for (int j = 0; j < 2; j++) for (int i = 0; i < 4; i++) { float s = uTun.x + 20.0 + ${EVERY}.0 * (first + float(i) - 1.0), side = float(j) * 2.0 - 1.0; if (s < uTun.x + 4.0 || s > uTun.y - 4.0 || side > 0.0 && s > uHall.x - 4.0 && s < uHall.y + 4.0) continue;
    vec3 d = vec3(side * (uTun.z - ${LAMP_IN}), ${LAMP_V}.0, s) - p; float l2 = dot(d, d), l = sqrt(l2), c = max(dot(n, d) / l, 0.0) * 0.88 + 0.12; vec3 hue = lampHue(s); sum += hue * (c * 1050.0 / (l2 + 170.0) + 0.012); float g = max(dot(r, d) / l, 0.0); back += hue * (pow(g, 36.0) * 5.0 + pow(g, 220.0) * 26.0) * 420.0 / (l2 + 700.0); }
  if (uHall.w > 0.0 && p.z > uHall.x - 160.0 && p.z < uHall.y + 160.0) for (int j = 0; j < 2; j++) for (int i = 0; i < 3; i++) { float s = uHall.x + 50.0 + 150.0 * float(i); vec3 d = vec3(uTun.z + 42.0 + 86.0 * float(j), uHall.w - 9.0, s) - p; float l2 = dot(d, d), l = sqrt(l2), c = max(dot(n, d) / l, 0.0) * 0.9 + 0.10; vec3 hue = mix(vec3(0.78, 0.92, 1.0) * uGo.x * (1.0 - step(uGo.z, s) * step(s, uGo.w)), vec3(0.9, 0.05, 0.015) * uGo.x, uGo.y); sum += hue * (c * 9000.0 / (l2 + 900.0) + 0.03); float g = max(dot(r, d) / l, 0.0); back += hue * pow(g, 90.0) * 6.0; }
  if (uFlashAt.x > 0.0) { vec3 d = vec3(uFlashAt.y, 14.0, uFlashAt.z) - p; float l2 = dot(d, d); sum += vec3(0.62, 0.80, 1.0) * uFlashAt.x * (max(dot(n, d) / sqrt(l2), 0.0) + 0.1) * 900.0 / (l2 + 40.0); }
  return sum;
}
// daylight that comes in at the two mouths
vec3 dayAt(vec3 p, vec3 n) { float a = max(p.z - uTun.x, 0.0), b = max(uTun.y - p.z, 0.0); return uDayIn * ((0.55 + 0.45 * max(-n.z, 0.0)) * (exp(-a / 46.0) + 0.05 * exp(-a / 190.0)) + (0.55 + 0.45 * max(n.z, 0.0)) * (exp(-b / 46.0) + 0.05 * exp(-b / 190.0))); }
// what the wall, vault or floor looks like at p. what: 0 wall and vault, 1 floor, 2 rock of the hall
vec3 inner(vec3 p, vec3 n, vec3 r, float what, float px) {
  vec3 alb; float wet; vec2 q = what > 0.5 && what < 1.5 ? p.zx : vec2(p.z, abs(n.z) > 0.7 ? p.x : p.y > uTun.w && what < 0.5 ? uTun.w + uTun.z * asin(clamp(abs(p.x) / uTun.z, 0.0, 1.0)) * -1.0 + uTun.z * 1.571 : p.y); if (what > 1.5 && abs(n.y) > 0.7) q = p.zx; if (what > 1.5 && abs(n.z) > 0.7) q = p.xy;
  float n1 = textureLod(uNoise, q / vec2(83.0, 61.0), texl(q, 70.0, px)).r, n2 = textureLod(uNoise, q / 17.0 + 0.3, texl(q, 17.0, px)).g, n3 = textureLod(uNoise, q.yx / 5.3, texl(q, 5.3, px)).r;
  if (what > 0.5 && what < 1.5) {
    float t1 = abs(abs(p.x) - 14.0); alb = mix(vec3(0.175, 0.160, 0.143), vec3(0.115, 0.106, 0.098), n1) * (0.5 + 1.0 * n3); wet = smoothstep(0.50, 0.68, n1 * 0.6 + n2 * 0.4) * smoothstep(5.0, 8.0, t1);
    float sl = mix(clamp((0.34 - abs(fract(p.z / 1.25) - 0.5) * 1.25) / px + 0.5, 0.0, 1.0), 0.54, smoothstep(0.35, 1.1, px)) * clamp((3.8 - t1) / px + 0.5, 0.0, 1.0); alb = mix(alb, vec3(0.060, 0.045, 0.034), 0.8 * sl); float r1 = clamp((0.17 - abs(t1 - 2.4)) / px + 0.5, 0.0, 1.0) * min(1.0, 0.34 / px); alb = mix(alb, vec3(0.62), r1); wet = max(wet, r1 * 1.4); alb *= mix(1.0, 0.45, wet * (1.0 - r1));
    n = normalize(n + vec3(n3 - 0.5, 0.0, n2 - 0.5) * 0.5 * (1.0 - min(1.0, wet)));
  } else {
    float run = textureLod(uNoise, vec2(q.x / 7.0, q.y / 170.0), texl(q, 7.0, px)).r; alb = mix(vec3(0.200, 0.186, 0.168), vec3(0.105, 0.100, 0.096), smoothstep(0.30, 0.70, n1)) * (0.45 + 1.1 * n2) * (0.7 + 0.6 * n3); wet = 0.25 + 0.75 * smoothstep(0.48, 0.66, run); alb *= mix(vec3(1.0), vec3(0.40, 0.41, 0.43), 0.8 * smoothstep(0.50, 0.68, run));
    vec3 tilt = vec3(n2 - 0.5, n3 - 0.5, n1 - 0.5) * 1.5 + vec3(0.0, 0.0, n3 - n2); 
    if (what < 0.5) { float a = p.z - uTun.x, e = abs(fract(a / 20.0) - 0.5) * 20.0 - 8.9, rib = clamp(e / px + 0.5, 0.0, 1.0) * min(1.0, 2.2 / px); alb = mix(alb, vec3(0.200, 0.192, 0.178) * (0.75 + 0.5 * n3), rib * 0.85); alb *= 1.0 - 0.55 * smoothstep(1.6, 0.0, abs(e + 0.6)) * (1.0 - rib); tilt *= 1.0 - 0.8 * rib;      // (a rib of masonry every twenty metres, its own shadow beside it)
      if (p.y < 14.0) { float row = floor(p.y / 1.9), id = floor(p.z / 4.1 + 0.5 * mod(row, 2.0)); alb = mix(alb, vec3(0.165, 0.155, 0.140) * (0.72 + 0.5 * fract(sin(id * 12.9 + row * 78.2) * 4375.5)), 0.85); tilt *= 0.35; } alb = mix(alb, vec3(0.30, 0.29, 0.26), 0.8 * clamp((0.45 - abs(p.y - 14.4)) / px + 0.5, 0.0, 1.0) * min(1.0, 0.9 / px)); }
    n = normalize(n + tilt * (1.0 - smoothstep(0.6, 5.0, px)) * 0.8);
  }
  vec3 back, l = lampsOn(p, n, reflect(r, n), back); return alb * (l * 1.15 + beamL + dayAt(p, n) * 1.5 + vec3(0.016, 0.0165, 0.018)) + back * wet * 0.030;
}
vec3 airIn(vec3 c, float d, float s) { vec3 haze = lampHue(s) * 0.050 + vec3(0.0035); haze += uDayIn * 0.45 * (exp(-max(s - uTun.x, 0.0) / 120.0) + exp(-max(uTun.y - s, 0.0) / 120.0)) * 0.5; return mix(haze, c, exp(-d / 1300.0)); }
`;
const VERT = /* glsl */`
precision highp float; attribute vec4 aWay; attribute vec4 aHue; varying vec3 vP, vN, vEye; varying vec4 vHue; varying float vWhat; uniform vec3 uCam;      // aWay: u, v, s, what; aHue: a colour of its own and 1, or 0; uCam: the eye in the tunnel's metres
void main() { vec2 q = position.xz + 32768.0; q += floor((cameraPosition.xz - q) / 65536.0 + 0.5) * 65536.0; vec3 w = vec3(q.x, position.y, q.y) - cameraPosition; vP = aWay.xyz; vWhat = aWay.w; vHue = aHue; vN = normal; vEye = w; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * w, 1.0); }`;
const FRAG = /* glsl */`
${INNER}
varying vec3 vP, vN, vEye; varying vec4 vHue; varying float vWhat; uniform vec3 uCam; uniform vec4 uAxis; uniform float uBeam; uniform vec3 uFore;
void main() {
  vec3 w = vEye; float d = length(w), px = d * 0.0016 / max(0.15, abs(dot(normalize(vN), w) / d)); vec3 dir = w / d, r = vec3(dir.x * uAxis.x + dir.z * uAxis.y, dir.y, dir.x * uAxis.z + dir.z * uAxis.w), n = normalize(vN); px = min(px, d * 0.02 + 0.05); vec3 c; if (uBeam > 0.0) { float f = max(dot(dir, uFore), 0.0); beamL = vec3(1.0, 0.94, 0.82) * uBeam * (pow(f, 8.0) * 2.4 + 0.95) * 20000.0 / (d * d + 20000.0); }
  if (vHue.a > 0.5) { vec3 back, tn = n, l; float m = textureLod(uNoise, vP.zy / 13.0 + vP.xx / 21.0, texl(vP.zy, 13.0, px)).r, k = textureLod(uNoise, vP.zx / 4.1 + vP.yy / 5.0, texl(vP.zy, 4.1, px)).g; vec3 alb = vHue.rgb * (0.55 + 0.9 * m) * (0.75 + 0.5 * k); if (vWhat > 4.5) { float fold = textureLod(uNoise, vec2(vP.z / 9.0, vP.y / 90.0), texl(vP.zy, 9.0, px)).b; tn = normalize(n + vec3(0.0, 0.0, 1.0) * (fold - 0.5) * 2.2); } l = lampsOn(vP, tn, reflect(r, tn), back); c = alb * (l * 0.92 + beamL + dayAt(vP, tn) + vec3(0.012)) + back * (vWhat > 4.5 ? 0.004 : 0.012); }
  else c = inner(vP, n, r, vWhat, px);
  gl_FragColor = vec4(airIn(c, d, vP.z), 1.0);
}`;
// a mouth seen from outside: for each point of the opening the way of the eye is followed until it meets wall, vault or floor
const DOOR_VERT = /* glsl */`
precision highp float; attribute vec4 aWay; attribute vec4 aAxis; attribute vec4 aTun; attribute vec2 aMore; varying vec3 vP, vR, vAt; varying float vDust; varying vec4 vAir4; uniform float uHazeB; varying vec4 vTun; varying vec2 vMore;
void main() { vec2 q = position.xz + 32768.0; q += floor((cameraPosition.xz - q) / 65536.0 + 0.5) * 65536.0; vec3 w = vec3(q.x, position.y, q.y) - cameraPosition; vP = aWay.xyz; vAt = w + cameraPosition; vR = vec3(w.x * aAxis.x + w.z * aAxis.y, w.y, w.x * aAxis.z + w.z * aAxis.w); vDust = length(w); vTun = aTun; vMore = aMore; vAir4 = vec4(0.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * w, 1.0); }`;
const DOOR_FRAG = /* glsl */`
#define uTun tunNow
#define uCurve moreNow.x
#define uHall hallNow
vec4 tunNow, hallNow; vec2 moreNow;
${INNER.replace('uniform vec4 uTun, uHall, uGo;', 'uniform vec4 uGo;').replace('uniform float uTime, uCurve;', 'uniform float uTime;')}
${/* the air between, as the land has it */''}
varying vec3 vP, vR, vAt; varying float vDust; varying vec4 vAir4, vTun; varying vec2 vMore; uniform vec3 uAirIs; uniform float uHazeB; uniform vec2 uVeilRes; uniform sampler2D uCloudTex;
${SEA_VEILS}
void main() {
  tunNow = vTun; moreNow = vMore; hallNow = vec4(1e6, 1e6, 0.0, 0.0); vec3 r = normalize(vR), p0 = vP, n = vec3(0.0, 1.0, 0.0); float in1 = vMore.y, t = 0.0, what = 1.0, c = 0.0; if (r.z * in1 < 0.02) r.z = 0.02 * in1;
  for (int i = 0; i < 3; i++) { float tf = r.y < -1e-4 ? -p0.y / r.y : 1e5, tw = abs(r.x) > 1e-5 ? ((sign(r.x) * uTun.z + c) - p0.x) / r.x : 1e5; vec2 o = vec2(p0.x - c, p0.y - uTun.w), e = r.xy; float A = dot(e, e), B = dot(o, e), C = dot(o, o) - uTun.z * uTun.z, D = max(B * B - A * C, 0.0), tv = A > 1e-8 ? (-B + sqrt(D)) / A : 1e5, yw = p0.y + r.y * tw; float ts = yw < uTun.w ? tw : tv; t = max(min(tf, ts), 0.0); what = tf < ts ? 1.0 : 0.0; float s1 = t * r.z; c = uCurve * s1 * s1 * 0.5; }
  float len1 = uTun.y - uTun.x, gone1 = len1 > 1500.0 ? smoothstep(420.0, 900.0, t) : 0.0, out1 = 0.0;          // (round the long bend there is nothing but the dark; through a short one he sees the day at its end, as far as the bend lets him)
  if (len1 < 1500.0) { float z1 = in1 > 0.0 ? uTun.y : uTun.x, te = (z1 - p0.z) / r.z; vec3 a1 = p0 + r * te, m1 = p0 + r * te * 0.5; float ce = uCurve * len1 * len1 * 0.5; a1.x -= ce; m1.x -= ce * 0.25; vec2 k1 = vec2(a1.y < uTun.w ? abs(a1.x) : length(vec2(a1.x, a1.y - uTun.w)), m1.y < uTun.w ? abs(m1.x) : length(vec2(m1.x, m1.y - uTun.w))); out1 = smoothstep(1.5, -1.5, k1.x - uTun.z) * smoothstep(1.5, -1.5, k1.y - uTun.z) * step(0.0, a1.y); t = min(t, te); } else t = min(t, 900.0);
  vec3 p = p0 + r * min(t, 4000.0); n = what > 0.5 ? vec3(0.0, 1.0, 0.0) : p.y < uTun.w ? vec3(-sign(p.x - c), 0.0, 0.0) : -normalize(vec3(p.x - c, p.y - uTun.w, 0.0)); p.x -= c; float d = vDust + t, px = d * 0.0016 / max(0.12, abs(dot(n, r)));
  vec3 col = mix(mix(airIn(inner(p, n, r, what, min(px, d * 0.02)), t, p.z), vec3(0.006, 0.005, 0.0045), gone1), mix(dot(uAirIs, vec3(0.3, 0.5, 0.2)) * vec3(0.62, 0.66, 0.56), uAirIs * 1.15 + dot(uAirIs, vec3(0.3, 0.5, 0.2)) * 0.45, smoothstep(-0.10, 0.03, r.y)), out1 * (1.0 - gone1)); float first = uTun.x + 20.0, at0 = in1 > 0.0 ? 0.0 : floor((uTun.y - first - 5.0) / ${EVERY}.0);
  for (int i = 0; i < 9; i++) { float s = first + ${EVERY}.0 * (at0 + in1 * float(i)), far = (s - p0.z) * in1; if (far < 0.0) continue; float bend = uCurve * far * far * 0.5; for (int j = 0; j < 2; j++) { vec3 l = vec3((float(j) * 2.0 - 1.0) * (uTun.z - ${LAMP_IN}) + bend, ${LAMP_V}.0, s) - p0; float a = dot(l, r), size = max(1.7, (vDust + a) * 0.0022); vec3 o = l - r * a; col += lampHue(s) * exp(-dot(o, o) / (size * size)) * 2.6; } }
  vec3 seen1 = mix(uAirIs * 0.6, col, exp(-vDust * uHazeB * 0.45)); if (uCloudSea.w > 0.5) seen1 = throughSea(seen1, vAt, vDust); gl_FragColor = vec4(seen1, 1.0);
}`;

export async function build(kit) {
  if (!kit.land.u) return; const T = kit.THREE, U = kit.uniforms, L = kit.land.u, later = () => new Promise(r => setTimeout(r)), pos = [], nor = [], way = [], hue = [], idx = [], range = {}, F = {};
  const point = (s, u, v, nu, nv, ns, what, c) => { at(s, F); const cs = cos(F.heading), sn = sin(F.heading); pos.push(F.x + cs * u, F.y + v, F.z - sn * u); nor.push(nu, nv, ns); way.push(u, v, s, what); if (c) hue.push(c[0], c[1], c[2], 1); else hue.push(0, 0, 0, 0); return pos.length / 3 - 1; };          // (normals are in the tunnel's own metres: u, v, s)
  const four = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  const flat = (A, B, C, D, n, what, c) => { const q = [A, B, C, D].map(p => point(p[0], p[1], p[2], ...n, what, c)); four(...q); };          // (corners as [s, u, v])
  const box = (s0, s1, u0, u1, v0, v1, c, what = 4) => { flat([s0, u0, v0], [s1, u0, v0], [s1, u0, v1], [s0, u0, v1], [-1, 0, 0], what, c); flat([s0, u1, v0], [s1, u1, v0], [s1, u1, v1], [s0, u1, v1], [1, 0, 0], what, c); flat([s0, u0, v0], [s0, u1, v0], [s0, u1, v1], [s0, u0, v1], [0, 0, -1], what, c); flat([s1, u0, v0], [s1, u1, v0], [s1, u1, v1], [s1, u0, v1], [0, 0, 1], what, c); flat([s0, u0, v1], [s1, u0, v1], [s1, u1, v1], [s0, u1, v1], [0, 1, 0], what, c); flat([s0, u0, v0], [s1, u0, v0], [s1, u1, v0], [s0, u1, v0], [0, -1, 0], what, c); };
  for (const t of TUNNELS) {
    const from = idx.length, r = t.w / 2, foot = t.h - r, N = 14, H = t.hall, S = [], cut = H ? [H.from, H.to] : []; const n = Math.ceil((t.to - t.from) / 40); for (let i = 0; i <= n; i++) S.push(t.from + (t.to - t.from) * i / n); for (const c of cut) S.push(c); S.sort((a, b) => a - b);
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1]; if (b - a < 0.5) continue; const hall = H && a >= H.from - 0.1 && b <= H.to + 0.1;
      { const q = [[a, -r], [b, -r], [b, r], [a, r]].map(([s, u]) => point(s, u, 0, 0, 1, 0, 1)); four(...q); }
      for (const e of [-1, 1]) { if (hall && e === H.side) continue; const q = [[a, 0], [b, 0], [b, foot], [a, foot]].map(([s, v]) => point(s, e * r, v, -e, 0, 0, 0)); four(...q); }
      for (let j = 0; j < N; j++) { if (hall && (H.side > 0 ? j < N / 2 : j >= N / 2)) continue; const p = [j, j + 1].map(k => PI * k / N), q = [[a, p[0]], [b, p[0]], [b, p[1]], [a, p[1]]].map(([s, x]) => point(s, r * cos(x), foot + r * sin(x), -cos(x), -sin(x), 0, 0)); four(...q); }
    }
    if (H) hall(t, H); range[t.id] = { from, n: idx.length - from }; await later();
  }
  // the hall of the works, on the right hand half way up: rock, two cranes, crates, and what lies there under tarpaulins
  function hall(t, H) {
    const r = t.w / 2, e = H.side, U1 = r + H.deep, h = H.h, a = H.from, b = H.to, n = 10, foot = t.h - r;
    for (let i = 0; i < n; i++) { const s0 = a + (b - a) * i / n, s1 = a + (b - a) * (i + 1) / n; flat([s0, e * (r - 6), -0.06], [s1, e * (r - 6), -0.06], [s1, e * U1, 0], [s0, e * U1, 0], [0, 1, 0], 2); flat([s0, e * U1, 0], [s1, e * U1, 0], [s1, e * U1, h * 0.72], [s0, e * U1, h * 0.72], [-e, 0, 0], 2); flat([s0, e * U1, h * 0.72], [s1, e * U1, h * 0.72], [s1, e * (U1 - 40), h], [s0, e * (U1 - 40), h], [-e * 0.6, -0.8, 0], 2); flat([s0, e * (U1 - 40), h], [s1, e * (U1 - 40), h], [s1, -e * 7, t.h + 0.4], [s0, -e * 7, t.h + 0.4], [0, -1, 0], 2); }
    const top = u => t.h + 0.6 + (h - t.h - 0.4) * (u + 7) / (U1 - 33);
    for (const [s, k] of [[a, 1], [b, -1]]) { flat([s, e * r, -1], [s, e * U1, -1], [s, e * U1, h * 0.72], [s, e * r, h * 0.72], [0, 0, k], 2); flat([s, e * r, h * 0.72], [s, e * U1, h * 0.72], [s, e * (U1 - 40), h + 0.5], [s, e * r, top(r)], [0, 0, k], 2); for (let j = 0; j < 7; j++) { const x0 = PI / 2 * j / 7, x1 = PI / 2 * (j + 1) / 7, u0 = r * cos(x0), u1 = r * cos(x1); flat([s, e * u0, foot + r * sin(x0)], [s, e * u1, foot + r * sin(x1)], [s, e * u1, top(u1)], [s, e * u0, top(u0)], [0, 0, k], 2); } }          // (its end walls, up to where the vault goes on)
    // columns of rock left standing between tunnel and hall
    for (let s = a + 66; s < b - 40; s += 89) { const u = e * (r + 6); box(s - 7, s + 7, min(u - 6, u + 6), max(u - 6, u + 6), 0, h - 2, [0.17, 0.16, 0.145], 4); box(s - 10, s + 10, min(u - 9, u + 9), max(u - 9, u + 9), h - 16, h - 2, [0.17, 0.16, 0.145], 4); }
    // the thing: 330 m from end to end. A block at the one end, a long round body that grows thinner, the cloth hanging between its supports; the cars it stands on show their wheels under the hem
    const m = e * (r + 98), s0 = a + 34, s1 = b - 36, K = 34, prof = x => { const body = x < 0.20 ? 64 - 30 * max(0, 0.03 - x) * 16 : x < 0.27 ? 64 - 22 * (x - 0.20) / 0.07 : 42 - 13 * (x - 0.27) / 0.73, sag = x > 0.27 ? 2.4 * abs(sin((x - 0.27) / 0.73 * PI * 6)) : 1.2 * abs(sin(x * 40)); return body - 2.2 + sag; }, wide = x => (x < 0.22 ? 31 : 31 - 13 * min(1, (x - 0.22) / 0.10) - 3.5 * (x - 0.32));
    const across = [[-1.18, 0.07], [-1.04, 0.42], [-0.84, 0.76], [-0.42, 0.97], [0, 1], [0.42, 0.97], [0.84, 0.76], [1.04, 0.42], [1.18, 0.07]], CLOTH = [0.150, 0.150, 0.112], at1 = (i, j) => { const x = i / K, y = prof(x), w = wide(x), q = across[j], end = i === 0 || i === K ? 0.72 : 1; return [s0 + (s1 - s0) * x + (i === 0 ? 5 : i === K ? -5 : 0), m + q[0] * w * end + (j === 0 || j === 8 ? 1.4 * sin(i * 2.3) : 0), 4 + (q[1] * y + (j % 8 ? 0 : 1.0 * sin(i * 1.7))) * (end < 1 ? 0.9 : 1)]; };
    const nn = (A, B, C) => { const x1 = B[1] - A[1], y1 = B[2] - A[2], z1 = B[0] - A[0], x2 = C[1] - A[1], y2 = C[2] - A[2], z2 = C[0] - A[0]; let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; return [nx, ny, nz]; }, out1 = (N1, A) => { const k = N1[0] * (A[1] - m) + N1[1] * (A[2] - 12) < 0 ? -1 : 1; return N1.map(v => v * k); };
    const net = Array.from({ length: K + 1 }, (_, i) => across.map((_, j) => at1(i, j))), smoothAt = (i, j) => { const A = net[max(0, i - 1)][j], B = net[min(K, i + 1)][j], C = net[i][max(0, j - 1)], D = net[i][min(8, j + 1)]; return out1(nn([0, 0, 0], [B[0] - A[0], B[1] - A[1], B[2] - A[2]], [D[0] - C[0], D[1] - C[1], D[2] - C[2]]), net[i][j]); };
    const ids = net.map((row, i) => row.map((p, j) => point(p[0], p[1], p[2], ...smoothAt(i, j), 5, CLOTH))); for (let i = 0; i < K; i++) for (let j = 0; j < 8; j++) four(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
    for (const i of [0, K]) for (let j = 0; j < 8; j++) { const A = net[i][j], B = net[i][j + 1], C = [A[0], m, 6]; flat(A, B, C, C, [0, 0, i ? 1 : -1], 5, CLOTH); }
    for (let i = 2; i < K; i += 3) for (let j = 0; j < 8; j++) { const A = net[i][j], B = net[i][j + 1], k = 0.35; flat([A[0] - k, A[1] * 1.0 + (A[1] - m) * 0.012, A[2] + 0.35], [A[0] + k, A[1] + (A[1] - m) * 0.012, A[2] + 0.35], [B[0] + k, B[1] + (B[1] - m) * 0.012, B[2] + 0.35], [B[0] - k, B[1] + (B[1] - m) * 0.012, B[2] + 0.35], smoothAt(i, j), 4, [0.42, 0.36, 0.24]); }          // ropes over it
    for (let s = s0 + 8; s < s1 - 6; s += 15) for (const q of [-1, 1]) { const w = wide((s - s0) / (s1 - s0)) * 0.82; box(s - 5.2, s + 5.2, m + q * w - 2.2, m + q * w + 2.2, 0.4, 5.4, [0.050, 0.050, 0.052]); } box(s0 + 2, s1 - 2, m - 9, m + 9, 1, 6, [0.060, 0.060, 0.062]);
    // cranes across the hall, on rails along both sides
    for (const [s, hook] of [[a + 118, 74], [a + 296, 55]]) { const Y = h - 24, u0 = e * (r + 14), u1 = e * (U1 - 8), lo = min(u0, u1), hi = max(u0, u1), c = [0.36, 0.20, 0.035]; for (const d of [-7, 7]) box(s + d - 1.3, s + d + 1.3, lo, hi, Y, Y + 6, c); for (const u of [lo + 2, hi - 2]) box(s - 11, s + 11, u - 2.4, u + 2.4, Y - 3, Y, [0.10, 0.10, 0.10]); const x = m + 6; box(s - 6, s + 6, x - 5, x + 5, Y + 6, Y + 11, [0.12, 0.12, 0.125]); for (const d of [-1.6, 1.6]) box(s + d - 0.22, s + d + 0.22, x - 0.22, x + 0.22, hook, Y + 6, [0.05, 0.05, 0.05]); box(s - 3, s + 3, x - 2, x + 2, hook - 5, hook, c); }
    for (const u of [e * (r + 14), e * (U1 - 8)]) box(a + 1, b - 1, u - 1.6, u + 1.6, h - 32, h - 27, [0.10, 0.105, 0.11]);
    // scaffolds against the thing, crates and shells along the wall
    for (const s of [s0 + 26, s0 + 92, s0 + 168, s0 + 250]) { const u = m - e * (s < s0 + 70 ? 41 : 29); for (const q of [-5, 5]) for (const w of [-3, 3]) box(s + q - 0.3, s + q + 0.3, u + w - 0.3, u + w + 0.3, 0, 34, [0.22, 0.20, 0.16]); for (const v of [9, 18, 27, 33.4]) box(s - 6, s + 6, u - 4, u + 4, v, v + 0.7, [0.17, 0.125, 0.08]); }
    let k = 3; for (let s = a + 22; s < b - 18; s += 13) { k = (k * 7 + 5) % 11; const u = e * (U1 - 12 - (k % 3) * 3), w = 3 + k % 4, v = 3 + (k * 3) % 6; box(s - w, s + w, u - 3.4, u + 3.4, 0, v, k % 3 ? [0.16, 0.115, 0.07] : [0.12, 0.13, 0.11]); if (k % 2) box(s - w * 0.6, s + w * 0.7, u - 2.6, u + 2.4, v, v + 3.4, [0.18, 0.13, 0.08]); }
  }
  const g = new T.BufferGeometry(), F32 = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); F32('position', pos, 3); F32('normal', nor, 3); F32('aWay', way, 4); F32('aHue', hue, 4); g.setIndex(new T.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); pos.length = nor.length = way.length = hue.length = idx.length = 0; await later();      // (the chip has them: the plain lists were kept for the whole flight)
  const V4 = (...a) => ({ value: new T.Vector4(...a) }), own = { uTun: V4(0, 1, 75, 55), uHall: V4(1e6, 1e6, 0, 0), uGo: V4(1, 0, 1e6, 1e6), uDayIn: { value: new T.Vector3(1, 1, 1) }, uFlashAt: { value: new T.Vector3() }, uCurve: { value: 0 }, uCam: { value: new T.Vector3() }, uAxis: V4(1, 0, 0, 1), uBeam: { value: 0 }, uFore: { value: new T.Vector3(0, 0, -1) }, uNoise: U.uNoise ?? L.uNoise, uTime: U.uTime ?? L.uTime, uHazeB: U.uHazeB ?? L.uHazeB, uAirIs: { value: new T.Vector3(0.5, 0.6, 0.7) } }; for (const k of ['uVeilRes', 'uCloudTex', 'uWeather', 'uCloudDist', 'uDrift', 'uCloudSea']) own[k] = U[k] ?? L[k];
  const C0 = at((BORE.from + BORE.to) / 2, {}), body = new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'the tunnels inside', vertexShader: VERT, fragmentShader: FRAG, uniforms: own, side: T.DoubleSide }))); body.name = 'the tunnels inside'; body.frustumCulled = false; body.visible = false; kit.group.add(body); kit.later(() => g.dispose());
  // the mouths from outside
  { const P = [], W = [], A = [], Q = [], M = [], I = []; for (const t of TUNNELS) for (const e of [1, -1]) { const s = e > 0 ? t.from : t.to, r = t.w / 2, foot = t.h - r, o = P.length / 3, n = 14; at(s, F); const cs = cos(F.heading), sn = sin(F.heading), kk = legCurve(s + e * 200), put = (u, v) => { const S = s + e * 3; const p = LINE.place(S, u, v); P.push(p.x, p.y, p.z); W.push(u, v, S, 0); A.push(cs, -sn, -sn, -cs); Q.push(t.from, t.to, r, foot); M.push(kk, e); };
      put(0, foot * 0.6); put(r + 1, -1); for (let j = 0; j <= n; j++) put((r + 1) * cos(PI * j / n), foot + (r + 1) * sin(PI * j / n)); put(-r - 1, -1); for (let j = 1; j < n + 4; j++) { const a = o + j, b = o + (j === n + 3 ? 1 : j + 1); if (e > 0) I.push(o, a, b); else I.push(o, b, a); } }
    const f = new T.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['aWay', W, 4], ['aAxis', A, 4], ['aTun', Q, 4], ['aMore', M, 2]]) f.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); f.setIndex(I); const m = new T.Mesh(f, kit.use(new T.ShaderMaterial({ name: 'the mouths', vertexShader: DOOR_VERT, fragmentShader: DOOR_FRAG, uniforms: own, side: T.FrontSide }))); m.name = 'the mouths of the tunnels'; m.frustumCulled = false; kit.group.add(m); kit.later(() => f.dispose()); kit.railDoors = m; }
  const lit = lampMesh(kit, 130, { value: 1 }); lit.m.name = 'lamps in the tunnel'; lit.m.visible = false; kit.group.add(lit.m); kit.later(() => lit.g.dispose()); await later();
  const want = { lamps: 1, red: 0, sparks: 1 }, me = { inside: null, s: 0, hall: { ...BORE.hall, u: BORE.hall.side * (BORE.w / 2 + 98), v: 22 }, lamps(k = 1) { want.lamps = +k; }, dark(a = 1e6, b = 1e6) { own.uGo.value.z = min(a, b); own.uGo.value.w = max(a, b); }, red(k = 1) { want.red = +k; }, sparks(k = 1) { want.sparks = +k; }, at: (s, u = 0, v = 0) => LINE.place(s, u, v), get lit() { return own.uGo.value.x; }, whole() { want.lamps = 1; want.red = 0; want.sparks = 1; me.dark(); } }; line.bore = me;
  const B = {}, Fo = new T.Vector3(), day = own.uDayIn.value, num = (v, i) => v?.isColor ? [v.r, v.g, v.b][i] : v?.getComponent?.(i) ?? 0.5; let flash = 0, flashT = 0, last = -1e9, lastId = '', lastGo = '';
  kit.each((camera, time, dt) => {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), b = LINE.beside(x, z, c.y, B), G = own.uGo.value; let t = null; if (b) for (const q of TUNNELS) if (b.s > q.from + 2.5 && b.s < q.to - 2.5 && b.up > -8 && b.up < q.h + 3) { const w = LINE.tube(q, b.s, F); if (b.side < w.right + 3 && b.side > -w.left - 3) t = q; }
    // (he is in it already and the eye, behind him, is not: it sees in through the mouth as if it were. And looking in from there, what the land does behind the portal would stand in the way: it is left out)
    let way1 = 0, outside = !t; if (!t && b && game.flight) { const f = game.flight.pos, q = LINE.beside(wrap(f.x - MID), wrap(f.z - MID), f.y, F); if (q) for (const o of TUNNELS) if (q.s > o.from - 1 && q.s < o.to + 1 && q.up > -4 && q.up < o.h && abs(q.side) < o.w / 2 + 2 && (abs(b.s - o.from) < 110 || abs(b.s - o.to) < 110)) t = o; }
    if (t) { camera.getWorldDirection(Fo); way1 = -(Fo.x * sin(b.heading) + Fo.z * cos(b.heading)); const low = b.s - t.from < 75, high = t.to - b.s < 75; if (low && way1 > 0.25 || high && way1 < -0.25) { const K = kit.land; for (const l of K.lots ?? []) l.mesh.visible = false; if (K.tall) K.tall.mesh.visible = false; for (const k of K.scatter?.kinds ?? []) { k.body.visible = false; if (k.dark) k.dark.visible = false; } } }
    { const sl = L.uSunLow?.value ?? U.uSunLow?.value, am = L.uAmbSky?.value ?? U.uAmbSky?.value, sk = (L.uSunK ?? U.uSunK)?.value ?? 1, ak = (L.uAmbK ?? U.uAmbK)?.value ?? 1; if (sl && am) { day.set(num(sl, 0) * sk * 0.10 + num(am, 0) * ak * 1.3, num(sl, 1) * sk * 0.10 + num(am, 1) * ak * 1.3, num(sl, 2) * sk * 0.10 + num(am, 2) * ak * 1.3); own.uAirIs.value.set(num(am, 0) * ak * 1.7, num(am, 1) * ak * 1.7, num(am, 2) * ak * 1.7); } }
    G.x += clamp(want.lamps - G.x, -dt * 2.4, dt * 2.4); G.y += clamp(want.red - G.y, -dt * 2, dt * 2); me.inside = t?.id ?? null; me.s = b ? b.s : 0; body.visible = lit.m.visible = !!t; kit.railDoors.visible = !(t && outside);
    // (looking out, nothing of the hill behind the portal may stand in the opening: the land's corners there go under the floor. Only for the mouth he is nearer to or looks at)
    if (L.uDoorY) { if (!t) L.uDoorY.value = 0; else { const up = way1 > 0, S = up ? t.to : t.from, e = up ? -1 : 1, p = LINE.place(S, 0, 0, F); L.uDoor.value.set(p.x, p.z, -sin(p.heading) * e, -cos(p.heading) * e); L.uDoorY.value = p.y - 5; } }
    if (!t) { own.uBeam.value = 0; lastId = ''; return; }
    if (lastId !== t.id) { lastId = t.id; own.uTun.value.set(t.from, t.to, t.w / 2, t.h - t.w / 2); if (t.hall) own.uHall.value.set(t.hall.from, t.hall.to, t.hall.deep, t.hall.h); else own.uHall.value.set(1e6, 1e6, 0, 0); g.setDrawRange(range[t.id].from, range[t.id].n); last = -1e9; }
    const cs = cos(b.heading), sn = sin(b.heading); own.uAxis.value.set(cs, -sn, -sn, -cs); camera.getWorldDirection(Fo); own.uFore.value.copy(Fo); { const out = b.s > G.z && b.s < G.w ? 1 : 0; own.uBeam.value += ((G.x < 0.5 || out ? 1 : 0.0) - own.uBeam.value) * min(1, dt * 3); }
    // sparks of the works: a cold light that jumps from one place to another
    if ((flashT -= dt) <= 0) { flashT = 0.05 + (Math.random() < 0.1 ? 0.5 * Math.random() : 0); flash = Math.random() < 0.62 ? 0.4 + 1.6 * Math.random() : 0; if (Math.random() < 0.02 || !own.uFlashAt.value.z) { own.uFlashAt.value.y = me.hall.u - 25; own.uFlashAt.value.z = me.hall.from + 60 + 260 * Math.random(); } }
    const near = t.hall && b.s > t.hall.from - 500 && b.s < t.hall.to + 500 && want.sparks > 0 && G.x > 0.3; own.uFlashAt.value.x = near ? flash * want.sparks : 0;
    if (near && flash > 0.8 && Math.random() < dt * 40 && game.combat) { const p = LINE.place(own.uFlashAt.value.z, own.uFlashAt.value.y, 14), C = game.combat, P = C.player.pos, v = new T.Vector3(p.x + MID, p.y, p.z + MID); v.x += 65536 * round((P.x - v.x) / 65536); v.z += 65536 * round((P.z - v.z) / 65536); C._spawn?.('spark', v, (Math.random() - 0.5) * 16, 4 + 9 * Math.random(), (Math.random() - 0.5) * 16, 0.7 + 0.5 * Math.random(), 0.7, 0.2); }
    const go = `${G.x.toFixed(2)} ${G.y.toFixed(2)} ${G.z}`; if (abs(b.s - last) < 30 && go === lastGo && G.y < 0.02) return; last = b.s; lastGo = go; let n = 0; const beat = s => 0.62 + 0.38 * sin(time * 5 - s * 0.012);
    const put = (s, u, v, size, r1, g1, b1, k) => { if (n >= 130 || k < 0.01 || s > G.z && s < G.w) return; const p = LINE.place(s, u, v, F); lit.at.setXYZW(n, p.x + MID, p.y, p.z + MID, size); lit.hue.setXYZW(n++, r1, g1, b1, k); };
    const k0 = max(0, floor((b.s - t.from - 20) / EVERY) - 26), y = G.y; for (let k = k0; k < k0 + 56; k++) { const s = t.from + 20 + EVERY * k; if (s > t.to - 4) break; for (const e of [-1, 1]) { if (t.hall && e === t.hall.side && s > t.hall.from - 4 && s < t.hall.to + 4) continue; const q = beat(s); put(s, e * (t.w / 2 - LAMP_IN), LAMP_V, 3.0, 1, 0.63 * (1 - y) + 0.07 * y, 0.30 * (1 - y) + 0.02 * y, 3.6 * G.x * (1 - y + y * q)); } }
    if (t.hall) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) put(t.hall.from + 50 + 150 * i, t.hall.side * (t.w / 2 + 42 + 86 * j), t.hall.h - 9, 5.0, 0.78, 0.92 * (1 - y) + 0.05 * y, 1.0 - y, 6 * G.x);
    lit.g.instanceCount = n; lit.at.needsUpdate = lit.hue.needsUpdate = true;
  });
  kit.scenery.bore = me; void C0; void abs;
}
// how the line bends at s: 1 / radius, over 0 to the right hand going up
function legCurve(s) { const a = at(s - 40, {}).heading, b = at(s + 40, {}).heading; return -Math.atan2(sin(b - a), cos(b - a)) / 80; }
