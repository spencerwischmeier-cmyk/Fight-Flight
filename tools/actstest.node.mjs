// The campaign's eight acts, in plain Node: which there are, how their missions are numbered, what opens what, and that nobody who had something open loses it.
// usage: node tools/actstest.node.mjs
import { ACTS, actOf, keptOpen, lastOf, lateOf, rough, made, missionOf, nextOf, numberOf, PER_ACT, rowsOf, standingOf, story, whole } from '../src/acts.js';
import { AREAS } from './areasnamed.mjs';
import { LINES } from '../src/mission-lines.js';
import { MEDALS } from '../src/medals.js';
import { planOf, shownOf } from '../src/briefing-plan.js';
import { wordsOf } from '../src/menu-acts.js';
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : JSON.stringify(more)); };
const all = story(), won = (...ids) => Object.fromEntries(ids.map(id => [id, { cleared: true, rank: 'A', score: 5000, time: 200 }])), open = s => rowsOf(s).filter(x => x.unlocked).map(x => x.id), ids = n => ACTS[n - 1].missions.map(m => m.id);
check('eight acts, in eight countries, numbered', ACTS.length === 8 && ACTS.every((a, i) => a.act === i + 1 && a.name && a.country && a.line.length < 110) && new Set(ACTS.map(a => a.id)).size === 8);
if (AREAS) check('the countries are those of src/areas/areas.js', ACTS.every((a, i) => AREAS[i].id === a.id && AREAS[i].act === a.act && AREAS[i].name === a.country), ACTS.map((a, i) => [a.country, AREAS[i]?.name]));
check('no act has more than ten missions, and those that are made come one after the other', ACTS.every(a => a.missions.length <= PER_ACT) && ACTS.every((a, i) => !made(a) || !i || made(ACTS[i - 1])));
check('no mission is in two places', new Set(all.map(m => m.id)).size === all.length); check('the eleventh is the second act\u2019s first', numberOf(ids(2)[0]) === 11 && numberOf('last-light') === 1 && numberOf('nobody') === 0 && actOf(ids(2)[0]).act === 2 && actOf('nobody') === null);
check('each finds itself', all.every(m => missionOf(m.id) === m)); check('every mission has a medal of its own, once', all.every(m => MEDALS.filter(x => x.id === `clear-${m.id}`).length === 1), all.filter(m => MEDALS.filter(x => x.id === `clear-${m.id}`).length !== 1).map(m => m.id));
check('a medal\u2019s name and words are short', MEDALS.every(m => m.name.length <= 24 && m.how.length <= 110), MEDALS.filter(m => m.name.length > 24 || m.how.length > 110).map(m => [m.name, m.how.length]));
check('and each act that is made a star', ACTS.every(a => !made(a) || MEDALS.some(m => m.id === (a.act === 1 ? 'campaign' : `act-${a.act}`))));
// (an act that comes late: its missions are cards until somebody opens one, and then the same objects with everything in them)
{ const A = ACTS[3], cards = A.cards ?? A.missions, was = A.cards ? 'cards' : 'live'; check('the fourth act is only cards when the game starts', cards.length === 10 && cards.every(m => m.name && m.place && m.blurb && m.medal?.name && m.ranks?.S && !m.phases), was); await rough(4); check('and whole once it is asked for, in the same places', A.missions === cards && cards.every(m => m.phases?.length && m.brief.every(k => LINES[k]) && missionOf(m.id) === m) && A.closing.length > 0 && lateOf(cards[0].id) === null); for (const m of A.missions) { const p = planOf(m, { x: 30000, z: 30000 }), l = shownOf(m); if (!p || p.lines.length < 1 || p.aims.length !== l.length) check(`${m.id}: the table has something to show`, false, [p?.lines.length, p?.aims.length, l.length]); }
  if (was === 'cards') { A.cards = cards; A.missions = []; } }
for (const a of ACTS) if (a.missions.some(m => !m.phases)) await whole(a.act);          // (and every other act that comes late)
for (const m of all) { const p = planOf(m, { x: 30000, z: 30000 }), l = shownOf(m); if (!p || p.lines.length < 1 || p.aims.length !== l.length) check(`${m.id}: the table has something to show`, false, [p?.lines.length, p?.aims.length, l.length]); }
check('what is said at the end of an act is written', ACTS.every(a => a.closing.every(k => LINES[k])), ACTS.map(a => a.closing.filter(k => !LINES[k])));
// ---- what opens what
check('a new pilot has the first mission and no other', open({}).join() === 'last-light'); check('one opens the next', open(won('last-light')).join() === 'last-light,harrow-watch');
for (const a of ACTS.slice(1).filter(made)) { const was = ACTS[a.act - 2]; check(`the last win of act ${a.act - 1} opens act ${a.act}, and nothing before it does`, open(won(lastOf(was))).includes(a.missions[0].id) && !open(won(...was.missions.slice(0, -1).map(m => m.id))).includes(a.missions[0].id)); }
{ const s = won(...ids(1), 'long-swell', 'small-light'), kept = keptOpen(s), rows = rowsOf(s, { kept }); check('one who had the old third mission of the north open has it open still', kept.join() === 'following-sea' && rows.find(x => x.id === 'following-sea').unlocked, kept); }
{ const s = won(...ids(1), 'long-swell', 'small-light', 'following-sea', 'lights-out', 'evensong'), rows = rowsOf(s, { kept: keptOpen(s) }), old = rows.filter(x => s[x.id]);
  check('one who had won all fifteen keeps them, all open, under their ids', old.length === 15 && old.every(x => x.unlocked && x.cleared)); if (made(3)) check('and has the third act open', rows.find(x => x.id === ids(3)[0]).unlocked);
  const next = nextOf(rows); if (all.length > 15) check('his next mission is the first of the new ones', !!next && !s[next.id] && next.unlocked, next?.id); }
check('the code opens every mission there is', rowsOf({}, { all: true }).every(x => x.unlocked));
// ---- how they stand, and what is said of each
{ const s = won('last-light', 'harrow-watch'), st = standingOf(s, rowsOf(s)); check('the first act: two of ten, the third is next', st[0].cleared === 2 && st[0].missions === 10 && st[0].next.id === ids(1)[2] && st[0].open && !st[0].won); check('the second is shut and says what opens it', !st[1].open && /^Win Nightwharf/.test(wordsOf(st[1]).line), wordsOf(st[1]));
  check('those to come say so', st.filter(a => !a.made).every(a => wordsOf(a).line === 'In the making' && wordsOf(a).press === '')); }
{ const s = won(...ids(1)), st = standingOf(s, rowsOf(s))[0]; check('an act that is won says with what rank', st.done && st.won && /^All ten cleared, rank A$/.test(wordsOf(st).line), wordsOf(st)); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
