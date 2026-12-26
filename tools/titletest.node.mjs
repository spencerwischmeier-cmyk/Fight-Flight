// The title's one big button (src/hangar-title.js), in plain Node: what it says for a pilot at each point of the game,
// and that a press goes there. usage: node tools/titletest.node.mjs
import './hangarpage.mjs';
import { game, emit } from '../src/game.js';
import { firstFor, installTitle } from '../src/hangar-title.js';
import { MISSIONS } from '../src/mission-data.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const camp = n => MISSIONS.map((m, i) => ({ id: m.id, name: m.name, kind: m.kind, cleared: i < n, unlocked: i <= n }));
const day = won => ({ today: won ? { won: true } : { won: false }, streak: 2, mission: { daily: { twist: 'helis' } } }), duels = n => ({ list: [0, 1, 2].map(i => ({ id: 'rival-' + i, name: 'R' + i, unlocked: true, cleared: i < n })) });
const say = o => { const f = firstFor(o); return f && `${f.words} | ${f.small}`; };
check('a new player: flight school', /^Flight school/.test(say({ sorties: 0, school: '', missions: { list: camp(0) } })) && /^Flight school/.test(say({ sorties: 0, school: 'offered', missions: { list: camp(0) } })));
check('...but not one who has flown, has done it, or in a game without one', [{ sorties: 3, school: '' }, { flown: true, school: '' }, { school: 'done' }, { school: 'begun' }, {}].every(o => say({ ...o, missions: { list: camp(0) } }) === `Next: ${MISSIONS[0].name} | Mission 1 of ${MISSIONS.length} · Dogfight`), say({ school: 'done', missions: { list: camp(0) } }));
check('then the next mission of the campaign', firstFor({ sorties: 5, missions: { list: camp(1), daily: day(false) } }).id === MISSIONS[1].id);
const all = camp(99);
check('the campaign cleared: the daily sortie until it is won, then the next rival, then nothing', firstFor({ missions: { list: all, daily: day(false) } }).id === 'daily' && /pays 600/.test(say({ missions: { list: all, daily: day(false) } }))
  && firstFor({ missions: { list: all, daily: day(true), rivals: duels(1) } }).id === 'rival-1' && firstFor({ missions: { list: all, daily: day(true), rivals: duels(3) } }) === null && firstFor() === null, say({ missions: { list: all, daily: day(false) } }));
// (round 15: a mission that wins him an aircraft says so)
{
  const brings = m => ({ 'clear-midnight-hold': 'Lantern', 'clear-nightwharf': 'Wolfsbane', campaign: 'Palisade', 'rival-all': 'Stormglass' })[m] ?? '';
  const lines = MISSIONS.map((m, i) => firstFor({ sorties: 1, missions: { list: camp(i) }, brings }).small);
  check('a mission that wins an aircraft says which, and still fits', lines.filter(l => /wins the /.test(l)).length === 2 && lines.every(l => l.length <= 40) && /wins the Lantern/.test(lines[MISSIONS.findIndex(m => m.id === 'midnight-hold')]), lines.filter(l => /wins/.test(l)).join(' | '));
}
check('every line fits the button', MISSIONS.every((m, i) => { const f = firstFor({ sorties: 1, missions: { list: camp(i) } }); return f.words.length <= 26 && f.small.length <= 40; }));
const left = { id: 'gun', name: 'Gun', n: 6, of: 11 };
check('flight school left half-way: go on with it, until a mission is cleared', say({ flown: true, sorties: 2, school: 'begun', left, missions: { list: camp(0) } }) === 'Go on with flight school | Lesson 6 of 11 · Gun'
  && /^Next/.test(say({ flown: true, school: 'begun', left, missions: { list: camp(1) } })) && /^Next/.test(say({ flown: true, school: 'begun', missions: { list: camp(0) } })));
const went = [], store = new Map();
Object.assign(game, { started: false, store: { get: (k, d) => store.get(k) ?? d, set: (k, v) => store.set(k, v) }, school: {}, missions: { list: camp(0) }, begin: o => went.push(o.mode), sound: {} });
const start = document.getElementById('start'); start.hidden = false;
{ const go = document.createElement('div'); go.className = 'go'; go.append(document.createElement('button')); start.append(go); }
const T = installTitle({ progress: { record: { stats: { sorties: 0 } } }, toMission: id => went.push(id) });
T.render();
const b = document.getElementById('go-first');
b.click(); store.set('school', 'done'); T.render(); b.click();
check('a press goes there, and the row knows it is led', went.join() === `school,${MISSIONS[0].id}` && start.querySelector('.go').classes().includes('led') && b.hidden === false, went.join());
// the school's own calls: begun, two lessons in, left; then something else flown
game.school = { step: '', steps: ['turn', 'loop', 'gun'], names: ['Turn', 'Loop', 'Gun'] }; store.set('school', 'offered');
emit('begin', { mode: 'school' }); emit('tick', 0.01); game.school.step = 'turn'; emit('tick', 0.01); game.school.step = 'gun'; emit('tick', 0.01); emit('end'); T.render();
const seen = [store.get('schoolAt'), T.now.words, T.now.small].join('|'); let given = null; { const was = game.begin; game.begin = o => { given = o; }; b.click(); game.begin = was; }
check('left at the third lesson: the button says so and goes on from there', seen === 'gun|Go on with flight school|Lesson 3 of 3 \u00b7 Gun' && given?.mode === 'school' && given.from === 'gun', seen + JSON.stringify(given));
store.set('flown', '1'); emit('begin', { mode: 'free' }); T.render(); const after = T.now.what;
emit('begin', { mode: 'school' }); emit('tick', 0.01); store.set('school', 'done'); emit('end'); T.render();
check('something else flown, or school done: the campaign leads again', after === 'mission' && T.now.what === 'mission' && !store.get('schoolAt'), after + T.now.what);
game.missions = null; T.render();
check('with nothing to lead to the old row stands', b.hidden && !start.querySelector('.go').classes().includes('led'));
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
