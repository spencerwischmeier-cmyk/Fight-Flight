// The hall behind the Long Veil, drawn (VEIL): a skin of rock seen from inside only, along the line of delta-cave.js; the dock's black water on its floor; the falling water as it looks from behind; the lamps; the mouth in the cliff as it
// looks from outside. Its light is its own: every corner of the skin has been told once how much each lamp, the great furnace and the day at both ends give it, and the script only says which lamps still burn (`out`, `red`).
// Four draws, 11,000 triangles, and none of them unless he is in it or before its door. Built with the country (delta.js, things); game.scenery.cave has what a mission may ask.
import { ROCK_PARS } from '../land-worn.js';
import { MOMENT_PARS, castBig } from '../moment.js';
import { noise } from './desert-shape.js';
import { LIT, lightFor } from '../delta-air.js';
import { MID, wrap } from './heights.js';
import { stays } from '../spent.js';
import { game } from '../game.js';
import { IN, OUT, caveAt, alongCave, wayIn, halfAt, floorAt, highAt, cave, LONG, NAVE, WATER } from './delta-cave.js';

const VERT = /* glsl */`
precision highp float;
attribute vec4 aLit; attribute vec3 aWay;      // aLit: what the lamps give (rgb, times four) and the day (a); aWay: metres past the water, metres to the right, 1 where it is the floor
varying vec3 vWorld, vNormal1, vWay; varying vec4 vLit; varying vec3 vSlow; uniform sampler2D uNoise;      // vSlow: what changes only over a hundred metres and more is asked at the corners: how the beds rise and sink, where the rock is hollow
void main() { vec2 c = position.xz + 32768.0; float up1 = position.y - ${WATER.toFixed(1)}; vSlow = vec3(textureLod(uNoise, vec2(aWay.x / 900.0, up1 / 700.0) + 0.3, 2.5).r, textureLod(uNoise, vec2(aWay.x / 470.0 + 0.1, up1 / 260.0 + 0.2 * aWay.y / 150.0), 3.0).b, textureLod(uNoise, (c + position.y * vec2(0.3, 0.2)) / 230.0, 2.5).r); c += floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; vWorld = vec3(c.x, position.y, c.y); vNormal1 = normal; vLit = aLit; vWay = aWay; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (vWorld - cameraPosition), 1.0); }`;
// which lamps burn: they go out from the far end (uOut: metres past the water from which on it is dark), and what is left is red and unsteady (uRed)
const LAMPS = /* glsl */`
uniform float uOut, uFrom, uRed, uBeat; uniform vec3 uDayIn;
vec3 lampsAt(vec3 lit, float s) { float on1 = (1.0 - smoothstep(uOut - 60.0, uOut + 60.0, s)) * smoothstep(uFrom - 90.0, uFrom + 30.0, s); vec3 c = lit * 4.0; return mix(c, dot(c, vec3(0.45)) * vec3(0.86, 0.175, 0.066) * uBeat, uRed) * on1; }
vec3 murk(vec3 col, vec3 lit, float day, float dist) { return mix(lit * 0.075 + uDayIn * day * 0.12 + vec3(0.0030, 0.0026, 0.0022), col, exp(-dist / 640.0)); }      // (wet air that the lamps shine into: what is far in is told by its lamps)`;
// (where the day comes in: the way out, and the water)
const at9 = s => { const p = caveAt(s, 0, {}); return `vec3(${(p.x + MID).toFixed(1)}, ${(p.floor + 75).toFixed(1)}, ${(p.z + MID).toFixed(1)})`; }, ENDS = `varying vec3 vSlow; const vec3 OUT_AT = ${at9(OUT)}, IN_AT = ${at9(-160)};
`;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise, uCliff; uniform float uEase, uPlain, uGoes;
varying vec3 vWorld, vNormal1, vWay; varying vec4 vLit;
const float uBare = 0.0;
${ENDS}${LAMPS}${MOMENT_PARS}${ROCK_PARS}
void main() {
  vec3 to = vWorld - cameraPosition, goX = dFdx(vWorld), goY = dFdy(vWorld); float dist = length(to), metres = max(length(fwidth(vWorld)) * 0.7, 0.02); vec3 rd = to / dist, Ng = normalize(vNormal1); vec2 p = vWorld.xz;
  vec3 lit = lampsAt(vLit.rgb, vWay.x), col; float day = vLit.a;
  if (vWay.z > 0.5 && vWay.x < 905.0) {      // the dock: black water that has the lamps in it, drawn out toward him
    // (what a point of it mirrors is worked out: which wall the look goes on to, how high up it, and how near one of the lamps there)
    float far = clamp(log2(metres) + 2.6, 0.0, 6.0); vec2 r = textureLod(uNoise, p / 31.0 + uGoes * vec2(0.03, 0.05), far).rg + textureLod(uNoise, p.yx / 13.0 - uGoes * vec2(0.07, 0.03), far).rg - 1.0;
    float side = vWay.y, s = vWay.x, f = 0.03 + 0.97 * pow(1.0 - abs(rd.y), 4.0); vec3 d = reflect(rd, normalize(vec3(r.x * 0.16, 1.0, r.y * 0.16))); d.y = abs(d.y) + 0.004;
    float half1 = 168.0, t = min(abs((d.x > 0.0 ? half1 : -half1) - side) / max(abs(d.x), 0.002), 1400.0), up1 = d.y * t, s1 = s - d.z * t, near1 = pow(0.5 + 0.5 * cos((s1 - (d.x > 0.0 ? 94.0 : 70.0)) * 0.101342), 6.0), k = exp(-abs(up1 - 21.0) / 15.0);
    vec3 seen = lampsAt(vec3(1.0, 0.60, 0.26) * (0.035 * exp(-up1 / 70.0) + 0.42 * k * near1) + vec3(0.72, 0.90, 1.0) * 0.012, s1); seen = mix(seen, uDayIn * 0.75, smoothstep(40.0, -20.0, s1)) * (0.6 + 0.4 * smoothstep(160.0, 60.0, up1));
    vec3 h1 = normalize(vec3(-92.0 - side, 40.0, s - 930.0)); seen += lampsAt(vec3(1.0, 0.36, 0.09), 930.0) * pow(max(dot(d, h1), 0.0), 60.0) * 0.9;
    col = vec3(0.012, 0.010, 0.006) * (lit + uDayIn * day) + seen * f;
    // (cold mist lies on it, knee-deep and torn, and takes the colour of whichever lamp is near)
    float up2 = cameraPosition.y - vWorld.y, wisp2 = dot(textureLod(uNoise, p / 330.0 + uGoes * vec2(0.002, 0.006), 0.0).rg, vec2(0.66, 0.34)), much2 = 1.0 - exp(-dist * min(1.0, 13.0 / max(up2, 1.0)) * 0.0085 * (0.25 + 0.95 * smoothstep(0.34, 0.72, wisp2)));
    col = mix(col, lit * vec3(0.17, 0.16, 0.15) + vec3(1.0, 0.44, 0.14) * lampsAt(vec3(0.030), 930.0) * exp(-abs(s - 930.0) / 260.0) + uDayIn * day * 0.34 + vec3(0.0030, 0.0032, 0.0034), 0.88 * much2);
  } else {
    float mid = vSlow.z, fine = textureLod(uNoise, (p + vWorld.y) / 31.0, max(log2(metres) + 2.8, 0.0)).g;
    float turn1 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.4 * (mid - 0.5)); vec2 run = vec2(-sin(turn1 * 0.7853982), cos(turn1 * 0.7853982)); bool level = abs(Ng.y) > 0.74, seam = fwidth(turn1 + (level ? 31.0 : 0.0)) > 0.0; vec4 t; vec3 cut; float far = log2(metres);
    if (level) { t = rockAt(p, seam ? vec2(metres, 0.0) : goX.xz, seam ? vec2(0.0, metres) : goY.xz, far, 0.0); cut = vec3(t.x, 0.0, t.y); }
    else { t = rockAt(vec2(dot(p, run), vWorld.y), seam ? vec2(metres, 0.0) : vec2(dot(goX.xz, run), goX.y), seam ? vec2(0.0, metres) : vec2(dot(goY.xz, run), goY.y), far, turn1 * 0.13); cut = vec3(run.x * t.x, t.y, run.y * t.x); }
    // limestone, blasted out along its beds: thick ones and thin ones that lie nearly level, some eaten back so that the next hangs over with a shadow under it, joints from one to the other, great hollows; long black streaks where water runs down it, a
    // paler band where the dock's water stood higher, sheen where a lamp grazes it. (One crumpled picture over all of it was cloth hung on a frame, round 39)
    float s = vWay.x, up1 = vWorld.y - ${WATER.toFixed(1)}, hollow = vSlow.y, wet = 0.0, lip9 = 0.0, wall9 = 1.0 - 0.55 * abs(Ng.y), pool9 = 0.0; vec3 stone; float lod9 = log2(max(metres, 0.02) * 128.0), y9 = up1 + 26.0 * (vSlow.x - 0.5) + 5.0 * (mid - 0.5) + 1.2 * (fine - 0.5) + 0.05 * s;
    if (vWay.z < 0.5) {
    float bedA = textureLod(uNoise, vec2(s / 640.0, y9 / 118.0), max(lod9 - 6.9, 0.0)).g, bedB = textureLod(uNoise, vec2(s / 210.0 + 0.4, y9 / 37.0), max(lod9 - 5.2, 0.0)).r, split9 = 0.0; if (metres < 1.2) split9 = smoothstep(0.016, 0.0, abs(textureLod(uNoise, vec2(s / 61.0, up1 / 260.0 + floor(y9 / 19.0) * 0.37), max(lod9 - 5.9, 0.0)).r - 0.5)) * (1.0 - smoothstep(0.3, 1.2, metres));
    if (metres < 1.5) lip9 = clamp((bedB - textureLod(uNoise, vec2(s / 210.0 + 0.4, (y9 + 1.5) / 37.0), max(lod9 - 5.2, 0.0)).r) * 9.0, -1.0, 1.0) * smoothstep(1.5, 0.9, metres);
    float streak = textureLod(uNoise, vec2(s / 47.0, up1 / 620.0), max(0.0, log2(metres * 4.0))).r; wet = smoothstep(0.47, 0.62, streak + 0.10 * (fine - 0.5) + 0.12 * (bedA - 0.5)) * (1.0 - abs(Ng.y));
    stone = mix(vec3(0.104, 0.095, 0.080), vec3(0.232, 0.210, 0.170), clamp(0.5 + 2.4 * (bedA - 0.5) + 1.5 * (bedB - 0.5) * wall9, 0.0, 1.0)); stone = mix(stone, vec3(0.170, 0.112, 0.066), 0.40 * smoothstep(0.54, 0.68, 0.6 * mid + 0.4 * streak));      // (iron in it)
    stone *= clamp(1.0 + 0.72 * t.b, 0.6, 1.4) * (1.0 - 0.52 * max(lip9, 0.0) * wall9) * (1.0 + 0.20 * max(-lip9, 0.0)) * (1.0 - 0.45 * split9 * wall9) * (1.0 - 0.60 * wet); stone *= mix(1.0, 0.55, smoothstep(9.0, 2.0, up1));
    } else {
    // (its floor past the dock: broken stone trodden into mud and soot, darker where they drive, and water standing in every hollow of it. Before, dry orange sand)
      float low9 = 0.62 * textureLod(uNoise, p / 143.0 + 0.2, max(lod9 - 7.1, 0.0)).r + 0.38 * textureLod(uNoise, p.yx / 37.0, max(lod9 - 5.2, 0.0)).g, way9 = vWay.y - 70.0 * (vSlow.x - 0.5);
      pool9 = smoothstep(0.448, 0.418, low9 + 0.02 * (fine - 0.5)); stone = mix(vec3(0.168, 0.150, 0.124) * clamp(1.0 + 0.72 * t.b, 0.6, 1.4), vec3(0.110, 0.098, 0.082) * (0.55 + 0.9 * fine), 0.6) * (0.62 + 0.34 * smoothstep(0.42, 0.62, low9)) * (1.0 - 0.30 * smoothstep(30.0, 12.0, abs(way9))); stone *= 1.0 - 0.36 * smoothstep(0.53, 0.43, low9 + 0.05 * (fine - 0.5)); }
    vec3 N = normalize(Ng + cut * 1.05 + vec3(0.0, -0.55 * lip9 * wall9, 0.0)); float lean = clamp(0.72 + 0.72 * dot(N - Ng, vec3(0.0, -1.0, 0.0)) + 0.5 * dot(N, Ng) - 0.22, 0.25, 1.5);      // (the lamps hang low: what looks down is lit, what looks up is not)
    // (they hang low, and smoke has blackened the vault for thirty years: the light dies away up there, and in the hollows)
    vec3 lamp9 = lit * 1.32 / (1.0 + 0.55 * dot(lit, vec3(0.3, 0.6, 0.1))) * mix(1.0, 0.56, smoothstep(26.0, 105.0, up1)) * (0.66 + 0.66 * smoothstep(0.08, 0.80, hollow)); stone *= 1.0 - 0.34 * smoothstep(60.0, 130.0, up1);
    float sheen = wet * pow(1.0 - abs(dot(rd, N)), 3.0);
    // (the day comes in at the two ends and goes along the walls: it finds every edge that stands out to it. Laid on evenly it made them pink felt)
    lamp9 *= 1.0 + 0.7 * smoothstep(930.0, 1300.0, s); vec3 out9 = normalize((s > 1700.0 ? OUT_AT : IN_AT) - vWorld), day9 = mix(uDayIn, vec3(dot(uDayIn, vec3(0.3, 0.5, 0.2))), 0.35) * (day * (0.26 + 2.3 * max(dot(N, out9), 0.0)));
    col = stone * (lamp9 * lean + day9) + (lamp9 * 0.24 + uDayIn * day * 0.30) * sheen; if (pool9 > 0.0) { float f9 = 0.03 + 0.97 * pow(1.0 - abs(rd.y), 4.0); col = mix(col, stone * (lamp9 + day9) * 0.40 + (lamp9 * 0.30 + uDayIn * day * 0.55) * f9, pool9); } lit = lamp9;
    if (uMoAc.x + uMoBc.x > 0.0) col += stone * momentLand(vWorld, N) * 0.3183;
  }
  // (and round the great furnace where the nave ends the air itself is alight: that is what he flies at)
  col = murk(col, lit, day, dist); { float s8 = vWay.x; if (s8 > 300.0 && s8 < 1700.0) col += lampsAt(vec3(1.0, 0.37, 0.10), 930.0) * (0.040 * exp(-abs(s8 - 980.0) / 260.0) * (1.0 - exp(-dist / 420.0))); }
  gl_FragColor = vec4(col, 1.0);
}`;
// the falling water from behind: the day comes through it, in threads that run down
const VEIL_FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise; uniform float uGoes, uThin; uniform vec3 uDayIn;
varying vec3 vWorld, vNormal1, vWay; varying vec4 vLit;
void main() {
  float x = vWay.y, y = vWorld.y, m = max(length(fwidth(vWorld)), 0.02), far = clamp(log2(m * 2.0), 0.0, 6.0);
  float a = textureLod(uNoise, vec2(x / 21.0, y / 160.0 + uGoes * 0.62), far).r, b = textureLod(uNoise, vec2(x / 7.0 + 0.3, y / 74.0 + uGoes * 0.95), far).g, c = textureLod(uNoise, vec2(x / 90.0, y / 400.0 + uGoes * 0.21), 0.0).r;
  float thick = clamp(0.62 + 1.5 * (a - 0.5) + 0.9 * (b - 0.5) + 1.2 * (c - 0.5), 0.0, 1.0), foot = smoothstep(60.0, 0.0, y - ${WATER.toFixed(1)});
  vec3 col = uDayIn * (0.30 + 0.95 * (1.0 - thick) * (1.0 - thick) + 0.34 * smoothstep(0.55, 0.25, b) + 0.22 * foot); gl_FragColor = vec4(col, clamp(mix(0.42 + 0.56 * thick, 1.0, 0.7 * foot) * uThin, 0.0, 1.0));
}`;
// ...and from outside: in the middle of the fall the water is thin, and the hall stands behind it, dark, its two rows of lamps and the furnace at the end: the light he flies at. (Nothing is there: every point asks which wall of the nave the look goes on to)
const THROUGH_FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise; uniform float uGoes, uCall; uniform vec3 uDayIn;
varying vec3 vWorld, vNormal1, vWay; varying vec4 vLit;
void main() {
  float x = vWay.y, up = vWorld.y - ${WATER.toFixed(1)}, r = length(vec2(x / 118.0, (up - 40.0) / 82.0)); if (r > 1.0) discard;
  vec3 rd = normalize(vWorld - cameraPosition); float ax = rd.x > 0.0 ? 158.0 : -158.0, tw = (ax - x) / (rd.x > 0.0 ? max(rd.x, 0.0005) : min(rd.x, -0.0005)), tf = rd.y < -0.0005 ? -up / rd.y : 1e5, tr = rd.y > 0.0005 ? (134.0 - up) / rd.y : 1e5, te = (930.0 - vWay.x) / max(-rd.z, 0.05), t = min(min(tw, te), min(tf, tr)), s1 = vWay.x - rd.z * t, u1 = up + rd.y * t, x1 = x + rd.x * t;
  float near1 = pow(0.5 + 0.5 * cos((s1 - (rd.x > 0.0 ? 94.0 : 70.0)) * 0.101342), 8.0), wall = t == tw ? 1.0 : 0.0; vec3 warm = vec3(1.0, 0.58, 0.24), c = vec3(0.020, 0.014, 0.009);
  c += warm * wall * (0.16 * exp(-abs(u1 - 21.0) / 26.0) + 7.0 * near1 * exp(-abs(u1 - 21.0) / 6.0)); c += warm * (t == tf ? 0.22 * exp(-(158.0 - abs(x1)) / 40.0) * near1 : 0.0);
  vec2 h = vec2(x + rd.x * te + 40.0, up + rd.y * te - 42.0); c += vec3(1.0, 0.40, 0.11) * (9.0 * exp(-dot(h, h) / 1100.0) + 1.5 * exp(-length(h) / 100.0)); c *= exp(-t / 1500.0);
  float m = max(length(fwidth(vWorld)), 0.02), far = clamp(log2(m * 2.0), 0.0, 6.0), y = vWorld.y, a = textureLod(uNoise, vec2(x / 24.0, y / 170.0 + uGoes * 0.55), far).r, b = textureLod(uNoise, vec2(x / 8.0 + 0.3, y / 80.0 + uGoes * 0.85), far).g, thin = clamp(1.16 - 1.7 * max(a - 0.46, 0.0) * 2.2 - 0.9 * max(b - 0.5, 0.0), 0.0, 1.0);
  gl_FragColor = vec4(c, uCall * thin * smoothstep(1.0, 0.62, r) * smoothstep(-2.0, 26.0, up) * 0.92);
}`;
// the hole in the cliff from outside: a dark place under an overhang, creepers hanging from its lip and the forest standing before its foot, and the air of the way there before all of it (a black arch pasted on the wall, before round 37)
const DOOR_FRAG = /* glsl */`
precision highp float;
uniform sampler2D uNoise; uniform vec3 uDayIn; uniform float uOut, uShut;
${LIT}
varying vec3 vWorld, vNormal1, vWay; varying vec4 vLit;
void main() {
  float up = vWay.z * 128.0 - 6.0, side = vWay.y; vec2 q = vec2(side, up); float n1 = texture2D(uNoise, q / 97.0).r - 0.5, n2 = texture2D(uNoise, q / 31.0 + 0.3).g - 0.5, n3 = texture2D(uNoise, q / 7.0).r - 0.5, edge = vLit.a * 1.06 + 0.72 * n1 + 0.46 * n2 + 0.18 * n3;
  // (what hangs from the lip, and what stands before it: higher toward its two sides)
  float over1 = smoothstep(25.0, 75.0, up), hangs = smoothstep(0.40, 0.66, texture2D(uNoise, vec2(side / 19.0, up / 260.0)).g + 0.5 * n1), trees = 7.0 + 46.0 * (texture2D(uNoise, vec2(side / 83.0, 0.31)).r - 0.30) + 16.0 * n2 + 9.0 * n3 + 0.0016 * side * side;
  float green = max(smoothstep(0.0, 0.05, edge - 0.90 + 0.42 * over1 * hangs), smoothstep(2.0, -2.0, up - trees)); if (edge > 1.0 + 0.10 * n3 && up > trees) discard; if (vLit.a > 0.93 + 0.5 * n2) discard;
  vec3 day = mix(uDayIn, vec3(dot(uDayIn, vec3(0.30, 0.45, 0.25))), 0.7), col = vec3(0.0035, 0.0034, 0.0032) + vec3(0.030, 0.016, 0.006) * (1.0 - smoothstep(0.0, 0.55, edge)) * step(3000.0, uOut);
  col += day * (0.060 * smoothstep(0.30, 0.95, edge) * (1.0 - 0.75 * over1) * max(0.5 + 2.2 * n1 + 1.8 * n2, 0.0) + 0.050 * smoothstep(48.0, 8.0, up) * (0.7 + 1.6 * n2));
  if (uShut > 0.0) {      // (it has fallen in: broken stone up to two thirds of it, black over that)
    float a1 = texture2D(uNoise, vWorld.xy / 118.0 + 0.2).r, b1 = texture2D(uNoise, vec2(vWorld.x * 0.8 + vWorld.y * 0.6, vWorld.y * 0.8 - vWorld.x * 0.6) / 29.0).g, heap = 0.62 * a1 + 0.38 * b1;
    col = mix(col, dot(uDayIn, vec3(0.30, 0.45, 0.25)) * vec3(0.112, 0.112, 0.108) * (0.25 + 1.5 * smoothstep(0.36, 0.66, heap)), uShut * smoothstep(0.80, 0.62, vWay.z + 0.9 * (a1 - 0.5))); }
  col = mix(col, day * vec3(0.040, 0.055, 0.022) * max(0.9 + 1.5 * n2 + 2.2 * n3, 0.15) * (0.6 + 0.5 * smoothstep(-20.0, 0.0, up - trees)), green);
  vec3 from = vWorld - cameraPosition; float dist = length(from); col = mix(airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y), col, airLeft(uHazeB * airShare(cameraPosition.y, vWorld.y) * dist, thinAir(dist, cameraPosition.y)));
  gl_FragColor = vec4(col, 1.0);
}`;
const LAMP_VERT = /* glsl */`
precision highp float;
attribute vec4 aLamp; attribute vec4 aHue; uniform float uOut, uFrom, uRed, uBeat; varying vec3 vHue; varying vec2 vAt;
void main() { vec2 c = aLamp.xz + 32768.0; c += floor((cameraPosition.xz - c) / 65536.0 + 0.5) * 65536.0; vec3 v = mat3(viewMatrix) * (vec3(c.x, aLamp.y, c.y) - cameraPosition); float d = -v.z, on1 = aHue.a < uOut && aHue.a > uFrom ? 1.0 : 0.0, size = aLamp.w * (1.0 + 0.0024 * max(d, 0.0)) * on1; v.xy += position.xy * size; v.z += min(3.0, d * 0.2);
  vAt = position.xy; vHue = mix(aHue.rgb, vec3(1.5, 0.20, 0.07) * uBeat, uRed) * exp(-d / 1500.0); gl_Position = projectionMatrix * vec4(v, 1.0); }`;
const LAMP_FRAG = /* glsl */`precision mediump float; varying vec3 vHue; varying vec2 vAt; void main() { float r = length(vAt), k = max(0.0, 1.0 - r); gl_FragColor = vec4(vHue * (k * k * k * 0.26 + 2.0 * smoothstep(0.115, 0.035, r)), 1.0); }`;

// what comes down when the mountain does: boulders, each let go once (aDrop: where it hangs; aHow: metres across, when, which way it turns, the floor there); the chip lets them fall
const ROCK_VERT = /* glsl */`
precision highp float;
attribute vec4 aDrop, aHow; uniform float uFallT; varying vec3 vN; varying float vDust, vLight;
void main() { float t = max(uFallT - aHow.y, 0.0), y = max(aDrop.y - 16.0 * t * t, aHow.w + aHow.x * 0.3), down = step(y, aHow.w + aHow.x * 0.31), gone = aHow.x <= 0.0 || t > 9.0 ? 0.0 : 1.0, a = t * (1.0 - down) * aHow.z + aHow.z; vec3 v = position; float c = cos(a), s = sin(a); v.yz = mat2(c, s, -s, c) * v.yz; vec3 n = normal; n.yz = mat2(c, s, -s, c) * n.yz; v.xy = mat2(c, -s, s, c) * v.xy; n.xy = mat2(c, -s, s, c) * n.xy;
  vec2 q = aDrop.xz + 32768.0; q += floor((cameraPosition.xz - q) / 65536.0 + 0.5) * 65536.0; vec3 w = vec3(q.x, y, q.y) + v * aHow.x * gone; vN = n; vLight = aDrop.w; vDust = length(w - cameraPosition); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (w - cameraPosition), 1.0); }`;
const ROCK_FRAG = /* glsl */`precision highp float; uniform float uBeat, uRed; uniform vec3 uDayIn; varying vec3 vN; varying float vDust, vLight; void main() { vec3 n = normalize(vN), lamp = mix(vec3(0.34, 0.24, 0.14), vec3(0.42, 0.07, 0.025) * uBeat, uRed); gl_FragColor = vec4(mix(vec3(0.004), (lamp * (0.5 - 0.5 * n.y + 0.25) + uDayIn * vLight * (0.4 + 0.4 * n.y)) * 0.42, exp(-vDust / 900.0)), 1.0); }`;

// every lamp there is: s, side, metres over the floor, colour, how strong (it lights the rock), how large it is seen
export const HEART = { s: 930, side: -92, up: 34 };          // the great furnace, straight ahead of whoever comes in: where the nave ends and the bend begins
export function lampsOf() {
  const out = [], warm = [1.0, 0.60, 0.26], cool = [0.72, 0.90, 1.0];
  for (let s = 70; s < 880; s += 62) for (const k of [-1, 1]) out.push([s + (k > 0 ? 24 : 0), k * (halfAt(s) - 9), 21, warm, 2.3, 7]);
  for (let s = 120; s < 860; s += 122) for (const k of [-1, 1]) out.push([s, k * 74, 97, cool, 2.6, 8]);
  out.push([HEART.s, HEART.side, HEART.up, [1.0, 0.36, 0.09], 46, 0]);
  for (let s = 985, i = 0; s < 3240; s += 76, i++) { out.push([s, -(halfAt(s) - 8), 32, warm, 3.0, 7]); if (i % 2) out.push([s + 38, halfAt(s) - 8, 32, warm, 2.6, 6]); }          // (on the outer wall one after the other: they show the bend before he is in it)
  return out;
}
export const VAULT = 27, FLOOR = 7;
export function* buildCave(kit) {
  const T = kit.THREE, lamps = lampsOf().map(([s, side, up, c, k, size]) => { const p = caveAt(s, side); return { s, x: p.x, y: p.floor + up, z: p.z, c, k, size }; }), at = {}, pos = [], way = [], idx = [], S = [];
  for (let s = -34; s < 200; s += 14) S.push(s); for (let s = 200; s < LONG - 60; s += 24) S.push(s); for (let s = LONG - 60; s <= LONG + 104; s += 14) S.push(s);
  const N = VAULT + FLOOR;          // round it: up the left wall, over, down the right, and back along the floor
  for (let i = 0; i < S.length; i++) {
    const s0 = S[i], h = halfAt(s0), H = highAt(s0), first = s0 < 60, last = s0 > LONG - 60;
    for (let k = 0; k < N; k++) {
      const wall = k < VAULT; let side, up; if (wall) { const t = k / (VAULT - 1), a = t < 0.2 ? 0 : t > 0.8 ? 1 : (t - 0.2) / 0.6, c = Math.cos(Math.PI * a); side = -c * h; up = t < 0.2 ? H * 0.52 * t / 0.2 : t > 0.8 ? H * 0.52 * (1 - t) / 0.2 : H * (0.52 + 0.48 * Math.sin(Math.PI * a)); } else { side = (h + 24) * (1 - 2 * (k - VAULT) / (FLOOR - 1)); up = 0; }      // (it goes on under the walls, for they stand back here and there by twenty metres: along their foot daylight showed through)
      // (at both ends the skin is cut off along the slope of the cliff, just behind its face)
      const lean = first ? Math.max(s0, -30 + 0.40 * up + 6) : last ? Math.min(s0, LONG + 92 - 0.44 * up) : s0, u = way.length / 3 * 0.618;
      let out1 = wall ? 13 * noise(lean / 64 + 3, side / 52 + up / 38) + 6 * noise(lean / 27, side / 21 + up / 17) : 0; if (first && s0 < 20 || last && s0 > LONG) out1 *= 0.4; const nx = wall ? side / h : 0, ny = wall && up > H * 0.5 ? 0.8 : 0; void u;
      const p = caveAt(lean, side + nx * (2 + out1), at), rough = !wall && lean > 905 ? 2.2 * noise(lean / 21, side / 17) : 0; pos.push(p.x, floorAt(lean) + up + ny * out1 + rough - (wall && up < 1 ? 3 : 0), p.z); way.push(lean, side, wall ? 0 : 1);
    }
    if (i % 10 === 9) yield;
  }
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < N - 1; k++) { if (k === VAULT - 1) continue; const a = i * N + k, b = a + 1, c = a + N, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aWay', new T.BufferAttribute(new Float32Array(way), 3)); g.setIndex(idx); yield; g.computeVertexNormals(); yield;
  { const n = g.attributes.normal, v = 20 * N + (VAULT >> 1); if (n.getY(v) > 0) { for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i]; for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } g.setIndex(idx); } }          // (the top of the vault looks down)
  // the light, once: every lamp on every corner that it sees along the hall
  const L = new Uint8Array(way.length / 3 * 4), nor = g.attributes.normal.array;
  for (let v = 0; v < L.length / 4; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], s = way[v * 3]; let r = 0.045, q = 0.042, b = 0.040;
    for (const l of lamps) { if (Math.abs(l.s - s) > (l.k > 20 ? 900 : 260)) continue; const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1, c = Math.max(0, (dx * nor[v * 3] + dy * nor[v * 3 + 1] + dz * nor[v * 3 + 2]) / d * 0.8 + 0.2), e = l.k * c * 900 / (d * d + 380); r += l.c[0] * e; q += l.c[1] * e; b += l.c[2] * e; }
    const day = Math.min(1, Math.exp(-Math.max(0, s) / 165) + 0.10 * Math.exp(-Math.max(0, s) / 420) + Math.exp(-Math.max(0, LONG + 40 - s) / 190) + 0.12 * Math.exp(-Math.max(0, LONG + 40 - s) / 520));
    const most = Math.max(4, r, q, b), f = e => Math.round(255 * e / most); L[v * 4] = f(r); L[v * 4 + 1] = f(q); L[v * 4 + 2] = f(b); L[v * 4 + 3] = Math.round(day * 255); if (v % 260 === 259) yield;
  }
  g.setAttribute('aLit', new T.BufferAttribute(L, 4, true));
  const u = kit.land.u, own = { uOut: { value: 9999 }, uFrom: { value: -1e4 }, uShut: { value: 0 }, uFallT: { value: 0 }, uRed: { value: 0 }, uBeat: { value: 1 }, uGoes: { value: 0 }, uThin: { value: 1 }, uCall: { value: 0 }, uDayIn: { value: new T.Vector3(1, 1, 1) } }, pick = { ...own }; for (const k of ['uNoise', 'uCliff', 'uEase', 'uPlain', 'uMoA', 'uMoB', 'uMoAc', 'uMoBc', 'uBigAt', 'uBigWay', 'uBigUp']) if (u[k]) pick[k] = u[k];
  const C0 = caveAt(1500), hang = (m, name) => { m.name = name; m.frustumCulled = false; kit.add(m, { see: 9000, x: C0.x, z: C0.z, r: 1800 }); return m; };
  const rock = hang(new T.Mesh(g, kit.use(new T.ShaderMaterial({ name: 'cave', vertexShader: VERT, fragmentShader: FRAG, uniforms: pick }))), 'the hall behind the falls'); yield;
  // the water from behind
  const flat = (rows, cols, place) => { const P = [], W = [], Li = [], I = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [p, w, a] = place(i / cols, j / rows); P.push(...p); W.push(...w); Li.push(0, 0, 0, Math.round(255 * Math.min(1, Math.max(0, a)))); } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; I.push(a, b, c, b, d, c); } const f = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); f.setAttribute('aWay', new T.BufferAttribute(new Float32Array(W), 3)); f.setAttribute('aLit', new T.BufferAttribute(new Uint8Array(Li), 4, true)); f.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).fill(0.577), 3)); f.setIndex(I); return f; };
  const veil = hang(new T.Mesh(flat(8, 10, (a, b) => { const up = b * 152, side = (a - 0.5) * 340, s = -30 + 0.40 * up + 4, p = caveAt(s, side, at); return [[p.x, WATER - 2 + up, p.z], [s, side, 0], 1]; }), kit.use(new T.ShaderMaterial({ name: 'cave veil', vertexShader: VERT, fragmentShader: VEIL_FRAG, uniforms: pick, transparent: true, depthWrite: false, side: T.DoubleSide }))), 'the falls from behind'); veil.renderOrder = 4;
  const through = hang(new T.Mesh(flat(6, 12, (a, b) => { const up = -2 + b * 126, side = (a - 0.5) * 244, s = -50 + 0.18 * up, p = caveAt(s, side, at); return [[p.x, WATER + up, p.z], [s, side, 0], 1]; }), kit.use(new T.ShaderMaterial({ name: 'cave through', vertexShader: VERT, fragmentShader: THROUGH_FRAG, uniforms: pick, transparent: true, depthWrite: false, side: T.DoubleSide }))), 'the hall through the water'); through.renderOrder = 3; let call = 0;
  const door = hang(new T.Mesh(flat(10, 14, (a, b) => { const up = -6 + b * 128, side = (a - 0.5) * 210, s = LONG + 112 - 0.44 * up, p = caveAt(s, side, at), H = highAt(LONG), w = halfAt(LONG) + 4, v = Math.max(0, up) / (H + 6), e = up < H * 0.5 ? Math.abs(side) / w : Math.hypot(side / w, (up - H * 0.5) / (H * 0.5 + 6)); void v; return [[p.x, floorAt(LONG) + up, p.z], [s, side, b], e * 0.93]; }), kit.use(new T.ShaderMaterial({ name: 'cave door', vertexShader: VERT, fragmentShader: DOOR_FRAG, uniforms: { ...lightFor(kit), ...pick }, side: T.DoubleSide }))), 'the hole in the cliff');
  // the lamps themselves
  const seen = lamps.filter(l => l.size), lg = new T.InstancedBufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); lg.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); lg.setAttribute('aLamp', new T.InstancedBufferAttribute(new Float32Array(seen.flatMap(l => [l.x, l.y, l.z, l.size])), 4)); lg.setAttribute('aHue', new T.InstancedBufferAttribute(new Float32Array(seen.flatMap(l => [...l.c, l.s])), 4)); lg.instanceCount = seen.length;
  const glow = hang(new T.Mesh(lg, kit.use(new T.ShaderMaterial({ name: 'cave lamps', vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, uniforms: pick, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))), 'lamps in the hall'); glow.renderOrder = 5;
  const BOULDERS = 48, bg = new T.InstancedBufferGeometry(); { const ico = new T.IcosahedronGeometry(0.5, 1), P = ico.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.55 * noise(x * 3.1 + 5, z * 3.1 + y * 2.3); P.setXYZ(i, x * k, y * k * 0.8, z * k); } ico.computeVertexNormals(); bg.setAttribute('position', P); bg.setAttribute('normal', ico.attributes.normal); }
  const drops = new T.InstancedBufferAttribute(new Float32Array(BOULDERS * 4), 4), hows = new T.InstancedBufferAttribute(new Float32Array(BOULDERS * 4), 4); bg.setAttribute('aDrop', drops); bg.setAttribute('aHow', hows); bg.instanceCount = BOULDERS; let nth = 0, lastDrop = -99; stays(drops); stays(hows);
  const stones = hang(new T.Mesh(bg, kit.use(new T.ShaderMaterial({ name: 'cave stones', vertexShader: ROCK_VERT, fragmentShader: ROCK_FRAG, uniforms: pick }))), 'stones that come down');
  // Seen only from in it, and its door only from before it. While he is in the hall the mountain's shadow lies on him and on all that is in there
  let F0 = null; const dim = on => { const F = game.jet?.far; if (!F?.uSmokeSun) return; if (on) F0 = [F.uSmokeSun.value.clone(), F.uSmokeSky.value.clone()]; else if (F0) { F.uSmokeSun.value.copy(F0[0]); F.uSmokeSky.value.copy(F0[1]); F0 = null; } };          // (smoke in there has the lamps' light and not the day's)
  let shade = false, clock = 0; const mid = caveAt(700);
  kit.each((camera, time) => {
    const c = camera.position, x = wrap(c.x - MID), z = wrap(c.z - MID), q = alongCave(x, z, 40), in1 = !!q && q.s > -40 && q.s < LONG + 100 && c.y < floorAt(q.s) + highAt(q.s) + 30, D = uDay(u, own.uDayIn.value);
    rock.visible = glow.visible = in1; clock = own.uFallT.value = time % 5000; stones.visible = in1 && clock - lastDrop < 10 && clock >= lastDrop; veil.visible = in1 && q.s < 1100; const e = caveAt(LONG + 60, 0, at); { const want = cave.open ? (cave.help ? 1 : 0.6) : 0; call += Math.max(-0.02, Math.min(0.02, want - call)); own.uCall.value = call; through.visible = !in1 && call > 0.01 && z > IN[1] - 40 && Math.hypot(x - IN[0], z - IN[1]) < 5200; } door.visible = !in1 && (x - e.x) * e.dx + (z - e.z) * e.dz > 0 && Math.hypot(x - e.x, z - e.z) < 7000;
    // (deep in there nothing of the country is in the picture: it is not drawn. The land lays itself anew every frame, just before this)
    if (in1 && q.s > 300 && q.s < 2430) { const G = kit.land; for (const l of G.lots ?? []) l.mesh.visible = false; if (G.tall) G.tall.mesh.visible = false; for (const k of G.scatter?.kinds ?? []) { k.body.visible = false; if (k.dark) k.dark.visible = false; } }
    own.uGoes.value = time % 1000; if (game.scenery && Math.abs(x - IN[0]) < 6000) { const d = Math.hypot(x - IN[0], c.y - 130, z - IN[1]); game.scenery.falls = Math.max(0, 1 - d / 3200) ** 2 * (in1 ? 0.75 : 1); }          // (how loud it is: src/audio.js)
    own.uBeat.value = 0.70 + 0.30 * Math.sin(time * 5.2) ** 2; void D;
    if (cave.inside && cave.s > 30 && cave.s < LONG - 10) { if (!shade) dim(true); shade = true; if (F0) { const k = 1 - 0.95 * Math.min(1, (cave.s - 30) / 90, (LONG - 10 - cave.s) / 120), r = own.uRed.value, F = game.jet.far; F.uSmokeSun.value.copy(F0[0]).multiplyScalar(k); F.uSmokeSky.value.copy(F0[1]).multiplyScalar(k * 0.5); const q = F.uSmokeSky.value; q.x += (1 - k) * 0.20; q.y += (1 - k) * (0.135 - 0.10 * r); q.z += (1 - k) * (0.085 - 0.07 * r); } castBig({ x: mid.x + MID + 700, y: 330, z: mid.z + MID, dx: 1, dz: 0, long: 1300, wide: 1100, high: 90, k: 0.94 * Math.min(1, (cave.s - 30) / 90, (LONG - 10 - cave.s) / 120) }); } else if (shade) { shade = false; dim(false); castBig(null); }
  });
  kit.later(() => { if (shade) { dim(false); castBig(null); } cave.inside = false; });
  kit.scenery.cave = { at: caveAt, ahead: (p, f) => wayIn(wrap(p.x - MID), p.y, wrap(p.z - MID), f), along: (x, z) => alongCave(wrap(x - MID), wrap(z - MID)), get inside() { return cave.inside; }, get s() { return cave.s; }, long: LONG, nave: NAVE, heart: HEART, out(s) { own.uOut.value = s; }, from(s) { own.uFrom.value = s; }, red(k) { own.uRed.value = k; }, shut() { own.uShut.value = 1; }, whole() { own.uShut.value = 0; own.uFrom.value = -1e4; own.uOut.value = 9999; own.uRed.value = 0; hows.array.fill(0); hows.needsUpdate = true; },
    drop(s, side, size) { const p = caveAt(s, side, at), i = nth = (nth + 1) % BOULDERS; drops.setXYZW(i, p.x, p.roof - 2, p.z, Math.exp(-(LONG - s) / 260)); hows.setXYZW(i, size, clock, 1 + 2.4 * Math.random(), p.floor); drops.needsUpdate = hows.needsUpdate = true; lastDrop = clock; }, thin(k) { own.uThin.value = k; }, meshes: { rock, veil, door, through, glow } };
}
// how bright the day outside is, as it falls in: the low sun and the sky together
const uDay = (u, out) => { const s = u.uSunLow?.value, a = u.uAmbSky?.value, k = u.uSunK?.value ?? 1, m = u.uAmbK?.value ?? 1; if (!s || !a) return out.set(0.8, 0.85, 0.9); const g = (v, i) => v.isColor ? [v.r, v.g, v.b][i] : v.getComponent(i); return out.set(g(s, 0) * k * 0.16 + g(a, 0) * m * 1.5, g(s, 1) * k * 0.16 + g(a, 1) * m * 1.5, g(s, 2) * k * 0.16 + g(a, 2) * m * 1.5); };
export const SHADERS = [['cave', VERT, FRAG], ['cave veil', VERT, VEIL_FRAG], ['cave door', VERT, DOOR_FRAG], ['cave through', VERT, THROUGH_FRAG], ['cave lamps', LAMP_VERT, LAMP_FRAG], ['cave stones', ROCK_VERT, ROCK_FRAG]];
