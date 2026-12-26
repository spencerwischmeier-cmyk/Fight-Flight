// What is painted on the missiles that hang on the rails (the JETS bot, round 18). They were white tubes with coloured bands: toys. A real one is an
// off-white tube in sections, each joint a dark hair with a ring of screws, small print beside it, greasy hands, a scorched tail, fins of bare
// metal with a worn front edge. All of it from where a point lies: no picture, no triangle, no draw call. A missile's corners say (buildStore in stores.js):
//   uv.x  10 a short one, 20 a long one, 0 the shoe, plus the metres from its nose      uv.y  how far its middle line hangs under the rail
import { GEAR_PARS } from '../gear-look.js';
const STORE = /* glsl */`
{
  float kind = floor(vStore.x / 10.0 + 0.001), zn = vStore.x - kind * 10.0, px = max(length(fwidth(vStoreAt)), 0.0006), near = clamp(1.5 - 330.0 * px, 0.0, 1.0);
  if (kind > 0.5) {
    float r = kind < 1.5 ? STORE_R_SHORT : STORE_R_LONG, len = kind < 1.5 ? 2.9 : 4.2; vec2 q = vec2(vStoreAt.x, vStoreAt.y + vStore.y); float rad = length(q), way = atan(q.y, abs(q.x));      // (the same on both sides)
    float cloud = gearNoise(vec3(q * 14.0, vStoreAt.z * 2.2)), grit = gearNoise(vStoreAt * 48.0), streak = gearNoise(vec3(q * 60.0, vStoreAt.z * 1.6)); vec3 c = diffuseColor.rgb;
    if (rad < r * 1.05) {
      float cellZ = kind < 1.5 ? 0.483 : 0.60, at = zn - 0.02, k = floor(at / cellZ + 0.5), d = at - k * cellZ, on = step(0.5, k) * step(zn, len - 0.2);
      float joint = gearBand(d, 0.0, 0.0022, px) * on, lap = gearBand(d, 0.006, 0.004, px) * on, screws = near * on * gearBand(abs(d), 0.017, 0.0035, px) * smoothstep(0.6, 0.85, cos(way * 8.0));
      c *= 0.86 - 0.20 * smoothstep(0.35, 0.8, cloud) - 0.10 * smoothstep(0.5, 0.9, streak); c *= vec3(1.0, 0.985, 0.95);
      c *= 1.0 - 0.75 * joint; c *= 1.0 + 0.12 * lap; c = mix(c, vec3(0.10), 0.7 * screws);
      // small print: three lines beside each second joint, and a square with a cross on it lower down
      float zp = d - 0.115, row = (way * r + 0.004) / 0.0105, line = step(abs(row), 1.5) * step(abs(zp), 0.062) * step(0.5, mod(k + 1.0, 2.0)) * on;
      float ink = line * step(0.32, abs(fract(row + 0.5) - 0.5) * -2.0 + 1.0) * step(0.38, gearDice(vec3(floor(zp * 260.0), floor(row + 0.5), k))); c = mix(c, vec3(0.05), ink * mix(0.35, 0.85, near) * step(0.3, c.r));
      vec2 m = vec2(d - 0.20, (way + 0.75) * r); float sq = max(abs(m.x), abs(m.y)), mark = max(gearBand(sq, 0.013, 0.0012, px), step(sq, 0.013) * gearBand(abs(m.x) - abs(m.y), 0.0, 0.0014, px)) * step(0.5, mod(k, 2.0)) * on; c = mix(c, vec3(0.06), mark * 0.8);
      c = mix(c, vec3(0.045, 0.038, 0.03), 0.55 * smoothstep(0.34, 0.0, len - zn) + 0.35 * smoothstep(0.62, 0.85, cloud * 0.6 + grit * 0.5));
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
