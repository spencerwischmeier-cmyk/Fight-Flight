// The new words of missions 31 to 35 as the studio wants them: [{ key, who, text, how }].   usage: node tools/mouthslines.mjs [out.json, /home/claude/run/lines/r35-mouths.json]
import fs from 'node:fs';
import { LINES_FOUR } from '../src/mission-lines-4.js';
const WHO = { awacs: 'Sundial', evensong: 'Evensong', stilt: 'Stilt', harbourmaster: 'The Harbourmaster', lacquer: 'Lacquer', whistler: 'Whistler', drover: 'Drover', wing: 'Ember Two', wing3: 'Ember Three', enemy: 'One of theirs' };
const out = Object.entries(LINES_FOUR).filter(([k]) => { const n = +k.slice(1, 3); return n >= 41 && n <= 45; }).map(([key, l]) => ({ key, who: WHO[l.who] ?? l.who, text: l.text, how: l.how }));
fs.writeFileSync(process.argv[2] ?? '/home/claude/run/lines/r35-mouths.json', JSON.stringify(out, null, 1)); const long = out.filter(l => l.text.split(' ').length > 26); console.log(`${out.length} lines; long: ${long.map(l => `${l.key} (${l.text.split(' ').length})`).join(', ') || 'none'}`);
