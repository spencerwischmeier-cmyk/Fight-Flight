// Aircraft side by side with their battle damage, for the model viewer: args [[id, scheme or own code, damage 0 to 1], ...], columns
// flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree> tools/hurtrow.mjs:row shots/x.png '{"args":[[["sf26","grey",1],["vg31","saltpan",0.55]]],"ownMaterials":true,"views":[[140,38]]}'
// (a fourth thing, lookPreview's own options: {"record":{...}} for the kill marks, {"input":{"brake":1}} for what moves)
import * as THREE from 'three';
import { lookPreview } from '../src/jet.js';
import { paintById } from '../src/paint.js';
import { decode, schemeOf } from '../src/paint-own.js';
export async function row(list, cols = 3, dx = 17, dz = 23, look = {}) {
  const out = new THREE.Group();
  for (const [i, [id, coat, hurt = 0, opts = {}]] of list.entries()) {
    const g = await lookPreview(id, { paint: paintById(coat) ?? schemeOf(decode(coat)), hurt, ...look, ...opts }), x = (i % cols - (cols - 1) / 2) * dx, z = Math.floor(i / cols) * dz;
    // (the viewer bakes every piece's place into its corners: `aHome` takes the place in the row off again)
    g.traverse(m => { if (m.geometry?.attributes.aHome) { m.geometry = m.geometry.clone(); m.geometry.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array([-x, 0, -z]), 3)); } });
    g.position.set(x, 0, z); out.add(g);
  }
  out.updateMatrixWorld(true);
  return out;
}
