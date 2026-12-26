// The skin of enemies and friends close by (round 16), brought up to the player's own: worked out where it is drawn, no picture and no more to draw.
// They are looked at from 60 to 400 metres, so what counts is of a metre's size: fields of plates a shade apart that also shine apart, dirt drawn
// back from the seams, a leading edge rubbed bare, a belly soiled behind the wheels, and round the pipe bare steel gone straw, bronze and blue. Each
// thing fades by the size of a pixel (`px`, metres), so nothing flickers far off. Used by foe-look.js and friend-shape.js, after FAR_SOOT_PARS
// (src/jet-hurt.js), whose noise and `uScar` it borrows. `uPipeZ`: where the pipe ends (1e4: no pipe in the middle of its tail, nothing is burnt). Checked by tools/farsootview.mjs.
export const FAR_SKIN_PARS = /* glsl */`
uniform float uPipeZ; float farSheen = 0.0, farMetal = 0.0;
void farSkin(inout vec3 c, vec3 at, vec3 side, vec2 on, float px) {
  float near = clamp(1.25 - px * 6.0, 0.0, 1.0), mid = clamp(1.35 - px * 1.7, 0.0, 1.0); if (mid <= 0.0) return;
  // plates on a grid of frames and stringers, many of whose joints are not there: large sheets and small ones side by side (all of them drawn, it was a brick wall)
  const vec2 size = vec2(0.92, 1.35);
  vec2 cell = on / size + vec2(0.13, 0.41), id = floor(cell), f = cell - id, to = step(0.5, f), edge = min(f, 1.0 - f) * size;
  vec2 there = vec2(step(0.38, sootHash(id + vec2(to.x, 0.0) + 11.0)), step(0.46, sootHash(id + vec2(0.0, to.y) + 57.0)));      // (is there a joint on the nearer side, across and along)
  float one = sootHash(id + 3.7) - 0.5, field = sootNoise(on * vec2(0.42, 0.30) + 40.0) - 0.5, run = sootNoise(vec2(on.x * 5.5 + id.y * 7.0, on.y * 0.4));
  // a plate was changed here and there and came from another tin
  float other = step(0.44, one);
  c *= 1.0 + mid * (one * 0.06 + field * 0.26 + other * 0.09); c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), mid * (0.16 + 0.3 * field));      // (the sun takes the colour out, in patches)
  // the seam, and what the air draws back from it
  vec2 cut = (1.0 - smoothstep(vec2(0.005), vec2(0.012 + px), edge)) * there; c *= 1.0 - near * 0.30 * max(cut.x, cut.y);
  float drag = smoothstep(0.46, 0.80, run) * exp(-f.y * 2.4) * smoothstep(0.0, 0.05, f.y), low = side.y < -0.3 ? 1.6 : 1.0;
  c *= 1.0 - vec3(0.30, 0.33, 0.37) * min(1.0, drag * low) * mid;
  // the leading edges, rubbed down to primer and metal in patches
  float worn = smoothstep(0.35, 0.8, -side.z) * step(0.55, abs(at.x)) * smoothstep(0.38, 0.62, sootNoise(vec2(at.x * 2.2 + at.y * 3.0, 5.0)));
  c = mix(c, vec3(0.40, 0.395, 0.38), worn * 0.7 * mid); farMetal = worn * 0.6 * mid;
  // round the pipe: bare steel, then the colours the heat left, dark only at its very end
  float hot = (at.z - uPipeZ) / max(0.9, uScar.z * 1.1) + 1.0 + (run - 0.5) * 0.16, tail = smoothstep(0.0, 0.06, hot) * (1.0 - smoothstep(0.42, 0.55, abs(at.x) / max(0.8, uScar.x))) * (1.0 - smoothstep(0.75, 1.0, at.y));
  if (tail > 0.0) {
    vec3 h = mix(vec3(0.30, 0.285, 0.26), vec3(0.30, 0.235, 0.15), smoothstep(0.05, 0.35, hot)); h = mix(h, vec3(0.19, 0.125, 0.085), smoothstep(0.35, 0.58, hot)); h = mix(h, vec3(0.115, 0.12, 0.155), smoothstep(0.58, 0.78, hot)); h = mix(h, vec3(0.045, 0.04, 0.038), smoothstep(0.82, 1.0, hot));
    c = mix(c, h * (1.0 + one * 0.3), tail); farMetal = max(farMetal, tail * 0.75);
  }
  farSheen = (one * 0.26 + field * 0.24 - 0.10 * drag) * mid;      // (no two plates shine alike)
}`;
