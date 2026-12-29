// What the third act has to show that nothing else needs: Old Patience, Tamarisk's old aircraft, the lorries. Fetched with a briefing that will want it, not before the title
// (src/behind.js, 'act3'), and made a step at a time while the briefing is read (`readyAct3`, asked for in src/missions.js).
import { landship } from './landship.js';
import { buildTamarisk, tamariskAnchors } from './tamarisk-shape.js';
import { layRides, hideRides, readyRides, layLife, readyLife } from './rides-shape.js';
export { landship, layRides, hideRides, readyRides, layLife };

// Their shape is put among the fight's kinds of friends before it is asked for one. (combat._friendKind finds it there.)
export function readyTamarisk(C) {
  if (C.friendMesh.tamarisk) return C.friendMesh.tamarisk; const mesh = C._many(buildTamarisk(), 6); C.jetMeshes.push(mesh); C.jet.scene.add(mesh);
  const F = C.friendMesh.tamarisk = { id: 'tamarisk', mesh, triangles: mesh.geometry.attributes.position.count / 3, anchors: tamariskAnchors() }; if (C.friendMids) C.friendMids.kinds.tamarisk = null; C.ends?.expect?.(F); return F;
}
export function* readyAct3(C, m) {
  if (!C) return; if (/landfall|ninewells|red-stair|the-organ|tamar-by-night|the-quartermaster/.test(m.id)) { readyTamarisk(C); yield; } if (/ninewells|dust-devil|caravan/.test(m.id)) { readyRides(C); yield; } readyLife(C); yield;
  if (m.id === 'old-patience') { readyRides(C); yield; readyTamarisk(C); yield; const L = landship(C); yield; yield* L.look.ahead(); }
}
