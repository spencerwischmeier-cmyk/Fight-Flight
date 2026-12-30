// How the Bellows is drawn: one mesh for all that is solid, one for what is lace (lattice, chains, tarpaulins: holes cut by the shader), and the scales of its lungs as instances of one plate; five draws near by with its scaffolding, two far off.
// Every corner knows what it is made of (`aLook.x`: src/bellows-shape.js) and which bone it rides on; the chip bends the neck, opens the jaws and lifts the scales. What it is made of is worked out where it is looked at: no pictures but the game's own noise.
// Its light is the lava's it stands in, from below; its own fire shows in every seam, and climbs the neck before it fires.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { PART_SLOTS } from './fortress-look.js';
import { BONES, B, LUNGAT, LUNG, FIRST_LUNG, RINGS, platesOf, buildPlate, bellowsSteps, buildScaffold, makeBones } from './bellows-shape.js';

const HOT = `
  // iron at a heat, 0 cold, 1 as it is poured, 1.5 white
  vec3 hot9(float t) { t = max(t, 0.0); return vec3(3.4 * pow(t, 1.7), 0.95 * pow(t, 3.2), 0.30 * pow(t, 5.5)); }
  float rnd9(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
const VERT = `#include <common>
  attribute vec4 aLook; attribute vec3 aWho; uniform vec4 uBone[${BONES * 3}]; uniform float uLife[${PART_SLOTS}]; uniform vec4 uLung[4]; uniform vec4 uGlow; uniform vec4 uFall;
  varying vec4 vLook; varying vec3 vWho; varying vec3 vOwn; varying float vLit9;
  #ifdef PLATES
    attribute vec4 iA, iB, iC, iL;
    const vec3 MID9[4] = vec3[4](${LUNGAT.map(L => `vec3(${L.x.toFixed(2)}, ${LUNG.y.toFixed(2)}, ${L.z.toFixed(2)})`).join(', ')});
  #endif`;
// where a corner is, and how it looks (its normal is asked for first, so both are worked out there)
const PLACE = `vec3 own9, face9; vWho = aWho; vLook = aLook; vLit9 = 1.0;
  #ifdef PLATES
  { int k = int(iL.x + 0.5); vec4 L = uLung[k]; float r = iL.z, row = iL.y; vec3 X = vec3(iA.x, iB.x, iC.x), Y = vec3(iA.y, iB.y, iC.y), Z = vec3(iA.z, iB.z, iC.z), at = vec3(iA.w, iB.w, iC.w); float sx = length(X), sy = length(Y); X /= sx; Y /= sy;
    float open = clamp(L.x * 1.22 - 0.22 * abs(row - 0.45) - 0.06 * r, 0.0, 1.5), th = 0.05 + open * 0.66 + L.x * 0.05 * sin(uGlow.w * 9.0 + r * 40.0) , tw = 0.0, big = 1.0; vec3 p = vec3(position.x * sx, position.y * sy, position.z), n = vec3(normal.x / sx * 60.0, normal.y, normal.z);
    vec3 out9 = normalize(at - MID9[k]); at += out9 * (15.0 * L.x);
    if (L.z >= 0.0) {          // (it has burst: three in four of its scales are blown off, the rest hang)
      if (r < 0.80) { float t = L.z - r * 0.32; if (t > 0.0) { at += out9 * (70.0 + 150.0 * r) * t + vec3(0.0, 46.0 * t * (0.4 + r) - 21.0 * t * t, 0.0); th += t * (1.4 + 4.0 * r); tw = t * (r * 7.0 - 3.0); big = 1.0 - smoothstep(4.2, 5.2, t); if (at.y < -20.0) big = 0.0; } }
      else { th = 0.75 + 0.9 * (r - 0.80) * 5.0; tw = (r - 0.9) * 5.0; } if (L.w > 0.5 && r < 0.50) big = 0.0; vLit9 = 0.55; }
    float c = cos(th), s = sin(-th); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); c = cos(tw); s = sin(tw); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p *= big;
    own9 = at + X * p.x + Y * p.y + Z * p.z; face9 = normalize(X * n.x + Y * n.y + Z * n.z); vWho = vec3(0.0, float(k) + ${(FIRST_LUNG + 1).toFixed(1)}, float(k)); vLook.w *= mix(1.0, 0.55, 0.0); vOwn = vec3(position.x * sx, position.y * sy, r * 91.0); vLit9 *= 0.85 + 0.3 * r; vLook.x = aLook.x; if (aLook.x > 10.5 && aLook.x < 11.5) vWho.z = float(k);
  }
  #else
  { int i = int(aWho.x + 0.5) * 3; vec4 p = vec4(position, 1.0); own9 = vec3(dot(uBone[i], p), dot(uBone[i + 1], p), dot(uBone[i + 2], p)); face9 = vec3(dot(uBone[i].xyz, normal), dot(uBone[i + 1].xyz, normal), dot(uBone[i + 2].xyz, normal)); vOwn = position;
    #ifdef SCAFFOLD
      float t = uFall.x - aWho.y * uFall.y; if (t > 0.0) { vec2 o = normalize(position.xz + 0.01); float k = min(t, 9.0); own9.y -= 8.5 * k * k; own9.xz += o * (5.0 * k * k * (0.4 + aWho.y)); float a = 0.05 * k * k, c = cos(a), s = sin(a), h = position.y - 330.0; own9.xz += o * h * s * 0.8; own9.y -= h * (1.0 - c) * 0.8; }
    #else
      if (aLook.x > 1.5 && aLook.x < 2.5) { vec4 L = uLung[int(aWho.z + 0.5)]; own9 += normal * (15.0 * L.x + 3.0 * L.x * sin(uGlow.w * 7.0 + position.y * 0.05)) * (L.z >= 0.0 ? 0.0 : 1.0); if (L.z >= 0.0) own9 -= normal * min(L.z * 60.0, 34.0) * (0.5 + 0.5 * sin(position.y * 0.09) * sin(position.x * 0.11)); }
    #endif
  }
  #endif
  objectNormal = face9;`;
const FRAG = `
  vec3 glow9 = vec3(0.0); float rough9 = 0.62, up9 = 0.0, bare9 = 0.0;
  { int kind = int(vLook.x + 0.5); vec2 uv = vLook.yz; float pm = max(length(dFdx(vOwn)), length(dFdy(vOwn))) + 1e-4, ex = vWho.z, now = uGlow.w; int tag = int(vWho.y + 0.5);
    #ifdef SCAFFOLD
      tag = 0; if (uFall.x > 0.0 && vFarWorld.y < uFloor.x) discard;
    #endif
    float life = tag > 0 ? uLife[tag] : 1.0; vec4 a = texture2D(uGrit, uv * 0.0061 + vOwn.zx * 0.0017 + 0.3), b = texture2D(uGrit, uv * 0.037 + 0.6), c = texture2D(uGrit, uv * 0.19 + 0.1), d = texture2D(uGrit, vec2(uv.x * 0.031, uv.y * 0.0042) + 0.2);
    vec3 iron = vec3(0.034, 0.033, 0.034) * (0.55 + 0.95 * a.r) * (0.75 + 0.5 * c.g);
    if (kind == 0 || kind == 8 || kind == 6) {
      // plates riveted over plates, rust under every ledge, soot drawn down; no two alike
      float row = floor(uv.y / 7.4), cx = uv.x / 11.8 + rnd9(vec2(row, 3.1)); vec2 cell = vec2(cx, uv.y / 7.4), id = floor(cell), q = fract(cell), e = min(q, 1.0 - q) * vec2(11.8, 7.4); float edge = min(e.x, e.y), near = 1.0 - smoothstep(0.5, 2.2, pm), one = rnd9(id);
      iron *= 0.72 + 0.62 * one; iron *= 1.0 - 0.72 * near * (1.0 - smoothstep(0.10, 0.22 + pm, edge)); iron *= 1.0 + 0.55 * near * smoothstep(0.22, 0.34, edge) * (1.0 - smoothstep(0.4, 0.62 + pm, edge));
      vec2 rv = vec2(e.x < e.y ? uv.y : uv.x, edge - 0.72); rv.x = (fract(rv.x / 1.18) - 0.5) * 1.18; float bolt = (1.0 - smoothstep(0.17, 0.26 + pm, length(rv))) * (1.0 - smoothstep(0.12, 0.42, pm)); iron *= 1.0 + 1.6 * bolt;
      float rust = smoothstep(0.52, 0.74, d.g * 0.55 + b.r * 0.45); iron = mix(iron, vec3(0.074, 0.030, 0.016) * (0.5 + 0.9 * c.r), 0.55 * rust); iron *= 1.0 - 0.55 * smoothstep(0.48, 0.75, d.r); bare9 = 1.0; rough9 = 0.50 + 0.3 * rust;
    }
    if (kind == 13) {
      // a scale: forged, a rib down its middle, its lower edge worn bright and blued by the heat behind it
      float s = uv.x, v = uv.y, rim = max(abs(s) * 2.0, v * v), n = b.r * 0.5 + c.g * 0.5; iron *= 1.25 * (0.6 + 0.55 * n); iron *= 1.0 - 0.5 * smoothstep(0.35, 0.0, v); float rib = 1.0 - smoothstep(0.010, 0.030, abs(abs(s) - 0.19)); iron *= 1.0 - 0.45 * rib;
      vec2 g = vOwn.xy; float seam = 1.0 - smoothstep(0.25, 0.55 + pm, abs(fract(g.y / 15.0) - 0.5) * 15.0 - 7.0 + 0.6), bolt = (1.0 - smoothstep(0.55, 0.85 + pm, length(vec2((fract(g.x / 4.6) - 0.5) * 4.6, (fract(g.y / 15.0) - 0.5) * 15.0 - 5.2)))) * (1.0 - smoothstep(0.8, 1.8, pm)); iron *= 1.0 + 0.9 * bolt; iron *= 1.0 - 0.35 * seam * (1.0 - smoothstep(0.8, 2.4, pm));
      float blue = smoothstep(0.42, 0.78, v + 0.22 * (n - 0.5)), straw = smoothstep(0.70, 0.95, v + 0.18 * (n - 0.5)); iron = mix(iron, vec3(0.030, 0.034, 0.060) * (0.6 + n), 0.65 * blue); iron = mix(iron, vec3(0.110, 0.062, 0.026) * (0.6 + n), 0.55 * straw); iron += vec3(0.085, 0.075, 0.066) * smoothstep(0.90, 0.99, rim) * (0.4 + 0.9 * c.r);
      #ifdef PLATES
        vec4 L = uLung[int(ex + 0.5)]; float o = L.z < 0.0 ? L.y : 0.25 * exp(-L.z * 0.05); glow9 += hot9(0.62 * o * smoothstep(0.78, 1.0, v + 0.06 * (n - 0.5)) + 0.30 * o * (1.0 - smoothstep(0.0, 0.10, v)));
      #else
        vec4 L = uLung[int(ex + 0.5)]; float o = L.z < 0.0 ? L.x : 0.3; glow9 += hot9(0.85 * o) * smoothstep(0.80, 0.98, rim);
      #endif
      bare9 = 1.0; rough9 = 0.40 + 0.25 * n; iron *= vLit9;
    } else if (kind == 1) {
      // the crucible: a black crust, and the fire that stands behind it in its cracks
      float n = a.r + 0.35 * (b.g - 0.5), w = abs(texture2D(uGrit, uv * 0.0105 + 0.13 * vec2(b.r, b.g)).r - 0.5), w2 = abs(texture2D(uGrit, uv * 0.031 + 0.4).g - 0.5), crack = (1.0 - smoothstep(0.0, 0.055, w)) + 0.45 * (1.0 - smoothstep(0.0, 0.035, w2)), heat = uHeat.x * (0.75 + 0.35 * sin(now * 0.9 + a.g * 9.0));
      iron = vec3(0.022, 0.017, 0.015) * (0.5 + 1.2 * n); glow9 += hot9((0.62 + 0.55 * heat) * clamp(crack, 0.0, 1.2)) + hot9(0.30 + 0.35 * heat) * smoothstep(0.55, 0.75, n) * 0.5; rough9 = 0.95;
    } else if (kind == 2) {
      // the skin of a lung: thin, tight, the fire moving behind it; veins that are darker
      vec4 L = uLung[int(ex + 0.5)]; float burst = step(0.0, L.z), beat = 0.5 + 0.5 * sin(now * 5.0 - uv.y * 0.035), v1 = abs(texture2D(uGrit, uv * vec2(0.0075, 0.0055) + vec2(0.0, -now * 0.006)).r - 0.5), v2 = abs(texture2D(uGrit, uv * 0.021 + 0.5).g - 0.5), vein = (1.0 - smoothstep(0.0, 0.05, v1)) * 0.75 + (1.0 - smoothstep(0.0, 0.04, v2)) * 0.4;
      float t = mix(0.34 + 0.40 * L.y + 0.07 * L.x * beat, 0.62 * exp(-L.z * 0.03) * smoothstep(0.42, 0.66, a.g), burst); iron = vec3(0.05, 0.018, 0.012); float rib9 = smoothstep(0.30, 0.05, abs(fract(uv.x / 104.0 + 0.25) - 0.5)); glow9 += hot9(t * (1.0 - 0.55 * clamp(vein, 0.0, 1.0)) * (0.55 + 0.85 * a.r) * (1.0 - 0.35 * rib9)) * 0.85 + hot9(1.25) * burst * exp(-L.z * 1.5) * (0.4 + 0.8 * a.r) + hot9(0.62 * (0.7 + 0.3 * beat)) * burst * smoothstep(0.60, 0.74, b.g * 0.6 + a.r * 0.4) * exp(-L.z * 0.02); rough9 = 0.8;
    } else if (kind == 4) {
      // a wall with people behind it
      vec2 w = uv / vec2(3.1, 4.6), i = floor(w), q = (fract(w) - 0.5) * vec2(3.1, 4.6); float room = rnd9(i + 7.0), burns = step(0.44, room) * step(0.22, rnd9(vec2(i.y, 5.0))), dq = max(abs(q.x) - 0.72, max(-1.3 - q.y, q.y > 0.6 ? length(vec2(q.x, q.y - 0.6)) - 0.72 : -9.0)), pane = clamp(0.5 - dq / (pm + 0.02), 0.0, 1.0), far = smoothstep(0.7, 2.4, pm);
      iron *= 1.2; glow9 += mix(vec3(1.0, 0.46, 0.14), vec3(1.0, 0.72, 0.40), fract(room * 9.0)) * mix(pane * burns * (0.5 + 1.3 * fract(room * 31.0)), 0.045, far) * uLights * 1.6; iron = mix(iron, vec3(0.008), pane * (1.0 - far)); bare9 = 1.0;
    } else if (kind == 5) {
      // slag: it runs, brightest in its middle, dark scum on it
      float y = uv.y - now * 17.0, n = texture2D(uGrit, vec2(uv.x * 0.09 + ex, y * 0.011)).r, m = texture2D(uGrit, vec2(uv.x * 0.31 + ex, y * 0.027 + 0.4)).g, side = 1.0 - smoothstep(0.55, 1.0, abs(uv.x)); if (side * (0.7 + 0.6 * m) < 0.12) discard;
      iron = vec3(0.02); glow9 += hot9(0.30 + 0.62 * side * smoothstep(0.36, 0.66, n * 0.6 + m * 0.4)); rough9 = 0.9;
    } else if (kind == 7) {
      // the throat: rings of iron that have been white hot a thousand times
      float deep = 1.0 - ex, n = b.r * 0.6 + c.g * 0.4; bool jaw = vWho.x > ${(B.jaw - 0.5).toFixed(1)} && vWho.x < ${(B.crane - 0.5).toFixed(1)}; iron = mix(vec3(0.030, 0.026, 0.025), vec3(0.10, 0.045, 0.02), n) * 1.1; float rib7 = smoothstep(0.42, 0.10, abs(fract((vOwn.y + 4.0) / 20.0) - 0.68)); float t = uHeat.y * (0.16 + 0.40 * deep) * (0.35 + 1.0 * n) * (1.0 - 0.6 * rib7) + 0.9 * uGlow.y * exp(-pow((ex * 0.31 + 0.69 - uGlow.x) / 0.10, 2.0)); if (jaw) { float v = uv.y / 92.0, ridge = smoothstep(0.34, 0.12, abs(fract(uv.y / 9.5) - 0.5)), mid = smoothstep(7.0, 2.0, abs(uv.x)); t = (0.22 + 0.55 * uHeat.y) * pow(1.0 - clamp(v, 0.0, 1.0), 2.2) * (0.25 + 1.05 * n) * (1.0 - 0.55 * ridge) + 0.16 * uHeat.y * mid * (1.0 - v); iron = vec3(0.036, 0.031, 0.030) * (0.5 + n) * (1.0 + 0.8 * ridge) * (0.55 + 0.45 * step(0.02, abs(fract(uv.y / 9.5) - 0.5))); bare9 = 1.0; }
      glow9 += hot9(t) * (0.8 + 0.3 * sin(now * 3.0 + deep * 9.0)); rough9 = 0.55;
    } else if (kind == 11) {
      #ifdef PLATES
        vec4 L = uLung[int(ex + 0.5)]; glow9 += hot9((L.z < 0.0 ? 0.16 + 0.44 * L.y : 0.10) * (0.35 + 0.95 * b.r) * (0.55 + 0.6 * smoothstep(1.0, 0.2, abs(uv.y - 0.5) * 2.0))); iron = vec3(0.03);
      #else
        glow9 += hot9(0.55 + 0.75 * max(uHeat.x, uHeat.y * step(0.4, ex)) + 0.3 * (b.r - 0.5)); iron = vec3(0.02);
      #endif
    } else if (kind == 12) {
      // what it was built round: a coal that has burned since before there were islands. A dark cap of crust floats on it and always turns to the air that comes in: to whoever is before it
      vec3 p = normalize(vOwn); float cap = acos(clamp(p.z, -1.0, 1.0)), ang = atan(p.y, p.x); vec4 g = texture2D(uGrit, vec2(ang * 0.32, cap * 0.35 - now * 0.012)), g2 = texture2D(uGrit, p.xy * 0.45 + now * 0.01), g3 = texture2D(uGrit, vec2(ang * 1.1, cap * 0.16 + 0.3));
      float beat = uHeat.z, edge = 0.60 - 0.13 * beat + 0.06 * (g3.r - 0.5), lid = 1.0 - smoothstep(edge - 0.03, edge + 0.03, cap), rays = smoothstep(0.34, 0.66, g3.r * 0.65 + g.g * 0.35), t = mix(0.70 + 0.30 * beat, 1.20 + 0.15 * beat, smoothstep(0.62, 1.30, cap)) * (0.62 + 0.52 * mix(1.0, rays, 1.0 - smoothstep(0.75, 1.3, cap)));
      float crack = 1.0 - smoothstep(0.0, 0.045, abs(g2.r - 0.5)); glow9 += mix(hot9(t) * (0.55 + 0.7 * beat) , hot9(0.18 + 0.62 * crack * (0.4 + 0.6 * beat)), lid) + hot9(1.25) * 0.9 * exp(-pow((cap - edge - 0.02) / 0.035, 2.0)); iron = vec3(0.0); rough9 = 1.0; if (life > 1.0) glow9 += vec3(2.5, 1.8, 1.0) * (life - 1.0);
    }
    if (kind == 8) { glow9 += vec3(1.0, 0.62, 0.28) * uLights * (0.95 + 0.6 * sin(now * 1.7 + ex * 40.0) * step(0.9, fract(ex * 7.7))); }
    if (kind == 6) { iron *= 1.4; float t = uGlow.z * (1.0 - 0.8 * ex) + uGlow.y * exp(-pow((ex - uGlow.x) / 0.085, 2.0)) + 0.55 * uGlow.y * step(ex, uGlow.x) * exp(-(uGlow.x - ex) * 2.2); glow9 += hot9(1.15 * t * (0.8 + 0.3 * b.r)); }
    // (the neck: what climbs in it shows through its plates as well, and has left its colors on them)
    if (kind == 0 && vWho.x > 0.5 && vWho.x < ${(B.crane - 0.5).toFixed(1)}) { float t = uGlow.y * exp(-pow((ex - uGlow.x) / 0.10, 2.0)), e9 = smoothstep(0.55, 0.85, b.g + 0.3 * (c.r - 0.5)); glow9 += hot9(0.70 * t * (0.55 + 0.7 * a.g)) + hot9(0.95 * t) * e9 * 0.6; float w = smoothstep(0.35, 1.0, ex); iron = mix(iron, iron * vec3(0.95, 0.92, 1.45) + vec3(0.006, 0.004, 0.016), 0.7 * w * smoothstep(0.4, 0.6, d.b)); iron = mix(iron, iron * vec3(2.0, 1.35, 0.75), 0.7 * w * smoothstep(0.62, 0.8, d.g)); }
    #ifdef LACE
      if (kind == 3) {
        // lattice: four edges, bars across, and one cross in each field
        float w = max(ex, 1.0), x = uv.x * w, y = mod(uv.y, w) , t = max(0.055 * w + 0.12, 0.62 * pm), k = min(x, w - x) - t * 1.25, q = min(y, w - y) - t * 0.8, z = min(abs(x - y), abs(x - (w - y))) * 0.707 - t * 0.7; if (min(k, min(q, z)) > 0.0) discard; iron *= k < 0.0 ? 1.15 : 0.8; bare9 = 1.0;
      } else if (kind == 9) {
        float y = fract(uv.y / 5.4), x = abs(uv.x - 0.5) * 2.0, link = abs(length(vec2(x, (y - 0.5) * 2.1)) - 0.72); if (link > max(0.27, 0.5 * pm) && abs(y - 0.5) < 0.42) discard; iron *= 0.9; bare9 = 1.0;
      } else if (kind == 10) {
        // a tarpaulin: tied at its top, torn at its foot, somebody's lamp behind it here and there
        float n = b.r + 0.6 * (c.g - 0.5), foot = uv.y / 170.0; if (n * 0.5 + foot > 1.02 + 0.25 * rnd9(vec2(floor(uv.x / 9.0), ex))) discard; float fold = 0.5 + 0.5 * sin(uv.x * 0.42 + 3.0 * a.g * 6.0); iron = vec3(0.060, 0.052, 0.044) * (0.45 + 0.75 * fold) * (0.6 + 0.8 * a.r); iron *= 1.0 - 0.6 * (1.0 - smoothstep(0.2, 0.5, abs(fract(uv.x / 14.0) - 0.5) * 14.0)); glow9 += hot9(0.30) * smoothstep(0.55, 0.8, a.b) * 0.35 * uHeat.w; rough9 = 1.0;
      }
    #endif
    iron *= vLook.w * mix(1.0, vLit9, 0.0); if (life < 0.5) { iron *= 0.35; if (kind != 2 && kind != 13 && kind != 11) glow9 *= 0.12; }
    diffuseColor.rgb = iron; if (life > 1.0 && kind != 12) glow9 += vec3(0.55, 0.34, 0.16) * (life - 1.0);
  }`;
// the lava it stands in lights it from below and from all round, ever less the higher; and what its own open seams throw on the iron beside them
const LIGHT = `
  { vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float h = max(vFarWorld.y - uFloor.x, 0.0), fl = 0.90 + 0.10 * sin(uGlow.w * 2.3 + vFarWorld.x * 0.011) * sin(uGlow.w * 1.7 + vFarWorld.z * 0.013), low = exp(-h / 330.0), under = 0.5 - 0.5 * N.y;
    vec3 rel = vec3(vFarWorld.x - uFloor.y, 0.0, vFarWorld.z - uFloor.z); float outw = clamp(dot(N, normalize(rel + 1e-3)), 0.0, 1.0); vec3 lava = vec3(1.0, 0.255, 0.045) * uFloor.w * fl * (low * (0.10 + 1.25 * under * under + 0.42 * outw * (0.35 + under)) + 0.20 * under * under);
    totalEmissiveRadiance += diffuseColor.rgb * vLook.w * lava * 4.6 * uFall.z;
    // (and its edges against the smoke behind: a little light that comes round it)
    float edge = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += vec3(1.0, 0.36, 0.13) * edge * edge * edge * 0.105 * uFloor.w * uFall.z * (0.55 + low) * bare9; totalEmissiveRadiance += glow9 * uFall.z; }`;

export function bellowsMaterial(far, U, kind) {
  const mat = withFar(new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.22, side: kind === 'lace' || kind === 'scaffoldlace' ? THREE.DoubleSide : THREE.FrontSide }), far), first = mat.onBeforeCompile; mat.defines = { ...mat.defines, ...(kind === 'plates' ? { PLATES: 1 } : kind === 'lace' ? { LACE: 1 } : kind === 'scaffold' ? { SCAFFOLD: 1 } : kind === 'scaffoldlace' ? { SCAFFOLD: 1, LACE: 1 } : {}) };
  mat.onBeforeCompile = sh => {
    first(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\n' + PLACE).replace('#include <begin_vertex>', 'vec3 transformed = own9;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLook; varying vec3 vWho; varying vec3 vOwn; varying float vLit9; uniform float uLife[${PART_SLOTS}]; uniform vec4 uLung[4]; uniform vec4 uGlow, uHeat, uFloor, uFall; uniform float uLights; uniform sampler2D uGrit;\n${HOT}`)
      .replace('#include <color_fragment>', FRAG).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(rough9, 0.25, 1.0);').replace('#include <emissivemap_fragment>', LIGHT)
      // (a boss is seen through half of the haze and the cloud that stand before it)
      .replace('airLeft(uHazeB * dist', 'airLeft(uHazeB * uThin9 * dist').replace(', cloudInFront(dist));', ', cloudInFront(dist) * mix(1.0, uThin9, smoothstep(700.0, 2600.0, dist)));').replace('uniform float uLights;', 'uniform float uLights, uThin9;');
  };
  mat.customProgramCacheKey = () => 'far-bellows-' + (kind === 'solid' ? '' : kind); return mat;
}

const _f = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fs = new THREE.Sphere();
const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export class BellowsMeshes {
  constructor(far) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 }; this.bones = makeBones();
    // glow: [how far up the neck the fire has got, how strong, how hot its joints are at rest, the time]; heat: [the crucible, the throat, the coal's beat, lamps behind the tarpaulins]; floor: [the lava's height, the middle x, z, how bright]; lung: [drawn full, hot, seconds since it burst or -1, -]; fall: [seconds since the scaffold let go, over how many, how bright all its fire is to an eye that is used to this sky]
    this.glow = v4(0, 0, 0.35, 0); this.heat = v4(0.5, 0.4, 0, 1); this.floor = v4(60, 0, 0, 1); this.fall = v4(-1, 3.4, 1, 0); this.lung = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0.2, -1, 0)) }; this.thin = { value: 0.5 };
    const rows = this.rows = Array.from({ length: BONES * 3 }, () => new THREE.Vector4());
    const grit = far?.uGrit ?? { value: null }, U = this.uniforms = { uBone: { value: rows }, uLife: this.life, uLights: this.lights, uGlow: this.glow, uHeat: this.heat, uFloor: this.floor, uFall: this.fall, uLung: this.lung, uThin9: this.thin, uGrit: grit };
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aLook', 4], ['aWho', 3]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); this.mats = {}; const mat = k => this.mats[k] ??= bellowsMaterial(far, U, k);
    const one = (k, name) => { const m = new THREE.Mesh(speck, mat(k)); m.name = name; m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; };
    this.hull = one('solid', 'bellows'); this.lace = one('lace', 'bellows-lace'); this.simple = one('solid', 'bellows-far'); this.simplelace = one('lace', 'bellows-far-lace'); this.plates = one('plates', 'bellows-scales'); this.scaffold = one('scaffold', 'bellows-scaffold'); this.scaffoldlace = one('scaffoldlace', 'bellows-scaffold-lace');
    this.all = [this.hull, this.lace, this.simple, this.simplelace, this.plates, this.scaffold, this.scaffoldlace]; this.near = false; this.farBuilt = false;
  }
  // the far shape alone (what stands over the rim all the act long), and the rest
  *farAhead() { if (this.farBuilt) return; const g = yield* bellowsSteps(true); this.simple.geometry = g[0]; this.simplelace.geometry = g[1]; yield; const s = buildScaffold(); this.scaffold.geometry = s[0]; this.scaffoldlace.geometry = s[1]; this.farBuilt = true; yield; }
  *ahead() {
    yield* this.farAhead(); if (this.near) return; const g = yield* bellowsSteps(false); this.hull.geometry = g[0]; this.lace.geometry = g[1]; yield; const p = buildPlate(), list = platesOf(), n = list.length, I = new THREE.InstancedBufferGeometry(); for (const k in p.attributes) I.setAttribute(k, p.attributes[k]);
    const A = [0, 1, 2, 3].map(() => new Float32Array(n * 4)); list.forEach((t, i) => { const e = t.m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) A[r][i * 4 + c] = e[c * 4 + r]; A[3][i * 4] = t.k; A[3][i * 4 + 1] = t.row; A[3][i * 4 + 2] = t.r; A[3][i * 4 + 3] = 0; }); ['iA', 'iB', 'iC', 'iL'].forEach((k, i) => I.setAttribute(k, new THREE.InstancedBufferAttribute(A[i], 4))); I.instanceCount = n; this.plates.geometry = I; this.near = true; yield;
  }
  build(near = true) { for (const _ of near ? this.ahead() : this.farAhead()) void _; }
  hide() { for (const m of this.all) m.visible = false; }
  // is anything of it in the picture? (at: its foot)
  seen(camera, at, r = 700) { if (!camera?.projectionMatrix) return true; _f.setFromProjectionMatrix(_fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); _fs.center.copy(at); _fs.center.y += 440; _fs.radius = r; return _f.intersectsSphere(_fs); }
  // at: Vector3 (the middle of its foot, in the world); turn: which way it stands; near: in full; scaffold: is it still in it
  draw(at, turn, near, scaffold) {
    const R = this.rows, M = this.bones; for (let i = 0; i < BONES; i++) { const e = M[i].elements; R[i * 3].set(e[0], e[4], e[8], e[12]); R[i * 3 + 1].set(e[1], e[5], e[9], e[13]); R[i * 3 + 2].set(e[2], e[6], e[10], e[14]); }
    this.floor.value.x = at.y; this.floor.value.y = at.x; this.floor.value.z = at.z; near &&= this.near; const S = scaffold && this.farBuilt;
    this.hull.visible = this.lace.visible = this.plates.visible = near; this.simple.visible = this.simplelace.visible = !near && this.farBuilt; this.scaffold.visible = this.scaffoldlace.visible = S; for (const m of this.all) if (m.visible) { m.matrixWorld.makeRotationY(turn); m.matrixWorld.setPosition(at.x, at.y, at.z); }
  }
  gone() { for (const m of this.all) { m.parent?.remove(m); m.geometry.dispose(); } for (const k in this.mats) this.mats[k].dispose(); }
}
export { RINGS };
