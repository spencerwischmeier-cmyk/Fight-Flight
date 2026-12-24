// Scenery: islands, skies, ships and anything else that makes the world more than sea and cloud.
//
// Skies: setSky(name) near the bottom changes the whole world's light to one of the presets in sky.js.
// Islands: Their shapes come from island-shape.js (plain numbers, no graphics); this file turns each one
// into a mesh, colours and lights it to sit in the same sunset as the sea and the jets, and tells the flight model
// where the ground is. The meshes live in the jet's own scene, so land and jets hide each other properly.
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import { SEEN_DEPTH, buildIslands, shadeIsland, heightAt, landBetween, nearestCopy, findBase, levelPad, findHeadland } from './island-shape.js';
import { SKIES, duskFrom } from './sky.js';
import { makeSkyClouds } from './sky-clouds.js';
import { FIELD, FIELD_GLSL, layoutBase, builder, buildField, buildLighthouse, fieldLamps, lighthouseLamps } from './base.js';

export const LAND_VERT = /* glsl */`
attribute vec2 aShade;       // sunlight that gets past the hills, and how open the spot is to the sky (worked out once)
uniform sampler2D uWeather;
uniform vec3 uSunDir;
varying vec3 vWorld, vNormal, vShade;
#ifdef STRUCT
attribute vec4 aTint;        // a built thing: its colour, and how much the face glows after dark
varying vec4 vTint;
#endif
#ifdef BASE
uniform vec4 uBaseAt;        // the middle of the runway in the island's own metres, and the way it lies (cos, sin)
varying vec2 vBase;          // metres along and across the runway
#endif
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
#ifdef STRUCT
  // built things are given in world metres; the world repeats, so each is drawn at its copy nearest the camera
  wp = vec4(position, 1.0);
  wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vTint = aTint;
#endif
#ifdef BASE
  vec2 fromMid = position.xz - uBaseAt.xy;
  vBase = vec2(dot(fromMid, uBaseAt.zw), dot(fromMid, vec2(-uBaseAt.w, uBaseAt.z)));
#endif
  vWorld = wp.xyz; vNormal = normal;
  // cloud banks toward the sun dim the land the same way they dim the sea (see ocean() in shaders.js)
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.02);
  vec4 wa = texture2D(uWeather, (wp.xz + az * 1700.0) / 65536.0), wb = texture2D(uWeather, (wp.xz + az * 3200.0) / 65536.0);
  vShade = vec3(aShade, (1.0 - 0.9 * wa.r) * (1.0 - 0.9 * wb.r * smoothstep(0.3, 0.6, wb.g)));
#ifdef STRUCT
  gl_Position = projectionMatrix * viewMatrix * wp;
#else
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
}`;

export const LAND_FRAG = /* glsl */`
uniform sampler2D uSkyLut, uNoise, uCloudTex;
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky;
uniform float uTime, uFade, uBare, uAmbK, uSunK, uFill;
varying vec3 vWorld, vNormal, vShade;
#ifdef STRUCT
uniform float uLamps;        // how brightly windows glow under this sky
varying vec4 vTint;
#endif
#ifdef BASE
varying vec2 vBase;
${FIELD_GLSL}
// how much of a pixel w metres wide, centred on x, falls inside the stripe c - hw to c + hw
float band(float x, float c, float hw, float w) { return clamp((min(x + 0.5 * w, c + hw) - max(x - 0.5 * w, c - hw)) / w, 0.0, 1.0); }
#endif

const float HAZE_B = 4.6e-5, HAZE_H = 1300.0;      // the sea's haze (shaders.js), so shore and water fade together
const float CLOUD_BASE = 1400.0;                    // no land stands taller than the bottom of the clouds

vec3 skyLut(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)), v = sqrt(e * 0.63661977);
  vec2 h = d.xz / max(length(d.xz), 1e-5);
  float u = acos(clamp(dot(h, uSunAz), -1.0, 1.0)) * 0.31830989;
  return texture2D(uSkyLut, vec2(u * (127.0 / 128.0) + 0.5 / 128.0, v * (63.0 / 64.0) + 0.5 / 64.0)).rgb;
}

void main() {
  vec3 toFrag = vWorld - cameraPosition;
  float dist = length(toFrag);
  vec3 rd = toFrag / dist;
  vec2 p = vWorld.xz;
  // the grid of heights is coarse; noise carries the detail between its points
  // (looked up a little aslant, so a cliff face gets pattern down its height instead of vertical streaks)
  vec2 q = p + vWorld.y * vec2(0.83, 0.55);
  float big = texture2D(uNoise, p / 2900.0).r, mid = texture2D(uNoise, q / 330.0).r, fine = texture2D(uNoise, q / 41.0).g;
  vec2 bump = texture2D(uNoise, q / 130.0).rg - 0.5;
  vec3 Ng = normalize(vNormal);
  float h = vWorld.y + (mid - 0.5) * 1.6;                   // a ragged waterline rather than a ruled one
  float steep = 1.0 - Ng.y;

  // rock on steep ground and high up, green on gentle ground, pale sand low down by the water
  float rocky = max(uBare, smoothstep(0.2, 0.36, steep + (mid - 0.5) * 0.16 + 0.22 * smoothstep(650.0, 1250.0, h)));
  float sandy = (1.0 - smoothstep(2.5, 7.0, h + (big - 0.5) * 3.0)) * (1.0 - smoothstep(0.2, 0.45, steep)) * (1.0 - 0.7 * uBare);
  vec3 green = mix(vec3(0.06, 0.11, 0.03), vec3(0.17, 0.21, 0.065), big);
  green = mix(green, vec3(0.22, 0.18, 0.09), 0.75 * smoothstep(450.0, 1000.0, h));       // thin and tawny higher up
  float strata = texture2D(uNoise, vec2((p.x + p.y) / 1300.0, vWorld.y / 52.0)).r;       // uneven layers across a rock face
  vec3 rock = mix(vec3(0.17, 0.15, 0.135), vec3(0.32, 0.285, 0.25), mid) * (0.66 + 0.68 * strata);
  vec3 alb = mix(mix(green, rock, rocky), vec3(0.58, 0.49, 0.35), sandy);
  alb *= (0.72 + 0.56 * fine) * mix(0.62, 1.0, smoothstep(0.0, 1.4, h));                // wet at the water's edge
  float depth = max(-h, 0.0);
  alb = mix(alb, vec3(0.2, 0.62, 0.58), 0.85 * smoothstep(0.0, 1.2, depth));             // a pale sea bed through clear water
  float paved = 0.0;
#ifdef BASE
  // the airfield's paving, painted onto the levelled ground (base.js has the plan). Everything is worked out as
  // how much of the pixel it covers, so from miles off the paint fades into a paler runway instead of sparkling.
  vec2 baseW = max(fwidth(vBase), vec2(0.02));              // metres to a pixel (asked outside the if: some phones need that)
  if (abs(vBase.x) < RUN.x + 30.0 && abs(vBase.y + 60.0) < 120.0) {
    vec2 b = vBase, w = baseW;
    float ax = abs(b.x), ay = abs(b.y);
    float run = band(b.x, 0.0, RUN.x, w.x) * band(b.y, 0.0, RUN.y, w.y);
    float taxi = band(b.x, 0.0, TAXI.z, w.x) * band(b.y, TAXI.x, TAXI.y, w.y);
    float link = min(band(b.x, LINKS.x, 8.0, w.x) + band(b.x, LINKS.y, 8.0, w.x) + band(b.x, LINKS.z, 8.0, w.x), 1.0)
               * band(b.y, 0.5 * (TAXI.x - RUN.y), 0.5 * (-RUN.y - TAXI.x) + 1.0, w.y);
    float apron = band(b.x, APRON.x, APRON.z, w.x) * band(b.y, APRON.y, APRON.w, w.y);
    float tar = max(run, max(taxi, link));
    paved = max(tar, apron);
    vec3 pave = mix(vec3(0.30, 0.295, 0.28), vec3(0.05, 0.052, 0.058), tar) * (0.8 + 0.4 * fine) * (0.88 + 0.24 * mid);
    // white paint: edge lines, a dashed centre line, the bars across each end, the aiming blocks
    float edge = band(ay, RUN.y - 2.6, 0.75, w.y) * band(b.x, 0.0, RUN.x - 4.0, w.x);
    float dash = mix(band(mod(b.x, 50.0), 25.0, 15.0, w.x), 0.6, smoothstep(12.0, 25.0, w.x));
    float centre = band(b.y, 0.0, 0.6, w.y) * dash * band(b.x, 0.0, RUN.x - 70.0, w.x);
    float keys = mix(band(mod(b.y, 4.4), 2.2, 1.1, w.y), 0.5, smoothstep(1.1, 2.2, w.y)) * band(ax, RUN.x - 30.0, 16.0, w.x) * band(b.y, 0.0, RUN.y - 4.4, w.y);
    float aim = band(ax, RUN.x - 170.0, 22.0, w.x) * band(ay, 8.0, 3.2, w.y);
    pave = mix(pave, vec3(0.6), 0.9 * run * max(max(edge, centre), max(keys, aim)));
    pave = mix(pave, vec3(0.5, 0.38, 0.04), 0.9 * taxi * band(b.y, TAXI.x, 0.3, w.y));     // the taxiway's yellow line
    alb = mix(alb, pave, paved);
  }
#endif
#ifdef STRUCT
  alb = vTint.rgb * (0.8 + 0.4 * fine); paved = 1.0; depth = 0.0;
#endif

  // light: the low sun where the hills and clouds let it through, the sky above, and the glow of whichever
  // horizon the slope faces
  vec3 N = normalize(Ng + vec3(bump.x, 0.0, bump.y) * (0.25 + 0.45 * rocky) * (1.0 - 0.9 * paved));
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(vWorld.y / 1400.0, 0.0, 1.0)) * uSunK;        // summits catch more of it
  float sun = vShade.x * vShade.z, up = max(N.y, 0.0);
  vec3 facing = min(skyLut(normalize(vec3(N.x, 0.1, N.z + 1e-4))), vec3(0.4));
  float open = mix(0.5, 1.0, vShade.y);
  // (uFill follows the sea's own brightness, which grows as the camera climbs, so land and water keep in step)
  vec3 amb = ((uAmbSky * (0.3 + 0.7 * up) + facing * 0.2 * (1.0 - up)) * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * (0.45 + 0.55 * up)) * uAmbK * open;
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb);
#ifdef STRUCT
  col += vTint.a * uLamps * vec3(1.0, 0.7, 0.38) * 0.1;     // lit windows, an open hangar, a lighthouse's lantern
#endif

  // under water: the sea soaks up red first, hides the bottom as it deepens, and from low down mirrors the sky instead
  col *= exp(-depth * vec3(0.42, 0.1, 0.07));
  float graze = pow(1.0 - max(-rd.y, 0.0), 5.0);
  float alpha = h >= 0.0 ? 1.0 : exp(-depth / 3.5) * 0.92 * (1.0 - graze) * (1.0 - smoothstep(6.0, -float(${SEEN_DEPTH}), depth));

  // surf along the shore, never thinner than a pixel or so, so the waterline still reads from miles off
#ifndef STRUCT
  float px = fwidth(vWorld.y), wide = max(0.9, px * 1.3);
  float wash = 0.35 * sin(uTime * 0.8 + big * 40.0);        // the water's edge breathes in and out
  float broken = 0.4 + 0.6 * smoothstep(0.3, 0.6, texture2D(uNoise, p / 23.0 + vec2(uTime * 0.02, 0.0)).r);
  float foam = (1.0 - smoothstep(wide * 0.4, wide, abs(h + 0.25 + wash))) * broken;
  foam *= mix(1.0, 0.35, smoothstep(1.0, 12.0, px));
  // (the sun's share is taken half way to white light: lit by the red sun alone the surf read pink)
  vec3 sunW = mix(sunE, vec3(dot(sunE, vec3(0.2126, 0.7152, 0.0722))), 0.55);
  col = mix(col, (uAmbSky * 1.5 + sunW * sun * (0.03 + 0.25 * max(uSunDir.y, 0.0))) * 0.8, foam);
  alpha = max(alpha, foam * 0.85);
#endif

  // haze: thick near the sea, thin up high
  float h0 = cameraPosition.y, h1 = max(vWorld.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? HAZE_H * (exp(-h1 / HAZE_H) - exp(-h0 / HAZE_H)) / dh : exp(-h0 / HAZE_H);
  col = mix(skyLut(normalize(vec3(rd.x, 0.004, rd.z))), col, exp(-HAZE_B * dist * thick));
  // cloud: seen from above the cloud base, all the cloud on this line of sight is in front of the land;
  // seen from below it, none is
  vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
  float above = smoothstep(CLOUD_BASE, CLOUD_BASE + 40.0, cameraPosition.y);
  col = col * mix(1.0, cl.a, above) + cl.rgb * above;
  gl_FragColor = vec4(col, alpha * uFade);
}`;

// One island's mesh: only the grid squares that can be seen (land, and sea bed shallow enough to show through).
// step 2 uses every other grid point, a quarter of the triangles.
function landGeometry(isl, shade, step) {
  const { n, cell, h, radius } = isl, n1 = n + 1;
  const id = new Int32Array(n1 * n1).fill(-1), pos = [], nor = [], sh = [], idx = [];
  const vert = (i, j) => {
    const o = j * n1 + i;
    if (id[o] >= 0) return id[o];
    const i0 = Math.max(0, i - step), i1 = Math.min(n, i + step), j0 = Math.max(0, j - step), j1 = Math.min(n, j + step);
    const sx = (h[j * n1 + i1] - h[j * n1 + i0]) / ((i1 - i0) * cell), sz = (h[j1 * n1 + i] - h[j0 * n1 + i]) / ((j1 - j0) * cell);
    const l = 1 / Math.hypot(sx, 1, sz);
    pos.push(i * cell - radius, h[o], j * cell - radius); nor.push(-sx * l, l, -sz * l); sh.push(shade.lit[o], shade.open[o]);
    return (id[o] = pos.length / 3 - 1);
  };
  for (let j = 0; j < n; j += step) for (let i = 0; i < n; i += step) {
    const a = h[j * n1 + i], b = h[j * n1 + i + step], c = h[(j + step) * n1 + i], d = h[(j + step) * n1 + i + step];
    if (Math.max(a, b, c, d) < SEEN_DEPTH) continue;
    const va = vert(i, j), vb = vert(i + step, j), vc = vert(i, j + step), vd = vert(i + step, j + step);
    // split each square along its flatter diagonal, which keeps ridges and cliff edges sharp
    if (Math.abs(a - d) < Math.abs(b - c)) idx.push(va, vc, vd, va, vd, vb); else idx.push(va, vc, vb, vb, vc, vd);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(sh), 2, true));
  g.setIndex(new THREE.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  g.computeBoundingSphere();
  return g;
}

// How far an island's land reaches from its middle, in metres (for drawing it on a radar).
function landReach(isl) {
  const { n, cell, h, radius } = isl, n1 = n + 1;
  let far = 0;
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    if (h[j * n1 + i] > 0) far = Math.max(far, Math.hypot(i * cell - radius, j * cell - radius));
  }
  return Math.round(far);
}

// Lamps: every light of the airfield and the lighthouses, drawn as one set of points that add their light to the
// picture. A lamp far away is drawn no smaller than a couple of pixels and dimmed instead, so a runway's lights
// still read as two strings of beads from miles off.
const LAMP_VERT = /* glsl */`
attribute vec3 aCol, aLamp;      // colour; size in metres, seconds between flashes (0 is steady), where in the cycle it starts
uniform float uTime, uLamps;
uniform vec2 uVeilRes;
varying vec3 vCol;
void main() {
  vec3 p = position;             // world metres; the world repeats, so each lamp is drawn at its copy nearest the camera
  p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(mv.xyz);
  float px = aLamp.x * 2.4 * projectionMatrix[1][1] * uVeilRes.y * 0.5 / max(gl_Position.w, 1.0);
  float least = uVeilRes.y / 170.0;
  gl_PointSize = clamp(px, least, uVeilRes.y / 14.0);
  float on = aLamp.y > 0.0 ? 0.06 + pow(max(sin(6.2832 * (uTime / aLamp.y - aLamp.z)), 0.0), 6.0) : 1.0;
  // the sea's own haze (shaders.js), and gone by the distance at which the islands themselves fade out
  float h0 = cameraPosition.y, h1 = max(p.y, 0.0), dh = h0 - h1;
  float thick = abs(dh) > 1.0 ? 1300.0 * (exp(-h1 / 1300.0) - exp(-h0 / 1300.0)) / dh : exp(-h0 / 1300.0);
  float far = clamp(1800.0 / dist, 0.16, 1.0) * exp(-4.6e-5 * dist * thick) * (1.0 - smoothstep(27000.0, 31500.0, dist));
  vCol = aCol * (uLamps * on * far * (0.6 + 0.4 * min(aLamp.x / 3.0, 3.0)));
}`;
const LAMP_FRAG = /* glsl */`
uniform sampler2D uCloudTex;
uniform vec2 uVeilRes;
varying vec3 vCol;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float a = max(1.0 - dot(c, c), 0.0);
  // cloud between the camera and the ground hides a lamp as it hides the land
  vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uVeilRes);
  float above = smoothstep(1400.0, 1440.0, cameraPosition.y);
  gl_FragColor = vec4(vCol * (a * a) * mix(1.0, cl.a, above), 1.0);
}`;
// a sky's `lamps` (0 to 1) as the brightness the lamps are drawn with
const skyLamps = k => 7 * (k ?? 0);
const HOME_KEY = 'scenery.sky';                            // where the player's choice of sky for free flight is kept
const HEADLANDS = { mountain: 8, cliffs: 8, atoll: 4 };    // kinds of island that get a lighthouse, and the least ground it needs

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const { world, atmo, jet, flight, params } = game;
  const t0 = performance.now();
  const off = params?.get('islands') === '0';                   // ?islands=0 leaves the sea empty, for comparing
  const islands = off ? [] : buildIslands();

  // the airfield: on the most level low strip of the largest island, with the ground levelled under it before
  // anything is shaded or drawn, so the mesh, the shadows and heightAt() all know the same ground
  const big = islands.reduce((a, b) => (!a || b.size > a.size ? b : a), null);
  const lighthouses = islands.filter(s => HEADLANDS[s.kind]).map(s => ({ isl: s, at: findHeadland(s, HEADLANDS[s.kind]) })).filter(l => l.at);
  const spot = big && findBase(big);
  const field = spot ? layoutBase(spot) : null;
  if (field) for (const [fu, fv, fl, fw] of FIELD.flat) {
    const mid = field.at(fu, fv);
    levelPad(big, mid.x - big.x, mid.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt);
  }
  for (const l of lighthouses) l.at.height = heightAt(islands, l.at.x, l.at.z);

  const sun = atmo.sunDir, flat = Math.hypot(sun.x, sun.z) || 1;
  const shades = islands.map(s => shadeIsland(s, sun.x / flat, sun.z / flat, sun.y / flat));

  // what every island's material shares; the sky, cloud and noise are the ones the sea and the jets already use
  const look = { amb: 1, sun: 1 };                             // strength of skylight and sunlight on the land
  const low = atmo.sunIrradiance(0.03), high = atmo.sunIrradiance(1.4), a = atmo.ambSky;
  const shared = {
    uSkyLut: world.shared.uSkyLut, uSunDir: world.shared.uSunDir, uSunAz: world.shared.uSunAz,
    uWeather: world.field.uWeather, uNoise: { value: world.noise },
    uCloudTex: jet.far.uCloudTex, uVeilRes: jet.far.uVeilRes,
    uSunLow: { value: new THREE.Vector3(low[0], low[1], low[2]) }, uSunHigh: { value: new THREE.Vector3(high[0], high[1], high[2]) },
    uAmbSky: { value: new THREE.Vector3(a[0], a[1], a[2]) },
    uTime: { value: 0 }, uAmbK: { value: look.amb }, uSunK: { value: look.sun }, uFill: { value: 0.13 },
  };
  const BARE = { mountain: 0, cliffs: 0.08, atoll: 0, stacks: 0.8, rocks: 1 };
  const items = islands.map((isl, k) => {
    const fade = { value: 1 };
    // drawn with the solid things (so smoke and trails sort against it properly) but blended, for the see-through shallows
    const paved = field && isl === big;                    // this island's ground carries the airfield's paving
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uFade: fade, uBare: { value: BARE[isl.kind] ?? 0 },
        ...(paved ? { uBaseAt: { value: new THREE.Vector4(spot.x - big.x, spot.z - big.z, field.ax, field.az) } } : {}) },
      defines: paved ? { BASE: 1 } : {},
      vertexShader: LAND_VERT, fragmentShader: LAND_FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = isl.name;
    jet.scene.add(mesh);
    return { isl, shade: shades[k], mesh, fade };
  });

  // ---- everything built: the airfield's buildings and the lighthouses are one mesh, drawn with the land's own
  // shader (so haze, cloud and every sky treat them as they treat the land), and every lamp is one set of points.
  const lamps = { value: skyLamps(0.7) };                  // how brightly lamps and windows show under this sky
  const B = builder(), sites = [], lampList = [];
  if (field) {
    B.at(spot.x, spot.z, spot.height, field.ax, field.az);
    buildField(B);
    sites.push({ isl: big, x: spot.x, z: spot.z, to: B.pos.length / 3 });
    lampList.push(...fieldLamps(field, (x, z) => heightAt(islands, x, z)));
  }
  lighthouses.forEach((l, k) => {
    B.at(l.at.x, l.at.z, l.at.height);
    buildLighthouse(B);
    sites.push({ isl: l.isl, x: l.at.x, z: l.at.z, to: B.pos.length / 3 });
    lampList.push(...lighthouseLamps(l.at, k));
  });
  let built = null, builtShade = null;
  // the hills' shadow on each built thing is the shadow on the ground it stands on
  const shadeBuilt = sh => {
    if (!built) return;
    const a = builtShade.array;
    let v = 0;
    for (const site of sites) {
      const isl = site.isl, k = islands.indexOf(isl), n1 = isl.n + 1;
      const o = Math.round((site.z - isl.z + isl.radius) / isl.cell) * n1 + Math.round((site.x - isl.x + isl.radius) / isl.cell);
      for (; v < site.to; v++) { a[v * 2] = sh[k].lit[o]; a[v * 2 + 1] = sh[k].open[o]; }
    }
    builtShade.needsUpdate = true;
  };
  if (B.idx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.nor), 3));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(B.tint), 4));
    g.setAttribute('aShade', builtShade = new THREE.BufferAttribute(new Uint8Array(B.pos.length / 3 * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.idx), 1));
    built = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...shared, uFade: { value: 1 }, uBare: { value: 0 }, uLamps: lamps },
      defines: { STRUCT: 1 }, vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }));
    built.name = 'built'; built.frustumCulled = false;      // (placed in the shader, a copy of the world at a time)
    jet.scene.add(built);
    shadeBuilt(shades);
  }
  let lights = null;
  if (lampList.length) {
    const n = lampList.length, lp = new Float32Array(n * 3), lc = new Float32Array(n * 3), ll = new Float32Array(n * 3);
    lampList.forEach((l, i) => { lp.set(l.slice(0, 3), i * 3); lc.set(l.slice(3, 6), i * 3); ll.set(l.slice(6, 9), i * 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(lc, 3));
    g.setAttribute('aLamp', new THREE.BufferAttribute(ll, 3));
    lights = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uLamps: lamps, uVeilRes: shared.uVeilRes, uCloudTex: shared.uCloudTex },
      vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }));
    lights.name = 'lamps'; lights.frustumCulled = false;
    jet.scene.add(lights);
  }

  // "Smoothest" draws the land from every other grid point
  let detail = 0, triangles = 0;
  const copy = { dx: 0, dz: 0, fade: 1 };
  const setDetail = step => {
    detail = step; triangles = 0;
    for (const it of items) {
      it.mesh.geometry.dispose();
      it.mesh.geometry = landGeometry(it.isl, it.shade, step);
      triangles += it.mesh.geometry.index.count / 3;
    }
  };
  setDetail(world.qualityName === 'smooth' ? 2 : 1);

  // Just before each frame is drawn: put every island at its copy nearest the camera. (The jet's hop across the
  // world's seam moves the camera a whole world along, and this moves the islands with it in the same frame.)
  world.onRender = (camera, time) => {
    const step = world.qualityName === 'smooth' ? 2 : 1;
    if (step !== detail) setDetail(step);
    const cx = camera.position.x, cz = camera.position.z;
    for (let k = 0; k < items.length; k++) {
      const it = items[k], c = nearestCopy(it.isl, cx, cz, copy);
      it.mesh.visible = c.fade > 0.004;
      it.mesh.position.set(cx + c.dx, 0, cz + c.dz);
      it.fade.value = c.fade;
    }
    const e = world.sunAtCamera;
    shared.uFill.value = 0.065 * (0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2]);
    shared.uTime.value = time; shared.uAmbK.value = look.amb; shared.uSunK.value = look.sun;
    if (lights) lights.visible = lamps.value > 0.001;
  };

  // solid ground: the jet skims over land the way it skims over the sea
  const ground = (x, z) => heightAt(islands, x, z);
  if (!off) flight.ground = ground;

  // ---- skies. 'dusk' is the sky everything was built under a moment ago, kept exactly; the others are worked
  // out the first time they are asked for (a fraction of a second) and kept, so going back to one is instant.
  const skies = { dusk: duskFrom(atmo), ...SKIES };
  const shadeFor = new Map([['dusk', shades]]), envFor = new Map([['dusk', jet.scene.environment]]);
  atmo.keep('dusk');
  lamps.value = skyLamps(skies.dusk.lamps);
  // each sky's own clouds: a weather map made the first time the sky is wanted, then kept
  const duskClouds = world.weather ? { cov: world.weather.cov, top: world.weather.top, N: world.weather.N, data: world.weather.texture?.image?.data } : null;
  const cloudsFor = new Map([['dusk', duskClouds]]);
  const cloudsOf = name => {
    let m = cloudsFor.get(name);
    if (!m && duskClouds) cloudsFor.set(name, m = makeSkyClouds(skies[name].cloud, duskClouds, { data: world.noise.image.data, N: world.noise.image.width }));
    return m;
  };
  // the hills' shadows under a sky, an island at a time (so they can be worked out ahead, a little each frame)
  const shadesOf = (name, only) => {
    let sh = shadeFor.get(name);
    if (!sh) shadeFor.set(name, sh = new Array(islands.length).fill(null));
    const p = skies[name], az = p.az * Math.PI / 180, tanEl = Math.tan(p.el * Math.PI / 180);
    for (let k = 0; k < islands.length; k++) {
      if (!sh[k] && (only == null || only === k)) sh[k] = shadeIsland(islands[k], Math.sin(az), -Math.cos(az), tanEl);
    }
    return sh;
  };
  let sky = 'dusk', skyMs = 0;
  const setSky = name => {
    const p = skies[name];
    if (!p) return false;
    if (name === sky) return true;
    const t = performance.now();
    atmo.use(name, p);                                    // the sky's colours, the sun or moon, the ambient light
    world.applyAtmosphere(p);                             // sea, clouds, the disc, stars, the high cloud sheet
    if (world.setClouds) world.setClouds(cloudsOf(name), p.cloud);    // and the clouds themselves
    lamps.value = skyLamps(p.lamps);
    // the land: its light, and the shadows the hills throw with the sun where it now stands
    const lo = atmo.sunIrradiance(0.03), hi = atmo.sunIrradiance(1.4), am = atmo.ambSky;
    shared.uSunLow.value.set(lo[0], lo[1], lo[2]); shared.uSunHigh.value.set(hi[0], hi[1], hi[2]);
    shared.uAmbSky.value.set(am[0], am[1], am[2]);
    look.amb = p.landAmb; look.sun = p.landSun;
    const sh = shadesOf(name);
    for (let k = 0; k < items.length; k++) items[k].shade = sh[k];
    if (items.length) setDetail(detail);
    shadeBuilt(sh);
    // the jets: what their paint and canopies reflect
    let env = envFor.get(name);
    if (!env && jet.skyChanged) envFor.set(name, env = jet.skyChanged());
    if (env) jet.scene.environment = env;
    jet.scene.environmentIntensity = p.env;
    sky = name; skyMs = Math.round(performance.now() - t);
    emit('sky:change', name);
    return true;
  };
  // Work a sky out ahead of time, a little each frame, without changing to it: its clouds, the hills' shadows and
  // its table of colours. Ask when a briefing opens and the flight starts without a pause. True if the name is known.
  const jobs = [], asked = new Set(['dusk']);
  const prepareSky = name => {
    if (!skies[name]) return false;
    if (asked.has(name)) return true;
    asked.add(name);
    jobs.push(() => cloudsOf(name));
    for (let k = 0; k < islands.length; k++) jobs.push(() => shadesOf(name, k));
    if (atmo.prepare) jobs.push(() => atmo.prepare(name, skies[name]));
    return true;
  };
  on('frame', () => { if (jobs.length) jobs.shift()(); });
  on('mission:brief', m => prepareSky(m?.sky));           // (if the missions part says when a briefing opens)

  // every flight starts from the home sky unless a mission asks for another: back to it when flying ends.
  // The home sky is the player's own choice for free flight and the title screen, kept on the device.
  const asHome = name => (skies[name] ? name : null);
  let home = asHome(params?.get('sky')) ?? asHome(game.store?.get?.(HOME_KEY, 'dusk')) ?? 'dusk';
  const setHomeSky = name => {
    if (!skies[name]) return false;
    home = name;
    game.store?.set?.(HOME_KEY, name);
    if (!game.started || game.mode === 'free') setSky(home);     // on the title screen and in free flight it shows at once
    else prepareSky(home);                                // a mission keeps its own sky; this one is ready for afterwards
    emit('sky:home', name);
    return true;
  };
  on('end', () => setSky(home));

  // the base on the largest island (missions send bombers at it): where it is, and everything that stands there
  const base = spot ? { x: spot.x, y: spot.height, z: spot.z, height: spot.height, heading: spot.heading, island: big.name,
    length: FIELD.runL * 2, parts: field.parts } : null;

  game.scenery = {
    // x, z: the middle; radius: half the square it sits in (sea included); land: how far the land itself reaches
    islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, radius: s.radius, land: landReach(s), peak: s.peak })),
    ships: [],                                            // none yet
    heightAt: ground,                                     // metres of ground above the sea at (x, z); 0 over water
    landBetween: (p, q) => landBetween(islands, p, q),     // is there land in the way between two points?
    setWeather() { return false; },                       // not built yet
    setSky,                                               // 'dusk' | 'dawn' | 'noon' | 'overcast' | 'night'; false if unknown
    get sky() { return sky; },
    setHomeSky,                                           // the sky for free flight and the title screen; kept on the device
    get homeSky() { return home; },
    prepareSky,                                           // work a sky out ahead (when a briefing opens), a little each frame
    get preparing() { return jobs.length; },
    skies: Object.keys(skies),
    get skyMs() { return skyMs; },                        // how long the last change of sky took
    base,                                                 // { x, y, z, height, heading, island, length, parts: [{ kind, x, y, z, h, r }] } or null
    lighthouses: lighthouses.map(l => ({ island: l.isl.name, x: l.at.x, y: l.at.height, z: l.at.z })),
    lamps: lampList.length,
    look,
    get triangles() { return triangles; },
    buildMs: Math.round(performance.now() - t0),
  };
  emit('scenery:ready');
  if (home !== 'dusk') setSky(home);                      // ?sky=night in the page address, for looking at one
}
