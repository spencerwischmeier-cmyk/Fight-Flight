// The colours of the forest of the Thousand Mouths, said once for the roof that is painted on the land (land-shader.js: a ground's `words`) and for the trees that stand out of it near by (scatter.js), so that the one goes over into the other (DELTA, round 37).
// Before that every crown was one green, one height and one size, to the horizon: broccoli, and a lawn from above.
//   leafOf(tone)        what a tree of this make and age is coloured: 0 blue and dark, a half green, 0.8 yellow, 0.92 bronze (new leaves), 0.97 grey (half bare)
//   standOf(world, ...) what grows here by the hectare and by the kilometre: dark tall wood on the ridges and along the water, pale wet forest with palms behind it, young growth where somebody cleared; and thin winding dark lines, creeks under the trees
export const LEAF_GLSL = /* glsl */`
vec3 leafOf(float t) {
  vec3 c = mix(vec3(0.50, 0.66, 0.66), vec3(0.74, 0.86, 0.72), smoothstep(0.0, 0.30, t)); c = mix(c, vec3(1.06, 1.05, 0.84), smoothstep(0.30, 0.62, t)); c = mix(c, vec3(1.42, 1.25, 0.76), smoothstep(0.62, 0.86, t));
  c = mix(c, vec3(1.52, 1.14, 0.84), smoothstep(0.86, 0.91, t)); return mix(c, vec3(1.75, 1.62, 1.70), smoothstep(0.91, 0.95, t)); }
// (n1: noise over 2,900 metres, n2: over 790, n3: over 330. x: how wet and pale, y: how dark and tall, z: a creek)
vec3 standOf(float n1, float n2, float n3) {
  float s = 0.44 * n1 + 0.36 * n2 + 0.20 * n3, old = smoothstep(0.52, 0.44, s), wet = smoothstep(0.53, 0.60, s), c = abs(0.55 * n1 + 0.45 * n2 - 0.50 + 0.10 * (n3 - 0.5)); return vec3(wet, old, smoothstep(0.0065, 0.0025, c)); }
vec3 standTint(vec3 s, float n3) { return mix(mix(vec3(1.0), vec3(1.34, 1.24, 0.98), s.x), vec3(0.62, 0.72, 0.78), s.y) * (0.86 + 0.28 * n3); }
`;
// the land's own words for the roof of trees (land-shader.js runs them in place of its own; what it asks for afterwards: leafy, lean5, roof, reach5)
const f = x => Number(x).toFixed(4), v3 = v => `vec3(${v.map(f).join(', ')})`;
export const roofWords = (leaf, colour, scale) => /* glsl */`
  vec3 leafy = vec3(0.0), lean5 = vec3(0.0); float roof = w[${leaf}], reach5 = 1.0;
  if (roof > 0.02) {
    // (from above; a wall of trees from its side, or the picture would run down it in streaks)
    vec2 p5 = p, x5 = goX, y5 = goY; if (flat1.y < 0.84) { bool east5 = abs(flat1.x) > abs(flat1.z); float d5 = 0.35, h5 = 1.1; p5 = east5 ? vec2(p.y, vWorld.y * h5 + p.x * d5) : vec2(p.x, vWorld.y * h5 + p.y * d5); x5 = east5 ? vec2(goX.y, goX3.y * h5 + goX.x * d5) : vec2(goX.x, goX3.y * h5 + goX.y * d5); y5 = east5 ? vec2(goY.y, goY3.y * h5 + goY.x * d5) : vec2(goY.x, goY3.y * h5 + goY.y * d5); }
    // (once at its own size and once larger and turned, taking turns by the hectare, so that no piece of it is seen to come again)
    const float s5 = ${f(scale)}; const mat2 t5 = mat2(0.81, 0.586, -0.586, 0.81) / 1.37;
    float n2 = vVeil.z, pick5 = smoothstep(0.46, 0.54, vSlow.y + 0.35 * (mid - 0.5)); vec4 c5 = vec4(0.0);
    if (pick5 < 1.0) c5 = textureGrad(uCrowns, p5 / s5, x5 * (0.80 / s5), y5 * (0.80 / s5)) * (1.0 - pick5); if (pick5 > 0.0) { vec4 d5 = textureGrad(uCrowns, t5 * p5 / s5, t5 * x5 * (0.80 / s5), t5 * y5 * (0.80 / s5)); d5.rg = (d5.rg - 0.5) * mat2(0.81, 0.586, -0.586, 0.81) + 0.5; c5 += d5 * pick5; }
    float deep5 = c5.b, tone5 = c5.a; vec2 n5 = (c5.rg - 0.498) * 2.0; vec3 stand5 = standOf(big, n2, mid);
    // (along the water the tall dark ones, and behind them)
    stand5.y = max(stand5.y, 0.8 * smoothstep(-150.0, -50.0, shoreM + 60.0 * (mid - 0.5)) * step(-126.0, shoreM)); stand5.z *= smoothstep(9.0, 2.0, metres) * step(shoreM, -40.0);
    float across5 = max(2.0 * min(length(goX), length(goY)), 0.35 * metres), far5 = smoothstep(1.2, 5.0, metres);
    leafy = ${v3(colour)} * leafOf(mix(tone5, 0.55, 0.35 * smoothstep(2.0, 9.0, metres))) * standTint(stand5, mid) * mix(vec3(1.0), vec3(0.50, 0.55, 0.60), stand5.z);
    // (light gets to the tops and not between them. From far off no single gap is seen, but the forest is as dark as they make it, and rough at every size: noise at a hundred and at forty metres takes over from the picture of leaves)
    float n5a = textureLod(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 117.0, max(0.0, log2(across5 * 128.0 / 117.0))).r - 0.5, n5b = 0.0, emb5 = 0.0;
    if (far5 > 0.0) { const mat2 e5 = mat2(0.39, 0.92, -0.92, 0.39) / 73.0; float l5b = max(0.0, log2(across5 * 128.0 / 73.0)); n5b = textureLod(uNoise, e5 * p + 0.3, l5b).g - 0.5; emb5 = n5b + 0.5 - textureLod(uNoise, e5 * (p + uSunAz * 7.0) + 0.3, l5b).g; }      // (a crown is a hump of this noise: lighter toward the light than behind)
    leafy *= mix(0.10 + 1.22 * deep5, 0.60 + 0.9 * (deep5 - 0.45), far5 * 0.6) * max(1.0 + 0.30 * (fine - 0.5) + n5a * (0.30 + 1.1 * far5) + n5b * 1.0 * far5 + emb5 * (1.2 + 2.4 * vVeil.x) * far5, 0.22);
    leafy *= mix(0.55, 1.0, smoothstep(420.0, 1150.0, dist));      // (near by the trees of scatter.js stand on it, and what is seen of it is what lies between them)
    leafy *= 1.0 - 0.52 * smoothstep(0.08, 0.28, 1.0 - flat1.y);      // (the side of a wall of trees: what is behind the leaves of those in front)
    leafy *= 1.0 - 0.5 * vBank * smoothstep(0.1, 0.4, 1.0 - flat1.y);
    // (how it faces: every crown its own way, and farther off heaps of crowns)
    float l5h = max(0.0, log2(across5 * 128.0 / 143.0)); vec2 ph5 = mat2(0.94, 0.34, -0.34, 0.94) * p / 143.0; vec2 heap5 = vec2(textureLod(uNoise, ph5 + 0.13, l5h).b, textureLod(uNoise, ph5 + 0.61, l5h).b) - 0.5; lean5 = vec3(n5.x * 0.80 + heap5.x * (0.4 + 1.1 * far5), 0.0, n5.y * 0.80 + heap5.y * (0.4 + 1.1 * far5)) * roof; reach5 = mix(1.0, smoothstep(0.08, 0.55, deep5) * 1.12, roof * (1.0 - 0.6 * far5)); reach5 *= 1.0 - 0.55 * roof * smoothstep(0.15, 0.5, 1.0 - flat1.y);      // (a wall of trees shades itself: with the sun low it stood there like a bank of clay)
  }`;
