// The ground of the airfield on Harrow as one sees it standing on it: what the land's shader (scenery.js) paints inside the
// airfield's fence. The player lands here and is filmed from two metres up, so it goes down to the centimetre: concrete poured in
// slabs, grooved, cracked and patched; tar in the joints; rubber; paint worn to the stone; a tarred shoulder that crumbles into
// gravel and grass; and after rain a film of water with puddles in the hollows. Four photographs (art/, 1024 x 1024, seamless)
// carry the grain, one channel each (1.4 MB apiece on the graphics chip); until they have arrived, or if they never do, each is one grey dot and
// everything else still stands. On "Smoothest" they are not asked at all (uFine 0).
//
// base.js has the plan (FIELD), base-near.js what stands on it, base-lamps.js the lamps and the grass one can count.
import * as THREE from 'three';
import { FIELD, FIELD_GLSL } from './base.js';
import { YARD } from './base-near.js';
import { stance } from './takeoff.js';
import { GALE, WET } from './base-crew-mesh.js';

// the photographs: file, and the mean of its red channel, which is the grey dot that stands in for it
const PHOTOS = { uConcrete: ['runway', 0.668], uAsphalt: ['apron', 0.395], uTurf: ['grass', 0.510], uGravel: ['gravel', 0.505] };
const dot = m => { const t = new THREE.DataTexture(new Uint8Array([Math.round(m * 255)]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
export const GROUND = {
  ...Object.fromEntries(Object.entries(PHOTOS).map(([k, [, m]]) => [k, { value: dot(m) }])),
  uFine: { value: 1 },                                       // 1: the photographs and all that is fine; 0: "Smoothest"
  uWetGround: WET, uRainHere: { value: 0 },         // how wet the paving is, and whether drops are falling, 0 to 1
  uHot: { value: 0 },                                        // how much the air shimmers over the far end
  uSunHere: { value: new THREE.Vector3(1, 0, 0.1) },         // the way to the sun in the field's own directions, and the tangent of its height
  uJetAt: { value: new THREE.Vector4(0, 0, 0, 0) },          // the jet over the field: u, v, wheels over the ground, and 1 when it is near at all
  uJetWay: { value: new THREE.Vector4(1, 0, 8, 5.5) },       // which way its nose points (cos, sin), half its length, half its span
  uTouch: { value: new THREE.Vector4(0, 0, 1, 0) },          // where his main wheels last met the runway: u, v, which way he ran (1 or -1), half the way between them (0: nowhere yet)
  uJetLamp: { value: 0 },                                    // its landing light
};
let asked = false; const arrived = [];
export function loadGround() {                               // fetches the photographs, once, when somebody comes near (or on the title screen)
  if (asked || typeof Image === 'undefined') return; asked = true;
  for (const [k, [file]] of Object.entries(PHOTOS)) {
    const im = new Image(); im.src = new URL(`../art/${file}.webp`, import.meta.url).href;
    im.decode().then(() => arrived.push([k, im]), () => {}); // (unpacked aside, not in a frame; if one is not there, its grey dot stays)
  }
}

// Once a frame while somebody is near (scenery.js, seeField): the weather on the ground, the sun's direction, and where the jet is over it.
const wrap = d => d - 65536 * Math.round(d / 65536), ease = (a, b, k) => a + (b - a) * k;
let last = -1, sharp = 0;
// How many looks at a photograph a point may take where the ground is seen slantwise, by what the governor wants spared (governor.js). It is told to the
// graphics chip directly: three.js would only do so by handing it the whole photograph again.
const SHARP = [8, 5, 4, 2];
export function lookLess(renderer, t, spare) {
  const n = SHARP[spare] ?? 8; if (!t?.isTexture || t.anisotropy === n || !t.image?.width || t.image.width < 8) return;
  t.anisotropy = n; const on = renderer?.properties?.get?.(t)?.__webglTexture, ext = on && renderer.extensions.get('EXT_texture_filter_anisotropic'); if (!ext) return;
  const gl = renderer.getContext(); renderer.state.bindTexture(gl.TEXTURE_2D, on); gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(n, renderer.capabilities.getMaxAnisotropy()));
}
// One photograph a frame, once it has come (also behind the title, where the field is out of sight: scenery.js)
export function photoIn(renderer) {
  if (!arrived.length) return;
  const [k, im] = arrived.shift(), t = new THREE.Texture(im), old = GROUND[k].value;
  t.format = THREE.RedFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = SHARP[sharp]; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  renderer?.initTexture?.(t); GROUND[k].value = t; old.dispose();
}
export function stepGround({ time, sky, rain, field, sun, flight, smooth, renderer, size, gear, combat, flying, spare = 0 }) {
  const G = GROUND, dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last)), first = last < 0 || !flying; last = time;      // (behind the title nothing has to dry)
  photoIn(renderer);
  G.uFine.value = smooth ? 0 : 1;
  if (sharp !== spare && !smooth) { sharp = spare; for (const k in PHOTOS) lookLess(renderer, G[k].value, sharp); }
  // it gets wet in half a minute and dries in three; after rain (the sky with the bow) the puddles are still there
  const wet = sky === 'storm' || sky === 'front' ? 1 : sky === 'rainbow' ? 0.72 : 0;
  G.uWetGround.value = first ? wet : G.uWetGround.value + Math.max(-dt / 180, Math.min(dt / 30, wet - G.uWetGround.value));
  G.uRainHere.value = sky === 'storm' || sky === 'front' ? Math.max(0.35, Math.min(1, rain || 0)) : 0;
  GALE.value = ease(GALE.value, sky === 'storm' || sky === 'front' ? 1.3 : sky === 'rainbow' || sky === 'broken' ? 0.85 : sky === 'mist' || sky === 'dawn' ? 0.18 : 0.62, first ? 1 : Math.min(1, dt * 0.2));
  G.uHot.value = ease(G.uHot.value, sky === 'noon' ? 1 : 0, first ? 1 : Math.min(1, dt));
  const flat = Math.hypot(sun.x, sun.z) || 1;
  G.uSunHere.value.set((sun.x * field.ax + sun.z * field.az) / flat, (sun.z * field.ax - sun.x * field.az) / flat, Math.max(0.004, sun.y / flat));
  const J = G.uJetAt.value; J.w = 0; G.uJetLamp.value = 0;
  if (flight?.pos) {
    const x = wrap(flight.pos.x - field.x), z = wrap(flight.pos.z - field.z), u = x * field.ax + z * field.az, v = z * field.ax - x * field.az, legs = clearOf(gear, flight.pitch), up = flight.pos.y - field.height - legs;
    if (up < 160 && Math.abs(u) < 900 && Math.abs(v) < 300 && flight.quat) {
      NOSE.set(0, 0, -1).applyQuaternion(flight.quat); const l = Math.hypot(NOSE.x, NOSE.z) || 1;
      J.set(u, v, Math.max(0, up), 1); G.uJetWay.value.set((NOSE.x * field.ax + NOSE.z * field.az) / l, (NOSE.z * field.ax - NOSE.x * field.az) / l, (size?.length ?? 16) / 2, (size?.span ?? 11) / 2);
      // (the rubber he leaves where they touch: from having been clear of it to standing on it, and fast)
      if (up > 0.6) aloft = true; else if (up < 0.22 && aloft && gear?.length) { aloft = false; if (flight.speed > 25) { let half = 0; for (const w of gear) half = Math.max(half, Math.abs(w.x ?? w[0])); G.uTouch.value.set(u, v, Math.sign(G.uJetWay.value.x) || 1, half); } }
      // on a wet runway the wheels throw it up behind them
      spray += dt * 34;
      if (spray >= 1) { spray = 0; if (up < 0.35 && flight.speed > 22 && G.uWetGround.value > 0.3 && Math.abs(v) < 27 && gear) wetWheels(combat, flight, gear, Math.min(1, flight.speed / 75) * G.uWetGround.value); }
      if ((flight.gear ?? 0) > 0.5) G.uJetLamp.value = Math.min(1, (flight.gear - 0.5) * 3);
    }
  }
}
const NOSE = new THREE.Vector3(), AT = new THREE.Vector3(); let spray = 0, aloft = false, stood = null, stands = null;
function clearOf(gear, pitch) {                              // how high the jet's middle is over its wheels (takeoff.js)
  if (!gear?.length) return 2.1;
  if (gear !== stood) { stood = gear; try { stands = stance(gear); } catch (e) { stands = null; } }
  return stands?.clear(pitch ?? 0) ?? 2.1;
}
function wetWheels(combat, flight, gear, k) {
  let nose = Infinity; for (const w of gear) nose = Math.min(nose, w.z ?? w[2]);
  for (const w of gear) {
    if ((w.z ?? w[2]) < nose + 0.8) continue;                // (the main wheels: they stand in the most of it)
    AT.set(w.x ?? w[0], w.y ?? w[1], (w.z ?? w[2]) + 0.7).applyQuaternion(flight.quat).add(flight.pos);
    combat?._spawn?.('puff', AT, flight.path.x * flight.speed * 0.45 + (Math.random() - 0.5) * 5, 4 + 5 * k * Math.random(), flight.path.z * flight.speed * 0.45 + (Math.random() - 0.5) * 5, 0.55 + 0.5 * Math.random(), 0.35, 1.6 + 2.6 * k);
  }
}

export const GROUND_PARS = /* glsl */`
${FIELD_GLSL}
uniform sampler2D uConcrete, uAsphalt, uTurf, uGravel;
uniform float uFine, uWetGround, uRainHere, uHot, uJetLamp;
uniform vec3 uSunHere;
uniform vec4 uJetAt, uJetWay, uTouch;
// how much of a pixel w metres wide, centred on x, falls inside the stripe c - hw to c + hw
float band(float x, float c, float hw, float w) { float k = 1.0 / w; return clamp(min((hw - abs(x - c)) * k + 0.5, 2.0 * hw * k), 0.0, 1.0); }      // (asked two dozen times a point: the pixel's own width, its overlap and the stripe's width, the least of the three)
float bandK(float x, float c, float hw, float k) { return clamp(min((hw - abs(x - c)) * k + 0.5, 2.0 * hw * k), 0.0, 1.0); }      // (the same for who has one over the width already: inW)
float sqr1(float x) { return x * x; }      // (pow() of something under 0 is not a number on some phones)
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 gX = vec2(0.0), gY = vec2(0.0);      // how far the field's metres move from one pixel to the next
// a photograph of the ground, one tile to 1 / s metres, turned a quarter when q is 1; what it says is how much lighter or darker than its own mean
float photo(sampler2D t, vec2 b, float s, float mean) { float v = textureGrad(t, b * s, gX * s, gY * s).r / mean; return v * v; }
// rings that drops make in standing water: the slope of the surface, from two sets of cells that take turns
vec2 rings(vec2 b, float t) {
  vec2 sum = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 g = b * (k == 0 ? 3.1 : 4.3) + float(k) * 7.7, id = floor(g), f = fract(g) - 0.5;
    float n = dice(id), age = fract(t * 1.3 + n), turn = floor(t * 1.3 + n);
    vec2 d = f - (vec2(dice(id + turn), dice(id - turn + 3.3)) - 0.5) * 0.5; float l = length(d), r = age * 0.42;
    sum += d / max(l, 0.01) * sin((l - r) * 46.0) * exp(-abs(l - r) * 22.0) * (1.0 - age) * (1.0 - age);
  }
  return sum;
}
// how far a point is outside the outline of the jet's wings and tailplanes, seen from above (L, S: half its length, half its span)
float plate(vec2 p, float L, float S) {
  float y = abs(p.y);
  return min(max(max(p.x - 0.30 * L + 0.95 * y, -0.44 * L - 0.05 * y - p.x), y - S), max(max(p.x + 0.58 * L + 0.7 * y, -0.94 * L - 0.25 * y - p.x), y - 0.56 * S));
}
// how much of the sun is kept from the ground at p by a box of the jet's: its middle a metres along the jet, half sizes, from y0 to y1 above the wheels
float boxShade(vec2 p, vec2 s, float a, vec2 half2, float y0, float y1) {
  p.x -= a; vec2 inv = 1.0 / (abs(s) + 1e-3) * (step(0.0, s) * 2.0 - 1.0), n = -p * inv, k = abs(inv) * half2;
  float t0 = max(max(n.x - k.x, n.y - k.y), 0.0), t1 = min(n.x + k.x, n.y + k.y), soft = 0.05 + 0.02 * t0;
  float lo = t0 * uSunHere.z - uJetAt.z, hi = t1 * uSunHere.z - uJetAt.z;
  return smoothstep(-soft, soft, t1 - t0) * smoothstep(y0 - soft, y0 + soft, hi) * (1.0 - smoothstep(y1 - soft, y1 + soft, lo));
}
`;

// Between the land's colour and its light: `alb` painted over inside the fence, and what the light needs to know of it.
export const GROUND_MAIN = /* glsl */`
  // the airfield's paving, painted onto the levelled ground (base.js has the plan). Everything is worked out as
  // how much of the pixel it covers, so from miles off the paint fades into a paler runway instead of sparkling.
  vec2 baseW = max(fwidth(vBase), vec2(0.004)), yard = vec2(1.0);        // metres to a pixel (asked outside the if: some phones need that)
  gX = dFdx(vBase); gY = dFdy(vBase);
  float sheen = 0.0, pool = 0.0, water = 0.0, puddle = 0.0, unevenness = 0.0, blade = 0.0, polish = 0.0; vec2 ripple = vec2(0.0);
  if (abs(vBase.x) < 760.0 && abs(vBase.y + 50.0) < 260.0) {
    vec2 b = vBase, w = baseW, inW = 1.0 / w;
    float ax = abs(b.x), ay = abs(b.y), lod = 0.5 * log2(w.x * w.y), W = max(w.x, w.y), near = uFine * (1.0 - smoothstep(0.35, 1.6, min(w.x, w.y) * 3.0));
    float lodW = log2(W), lodG = mix(lod, lodW, 0.6), grain = textureLod(uNoise, b / 9.0, lodG + 4.8).g, patchy = textureLod(uNoise, b / 67.0 + 0.3, lod + 1.9).r;      // (lodG: between the pixel's middle size and its long side, so that nothing crawls at a low angle)
    float ragged = near > 0.001 ? near * (textureLod(uNoise, b / 2.7, lodW + 6.6).g - 0.5) : 0.0;      // (what makes an edge uneven is asked by the pixel's LONG side: by the short one a joint seen along its length turns into a saw)
    float even = smoothstep(0.55, 1.0, max(min(w.x, w.y), W / 8.0));      // (1: so far off that a photograph three metres wide is one even grey, so it is not asked: four looks less for most of the field)
    vec2 toSun2 = uSunHere.xy * max(0.012, min(W, 0.05));        // a step nearer the sun: what stands up there is lit, what lies behind it is not
    float run = bandK(b.x, 0.0, RUN.x, inW.x) * bandK(b.y, 0.0, RUN.y, inW.y);
    // (each strip is asked across the field first, and along it only where it lies: from the runway there is no taxiway to ask about. Round 29)
    float taxi = bandK(b.y, TAXI.x, TAXI.y, inW.y); if (taxi > 0.0) taxi *= bandK(b.x, 0.0, TAXI.z, inW.x);
    float link = bandK(b.y, 0.5 * (TAXI.x - RUN.y), 0.5 * (-RUN.y - TAXI.x) + 1.0, inW.y); if (link > 0.0) link *= min(bandK(b.x, LINKS.x, 8.0, inW.x) + bandK(b.x, LINKS.y, 8.0, inW.x) + bandK(b.x, LINKS.z, 8.0, inW.x), 1.0);
    float apron = bandK(b.y, APRON.y, APRON.w, inW.y); if (apron > 0.0) apron *= bandK(b.x, APRON.x, APRON.z, inW.x);
    // the way from the runway to each of the four shelters across it (base-near.js: u 86, 208, 330, 452; their mouths at v 84), poured in the same slabs
    float shelter = 100.0, fore = 0.0;
    if (b.y > 20.0 && b.y < 90.0 && b.x > 25.0 && b.x < 513.0) { shelter = mod(b.x - 25.0, 122.0) - 61.0; fore = bandK(shelter, 0.0, mix(8.0, 11.0, clamp((b.y - 74.0) / 10.0, 0.0, 1.0)), inW.x) * bandK(b.y, 53.2, 31.2, inW.y); apron = max(apron, fore); }
    // (the runway has a tarred shoulder outside its lamps. Its edge has crumbled, a hand's breadth here and a foot there)
    float eat = (0.9 * ragged + near * 1.1 * smoothstep(0.52, 0.70, grain) * (1.0 - smoothstep(0.15, 0.9, W))) * (0.15 + 1.5 * smoothstep(0.36, 0.66, patchy));      // (whole for a stretch, then eaten: the same bite over and over looked like lace)
    float hard = 1.0;
    if (run < 1.0) { hard = max(bandK(b.x, 0.0, RUN.x + 24.0 - eat, inW.x) * bandK(b.y, 0.0, RUN.y + 5.0 - eat, inW.y), link); if (taxi > 0.0) hard = max(hard, bandK(b.x, 0.0, TAXI.z, inW.x) * bandK(b.y, TAXI.x, TAXI.y - 0.5 * eat, inW.y)); }
    float run2 = max(hard, apron), slabs = max(run, apron * (1.0 - hard)); paved = max(paved, run2);
    float kept = 1.0; if (ax > 600.0 || abs(b.y + 45.0) > 140.0) kept = (1.0 - smoothstep(600.0, 740.0, ax)) * (1.0 - smoothstep(140.0, 215.0, abs(b.y + 45.0)));
    float blades = textureLod(uNoise, b / vec2(2.3, 1.7), lodG + 6.9).g;
    lift *= 1.0 - kept;
    if (run2 < 0.999) {
      // the grass: cut in strips along the runway, rough and dry beyond, thin and stony along the paving
      float wetHollow = 0.0, mown = (1.0 - smoothstep(560.0, 562.0 + w.x, ax)) * (1.0 - smoothstep(88.0, 88.8 + w.y, ay));
      float strip = mix(0.5, clamp((abs(mod(b.y, 22.0) - 11.0) - 5.5) / max(w.y, 0.5) + 0.5, 0.0, 1.0), 1.0 - smoothstep(6.0, 16.0, w.y));
      vec3 turf = mix(mix(vec3(0.150, 0.132, 0.066), vec3(0.082, 0.094, 0.042), clamp(patchy * 1.8 - 0.4 + 0.8 * (big - 0.5), 0.0, 1.0)), mix(vec3(0.072, 0.092, 0.035), vec3(0.098, 0.116, 0.046), strip), mown);
      float straw = smoothstep(0.42, 0.66, patchy + 0.6 * (mid - 0.5) + 0.25 * (grain - 0.5));                                      // (burnt dry in drifts)
      // (round 23: seen from the air or the tower a mown field is nearly one green, with the mower's swaths in it; its drifts are for whoever stands in them. At full strength they lay there as smeared yellow blots)
      float calm = mown * smoothstep(0.04, 0.22, W), drift8 = 1.0 - 0.68 * calm;
      turf = mix(turf, vec3(0.158, 0.128, 0.068), 0.60 * straw * drift8);
      // no field is one kind of grass: pale bents, dark clover where it is damp, sorrel gone red beyond the mower; and the way the grass cutter and the patrol always take
      float kin = textureLod(uNoise, b / 143.0 + 0.17, lod + 0.9).r, kin2 = textureLod(uNoise, b.yx / 41.0 + 0.5, lod + 2.7).g;
      turf *= mix(vec3(0.76, 0.90, 0.80), vec3(1.24, 1.10, 0.98), smoothstep(0.34, 0.66, 0.5 + (kin + 0.3 * (kin2 - 0.5) - 0.5) * drift8));
      turf = mix(turf, vec3(0.046, 0.070, 0.030), 0.62 * drift8 * smoothstep(0.55, 0.68, kin2 + 0.5 * (0.5 - kin) - 0.12 * straw));
      if (mown < 1.0) turf = mix(turf, vec3(0.142, 0.106, 0.060), 0.42 * (1.0 - mown) * smoothstep(0.52, 0.68, kin2 + 0.6 * (kin - 0.5)));
      { float way3 = ay - 33.4 - 1.1 * (patchy - 0.5), beat = max(bandK(abs(way3), 0.92, 0.17 + 0.2 * abs(ragged), inW.y), 0.5 * bandK(abs(ay - 71.0 + 1.8 * (patchy - 0.5)), 1.1, 0.22, inW.y)) * step(ax, 548.0) * smoothstep(0.30, 0.55, grain + 0.25 * (kin2 - 0.5));
        turf = mix(turf, vec3(0.128, 0.116, 0.066) * (0.6 + 0.5 * blades), 0.62 * beat); }
      // along the paving it is burnt by hot breath and thin on the rubble; and the mower goes to and fro in swaths a cab wide, that lie away from one and then toward
      float brink = max(0.0, min(min(max(ay - RUN.y - 5.0, ax - RUN.x - 24.0), max(abs(b.y - TAXI.x) - TAXI.y, ax - TAXI.z)), max(abs(b.y - APRON.y) - APRON.w, abs(b.x - APRON.x) - APRON.z)));
      turf = mix(turf, vec3(0.170, 0.146, 0.088), 0.60 * exp(-brink / 3.2) * (0.3 + 1.1 * smoothstep(0.35, 0.65, kin2 + 0.3 * (patchy - 0.5))));
      { float lay = (b.y + 0.8 * (patchy - 0.5)) / 3.7, lw = w.y / 3.7, side = clamp((abs(fract(lay * 0.5) - 0.5) - 0.25) / max(lw * 0.5, 0.03) + 0.5, 0.0, 1.0); turf *= 1.0 + mown * (1.0 - smoothstep(0.35, 0.9, lw)) * (0.27 + 0.07 * calm) * (side - 0.5) * (0.4 + 1.2 * kin2); }
      float tile = 2.0 * blades, tuft = mix(blades, 0.5, smoothstep(0.06, 0.4, W));      // (that noise is two metres wide: from further off it would show as a weave, and tuss below takes its place)
      if (uFine > 0.5) {
        // (two looks at the photograph, one turned and at another size, so that no clover leaf comes round again in step)
        float g = 1.0;
        if (even < 1.0) { float k = smoothstep(0.42, 0.58, grain), t0 = photo(uTurf, b, 0.333, 0.510), t1 = photo(uTurf, vec2(b.y, -b.x) + 0.7, 0.2217, 0.510); g = mix(t0, t1, k); unevenness = (g - mix(photo(uTurf, b + toSun2, 0.333, 0.510), t1, k)) * 0.8 * (1.0 - even); g = mix(g, 1.0, even); }
        turf *= mix(vec3(0.78, 1.10, 0.62), vec3(1.30, 1.04, 0.96), smoothstep(0.55, 1.7, g)) * (0.25 + 0.75 * g) * (0.62 + 0.76 * tuft) * (0.8 + 0.4 * mid);
        tile = min(g, 2.0); turf = mix(turf, vec3(0.135, 0.105, 0.070) * (0.45 + 0.6 * g), smoothstep(0.66, 0.74, grain + 0.28 * (patchy - 0.5)) * 0.8);          // bare earth
        float tuss = textureLod(uNoise, mat2(0.88, -0.47, 0.47, 0.88) * b / 21.0 + 0.6, lodG + 3.2).g; tuss = 0.5 + (tuss - 0.5) * (1.0 + 0.40 * clamp(lodG + 2.5, 0.0, 4.0)) * drift8;      // (from further off noise is an average of itself: it is given its strength back, or the field goes smooth) beyond the mower it stands in tussocks, with dark between them
        turf *= mix(mix(0.74, 1.14, smoothstep(0.30, 0.68, tuss + 0.7 * (grain - 0.5))), 0.66 + 0.68 * clamp(tuss, 0.0, 1.0), mown); if (mown < 1.0) turf = mix(turf, vec3(0.062, 0.066, 0.030) * (0.5 + g * 0.5), (1.0 - mown) * 0.6 * smoothstep(0.56, 0.68, patchy * 0.55 + tuss * 0.35 + grain * 0.12));
        turf *= 1.0 + (0.62 - 0.22 * calm) * clamp(lodG + 4.0, 0.0, 3.2) * (grain - 0.5) * (0.6 + 0.8 * kin2);      // (and the same for the tufts of a hand's breadth: from the tower it was a carpet)
      } else turf *= (0.55 + 0.9 * blades) * (0.75 + 0.5 * mid) * (0.8 + 0.4 * grain);
      // hollows where the damp stays: darker, longer, and after rain a skin of water between the stems. And small flowers in drifts, that the mower goes over
      { float bowl = kin2 > 0.60 || patchy > 0.75 ? smoothstep(0.60, 0.70, kin2 * 0.7 + patchy * 0.3 + 0.10 * (grain - 0.5)) : 0.0; if (bowl > 0.0) { turf *= mix(vec3(1.0), vec3(0.62, 0.78, 0.66), 0.75 * bowl * drift8); wetHollow = bowl * smoothstep(0.50, 0.62, grain) * uWetGround; } }
      turf = mix(turf, vec3(dot(turf, vec3(0.30, 0.60, 0.10))), 0.13 + 0.10 * calm) * 0.95;      // (grass is greyer than one remembers it)
      if (uFine > 0.5 && W < 0.06 && ax < 620.0) {
        vec2 fc = b / 0.21, fi = floor(fc); float fh = dice(fi), drift = smoothstep(0.50, 0.66, kin + 0.5 * (patchy - 0.5) + 0.25 * (grain - 0.5)); vec2 fo = fract(fc) - 0.5 - 0.55 * (vec2(fract(fh * 57.0), fract(fh * 91.0)) - 0.5); vec2 fw = w / 0.21; float gold = step(0.80, fract(fh * 23.0)), fr = mix(0.055, 0.085, gold);
        float bloom = clamp((fr - length(fo)) / max(0.7 * max(fw.x, fw.y), 0.02) + 0.5, 0.0, 1.0) * min(1.0, 2.6 * fr / max(fw.x, fw.y)) * step(1.0 - 0.30 * drift, fh) * (1.0 - smoothstep(0.02, 0.06, W));
        turf = mix(turf, gold > 0.5 ? vec3(0.42, 0.29, 0.015) : vec3(0.46, 0.46, 0.42), (0.16 + 0.69 * smoothstep(0.10, 0.45, uSunHere.z)) * bloom);      // (they shut when the sun is low: open, they were gold sparks all over a dark lawn)
      }
      // where the shelters' ways and the runway's links meet the shoulder drivers cut the corner: two ruts in a bend, pressed down to the earth; and where a vehicle stands on the grass, how it came
      float rut7 = 0.0;
      if (uFine > 0.5 && ax < 530.0 && W < 1.5) {
        vec2 q7 = b.y > 0.0 ? vec2(abs(shelter) - 8.0, b.y - RUN.y - 5.0) : vec2(min(min(abs(b.x - LINKS.x), abs(b.x - LINKS.y)), abs(b.x - LINKS.z)) - 8.0, min(-b.y - RUN.y - 5.0, b.y - TAXI.x - TAXI.y));
        float w7 = w.x + w.y;
        if (min(q7.x, q7.y) > 0.0 && max(q7.x, q7.y) < 13.0) { float r7 = 13.0 - length(q7 - 13.0); rut7 = (band(r7, -0.75 + 0.3 * ragged, 0.20 + 0.10 * grain, w7) + band(r7, -2.45 + 0.3 * ragged, 0.20 + 0.10 * grain, w7)) * smoothstep(0.30, 0.55, dice(floor(vec2(b.x / 61.0, b.y / 40.0))) * 0.6 + 0.6 * patchy); }
        if (b.y > 34.0 && b.y < 100.0 && b.x > 166.0 && b.x < 382.0) for (int i = 0; i < 3; i++) {      // (base-crew.js, STANDING: u, v and its turn)
          vec3 V = i == 0 ? vec3(312.0, 74.0, 2.3) : i == 1 ? vec3(356.0, 46.0, -1.9) : vec3(189.5, 76.0, 1.9); vec2 to7 = b - V.xy; if (dot(to7, to7) > 460.0) continue; float c7 = cos(V.z), s7 = sin(V.z), back7 = -dot(to7, vec2(c7, s7)), lat7 = dot(to7, vec2(-s7, c7)) + 0.0045 * back7 * back7 * (i == 1 ? -1.0 : 1.0);
          rut7 = max(rut7, band(abs(lat7), 0.82, 0.15 + 0.06 * grain, w7) * smoothstep(-2.6, -1.2, back7) * smoothstep(21.0, 12.0, back7) * 0.85);
        }
        if (rut7 > 0.0) { rut7 *= 0.45 + 0.75 * smoothstep(0.30, 0.55, blades); turf = mix(turf, vec3(0.118, 0.096, 0.066) * (0.45 + 0.4 * tile) * (1.0 - 0.35 * uWetGround), 0.85 * min(rut7, 1.0)); wetHollow = max(wetHollow, 0.8 * rut7 * uWetGround * smoothstep(0.45, 0.6, grain)); }
      }
      // a track round the field, two ruts with grass between; the coast road, that crosses before its sea end; and a ditch along the mown strip
      vec2 rd2 = abs(b + vec2(0.0, 58.5)) - vec2(555.0, 118.5); float way1 = length(max(rd2, 0.0)) + min(max(rd2.x, rd2.y), 0.0) - 45.0 + 0.35 * ragged, road = 0.0, dirt = 0.0, rut = 0.0, dip = b.y - 93.0 + 1.2 * (patchy - 0.5);
      if (abs(b.x + 630.0) < 6.0 + w.x) { road = bandK(b.x, -630.0, 3.1 + 0.5 * ragged, inW.x); dirt = bandK(b.x, -630.0, 4.3 + 1.2 * ragged, inW.x); }
      if (abs(way1) < 2.0 + w.x + w.y) rut = band(abs(way1), 0.85, 0.42 + 0.5 * ragged, w.x + w.y) + 0.45 * band(way1, 0.0, 1.9, w.x + w.y) * smoothstep(0.35, 0.6, grain);
      if (rut + dirt > 0.0) turf = mix(turf, vec3(0.165, 0.142, 0.108) * (0.35 + 0.35 * tile) * (0.7 + 0.6 * blades), clamp(max(rut, dirt), 0.0, 0.9));
      if (abs(dip) < 4.6 && ax < 575.0) { float ditch = exp(-dip * dip / 1.3); turf *= 1.0 - 0.62 * ditch * (1.0 - smoothstep(1.0, 6.0, W)); unevenness += 0.55 * near * ditch * sign(dip) * uSunHere.y; }
      if (road > 0.0) {
        float line = bandK(b.x, -630.0, 0.07, inW.x) * bandK(mod(b.y, 9.0), 4.5, 1.5, inW.y), stop = bandK(abs(b.y), 34.0, 0.25, inW.y) * step(0.0, (b.x + 630.0) * b.y);
        turf = mix(turf, mix(vec3(0.112, 0.109, 0.102) * (0.4 + 0.6 * mix(1.0, tile, 0.4)) * (0.8 + 0.4 * grain) * (0.76 + 0.48 * patchy), vec3(0.5, 0.5, 0.48), 0.8 * max(line, stop)), road);
      }
      float bareGround = clamp(max(max(max(rut, dirt), road), rut7), 0.0, 1.0);
      if (uSunDir.y < 0.24) { float low0 = 1.0 - smoothstep(0.03, 0.24, uSunDir.y); turf = mix(turf, vec3(dot(turf, vec3(0.30, 0.59, 0.11))) * vec3(1.04, 1.0, 0.84), 0.40 * low0) * (1.0 - 0.24 * low0); }      // (its green goes with the light, as the corn's does: at dusk it was a billiard table before a black hill)
      alb = mix(alb, turf, kept * (1.0 - rocky)); blade = (1.0 - bareGround) * kept * (1.0 - run2) * (0.4 + 0.6 * tile); water = puddle = 0.7 * wetHollow * kept * (1.0 - run2);
      // gravel along the shoulder, that thins out into the grass, stone by stone
      float off = max(ay - RUN.y - 5.0, ax - RUN.x - 24.0) + eat, verge = 1.0 - smoothstep(0.7, 3.6, off + 5.0 * (grain - 0.5) + 2.0 * ragged);
      verge = max(verge, 0.8 * (1.0 - smoothstep(0.2, 1.6, abs(b.y - TAXI.x) - TAXI.y + 3.0 * (grain - 0.5))) * step(ax, TAXI.z + 1.0));
      if (verge > 0.001) {
        float s = uFine > 0.5 ? photo(uGravel, b, 0.5, 0.505) : 0.6 + 0.8 * blades;
        unevenness = mix(unevenness, uFine > 0.5 ? 0.7 * (s - photo(uGravel, b + toSun2, 0.5, 0.505)) : 0.0, verge);
        alb = mix(alb, vec3(0.185, 0.170, 0.145) * (0.25 + 0.75 * min(s, 2.2)) * (0.8 + 0.4 * mid), smoothstep(0.25, 0.75, verge + 0.30 * near * clamp(s - 1.0, -1.0, 0.45)) * kept);
      }
    }
    if (run2 > 0.001) {
      // slabs of concrete, 7.5 m by 5.5, each poured on a day of its own; between the slabs a line of tar that has crept
      vec2 cell = vec2(7.5, 5.5), id = floor(b / cell), at = b - id * cell;
      float die = dice(id), day = dice(vec2(floor((id.x + floor(dice(vec2(id.y, 3.0)) * 6.0)) / 5.0), id.y + 40.0)), tone = mix(mix(day, die, 0.28), 0.5, smoothstep(3.0, 9.0, W)),      // (poured in lanes, five slabs or so a day: each its own colour looked like a chessboard)
        creep = 0.012 + near * (0.012 * smoothstep(0.40, 0.75, grain) + 0.014 * ragged);      // (a finger wide or two: at a hand and more it bulged like a snake through the low film)
      creep = max(creep, 0.006); float joint = max(bandK(min(at.x, cell.x - at.x), 0.0, creep, inW.x), bandK(min(at.y, cell.y - at.y), 0.0, creep, inW.y));
      vec3 pave = mix(vec3(0.098, 0.095, 0.089), mix(vec3(0.208, 0.200, 0.183), vec3(0.190, 0.185, 0.174), run), slabs);
      float stone = 1.0, bold = 1.0;
      if (uFine > 0.5) {
        // each slab its own piece of the photograph (its grooves run across the runway), so nothing ever comes round again; the tar shoulder two pieces, mixed
        if (even >= 1.0) stone = 1.0;
        else if (slabs > 0.5) {
          vec2 at2 = vec2(b.y, b.x * (die < 0.5 ? 1.0 : -1.0)) + vec2(dice(id + 5.1), dice(id + 9.7)) * 3.0; vec2 kX = gX, kY = gY; float flip = die < 0.5 ? 1.0 : -1.0;
          gX = vec2(kX.y, kX.x * flip); gY = vec2(kY.y, kY.x * flip);
          stone = photo(uConcrete, at2, 0.333, 0.668); unevenness = mix(0.42, 0.70, run) * (stone - photo(uConcrete, at2 + vec2(toSun2.y, toSun2.x * flip), 0.333, 0.668));
          gX = kX; gY = kY;
        } else {
          float k = smoothstep(0.40, 0.60, grain + 0.3 * ragged);
          stone = mix(photo(uAsphalt, b, 0.25, 0.395), photo(uAsphalt, vec2(-b.y, b.x) + 1.3, 0.186, 0.395), k); unevenness = 0.8 * (stone - mix(photo(uAsphalt, b + toSun2, 0.25, 0.395), stone, k));
        }
        stone = mix(stone, 1.0, even); bold = mix(1.0, stone, slabs > 0.5 ? mix(0.38, 0.52, run) : 0.82);      // (brushed concrete, trodden for years: as bold as the photograph it was scratched plaster, on the forecourts most of all)
        pave *= (1.0 + 0.30 * ragged) * bold * (0.80 + 0.36 * grain) * (0.72 + 0.50 * patchy) * mix(1.0, 0.72 + 0.50 * tone, slabs);
        // a slab in thirty broken out and laid again in tar or in new concrete; and rain has carried dirt along the joints
        float mend = step(0.965, dice(id + 31.0)) * slabs * step(0.35, at.x) * step(at.x, 7.1) * step(0.3, at.y) * step(at.y, 5.2) * (1.0 - smoothstep(1.0, 4.0, W));
        pave = mix(pave, (die < 0.6 ? vec3(0.12) : vec3(0.27, 0.262, 0.24)) * (0.55 + 0.45 * stone), 0.85 * mend);
        float hem = exp(-min(min(at.x, cell.x - at.x), min(at.y, cell.y - at.y)) / 0.28) * slabs * near;
        pave *= 1.0 - 0.30 * hem * (0.5 + grain);
        // a slab in four has cracked across, and the crack was run full of tar: a black line that wanders, wider where the brush stopped
        if (slabs > 0.5 && W < 0.7) {
          float h3 = dice(id + 17.0);
          if (h3 > 0.74) {
            vec2 c3 = fract(h3 * 97.0) < 0.6 ? at : at.yx * vec2(cell.x / cell.y, cell.y / cell.x); float s3 = h3 * 240.0, wob = (0.05 + 0.12 * fract(h3 * 131.0)) * sin(c3.y * (0.4 + 0.5 * fract(h3 * 29.0)) + s3) + 0.022 * sin(c3.y * 2.7 + s3 * 1.7) + 0.008 * sin(c3.y * 7.1 + s3 * 2.9) + 0.05 * (grain - 0.5);
            float d3 = abs(c3.x - cell.x * (0.22 + 0.56 * fract(h3 * 41.0)) - 3.4 * wob), wide3 = 0.020 + 0.026 * smoothstep(0.4, 0.7, blades);
            pave = mix(pave, vec3(0.040, 0.039, 0.038) * (0.7 + 0.6 * grain), 0.85 * clamp((wide3 + 0.5 * W - d3) / W, 0.0, 1.0) * min(1.0, 2.0 * wide3 / W) * step(c3.y, cell.y * (0.45 + fract(h3 * 53.0))));      // (half of them stop on the way)
          }
        }
        // where water stood last there is a pale rim, and inside it the dirt it brought
        { float bed = 0.62 * patchy + 0.38 * grain; pave *= 1.0 - 0.13 * smoothstep(0.560, 0.600, bed) + 0.13 * (1.0 - smoothstep(0.0, 0.009 + 0.006 * W, abs(bed - 0.572))) * (1.0 - smoothstep(0.3, 1.2, W)); }
        // chipped edges along the joints show their pale stones (within a hand of the joint: wider they were spilt paint)
        pave = mix(pave, vec3(0.27, 0.25, 0.22) * (0.4 + 0.6 * stone), near * slabs * smoothstep(0.62, 0.86, blades + 0.25 * hem) * smoothstep(0.62, 0.86, hem) * 0.45);
      } else pave *= (0.72 + 0.56 * grain) * (0.80 + 0.40 * blades) * (0.86 + 0.28 * patchy) * mix(1.0, 0.86 + 0.28 * tone, slabs);
      pave = mix(pave, vec3(0.046, 0.045, 0.043) * (0.6 + 0.8 * blades), (0.62 + 0.26 * grain) * joint * slabs);
      // moss and small weeds in the joints where nobody drives: along the edges, by the sheds, down the shelters' ways
      if (uFine > 0.5 && slabs > 0.5 && W < 0.25) {
        float idle = run > 0.5 ? smoothstep(RUN.y - 3.5, RUN.y - 0.5, ay) : fore > 0.5 ? smoothstep(4.0, 7.0, abs(shelter)) : max(smoothstep(-139.0, -146.0, b.y), smoothstep(APRON.z - 14.0, APRON.z - 3.0, abs(b.x - APRON.x)));
        float weed7 = idle * smoothstep(0.50, 0.66, blades * 0.55 + patchy * 0.45) * smoothstep(0.16, 0.02, min(min(at.x, cell.x - at.x), min(at.y, cell.y - at.y)) - 0.10 * (blades - 0.5)); pave = mix(pave, vec3(0.058, 0.072, 0.026) * (0.5 + 1.0 * blades), 0.85 * weed7 * (1.0 - smoothstep(0.12, 0.25, W)));
      }
      // rubber where wheels come down, in streaks along the way they run, thickest on the way of the main wheels; oil under the parked aircraft and along the taxiway's line
      float smear = 0.0, rub = 0.0, oil = 0.0, thin = 0.0;
      if (run > 0.0) {
        float rl = max(lod, log2(w.y));
        rub = smoothstep(235.0, 330.0, ax) * (1.0 - smoothstep(395.0, 455.0, ax)) * (exp(-(ay - 2.6) * (ay - 2.6) / 5.8) + 0.45 * exp(-ay * ay / 60.0)) + 0.30 * exp(-(ay - 2.6) * (ay - 2.6) / 3.2);
        // where jets stand and run up before they go: scorched, in fans that open toward the end
        float back = ax - 446.0;
        if (rub > 0.004 || back > 0.0) { smear = textureLod(uNoise, vec2(b.x / 260.0, b.y / 5.5), rl + 5.5).r; thin = textureLod(uNoise, vec2(b.x / 170.0 + 0.4, b.y / 1.25), rl + 7.6).g; }
        oil = 0.75 * smoothstep(0.0, 14.0, back) * (1.0 - smoothstep(30.0, 52.0, back)) * exp(-pow(ay / (3.0 + 0.10 * max(back, 0.0)), 2.0)) * (0.5 + smear);
      } else oil = apron * smoothstep(0.60, 0.72, textureLod(uNoise, b / 23.0, lod + 3.5).r) * smoothstep(0.45, 0.6, patchy) + taxi * 0.4 * exp(-(b.y - TAXI.x) * (b.y - TAXI.x) / 2.6);
      pave *= 1.0 - 0.55 * min(oil, 1.0);
      pave *= 1.0 - run * exp(-ay * ay / 64.0) * (0.17 + 0.26 * patchy);      // (years of rubber dust and breath: the middle third of any runway is darker than its edges)
      // (round 22) where everybody comes out of the end link and swings round into line, tyres scrub: pairs of dark bends that cross, no two alike; and what drips from engines that wait there
      if (uFine > 0.5 && ax > 370.0 && ax < 490.0 && b.y > -36.0 && b.y < 15.0 && W < 1.6) {
        float bend = 0.0, ww = w.x + w.y;
        for (int i = 0; i < 4; i++) {
          float k9 = float(i), R9 = 13.0 + 5.2 * k9, lk = LINKS.z + 1.5 - 1.9 * k9 + (b.x < 0.0 ? 1.3 : 0.0), off9 = 0.55 * sin(k9 * 2.4 + 0.6); vec2 q9 = vec2(ax - lk + R9, b.y + R9 - off9);
          float d9 = q9.x > 0.0 && q9.y > 0.0 ? length(q9) - R9 : q9.x <= 0.0 ? q9.y - R9 : q9.x - R9, tread = 0.16 + 0.07 * grain, went = q9.x > 0.0 ? 1.0 : exp(q9.x / (14.0 + 9.0 * fract(k9 * 0.37)));
          bend += went * (0.80 - 0.13 * k9) * (band(abs(d9), 1.95, tread, ww) * (0.35 + 0.65 * smoothstep(0.34, 0.60, blades * 0.5 + patchy * 0.5)) + 0.55 * band(d9, 0.0, 0.8 * tread, ww));
        }
        // and who comes back along the runway itself goes round in a loop at its end
        for (int i = 0; i < 2; i++) { float k9 = float(i), R9 = 9.2 - 2.1 * k9; vec2 q9 = vec2(ax - 441.0 - 9.0 * k9, b.y + 0.8 - 1.7 * k9); float d9 = (q9.x > 0.0 ? length(q9) : abs(q9.y) + 0.4 * sin(q9.x * 0.11)) - R9;
          bend += (0.85 - 0.25 * k9) * (q9.x > 0.0 ? 1.0 : q9.y < 0.0 ? exp(q9.x / 38.0) : exp(q9.x / 9.0)) * band(abs(d9), 1.95, 0.15 + 0.07 * grain, ww) * (0.40 + 0.60 * smoothstep(0.36, 0.58, blades * 0.4 + patchy * 0.6)); }
        pave *= 1.0 - 0.58 * min(bend, 1.1) * (0.45 + 0.6 * grain + 0.4 * smoothstep(0.3, 0.7, patchy));
      }
      if (uFine > 0.5 && W < 0.5) {      // (drops and small spills, thickest along the middle and where they wait; never strewn evenly, or the apron has the measles)
        vec2 dc = b / 0.9, di = floor(dc); float dh = dice(di + 3.7), line9 = apron > 0.5 ? exp(-sqr1(b.y + 88.0) / 5.0) : 0.0, along9 = max(max(run * exp(-b.y * b.y / 9.0) * (0.22 + 0.36 * smoothstep(380.0, 430.0, ax)), taxi * exp(-sqr1(b.y - TAXI.x) / 3.0)), (1.0 - fore) * apron * (0.34 * line9 + 0.10 * smoothstep(0.50, 0.66, patchy)));
        if (dh > 1.0 - 0.30 * along9) { float d8 = fract(dh * 53.0), dr = 0.05 + 0.17 * d8 * d8; vec2 dp = (fract(dc) - 0.5 - 0.6 * (vec2(fract(dh * 77.0), fract(dh * 131.0)) - 0.5)) * vec2(1.0, 0.65 + 0.9 * fract(dh * 19.0)); float dl = length(dp) + 0.22 * (blades - 0.5) + 0.10 * (grain - 0.5); pave *= 1.0 - (0.20 + 0.36 * fract(dh * 37.0)) * (1.0 - smoothstep(0.35 * dr, 1.25 * dr + W, dl)) * min(1.0, 3.0 * dr / W); }
        // (and the way everybody takes along the apron: two tracks and a darker lane between them)
        if (line9 > 0.01) { float t9 = abs(b.y + 88.0 + 0.5 * (patchy - 0.5)); pave *= 1.0 - (1.0 - fore) * (0.15 * line9 + 0.30 * bandK(abs(t9 - 1.95), 0.0, 0.17, inW.y) * smoothstep(0.32, 0.58, blades * 0.45 + patchy * 0.55)); }
      }
      // (paint goes first where the stone stands proud, and along every crack)
      float worn = 0.93 * (0.50 + 0.50 * smoothstep(0.30, 0.52, grain)); if (uFine > 0.5) worn = 0.95 * mix(1.0, smoothstep(0.42, 0.80, stone + 1.1 * (grain - 0.44) + 0.7 * ragged), 0.35 + 0.65 * near) * (0.78 + 0.22 * smoothstep(0.3, 0.5, grain));
      if (run > 0.0) { float lanes7 = run * (0.40 * exp(-(ay - 2.6) * (ay - 2.6) / 1.4) + 0.34 * exp(-ay * ay / 0.10)); worn *= 1.0 - lanes7 * (0.5 + 0.7 * grain); }
      worn *= 0.80 + 0.20 * smoothstep(0.35, 0.62, patchy);      // (thinnest where the wheels go, and in fields)
      vec3 white = vec3(0.475, 0.470, 0.440) * (uFine > 0.5 ? 0.55 + 0.45 * min(stone, 1.3) : 1.0) * (0.56 + 0.50 * patchy + 0.36 * grain);      // (road paint a few summers old: clean and even it was cut paper)
      if (run > 0.0) {
        // white paint, worn where wheels cross it: edge lines, a dashed centre line, the bars across each end, the aiming blocks, the runway's number
        // (its edge was never sharp: brushed along a string over grooves, and it chalks)
        vec2 b0 = b; b += ragged * vec2(0.10, 0.07); ay = abs(b.y);
        float edge = bandK(ay, RUN.y - 2.6, 0.45, inW.y) * bandK(b.x, 0.0, RUN.x - 4.0, inW.x);
        float dash = mix(bandK(mod(b.x, 50.0), 25.0, 15.0, inW.x), 0.6, smoothstep(12.0, 25.0, w.x));
        float centre = bandK(b.y, 0.0, 0.45, inW.y) * dash * bandK(b.x, 0.0, RUN.x - 84.0, inW.x);
        float keys = 0.0, aim = 0.0;
        if (ax > RUN.x - 262.0 - w.x) {      // (both only toward the ends)
        keys = mix(bandK(mod(b.y, 4.4), 2.2, 1.1, inW.y), 0.5, smoothstep(1.1, 2.2, w.y)) * bandK(ax, RUN.x - 30.0, 16.0, inW.x) * bandK(b.y, 0.0, RUN.y - 4.4, inW.y);
        aim = bandK(ax, RUN.x - 170.0, 22.0, inW.x) * bandK(ay, 8.0, 3.2, inW.y) + (bandK(ax, RUN.x - 100.0, 11.0, inW.x) + bandK(ax, RUN.x - 250.0, 11.0, inW.x)) * (bandK(ay, 7.0, 0.9, inW.y) + bandK(ay, 10.0, 0.9, inW.y));
        }
        // (last time's line shows beside this one, and chalk has washed off both)
        float old = 0.30 * band(ay, RUN.y - 2.36, 0.40, w.y + 0.12) * near;
        // (what is painted takes the ground's own stains, tar and tyre marks through it; it has gone in fields as broad as a hand or a man, and been dragged thin along the runway. All one white with a wavy edge it was cut paper, round 27)
        float mark = run * min(max(max(max(edge, old), centre), max(keys, aim)) + runwayName(b, w), 1.0);
        if (mark > 0.01) {
          float scour = textureLod(uNoise, b / 1.3 + 0.37, lodG + 7.7).r, drag = textureLod(uNoise, vec2(b.x / 13.0, b.y / 0.70), lodG + 8.6).g, under = dot(pave, vec3(0.30, 0.55, 0.15));
          float gone = smoothstep(0.485, 0.60, 0.42 * scour + 0.34 * drag + 0.24 * patchy + 0.22 * (grain - 0.45) + 0.05 * min(ragged, 0.0));
          pave = mix(pave, white * mix(1.0, clamp(under / 0.215, 0.35, 1.12), 0.62) * (0.84 + 0.30 * drag) * (1.0 - 0.10 * gone), worn * mark * (1.0 - 0.50 * gone));
        }
        b = b0; ay = abs(b.y);
        // (the rubber lies over the paint, and paint still shows through it)
        float black = clamp(rub * (0.10 + 0.80 * smoothstep(0.32, 0.70, smear) + 0.72 * smoothstep(0.42, 0.64, thin)) * (0.75 + 0.5 * grain), 0.0, 0.84);      // (streaks on streaks, never one black band)
        pave = mix(pave, vec3(0.024, 0.024, 0.026) * (0.7 + 0.3 * stone), run * black); polish = run * black;      // (and rubber takes a shine)
        if (uTouch.w > 0.0 && W < 0.8) {                     // the two black marks that he has just made himself
          float on6 = (b.x - uTouch.x) * uTouch.z, scuff = smoothstep(-0.3, 0.7, on6) * exp(-max(on6, 0.0) / 15.0) * bandK(abs(abs(b.y - uTouch.y) - uTouch.w), 0.0, 0.14, inW.y); pave = mix(pave, vec3(0.018), run * scuff * (0.62 + 0.30 * smoothstep(0.35, 0.6, blades)));
        }
      }
      if (run < 1.0 && ax > RUN.x && ay < RUN.y) {
        // before the runway begins, on the tar: yellow arrows that say this is not to be landed on, half gone
        float arrow = mix(band(mod(ax - RUN.x + 0.9 * ay, 15.0), 7.5, 0.45, w.x + 0.9 * w.y), 0.06, smoothstep(4.0, 9.0, w.x)) * bandK(ax, RUN.x + 12.5, 10.5, inW.x) * bandK(ay, 0.0, RUN.y - 1.5, inW.y);
        pave = mix(pave, vec3(0.42, 0.29, 0.045), 0.62 * worn * arrow * (1.0 - run));
      }
      if (run < 1.0) {
        // yellow paint: the taxiway's line and its edges, the lines that lead to each place on the apron, the red line nobody taxies past
        vec2 b7 = b; b += ragged * vec2(0.07, 0.07);
        float yellow = 0.0, linked = link * (1.0 - run);
        if (taxi > 0.0) yellow = taxi * (bandK(b.y, TAXI.x, 0.15, inW.y) + bandK(abs(b.y - TAXI.x), TAXI.y - 1.0, 0.12, inW.y));
        if (linked > 0.0) { yellow += linked * (bandK(b.x, LINKS.x, 0.15, inW.x) + bandK(b.x, LINKS.y, 0.15, inW.x) + bandK(b.x, LINKS.z, 0.15, inW.x));
        // (and before the runway, across each link, the four lines where one waits to be let on: two whole, two broken)
        yellow += linked * (bandK(abs(b.y + 33.2), 0.45, 0.15, inW.y) + bandK(abs(b.y + 31.4), 0.45, 0.15, inW.y) * mix(bandK(mod(b.x, 1.8), 0.9, 0.45, inW.x), 0.5, smoothstep(0.5, 1.2, w.x))); }
        if (apron > 0.0) yellow += apron * (bandK(b.y, -88.0, 0.15, inW.y) + bandK(mod(b.x, 26.0), 13.0, 0.15, inW.x) * bandK(b.y, -104.0, 16.0, inW.y) * step(13.0, b.x) * step(b.x, 143.0) + bandK(mod(b.x + 160.0, 80.0), 40.0, 0.15, inW.x) * bandK(b.y, -120.0, 32.0, inW.y) * step(b.x, 0.0));
        if (fore > 0.0) yellow += fore * bandK(shelter, 0.0, 0.12, inW.x) * step(25.0, b.y);
        b = b7;
        float thin7 = yellow <= 0.0 && apron <= 0.0 ? 0.0 : worn * (0.50 + 0.50 * smoothstep(0.36, 0.58, blades * 0.55 + patchy * 0.45)) * (1.0 - 0.55 * smoothstep(0.62, 0.72, grain));      // (yellow and red are painted once in ten years)
        if (uFine > 0.5 && apron > 0.5 && b.x > 14.0 && b.x < 144.0 && b.y > -118.0 && b.y < -86.0) {
          // the way each one rolls out of its stand and turns down the line: dark where tyres scrub round
          vec2 q3 = vec2(mod(b.x, 26.0), b.y + 102.0); float way4 = q3.y < 0.0 ? min(q3.x, 26.0 - q3.x) : min(abs(length(vec2(min(q3.x - 12.0, 0.0), q3.y)) - 12.0), q3.y < 1.0 ? 26.0 - q3.x : 99.0);
          float drawn = 0.8 * band(way4, 1.95, 0.17, w.x + 0.5 * w.y) + 0.6 * band(way4, 0.0, 0.20, w.x + 0.5 * w.y);
          pave *= 1.0 - 0.42 * drawn * smoothstep(0.34, 0.62, blades * 0.4 + patchy * 0.6) * (q3.y < 0.0 ? 0.45 : 1.0);
        }
        if (yellow > 0.0) pave = mix(pave, vec3(0.50, 0.33, 0.028), 0.88 * thin7 * min(yellow, 1.0));
        if (apron > 0.0) pave = mix(pave, vec3(0.215, 0.022, 0.017) * (0.55 + 0.45 * min(stone, 1.3)), 0.92 * thin7 * apron * bandK(b.y + 0.12 * ragged, -141.0, 0.17, inW.y) * step(b.x, 150.0));
      }
      if (uFine > 0.5 && W < 0.45 && apron > 0.5 && b.x > 0.0 && b.x < 156.0 && abs(b.y + 97.0) < 1.6) {
        // the number of each stand, yellow on a black plate, to be read by who turns in from the taxiway
        vec2 q = vec2(mod(b.x, 26.0) - 15.4, -97.0 - b.y); int m = int[7](0, 6, 91, 79, 102, 109, 125)[int(b.x / 26.0) + 1];
        float plate = bandK(q.x, 0.0, 1.0, inW.x) * bandK(q.y, 0.0, 1.35, inW.y), up3 = bandK(q.x, 0.45, 0.13, inW.x), dn = bandK(q.x, -0.45, 0.13, inW.x), hi = bandK(q.y, 0.45, 0.5, inW.y), lo2 = bandK(q.y, -0.45, 0.5, inW.y), flat3 = bandK(q.x, 0.0, 0.55, inW.x), dig = 0.0;
        if ((m & 1) != 0) dig += flat3 * bandK(q.y, 0.9, 0.13, inW.y); if ((m & 2) != 0) dig += up3 * hi; if ((m & 4) != 0) dig += up3 * lo2; if ((m & 8) != 0) dig += flat3 * bandK(q.y, -0.9, 0.13, inW.y);
        if ((m & 16) != 0) dig += dn * lo2; if ((m & 32) != 0) dig += dn * hi; if ((m & 64) != 0) dig += flat3 * bandK(q.y, 0.0, 0.13, inW.y);
        pave = mix(pave, mix(vec3(0.035), vec3(0.50, 0.33, 0.028), min(dig, 1.0)) * (0.55 + 0.45 * stone), 0.9 * worn * plate);
      }
      if (uFine > 0.5 && W < 0.30 && apron > 0.5 && b.y < -108.0 && b.x > -210.0) {
        // cables from the carts that give power to the aircraft they feed, and a hose left lying, as nobody has pulled them straight (paint: as shapes they were dashes from the tower)
        const vec4 LINE[4] = vec4[4](vec4(70.0, -113.6, 56.0, -113.2), vec4(-204.6, -129.4, -198.5, -121.5), vec4(128.0, -122.0, 122.5, -114.0), vec4(101.0, -138.5, 90.0, -126.0)); const vec4 BOW = vec4(1.6, -1.3, 1.1, 2.4); float cord = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 on5 = LINE[i].zw - LINE[i].xy, to5 = b - LINE[i].xy; float l5 = length(on5); on5 /= l5; float t5 = dot(to5, on5) / l5; if (t5 < 0.0 || t5 > 1.0) continue;
          float sag = sin(t5 * 3.1416), d5 = abs(dot(to5, vec2(-on5.y, on5.x)) - BOW[i] * sag - 0.24 * sin(t5 * 19.0 + LINE[i].x) * sag); cord = max(cord, clamp((0.032 + 0.5 * W - d5) / W, 0.0, 1.0) * min(1.0, 0.064 / W));
        }
        pave = mix(pave, vec3(0.022, 0.022, 0.024), 0.92 * cord);
      }
      if (uFine > 0.5 && W < 0.45) {
        // iron let into it: a slotted drain along the shoulder, gratings end to end; round covers down the taxiway's side, square ones where aircraft are fuelled
        float gully = 0.0, slots = 0.0, iron = 0.0, gap = 0.0, far = 1.0 - smoothstep(0.12, 0.45, W); bool drain = abs(ay - RUN.y - 3.6) < 0.7;      // (its collar is the widest of it)
        if (drain) { gully = far * bandK(ay, RUN.y + 3.6, 0.16, inW.y) * bandK(b.x, 0.0, RUN.x, inW.x); slots = mix(bandK(mod(b.x, 0.12), 0.06, 0.022, inW.x), 0.37, smoothstep(0.04, 0.10, w.x)) * bandK(ay, RUN.y + 3.6, 0.11, inW.y); }
        if (taxi + apron > 0.0) {
          vec2 lid = vec2(mod(b.x + 37.0, 75.0) - 37.5, b.y - TAXI.x - 5.2), pit = abs(vec2(mod(b.x, 26.0) - 7.0, b.y + 113.0)); float round2 = length(lid), sq = max(pit.x, pit.y);
          if (min(round2, sq) < 1.0) { float stand7 = apron * step(0.0, b.x) * step(b.x, 150.0); iron = far * (taxi * (1.0 - smoothstep(0.36 - W, 0.36 + W, round2)) + stand7 * (1.0 - smoothstep(0.45 - W, 0.45 + W, sq))); gap = far * (taxi * band(round2, 0.38, 0.022, W) + stand7 * band(sq, 0.47, 0.022, W)); }
        }
        if (gully + iron + gap > 0.0) {
          float stud = 0.75 + 0.5 * step(0.5, fract((b.x + b.y) * 9.0)) * (1.0 - smoothstep(0.02, 0.05, W));
          pave = mix(pave, vec3(0.115, 0.098, 0.082) * stud * (0.6 + 0.8 * grain), min(iron + gully, 1.0) * 0.9); pave *= 1.0 - 0.88 * min(gap + slots * gully, 1.0);
        }
        // round each a collar of newer concrete; and hay from the last cutting blown over the tar
        if (drain) pave = mix(pave, vec3(0.150, 0.143, 0.128) * (0.25 + 0.75 * stone) * (0.6 + 0.8 * grain), 0.55 * far * bandK(ay + 0.12 * ragged, RUN.y + 3.6, 0.30, inW.y) * (1.0 - gully) * bandK(b.x, 0.0, RUN.x, inW.x));
        if (ay > RUN.y + 1.0) {
        float blown = smoothstep(0.56, 0.74, blades + 0.45 * (patchy - 0.5) + 0.30 * (grain - 0.5)) * smoothstep(RUN.y + 1.0, RUN.y + 5.5, ay) * near * (1.0 - 0.85 * link);
        pave = mix(pave, mix(vec3(0.19, 0.165, 0.075), vec3(0.105, 0.115, 0.045), step(0.5, grain)), 0.45 * blown * (1.0 - apron) * (1.0 - taxi) * (1.0 - smoothstep(0.05, 0.4, W)));
        }
      }
      // weeds in the joints of the shoulder and in cracks where nobody rolls
      if (grain > 0.62) pave = mix(pave, vec3(0.060, 0.078, 0.026), 0.7 * near * smoothstep(0.62, 0.72, grain) * max(joint * slabs * smoothstep(12.0, 21.0, ay), (1.0 - slabs) * smoothstep(0.55, 0.30, stone) * 0.8));
      alb = mix(alb, pave, run2);
      // even on a dry day somebody has washed something down: before the fire station, before shed 2, by the lorry that fuels
      float wetG = uWetGround;
      if (uFine > 0.5 && apron > 0.5 && b.y < -104.0) {
        vec2 p1 = (b - vec2(97.0, -140.0)) / vec2(9.0, 4.5), p2 = (b - vec2(-121.0, -141.5)) / vec2(12.0, 4.0), p3 = (b - vec2(-186.0, -120.5)) / vec2(6.0, 3.5), p4 = (b - vec2(43.0, -124.0)) / vec2(5.0, 3.0);
        float wash = max(max(exp(-dot(p1, p1)), exp(-dot(p2, p2))), max(exp(-dot(p3, p3)), exp(-dot(p4, p4))));
        wetG = max(wetG, 0.74 * smoothstep(0.26, 0.92, wash + 0.6 * (patchy - 0.5) + 0.26 * (grain - 0.5) + 0.12 * (blades - 0.5)));      // (it dries from its edge inwards, in blotches: cut out sharp it was a shadow of nothing)
      }
      if (wetG > 0.003) {
        // water: a film over everything, standing in the hollows, along the joints and in the wheels' ways
        float low = 0.62 * patchy + 0.38 * grain + 0.05 * (1.0 - smoothstep(0.0, 0.9, abs(ay - 2.7))) * run + 0.05 * joint - 0.03 * (stone - 1.0) * near;
        puddle = smoothstep(0.0, 0.035 + 0.02 * W, low - mix(0.60, 0.512, wetG)) * run2 * step(0.01, wetG); water = run2 * max(puddle, smoothstep(0.15, 0.75, wetG + 0.6 * (grain - 0.5)));
        // wheels have pressed it aside: two ways down the runway and the taxiway, thinner water in them and a lip along each
        float lane = run > 0.0 ? ay - 2.7 : abs(b.y - TAXI.x) - 2.3, press = (run + taxi) * uFine * exp(-sqr1(lane + 0.5 * (patchy - 0.5)) / 0.045) * (0.45 + 0.55 * smoothstep(0.35, 0.6, grain));
        water *= 1.0 - 0.42 * min(press, 1.0); puddle *= 1.0 - 0.55 * min(press, 1.0);
        alb *= mix(1.0, 0.50, water);
        if (uRainHere > 0.01 && W < 0.12) ripple = rings(b, uTime) * uRainHere * puddle * (1.0 - smoothstep(0.03, 0.12, W));
        unevenness *= 1.0 - puddle;
      }
    }
    if (uWetGround > 0.0) alb *= 1.0 - 0.28 * uWetGround * kept * (1.0 - run2);
    // what stands here keeps the sun and some of the sky off the ground round it
    vec2 y = (b - vec2(${YARD.u.toFixed(1)}, ${YARD.v.toFixed(1)})) / vec2(${(2 * YARD.hu).toFixed(1)}, ${(2 * YARD.hv).toFixed(1)}) + 0.5;
    if (y.x > 0.0 && y.x < 1.0 && y.y > 0.0 && y.y < 1.0) yard = textureLod(uYard, y, 0.0).rg;
    // and so does the jet as it comes down: a soft dark patch that closes on it, and the shadow the sun throws, which meets the wheels as they touch
    if (uJetAt.w > 0.0) {
      vec2 d = b - uJetAt.xy, j = vec2(dot(d, uJetWay.xy), dot(d, vec2(-uJetWay.y, uJetWay.x))); float hi = max(uJetAt.z, 0.0), L = uJetWay.z, S = uJetWay.w;
      if (dot(d, d) < 90000.0) {
        float body = length(vec2(max(abs(j.x) - L * 0.72, 0.0), max(abs(j.y) - 0.7, 0.0))), wing = max(plate(j, L, S), 0.0);
        float soft = 0.5 + 0.7 * hi; yard.y *= 1.0 - 0.80 * exp(-min(body, wing) / soft) / (1.0 + 0.16 * hi * hi);
        vec2 s = vec2(dot(uSunHere.xy, uJetWay.xy), dot(uSunHere.xy, vec2(-uJetWay.y, uJetWay.x)));
        // (wings and tail are flat, so their shadow is their own outline carried along the light; body and fin have height)
        float t = (hi + 1.75) / uSunHere.z, blur = 0.05 + 0.006 * t;
        float dark = max(1.0 - smoothstep(-blur, blur, plate(j + s * t, L, S)), max(boxShade(j, s, 0.0, vec2(L * 0.90, 0.75), 1.1, 2.6), boxShade(j, s, -0.72 * L, vec2(0.12 * L, 0.10), 2.2, 4.4)));
        yard.x *= 1.0 - dark * (1.0 - smoothstep(60.0, 160.0, hi));
        if (water > 0.0 && hi < 0.3) {                       // the tracks it draws through the wet, that close again behind it
          float own = 0.85 * band(abs(j.y), 1.55, 0.17, W) * step(j.x, -1.0) * exp(j.x / 55.0) * (0.7 + 0.6 * grain); own = min(own, 1.0);
          alb *= 1.0 + 0.7 * own * water; water *= 1.0 - own; puddle *= 1.0 - own;
        }
        pool += uJetLamp * 2.2 * exp(-sqr1((j.x - 38.0 - 5.0 * hi) / (26.0 + 2.0 * hi)) - sqr1(j.y / (3.0 + 0.16 * max(j.x, 0.0)))) * step(0.0, j.x) / (1.0 + 0.05 * hi);
      }
    }
    // seen along its surface all paving shines a little: the bright sky low down in it
    sheen = mix(0.13 * blades + 0.03, 0.30 * (0.6 + 0.5 * grain) * clamp(1.0 + 1.6 * unevenness, 0.4, 1.8) * (1.0 + 0.9 * polish), run2) * kept * yard.y;
    if (uLamps > 0.05) {
      // and the lamps light the ground they stand on: along the runway, under the masts of the apron, before the sheds
      vec2 e = vec2(mod(b.x + 25.0, 50.0) - 25.0, ay - RUN.y - 2.0), m = vec2(mod(b.x + 40.0, 80.0) - 40.0, b.y + 141.0), d = vec2(mod(b.x + 80.0, 80.0) - 40.0, b.y + 146.0);
      pool += (0.34 * exp(-dot(e, e) / 14.0) + 1.1 * exp(-dot(e, e) / 0.9)) * clamp(1.0 + 1.3 * unevenness, 0.3, 1.9) * step(ax, RUN.x + 10.0) + step(abs(b.x + 40.0), 240.0) * mix(0.3, 1.0, yard.y) * 1.35 / pow(1.0 + dot(m, m) / 290.0, 1.6) + step(abs(b.x + 120.0), 120.0) * 0.6 * exp(-d.x * d.x / 420.0 - abs(d.y) / 14.0) + 0.30 * exp(-dot(b - vec2(52.0, -160.0), b - vec2(52.0, -160.0)) / 500.0);
      if (b.y > 58.0 && b.y < 116.0 && b.x > 25.0 && b.x < 513.0) {      // and by each shelter the one on its post
        float n6 = (b.x - 25.0) / 122.0; vec2 o6 = vec2(fract(n6) * 122.0 - 61.0 - (mod(floor(n6), 2.0) < 0.5 ? 14.2 : -14.2), b.y - 82.4); pool += 0.75 * exp(-dot(o6, o6) / 60.0);
      }
    }
    unevenness = clamp(unevenness, -0.8, 1.0);
  }
  // (round 22) under the lamps that lead in: a strip that is mown, a way beside them for who looks after the lamps, a slab under each bar with trodden earth round it, and a drain that crosses
  if (vBase.x < -522.0 && vBase.x > -960.0 && abs(vBase.y) < 64.0) {
    vec2 b = vBase, w = baseW, inW = 1.0 / w; float W = max(w.x, w.y), lW = log2(W), n9 = textureLod(uNoise, b / 41.0 + 0.4, lW + 2.7).r, g9 = textureLod(uNoise, b / 7.0, lW + 5.2).g, dry9 = (1.0 - sandy) * smoothstep(1.6, 4.0, h) * (1.0 - rocky);
    float strip9 = dry9 * (1.0 - smoothstep(-2.5 - 0.5 * W, 2.5 + 0.5 * W, abs(b.y) - 39.0 + 7.0 * (n9 - 0.5))) * smoothstep(-944.0, -920.0, b.x) * step(5.0, abs(b.x + 630.0));
    if (strip9 > 0.003) {
      float lay = (b.y + 1.2 * (n9 - 0.5)) / 3.7, lw = w.y / 3.7, side = clamp((abs(fract(lay * 0.5) - 0.5) - 0.25) / max(lw * 0.5, 0.03) + 0.5, 0.0, 1.0);
      alb = mix(alb, mix(vec3(0.112, 0.118, 0.050), vec3(0.168, 0.146, 0.074), smoothstep(0.38, 0.62, n9 + 0.35 * (g9 - 0.5))) * (0.62 + 0.76 * g9) * (1.0 + (1.0 - smoothstep(0.35, 0.9, lw)) * 0.30 * (side - 0.5)), 0.66 * strip9);
      vec2 bar9 = vec2(abs(mod(b.x + 530.0, 60.0) - 30.0), b.y); float wide9 = abs(b.x + 800.0) < 30.0 ? 14.4 : 6.0, near9 = length(vec2(bar9.x, max(abs(b.y) - wide9, 0.0)));
      float way9 = b.y - 9.6 - 0.8 * sin(b.x / 23.0) - 1.6 * (n9 - 0.5), ruts9 = bandK(abs(way9), 0.85, 0.24 + 0.18 * g9, inW.y) * smoothstep(0.25, 0.50, g9 + 0.3 * n9), foot9 = exp(-near9 / 2.2) * step(-945.0, b.x);
      alb = mix(alb, vec3(0.205, 0.180, 0.136) * (0.55 + 0.8 * g9), strip9 * min(0.80 * ruts9 + 0.25 * bandK(way9, 0.0, 2.2, inW.y) + 0.75 * smoothstep(0.18, 0.65, foot9 + 0.35 * (g9 - 0.5)), 0.9));
      alb = mix(alb, vec3(0.245, 0.236, 0.212) * (0.62 + 0.7 * g9), strip9 * 0.92 * bandK(bar9.x, 0.0, 0.95, inW.x) * bandK(b.y, 0.0, wide9, inW.y));
      float cut9 = abs(b.x + 712.0 - 0.33 * b.y + 3.0 * sin(b.y / 17.0)); alb = mix(alb, vec3(0.036, 0.046, 0.020), dry9 * 0.8 * (1.0 - smoothstep(0.5, 1.6 + W, cut9)) * min(1.0, 2.0 / W));
    }
  }
`;

// After the light: what the ground gives back of the sky, the sun and the lamps, dry and wet.
export const GROUND_LIGHT = /* glsl */`
  // (grass stands up: however low the sun, its blades catch it, and against the light they glow)
  if (blade > 0.0) {
    // looked along, one sees tips only: paler, dry; and the wind goes over it in long waves that bend them to the light
    float along2 = 1.0 - max(-rd.y, 0.0), seed2 = max(baseW.x, baseW.y) > 4.0 ? 0.5 : textureLod(uNoise, (vBase - uTime * vec2(9.0, 4.0)) / vec2(83.0, 47.0), max(log2(max(baseW.x, baseW.y)) + 1.9, 0.0)).g;
    along2 *= along2; along2 *= along2;
    col *= 1.0 + blade * uFine * (mix(0.42, 0.17, smoothstep(0.06, 0.40, max(baseW.x, baseW.y))) * (seed2 - 0.5) * (1.0 - 0.6 * uWetGround) + along2 * vec3(0.20, 0.10, -0.08));
  }
  if (blade > 0.0) col += alb * sunE * sun * blade * 0.3183 * (0.14 + 0.55 * pow(max(dot(rd, uSunDir), 0.0), 3.0)) * mix(1.0, 0.3, max(uSunDir.y, 0.0));
  if (sheen + pool + water > 0.0) {
    float down = max(-rd.y, 0.0), graze6 = pow(1.0 - down, 6.0);
    vec3 low = skyLut(normalize(vec3(rd.x, abs(rd.y) + 0.10, rd.z)));
    vec3 lampE = vec3(1.0, 0.76, 0.46) * uLamps;
    col = mix(col, mix(low, vec3(dot(low, vec3(0.25, 0.60, 0.15))), 0.45) * 0.85, sheen * graze6 * (1.0 - water));
    // when the sun is down or nearly, the one bright thing is the sky over the place where it went: the paving takes its light, and worn stone and rubber give it back to who looks that way
    float late = max(1.0 - smoothstep(0.10, 0.45, uSunHere.z), min(uLamps * 0.12, 0.7));
    if (late > 0.0) {
      vec3 west = skyLut(normalize(vec3(uSunDir.x, 0.16, uSunDir.z))), over = skyLut(normalize(vec3(rd.x, 0.45, rd.z))); over = mix(over, vec3(dot(over, vec3(0.25, 0.60, 0.15))), 0.5);      // (half its blue: the lamps' and the clouds' light is in it too)
      float toward = 0.35 + 0.65 * smoothstep(-0.2, 1.0, dot(normalize(rd.xz + 1e-5), normalize(uSunDir.xz + 1e-5)));
      col += late * yard.y * ((west * 0.55 + over * 0.65) * (alb + 0.010 * paved) * (1.1 * paved + 0.7 * blade) + paved * low * 0.085 * toward * pow(1.0 - down, 3.0) * clamp(1.0 + 2.2 * unevenness, 0.3, 2.2) * (1.0 - water));
    }
    // the low sun in the polish that wheels have given it
    vec3 mirror = vec3(rd.x, -rd.y, rd.z); float glare = max(dot(mirror, uSunDir), 0.0);
    if (glare > 0.80) col += sunE * sun * paved * (0.010 + 0.16 * graze6) * (1.0 + 1.6 * polish) * pow(glare, 24.0) * clamp(1.0 + 3.0 * unevenness, 0.2, 2.5) * (1.0 - water) * 0.5;
    if (pool > 0.0) col += alb * pool * lampE * 0.55;
    if (water > 0.0) {
      // wet: the sky upside down, sharp in a puddle and torn by the grain elsewhere; dark where the hill and the trees stand in it
      vec2 way2 = uBaseAt.zw; vec2 slope = (bump * 0.05 + 0.10 * unevenness) * (1.0 - 0.85 * puddle) + ripple * 0.16;
      vec3 r = normalize(vec3(rd.x + slope.x, abs(rd.y) + 0.012 + 0.10 * (1.0 - puddle), rd.z + slope.y));
      float side = dot(r.xz, vec2(-way2.y, way2.x)), land = mix(0.022, 0.21, smoothstep(-0.10, -0.75, side)) * (0.8 + 0.4 * mid);
      vec3 sky = skyLut(r); sky = mix(sky * vec3(0.20, 0.23, 0.20), sky, smoothstep(land * 0.75, land * 1.15 + 0.01, abs(rd.y) + 0.35 * length(slope)));
      float f = water * (0.03 + 0.97 * pow(1.0 - down, 5.0)) * mix(0.62, 0.95, puddle);
      col = mix(col, sky, f * yard.y) + sunE * sun * f * pow(max(dot(r, uSunDir), 0.0), mix(60.0, 600.0, puddle)) * mix(0.8, 5.0, puddle);
      // each lamp along the runway drawn out in it toward whoever looks
      if (uLamps > 0.05) {
        vec2 go = vec2(dot(rd.xz, way2), dot(rd.xz, vec2(-way2.y, way2.x))); float wall = (go.y > 0.0 ? 24.0 : -24.0), t = (wall - vBase.y) / (abs(go.y) > 1e-3 ? go.y : 1e-3);
        if (t > 0.0 && abs(vBase.x) < 512.0) {
          float u = vBase.x + go.x * t, du = mod(u + 25.0, 50.0) - 25.0 + 6.0 * slope.x * t, dy = down * t - 0.5, sp = 0.10 + 0.012 * t;
          col += lampE * f * 1.5 * step(abs(u), RUN.x + 10.0) * exp(-du * du / (sp * sp)) * exp(-abs(dy) / mix(0.5 + 0.05 * t, 0.16 + 0.01 * t, puddle)) / (1.0 + 0.02 * t);
        }
      }
    }
    // heat over the far end on a warm day: the paving there mirrors the sky, in shreds that come and go
    if (uHot > 0.01 && paved > 0.5) {
      if (down < 0.0099) {      // (the shiver is two thousandths at the most: further down there is none)
      float shiver = 0.0011 * sin(uTime * 3.1 + vBase.x * 0.21) + 0.0009 * sin(uTime * 4.7 + vBase.y * 0.9 + vBase.x * 0.07);
      col = mix(col, skyLut(normalize(vec3(rd.x, 0.02, rd.z))), uHot * 0.8 * smoothstep(0.0078, 0.0046, down + shiver));
      }
    }
  }
`;
