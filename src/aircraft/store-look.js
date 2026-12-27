// What is painted on the missiles that hang on the rails (the JETS bot, round 18). They were white tubes with coloured bands: toys. A real one is an
// off-white tube in sections, each joint a dark hair with a ring of screws, small print beside it, greasy hands, a scorched tail, fins of bare
// metal with a worn front edge. All of it from where a point lies: no picture, no triangle, no draw call. A missile's corners say (buildStore in stores.js):
//   uv.x  10 a short one, 20 a long one, 30 a drop tank (buildTank in tanks.js), 0 the shoe, plus the metres from its nose      uv.y  how far its middle line hangs under the rail
import { GEAR_PARS } from '../gear-look.js';
export const STORE = /* glsl */`
{
  float kind = floor(vStore.x / 10.0 + 0.001), zn = vStore.x - kind * 10.0, px = max(length(fwidth(vStoreAt)), 0.0006), near = clamp(1.5 - 330.0 * px, 0.0, 1.0);
  if (kind > 2.5) {      // a drop tank: big, smooth and nearly clean, in an aircraft's own grey. Every mark on it is finer than a hand (round 19: it wore the missiles' grime, blotches as big as a wheel)
    vec2 q = vec2(vStoreAt.x, vStoreAt.y + vStore.y); float rad = length(q), low = clamp(-q.y / 0.29, 0.0, 1.0), way = atan(abs(q.x), -q.y) * 0.29; vec3 c = diffuseColor.rgb;      // (metres round from its belly, the same on both sides)
    float grain = gearNoise(vec3(q * 26.0, vStoreAt.z * 7.0)), run = gearNoise(vec3(q * 95.0, vStoreAt.z * 1.7)), dust = mix(0.5, gearNoise(vStoreAt * 130.0), near); c *= 0.955 + 0.05 * grain + 0.04 * dust;
    if (rad < 0.303) {
      float a = zn - 0.42, b = zn - 1.34, d = zn - 2.2, e = zn - 3.12, f = zn - 4.12, one = min(min(abs(a), abs(b)), min(abs(d), min(abs(e), abs(f))));
      float joint = gearBand(one, 0.0, 0.0022, px), lip = gearBand(one, 0.007, 0.0045, px), rivet = near * gearBand(one, 0.019, 0.003, px) * smoothstep(0.55, 0.85, cos(way * 180.0));
      float after = b < 0.0 ? a : d < 0.0 ? b : e < 0.0 ? d : f < 0.0 ? e : f, stain = smoothstep(0.52, 0.86, run) * exp(-max(after, 0.0) * 3.4) * step(0.0, a);      // (dirt runs back from each joint in hairs)
      c *= 1.0 - 0.62 * joint; c *= 1.0 + 0.07 * lip; c *= 1.0 - 0.45 * rivet; c *= 1.0 - (0.10 + 0.16 * low) * stain - 0.07 * low * low * (0.6 + 0.4 * run);
      vec2 cap = vec2(way - 0.60, zn - 1.72); float cr = length(cap); c *= 1.0 - 0.6 * max(gearBand(cr, 0.052, 0.0018, px), gearBand(cr, 0.040, 0.001, px)) - 0.5 * near * step(cr, 0.03) * gearBand(cap.x - cap.y, 0.0, 0.002, px);      // the filler's cap
      float row = (way - 0.44) / 0.024, line = step(abs(row), 2.5) * step(abs(zn - 2.62), 0.15 - 0.03 * mod(floor(row + 0.5) + 3.0, 2.0)), word = step(0.36, gearDice(vec3(floor(zn * 84.0), floor(row + 0.5), 4.0))) * step(0.30, 1.0 - 2.0 * abs(fract(row + 0.5) - 0.5));
      c = mix(c, vec3(0.05, 0.05, 0.06), line * word * mix(0.4, 0.72, near));      // small print
      roughnessFactor = 0.40 + 0.10 * run + 0.10 * low; metalnessFactor = 0.0;
    } else { c *= 1.0 - 0.12 * smoothstep(0.5, 0.9, run); roughnessFactor = 0.48; metalnessFactor = 0.0; }
    diffuseColor.rgb = c;
  } else if (kind > 0.5) {
    float r = kind < 1.5 ? STORE_R_SHORT : STORE_R_LONG, len = kind < 1.5 ? 2.9 : 4.2; vec2 q = vec2(vStoreAt.x, vStoreAt.y + vStore.y); float rad = length(q), way = atan(q.y, abs(q.x));      // (the same on both sides)
    float cloud = gearNoise(vec3(q * 14.0, vStoreAt.z * 2.2)), grit = gearNoise(vStoreAt * 48.0), streak = gearNoise(vec3(q * 60.0, vStoreAt.z * 1.6)); vec3 c = diffuseColor.rgb;
    if (rad < r * 1.05) {
      float cellZ = kind < 1.5 ? 0.483 : 0.60, at = zn - 0.02, k = floor(at / cellZ + 0.5), d = at - k * cellZ, on = step(0.5, k) * step(zn, len - 0.2);
      float joint = gearBand(d, 0.0, 0.0022, px) * on, lap = gearBand(d, 0.006, 0.004, px) * on, screws = near * on * gearBand(abs(d), 0.017, 0.0035, px) * smoothstep(0.6, 0.85, cos(way * 8.0));
      c *= 0.86 - 0.12 * smoothstep(0.3, 0.9, cloud) - 0.10 * smoothstep(0.45, 0.95, streak); c *= vec3(1.0, 0.985, 0.95);
      c *= 1.0 - 0.75 * joint; c *= 1.0 + 0.12 * lap; c = mix(c, vec3(0.10), 0.7 * screws);
      // small print: three lines beside each second joint, and a square with a cross on it lower down
      float zp = d - 0.115, row = (way * r + 0.004) / 0.0105, line = step(abs(row), 1.5) * step(abs(zp), 0.062) * step(0.5, mod(k + 1.0, 2.0)) * on;
      float ink = line * step(0.32, abs(fract(row + 0.5) - 0.5) * -2.0 + 1.0) * step(0.38, gearDice(vec3(floor(zp * 260.0), floor(row + 0.5), k))); c = mix(c, vec3(0.05), ink * mix(0.35, 0.85, near) * step(0.3, c.r));
      vec2 m = vec2(d - 0.20, (way + 0.75) * r); float sq = max(abs(m.x), abs(m.y)), mark = max(gearBand(sq, 0.013, 0.0012, px), step(sq, 0.013) * gearBand(abs(m.x) - abs(m.y), 0.0, 0.0014, px)) * step(0.5, mod(k, 2.0)) * on; c = mix(c, vec3(0.06), mark * 0.8);
      c = mix(c, vec3(0.045, 0.038, 0.03), 0.55 * smoothstep(0.34, 0.0, len - zn) + 0.20 * smoothstep(0.60, 0.95, cloud * 0.45 + streak * 0.5 + grit * 0.1));      // (round 25: soot drawn back along the air, not mould)
      roughnessFactor = zn < (kind < 1.5 ? 0.028 : 0.0) ? 0.05 : 0.36 + 0.25 * cloud; metalnessFactor = zn < 0.028 ? 0.0 : zn < 0.105 && kind < 1.5 ? 0.85 : 0.05;
    } else {      // a fin: thin bare metal gone dull, bright where the air has worn its front edge, streaked back from its foot
      c = mix(c * vec3(0.72, 0.73, 0.75), c * 0.45, smoothstep(0.45, 0.85, streak)); c *= 1.0 - 0.45 * gearBand(rad, r * 1.12, 0.004, px); metalnessFactor = 0.55; roughnessFactor = 0.38 + 0.2 * cloud;
    }
    diffuseColor.rgb = c;
  } else { diffuseColor.rgb *= 0.75 + 0.5 * gearNoise(vStoreAt * vec3(30.0, 30.0, 7.0)); roughnessFactor = 0.55; }
}`;
export function withStore(m, short = 0.064, long = 0.1) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey(), G = GEAR_PARS.replace(/varying.*/, ''), say = STORE.replace('STORE_R_SHORT', short.toFixed(4)).replace('STORE_R_LONG', long.toFixed(4));
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStoreAt; varying vec2 vStore;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStoreAt = position; vStore = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStoreAt; varying vec2 vStore;\n' + G).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + say);
  };
  m.customProgramCacheKey = () => key + '-store';
  return m;
}
