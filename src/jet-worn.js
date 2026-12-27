// What a flight leaves on the player's own paint, and what the weather does to it: salt and dust from minutes flown low, an
// oil film behind the panels' seams, rain that runs back in threads, frost on the leading edges in the cold north. All of it
// goes in the hangar, where the aircraft is washed.
// It is worked out where the skin is drawn, after SKIN and the battle damage (jet.js, withScorch), from noise that is read
// there anyway; where the oil runs is painted once in the RED of the roughness sheet, which was going to waste (`film` in
// jet-paint.js). So a clean, dry aircraft pays four questions, and only falling rain costs a read of its own.
//   uWorn  x where the threads of water have got to, y salt, z oil film, w frost       uNose  the way the nose points, for the camera
import * as THREE from 'three';

export const WORN_PARS = /* glsl */`
uniform vec4 uWorn; uniform vec3 uNose;`;
// (needs skinAt, skinPx, skinSheen, skinGrain, uGrain, uSoak: SKIN; vHurtAt, hurtSoot: jet-hurt.js; `lean` is a slope of the
// skin still to be laid on the normal, see SKIN_NORMAL)
export const WORN_LEAN = /* glsl */`
float wornRun = 0.0;
if (uSoak > 0.03) {
  // rain: threads of water a hand apart, each on a crooked way of its own, thick and thin places hurrying back along them
  float q = skinAt.x * 7.4 + skinSheen.r * 2.2 + skinSheen.a * 0.12, f = fract(q) - 0.5, seen = 1.0 - smoothstep(0.007, 0.022, skinPx);      // (a thread under two pixels wide is a row of black dashes: from the chase camera the skin is simply wet)
  // (round 25: long and thin, and hardly darker than the wet skin beside them. They were short, thick and as dark as cuts: rows of dashes all over a back that had just come out of a cloud)
  vec4 drop = texture2D(uGrain, vec2(floor(q) * 0.137, skinAt.y * 0.09 - uWorn.x));
  float wide = 0.05 + 0.17 * smoothstep(0.40, 0.72, drop.r) * uSoak, ridge = 1.0 - smoothstep(wide * 0.55, wide, abs(f));
  wornRun = ridge * smoothstep(0.40, 0.80, drop.g + 0.16 * uSoak) * seen * smoothstep(0.03, 0.3, uSoak);
  float tilt = f / wide * wornRun * 0.07; lean += skinFin ? vec2(0.0, tilt) : vec2(tilt, 0.0);
  if (skinPx > 0.014) {
    // (round 21) from the chase camera: the threads are too thin to see there, but the water goes back in sheets a hand to an arm wide, and the sky slides about in them
    // (round 23: gently. Each sheet was a mirror with a hard edge, tipped by up to eight degrees: under a storm the aircraft was white blotches with holes between them. It is one wet skin, a little glossier here than there)
    vec4 sheet = texture2D(uGrain, vec2(skinAt.x * 0.9, skinAt.y * 0.115 - uWorn.x)); float on = smoothstep(0.014, 0.026, skinPx) * smoothstep(0.03, 0.5, uSoak);
    vec2 tip = (sheet.rg - 0.5) * vec2(0.035, 0.015) * on; lean += skinFin ? tip.yx : tip; wornRun = max(wornRun, on * 0.14 * smoothstep(0.38, 0.72, sheet.r));
  }
  if (skinPx < 0.0035) {
    // (round 16) at arm's length: beads that stand between the threads, no two of a size, some places bare; the air has drawn each out a little
    vec2 q = skinAt * vec2(62.0, 46.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 i = floor(q), h = fract(sin(vec2(dot(i, vec2(12.99, 78.23)), dot(i, vec2(39.35, 11.14)))) * 43758.5), p = q - i - 0.5 - (h - 0.5) * 0.62;
    float size = fract(h.x * 17.3 + h.y * 5.7), r = 0.09 + 0.34 * size * size, d = length(p) / r, bead = (1.0 - smoothstep(0.7, 1.0, d)) * step(0.30, fract(h.x * 7.1 + h.y * 23.9) + 0.35 * (skinSheen.b - 0.5)) * (1.0 - wornRun) * (1.0 - smoothstep(0.0018, 0.0035, skinPx));
    vec2 dome = p / r * bead * 0.8; lean += skinFin ? dome.yx : dome; wornRun = max(wornRun, bead * 0.8);
  }
}`;
export const WORN = /* glsl */`
if (uSoak > 0.03) { diffuseColor.rgb *= 1.0 - 0.05 * wornRun; roughnessFactor = mix(roughnessFactor, 0.10, wornRun * 0.6); }
if (uWorn.z > 0.01) {
  // oil that crept out of the seams and was drawn back by the air: thin brown film, thicker in streaks, dust stuck in it
  float film = texelRoughness.r * uWorn.z * smoothstep(0.24, 0.62, skinSheen.g * 0.7 + skinSheen.r * 0.35 + skinGrain * 0.1);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.30, 0.25, 0.19) + vec3(0.004, 0.003, 0.002), min(film * 1.25, 0.86));
  roughnessFactor = mix(roughnessFactor, 0.36, film * 0.6); metalnessFactor *= 1.0 - 0.7 * film;
}
if (uWorn.y > 0.01) {
  // salt and dust: a pale dry bloom, thickest forward and below, patchy, rubbed into streaks, lying in the low places
  float fore = mix(1.0, 0.5, smoothstep(-6.0, 7.0, vHurtAt.z)) * (!skinFin && vNormalMapUv.x > 0.5 ? 1.0 : 0.8);
  float bloom = smoothstep(0.52 - 0.42 * uWorn.y, 1.10 - 0.18 * uWorn.y, skinSheen.g * 0.62 + skinSheen.b * 0.42 + skinSheen.r * 0.2 + skinGrain * 0.22 + skinGrime * 0.3) * fore * uWorn.y * (1.0 - hurtSoot) * (1.0 - uSoak);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.495, 0.47), bloom * 0.40);
  roughnessFactor = mix(roughnessFactor, 0.9, min(1.0, bloom * 1.5)); metalnessFactor *= 1.0 - 0.8 * bloom;
}
if (uWorn.w > 0.01) {
  // frost: white and matt where the skin faces the way it flies, with a ragged back edge
  float face = dot(nonPerturbedNormal, uNose) + (skinSheen.g - 0.5) * 0.5 + (skinSheen.b - 0.3) * 0.3 + skinGrain * 0.34;
  float rime = smoothstep(0.46 - 0.28 * uWorn.w, 0.82 - 0.34 * uWorn.w, face) * uWorn.w * (1.0 - hurtSoot);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.78, 0.82), rime * 0.62);
  roughnessFactor = mix(roughnessFactor, 0.72, rime); metalnessFactor *= 1.0 - rime;
}`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// seconds to be quite salted at wave height, to be quite oily, and for rain to wash the salt off again
export const SALTED = 240, OILY = 720, WASHED = 25;
const FROSTED = 45, THAWED = 14;

// How much of each there is. `update` once a frame; three sums, nothing kept but numbers.
export class Worn {
  constructor() { this.worn = { value: new THREE.Vector4() }; this.nose = { value: new THREE.Vector3(0, 0, 1) }; this.wash(); }
  // as it leaves the hangar: clean, but for what is in the paint for good (`dirt` of the coat, paint-coats.js; `keep`)
  wash() { this.salt = this.oil = this.frost = 0; this._show(); }
  keep(d) { this.old = d ?? null; this._show(); }
  // for the test rig and the viewer: { salt, oil, frost } at once
  set(o = {}) { for (const k of ['salt', 'oil', 'frost']) if (Number.isFinite(o[k])) this[k] = clamp(o[k]); this._show(); return this; }
  _show() { const w = this.worn.value, o = this.old; w.y = Math.max(this.salt, o?.salt ?? 0); w.z = Math.max(this.oil, o?.oil ?? 0); w.w = this.frost; }
  // low: metres over the sea or the ground; sea: is it water; rain, cloud: 0 to 1; cold: 0 to 1; mach
  update(dt, { low = 1e4, sea = true, rain = 0, cloud = 0, cold = 0, mach = 0.8 } = {}) {
    if (!(dt > 0) || dt > 0.25) return;                    // (a still picture is as it was set)
    const near = clamp((170 - low) / 130) * (low > -5 ? 1 : 0);
    this.salt = clamp(this.salt + dt * (near * (sea ? 1 : 0.35) / SALTED - rain / WASHED));
    this.oil = clamp(this.oil + dt / OILY);
    // (it grows in the cold, sooner in cloud, and the heat of very fast flight takes it off)
    const to = cold * (0.75 + 0.25 * cloud) * (1 - clamp((mach - 1.05) / 0.35));
    this.frost += clamp(to - this.frost, -dt / THAWED, dt / FROSTED * (0.5 + cloud));
    this.worn.value.x = (this.worn.value.x + dt * 1.15) % 1;
    this._show();
  }
}
// How cold it is where the jet is: 1 over the northern country, none a few kilometres outside it. `north`: game.scenery.north
export function coldAt(north, x, z) {
  if (!north || !Number.isFinite(north.x)) return 0;
  return clamp((13500 - Math.hypot(x - north.x, z - north.z)) / 4000);
}
