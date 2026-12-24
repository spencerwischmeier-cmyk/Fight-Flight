// Ready-made views of the JETS bot's three aircraft for the model viewer, which cannot hand arguments to the second
// ("compare") model on a sheet: each export builds one aircraft, at rest or with every control held full.
//   node /home/claude/run/tools/modelshot.mjs <worktree> tools/modelviews.mjs:vg31Full shots/x.png '{"compare":"tools/modelviews.mjs:tb12Full","look":"normals"}'
import { assembleAircraft } from '../src/aircraft/index.js';

const FULL = { pitch: 1, roll: 1, yaw: 1, brake: 1, sweep: 1, flap: 1 };
export const vg31 = () => assembleAircraft('vg31'), vg31Full = () => assembleAircraft('vg31', { input: FULL });
export const bw52 = () => assembleAircraft('bw52'), bw52Full = () => assembleAircraft('bw52', { input: FULL });
export const tb12 = () => assembleAircraft('tb12'), tb12Full = () => assembleAircraft('tb12', { input: FULL });

// All three side by side, 17 m apart: near (every detail) or far (the cheap versions), on one sheet.
import * as THREE from 'three';
const row = opts => () => {
  const g = new THREE.Group();
  ['tb12', 'vg31', 'bw52'].forEach((id, i) => { const a = assembleAircraft(id, opts); a.position.x = (i - 1) * 17; g.add(a); });
  return g;
};
export const allNear = row({}), allFar = row({ far: true }), allFull = row({ input: FULL });
