// The enemy's finish close up. The close shapes carry their paint in their corners (src/enemy-shapes.js); this
// material adds what corners cannot: plating seams and plates a shade apart, glass that shines and bare pipes that do
// not look like paint, and the other side's badge on each wing (a dark disc with a pale broken bar: invented). All of it
// is worked out in the shader, so there is no picture to load and no more to draw. The far shapes keep the plain material.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { game } from './game.js';
import { FAR_SOOT_PARS, FAR_SOOT, scarOf, sootOf } from './jet-hurt.js';
import { PAINT_VERT_PARS, PAINT_VERT, PAINT_PARS, PAINT_COLOR, PAINT_ROUGH, PAINT_METAL, PAINT_NORMAL, paintUniforms, LOOKS, STRIP } from './foe-paint.js';
import { enemyAnchors, dimNook } from './enemy-shapes.js';
import { shadeUniforms, SHADE_VERT, SHADE_PARS, SHADE_LIT } from './foe-shade.js';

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

export function foeMaterial(far, badge, scar = [0, 0, 1, 99], kind = 'fighter', noise = null, casters = null) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.12 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    Object.assign(sh.uniforms, paintUniforms(kind, noise), shadeUniforms(casters)); sh.uniforms.uSunTo = far?.uSunTo ?? { value: new THREE.Vector3(0, 1, 0) }; { const A = enemyAnchors(kind), F = A.finTop ?? A.finTops?.[0], c = LOOKS[kind]?.flash; sh.uniforms.uFin = { value: new THREE.Vector4(...(c ?? [0, 0, 0]), F && c ? F.y : 1e3) }; } sh.uniforms.uStrips = far?.uStrips ?? { value: 0 }; sh.uniforms.uStripAt = { value: [0, 1].map(i => new THREE.Vector3(...(LOOKS[kind]?.strips?.[i] ?? [0, 1, -1]))) }; sh.uniforms.uBadge = { value: new THREE.Vector3(...badge) }; sh.uniforms.uScar = { value: new THREE.Vector4(...scar) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; varying float vHeat; attribute vec2 aMove; attribute vec4 aStick; uniform vec3 uSunTo; varying vec3 vSunTo;' + PAINT_VERT_PARS)
      // (aStick: rolling, pulling, how burnt it is, and how many weapons still hang on it with the heat of its engines after the point)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBody = vec4(position, aStick.z); vSide = normal; vPaint = color.rgb; vHeat = fract(aStick.w); transformed.y += dot(aMove, aStick.xy); ${PAINT_VERT}${SHADE_VERT}
        if (floor(aSkin.w / 8.0) > floor(aStick.w)) transformed = vec3(0.0);      // (a missile that has gone: nothing of it is left to draw)`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vBody; varying vec3 vSide; varying vec3 vPaint; varying float vHeat; uniform vec3 uBadge; uniform vec4 uFin; uniform vec3 uStripAt[2]; float glassy; float bare; float sootAt = 0.0;' + PAINT_PARS + FAR_SOOT_PARS + SHADE_PARS + STRIP)
      .replace('#include <color_fragment>', `#include <color_fragment>
        glassy = step(vNook.y, -0.5) * step(-1.5, vNook.y) * step(vSkin.w, 1.5); bare = step(vNook.y, -1.5) + step(1.5, vSkin.w) * step(vNook.y, -0.5);
        {
          float px = max(length(dFdx(vBody.xyz)), length(dFdy(vBody.xyz)));
          if (px < 0.5 && dot(vSide, vSunTo) > 0.0) sunlit = 1.0 - shaded(vBody.xyz, vSunTo, px);
          ${PAINT_COLOR}
          vec2 m = (vec2(abs(vBody.x), vBody.z) - uBadge.xy) / uBadge.z; float s = px / uBadge.z, r = length(m), up = step(0.55, vSide.y) * step(1.15, vSkin.z);      // (not on a brace under the wing)
         
          float disc = 1.0 - smoothstep(1.0 - s, 1.0 + s, r), bar = (1.0 - smoothstep(0.2 - s, 0.2 + s, abs(m.y + m.x * 0.35))) * smoothstep(0.16 - s, 0.16 + s, abs(m.x)) * (1.0 - smoothstep(0.74 - s, 0.74 + s, abs(m.x)));
          float left = 0.55 + 0.45 * smoothstep(0.34, 0.5, texture2D(uGrit, vBody.xz * 0.27).r);      // (stencilled, and worn through in places)
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.032, 0.038), disc * up * 0.85 * left); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.38, 0.33), bar * up * left);
          if (vBody.y > uFin.w - 1.6 && abs(vSide.x) > 0.6 && vSkin.w > 0.5 && vSkin.w < 1.5) {      // (the unit's band round the top of a fin)
            float at = uFin.w - vBody.y + (vBody.z - 7.0) * 0.12 * step(uFin.w, 5.0), e2 = px * 0.6 + 0.008, wash = dot(diffuseColor.rgb, vec3(0.333)) / max(dot(uCamoA.rgb + uCamoB.rgb, vec3(0.1667)), 0.01);
            float band = smoothstep(0.42 - e2, 0.42 + e2, at) * (1.0 - smoothstep(0.92 - e2, 0.92 + e2, at)), line = smoothstep(0.98 - e2, 0.98 + e2, at) * (1.0 - smoothstep(1.05 - e2, 1.05 + e2, at)) * (0.07 / (0.07 + e2 * 0.5));
            diffuseColor.rgb = mix(diffuseColor.rgb, uFin.rgb * clamp(wash, 0.5, 1.5), band * (0.72 + 0.28 * left)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.35, 0.31), line * left);
          }
          if (uStrips > 0.0 && abs(vSide.x) > 0.55 && glassy < 0.5 && bare < 0.5) {      // (after sunset)
            float lit2 = 0.0; if (vSkin.w < 0.5) for (int i = 0; i < 2; i++) lit2 = max(lit2, stripLamp(vBody.y - uStripAt[i].x, min(vBody.z - uStripAt[i].y, uStripAt[i].z - vBody.z), 0.13, px) * step(0.5, vSkin.z));
            else if (vSkin.w < 1.5) lit2 = stripLamp(uFin.w - vBody.y - 1.32, min(vSkin.x - 0.34, 0.74 - vSkin.x) * vSkin.z, 0.12, px);
            totalEmissiveRadiance += STRIP_LIT * uStrips * lit2 * (1.0 - 0.8 * vBody.w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.18, 0.12), lit2);
          }
          float sooty = glassy > 0.5 ? 0.0 : vBody.w; ${FAR_SOOT}
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + PAINT_ROUGH + ' roughnessFactor = mix(roughnessFactor, 0.95, sootAt);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + PAINT_METAL + ' metalnessFactor *= 1.0 - sootAt;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PAINT_NORMAL)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + SHADE_LIT);
  };
  mat.customProgramCacheKey = () => 'far-foe';
  return mat;
}

// Put it on the fight's close meshes: { kind: { close, far } }
export function dressFoes(meshes, far, noise = null) {
  for (const k in meshes) {
    const m = meshes[k].close; const b = badgeOf(m.geometry); m.material = foeMaterial(far, b, scarOf(m.geometry, ...b), k, noise, m.geometry.userData.casters);
    m.geometry.setAttribute('aStick', new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 4), 4).setUsage(THREE.DynamicDrawUsage));
  }
  return meshes;
}
// (and what turns by itself on them: the gunship's turrets, the jammer's wide disc)
export function dressMoving(parts, far, noise = null) {
  for (const [m, kind] of [[parts.turret, 'gunship'], [parts.disc, 'jammer']]) { m.material = foeMaterial(far, [0, 0, 0.001], [0, 0, 1, 99], kind, noise); m.geometry.setAttribute('aStick', new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 4), 4)); }
}

// What a close enemy's surfaces are doing, read from how it is turning: [rolling right, pulling], -1 to 1. Called as it is
// drawn (combat.js), once a jet a frame; `i` is its place in the mesh. A wreck's hang where the last pull left them.
// (one shape a frame until all are done; whoever is about to be drawn before that is done at once)
export function nooks(meshes, parts = null) { for (const m of parts ? [parts.turret, parts.disc] : []) if (m.geometry.userData.nook) { dimNook(m.geometry); return true; } for (const k in meshes) { const g = meshes[k].close.geometry; if (g.userData.nook) { dimNook(g); return true; } } return false; }
const _q = new THREE.Quaternion(), lim = x => (x > 1 ? 1 : x < -1 ? -1 : x);
export function answer(mesh, i, e, now) {
  const A = mesh.geometry.attributes.aStick; if (!A || i >= A.count) return; if (mesh.geometry.userData.nook) dimNook(mesh.geometry);
  const s = e.sway ??= { q: e.quat.clone(), t: now, roll: 0, pull: 0 }, dt = now - s.t;
  if (dt !== 0) {
    _q.copy(s.q).invert().multiply(e.quat); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
    const k = dt > 0 && dt < 0.2 && e.alive ? 2 / dt : 0, f = 1 - Math.exp(-Math.min(Math.abs(dt), 0.5) * 8);          // (turning rates about its own axes, radians a second; none across a gap)
    s.roll += (lim(-_q.z * k * 0.7) - s.roll) * f; s.pull += (lim(_q.x * k * 2.2) - s.pull) * f;
    s.q.copy(e.quat); s.t = now;
  }
  A.array[i * 4] = s.roll; A.array[i * 4 + 1] = s.pull; A.array[i * 4 + 2] = sootOf(e, s);          // (the third: how burnt it is, src/jet-hurt.js)
  A.array[i * 4 + 3] = left(e) + (e.alive ? 0.3 + 0.69 * Math.min(1, Math.max(0, e.burn || 0)) : 0);
  A.needsUpdate = true;
}

// The missiles on its rails: how many are left, and the one that goes next, which leaves from where it hung (combat.js). When the last has
// gone the ground crew of a game hangs four more: it goes on shooting, as before, and they are back once it is out of sight.
const RAILS = { fighter: 4, ace: 4 };
const left = e => (RAILS[e.kind] ? RAILS[e.kind] - Math.min(RAILS[e.kind], e.shots ?? 0) : 0);
export function nextRail(e, out) {
  const R = enemyAnchors(e.kind).rails, n = left(e); e.shots = n > 0 ? (e.shots ?? 0) + 1 : e.shots;
  if (!R || !n) return out.copy(e.pos).addScaledVector(_up, -0.9);
  return out.fromArray(R[n - 1]).applyQuaternion(e.quat).add(e.pos);
}
// The strip lamps on their skins (and the friends'): lit when the sun has gone, not by a grey noon, though the other lamps are.
export function stripLamps(far, lamps) { if (far?.uStrips) far.uStrips.value = lamps && ['dusk', 'night'].includes(game.scenery?.sky ?? 'dusk') ? 1 : 0; }
const _up = new THREE.Vector3(0, 1, 0);

// Aircraft of the player's own kinds that a pair of the other side's fighters may fly in free flight, in their own dark paint (as a named
// ace's: src/duels.js). They fight as any fighter does. Only what was made ready on the title screen is used (main.js), so that nothing
// is built in a fight; every third wave of four or more, the two of a pair alike.
export const BORROWED = ['cd33', 'gw34'];
const DARK = [0.115 / 0.265, 0.125 / 0.31, 0.135 / 0.37];          // (over the friendly paint the shapes are made in)
export function borrow(C, e) {
  if (C.wave < 2 || C.wave % 3 === 0) return;
  const id = BORROWED[(C.wave >> 1) % BORROWED.length], F = C.friendMesh[id]; if (!F || !C.friendMids.kinds[id]?.mesh) return;
  let n = 0; for (const x of C.enemies) if (x.craft === F && (x.alive || x.fall > 0)) n++; for (const f of C.friends) if (f.aircraft === id && (f.alive || f.fall > 0)) n++;
  if (n > 4) return;          // (six of a kind is all there is room for in one mesh, wingmen and wrecks on their way down counted in)
  e.craft = F; e.anchors = F.anchors; e.aircraft = F.id; e.tint = DARK;
}
