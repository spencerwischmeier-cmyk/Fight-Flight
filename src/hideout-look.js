// How the Underquay is drawn: one material for all of it (rock, concrete, steel and netting are told apart by the second
// number of each corner's aTag), every piece an instanced mesh so that it is one shader, and one more for the searchlights.
// At most five draw calls near by and three from far off.
import * as THREE from 'three';
import { withFar, FAR_PARS } from './effects.js';
import { CLOUD_OVER } from './foe-worn.js';
import { SHIP, GATE_SWING, MOUTH, buildDock, buildGate, buildNest, buildBridge } from './hideout-shape.js';

export const NEAR = { dock: 2300, bridge: 1700, nest: 1500 }, FAR = 15000;
export const BEAMS = 4, BEAM = { long: 1000, wide: 46 };

// (snow: 1 for what stands in a snowfield, which lights it from below and from the side)
export function worksMaterial(far, life, lights, snow = 0) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.05 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    // (under the clouds it is as dark as the land it stands on: src/foe-worn.js)
    sh.uniforms.uSunTo = far?.uSunTo ?? { value: new THREE.Vector3(0, 1, 0) }; if (far?.uFarMap) sh.vertexShader = '#define UNDER_CLOUD\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunTo; varying float vUnder;' + CLOUD_OVER).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vUnder = cloudOver(vFarWorld.xz, uSunTo);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUnder;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= vUnder; reflectedLight.directSpecular *= vUnder;');
    sh.uniforms.uLife = life; sh.uniforms.uLights = lights; sh.uniforms.uSnowfield = { value: snow };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aTag; uniform float uLife[3]; varying vec2 vTag; varying float vHall; varying vec3 vAt; varying vec3 vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTag = vec2(uLife[int(aTag.x + 0.5)], aTag.y); vHall = step(0.5, aTag.x) * smoothstep(-6.0, 14.0, position.z) * (0.75 + 0.02 * position.y); vAt = position; vFace = abs(normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vTag; varying float vHall; varying vec3 vAt; varying vec3 vFace; uniform float uLights, uSnowfield; uniform vec3 uSmoke;
        float hash3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float lumps(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float kind = vTag.y, px = max(fwidth(vFarWorld.y), max(fwidth(vFarWorld.x), fwidth(vFarWorld.z)));
          if (kind < -3.5) {
            // a road in the snow (its colour is where one is on it: across from -1 to 1, along in metres): packed and grey, torn at
            // the edges, two pairs of ruts with the marks of the cleats in them
            float u = vColor.r, m = vColor.g, show = 1.0 - smoothstep(0.12, 0.6, px), rough = lumps(vAt * 0.55), grit = lumps(vAt * 2.6);
            if ((1.0 - abs(u)) * 1.9 < rough * 0.9 + grit * 0.35 * show) discard;
            float x = u * 4.2 + 0.5 * sin(m * 0.09), rut = max(exp(-pow((abs(x) - 1.15) / 0.34, 2.0)), 0.7 * exp(-pow((abs(x - 0.9) - 1.15) / 0.3, 2.0))), cleat = mix(0.8, step(0.45, fract(m / 0.5)) * 0.5 + 0.5, show);
            diffuseColor.rgb = mix(vec3(0.43, 0.46, 0.53), vec3(0.17, 0.19, 0.235), clamp(rut * cleat + 0.25 * grit, 0.0, 1.0)) * (0.84 + 0.3 * rough);
          } else if (kind < -2.5) {
            // netting: holes and tufts, closed up into one dull green before they are finer than a pixel
            float show = 1.0 - smoothstep(0.15, 0.6, px);
            float tuft = lumps(vAt * 1.6), mesh = sin(vAt.x * 5.2 + vAt.y * 4.1) * sin(vAt.z * 5.2 - vAt.y * 4.1);
            if (mesh * show > 0.18 + tuft * 0.75) discard;
            diffuseColor.rgb *= 0.55 + 0.9 * lumps(vAt * 0.7) * (0.6 + 0.8 * mix(0.5, tuft, show));
          } else if (kind < -1.5) {
            // cast concrete: a joint every lift, boards' width of grain, rain stains down it, damp and green at the water
            float show = 1.0 - smoothstep(0.1, 0.7, px);
            float along = vFace.x > vFace.z ? vAt.z : vAt.x, lift = fract(vAt.y / 3.6), seam = smoothstep(0.03, 0.0, min(lift, 1.0 - lift));
            float stain = lumps(vec3(along * 0.55, vAt.y * 0.035, 2.0)), grain = lumps(vec3(along * 3.4, vAt.y * 0.4, 7.0));
            diffuseColor.rgb *= (0.62 + 0.62 * stain) * (0.94 + 0.12 * grain * show) * (1.0 - 0.35 * seam * show * step(vFace.y, 0.6));
            diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.38, 0.45, 0.32), diffuseColor.rgb, smoothstep(0.5, 7.0, vFarWorld.y + 3.0 * stain));
          } else if (kind < -0.5) {
            // the gorge's own rock (scenery.js): beds of sandstone, pale and rust, with stains running down
            float big = lumps(vFarWorld * vec3(0.022, 0.03, 0.022)), bed = lumps(vec3(big * 3.0, vFarWorld.y * 0.13 + big * 2.6, 4.0)), thin = lumps(vec3(3.0, vFarWorld.y * 0.62 + big * 5.0, 1.0)), grit = lumps(vFarWorld * 0.9);
            vec3 sand = mix(vec3(0.24, 0.135, 0.08), vec3(0.46, 0.345, 0.225), smoothstep(0.28, 0.72, bed)) * (0.66 + 0.5 * thin) * (0.72 + 0.5 * grit);
            float run = lumps(vec3((vFarWorld.x + vFarWorld.z) * 0.16, vFarWorld.y * 0.02, 9.0));
            sand *= mix(1.0, 0.55, smoothstep(0.52, 0.78, run)) * (0.62 + 0.38 * smoothstep(0.0, 130.0, vFarWorld.y));
            diffuseColor.rgb = sand * clamp(vColor.g / 0.295, 0.35, 1.25) * 1.75;
          } else if (kind < 0.01) {
            // paint that has stood in the weather, streaked down the walls; snow, wind-packed, never one white
            float snow = step(0.6, vColor.r) * step(vColor.r, vColor.b), wear = lumps(vAt * mix(vec3(0.7, 0.16, 0.7), vec3(0.32, 0.5, 0.32), snow));
            diffuseColor.rgb *= mix(0.74 + 0.5 * wear, 0.86 + 0.24 * wear, snow);
          }
          diffuseColor.rgb *= vTag.x < 0.999 ? mix(0.1, 1.0, vTag.x) : 1.0;
        }`)
      // (rock is faceted, whatever the mesh's smooth normals say)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vTag.y < -0.5 && vTag.y > -1.5) normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), 0.6) + (lumps(vFarWorld * 0.55) - 0.5) * 0.45);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += diffuseColor.rgb * uSmoke * uSnowfield * 0.7 * (1.0 - 0.95 * vFace.y) + vColor.rgb * max(vTag.y, 0.0) * uLights * clamp(vTag.x, 0.0, 1.0) + vec3(0.5, 0.3, 0.14) * max(vTag.x - 1.0, 0.0)\n          + diffuseColor.rgb * vec3(3.1, 2.2, 1.25) * vHall * uLights * clamp(vTag.x, 0.0, 1.0);          // (the hall is lit from its own roof, whatever the sky)')
      // (the sea is painted, not built: what is under it is not drawn)
      .replace('#include <dithering_fragment>', 'if (vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'far-works';
  return mat;
}

// A searchlight's beam: a cone from its lamp down -Z, brightest at the lamp and along its middle, gone at its end
export function beamMesh(far, n = BEAMS) {
  const N = 14, pos = [], idx = [];
  for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2; for (const t of [0.004, 0.25, 1]) pos.push(Math.cos(a) * t, Math.sin(a) * t, -t); }
  for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const p = k * 3 + j; idx.push(p, p + 1, p + 4, p, p + 4, p + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: { ...far, uStrong: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying float vAlong, vEdge, vDist;
      void main() {
        vAlong = -position.z;
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 out3 = normalize((modelMatrix * instanceMatrix * vec4(normalize(vec3(position.xy, 0.001)), 0.0)).xyz), eye = normalize(cameraPosition - at.xyz);
        vEdge = abs(dot(out3, eye)); vDist = length(cameraPosition - at.xyz);
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: /* glsl */`
      uniform float uStrong; varying float vAlong, vEdge, vDist;
      ${FAR_PARS}
      void main() {
        float a = pow(vEdge, 3.4) * (0.03 + 0.4 * pow(1.0 - vAlong, 6.0)) * smoothstep(1.0, 0.3, vAlong) * smoothstep(4.0, 60.0, vDist);
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a * uStrong * (1.0 - cloudInFront(vDist)), 1.0);
      }`,
  }), n);
  m.count = 0; m.frustumCulled = false; m.visible = false; m.renderOrder = 6; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return m;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _n = new THREE.Matrix4();

export class HideoutMeshes {
  constructor(far, nests = 10) {
    this.life = { value: new Float32Array([1, 1, 1]) }; this.lights = { value: 1 };
    this.mat = worksMaterial(far, this.life, this.lights);
    // Built when it is first wanted (about 25 ms of script in four steps: see ahead()); until then each piece is one speck
    // of a triangle, there so that its shader is ready before the hideout is ever met.
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const many = n => { const m = new THREE.InstancedMesh(speck, this.mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.visible = false; return m; };
    this.dock = many(1); this.dockFar = many(1); this.gate = many(2); this.nest = many(nests); this.nestFar = many(nests); this.bridge = many(1); this.bridgeFar = many(1); this.beams = beamMesh(far);
    this.all = [this.dock, this.dockFar, this.gate, this.nest, this.nestFar, this.bridge, this.bridgeFar, this.beams];
    this.built = false; this.warmed = 0;
  }
  *ahead(half, deck) {
    if (this.built) return;
    this.dock.geometry = buildDock(); yield; this.dockFar.geometry = buildDock(true); this.gate.geometry = buildGate(); { const g = this.gate.geometry; g.attributes.aTag ?? g.setAttribute('aTag', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }      // (laid out as the others are, or an iPhone builds its drawing afresh as it is first seen: src/warm-bits.js)
    this.nest.geometry = buildNest(); this.nestFar.geometry = buildNest(true); yield;
    this.bridge.geometry = buildBridge(half, deck); this.bridgeFar.geometry = buildBridge(half, deck, true);
    this.built = true;
  }
  build(half, deck) { for (const _ of this.ahead(half, deck)) void _; }
  hide() { const warm = this.warmed++ < 6; for (const m of this.all) { m.count = warm && (m === this.gate || m === this.beams) ? 1 : 0; m.visible = m.count > 0; if (warm && m.count) m.setMatrixAt(0, _m.makeScale(0, 0, 0)); } }
  put(m, x, y, z, turn, shade = 1) { const i = m.count++; m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, turn, 0)), _s)); m.instanceColor.array.fill(shade, i * 3, i * 3 + 3); }
  begin() { for (const m of this.all) m.count = 0; }
  // the two gates of a dock standing at (x, z) and turned to `turn`: open 0 to 1; torn: knocked off their posts
  gates(x, z, turn, open, torn) {
    _n.compose(_p.set(x, 0, z), _q.setFromEuler(_e.set(0, turn, 0)), _s);
    for (const s of [-1, 1]) {
      // (the left one is hinged at -X and reaches to +X; the right one is the same gate turned half round)
      const a = open * GATE_SWING * s;
      _e.set(torn ? 0.22 * s : 0, (s < 0 ? 0 : Math.PI) - a, torn ? -0.3 : 0);
      const i = this.gate.count++; this.gate.setMatrixAt(i, _m.compose(_p.set(s * MOUTH.w, torn ? -7 : 0, -1), _q.setFromEuler(_e), _s).premultiply(_n)); this.gate.instanceColor.array.fill(torn ? 0.2 : 1, i * 3, i * 3 + 3);
    }
  }
  beam(x, y, z, turn, tilt) { layBeam(this.beams, x, y, z, turn, tilt); }
  finish() { for (const m of this.all) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } }
}
const _bs = new THREE.Vector3(BEAM.wide, BEAM.wide, BEAM.long);
export { SHIP };
export function layBeam(mesh, x, y, z, turn, tilt) { if (mesh.count < mesh.instanceMatrix.count) mesh.setMatrixAt(mesh.count++, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tilt, turn, 0)), _bs)); }
