// The words of 59, 60 and the Bellows for the voices: node tools/bellowslines.mjs > r43-forge.json   ([{ key, who, text, how }])
import { LINES_SIX } from '../src/mission-lines-6.js'; import { BELLOWS_LINES } from '../src/bellows.js';
const out = [...Object.entries(LINES_SIX).filter(([k]) => /^[a-z](69|70)[A-Z]/.test(k) && !/^(t70End1|v70End2|a70End3)$/.test(k)).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how })), ...Object.entries(BELLOWS_LINES).map(([key, [who, text, how]]) => ({ key, who, text, how }))];
for (const l of out) { const n = l.text.replace(/\.\.\./g, ' ').split(/\s+/).filter(Boolean).length; if (n < 3 || n > 20) console.error('words', n, l.key, l.text); }
console.log(JSON.stringify(out, null, 1));
