// The player's aircraft torn at a stage, in its real paint, side by side, for the model viewer: args [[[id, scheme, stage], ...], metres between]
//   flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree> tools/hurtview.mjs:torn shots/x.png '{"args":[[["sf26","grey",3],["dl9","grey",3]]],"ownMaterials":true,"sky":"noon"}'
import * as THREE from 'three';
import { lookPreview } from '../src/jet.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { wearHurt } from '../src/aircraft/hurt.js';
export async function torn(list, apart = 16, look = {}) {
  const out = new THREE.Group();
  for (const [i, [id, paint = 'grey', stage = 3, opts = {}]] of list.entries()) {
    const g = await lookPreview(id, { paint, ...look, ...opts }), mesh = {}, movers = []; g.traverse(m => { if (m.isMesh) { mesh[m.name] = m; movers.push({ name: m.name, mesh: m }); } });
    wearHurt({ model: buildAircraft(id), mesh, movers }, stage);
    // (the viewer draws every triangle a shape has: what lies past the draw range is cut off first)
    g.traverse(m => { const r = m.geometry?.drawRange.count; if (r < Infinity && m.geometry.index) { m.geometry = m.geometry.clone(); m.geometry.setIndex(new THREE.BufferAttribute(m.geometry.index.array.slice(0, r), 1)); } });
    g.position.x = (i - (list.length - 1) / 2) * apart; out.add(g);
  }
  out.updateMatrixWorld(true);
  return out;
}
