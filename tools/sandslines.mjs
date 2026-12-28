// Writes the third act's radio as the studio wants it: node tools/sandslines.mjs out.json  ([{ key, who, text, how }]); and says which lines are too long to say in one breath.
import fs from 'fs'; import { LINES_THREE } from '../src/mission-lines-3.js';
const WHO = { awacs: 'Sundial', evensong: 'Evensong', tamarisk: 'Tamarisk Lead', quartermaster: 'The Quartermaster', wing: 'Ember Two', courier: 'The courier', enemy: 'An enemy pilot' };
const old = new Set(process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3])).map(l => l.key) : []);          // (a second file: what has been asked for already is left out)
const list = Object.entries(LINES_THREE).filter(([k]) => !old.has(k)).map(([key, l]) => ({ key, who: WHO[l.who], text: l.text, how: l.how })); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(list, null, 1));
const n = t => t.split(/\s+/).length; console.log(list.length, 'lines,', list.reduce((s, l) => s + l.text.length, 0), 'letters; over 22 words:', list.filter(l => n(l.text) > 22).map(l => `${l.key} ${n(l.text)}`).join(', '));
