// The spoken lines of missions 47 and 50 and the act's last page, for the studio: writes them as JSON (key, who, text, how).   usage: node tools/bellslines.mjs [file]
import fs from 'node:fs';
import { LINES_FIVE } from '../src/mission-lines-5.js';
const out = Object.entries(LINES_FIVE).filter(([k]) => /^.(57|60)/.test(k)).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how })), words = t => t.split(/\s+/).length;
for (const l of out) if (words(l.text) < 4 || words(l.text) > 19) console.log('LONG OR SHORT', l.key, words(l.text), l.text);
fs.writeFileSync(process.argv[2] ?? '/home/claude/run/lines/r36-bells.json', JSON.stringify(out, null, 1)); console.log(out.length, 'lines');
