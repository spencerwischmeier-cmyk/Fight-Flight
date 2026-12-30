// Which aircraft for this mission (src/hangar-suits.js), over all twenty: plain Node.
import { twoFor, asksFor } from '../src/hangar-suits.js';
import { MISSIONS } from '../src/mission-data.js';
import { EXTRAS } from '../src/mission-needle.js';
import { AIRFRAMES, airframeById, forSale } from '../src/airframes.js';
import { howFar, wonHow, WON } from '../src/hangar-prizes.js';
import { fresh } from '../src/progress.js';
import { medalById, AFTER } from '../src/medals.js';
let fails = 0; const check = (n, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const all = AIRFRAMES.map(a => a.id), mine = airframeById('sf26'), pick = (by, own, credits = 0) => twoFor({ suits: { by } }, mine, id => own.includes(id), { credits });
check('two are named for every mission, his own first, each with a reason that fits its line', MISSIONS.every(m => { const t = twoFor(m, mine, id => ['sf26', 'cd33'].includes(id), { credits: 9000 }); return t.length === 2 && t[0].own && t.every(x => x.why.length > 8 && x.why.length <= 62 && !/NaN|undefined|Infinity/.test(x.why)); }));
check('one still to be won is never named', ['armour', 'turn', 'speed', 'missiles'].every(by => pick(by, ['sf26'], 1e9).every(t => t.own || forSale(airframeById(t.id)))));
check('with all twenty in the hangar: the dart for speed, the tight turners for a duel, the heavies for armour and for missiles', pick('speed', all)[0].id === 'hd90' && pick('turn', all).map(t => t.id).join() === 'fs17,cd33' && pick('armour', all).map(t => t.id).sort().join() === 'aj8,qm88' && pick('missiles', all).map(t => t.id).sort().join() === 'bw52,qm88', ['speed', 'turn', 'armour', 'missiles'].map(by => pick(by, all).map(t => t.id).join('/')).join(' '));
check('a new one that is his is named for what it is good at', pick('turn', ['sf26', 'cd33'])[0].id === 'cd33' && pick('speed', ['sf26', 'sj50'])[0].id === 'sj50' && pick('armour', ['sf26', 'pa60'])[0].id === 'pa60' && MISSIONS.every(m => ['armour', 'turn', 'speed', 'missiles'].includes(asksFor(m))));
// how each of those to be won is won, and how far he has come (src/hangar-prizes.js)
const r = fresh(), game = { store: { get: (k, d) => d }, school: { steps: ['a', 'b', 'c'] }, missions: { open() {}, prove() {}, list: MISSIONS.map((m, i) => ({ id: m.id, name: m.name, unlocked: i <= 2, cleared: i < 2 })), extras: EXTRAS.map(m => ({ id: m.id, name: m.name, unlocked: false, cleared: false })), proving: { courses: { dash: { medals: { gold: 27 } } }, best: { sf26: { dash: 30.2 } } } } };
r.stats.missileKills = 31; r.stats.landings = 3;
const won = AIRFRAMES.filter(a => a.prize && !/^act-/.test(a.prize) && (!a.act || medalById(a.prize))), say = a => { const f = howFar(a, r, game); return `${a.short}: ${wonHow(a)}, ${f.words} (${f.short}) ${f.go?.what}`; };
check('each that is won has a medal there is, one short plain line, how far he has come, and a way to it', won.length >= 11 && won.every(a => { const f = howFar(a, r, game); return medalById(a.prize) && wonHow(a).length <= 40 && !/medal|undefined|\.$/.test(wonHow(a)) && f.words.length <= 22 && f.short.length <= 9 && f.go && f.part >= 0 && f.part <= 1; }), won.map(say).join(' | '));
const far = id => howFar(airframeById(id), r, game);
check('counted where it can be counted', far('cd33').words === '31 of 50' && far('cd33').short === '31/50' && far('bx27').words === '3 of 10' && far('sj50').words === '3.2 s off gold' && far('nf12').go.id === MISSIONS[2].id && /before it$/.test(far('nf12').words) && far('sv21').words === '8 missions before it' && far('pa60').words === '8 missions before it' && far('sv21').go.id === MISSIONS[2].id);
check('the missions after the campaign have their medals', AFTER.map(a => a.join()).join() === EXTRAS.map(m => `${m.id},${m.name}`).join() && EXTRAS.every(m => medalById(`clear-${m.id}`)));
check('with nothing of the game there it still says how', won.every(a => howFar(a, r, {}).words));
check('Sundial has a line for each of the ten', won.filter(a => a.id !== 'vt70').every(a => WON[a.id]?.includes(a.short)));
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
