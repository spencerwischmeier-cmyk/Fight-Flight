// The water's side of a shore, as two pieces of the land's shader (LAND_FRAG in scenery.js): what is seen of the sea bed through the shallows, and
// the surf. They speak of what that shader has at hand: h (metres above the sea), depth, p (x, z), lean (how steep the shore), metres (to a pixel),
// and its looks at the noise: big, mid, fine.

import { SEEN_DEPTH } from './island-shape.js';

export const SEA_BED = /* glsl */`#ifndef STRUCT
  // the sea bed through clear water: pale rippled sand, dark beds of weed and reef in it, coral heads on a shelf; and over it the net of light
  // that small waves cast on the bottom, sharpest at two metres or so. Looked up only where there is bed to see, and near enough to see it
  if (depth > 0.0) {
    // (what the waves have made of it follows the shore: bars of pale sand with darker troughs between, and the weed in belts along them, broken by the noise)
    float bars = sin(depth * 2.0 + (big - 0.5) * 18.0 + (mid - 0.5) * 7.0) * smoothstep(0.6, 2.0, depth);
    float weed = smoothstep(0.50, 0.60, 0.55 * mid + 0.45 * big + 0.25 * (fine - 0.5) - 0.055 * bars) * smoothstep(0.7, 2.2, depth), heads = smoothstep(0.55, 0.66, fine + 1.0 * (mid - 0.52) + 0.6 * (big - 0.5)) * smoothstep(0.5, 1.4, depth);
    // (sand is sand coloured; what makes it green and then blue is the water over it, which takes the red out first: at the end of this shader)
    vec3 bed = mix(vec3(0.40, 0.355, 0.255) * (0.82 + 0.30 * bars) * (0.80 + 0.40 * fine), vec3(0.085, 0.115, 0.07), max(0.80 * weed, 0.62 * heads)) + vec3(0.0, 0.022, 0.020) * min(depth, 4.0);
    bed = mix(bed, vec3(0.075, 0.17, 0.155) * (0.5 + mid), uBare);
    float clear = smoothstep(0.15, 1.0, depth) * smoothstep(6.0, 2.0, depth) * (1.0 - smoothstep(0.35, 1.4, metres));
    if (clear > 0.0) {
      float a = textureLod(uNoise, p / 19.0 + vec2(0.021, 0.013) * uTime + 0.12 * (fine - 0.5), max(log2(metres * 13.5), 0.0)).b, b = textureLod(uNoise, p.yx / 23.7 - vec2(0.017, 0.022) * uTime, max(log2(metres * 10.8), 0.0)).b;
      bed *= 1.0 + clear * (0.9 * pow(1.0 - min(a + b, 1.0), 3.0) - 0.16);
    }
    alb = mix(alb, bed, 0.88 * smoothstep(0.0, 1.2, depth));
  }
#endif
`;

// How much of the bed is still seen: gone by twelve metres, and sooner where the water is cloudy or the bed falls into a hole. That is told by the noise, not by
// the grid of the island's shape alone, whose straight sides would show as a ruled edge of the shallows.
export const SEA_VEIL = /* glsl */`  float alpha = 1.0;      // (dry land asks nothing of all this)
  if (h < 0.0) { float down = depth + smoothstep(1.0, 5.0, depth) * (9.0 * (mid - 0.5) + 6.0 * (fine - 0.5)), graze = pow(1.0 - max(-rd.y, 0.0), 5.0);
    alpha = exp(-max(down, 0.6 * depth) / 7.0) * 0.90 * (1.0 - graze) * (1.0 - smoothstep(4.5, -float(${SEEN_DEPTH}), depth)); }`;

export const SURF = /* glsl */`  // surf along the shore, never thinner than a pixel or so, so the waterline still reads from miles off
#ifndef STRUCT
  // the colour of the shallows is sunlight's: under cloud and at the day's ends they are a dull dark green, and the grey of the sky lies on them
  if (depth > 0.0) {
    const vec3 W = vec3(0.2126, 0.7152, 0.0722); float lit = dot(sunE, W) * sun * max(uSunDir.y, 0.0), day = lit / (lit + 0.5 * dot(amb, W) + 1e-4);
    col = mix(dot(col, W) * vec3(0.34, 0.50, 0.50), col, 0.12 + 0.88 * smoothstep(0.25, 0.75, day));
    // (and the sky is mirrored in them as it is in the sea beside them: without it they lay under a grey sky as dark patches with torn sides. By day the bright sand outshines it)
    float glance = 1.0 - max(-rd.y, 0.0), skin = 0.02 + 0.80 * glance * glance * glance * sqrt(glance); col = mix(col, amb * 0.95, skin * (1.0 - 0.75 * day) * smoothstep(0.0, 0.8, depth));
  }
  // the sand the last waves ran up over and left: dark, with an edge to it that wanders along the beach
  if (h > -0.6 && h < 1.6) { float left = 0.62 + 0.9 * (mid - 0.5) + 0.5 * (fine - 0.5) + 0.10 * sin(uTime * 0.21 + big * 30.0), soft = 0.05 + 0.5 * fwidth(vWorld.y); col *= 1.0 - 0.40 * smoothstep(left + soft, left - soft, h) * smoothstep(-0.6, 0.0, h); }
  float px = fwidth(vWorld.y), wide = max(0.9, px * 1.3), foam = 0.0, heap = 1.0;
  if (h < 2.0 + wide) {
    float wash = 0.35 * sin(uTime * 0.8 + big * 40.0);        // the water's edge breathes in and out
    vec4 bits = textureLod(uNoise, p / 23.0 + vec2(uTime * 0.02, 0.0), log2(metres * 11.1)); float torn = mix(bits.r, 0.55 * fine + 0.45 * mid, smoothstep(0.25, 0.8, metres)), broken = (0.4 + 0.6 * smoothstep(0.3, 0.6, torn)) * mix(0.8 * smoothstep(0.44, 0.62, torn * 0.5 + mid * 0.5), 1.0, smoothstep(0.002, 0.02, steep));      // (over a flat shelf it is lace, not a sheet)
    broken *= mix(1.0, 0.18 + 0.95 * smoothstep(0.40, 0.60, 0.5 * mid + 0.3 * fine + 0.2 * torn + 0.06 * sin(uTime * 0.55 + mid * 50.0)), smoothstep(0.10, 0.30, steep));          // (against a cliff it comes and goes along the rock: no ruled white line)
    foam = (1.0 - smoothstep(wide * 0.4, wide, abs(h + 0.25 + wash))) * broken;
    // breakers: lines of white that rise where the water is about four metres deep and roll up the beach, one every eleven seconds or so,
    // steep in front and dragging a torn sheet behind; each is its own length along the shore. Too small to see, only their average is left
    // (in a gale they break farther out, and everywhere)
    float gale = 0.32 + 0.68 * clamp(uFront.z + dot(vWorld.xz - cameraPosition.xz, uFront.xy), 0.0, 1.0);
    if (depth > 0.0 && depth < 6.0 + 4.0 * gale) {
      float roll = 0.09 + depth * 0.42 + uTime * 0.09 + (big - 0.5) * 9.0 + (mid - 0.5) * 2.6 + (fine - 0.5) * 0.55 + (torn - 0.5) * 0.30,          // (enough of the noise that the straight sides of the island's grid do not show in the lines)
         set = floor(roll), f = fract(roll) - 0.09;          // (under 0: the face of the wave, ahead of its crest)
      float here = smoothstep(0.42, 0.60, textureLod(uNoise, p / 610.0 + set * vec2(0.37, 0.61), log2(metres * 0.42)).g + 0.11 + 0.07 * gale + 0.5 * (mid - 0.5)) * smoothstep(5.2 + 4.3 * gale, 2.4 + 2.6 * gale, depth) * mix(0.30, 1.0, smoothstep(0.008, 0.035, lean)), seen = 1.0 - smoothstep(0.25, 0.9, px);
      float face = smoothstep(-0.09, -0.015, f) * smoothstep(0.05, 0.0, f), back = smoothstep(0.02, 0.10, f) * smoothstep(0.42, 0.10, f); f = max(f, 0.0);
      float line = pow(1.0 - f, 5.0) * smoothstep(0.0, 0.03 + 0.4 * px + 0.35 * (1.0 - smoothstep(0.005, 0.03, lean)), f) * (0.35 + 1.1 * torn) + (0.50 + 0.37 * gale) * (1.0 - f) * smoothstep(0.0, 0.25, f) * smoothstep(0.47, 0.66, torn + 0.10 * (1.0 - f) + 0.06 * gale);
      foam = max(foam, here * mix(0.16, min(line * 1.9, 1.0), seen));
      col *= 1.0 + here * seen * (0.10 * back - 0.38 * face);          // (the steep face stands dark before the white: it is what makes a wave of a stripe)
    }
    // seen from close by it is a net: threads of foam round holes of dark water, closing up where it is thick
    if (foam > 0.02 && metres < 1.2) {
      float net = 1.0 - smoothstep(0.03, 0.36, textureLod(uNoise, p.yx / 9.7 + 0.05 * bits.rg, max(log2(metres * 26.4), 0.0)).b), thick = min(foam, 1.0);
      foam = mix(foam, thick * smoothstep(0.12, 0.70, 1.15 * thick + 0.50 * net + 0.4 * (bits.g - 0.5) - 0.12), 1.0 - smoothstep(0.4, 1.2, metres)); heap = 0.80 + 0.34 * net;
    }
    foam *= mix(1.0, 0.35, smoothstep(1.0, 12.0, px));
#ifdef NORTH
    foam *= 0.55;                                           // (sheltered water)
#endif
    // (the sun's share is taken half way to white light: lit by the red sun alone the surf read pink)
    vec3 sunW = mix(sunE, vec3(dot(sunE, vec3(0.2126, 0.7152, 0.0722))), 0.55);
    vec3 white = amb + sunW * sun * (0.03 + 0.25 * max(uSunDir.y, 0.0)); white *= 1.35 / (1.0 + 0.45 * dot(white, vec3(0.2126, 0.7152, 0.0722))) * (0.72 + 0.56 * bits.g) * heap;      // (held back in full sun, as all white water is: sea-light.js)
    col = mix(col, white, foam);
    alpha = max(alpha, foam * 0.85);
  }
#endif

`;
