// The Fences' law (src/fence.js) by itself, in plain Node: who flies level is hit and at last down, who climbs and dives is scratched at most, who is low or high is left alone, a blind stretch is quiet, ours hits who follows.   node tools/act8fence.node.mjs
import { Fence, LAW, pickOf } from '../src/fence.js'; import { FENCES } from '../src/areas/charter-plan.js';
let fails = 0; const check = (n, ok, x = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const V = (x, y, z) => ({ x, y, z }), HIT = { easy: 0.65, normal: 1, hard: 1.5 };
function fresh(level, at, data = { stretches: 'first' }) {
  let n = 9; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const o = { hurt: 0, said: [], P: { pos: V(at[0] + 32768, at[1], at[2] + 32768), vel: V(0, 0, 0), dead: false, invuln: 0 } }; o.C = { player: o.P, enemies: [], ground: () => 40, level: { hit: HIT[level], armour: 1 }, up: { hit: 1 }, _hurt(a) { o.hurt += Math.max(1, Math.round(a)); if (o.hurt >= 100) o.P.dead = true; }, _hitEnemy(e, d) { e.hp -= d; if (e.hp <= 0) e.alive = false; } };
  o.J = { C: o.C, level, tell: { toast: t => o.said.push(t) } }; o.F = new Fence(o.J, data); return o;
}
// how: height over time; he flies on the spot of the belt (its middle, no speed along the ground: they aim ahead of him, and the test does not fly him there), so that only the height counts
function run(o, secs, how, each = null) { let t = 0; const y0 = o.P.pos.y; for (let i = 0; i < secs * 60 && !o.P.dead; i++) { t += 1 / 60; const y = how(t, y0); o.P.vel.y = (y - o.P.pos.y) * 60; o.P.pos.y = y; o.F.update(1 / 60); each?.(t); } return t; }
const mid = FENCES[13], level = (t, y) => y, wave = (h, T) => (t, y) => y + h * Math.sin(t / T * 6.283), at = [mid.x, 700, mid.z];
for (const lv of ['easy', 'normal', 'hard']) {
  { const o = fresh(lv, at), t = run(o, 60, level); check(`${lv}: flying level ends badly, not at once`, o.P.dead && t > 11, `after ${t.toFixed(0)} s; said: ${o.said.join(' | ')}`); }
  { const o = fresh(lv, at); run(o, 23, level); console.log(`     ${lv}: once across, level all the way: ${o.hurt} of 100, ${o.F.fired} bursts`); }
  { const o = fresh(lv, at); run(o, 60, wave(160, 9)); check(`${lv}: up and down by 160 m in nine seconds, a minute long`, o.hurt < 30, `${o.hurt} of 100, hits ${o.F.hits}`); }
  { const o = fresh(lv, at); run(o, 60, wave(100, 12)); console.log(`     ${lv}: a lazy one, 100 m in twelve seconds: ${o.hurt} of 100 in a minute`); }
}
{ const o = fresh('normal', [mid.x, 110, mid.z]); run(o, 40, level); check('over the treetops nobody hits him', o.hurt === 0 && !o.F.seen, o.hurt); }
{ const o = fresh('normal', [mid.x, 4700, mid.z]); run(o, 40, level); check('nor over 4,500 m', o.hurt === 0); }
{ const o = fresh('normal', [mid.x - 9000, 700, mid.z]); run(o, 30, level); check('far away it is quiet', o.F.fired === 0); }
{ const o = fresh('normal', at, { stretches: [13] }); for (const q of o.F._find(13)) q.dead = true; run(o, 30, level); check('blind it is quiet', o.F.fired === 0 && o.F.blind(13)); }
{ const o = fresh('normal', at, { stretches: 'first', hold: true }); run(o, 30, level); check('told to hold it aims and does not shoot', o.F.fired === 0 && o.F.guns > 0); }
{ const o = fresh('normal', at, { stretches: 'first', side: 'ours' }), e = { alive: true, hp: 100, maxHp: 100, pos: V(at[0] + 32768 - 700, 700, at[2] + 32768), vel: V(0, 0, 0) }, g = { ...e, pos: V(at[0] + 32768 - 700, 1300, at[2] + 32768) }; o.C.enemies.push(e, g); let when = 0; run(o, 30, level, t => { if (!e.alive && !when) when = t; }); check('ours: who follows at his height goes down, who does not stays up', !e.alive && g.alive && o.hurt === 0, `after ${when.toFixed(1)} s`); }
{ const o = fresh('normal', at); o.F.quiet('first'); check('quiet for good', pickOf('first').every(id => o.F.blind(id)) && !o.F.awake.size); const k = o.F.keep(), p = fresh('normal', at); p.F.take(JSON.parse(JSON.stringify(k))); check('and a checkpoint keeps it', p.F.dark.size === o.F.dark.size && !p.F.awake.size); }
void LAW; console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0);
