// Everything open by a code, and shut again (src/open-all.js, Progress.openAll): in plain Node. usage: node tools/openalltest.node.mjs
import { Progress, read } from '../src/progress.js';
import { AIRFRAMES } from '../src/airframes.js';
import { PAINTS, RIVAL_PAINTS } from '../src/paint.js';
import { UPGRADES, MAX_LEVEL } from '../src/upgrades.js';
import { fits } from '../src/open-all.js';
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
let kept = null; const news = [], make = () => new Progress({ load: () => kept, save: t => { kept = t; }, announce: (n, d) => news.push([n, d]), clock: () => 0, date: () => 1 });
let P = make(); P.earn(5000); P.buy('jet', AIRFRAMES.find(a => !a.prize && a.price > 0 && a.price <= 5000).id); P.give('weapon', 'quartet'); const own = JSON.stringify([P.record.owned, P.record.upgrades, P.record.credits]), medals = Object.keys(P.record.medals).sort().join();
check('it says so', P.openAll(true, ['quartet', 'sunlance', 'cinder']) === true && P.open);
check('every aircraft, paint, upgrade and the weapons named', AIRFRAMES.every(a => P.owns('jet', a.id)) && [...PAINTS, ...RIVAL_PAINTS].every(p => P.owns('paint', p.id)) && UPGRADES.every(u => P.upgrades[u.id] === MAX_LEVEL) && P.owns('weapon', 'cinder'));
check('no medal, no credits, no news of a win for it', Object.keys(P.record.medals).sort().join() === medals && P.record.credits === JSON.parse(own)[2] && !Object.keys(P.record.fresh).length && !news.some(n => n[0] === 'medal' && /jets|colours|upgrade/.test(n[1].id) && !medals.includes(n[1].id)));
const prize = AIRFRAMES.find(a => a.prize); const both = AIRFRAMES.filter(a => a.prize === prize.prize).map(a => a.id);          // (a boss gives an old one and a new one: his medal, truly won, gives both)
check('one that must be won can be flown', P.select('jet', prize.id) && P.record.selected.jet === prize.id);
P = make(); check('it is still so after the game was shut', P.open && P.owns('jet', prize.id) && P.record.selected.jet === prize.id && P.owns('weapon', 'cinder'));
P.give('paint', RIVAL_PAINTS[0].id); P.record.medals[prize.prize] = 1;
P.openAll(false); check('shut again: his own, and what he truly won meanwhile', !P.open && P.owns('jet', prize.id) && P.owns('paint', RIVAL_PAINTS[0].id) && !P.owns('paint', RIVAL_PAINTS[1].id) && !P.owns('weapon', 'cinder') && UPGRADES.every(u => P.upgrades[u.id] === 0) && P.record.owned.jets.length === 2 + both.length && both.every(id => P.owns('jet', id)) && AIRFRAMES.every(a => !a.prize || a.prize === prize.prize || !P.owns('jet', a.id)), JSON.stringify(P.record.owned));
kept = null; P = make(); P.openAll(true, []); P.select('jet', prize.id); P.openAll(false); check('he does not go on flying what is not his', P.record.selected.jet === P.record.owned.jets[0] && P.record.owned.jets.length === 1);
check('a save meddled with does no harm', !read('{"open":7}').open && read('{"open":{"jets":[1,"x"],"upgrades":{"engine":99}}}').open.jets.length === 1);
check('a wrong code opens nothing', !await fits('open') && !await fits('') && !await fits('x'.repeat(40)));
console.log(bad ? `${bad} FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
