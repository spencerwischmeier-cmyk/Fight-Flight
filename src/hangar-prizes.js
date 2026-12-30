// How an aircraft that is not for sale is won, and how far this pilot has come: in one plain line, a figure for its picture in the
// strip, and the way straight to it. Pure thinking, no page. The medal it comes with says what has to be done (src/medals.js);
// what is counted is counted there; for a mission or flight school the missions part and the school are asked how far off it is.
import { medalById } from './medals.js';
import { inWords, missionOf } from './acts.js';
import { ALL_THIRD } from './airframes-third.js';

// What one still to be won wears in the showroom: near black, a little gloss for the one lamp to draw its edges with (src/hangar-works.js, dim).
export const DARK = { id: 'in-the-dark', name: 'In the dark', base: '#252a30', ink: 0, rough: 0.8, surround: '#101317', line: 'rgba(0,0,0,0.9)', light: 'rgba(255,255,255,0.02)', dark: 'rgba(0,0,0,0.3)', darker: 'rgba(0,0,0,0.5)',
  marks: { top: 'rgba(0,0,0,0)', stencil: 'rgba(0,0,0,0)' }, shine: 0.95, shapes: [], swatch: ['#050608', '#050608', '#050608'] };

// What Sundial says as each is won (the lead's words; the key is 'won' and the aircraft's id). The Wolfsbane has had its own since round 11.
export const WON = {
  lb09: 'The Sundew\'s yours, Ember One. Don\'t lose it in the grass.', nf12: 'The Lantern\'s yours. It\'s older than both of us, and it sees in the dark.', cd33: 'The Larkspur\'s yours. Look at something, and it\'s already pointing there.',
  gw34: 'The Riptide\'s yours, Ember One. The deck crew asked for you by name.', bx27: 'The Halyard\'s yours. Put it in a turn, and leave it there. It doesn\'t mind.', pa60: 'The Nettle\'s yours. Slow, low, and nobody\'s going to enjoy it but you.',
  sj50: 'The Slipjib\'s yours. It was built to win, Ember One. Try to keep up.', sv21: 'The Foxglove\'s yours. I lost it on my own screen twice this morning.', qm88: 'The Palisade\'s yours. Four engines, Ember One. Try to be gentle.', hd90: 'The Stormglass is all yours. Tell me where you\'re going, and you\'re already there.',
};
for (const a of ALL_THIRD) WON[a.id] = a.won;
export const wonKey = id => (id === 'vt70' ? 'prizeWolfsbane' : `won${id[0].toUpperCase()}${id.slice(1)}`);

// "Shoot down 50 enemy jets": the medal's own words, without what else it brings.
const COMING = /^act-(\d)-/;          // (`prize: 'act-7-first'`: of an act there is not yet)
const coming = a => COMING.exec(a?.prize ?? '')?.[1] ?? (a?.act && !medalById(a.prize) ? a.act : null);          // (`act: 6`: its mission is named, and the act not open yet)
export function wonHow(a) {
  const act = coming(a); if (act) return `Won in act ${inWords(+act)}`;
  const m = medalById(a?.prize);
  if (!m) return 'Win its medal';
  const how = m.id === 'clear-nightwharf' ? 'Sink the Nightwharf' : m.how.split('. ')[0].replace(/\.$/, '').replace(/^Clear the mission /, 'Clear ');
  return how.length > 40 && m.id.startsWith('clear-') ? `Clear ${missionOf(m.id.slice(6))?.name ?? m.name}` : how;          // (a medal that tells the whole mission: its name is enough here)
}
const SINKS = { 'sub-down': 'long-arms' };      // (a thing there is only one of, and the mission it is in: src/mission-longarms.js)
const NONE = { have: 0, need: 0, part: 0, words: 'Not yet', short: 'To win', go: { what: 'fly', words: 'Go and win it' } };
// { have, need (0: not counted), part (0 to 1), words ("31 of 50"), short ("31/50"), go: { what, id, words } or null }
export function howFar(a, record, game = {}) {      // (game: { missions, school, store }, any of them missing)
  const act = coming(a); if (act) return { ...NONE, words: `Act ${inWords(+act)} is on the way`, short: `Act ${act}`, go: null };
  const m = medalById(a?.prize);
  if (!m) return NONE;
  const list = game.missions?.list ?? [], can = typeof game.missions?.open === 'function', on = (what, id = null, words = 'Go and win it') => ({ what, id, words });
  if (m.so) {
    const [n, need] = m.so(record), have = Math.min(n, need), out = { have, need, part: need > 0 ? have / need : 0, words: `${have} of ${need}`, short: `${have}/${need}` };
    const next = list.find(q => q.unlocked && !q.cleared);
    return { ...out, go: m.id === 'rival-all' ? (can ? on('mission') : null) : m.id === 'campaign' ? (can ? on('mission', next?.id ?? null) : null) : on('fly') };
  }
  if (m.id.startsWith('clear-') || SINKS[m.id]) {
    // (one of the extras opens when the whole campaign is cleared: all of that stands before it)
    const id = SINKS[m.id] ?? m.id.slice(6), row = [...list, ...(game.missions?.extras ?? [])].find(q => q.id === id), at = list.indexOf(row), i = row ? (at < 0 ? list.filter(q => !(q.act > 1)).length : at) : -1,          // (the second act does not stand before them)
      before = i < 0 ? 0 : list.slice(0, i).filter(q => !q.cleared).length, open = !!row?.unlocked;
    // (a mission not open yet: how many stand before it, and the way is to the next of them)
    const left = open || !before ? 'Open to you now' : before === 1 ? 'One mission before it' : `${before} missions before it`;
    return { ...NONE, need: i > 0 ? i + 1 : 0, have: i > 0 ? i - before : 0, part: i > 0 ? (i - before) / (i + 1) : 0, words: i < 0 ? 'Not yet' : left, short: open ? 'Open now' : at < 0 ? 'To win' : `Act ${row.act > 1 ? row.act : 1}`,          // (the act its mission is in: thirty-five tiles that all said "To win" told nobody anything, round 42)
       go: can ? on('mission', open ? id : list.find(q => q.unlocked && !q.cleared)?.id ?? null) : null };
  }
  if (m.id === 'graduate') {
    const steps = game.school?.steps ?? [], at = game.store?.get?.('schoolAt', '') || '', i = steps.indexOf(at);
    return { ...NONE, need: steps.length, have: Math.max(0, i), part: i > 0 ? i / steps.length : 0, words: i > 0 ? `Lesson ${i + 1} of ${steps.length}` : steps.length ? `${steps.length} lessons` : 'Not yet', short: 'To win', go: game.school ? on('school', i > 0 ? at : null) : null };
  }
  if (m.id === 'proving-gold') {
    // the nearest he has come to gold on any course, in seconds
    let off = Infinity;
    try { const pv = game.missions?.proving; for (const jet in pv?.best ?? {}) for (const c in pv.best[jet] ?? {}) { const gold = pv.courses?.[c]?.medals?.gold, t = pv.best[jet][c]; if (gold > 0 && t > gold) off = Math.min(off, t - gold); } } catch { /* the times are kept another way */ }
    return { ...NONE, words: off < 100 ? `${off < 0.05 ? '0.1' : off.toFixed(1)} s off gold` : 'Not yet', go: typeof game.missions?.prove === 'function' ? on('prove') : null };
  }
  if (m.id === 'first-trap') return { ...NONE, go: on('ship') };
  return NONE;
}
