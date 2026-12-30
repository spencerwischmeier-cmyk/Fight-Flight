// The shader of a great land (land.js draws it). Its light, shade, haze and clouds are the same sums as the islands' (LAND_FRAG in scenery.js), so that a country sits in the same air as the sea, the clouds and
// the aircraft; what lies on it is the country's own: four grounds, beds in its bare rock, and a piece of its own words where it needs them.
//
// ---- for a country's own words (`AREA.glsl.ground`, put in after the grounds are mixed and before the light). There is to use:
//   p (vec2, the world's metres), land (vec2, metres from the country's middle: vLand), h (metres up), steep (0 level to 1 a wall), Ng (the way the ground faces), metres (how much of the ground a point of the picture covers),
//   w (vec4, how much of each of the four grounds), back (-1 in a hollow, 1 on the back of a ridge), open (0 to 1, how much sky it sees), mid, big, fine (noise 330 m, 2,900 m and 41 m across, about 0.5), dist, rd (metres from the eye, the way there)
// `AREA.glsl.beds`: metres to be added to the height as the beds of the rock read it (land, vWorld, big, mid, fine are there): where they swell, thin out or bend.
//   (`weigh`: words of its own before any of it is painted, on w, how much there is of each of its four grounds, and how, the picture that says so)
//   and to change: alb (its colour), N (the way it faces, with its small relief), gloss (0 to 1: how much it shines), rocky, open
// `AREA.glsl.relief`: see delta-roof.js, BANK_GLSL. `AREA.glsl.mirror`: what a river mirrors (far9: the sky's light, r9: the way there, f9: how much of a mirror it is), before the trees of the bank are laid over it; `AREA.glsl.road`: the sun's road on it, road9.
// `AREA.glsl.shade`: what else keeps the sun and the sky off (a city's towers): sun and open are to be made less.
// `AREA.glsl.light` comes after the light is laid on and before the haze: there is col as well (the finished colour) and uLamps (how brightly lamps show under this sky).
import { AIR_GLSL } from '../air.js';
import { CLOUD_SUN, DAY_SHADE, ROCK_PARS } from '../land-worn.js';
import { SEA_LIT, SEA_SUN, SEA_VEILS } from './cloud-sea.js';
import { SEA_BED, SEA_VEIL, SURF } from '../shore.js';
import { MOMENT_PARS } from '../moment.js';
import { HEIGHTS_GLSL, WORLD } from './heights.js';
import { SHAPES } from './scatter.js';
import { TRAIL_PARS, TRAIL_GLSL } from './giant.js';
export const M = 8, K = 72, BEGIN = 0.68, END = 0.97;      // squares a side of a piece; how many of its own squares away a size of square is used; and between which parts of that way it turns into the next size

export const GREAT_VERT = /* glsl */`
precision highp float; precision highp int;
attribute vec4 aPiece;       // a piece of the land: its corner (metres from the country's middle), metres to a square, and which size of square that is (9: the rim, out to the horizon)
uniform vec3 uEye;           // the eye, in the same metres; y: how high it counts as standing over the ground (the same for all that is drawn in a frame, or the pieces would not meet)
uniform float uReach;        // how many of its own squares away a size of square is used
uniform sampler2D uWeather, uNoise, uSkyLut;
uniform float uTime, uAmbK;
uniform vec3 uDrift, uSunDir, uSunLow, uSunHigh, uAmbSky;
uniform vec2 uSunAz;
uniform float uShadeLow, uSunK, uHazeB;
${CLOUD_SUN}${SEA_SUN}${HEIGHTS_GLSL}
varying float vUnder; varying vec3 vWorld, vLeft, vSunE, vAir, vSkyA, vSkyB, vSkyC;
varying vec2 vLand, vSlow;
varying float vHazeK, vCloud;
#ifdef RIVERS
varying vec3 vVeil;      // (z: a slow light and dark of the forest's stands; x: how far the sky is closed: 0 a sun or a moon with shadows, 1 light from everywhere; y: how much of it comes down here: thin places in the cloud go over the forest)
#endif
${AIR_GLSL}
vec3 skyLow(vec2 d, float e) {
  float u = acos(clamp(dot(d / max(length(d), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989;
  return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb;
}
#ifdef RIVERS
// ---- the walls of trees along a river (AREA.water). The heights have a point every twenty metres and the far squares are 40 to 160: a wall drawn from those alone ran along its river like the teeth of a saw. The picture of shores knows to the metre
// where the water ends, and it is smooth: so whatever stands within one square of a bank is drawn to it, on the land's side to the top of the wall, on the water's side to its foot
uniform sampler2D uOpen, uGround; uniform float uHalf; varying float vBank;
float shoreV(vec2 p) { return (textureLod(uOpen, p / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0).g - 0.50196) * 255.0; }
float evenAt(vec2 p) { vec2 q = (p + uGrid.z) / (2.0 * uGrid.z / uGrid.w), f = floor(q), t = q - f; ivec2 i = ivec2(f); return uGrid.y + uGrid.x * mix(mix(near1(i), near1(i + ivec2(1, 0)), t.x), mix(near1(i + ivec2(0, 1)), near1(i + ivec2(1, 1)), t.x), t.y); }
float narrow(float half1, float cell) { return (1.0 - smoothstep(0.70, 1.05, half1 / cell)) * smoothstep(18.0, 26.0, cell); }      // (half1: half the river's width, or as much of it as can be told)
bool banked(inout vec2 at, float cell, out float h, out float bank) {
  bank = 0.0;
  float s0 = shoreV(at), reach = clamp(cell * float(RIVERS), 24.0, 118.0), u = s0 + 9.0; if (abs(u) > reach || max(abs(at.x), abs(at.y)) > uGrid.z - 700.0) return false;
  vec2 g = vec2(shoreV(at + vec2(30.0, 0.0)) - shoreV(at - vec2(30.0, 0.0)), shoreV(at + vec2(0.0, 30.0)) - shoreV(at - vec2(0.0, 30.0))); float l = length(g);
  // (a river narrower than the squares: here a corner fell into it and there none, and it was a string of beads. It is painted over the tree tops, as wide as it is, and has no bed)
  if (l < 24.0) { if (s0 < -9.0 || s0 > cell * 1.1 || cell < 18.0) return false; float d = s0 + 36.0; h = max(max(evenAt(at + vec2(d, 0.0)), evenAt(at - vec2(d, 0.0))), max(evenAt(at + vec2(0.0, d)), evenAt(at - vec2(0.0, d)))); h = mix(landAt(at), h, narrow(s0, cell)); bank = 1.0; return true; }
  g /= l; float thin = 0.0; if (u > 0.0 && cell > 18.0) { float half1 = max(max(s0, shoreV(at + g * 22.0)), max(shoreV(at + g * 48.0), shoreV(at + g * 90.0))); thin = narrow(half1, cell); }
  if (textureLod(uOpen, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0).a > 0.01) return false;      // (a fall has its own edge)
  float foot = evenAt(at + g * (14.0 - s0)), top = evenAt(at + g * (-36.0 - s0)), wall = smoothstep(7.0, 15.0, top - foot), near = 1.0 - smoothstep(0.74, 1.0, abs(u) / reach); if (wall <= 0.0) return false;
#ifdef RELIEF
  const vec2 EDGE = vec2(-21.0, -35.0);      // (what stands on the bank would be hidden by the square before it, for what is painted on that is what lies behind: the squares' own wall stands back)
#else
  const vec2 EDGE = vec2(-1.5, -16.0);
#endif
  float to = u < 0.0 ? EDGE.y : -2.0, go = near * wall * smoothstep(9.0, 20.0, cell); if (go > 0.0) { vec2 a1 = at + g * (to - s0); a1 += g * clamp(to - shoreV(a1), -20.0, 20.0); at = mix(at, a1, go); s0 = mix(s0, to, go); }
  h = mix(foot, top, max(smoothstep(EDGE.x, EDGE.y, s0), thin)); float k = wall * max(near, thin); bank = k; if (k < 1.0) h = mix(landAt(at), h, k); return true;
}
#endif
#ifdef RELIEF
// ---- (AREA.glsl.relief: the banks of rivers worked out for every point of the picture, and not for every corner of a square: delta-roof.js, BANK_GLSL. A corner tells it: how high it stands over the water beside it, how high the roof of the forest does there, and
// whether a bank is near)
varying vec3 vRel;
vec3 relOf(vec2 at, float cell, inout float h) {
  if (max(abs(at.x), abs(at.y)) > uGrid.z - 700.0) return vec3(40.0, 40.0, 0.0);
  vec4 o = textureLod(uOpen, at / (2.0 * uHalf) + 0.5 + 1.0 / uGrid.w, 0.0); float s = (o.g - 0.50196) * 255.0, tree = h > 250.0 ? 33.0 : mix(13.0, 40.0, smoothstep(1.5, 13.0, h)); if (o.a > 0.01) return vec3(40.0, 40.0, 0.0);
  float some = 0.0; if (cell > 38.0) { float d = 0.62 * cell; some = step(-112.0, max(max(shoreV(at + vec2(d, d)), shoreV(at - vec2(d, d))), max(shoreV(at + vec2(d, -d)), shoreV(at + vec2(-d, d))))) * 0.15; }      // (some: a river passes between two corners that both stand far from it)
  if (s < -124.0) return vec3(40.0, 40.0, some); bool wide9 = s > 100.0; if (wide9 && cameraPosition.y - h < 0.10 * distance(at, uEye.xz)) return vec3(0.0, tree, 1.0);
  vec2 g = vec2(shoreV(at + vec2(30.0, 0.0)) - shoreV(at - vec2(30.0, 0.0)), shoreV(at + vec2(0.0, 30.0)) - shoreV(at - vec2(0.0, 30.0))); float l = length(g), foot = evenAt(at), top = 0.0;
  if (wide9) {} else if (l < 24.0) { if (s < 14.0) foot = min(min(evenAt(at + vec2(36.0, 0.0)), evenAt(at - vec2(36.0, 0.0))), min(evenAt(at + vec2(0.0, 36.0)), evenAt(at - vec2(0.0, 36.0)))); }
  else { g /= l; if (s < 14.0) foot = evenAt(at + g * (14.0 - s)); top = max(evenAt(at - g * (36.0 + s)), evenAt(at - g * (110.0 + s))) - foot; }
  if (top > 8.0 && cell < 19.0) h = mix(h, min(h, foot + 2.0), smoothstep(-34.0, -26.0, s) * (1.0 - smoothstep(6.0, 14.0, s)));      // (and near by, where the corners are not moved)
  // (open ground, and the middle of a wide river: where no forest stands on the whole way that a look goes from the height of the tops down to here, there is no bank to be worked out. Asked once for a corner, not for every point of the picture)
  bool open9 = false; { vec2 to9 = at - uEye.xz; float len9 = length(to9), drop9 = cameraPosition.y - h, run9 = (s > 0.0 ? 42.0 : 34.0) * len9 / max(drop9, 1.0); if (h - foot < 6.0 && drop9 > 4.0 && run9 < 420.0 && textureLod(uGround, (at - to9 / max(len9, 1.0) * 0.5 * run9) / (2.0 * uHalf) + 0.5 + 0.5 / uGrid.w, log2(max(run9, 40.0) / 20.0 + cell / 20.0) + 0.5).r < 0.01) open9 = true; }
  float up = max(h - foot, 0.0), near = 1.0 - smoothstep(90.0, 122.0, -s); top = top > 8.0 ? clamp(top, 10.0, 48.0) : foot > 250.0 ? 33.0 : mix(13.0, 40.0, smoothstep(1.5, 13.0, foot));
  return vec3(up, mix(up, top, near), open9 ? 0.0 : max(near, some));
}
#endif
#ifdef BEDDED
// ---- a bed cut into a hillside (AREA.bed: a railway's). It is 84 metres wide and the far squares are 40 to 160: from those alone the mountain came through it in teeth. A small picture tells every corner how far it is to the bed's middle, and
// which way: a corner about the bed's edge is put on it (sixteen metres past it, where the wall has begun to be steep), one that lies in the bed is as high as the bed is
uniform sampler2D uBedWay;
uniform vec4 uDoor; uniform float uDoorY;      // a tunnel's mouth, seen from inside it: where, which way is in; how high its floor is (0: nobody is in one)
void bedded(inout vec2 at, float cell, inout float h) {
  if (max(abs(at.x), abs(at.y)) > uGrid.z - 700.0) return; vec4 b = textureLod(uBedWay, at / (2.0 * uGrid.z) + 0.5, 0.0); float d = b.z, c = min(cell, 160.0), most = max(56.0 + 0.5 * min(c, 112.0), c), in1 = 56.0 - 0.5 * c; if (d > most || d < 0.01) return;
  vec2 n = b.xy / max(length(b.xy), 0.001); float bed = landAt(at + n * d), go = smoothstep(9.0, 20.0, cell) * (1.0 - smoothstep(0.92, 1.0, d / most)) * (in1 > 2.0 ? smoothstep(in1 - 2.0, in1 + 2.0, d) : 1.0), on = 1.0 - smoothstep(40.5, 44.0, d);
  at += n * (d - 56.0) * go; h = mix(landAt(at), bed, max(on, go));
}
#endif
void main() {
  vec2 at = position.xy; float h;
#ifdef RIVERS
  vBank = 0.0;
#endif
  if (aPiece.w > 9.5) { at = position.xz; h = position.y; }      // (a tall rock seen from far off: land.js, _tall)
  else if (aPiece.w > 8.5) {      // the rim: rings from 40 kilometres out to where the eye can tell no more
    vec2 way = aPiece.xy + position.xy * position.z; at = floor(uEye.xz / 640.0) * 640.0 + way; h = position.z > 60000.0 ? min(landAt(at), 60.0) : landAt(at); if (uCloudSea.w > 0.5) h = uCloudSea.y - 120.0;      // (past the last squares there is nothing but the sea of cloud, to the horizon: painted there, white, for the cloud's own rays end at 48 kilometres. Single summits stood along it a pixel wide, like a fence)
#ifdef HIGHRIM
    h = landAt(at); if (position.z > 43000.0) { const vec2 r9 = vec2(1500.0, 0.0); h = mix(h, 0.25 * (landAt(at + r9.xy) + landAt(at - r9.xy) + landAt(at + r9.yx) + landAt(at - r9.yx)), smoothstep(43000.0, 58000.0, position.z)); }      // (a corner every two kilometres: single summits stood there like needles. The lie of the land round it is what an eye can tell)
    h = mix(h, uGrid.y, smoothstep(110000.0, 200000.0, position.z)); if (uCloudSea.w > 0.5) h = mix(h, uCloudSea.y - 120.0, smoothstep(56000.0, 100000.0, position.z));      // (mountains to the horizon, and there is a horizon behind them; under a sea of cloud it is the cloud)
#endif
  } else {
    // every other corner slides to its neighbour as it goes farther off, and is there before the piece beside it has only every other corner: no crack, and nothing that jumps
    float cell = aPiece.z; at = aPiece.xy + position.xy * cell;
    vec2 d = at - uEye.xz; float far = sqrt(dot(d, d) + uEye.y * uEye.y) / (cell * uReach), k = clamp((far - ${BEGIN}) / ${(END - BEGIN).toFixed(2)}, 0.0, 1.0);
    at -= fract(position.xy * 0.5) * 2.0 * cell * k;
#ifdef RIVERS
    if (!banked(at, cell * (1.0 + k), h, vBank))
#endif
    h = landAt(at);
#ifdef BEDDED
    bedded(at, cell * (1.0 + k), h);
    if (uDoorY > 0.0) { vec2 in1 = at - uDoor.xy; float deep1 = dot(in1, uDoor.zw); if (deep1 > -1.0 && deep1 < 190.0 && abs(in1.x * uDoor.w - in1.y * uDoor.z) < 150.0) h = min(h, uDoorY - 0.08 * max(deep1, 0.0)); }      // (for whoever looks out of a tunnel, the hill behind its portal lies under the floor: RAIL)
#endif
  }
#ifdef RELIEF
  vRel = aPiece.w < 8.5 ? relOf(at, aPiece.z, h) : vec3(40.0, 40.0, 0.0);
#endif
  vec3 from = vec3(at.x - uEye.x, h - cameraPosition.y, at.y - uEye.z);
  vLand = at; vWorld = cameraPosition + from;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * from, 1.0);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999995);      // (what lies past the lens's reach is drawn at the very end of it: before the sky, behind all else)
  float dist = length(from);
  vec2 sea1 = seaOver(vWorld, cloudSun(vWorld.xz)); if (uCloudSea.w > 0.5 && aPiece.w > 8.5 && aPiece.w < 9.5) sea1 = vec2(1.0); vCloud = sea1.x; vUnder = sea1.y;
  vSlow = vec2(textureLod(uNoise, vWorld.xz / 2900.0, 1.0).r, textureLod(uNoise, vWorld.xz / 2300.0 + 0.61, 1.0).r);
  vec3 sky0 = min(skyLow(uSunAz, 0.0997), vec3(0.4)), sky1 = min(skyLow(vec2(-uSunAz.y, uSunAz.x), 0.0997), vec3(0.4)), sky2 = min(skyLow(-uSunAz, 0.0997), vec3(0.4));
  vSkyA = sky1; vSkyB = 0.5 * (sky0 - sky2); vSkyC = 0.5 * (sky0 + sky2) - sky1;
  vHazeK = uHazeB * airShare(cameraPosition.y, h);
  vLeft = airLeft(vHazeK * dist, thinAir(dist, cameraPosition.y));
  vAir = airColor(skyLow(from.xz, 0.004), uAmbSky, dist, uSunDir.y); if (uCloudSea.w > 0.5 && vUnder != 1.0) { float k9 = (0.25 + 0.75 * smoothstep(uCloudSea.y + 300.0, uCloudSea.x, cameraPosition.y)) * smoothstep(0.0, 0.3, abs(1.0 - vUnder)); vAir = mix(vAir, vec3(dot(vAir, vec3(0.30, 0.55, 0.15))) * vec3(0.80, 0.86, 0.93) * vUnder * 1.2, k9); }      // (the air under a sea of cloud has no more light than the ground there)
  vSunE = mix(uSunLow, uSunHigh, clamp(h / 1400.0, 0.0, 1.0)) * uSunK;
#ifdef RIVERS
  { vec3 grey = vec3(0.30, 0.60, 0.10); vVeil.x = smoothstep(1.1, 0.35, dot(uSunHigh, grey) * uSunK * max(uSunDir.y, 0.15) / max(dot(uAmbSky, grey) * uAmbK * 3.0, 1e-5));
    float thin9 = 0.6 * textureLod(uNoise, vWorld.xz / 9100.0 + uTime * vec2(0.00045, 0.00020), 0.0).r + 0.4 * textureLod(uNoise, vWorld.xz / 3700.0 + uTime * vec2(0.0009, 0.0003), 0.0).g; vVeil.y = 1.0 + vVeil.x * (1.45 * smoothstep(0.46, 0.64, thin9) - 0.24); vVeil.z = textureLod(uNoise, vWorld.xz / 790.0 + 0.37, 0.0).g; }
#ifdef HIGHRIM
  // (under a closed sky the air between the mountains is not one even veil: squalls go through it, so that one ridge stands dark and near and the one beside it is nearly gone. From two kilometres on: what stands on the ground nearer by is hazed by others, evenly)
  { float far9 = vVeil.x * smoothstep(1500.0, 4500.0, dist); if (far9 > 0.0) { float squall9 = 0.62 * textureLod(uNoise, vWorld.xz / 7900.0 + uTime * vec2(0.0012, 0.0005), 0.0).g + 0.38 * textureLod(uNoise, vWorld.xz / 2900.0 + uTime * vec2(0.0021, 0.0008) + 0.3, 0.0).r; vHazeK *= mix(1.0, mix(0.34, 1.55, smoothstep(0.38, 0.62, squall9)), far9); vLeft = airLeft(vHazeK * dist, thinAir(dist, cameraPosition.y)); } }
#endif
#endif
}`;

// ---- rivers that lie higher than the sea (AREA.water; AREA.river: { colour, foam, trees: how high the trees on their banks are, metres; coast: and near the sea }). The land's own squares carry them, so they cost no draw, never flicker on their banks and are there to
// the horizon. The current is two pictures of ripples that run with the water, each for a while, and take turns before they are drawn out of shape. What stands on the far bank lies in them upside down
const RIVER_PARS = /* glsl */`
vec3 skyAt(vec3 r) { float u = acos(clamp(dot(r.xz / max(length(r.xz), 1e-4), uSunAz), -1.0, 1.0)) * 0.31830989, e = asin(clamp(r.y, 0.0, 1.0)); return textureLod(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, sqrt(e * 0.63661977) * (63.0 / 64.0) + 0.5 / 64.0), 0.0).rgb; }
// (ripples as two leans, east and south. at: metres; run: metres a second; size: metres across)
vec2 ripple(vec2 at, vec2 run, float size, float lod, float beat) {
  float t = uTime * beat, a = fract(t), b = fract(t + 0.5), k = abs(2.0 * a - 1.0); vec2 go = run / (size * beat);
  return mix(textureLod(uNoise, at / size - go * a, lod).rg, textureLod(uNoise, at / size + 0.37 - go * b, lod).rg, k) - 0.5;
}
`;
// AREA.river: colour, foam; dark (the colour of clear brown water, tea by the metre) and `darkAt` (GLSL, 0 to 1: how much of it is there, of land and mid); lip: metres over the sea where its falls begin
const RIVER_GLSL = A => { const relief = A.glsl?.relief, R = A.river ?? {}, c = v => `vec3(${v.map(x => Number(x).toFixed(4)).join(', ')})`; return /* glsl */`
  vec3 rN = vec3(0.0, 1.0, 0.0); float foam9 = 0.0, calm9 = 1.0;
  { // the bank: wet and dark, a hand's breadth of it bare
    float wetB = smoothstep(-9.0, -1.0, shoreM) * (1.0 - river) * inside; alb *= 1.0 - 0.45 * wetB; }
  if (river > 0.0) {
    vec2 go9 = run0 * smoothstep(0.0, 40.0, shoreM);
    // (ripples a few metres long near by; boils that come up from the bed, smooth as oil, between water the wind has roughened; and long lines that keep to the banks and show which way it runs)
    float l0 = max(0.0, log2(metres * 128.0 / 7.3)), l1 = max(0.0, log2(metres * 128.0 / 23.0)), l2 = max(0.0, log2(metres * 128.0 / 97.0)), l3 = max(0.0, log2(metres * 128.0 / 410.0));
    vec2 r1 = ${A.waves ? 'lies.a < 0.01 ? 0.7 * vec2(fine - 0.5, mid - 0.5) : ' : ''}ripple(p, go9, 23.0, l1, 0.35), r2 = ripple(p + 40.0, go9, 97.0, l2, 0.14), r3 = ${relief ? 'textureLod(uNoise, p / 410.0 + 0.2, l3).rg' : 'vec2(textureLod(uNoise, p / 410.0 + 0.2, l3).r, textureLod(uNoise, p / 410.0 + 0.7, l3).g)'} - 0.5, r0 = ${A.waves ? 'vec2(0.0)' : 'metres < 1.6 ? ripple(p + 9.0, go9, 7.3, l0, 0.8) * (1.0 - smoothstep(0.7, 1.6, metres)) : vec2(0.0)'};
    calm9 = smoothstep(-0.10, 0.16, r2.x + 0.6 * r3.x); float chop9 = mix(1.0, 0.32, calm9); rN = normalize(vec3((r1.x * 0.15 + r0.x * 0.13) * chop9 + r2.x * 0.07, 1.0, (r1.y * 0.15 + r0.y * 0.13) * chop9 + r2.y * 0.07));
    float silt = 0.5 + 0.9 * r2.y + 1.0 * r3.y + 0.5 * (big - 0.5), bed9 = smoothstep(30.0, 0.0, shoreM);
    vec3 body = ${c(R.colour ?? [0.135, 0.088, 0.044])} * (0.74 + 0.52 * silt) * mix(vec3(1.0), vec3(1.34, 1.22, 1.02), bed9 * (0.5 + 0.5 * calm9));
${R.dark ? `    { float dark9 = ${R.darkAt}; body = mix(body, ${c(R.dark)} * (0.8 + 0.4 * silt), dark9); }
` : ''}    // (froth in threads: along the banks and where two waters rub; and what the river carries down, in rafts)
    { float s9 = shoreM + 74.0 * r3.x + 17.0 * r2.x + 3.0 * r1.x, w9 = max(1.5 + 2.2 * smoothstep(0.0, 0.3, r2.x), 0.9 * metres), line9 = 1.0 - smoothstep(0.0, w9, abs(fract(s9 / 47.0) - 0.5) * 47.0); line9 *= min(1.0, 1.4 / w9) * smoothstep(0.04, 0.30, 0.5 * r2.y + r3.y + 0.06); foam9 = ${R.reach ? '0.045 * smoothstep(0.15, 0.6, metres)' : '0.11'} * line9;
      float raft9 = ${relief ? 'metres < 1.4 && line9 > 0.05 ? smoothstep(0.56, 0.66, textureLod(uNoise, p / 6.1, max(0.0, log2(metres * 128.0 / 6.1))).g + 0.10 * line9) * (1.0 - smoothstep(0.5, 1.4, metres)) : 0.0' : 'smoothstep(0.17, 0.25, r1.x * 0.7 + r1.y * 0.5 + 0.35 * line9) * smoothstep(0.10, 0.20, r2.y + 0.6 * r3.y) * (1.0 - smoothstep(1.0, 3.5, metres))'}; body = mix(body, vec3(0.045, 0.040, 0.018), 0.85 * raft9 * line9); }
    // white water: over a fall it comes away from the lip brown and whole, breaks, and falls in long torn heads; under it and in rapids it boils
    float white9 = max(lies.a * inside, fallK); if (white9 > 0.02) {
      float froth = 0.40 * textureLod(uNoise, p / vec2(17.0, 61.0) + vec2(0.3 * r2.x, -uTime * 0.07), max(0.0, l1)).g + 0.36 * textureLod(uNoise, p / vec2(47.0, 151.0) + vec2(0.3 * r2.y, -uTime * 0.03), max(0.0, l1 - 0.6)).r + 0.24 * textureLod(uNoise, p / 9.0 + vec2(0.0, -uTime * 0.2), l0).b + 0.5 * r1.x, down9 = max(${Number(R.lip ?? 300).toFixed(1)} - vWorld.y, 0.0), t9 = sqrt(down9 * 0.204);
      float a9 = textureGrad(uNoise, vec2(land.x / 61.0, (t9 - uTime) * 0.13), vec2(metres / 61.0, 0.0), vec2(0.0, metres * 0.02)).r, b9 = textureGrad(uNoise, vec2(land.x / 19.0 + 0.4 * a9, (t9 - uTime) * 0.29 + 0.3), vec2(metres / 19.0, 0.0), vec2(0.0, metres * 0.03)).g, c9 = textureGrad(uNoise, vec2(land.x / 5.7, (t9 - uTime) * 0.62), vec2(metres / 5.7, 0.0), vec2(0.0, metres * 0.05)).b;
      float fell9 = smoothstep(2.0, 34.0, down9), sheet9 = 0.46 * a9 + 0.34 * b9 + 0.20 * c9, torn9 = smoothstep(0.40 - 0.10 * fell9, 0.60, sheet9);
      float pool9 = smoothstep(0.70 - 0.42 * white9, 1.02 - 0.30 * white9, froth); foam9 = mix(max(foam9, pool9 * smoothstep(0.0, 0.25, white9)), torn9 * mix(0.25, 1.0, fell9), fallK);
      vec3 white1 = mix(${c(R.foam ?? [0.62, 0.58, 0.50])}, vec3(0.80, 0.79, 0.75), 0.75 * fallK * fell9); body = mix(body * mix(1.0, 1.7, fallK), white1, clamp(foam9, 0.0, 1.0)); body *= 1.0 - 0.62 * fallK * fell9 * (1.0 - clamp(torn9, 0.0, 1.0)); }
    else body = mix(body, ${c(R.foam ?? [0.62, 0.58, 0.50])}, clamp(foam9, 0.0, 1.0));
    alb = mix(alb, body, river); N = normalize(mix(N, mix(rN, normalize(vec3(flat1.x, 0.8, flat1.z)), fallK), river)); rocky *= 1.0 - river; steep *= 1.0 - river; back *= 1.0 - river; open = mix(open, max(open, 0.75), river);${A.grounds.some(g => g.picture === 'crowns') ? ' lean5 *= 1.0 - river; reach5 = mix(reach5, 1.0, river); roof *= 1.0 - river;' : ''}
  }
`; };
const RIVER_LIGHT = (A, L, over, relief = A.glsl?.relief) => /* glsl */`
  if (river > 0.0 && fallK < 0.9) {
    float block9 = 0.0; vec3 r9 = reflect(rd, normalize(mix(rN, vec3(0.0, 1.0, 0.0), 0.5 * night9))); r9.y = abs(r9.y) + 0.002; r9 = normalize(r9); float g9 = 1.0 - clamp(dot(-rd, rN), 0.0, 1.0), f9 = 0.02 + 0.90 * g9 * g9 * g9 * g9 * g9, flat9 = max(length(r9.xz), 1e-3);
    float shine9 = 0.06 + f9; f9 = mix(f9, 0.34 + 0.62 * g9 * g9, night9); vec3 far9 = ${A.glsl?.mirror ? 'vec3(0.0)' : 'skyAt(r9) * (0.75 + 0.25 * vCloud) * mix(1.0, clamp(uAmbK / 8.0, 1.0, 3.2), night9)'};      // (and by night more of the mirror, or whoever looks down on it sees a black hole)

${over ? '    if (uCloudSea.w > 0.5) far9 = mix(far9, seaLit(uAmbSky, 2.0) * (0.5 * vUnder * 3.0 * uAmbK), clamp(abs(1.0 - vUnder) / max(abs(uCloudSea.z), 0.01), 0.0, 1.0));      // (under a lid of cloud it is the lid that lies in the water)\n' : ''}${A.glsl?.mirror ?? ''}    // the trees on the bank the glance is thrown to (none over a bar of sand, nor where they stand back from a beach): how far that is, asked of the picture of shores forty metres on
    { float on9 = (texture2D(uOpen, uv2 + r9.xz / flat9 * 40.0 / (2.0 * uHalf)).g - 0.50196) * 255.0, near9 = clamp((shoreM - on9) / 40.0, 0.0, 1.0), way9b = shoreM / max(near9, 0.05), wall9 = ${A.river?.coast ? `mix(${Number(A.river.coast).toFixed(1)}, ${Number(A.river?.trees ?? 26).toFixed(1)}, smoothstep(2.0, 16.0, vWorld.y))` : Number(A.river?.trees ?? 26).toFixed(1)} / max(way9b, 2.0);
      float in9 = smoothstep(1.45, 0.60, r9.y / flat9 / wall9) * step(shoreM, 120.0) * smoothstep(0.05, 0.3, near9);${L ? ` if (in9 > 0.0) in9 *= smoothstep(0.08, 0.55, textureLod(uGround, uv + r9.xz / flat9 * (way9b + 55.0) / (2.0 * uHalf), 2.0)[${A.grounds.indexOf(L)}]);` : ''} block9 = in9; far9 = mix(far9, ${L ? `vec3(${L.colour.map(x => Number(x * 0.55).toFixed(4)).join(', ')})` : 'alb * 0.5'} * (amb * 1.4 + sunE * 0.10 * sun), in9); }
    float spark9 = pow(max(dot(r9, uSunDir), 0.0), 220.0) * 9.0 + pow(max(dot(r9, uSunDir), 0.0), 24.0) * 0.16; vec3 road9 = sunE * sun * spark9 * shine9;${A.glsl?.road ?? ''}
    // (the moon's road by night: narrow, long, broken by the ripples into dashes that lie across it, gone where trees stand before the moon, and never whiter than nine times the sky it lies in, far under the moon itself: as the sun's glitter is made it was a burnt white blot)
    if (night9 > 0.0) { float up9 = max(-rd.y, 1e-3), len9 = max(length(rd.xz), 1e-3); vec2 on9 = rd.xz / len9, side9 = vec2(-on9.y, on9.x); float az9 = dot(uSunAz, side9), el9 = up9 / len9 - uSunDir.y / max(length(uSunDir.xz), 0.05), road1 = 0.0;
      if (dot(on9, uSunAz) > 0.0 && abs(az9) < 0.30) { vec2 q9 = vec2(dot(p, vec2(-uSunAz.y, uSunAz.x)) / 61.0, dot(p, uSunAz) / 13.0) + vec2(0.9, 1.7) * (mid - 0.5) + vec2(0.5, 0.8) * (fine - 0.5); float m9 = max(0.0, log2(metres * 128.0 / 26.0)), d9 = 0.62 * textureLod(uNoise, q9 + vec2(0.02, -0.11) * uTime, m9).r + 0.38 * textureLod(uNoise, q9 * 2.3 + vec2(-0.03, 0.17) * uTime, m9 + 1.0).g, wide1 = 0.035 + 0.075 * d9 + 0.05 * smoothstep(0.0, 0.5, up9 / len9);
        road1 = exp(-az9 * az9 / (wide1 * wide1)) * exp(-el9 * el9 * (el9 > 0.0 ? 7.0 : 11.0)) * ${relief ? 'mix(mix(smoothstep(0.40, 0.72, d9), 0.42, smoothstep(2.0, 9.0, metres)), 1.6 * moon8, near7)' : 'mix(smoothstep(0.44, 0.62, d9), 0.42, smoothstep(2.0, 9.0, metres))'}; }
      road9 = mix(road9, normalize(sunE + 1e-6) * 1.732 * dot(max(vSkyA + vSkyB, 0.0), vec3(0.30, 0.60, 0.10)) * 9.0 * min(road1, 1.0) * vCloud * (1.0 - block9) * smoothstep(2.0, 40.0, shoreM) * (1.0 - vVeil.x), night9); }
    col = mix(col, col * (1.0 - f9) + far9 * f9 + road9, river * (1.0 - clamp(foam9, 0.0, 1.0)) * (1.0 - fallK));
  }
`;
// ---- mist that hangs in the valleys (AREA.mist(x, z, h): how thick, 0 to 1; AREA.mistHigh: metres it stands over the ground): thick to whoever looks along it, thin to who looks down into it, in wisps that drift
const MIST_GLSL = A => /* glsl */`
  if (lies.b > 0.004) {
    float wisp = 0.55 * textureLod(uNoise, p / 1300.0 + uTime * vec2(0.0011, 0.0004), 0.0).r + 0.45 * ${A.glsl?.relief ? '(uMistK < 0.25 ? mid : ' : ''}textureLod(uNoise, p / 390.0 - uTime * vec2(0.0019, -0.0008), max(0.0, log2(metres * 128.0 / 390.0))).g${A.glsl?.relief ? ')' : ''}, thick = smoothstep(0.34, 0.80, lies.b * 0.62 + wisp * 0.72) * lies.b * inside * uMistK${A.water ? ' * (1.0 - 0.40 * bank9) * (1.0 - 0.6 * bank0 * smoothstep(0.0, -4.0, shoreM))' : ''}${A.glsl?.relief ? ' * (1.0 - 0.35 * river)' : ''}${A.grounds.some(g => g.picture === 'crowns') ? ' * (1.0 - 0.5 * roof)' : ''};
    float through = min(${Number(A.mistHigh ?? 45).toFixed(1)} / max(abs(rd.y), 0.02), min(dist, 380.0)), k7 = 1.0 - exp(-through * thick * ${Number(A.mistThick ?? 0.0042).toFixed(4)}); float low7 = max(dot(rd, uSunDir), 0.0);
    vec3 lit7 = vAir * (0.92 + 0.42 * uDayK.w) + ${A.glsl?.relief ? 'sunE' : 'vSunE'} * vCloud * mix(0.3, 1.0, shadow) * (0.012 + ${A.glsl?.relief ? '0.04' : '0.10'} * low7 * low7 * low7); col = mix(col, lit7, clamp(k7, 0.0, 0.96));      // (it has the colour of the air itself, or a dark forest would go white in it)
  }
`;

// `A`: the country (its grounds, its strata, its own words)
// Rock of a country that has a picture of its own for it (`massif`; tools/bakemassif.py): slabs between long upright cracks. The islands' is laid turned by 39 and 65 degrees over itself, so that nobody sees it come again; a crack that water and frost have opened runs
// down, though, at every size, and turned it was the veins of marble. So here each size stands upright, leans a few degrees and is laid the other way round (round 39)
export const MASSIF_PARS = /* glsl */`
#define TURN2 mat2(0.777, 0.629, -0.629, 0.777)
#define TURN3 mat2(0.423, -0.906, 0.906, 0.423)
vec4 rockAt(vec2 at, vec2 ax, vec2 ay, float seen, float big1) {
  const mat2 l1 = mat2(-0.9976, 0.0698, 0.0698, 0.9976), l2 = mat2(0.9945, 0.1045, -0.1045, 0.9945);
  ax *= 0.90; ay *= 0.90;      // (as sharp as it can be without glittering)
  vec4 t = (textureGrad(uOwn, at / 310.0 + big1 * 0.37, ax / 310.0, ay / 310.0) - 0.50196) * vec4(vec3(mix(0.55, 1.0, smoothstep(-2.6, -0.6, seen))), 1.0);
  if (seen > 1.3 && uEase < 0.6) { float k = 0.80 * smoothstep(1.3, 2.2, seen); vec4 u = textureGrad(uOwn, l1 * at / 1330.0 + big1 * 0.23, l1 * ax / 1330.0, l1 * ay / 1330.0) - 0.50196; t += vec4(u.xy * l1, 0.9 * u.b, 0.45 * (u.a + 0.42)) * k; }
  if (seen < 0.7) { float k = 0.95 * smoothstep(0.7, -0.2, seen); vec4 u = textureGrad(uOwn, l1 * at / 67.0 + big1 * 0.61, l1 * ax / 67.0, l1 * ay / 67.0) - 0.50196; t += vec4(u.xy * l1, u.b, 0.45 * (u.a + 0.42)) * k; }
  if (seen < -0.7 - uEase && uPlain < 0.5) { float k = 0.9 * smoothstep(-0.7 - uEase, -2.0 - uEase, seen); vec4 u = textureGrad(uOwn, l2 * at / 14.3 + 0.3, l2 * ax / 14.3, l2 * ay / 14.3) - 0.50196; t.rgb += vec3(u.xy * l2, u.b) * k; }
  return t;
}
`;
export function greatFrag(A) {
  const G = A.grounds, f = v => { const s = Number(v).toFixed(5); return s; }, names = ['wood', 'grass', 'stone', 'pebbles'], v3 = c => `vec3(${c.map(f).join(', ')})`;
  // (a country with a picture of its own ground has a quarter of it for each of its four: `own`, or whatever else it calls it. Without one, sand and salt are left plain and gravel is the islands' broken stone)
  const isRock = g => g.picture === 'rock' || g.picture === 'crag', plain = { gravel: 2, sand: -1, salt: -1 };
  const look = G.map((g, i) => {
    const isles = names.indexOf(g.picture), own = isles < 0 && !!A.picture, chan = own ? i : isles >= 0 ? isles : plain[g.picture] ?? -1; if (isRock(g) || chan < 0) return 'vec2(0.0)';
    // (once at its own size, and once some five times as large and turned: the one takes over from the other as a point outgrows it, and between them no square of the picture is ever seen to come again)
    if (g.once) return `(metres < ${A.lower ? `mix(${f((g.scale ?? 14) / 80)}, ${f((g.scale ?? 14) / 58)}, low1)` : f((g.scale ?? 14) / 58)} ? vec2(photo1(${own ? 'uOwn' : 'uSoil'}, ${chan}, p / ${f(g.scale ?? 14)}, goX / ${f(g.scale ?? 14)}, goY / ${f(g.scale ?? 14)}) * (1.0 - smoothstep(${f((g.scale ?? 14) / 140)}, ${f((g.scale ?? 14) / 58)}, ${A.lower ? 'metres * mix(1.38, 1.0, low1)' : 'metres'})), 0.0) : vec2(0.0))`;      // (`once`: at its own size alone, by a country that draws the larger things itself)
    return `(metres < ${f((g.scale ?? 14) * 0.0352)} ? photo(${own ? 'uOwn' : 'uSoil'}, ${chan}, ${f(g.scale ?? 14)}) : vec2(0.0))`;      // (farther off it says nothing: photo, far1)
  });
  const rock = Math.max(0, G.findIndex(isRock)), hasRock = G.some(isRock);
  const rivers = !!A.water, mist = !!A.mist, told = !!A.tells, over = Object.values(A.sky ?? {}).some(s => s.cloud?.sea), leaf = G.findIndex(g => g.picture === 'crowns'), L = G[leaf], relief = A.glsl?.relief;      // (what only some countries have: rivers that lie higher than the sea, mist in the valleys, a closed roof of trees)
  const dry = relief ? 'river < 0.99 && ' : '';      // (nobody sees the photograph of a river's bed)
  const ask = (t, at) => (relief ? `textureLod(${t}, ${at}, ${t === 'uOpen' ? 'lodG - 1.0' : 'lodG'})` : `texture2D(${t}, ${at})`);      // (where the relief has moved the place, how far it is to the next point's is no measure any more)
  return /* glsl */`
precision highp float; precision highp int;
uniform sampler2D uSkyLut, uNoise, uCloudTex, uLean, uGround, uShade, uOpen, uSoil, uOwn, uCliff, uBeds, uGrows${L ? ', uCrowns' : ''}${A.stream ? ', uStream' : ''};
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uAmbSky, uFront;
uniform float uTime, uAmbK, uFill, uHazeB, uCloudLow, uHalf, uPlain, uEase, uShadeK, uRimLand, uLamps;
uniform float uMistK; uniform vec4 uDayK, uBedAt;          // (uBedAt: one over the metres that all the beds of the rock take, and how they dip, east and south; how much of them is seen)
#define DAY_K uDayK.z
#define SHADE_GREY 0.58
varying vec3 vWorld, vLeft, vSunE, vAir, vSkyA, vSkyB, vSkyC;
varying vec2 vLand, vSlow;
varying float vHazeK, vCloud, vUnder;${over ? SEA_VEILS + SEA_LIT : ''}${rivers ? `${relief ? ' varying vec3 vRel;' : ''} varying vec3 vVeil; varying float vBank; float bank0 = 0.0;      // (bank0 is vBank, or what the relief makes of it. 1: a wall of trees over a river, and the strip of forest behind its edge)` : ''}
const float uBare = 0.0;
${AIR_GLSL}${DAY_SHADE}${MOMENT_PARS}${A.glsl?.massif ? MASSIF_PARS : ROCK_PARS}${TRAIL_PARS}
float lodM, metres; vec2 goX, goY, p;
// a photograph of the ground, light and dark about nought: at its own size, and once more larger and turned
float photo1(sampler2D t, int c, vec2 at, vec2 x, vec2 y) { return textureGrad(t, at, x, y)[c] - 0.5; }
vec2 photo(sampler2D t, int c, float size) {
  float px = metres * 512.0 / size, near1 = 1.0 - smoothstep(1.2, 3.5, px), far1 = (1.0 - 0.45 * near1) * (1.0 - smoothstep(6.0, 18.0, px)); vec2 v = vec2(0.0);      // (px: points of the photograph under a point of ours)
  if (near1 > 0.0) v.x = photo1(t, c, p / size, goX / size, goY / size) * near1;
  // (from closer still, where one point of the photograph covers several of ours, once more at a seventh of its size, turned: or whoever flies at thirty metres looks down on a blur)
  float close1 = uEase < 0.6 ? smoothstep(0.85, 0.30, px) : 0.0; if (close1 > 0.0) { float s = size / 7.3; v.x += photo1(t, c, TURN3 * p / s + 0.17, TURN3 * goX / s, TURN3 * goY / s) * 0.85 * close1; }
  if (far1 > 0.0) { float s = size * 5.3; v.y = photo1(t, c, mat2(0.777, 0.629, -0.629, 0.777) * p / s + 0.31, mat2(0.777, 0.629, -0.629, 0.777) * goX / s, mat2(0.777, 0.629, -0.629, 0.777) * goY / s) * far1; }
  return v;
}
// one of the small things that grow or lie there, from above: how much of a point it covers, and how much its shadow does (many: in how many cells of size metres one stands; r: how wide)
vec2 speck(vec2 at, float size, float r, float many) {
  vec2 c = floor(at / size), f = at - c * size; c = mod(c, 289.0);      // (or the dice are thrown with numbers in the millions, where a float knows quarters alone: all fell alike, and the brush stood in rows)
  vec3 h = fract(sin(vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)))) * 43758.5453); if (h.z > many) return vec2(0.0);
  r *= 0.6 + 0.8 * fract(h.z * 91.7); vec2 d = f - size * (0.25 + 0.5 * h.xy); float soft = max(0.75 * metres, 0.25 * r), small = min(1.0, r * r / (0.4 * metres * metres)), run = min(1.2 * length(uSunDir.xz) / max(uSunDir.y, 0.2), 3.0) * r;
  vec2 way = -uSunAz, e = d - way * clamp(dot(d, way), 0.0, run); return small * vec2(1.0 - smoothstep(r - soft, r + soft, length(d)), 1.0 - smoothstep(r - soft, r + soft, length(e)));
}
${rivers ? RIVER_PARS : ''}${A.glsl?.pars ?? ''}
void main() {
  vec3 toFrag = vWorld - cameraPosition; float dist = length(toFrag); vec3 rd = toFrag / dist;
  p = vWorld.xz; vec2 land = vLand;${A.lower ? ` float low1 = smoothstep(${f(-1.25 * A.lower)}, ${f(-0.75 * A.lower)}, toFrag.y);` : ''} vec3 goX3 = dFdx(vWorld), goY3 = dFdy(vWorld); goX = goX3.xz; goY = goY3.xz;
  { float wide = max(length(fwidth(p)), 0.02); metres = max(sqrt(abs(goX.x * goY.y - goX.y * goY.x)), 0.26 * wide); } lodM = log2(metres);
  vec2 q = p + vWorld.y * vec2(0.30, 0.20);
  float mid = texture2D(uNoise, q / 330.0).r, big = vSlow.x, fine = textureLod(uNoise, q / 41.0, lodM + 2.632268).g;
  // (each picture's first point lies on the country's first point, and a picture's point has its middle half a point in: uv; those with a point every forty metres: uv2)
  // the lie of the ground, from the picture of it (finer than the squares it is drawn with); past the country's edge from those
  vec2 uv = land / (2.0 * uHalf) + 0.5 + ${(0.5 * A.cell / A.size).toFixed(9)}, uv2 = uv + ${(0.5 * A.cell / A.size).toFixed(9)}; float inside = 1.0 - smoothstep(uHalf - 640.0, uHalf - 64.0, max(abs(land.x), abs(land.y)));
  vec3 flat1 = normalize(cross(goY3, goX3)); if (flat1.y < 0.0) flat1 = -flat1;${rivers ? ' bank0 = vBank;' : ''}${relief ? `
${relief}  ` : ' '}vec3 Ng = flat1, vNormal; vec4 how = vec4(0.0, 0.0, 0.0, 0.5); vec2 shadeAt = vec2(1.0);${rivers || mist || told ? ' vec4 lies = vec4(1.0, 0.0, 0.0, 0.0); vec2 run0 = vec2(0.0);' : ''}
  if (inside > 0.0) {
    ${relief ? `float lodG = max(0.0, log2(max(length(goX), length(goY)) / ${f(A.cell)})); ` : ''}vec2 ws = (${ask('uLean', 'uv')}.rg - 0.50196) * 2.00787; ws *= abs(ws) * 6.0; Ng = normalize(mix(flat1, normalize(vec3(-ws.x, 1.0, -ws.y)), inside));
    // (where one ground gives way to another the line is torn by the size of a tuft and wanders by the size of a house: the picture of them has a point every twenty metres)
    vec2 stray = vec2(fine - 0.5, mid - 0.5) * vec2(26.0, 30.0) * (1.0 - smoothstep(12.0, 40.0, metres));
    how = ${ask('uGround', 'uv + stray / (2.0 * uHalf)')};
    ${rivers || mist || told ? `lies = ${ask('uOpen', 'uv2')}; shadeAt = vec2(${ask('uShade', 'uv')}.r, lies.r); run0 = ws / 0.06;` : 'shadeAt = vec2(texture2D(uShade, uv).r, texture2D(uOpen, uv2).r);'}
  }
${rivers ? /* glsl */`
  // rivers: how many metres it is to the shore (over nought: in the water); the water lies level, and what the picture of leans says there is which way it runs
${A.stream ? `  { vec4 st9 = textureLod(uStream, uv2, 0.0) * 255.0; float far9 = st9.a > 96.0 ? st9.a : length(st9.xy - 128.0); if (st9.b < 250.0) lies.g = 0.50196 + clamp(st9.b * 0.25 - far9, -127.0, 127.0) / 255.0; }      // (a river narrower than that picture is fine: AREA.stream)
` : ''}  float shoreM = (lies.g - 0.50196) * 255.0, river = smoothstep(-0.5 - 0.6 * metres, 0.5 + 0.6 * metres, shoreM - 1.5 + 4.0 * (mid - 0.5) + 3.0 * (fine - 0.5)) * inside, fallZ = smoothstep(0.02, 0.15, lies.a), wide9 = smoothstep(mix(30.0, 0.0, fallZ), mix(46.0, 7.0, fallZ), shoreM), fallK = smoothstep(0.10, 0.34, 1.0 - flat1.y) * wide9 * smoothstep(0.02, 0.15, lies.a);
  // (the heights have a point every twenty metres: the foot of a steep bank stands out into the water by some of that, and is bank)
  float bank9 = smoothstep(0.012, 0.06, 1.0 - flat1.y) * (1.0 - wide9) * step(-30.0, shoreM) * inside * (1.0 - bank0 * smoothstep(-1.0, 4.0, shoreM))${A.river?.reach ? ' * (1.0 - smoothstep(5.0, 12.0, shoreM) * smoothstep(1.0, 2.6, metres))' : ''}; river *= 1.0 - bank9; Ng = normalize(mix(Ng, flat1, max(river, smoothstep(-26.0, -4.0, shoreM) * inside)));` : ''}
  vNormal = Ng; float steep = 1.0 - Ng.y, back = (how.a - 0.5) * 2.0;
  float h = vWorld.y + (mid - 0.5) * (abs(vWorld.y) < 9.0 ? 3.0 : 0.0), depth = max(-h, 0.0);
  vec4 w = vec4(how.rgb, max(1.0 - how.r - how.g - how.b, 0.0)); if (inside < 1.0) { vec4 out1 = vec4(${(A.rimGround ?? [0.45, 0.25, 0.1, 0.2]).map(f).join(', ')}); ${hasRock ? `out1[${rock}] += 1.6 * smoothstep(0.035, 0.16, steep + 0.05 * (mid - 0.5)) + 0.5 * smoothstep(0.52, 0.66, vSlow.y + 0.3 * (mid - 0.5));` : ''} out1[0] *= 1.6 * smoothstep(0.35, 0.62, big + 0.4 * (mid - 0.5)); out1 /= dot(out1, vec4(1.0)); w = mix(out1, w, inside); }      // (past the edge nobody has said what lies where: rock where it is steep, the first ground in broad sheets)
${rivers && L && (!L.words || L.banked) ? `  { vec4 only = vec4(0.0); only[${leaf}] = 1.0; w = mix(w, only, bank0 * smoothstep(-0.5, -3.0, shoreM)); w = mix(w, only, max(bank9 * smoothstep(0.03, 0.12, 1.0 - flat1.y), smoothstep(0.08, 0.24, 1.0 - flat1.y) * step(shoreM, -20.0) * inside)${hasRock ? ` * (1.0 - smoothstep(0.15, 0.5, how[${rock}]))` : ''}); }
` : ''}${A.glsl?.weigh ?? ''}  // each ground: its colour, its photograph where there is any of it
  vec2 d0 = ${dry}w.x > 0.03 ? ${look[0]} : vec2(0.0), d1 = ${dry}w.y > 0.03 ? ${look[1]} : vec2(0.0), d2 = ${dry}w.z > 0.03 ? ${look[2]} : vec2(0.0), d3 = ${dry}w.w > 0.03 ? ${look[3]} : vec2(0.0);
  vec4 tone = vec4(d0.x + d0.y, d1.x + d1.y, d2.x + d2.y, d3.x + d3.y);
  // (what stands up in one lies over what lies low in the other: an edge of stones and drifts, not a blur)
  { vec4 m = w * (1.0 + 1.6 * tone) + 0.9 * w * (1.0 - w) * vec4(fine - 0.5, 0.5 - fine, mid - 0.5, fine - 0.5) * 2.0; float most = max(max(m.x, m.y), max(m.z, m.w)), soft = mix(0.16, 0.6, smoothstep(1.0, 14.0, metres)); w = max(m - most + soft, 0.0); w /= max(dot(w, vec4(1.0)), 1e-4); }
  vec3 N = Ng, cut = vec3(0.0), alb = vec3(0.0); float gloss = 0.0, wet = 0.0, open = mix(1.0, shadeAt.y, inside), rocky = ${hasRock ? `w[${rock}]` : '0.0'}, face = 0.0, ledge = 0.0;
${hasRock ? /* glsl */`
  vec3 stone = ${v3(G[rock].colour)};
  if (rocky > 0.02) {
    float far = log2(max(metres, 0.6 * fwidth(vWorld.y)));
    // facets, joints and ledges from the photograph of rock, laid along the face and up it
    float turn1 = floor(atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.45 * (mid - 0.5) + 0.07 * (fine - 0.5)); vec2 run = vec2(-sin(turn1 * 0.7853982), cos(turn1 * 0.7853982)); vec4 t; bool level = Ng.y > 0.71 + 0.05 * (mid - 0.5);
    vec2 falls = 0.41 * vec2(run.y, -run.x); bool seam = fwidth(turn1 + (level ? 31.0 : 0.0)) > 0.0; vec2 oneX = vec2(metres, 0.0), oneY = vec2(0.0, metres);
    if (level) { t = rockAt(p - falls * vWorld.y, seam ? oneX : goX3.xz - falls * goX3.y, seam ? oneY : goY3.xz - falls * goY3.y, far, 0.0); cut = vec3(t.x, 0.0, t.y) * 5.0; }
    else { float gx = dot(goX3.xz, run), gy = dot(goY3.xz, run); t = rockAt(vec2(dot(p, run), vWorld.y - dot(p, falls)), seam ? oneX : vec2(gx, goX3.y - dot(goX3.xz, falls)), seam ? oneY : vec2(gy, goY3.y - dot(goY3.xz, falls)), far, turn1 * 0.13); cut = vec3(run.x * t.x, t.y, run.y * t.x) * 5.0; }
${A.glsl?.seamless ? /* glsl */`    // (where one way of laying it gives way to the next both are asked and mixed: he flies along these walls at eighty metres, and a seam there is a line drawn with a ruler)
    if (metres < ${A.glsl.massif ? '2.5' : A.lower ? '1.5' : '4.0'}) {
      float raw9 = atan(Ng.z, Ng.x) * 1.2732395 + 0.5 + 0.45 * (mid - 0.5) + 0.07 * (fine - 0.5), f9 = raw9 - floor(raw9), k9 = level ? 0.0 : 0.5 * (smoothstep(${A.glsl.massif ? '0.87' : A.lower ? '0.91' : '0.80'}, 1.0, f9) + smoothstep(${A.glsl.massif ? '0.13' : A.lower ? '0.09' : '0.20'}, 0.0, f9)), lv9 = Ng.y - 0.71 - 0.05 * (mid - 0.5), q9 = 0.5 * smoothstep(${A.lower ? '0.03' : '0.07'}, 0.0, abs(lv9)); bool flat9 = q9 > k9 ? !level : false; k9 = max(k9, q9);${typeof A.glsl.seamless === 'string' ? ` if (!(${A.glsl.seamless})) { k9 = 0.0; level = true; }` : ''}
      if (k9 > 0.0) { float turn9 = flat9 || q9 >= k9 ? turn1 : f9 > 0.5 ? turn1 + 1.0 : turn1 - 1.0; vec2 run9 = vec2(-sin(turn9 * 0.7853982), cos(turn9 * 0.7853982)), falls9 = 0.41 * vec2(run9.y, -run9.x); vec4 t9; vec3 cut9;
        if (flat9) { t9 = rockAt(p - falls9 * vWorld.y, oneX, oneY, far, 0.0); cut9 = vec3(t9.x, 0.0, t9.y) * 5.0; } else { t9 = rockAt(vec2(dot(p, run9), vWorld.y - dot(p, falls9)), oneX, oneY, far, turn9 * 0.13); cut9 = vec3(run9.x * t9.x, t9.y, run9.y * t9.x) * 5.0; }
        t = mix(t, t9, k9); cut = mix(cut, cut9, k9); }
    }
` : ''}
    // beds: bands that follow the height, dip a little with the country and wander${A.glsl?.massif ? ' (and at every crack they are broken off: no two slabs moved alike)' : ''}
    float bed = (vWorld.y${A.glsl?.beds ? ` + ${A.glsl.beds}` : ''} + dot(land, uBedAt.yz) + 13.0 * (big - 0.5) + 5.0 * (mid - 0.5) + 1.6 * (fine - 0.5)${A.glsl?.massif ? ' + 34.0 * t.b' : ''}) * uBedAt.x;
    vec4 beds = textureGrad(uBeds, vec2(bed, 0.5), vec2(max(fwidth(vWorld.y), metres * steep) * uBedAt.x, 0.0), vec2(0.0));
    stone = mix(stone, beds.rgb * beds.rgb, uBedAt.w); 
    ${A.glsl?.seamless && !A.glsl.massif ? `// (from nearer than a hundred metres the picture is drawn larger than it was taken, and rock was cloth: two finer looks at it, of which only the cracks and the sharp edges count)
    if (metres < 0.55 && uPlain < 0.5 && !level) { float k9 = smoothstep(0.55, 0.16, metres), a9 = dot(p, run), u9 = vWorld.y - dot(p, falls); vec4 v9 = textureGrad(uCliff, vec2(a9, u9) / 27.0 + 0.4, vec2(metres, 0.0) / 27.0, vec2(0.0, metres) / 27.0) - 0.50196, w9 = metres < 0.30 ? textureGrad(uCliff, TURN2 * vec2(a9, u9) / 8.3 + 0.7, TURN2 * vec2(metres, 0.0) / 8.3, TURN2 * vec2(0.0, metres) / 8.3) - 0.50196 : vec4(0.0); float split9 = smoothstep(-0.10, -0.26, v9.b), split8 = smoothstep(-0.10, -0.28, w9.b) * smoothstep(0.30, 0.12, metres); t.b = t.b * (1.0 - 0.25 * k9) - k9 * (0.42 * split9 + 0.26 * split8) + k9 * 0.16 * smoothstep(0.10, 0.24, v9.b); cut += vec3(run.x * v9.x, v9.y, run.y * v9.x) * (3.2 * k9); }
    ` : ''}cut *= 0.62 * (1.0 - 0.30 * smoothstep(0.20, 0.60, uSunDir.y)); face = t.b; float wall1 = smoothstep(0.22, 0.55, steep), px9 = max(fwidth(vWorld.y), metres * steep);
    ledge = (beds.a - 0.5) * wall1;
    // hard beds stand out and soft ones are worn back: a lip that catches the light, the dark under it, crumbs on the shelf. Asked of the beds themselves, here and a step down
    if (px9 < 7.0 && uPlain < 0.5) {
      float reach9 = max(1.3, 0.9 * px9), fade9 = wall1 * (1.0 - smoothstep(3.0, 7.0, px9)), wide9 = max(px9, 0.9) * uBedAt.x;
      float under9 = textureGrad(uBeds, vec2(bed - 1.6 * reach9 * uBedAt.x, 0.5), vec2(wide9, 0.0), vec2(0.0)).a, lip = under9 - beds.a; if (lip < 0.0) lip *= 0.12 + 0.70 * smoothstep(0.34, 0.66, 0.6 * mid + 0.4 * fine + 0.35 * t.b);      // (no overhang runs on unbroken from end to end of a wall)  // (over 0: a shelf, the rock above it lies further back; under 0: an overhang)
      cut += vec3(0.0, 1.5 * lip, 0.0) * fade9; stone *= 1.0 + fade9 * (0.42 * max(lip, 0.0) - 0.80 * max(-lip, 0.0)); open *= 1.0 - 0.45 * fade9 * max(-lip, 0.0);
      // thin leaves in every bed, and the joints that part it into blocks
      if (px9 < 1.6 && uEase < 0.6) {
        float near9 = wall1 * (1.0 - smoothstep(0.6, 1.6, px9)), along = dot(p, run); vec2 at9 = vec2(along / 31.0 + 0.7 * beds.a, vWorld.y / 47.0), dx9 = vec2(px9 / 31.0, 0.0), dy9 = vec2(0.0, px9 / 47.0);
        float leaf = textureGrad(uBeds, vec2(bed * 13.0 + 0.02 * mid, 0.5), vec2(px9 * uBedAt.x * 13.0, 0.0), vec2(0.0)).a - 0.5${A.joints === 0 ? '' : ', joint = textureGrad(uNoise, at9, dx9, dy9).b'};
        stone *= 1.0 + near9 * (0.34 * leaf${A.joints === 0 ? '' : ' - 0.55 * smoothstep(0.17, 0.02, joint) * smoothstep(0.30, 0.60, fine + 0.25 * beds.a)'}); cut.y += 0.35 * leaf * near9;
      }
    }
    stone *= clamp(1.0 + 1.35 * t.b, 0.35, 1.7) * (1.0 + 0.40 * ledge) * (0.86 + 0.28 * mid);
    // (the dark skin that water has drawn down a wall over ten thousand years: from a ledge, straight down, and gone where it leans back)
    ${A.glsl?.streaked ? '' : `if (steep > 0.35) { float streak = textureGrad(uNoise, vec2(dot(p, run) / 71.0, vWorld.y / 610.0), vec2(metres / 71.0, 0.0), vec2(0.0, metres / 610.0)).r; stone *= 1.0 - 0.42 * smoothstep(0.52, 0.72, streak + 0.12 * (fine - 0.5)) * smoothstep(0.35, 0.7, steep); }`}
  }` : 'vec3 stone = vec3(0.2);'}
${L ? L.words ?? /* glsl */`
  // the roof of trees: crown beside crown, each lit for itself, dark between them; once at its own size and once larger and turned, taking turns by the hectare, so that no piece of it is seen to come again
  vec3 leafy = vec3(0.0), lean5 = vec3(0.0); float roof = w[${leaf}], reach5 = 1.0;
  if (roof > 0.02) {
    // (from above; a wall of trees from its side, or the picture would run down it in streaks)
    vec2 p5 = p, x5 = goX, y5 = goY; if (flat1.y < 0.84) { bool east5 = abs(flat1.x) > abs(flat1.z); float d5 = 0.35, h5 = 1.1; p5 = east5 ? vec2(p.y, vWorld.y * h5 + p.x * d5) : vec2(p.x, vWorld.y * h5 + p.y * d5); x5 = east5 ? vec2(goX.y, goX3.y * h5 + goX.x * d5) : vec2(goX.x, goX3.y * h5 + goX.y * d5); y5 = east5 ? vec2(goY.y, goY3.y * h5 + goY.x * d5) : vec2(goY.x, goY3.y * h5 + goY.y * d5); }
    const float s5 = ${f(L.scale ?? 160)}; const mat2 t5 = mat2(0.81, 0.586, -0.586, 0.81) / 1.37;
    float pick5 = smoothstep(0.46, 0.54, vSlow.y + 0.35 * (mid - 0.5)); vec4 c5 = vec4(0.0);
    if (pick5 < 1.0) c5 = textureGrad(uCrowns, p5 / s5, x5 * (0.72 / s5), y5 * (0.72 / s5)) * (1.0 - pick5); if (pick5 > 0.0) { vec4 d5 = textureGrad(uCrowns, t5 * p5 / s5, t5 * x5 * (0.72 / s5), t5 * y5 * (0.72 / s5)); d5.rg = (d5.rg - 0.5) * mat2(0.81, 0.586, -0.586, 0.81) + 0.5; c5 += d5 * pick5; }
    float deep5 = c5.b, tone5 = c5.a; vec2 n5 = (c5.rg - 0.498) * 2.0;
    // (every crown a green of its own; whole stands run to blue or to yellow, with a torn edge; here and there one is in flower)
    float stand5 = smoothstep(0.36, 0.64, 0.55 * mid + 0.45 * vSlow.y + 0.10 * (fine - 0.5)), pale5 = smoothstep(0.52, 0.70, 0.6 * big + 0.4 * ${rivers ? 'vVeil.z' : 'textureLod(uNoise, p / 790.0 + 0.37, 0.0).g'});
    leafy = ${v3(L.colour)} * mix(mix(vec3(0.70, 0.85, 0.80), vec3(1.0, 1.0, 0.86), smoothstep(0.0, 0.45, tone5)), vec3(1.24, 1.10, 0.80), smoothstep(0.55, 1.0, tone5)) * mix(vec3(0.74, 0.88, 1.02), vec3(1.16, 1.08, 0.86), stand5) * mix(vec3(1.0), vec3(1.30, 1.16, 0.95), 0.6 * pale5)${rivers ? ' * (0.74 + 0.30 * stand5 + 0.34 * pale5)' : ''}; leafy = mix(leafy, vec3(0.32, 0.19, 0.045), 0.75 * smoothstep(0.985, 0.992, tone5) * step(metres, 6.0));
    // (light gets to the tops and not between them. From far off no single gap is seen, but the forest is as dark as they make it, and rough at every size: noise at a hundred and at forty metres takes over from the picture of leaves)
    float across5 = max(2.0 * min(length(goX), length(goY)), 0.35 * metres), far5 = smoothstep(1.2, 5.0, metres), n5a = textureLod(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 117.0, max(0.0, log2(across5 * 128.0 / 117.0))).r - 0.5, n5b = 0.0, emb5 = 0.0;
    if (far5 > 0.0) { const mat2 e5 = mat2(0.39, 0.92, -0.92, 0.39) / 73.0; float l5b = max(0.0, log2(across5 * 128.0 / 73.0)); n5b = textureLod(uNoise, e5 * p + 0.3, l5b).g - 0.5; emb5 = n5b + 0.5 - textureLod(uNoise, e5 * (p + uSunAz * 7.0) + 0.3, l5b).g; }      // (a crown is a hump of this noise: lighter toward the light than behind)
    leafy *= mix(0.14 + 1.24 * deep5, 0.60 + 0.9 * (deep5 - 0.45), far5 * 0.6) * max(1.0 + 0.55 * (fine - 0.5) + n5a * (0.35 + 1.45 * far5) + n5b * 1.25 * far5 + emb5 * ${rivers ? '(1.2 + 2.4 * vVeil.x)' : '1.2'} * far5, 0.22) * (0.82 + 0.36 * mid);
    leafy *= 1.0 - 0.52 * smoothstep(0.08, 0.28, 1.0 - flat1.y);      // (the side of a wall of trees: what is behind the leaves of those in front)
${rivers ? '    leafy *= 1.0 - 0.5 * bank0 * smoothstep(0.1, 0.4, 1.0 - flat1.y);\n' : ''}    // (how it faces: every crown its own way, and farther off heaps of crowns)
    float l5h = max(0.0, log2(across5 * 128.0 / 143.0)); vec2 ph5 = mat2(0.94, 0.34, -0.34, 0.94) * p / 143.0; vec2 heap5 = vec2(textureLod(uNoise, ph5 + 0.13, l5h).b, textureLod(uNoise, ph5 + 0.61, l5h).b) - 0.5; lean5 = vec3(n5.x * 0.80 + heap5.x * (0.4 + 1.1 * far5), 0.0, n5.y * 0.80 + heap5.y * (0.4 + 1.1 * far5)) * roof; reach5 = mix(1.0, smoothstep(0.08, 0.55, deep5) * 1.12, roof * (1.0 - 0.6 * far5)); reach5 *= 1.0 - 0.55 * roof * smoothstep(0.15, 0.5, 1.0 - flat1.y);      // (a wall of trees shades itself: with the sun low it stood there like a bank of clay)
  }` : ''}
  alb = ${G.map((g, i) => `w[${i}] * ${i === leaf ? 'leafy' : hasRock && i === rock ? 'stone' : `(${v3(g.colour)} * clamp(1.0 + ${f((g.strong ?? 1) * 1.7)} * tone[${i}] + ${f((g.patchy ?? 1) * 0.36)} * (mid - 0.5) + ${f((g.patchy ?? 1) * 0.30)} * (big - 0.5), 0.3, 1.8))`}`).join('\n    + ')};
  // (the small relief: how much brighter the photograph is a step nearer the sun is not asked for; its own light and dark lean the ground a little instead)
  { float r1 = ${G.map((g, i) => (hasRock && i === rock ? '0.0' : `w[${i}] * tone[${i}] * ${f(g.lean ?? 0.6)}`)).join(' + ')}; N = normalize(Ng + vec3(dFdx(r1), 0.0, 0.0) * 0.0 + vec3(fine - 0.5, 0.0, mid - 0.5) * 0.16 * (1.0 - rocky) + cut * ${L ? 'max(rocky, roof)' : 'rocky'}${L ? ' + lean5' : ''}); alb *= 1.0 + 0.0 * r1; }
  alb *= 1.0 + 0.16 * back * (1.0 - rocky);
${rivers ? RIVER_GLSL(A) + `  // (by night: the land is lit far more than a night lights it, so that it can be flown by. Water is not: it has no colour of its own then, only the sky's)
  float night9 = smoothstep(6.5, 10.0, uAmbK); alb *= 1.0 - 0.50 * vVeil.x * river * (1.0 - night9) * (1.0 - 0.7 * clamp(foam9, 0.0, 1.0));      // (and under a closed sky it is a darker brown than the light on the forest would make it)
  alb *= mix(vec3(1.0), vec3(0.15, 0.19, 0.25), night9 * river * (1.0 - 0.7 * clamp(foam9, 0.0, 1.0)));${A.glsl?.relief ? ' alb = mix(alb, dot(alb, vec3(0.30, 0.60, 0.10)) * vec3(0.42, 0.52, 0.55), 0.36 * night9);      // (and by night no eye sees green: scatter.js has the same)' : ''}
` : ''}${A.glsl?.ground ?? ''}
  float specks = 0.0;
${A.scatter?.length ? `  if (metres < ${A.lower ? 'mix(1.05, 3.5, low1)' : '3.5'} && steep < 0.35 && inside > 0.9 && uPlain < 0.5 && uEase < 0.9) {      // (scrub and stones farther off than they stand as things of their own, scatter.js, and the smaller ones between them)
    vec4 g = texture2D(uGrows, uv2) * smoothstep(3.5, 1.5, ${A.lower ? 'metres * mix(3.3, 1.0, low1)' : 'metres'})${A.clumps ? ' * (0.10 + 1.9 * smoothstep(0.38, 0.62, 0.65 * fine + 0.35 * mid)) * smoothstep(0.31, 0.47, metres / max(length(goX), length(goY)))' : ''} * smoothstep(90.0, 320.0, dist);      // (near by they would be seen to lie flat)${A.clumps ? ' g = min(g, 0.5);      // (never in every cell)' : ''}
${A.scatter.slice(0, 2).map((s, k) => { if (SHAPES[s.kind]?.form === 'crown') return ''; const d = SHAPES[s.kind] ?? SHAPES.bush, col = s.colour ?? d.colour ?? (G[rock]?.colour ?? [0.2, 0.18, 0.16]).map(v => v * 0.9), size = Math.max(s.per * 0.30, 3.6 * ((s.size?.[0] ?? 1) * 0.55 + (s.size?.[1] ?? 2) * 0.08)); return `    if (g[${k}] > 0.03) { vec2 s1 = speck(p + ${f(k * 311 + 17)}, ${f(size)}, ${f((s.size?.[0] ?? 1) * 0.55 + (s.size?.[1] ?? 2) * 0.08)}, g[${k}]); specks = max(specks, s1.y - s1.x); alb = mix(alb, ${v3(col)} * (0.7 + 0.6 * fine), s1.x * 0.85); }`; }).join('\n')}
  }` : ''}
${TRAIL_GLSL}  vec3 sunE = vSunE; float shadow = 1.0;
  { float v = shadeAt.x + 0.030 * (fine - 0.5) + 0.020 * (mid - 0.5); shadow = clamp((v - 0.50196) / max(0.022, 1.2 * fwidth(shadeAt.x)) + 0.5, 0.0, 1.0); shadow = mix(1.0, shadow, inside * uShadeK); }
  float sun = shadow * vCloud * (1.0 - 0.75 * max(specks, 0.0)), up = max(N.y, 0.0), lowSun = uDayK.w;${L ? ' sun *= reach5;' : ''} if (rocky > 0.0) sun *= mix(1.0, smoothstep(-0.12, 0.24, dot(Ng, uSunDir)), rocky);
  float round1 = dot(N.xz, uSunAz) / max(length(N.xz), 1e-3); vec3 facing = max(vSkyA + round1 * (vSkyB + round1 * vSkyC), 0.0);
  if (lowSun > 0.0) sunE = mix(sunE, dot(sunE, vec3(0.30, 0.60, 0.10)) * vec3(1.32, 0.96, 0.64), (0.55 + 0.10 * rocky) * lowSun);
  open = mix(0.42, 1.0, open) * (1.0 + mix(0.30 * (1.0 - shadow), 0.55, lowSun)) * (1.0 + 0.65 * lowSun);
${A.glsl?.shade ?? ''}  if (uBigAt.w > 0.0) { vec2 big1 = bigShade(vWorld, uSunDir); sun *= big1.x; open *= big1.y; }      // (a boss: castBig in src/moment.js)
  vec3 amb = (uAmbSky * (0.78 + 1.82 * up) + facing * ((0.52 + 0.676 * lowSun) * (1.0 - up)) + vec3(0.8, 0.95, 1.15) * (uFill * (0.45 + 0.55 * up))) * (uAmbK * open);
  amb = ${over ? 'seaLit(dayShade(amb, sunE, up, open, vCloud), vUnder)' : 'dayShade(amb, sunE, up, open, vCloud) * vUnder'};${rivers ? ` amb *= mix(vec3(1.0), vec3(0.80, 0.97, 1.24), night9);
  // (under a closed sky there is still one side the light comes from: where the cloud is thinnest before the sun. Crowns and hills lean toward it or away from it, thin places go over the forest as pools of light, and all the land that way is paler)
  float toward9 = max(dot(rd.xz / max(length(rd.xz), 1e-3), uSunAz), 0.0); toward9 *= toward9; amb *= mix(vec3(1.0), vec3(1.08, 1.03, 0.86), vVeil.x * clamp(vVeil.y - 0.76, 0.0, 1.0)) * ${relief ? '(1.0 + 0.703 * (vVeil.y - 1.0) - 0.071 * vVeil.x)' : 'vVeil.y'} * max(1.0 + vVeil.x * (1.30 * dot(N.xz, uSunAz) + 1.15 * toward9 * toward9 * smoothstep(300.0, 3500.0, dist)), 0.25);` : ''}
#ifdef SHORE
  float rocky1 = rocky; vec2 bump = vec2(0.0);
${SEA_BED}${A.silt ? `  alb = mix(alb, ${v3(A.silt)} * (0.86 + 0.28 * fine)${rivers ? ' * (1.0 - 0.84 * night9)' : ''}, smoothstep(0.05, 0.7, depth));      // (a brown sea: nobody sees its bed)
` : ''}#endif
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb);
  if (gloss > 0.0) { vec3 r = reflect(rd, N); float g1 = 1.0 - max(-rd.y, 0.0); g1 *= g1; col += gloss * (0.02 + 0.45 * g1 * g1) * max(vSkyA + vSkyB * dot(r.xz, uSunAz), 0.0) * open + gloss * sunE * sun * 0.25 * pow(max(dot(r, uSunDir), 0.0), 60.0); }
${rivers && L ? `  // (and wet leaves shine toward it)
  if (roof > 0.02 && vVeil.x > 0.0) { float low9 = 1.0 - max(-rd.y, 0.0); col += (roof * vVeil.x * 0.22 * toward9 * low9 * low9 * low9 * reach5 * max(0.5 + 2.4 * dot(N.xz, uSunAz), 0.0)) * max(vSkyA + vSkyB, 0.0) * vVeil.y; }
` : ''}${rivers ? RIVER_LIGHT(A, L, over) : ''}  if (uMoAc.x + uMoBc.x > 0.0) col += alb * momentLand(vWorld, N) * 0.3183;
${L ? `  // (into the sun a forest is dark, with light coming through the leaves at the rim of every crown; with the sun behind him it is all lit sides)
  if (roof > 0.02) { float into5 = dot(rd, uSunDir), rim5 = max(into5, 0.0); col = mix(col, col * (1.0 - 0.30 * into5) + alb * vec3(1.55, 1.30, 0.42) * sunE * sun * (0.16 * (1.0 - 0.72 * uDayK.w) * rim5 * rim5 * smoothstep(0.35, 0.8, length(lean5) + 0.35)), roof); }
` : ''}${mist ? MIST_GLSL(A) : ''}${A.glsl?.light ?? ''}
#ifdef SHORE
  if (depth > 0.0) col *= exp(-depth * ${A.silt ? 'vec3(0.02, 0.05, 0.10)' : 'vec3(0.42, 0.075, 0.11)'});
${SEA_VEIL}
${rivers ? '  h = mix(h, 9.0, river);      // (no surf on a river)\n' : ''}${A.silt ? '  if (depth > 0.8) { float off1 = 12.0 * smoothstep(0.8, 2.6, depth); depth += off1; h -= off1; }      // (the swell has lost its strength over miles of mud: one line of surf, at the beach)\n' : ''}${SURF}  if (vWorld.y < -11.9 || (uRimLand < 0.5 && inside < 0.01 && vWorld.y < 0.0)) alpha = 0.0;
#else
  float alpha = 1.0;
#endif
${over ? '  if (uCloudSea.w > 0.5 && dist > 37900.0 && vWorld.y < uCloudSea.y - 100.0) col = mix(vAir, vec3(0.70, 0.72, 0.75) * (sunE * max(uSunDir.y, 0.0) * 0.3183 + uAmbSky * 2.4 * uAmbK), 0.30);      // (as pale as the cloud is where its rays end)\n' : ''}  vec3 left1 = vLeft; if (dist < 150.0) left1 = vHazeK < 2.0e-4 ? 1.0 - (vHazeK + AIR_BLUE) * dist : exp(-(vHazeK + AIR_BLUE) * dist);      // (in a sandstorm the short sum would draw a ring round him)
  col = mix(vAir, col, left1);
${over ? '  if (uCloudSea.w > 0.5) col = throughSea(col, vWorld, dist); else\n' : ''}  if (cameraPosition.y > uCloudLow || vWorld.y > uCloudLow - 40.0) {
    float above = max(smoothstep(uCloudLow, uCloudLow + 40.0, cameraPosition.y), smoothstep(uCloudLow - 40.0, uCloudLow + 160.0, vWorld.y));
    above *= 1.0 - step(uCloudLow, 700.0) * smoothstep(uCloudLow + 120.0, uCloudLow + 240.0, vWorld.y);
    vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes); col = col * mix(1.0, cl.a, above) + cl.rgb * above;
  }
  gl_FragColor = vec4(col, alpha);
}`;
}
