// Real sorties for the debrief's table: the missions' stand-in pilot (tools/missionflytest.node.mjs, whose code this runs, up to its checks) flies some of them and each flight is written down as the game
// writes it (FlightLog), into shots/flights.json; tools/tablelab.mjs draws one with {"review":1,"flown":"cold-morning"}. usage: node tools/tableflights.mjs [ids, with commas]
import fs from 'node:fs'; import path from 'node:path';
const ids = (process.argv[2] ?? 'cold-morning,first-light,harrow-watch,salt-road').split(','), src = fs.readFileSync(new URL('./missionflytest.node.mjs', import.meta.url), 'utf8'), own = new URL('./_flights.tmp.mjs', import.meta.url), end = src.indexOf('\nfor (const m of MISSIONS.filter');
const code = src.slice(0, end) + `
const { FlightLog } = await import('../src/briefing-review.js'), log = new FlightLog(), all = {}; import fs from 'node:fs'; fs.mkdirSync('shots', { recursive: true });
on('tick', d => log.look(d, flight.pos)); on('kill', (l, how, e) => log.fell(e?.pos, e?.kind ?? e?.site ?? null, how === 'friend' ? 'friend' : 'foe', how === 'gun' || how === 'friend' || !e?.pos ? 0 : flight.pos.distanceTo(e.pos)));
on('hit', (dmg, why, light) => { if (!light && dmg < 100) log.hit(flight.pos); });
for (const id of ${JSON.stringify(ids)}) { const m = MISSIONS.find(m => m.id === id); if (!m) { console.log('no mission', id); continue; } log.clear(id); const r = flyMission(m, 2); if (!r) continue; all[id] = { P: Array.from(log.P.subarray(0, log.n * 3), Math.round), n: log.n, time: log.time, step: log.step, falls: log.falls.map(f => ({ ...f })) }; console.log(id, r.won, Math.round(log.time), 's', log.falls.length, 'marks', JSON.stringify(log.falls.map(f => [Math.round(f.t), f.kind, f.side, Math.round(f.far)]))); }
fs.writeFileSync('shots/flights.json', JSON.stringify(all)); process.exit(0);`;
fs.writeFileSync(own, code); process.on("exit", () => fs.rmSync(own, { force: true })); try { await import(own.href); } finally { fs.rmSync(own, { force: true }); }
