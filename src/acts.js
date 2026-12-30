// The campaign's eight acts, each in a country of its own (docs/AREAS.md): what they are called, which missions are in each, how a mission is numbered, and what opens what.
// Pure thinking, no page: missions.js, the medals, the briefing's table and the pages of the menus all ask here. An act with no missions yet is "in the making": it has its place on the
// page of acts (src/menu-acts.js) and is counted nowhere.
//
// A new act: its missions go into a file of their own (as src/mission-act3.js), one line here, and that is all: the list, the counts, the medals and the table find it.
// What a mission of it may say about itself, beside what docs/MISSIONS.md has: `area` (the country it is flown over: src/areas/areas.js), `medal: { id, name, text }`, `plan` (what the table
// shows: a page of cues, or a function that gives one, as in src/briefing-plan.js).
import { MISSIONS } from './mission-data.js';
import { ACT_TWO } from './mission-act2.js';
import { ACT_THREE, CLOSING3 } from './mission-act3.js';
import { CARDS_FOUR } from './act4-cards.js';
import { CARDS_FIVE } from './act5-cards.js';
import { CARDS_SIX } from './act6-cards.js';
import { CARDS_SEVEN } from './act7-cards.js';
import { CARDS_EIGHT } from './act8-cards.js';
import { listFor, campaign as sumUp } from './mission-logic.js';
import { CLOSING, CLOSING2 } from './mission-lines.js';

export const PER_ACT = 10;          // ten missions an act: the eleventh mission is the second act's first, however many the acts before it have so far
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const inWords = n => WORDS[n] ?? String(n);
export const nth = n => ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][n] ?? `${n}th`;

//   act: its number; id: the country's (game.areas); name: the act's; country: where it is; boss: what waits in its last mission (docs/BOSSES.md); line: one sentence of what it is about; missions: in their order; closing: the lines said on its last page
export const ACTS = [
  { act: 1, id: 'home', boss: 'The Nightwharf', name: 'Last Light', country: 'The home islands', line: 'Their fleet comes for the islands, and we\'re what stands between.', missions: MISSIONS, closing: CLOSING.slice(0, 1) },
  { act: 2, id: 'north', boss: 'The Long Night', name: 'The Long Cold', country: 'Hoarfell', line: 'Nobody told the rest of their fleet that it\'s over. It\'s gone north, into the ice.', missions: ACT_TWO, closing: CLOSING2 },
  { act: 3, id: 'desert', boss: 'Old Patience', name: 'The Cinnabar', country: 'The Cinnabar', line: 'The fuel for all of it comes out of this desert, and the people who live here want their wells back.', missions: ACT_THREE, closing: CLOSING3 },
  { act: 4, id: 'delta', boss: 'The Ferryman', name: 'The Thousand Mouths', country: 'The Thousand Mouths', line: 'Airstrips under the trees, barges by night, and a camp far up the river.', missions: CARDS_FOUR, closing: [], ready: true },          // (ready: false keeps an act in the making out of everybody's reach)
  { act: 5, id: 'peaks', boss: 'The Stairkeeper', name: 'The Highstair', country: 'The Highstair', line: 'One road, one railway, and the dams that light the factories. Thin air, and no room to turn.', missions: CARDS_FIVE, closing: [], ready: true },
  { act: 6, id: 'fire', boss: 'The Bellows', name: 'Smokeholm', country: 'Smokeholm', line: 'What the factories were making stands among the volcanoes, nearly finished.', missions: CARDS_SIX, closing: [], ready: true },
  { act: 7, id: 'city', boss: 'The Crown', name: 'Halcyon', country: 'Halcyon', line: 'A city of four million who never signed anything. We come to keep it standing.', missions: CARDS_SEVEN, closing: [], ready: true },
  { act: 8, id: 'charter', boss: 'The Countinghouse', name: 'The Charterlands', country: 'The Charterlands', line: 'Their own country. Most of the people in it are tired of this as well.', missions: CARDS_EIGHT, closing: [], ready: false },
];
// The fourth act and those after it are not there when the game starts: the lists know their missions as small cards (src/act4-cards.js), and everything else of the act, its phases, classes and radio, is fetched with the
// first of its briefings and laid into the same cards. `whole(4)`: a promise of the act with all of it; `lateOf(id)`: that promise while a mission is only a card yet, else null.
// An act in the making (`ready: false`) has no missions for anybody; `rough(4)` lets one in all the same (?rough in the address, and the tests).
const REST = { 4: () => import('./mission-act4.js').then(m => [m.ACT_FOUR, m.CLOSING4]), 5: () => import('./mission-act5.js').then(m => [m.ACT_FIVE, m.CLOSING5]), 6: () => import('./mission-act6.js').then(m => [m.ACT_SIX, m.CLOSING6]), 7: () => import('./mission-act7.js').then(m => [m.ACT_SEVEN, m.CLOSING7]), 8: () => import('./mission-act8.js').then(m => [m.ACT_EIGHT, m.CLOSING8]) }, asked = new Map();
for (const a of ACTS) if (a.ready === false) { a.cards = a.missions; a.missions = []; }
export function whole(n) {
  if (!asked.has(n)) asked.set(n, REST[n]().then(([list, closing]) => { const a = ACTS[n - 1]; a.closing = closing; for (const m of list) { const c = (a.cards ?? a.missions).find(x => x.id === m.id); if (c) Object.assign(c, m); } return a; }).catch(e => { asked.delete(n); throw e; }));
  return asked.get(n);
}
export const lateOf = id => { const m = missionOf(id); return m && !m.phases ? whole(actOf(id).act) : null; };
export async function rough(n = 4) { const a = ACTS[n - 1]; if (a.cards) { a.missions = a.cards; a.cards = null; index.clear(); } return whole(n); }
const index = new Map();          // a mission's id: [its act, its place in it]
function find(id) { if (!index.size) for (const a of ACTS) a.missions.forEach((m, i) => index.set(m.id, [a, i])); return index.get(id) ?? null; }
export const actOf = id => find(id)?.[0] ?? null;                                  // the act a mission is in, or null (the extras, the rivals and the daily sortie are in none)
export const numberOf = id => { const f = find(id); return f ? (f[0].act - 1) * PER_ACT + f[1] + 1 : 0; };          // 1 to 80; 0 for one that is not the campaign's
export const missionOf = id => { const f = find(id); return f ? f[0].missions[f[1]] : null; };
export const made = a => (typeof a === 'number' ? ACTS[a - 1] : a)?.missions?.length > 0;
export const story = () => ACTS.flatMap(a => a.missions);                          // every mission of the campaign there is so far, in order
export const lastOf = a => a?.missions.at(-1)?.id ?? null;

// What waits in a mission, by name, or '': an act's boss, in its last.
export const bossOf = id => { const a = actOf(id); return a && a.missions.length === PER_ACT && lastOf(a) === id ? a.boss : ''; };

// ---- what opens what. An act opens when the last mission of the one before it is won; inside an act one mission opens the next. What has been cleared stays open whatever stands before it now,
// and `kept` are the missions somebody had open before the acts were set in this order (keptOpen, below): nobody loses anything.
//   all: the code that opens everything; jet: `mine` on each row is that aircraft's
export function rowsOf(saved, { jet = null, all = false, kept = [] } = {}) {
  const out = []; let open = true;          // (the first act always is)
  for (const a of ACTS) {
    const rows = listFor(a.missions, saved, jet);
    rows.forEach((x, i) => { x.act = a.act; x.number = (a.act - 1) * PER_ACT + i + 1; x.unlocked = all || x.cleared || kept.includes(x.id) || (i ? x.unlocked : open); out.push(x); });
    open = !!rows.at(-1)?.cleared;
  }
  return out;
}
// How each act stands: { act, id, name, country, line, made, open, cleared, missions, done, next: the first of its rows open and not cleared, or null; won: its last mission is; rank ... as `campaign` in mission-logic.js }
export function standingOf(saved, rows) {
  return ACTS.map(a => { const own = rows.filter(x => x.act === a.act), c = sumUp(a.missions, saved); return { ...c, act: a.act, id: a.id, name: a.name, country: a.country, line: a.line, made: made(a), open: own.some(x => x.unlocked), won: !!own.at(-1)?.cleared, next: own.find(x => x.unlocked && !x.cleared) ?? null, rows: own }; });
}
// The first mission still to be won, in the order of the story, or null.
export const nextOf = rows => rows.find(x => x.unlocked && !x.cleared) ?? null;

// Before the five new missions of the north were set between the five old ones, each of the old opened the next. Whoever had one of them open then has it open now. Asked once, the first
// time the game starts with the acts in their new order, and what comes out is kept (missions.js, `KEPT`).
const OLD_TWO = ['long-swell', 'small-light', 'following-sea', 'lights-out', 'evensong'];
export function keptOpen(saved) { const before = ['nightwharf', ...OLD_TWO]; return OLD_TWO.filter((id, i) => saved[before[i]]?.cleared && !saved[id]?.cleared); }

// The medal of a mission is always kept as `clear-` and the mission's id (the record, the aircraft that are won and the hangar's pages know it by that); what it is called and what it says are the
// mission's own `medal: { name, text }`, or its name and "Clear the mission ...".
export const medalOf = m => ({ id: `clear-${m.id}`, name: m.medal?.name ?? m.name, how: m.medal?.text ?? `Clear the mission ${m.name}.` });
