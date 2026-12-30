// The beams of "Follow My Lights" (54): two white ones out of his own wing roots into the ash, one from the nose of each flying boat behind him. A soft strip that always turns its face to the lens, brightest down its middle and at its lamp; one draw for all of them, none when they are out.
//   const L = headLamps(jet, 5);  L.start();  L.put(pos, fwd, ahead, side, up, long, wide, down) ...  L.end(strong);  L.gone()
import * as THREE from 'three';
const VERT = /* glsl */`
precision highp float; attribute vec4 iFrom; attribute vec4 iWay; varying vec3 vBeam;      // iFrom: the lamp, how wide it is at its end; iWay: the way it looks, how long it is
void main() {
  float t = position.y; vec3 at = iFrom.xyz + iWay.xyz * iWay.w * t, eye = cameraPosition - at; float far = length(eye); vec3 across = cross(iWay.xyz, eye / far); float slant = length(across); across /= max(slant, 1e-3);
  vBeam = vec3(position.x, t, smoothstep(6.0, 45.0, far) * (0.35 + 0.65 * smoothstep(0.02, 0.5, slant))); at += across * position.x * mix(0.35, iFrom.w, t); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; varying vec3 vBeam; uniform float uStrong;
void main() { float x = vBeam.x, t = vBeam.y, a = exp(-4.2 * x * x) * smoothstep(1.0, 0.62, abs(x)) * (1.0 / (1.0 + 16.0 * t)) * smoothstep(1.0, 0.25, t) * vBeam.z; gl_FragColor = vec4(vec3(1.0, 0.92, 0.76) * a * uStrong, 1.0); }`;
export const SHADERS = [['head lamps', VERT, FRAG]];
export function headLamps(jet, n = 5) {
  if (!jet?.scene?.add) return null; const N = 10, pos = [], idx = []; for (let k = 0; k <= N; k++) for (const x of [-1, 0, 1]) pos.push(x, (k / N) ** 2, 0); for (let k = 0; k < N; k++) for (const j of [0, 1]) { const p = k * 3 + j; idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); }
  const g = new THREE.InstancedBufferGeometry(), from = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const a of [from, way]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('iFrom', from); g.setAttribute('iWay', way); g.setIndex(idx); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'head lamps', vertexShader: VERT, fragmentShader: FRAG, uniforms: { uStrong: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.name = 'head lamps'; m.frustumCulled = false; m.visible = false; m.renderOrder = 41; jet.scene.add(m); let k = 0;
  return {
    start() { k = 0; },
    // from `ahead` metres before `pos` and `side` to its right hand, along fwd and a little down
    put(pos, fwd, ahead, side, up, long, wide, down = 0.05) { if (k >= n) return; const l = Math.sqrt(fwd.x * fwd.x + fwd.z * fwd.z) || 1, y = fwd.y - down, q = Math.sqrt(fwd.x * fwd.x + y * y + fwd.z * fwd.z) || 1; from.setXYZW(k, pos.x + fwd.x * ahead - fwd.z / l * side, pos.y + fwd.y * ahead + up, pos.z + fwd.z * ahead + fwd.x / l * side, wide); way.setXYZW(k++, fwd.x / q, y / q, fwd.z / q, long); },
    end(strong) { m.visible = k > 0 && strong > 0.02; g.instanceCount = k; if (m.visible) { from.needsUpdate = way.needsUpdate = true; m.material.uniforms.uStrong.value = strong; } },
    gone() { jet.scene.remove(m); g.dispose(); m.material.dispose(); },
  };
}
