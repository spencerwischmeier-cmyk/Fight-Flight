// The bare metal of the jet pipes (the JETS bot, round 26), which the player has before his eyes nine tenths of the time: until then every one of them was the same pinkish clay, as light as the
// skin beside it, and nothing told collar from petals from inside. In a photograph the skin ends and bare titanium begins: plates of it, no two of one shade, straw, then violet and blue
// toward the heat; the petals behind it are darker steel with a black gap between each two; and inside their faces are pale, baked and streaked, before it goes black.
// Sums only, in the pipes' own shader (withPetals in jet.js), on the picture they have: no triangle, no draw call, no picture more.
//   (round 42: the third lot say it in their own file: `metal: [straw, soot]` in src/aircraft/fit-<id>.js)
//   metalOf(id)   x: how much straw and blue the heat has drawn (0 cold steel, 1 titanium), y: how sooty and dark (0 to 1), z: a seed, so that no two aircraft have the same plates
import { FITS } from './fits.js';
const METAL = { sf26: [0.55, 0.05], dl9: [0.25, 0.35], st44: [0.85, 0.15], cj3: [0.15, 0.0], tb12: [0.35, 0.3], aj8: [0.2, 0.5], vg31: [1.0, 0.1], fs17: [0.6, 0.35], bw52: [0.3, 0.4], vt70: [0.7, 0.2],
  lb09: [0.4, 0.1], nf12: [0.1, 0.45], cd33: [0.75, 0.2], gw34: [0.2, 0.3], bx27: [0.9, 0.3], pa60: [0.3, 0.4], sj50: [0.65, 0.45], sv21: [0.5, 0.4], qm88: [0.45, 0.5], hd90: [1.0, 0.0] };
export const metalOf = id => { const m = METAL[id] ?? FITS[id]?.metal ?? [0.5, 0.2]; let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 997; return [m[0], m[1], h / 997 * 6]; };

// (after metalnessmap_fragment; vMapUv: x 0 to 7 round the pipe, a petal is half of one; y 0 at the skin's end, 0.447 at the petals' hinges, 1 at the lip. vPipe: see withPetals)
export const PIPE_METAL = /* glsl */`
  #ifdef USE_MAP
  { float pu = vMapUv.x, pv = vMapUv.y, own = vPipe.z, lum = dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11)); vec3 c;
    if ((vPipe.x > 0.0) == gl_FrontFacing) {      // inside: baked ceramic on the plates, streaked brown, dark where two meet
      float streak = 0.70 + 0.30 * sin(pu * 61.0 + own * 6.0) * sin(pu * 23.0 + 1.3);
      c = mix(diffuseColor.rgb * 0.8, vec3(0.52, 0.475, 0.41) * streak, 0.80 * smoothstep(0.66, 0.74, pv)) * (0.75 + 0.4 * own);
      metalnessFactor = 0.0; roughnessFactor = 0.85;
    } else {
      float t = pv / 0.447, collar = 1.0 - smoothstep(0.96, 1.01, t), pa = pu * 1.1429 + uMetal.z, cell = floor(pa), h = fract(sin(cell * 12.99 + uMetal.z * 7.0) * 437.58), h2 = fract(h * 17.31), bake = t + 0.55 * (h - 0.5);
      // the plates between the skin and the petals: grey, straw, violet, blue
      vec3 p = mix(vec3(0.215, 0.215, 0.212), vec3(0.235, 0.215, 0.180), uMetal.x);
      p = mix(p, vec3(0.235, 0.172, 0.092), smoothstep(0.10, 0.62, bake) * (0.20 + 0.65 * uMetal.x));
      p = mix(p, vec3(0.120, 0.098, 0.128), smoothstep(0.58, 0.92, bake) * (0.25 + 0.45 * uMetal.x));
      p = mix(p, vec3(0.095, 0.130, 0.172), smoothstep(0.86, 1.10, bake) * 0.65);
      vec2 px = max(vec2(fwidth(pa), fwidth(t)), 1e-4); float ja = abs(fract(pa + 0.5) - 0.5), jt = min(abs(t - 0.52 - 0.10 * h2), abs(t - 0.98));
      float seam = max(clamp((0.011 - ja) / px.x + 0.5, 0.0, 1.0) * min(1.0, 0.022 / px.x), clamp((0.009 - jt) / px.y + 0.5, 0.0, 1.0) * min(1.0, 0.018 / px.y));
      p *= (0.86 + 0.42 * h2) * (0.55 + 0.45 * clamp(lum * 3.4, 0.0, 1.5)) * (1.0 - 0.6 * seam) * (1.0 - 0.30 * smoothstep(0.80, 1.0, t)) * (0.66 + 0.34 * smoothstep(0.14, 0.42, abs(vPipe.x)));      // (where it closes the gap round the petals and looks straight aft it is sooty: lit full from behind it was a white ring; at half of that lb09 had a black tyre)
      // the petals: darker steel, each its own shade, dark in the gap between two and under the hinges
      float edge = abs(fract(pu * 2.0) - 0.5) * 2.0, ew = px.x * 3.5;      // (ew: how much of edge one dot covers. Round 28: a gap narrower than a dot is a softer, wider line; it was a row of black dashes)
      float way = clamp((pv - 0.447) / 0.553, 0.0, 1.0) + 0.30 * (own - 0.5);
      vec3 q = mix(vec3(lum), diffuseColor.rgb, 0.45) * mix(mix(vec3(0.84, 0.83, 0.81), vec3(0.98, 0.80, 0.56), smoothstep(0.05, 0.45, way) * (0.35 + 0.65 * uMetal.x)), vec3(0.62, 0.68, 0.80), smoothstep(0.45, 0.85, way));
      q *= (0.68 + 0.52 * own) * (1.0 - 0.80 * smoothstep(0.80 - 0.5 * ew, 0.97 + 0.5 * ew, edge) * min(1.0, 0.30 / ew)) * (0.55 + 0.45 * smoothstep(1.0, 1.25, t));
      c = mix(q, p, collar) * (1.0 - 0.32 * uMetal.y);
      metalnessFactor *= mix(0.72 * smoothstep(0.008, 0.07, lum), 0.30, collar); roughnessFactor = mix(clamp(0.70 - 1.1 * lum + 0.14 * own, 0.38, 0.78), 0.55 + 0.2 * h, collar);
    }
    diffuseColor.rgb = c; }
  #endif`;
