// What years outdoors have done to the airfield's buildings, what one sees through their windows, and how light gets into a shed: four
// pieces of the CLOSE part of the land's shader (scenery.js puts them in their places; base-ground.js has the ground). No texture of
// their own (the shared noise, 256 x 256), no draw call; everything here is asked only where it can be seen.
//
//   WEAR_PARS    functions
//   WEAR         between a thing's colour and its windows: rain's runs, rust, moss, joints of the shuttering, chipped paint
//   WEAR_ROOMS   where a pane is near enough to look in: `peek` is how much of the pixel is room
//   WEAR_INSIDE  the light under a roof: daylight from the mouth, that dies away toward the back, and the mouth mirrored in the floor

import { RIDE_PARS, WEAR_RIDE, RIDE_PEEK, RIDE_LOOK_IN } from './base-ride-look.js';

export const WEAR_PARS = /* glsl */`
uniform float uWetGround, uCrewed;      // (uCrewed: base-crew-mesh.js)
#ifdef MOVES
${RIDE_PARS}#endif
float cast1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float box2(vec2 p, vec2 lo, vec2 hi) { vec2 s = step(lo, p) * step(p, hi); return s.x * s.y; }
// A room behind a window, worked out and not built: 3.4 m wide, 2.75 high, 3 to 5.5 deep. f: where on the wall (metres from the room's lower
// corner), d: the way one looks (along the wall, up, inward), id: which room, lamp: how bright it is lit, day: the daylight at the window.
// What stands in a pane besides the sky: the hill on its side of the field, trees and roofs on the other (1: sky, less: land).
float hillIn(vec3 r) {
  float side = dot(r.xz, vec2(-uFieldAt.w, uFieldAt.z)), round3 = r.x / (abs(r.x) + abs(r.z) + 1e-4) + step(0.0, r.z) * 2.0;
  float top = mix(0.035, 0.24, smoothstep(0.10, -0.75, side)) * (0.55 + 0.9 * textureLod(uNoise, vec2(round3 * 0.31, 0.37), 2.0).r);
  return mix(0.26, 1.0, smoothstep(top - 0.012, top + 0.012, r.y));
}
vec3 roomSeen(vec2 f, vec3 d, vec2 id, float lamp, vec3 day) {
  float a = cast1(id), b = cast1(id + 3.7), c = cast1(id + 8.1), deep = 3.0 + 2.5 * b;
  float tx = (d.x > 0.0 ? 3.4 - f.x : f.x) / max(abs(d.x), 1e-3), ty = (d.y > 0.0 ? 2.75 - f.y : f.y) / max(abs(d.y), 1e-3), tz = deep / max(d.z, 1e-3), t = min(tx, min(ty, tz));
  vec3 p = vec3(f, 0.0), q = p + d * t, paint = mix(vec3(0.42, 0.39, 0.31), vec3(0.27, 0.34, 0.31), step(0.55, a)), col = paint, own = vec3(0.0);
  vec3 tube = c < 0.55 ? vec3(0.90, 1.0, 0.86) : vec3(1.0, 0.68, 0.36); float weak = c > 0.86 ? 0.25 : 1.0;                    // (tubes, bulbs, or one lamp on a desk)
  if (t == tz) {                                             // the wall behind: a door, a cupboard, papers pinned up
    col = mix(col, vec3(0.13, 0.08, 0.045), box2(q.xy, vec2(0.25 + 2.0 * a, 0.0), vec2(1.10 + 2.0 * a, 2.05)));
    col = mix(col, vec3(0.16, 0.18, 0.17), box2(q.xy, vec2(2.3 - 2.0 * a, 0.0), vec2(3.2 - 2.0 * a, 1.25 + 0.7 * c)));
    vec2 g = q.xy * vec2(3.1, 2.6); col = mix(col, vec3(0.50, 0.50, 0.46) * (0.5 + 0.6 * cast1(floor(g) + id)), step(0.45, cast1(floor(g) + id + 0.5)) * box2(fract(g), vec2(0.12), vec2(0.88)) * box2(q.xy, vec2(0.2, 1.25), vec2(3.0, 2.0)) * step(0.3, b));
  } else if (t == ty) {
    if (d.y > 0.0) { col = vec3(0.5); own = tube * 9.0 * weak * box2(q.xz, vec2(1.55, 0.7), vec2(1.72, deep - 0.6)); } else col = vec3(0.075, 0.068, 0.06);
  } else col *= mix(1.0, 0.35 + 0.5 * cast1(floor(vec2(q.z * 9.0, q.y * 2.7)) + id), box2(vec2(q.z, q.y), vec2(1.0, 0.7), vec2(2.4, 2.1)) * step(0.4, b));      // (shelves with files)
  // before all that a desk with a screen on it, and now and then somebody
  float td = (0.76 - f.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y); vec2 g = p.xz + d.xz * td;
  if (td > 0.0 && td < t && box2(g, vec2(0.5, 0.45), vec2(2.7, 1.25)) > 0.5) { t = td; q = p + d * t; col = mix(vec3(0.21, 0.13, 0.065), vec3(0.6, 0.6, 0.56), step(0.6, cast1(floor(g * vec2(4.0, 5.0)) + id))); own = vec3(0.0); }
  float ts = 0.95 / max(d.z, 1e-3); vec2 s = f + d.xy * ts;
  if (ts < t && box2(s, vec2(0.9 + a, 0.86), vec2(1.45 + a, 1.24)) > 0.5) { t = ts; q = p + d * t; col = vec3(0.03); own = vec3(0.0); }
  float tm = (1.5 + b) / max(d.z, 1e-3); vec2 m = f + d.xy * tm - vec2(0.8 + 1.8 * b, a < 0.75 ? 1.24 : 1.62);
  if (tm < t && a > 0.45 && (length(m * vec2(1.0, 0.8)) < 0.105 || length(max(abs(m + vec2(0.0, 0.52)) - vec2(0.13, 0.27), 0.0)) < 0.10)) { t = tm; q = p + d * t; col = m.y > -0.12 ? vec3(0.27, 0.16, 0.11) : vec3(0.10, 0.12, 0.15); own = vec3(0.0); }
  vec3 l = weak < 1.0 ? vec3(1.2, 1.1, 0.9) : vec3(1.63, 2.6, 0.5 * deep); l -= q;
  return col * (tube * lamp * weak * (0.35 + 1.5 / (1.0 + dot(l, l))) + day * (0.10 + 0.9 / (1.0 + 0.55 * q.z * q.z))) + own * lamp * 0.35;
}
`;

export const WEAR = /* glsl */`
#ifndef MOVES
    if (code < -0.9 && code > -1.1 && abs(Ng.y) < 0.5) {     // window glass: every pane hangs a little out of true, behind some a blind is half down, and all of it is dusty at the foot and the edges
      vec2 pg = vec2(on.x / 1.15, vField.y / 1.45), pf = fract(pg), pi2 = floor(pg); float h4 = cast1(pi2 + 2.0), h5 = cast1(pi2 + 9.0), near4 = 1.0 - smoothstep(0.15, 0.6, away), dust4 = textureLod(uNoise, on / 1.9, log2(max(away, 0.002) * 135.0)).g;
      float bar4 = near4 * (1.0 - smoothstep(0.02, 0.03 + away, min(min(pf.x, 1.0 - pf.x) * 1.15, min(pf.y, 1.0 - pf.y) * 1.45))), blind4 = step(0.62, h4) * step(1.0 - 0.75 * h5, pf.y) * near4;
      alb = mix(alb, vec3(0.30, 0.285, 0.245) * (0.8 + 0.2 * sin(vField.y * 80.0) * smoothstep(0.03, 0.01, away)), 0.75 * blind4);
      alb = mix(alb, vec3(0.20, 0.185, 0.155), 0.30 * near4 * smoothstep(0.35, 0.8, dust4 + 0.35 * (1.0 - pf.y) + 0.2 * h5)); alb = mix(alb, vec3(0.13, 0.135, 0.135), bar4); gloss = (1.0 - 0.45 * blind4) * (1.0 - bar4);
      Ng = normalize(Ng + near4 * (vec3(h4 - 0.5, (h5 - 0.5) * 1.6, cast1(pi2 + 5.0) - 0.5) * 0.09 + (dust4 - 0.5) * 0.03));
    }
    if (away < 0.7 && code > -5.4 && (code > -0.9 || code < -1.6) && (code < -4.5 || code > -2.6) && (indoors < 0.5 || code > 2.9 && code < 3.4 && vField.z > 0.0)) {
      float up2 = smoothstep(0.55, 0.85, Ng.y), side = 1.0 - smoothstep(0.45, 0.8, abs(Ng.y)), lw = log2(away) + 8.0, high = vField.y;
      // rain runs down in ways of its own: narrow and long ones, wide faint ones; soot and earth wash off ledges with it
      float thin = textureLod(uNoise, vec2(on.x / 3.3 + 0.21, on.y / 71.0 + 0.4), lw - 1.7).g, wide = textureLod(uNoise, vec2(on.x / 17.0 + 0.6, on.y / 210.0), lw - 4.1).r, spots = textureLod(uNoise, on / 5.7 + 0.13, lw - 2.5).g, blotch = textureLod(uNoise, on / 31.0 + 0.7, lw - 4.9).r;
      float runs = side * (1.0 - 0.7 * indoors) * clamp(1.5 * smoothstep(0.52, 0.74, thin + 0.55 * (wide - 0.5)) * smoothstep(0.34, 0.66, blotch) + 0.5 * smoothstep(0.54, 0.74, wide), 0.0, 1.0);
      float stone2 = step(2.0, code) * step(code, 3.4), foot = side * (1.0 - smoothstep(0.0, 0.55 + 1.1 * blotch, high));
      alb *= mix(vec3(1.0), stone2 > 0.5 ? vec3(0.72, 0.695, 0.65) : vec3(0.76, 0.72, 0.66), runs);
      alb = mix(alb, vec3(dot(alb, vec3(0.33))) * vec3(1.02, 0.98, 0.90), 0.25 * blotch * side);                      // (bleached in fields)
      alb = mix(alb, vec3(0.105, 0.092, 0.070), 0.62 * foot * (0.35 + 0.65 * spots));                              // splashed from the ground
      if (stone2 > 0.5) {
        // the joints of the shuttering it was cast in, with the holes of the ties; and green where it stays damp
        if (code > 2.9 && side > 0.5) {
          vec2 e = vec2(2.44, 1.22), at3 = vec2(on.x, high) / e, h2 = abs(fract(at3) - 0.5) * e, w3 = vec2(max(away, 0.004)); vec2 id3 = floor(at3);
          float seam2 = max(clamp((0.010 + 0.5 * w3.x - (0.5 * e.x - h2.x)) / w3.x, 0.0, 1.0), clamp((0.010 + 0.5 * w3.y - (0.5 * e.y - h2.y)) / w3.y, 0.0, 1.0)) * min(1.0, 0.02 / w3.x);
          float tie = (1.0 - smoothstep(0.022, 0.030 + away, length(h2 - vec2(0.62, 0.31)))) * (1.0 - smoothstep(0.02, 0.05, away));
          alb *= (0.91 + 0.18 * cast1(id3)) * (1.0 - 0.45 * seam2) * (1.0 - 0.55 * tie); alb *= 1.0 - 0.22 * smoothstep(0.35, 0.0, fract(at3.y)) * thin;
        }
        float patch2 = code < 2.9 ? step(0.90, cast1(floor(vec2(on.x / 2.3, high / 1.4)) + 4.0)) * side : 0.0; alb *= 1.0 + 0.16 * patch2;             // (painted over where something was written)
        alb = mix(alb, vec3(0.085, 0.100, 0.050), 0.55 * smoothstep(0.52, 0.72, spots + 0.4 * (blotch - 0.5) + 0.22 * foot + 0.10 * up2) * (0.25 * side * smoothstep(3.5, 0.0, high) + up2 * (0.12 + 0.63 * step(0.6, high)) + 0.6 * foot));
      } else {
        // painted steel: chalked, chipped to the primer and rusted from the chips, worst low down and where rain runs
        float chip = smoothstep(0.72, 0.79, spots + 0.07 * runs + 0.13 * foot) * (1.0 - smoothstep(0.02, 0.25, away)), bleed = smoothstep(0.63, 0.84, thin + 0.35 * (spots - 0.5) + 0.10 * runs) * side;
        alb = mix(alb, vec3(0.155, 0.078, 0.040), clamp(0.85 * chip + 0.34 * bleed, 0.0, 1.0)); gloss *= 1.0 - chip;
      }
      // what lies flat holds soot, puddle rings and moss
      float ring2 = smoothstep(0.045, 0.0, abs(blotch - 0.52)) + smoothstep(0.03, 0.0, abs(blotch - 0.60));
      float low9 = up2 * (1.0 - step(0.6, high)); alb *= 1.0 - low9 * mix(mix(0.55, 0.20, stone2), 0.14, indoors) * smoothstep(0.35, 0.75, spots + 0.3 * (thin - 0.5));
      if (low9 * stone2 > 0.0 && indoors < 0.5) {            // the forecourts: brushed bays five metres wide with sawn joints, stained and scuffed like the apron they meet
        vec2 q9 = vField.xz + vec2(1.3, 0.7), c9 = abs(fract(q9 / 5.0) - 0.5) * 5.0; float jw = max(away, 0.004), j9 = clamp((0.016 + 0.5 * jw - (2.5 - max(c9.x, c9.y))) / jw, 0.0, 1.0) * min(1.0, 0.032 / jw), fine9 = textureLod(uNoise, vec2(vField.x / 0.42, vField.z / 2.6), log2(max(away, 0.002) * 420.0)).g, mid9 = textureLod(uNoise, vField.xz / 1.7 + 0.3, lw - 0.8).g;
        alb *= 1.0 + low9 * (0.16 * (cast1(floor(q9 / 5.0)) - 0.5) + 0.34 * (fine9 - 0.5) * smoothstep(0.05, 0.01, away) + 0.30 * (mid9 - 0.5) - 0.55 * j9);
      }
      alb *= 1.0 - up2 * step(0.6, high) * (0.12 + 0.30 * smoothstep(0.30, 0.72, blotch) + 0.06 * ring2 + 0.35 * (spots - 0.5));
    }
#else
${WEAR_RIDE}#endif
`;

export const WEAR_ROOMS = /* glsl */`
      // near enough to look in: a room worked out behind the pane (src/base-wear.js)
      float looks = (1.0 - smoothstep(0.03, 0.11, max(aw.x, aw.y))) * (1.0 - blind) * share;
      if (looks > 0.01) {
        vec3 way = vec3(dot(rd.xz, wall), rd.y, -dot(rd.xz, normalize(Ng.xz + 1e-5)));
        peek = looks; peekAt = vec4(fract(at.x) * 3.4, clamp(fract(at.y) * 3.0, 0.02, 2.7), id); peekWay = way; peekLit = lit * (0.8 + 0.5 * hid); glow *= 1.0 - looks;
        gloss = share * (1.0 - blind) * (1.0 - 0.35 * lit * step(0.02, uLamps));
      }
`;
// (declared before the material block, and used once the light is known)
export const WEAR_PEEK = /* glsl */`
  float peek = 0.0, peekLit = 0.0; vec4 peekAt = vec4(0.0); vec3 peekWay = vec3(0.0, 0.0, 1.0);
#ifdef MOVES
  ${RIDE_PEEK}
#endif
`;
export const WEAR_LOOK_IN = /* glsl */`
  if (uWetGround > 0.0 && indoors < 0.5) {                   // rain: all that stands outdoors is darker, and a film on it mirrors the sky, most on what lies flat, least on cloth
    float wet7 = uWetGround * smoothstep(0.15, 0.60, vShade.y);
    col *= 1.0 - 0.30 * wet7 * (1.0 - gloss); gloss = max(gloss, wet7 * (code == 0.0 ? 0.22 : 0.92) * (0.32 + 0.68 * smoothstep(0.25, 0.95, Ng.y)));
  }
  if (peek > 0.0) col = mix(col, roomSeen(peekAt.xy, peekWay, peekAt.zw, peekLit * (0.05 + uLamps) * 0.36, amb * 0.8), peek);
${RIDE_LOOK_IN}`;

// Under a roof. The mouths: three sheds 48 m wide at v -154 (u -200, -120, -40), two shelters 21 m wide at v 84 (u 330, 452).
export const WEAR_INSIDE = /* glsl */`
  vec4 mouth = vField.z > 0.0 ? vec4(vField.x < 391.0 ? 330.0 : 452.0, 84.0, 10.0, 7.0) : vec4(clamp(floor((vField.x + 240.0) / 80.0), 0.0, 2.0) * 80.0 - 200.0, -154.0, 21.0, 11.3);
  float inward = vField.z > 0.0 ? vField.z - mouth.y : mouth.y - vField.z, reachIn = inward / (0.55 * mouth.z), dayIn = 1.0 / (1.0 + reachIn * reachIn * 0.8), farIn = 1.0 / (1.0 + reachIn * reachIn * 0.16);      // (farIn: what comes back off the vault and the floor on the way reaches further)
`;
// The vault of an open shelter (round 24): it is built of twenty flat strips, and each had the concrete's picture and its shade for itself: stains cut off at every strip,
// their runs drawn up the walls and across the roof. Here the picture is laid over the whole arch in one piece, foot to foot, and the light falls on it as on a round thing (10.6 by 7.3 m: `shelter` in base-yard.js).
export const WEAR_VAULT = /* glsl */`  bool vault = false;
#ifndef MOVES
  if (indoors > 0.5 && code > 2.9 && code < 3.4 && vField.z > 84.0 && Ng.y < 0.7 && abs(dot(Ng.xz, vec2(-uFieldAt.w, uFieldAt.z))) < 0.5) {
    vault = true; float x8 = vField.x - (vField.x < 391.0 ? 330.0 : 452.0), y8 = max(vField.y, 0.0), s8 = y8 + 10.6 - abs(x8);
    on = vec2(vField.z, 0.85 * (x8 > 0.0 ? s8 : 35.8 - s8));
    vec2 n8 = normalize(vec2(-sign(x8) * 0.2695 * pow(abs(x8) / 10.6 + 1e-3, 1.857), -0.3425 * pow(y8 / 7.3 + 1e-3, 1.5)));
    Ng = vec3(n8.x * uFieldAt.z, n8.y, n8.x * uFieldAt.w);
  }
#endif
`;
export const WEAR_FLOOR = /* glsl */`
    {
      vec3 look2 = vec3(dot(rd.xz, uFieldAt.zw), rd.y, dot(rd.xz, vec2(-uFieldAt.w, uFieldAt.z))), nm = vec3(dot(N.xz, uFieldAt.zw), N.y, dot(N.xz, vec2(-uFieldAt.w, uFieldAt.z)));
      float outward = vField.z > 0.0 ? -1.0 : 1.0;
      // daylight from the mouth falls on whatever faces it
      vec3 inSky = uAmbSky * 2.2 + skyLut(normalize(vec3(-uFieldAt.w * outward, 0.12, uFieldAt.z * outward))) * 1.6; inSky = mix(inSky, vec3(dot(inSky, vec3(0.25, 0.60, 0.15))), 0.6);      // (the eye takes the shade for white)
      col += alb * (inSky + uSunLow * uSunK * 0.018) * uAmbK * dayIn * (0.16 + 0.84 * max(nm.z * outward, 0.0) + 0.50 * max(nm.y, 0.0));
      // the forecourt before the mouth lies in the sun: its light comes in low, up on the vault and on whatever stands inside, or an aircraft in there was a black shape by day
      col += alb * (uSunLow * uSunK * (0.014 + 0.044 * smoothstep(0.02, 0.5, uSunDir.y)) + inSky * 0.08) * uAmbK * farIn * (0.42 + 0.40 * max(nm.z * outward, 0.0) - 0.10 * nm.y + 0.10 * abs(nm.x));
      // and the floor: concrete rolled dull, a little polish left on it, that gives back the mouth as a pale grey sheen (the eye takes that light for white, whatever the sky's blue)
      if (vField.y < 0.12 && Ng.y > 0.9) {
        vec3 r = vec3(look2.x, abs(look2.y), look2.z); float fw = max(length(dFdx(vField.xz)), length(dFdy(vField.xz))), tt = inward / max(r.z * outward, 1e-3), wear2 = textureLod(uNoise, vField.xz / 7.3 + 0.21, log2(fw * 35.0)).g, spots2 = textureLod(uNoise, vField.xz / 1.9 + 0.4, log2(fw * 135.0)).g;
        vec2 hit = vec2(vField.x - mouth.x + r.x * tt, r.y * tt); float blur = 0.9 + 0.16 * inward;
        float into = step(0.0, r.z * outward) * smoothstep(mouth.z + blur, mouth.z - blur, abs(hit.x)) * smoothstep(mouth.w + blur, mouth.w - blur, hit.y), cx = abs(vField.x - mouth.x);
        // tyres have drawn dark ways in and out, oil has dripped where one always stands, and a saw has cut it into bays
        float ways = (exp(-(cx - 2.0) * (cx - 2.0) / 0.115) + 0.7 * exp(-cx * cx / 0.078)) * (0.35 + 0.65 * smoothstep(0.38, 0.62, wear2)), drip = smoothstep(0.70, 0.90, spots2 + 0.17 * exp(-dot(vec2(cx, inward - 15.0), vec2(cx, inward - 15.0)) / 22.0));
        vec2 bay = abs(fract(vec2(vField.x - mouth.x, inward) / 5.25) - 0.5) * 5.25; float cut = clamp((0.012 + fw * 0.5 - (2.625 - max(bay.x, bay.y))) / fw, 0.0, 1.0) * min(1.0, 0.024 / fw);
        col *= (0.93 + 0.15 * wear2) * (0.95 + 0.11 * spots2) * (1.0 - 0.30 * ways) * (1.0 - 0.36 * drip) * (1.0 - 0.5 * cut);
        // the aircraft that stands inside (base-crew.js, PARKED) keeps the light off the floor under it: without this it hung in the air
        float mid2 = inward - (vField.z > 0.0 ? 15.5 : 20.0), kept2 = vField.z > 0.0 ? step(391.0, vField.x) * exp(-cx * cx / 7.5 - mid2 * mid2 / 36.0) + 0.45 * exp(-cx * cx / 30.0 - (mid2 - 1.5) * (mid2 - 1.5) / 14.0) * step(391.0, vField.x) : step(abs(mouth.x + 120.0), 1.0) * exp(-cx * cx / 14.0 - mid2 * mid2 / 60.0); col *= 1.0 - 0.52 * uCrewed * min(kept2, 1.0);
        // (what stands there keeps the light off the floor round its foot, and the strip lights lie in the polish as long soft streaks: evenly lit it all hung a hand over the floor, round 27)
        if (vField.z > 0.0) {
          vec2 q2 = vec2(vField.x - mouth.x, inward), a2 = max(abs(q2 - vec2(8.5, 18.0)) - vec2(0.36, 0.17), 0.0), b2 = max(abs(q2 - vec2(-8.6, 13.0)) - vec2(0.36, 0.17), 0.0), d2 = q2 - vec2(-8.8, 11.0), e2 = max(abs(q2 - vec2(1.4, 10.6)) - vec2(0.55, 1.25), 0.0);
          float near2 = max(exp(-dot(a2, a2) / 0.05), exp(-dot(b2, b2) / 0.05)), wide2 = max(exp(-dot(a2, a2) / 0.55), exp(-dot(b2, b2) / 0.55)), car = vField.x < 391.0 ? exp(-dot(e2, e2) / 0.22) : 0.0;
          col *= (1.0 - 0.62 * near2) * (1.0 - 0.34 * wide2) * (1.0 - 0.45 * exp(-dot(d2, d2) / 0.22)) * (1.0 - 0.74 * uCrewed * car) * (0.80 + 0.26 * exp(-(cx - 4.5) * (cx - 4.5) / 9.0));
          vec2 up2 = q2 + vec2(r.x, r.z * outward) * (6.0 / max(r.y, 0.05)); float far2 = 6.0 / max(r.y, 0.05), soft2 = 0.10 + 0.045 * far2, side2 = (abs(up2.x) - 4.5) / soft2, z2 = abs(mod(up2.y - 2.0, 8.0) - 4.0), on2 = step(2.0, up2.y) * step(up2.y, 26.0) * smoothstep(1.3 + 2.5 * soft2, 1.3 - soft2, z2);
          col += vec3(0.93, 1.0, 0.95) * (exp(-side2 * side2) * on2 * min(1.0, 0.22 / soft2) * (0.04 + 0.60 * pow(1.0 - r.y, 5.0)) * (0.55 + 0.75 * smoothstep(0.35, 0.65, wear2)) * (0.6 + 0.8 * spots2) * 1.5);
        }
        vec3 out2 = skyLut(normalize(vec3(uFieldAt.z * r.x - uFieldAt.w * r.z, r.y + 0.06, uFieldAt.w * r.x + uFieldAt.z * r.z))); out2 = mix(out2, vec3(dot(out2, vec3(0.25, 0.60, 0.15))), 0.85);
        col += into * (0.70 + 0.28 * smoothstep(0.30, 0.62, wear2) + 0.35 * ways) * (0.78 + 0.40 * spots2) * (0.018 + 0.42 * pow(1.0 - r.y, 5.0)) * mix(out2, vec3(0.10, 0.105, 0.085) * (0.1 + uSunK), smoothstep(0.16, 0.05, r.y));
      }
    }
`;

// The strip lights hang in rows: brighter under each, dimmer between; and corners keep the dark.
export const WEAR_STRIPS = `(vField.z > 0.0 ? 0.86 + 0.34 * cos(0.7854 * (vField.z - 98.0)) * smoothstep(9.0, 3.0, abs(vField.y - 4.0)) : 0.90 + 0.22 * cos(0.4189 * (vField.x - mouth.x)) + 0.14 * cos(0.4833 * (vField.z + 175.0))) * (0.62 + 0.38 * smoothstep(0.0, 0.7, max(vField.y, Ng.y)))`;

// The tower after dark: the cab lit low and warm from its own ceiling and desks, and the stairs behind their long windows.
export const WEAR_TOWER = /* glsl */`
    if (uLamps > 0.05) {
      vec3 cab = vField - vec3(62.0, 22.3, -178.0);
      if (abs(cab.x) < 6.2 && abs(cab.z) < 6.2) {
        if (abs(cab.y) < 1.95 && code > -0.9 && code < 1.1) col += alb * vec3(1.0, 0.70, 0.40) * uLamps * (0.10 + 0.17 * max(-Ng.y, 0.0) * smoothstep(0.5, 5.5, length(cab.xz)) + 0.30 * max(Ng.y, 0.0) + 0.20 / (1.0 + 4.0 * cab.y * cab.y));
        else if (code < -0.9 && code > -1.1 && vField.y < 18.0) { float flight = abs(fract(vField.y / 4.0 + 0.16 * cab.x) - 0.5); col += vec3(0.95, 0.80, 0.52) * uLamps * 0.17 * (0.35 + 0.65 * smoothstep(0.03, 0.05, flight)) * (0.6 + 0.4 * smoothstep(0.1, 0.9, fract(vField.y / 4.0))); }
      }
      // the panes high in the sheds' doors, with the strip lights burning behind them, dusty and not all alike
      else if (code < -0.9 && code > -1.1 && abs(vField.z + 152.6) < 1.6 && abs(vField.y - 8.05) < 0.8) { float leaf = floor(vField.x / 6.0), dust = textureLod(uNoise, vField.xy / 3.1, log2(away * 82.0)).g; col += vec3(0.80, 0.86, 0.72) * uLamps * 0.085 * (0.35 + 0.65 * cast1(vec2(leaf, 2.0))) * (0.45 + 1.1 * dust) * (0.7 + 0.5 * smoothstep(7.4, 8.7, vField.y)) * step(0.05, abs(fract(vField.x / 1.15) - 0.5)); }
    }
`;

// What moves about, and the aircraft that stand: wear on the paint. And one that is being worked on: some of its panels are off, and one sees ribs in yellow-green primer, pipes, looms and black boxes.
export const WEAR_OPEN = /* glsl */`
      if (ow < 0.04) {                                       // hands, boots and hoses wear it: dull patches, and chips down to the metal
        float s3 = textureLod(uNoise, vec2(vOwn.x + 0.7 * vOwn.z, 1.3 * vOwn.y + 0.4 * vOwn.z) / 1.9, log2(ow * 134.0)).g, close3 = 1.0 - smoothstep(0.012, 0.04, ow);
        alb *= mix(1.0, 0.78 + 0.44 * s3, close3); alb = mix(alb, vec3(0.15, 0.145, 0.14), 0.75 * close3 * smoothstep(0.71, 0.76, s3)); gloss *= 0.7 + 0.6 * s3;
      }
      if (code < -0.4 && vOwn.y > 1.2) {
        float off2 = step(0.84, cast1(id + 21.0)) * smoothstep(0.035, 0.055, min(e.x, e.y)); vec2 s2 = fract(g) * vec2(1.35, 0.92);
        if (off2 > 0.0) {
          float rib = smoothstep(0.035, 0.02, abs(fract(s2.x / 0.45) - 0.5) * 0.45), hide = 1.0 - smoothstep(0.02, 0.12, ow); vec2 bx = floor(s2 / vec2(0.31, 0.24)); float bk = cast1(bx + id);
          vec3 bay = vec3(0.105, 0.115, 0.040) * (0.35 + 0.9 * rib);
          bay = mix(bay, bk < 0.75 ? vec3(0.018) : vec3(0.20, 0.20, 0.19), step(0.42, bk) * box2(fract(s2 / vec2(0.31, 0.24)), vec2(0.10, 0.14), vec2(0.90, 0.80)));
          float pipe1 = abs(s2.y - 0.30 - 0.05 * sin(s2.x * 5.0 + id.x)), pipe2 = abs(s2.y - 0.66 + 0.03 * sin(s2.x * 9.0)), pipe3 = abs(s2.x - 0.95 + 0.10 * sin(s2.y * 7.0));
          bay = mix(bay, vec3(0.42, 0.42, 0.40), smoothstep(0.018, 0.006, pipe1)); bay = mix(bay, vec3(0.42, 0.13, 0.02), smoothstep(0.013, 0.005, pipe2)); bay = mix(bay, vec3(0.03), smoothstep(0.024, 0.014, pipe3));
          alb = mix(alb, mix(vec3(0.040, 0.041, 0.030), bay, hide), off2); gloss *= 1.0 - off2;
        } else if (cast1(id + 21.0) > 0.84) alb = mix(alb, vec3(0.30, 0.31, 0.30), 1.0 - smoothstep(0.004, 0.02, ow));                                     // (the bare rim the panel sat on)
      }
`;

// Cloth and small parts: folds that catch the light on one side and hold the dark on the other, worn pale where they rub (faces and hands are 0.001 and have none).
export const WEAR_CLOTH = /* glsl */`
      float ow = max(length(fwidth(vOwn)), 0.001), near6 = 1.0 - smoothstep(0.006, 0.040, ow); vec2 q6 = vec2(vOwn.x + 0.8 * vOwn.z + 0.35 * vOwn.y, vOwn.y * 0.8 - 0.25 * vOwn.x) / 1.35, r6 = vec2(vOwn.z - vOwn.x, vOwn.y * 0.6) / 0.31;
      float l6 = log2(ow * 190.0), f1 = textureLod(uNoise, q6, l6).r, f2 = textureLod(uNoise, r6, log2(ow * 800.0)).r;
      if (near6 > 0.0) { vec2 g6 = vec2(textureLod(uNoise, q6 + vec2(0.011, 0.0), l6).r, textureLod(uNoise, q6 + vec2(0.0, 0.011), l6).r) - f1; Ng = normalize(Ng + near6 * (clamp(g6.x * 7.0, -0.55, 0.55) * lie + clamp(g6.y * 7.0, -0.55, 0.55) * rise)); alb *= 1.0 - 0.30 * near6 * smoothstep(0.05, 0.0, abs(f1 - 0.47)); }
      alb *= 0.56 + 0.58 * f1 + 0.30 * f2;
`;

// The windsocks (base-near.js: at u -396 and 404, v 62) stand as the wind blows: straight out in a storm, half down on most days, hanging in a mist;
// they swing about their masts. In the vertex half, where a corner's -3 to -4 says how far down the sock it is.
export const WEAR_SOCK_PARS = 'uniform float uGaleHere;';
export const WEAR_SOCK = /* glsl */`
#ifndef MOVES
  if (aTint.a < -2.99 && aTint.a > -4.01 && vField.y > 3.5 && vField.z > 54.0 && vField.z < 70.0 && abs(vField.x) > 380.0) {
    vec2 mast = vec2(vField.x < 0.0 ? -396.0 : 404.0, 62.0); float down = clamp(-3.0 - aTint.a, 0.0, 1.0), gust = uGaleHere * (0.86 + 0.20 * sin(uTime * 0.41 + mast.x) + 0.11 * sin(uTime * 1.13));
    float hang = 1.35 * exp(-2.1 * gust * gust), veer = 0.5503 + 0.26 * sin(uTime * 0.23 + mast.x) + 0.08 * sin(uTime * 0.97), lat = dot(vField.xz - mast, vec2(-0.5227, 0.8525)), rise1 = vField.y - 6.1 + 0.9 * down * down;
    vec2 way1 = vec2(cos(veer), sin(veer)), to1 = mast + way1 * (0.3 + 4.6 * down * cos(hang) + rise1 * sin(hang)) + vec2(-way1.y, way1.x) * lat - vField.xz;
    wp.xz += vec2(uFieldAt.z * to1.x - uFieldAt.w * to1.y, uFieldAt.w * to1.x + uFieldAt.z * to1.y); wp.y += 6.1 - 4.6 * down * sin(hang) + rise1 * cos(hang) - vField.y;
  }
#endif
`;

export const WEAR_HILL = `(gloss > 0.5 ? hillIn(r) : 1.0)`;       // (scenery.js: what glass mirrors)
