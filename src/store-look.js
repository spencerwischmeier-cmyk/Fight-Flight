// The paint on what hangs under the wings (round 18). The shapes bring white bodies with bands and joints in clean colours, and beside the weathered skin
// they read as new plastic. Here they become what a missile on a line is: flat pale grey, uneven, handled, streaked by the air, with rows of small print
// on either side that show from close by. One look at the game's own noise and some sums, on a few hundred points of the picture.
//   uStore  x: how far the store's middle line lies under its own origin (the rail)
export const STORE_PARS = /* glsl */`
varying vec3 vStore; uniform sampler2D uGrain; uniform vec2 uStore;
float storeDice(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }`;
export const STORE = /* glsl */`
{
  float up = vStore.y + uStore.x, sPx = length(fwidth(vStore));
  vec4 w = texture2D(uGrain, vec2(vStore.x * 2.3 + up * 3.7, vStore.z * 0.83));
  float dirt = smoothstep(0.40, 0.66, w.r) * (0.65 + 0.5 * smoothstep(0.05, -0.08, up)), rub = 1.0 - smoothstep(0.02, 0.16, w.b);      // (more of it below, where the wheels throw it)
  diffuseColor.rgb *= (0.74 + 0.44 * w.g) * mix(vec3(1.0), vec3(0.56, 0.52, 0.46), dirt * 0.75) * (1.0 - 0.06 * rub);
  roughnessFactor = clamp(roughnessFactor + (w.g - 0.5) * 0.5 + dirt * 0.12, 0.22, 0.92);
  float near = 1.0 - smoothstep(0.004, 0.012, sPx);
  if (near > 0.0 && abs(up) < 0.036 && abs(vStore.x) > 0.02) {
    // (words of one hand high as smudges, strokes when nearer: never to be read)
    float z = vStore.z * sign(vStore.x), row = floor(up / 0.024), line = up / 0.024 - row, word = storeDice(vec2(floor(z / 0.085), row));
    float ink = step(0.42, word) * step(0.22, line) * step(line, 0.72) * step(abs(abs(z + 0.1) - 0.32), 0.17) * step(fract(z / 0.085), 0.86);
    float strokes = step(0.42, storeDice(floor(vec2(z / 0.0045, up / 0.004))));
    diffuseColor.rgb *= 1.0 - ink * near * mix(0.36, 0.72 * strokes, smoothstep(0.004, 0.0018, sPx));
  }
}`;
export function withStore(m, grain, drop) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey(), at = { value: drop };
  m.userData.store = at;
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r); sh.uniforms.uGrain = grain; sh.uniforms.uStore = at;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStore;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStore = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + STORE_PARS).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + STORE);
  };
  m.customProgramCacheKey = () => key + '-store';
  return m;
}
