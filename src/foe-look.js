// The enemy's finish close up. The close shapes carry their paint in their corners (src/enemy-shapes.js); this
// material adds what corners cannot: plating seams and plates a shade apart, glass that shines and bare pipes that do
// not look like paint, and the other side's badge on each wing (a dark disc with a pale broken bar: invented). All of it
// is worked out in the shader, so there is no picture to load and no more to draw. The far shapes keep the plain material.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { FAR_SOOT_PARS, FAR_SOOT, scarOf, sootOf } from './jet-hurt.js';

// Where the badge goes on a shape: a little over half way out along the wing, in the middle of what is wing there.
export function badgeOf(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index, n = I ? I.count : P.count, at = k => (I ? I.getX(k) : k);
  let half = 0; for (let i = 0; i < P.count; i++) half = Math.max(half, P.getX(i));
  let best = null;
  for (const f of [0.56, 0.5, 0.62, 0.45]) {
    const x = half * f; let z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < n; k += 3) {
      const v = [at(k), at(k + 1), at(k + 2)]; if (N.getY(v[0]) + N.getY(v[1]) + N.getY(v[2]) < 1.8) continue;
      for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], xa = P.getX(a), xb = P.getX(b); if ((xa - x) * (xb - x) > 0 || xa === xb) continue; const z = P.getZ(a) + (P.getZ(b) - P.getZ(a)) * (x - xa) / (xb - xa); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    }
    const r = Math.min((z1 - z0) * 0.27, half * 0.13);
    if (r > 0 && (!best || r > best[2] * 1.15)) best = [x, z0 + (z1 - z0) * 0.44, r];
  }
  return best ?? [0, 0, 0.001];
}

export function foeMaterial(far, badge, scar = [0, 0, 1, 99]) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    sh.uniforms.uBadge = { value: new THREE.Vector3(...badge) }; sh.uniforms.uScar = { value: new THREE.Vector4(...scar) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; attribute vec2 aMove; attribute vec3 aStick;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vBody = vec4(position, aStick.z); vSide = normal; vPaint = color.rgb; transformed.y += dot(aMove, aStick.xy);')          // (the last: its ailerons and tail, see `answer`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; uniform vec3 uBadge; float glassy; float bare; float sootAt = 0.0; float plateSheen = 0.0;\n' + FAR_SOOT_PARS)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // (glass and bare metal are known by their paint, which nothing else has)
        glassy = 1.0 - smoothstep(0.004, 0.012, distance(vPaint, vec3(0.07, 0.055, 0.03)));
        bare = (1.0 - smoothstep(0.02, 0.05, distance(vPaint, vec3(0.13, 0.125, 0.12)))) * (1.0 - glassy);
        {
          vec2 on = abs(vSide.y) > 0.5 ? vBody.xz : vBody.zy; on.x = abs(on.x);
          float row = floor(on.y / 1.5); vec2 cell = vec2(on.x / 1.05 + fract(row * 0.37), on.y / 1.5), edge = min(fract(cell), 1.0 - fract(cell)) * vec2(1.05, 1.5);
          float px = max(fwidth(on.x), fwidth(on.y)), show = clamp(1.0 - px * 7.0, 0.0, 1.0) * (1.0 - glassy), plate = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5);
          diffuseColor.rgb *= mix(1.0, (0.94 + 0.11 * plate) * (1.0 - 0.34 * (1.0 - smoothstep(0.007, 0.014 + px, min(edge.x, edge.y)))), show);
          plateSheen = (fract(plate * 7.3) - 0.5) * 0.26 * show;      // (no two plates shine alike)
          vec2 m = (vec2(abs(vBody.x), vBody.z) - uBadge.xy) / uBadge.z; float s = px / uBadge.z, r = length(m), up = step(0.55, vSide.y);
          float disc = 1.0 - smoothstep(1.0 - s, 1.0 + s, r), bar = (1.0 - smoothstep(0.2 - s, 0.2 + s, abs(m.y + m.x * 0.35))) * smoothstep(0.16 - s, 0.16 + s, abs(m.x)) * (1.0 - smoothstep(0.74 - s, 0.74 + s, abs(m.x)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.037, 0.045), disc * up * 0.92); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.58, 0.5), bar * up);
          float sooty = glassy > 0.5 ? 0.0 : vBody.w; ${FAR_SOOT}
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(mix(roughnessFactor + plateSheen, 0.36, bare), 0.08, glassy), 0.95, sootAt);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(mix(metalnessFactor, 0.85, bare), 0.8, glassy) * (1.0 - sootAt);');
  };
  mat.customProgramCacheKey = () => 'far-foe';
  return mat;
}

// Put it on the fight's close meshes: { kind: { close, far } }
export function dressFoes(meshes, far) {
  for (const k in meshes) {
    const m = meshes[k].close; const b = badgeOf(m.geometry); m.material = foeMaterial(far, b, scarOf(m.geometry, ...b));
    m.geometry.setAttribute('aStick', new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  }
  return meshes;
}

// What a close enemy's surfaces are doing, read from how it is turning: [rolling right, pulling], -1 to 1. Called as it is
// drawn (combat.js), once a jet a frame; `i` is its place in the mesh. A wreck's hang where the last pull left them.
const _q = new THREE.Quaternion(), lim = x => (x > 1 ? 1 : x < -1 ? -1 : x);
export function answer(mesh, i, e, now) {
  const A = mesh.geometry.attributes.aStick; if (!A || i >= A.count) return;
  const s = e.sway ??= { q: e.quat.clone(), t: now, roll: 0, pull: 0 }, dt = now - s.t;
  if (dt !== 0) {
    _q.copy(s.q).invert().multiply(e.quat); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
    const k = dt > 0 && dt < 0.2 && e.alive ? 2 / dt : 0, f = 1 - Math.exp(-Math.min(Math.abs(dt), 0.5) * 8);          // (turning rates about its own axes, radians a second; none across a gap)
    s.roll += (lim(-_q.z * k * 0.7) - s.roll) * f; s.pull += (lim(_q.x * k * 2.2) - s.pull) * f;
    s.q.copy(e.quat); s.t = now;
  }
  A.array[i * 3] = s.roll; A.array[i * 3 + 1] = s.pull; A.array[i * 3 + 2] = sootOf(e, s);          // (the last: how burnt it is, src/jet-hurt.js)
  A.needsUpdate = true;
}
