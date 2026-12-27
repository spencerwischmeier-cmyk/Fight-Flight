// Free flight between its waves (src/calls.js) in plain Node: each call flown by a stand-in pilot, the choice of two, the bonus, and whole flights.
// usage: node tools/callstest.node.mjs [tune]
import { setup, step, pilot, seed, ground } from './pilotwatch.node.mjs';
import { Calls, CALLS, PAID, LINES, TOWNS, GREAT } from '../src/calls.js';
import { TOWNS as DRAWN } from '../src/town.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, tune = process.argv[2] === 'tune';
const deg = r => Math.round(r * 57.3);
function flight(dice, { best = 5, at = [3000, 2400, 9000], level = 'normal', call = '0', base = null } = {}) {
  seed(dice); const F = setup(level, at), c = F.combat, kept = { 'free-best': String(best), 'free-call': call };
  F.kept = kept; F.marks = null; F.lines = [];
  const K = c.calls = F.calls = new Calls(c, { store: { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v; } }, marks: l => { F.marks = l; }, say: k => F.lines.push(k), base: () => base, news: (...a) => c.news.push(a) });
  const was = c.onEvent; c.onEvent = (n, a, b, d) => { was(n, a, b, d); if (n === 'through' || n === 'driven') K.gone(a); };
  try { c._friendKind('transport'); } catch (e) { c.friendMesh.transport = null; }
  c.wave = 0; c.waveTimer = 3.5; c.enabled = true; c.toasts = []; return F;
}
const news = (F, name) => F.combat.news.filter(x => x[0] === name);
// (one who knows what the display says to him: down to the water behind it)
const low = F => { pilot(F, 'fight'); const t = F.combat.target, f = F.flight; if (!t || t.kind !== 'skimmer' || F.combat.missiles.some(m => m.alive && m.target?.isPlayer)) return; const d = t.pos.distanceTo(f.pos), want = t.pos.y + Math.min(240, 110 + d * 0.05), dy = want - f.pos.y; F.inp.y = Math.max(-0.7, Math.min(1, (Math.asin(Math.max(-0.45, Math.min(0.45, dy / 500))) - Math.asin(f.forward.y)) * 3)); F.inp.gun = false; F.inp.boost = d > 1500 ? 1 : 0; F.inp.brake = d < 800 ? 1 : 0; };
const go = (F, secs, how = 'fight', each) => { for (let i = 0; i < secs * 60; i++) { if (typeof how === 'function') how(F); else pilot(F, how); step(F); if (each?.(i) === false) return i / 60; } return secs; };

// ---- the first second, and each kind flown to its end
const AT = { swarm: [34149, 2000, 42500], skim: [3000, 900, 9000] };          // (a swarm is for a town: from twelve kilometres south of one)
check('the towns are where they are drawn', TOWNS.every((t, i) => t.name === DRAWN[i].name && t.x === DRAWN[i].x && t.z === DRAWN[i].z) && TOWNS.length === DRAWN.length);
check('every kind has its mark, its pay and its words', Object.values(CALLS).every(k => k.mark && k.pay > 0) && Object.values(LINES).every(t => t.length < 100));
for (const kind of Object.keys(CALLS)) {
  const sum = { n: 0, done: 0, secs: 0, near: 0, off: 0, hurt: 0, lost: 0, pot: 0, bad: 0, low: 0 }, runs = 8;
  for (let k = 0; k < runs; k++) {
    const F = flight(40 + k, { base: { x: 3000, z: -5000 }, at: AT[kind] }), c = F.combat, K = F.calls; c.wave = kind === 'ships' ? 2 : 0; K.n = 1; K.asked = c.wave;
    K.start(kind, K._ahead(), k % 2 === 1); const one = kind === 'lift' ? K.prey[0] : K.foes[0]; if (!one || K.kind !== kind) { sum.bad++; continue; }
    const d = one.pos.clone().sub(F.flight.pos); sum.near += d.length(); sum.off = Math.max(sum.off, deg(d.angleTo(F.flight.forward)));
    if (kind === 'pair' && !(K.prey.length === 2 && K.prey.every(f => f.alive))) sum.bad++;
    for (const e of K.foes) if (!e.ship && kind !== 'skim' && e.pos.y < ground(e.pos.x, e.pos.z) + 20) sum.low++;
    sum.secs += go(F, 150, kind === 'skim' ? low : 'fight', () => K.busy); sum.n++;
    const end = news(F, 'call').at(-1); if (end[2] === 'done') sum.done++; sum.pot += K.pot; sum.hurt += c.player.damage; sum.lost += c.player.losses;
    if (tune) console.log('  ', kind, k, F.now.toFixed(0) + ' s', end.join(' '), c.toasts.slice(-3).join(' | '));
  }
  check(`${kind}: there at once in front of him`, sum.off < 40 && sum.near / sum.n < (kind === 'ships' ? 8500 : 4800) && !sum.bad && !sum.low, `${(sum.near / sum.n / 1000).toFixed(1)} km, ${sum.off} degrees off the nose at most`);
  check(`${kind}: a poor pilot answers most of them, and in good time`, sum.done >= runs * 0.6 && sum.secs / sum.n < 100 && sum.lost <= 1, `${sum.done} of ${sum.n}, ${(sum.secs / sum.n).toFixed(0)} s, bonus ${(sum.pot / sum.n).toFixed(0)}, damage ${(sum.hurt / sum.n).toFixed(0)}, shot down ${sum.lost}`);
}
// a low run past the ships; and a bomber on its way in as he takes off
{ const F = flight(7), K = F.calls, c = F.combat; c.wave = 2; K.n = 1; K.asked = 2; K.start('ships', K._ahead()); const s = K.foes[0]; F.flight.pos.set(s.pos.x + 150, 60, s.pos.z + 40); F.flight.speed = 260; step(F); const a = K.pot; step(F);
  check('low right past a ship pays, once', a === 60 && K.pot === 60);
  const G = flight(8, { base: { x: 3000, z: 9000 } }), Q = G.calls; Q.n = 1; Q.start('raider', Q._ahead()); const e = Q.foes[0], d = Math.hypot(e.gx - 3000, e.gz - 9000), ahead = e.pos.clone().sub(G.flight.pos).normalize().dot(G.flight.forward);
  check('just off the runway, the bomber is ahead and coming in', Q.home && d < 1 && ahead > 0.95 && e.fwd.dot(G.flight.forward) < -0.9 && G.marks?.[0]?.word === 'AIRFIELD', `${(e.dist / 1000 || e.pos.distanceTo(G.flight.pos) / 1000).toFixed(1)} km`); }
{ const F = flight(8, { base: { x: 3000, z: 9000 } }), Q = F.calls; Q.n = 1; Q.start('raider', Q._ahead()); const e = Q.foes[0]; go(F, 3, 'cruise'); const tag = e.k.tag; F.flight.pos.set(9000, 2000, 9000); let blasts = 0; const G = F.combat.groundBlast.bind(F.combat); F.combat.groundBlast = (...a) => { blasts++; G(...a); }; go(F, 60, 'cruise', () => Q.busy || Q.bombs > 0);
  check('by its box, how long there is; and if it gets there, it does what it came for', /^BOMBER 0:3\d$/.test(tag) && news(F, 'call').at(-1)[2] === 'lost' && blasts === 6, `${tag}, ${blasts} blasts`); }
// a transport nobody looks after; a swarm nobody stops; a great ship that goes by
{ let lost = 0, secs = 0; for (let k = 0; k < 5; k++) { const F = flight(60 + k), K = F.calls, c = F.combat; K.n = 1; K.start('lift', K._ahead()); const f = K.prey[0]; secs += go(F, 90, 'cruise', () => K.busy); if (news(F, 'call').at(-1)[2] === 'lost') lost++; go(F, 2, 'cruise'); if (f.pilot || f.name === 'Transport') lost = -9; }
  check('the transport left to itself is lost, four times in five at least', lost >= 4, `${lost} of 5, ${(secs / 5).toFixed(0)} s`);
  const F = flight(61, { base: { x: 3000, z: 0 } }), K = F.calls, c = F.combat; K.n = 1; K.start('lift', K._ahead()); const f = K.prey[0], G0 = K.load; let least = 1e9, top = 0; go(F, 80, 'fight', () => { if (K.busy && f.alive) { const g = ground(f.pos.x, f.pos.z); least = Math.min(least, f.pos.y - Math.max(0, g)); top = Math.max(top, f.pos.y); } return K.busy; });
  check('and with him it comes in, never into a hill, then flies on out of sight and is a friend like any other again', news(F, 'call').at(-1)[2] === 'done' && K.home && least > 120 && !(go(F, 60, 'cruise', () => !!K.gone1), K.gone1) && !f.pilot && f.name !== 'Transport', `${least.toFixed(0)} m clear at the least, ${top.toFixed(0)} m at the most`); }
{ const F = flight(62, { at: AT.swarm }), K = F.calls, c = F.combat; K.n = 1; K.start('swarm', K._ahead()); const n = K.foes.length; F.flight.pos.set(34149, 2600, 34500); let shots = 0, blasts = 0; const G = c.groundBlast.bind(c); c.groundBlast = (...a) => { blasts++; G(...a); };
  const secs = go(F, 100, 'cruise', () => { shots += c.missiles.filter(m => m.alive && !m.mine).length; return K.busy; }); check('a swarm turns for nobody, shoots at nobody, and strikes the town', n >= 8 && !shots && blasts === n && news(F, 'call').at(-1)[2] === 'lost' && c.alive === 0 && F.marks === null && secs > 30 && secs < 70, `${n} drones, ${blasts} blasts, ${secs.toFixed(0)} s`); }
{ const F = flight(63), K = F.calls, c = F.combat, S = c.fortress; K.n = 1; c.wave = 3; c.waveTimer = 0; K.asked = 0; K.time = GREAT.after + 1; go(F, 0.1, 'cruise'); const on = K.kind === 'crossing' && S.busy && c.wave === 3; let shots = 0;
  go(F, 12, 'cruise', () => { shots += c.missiles.filter(m => m.alive && !m.mine).length + c.tracers.items.filter(t => t.alive && t.foe).length; }); const quiet = !shots && !S.hot; const d = S.dist;
  for (const i of [0, 3, 5]) c._hitEnemy(S.slots[i], 9999); const secs = go(F, 200, 'cruise', () => K.busy); const end = news(F, 'call').at(-1);
  check('about minute seven, once: a great ship on its way past, quiet till he troubles it; each part pays; and it goes', on && quiet && end[1] === 'crossing' && end[2] === 'done' && !S.busy && S.wakes === undefined && K.pot >= 120 && K.great && secs < 190, `${(d / 1000).toFixed(1)} km off after twelve seconds, gone in ${(secs + 12).toFixed(0)} s, bonus ${K.pot}`);
  c.wave = 9; c.waveTimer = 0; K.phase = ''; K.asked = 9; for (let i = 0; i < 5 && !S.busy; i++) step(F); const gone = S.slots.map((s, i) => (s.alive || i === S.S.core ? -1 : i)).filter(i => i >= 0).join(); check('and when it comes for him at wave ten it is without them', c.wave === 10 && gone === '0,3,5' && !K.torn.length, `parts ${gone} missing`); }
// left alone
{ const out = {}; for (const kind of ['raider', 'courier', 'duel', 'ships', 'pair']) { const F = flight(7), K = F.calls; if (kind === 'ships') F.combat.wave = 2; K.n = 1; K.asked = F.combat.wave; K.start(kind, K._ahead()); out[kind] = [go(F, 160, 'cruise', () => K.busy).toFixed(0), news(F, 'call').at(-1)[2], K.pot, F.combat.alive]; }
  check('nobody takes them: they end by themselves and pay nothing', ['raider', 'courier', 'ships'].every(k => out[k][1] === 'lost' && out[k][2] === 0) && (out.duel[1] === 'gone' || out.duel[1] === 'met') && +out.raider[0] < 90, JSON.stringify(out)); }
{ const F = flight(7), K = F.calls, c = F.combat; K.n = 1; K.start('pair', K._ahead()); go(F, 2, 'cruise'); for (const f of K.prey) c._hitFriend(f, 999); go(F, 0.1, 'cruise'); const lost = news(F, 'call').at(-1)[2], left = c.alive; go(F, 90, 'fight', () => c.alive > 0);
  check('both friends lost: said, nothing paid, and the wave comes when those who did it are down', lost === 'lost' && !K.pot && left >= 2 && c.alive === 0 && c.toasts.includes('Sky clear'), c.toasts.slice(-1)[0]); }
{ const F = flight(9), K = F.calls, c = F.combat; K.n = 1; K.start('duel', K._ahead()); const e = K.foes[0]; let shots = 0; go(F, 12, 'cruise', () => { shots += c.missiles.filter(m => m.alive && !m.mine).length; }); const still = !shots && news(F, 'call').every(x => x[2] !== 'met');
  go(F, 14, G => { pilot(G, 'cruise'); G.inp.x = 1; }, () => K.busy); const left = !K.busy; go(F, 40, 'cruise', () => !!K.going);
  check('the duel is his to refuse: no shot is fired, he goes, and nothing is paid or lost', still && left && !e.alive && !K.pot && !news(F, 'kill').length && !news(F, 'driven').length, `${news(F, 'call').map(x => x[2]).join(' ')}`); }

{ const F = flight(9), K = F.calls; K.n = 1; K.start('duel', K._ahead()); const who = K.who; go(F, 60, G => { pilot(G, 'cruise'); G.inp.x = 1; }, () => K.busy); K.kind = 'x'; K.start('duel', K._ahead(), true); const a = K.who, back = K.back, s = K.foes[0].ace.skill; K._done(true, ''); K.start('duel', K._ahead(), true);
  check('he who was refused is the next to come, and better; and then another', a === who && back && K.who !== undefined && !K.back && K.foes[0].ace.skill < s, `${who}, ${a}, ${K.who}`); }
// ---- the first of each flight is another one; somebody new gets the bomber, alone
{ const kinds = []; let call = '0'; for (let i = 0; i < 4; i++) { const F = flight(20 + i, { call }); step(F); kinds.push(F.calls.kind); call = F.kept['free-call']; } check('four flights begin in four ways', new Set(kinds).size === 4, kinds.join(', '));
  const F = flight(3, { best: 0, call: '1' }); step(F); check('the very first has one bomber and nobody else', F.calls.kind === 'raider' && F.combat.alive === 1); }
// ---- two at once
{ const got = []; for (const way of [1, -1]) { const F = flight(31), K = F.calls, c = F.combat; K.n = 1; c.wave = 2; c.waveTimer = 0; step(F); const two = K.two.slice(), on = K.phase === 'two' && F.marks?.length === 2 && c.alive === 0;
    const secs = go(F, 20, G => { pilot(G, 'cruise'); G.inp.x = way; G.inp.y = 0; }, () => K.phase === 'two'); got.push(on && K.phase === 'on' && K.kind === two[way > 0 ? 1 : 0], secs.toFixed(1)); }
  const F = flight(33), K = F.calls; K.n = 1; F.combat.wave = 2; F.combat.waveTimer = 0; const secs = go(F, 20, 'cruise', i => i < 2 || K.phase === 'two');
  check('two calls: he turns to the one he wants and has it; he who cannot choose gets one all the same', got[0] && got[2] && K.phase === 'on' && secs < 14, `${got.join(', ')}; flying straight on ${secs.toFixed(1)} s`); }
// ---- the bonus
{ const F = flight(5), K = F.calls, c = F.combat; K.n = 1; K.pot = 400; K.run = 4; c.player.losses = 1; step(F); check('shot down: the bonus is gone, and it says so', K.pot === 0 && K.run === 0 && c.toasts.some(t => /400 is lost/.test(t)));
  K.cleared(1); K.cleared(2); const a = K.pot; check('it grows by more each time', a === PAID.step * 3); check('the landing button says what a landing is worth', K.landing === `bonus ${Math.round(a * PAID.landed)}`, K.landing); check('a landing makes half as much again of it, and it is paid once', K.settle(true) === Math.round(a * PAID.landed) && K.settle(true) === 0); }
// ---- whole flights: the waves come as ever, nobody is stuck, the best mark is kept
{ const T = { calls: 0, done: 0, waves: 0, pot: 0, lost: 0, stuck: 0, longest: 0, quiet: 0 }, runs = tune ? 6 : 3;
  for (let k = 0; k < runs; k++) {
    const F = flight(70 + k, { best: 3, call: String(k), base: { x: 3000, z: -5000 } }), c = F.combat, K = F.calls; let empty = 0, was = '', since = 0;
    go(F, 420, 'fight', () => { const now = K.phase + K.kind + c.wave; if (now !== was) { was = now; since = 0; } since += 1 / 60; if (since > 200) T.stuck++; const b = c.alive || c.shipsAlive || c.fortress.busy || c.cruiser.busy || c.submarine.busy; empty = b ? 0 : empty + 1 / 60; if (empty > T.longest) T.at = `${k}: wave ${c.wave}, ${K.phase} ${K.kind}`; T.longest = Math.max(T.longest, empty); if (!b) T.quiet += 1 / 60; });
    const calls = news(F, 'call'); T.great = (T.great ?? 0) + (K.great ? 1 : 0); T.calls += calls.filter(x => x[2] === 'on').length; T.done += calls.filter(x => x[2] === 'done').length; T.waves += c.wave; T.pot += K.pot; T.lost += c.player.losses;
    if (k === 0) check('its best wave is kept, and he is told once when he goes further', +F.kept['free-best'] >= 4 && c.toasts.filter(t => /Further than ever/.test(t)).length === 1, `wave ${F.kept['free-best']}`);
    if (tune) console.log(c.toasts.filter(t => /Wave|Bonus|call|lost/i.test(t)).join('\n'));
  }
  check('seven minutes: waves and calls in turn, nobody stuck, no long empty sky', T.waves >= runs * 5 && T.calls >= runs * 3 && !T.stuck && T.longest < 20, JSON.stringify(T)); }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
