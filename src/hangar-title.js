// The title screen's one big button: what this pilot would want next, in his own words of where he is ("Flight school",
// "Next: Harrow Watch", "Daily sortie", a rival), one press from flying. The other buttons step back into two rows: where
// to go (Campaign, Free flight, Hangar) and the quiet ones (How to fly, Settings, Install app). The markup is the page's;
// this adds the button and the page's styles do the rest under `.go.led`. With nothing left to lead to, the old row stands.
import { game } from './game.js';
import { TWISTS, payFor } from './mission-daily.js';
import { KINDS } from './mission-data.js';

// What comes first: { what, id, words, small }, or null. Pure, but for reading what it is given:
//   sorties: flights on the record; school: is there one, and what the store says of it ('', 'offered', 'begun', 'done');
//   missions: game.missions (its list, its daily, its rivals)
export function firstFor({ sorties = 0, flown = false, school = null, missions = null } = {}) {
  if (school !== null && !flown && sorties === 0 && (school === '' || school === 'offered')) return { what: 'school', id: null, words: 'Flight school', small: 'New here? Two minutes and you can fly' };
  const list = missions?.list ?? [], i = list.findIndex(m => m.unlocked && !m.cleared);
  if (i >= 0) return { what: 'mission', id: list[i].id, words: `Next: ${list[i].name}`, small: [`Mission ${i + 1} of ${list.length}`, KINDS[list[i].kind] ?? null].filter(Boolean).join(' \u00b7 ') };
  const d = missions?.daily;
  if (d && !d.today?.won) return { what: 'mission', id: 'daily', words: 'Daily sortie', small: [TWISTS[d.mission?.daily?.twist]?.tag, `first win pays ${payFor((d.streak ?? 0) + 1)}`].filter(Boolean).join(' \u00b7 ') };
  const duels = missions?.rivals?.list ?? [], k = duels.findIndex(m => m.unlocked !== false && !m.cleared);
  if (k >= 0) return { what: 'mission', id: duels[k].id, words: `Duel: ${duels[k].name}`, small: `Rival ${k + 1} of ${duels.length}` };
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
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function render() {
    if (start.hidden) return now;
    try {
      const g = game.store?.get?.bind(game.store);
      now = firstFor({ sorties: progress.record.stats.sorties, flown: g?.('flown', '0') === '1', school: game.school ? g?.('school', '') || '' : null, missions: game.missions });
    } catch (e) { now = null; console.warn('The title does not know what comes next:', e?.message ?? e); }
    if (now) { put(words, now.words); put(small, now.small); }
    if (b.hidden !== !now) b.hidden = !now;
    row.classList[now ? 'add' : 'remove']('led');
    start.classList[now ? 'add' : 'remove']('led');
    return now;
  }
  b.addEventListener('click', () => {
    if (!now) return;
    game.sound?.click?.();
    if (now.what === 'school') game.begin?.({ mode: 'school' }); else toMission(now.id);
  });
  // Enter on this button means this button (the keyboard controls take Enter on the title for Free flight)
  b.addEventListener('keydown', e => { if (e.code === 'Enter') e.stopPropagation(); });
  if (typeof MutationObserver === 'function') new MutationObserver(render).observe(start, { attributes: true, attributeFilter: ['hidden'] });
  return { render, get now() { return now; } };
}
