// What a race's way looks like in the air (65, Speed Limit): arrows of light that lie on the way before him like a road, blue where he may go flat out, amber and red where he is too fast for the bend that comes; and gates: a tall frame of light across the street, the next one bright.
//   const W = raceWay(jet);   W.start();   W.arrow(pos, dx, dz, bend, k, heat);   W.gate(pos, dx, dz, wide, high, k, next);   W.end(time);   W.gone()      One draw. Only where there is a picture
import * as THREE from 'three';
const VERT = /* glsl */`
precision highp float; attribute vec4 iAt, iWay, iHow; varying vec2 vAt; varying vec4 vHow; varying vec3 vSize;      // iAt: where, half as wide; iWay: which way it points (x, z), half as high (0: it lies flat), how far it leans; iHow: 0 an arrow, 1 a gate; how strong; how hot (0 to 1; a gate: 1 the next one); its own throw
void main() { vAt = position.xy; vHow = iHow; vec3 f = vec3(iWay.x, 0.0, iWay.y), r = vec3(-iWay.y, 0.0, iWay.x), p; vSize = vec3(iAt.w, iWay.z, distance(iAt.xyz, cameraPosition));
  if (iHow.x < 0.5) p = iAt.xyz + r * position.x * iAt.w * cos(iWay.w) + vec3(0.0, 1.0, 0.0) * position.x * iAt.w * -sin(iWay.w) + f * position.y * iAt.w * 0.85; else p = iAt.xyz + r * position.x * iAt.w + vec3(0.0, position.y * iWay.z, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */`
precision highp float; varying vec2 vAt; varying vec4 vHow; varying vec3 vSize; uniform float uClock;
void main() {
  float a; vec3 c;
  if (vHow.x < 0.5) { float y = vAt.y + abs(vAt.x) * 0.95 - 0.35, w = fwidth(y); a = smoothstep(0.26 + w, 0.20, abs(y)) * smoothstep(1.0, 0.90, abs(vAt.x)); a = a * 0.85 + 0.20 * smoothstep(0.75, 0.0, abs(y)) * smoothstep(1.0, 0.5, abs(vAt.x)); c = vHow.z < 0.5 ? mix(vec3(0.02, 0.50, 1.0), vec3(1.0, 0.55, 0.05), vHow.z * 2.0) : mix(vec3(1.0, 0.55, 0.05), vec3(1.0, 0.05, 0.03), vHow.z * 2.0 - 1.0); a *= 0.75 + 0.5 * smoothstep(0.80, 1.0, fract(vHow.w - uClock * 1.6)); }
  else { vec2 q = (1.0 - abs(vAt)) * vSize.xy, w = max(fwidth(vAt) * vSize.xy, vec2(0.01)); float edge = min(q.x, q.y), line = 1.1 + 0.0009 * vSize.z, corner = step(q.x, vSize.x * 0.55) * step(q.y, vSize.y * 0.70);      // (only its corners are drawn: whole it was a wall to be afraid of)
    a = smoothstep(line + max(w.x, w.y), line * 0.6, edge) * min(1.0, corner) + 0.30 * exp(-edge / 5.0) * min(1.0, corner); c = mix(vec3(0.25, 0.62, 1.0), vec3(1.0, 0.70, 0.16), vHow.z); }
  a = min(1.0, a * vHow.y); if (a < 0.004) discard; gl_FragColor = vec4(c * a * 1.5, a * 0.85);          // (laid over what is there and shining a little: only added, blue arrows were nothing on a bright bay)
}`;
export const SHADERS = [['race way', VERT, FRAG]];
const MOST = 44;
export function raceWay(jet) {
  if (!jet?.scene?.add) return null; const g = new THREE.InstancedBufferGeometry(), many = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, at = many(4), way = many(4), how = many(4); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.setAttribute('iAt', at); g.setAttribute('iWay', way); g.setAttribute('iHow', how); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'race way', vertexShader: VERT, fragmentShader: FRAG, uniforms: { uClock: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide })); m.name = 'race way'; m.frustumCulled = false; m.visible = false; m.renderOrder = 40; jet.scene.add(m); let k = 0;
  return {
    start() { k = 0; },
    arrow(p, dx, dz, lean, strong, heat, own) { if (k >= MOST) return; at.setXYZW(k, p.x, p.y, p.z, 9); way.setXYZW(k, dx, dz, 0, lean); how.setXYZW(k++, 0, strong, heat, own); },
    gate(p, dx, dz, wide, high, strong, next) { if (k >= MOST) return; at.setXYZW(k, p.x, p.y, p.z, wide); way.setXYZW(k, dx, dz, high, 0); how.setXYZW(k++, 1, strong, next, 0); },
    end(clock) { m.visible = k > 0; g.instanceCount = k; if (k) { at.needsUpdate = way.needsUpdate = how.needsUpdate = true; m.material.uniforms.uClock.value = clock % 1000; } },
    gone() { jet.scene.remove(m); g.dispose(); m.material.dispose(); },
  };
}
