// Which aircraft for this mission? Pure thinking, no page: two aircraft out of the ones that can be had, best first,
// and one line each that says why, in figures against the aircraft being flown. What a mission leans on is its own
// `suits.by` (docs/MISSIONS.md); the numbers are the hangar's (src/airframes.js). Advice only: nothing is locked.
import { AIRFRAMES, power, forSale } from './airframes.js';

const guns = a => a.gun ?? 1, load = a => (a.missiles ?? 60) / 60, special = a => a.special ?? 1;
// What each kind of mission asks for: the thing itself, and what helps beside it (a smaller part of the score)
const ASKS = {
  armour: { is: a => a.armour, score: a => a.armour * (load(a) * special(a)) ** 0.2 * guns(a) ** 0.15 * (a.quiet ?? 1) ** 0.3 },
  turn: { is: a => a.fly.turn, score: a => a.fly.turn * (a.fly.roll * power(a)) ** 0.25 * (a.armour * load(a)) ** 0.2 },
  speed: { is: a => a.fly.top, score: a => a.fly.top * power(a) ** 0.1 },
  missiles: { is: a => load(a), score: a => (load(a) * special(a)) ** 0.6 * a.armour ** 0.4 * (a.eyes ?? 1) ** 0.3 },
};
export const asksFor = m => (m?.suits?.by in ASKS ? m.suits.by : 'turn');      // (a duel says nothing: turning wins it)
const percent = r => Math.round(Math.abs(r - 1) * 100);
// Why this one, against the one flown now (`top`: nothing suits the mission better)
export function whyFor(by, a, mine, top = false) {
  if (a.id === mine.id) return top ? 'You fly it now. None suits it better' : 'You fly it now. The best you have for this';
  if (by === 'missiles' && a.missiles === mine.missiles) return `As many missiles as your ${mine.short}${a.armour > mine.armour * 1.04 ? ', and it takes more hits' : ''}`;
  if (by === 'missiles') return `${a.missiles} missiles; your ${mine.short} has ${mine.missiles}`;
  const r = ASKS[by].is(a) / ASKS[by].is(mine), d = percent(r), than = `than your ${mine.short}`;
  if (d < 2) return `As good as your ${mine.short} for this`;
  const words = { armour: `${d}% ${r > 1 ? 'more' : 'fewer'} hits ${than}`, turn: `turns ${d}% ${r > 1 ? 'quicker' : 'slower'} ${than}`, speed: `${d}% ${r > 1 ? 'faster' : 'slower'} ${than}` }[by];
  const line = r < 1 ? `Next best: ${words}` : by === 'armour' ? `Takes ${words}` : words;
  return line[0].toUpperCase() + line.slice(1);
}
// Two for this mission: [{ id, why, own }]. The best of those the player has comes first, then the best there is; when
// that is the same one, the next best. An aircraft that is a prize not yet won is not named. With `credits` given, one
// that can be paid for now and suits the mission better than any he has is named instead of one that cannot.
export function twoFor(mission, mine, owns, { all = AIRFRAMES, credits = 0 } = {}) {
  const by = asksFor(mission), can = all.filter(a => owns(a.id) || forSale(a)).sort((x, y) => ASKS[by].score(y) - ASKS[by].score(x));
  const have = can.find(a => owns(a.id)), better = have ? can.slice(0, can.indexOf(have)) : can;
  const best = better.find(a => owns(a.id) || a.price <= credits) ?? can.find(a => a !== have);
  return [have, best].filter(Boolean).map(a => ({ id: a.id, own: !!owns(a.id), why: whyFor(by, a, mine, a === can[0]) }));
}
