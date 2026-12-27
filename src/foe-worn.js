// What weather and use do to steel, concrete, earth and cloth: the paint of the small ships (src/ships.js) and of the ground sites
// (src/sites.js), one shader for both. As with the aircraft (src/foe-paint.js) nothing is loaded: it reads the game's own noise,
// in the thing's own metres, and lets each detail go as a pixel grows to cover it.
//
// A corner carries `aNook`: how open to the sky it is (the dark in the corners between things), and what it is made of:
//   0 painted steel   1 a camouflage net, with holes   2 earth thrown up (+0.45 at its outer edge, where it frays into the grass)
//   3 concrete (+0.45 at its edge: dirt creeps in)   4 a row of windows   5 a stack of boxes, corrugated   6 a ship's side (+0.45: one that is looked after, fewer patches and less rust)   7 a deck   8 ice   9 a rail
//   10 the inside of a ship where she has broken in two
// The first number (how open to the sky) says two things more: less than nothing, it belongs to the after half of a ship; over 1.5 (2 added),
// it is of what falls over: a warship's mast, a radar's tower.
// What has happened to it is one `aHurt` an instance (`hurtRoom`, src/ships.js): how burnt it is, 0 to 1, with 2 x (200 + how far over the mast has
// fallen, in hundredths) added; how far a ship has broken (radians); and where she was hit, twice: 200 + metres aft of her middle, less than nothing on her left side.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { crevices, PAINT_NORMAL } from './foe-paint.js';

// ship: 1 for what floats: it gives back as much of a high sun as the great ships and the aircraft do (`uDay`, src/effects.js), and is not twice as pale as they are
// back: where along her a ship breaks (z); fall: the foot of what falls over
// How much of the sun the clouds let through to a place, as the land about it has it (CLOUD_SUN in src/land-worn.js, by the names the fight's paint knows its maps): what stands in a
// cloud's shade is as dark as its field and its sea. (round 18: a site shone in the dawn on a hill that had no sun)
export const CLOUD_OVER = /* glsl */`
#ifdef UNDER_CLOUD
uniform sampler2D uFarMap; uniform vec3 uFarDrift; uniform float uFarLow;
float cloudOver(vec2 at, vec3 sun) { vec2 w = textureLod(uFarMap, (at - uFarDrift.xy + sun.xz * ((uFarLow + 350.0) / max(sun.y, 0.0244))) / 65536.0, 0.0).rg; return 1.0 - smoothstep(0.05, 0.55, w.r) * min(0.65 + 1.2 * w.g, 0.90); }
#else
float cloudOver(vec2 at, vec3 sun) { return 1.0; }
#endif`;
// cast: what stands on it and keeps the sun off the rest, as upright drums [x, z, how wide (radius), how high its top is], five at most; ring: a wall of earth round it
// [radius, height, from, to (angles)]. No shadow is drawn anywhere: each point looks toward the sun and asks whether one of these is in the way (`sunlit`).
export const CASTS = 5;
// What hangs on the walls of a warship (round 19): runs of pipe, ladders, louvres, doors, each `bay` metres its own, or nothing. x: what catches the light, y: what lies in shade.
export const FITTINGS = /* glsl */`
vec2 fittings(vec2 on, float salt, float bay, float px) {
  float h = fract(sin(floor(on.x / bay) * 41.3 + floor(on.y / 9.7) * 17.9 + salt) * 913.7), x = (fract(on.x / bay) - 0.5) * bay + (h - 0.5) * 1.4, y = fract(on.y / 3.4) * 3.4; vec2 f = vec2(0.0);
  if (h > 0.62) { f.x = 1.0 - smoothstep(0.07, 0.10 + px, min(abs(x), abs(x - 0.42))); f.y = (1.0 - smoothstep(0.12, 0.26 + px, abs(x - 0.62))) * 0.8; }
  else if (h > 0.44) { f.x = max(1.0 - smoothstep(0.03, 0.05 + px, abs(abs(x) - 0.27)), step(abs(x), 0.27) * (1.0 - smoothstep(0.03, 0.05 + px, abs(fract(on.y / 0.42) - 0.5) * 0.42))); f.y = step(abs(x), 0.3) * 0.22; }
  else if (h > 0.24) { vec2 q = abs(vec2(x, y - 1.9)) - vec2(0.62, 0.42); float d = max(q.x, q.y); f.y = (1.0 - smoothstep(-px, px, d)) * (0.55 + 0.3 * step(0.5, fract(y / 0.17)) * step(px, 0.09)); f.x = (1.0 - smoothstep(0.05, 0.07 + px, abs(d))) * 0.6; }
  else if (h > 0.10) { vec2 q = abs(vec2(x, y - 1.0)) - vec2(0.40, 0.95); float d = max(q.x, q.y); f.y = (1.0 - smoothstep(0.02, 0.05 + px, abs(d))) * 0.9 + (1.0 - smoothstep(-px, px, d)) * 0.22; }
  return f;
}`;
export function wornMaterial(far, noise = null, ship = 0, back = 0, fall = [0, 1.2, 0], cast = [], ring = [0, 0, 0, 0]) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 }), far), base = mat.onBeforeCompile, under = !!far?.uFarMap;
  mat.onBeforeCompile = sh => {
    base(sh); if (under) sh.vertexShader = '#define UNDER_CLOUD\n' + sh.vertexShader; sh.uniforms.uGrit = { value: noise ?? GREY }; sh.uniforms.uTame = far?.uDay ?? { value: new THREE.Vector2(1, 1) }; sh.uniforms.uShip = { value: ship }; sh.uniforms.uBack = { value: back }; sh.uniforms.uSunTo = far?.uSunTo ?? { value: new THREE.Vector3(0, 1, 0) }; sh.uniforms.uCast = { value: Array.from({ length: CASTS }, (_, i) => new THREE.Vector4(...(cast[i] ?? [0, 0, 0, 0]))) }; sh.uniforms.uRing = { value: new THREE.Vector4(...ring) }; sh.uniforms.uFall = { value: new THREE.Vector3(...fall) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aNook; attribute vec4 aHurt; varying vec3 vBody, vSide, vPaint; varying vec2 vNook; flat varying vec4 vHurt; uniform float uShip, uBack; uniform vec3 uFall, uSunTo; varying vec3 vSunTo; varying float vSunAt;
        ${CLOUD_OVER}
        // what is broken is moved here: a mast over the side, a ship's two halves, what a fire has crumpled on a wrecked site
        void ruin(inout vec3 p, inout vec3 n) {
          float over = floor(aHurt.x * 0.5), burnt = aHurt.x - over * 2.0; bool falls = abs(aNook.x) > 1.5;
          if (falls && over > 0.5) { float a = (over - 200.0) * 0.01, c = cos(a), s = sin(a); vec2 q = p.xy - uFall.xy; p.xy = uFall.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
          if (uShip < 0.5 && !falls && aNook.y < 1.5 && burnt > 0.55 && p.y > 1.4) { float k = smoothstep(0.55, 1.0, burnt), w = 0.5 + 0.5 * sin(p.x * 0.83 + 1.7) * cos(p.z * 0.71 + p.x * 0.3), h = p.y - 1.2; p.y = 1.2 + h * mix(1.0, 0.24 + 0.55 * w, k); p.xz += vec2(sin(p.z * 1.3 + h * 1.9), cos(p.x * 1.1 + h * 1.6)) * 0.16 * k * min(h, 5.0); }
          if (aHurt.y > 0.0) { float half0 = aNook.x < 0.0 ? 1.0 : -1.0, a = aHurt.y, c = cos(a), s = sin(a) * half0; vec2 q = p.yz - vec2(7.0, uBack); p.yz = vec2(7.0, uBack) + vec2(q.x * c + q.y * s, q.y * c - q.x * s); p.z += half0 * max(a - 0.06, 0.0) * 13.0; n.yz = vec2(n.y * c + n.z * s, n.z * c - n.y * s); }
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 ruined = position; ruin(ruined, objectNormal); if (uShip > 0.5 && mod(aHurt.x, 2.0) > 0.9 && abs(color.b - 0.0093) < 0.0002) ruined = vec3(0.0, -3.0, 0.0);      // (her crew, once she burns: gone)
        #ifdef USE_INSTANCING
        vSunTo = transpose(mat3(instanceMatrix)) * uSunTo;
        #else
        vSunTo = transpose(mat3(modelMatrix)) * uSunTo;
        #endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = ruined; vBody = position; vSide = normal; vPaint = color.rgb; vNook = vec2(abs(aNook.x) - (abs(aNook.x) > 1.5 ? 2.0 : 0.0), aNook.y); vHurt = vec4(aHurt.x - floor(aHurt.x * 0.5) * 2.0, aHurt.yzw);\n vSunAt = uShip < 0.5 ? 1.0 - aHurt.w : 1.0;\n#ifdef USE_INSTANCING\n vSunAt *= cloudOver(instanceMatrix[3].xz, uSunTo);\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBody, vSide, vPaint; varying vec2 vNook; flat varying vec4 vHurt; uniform sampler2D uGrit; uniform vec2 uTame; uniform float uShip; uniform vec4 uCast[${CASTS}], uRing; varying vec3 vSunTo; varying float vSunAt; float sunlit = 1.0, swells = 0.0, sheen = 0.0, glass = 0.0;
        ${FITTINGS}
        float seam(float d, float w, float px) { float h = max(w, px * 1.2); return w / h * (1.0 - smoothstep(h * 0.45, h * 0.95, abs(d))); }
        float mote(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
        float near0(float x, float every) { return (0.5 - abs(fract(x / every) - 0.5)) * every; }      // (metres to the nearest of lines so far apart)`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 coat = diffuseColor.rgb / max(vPaint, vec3(0.004)); float snowy = (1.0 - uShip) * smoothstep(1.15, 1.6, coat.b), charred = min(coat.g, 1.0);      // (a site's one colour: whitewash and snow in the north, soot once it is wrecked)
          float px = max(length(dFdx(vBody)), length(dFdy(vBody))), kind = floor(vNook.y + 0.5), part = max(vNook.y - kind, 0.0) / 0.45, y = vBody.y;
          vec3 n = normalize(vSide), col = diffuseColor.rgb; bool flat0 = abs(n.y) > 0.6; vec2 on = flat0 ? vBody.xz : abs(n.x) > abs(n.z) ? vBody.zy : vBody.xy;
          vec4 a = texture2D(uGrit, on * 0.031 + kind * 0.31), b = texture2D(uGrit, on * 0.19 + 0.4); float fine = clamp(1.5 - px * 3.0, 0.0, 1.0);
          if (kind > 5.5 && kind < 6.5) {      // her side: plates, weeping rust, slime at the water, the plating dished between its frames
            vec4 run = texture2D(uGrit, vec2(on.x * 0.071, y * 0.006 + 0.1)), thin = texture2D(uGrit, vec2(on.x * 0.31, y * 0.017)); vec2 cell = vec2(floor(on.x / 11.0 + 0.5 * mod(floor(y / 2.7), 2.0)), floor(y / 2.7));
            float h = mote(cell + sign(vBody.x) * 13.0) * (1.0 - 0.7 * part) + 0.35 * part, low = 1.0 - smoothstep(0.4, 3.4 + (run.r - 0.5) * 4.0, y), weep = (1.0 - 0.55 * part) * smoothstep(0.52, 0.70, run.g * 0.6 + thin.r * 0.45) * smoothstep(-2.0, 7.0, y);
            col *= (0.88 + 0.2 * h) * (0.80 + 0.42 * a.r); if (h > 0.86) col = mix(col, col * 1.22 + 0.012, 0.7);
            if (vPaint.r > vPaint.b * 3.0) { col = mix(col, vec3(0.125, 0.052, 0.042) * (0.62 + 0.75 * b.r), 0.45 + 0.5 * a.g); col = mix(col, vec3(0.040, 0.036, 0.030), 0.75 * smoothstep(0.47, 0.64, run.g * 0.45 + thin.r * 0.3 + b.g * 0.25)); }          // (the red below: faded, scraped, grown over; never one flat red: round 19)
            col = mix(col, vec3(0.135, 0.058, 0.027) * (0.7 + 0.6 * thin.g), 0.72 * weep); col = mix(col, vec3(0.045, 0.042, 0.026), 0.55 * low);
            col = mix(col, vec3(0.42, 0.42, 0.40), 0.20 * smoothstep(0.5, 0.75, thin.b) * low);          // (salt)
            float s = max(seam(near0(on.x, 11.0), 0.07, px), seam(near0(y, 2.7), 0.06, px)); col *= 1.0 - 0.28 * s;
            swells = fine * 0.028 * cos(on.x * 2.6) * (0.4 + 0.6 * h) * (0.6 + 0.4 * cos(y * 2.3)); sheen = -0.22 * low - 0.1 * h;
          } else if (kind > 9.5) {      // where she broke: decks, the rooms between them, bulkheads, everything black and bent, a fire somewhere inside; its outline torn
            float edge = min(7.0 + 3.6 * step(9.0, vPaint.b * 1e3) - abs(vBody.x), 10.4 - y), rag = (b.r - 0.5) * 3.4 + (a.g - 0.5) * 3.0; if (edge < rag * 0.8 + 0.2) discard;
            float floor0 = seam(near0(y + (a.r - 0.5) * 0.7, 2.7), 0.22, px), wall = seam(near0(vBody.x + (b.g - 0.5) * 0.6, 4.6), 0.18, px), room = mote(vec2(floor(vBody.x / 4.6 + 0.5), floor(y / 2.7 + 0.5)));
            col = mix(vec3(0.010, 0.009, 0.008) + vec3(0.03, 0.022, 0.016) * room * b.g, vec3(0.10, 0.075, 0.055) * (0.5 + b.r), max(floor0, wall)); totalEmissiveRadiance += vec3(1.5, 0.36, 0.045) * smoothstep(0.50, 0.68, a.r * 0.5 + b.g * 0.5) * (1.0 - floor0) * step(0.4, room) * 0.8; sheen = 0.1;
          } else if (kind > 8.5) {      // a rail: three wires and a post every two metres, and nothing between them
            float up = clamp((vPaint.r - 0.301) * 100.0, 0.0, 1.0) * 1.15, w = max(0.055, px * 0.55), q = min(min(abs(up - 1.1), abs(up - 0.72)), abs(up - 0.36)); if (px > 0.55 || (q > w && near0(on.x, 2.0) > w)) discard;
            col = vec3(0.30) * (0.7 + 0.5 * a.r);
          } else if (kind > 7.5) {      // ice: as it is
            col *= 0.94 + 0.12 * a.r;
          } else if (kind > 6.5) {      // a deck: trodden, stained, spotted with rust
            float path = 1.0 - smoothstep(0.8, 1.7, abs(abs(vBody.x) - 4.4) + (b.r - 0.5) * 1.6), rust = smoothstep(0.53, 0.66, a.g * 0.5 + b.g * 0.5);
            col *= 0.72 + 0.52 * a.r; col *= 1.0 - 0.22 * path; col = mix(col, vec3(0.13, 0.06, 0.032), 0.55 * rust); col *= 1.0 - 0.4 * smoothstep(0.55, 0.7, b.r) * smoothstep(0.45, 0.6, a.r); col *= 1.0 - 0.22 * max(seam(near0(on.y, 6.0), 0.08, px), seam(near0(on.x, 2.4), 0.05, px));
            sheen = -0.35 * smoothstep(0.5, 0.64, a.r);
          } else if (kind > 4.5) {      // boxes: ribs, the gaps between tiers, sun-bleached, rusty at the corners, a pale maker's panel on some
            float tier = (y - 11.6) / 2.6; vec2 cell = vec2(floor(on.x / 10.5 + 0.21), floor(tier)); float h = mote(cell + floor(vBody.x)), rib = sin(on.x * 21.0) * clamp(1.4 - px * 9.0, 0.0, 1.0);
            col = mix(col, vec3(dot(col, vec3(0.33))), 0.12 + 0.3 * h) * (0.74 + 0.5 * a.g); if (!flat0) { col *= 1.0 + 0.16 * rib; swells = rib * 0.012; col *= 1.0 - 0.75 * seam(near0(y - 11.6, 2.6), 0.16, px);
              if (h > 0.55) { vec2 q = vec2(fract(on.x / 10.5 + 0.21) - 0.5, fract(tier) - 0.5); col = mix(col, vec3(0.42, 0.42, 0.40), 0.55 * step(abs(q.x + 0.1), 0.24 * h) * step(abs(q.y), 0.17)); } }
            else col *= 1.0 - 0.6 * max(seam(near0(vBody.x + 1.32, 2.64), 0.14, px), 0.0);
            col = mix(col, vec3(0.13, 0.06, 0.03), 0.7 * smoothstep(0.56, 0.68, b.r * 0.6 + texture2D(uGrit, vec2(on.x * 0.4, y * 0.05)).g * 0.42));
          } else if (kind > 3.5) {      // windows: panes, each its own shade, the sky in them
            float q = on.x / 1.35, pane = mote(vec2(floor(q), floor(y / 2.9))), bar0 = seam(near0(on.x, 1.35), 0.17, px); glass = (1.0 - bar0); col = mix(mix(vec3(0.012, 0.017, 0.022), vec3(0.05, 0.052, 0.045), step(0.72, pane)), vec3(0.34), bar0);
          } else if (kind > 2.5) {      // concrete: stained, cracked, tracked over; earth blown in from the edges
            vec4 c = texture2D(uGrit, on * 0.067 + 0.17); float crack = (1.0 - smoothstep(0.0, 0.05 + px * 0.4, c.b)) * clamp(1.3 - px * 5.0, 0.0, 1.0), oil = smoothstep(0.54, 0.68, b.g * 0.55 + a.g * 0.5) , tyre = smoothstep(0.45, 0.75, texture2D(uGrit, vec2(on.x * 0.9, on.y * 0.03)).r) * (1.0 - smoothstep(0.35, 0.6, abs(abs(on.x) - 1.9)));
            float dirt = smoothstep(0.62, 0.98, part * 0.95 + (a.r - 0.5) * 1.1 + (b.r - 0.5) * 0.5);
            col *= 0.50 + 0.42 * a.g; col *= 1.0 - 0.35 * crack; col *= 1.0 - 0.45 * oil; col *= 1.0 - 0.35 * tyre; col = mix(col, vec3(0.125, 0.10, 0.06) * (0.7 + 0.6 * b.r), dirt * 0.92 * (1.0 - snowy)); col = mix(col, vec3(0.50, 0.53, 0.58), snowy * smoothstep(0.35, 0.6, part * 0.4 + a.r * 0.8)); sheen = -0.18 * oil;
          } else if (kind > 1.5) {      // earth
            float edge = part + (b.r - 0.5) * 0.8 + (a.g - 0.5) * 0.7; if (part > 0.02 && (edge > 0.74 || y + (b.r - 0.5) * 1.5 + (b.g - 0.5) * 1.1 + (a.g - 0.5) * 0.8 < 0.12)) discard;          // (it ends in tufts, not along the line where two flat faces meet)
            float rut = (1.0 - smoothstep(0.16, 0.42 + px, abs(abs(vBody.x + 1.6 * sin(vBody.z * 0.06)) - 1.55))) * step(0.0, vBody.z);
            // its outer face is turf and weeds down to the grass round it, the inner one raw: clods, gullies the rain has cut, stones showing, trodden pale where the crew go up and down
            float turn = atan(vBody.x, vBody.z) * 13.0, outer = smoothstep(-0.1, 0.45, dot(normalize(vBody.xz + vec2(1e-3)), n.xz) + n.y * 0.25 - 0.1); vec4 gully = texture2D(uGrit, vec2(turn * 0.21, y * 0.05 + 0.3)), clod = texture2D(uGrit, vBody.xz * 0.43 + y * 0.31), wide = texture2D(uGrit, vBody.xz * 0.012 + 0.7);
            col = mix(vec3(0.070, 0.050, 0.030), vec3(0.185, 0.145, 0.092), smoothstep(0.34, 0.66, a.r * 0.35 + b.g * 0.3 + clod.r * 0.35)); col *= 1.0 - 0.45 * smoothstep(0.52, 0.66, gully.g) * (1.0 - abs(n.y)); col = mix(col, vec3(0.27, 0.255, 0.225), 0.7 * smoothstep(0.64, 0.70, clod.g) * clamp(1.4 - px * 3.0, 0.0, 1.0));
            vec3 turf = mix(mix(vec3(0.150, 0.125, 0.058), vec3(0.085, 0.092, 0.032), smoothstep(0.40, 0.60, b.r * 0.6 + wide.r * 0.4)), vec3(0.040, 0.052, 0.018), smoothstep(0.54, 0.66, clod.r * 0.6 + b.g * 0.4)); float grown = smoothstep(0.40, 0.58, a.g * 0.35 + b.g * 0.25 + clod.g * 0.2 + outer * 0.26 + part * 0.35); col = mix(col, turf, grown);
            col *= 1.0 - 0.45 * rut; col = mix(col, vec3(0.50, 0.53, 0.58) * (0.85 + 0.3 * b.r), snowy * (0.92 - 0.4 * rut)) * charred;
            swells = clamp(1.6 - px * 1.6, 0.0, 1.0) * (b.r * 0.22 + a.g * 0.5 + clod.r * 0.10 + gully.g * 0.16);
          } else if (kind > 0.5) {      // a net: scraps of cloth on string, two colours of them, light through the holes
            vec4 c = texture2D(uGrit, on * 0.37 + 0.23), d = texture2D(uGrit, vBody.xz * 0.05 + 0.6); float hole = clamp(1.25 - px * 2.4, 0.0, 1.0); if (c.g < 0.30 + 0.165 * hole && hole > 0.05) discard;
            col = mix(vec3(0.05, 0.062, 0.028), vec3(0.135, 0.118, 0.062), smoothstep(0.46, 0.54, d.r)); col *= 0.62 + 0.8 * c.r; col = mix(col, vec3(0.42, 0.44, 0.46) * (0.6 + 0.8 * c.r), snowy) * charred; swells = c.r * 0.25 * hole; sheen = 0.15;
          } else {      // painted steel: chipped, streaked with rain, dusty toward the ground
            vec4 run = texture2D(uGrit, vec2(on.x * 0.29, flat0 ? on.y * 0.1 : y * 0.028)); float olive = step(vPaint.r * 1.02, vPaint.g) * step(vPaint.b * 1.2, vPaint.g), patch0 = smoothstep(0.48, 0.52, texture2D(uGrit, vBody.xz * 0.045 + vec2(y * 0.05, 0.2)).r);
            col = mix(col, vec3(0.145, 0.125, 0.075), olive * patch0 * 0.8); col *= 0.74 + 0.50 * a.r; col *= 1.0 - 0.38 * smoothstep(0.5, 0.75, run.g); float chip = smoothstep(0.62, 0.71, b.r * 0.62 + run.r * 0.42) * smoothstep(0.03, 0.07, vPaint.g); col = mix(col, vec3(0.12, 0.06, 0.034), chip * 0.55);
            if (uShip > 0.5 && !flat0 && px < 0.32 && vPaint.g > 0.03) { vec2 fit = fittings(vec2(on.x, y - 8.3), sign(vBody.x) + n.z * 5.0, 3.1, px) * (1.0 - smoothstep(0.14, 0.32, px)); col *= 1.0 + 0.30 * fit.x - 0.60 * fit.y * (1.0 - fit.x); }
            col *= 1.0 - 0.3 * max(seam(near0(on.x, 2.4), 0.03, px), seam(near0(on.y, 1.9), 0.03, px)) * fine; col = mix(col, vec3(0.40, 0.42, 0.44) * (0.75 + 0.4 * run.r), snowy * smoothstep(0.40, 0.52, a.g * 0.5 + b.r * 0.35 + 0.10 + 0.15 * n.y) * smoothstep(0.02, 0.05, vPaint.g)); sheen = -0.12 * run.r; swells = fine * 0.008 * cos(on.x * 2.6) * cos(on.y * 3.3);
          }
          col *= vNook.x;
          // burnt: black where the fire is and up from there, paint gone brown at its edge
          if (uShip > 0.5 && vFarWorld.y < 1.6) col = mix(col, vec3(0.40, 0.44, 0.45), min(0.8, 0.15 + 1.4 * smoothstep(0.40, 0.62, a.g)) * (1.0 - smoothstep(0.1, 0.25 + 1.3 * b.r * a.r + px, vFarWorld.y - 0.7 * b.g)));          // (the wash against her, wherever the sea meets her)
          if (vHurt.x > 0.01 && uShip > 0.5) { float d = length((vBody - vec3(0.0, 9.0, 6.0)) * vec3(0.4, y > 9.0 ? 0.28 : 0.9, 0.045)) + (a.r - 0.5) * 5.4 + (b.g - 0.5) * 2.2, k = 1.0 - smoothstep(vHurt.x * 4.4 - 1.5, vHurt.x * 4.4, d); col = mix(col * mix(vec3(1.0), vec3(0.72, 0.58, 0.46), smoothstep(0.0, 0.4, k)), vec3(0.012, 0.011, 0.010), smoothstep(0.25, 0.9, k)); glass *= 1.0 - k; sheen = mix(sheen, 0.15, k); }
          // a site that has burnt: blackest in the middle, thrown outward in streaks, pale ash on top of it; the net gone but for rags
          if (vHurt.x > 0.01 && uShip < 0.5) {
            float r = length(vBody.xz), way = atan(vBody.x, vBody.z), ray = texture2D(uGrit, vec2(way * 0.9, r * 0.012)).g, k = vHurt.x * (1.0 - smoothstep(0.35, 1.0, r / 17.0 + (0.5 - ray) * 1.5 + (0.5 - a.r) * 0.6));
            if (kind > 0.5 && kind < 1.5 && vHurt.x > 0.55 && b.g < 0.66) discard;
            col = mix(col, vec3(0.017, 0.015, 0.013) * (0.6 + b.r), min(1.0, k * 1.15)); col = mix(col, vec3(0.17, 0.165, 0.16), 0.55 * k * smoothstep(0.52, 0.66, b.r * 0.55 + a.g * 0.45) * smoothstep(0.2, 0.8, n.y)); col = mix(col, vec3(0.15, 0.062, 0.03), 0.36 * k * smoothstep(0.42, 0.78, b.g * 0.6 + a.r * 0.4) * step(kind, 0.5)); sheen = mix(sheen, 0.12, k); totalEmissiveRadiance += vec3(1.5, 0.30, 0.028) * vHurt.z * k * smoothstep(0.55, 0.72, b.g * 0.45 + texture2D(uGrit, on * 0.61).r * 0.55) * (1.0 - smoothstep(6.0, 13.0, r));          // (embers, while it burns)
          }
          // where a missile went in: a hole with its edge torn outward, black round it and up her side, something burning inside
          if (uShip > 0.5 && kind < 7.5) for (int i = 0; i < 2; i++) { float h = i == 0 ? vHurt.z : vHurt.w; if (h == 0.0) continue;
            float side = sign(h), at = abs(h) - 200.0, away = max(0.0, 1.5 - vBody.x * side) * 3.0; vec2 q = vec2(vBody.z - at, y - 5.2); vec4 e = texture2D(uGrit, on * 0.47 + 0.13 * at); float rag = (e.r - 0.5) * 1.5 + (b.g - 0.5) * 4.4 + (texture2D(uGrit, on * 0.09 + at).r - 0.5) * 2.4, d = length(q * vec2(0.62, 1.0)) + away + rag, soot = length(q * vec2(0.34, y > 5.2 ? 0.17 : 0.5)) + away * 0.5 + (a.r - 0.5) * 1.6 + (b.g - 0.5) * 0.8;
            float hole = 1.0 - smoothstep(1.35, 1.5 + px, d), lip = (1.0 - smoothstep(1.6, 2.4 + px, d)) * (1.0 - hole) * smoothstep(0.40, 0.70, texture2D(uGrit, on * 0.12 + at * 0.7).r); col = mix(col, col * vec3(0.10, 0.085, 0.075), 1.0 - smoothstep(0.7, 2.6, soot)); col = mix(col, vec3(0.13, 0.11, 0.095), lip * 0.6); col = mix(col, vec3(0.004), hole);
            swells *= 1.0 - lip; swells += lip * 0.05; sheen = mix(sheen, 0.2, max(hole, lip)); glass *= 1.0 - hole; totalEmissiveRadiance += vec3(0.70, 0.13, 0.012) * hole * smoothstep(0.46, 0.66, b.r * 0.7 + e.g * 0.3) * (1.0 - smoothstep(0.0, 1.3, d)); }
          // what stands between here and the sun
          sunlit = vSunAt;
          if (uCast[0].z > 0.0 && (dot(n, vSunTo) > 0.0 || kind < 1.5 && kind > 0.5)) {          // (what faces away from the sun need not ask; a net is lit through)
            float level = max(length(vSunTo.xz), 1e-3), rise = max(vSunTo.y, 0.0) / level, low0 = uShip < 0.5 && vHurt.x > 0.54 ? 0.45 : 1.0; vec2 to = vSunTo.xz / level, p = vBody.xz; bool ground0 = kind > 1.5 && kind < 3.5 || kind > 6.5;
            if (uRing.y > 0.0 && dot(p, p) < uRing.x * uRing.x) { float h = dot(p, to), t = sqrt(max(h * h - dot(p, p) + uRing.x * uRing.x, 0.0)) - h; vec2 q = p + to * t; float way = atan(q.x, q.y); way += way < 0.0 ? 6.2832 : 0.0;
              sunlit *= 1.0 - smoothstep(uRing.z - 0.05, uRing.z + 0.3, way) * (1.0 - smoothstep(uRing.w - 0.3, uRing.w + 0.05, way)) * smoothstep(-0.3 - 0.02 * t, 0.3 + 0.02 * t, 1.2 + uRing.y * (0.85 + 0.3 * a.r) - y - t * rise); }
            for (int i = 0; i < ${CASTS}; i++) { vec4 c = uCast[i]; if (c.z <= 0.0) break;
              vec2 o = p - c.xy; float h = dot(o, to), k = dot(o, o), by = sqrt(max(k - h * h, 0.0)), t = -h - sqrt(max(c.z * c.z - by * by, 0.0)); if (t < 0.15) { if (ground0 && k < c.z * c.z) t = 0.0; else continue; }
              float soft = 0.12 + 0.02 * t; sunlit *= 1.0 - (1.0 - smoothstep(c.z - soft, c.z + soft, by)) * smoothstep(-soft, soft, c.w * low0 - y - t * rise); }
          }
          diffuseColor.rgb = col * mix(1.0, 0.5 * (uTame.x + uTame.y), uShip);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(clamp(roughnessFactor + sheen, 0.2, 1.0), 0.12, glass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.55, glass);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PAINT_NORMAL)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= sunlit; reflectedLight.directSpecular *= sunlit;')
      // (the sea is painted, not built: what of a hull is under it is not drawn, and the water washes up and down her side)
      .replace('#include <dithering_fragment>', 'if (vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'far-ship';
  return mat;
}
const GREY = new THREE.DataTexture(new Uint8Array([128, 128, 60, 128]), 1, 1); GREY.needsUpdate = true;

// What each corner is made of: `of(face)` says it for a flat piece { n: normal, c: colour, x0, x1, y0, y1, z0, z1 } unless the shape brought it
// along (kin). The dark in the corners is worked out later, a shape a frame (`openUp`): five milliseconds each.
// falls(face), aft(face): whether it is of the mast, of the after half. (A shape that brings its kinds along says the first with 100 more.)
export function madeOf(geo, kin, of = null, falls = null, aft = null) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, n = P.count, A = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { A[i * 2] = 1; if (kin) { A[i * 2 + 1] = kin[i] % 100; if (kin[i] > 99) A[i * 2] = 3; } }
  const I = geo.index, m = I ? I.count : n, vert = k => (I ? I.getX(k) : k);          // (the ships share corners within a plate, the sites none at all)
  if (of) for (let t = 0; t < m; t += 3) {
    const v = vert(t), f = { n: [N.getX(v), N.getY(v), N.getZ(v)], c: [C.getX(v), C.getY(v), C.getZ(v)], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 };
    for (let q = t; q < t + 3; q++) { const k = vert(q); f.x0 = Math.min(f.x0, P.getX(k)); f.x1 = Math.max(f.x1, P.getX(k)); f.y0 = Math.min(f.y0, P.getY(k)); f.y1 = Math.max(f.y1, P.getY(k)); f.z0 = Math.min(f.z0, P.getZ(k)); f.z1 = Math.max(f.z1, P.getZ(k)); }
    const w = of(f), o = (falls?.(f) ? 3 : 1) * (aft?.(f) ? -1 : 1); for (let k = t; k < t + 3; k++) { A[vert(k) * 2 + 1] = w; A[vert(k) * 2] = o; }
  }
  // (cloth and earth are shaded round: their corners share one normal, but not over a fold as sharp as a ridge)
  const round = new Map(), key = i => `${P.getX(i).toFixed(2)},${P.getY(i).toFixed(2)},${P.getZ(i).toFixed(2)}`;
  for (let i = 0; i < n; i++) if (A[i * 2 + 1] >= 0.5 && A[i * 2 + 1] < 2.5) { const k = key(i), l = round.get(k); if (l) l.push(i); else round.set(k, [i]); }
  if (round.size) { const M = N.array.slice(); for (const l of round.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (M[i * 3] * M[j * 3] + M[i * 3 + 1] * M[j * 3 + 1] + M[i * 3 + 2] * M[j * 3 + 2] > 0.1) { x += M[j * 3]; y += M[j * 3 + 1]; z += M[j * 3 + 2]; } const d = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / d, y / d, z / d); } }
  geo.setAttribute('aNook', new THREE.BufferAttribute(A, 2)); geo.userData.nook = true;
  return geo;
}
// The turrets, dishes and doors of the great ships (instanced meshes from the fight's own maker): the same worn steel. `shape`: a new one to put on it.
export function wear(m, mat, shape = m.geometry) {
  m.geometry = madeOf(shape); m.geometry.setAttribute('aHurt', new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 4), 4)); openUp(m.geometry, 0.35); m.material = mat; return m;
}
export function openUp(geo, size = 0.3) {
  geo.userData.nook = false; const A = geo.attributes.aNook, n = A.count, idx = geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i);
  const open = crevices(geo.attributes.position.array, geo.attributes.normal.array, idx, size); for (let i = 0; i < n; i++) { const o = A.array[i * 2]; A.array[i * 2] = Math.sign(o) * (open[i] + (Math.abs(o) > 1.5 ? 2 : 0)); } A.needsUpdate = true;
}
