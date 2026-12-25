// Writes tools/gradelab.json (the settings tools/gradelab.py can draw) from the game's own grades, as the set "new"; other sets in it are kept.
import fs from 'fs';
import { GRADES, gradeFor } from '../src/grade.js';
const file = new URL('./gradelab.json', import.meta.url), all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, flat = g => { const { from, day, ...r } = g; return { ...r, lo: from[0], hi: from[1] }; };
all.new = { skies: {}, seats: {} };
for (const k in GRADES) { all.new.skies[k] = flat(gradeFor(k)); all.new.seats[k] = flat(gradeFor(k, true)); }
fs.writeFileSync(file, JSON.stringify(all));
