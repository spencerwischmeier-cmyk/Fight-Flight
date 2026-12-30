// The beams of "Follow My Lights" (54): two white ones out of his own wing roots into the ash, one from the nose of each flying boat behind him; drawn as the hideout's searchlights are (beamMesh in src/hideout-look.js), one draw for all of them, none when they are out.
//   const L = headLamps(jet, 5);  L.start();  L.put(pos, fwd, side, long, wide) ...  L.end(strong);  L.gone()
import * as THREE from 'three';
import { beamMesh } from './hideout-look.js';
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3();
export function headLamps(jet, n = 5) {
  if (!jet?.scene?.add) return null; const M = beamMesh(jet.far ?? {}, n); M.name = 'head lamps'; M.frustumCulled = false; M.count = 0; M.visible = false; jet.scene.add(M);
  return {
    start() { M.count = 0; },
    // from `ahead` metres before `pos` and `side` to its right hand, along fwd and a little down
    put(pos, fwd, ahead, side, up, long, wide, down = 0.05) { if (M.count >= n) return; const l = Math.hypot(fwd.x, fwd.z) || 1; _p.set(pos.x + fwd.x * ahead - fwd.z / l * side, pos.y + fwd.y * ahead + up, pos.z + fwd.z * ahead + fwd.x / l * side); M.setMatrixAt(M.count++, _m.compose(_p, _q.setFromEuler(_e.set(Math.asin(Math.max(-1, Math.min(1, fwd.y))) - down, Math.atan2(-fwd.x, -fwd.z), 0)), _s.set(wide, wide, long))); },
    end(strong) { M.visible = M.count > 0 && strong > 0.02; if (M.visible) { M.instanceMatrix.needsUpdate = true; const u = M.material.uniforms.uStrong; if (u) u.value = strong; } },
    gone() { jet.scene.remove(M); M.geometry.dispose(); M.material.dispose(); M.dispose?.(); },
  };
}
