// The beams of the harbour in "Lights Out" (src/mission-raid.js), drawn as the hideout's and the cruiser's are (beamMesh in src/hideout-look.js): one
// draw call for all of them, none when they are out. Made while the briefing is read, as the raft is.
import { game } from './game.js';
import * as THREE from 'three';
import { beamMesh } from './hideout-look.js';

const LONG = 1650, WIDE = 82, _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(WIDE, WIDE, LONG);

let mesh = null;
export function readyLamps(n = 6) { const J = game.jet; if (J?.scene?.add && !mesh) { mesh = beamMesh(J.far ?? {}, n); mesh.name = 'harbour lamps'; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; J.scene.add(mesh); } }
// { lay(at, lamps, caught): a beam from each lamp that burns, hide() }, or null where there is no scene
export function putLamps(n) {
  if (!game.jet?.scene?.add) return null; readyLamps(n);
  return {
    lay(at, lamps, caught) { mesh.count = 0; for (let i = 0; i < lamps.length; i++) if (!lamps[i].out) mesh.setMatrixAt(mesh.count++, _m.compose(_p.copy(at[i]), _q.setFromEuler(_e.set(lamps[i].v, lamps[i].h, 0)), _s)); mesh.visible = mesh.count > 0; if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; const u = mesh.material.uniforms.uStrong; if (u) u.value = caught ? 3.4 : 2.6; }          // (three times the hideout's: these are to be seen, and kept out of, from two kilometres off)
    },
    hide() { mesh.count = 0; mesh.visible = false; },
  };
}
