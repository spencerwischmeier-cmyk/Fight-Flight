// A bot's radio lines for the voices: node tools/act8lines.node.mjs <out.json> 84,87,90E        (packs; 90E: only the page at the end). Says which are too long or too short.
import fs from 'node:fs'; import { LINES_EIGHT } from '../src/mission-lines-8.js';
const [out, packs] = process.argv.slice(2), want = packs?.split(',') ?? null, list = Object.entries(LINES_EIGHT).filter(([k]) => !want || want.some(p => (p.endsWith('E') ? k.slice(1, 3) === p.slice(0, 2) && /End/.test(k) : k.slice(1, 3) === p))).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how }));
for (const l of list) { const n = l.text.split(/\s+/).length; if (n > 16 || n < 4) console.log(n, l.key, l.text); } if (out) fs.writeFileSync(out, JSON.stringify(list, null, 1)); console.log(list.length, 'lines');
