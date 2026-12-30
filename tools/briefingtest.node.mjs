// What the hologram table shows (src/briefing-plan.js): every campaign mission, extra, rival and day has a plan, a page of cues for each line that is read out,
// every place in it a number and on the table, every cue in its line's time, the eye told where to look. No page. usage: node tools/briefingtest.node.mjs
import { planOf, linesOf, shownOf, PLANS } from '../src/briefing-plan.js';
import * as acts from '../src/acts.js';
import { EXTRAS } from '../src/mission-needle.js';
import { DUELS } from '../src/mission-rivals.js';
import { dailyFor, dayKey } from '../src/mission-daily.js';
import { LINES } from '../src/mission-lines.js';
for (const a of acts.ACTS) if (a.cards?.length) await acts.rough(a.act); else if (a.missions.some(m => !m.phases)) await acts.whole(a.act);          // (an act whose missions are only cards when the game starts; one in the making is tried as well)
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const KINDS = ['fighter', 'ace', 'drone', 'heavy', 'bomber', 'gunship', 'jammer', 'heli'], days = Array.from({ length: 60 }, (_, i) => { const d = new Date(2026, 11, 20 + i), key = dayKey(d); return { ...dailyFor(key, KINDS), id: `daily ${key}` }; });
const all = [...acts.story(), ...EXTRAS], drawn = [...DUELS, ...days];
check('every campaign mission and every extra has a plan', all.every(m => m.plan ?? PLANS[m.id]), all.filter(m => !(m.plan ?? PLANS[m.id])).map(m => m.id).join());
check('and no plan is for a mission that is not there', Object.keys(PLANS).every(k => all.some(m => m.id === k) || k === 'white-water'));
check('a mission nobody knows has none', planOf({ id: 'nobody', phases: [] }, { x: 0, z: 0 }) === null);
let dull = 0;
for (const m of [...all, ...drawn]) {
  const p = planOf(m, m.goal ? { x: 30000, z: 30000 } : null), bad = [];
  if (!p) { check(m.id, false, 'no plan'); continue; }
  const on = (q, what) => { if (!Array.isArray(q) || q.length < 2 || !q.every(Number.isFinite)) bad.push(`${what}: not a place`); else if (Math.hypot(q[0] - p.centre[0], q[1] - p.centre[1]) > p.span / 2) bad.push(`${what}: off the table`); };
  if (p.lines.length !== linesOf(m).length) bad.push(`${p.lines.length} pages of cues for ${linesOf(m).length} lines`);
  if (all.includes(m) && !m.brief.every(k => LINES[k]?.text)) bad.push('a line with no words');
  p.lines.forEach((l, i) => l.forEach((c, k) => {
    const what = `line ${i + 1} cue ${k + 1}`;
    if (!(c.t >= 0 && c.t <= 0.92)) bad.push(`${what}: at ${c.t}`);
    if (c.note != null || c.at) on(c.at, `${what} words`);
    if (c.path) { if (c.path.length < 2) bad.push(`${what}: a way of one point`); c.path.forEach((q, j) => on(q, `${what} way ${j + 1}`)); }
    if (c.units) { on(c.units.at, `${what} ${c.units.name || c.units.shape}`); on(c.units.to, `${what} where they make for`); if (!(c.units.n > 0)) bad.push(`${what}: none of them`); }
    if (c.beacon) on(c.beacon.at, `${what} beacon`); if (c.lamps) c.lamps.forEach(l => on(l.at, `${what} lamp`)); if (c.until && !p.lines.flat().some(o => o.tag === c.until)) bad.push(`${what}: waits for ${c.until}`); if (c.ring) on(c.ring.at, `${what} ring`); if (c.dome) on(c.dome.at, `${what} dome`);
    if (c.sites) { if (!c.sites.length) bad.push(`${what}: no sites`); c.sites.forEach(s => on([s[1], s[2]], `${what} site`)); }
    if (c.strike) { on(c.strike.from, `${what} blow from`); if (!c.strike.at.length) bad.push(`${what}: a blow at nothing`); c.strike.at.forEach(s => on(s, `${what} blow`)); }
    if (c.look) { on(c.look.at, `${what} look`); if (!(c.look.d >= 0.5 && c.look.d <= 3.1)) bad.push(`${what}: looks from ${c.look.d}`); }
    for (const w of [c.note, c.units?.name, c.ring?.name, c.dome?.name, c.name]) if (w && w.length > 34) bad.push(`${what}: "${w}" is long`);
  }));
  const list = shownOf(m); if (p.aims?.length !== list.length) bad.push('not an aim an objective'); else p.aims.forEach((a, i) => { if (!a.length) bad.push(`nothing on the table for "${list[i].plan ?? list[i].goal}"`); });
  if (!p.lines[0].some(c => c.look)) bad.push('nothing to look at first');
  if (!p.lines.flat().some(c => c.side === 'me')) bad.push('he is not on it himself');
  if (days.includes(m) && bad.length) dull++; if (!days.includes(m) || bad.length) check(`${m.id}: all of it on the table and in its time`, !bad.length, bad.slice(0, 4).join('; '));
}
check('sixty days of the daily sortie', !dull, dull);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
