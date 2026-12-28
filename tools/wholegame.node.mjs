// The real start of the game and its first flights, src/main.js and all, in plain Node behind a stand-in page and a chip that says yes (tools/wholepage.mjs): what is made ready when? Every shader
// linked, every picture and shape sent to the chip and every long stretch of script, by the frame it fell in. In a flight there should be next to nothing: that is what is checked.
// No browser, no queue. Pictures from art/ come as blank ones of 1024 a side, 0.3 s after they are asked for; milliseconds are this machine's, first time through, so read them as sizes, not as a phone's.
//   [GAME=<another copy>] node tools/wholegame.node.mjs [list] [seconds of each flight, 25] [mission,mission]      (TITLE=1: no flights, a quarter of the time)      JOINED=1: the joined files a player gets (game/)
import { openPage, startGame, frame, asked, root } from './wholepage.mjs';
const LIST = process.argv.includes('list'), SECS = +(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 25), WHICH = process.argv.slice(2).find(a => /-/.test(a))?.split(',') ?? ['last-light', 'cold-morning'];
const MISSIONS = [...(await import(root + '/src/mission-data.js')).MISSIONS, ...(await import(root + '/src/mission-act2.js').catch(() => ({}))).ACT_TWO ?? []];          // (both acts)
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
let at = 0, phase = 'the start', bad = 0; const drawn = {}, list = [], errors = [], check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
asked.log = (kind, what, n) => { if (kind === 'picture' && n < 65536 || kind === 'shape' && n < 40000) return; list.push({ phase, frame: at, kind, what, n }); };
const err = console.error, warn = console.warn; console.error = (...a) => { errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); }; console.warn = (...a) => { const s = a.map(x => x?.message ?? String(x)).join(' ').slice(0, 300); if (!errors.includes('(warning) ' + s)) errors.push('(warning) ' + s); };
process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack ?? e)));
await startGame();
const run = async (n, done) => { for (let i = 0; i < n; i++) { asked.at = ++at; asked.draws = asked.tris = 0; const ms = await frame(); (drawn[phase] ??= []).push([asked.draws, asked.tris]); if (ms > 12) list.push({ phase, frame: at, kind: 'long', what: `${ms.toFixed(0)} ms`, n: ms }); if (done?.()) return i; } return n; };
const g = () => globalThis.__game, begin = p => { phase = asked.mark = p; at = 0; };
await run(3000, () => doc.body.classList.contains('ready')); check('the title comes up', doc.body.classList.contains('ready') && !!g());
begin('title'); await run(3000, () => g().warm); const w = JSON.stringify(g().warm), o = JSON.stringify(g().ordered); await run(1500, () => g().skiesAsked && !g().ahead?.jobs?.length); await run(1200);
console.log(`title: ordered ${o}, warm-up ${w}, then ${JSON.stringify(g().warm)}; ${g().pictures?.sent} pictures sent ahead; ${g().renderer.info.programs.length} shaders, ${g().renderer.info.memory.textures} pictures`);
check('the great enemies are the real ones', Object.keys(g().combat.cruiser ?? {}).length > 3);
const fly = async name => { await run(SECS * 60); phase = 'after ' + name; g().end(); await run(120); };
if (process.env.TITLE) WHICH.length = 0; else {
const runs = g().warm.runs; begin('free flight'); g().begin({ mode: 'free' }); await run(3); check('the first flight finds nothing left to make ready', g().warm.runs === runs, `${g().warm.runs - runs} warm-ups as it began`); await fly('free flight'); begin('free flight again'); g().begin({ mode: 'free' }); await fly('it');
}
for (const id of WHICH) {
  if (!MISSIONS.some(m => m.id === id)) { console.log('no such mission', id, MISSIONS.map(m => m.id).join(' ')); continue; }
  begin('briefing ' + id); doc.getElementById('campaign').click(); await run(5); globalThis.__game.missions.listAt(id); await run(3); (doc.querySelector(`button[data-mission="${id}"]`) ?? doc.getElementById('campaign')).click(); await run(600);
  begin('mission ' + id); g().missions.start(id); await fly(id);
}
for (const p of [...new Set(list.map(l => l.phase))]) {
  const l = list.filter(x => x.phase === p), n = k => l.filter(x => x.kind === k), mb = k => (n(k).reduce((s, x) => s + x.n, 0) / 1048576).toFixed(1);
  console.log(`${p}: ${n('shader').length} shaders, ${n('picture').length} pictures (${mb('picture')} MB), ${n('shape').length} shapes (${mb('shape')} MB), ${n('long').length} frames of script over 12 ms`);
  if (LIST || /^(free|mission)/.test(p)) { const by = new Map(); for (const x of l) { const k = `${x.frame} ${x.kind}`; const q = by.get(k) ?? { ...x, m: 0, what: [] }; q.m++; if (q.what.length < 6) q.what.push(x.what); by.set(k, q); } for (const q of [...by.values()].filter(q => q.kind !== 'picture' || q.n > 260000 || LIST).slice(0, LIST ? 400 : 24)) console.log(`     frame ${q.frame}: ${q.m} ${q.kind}  ${q.what.join('; ').slice(0, 330)}`); }
}
{ const mid = (l, k) => l.map(x => x[k]).sort((a, b) => a - b)[l.length >> 1]; console.log('draws and triangles a frame, the middle one (every pass and the shadows counted): ' + Object.entries(drawn).filter(([p]) => !/^(after|the start)/.test(p)).map(([p, l]) => `${p} ${mid(l, 0)}, ${Math.round(mid(l, 1) / 1000)},000 (most ${Math.max(...l.slice(3).map(x => x[0]))})`).join('; ')); }
for (const p of process.env.TITLE ? [] : ['free flight', 'free flight again', ...WHICH.map(w => 'mission ' + w)]) { const l = list.filter(x => x.phase === p && x.kind === 'shader'); check(`${p}: no shader is built after its first frame`, l.every(x => x.frame <= 1), l.filter(x => x.frame > 1).slice(0, 4).map(x => `${x.frame}: ${x.what}`).join('; ')); }
const most = asked.most.sort((a, b) => b[0] - a[0]); check('no shader reads more than the 16 pictures an iPhone allows', most[0][0] <= 16, most.slice(0, 3).map(m => m.join(' ')).join('; '));
check('no numbers had to be fetched back from the chip (src/spent.js)', !globalThis.__game.spent?.fetched.length, (globalThis.__game.spent?.fetched ?? []).slice(0, 6).map(f => f.split('\n').slice(0, 5).map(l => l.trim().slice(-80)).join(' < ')).join(' | ')); const real = errors.filter(e => !/^\(warning\)/.test(e)); check('and nothing went wrong on the way', !real.length, real.slice(0, 3).join(' | ')); for (const e of errors.filter(e => /^\(warning\)/.test(e)).slice(0, 5)) console.log('    ', e);
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
