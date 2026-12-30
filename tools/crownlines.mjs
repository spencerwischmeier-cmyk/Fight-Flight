// The words of 66, 70 and the Crown for the voices: node tools/crownlines.mjs > r44-crown.json   ([{ key, who, text, how }])
import { LINES_SEVEN } from '../src/mission-lines-7.js'; import { CROWN_LINES } from '../src/crown.js';
const out = [...Object.entries(LINES_SEVEN).filter(([k]) => /^[a-z](76|80)[A-Z]/.test(k)).map(([key, l]) => ({ key, who: l.who, text: l.text, how: l.how })), ...Object.entries(CROWN_LINES).map(([key, [who, text, how]]) => ({ key, who, text, how }))];
for (const l of out) { const n = l.text.replace(/\.\.\./g, ' ').split(/\s+/).filter(Boolean).length; if (n < 2 || n > 18 || /[*_]/.test(l.text)) console.error('words', n, l.key, l.text); }
console.log(JSON.stringify(out, null, 1));
