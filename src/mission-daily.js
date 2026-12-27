// The daily sortie: one mission a day, made from the date alone, so everybody who flies on that day flies the same one.
// Nothing is fetched and nothing is sent: the date is the seed. It is an ordinary mission (the fields are those of
// mission-data.js), so the rules, the readout and the debrief need know little about it. No page in here: it runs in Node.
//
//   dayKey(date)        '2026-12-25', by the player's own clock
//   dailyFor(key, kinds)  that day's mission, id 'daily', with `daily: { key, twist }` (kinds: the arsenal's kinds of enemy)
//   readDaily, recordDay, streakOn, payFor    the record kept under game.store key 'daily'
import { POINTS, TARGETS, SCORE, LEVELS } from './mission-logic.js';

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayNumber = key => { const [y, m, d] = String(key).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayWords = key => { const [y, m, d] = String(key).split('-').map(Number); return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`; };

// One rule of the day each. `tag` is what the list and the briefing call it; `line` what it means; `not` the jobs it
// does not go with. missions.js holds the player to `rule` ('guns', 'noflares', 'load'); the others are in the data.
export const TWISTS = {
  guns: { tag: 'Guns and rockets only', line: 'No missiles today: the gun and Cinder rockets, which are lent to you.', rule: 'guns', not: ['bombers'] },
  noflares: { tag: 'No flares', line: 'No flares today. Turn hard across a missile, or put cloud or land in its way.', rule: 'noflares' },
  load: { tag: 'One load of missiles', line: 'One load of missiles for the whole flight. Make them count: the gun never runs dry.', rule: 'load' },
  fuel: { tag: 'Low fuel', line: 'You are low on fuel. When the clock runs out, so does the flight.', not: ['hold'] },
  once: { tag: 'One life, double pay', line: 'Shot down once, and it is over. The first win of the day pays double.', pay: 2 },          // (round 22: by itself it was the dull one: nothing to see and nothing to gain)
  aces: { tag: 'Aces', line: 'Their best are up today: there is an ace in every group.', not: ['strike'] },
  gunship: { tag: 'Gunship', line: 'A gunship is out, low and slow. Come down on it from straight above, where its guns cannot reach.', kind: 'gunship', not: ['bombers'] },
  jammer: { tag: 'Jammer', line: 'A jammer is up: no lock holds near it. Bring it down first.', kind: 'jammer', not: ['strike'] },       // (only where the fight has one)
  helis: { tag: 'Helicopters', line: 'Helicopters are out, low over the land. A lock is slow to come on one down there: the gun is quicker.', kind: 'heli', n: 3, over: true, not: ['sweep', 'bombers', 'convoy', 'strike'] },       // (src/heli.js)
  // (round 22. `from`: the first day they can come up, so that nobody's sortie changed on the day they were added)
  pair: { tag: 'Two of ours', line: 'Two of ours are out there with fighters on their tails. Get them off, and they fly with you for a while.', job: true, from: '2026-12-28', not: ['bombers', 'strike'] },       // (src/mission-moments.js, Day)
  skimmer: { tag: 'Skimmer', line: 'A skimmer is out: huge, fast, and five metres over the water. Come down low to lock it, and keep off its stern.', kind: 'skimmer', tough: 0.62, at: 28, from: '2026-12-28', not: ['bombers', 'strike'] },       // (src/skimmer.js)
};

// The strikes' ground: places known to be level (Mission 6's on Stonewake, the range's on Kiln Head)
const GROUND = {
  Stonewake: [['radar', 200, -700], ['gun', 0, -500], ['fuel', -900, -800], ['gun', -855, -720], ['missile', 900, -800], ['missile', 300, 300], ['gun', -300, 400]],
  'Kiln Head': [['radar', 0, -800], ['fuel', 0, 700], ['gun', 600, 500], ['gun', -500, 300], ['missile', 300, 450], ['missile', -500, -400], ['gun', 500, -400]],
};
const NAMES = [['Quiet', 'Salt', 'Iron', 'Paper', 'Broken', 'Blind', 'Grey', 'Slow', 'Copper', 'Hollow', 'Bitter', 'Bright'], ['Harbour', 'Lantern', 'Compass', 'Anchor', 'Sparrow', 'Meridian', 'Ledger', 'Signal', 'Kettle', 'Ferry', 'Marker', 'Orchard']];

// The day's own dice: the same numbers for the same date, whatever else has used Math.random.
function dice(seed) {
  let n = Math.imul(seed, 0x9E3779B1) | 0;
  const roll = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { roll, pick: a => a[Math.floor(roll() * a.length)], n: (a, b) => a + Math.floor(roll() * (b - a + 1)), side: () => (roll() < 0.5 ? -1 : 1) };
}

const JOBS = {
  sweep(D, ace) {
    const s = D.side(), island = D.pick(['Lantern Atoll', 'Gull Rocks', 'Stonewake', 'Kiln Head']);
    return {
      place: island, kind: 'dogfight', goal: { island, reach: 2600 }, start: { out: 12000 }, par: 240,
      text: `Three groups of raiders near ${island}, one after another. Clear the sky.`,
      suits: { by: 'turn', text: 'One that turns well does best here.' },
      phases: [
        { goal: 'Clear the first group', plan: 'The first group: drones and fighters', objective: { type: 'destroyAll' }, rest: 4,
          groups: [{ n: D.n(2, 4), kind: 'drone', bearing: 12 * s, distance: 6000, hold: 14 }, { n: 1, at: 12, kind: ace ?? 'fighter', bearing: -35 * s, distance: 7000, hold: 10 }] },
        { goal: 'Clear the second group', plan: 'The second: fighters from both sides', objective: { type: 'destroyAll' }, rest: 4,
          groups: [{ n: 2, kind: 'fighter', bearing: 70 * s, distance: 7500, hold: 9 }, { n: ace ? 1 : 2, at: 16, kind: ace ?? 'fighter', bearing: -80 * s, distance: 7500, hold: 9 }] },
        { goal: 'Beat the last of them', plan: 'The last: an ace and his escort', objective: { type: 'destroyAll' },
          groups: [{ n: 1, kind: 'ace', bearing: 0, distance: 8000, hold: 8 }, { n: D.n(1, 2), kind: ace ?? 'fighter', bearing: 16 * s, distance: 8600, hold: 10 }] },
      ],
    };
  },
  bombers(D, ace) {
    const s = D.side();
    return {
      place: 'Harrow', kind: 'defence', goal: { island: 'Harrow', reach: 2600 }, start: { out: 30000 }, leaks: 3, par: 240,
      text: 'Six bombers in two waves are making for the base on Harrow. Stop them.',
      suits: { by: 'speed', text: 'Fast does well here: there is a lot of sky to cross.' },
      phases: [
        { goal: 'Stop the bombers', plan: 'First wave: three bombers and their escort', objective: { type: 'protect' }, rest: 0,
          groups: [{ n: 3, kind: 'heavy', run: 25000, side: 0, height: 3000 }, { n: ace ? 1 : 2, kind: ace ?? 'fighter', run: 24000, side: 3 * s, height: 3300, hold: 14 }] },
        { goal: 'Stop the second wave', plan: 'Second wave: three more, from another side', objective: { type: 'protect' },
          groups: [{ n: 3, kind: 'heavy', run: 23000, side: 34 * s, height: 2800 }, { n: ace ? 1 : 2, kind: ace ?? 'fighter', run: 22000, side: 30 * s, height: 3100, hold: 12 }] },
      ],
    };
  },
  convoy(D, ace) {
    const s = D.side(), n = D.n(2, 3);
    return {
      place: 'Kiln Head', kind: 'strike', goal: { island: 'Kiln Head', reach: 3200 }, start: { out: 15000 }, leaks: 2, par: 230,
      through: { one: 'A cargo ship', many: 'cargo ships', row: 'Ships through', why: 'Too many ships got through' },
      text: `A warship is bringing ${n === 3 ? 'three' : 'two'} cargo ships to Kiln Head. Sink the cargo ships.`,
      suits: { by: 'armour', text: 'Slow and tough does well here: the warship hits hard.' },
      phases: [{ goal: 'Sink the cargo ships', plan: 'Sink the cargo ships before they reach the island', objective: { type: 'sink' },
        groups: [{ ships: ['escort', ...Array(n).fill('cargo')], run: 8400, side: 26 * s, speed: 15 }, { n: ace ? 1 : 2, kind: ace ?? 'fighter', run: 8000, side: 20 * s, height: 2600, hold: 13 }, { n: 2, at: 60, kind: 'drone', bearing: 140 * s, distance: 6500, hold: 6 }] }],
    };
  },
  strike(D, ace, guns) {
    const island = D.pick(Object.keys(GROUND)), all = GROUND[island], skip = D.n(3, all.length - 1), sites = all.filter((_, i) => i !== skip).slice(0, guns ? 4 : 6);        // (one gun or missile site stands down today; which, is the day's. With no missiles, four are plenty)
    return {
      place: island, kind: 'strike', goal: { island, reach: 2600 }, start: { out: 13000 }, par: 250,
      text: guns ? `Four targets on ${island}: a radar, fuel, and what guards them.` : `Six targets on ${island}: a radar, fuel, and the guns and missile sites that look after them.`,
      suits: { by: 'armour', text: 'Slow and tough does well here: the ground shoots back.' },
      phases: [{ goal: 'Destroy the targets', plan: `Destroy all ${guns ? 'four' : 'six'} targets`, objective: { type: 'targets' },
        groups: [{ sites: sites.map(([kind, x, z]) => ({ kind, x, z })) }, { n: guns ? 1 : 2, at: 25, kind: guns ? 'drone' : 'fighter', run: 6500, side: 120, height: 2500, hold: 10 }] }],
    };
  },
  hold(D, ace) {
    const s = D.side();
    return {
      place: 'Harrow', kind: 'hold-out', goal: { island: 'Harrow', reach: 2600 }, start: { out: 9000 },
      text: 'Hold the sky over Harrow for two and a half minutes. They will keep coming.',
      suits: { by: 'missiles', text: 'An aircraft with plenty of missiles does well here.' },
      phases: [{ goal: 'Hold the sky', plan: 'Stay in the air for two and a half minutes', objective: { type: 'survive', seconds: 150 },
        groups: [{ n: 2, kind: 'fighter', bearing: 20 * s, distance: 6500, hold: 10 }, { n: 1, at: 60, kind: 'ace', bearing: -60 * s, distance: 7500, hold: 7 }, ...(ace ? [{ n: 1, at: 100, kind: 'ace', bearing: 120 * s, distance: 7500, hold: 7 }] : [])],
        reinforce: { keep: 3, n: 2, every: 10, first: 22, hold: 7, run: 7500, sides: [90 * s, -130 * s, 30 * s, 180], kinds: ['drone', 'fighter'] } }],
    };
  },
};
const FUEL = { sweep: 210, bombers: 230, convoy: 200, strike: 230 };       // seconds, when fuel is the day's twist
// What each rank takes, as a share of what the day's sortie is worth (flown by the stand-ins of tools/missionranks.node.mjs).
const SHARE = { sweep: [1.06, 0.9, 0.62], bombers: [0.95, 0.82, 0.58], convoy: [1.02, 0.76, 0.48], strike: [1.06, 0.9, 0.6], hold: [1.05, 0.86, 0.45] };
const SKIES = ['dawn', 'noon', 'dusk', 'overcast', 'night', 'storm', 'mist', 'rainbow'];

// What a day's mission is worth to a pilot who shoots everything down, sinks and destroys it all, and takes no hits.
function worth(m) {
  let n = SCORE.clear;
  for (const p of m.phases) {
    for (const g of p.groups) { if (g.ships) for (const k of g.ships) n += k === 'cargo' ? POINTS.cargo : 0; else if (g.sites) for (const t of g.sites) n += TARGETS[t.kind]; else if (!g.over) n += g.n * (POINTS[g.kind] ?? POINTS.fighter); }
    if (p.reinforce) n += 2600;       // (about what the top-ups of two and a half minutes come to)
  }
  return n;
}

export function dailyFor(key, kinds = []) {
  const D = dice(dayNumber(key)), jobs = Object.keys(JOBS), job = D.pick(jobs);
  const twists = Object.keys(TWISTS).filter(t => !(TWISTS[t].from > key) && !TWISTS[t].not?.includes(job) && (!TWISTS[t].kind || kinds.includes?.(TWISTS[t].kind)));
  // (round 24: no stand-in, sharp or slow, ever came home from a warship on one life: such a day has two of ours to help instead)
  const drawn = D.pick(twists), twist = drawn === 'once' && job === 'convoy' && twists.includes('pair') ? 'pair' : drawn, T = TWISTS[twist], sky = D.pick(SKIES), m = JOBS[job](D, twist === 'aces' ? 'ace' : null, twist === 'guns'), name = `${D.pick(NAMES[0])} ${D.pick(NAMES[1])}`;
  if (T.kind) m.phases[0].groups.push({ n: T.n ?? 1, at: T.at ?? 3, kind: T.kind, bearing: 0, distance: 8500, hold: 20, over: T.over, tough: T.tough });
  if (T.job) m.phases[0].groups.push({ n: 2, at: 4, kind: 'fighter', job: true, bearing: 25, distance: 2600 });
  m.phases[0].start = { toast: T.tag };
  const all = (worth(m) + (T.job ? 700 : 0)) * (twist === 'guns' && job === 'hold' ? 0.85 : 1), up = f => Math.round(all * f / 100) * 100;
  return {
    id: 'daily', name, sky, ...m, blurb: T.tag, expect: T.line, brief: [m.text],
    lives: twist === 'once' ? 0 : 3, time: twist === 'fuel' ? FUEL[job] : undefined,
    ranks: { S: up(SHARE[job][0]), A: up(SHARE[job][1]), B: up(SHARE[job][2]) },
    daily: { key, twist, job, rule: T.rule ?? null },
  };
}

// ---- the record: { day, best, rank, time, level, tries, won, last, streak, longest, days }
//   log: the best rank and score of each day won in the last week, [[day, rank, score], ...], for the card
//   day: the day best, rank, time, level and tries belong to; last: the last day one was won; streak: days running, up to last
export function readDaily(text) { try { const o = JSON.parse(text || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
// The day's own part of it (nothing yet, on a new day).
export const dayOf = (rec, key) => (rec.day === key ? { best: rec.best ?? 0, rank: rec.rank ?? null, time: rec.time ?? 0, level: rec.level ?? null, tries: rec.tries ?? 0, won: !!rec.won } : { best: 0, rank: null, time: 0, level: null, tries: 0, won: false });
// Days running as things stand on this day: one won yesterday still counts, since today's can still be flown.
export const streakOn = (rec, key) => (rec.last && dayNumber(key) - dayNumber(rec.last) >= 0 && dayNumber(key) - dayNumber(rec.last) <= 1 ? rec.streak ?? 0 : 0);
// The days won within a week of this one (a record from before the log was kept gives the day it holds).
function logOf(rec, key) {
  const now = dayNumber(key), had = Array.isArray(rec.log) ? rec.log.filter(d => Array.isArray(d) && typeof d[0] === 'string') : rec.won && rec.day ? [[rec.day, rec.rank ?? 'C', rec.best ?? 0]] : [];
  return had.filter(d => now - dayNumber(d[0]) >= 0 && now - dayNumber(d[0]) < 7);
}
// The last seven days, today last, for the card: [{ key, letter (of the weekday), rank (null: not won), score, today }].
export function weekOf(rec, key) {
  const log = logOf(rec, key), now = dayNumber(key);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date((now - 6 + i) * 864e5), k = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`, w = log.find(x => x[0] === k);
    return { key: k, letter: DAYS[d.getUTCDay()].slice(0, 2), rank: w ? w[1] : null, score: w ? w[2] : 0, today: i === 6 };
  });
}
export const payFor = (streak, twist = null) => (300 + 100 * Math.min(7, Math.max(1, streak))) * (TWISTS[twist]?.pay ?? 1);       // the first win of a day: 400, and 100 more for each day running, to 1,000; twice that on a day of one life
// Fold one flight in: { rec, first (the first win of this day), better (the day's best score beaten) }.
export function recordDay(rec, key, r) {
  const was = dayOf(rec, key), next = { ...rec, day: key, ...was, tries: was.tries + 1 }, first = r.won && !was.won, better = r.won && r.score > was.best;
  if (better) { next.best = r.score; next.rank = r.rank; next.time = Math.round(r.time); next.level = LEVELS[r.level] ? r.level : 'normal'; }
  if (better) next.log = [...logOf(rec, key).filter(d => d[0] !== key), [key, r.rank, r.score]];
  if (first) { next.won = true; next.streak = streakOn(rec, key) + 1; next.last = key; next.longest = Math.max(rec.longest ?? 0, next.streak); next.days = (rec.days ?? 0) + 1; }
  return { rec: next, first, better };
}
