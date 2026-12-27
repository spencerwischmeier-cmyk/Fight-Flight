// The last half second (src/shave.js) in plain Node: a missile that loses him as it arrives goes by slowly, and is worth a little.
// usage: node tools/shavetest.node.mjs [tune]
import { setup, step, seed, pilot } from './pilotwatch.node.mjs';
import { Shave, SHAVE } from '../src/shave.js';
import { LATE, PLAYER_TARGET } from '../src/combat.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, tune = process.argv[2] === 'tune';
// one missile from `bearing` degrees off the nose, 2.6 km away, after somebody flying straight on; act(F, m) is asked every step
function one(dice, bearing, act, level = 'normal') {
  seed(dice); const F = setup(level, [3000, 3000, 9000]), c = F.combat, f = F.flight, R = { d: 1e9, slow: 1, real: 0, slowed: 0 };
  c.enabled = false; c.toasts = []; const S = c.shave = new Shave(c, { news: (...a) => c.news.push(a) });
  for (let i = 0; i < 30; i++) step(F);
  const a = bearing / 57.3, from = f.pos.clone().addScaledVector(f.forward, Math.cos(a) * 2600).addScaledVector(f.right, Math.sin(a) * 2600), m = c._launch(from, f.pos.clone().sub(from).normalize(), 500, PLAYER_TARGET, false);
  for (let i = 0; i < 900 && (m.alive || S.t < 1.2); i++) {
    act(F, m); const k = S.slow; step(F); S.step(1 / 60); R.real += 1 / 60 / k; if (k < 1) R.slowed += 1 / 60 / k; R.slow = Math.min(R.slow, S.slow);
    if (m.alive) R.d = Math.min(R.d, m.pos.distanceTo(f.pos));
    if (!m.alive && !c.shave.m && S.t > 1.2) break;
  }
  R.shave = c.news.find(n => n[0] === 'shave'); R.hurt = c.player.damage; R.flares = c.player.flares; R.told = c.toasts.filter(t => /evaded/.test(t)).length; R.evaded = c.news.filter(n => n[0] === 'evaded').length; R.most = c.up.flareCount; return R;
}
const late = at => (F, m) => { F.inp.x = F.inp.y = 0; if (m.target && m.eta < at) F.combat.flare(); };
const pull = (at, x = 0.6) => (F, m) => { const on = m.target && m.eta < at; F.inp.x = on ? x : 0; F.inp.y = on ? 1 : 0; };
if (tune) for (const [name, act] of [['flare 0.6', late(0.6)], ['flare 0.35', late(0.35)], ['flare 0.1', late(0.1)], ['flare 2', late(2)], ['pull 1.3', pull(1.3)], ['pull 1', pull(1)], ['pull 3', pull(3)]]) for (const b of [0, 60, 120, 180]) { const R = one(3, b, act); console.log(name, b, R.shave ? `${R.shave[1]} m ${R.shave[2]}` : '-', 'nearest', R.d.toFixed(0), 'hurt', R.hurt, 'slowest', R.slow.toFixed(2), R.slowed.toFixed(2) + ' s', 'flares', R.flares, '/', R.most, 'told', R.told, R.evaded); }
{ let n = 0, ok = 0, kept = 0, near = 0, slow = 0; for (let k = 0; k < 24; k++) { const R = one(k + 1, k * 15, late(0.15 + 0.022 * k)); n++; if (!R.hurt) ok++; if (R.flares === R.most) kept++; if (R.shave) near++; if (R.slow < 0.35 && R.slowed > 0.7 && R.slowed < 1.3) slow++; }
  check('a flare in the last moment never fails, from any side, and is his again', ok === n && kept >= n - 1, `${ok} of ${n} missed him, ${kept} flares kept`);
  check('it goes by him slowly, about a second of his own time, and the display has the metres', near >= n - 2 && slow >= n - 2, `${near} near, ${slow} slowed`); }
{ const R = one(5, 120, late(2.5)); check('one dropped early does as it always did: "Missile evaded", no slowing, the flare is spent', !R.hurt && !R.shave && R.told === 1 && R.evaded === 1 && R.slow === 1 && R.flares === R.most - 1); }
{ const R = one(5, 120, () => {}); check('and nothing done is a hit, at full speed', R.hurt > 0 && !R.shave && R.slow === 1); }
check('the moment is the same on both sides', SHAVE.eta === LATE);
// (joined to a game: a landing begun in the slow moment does not run slowly to its end, for nothing ticks while it is flown)
{ const { installShave } = await import('../src/shave.js'), hear = {}, F = setup('normal', [3000, 3000, 9000]), G = { combat: F.combat, mode: 'free' }, S = installShave(G, (n, f) => (hear[n] ??= []).push(f), () => {}, { label() {} });
  S.t = 0.1; const was = S.slow; for (const f of hear['landing:begin'] ?? []) f(); check('a landing begun in that moment is flown at full speed', was < 0.5 && S.slow === 1); }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
