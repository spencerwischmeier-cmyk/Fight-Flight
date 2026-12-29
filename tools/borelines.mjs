// The radio of 44, 48 and 49 for the studio: node tools/borelines.mjs > /home/claude/run/lines/r36-bore.json      (check: how many words each has)
import { LINES_FIVE } from '../src/mission-lines-5.js';
const out = Object.entries(LINES_FIVE).filter(([k]) => ['54', '58', '59'].includes(k.slice(1, 3))).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how }));
if (process.argv[2] === 'check') for (const l of out) { const n = l.text.split(/\s+/).length; if (n > 18 || n < 4) console.log(l.key, n, l.text); } else console.log(JSON.stringify(out, null, 1));
