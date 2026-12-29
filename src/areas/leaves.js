// The colours of a closed forest, said once for the roof of it that the land paints (delta-roof.js) and for the trees that stand out of it near by (scatter.js), so that the one goes over into the other (DELTA, round 37). A file of its own: scatter.js comes
// with the game, the rest of the delta's words only with the delta.
//   leafOf(tone)        what a tree of this make and age is coloured: 0 blue and dark, a half green, 0.8 yellow, 0.92 bronze (new leaves), 0.97 grey (half bare)
//   standOf(world, ...) what grows here by the hectare and by the kilometre: dark tall wood on the ridges and along the water, pale wet forest with palms behind it, young growth where somebody cleared; and thin winding dark lines, creeks under the trees
export const LEAF_GLSL = /* glsl */`
vec3 leafOf(float t) {
  vec3 c = mix(vec3(0.50, 0.66, 0.66), vec3(0.74, 0.86, 0.72), smoothstep(0.0, 0.30, t)); c = mix(c, vec3(1.06, 1.05, 0.84), smoothstep(0.30, 0.62, t)); c = mix(c, vec3(1.27, 1.17, 0.80), smoothstep(0.62, 0.86, t));
  c = mix(c, vec3(1.34, 1.08, 0.86), smoothstep(0.86, 0.91, t)); return mix(c, vec3(1.24, 1.16, 1.12), smoothstep(0.91, 0.95, t)); }
// (n1: noise over 2,900 metres, n2: over 790, n3: over 330, low: how much this is a hollow, 0 to 1. x: how wet and pale, y: how dark and tall, z: a creek, w: open bog, where no tree stands)
vec4 standOf(float n1, float n2, float n3, float low) {
  float s = 0.44 * n1 + 0.36 * n2 + 0.20 * n3 + 0.03 * (low - 0.4), c = abs(0.55 * n1 + 0.45 * n2 - 0.50 + 0.10 * (n3 - 0.5)); return vec4(smoothstep(0.520, 0.550, s), smoothstep(0.492, 0.468, s), smoothstep(0.0060, 0.0030, c), smoothstep(0.572, 0.580, s + 0.035 * (n3 - 0.5)) * smoothstep(0.30, 0.42, low)); }
vec3 standTint(vec4 s, float n3) { return mix(mix(vec3(1.0), vec3(1.26, 1.19, 0.98), s.x), vec3(0.54, 0.64, 0.70), s.y) * (0.86 + 0.28 * n3); }
`;
