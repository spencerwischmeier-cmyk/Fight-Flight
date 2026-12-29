// The words of missions 41 to 43 as the studio wants them: [{ key, who, text, how }].   usage: node tools/climblines.mjs [out.json, /home/claude/run/lines/r36-climb.json]
import fs from 'node:fs';
import { LINES_FIVE } from '../src/mission-lines-5.js';
const out = Object.entries(LINES_FIVE).filter(([k]) => { const n = +k.slice(1, 3); return n >= 51 && n <= 53; }).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how }));
fs.writeFileSync(process.argv[2] ?? '/home/claude/run/lines/r36-climb.json', JSON.stringify(out, null, 1)); const long = out.filter(l => l.text.split(" ").length > 18); console.log(`${out.length} lines; long: ${long.map(l => `${l.key} (${l.text.split(' ').length})`).join(', ') || 'none'}`);
