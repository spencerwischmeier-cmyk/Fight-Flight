// The aircraft's shadow on open land and sea (Trace in src/glory.js) in a picture of tools/sceneryview.mjs: "with":"./tracein.mjs","plane":[x, y, z],"hdg":degrees,"bank":degrees (the aircraft itself is not drawn)
import * as THREE from 'three';
import { Trace } from '../src/glory.js';
export default ({ scene, world, atmo, cam, v }) => {
  const group = new THREE.Group(); group.position.set(...v.plane); group.rotation.set(0, -(v.hdg ?? 0) * Math.PI / 180, -(v.bank ?? 0) * Math.PI / 180, 'YXZ'); group.updateMatrixWorld();
  const sun = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); sun.needsUpdate = true;
  const T = new Trace({ group, floorUnder: null, model: null, shared: { uProbe: { value: sun } }, scene }); T.update(cam, world, atmo.sunDir, true);
  console.log('shadow', T.mesh.visible, T.t.toFixed(0), 'm', T.u.uHow.value.toArray().map(x => x.toFixed(2)).join(' '));
};
