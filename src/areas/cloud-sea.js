// A sea of cloud that lies in the valleys of a country (the Highstair; SKY, round 36): how the ground, what grows and what is built goes into it and comes out of it. The cloud itself is the slab of src/world.js under a sky whose
// `cloud.sea` is 1 (src/areas/peaks-sky.js). Elsewhere all cloud on a line of sight counts as before the land for whoever flies over its foot, and as behind it for whoever flies under: right for islands, wrong for a mountain that
// stands up out of the cloud. Here every point of the ground asks how much of the way to it leads through the slab.
//
// `uCloudSea`: the slab's foot and its top on the whole (metres), how far it takes the sky's light from what lies under it, and 1 if there is one (World.setClouds). 0: every shader here answers what it answered before there was such a thing.

// in the script of the corners: what is left of the sun (x; `was`: as the sky without a sea has it) and of the open sky (y) at a point
export const SEA_SUN = /* glsl */`
uniform vec4 uCloudSea;
vec2 seaOver(vec3 p, float was) {
  if (uCloudSea.w < 0.5) return vec2(was, 1.0);
  float clear = smoothstep(uCloudSea.y - 130.0, uCloudSea.y + 10.0, p.y), low = max(uCloudSea.y - 150.0 - p.y, 0.0);
  float sun = textureLod(uWeather, (p.xz - uDrift.xy + uSunDir.xz * (low / max(uSunDir.y, 0.09))) / 65536.0, 0.0).r, here = textureLod(uWeather, (p.xz - uDrift.xy) / 65536.0, 0.0).r;
  return mix(vec2(1.0 - 0.94 * smoothstep(0.05, 0.55, sun), 1.0 - uCloudSea.z * smoothstep(0.05, 0.75, here)), vec2(1.0), clear);
}
`;
// in the script of the points: the cloud before a thing at p, `dist` metres off, laid over its colour
export const SEA_VEILS = /* glsl */`
uniform sampler2D uWeather, uCloudDist; uniform vec3 uDrift; uniform vec4 uCloudSea;
vec3 throughSea(vec3 col, vec3 p, float dist) {
  vec2 at = gl_FragCoord.xy / uVeilRes; vec4 cl = texture2D(uCloudTex, at); float solid = 1.0 - cl.a; if (solid < 0.004) return col;
  float low = uCloudSea.x + 40.0, eye = cameraPosition.y, level = clamp(p.y, low + 60.0, low + 220.0), k = clamp((eye - level) / (abs(eye - p.y) < 1.0 ? 1.0 : eye - p.y), 0.0, 1.0);
  vec2 w = textureLod(uWeather, (mix(cameraPosition.xz, p.xz, k) - uDrift.xy) / 65536.0, 0.0).rg;      // (the map where the line of sight goes through it)
  float top = uCloudSea.x + w.g * 3300.0, lo = min(p.y, eye), hi = max(p.y, eye), part = clamp((min(hi, top) - max(lo, low) + 1.0) / (hi - lo + 1.0), 0.0, 1.0);
  float before = 1.0 - exp(-dist * part * 0.016 * smoothstep(0.08, 0.60, w.r));
  float off = textureLod(uCloudDist, at, 0.0).r; before = max(before, smoothstep(off * 1.02 + 40.0, off * 1.10 + 240.0, dist));      // (and a swell that stands between, by how far off the cloud's own picture has it)
  before = min(before, 1.0) * min(solid * 1.03, 1.0); return mix(col, cl.rgb / solid, before);
}
`;
