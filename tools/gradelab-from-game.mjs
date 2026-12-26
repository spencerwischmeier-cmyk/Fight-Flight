// Writes tools/gradelab.json (the settings tools/gradelab.py can draw) from the game's own grades, as the set "new"; other sets in it are kept.
import fs from 'fs';
import { GRADES, gradeFor, overGround } from '../src/grade.js';
const file = new URL('./gradelab.json', import.meta.url), all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, flat = g => { const { from, day, ...r } = g; return { ...r, lo: from[0], hi: from[1] }; };
const to = process.argv[2] ?? 'new';      // (the name of the set: keep the old numbers beside the new ones)
all[to] = { skies: {}, seats: {}, runs: {} };
for (const k in GRADES) { all[to].skies[k] = flat(gradeFor(k)); all[to].seats[k] = flat(gradeFor(k, true)); all[to].runs[k] = flat(overGround({ ...gradeFor(k) }, 1)); }
fs.writeFileSync(file, JSON.stringify(all));
