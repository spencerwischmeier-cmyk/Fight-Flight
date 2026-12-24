// Scenery: islands, skies, ships and anything else that makes the world more than sea and cloud.
//
// Skies: setSky(name) near the bottom changes the whole world's light to one of the presets in sky.js.
// Islands: Their shapes come from island-shape.js (plain numbers, no graphics); this file turns each one
// into a mesh, colours and lights it to sit in the same sunset as the sea and the jets, and tells the flight model
// where the ground is. The meshes live in the jet's own scene, so land and jets hide each other properly.
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import { SEEN_DEPTH, buildIslands, shadeIsland, heightAt, landBetween, nearestCopy, findBase } from './island-shape.js';
import { SKIES, duskFrom } from './sky.js';

export const LAND_VERT = /* glsl */`
attribute vec2 aShade;       // sunlight that gets past the hills, and how open the spot is to the sky (worked out once)
uniform sampler2D uWeather;
uniform vec3 uSunDir;
varying vec3 vWorld, vNormal, vShade;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vNormal = normal;
  // cloud banks toward the sun dim the land the same way they dim the sea (see ocean() in shaders.js)
  vec2 az = uSunDir.xz / max(uSunDir.y, 0.02);
  vec4 wa = texture2D(uWeather, (wp.xz + az * 1700.0) / 65536.0), wb = texture2D(uWeather, (wp.xz + az * 3200.0) / 65536.0);
  vShade = vec3(aShade, (1.0 - 0.9 * wa.r) * (1.0 - 0.9 * wb.r * smoothstep(0.3, 0.6, wb.g)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const LAND_FRAG = /* glsl */`
uniform sampler2D uSkyLut, uNoise, uCloudTex;
uniform vec2 uSunAz, uVeilRes;
uniform vec3 uSunDir, uSunLow, uSunHigh, uAmbSky;
uniform float uTime, uFade, uBare, uAmbK, uSunK, uFill;
varying vec3 vWorld, vNormal, vShade;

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

  // light: the low sun where the hills and clouds let it through, the sky above, and the glow of whichever
  // horizon the slope faces
  vec3 N = normalize(Ng + vec3(bump.x, 0.0, bump.y) * (0.25 + 0.45 * rocky));
  vec3 sunE = mix(uSunLow, uSunHigh, clamp(vWorld.y / 1400.0, 0.0, 1.0)) * uSunK;        // summits catch more of it
  float sun = vShade.x * vShade.z, up = max(N.y, 0.0);
  vec3 facing = min(skyLut(normalize(vec3(N.x, 0.1, N.z + 1e-4))), vec3(0.4));
  float open = mix(0.5, 1.0, vShade.y);
  // (uFill follows the sea's own brightness, which grows as the camera climbs, so land and water keep in step)
  vec3 amb = ((uAmbSky * (0.3 + 0.7 * up) + facing * 0.2 * (1.0 - up)) * 2.6 + vec3(0.8, 0.95, 1.15) * uFill * (0.45 + 0.55 * up)) * uAmbK * open;
  vec3 col = alb * (sunE * max(dot(N, uSunDir), 0.0) * sun * 0.3183 + amb);

  // under water: the sea soaks up red first, hides the bottom as it deepens, and from low down mirrors the sky instead
  col *= exp(-depth * vec3(0.42, 0.1, 0.07));
  float graze = pow(1.0 - max(-rd.y, 0.0), 5.0);
  float alpha = h >= 0.0 ? 1.0 : exp(-depth / 3.5) * 0.92 * (1.0 - graze) * (1.0 - smoothstep(6.0, -float(${SEEN_DEPTH}), depth));

  // surf along the shore, never thinner than a pixel or so, so the waterline still reads from miles off
  float px = fwidth(vWorld.y), wide = max(0.9, px * 1.3);
  float wash = 0.35 * sin(uTime * 0.8 + big * 40.0);        // the water's edge breathes in and out
  float broken = 0.4 + 0.6 * smoothstep(0.3, 0.6, texture2D(uNoise, p / 23.0 + vec2(uTime * 0.02, 0.0)).r);
  float foam = (1.0 - smoothstep(wide * 0.4, wide, abs(h + 0.25 + wash))) * broken;
  foam *= mix(1.0, 0.35, smoothstep(1.0, 12.0, px));
  // (the sun's share is taken half way to white light: lit by the red sun alone the surf read pink)
  vec3 sunW = mix(sunE, vec3(dot(sunE, vec3(0.2126, 0.7152, 0.0722))), 0.55);
  col = mix(col, (uAmbSky * 1.5 + sunW * sun * (0.03 + 0.25 * max(uSunDir.y, 0.0))) * 0.8, foam);
  alpha = max(alpha, foam * 0.85);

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

// Called once by main.js when the game has been built, before the title screen shows.
export function install() {
  const { world, atmo, jet, flight, params } = game;
  const t0 = performance.now();
  const off = params?.get('islands') === '0';                   // ?islands=0 leaves the sea empty, for comparing
  const islands = off ? [] : buildIslands();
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
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uFade: fade, uBare: { value: BARE[isl.kind] ?? 0 } },
      vertexShader: LAND_VERT, fragmentShader: LAND_FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = isl.name;
    jet.scene.add(mesh);
    return { isl, shade: shades[k], mesh, fade };
  });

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
  };

  // solid ground: the jet skims over land the way it skims over the sea
  const ground = (x, z) => heightAt(islands, x, z);
  if (!off) flight.ground = ground;

  // ---- skies. 'dusk' is the sky everything was built under a moment ago, kept exactly; the others are worked
  // out the first time they are asked for (a fraction of a second) and kept, so going back to one is instant.
  const skies = { dusk: duskFrom(atmo), ...SKIES };
  const shadeFor = new Map([['dusk', shades]]), envFor = new Map([['dusk', jet.scene.environment]]);
  atmo.keep('dusk');
  let sky = 'dusk', skyMs = 0;
  const setSky = name => {
    const p = skies[name];
    if (!p) return false;
    if (name === sky) return true;
    const t = performance.now();
    atmo.use(name, p);                                    // the sky's colours, the sun or moon, the ambient light
    world.applyAtmosphere(p);                             // sea, clouds, the disc, stars, the high cloud sheet
    // the land: its light, and the shadows the hills throw with the sun where it now stands
    const lo = atmo.sunIrradiance(0.03), hi = atmo.sunIrradiance(1.4), am = atmo.ambSky;
    shared.uSunLow.value.set(lo[0], lo[1], lo[2]); shared.uSunHigh.value.set(hi[0], hi[1], hi[2]);
    shared.uAmbSky.value.set(am[0], am[1], am[2]);
    look.amb = p.landAmb; look.sun = p.landSun;
    let sh = shadeFor.get(name);
    if (!sh) {
      const d = atmo.sunDir, f = Math.hypot(d.x, d.z) || 1;
      shadeFor.set(name, sh = islands.map(isl => shadeIsland(isl, d.x / f, d.z / f, d.y / f)));
    }
    for (let k = 0; k < items.length; k++) items[k].shade = sh[k];
    if (items.length) setDetail(detail);
    // the jets: what their paint and canopies reflect
    let env = envFor.get(name);
    if (!env && jet.skyChanged) envFor.set(name, env = jet.skyChanged());
    if (env) jet.scene.environment = env;
    jet.scene.environmentIntensity = p.env;
    sky = name; skyMs = Math.round(performance.now() - t);
    emit('sky:change', name);
    return true;
  };
  // every flight starts from the home sky unless a mission asks for another: back to it when flying ends
  const home = skies[params?.get('sky')] ? params.get('sky') : 'dusk';
  on('end', () => setSky(home));

  // a place for a base on the largest island (missions send bombers at it)
  const big = islands.reduce((a, b) => (!a || b.size > a.size ? b : a), null);
  const spot = big && findBase(big);
  const base = spot ? { x: spot.x, z: spot.z, height: spot.height, heading: spot.heading, island: big.name } : null;

  game.scenery = {
    // x, z: the middle; radius: half the square it sits in (sea included); land: how far the land itself reaches
    islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, radius: s.radius, land: landReach(s), peak: s.peak })),
    ships: [],                                            // none yet
    heightAt: ground,                                     // metres of ground above the sea at (x, z); 0 over water
    landBetween: (p, q) => landBetween(islands, p, q),     // is there land in the way between two points?
    setWeather() { return false; },                       // not built yet
    setSky,                                               // 'dusk' | 'dawn' | 'noon' | 'overcast' | 'night'; false if unknown
    get sky() { return sky; },
    skies: Object.keys(skies),
    get skyMs() { return skyMs; },                        // how long the last change of sky took
    base,                                                 // { x, z, height, heading, island } or null
    look,
    get triangles() { return triangles; },
    buildMs: Math.round(performance.now() - t0),
  };
  emit('scenery:ready');
  if (home !== 'dusk') setSky(home);                      // ?sky=night in the page address, for looking at one
}
