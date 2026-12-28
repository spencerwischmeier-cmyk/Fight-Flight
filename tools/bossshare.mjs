// How large is a boss while he fights it? Put before any check that flies a mission with one, it looks over the pilot's shoulder in every frame and says at the end what share of the picture's width the boss
// took (the middle one of all the frames in which it was in the picture), from how far off, and how much of the time it was in the picture at all.
//   node --import ./tools/bossshare.mjs tools/missiontentest.node.mjs            (the Nightwharf; missionact2test.node.mjs with PART=evensong: the Long Night; sandstest.node.mjs: Old Patience)
//   (upright and from the seat are said beside it; TALL=1, SEAT=1 make them the first number)  DUMP=file.json: where he and the boss were, four times a second (tools/bossreal.chrome.mjs, scene `played`, photographs three of them)
import { writeFileSync } from 'node:fs';
import { game, on } from '../src/game.js';
const S = {}, aspect = process.env.TALL ? 390 / 844 : 844 / 390, seat = !!process.env.SEAT;
on('tick', () => {
  const B = game.boss, F = B?.F, f = game.flight; if (!B?.on || !F?.up || F.under || !f || game.combat.player.dead || B.age < 1 || !B.shareFrom) return;
  const L = S[B.name] ??= { share: [], dist: [], all: 0 }; L.all++; if (L.all % 6) return; const k = B.shareFrom(f, aspect, seat); if (k > 0) { L.share.push(k); L.dist.push(F.dist); } for (const [n, a, b] of [['upright', 390 / 844, false], ['from the seat', 844 / 390, true]]) { const q = B.shareFrom(f, a, b); if (q > 0) ((L.more ??= {})[n] ??= []).push(q); }
  if (process.env.DUMP && L.all % 12 === 0) (L.dump ??= []).push({ t: L.all / 60, age: B.age, k, p: [f.pos.x - F.pos.x, f.pos.y, f.pos.z - F.pos.z].map(v => +v.toFixed(1)), y: +F.pos.y.toFixed(1), h: +F.heading.toFixed(4), a: [f.heading, f.pitch, f.bank].map(v => +v.toFixed(4)), v: f.speed | 0, gone: F.slots.map((e, i) => e.alive ? -1 : i).filter(i => i >= 0), now: B.now, tgt: F.slots.indexOf(game.combat.target) });
});
const at = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(q * (s.length - 1))] ?? 0; };
process.on('exit', () => { if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(Object.fromEntries(Object.entries(S).map(([n, L]) => [n, L.dump])))); for (const [n, L] of Object.entries(S)) console.log(`SHARE ${n}: middle ${(100 * at(L.share, 0.5)).toFixed(0)} % of the width (a quarter of the time under ${(100 * at(L.share, 0.25)).toFixed(0)}, a quarter over ${(100 * at(L.share, 0.75)).toFixed(0)}), from ${at(L.dist, 0.5).toFixed(0)} m (${at(L.dist, 0.25).toFixed(0)} to ${at(L.dist, 0.75).toFixed(0)}), in the picture ${(100 * L.share.length * 6 / L.all).toFixed(0)} % of ${(L.all / 60 / 60).toFixed(1)} min; ${Object.entries(L.more ?? {}).map(([k, l]) => `${k} ${(100 * at(l, 0.5)).toFixed(0)} %`).join(', ')}`); });
