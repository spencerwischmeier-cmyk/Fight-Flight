// Ready-made views of the JETS bot's three aircraft for the model viewer, which cannot hand arguments to the second
// ("compare") model on a sheet: each export builds one aircraft, at rest or with every control held full.
//   node /home/claude/run/tools/modelshot.mjs <worktree> tools/modelviews.mjs:vg31Full shots/x.png '{"compare":"tools/modelviews.mjs:tb12Full","look":"normals"}'
import { assembleAircraft } from '../src/aircraft/index.js';

const FULL = { pitch: 1, roll: 1, yaw: 1, brake: 1, sweep: 1, flap: 1 };
export const vg31 = () => assembleAircraft('vg31'), vg31Full = () => assembleAircraft('vg31', { input: FULL });
export const bw52 = () => assembleAircraft('bw52'), bw52Full = () => assembleAircraft('bw52', { input: FULL });
export const tb12 = () => assembleAircraft('tb12'), tb12Full = () => assembleAircraft('tb12', { input: FULL });
