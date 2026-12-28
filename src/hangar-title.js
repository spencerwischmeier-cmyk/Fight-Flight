// The title screen's one big button: what this pilot would want next, in his own words of where he is ("Flight school",
// "Next: Harrow Watch", "Daily sortie", a rival), one press from flying. The other buttons step back into two rows: where
// to go (Campaign, Free flight, Hangar) and the quiet ones (How to fly, Settings, Install app). The markup is the page's;
// this adds the button and the page's styles do the rest under `.go.led`. With nothing left to lead to, the old row stands.
import { game, on } from './game.js';
import { TWISTS, payFor } from './mission-daily.js';
import { KINDS } from './mission-data.js';
import { prizeOf } from './airframes.js';
import { ACTS, inWords } from './acts.js';

// What comes first: { what, id, words, small }, or null. Pure, but for reading what it is given:
//   sorties: flights on the record; school: is there one, and what the store says of it ('', 'offered', 'begun', 'done');
//   missions: game.missions (its list, its daily, its rivals)
//   brings(medal): the aircraft that medal would win him, by name, or '' (round 15: the line under the button says so)
//   left: where flight school was left, { id, name, n, of }, or null (never begun, done, or something else flown since). One who has cleared a mission is led to the next one
export function firstFor({ sorties = 0, flown = false, school = null, missions = null, left = null, brings = () => '' } = {}) {
  if (left && school !== null && !missions?.list?.some(m => m.cleared)) return { what: 'school', id: left.id, words: left.n > 1 ? 'Go on with flight school' : 'Flight school', small: `Lesson ${left.n} of ${left.of} \u00b7 ${left.name}` };
  if (school !== null && !flown && sorties === 0 && (school === '' || school === 'offered')) return { what: 'school', id: null, words: 'Flight school', small: 'New here? Two minutes and you can fly' };
  const list = missions?.list ?? [], i = list.findIndex(m => m.unlocked && !m.cleared);
  if (i >= 0) return { what: 'mission', id: list[i].id, words: `Next: ${list[i].name}`, small: [list[i].act ? `Act ${inWords(list[i].act)}, mission ${list[i].number}` : `Mission ${i + 1} of ${list.length}`, (x => (x ? `wins the ${x}` : KINDS[list[i].kind] ?? null))(brings(`clear-${list[i].id}`) || ((list[i].act ?? 1) === 1 && list.every((m, k) => k === i || m.cleared || m.act > 1) && brings('campaign')))].filter(Boolean).join(' \u00b7 ') };
  const d = missions?.daily;
  if (d && !d.today?.won) return { what: 'mission', id: 'daily', words: 'Daily sortie', small: [TWISTS[d.mission?.daily?.twist]?.tag, `first win pays ${payFor((d.streak ?? 0) + 1, d.mission?.daily?.twist)}`].filter(Boolean).join(' \u00b7 ') };
  const duels = missions?.rivals?.list ?? [], k = duels.findIndex(m => m.unlocked !== false && !m.cleared);
  if (k >= 0) return { what: 'mission', id: duels[k].id, words: `Duel: ${duels[k].name}`, small: `Rival ${k + 1} of ${duels.length}${duels.every((m, j) => j === k || m.cleared) && brings('rival-all') ? ` \u00b7 wins the ${brings('rival-all')}` : ''}` };
  return null;
}

// `toMission(id)` opens a mission's briefing (hangar.js has the way).
export function installTitle({ progress, toMission }) {
  const start = document.getElementById('start'), row = start?.querySelector?.('.go');
  if (!row || typeof row.insertBefore !== 'function') return null;
  const b = document.createElement('button'), words = document.createElement('b'), small = document.createElement('span'), end = document.createElement('i');
  b.id = 'go-first'; b.hidden = true; b.append(words, small); end.className = 'go-end';
  row.insertBefore(b, row.firstChild ?? null); row.append(end);
  let now = null;
  // Where flight school was left: the lesson's id under 'schoolAt', written as each one begins (a phone put away in the
  // middle of a lesson sends no word) and wiped when school is done or anything else is flown: that pilot has moved on.
  const keep = id => { try { game.store?.set?.('schoolAt', id); } catch { /* not kept, so not offered */ } };
  let at = '', off = null;
  const lesson = () => { const id = game.school?.step ?? ''; if (id && id !== at) keep(at = id); };
  on('begin', o => {
    off?.(); off = null; at = '';
    if (o?.mode !== 'school') { if (game.store?.get?.('schoolAt', '')) keep(''); return; }
    if (!o.from) keep(game.school?.steps?.[0] ?? '');
    off = on('tick', lesson);
  });
  on('end', () => { off?.(); off = null; if (game.store?.get?.('school', '') === 'done') keep(''); });
  function leftAt() {
    const id = game.store?.get?.('schoolAt', '') || '', steps = game.school?.steps ?? [], i = steps.indexOf(id);
    return i < 0 ? null : { id, name: game.school?.names?.[i] ?? 'Next lesson', n: i + 1, of: steps.length };
  }
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function render() {
    if (start.hidden) return now;
    try {
      const g = game.store?.get?.bind(game.store);
      now = firstFor({ sorties: progress.record.stats.sorties, flown: g?.('flown', '0') === '1', school: game.school ? g?.('school', '') || '' : null, missions: game.missions, left: leftAt(), brings: medal => { const a = prizeOf(medal); return a && !progress.owns('jet', a.id) ? a.short : ''; } });
    } catch (e) { now = null; console.warn('The title does not know what comes next:', e?.message ?? e); }
    if (now) { put(words, now.words); put(small, now.small); const to = now.what === 'mission' ? now.id : ''; if (b.dataset.to !== to) { b.dataset.to = to; setTimeout(() => game.menus?.words?.(), 0); } }          // (menus.js puts its picture on the button)
    if (b.hidden !== !now) b.hidden = !now;
    row.classList[now ? 'add' : 'remove']('led');
    start.classList[now ? 'add' : 'remove']('led');
    return now;
  }
  b.addEventListener('click', () => {
    if (!now) return;
    game.sound?.click?.();
    if (now.what === 'school') game.begin?.(now.id ? { mode: 'school', from: now.id } : { mode: 'school' }); else toMission(now.id);
  });
  // Enter on this button means this button (the keyboard controls take Enter on the title for Free flight)
  b.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  if (typeof MutationObserver === 'function') new MutationObserver(render).observe(start, { attributes: true, attributeFilter: ['hidden'] });
  return { render, get now() { return now; } };
}
