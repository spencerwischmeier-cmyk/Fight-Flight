// The table of the fairness audit (tools/fairwatch.mjs): node tools/fairtable.mjs shots/fair-a.jsonl [more...]   (worst first; `-v` lists every hit that breaks a rule)
import { readFileSync } from 'node:fs';
const files = process.argv.slice(2).filter(x => x[0] !== '-'), loud = process.argv.includes('-v');
const all = files.flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))), hits = all.filter(h => !h.sum), sums = all.filter(h => h.sum);
const LEAST = { easy: 3.5, normal: 2.5, hard: 2.5 }, min = a => (a.length ? Math.min(...a) : null), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), f1 = x => (x == null ? '-' : x.toFixed(1));
// no answer: from two seconds out neither a flare (one was aboard) nor two of three ways of breaking would have done
const none = h => h.can && !(h.can[1] ?? h.can[0] ?? h.can[2] ?? [3])[1] && (h.can[1] ?? h.can[0] ?? h.can[2] ?? [3])[0] < 2;
const broke = h => { const L = []; if (/own flying/.test(h.src)) return L; const missile = /missile/.test(h.src);
  if (missile && (h.lock == null || h.lock < LEAST[h.lv] || h.air < LEAST[h.lv] - 1)) L.push('late'); if (none(h)) L.push('no answer'); if (missile && h.lock == null) L.push('no lock heard');
  if (!missile && (h.run ?? h.n) > 40 && (h.lock ?? 0) < LEAST[h.lv]) L.push('over 40 unwarned'); if (!missile && h.dead && (h.lock ?? (h.why === 'flak' ? 99 : 0)) < LEAST[h.lv]) L.push('killed unwarned'); if (h.src === 'ram' && h.lock < LEAST[h.lv]) L.push('late'); return L; };
const rows = new Map();
for (const h of hits) { const k = `${h.lv}|${h.src}`; (rows.get(k) ?? rows.set(k, []).get(k)).push(h); }
const T = [...rows].map(([k, H]) => { const [lv, src] = k.split('|'), dmg = H.reduce((a, h) => a + h.n, 0), bad = H.filter(h => broke(h).length); return { lv, src, H, dmg, bad, worst: bad.length * 100 + dmg }; }).sort((a, b) => b.bad.length / b.H.length * 1000 + b.dmg - a.bad.length / a.H.length * 1000 - a.dmg);
console.log('| Level | What | Hits | Armour, all | Most in one hit | Downed him | Told before the hit: least, mean (s) | In the air: least (s) | No answer left | Most aimed at once | Breaks a rule |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of T) { const H = r.H, lock = H.map(h => h.lock).filter(x => x != null), air = H.map(h => h.air).filter(x => x != null), why = {}; for (const h of r.bad) for (const b of broke(h)) why[b] = (why[b] ?? 0) + 1;
  console.log(`| ${r.lv} | ${r.src} | ${H.length} | ${r.dmg} | ${Math.max(...H.map(h => h.n))} | ${H.filter(h => h.dead).length} | ${f1(min(lock))}, ${lock.length ? f1(mean(lock)) : '-'} | ${f1(min(air))} | ${H.filter(none).length} | ${Math.max(...H.map(h => h.aimed))} | ${Object.entries(why).map(x => `${x[0]} ${x[1]}`).join(', ') || 'no'} |`); }
const M = hits.filter(h => h.can);
for (const lv of ['easy', 'normal', 'hard']) { const S = sums.filter(s => s.lv === lv), H = M.filter(h => h.lv === lv); if (!S.length) continue; const soon = S.flatMap(s => s.soon).map(s => s[0]);
  console.log(`\n${lv}: ${S.length} flights, ${Math.round(S.reduce((a, s) => a + s.secs, 0) / 60)} minutes, ${S.reduce((a, s) => a + s.shots, 0)} missiles at him, ${H.length} hit, ${S.reduce((a, s) => a + s.losses, 0)} jets lost; two missiles from different sides for ${(S.reduce((a, s) => a + s.sides, 0) / 60).toFixed(1)} s in all; a new lock soonest ${f1(min(soon))} s after a hit; of the hits: a break from 3 s out works in ${H.length ? Math.round(mean(H.filter(h => h.can[0]).map(h => (h.can[0][0] > 1 ? 100 : 0)))) : '-'}%, from 2 s ${H.length ? Math.round(mean(H.filter(h => h.can[1]).map(h => (h.can[1][0] > 1 ? 100 : 0)))) : '-'}%, from 1.2 s ${H.length ? Math.round(mean(H.filter(h => h.can[2]).map(h => (h.can[2][0] > 1 ? 100 : 0)))) : '-'}%; half a pull from 3 s out works in ${H.length ? Math.round(mean(H.filter(h => h.soft).map(h => (h.soft[0] + h.soft[1]) * 50))) : '-'}%, the stick only sideways in ${H.length ? Math.round(mean(H.filter(h => h.soft).map(h => (h.soft[2] + h.soft[3]) * 50))) : '-'}%; a flare was aboard in ${H.filter(h => h.flares > 0).length}, and would have worked from 2 s in ${H.filter(h => h.can[1]?.[1]).length}; flown again with nothing done ${H.filter(h => h.ctl === false).length} of ${H.filter(h => h.ctl != null).length} hit`); }
if (loud) for (const h of hits) { const b = broke(h); if (b.length) console.log(b.join('+'), JSON.stringify(h)); }
// spells: the worst six seconds of guns and flak together, and every jet lost within ten seconds of being whole (his own flying left out)
for (const lv of ['easy', 'normal', 'hard']) {
  let worst = 0, at = '', quick = [], F = [], n = 0, flakDown = 0; const spells = [];
  const flight = () => { for (let i = 0; i < F.length; i++) { const h = F[i]; if (/own flying/.test(h.src)) continue; let g = 0, all = 0; const from = [];
    for (let j = i; j >= 0 && h.t - F[j].t < 10 && !(j < i && F[j].dead); j--) { const o = F[j]; if (o.why !== 'hit' && !/own/.test(o.src) && h.t - o.t <= 6) g += o.n; all += o.n; from.push(o.src); }
    if (g > worst) { worst = g; at = `${h.where}, ${h.who}`; } if (h.why !== 'hit') spells.push(g); if (h.dead) { n++; if (h.why === 'flak') flakDown++; if (all >= 100) quick.push(`${h.where}, ${h.who}: ${[...new Set(from)].join(' + ')} (first told ${f1(Math.max(...F.slice(0, i + 1).filter(o => h.t - o.t < 10).map(o => (o.lock ?? 0) + h.t - o.t)))} s before the end)`); } } F = []; };
  for (const h of all) { if (h.sum) { flight(); continue; } if (h.lv === lv) F.push(h); }
  if (sums.some(x => x.lv === lv)) console.log(`\n${lv}: worst six seconds of guns and flak ${worst} (${at}); jets lost to the enemy ${n}, to flak ${flakDown}; whole to lost within ten seconds: ${quick.length}${quick.map(q => `\n   ${q}`).join('')}`);
}
