// Medals: each is a plain test on the pilot's saved record (see progress.js). No page in here.
//
// `mark` is the few characters shown on the medal's badge in the hangar; `how` is what the player has to do.

import { JET_IDS, AIRFRAMES } from './airframes.js';
import { MISSIONS, KINDS as KIND_NAMES } from './mission-data.js';      // (the missions part's, read only: to know what kinds of mission there are)
import { ACTS, inWords, medalOf, numberOf } from './acts.js';      // (and which missions the acts after the first have)
import { COURSES, ORDER, isBuilt, courseFor } from './mission-proving.js';      // (the missions part's, read only: which proving courses there are to fly, and whose each is)

const kills = r => r.stats.missileKills + r.stats.gunKills;
const helis = r => (r.kinds?.heli ?? 0) + (r.kinds?.lifter ?? 0);
const anyRank = (r, rank) => Object.values(r.missions).some(m => m.rank === rank);
const cleared = (r, id) => (r.missions[id]?.cleared ?? 0) >= 1;        // (the ids are the missions part's, in src/mission-data.js)
const rivals = r => Object.keys(r.missions).filter(id => id.startsWith('rival-') && cleared(r, id)).length;      // (the duels' ids, src/mission-rivals.js: six of them)
const roman = v => { let out = ''; for (const [n, t] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (v >= n) { out += t; v -= n; } return out; };
const upgraded = r => Object.values(r.upgrades ?? {}).some(v => v >= 1);
const JETS = JET_IDS;                                                   // every jet there is
const jets = r => JETS.filter(id => r.owned.jets.includes(id)).length;  // how many of them this pilot owns
const forSale = AIRFRAMES.filter(a => !a.prize).map(a => a.id);
const seats = r => JETS.filter(id => (r.jets?.[id]?.sorties ?? 0) >= 1).length;      // how many of them have been flown

// The kinds of mission, in plain words, by what the first part of one asks for (a mission may also say its own
// `kind`). A kind nobody has written a mission for is not asked of the pilot.
const KIND = { destroyAll: 'dogfight', destroy: 'dogfight', protect: 'defence', sink: 'strike', sites: 'strike', strike: 'strike', survive: 'hold-out' };
export const missionKind = m => (typeof m?.kind === 'string' && m.kind ? m.kind : KIND[m?.phases?.[0]?.objective?.type] ?? 'dogfight');
export const MISSION_KINDS = [...new Set(MISSIONS.map(missionKind))];
// the kinds this pilot has won a mission in
export const kindsWon = r => MISSION_KINDS.filter(k => MISSIONS.some(m => missionKind(m) === k && cleared(r, m.id)));

// The proving courses that can be flown (one that is written but switched off is not asked of the pilot), and
// whether this pilot holds gold on one. The record keeps the best medal of each course (progress.js `proved`).
export const PROVING = ORDER.filter(isBuilt);
const gold = (r, c) => r.proving?.[c] === 'gold';
// What "Proving ground" asks, in words that are true of the courses as they stand (round 8): how many there are,
// and that the range is one of them. Gold there takes more missiles than most aircraft carry, so only the heavy
// aircraft, whose own course it is (`heavyNames`), fly it in gold time: the medal says so, or a pilot with a hangar
// of light fighters would try for it for ever. Kept short: with the medal's name before it and "Not yet." after,
// it must fit two lines of the Record tab on the smallest phone (three overflow it at 667x375), so the aircraft
// are not named here; their own cards and pages say which course is theirs.
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const heavyNames = () => (PROVING.includes('range') ? AIRFRAMES.filter(a => courseFor(a) === 'range').map(a => a.short ?? a.name) : []);
export function provingWords() {
  const n = PROVING.length;
  return `Gold on ${n === 1 ? 'the proving flight' : `all ${COUNT[n] ?? n} proving flights`}.${heavyNames().length ? ` ${COURSES.range.name} needs a heavy aircraft.` : ''}`;
}

// What finishing the campaign pays, with its medal: half an hour's flying, any one of the first four aircraft outright.
export const CAMPAIGN_PAY = 6000, ACT_PAY = 3000;          // (and each act after the first: a quarter of an hour's)

// The groups they are shown in (round 12), and how near one is: `so(record)` gives [how many so far, how many it takes] for
// a medal that is counted; one without it is simply won or not.
export const GROUPS = [['campaign', 'Campaign'], ['rivals', 'Rivals'], ['weapons', 'Weapons'], ['flying', 'Flying'], ['daily', 'Daily']];

// The missions that open after the campaign, by id and name (src/mission-needle.js has them, but brings the whole north along: the record is read
// before any of that is wanted. hangarsuitstest holds the two together).
export const AFTER = [['needles-eye', 'Needle\'s Eye'], ['long-arms', 'Long Arms'], ['ironwake', 'Heavy Weather'], ['hard-frost', 'Hard Frost'], ['white-water', 'White Water']];

export const MEDALS = [
  { id: 'first-kill', group: 'weapons', so: r => [kills(r), 1], name: 'First kill', mark: '1', how: 'Shoot down an enemy jet.', test: r => kills(r) >= 1 },
  { id: 'ten-kills', group: 'weapons', so: r => [kills(r), 10], name: 'Ten down', mark: '10', how: 'Shoot down 10 enemy jets.', test: r => kills(r) >= 10 },
  { id: 'fifty-kills', group: 'weapons', so: r => [kills(r), 50], name: 'Sky sweeper', mark: '50', how: 'Shoot down 50 enemy jets.', test: r => kills(r) >= 50 },
  { id: 'gun-kill', group: 'weapons', name: 'Close work', mark: 'G', how: 'Shoot one down with the gun.', test: r => r.stats.gunKills >= 1 },
  { id: 'streak', group: 'weapons', so: r => [r.stats.bestStreak, 5], name: 'On a roll', mark: '×5', how: 'Shoot down 5 jets without being shot down.', test: r => r.stats.bestStreak >= 5 },
  { id: 'clean-wave', group: 'weapons', name: 'Untouched', mark: '0', how: 'Clear a wave without taking a hit.', test: r => r.stats.cleanWaves >= 1 },
  { id: 'jammer-down', group: 'weapons', name: 'Loud and clear', mark: 'JM', how: 'Shoot down a jammer.', test: r => r.stats.jammers >= 1 },
  { id: 'gunship-down', group: 'weapons', name: 'Giant killer', mark: 'GS', how: 'Shoot down a gunship.', test: r => r.stats.gunships >= 1 },
  // (round 13: what the newer fights bring)
  { id: 'heli-five', group: 'weapons', so: r => [helis(r), 5], name: 'Low and slow', mark: 'H5', how: 'Shoot down 5 helicopters.', test: r => helis(r) >= 5 },
  { id: 'winged-five', group: 'weapons', so: r => [r.kinds?.winged ?? 0, 5], name: 'Return to sender', mark: 'W5', how: 'Shoot down 5 winged missiles.', test: r => (r.kinds?.winged ?? 0) >= 5 },
  { id: 'sub-down', group: 'weapons', name: 'Deep water', mark: '\u2248', how: 'Sink the submarine Hollowtide.', test: r => r.stats.submarines >= 1 },
  { id: 'driven-five', group: 'weapons', so: r => [r.stats.driven, 5], name: 'Sent home', mark: '\u21B65', how: 'Let 5 badly hurt jets run for home.', test: r => r.stats.driven >= 5 },
  { id: 'mission-one', group: 'campaign', name: 'Mission one', mark: 'M', how: 'Clear your first mission.', test: r => r.stats.missionsCleared >= 1 },
  { id: 's-rank', group: 'campaign', name: 'Top marks', mark: 'S', how: 'Finish a mission with an S rank.', test: r => anyRank(r, 'S') },
  { id: 'clean-mission', group: 'campaign', name: 'Not a scratch', mark: '00', how: 'Win a mission without taking any damage.', test: r => r.stats.cleanMissions >= 1 },
  { id: 'gorge-run', group: 'flying', name: 'Between the walls', mark: '\u2227\u2228', how: 'Fly the gorge on Cleftmoor from sea to sea, below its rim.', test: r => r.stats.gorge >= 1 },
  { id: 'rival-one', group: 'rivals', name: 'First duel', mark: 'R', how: 'Beat a rival.', test: r => rivals(r) >= 1 },
  { id: 'rival-all', group: 'rivals', so: r => [rivals(r), 6], name: 'Nobody left', mark: 'R6', how: 'Beat all six rivals.', test: r => rivals(r) >= 6 },
  { id: 'daily-three', group: 'daily', so: r => [r.stats.dailyStreak, 3], name: 'Three in a row', mark: '3D', how: 'Win the daily sortie three days running.', test: r => r.stats.dailyStreak >= 3 },
  { id: 'daily-seven', group: 'daily', so: r => [r.stats.dailyStreak, 7], name: 'A full week', mark: '7D', how: 'Win the daily sortie seven days running.', test: r => r.stats.dailyStreak >= 7 },
  { id: 'regular', group: 'flying', so: r => [r.stats.sorties, 10], name: 'Regular', mark: '10×', how: 'Fly 10 sorties.', test: r => r.stats.sorties >= 10 },
  // (`needs`: a part of the game this one cannot be won without, `game.landing`; the hangar lists it only when that is there)
  { id: 'home-again', group: 'flying', needs: 'landing', name: 'Home again', mark: '\u2302', how: 'Land at the airfield.', test: r => r.stats.landings >= 1 },
  { id: 'ten-landings', group: 'flying', needs: 'landing', so: r => [r.stats.landings, 10], name: 'Old hand', mark: '\u230210', how: 'Land at the airfield 10 times.', test: r => r.stats.landings >= 10 },
  { id: 'first-trap', group: 'flying', needs: 'carrier', name: 'Caught the wire', mark: '\u2693', how: 'Land on the carrier.', test: r => r.stats.traps >= 1 },
  { id: 'graduate', group: 'flying', needs: 'school', name: 'Graduate', mark: 'FS', how: 'Finish flight school.', test: r => r.stats.school >= 1 },
  { id: 'new-colours', group: 'flying', name: 'New colors', mark: 'P', how: 'Buy a paint scheme.', test: r => r.stats.bought >= 1 },
  { id: 'first-upgrade', group: 'flying', name: 'Tuned up', mark: 'U', how: 'Buy your first upgrade.', test: upgraded },
  { id: 'three-jets', group: 'flying', so: r => [jets(r), 3], name: 'Three on the line', mark: 'J3', how: 'Own three aircraft.', test: r => jets(r) >= 3 },
  { id: 'six-jets', group: 'flying', so: r => [jets(r), 6], name: 'Six on the line', mark: 'J6', how: 'Own six aircraft.', test: r => jets(r) >= 6 },
  { id: 'all-jets', group: 'flying', so: r => [forSale.filter(id => r.owned.jets.includes(id)).length, forSale.length], name: 'Full hangar', mark: 'J', how: 'Own every aircraft that\'s for sale.', test: r => forSale.every(id => r.owned.jets.includes(id)) },
  { id: 'every-seat', group: 'flying', so: r => [seats(r), JETS.length], name: 'Every seat', mark: String(JETS.length), how: 'Fly a sortie in every aircraft. A test flight counts.', test: r => seats(r) === JETS.length },
  { id: 'every-kind', group: 'campaign', so: r => [kindsWon(r).length, MISSION_KINDS.length], name: 'All trades', mark: '◆', how: `Win a mission of every kind: ${MISSION_KINDS.map(k => (KIND_NAMES[k] ?? k).toLowerCase()).join(', ')}.`, test: r => MISSION_KINDS.length > 0 && kindsWon(r).length === MISSION_KINDS.length },
  ...MISSIONS.map((m, i) => ({ id: `clear-${m.id}`, group: 'campaign', name: m.name, mark: roman(i + 1), how: `Clear the mission ${m.name}.`, test: r => cleared(r, m.id) })),
  // (round 15: and for each of those that open after the campaign; Hard Frost brings the Foxglove)
  ...AFTER.map(([id, name], i) => ({ id: `clear-${id}`, group: 'campaign', name, mark: roman(MISSIONS.length + i + 1), how: `Clear the mission ${name}.`, test: r => cleared(r, id) })),
  // (and for each mission of the acts after the first, numbered as they are, in the mission's own words where it has some: src/acts.js)
  ...ACTS.slice(1).flatMap(a => a.missions.map(m => ({ ...medalOf(m), group: 'campaign', act: a.act, mark: String(numberOf(m.id)), test: r => cleared(r, m.id) }))),
  // proving flights: gold on one course, and gold on every course there is to fly
  { id: 'proving-gold', group: 'flying', name: 'Gold run', mark: '◎', how: 'Fly a proving flight in gold time.', test: r => Object.values(r.proving ?? {}).includes('gold') },
  { id: 'proving-all', group: 'flying', so: r => [PROVING.filter(c => gold(r, c)).length, PROVING.length], name: 'Proving ground', mark: '◎◎', how: provingWords(), test: r => PROVING.length > 0 && PROVING.every(c => gold(r, c)) },
  // the campaign's first act, cleared. It pays (progress.js pays a medal's `pay` once, when it is first held).
  { id: 'campaign', group: 'campaign', so: r => [MISSIONS.filter(m => cleared(r, m.id)).length, MISSIONS.length], name: 'Campaign star', mark: '★', how: `Clear every mission of the first act. Pays ${CAMPAIGN_PAY.toLocaleString('en-US')} credits.`, pay: CAMPAIGN_PAY,
    test: r => MISSIONS.length > 0 && MISSIONS.every(m => cleared(r, m.id)) },
  // and a star for each act after it
  ...ACTS.slice(1).filter(a => a.missions.length).map(a => ({ id: `act-${a.act}`, group: 'campaign', act: a.act, so: r => [a.missions.filter(m => cleared(r, m.id)).length, a.missions.length], name: `${a.name.replace(/^The /, '')} star`, mark: `\u2605${a.act}`,
    how: `Clear every mission of act ${inWords(a.act)}, ${a.name}. Pays ${ACT_PAY.toLocaleString('en-US')} credits.`, pay: ACT_PAY, test: r => a.missions.every(m => cleared(r, m.id)) })),
];

export const medalById = id => MEDALS.find(m => m.id === id) ?? null;

// How near this pilot is to one: { have, need, part } (part 0 to 1; a medal that is held is all of the way there).
export function nearTo(m, r) {
  if (r.medals[m.id]) { const need = m.so ? m.so(r)[1] : 1; return { have: need, need, part: 1 }; }
  const [have, need] = m.so ? m.so(r) : [0, 1];
  return { have: Math.min(have, need), need, part: need > 0 ? Math.min(1, have / need) : 0 };
}
// The medals of a group in the order the hangar shows them: those held, the newest first (one from before the days were
// kept after them, as it stands in the table), then those still to win, the nearest first.
// `there(medal)` says which can be won in this game as it stands (all of them, if it is left out).
const any = () => true;
export function inOrder(group, r, there = any) {
  const at = m => (r.medals[m.id] ? 1e12 + (r.when?.[m.id] ?? 0) : nearTo(m, r).part);
  return MEDALS.map((m, i) => [m, i]).filter(([m]) => m.group === group && there(m)).sort((a, b) => at(b[0]) - at(a[0]) || a[1] - b[1]).map(([m]) => m);
}
// The one nearest to being won: of a group, or of all of them. Null when there is nothing left.
export function nearest(r, group = null, there = any) {
  let best = null, far = -1;
  for (const m of MEDALS) if (!r.medals[m.id] && there(m) && (!group || m.group === group)) { const p = nearTo(m, r).part; if (p > far) { far = p; best = m; } }
  return best;
}
// The last few won, the newest first. (Two of the same second: the later in the table first, as the harder one.)
export function newest(r, n = 8) {
  return MEDALS.map((m, i) => [m, i]).filter(([m]) => r.medals[m.id] && r.when?.[m.id]).sort((a, b) => r.when[b[0].id] - r.when[a[0].id] || b[1] - a[1]).slice(0, n).map(([m]) => m);
}
