// How long each aircraft takes to build, in plain Node (the JETS bot's): the hangar builds an aircraft the first
// time it is shown, so this is the hitch the player feels.   node tools/jetstime.node.mjs [runs]
// buildAircraft keeps what it has built, so every run loads a fresh copy of src/aircraft/index.js (the query on the
// address does that) and builds each aircraft once; the gear's share is timed alone as well.
// SEARCH=1 makes every build search for its folds again, as each did before round 8 (for a before and after).
import { AIRFRAMES } from '../src/airframes.js';
import { GEAR_SEARCH } from '../src/aircraft/gear.js';
GEAR_SEARCH.always = !!process.env.SEARCH;

const runs = Number(process.argv[2]) || 5, all = {}, cold = [], mid = t => { t.sort((x, y) => x - y); return t[t.length >> 1]; };
for (let i = 0; i <= runs; i++) {
  const { buildAircraft } = await import(`../src/aircraft/index.js?run=${i}`);
  for (const a of AIRFRAMES) {
    const t0 = performance.now(); buildAircraft(a.id);
    if (i) (all[a.id] ??= []).push(performance.now() - t0);
    else cold.push(`${a.id} ${(performance.now() - t0).toFixed(0)}`);          // (run 0: the engine has not seen the code yet, as on a first visit)
  }
}
let sum = 0;
const out = AIRFRAMES.map(a => { const m = mid(all[a.id]); sum += m; return `${a.id} ${m.toFixed(0)}`; });
console.log(`${GEAR_SEARCH.always ? 'searching every build' : 'folds kept'}: first build ms: ${cold.join(', ')}`);
console.log(`build ms (median of ${runs} more): ${out.join(', ')}; all nine ${sum.toFixed(0)}`);
