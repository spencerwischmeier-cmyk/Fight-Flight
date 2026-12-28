// The light and the stuff of the cockpit's inside, seen from the pilot's seat (the LOOK bot's; the shapes are in
// src/aircraft/cockpits.js and src/cockpit.js puts them up). Three materials, all worked out where they are drawn from
// the game's own soft noise (`world.noise`): no new picture is loaded and no pass is added.
// - `seatSurface`: paint with a grain, worn to metal here and there, dust on what faces up, a coaming of matt cloth
//   with a soft sheen, and the screens' own green light on whatever is near them;
// - `behindGlass`: a screen's picture lies a little way behind its glass, in the shade of its frame, and the glass
//   has a sheen of sky; a dial's glass is a dome with a small bright crescent;
// - `makeHood`: the canopy from inside: clear straight ahead, a sheen where it curves away, fine scratches that light up
//   round the sun, the screens' faint image overhead, and in rain drops that run back along it.
// Everything is measured from the pilot's eye in the aircraft's own coordinates (x right, y up, z back), metres.
import * as THREE from 'three';

// What all three share. `light` below keeps it true once a frame.
export function seatLook(grain, probe, day) {
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  return {
    uGrain: { value: grain ?? null },
    uSeatEye: v3(),                       // the pilot's eye, in the aircraft's coordinates
    uSunSeat: v3(0, 1, 0), uSunCol: v3(), // where the sun is as the aircraft lies, and its light
    uSkySeat: v3(), uUpSeat: v3(0, 1, 0), // the horizon's light, and which way is up
    uAcross: v3(1, 0, 0), uOver: v3(0, 0, 1),      // two directions square to the sun (the scratches go round it)
    uBox: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },      // each screen: x0, x1, y0, y1 from the eye (all 0: none there)
    uPanelZ: { value: -0.78 },            // how far ahead they stand
    uDaySeat: day ?? { value: new THREE.Vector2(1, 1) },      // how much of the sun and the sky the paint gives back (the jet's own: less at noon)
    uGlowTint: v3(0.16, 0.62, 0.38),      // the colour of what glows on the panel: green screens, or the warm lamps of round dials
    uGlowing: { value: 0.1 },             // how much of the screens' light is seen on other things: hardly any by day
    uSeatCoat: { value: new THREE.Color(0.15, 0.155, 0.16) },      // the coat it wears, as its own tail shows it in the mirrors (jet.js puts the paint's there)
    uSeatWorn: { value: 0.5 },                // how old the inside is: 1 chipped and rubbed, 0 clean
    uWet: { value: 0 }, uSeatTime: { value: 0 },
    uTilt: v3(1, 0, 0),                   // the artificial horizon: the bank's cosine and sine, the pitch in degrees
    uSeatView: { value: new THREE.Matrix3() },       // from the aircraft's axes to the camera's
    uProbe: probe ?? { value: null },     // (one dot of picture, the jet's own: how much of the sun gets past the clouds)
  };
}

const PARS = /* glsl */`
uniform sampler2D uGrain; uniform vec3 uSunSeat, uSunCol, uSkySeat, uUpSeat; uniform vec4 uBox[3]; uniform float uPanelZ, uGlowing; uniform vec3 uGlowTint;`;
const SHADE = /* glsl */`
// (the two shoulders and the helmet, asked only where the sun is on this side of the thing at all; where he hides it wholly, no look at the shadows either: round 30)
float seatClear() {
        float sClear = 1.0, own = 1.0 - MADE_OF(5.0);
        if (uSunSeat.y > -0.1 && uSunCol.r > 1.5) for (int i = 0; i < 2; i++) {      // (not by moonlight: nobody would see it. Of the two shoulders only the one on this point's way to the sun)
          vec3 c = (i == 0 ? vec3(0.0, 0.02, 0.14) : vec3(vSeatAt.x + uSunSeat.x * 0.45 > 0.0 ? 0.13 : -0.13, -0.36, 0.20)) - vSeatAt; float t = dot(c, uSunSeat), r = i == 0 ? 0.145 : 0.17;
          if (t > 0.12) sClear *= 1.0 - own * clamp((r - length(c - uSunSeat * t)) / (0.018 + 0.03 * t) + 0.5, 0.0, 1.0);
        }
        return sClear;
}`;
const AT = /* glsl */`
attribute float kind; varying vec3 vSeatAt, vSeatN, vSeatK; uniform vec3 uSeatEye;`;

// A lit, vertex-coloured surface inside the cockpit. `m` has already been through the jet's own wrapper.
// What each corner is made of comes with it (`kind`: KIND in src/aircraft/cockpits.js; a shape without it is paint), and on boxes and keys
// `uv` runs from -1 to 1 across each face, so their edges are found (round 18): rubbed bright, a millimetre wide or a dot, whichever is more.
export function seatSurface(m, U) {
  const first = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    first(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + AT)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeatAt = position - uSeatEye; vSeatN = normal; vSeatK = vec3(uv, kind);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>' + PARS + '\nvarying vec3 vSeatAt, vSeatN, vSeatK; uniform vec2 uDaySeat; uniform float uSeatWorn; uniform vec3 uSeatCoat;\n#define MADE_OF(n) step(abs(vSeatK.z - n), 0.5)\n' + SHADE)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        vec3 sN = normalize(vSeatN) * (gl_FrontFacing ? 1.0 : -1.0), sA = abs(sN);
        vec2 sAt = sA.y > max(sA.x, sA.z) ? vSeatAt.xz : sA.x > sA.z ? vSeatAt.zy : vSeatAt.xy;
        float sTone = max(vColor.r, max(vColor.g, vColor.b)), sUp = smoothstep(0.35, 0.8, sN.y), sPx = length(fwidth(vSeatAt)) + 1e-6; vec2 sPer = fwidth(vSeatK.xy);      // (sPx: how wide one dot of the picture is here, metres)
        // (round 30: what only paint has is asked of paint and what only cloth has of cloth: every point of the inside asked for all of it. To the last bit the same picture)
        float sHood = MADE_OF(1.0), sMetal = MADE_OF(2.0), sRubber = MADE_OF(3.0), sLens = MADE_OF(4.0), sGlove = MADE_OF(5.0), sPlastic = MADE_OF(6.0), sLamp = MADE_OF(7.0), sPaint = MADE_OF(0.0);
        float sCloth = max(sHood, sPaint * (1.0 - smoothstep(0.036, 0.05, sTone)) * sUp), sSoft = max(sCloth, sGlove);      // (the coaming; and gloves and sleeves)
        vec4 sFine = texture2D(uGrain, sAt * 5.3), sWide = texture2D(uGrain, sAt * 0.9 + 0.37), sLong = texture2D(uGrain, sGlove > 0.5 ? sAt * 2.7 + 0.2 : sAt.yx * vec2(0.6, 3.3) + 0.11);
        // the edges of boxes and keys
        vec2 sSide = (1.0 - abs(vSeatK.xy)) / max(sPer, vec2(1e-5)); float sRim = 0.0, sIn = min(sSide.x, sSide.y) * sPx, sWide1 = max(0.0011, sPx * 1.3);
        if (sIn < sWide1 && vSeatK.x <= 1.5) sRim = (1.0 - smoothstep(0.0, sWide1, sIn)) * clamp(0.0016 / sPx, 0.4, 1.0);
        // rubbed through to the metal: where the broad cloud and the fine one both run high, on edges, and down the ridge of a casting where hands and helmets pass
        float sChip = 0.0, sBare = 0.0, sScuff = 0.0; if (sPaint + sMetal + sPlastic > 0.5) {
        float sRidge = 0.0; if (sMetal > 0.5) sRidge = smoothstep(0.80, 0.97, -dot(sN, normalize(vSeatAt)));
        sChip = sPaint * step(0.03, sTone) * clamp((sWide.r * 0.8 + sFine.b * 0.42 - 0.875 + 0.16 * uSeatWorn) * 14.0, 0.0, 1.0);      // (its first half is the primer's edge)
        sBare = max(clamp(sChip * 2.0 - 1.0, 0.0, 1.0), max((sPaint + sMetal) * sRim * smoothstep(0.40, 0.62, sWide.g * 0.6 + sFine.r * 0.5), 0.8 * sRidge * smoothstep(0.62, 0.80, sWide.g * 0.35 + sFine.b * 0.5 + sLong.g * 0.35)));
        // and scuffed by boots and buckles, in long thin lines
        if (sLong.b < 0.075) sScuff = (sPaint * step(0.03, sTone) + 0.8 * sMetal + 0.5 * sPlastic) * smoothstep(0.075, 0.0, sLong.b) * smoothstep(0.46, 0.66, sWide.g) * (1.0 - sSoft); }
        // woven: canvas over the coaming, a finer cloth on the pilot; both blur to plain cloth where a dot is wider than a thread
        float sThread = 0.0, sKnit = 0.0; if (sSoft > 0.0 && sPx < 0.0011) { vec2 sWeave = sAt * (sHood > 0.5 ? 2700.0 : 3500.0); sThread = sSoft * (1.0 - smoothstep(0.00035, 0.0011, sPx)); sKnit = sin(sWeave.x) * sin(sWeave.y); }
        float sFold = sGlove * (sLong.r * 0.65 + sLong.g * 0.5 - 0.55);      // (creases)
        diffuseColor.rgb *= mix(1.0 + (sFine.r - 0.5) * 0.5 + (sWide.g - 0.5) * (0.4 + 0.8 * uSeatWorn), 0.62 + 0.76 * sFine.a, sCloth) * (1.0 + 0.3 * sThread * sKnit + 1.5 * sFold) * (1.0 + 0.55 * sRim * (1.0 - sLamp));
        diffuseColor.rgb *= 1.0 - 0.42 * sHood - 0.12 * sRubber;                                            // (a coaming is blacker than anything else in the picture, or the windscreen shows it)
        diffuseColor.rgb *= 1.0 - 0.68 * sLamp;                                                              // (an unlit lamp is dark glass with a little colour in it)
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.115, 0.118, 0.062), min(sChip * 1.5, 0.75)), vec3(0.2, 0.2, 0.195), sBare * 0.7 + sScuff * (0.12 + 0.33 * uSeatWorn));
        // three or four letters' worth of pale print on a key's face: too small to be read, and missed when it is not there
        float sPlate = sPaint * step(0.17, sTone), sPrint = 0.0; if (sPlastic + sPlate > 0.5 && sPer.y < 0.26 && abs(vSeatK.y - 0.05) < 0.13 + 2.0 * sPer.y) { sPrint = (sPlastic + sPlate) * step(1e-5, min(sPer.x, sPer.y)) * (1.0 - smoothstep(0.12, 0.26, sPer.y)) * (1.0 - smoothstep(0.13, 0.13 + 2.0 * sPer.y, abs(vSeatK.y - 0.05))) * (1.0 - smoothstep(0.5, 0.5 + 2.0 * sPer.x, abs(vSeatK.x))) * step(0.28, fract(vSeatK.x * 3.3 + 0.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.34, 0.34, 0.31), vec3(0.02), sPlate), sPrint * 0.75); }      // (dark letters on a pale placard)
        // dust: on what faces up, thickest in corners and where no sleeve wipes it; and grey salt rubbed into the black cloth
        if (sUp + sHood > 0.0) diffuseColor.rgb += vec3(0.0115, 0.0105, 0.0085) * (sUp * smoothstep(0.35, 0.8, sWide.r) * (1.0 + 0.8 * sFine.g) + 0.7 * sHood * smoothstep(0.55, 0.75, sWide.b + 0.25 * sFine.r));
        // the pilot is in the light's way: a helmet and two shoulders between the sun and the panel, soft at the edge as the sun is wide
        float sMirror = step(1.5, vSeatK.x), sOwn = step(3.5, vSeatK.x); sMirror -= sOwn; diffuseColor.rgb *= 1.0 - sMirror;
        if (sOwn > 0.5) diffuseColor.rgb = uSeatCoat * (sTone * 8.5);      // (its own back and tail, seen in them: the coat's colour, darker toward the foot as the shape has it. It was one grey for all)`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
        roughnessFactor = roughnessFactor * (0.72 + 0.4 * sFine.g) * sPaint + sMetal * (0.40 + 0.3 * sFine.g) + sRubber * (0.66 + 0.25 * sWide.g) + sLens * 0.12 + sPlastic * (0.44 + 0.34 * sWide.r) + sLamp * 0.3;
        roughnessFactor = clamp(mix(mix(roughnessFactor, 0.97, sSoft), 0.36, sBare), 0.1, 1.0);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor * (1.0 - sSoft), 0.7, max(sBare, 0.45 * sMetal));')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        normal += (sFine.rgb - 0.5) * mix(0.16 - 0.08 * (sMetal + sPlastic + sLamp + sLens), 0.3, sCloth); if (sGlove > 0.5) normal += (sLong.rgb - 0.5) * vec3(0.75, 0.75, 0.0); normal = normalize(normal);`)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        // what is lit from within after dark: the green lamps (red and amber ones are warnings: they stay dark until src/hurt-show.js lights them), and the pale placards, whose lettering has a lamp behind it
        { if (sLamp > 0.5 && vColor.g >= vColor.r) totalEmissiveRadiance += vColor.rgb * (0.02 + 2.2 * uGlowing);
          if (sPaint > 0.5 && sTone > 0.15) { float grey = 1.0 - smoothstep(0.1, 0.3, (sTone - min(vColor.r, min(vColor.g, vColor.b))) / max(sTone, 1e-3)); totalEmissiveRadiance += uGlowTint * (grey * smoothstep(0.15, 0.2, sTone) * uGlowing * 0.42 * (0.6 + 0.8 * sFine.r)); }
          if (sPrint > 0.0) totalEmissiveRadiance += uGlowTint * (sPrint * uGlowing * (0.6 - 0.95 * sPlate));
          // the two mirrors, a little domed: the sky and the sea behind, the horizon leaning as the aircraft does, the sun when it is back there
          if (sMirror > 0.5) { vec3 r = normalize(vec3(sign(vSeatAt.x) * 0.16 + (vSeatK.x - 2.5) * 0.7, vSeatK.y * 0.17 - 0.03, 1.0)); float up = dot(r, uUpSeat), sun = max(dot(r, uSunSeat), 0.0);
            totalEmissiveRadiance += (uSkySeat * (up > 0.0 ? mix(0.95, 0.42, smoothstep(0.0, 0.45, up)) : mix(0.62, 0.2, smoothstep(0.0, -0.16, up))) + uSunCol * (0.4 * pow(sun, 3000.0) + 0.006 * pow(sun, 60.0))) * (0.72 + 0.3 * sWide.g) * (1.0 - 0.45 * smoothstep(0.7, 1.0, max(abs(vSeatK.y), abs(vSeatK.x * 2.0 - 5.0)))); } }`)
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        {
          // the deeper in the tub, the less sky there is to be lit by (round 25: 0.32 of it at the floor, not 0.16: nobody's legs are in the way now)
          float open = mix(0.32, 1.0, smoothstep(-0.95, -0.12, vSeatAt.y)) * mix(0.6, 1.0, smoothstep(-0.5, 0.5, sN.y));
          // (and the pilot and the coaming stand between the panel and most of it)
          open *= mix(1.0, 0.62, (1.0 - sGlove) * smoothstep(-0.20, -0.30, vSeatAt.y) * smoothstep(0.3, 0.9, sN.z));
          reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722))), 0.45);      // (under a blue sky the whole inside was blue: half of what comes in has been round the tub first)
          reflectedLight.indirectDiffuse *= open * uDaySeat.y; reflectedLight.indirectSpecular *= open * (1.0 - 0.7 * sLens); reflectedLight.directDiffuse *= uDaySeat.x; reflectedLight.directSpecular *= uDaySeat.x;
          // cloth has a nap: it catches the light along its edge, warm toward the sun
          if (sSoft + sMetal + sRubber > 0.0) { float graze = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); graze *= graze * graze;
          reflectedLight.indirectSpecular += graze * (uSkySeat * (0.02 * sCloth + 0.035 * sGlove + 0.10 * (sMetal + 0.6 * sRubber) * open) + (sCloth + 0.7 * sGlove) * uSunCol * 0.0011 * max(uSunSeat.y + 0.15, 0.0)); }
          // the screens light what is near them and behind them
          vec3 near = vec3(0.0);
          if (uGlowing > 0.07) for (int i = 0; i < 3; i++) {      // (not by day: nobody would see that)
            vec4 b = uBox[i]; if (b.y <= b.x) continue;
            vec3 d = vec3((b.x + b.y) * 0.5, (b.z + b.w) * 0.5, uPanelZ) - vSeatAt; float l2 = dot(d, d) + 0.004, l = sqrt(l2);
            near += uGlowTint * max(0.0, dot(sN, d) / l) * max(0.0, -d.z / l) * (b.y - b.x) * (b.w - b.z) / l2;
          }
          reflectedLight.indirectDiffuse += near * uGlowing * 2.4 * (diffuseColor.rgb + 0.02);
          #ifdef JET_PROBE
            float sSunny = jetProbe.r;
          #else
            float sSunny = texture2D(uProbe, vec2(0.5)).r;
          #endif
          // the sun that falls in on one side lights the other side from there: warm, with a low sun, where the sky's own light is blue
          reflectedLight.indirectDiffuse += uSunCol * vec3(1.0, 0.86, 0.7) * diffuseColor.rgb * (sSunny * 0.045 * uDaySeat.x * open * smoothstep(-0.3, 0.3, uSunSeat.y) * (0.55 - 0.45 * dot(sN, uSunSeat)));
        }`);
    // (the sun's own light, before the frame's shadow is taken from it: three.js's text for it is opened here if the jet's wrapper has not already)
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin)
      .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if ( dot( geometryNormal, directLight.direction ) > 0.0 ) { directLight.color *= seatClear(); if ( directLight.color.r <= 0.0 ) directLight.visible = false; }');
  };
  m.customProgramCacheKey = () => 'veil-seat';
  return m;
}

// A screen (a square of picture) or, with `dome`, a round dial's face, under glass. `m` is a MeshBasicMaterial with a map.
// With `horizon` there is no picture to send at all (round 18): the artificial horizon is worked out where it is drawn, from the bank and the pitch in
// `uTilt`, as sharp as the glass it is on and as smooth as the flying; its map is only the ladder's figures, painted once (horizonFigures, cockpit.js).
// Both kinds are one program, so a cockpit with a horizon dial never needs a shader the last one had not.
const HORIZON = /* glsl */`
vec3 seatHorizon(vec2 at) {
  vec2 p = (at - 0.5) * 128.0, l = vec2(p.x * uTilt.x + p.y * uTilt.y, p.y * uTilt.x - p.x * uTilt.y); float dot1 = max(fwidth(at.x), fwidth(at.y)) * 128.0 + 1e-4;      // (as if it were 128 across; dot1: one dot of the picture)
  float up = l.y + uTilt.z * 1.7, line = up / 17.0, n = floor(line + 0.5), off = up - n * 17.0, third = step(abs(mod(n + 30.0, 3.0)), 0.5), wide = mix(9.0, 16.0, third);
  vec3 c = mix(mix(vec3(0.105, 0.045, 0.014), vec3(0.055, 0.025, 0.009), clamp(-up / 90.0, 0.0, 1.0)), mix(vec3(0.020, 0.115, 0.215), vec3(0.004, 0.030, 0.085), clamp(up / 120.0, 0.0, 1.0)), smoothstep(-dot1, dot1, up));
  float edge = 0.55 + 0.5 * dot1, some = step(abs(n), 9.0) * (n == 0.0 ? 1.0 : step(length(p), 46.0)), ink = smoothstep(edge + dot1 * 0.5, edge - dot1 * 0.5, abs(off)) * step(abs(l.x), n == 0.0 ? 90.0 : wide) * some;
  vec2 f = vec2((l.x - wide - 2.0) / 13.0, off / 13.0 + 0.5); if (third > 0.5 && n != 0.0 && some > 0.5 && f.x > 0.02 && f.x < 0.98 && f.y > 0.02 && f.y < 0.98) ink = max(ink, texture2D(map, vec2((abs(n) / 3.0 - 1.0 + f.x) * 0.25, f.y)).r);
  float r = length(l), a = atan(l.x, l.y) * 57.29578, tick = abs(a - 30.0 * floor(a / 30.0 + 0.5)) * r * 0.01745;      // the bank's marks, every thirty degrees, and the pointer under them
  ink = max(ink, smoothstep(edge + dot1 * 0.5, edge - dot1 * 0.5, tick) * step(abs(a), 65.0) * step(49.0, r) * step(r, 55.0));
  c = mix(c, vec3(0.80, 0.92, 0.85), ink);
  // the little fixed aeroplane
  vec2 q = vec2(abs(p.x), p.y); float w = min(length(vec2(q.x - clamp(q.x, 12.0, 30.0), q.y)), abs(q.x + q.y * -1.0 - 12.0) * 0.7071 + 90.0 * (step(12.6, q.x) + step(q.x, 5.6))), t = max(abs(p.x) - (47.5 - p.y) * 0.55, max(p.y - 47.5, 41.5 - p.y));
  w = min(w - 1.6, min(length(p) - 1.7, t)); return mix(c, vec3(1.0, 0.55, 0.145), smoothstep(0.5 * dot1, -0.5 * dot1, w));
}`;
export function behindGlass(m, U, dome = false, horizon = false) {
  const own = { uHorizon: { value: horizon ? 1 : 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTilt, vPane; varying vec2 vFace; uniform mat3 uSeatView;')
      // (the line of sight and the way the glass faces, both in the aircraft's axes: a compass card turns, its glass does not)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vFace = uv; vTilt = normalize(-mvPosition.xyz) * uSeatView;
        vPane = normalize(mat3(modelViewMatrix) * ${dome ? 'vec3(position.xy * 0.62, 1.0)' : 'normal'}) * uSeatView;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + PARS + '\nuniform sampler2D uProbe; uniform float uHorizon; uniform vec3 uTilt; varying vec3 vTilt, vPane; varying vec2 vFace;')
      .replace('void main() {', HORIZON + '\nvoid main() {')
      .replace('#include <map_fragment>', dome ? /* glsl */`
        if (uHorizon > 0.5) diffuseColor.rgb *= seatHorizon(vMapUv); else diffuseColor *= texture2D(map, vMapUv);
        float fromMid = length(vFace - 0.5) * 2.0;
        diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.72, 1.0, fromMid) - 0.25 * smoothstep(0.5, 1.0, fromMid);` : /* glsl */`
        // the picture is 5 mm behind the glass, so its frame hides a little of one edge and shades the rest
        vec2 q = vMapUv - vTilt.xy / max(vTilt.z, 0.3) * 0.028, e = min(q, 1.0 - q);
        if (uHorizon > 0.5) diffuseColor.rgb *= seatHorizon(q); else diffuseColor *= texture2D(map, clamp(q, 0.0, 1.0));
        diffuseColor.rgb *= smoothstep(-0.004, 0.012, min(e.x, e.y)) * (0.8 + 0.2 * smoothstep(0.0, 0.16, min(e.x, e.y)));
        diffuseColor.rgb += vec3(0.0016, 0.0034, 0.0026);      // (a lit screen is never quite black)`)
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          vec3 n = normalize(vPane), v = normalize(vTilt), r = reflect(-v, n); float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
          vec4 rub = texture2D(uGrain, vFace * ${dome ? '0.35' : '0.8'} + 0.19);
          float sky = smoothstep(${dome ? '0.05, 0.42' : '-0.5, 0.5'}, dot(r, uUpSeat) + (rub.g - 0.5) * 0.25);
          outgoingLight += uSkySeat * sky * (${dome ? '0.075' : '0.016'} + 0.5 * edge) * (0.75 + 0.5 * rub.r);
          // the sun on the glass, when it is behind the pilot: a small hard glint with a smear of finger marks round it
          float s = max(dot(r, uSunSeat), 0.0); outgoingLight += uSunCol * texture2D(uProbe, vec2(0.5)).r * (pow(s, 700.0) * 0.05 + pow(s, 24.0) * 0.0006 * smoothstep(0.45, 0.75, rub.r));
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'seat-glass-' + (dome ? 'dome' : 'flat');
  return m;
}

// The head-up plate: a tint, and its cut edges at the sides and along the top, a millimetre and a half of glass seen end on. Each dot of the picture takes as much
// of the line as covers it, so it never breaks up or flickers however small the picture is.
export function glassPlate(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlate;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlate = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlate;').replace('#include <opaque_fragment>', /* glsl */`
      { vec2 e = vec2(min(vPlate.x, 1.0 - vPlate.x), 1.0 - vPlate.y), w = fwidth(vPlate) + 1e-6, on = clamp((min(e + 0.5 * w, vec2(0.0034, 0.0046)) - max(e - 0.5 * w, vec2(0.0))) / w, 0.0, 1.0);
        float line = max(on.x * smoothstep(0.0, 0.5, vPlate.y), on.y); outgoingLight *= mix(vec3(1.0), vec3(1.5, 0.75, 0.95), line); diffuseColor.a = mix(diffuseColor.a, 0.8, line); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'seat-plate';
  return m;
}

// The canopy from inside, one draw over the view: everything is laid on thinly and most of the picture gets nothing.
export function makeHood(U) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uHoodCheap: { value: 0 } },
    // (Round 19: it covers the whole view, so whatever changes slowly is worked out at the corners of the glass, and every soft edge that nobody can tell from a straight ramp is one:
    // by day, dry, a third of the sums it took. The line of sight and its reflection stay with each point, or the horizon in the glass would be a polygon.)
    vertexShader: `uniform vec3 uSeatEye, uSunSeat, uSunCol, uSkySeat, uUpSeat; varying vec3 vAt, vN, vTo, vDust, vTub, vMine; varying float vRound;` + /* glsl */`
      void main() {
        vAt = position - uSeatEye; vec4 mv = modelViewMatrix * vec4(position, 1.0); vTo = mv.xyz * mat3(modelViewMatrix); gl_Position = projectionMatrix * mv;
        vec3 d = normalize(vTo), shine = uSunCol * max(uSunSeat.y, 0.0); vN = normal * (dot(d, normal) < 0.0 ? -1.0 : 1.0);
        vDust = uSkySeat * 0.05 + uSunCol * 0.0014 * pow(max(dot(d, uSunSeat), 0.0), 5.0);                                     // the light the dust takes: the sky's, and the sun's when that is ahead
        vTub = uSkySeat * 0.035 + shine * 0.0009;                                                                             // the inside with the sun on its coaming
        vMine = uSkySeat * (0.10 + 0.12 * max(0.0, dot(normalize(vAt), uUpSeat))) + shine * 0.0030;                           // the pilot's own helmet
        vRound = atan(vAt.x, vAt.y + 0.7) * 46.0;                                                                             // (where the rain runs)
      }`,
    fragmentShader: PARS + /* glsl */`
      uniform sampler2D uProbe; uniform vec3 uAcross, uOver; uniform float uWet, uSeatTime, uHoodCheap;
      varying vec3 vAt, vN, vTo, vDust, vTub, vMine; varying float vRound;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ramp(float x) { return clamp(x, 0.0, 1.0); }
      void main() {
        vec3 d = normalize(vTo); float lean = dot(d, vN), f = 1.0 - lean, f2 = f * f; f *= f2 * f2;
        // What the glass gives back of the inside and of the far side's sky, a twelfth of it, as two bare faces of clear plastic do, more where it curves away (round 18). The line of sight thrown
        // back: up and out through the glass it finds the sky, a dark sea under it; down, the tub with the sun on its coaming; straight back, the pilot's own helmet.
        vec3 r = d - (2.0 * lean) * vN; float up = dot(r, uUpSeat);
        float side = vAt.x + r.x * max(0.0, (-0.27 - vAt.y) / min(r.y, -0.02)), tub = ramp(0.25 - 12.5 * r.y) * ramp(4.6 - 10.0 * abs(side));
        vec3 m = vec3(0.0, 0.03, 0.12) - vAt; float b0 = dot(m, r), mine = b0 > 0.0 ? ramp(1.9 - 66.0 * (dot(m, m) - b0 * b0)) : 0.0;
        vec3 back = mix(mix(uSkySeat * mix(0.22, 1.0 - 0.6 * ramp(up * 1.5), ramp(0.4 + 20.0 * up)), vTub, tub), vMine, mine);
        float give = 0.08 + 0.5 * f, a = 0.35 * give; vec3 col = back * give;
        // dust and the smear of a cloth, low down along the frame, where nobody can wipe
        float c = dot(d, uSunSeat), low = ramp(-0.08 - 4.2 * vAt.y);
        if (low > 0.0) { vec4 rub = texture2D(uGrain, vec2(vAt.z * 1.7, vAt.y * 1.1 + vAt.x)); float film = low * (0.25 + 0.75 * ramp(rub.r * 2.9 - 1.0)) * (0.6 + 0.8 * rub.g); col += vDust * film; a += 0.05 * film; }
        // fine scratches: only those square to the line to the sun light up, so they lie in arcs round it
        if (c > 0.55 && uHoodCheap < 0.5) {
          vec2 p = vec2(dot(d, uAcross), dot(d, uOver)); float off = length(p), e = exp2(-2.885 * off), e2 = e * e;
          vec4 arc = texture2D(uGrain, vec2(off * 7.0, atan(p.y, p.x) * 0.48)); float here = texture2D(uGrain, vAt.xz * 2.7 + vAt.y).r;
          float glint = ramp(1.0 - 7.7 * arc.b) * ramp(here * 4.2 - 1.75) + 0.10 * ramp(arc.a * 10.0 - 9.0) * here;
          col += uSunCol * (texture2D(uProbe, vec2(0.5)).r * (glint * 0.1 * e * e2 + 0.004 * e * e2 * e2 * here) * ramp(25.0 * off - 0.25));
        }
        // the screens' faint image overhead
        if (uGlowing > 0.07 && r.z < -0.05) {      // (not by day)
          float t = (uPanelZ - vAt.z) / r.z;
          if (t > 0.0) { vec2 h = vAt.xy + r.xy * t; float see = 0.0;
            for (int i = 0; i < 3; i++) { vec4 b = uBox[i]; vec2 e = min(h - b.xz, b.yw - h); see += ramp(min(e.x, e.y) * 28.0); }
            col += uGlowTint * (see * uGlowing * (0.0224 + 0.192 * f)); }
        }
        // rain is torn into thin runs that crawl back along the glass, each with a small bright bead at its head
        if (uWet > 0.01) {
          vec2 g = vec2(vRound, vAt.z * 4.6); g.x += (texture2D(uGrain, vec2(vAt.z * 0.9, floor(g.x) * 0.13)).r - 0.5) * 1.6;      // (none runs quite straight)
          float lane = floor(g.x), pace = hash(vec2(lane, 3.0)); g.y -= uSeatTime * (1.4 + 3.4 * pace) + pace * 17.0;
          float row = floor(g.y); vec2 k = vec2(hash(vec2(lane, row)), hash(vec2(row, lane + 9.0))), q = vec2(g.x - lane - 0.35 - 0.3 * k.x, 0.93 - g.y + row);
          float on = step(1.0 - 0.6 * uWet, k.y), size = 0.42 + 0.45 * k.x;
          float per = 1.0 / size; vec2 e = vec2(q.x * 4.2, q.y * 27.0 - 0.6) * per; float far = length(e), bead = on * ramp(3.57 - 3.57 * far);
          float run = q.y > 0.0 ? on * ramp(1.0 - 7.7 * per * abs(q.x)) * ramp(1.0 - 2.0 * per * q.y) : 0.0;
          // (a drop is a small lens: the sky stands on its head in it, bright at its foot, dark at its top and round its rim)
          float lens = mix(1.08, 0.34, ramp(e.y + 0.55)) * (1.0 - 0.35 * ramp(far * 2.2 - 1.2));
          col = mix(col, uSkySeat * lens, bead * 0.42) + uSkySeat * (run * 0.10); a = max(a, max(bead * 0.42, run * 0.12));
          if (c > 0.55) col += uSunCol * (texture2D(uProbe, vec2(0.5)).r * (bead + 0.35 * run) * 0.05 * (c - 0.55) * (c - 0.55));      // (and toward the sun they are lit through)
        }
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

// Once a frame from the seat. `turn` is the aircraft's own turn in the world, `sun` where the sun is there, `light` its
// colour and strength, `horizon` the sky's light low down, `dark` 0 at noon to 1 at night, `wet` 0 to 1.
const _q = new THREE.Quaternion();
const _m4 = new THREE.Matrix4();
export function lightSeat(U, turn, sun, light, horizon, dark, wet, time, camera) {
  U.uSeatView.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q.copy(camera.quaternion).invert().multiply(turn)));
  _q.copy(turn).invert();
  const S = U.uSunSeat.value.copy(sun).applyQuaternion(_q);
  U.uUpSeat.value.set(0, 1, 0).applyQuaternion(_q);
  U.uSunCol.value.set(light[0], light[1], light[2]); U.uSkySeat.value.set(horizon[0], horizon[1], horizon[2]);
  const A = U.uAcross.value.set(0, 1, 0); if (Math.abs(S.y) > 0.9) A.set(1, 0, 0);
  A.addScaledVector(S, -A.dot(S)).normalize(); U.uOver.value.crossVectors(S, A);
  U.uGlowing.value = 0.05 + 1.25 * Math.max(0, dark - 0.12); U.uWet.value = wet; U.uSeatTime.value = time % 512;
}
// Where the screens are, for the light they give and their image in the glass: `quads` are lists of corners, or null.
// A panel of round dials and no screen glows too, warm and fainter, from the middle of its dials (`dials`: seat.dials).
export function placeScreens(U, quads, eye, dials = []) {
  const only = !quads.some(Boolean) && dials.length > 0;
  if (only) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, dz = 0; for (const d of dials) { const [x, y, at] = d.centre; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); dz += at / dials.length; }
    const w = Math.min(0.2, (x1 - x0) / 3), mid = (x0 + x1) / 2, lo = y0 + (y1 - y0) * 0.2, hi = y1 - (y1 - y0) * 0.2; quads = [mid - 1.4 * w, mid, mid + 1.4 * w].map(x => [[x - w / 2, lo, dz], [x + w / 2, hi, dz]]); }
  if (only) U.uGlowTint.value.set(0.42, 0.25, 0.12); else U.uGlowTint.value.set(0.16, 0.62, 0.38);
  let z = 0, n = 0;
  U.uBox.value.forEach((b, i) => {
    const q = quads[i]; b.set(0, 0, 0, 0); if (!q) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of q) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); z += c[2]; n++; }
    b.set(x0 - eye.x, x1 - eye.x, y0 - eye.y, y1 - eye.y);
  });
  U.uPanelZ.value = n ? z / n - eye.z : -0.78;
  U.uSeatEye.value.copy(eye);
}
