// The cut from a briefing to the flight: how long are its first frames, and what is in them? The real game in Node (tools/wholepage.mjs): the briefing is opened and read for a while, the mission begun,
// and the longest of the first five seconds' frames are named with the functions they went into (this machine's processor time, whatever else runs on it).
//   [GAME=<another copy>] node --expose-gc tools/missionstart.node.mjs [seconds of briefing, 12] [mission ...]
import { Session } from 'node:inspector/promises';
import { openPage, startGame, frame, root } from './wholepage.mjs';
const A = process.argv.slice(2), READ = +(A.find(a => /^\d+$/.test(a)) ?? 12), IDS = A.filter(a => /-/.test(a)); if (!IDS.length) IDS.push('cold-morning', 'midnight-hold');
const { MISSIONS } = await import(root + '/src/mission-data.js'); console.warn = () => {}; const ALL = (await Promise.all([['mission-rivals', 'DUELS'], ['mission-act2', 'ACT_TWO'], ['mission-needle', 'EXTRAS']].map(async ([f, k]) => (await import(`${root}/src/${f}.js`).catch(() => ({})))[k] ?? []))).flat();
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries([...MISSIONS, ...ALL].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
await startGame(); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(3000, () => g().warm); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(500); doc.getElementById('front-go').click(); await run(30);
const S = new Session(); S.connect(); await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 200 });
const now = () => Number(process.hrtime.bigint() / 1000n), nm = x => `${x.callFrame.functionName || '(top)'} ${x.callFrame.url.split('/').pop()}:${x.callFrame.lineNumber + 1}`;
for (const id of IDS) {
  doc.getElementById('campaign').click(); await run(5); const row = doc.querySelector(`button[data-mission="${id}"]`); if (!row) g().missions.brief(id); else { row.click(); await run(4); if (!g().missions.briefed) { row.click(); await run(4); } }      // (a duel, an extra: not on the campaign's list)
  const from = g().scenery.sky; const told = async (F, most) => {      // the longest frames of a stretch, and the functions in them
    const { profile: P } = await S.post('Profiler.stop'), at = new Map(P.nodes.map(x => [x.id, x])), up = new Map(); for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id);
    const top = F.map((f, i) => [f[2], i]).sort((a, b) => b[0] - a[0]).slice(0, 5), into = new Map(top.map(([, i]) => [i, {}])); let t = P.startTime, k = 0;
    P.samples.forEach((sid, i) => { t += P.timeDeltas[i] ?? 0; while (k < F.length && F[k][1] < t) k++; if (k >= F.length || F[k][0] > t || !into.has(k)) return; const us = P.timeDeltas[i + 1] ?? 0, seen = new Set(), o = into.get(k); for (let n = sid; n; n = up.get(n)) { const f = nm(at.get(n)); if (!seen.has(f)) { seen.add(f); o[f] = (o[f] ?? 0) + us; } } });
    console.log(`  the longest: ${top.map(([ms, i]) => `${i}: ${ms.toFixed(0)}`).join('  ')}`);
    for (const [ms, i] of top.slice(0, most)) { const all = F[i][1] - F[i][0]; console.log(`  frame ${i}, ${ms.toFixed(0)} ms: ` + Object.entries(into.get(i)).filter(([f]) => !/^\((root|program|idle|garbage)/.test(f) && !/wholepage|missionstart/.test(f)).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP ?? 22)).map(([f, us]) => `${f} ${(100 * us / all).toFixed(0)}%`).join(', ')); }
  };
  await S.post('Profiler.start'); const B = []; for (let i = 0; i < READ * 60; i++) { const a = now(), ms = await frame(); B.push([a, now(), ms]); } console.log(`${id}, its briefing:`); await told(B, 2); globalThis.gc?.();
  await S.post('Profiler.start'); const F = []; { const a = now(), c = process.cpuUsage(); g().missions.start(id); const d = process.cpuUsage(c); F.push([a, now(), (d.user + d.system) / 1000]); } for (let i = 0; i < 300; i++) { const a = now(), ms = await frame(); F.push([a, now(), ms]); }
  console.log(`${id}, the flight, from ${from} to ${g().scenery.sky} (number 0: the press):`); await told(F, 3);
  if (process.env.FIRST) console.log(`  its first ${process.env.FIRST}: ${F.slice(1, 1 + +process.env.FIRST).map(f => f[2].toFixed(0)).join(' ')}`);      // (FIRST=40: how long each of the first forty was)
  g().end(); await run(200);
}
process.exit(0);
