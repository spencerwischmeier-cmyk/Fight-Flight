// How each named ace is known at a glance (round 18): over his one dark colour (the `paint` of his duel) a second one, laid on in a pattern nobody
// else has. It is drawn in the shader of the close shape (src/friend-shape.js) from where a point is on the aircraft, so it fits all twenty kinds; wear, seams
// and soot come through it. A new ace needs a line in LIVERY; one without gets a pale fin.        pattern, second colour (as a screen has it), third (the nose; or none)
//   1 tips    ends of the wings and the fins            2 spine   a stripe down the back, and the fins
//   3 bars    two broad bands across each wing          4 burnt   from the tail forward, a ragged edge
//   5 flint   chipped from the nose back, and the tips  6 check   fins and outer wings in squares
//   7 pike    slanting bars along the flanks and wings  8 thimble rows of small round dabs
//   9 rime    frost: the outer wings from their tips inward and the fins, broken into needles
//  10 clinker embers: soot, and cracks in it that glow, toward the tips of the wings and fins and round the tail
import * as THREE from 'three';
export const LIVERY = {
  Flint: [5, '#a9b6bd'], Tinder: [4, '#1b1816'], Sexton: [2, '#cfc6ae'], Bellwether: [3, '#23211e'], Gannet: [1, '#1c1d20', '#b98a3a'], Pike: [7, '#7d9089'], Mortar: [6, '#b3a994'], Thimble: [8, '#8f919c'], Rime: [9, '#7fa6bf'], Clinker: [10, '#b8340c'], Jaybird: [7, '#1f6fd6', '#1f6fd6'], 'Her brother': [7, '#23262c', '#23262c'],
};
const SKIN = [0.265, 0.31, 0.37];          // (what the shapes' friendly paint was: src/duels.js divides by it)
const PLAIN = [2, '#b8b4a8'], _c = new THREE.Color();
const light = hex => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
// His colour as the fight carries it about (src/duels.js: e.tint), with the rest riding on it, so that the replay and whoever copies it have it too.
export function livery(name, tint) { const [k, two, nose] = LIVERY[name] ?? PLAIN; tint.coat = [...light(two), k + (nose ? 0.5 : 0)]; tint.nose = light(nose ?? two);
  // (and his own colour as service paint is, not as a tin of enamel: a third of the way to a grey as dark)
  const c = tint.map((t, i) => t * SKIN[i]), grey = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, lift = Math.max(1, 0.058 / grey); c.forEach((v, i) => { tint[i] = lift * (v + (grey - v) * 0.34) / SKIN[i]; });          // (and never darker than a tyre: at a hundred metres that is only a hole in the sky)
   return tint; }

export const COAT_PARS = /* glsl */`
flat varying vec4 vCoat; flat varying vec3 vCoatNose; uniform vec4 uSpan;      // (uSpan: half the wing, the nose's z, the tail's z, where the fins' caps begin)
float worn2(vec2 p) { return texture2D(uGrit, p).r - 0.5; }
// how much of the second colour is on this point (x), and of the nose's own (y)
vec2 coated(vec3 p, vec3 n, float px) {
  float k = floor(vCoat.w), x = abs(p.x), X = x / uSpan.x, len0 = uSpan.z - uSpan.y, Z = (p.z - uSpan.y) / len0, side = step(0.5, abs(n.x)), fin = side * step(uSpan.w - 1.35, p.y) * step(0.45, Z), rag = worn2(p.xz * 0.11 + 0.2) * 1.6 + worn2(p.xz * 0.5) * 0.35, m = 0.0, e = px * 0.7 + 0.012;
  if (k < 1.5) m = max(smoothstep(-e, e, x - uSpan.x * 0.80), side * smoothstep(-e, e, p.y - uSpan.w) * step(0.5, Z));
  else if (k < 2.5) m = max(smoothstep(e, -e, x - 0.30 - 0.16 * Z) * step(0.0, n.y) * smoothstep(-e, e, p.z - uSpan.y - len0 * 0.30), fin);
  else if (k < 3.5) { float d = x - uSpan.x * 0.70 + (p.z - uSpan.y - len0 * 0.62) * 0.18; m = smoothstep(-e, e, 0.34 - abs(abs(d) - 0.56)) * step(1.0, x) * step(0.4, abs(n.y)); m = max(m, fin * smoothstep(-e, e, 0.16 - abs(abs(p.y - uSpan.w + 0.05) - 0.28))); }
  else if (k < 4.5) m = smoothstep(-e, e, Z - 0.60 + rag * 0.16 - 0.05 * X);
  else if (k < 5.5) { float chip = abs(fract(atan(p.y, p.x) * 1.6 + p.z * 0.35) - 0.5) + abs(fract(p.x * 0.55 + 0.25) - 0.5); m = max(smoothstep(e, -e, Z - 0.21 - 0.13 * chip - rag * 0.03), smoothstep(-e, e, x - uSpan.x * 0.86 + rag * 0.5)); m = max(m, side * smoothstep(-e, e, p.y - uSpan.w + rag * 0.4) * step(0.5, Z)); }
  else if (k < 6.5) { vec2 q = side > 0.5 ? p.yz : p.xz, g = abs(fract(q / 0.76) - 0.5); float s = clamp((g.x - 0.25) / (e * 1.6), -1.0, 1.0) * clamp((g.y - 0.25) / (e * 1.6), -1.0, 1.0); m = (0.5 + 0.5 * s) * max(fin * step(uSpan.w - 0.9, p.y), step(0.80, X) * step(0.4, abs(n.y))); }
  else if (k < 7.5) { float w = fract((p.z + x * 0.55 + rag * 0.5) / 1.7); float slim = 0.20 - 0.17 * smoothstep(0.10, 0.62, X) - 0.05 * rag; m = smoothstep(-e, e, slim - abs(w - 0.5)) * step(0.22, Z) * step(Z, 0.90) * step(0.0, n.y + 0.35); m = max(m, fin * smoothstep(-e, e, p.y - uSpan.w)); }
  else if (k > 9.5) {      // (embers: thin cracks where two broad noises cross, wider toward the ends)
    // cracks in soot: the borders of cells as cooled lava has them, thin, wider and more of them toward the tips and the tail
    vec2 q10 = (side > 0.5 ? p.zy : p.xz) * 1.7 + rag * 0.6, c10 = floor(q10), f10 = fract(q10); float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g10 = vec2(float(i), float(j)), o10 = fract(sin(vec2(dot(c10 + g10, vec2(127.1, 311.7)), dot(c10 + g10, vec2(269.5, 183.3)))) * 43758.5453), r10 = g10 + o10 - f10; float dd = dot(r10, r10); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
    float gap10 = sqrt(d2) - sqrt(d1), at10 = max(max(smoothstep(0.62, 1.0, X), smoothstep(0.82, 1.02, Z)), fin * smoothstep(-0.6, 0.3, p.y - uSpan.w)), w10 = 0.010 + 0.030 * at10 * at10 + px * 0.45;
    m = (1.0 - smoothstep(w10 * 0.35, w10, gap10)) * smoothstep(0.05, 0.7, at10) * smoothstep(-0.10, 0.12, worn2(p.xz * 0.17 + p.y * 0.3 + 0.7)); m = max(m, 0.55 * smoothstep(0.990 - e * 0.04, 1.0, X)); }
  else if (k > 8.5) {      // (icicles from the tip inward, each as long as chance has it, a fine fringe between them)
    float z9 = p.z + rag * 0.22, a9 = z9 * 1.15, b9 = z9 * 3.1 + 0.3, long9 = fract(sin(floor(a9) * 12.99 + 4.1) * 437.5), fine9 = fract(sin(floor(b9) * 7.31 + 1.7) * 215.3), in9 = (1.0 - 2.0 * abs(fract(a9) - 0.5)) * (0.06 + 0.24 * long9) + (1.0 - 2.0 * abs(fract(b9) - 0.5)) * 0.07 * fine9 + rag * 0.05;
    m = max(smoothstep(-e, e, (X - 0.90 + in9) * uSpan.x) * step(0.3, abs(n.y)), fin * smoothstep(-e, e, p.y - uSpan.w + 0.10 + in9 * 3.0)); }
  else { vec2 q = (side > 0.5 ? p.yz : p.xz) / 0.44; q.x += 0.5 * mod(floor(q.y), 2.0); m = smoothstep(e * 1.6, -e * 1.6, length(fract(q) - 0.5) - 0.22) * max(fin, step(0.66, X)) ; }
  return vec2(m, step(0.4, fract(vCoat.w)) * smoothstep(e, -e, Z - 0.17 + rag * 0.02));
}`;
// (around PAINT_COLOR: `coat0` is the paint before it was worn)
export const COAT_LAY = /* glsl */`
if (vFoe > 0.5 && vCoat.w > 0.9 && glassy < 0.5 && bare < 0.5) {
  vec2 on2 = coated(vBody.xyz, normalize(vSide), px); float left2 = 0.80 + 0.20 * smoothstep(-0.16, 0.06, worn2(vBody.xz * 0.31 + vBody.y * 0.2));      // (rubbed through in places)
  float worn3 = dot(diffuseColor.rgb, vec3(0.333)) / max(dot(coat0, vec3(0.333)), 0.004); worn3 = mix(worn3, 1.0, 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, vCoat.rgb * 0.80 * worn3, on2.x * left2); diffuseColor.rgb = mix(diffuseColor.rgb, vCoatNose * 0.80 * worn3, on2.y * left2);
  if (vCoat.w > 9.5) totalEmissiveRadiance += vec3(2.1, 0.36, 0.03) * on2.x * left2;      // (Clinker's edges glow by themselves)
}`;
