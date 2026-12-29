// The colours of the forest of the Thousand Mouths, said once for the roof that is painted on the land (land-shader.js: a ground's `words`) and for the trees that stand out of it near by (scatter.js), so that the one goes over into the other (DELTA, round 37).
// Before that every crown was one green, one height and one size, to the horizon: broccoli, and a lawn from above.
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
    float deep5 = c5.b, tone5 = c5.a; vec2 n5 = (c5.rg - 0.498) * 2.0; vec4 stand5 = standOf(big, n2, mid, lies.b * smoothstep(0.10, 0.04, steep));
    // (along the water the tall dark ones, and behind them)
    stand5.y = max(stand5.y, 0.8 * smoothstep(-150.0, -50.0, shoreM + 60.0 * (mid - 0.5)) * step(-126.0, shoreM)); stand5.zw *= step(shoreM, -60.0); stand5.z *= smoothstep(16.0, 4.0, metres);
    float across5 = max(2.0 * min(length(goX), length(goY)), 0.35 * metres), far5 = smoothstep(1.2, 5.0, metres);
    leafy = ${v3(colour)} * leafOf(mix(tone5, 0.55, 0.35 * smoothstep(2.0, 9.0, metres))) * standTint(stand5, mid) * mix(vec3(1.0), vec3(0.50, 0.55, 0.60), stand5.z);
    // (light gets to the tops and not between them. From far off no single gap is seen, but the forest is as dark as they make it, and rough at every size: noise at a hundred and at forty metres takes over from the picture of leaves)
    float n5a = textureLod(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 117.0, max(0.0, log2(across5 * 128.0 / 117.0))).r - 0.5, n5b = 0.0, emb5 = 0.0;
    if (far5 > 0.0) { const mat2 e5 = mat2(0.39, 0.92, -0.92, 0.39) / 73.0; float l5b = max(0.0, log2(across5 * 128.0 / 73.0)); n5b = textureLod(uNoise, e5 * p + 0.3, l5b).g - 0.5; emb5 = n5b + 0.5 - textureLod(uNoise, e5 * (p + uSunAz * 7.0) + 0.3, l5b).g; }      // (a crown is a hump of this noise: lighter toward the light than behind)
    leafy *= mix(0.10 + 1.22 * deep5, 0.60 + 0.9 * (deep5 - 0.45), far5 * 0.6) * max(1.0 + 0.30 * (fine - 0.5) + n5a * (0.30 + 1.1 * far5) + n5b * 1.0 * far5 + emb5 * (1.2 + 2.4 * vVeil.x) * far5, 0.22);
    leafy *= mix(0.55, 1.0, smoothstep(420.0, 1150.0, dist));      // (near by the trees of scatter.js stand on it, and what is seen of it is what lies between them)
    { float side5 = smoothstep(0.08, 0.28, 1.0 - flat1.y); if (side5 > 0.0) { float a5 = shoreM > -40.0 && vBank > 0.01 ? textureLod(uNoise, p / 83.0 + 0.3, max(0.0, log2(metres * 128.0 / 83.0))).r - 0.5 : 0.0; leafy *= 1.0 - (0.34 - 0.24 * vBank) * side5; leafy *= mix(1.0, (0.55 + 0.95 * smoothstep(-4.0, -15.0, shoreM + 14.0 * a5)) * (1.0 + 2.6 * a5), side5 * vBank); } }      // (the side of a wall of trees: what is behind the leaves of those in front; along a river it is no slab: heads that lean out over the water with the light on them, and dark between and under them)
    // (how it faces: every crown its own way, and farther off heaps of crowns)
    float l5h = max(0.0, log2(across5 * 128.0 / 143.0)); vec2 ph5 = mat2(0.94, 0.34, -0.34, 0.94) * p / 143.0; vec2 heap5 = vec2(textureLod(uNoise, ph5 + 0.13, l5h).b, textureLod(uNoise, ph5 + 0.61, l5h).b) - 0.5; lean5 = vec3(n5.x * 0.80 + heap5.x * (0.4 + 1.1 * far5), 0.0, n5.y * 0.80 + heap5.y * (0.4 + 1.1 * far5)) * roof; reach5 = mix(1.0, smoothstep(0.08, 0.55, deep5) * 1.12, roof * (1.0 - 0.6 * far5)); reach5 *= 1.0 - (0.55 - 0.25 * vBank) * roof * smoothstep(0.15, 0.5, 1.0 - flat1.y);      // (a wall of trees shades itself: with the sun low it stood there like a bank of clay)
    // (an open bog: sedge and floating grass, and black pools that hold the sky)
    if (stand5.w > 0.0) { float pool5 = smoothstep(0.52, 0.60, 0.55 * mid + 0.45 * fine + 0.10 * (n2 - 0.5)), bog5 = stand5.w; leafy = mix(leafy, mix(mix(vec3(0.052, 0.058, 0.022), vec3(0.090, 0.084, 0.036), smoothstep(0.35, 0.65, fine)), vec3(0.012, 0.012, 0.009), pool5), bog5); lean5 *= 1.0 - bog5; reach5 = mix(reach5, 1.0, bog5); pond9 = bog5 * pool5; roof *= 1.0 - bog5; }
  }`;
// The rivers as they are from above (the land's own water, land-shader.js, has ripples, froth and mirror, all of them gone by 700 metres: from there it was beige paint). The current draws what it carries out into streaks a quarter of a mile long, pale and dark;
// along the inner banks lie shoals and bars of sand, drawn out the same way; and the wind roughens it in fields, darker, for they lean toward whoever looks
export const WATER_GLSL = /* glsl */`
  if (river > 0.01 && fallK < 0.4 && lies.a < 0.02) {
    // (how far across it a point lies is told by the picture of shores: lines that keep to the banks, wandering, drawn out along it. In the middle of a wide one, where that says nothing more, great slow swirls)
    float m8 = metres * 0.6, n8 = textureLod(uNoise, p / 570.0 + 0.21, 0.0).g, s8 = shoreM + 90.0 * (n8 - 0.5) + 30.0 * (mid - 0.5), t8 = dot(p, vec2(0.00052, 0.00037)); vec2 x8 = vec2(m8, 0.0), y8 = vec2(0.0, m8 * 0.0006);
    float a8 = textureGrad(uNoise, vec2(s8 / 410.0, t8), x8 / 410.0, y8).g - 0.5, b8 = textureGrad(uNoise, vec2(s8 / 131.0 + 0.4, t8 * 3.1), x8 / 131.0, y8 * 3.0).r - 0.5; { float mid8 = smoothstep(70.0, 118.0, shoreM); if (mid8 > 0.0) { vec2 q8 = p / 1150.0 + 0.06 * vec2(n8, mid); a8 = mix(a8, 0.8 * (textureLod(uNoise, q8, max(0.0, log2(metres * 128.0 / 1150.0))).r - 0.5), mid8); b8 = mix(b8, 0.8 * (textureLod(uNoise, q8.yx * 3.7, max(0.0, log2(metres * 128.0 / 310.0))).g - 0.5), mid8); } }
    float streak8 = smoothstep(-0.13, 0.13, a8 + 0.7 * b8 + 0.25 * (n8 - 0.5)), clear8 = 1.0 - 0.8 * clamp(foam9 * 3.0, 0.0, 1.0); alb *= mix(vec3(1.0), mix(vec3(0.70, 0.77, 0.86), vec3(1.26, 1.19, 1.06), streak8), river * clear8);
    // (shoals and bars: out from the bank as far as the river lays them down)
    float high8 = 3.4 * (n8 - 0.53) + 0.9 * a8 + 0.8 * b8 - shoreM / 95.0, off8 = smoothstep(2.0, 4.0, vWorld.y) * smoothstep(750.0, 950.0, distance(land, vec2(2700.0, 8780.0))) * smoothstep(-600.0, 600.0, land.x + 5200.0 - (land.y + 8800.0) * 0.175 + 9999.0 * step(land.y, -9000.0));      // (none in the town, none in the Black Water: it carries nothing)
    alb = mix(alb, vec3(0.170, 0.128, 0.074), river * off8 * 0.75 * smoothstep(-0.34, 0.0, high8));
    float sand8 = off8 * river * smoothstep(0.0, 0.03 + 0.01 * metres, high8); if (sand8 > 0.0) { alb = mix(alb, mix(vec3(0.120, 0.086, 0.052), vec3(0.262, 0.208, 0.134), smoothstep(0.05, 0.22, high8)) * (0.84 + 0.32 * fine), sand8); river *= 1.0 - sand8; N = normalize(mix(N, vec3(0.0, 1.0, 0.0), sand8)); gloss = max(gloss, sand8 * 0.5 * smoothstep(0.16, 0.0, high8)); }
    float wind8 = smoothstep(-0.10, 0.12, 0.6 * (textureLod(uNoise, p / 1300.0 + 0.7, 0.0).r - 0.5) + 0.35 * (mid - 0.5) + 0.25 * a8); rN = normalize(rN - vec3(rd.x, 0.0, rd.z) * 0.13 * wind8);
  }
`;
// The wall of the tableland and the teeth: lying beds, some hard and some eaten out from under them, so that ledges throw a shadow and carry green; great faces that came down lately, pale and rusty, beside old black ones; cracks where they will come down next;
// and from the ledges what the rains have drawn down. (Before that: streaks from the lip to the foot, evenly, a curtain)
export const CLIFF_GLSL = /* glsl */`
  if (rocky > 0.02 && steep > 0.25) { float turn7 = floor(atan(flat1.z, flat1.x) * 1.2732395 + 0.5) * 0.7853982, run7 = dot(p, vec2(-sin(turn7), cos(turn7))), tall7 = smoothstep(0.25, 0.55, steep) * min(rocky * 1.4, 1.0);
    float far7 = max(metres, 0.7 * fwidth(vWorld.y)), l7 = max(0.0, log2(far7 * 128.0 / 380.0)), big7 = textureLod(uNoise, vec2(run7, vWorld.y * 0.9) / 380.0 + 0.2, l7).r, y7 = vWorld.y + 46.0 * (textureLod(uNoise, vec2(run7 / 900.0, 0.37), 0.0).r - 0.5) + 9.0 * (mid - 0.5) + 2.0 * (fine - 0.5);
    float bed7 = textureGrad(uNoise, vec2(run7 / 1500.0, y7 / 210.0), vec2(far7 / 1500.0, 0.0), vec2(0.0, far7 / 210.0)).g, thin7 = textureGrad(uNoise, vec2(run7 / 420.0 + 0.4, y7 / 67.0), vec2(far7 / 420.0, 0.0), vec2(0.0, far7 / 67.0)).r, under7 = textureGrad(uNoise, vec2(run7 / 1500.0, (y7 + 5.0) / 210.0), vec2(far7 / 1500.0, 0.0), vec2(0.0, far7 / 210.0)).g;
    float ledge7 = clamp((bed7 - under7) * 9.0, -1.0, 1.0), seam7 = abs(textureGrad(uNoise, vec2(run7 / 370.0 + 0.10 * (mid - 0.5), vWorld.y / 1900.0), vec2(far7 / 370.0, 0.0), vec2(0.0, far7 / 1900.0)).r - 0.5);
    float wet7 = textureGrad(uNoise, vec2(run7 / 160.0, vWorld.y / 1500.0), vec2(far7 / 160.0, 0.0), vec2(0.0, far7 / 1500.0)).g;
    vec3 face7 = mix(vec3(0.50, 0.51, 0.50), vec3(0.96, 0.86, 0.68), smoothstep(0.44, 0.60, 0.75 * big7 + 0.25 * bed7)); face7 *= 0.62 + 0.62 * smoothstep(0.38, 0.60, 0.55 * bed7 + 0.45 * thin7); face7 *= 1.0 - 0.45 * max(ledge7, 0.0); face7 *= 1.0 - 0.55 * smoothstep(0.012 + 0.0012 * far7, 0.0, seam7);
    face7 *= mix(vec3(1.0), vec3(0.42, 0.42, 0.44), smoothstep(0.54, 0.66, wet7 + 0.10 * (big7 - 0.5)) * smoothstep(0.62, 0.42, big7)); alb *= mix(vec3(1.0), face7, tall7);
    float green7 = tall7 * smoothstep(0.52, 0.66, 0.42 * thin7 + 0.30 * fine + 0.30 * mid + 0.16 * max(-ledge7, 0.0) + 0.10 * (1.0 - big7)); alb = mix(alb, vec3(0.030, 0.042, 0.016) * (0.6 + 0.8 * fine), 0.92 * green7); N = normalize(N + vec3(0.0, 0.55 * ledge7 * -tall7, 0.0)); }
`;
// (and near by it is water and not a field of clay: the small waves, steep on one side, hold the sky above him or the bright one behind, and here and there the sun)
export const GLITTER_GLSL = /* glsl */`
  if (river > 0.02 && metres < 2.6 && fallK < 0.4) { float l7 = max(0.0, log2(metres * 128.0 / 11.0)), k7 = 1.0 - smoothstep(0.8, 2.6, metres); vec2 w7 = textureLod(uNoise, p / 11.0 + run0 * uTime * 0.05 + 0.02 * uTime, l7).rg + textureLod(uNoise, p.yx / 4.7 - 0.05 * uTime, l7 + 1.2).gr - 1.0; w7 += 0.8 * (textureLod(uNoise, p / 37.0 + 0.03 * uTime, max(0.0, l7 - 1.7)).rg - 0.5);
    vec3 n7 = normalize(rN + vec3(w7.x, 0.0, w7.y) * 0.42), r7 = reflect(rd, n7); r7.y = abs(r7.y) + 0.01; float g7 = 1.0 - clamp(dot(-rd, n7), 0.0, 1.0), f7 = 0.02 + 0.9 * g7 * g7 * g7 * g7 * g7, g8 = 1.0 - clamp(dot(-rd, rN), 0.0, 1.0), f8 = 0.02 + 0.9 * g8 * g8 * g8 * g8 * g8;
    col += k7 * river * (1.0 - clamp(foam9, 0.0, 1.0)) * ((f7 - f8) * skyAt(normalize(r7)) * 0.9 + sunE * sun * (1.0 - night9) * 0.05 * pow(max(dot(normalize(r7), uSunDir), 0.0), 60.0)); col = max(col, vec3(0.0)); }
`;
