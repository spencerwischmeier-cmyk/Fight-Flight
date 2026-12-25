// Kinds of enemy that fly themselves: the submarine's winged missiles (src/winged.js) and the helicopters (src/heli.js).
// combat.js knows them by three things in the kind's record, which every kind has (empty for the rest, so that all records
// stay alike and are read without making garbage):
//   own    (C, e, dt)    flies it, instead of combat.js's own flying of jets
//   shy    (C, e, dist)  how quickly it can be locked: 1 as anything else, less is slower, 0 not at all from there
//   lost   (C, e, by)    it has been shot down (by: the friend who did it, if it was not the player)
import * as THREE from 'three';
import { KINDS } from './weapon-data.js';

for (const id in KINDS) Object.assign(KINDS[id], { own: null, shy: null, lost: null });
export function addKind(o) { const k = {}; for (const f in KINDS.fighter) k[f] = undefined; k.own = k.shy = k.lost = null; return KINDS[o.id] = Object.assign(k, o); }

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
// Points a craft along `fwd`, its right wing down by `bank`; `right` keeps the last good answer for when it points straight up
export function pointAlong(fwd, bank, right, out) {
  _x.crossVectors(fwd, UP); if (_x.lengthSq() < 1e-6) _x.copy(right); else _x.normalize(); right.copy(_x);
  _y.crossVectors(_x, fwd); const c = Math.cos(bank), s = Math.sin(bank);
  _z.copy(_x).multiplyScalar(c).addScaledVector(_y, -s); _y.multiplyScalar(c).addScaledVector(_x, s);
  return out.setFromRotationMatrix(_m.makeBasis(_z, _y, _x.copy(fwd).negate()));
}
