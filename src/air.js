// The air between the camera and whatever it looks at: ONE formula for the sea, the land, trees, boats, clouds, ships and aircraft,
// so that everything the same way off is veiled alike (docs/LOOK.md, "The air"). Plain numbers and GLSL text: no texture, no pass.
//
//   what is left of a thing's own light = exp(-(haze + BLUE * metres)), for red, green and blue apart
//   what the air puts in its place      = (1 - that) * the sky's colour at the horizon in that direction (late in the day: airColor)
//
// `haze` is what floats in the air (salt, dust, damp): grey, thick near the sea and gone at a few thousand metres; its thickness at sea
// level is `uHazeB`, one shared uniform that each sky sets (`air` in src/grade.js) and falling snow adds to (World.setMurk). BLUE is the air
// itself: it takes blue out of what is behind it and lays blue in front, at every height. So a hill is clear and full of contrast near by, bluer
// with every kilometre, and a far bright cloud goes a little cream; toward a low sun the horizon is gold, and so is the air.
export const HAZE_H = 1300;                               // metres up by which two thirds of the haze lie below
export const LOW = 1.4, LOW_H = 90;                        // and spray and damp close over the water: so much more again, gone by two hundred metres. It is what softens the horizon for whoever flies low
export const BLUE = [5.0e-6, 11.0e-6, 26.0e-6];           // per metre, red green blue
export const HIGH_HAZE = 0.9e-5;                          // clouds are never seen through less haze than this, or the far end of their picture would show
const vec = a => `vec3(${a.map(v => v.toExponential(3)).join(', ')})`;

export const AIR_GLSL = /* glsl */`
const float HAZE_H = ${HAZE_H.toFixed(1)};
const float LOW = ${LOW.toFixed(2)}, LOW_H = ${LOW_H.toFixed(1)};
const vec3 AIR_BLUE = ${vec(BLUE)};
const float HIGH_HAZE = ${HIGH_HAZE.toExponential(3)};
// the share of sea-level haze on the way between two heights
float airShare(float h0, float h1) {
  h1 = max(h1, 0.0); float dh = h0 - h1;
  vec2 H = vec2(HAZE_H, LOW_H), a = exp(-h0 / H), b = exp(-h1 / H);
  return dot(abs(dh) > 1.0 ? H * (b - a) / dh : a, vec2(1.0, LOW));
}
// (the air itself grows thin too, half gone by 5,500 m: what lies far under a high flyer is seen through less of it than its distance says. As many metres of sea-level air as lie on the way down from h0)
float thinAir(float dist, float h0) { return dist / (1.0 + 7e-5 * h0); }
// how much of its own light a thing keeps, dist metres off behind that much haze (uHazeB * dist * airShare)
vec3 airLeft(float haze, float dist) { return exp(-(haze + AIR_BLUE * dist)); }
// The colour of that air: the horizon's in that direction. But with the sun low its red light lies over the far air and hardly reaches the
// near (cloud and hills stand in its way): that is lit by the whole blue sky, so a hill five kilometres off at sunset is slate, not mustard
vec3 airColor(vec3 horizon, vec3 ambSky, float dist, float sunY) {
  if (sunY >= 0.24) return horizon;      // (by day all of it is)
  vec3 cool = min(horizon, mix(ambSky, vec3(dot(ambSky, vec3(0.2126, 0.7152, 0.0722))), 0.78) * 2.2);
  return mix(cool, horizon, max(smoothstep(500.0, 25000.0, dist), smoothstep(0.06, 0.24, sunY)));
}
// (the same for who has from the script what does not change over the picture: airNumbers. lit.rgb is what the near air is lit with, lit.a how much of a day it is: 1, and all of it is the horizon's)
vec3 airOf(vec3 horizon, vec4 lit, float dist) {
  if (lit.a >= 1.0) return horizon;
  return mix(min(horizon, lit.rgb), horizon, max(smoothstep(500.0, 25000.0, dist), lit.a));
}
`;

export function airNumbers(amb, sunY, out) {
  const l = 0.2126 * amb.x + 0.7152 * amb.y + 0.0722 * amb.z, t = Math.min(1, Math.max(0, (sunY - 0.06) / 0.18)), c = v => (v + (l - v) * 0.78) * 2.2;
  return out.set(c(amb.x), c(amb.y), c(amb.z), sunY >= 0.24 ? 1 : t * t * (3 - 2 * t));
}

// The same in plain numbers, for tests and for anybody who has to ask without a shader.
export function airLeft(b, dist, h0, h1, out = [0, 0, 0]) {
  const lo = Math.max(h1, 0), dh = h0 - lo, layer = H => Math.abs(dh) > 1 ? H * (Math.exp(-lo / H) - Math.exp(-h0 / H)) / dh : Math.exp(-h0 / H), share = layer(HAZE_H) + LOW * layer(LOW_H);
  for (let i = 0; i < 3; i++) out[i] = Math.exp(-(b * dist * share + BLUE[i] * dist));
  return out;
}
