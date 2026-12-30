// Before the recordings are there: does the radio of a mission of the seventh act have room for what it says? Each line is reckoned at 2.5 words a second and half a second of air; who has to wait longer than six seconds comes late.
// usage: node tools/act7talk.mjs <mission> [level] [dice] [sharp|fair|slow]
import { spawnSync } from 'node:child_process';
import { LINES_SEVEN } from '../src/mission-lines-7.js';
const [id, level = 'normal', dice = '7', by = 'fair'] = process.argv.slice(2), r = spawnSync(process.execPath, [new URL('./act7test.node.mjs', import.meta.url).pathname, level, '1', id], { encoding: 'utf8', env: { ...process.env, DICE: dice, BY: by } }), row = r.stdout.split('\n').find(l => /^\d+ [avwxdetbg]\d\d[A-Z]/.test(l)) ?? '';
const w = row.split(' '), at = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; let free = 0, talk = 0;
console.log(`== ${id}, ${level}, ${by}: ${r.stdout.split('\n').find(l => /won|LOST/.test(l))?.slice(0, 110)}`);
for (let i = 0; i + 1 < w.length; i += 2) { const t = +w[i], L = LINES_SEVEN[w[i + 1]]; if (!L) continue; const long = L.text.split(' ').length / 2.5 + 0.5, from = Math.max(t, free); free = from + long; talk += long; console.log(at(from), from - t > 6 ? `LATE by ${Math.round(from - t)} s` : '           ', w[i + 1].padEnd(12), L.text.slice(0, 100)); }
console.log(`   talks ${Math.round(talk)} s`);
