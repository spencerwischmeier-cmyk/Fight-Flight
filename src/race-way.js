// What a race's way looks like in the air (65, Speed Limit): arrows of light that lie on the way before him like a road, blue where he may go flat out, amber and red where he is too fast for the bend that comes; and gates: a tall frame of light across the street, the next one bright.
//   const W = raceWay(jet);   W.start();   W.arrow(pos, dx, dz, bend, k, heat);   W.gate(pos, dx, dz, wide, high, k, next);   W.end(time);   W.gone()      One draw. Only where there is a picture
import * as THREE from 'three';
const VERT = /* glsl */`
precision highp float; attribute vec4 iAt, iWay, iHow; varying vec2 vAt; varying vec4 vHow; varying vec3 vSize;      // iAt: where, half as wide; iWay: which way it points (x, z), half as high (0: it lies flat), how far it leans; iHow: 0 an arrow, 1 a gate; how strong; how hot (0 to 1; a gate: 1 the next one); its own throw
void main() { vAt = position.xy; vHow = iHow; vec3 f = vec3(iWay.x, 0.0, iWay.y), r = vec3(-iWay.y, 0.0, iWay.x), p; vSize = vec3(iAt.w, iWay.z, distance(iAt.xyz, cameraPosition));
  if (iHow.x < 0.5) p = iAt.xyz + r * position.x * iAt.w * cos(iWay.w) + vec3(0.0, 1.0, 0.0) * (position.x * iAt.w * -sin(iWay.w) + (position.y + 0.4) * iAt.w * 0.42) + f * position.y * iAt.w * 0.85;          // (its point is up a little: flat on the way it was a line)
  else p = iAt.xyz + r * position.x * iAt.w + vec3(0.0, position.y * iWay.z, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */`
precision highp float; varying vec2 vAt; varying vec4 vHow; varying vec3 vSize; uniform float uClock;
void main() {
  float a; vec3 c;
  if (vHow.x < 0.5) { float y = vAt.y + abs(vAt.x) * 0.95 - 0.35, w = fwidth(y); a = smoothstep(0.26 + w, 0.20, abs(y)) * smoothstep(1.0, 0.90, abs(vAt.x)); a = a * 0.85 + 0.20 * smoothstep(0.75, 0.0, abs(y)) * smoothstep(1.0, 0.5, abs(vAt.x)); c = vHow.z < 0.5 ? mix(vec3(0.02, 0.50, 1.0), vec3(1.0, 0.55, 0.05), vHow.z * 2.0) : mix(vec3(1.0, 0.55, 0.05), vec3(1.0, 0.05, 0.03), vHow.z * 2.0 - 1.0); a *= 0.75 + 0.5 * smoothstep(0.80, 1.0, fract(vHow.w - uClock * 1.6)); }
  else { vec2 q = (1.0 - abs(vAt)) * vSize.xy, w = max(fwidth(vAt) * vSize.xy, vec2(0.01)); float edge = min(q.x, q.y), line = 1.9 + 0.0022 * vSize.z, corner = step(q.x, vSize.x * 0.55) * step(q.y, vSize.y * 0.70);      // (only its corners are drawn: whole it was a wall to be afraid of)
    a = smoothstep(line + max(w.x, w.y), line * 0.6, edge) * min(1.0, corner) + 0.42 * exp(-edge / 7.0) * min(1.0, corner); c = mix(vec3(0.20, 0.60, 1.0), vec3(1.0, 0.60, 0.06), vHow.z); c = mix(c, vec3(1.0, 0.95, 0.80), 0.75 * smoothstep(line * 0.7, line * 0.25, abs(edge - line * 0.45))); }
  a = min(1.0, a * vHow.y); if (a < 0.004) discard; gl_FragColor = vec4(c * a * 1.5, a * 0.85);          // (laid over what is there and shining a little: only added, blue arrows were nothing on a bright bay)
}`;
export const SHADERS = [['race way', VERT, FRAG]];
const MOST = 44;
export function raceWay(jet) {
  if (!jet?.scene?.add) return null; const g = new THREE.InstancedBufferGeometry(), many = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, at = many(4), way = many(4), how = many(4); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.setAttribute('iAt', at); g.setAttribute('iWay', way); g.setAttribute('iHow', how); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'race way', vertexShader: VERT, fragmentShader: FRAG, uniforms: { uClock: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide })); m.name = 'race way'; m.frustumCulled = false; m.visible = false; m.renderOrder = 40; jet.scene.add(m); let k = 0;
  return {
    start() { k = 0; },
    arrow(p, dx, dz, lean, strong, heat, own) { if (k >= MOST) return; at.setXYZW(k, p.x, p.y, p.z, 12); way.setXYZW(k, dx, dz, 0, lean); how.setXYZW(k++, 0, strong, heat, own); },
    gate(p, dx, dz, wide, high, strong, next) { if (k >= MOST) return; at.setXYZW(k, p.x, p.y, p.z, wide); way.setXYZW(k, dx, dz, high, 0); how.setXYZW(k++, 1, strong, next, 0); },
    end(clock) { m.visible = k > 0; g.instanceCount = k; if (k) { at.needsUpdate = way.needsUpdate = how.needsUpdate = true; m.material.uniforms.uClock.value = clock % 1000; } },
    gone() { jet.scene.remove(m); g.dispose(); m.material.dispose(); },
  };
}

// Coloured smoke behind somebody who wants to be seen (Jaybird and her brother): a ribbon each that widens and thins out in eight seconds.   const S = streamers(jet, [[r, g, b], ...]);   S.at(i, pos, now) each frame;   S.off(i) (no more of it);   S.see(now);   S.gone()
const TRAIL_VERT = /* glsl */`
precision highp float; attribute vec3 aNext; attribute vec4 aHow; varying vec4 vHow; varying float vOwn; uniform float uClock;      // aHow: its side, when it was laid, which ribbon, how thick (0: a gap)
void main() { float age = uClock - aHow.y; vec3 eye = cameraPosition - position, way = aNext - position; float far = length(eye); vec3 s = normalize(cross(length(way) < 0.01 ? vec3(0.0, 0.0, 1.0) : way, eye) + 1e-5); float w = max(1.1 + 1.5 * age, far * 0.0016); vHow = vec4(aHow.x, age, aHow.z, aHow.w * min(1.0, (1.6 + 1.5 * age) / w)); vOwn = aHow.y * 3.1; vec3 p = position + s * aHow.x * w + vec3(1.6, 0.5, 0.0) * age; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const TRAIL_FRAG = /* glsl */`
precision highp float; varying vec4 vHow; varying float vOwn; uniform vec3 uHue[2];
void main() { float x = abs(vHow.x), a = smoothstep(1.0, 0.25, x + 0.14 * sin(vOwn * 7.0) + 0.10 * sin(vOwn * 17.0 + vHow.x * 3.0)) * smoothstep(8.0, 1.5, vHow.y) * smoothstep(0.0, 0.10, vHow.y) * 0.86 * vHow.w; if (a < 0.01) discard; vec3 c = (vHow.z < 0.5 ? uHue[0] : uHue[1]) * (0.75 + 0.45 * (1.0 - x)); gl_FragColor = vec4(c * a, a); }`;
SHADERS.push(['streamers', TRAIL_VERT, TRAIL_FRAG]);
const LONG = 90;
export function streamers(jet, hues) {
  if (!jet?.scene?.add) return null; const n = hues.length, V = n * LONG * 2, g = new THREE.BufferGeometry(), put = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(V * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, P = put('position', 3), N = put('aNext', 3), H = put('aHow', 4), idx = []; for (let r = 0; r < n; r++) for (let i = 0; i < LONG - 1; i++) { const o = (r * LONG + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'streamers', vertexShader: TRAIL_VERT, fragmentShader: TRAIL_FRAG, uniforms: { uClock: { value: 0 }, uHue: { value: [0, 1].map(i => new THREE.Vector3(...(hues[i] ?? hues[0]))) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.name = 'streamers'; m.frustumCulled = false; m.renderOrder = 39; jet.scene.add(m);
  const T = hues.map(() => ({ pts: [], t: -9 }));          // (the newest first: [x, y, z, when, thick])
  return {
    at(i, p, now) { const L = T[i].pts, h = L[0]; if (h && Math.abs(p.x - h[0]) + Math.abs(p.z - h[2]) > 20000) L.length = 0; if (!L.length || now - T[i].t > 0.09) { T[i].t = now; if (L.length >= LONG) { const q = L.pop(); q[0] = p.x; q[1] = p.y; q[2] = p.z; q[3] = now; q[4] = 1; L.unshift(q); } else L.unshift([p.x, p.y, p.z, now, 1]); } else { h[0] = p.x; h[1] = p.y; h[2] = p.z; h[3] = now; } },
    off(i) { const h = T[i]?.pts[0]; if (h) h[4] = 0; },
    see(now) { m.material.uniforms.uClock.value = now; for (let r = 0; r < n; r++) { const L = T[r].pts; for (let i = 0; i < LONG; i++) { const q = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)] ?? q; for (let s = 0; s < 2; s++) { const o = (r * LONG + i) * 2 + s; if (!q) { P.setXYZ(o, 0, -9999, 0); H.setXYZW(o, 0, -99, r, 0); continue; } P.setXYZ(o, q[0], q[1], q[2]); N.setXYZ(o, b === q ? q[0] + 1 : b[0], b[1], b[2]); H.setXYZW(o, s ? 1 : -1, q[3], r, i < L.length ? q[4] : 0); } } } P.needsUpdate = N.needsUpdate = H.needsUpdate = true; },
    gone() { jet.scene.remove(m); g.dispose(); m.material.dispose(); },
  };
}
