// The record on its own: src/progress.js and src/progress-keep.js with no hangar, no missions and no drawing code, so that the
// title can come up before those are read. What it may pull in is held to a list; the news of a flight reaches it; the hangar,
// asked for later, takes the record there is; and the logbook, in a save and out of it.
// usage: node tools/progresskeeptest.node.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };

// ---- what each of them reads, all the way down
const src = new URL('../src/', import.meta.url).pathname;
const needs = file => {
  const seen = new Set(), out = new Set();
  const go = f => { if (seen.has(f)) return; seen.add(f); if (/\/acts\.js$/.test(f) && file !== 'acts.js') return;          // (the medals ask it which missions there are, and it knows them whole, 130 files: to be parted before the fourth act: docs/AREAS.md)
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(?:import\b[^'\n]*|export\b[^'\n]*\bfrom\s+)'([^'\n]+)';/gm)) if (m[1].startsWith('.')) go(path.resolve(path.dirname(f), m[1])); else out.add(m[1]); };
  go(path.join(src, file));
  return { files: [...seen].map(f => path.basename(f)), out: [...out], kb: Math.round([...seen].reduce((n, f) => n + fs.statSync(f).size, 0) / 1024) };
};
const PLAIN = f => /^(acts|progress(-career|-keep)?|paint|rival-paints|medals|upgrades|airframes(-third)?|airframe-[a-z0-9]+|mission-data|mission-proving|mission-logic|mission-[a-z]+|gorge|game)\.js$/.test(f);
for (const f of ['progress.js', 'progress-keep.js']) {
  const n = needs(f), odd = n.files.filter(x => !PLAIN(x));
  check(`${f} needs nothing of the hangar, the drawing or the missions' screens (${n.files.length} files, ${n.kb} KB as written)`, !odd.length && !n.files.includes('hangar.js') && !n.files.includes('missions.js') && !n.out.length, [...odd, ...n.out].join());
}

// ---- a flight, with nothing there but the record
const on1 = {};
globalThis.document = { hidden: false, addEventListener(n, fn) { on1[n] = fn; } };
const { game, emit } = await import('../src/game.js');
const { keepRecord, madeWith } = await import('../src/progress-keep.js');
const { Progress, read } = await import('../src/progress.js');
const { facts, flightLine, dayWords } = await import('../src/hangar-record.js');
const kept = new Map(), P = new THREE.Vector3(0, 900, 0);
Object.assign(game, { store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) }, time: 0, started: false, flight: { pos: P, speed: 250 }, combat: { player: { dead: false }, missiles: [], lastKill: { kind: 'fighter' } } });
const p = keepRecord();
check('it can be asked for with nothing else there, and asked again gives the same one', p instanceof Progress && game.progress === p && keepRecord() === p);
const fly = (secs, y = P.y) => { P.y = y; for (let i = 0; i < secs * 60; i++) { game.time += 1 / 60; emit('frame', 1 / 60); } };
const begin = o => { game.started = true; emit('begin', o); }, end = () => { game.started = false; emit('end'); };
const quartet = { id: 'quartet', speed: 900, turn: 1, damage: 100 };
game.arsenal = { weapons: [quartet] };
begin({ mode: 'free' });
fly(3, 1); fly(4, 40);
check('rolling and climbing away is no low pass', p.stats.lowest === 0, String(p.stats.lowest));
fly(5, 3210); fly(1, 18); fly(2, 40); fly(2, 400);
check('the highest and the lowest flown', p.stats.highest === 3210 && p.stats.lowest === 18, `${p.stats.highest} ${p.stats.lowest}`);
fly(0.5, 9); game.combat.player.dead = true; fly(1, 9); game.combat.player.dead = false; emit('respawn'); fly(2, 700);
check('a low pass that ended in the ground is none', p.stats.lowest === 18, String(p.stats.lowest));
emit('landing:begin', {}); fly(4, 12); emit('landing:touch', { landed: true }); emit('landing:end', {});
check('a landing is counted, and is no low pass', p.stats.landings === 1 && p.stats.lowest === 18);
const foe = (kind, x) => ({ kind, pos: new THREE.Vector3(x, 700, 0) }), shot = (e, o = {}) => ({ alive: true, mine: true, by: null, bomb: null, shape: 'short', max: 700, turn: 2, dmg: 60, pos: e.pos.clone(), target: e, ...o });
const kill = (e, how, m) => { game.combat.missiles = m ? [m] : []; emit('kill', 1, how, e); };
let e = foe('ace', 4200); kill(e, 'missile', shot(e));
e = foe('fighter', 2000); kill(e, 'missile', shot(e, { max: 900, turn: 1, dmg: 100 }));
e = foe('fighter', 9000); kill(e, 'friend', shot(e, { by: {} }));
e = foe('escort', 3000); kill(e, 'ship', shot(e, { bomb: { id: 'millstone' }, shape: 'long' }));
e = foe('gun', 500); kill(e, 'site', null);
e = foe('drone', 8000); kill(e, 'gun');
const r = p.record;
check('what was shot down and with what', JSON.stringify(r.kinds) === '{"ace":1,"fighter":1,"escort":1,"gun":1,"drone":1}' && r.used.missile === 1 && r.used.quartet === 1 && r.used.millstone === 1 && r.used.gun === 2, JSON.stringify([r.kinds, r.used]));
check('the longest shot: not a friend\'s, not the gun\'s', Math.abs(p.stats.longest - Math.hypot(4200, 700 - P.y)) < 2, String(p.stats.longest));
check('a rocket and the beam are told by how they hit', madeWith('rocket') === 'cinder' && madeWith('beam') === 'noonfire');
end();
check('the flight is written down', r.log.length === 1 && r.log[0].kills === 5 && r.log[0].landed === 1 && r.log[0].mode === 'free' && r.log[0].won === null, JSON.stringify(r.log));
begin({ mode: 'mission', mission: 'last-light' }); fly(20, 800); emit('mission:end', { id: 'last-light', won: true, rank: 'A', score: 4000 }); emit('mission:end', { id: 'last-light', won: true, rank: 'A', score: 4000 }); end();
begin({ mode: 'mission', mission: 'rival-two' }); fly(20, 800); emit('mission:end', { id: 'rival-two', won: false }); end();
begin({ mode: 'proving', course: 'dash' }); fly(15, 800); emit('proving:end', { course: 'dash', won: true, medal: null }); end();
begin(); fly(3); end();
check('missions won and lost, a proving flight; a false start is left out', r.log.map(f => `${f.mode}/${f.id}/${f.won}/${f.rank}`).join() === 'proving/dash/true/null,mission/rival-two/false/null,mission/last-light/true/A,free/null/null/null', JSON.stringify(r.log.map(f => [f.mode, f.id, f.won, f.rank])));
begin({ mode: 'free' }); fly(12, 800); begin({ mode: 'free' }); fly(12, 800); end();
check('begun again with no end in between: both are written down', r.log.length === 6 && r.log.filter(f => f.time >= 11).length === 6);
{ const n = p.kills, c = p.credits; game.mode = 'school'; begin({ mode: 'school' }); fly(12); emit('kill', 0, 'gun', foe('drone', 100)); emit('clear'); end(); game.mode = 'free';
  check("flight school's practice jets pay nothing and are not counted", p.kills === n && p.credits === c && r.log[0].mode === 'school'); }
for (let i = 0; i < 12; i++) { begin(); fly(11); end(); }
check('ten are kept, the newest first', r.log.length === 10 && r.log[0].at >= r.log[9].at);
// in a save and out again; a damaged one; one from before
const back = read(kept.get('pilot'));
check('all of it is in the save', JSON.stringify(back.log) === JSON.stringify(r.log) && JSON.stringify(back.kinds) === JSON.stringify(r.kinds) && back.stats.lowest === 18 && back.stats.landings === 1 && Object.keys(back.when).length > 0 && back.medals['home-again'] === 1 && kept.get('pilot').length < 6000, String(kept.get('pilot').length));
const bad = read(JSON.stringify({ v: 4, credits: 5, stats: { lowest: 'x' }, kinds: { fighter: -3, 'A b': 4, ace: 2.7 }, used: [1], when: { 'first-kill': 9 }, log: [null, 7, { jet: 'nope', kills: -1, rank: 'Z', won: 'yes', mode: 3 }, ...Array(30).fill({ jet: 'cj3' })] }));
check('a damaged one is put right', bad.kinds.ace === 2 && Object.keys(bad.kinds).length === 1 && !Object.keys(bad.used).length && !Object.keys(bad.when).length && bad.log.length <= 10 && bad.log[0].jet === 'sf26' && bad.log[0].won === null && bad.log[0].mode === 'free', JSON.stringify([bad.kinds, bad.used, bad.when, bad.log[0]]));
const old = new Progress({ load: () => JSON.stringify({ v: 4, credits: 5, stats: { missileKills: 30, gunKills: 4, sorties: 9, time: 900 }, medals: { 'first-kill': 1 } }) });
const f = facts(old), v = Object.fromEntries(f.facts);
check('a save from before says what it knows and no more', v['Best weapon'] === 'Missiles' && v['Longest shot'] === '\u2013' && v['Lowest pass'] === '\u2013' && f.kinds === '34 before the logbook was kept.' && old.record.log.length === 0, JSON.stringify(f));
check('a line of the logbook in words', JSON.stringify(flightLine({ at: 1000, jet: 'cj3', mode: 'mission', id: 'rival-two', won: true, rank: 'S', kills: 3, time: 75 }, () => 'The Tailor', 1000)) === '{"day":"Today","what":"The Tailor","jet":"Pennant","kills":"3","time":"1:15","how":"S","good":true}' && dayWords(1000, 1000 + 86400 * 40).length <= 6, JSON.stringify(flightLine({ at: 1000, jet: 'cj3', mode: 'mission', id: 'rival-two', won: true, rank: 'S', kills: 3, time: 75 }, () => 'The Tailor', 1000)));
// round 13: a jet driven off, the submarine, the carrier, flight school
{
  const was = p.credits, n = { ...p.stats };
  emit('driven', foe('ace', 3000), 150); emit('sub:down', {}); emit('landing:touch', { landed: true, at: 'carrier' }); emit('landing:end', {});
  check('a jet driven off pays half of it and is no kill; the submarine is counted; the carrier is its own landing', p.stats.driven === n.driven + 1 && p.stats.submarines === 1 && p.stats.traps === 1 && p.stats.landings === n.landings && p.stats.missileKills === n.missileKills && p.credits >= was + 150, JSON.stringify(p.stats));
  check('...and the medals for two of them', !!p.medals['sub-down'] && !!p.medals['first-trap'] && !p.medals['driven-five']);
  check('the logbook says so', /1 submarine, 1 driven off/.test(facts(p).kinds) && facts(p).facts.find(f => f[0] === 'Landings')[1] === '1 + 1 at sea', facts(p).kinds);
  check('flight school is on the record only once it is done', !p.stats.school && (game.store.set('school', 'done'), p.schooled(), p.schooled(), p.stats.school === 1 && !!p.medals.graduate));
}
// the medals: a counted one is won when its count is full, and not before
const { MEDALS, GROUPS, nearTo, inOrder } = await import('../src/medals.js');
check('every medal is in a group, and what is counted agrees with what wins it', MEDALS.every(m => GROUPS.some(g => g[0] === m.group)) && [r, old.record, back].every(x => MEDALS.every(m => !m.so || (m.so(x)[0] >= m.so(x)[1]) === m.test(x))), MEDALS.filter(m => m.so && (m.so(r)[0] >= m.so(r)[1]) !== m.test(r)).map(m => m.id).join());
check('a group is listed with none left out', GROUPS.reduce((n, [g]) => n + inOrder(g, r).length, 0) === MEDALS.length && MEDALS.every(m => nearTo(m, r).part >= 0 && nearTo(m, r).part <= 1));
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
