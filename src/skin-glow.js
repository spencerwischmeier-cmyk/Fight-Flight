// After dark: what the aircraft's own lamps throw on the skin beside them (round 16). The formation strips, the wingtips' red and green, the
// white one at the tail and the flashing beacon used to be bright spots on black paint; now each has its pool of light, and in the wet a wider one.
// (Strengths: against a moonlit skin, which gives back some 0.25 in the scene's units: a lamp's pool is about as bright a hand away, gone at a metre.)
// No light is added to the scene (that rebuilds every material): eight places and colours handed to the skin's own shader, which asks one question a
// pixel by day. Places are in the camera's coordinates, as three.js has `vViewPosition` there: worked out once a frame, nothing kept.
//   uGlowAt[i]   xyz where, w how strong (0: none)      uGlowTo[i]   from its middle to one end (a strip; 0 for a lamp)
//   uGlowCol[i]  the colour                             uGlowOn      how dark it is, 0 by day
import * as THREE from 'three';

export const LAMPS = 8;
export const GLOW_PARS = /* glsl */`
uniform vec4 uGlowAt[${LAMPS}]; uniform vec3 uGlowTo[${LAMPS}], uGlowCol[${LAMPS}]; uniform float uGlowOn;`;
// (after the normal is known: goes in with the emitted light, which nothing else dims)
export const GLOW = /* glsl */`
if (uGlowOn > 0.01) {
  vec3 pool = vec3(0.0), away = normalize(vViewPosition);
  for (int i = 0; i < ${LAMPS}; i++) {
    if (uGlowAt[i].w <= 0.0) continue;
    vec3 to = uGlowAt[i].xyz + vViewPosition, end = uGlowTo[i]; if (dot(to, to) > 6.5) continue; to -= end * clamp(dot(to, end) / max(dot(end, end), 1e-4), -1.0, 1.0); float d2 = dot(to, to); if (d2 > 4.0) continue;
    vec3 way = to * inversesqrt(d2 + 1e-5), half_ = normalize(way + away); float fall = uGlowAt[i].w / (d2 + 0.006) * (1.0 - d2 * 0.25);
    float a = max(roughnessFactor, 0.16); a *= a; float nh = max(dot(normal, half_), 0.0), k = nh * nh * (a * a - 1.0) + 1.0;
    pool += uGlowCol[i] * fall * (max(dot(normal, way) * 0.85 + 0.15, 0.0) * (diffuseColor.rgb + 0.02) + 0.02 * a * a / (k * k) * max(dot(normal, way), 0.0));      // (paint and, tight on it, polish)
  }
  totalEmissiveRadiance += min(pool, vec3(2.5)) * uGlowOn;
}`;

const _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const COL = [[0.10, 1, 0.30], [1, 0.07, 0.05], [1, 0.93, 0.80], [1, 0.08, 0.05]], STRIP = [0.62, 1, 0.42];
export class SkinGlow {
  constructor() {
    this.at = { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }; this.col = { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }; this.to = { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }; this.on = { value: 0 };
    this.spots = [];                                       // [{ p: Vector3 (the aircraft's coordinates), k: how strong, lamp: which of the four, or -1 }]
  }
  // `geo`: the `lights` part (the strips): joined triangles are one strip; the four largest count
  fit(anchors = {}, geo = null) {
    const L = anchors.lights ?? {}, S = this.spots = [];
    [L.right, L.left, L.tail, L.beacon].forEach((p, i) => { if (p) S.push({ p: new THREE.Vector3(p.x, p.y + (i === 3 ? 0.07 : 0.05), p.z), to: new THREE.Vector3(), k: [0.055, 0.055, 0.04, 0.10][i], lamp: i }); });
    const P = geo?.attributes?.position, N = geo?.attributes?.normal, I = geo?.index;
    if (P) {
      // (strips are told apart by the room between them: a corner within half a metre of a strip's box belongs to it)
      const boxes = [], n = I ? I.count : P.count;
      for (let i = 0; i < n; i++) { const j = I ? I.getX(i) : i; _v.fromBufferAttribute(P, j); let b = boxes.find(q => q.box.distanceToPoint(_v) < 0.55); if (!b) boxes.push(b = { box: new THREE.Box3(), n: new THREE.Vector3(), size: 0, all: [] }); b.all.push(_v.x, _v.y, _v.z); b.box.expandByPoint(_v); if (N) b.n.add(_v.fromBufferAttribute(N, j)); }
      for (const b of boxes) b.size = b.box.getSize(_v).length();
      boxes.sort((a, b) => b.size - a.size);
      // (which way a strip runs: along the longest side of its box, leaning as its corners do)
      const run = b => { const c = b.box.getCenter(new THREE.Vector3()).toArray(), h = b.box.getSize(new THREE.Vector3()).toArray(), m = h.indexOf(Math.max(...h)); return new THREE.Vector3(...h.map((v, a) => { let q = 0; for (let i = 0; i < b.all.length; i += 3) q += (b.all[i + a] - c[a]) * (b.all[i + m] - c[m]); return v * 0.38 * (q < 0 ? -1 : 1); })).clampLength(0, 0.54); };      // (no longer than this: the shader leaves out at once what is over 2.55 m from a strip's middle, and two metres from its end is where its light ends)
      for (const b of boxes.slice(0, LAMPS - S.length)) S.push({ to: run(b), p: b.box.getCenter(new THREE.Vector3()).addScaledVector(b.n.lengthSq() > 0.1 ? b.n.normalize() : b.n.set(0, 1, 0), 0.09), k: 0.022, lamp: -1 });
    }
    S.length = Math.min(S.length, LAMPS);
    for (let i = 0; i < LAMPS; i++) { const s = S[i]; this.col.value[i].set(...(!s ? [0, 0, 0] : s.lamp < 0 ? STRIP : COL[s.lamp])); if (!s) this.at.value[i].w = 0; }
  }
  // once a frame: `lamps` is the points the lamps are drawn from (they ride swinging wings); dark 0 to 1; time as the beacon's flash has it (makeLamps)
  show(camera, group, lamps, dark, time) {
    this.on.value = dark > 0.02 ? dark : 0; if (!this.on.value) return;
    _m.multiplyMatrices(camera.matrixWorldInverse, group.matrixWorld);
    const f = (time * 0.85) % 1, t = Math.min(1, Math.max(0, (f - 0.9) / 0.06)), flash = t * t * (3 - 2 * t);
    for (let i = 0; i < this.spots.length; i++) { const s = this.spots[i]; if (lamps && s.lamp >= 0 && s.lamp < 3) _v.set(lamps.getX(s.lamp), lamps.getY(s.lamp) + 0.05, lamps.getZ(s.lamp)); else _v.copy(s.p); _v.applyMatrix4(_m); this.at.value[i].set(_v.x, _v.y, _v.z, s.lamp === 3 ? s.k * flash * 2 : s.k); if (s.lamp < 0) this.to.value[i].copy(s.to).transformDirection(_m).multiplyScalar(s.to.length()); else this.to.value[i].set(0, 0, 0); }
  }
}
