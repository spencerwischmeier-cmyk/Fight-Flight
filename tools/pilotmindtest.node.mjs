// Checks how hurt jets fly (src/wounded.js), two aces who work together (src/pairs.js), clouds, the sun and the bombers' box
// (src/cover.js, src/big-foes.js), in plain Node. usage: node tools/pilotmindtest.node.mjs
import { setup, step, pilot, seed } from './pilotwatch.node.mjs';
import { HURT, MIND, AWAY, goHome, spite } from '../src/wounded.js';
import { KINDS } from '../src/weapon-data.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const dt = 1 / 60, fly = (F, secs, how = 'cruise', each) => { for (let i = 0; i < secs * 60; i++) { pilot(F, how); step(F); if (each?.(i) === false) break; } };
const news = (F, name) => F.combat.news.filter(x => x[0] === name);
const wound = (c, e, share) => { const hurt = e.hp - e.maxHp * share; c._hitEnemy(e, hurt, 'gun'); };

{ // 1. the same jet whole and at each stage: how fast, and how hard it can turn
  const at = [];
  for (const left of [1, 0.6, 0.45, 0.2]) {
    let v = 0, n = 0; const w = [];
    for (let k = 0; k < 14; k++) {
      seed(60 + k); const F = setup('normal'), c = F.combat, [e] = c.spawn(1, { distance: 3000, hold: 99 });
      const was = Math.random; if (left < 1) { Math.random = () => 0.99; wound(c, e, left); c.update(dt, F.inp, F.now); Math.random = was; }          // (0.99: he fights on)
      let y = Math.atan2(e.fwd.z, e.fwd.x);
      fly(F, 25, 'cruise', i => { const z = Math.atan2(e.fwd.z, e.fwd.x), d = Math.atan2(Math.sin(z - y), Math.cos(z - y)); y = z; if (!e.alive) return false; if (i > 300) { v += e.speed; w.push(Math.abs(d) / dt); n++; } });
    }
    w.sort((a, b) => b - a); w.length = Math.max(1, w.length / 5 | 0);          // (how hard it CAN turn: the hardest fifth of its flying. The mean of all of it goes by what it had to do, and came out either way with other dice)
    at.push([v / n, w.reduce((a, b) => a + b, 0) / w.length * 57.3]);
  }
  check('the worse it is hurt the slower it flies', at[0][0] > at[2][0] + 8 && at[2][0] > at[3][0] + 6, at.map(a => a[0].toFixed(0)).join(' ') + ' m/s');
  check('and the wider it turns', at[0][1] > at[2][1] * 1.05 && at[2][1] > at[3][1] * 1.1, at.map(a => a[1].toFixed(1)).join(' ') + ' deg/s');
}
{ // 2. free flight: some run; they get low, get away, and pay half; a mission's never leave
  let homes = 0, rams = 0, on = 0, N = 60;
  for (let k = 0; k < N; k++) { seed(700 + k); const F = setup('normal'), c = F.combat; c.enabled = true; c.waveTimer = 1e9; const [e] = c.spawn(1, { distance: 2500 }); wound(c, e, 0.4); step(F); if (e.mood === 'home') homes++; else if (e.mood === 'spite') rams++; else on++; }
  check('at black smoke some run, a few ram, the rest fight on', homes > N * 0.3 && homes < N * 0.7 && rams > 0 && rams < N * 0.3 && on > N * 0.15, `${homes} run, ${rams} ram, ${on} fight on`);
  let left = 0; for (const level of ['easy', 'normal', 'hard']) for (let k = 0; k < 40; k++) { seed(900 + k); const F = setup(level), c = F.combat, [e] = c.spawn(1, { distance: 2500 }); wound(c, e, 0.4); step(F); if (e.mood === 'home') left++; }
  check('sent by a mission, none leaves', left === 0);
  seed(5); const F = setup('normal'), c = F.combat; c.enabled = true; c.waveTimer = 1e9; const [e, o] = c.spawn(2, { distance: 2500 }), was = c.player.score;
  wound(c, e, 0.4); step(F); if (e.mood !== 'home') { e.mood = ''; goHome(c, e); }
  check('a friend comes to cover him', news(F, 'enemy:cover').length === 1 && news(F, 'enemy:cover')[0][1] === o && o.way === 'press');
  check('the box round him says so, and only his', e.k.tag === 'RUNNING' && KINDS.fighter.tag === '');
  let low = 1e9; c._kill(o, 'gun'); const mid = c.player.score;
  fly(F, 90, 'cruise', () => { if (e.alive) low = Math.min(low, e.pos.y); return e.alive; });
  const d = news(F, 'driven');
  check('left to go he gets away: driven off, for half his points', d.length === 1 && d[0][2] === 50 && c.player.score - mid === 50 && c.alive === 0, `after ${F.now.toFixed(0)} s, ${was} to ${c.player.score}`);
  check('he went low', low < 1000 && low > 60, `${low.toFixed(0)} m`);
  check('and the wave is over', news(F, 'clear').length === 1 && c.waveTimer <= 6 && !e.mood && e.low === null);
  // chased, he can be caught
  seed(6); const G = setup('normal'), g = G.combat; g.enabled = true; g.waveTimer = 1e9; const [r] = g.spawn(1, { distance: 2200 }); wound(g, r, 0.4); step(G); r.mood = ''; goHome(g, r); g.target = r;
  fly(G, 60, 'fight', () => r.alive); check('chased, he can be finished', news(G, 'kill').length === 1 && !news(G, 'driven').length, `${G.now.toFixed(0)} s`);
}
{ // 3. a ram: it is announced, it hits a pilot who does nothing, and a hard turn is an answer
  const run = (how, k) => { let near = 1e9; seed(40 + k); const F = setup('normal'), c = F.combat, [e] = c.spawn(1, { distance: 3200, bearing: 0, hold: 99 }); wound(c, e, 0.45); step(F); e.mood = ''; spite(c, e);
    let t = 0; for (let i = 0; i < 16 * 60 && e.alive && e.mood === 'spite'; i++) { F.inp.x = F.inp.y = 0; if (how === 'turn' && e.dist < 1500 && t < 3) { F.inp.y = 1; F.inp.x = 0.6; t += dt; } step(F); near = Math.min(near, e.pos.distanceTo(F.flight.pos)); } return { hit: news(F, 'hit').length, said: news(F, 'enemy:spite').length, near }; };
  const still = [0, 1, 2, 3, 4, 5].map(k => run('still', k)), turn = [0, 1, 2, 3, 4, 5].map(k => run('turn', k));
  check('a ram is announced', still.every(r => r.said >= 1));
  check('it is a real one: flying straight on is dangerous', still.filter(r => r.hit).length >= 3, still.map(r => r.near.toFixed(0)).join(' ') + ' m');
  check('a hard turn is an answer', turn.every(r => !r.hit), turn.map(r => r.near.toFixed(0)).join(' ') + ' m');
}
{ // 4. two who work together
  seed(11); const F = setup('normal'), c = F.combat, two = c.spawnPair({ first: { name: 'Ash', aircraft: 'sf26', alone: 'cold' }, second: { name: 'Rowan', aircraft: 'vg31' }, distance: 5000, hold: 1 }), [a, b] = two;
  check('two come, each the other\'s partner', two.length === 2 && a.mate === b && b.mate === a && a.ace.name === 'Ash' && b.ace.name === 'Rowan' && a.maxHp === 280);
  let ahead = 0, side = 0, n = 0, m = 0;
  fly(F, 70, 'cruise', () => { for (const e of two) if (e.role) { const P = c.player, x = (e.pos.x - P.pos.x) * P.fwd.x + (e.pos.y - P.pos.y) * P.fwd.y + (e.pos.z - P.pos.z) * P.fwd.z; if (e.role === 'draw') { n++; if (x > 0) ahead++; } else { m++; if (x < 0.8 * e.dist) side++; } } });
  check('one is in front of the player, the other is not', n > 1000 && ahead / n > 0.35 && side / m > 0.6, `${Math.round(ahead / n * 100)}% and ${Math.round(side / m * 100)}%`);
  check('it says which side it comes from, and they change over', news(F, 'pair:hunt').length > 2 && news(F, 'pair:swap').length > 1 && news(F, 'pair:hunt').every(x => x[3] === 'left' || x[3] === 'right'), `${news(F, 'pair:hunt').length} and ${news(F, 'pair:swap').length} times; ${news(F, 'threat').filter(x => x[1]).length} locks`);
  const turn = b.turn; a.hp = 1; a.ace.phase = 3; c._hitEnemy(a, 50, 'gun'); fly(F, 1);
  const al = news(F, 'pair:alone');
  check('one down: the other changes', al.length === 1 && al[0][1] === b && al[0][2] === a && al[0][3] === 'fury' && b.turn > turn && !b.role);
  let w = 0; for (let k = 0; k < 4; k++) { seed(80 + k); const G = setup('normal'); G.combat.spawn(2, { kind: 'ace', distance: 5000 }); fly(G, 30); w += news(G, 'pair:hunt').length ? 1 : 0; } check('two plain aces do it too', w === 4, `${w} of 4`);
  const one = setup('normal').combat.spawnAce({ name: 'Solo', pair: true }); check('spawnAce({ pair: true }) returns the first of two', one.ace.name === 'Solo' && one.mate?.ace?.name === 'Solo Two');
}
{ // 5. a cloud: hunted, he gets into it and comes out elsewhere
  let into = 0, hid = 0, tries = 0;
  for (let k = 0; k < 8; k++) {
    seed(120 + k); const F = setup('hard'), c = F.combat, W = c.world; F.flight.pos.y = 3000;
    const X = F.flight.pos.x, Z = F.flight.pos.z, blob = (x, y, z) => (Math.hypot(((x - X) % 5000 + 7500) % 5000 - 2500 - 1500, (y - 3000) * 1.4, ((z - Z) % 5000 + 7500) % 5000 - 2500) < 900 ? 0.8 : 0);          // (a cloud every five kilometres)
    W.cloudAt = blob; W.cloudBetween = (a, b) => { let t = 0; const d = a.distanceTo(b), n = Math.ceil(d / 75); for (let i = 0; i < n; i++) { const s = (i + 0.5) / n; t += blob(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, a.z + (b.z - a.z) * s) * 0.05 * d / n; } return t; };
    const [e] = c.spawn(1, { distance: 1500 }); e.fwd.set(0, 0, -1); e.mvWait = 0; e.hp = e.maxHp = 9999; let was = false;
    fly(F, 40, 'fight', () => { c.player.ammo = 0; if (e.mv === 'cloud' && !was) tries++; was = e.mv === 'cloud'; if (blob(e.pos.x, e.pos.y, e.pos.z) > 0 && e.mv === 'cloud') into++; if (c.targetHidden) hid++; });
  }
  check('chased near a cloud, he makes for it, and it hides him', tries > 3 && into > 100 && hid > 60, `${tries} times, ${(into / 60).toFixed(0)} s inside, hidden ${(hid / 60).toFixed(0)} s`);
}
{ // 6. out of the sun, when there is one
  let n = 0, up = 0, seen = 0; for (let k = 0; k < 14; k++) { seed(150 + k); const F = setup('normal'), c = F.combat; c.sunny = k < 5; c.spawn(4, { distance: 4500 }); fly(F, 60); const s = news(F, 'enemy:sun'); if (k < 5) n += s.length; else seen = s.length; for (const e of c.enemies) if (e.gate === 6) up++; }
  check('some come down out of the sun, and only when there is one', n >= 4 && seen === 0, `${n} times in five minutes`);
}
{ // 7. bombers in their box
  seed(9); const F = setup('normal'), c = F.combat, B = c.spawn(4, { kind: 'heavy', distance: 6000 }); fly(F, 20);
  const span = Math.max(...B.map(a => Math.max(...B.map(b => a.pos.distanceTo(b.pos))))), least = Math.min(...B.flatMap((a, i) => B.slice(i + 1).map(b => a.pos.distanceTo(b.pos))));
  check('they keep a tight box and do not touch', span < 750 && least > 110, `${least.toFixed(0)} to ${span.toFixed(0)} m`);
  wound(c, B[2], 0.45); fly(F, 25); const lag = (B[0].pos.x - B[2].pos.x) * B[0].fwd.x + (B[0].pos.z - B[2].pos.z) * B[0].fwd.z;
  check('one badly hurt falls behind', lag > 600, `${lag.toFixed(0)} m`);
  c._kill(B[0], 'gun'); fly(F, 12); check('its leader down, the next leads', B[1].alive && B[1].pos.distanceTo(B[3].pos) < 700, `${B[1].pos.distanceTo(B[3].pos).toFixed(0)} m`);
  // behind one of them: how many fire
  const shots = n => { seed(21); const G = setup('normal'), g = G.combat, H = g.spawn(n, { kind: 'heavy', distance: 4000 }); let r = 0; const f = g._foeRound; g._foeRound = function (...a) { r++; return f.apply(this, a); };
    for (let i = 0; i < 20 * 60; i++) { const e = H[0]; G.flight.pos.copy(e.pos).addScaledVector(e.fwd, -650); G.flight.speed = e.speed; G.flight.quat.copy(e.quat); g.player.damage = 0; step(G); } return r; };
  const a1 = shots(1), a3 = shots(3); check('their gunners cover each other', a3 > a1 * 1.6, `${a1} rounds from one, ${a3} from three`);
}
console.log(fails ? `${fails} checks FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
