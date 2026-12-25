// The small talk on the radio (src/chatter.js, src/chatter-lines.js), in plain Node.   usage: node tools/chattertest.node.mjs
import { Chatter } from '../src/chatter.js';
import { CHATTER } from '../src/chatter-lines.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const all = Object.values(CHATTER).flatMap(t => t.lines), WHO = ['awacs', 'wing', 'enemy', 'drover'];
check('forty lines at the most, each with its own key and words, a speaker there is, and a tone', all.length <= 40 && new Set(all.map(l => l[0])).size === all.length && new Set(all.map(l => l[2])).size === all.length && all.every(l => l.length === 4 && /^ch[A-Z]/.test(l[0]) && WHO.includes(l[1])), `${all.length} lines`);
check('short enough to say in six seconds, and no dashes to trip over', all.every(l => l[2].length < 95 && !/[\u2013\u2014]/.test(l[2])), `longest ${Math.max(...all.map(l => l[2].length))}`);

const v = (x = 0, y = 2000, z = 0) => ({ x, y, z });
let seed = 5; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function make({ level = 'full', has = () => true, wing = true, drover = false } = {}) {
  const said = [], w = { flight: { pos: v(), low: 0, stalled: false, sonic: 0 }, started: true, combat: { player: { ammo: 40, damage: 0, dead: false }, enemies: Array.from({ length: 6 }, () => ({ alive: true })), friends: [], missiles: [], target: null }, scenery: {} };
  if (wing) w.combat.friends.push({ alive: true }); if (drover) w.combat.friends.push({ alive: true, aircraft: 'transport' });
  const air = { quiet: 10, alarm: false, hidden: false };
  const c = new Chatter({ has, level: () => level, random, say: (k, who, text) => { said.push([+c.clock.toFixed(1), k, who, text]); air.quiet = -3; return true; } });
  const run = (secs, each) => { for (let t = 0; t < secs; t += 0.05) { each?.(t); air.quiet += 0.05; c.update(0.05, w, { ...air, quiet: Math.max(0, air.quiet) }); } };
  run(1); return { c, w, air, said, run, topics: () => said.map(s => Object.keys(CHATTER).find(k => CHATTER[k].lines.some(l => l[0] === s[1]))) };
}
{ const m = make(); m.c.event('kill', 5, 'missile', {}); m.run(8); check('the first one down is remarked on, once the call of the kill is over', m.topics().join() === 'first' && m.said[0][0] > 3.5, m.said.map(s => s.join(' ')).join(' | ')); }
{ const m = make(); for (let i = 0; i < 3; i++) { m.c.event('kill', 5, 'gun', {}); m.run(9); } m.run(15); check('three in a row', m.topics().includes('three'), m.topics().join()); }
{ const m = make(); m.air.alarm = true; m.c.event('kill', 5, 'missile', {}); m.run(12); check('nothing while a missile is coming in', m.said.length === 0); }
{ const m = make(); m.c.event('kill', 5, 'missile', {}); m.run(12, () => { m.air.quiet = 0; }); check('nothing over anyone else', m.said.length === 0); }
{ const m = make({ has: () => false }); m.c.event('kill', 5, 'missile', {}); m.run(12); check('a line with no recording stays unsaid', m.said.length === 0); }
{ const m = make({ wing: false }); for (let i = 0; i < 60; i++) { m.c.event('kill', 4, 'gun', {}); m.c.event('evaded'); m.c.event('hit', 65); m.c.event('skim'); m.run(20); } check('Ember Two says nothing when he is not there, nor Drover One', m.said.every(s => s[2] === 'awacs' || s[2] === 'enemy') && m.said.length > 5, `${m.said.length} lines`); }
{
  // forty minutes of everything happening all the time
  const m = make({ drover: true }), ev = ['evaded', 'clear', 'skim'];
  m.w.scenery.rain = 1; m.w.flight.low = 1;
  for (let i = 0; i < 480; i++) { m.c.event('kill', i % 4, i % 7 ? 'gun' : 'friend', {}); m.c.event(ev[i % 3]); if (i % 5 === 0) m.c.event('hit', 70); if (i % 9 === 0) { m.w.combat.player.ammo = i % 2 ? 8 : 0; } else m.w.combat.player.ammo = 40; m.w.flight.sonic = i % 11 === 0 ? 1 : 0; m.run(5); }
  let twice = 0, close = 1e9; const last = {}; m.said.forEach((s, i) => { if (last[s[1]] != null && s[0] - last[s[1]] < 600) twice++; last[s[1]] = s[0]; if (i) close = Math.min(close, s[0] - m.said[i - 1][0]); });
  check('in forty minutes never the same line twice in ten', twice === 0 && m.said.length > 40, `${m.said.length} lines, ${new Set(m.said.map(s => s[1])).size} of them different`);
  check('never two words of it in less than fourteen seconds', close >= 13.9, `${close.toFixed(1)} s`);
}
{
  const m = make({ level: 'less' }); for (let i = 0; i < 60; i++) { m.c.event('kill', 4, 'gun', {}); m.c.event('evaded'); if (i % 4 === 0) m.c.event('hit', 65); m.run(10); }
  let close = 1e9; m.said.forEach((s, i) => { if (i) close = Math.min(close, s[0] - m.said[i - 1][0]); });
  check('with the radio on Less: only what tells the player something, over a minute apart', m.said.length > 1 && m.topics().every(t => CHATTER[t].less) && close >= 74, `${m.said.length} in ten minutes: ${m.topics().join()}`);
}
{
  const G = [{ x: 0, z: 0, width: 120, floor: 40 }, { x: 0, z: -900, width: 120, floor: 40 }], m = make(); m.w.scenery.gorge = G; m.w.flight.pos = v(40, 160, -80); m.run(6);
  const o = make(); o.w.scenery.gorge = G; o.w.flight.pos = v(40, 2000, -80); o.run(6);
  check('the gorge, from inside it and not from over it', m.topics().join() === 'gorge' && !o.said.length, m.said.map(s => s[3]).join());
}
{ const m = make(); m.w.combat.target = { alive: true, pos: v(0, 2000, -900) }; m.run(15); const early = m.said.length; m.run(12); check('a long chase', early === 0 && m.topics().join() === 'chase', m.said.map(s => s[3]).join()); }
{ const m = make(); m.w.combat.player.ammo = 9; m.run(1); m.w.combat.player.ammo = 8; m.run(5); m.w.combat.player.ammo = 1; m.run(12); m.w.combat.player.ammo = 0; m.run(5); check('missiles running low, then gone', m.topics().join() === 'light,dry', m.topics().join()); }
{ const m = make(); m.c.event('kill', 3, 'gun', {}); m.w.combat.player.damage = 70; m.run(1); m.c.event('clear'); m.run(8); check('coming home hurt', m.topics().join() === 'home', m.topics().join()); }
{
  const m = make(); m.c.event('kill', 5, 'gun', {}); const one = m.c.instead('kill'), two = m.c.instead('kill'); m.run(9);
  check('in a hot fight the word about the first one down takes the place of the plain call, once', /^chFirst/.test(one?.[0]) && two === null && !m.said.some(x => /^chFirst/.test(x[1])), one?.[2]);
}
console.log(fails ? `${fails} failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
