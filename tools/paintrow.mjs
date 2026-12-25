// Several aircraft side by side, each in a paint of its own, for the model viewer:
// flock -w 300 /tmp/chrome.lock node /home/claude/run/tools/modelshot.mjs <worktree> tools/paintrow.mjs:row shots/x.png '{"args":[[["sf26","saltpan"],["vg31","0.9.20.3.2.7.2.1"]]],"ownMaterials":true,"views":[[35,40]]}'
import * as THREE from 'three';
import { lookPreview } from '../src/jet.js';
import { paintById } from '../src/paint.js';
import { decode, schemeOf } from '../src/paint-own.js';
export async function row(list, cols = 3, dx = 17, dz = 23) {
  const out = new THREE.Group();
  for (const [i, [id, coat]] of list.entries()) {
    const g = await lookPreview(id, { paint: paintById(coat) ?? schemeOf(decode(coat)) });
    g.position.set((i % cols - (cols - 1) / 2) * dx, 0, Math.floor(i / cols) * dz); out.add(g);
  }
  out.updateMatrixWorld(true);
  return out;
}
