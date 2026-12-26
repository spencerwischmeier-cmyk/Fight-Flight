// What the rings of blades of a pusher wear (round 15, the PA-60): two materials, made in jet.js beside the others.
//   blade   the blades themselves: grey composite, a worn metal strip on the leading edge, a yellow tip. Their uv: u from the leading
//           edge (0) to the trailing edge (1), v from the drum (0) to the tip (1). They grow faint as they go faster.
//   blur    the ring they are smeared into: a flat ring, u once round the way it turns (0 to 1), v from the drum (0) to the tip (0.5); for six blades from 0.5 to 1.
//           Not drawn at all while the blades can be followed one by one.
// Both share `U`: uFast (0 the blades stand or idle, 1 they are a blur) and uRound (how far round they are, radians).
import * as THREE from 'three';

export const ringUniforms = () => ({ uFast: { value: 0 }, uRound: { value: 0 } });
// How much of a blur the rings are at `rate` radians a second, and the materials told so. `turn`: the input of that name.
export function spinRings(U, mats, rate, turn) {
  const t = Math.min(1, Math.max(0, (rate - 5.5) / 7)), fast = t * t * (3 - 2 * t);
  U.uFast.value = fast; U.uRound.value = turn;
  if (mats.blur) mats.blur.visible = fast > 0.01;
  if (mats.blade) mats.blade.depthWrite = fast < 0.15;      // (a faint blade must not stand before the ring behind it: it cut bright lines in it)
  return fast;
}

function learn(m, key, U, pars, colour, finish = '') {
  const first = m.onBeforeCompile, was = m.customProgramCacheKey();
  m.defines = { ...m.defines, USE_UV: '' };
  m.forceSinglePass = true;      // (both sides in one drawing: three.js draws a see-through two-sided piece twice, and looks its program up afresh each time)
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r);
    sh.uniforms.uFast = U.uFast; sh.uniforms.uRound = U.uRound;
    // (vFace: 1 seen along the axle, 0 from the side)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;').replace('#include <project_vertex>', '#include <project_vertex>\nvFace = abs(dot(normalize(mvPosition.xyz), normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz)));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFast, uRound; varying float vFace;' + pars).replace('#include <color_fragment>', '#include <color_fragment>\n' + colour).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + finish);
  };
  m.customProgramCacheKey = () => was + key;
  return m;
}
export const bladeMaterial = (own, U) => {
  const m = learn(own(new THREE.MeshStandardMaterial({ color: 0x24272b, metalness: 0.05, roughness: 0.55, transparent: true, side: THREE.DoubleSide })), '-blade', U, '\nfloat worn;', /* glsl */`{
      // (the strip is worn unevenly, most of all toward the tip, where the blade is fastest and the grit hits hardest)
      float run = vUv.y * 37.0, ragged = 0.012 * sin(run) + 0.009 * sin(run * 2.7 + 1.0);
      worn = (1.0 - smoothstep(0.055, 0.075 + fwidth(vUv.x), vUv.x + ragged)) * smoothstep(0.18, 0.24, vUv.y) * (1.0 - 0.8 * uFast);
      float tip = smoothstep(0.900, 0.904 + fwidth(vUv.y), vUv.y) * (1.0 - worn);
      diffuseColor.rgb *= 0.86 + 0.28 * vUv.y + 0.05 * sin(vUv.x * 90.0) * (1.0 - smoothstep(0.004, 0.02, fwidth(vUv.x)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.36, 0.022), tip * (0.92 - 0.25 * smoothstep(0.6, 1.0, vUv.x)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.275, 0.28), worn);
      // (what is left of one at speed has no edges: a soft shadow, and only from the side, where the flat ring they are smeared into is a line and
      // the blades' own depth is what one sees. From behind they stood in that ring like dark sticks)
      diffuseColor.a *= mix(1.0, 0.30 * smoothstep(0.80, 0.30, vFace) * smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x) * smoothstep(1.0, 0.8, vUv.y), uFast);
    }`, 'roughnessFactor = mix(mix(roughnessFactor, 0.34, worn), 1.0, uFast); metalnessFactor = mix(metalnessFactor, 0.85, worn);');
  // (a blur throws no shade one could see; the blades' own went over the fins and the tail cone in hard dark bars, another place each frame)
  m.onBeforeRender = (renderer, scene, camera, geometry, object) => { object.castShadow = U.uFast.value < 0.5; };
  return m;
};

// (the ring's uv: v from 0 at the drum to a half at the tips for a ring of eight blades, from a half to 1 for one of six)
export const blurMaterial = (own, U) => learn(own(new THREE.MeshStandardMaterial({ color: 0x33363a, metalness: 0, roughness: 0.62, transparent: true, depthWrite: false, side: THREE.DoubleSide })), '-blur', U, '', /* glsl */`{
      float six = step(0.5, vUv.y), r = vUv.y * 2.0 - six, a = vUv.x * 6.2831853, n = mix(8.0, 6.0, six);
      // what a camera keeps of them in a sixtieth of a second: each blade a wide soft smear, bent as the blade is bent, most of it near its middle.
      // They seem to go round far slower than they do, as they would on film
      float lag = (0.36 * r * r * r - 0.085 * sin(3.1416 * r)) * mix(0.25, 0.75, r) / mix(0.5, 1.96, r);
      float d = abs(fract((a + lag - uRound * 0.3) * n / 6.2831853) - 0.5) * 2.0, smear = smoothstep(1.0, 0.0, d);
      float much = mix(0.30, 0.15, sqrt(r)) * (0.50 + 1.05 * smear);
      // no two blades are quite alike: a few soft rings, and one blade in the set a shade heavier than the rest
      much *= 1.0 + (1.0 - smoothstep(0.02, 0.08, fwidth(r))) * (0.05 * sin(r * 31.0 + 1.3 + sin(r * 11.0)) + 0.04 * sin(r * 73.0 + 2.0 * sin(r * 17.0))) + 0.10 * cos(a - uRound * 0.3);
      much *= 1.0 + 0.9 * (1.0 - smoothstep(0.15, 0.75, vFace));      // (looked at aslant, more blades stand one behind the other)
      // the glint that stays where the light is while the blades go through it: two pale fans, opposite each other
      diffuseColor.rgb *= 0.85 + 0.9 * pow(0.5 + 0.5 * cos(2.0 * a + 0.6), 3.0) * smoothstep(0.1, 0.5, r);
      // (the yellow tips are a thread of colour round the edge, no more)
      float tip = smoothstep(0.90, 0.93, r);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.29, 0.05), tip * 0.85);
      diffuseColor.a = clamp(much * (1.0 + 0.25 * tip), 0.0, 0.6) * smoothstep(1.0, 0.965, r) * smoothstep(0.0, 0.03, r) * uFast;
    }`);

// For whoever builds a ring: `n` blades of a scimitar's shape round (x, y, z), turning about +Z, root on the drum at `hub`, tip at `tip`
// metres; `way` 1 or -1 (which way it turns, as in its drive), `pitch` the blade's angle to the disc at root and tip, `sweep` how far the
// tip trails behind the root, radians. Gives { blades, blur } (the blades about the hinge at the origin; the blur in the aircraft's own place).
export function bladeRing({ x = 0, y = 0, z, n = 8, hub, tip, way = 1, chord = 0.3, pitch = [1.05, 0.55], sweep = 0.5, thick = 0.1, rows = 7, cols = 5, seg = 40 }) {
  const P = [], N = [], T = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (let k = 0; k < n; k++) for (const face of [1, -1]) {
    const from = P.length / 3;
    for (let i = 0; i <= rows; i++) {
      const v = i / rows, r = hub + (tip - hub) * v, c = chord * (0.62 + 1.5 * v * (1 - v)) * Math.sqrt(Math.max(0.05, 1 - Math.max(0, v - 0.8) ** 2 * 21)), p = pitch[0] + (pitch[1] - pitch[0]) * v;
      const lag = -way * (sweep * v * v - 0.24 * sweep * Math.sin(Math.PI * v)), A = 2 * Math.PI * k / n + lag;
      for (let j = 0; j <= cols; j++) {
        // (along the chord, and the blade's thickness either side of it: round in front, sharp behind)
        const u = j / cols, s = (0.42 - u) * c, h = face * thick * c * (1 - 0.6 * v) * 1.48 * (Math.sqrt(u) - u) * 0.9 + 0.10 * c * u * (1 - u);
        const t = way * (s * Math.cos(p)) + way * h * Math.sin(p), d = -s * Math.sin(p) + h * Math.cos(p), g = A + t / r;
        P.push(Math.cos(g) * r, Math.sin(g) * r, d); T.push(u, v);
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q = from + i * (cols + 1) + j, w = q + cols + 1; if (face * way > 0) I.push(q, q + 1, w, w, q + 1, w + 1); else I.push(q, w, q + 1, q + 1, w, w + 1); }
  }
  const blades = new THREE.BufferGeometry();
  blades.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); blades.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); blades.setIndex(I); blades.computeVertexNormals();
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= seg; i++) for (const v of [0, 0.5, 1]) { const A = way * 2 * Math.PI * i / seg, r = hub + (tip - hub) * v; p.push(x + Math.cos(A) * r, y + Math.sin(A) * r, z); N.push(0, 0, 1); uv.push(i / seg, v * 0.5); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 2; j++) { const q = i * 3 + j, w = q + 3; if (way > 0) ix.push(q, q + 1, w, w, q + 1, w + 1); else ix.push(q, w, q + 1, q + 1, w, w + 1); }
  const blur = new THREE.BufferGeometry();
  blur.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blur.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); blur.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); blur.setIndex(ix);
  return { blades, blur };
}
