// Every recording by itself (round 12): how loud it is through a phone's loudspeaker with the gain src/sounds.js and the TRIM of
// src/audio.js give it, so that a new one can be put where its fellows are. One-shots and loops as the desk gets them, before the
// distance; voices as they enter their radio. No browser.   usage: node tools/cliplab.mjs sfx [name ...]   |   node tools/cliplab.mjs voice [pack ...]
import { clip, levels, phone } from './soundchip.mjs';
import { SFX, VOICE } from '../src/sounds.js';
import { packOf } from '../src/sound-store.js';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
const TRIM = Function('return ' + /const TRIM = (\{[\s\S]*?\});/.exec(src)[1])(), LOOP = Function('return ' + /const LOOP = (\{[\s\S]*?\});/.exec(src)[1])();
const OF = { cabinLoop: 'cabinAir', buffetLoop: 'shudder', tearLoop: 'tear', sprayLoop: 'spray', hangarLoop: 'hangar', gorgeLoop: 'gorge', cloudLoop: 'cloud', rainLoop: 'rain', stormLoop: 'storm', fortressLoop: 'fortress', waterfall: 'falls', windLoop: 'wind', burnerLoop: 'burner' };
const db = x => 20 * Math.log10(x), top = b => Math.max(...levels(phone(b), Math.min(0.4, b.L.length / 44100 * 0.6)));
const at = f => { const b = clip(f); return { L: b.getChannelData(0), R: b.getChannelData(1) }; };
const [what = 'sfx', ...only] = process.argv.slice(2), rows = [];
if (what === 'sfx') for (const k of only.length ? only : Object.keys(SFX)) { const g = SFX[k].gain * (TRIM[k] ?? LOOP[OF[k]] ?? 1), l = SFX[k].files.map(f => top(at(`sfx/${f}.mp3`)) + db(g)); rows.push([Math.max(...l), `${k.padEnd(18)} ${l.map(x => x.toFixed(1)).join(' ')}   (gain ${SFX[k].gain}, trim ${(g / SFX[k].gain).toFixed(2)})`]); }
else for (const [k, g] of Object.entries(VOICE)) if (!only.length || only.includes(packOf(k)) || only.includes(k)) for (const l of g.lines) for (const f of l.slice(1)) rows.push([top(at(`voice/${f}.mp3`)), `${g.who.padEnd(12)} ${f}`, g.who]);
rows.sort((a, b) => b[0] - a[0]);
if (what === 'sfx') for (const r of rows) console.log(r[0].toFixed(1).padStart(6), r[1]);
else { const by = {}; for (const r of rows) (by[r[2]] ??= []).push(r); for (const w in by) { const l = by[w], mid = l[l.length >> 1][0]; console.log(`${w.padEnd(12)} ${String(l.length).padStart(3)} clips, middle ${mid.toFixed(1)}, from ${l.at(-1)[0].toFixed(1)} to ${l[0][0].toFixed(1)}; far off it: ${l.filter(r => Math.abs(r[0] - mid) > 3.5).map(r => `${r[1].slice(13)} ${r[0].toFixed(1)}`).join(', ') || 'none'}`); } }
