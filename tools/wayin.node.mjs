// What do the title, the main menu, the choosing pages and the briefing table cost, and what do they leave behind? The real page in plain Node (tools/wholepage.mjs), the way a finger goes: title, main
// menu, missions, briefing over the table, which aircraft, back, free flight, take off. For every place: draws, triangles, script a frame, the longest frames, shaders and pictures built there; then the same
// way twenty times over, and what is left of it (pictures, shapes, shaders, things that listen, script). No browser, no queue: half a minute.
//   [GAME=<another copy>] [ROUNDS=20] node --expose-gc tools/wayin.node.mjs [list]
import { openPage, startGame, frame, asked, root, clock } from './wholepage.mjs';
const LIST = process.argv.includes('list'), ROUNDS = Math.max(2, +(process.env.ROUNDS ?? 20));
const { MISSIONS } = await import(root + '/src/mission-data.js'), { AIRFRAMES } = await import(root + '/src/airframes.js');
const { doc } = openPage('http://localhost/index.html?nosw=1&menus=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 300)));
let bad = 0, where = 'the start', at = 0; const places = new Map(), check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const P = () => places.get(where) ?? places.set(where, { frames: [], draws: [], tris: [], built: [], sent: 0, shapes: 0, n: 0 }).get(where);
asked.log = (kind, what, n) => { const p = P(); if (kind === 'shader') p.built.push(`${at}: ${what}`); else if (kind === 'picture') { p.sent += n; p.n++; if (LIST && n > 2e5) p.built.push(`${at}: picture ${what}`); } else p.shapes += n; };
const run = async (n, done) => { for (let i = 0; i < n; i++) { asked.at = ++at; asked.draws = asked.tris = 0; const ms = await frame(), p = P(); p.frames.push(ms); p.draws.push(asked.draws); p.tris.push(asked.tris); if (done?.()) return true; } return false; };
const go = w => { where = asked.mark = w; at = 0; }, g = () => globalThis.__game, $ = id => doc.getElementById(id);
const heard = () => { let n = 0; for (const e of [doc, globalThis, ...doc.all()]) for (const l of e._on?.values() ?? []) n += l.length; return n; };
const held = () => { globalThis.gc?.(); globalThis.gc?.(); const h = asked.held(), i = g().renderer.info; return { pictures: h.pictures, n: h.n, shapes: h.shapes, depth: h.depth, geometries: i.memory.geometries, textures: i.memory.textures, shaders: i.programs.length, elements: [...doc.all()].length, listeners: heard(), timers: clock.timers.length, script: process.memoryUsage().heapUsed / 1048576, arrays: process.memoryUsage().arrayBuffers / 1048576 }; };

await startGame();
await run(3000, () => doc.body.classList.contains('ready')); check('the title comes up, over the main menu', doc.body.classList.contains('ready') && !$('front').hidden);
go('title, its first ten seconds'); await run(600); await run(3000, () => g().warm);
go('title, once settled'); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(600); go('title, at rest'); await run(600);
if (process.env.PROF) globalThis.__prof?.();
go('main menu'); $('front-go').click(); await run(240); check('one tap leads to the main menu', $('front').hidden);
const mission = async (id, first) => {
  if (first) go('the list of missions'); $('campaign').click(); await run(first ? 120 : 4); globalThis.__game.missions.listAt(id); await run(first ? 60 : 3); const row = doc.querySelector(`button[data-mission="${id}"]`);
  if (first) go(`${first} briefing (${id})`); row?.click(); await run(3); if (!g().missions.briefed) { row?.click(); await run(2); }
  const ok = !!g().table?.on; await run(first ? 1500 : 60); if (!first) { g().table?.finish(); await run(20); } return ok;
};
check('a mission is briefed over the table', await mission('last-light', 'first'));
go('choosing, first time'); $('br-next').click(); await run(300); check('then the aircraft', !$('pick').hidden);
go('choosing: another aircraft'); const mine = g().progress.selected.jet; doc.querySelectorAll('#pk-jets button[data-jet]').at(1)?.click(); await run(300); doc.querySelector(`#pk-jets button[data-jet="${mine}"]`)?.click(); await run(60);
go('back at the briefing'); $('pk-back').click(); await run(200); check('and back to the table', !!g().table?.on);
go('back at the main menu'); $('br-back').click(); await run(5); $('ml-back')?.click(); doc.querySelector('#mission-list [data-back]')?.click(); await run(60); $('ac-back')?.click(); await run(200); check('and back to the main menu', !$('start').hidden);
await mission('midnight-hold', 'second'); $('br-back').click(); await run(5); doc.querySelector('#mission-list [data-back]')?.click(); await run(60);
go('free flight\'s page'); g().menus.free(); await run(200); check('free flight\'s own page', !$('free').hidden && !g().started); go('choosing from there'); $('fr-next').click(); await run(300); go('the first flight, its first ten seconds'); $('pk-go').click(); await run(600); check('and off he goes', g().started);
go('after it'); g().end(); await run(300);

// ---- round and round
go('round and round'); const ids = MISSIONS.filter(m => !m.rival && !m.extra).map(m => m.id).slice(0, 10), rounds = []; rounds.push(held());
for (let r = 0; r < ROUNDS; r++) { await mission(ids[r % ids.length]); $('br-next').click(); await run(40); if (r % 3 === 1) { doc.querySelectorAll('#pk-jets button[data-jet]').at(1 + r % 3)?.click(); await run(40); } $('pk-back').click(); await run(10); $('br-back').click(); await run(3); doc.querySelector('#mission-list [data-back]')?.click(); await run(20); if (r === (ROUNDS >> 1) - 1) rounds.push(held()); }
rounds.push(held());
if (!process.env.NOFLY) { go('ten flights'); for (let r = 0; r < 10; r++) { g().menus.free(); await run(4); $('fr-go').click(); await run(200); g().end(); await run(60); if (r === 4) rounds.push(held()); } rounds.push(held()); }

const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
for (const [w, p] of places) { const slow = p.frames.map((ms, i) => [ms, i + 1]).filter(x => x[0] > 12).sort((a, b) => b[0] - a[0]); console.log(`${w.padEnd(40)} ${String(mid(p.draws)).padStart(4)} draws ${String(Math.round(mid(p.tris) / 1000)).padStart(4)},000 tris, script ${mid(p.frames).toFixed(1)} ms; ${slow.length} frames over 12 ms${slow.length ? ` (${slow.slice(0, 4).map(x => `${x[0].toFixed(0)} at ${x[1]}`).join(', ')})` : ''}; ${p.built.filter(b => !/picture/.test(b)).length} shaders, ${p.n} pictures ${(p.sent / 1048576).toFixed(1)} MB, shapes ${(p.shapes / 1048576).toFixed(1)} MB`); if (p.built.length && w !== 'the start' && (LIST || !/^title/.test(w))) console.log('      ' + p.built.slice(0, LIST ? 200 : 14).join('; ')); }
const K = Object.keys(rounds[0]), names = ['before', `after ${ROUNDS >> 1} rounds`, `after ${ROUNDS}`, 'after 5 flights', 'after 10']; for (const [i, r] of rounds.entries()) console.log(`${names[i].padEnd(16)} ${K.map(k => `${k} ${+r[k].toFixed(1)}`).join(', ')}`);
const grown = k => rounds[2][k] - rounds[1][k]; check('ten more briefings and choosings leave nothing on the chip', grown('pictures') < 1 && grown('shapes') < 1.2 && grown('geometries') <= 2 && grown('textures') <= 1, `pictures ${grown('pictures').toFixed(1)}, shapes ${grown('shapes').toFixed(2)} MB, ${grown('geometries')} geometries`);
check('nor in the page', grown('elements') <= 2 && grown('listeners') <= 2 && grown('timers') <= 2, `${grown('elements')} elements, ${grown('listeners')} listeners, ${grown('timers')} timers`);
if (errors.length) { bad++; console.log('errors:', [...new Set(errors)].slice(0, 5).join(' | ')); }
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
