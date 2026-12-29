// What is said about the Stairkeeper and by it, written out for the voices: node tools/keeperlines.mjs [out.json]          [{ key, who, text, how }]
import fs from 'fs';
import { KEEPER_LINES } from '../src/keeper.js';
const L = Object.entries(KEEPER_LINES).map(([key, [who, text, how]]) => ({ key, who, text, how })); for (const l of L) { const n = l.text.split(/\s+/).length; if (n < 4 || n > 18) console.log('LENGTH', l.key, n, l.text); if (!l.how) console.log('HOW', l.key); }
fs.writeFileSync(process.argv[2] ?? '/home/claude/run/lines/r36-keeper.json', JSON.stringify(L, null, 1)); console.log(L.length, 'lines');
