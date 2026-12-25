// Checks the duels in plain Node (src/duels.js): each ace flies whole fights against the stand-in pilot on every level, and
// each part of the fight must come, in order, with its new move; his flares must run out; his last trick must be what it says.
// usage: node tools/dueltest.node.mjs [sheet]      (sheet: also draws the fights from above, shots/duels.png)
import { setup, step, pilot, seed, ground } from './pilotwatch.node.mjs';
import { PARTS, ENDS } from '../src/duels.js';
import { TRICKS } from '../src/pilots.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const CRAFT = ['sf26', 'vg31', 'dl9'];
function duel(level, i, dice, more = {}, how = 'fight', most = 300) {
  const F = setup(level), c = F.combat; seed(dice);          // (after the setup: every mesh the fight builds throws the dice for its name, so a new one changed every duel)
  const e = c.spawnAce({ name: 'Test Ace', aircraft: CRAFT[i % 3], paint: '#802030', trick: TRICKS[i % 3], last: ENDS[i % 3], skill: 3, ...more });
  const out = { e, F, A: e.ace, low: 1e9, near: 1e9, lowest: [], tail: 0, secs: 0 };
  while (e.alive && F.now < most) { pilot(F, how); step(F); out.secs = F.now; if (e.mv === 'deck') out.low = Math.min(out.low, e.pos.y - Math.max(0, ground(e.pos.x, e.pos.z))); if (e.mv === 'headon') out.near = Math.min(out.near, e.dist); }
  out.news = c.news; out.phases = c.news.filter(x => x[0] === 'ace:phase').map(x => x[2]); out.hits = c.news.filter(x => x[0] === 'hit').length; out.lost = c.player.losses;
  return out;
}
{ // what comes in
  const F = setup('normal'), c = F.combat, e = c.spawnAce({ name: 'Corvin Hale', aircraft: 'vg31', paint: '#802030', trick: 'cut', last: 'deck', skill: 5, armour: 400, voice: { hi: 1 }, bearing: 0, distance: 5000 });
  check('he comes as asked', e.k.name === 'Corvin Hale' && e.k.tag === 'CORVIN HALE' && e.maxHp === 400 && e.aircraft === 'vg31' && e.trick === 'cut' && e.ace.last === 'deck' && e.ace.voice.hi === 1 && Math.abs(e.pos.distanceTo(F.flight.pos) - 5000) < 700 && c.alive === 1);
  check('his numbers are his own', e.k !== (c.spawn(1, { kind: 'ace' })[0]).k);
  const was = e.hp; c._hitEnemy(e, 9999, 'missile');
  check('one great hit cannot skip a part of the fight', e.alive && e.hp < was && e.hp >= e.maxHp * PARTS[1] - 2, `${was} to ${e.hp}`);
  c._clear(e); check('nothing of his is left in the pool', !e.ace && !e.craft && !e.anchors && !e.force);
}
for (const level of ['easy', 'normal', 'hard']) {
  const R = []; for (let i = 0; i < 6; i++) R.push(duel(level, i, 300 + i * 7));
  const m = R.reduce((a, r) => a + r.secs, 0) / R.length;
  check(`${level}: every duel is won in time, in three parts`, R.every(r => !r.e.alive && r.phases.join() === '1,2,3'), `${R.map(r => Math.round(r.secs)).join(' ')} s, hits taken ${R.map(r => r.hits).join(' ')}, lost ${R.map(r => r.lost).join(' ')}`);
  check(`${level}: not over at once`, m > 25, `${m.toFixed(0)} s on average`);
  const last = R.map(r => r.news.filter(x => x[0] === 'enemyMove' && ENDS.includes(x[2])).map(x => x[2]).join());
  check(`${level}: each has his last trick once`, last.every((l, i) => l === ENDS[i % 3]), last.join(' '));
  check(`${level}: on the deck he is low, and in one piece`, R.filter(r => r.low < 1e9).every(r => r.low > 40 && r.low < 900), R.map(r => (r.low < 1e9 ? Math.round(r.low) : '-')).join(' '));
  check(`${level}: 'ace:down' with the time`, R.every(r => r.news.some(x => x[0] === 'ace:down' && x[2] > 5)));
}
{ // skill, and flares that run out
  const weak = [], good = []; for (let i = 0; i < 5; i++) { weak.push(duel('normal', i, 500 + i, { skill: 1 }).secs); good.push(duel('normal', i, 500 + i, { skill: 5 }).secs); }
  const sum = a => a.reduce((x, y) => x + y, 0) / a.length;
  check('a better ace lasts longer', sum(good) > sum(weak), `${sum(weak).toFixed(0)} s and ${sum(good).toFixed(0)} s`);
  const r = duel('normal', 1, 77, { flares: 1, armour: 900 }), f = r.news.filter(x => x[0] === 'ace:flares');
  check('his flares are counted and run out', f.length === 1 && f[0][2] === 0 && r.e.k.spoof === 0, f.map(x => x[2]).join(' '));
  const h = duel('hard', 0, 81, { skill: 5 }, 'cruise', 90);
  check('left alone, he makes himself felt', h.news.filter(x => x[0] === 'threat' && x[1]).length >= 6, `locked on ${h.news.filter(x => x[0] === 'threat' && x[1]).length} times, ${h.hits} hits in 90 s, lost ${h.lost}`);
}
{ // with a wingman about, he still wants the player
  seed(12); const F = setup('normal'), c = F.combat; c.spawnFriends(2, { aircraft: 'sf26' }); const e = c.spawnAce({ skill: 4, distance: 3500, armour: 2000 }); let off = 0;
  for (let i = 0; i < 60 * 30 && e.alive; i++) { pilot(F, 'cruise'); step(F); if (e.prey) off++; }
  check('with a wingman about he is still after the player', off === 0);
}
{ // round 12: followed by a pilot who sits behind him and never shoots, each of the rivals finds an answer, his own, and gets his shots; and none is over in a moment
  const { duel: rival } = await import('./rivalwatch.node.mjs'), { RIVALS } = await import('../src/mission-rivals.js');
  const want = { 'Magpie': 'over', 'Tollgate': 'toll', 'Wren': 'low', 'Lamplighter': 'stop', 'Daybreak': 'sun', 'Old Seven': 'cloud' };
  for (const r of RIVALS) {
    const A = [0, 1].map(i => rival(r, 'normal', 'behind', 700 + i * 31, 80)), did = A.flatMap(x => x.F.combat.news.filter(n => n[0] === 'ace:answer').map(n => n[2])), shots = A.reduce((a, x) => a + x.shots, 0), gun = A.reduce((a, x) => a + x.gun, 0);
    check(`${r.name}: his answer to being followed is his own, and he gets a shot`, did.length > 1 && did.every(d => d === want[r.name]) && shots + (gun > 1 ? 1 : 0) >= 2, `${did.length} times '${did[0]}', ${shots} missiles, ${gun} gun hits in ${Math.round(A[0].secs + A[1].secs)} s`);
  }
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
