// The jets there are to fly: each one's name, price and character in numbers. One table, pure data, no page and
// no 3D in here (tools/progresstest.node.mjs reads it in plain Node). Each jet after the first is a module of its own
// (src/airframe-<id>.js: its numbers and the measurements of its shape); airframe-shape.js builds the shapes.
//
//   fly       what the airframe multiplies in the flying (src/flight.js, beside the upgrade multipliers; upgrades
//             still apply on top): top speed, thrust, turn (pitch and turn rate) and roll
//   armour    how much the jet can take, against the first jet's 1: every hit's damage is divided by it
//   missiles  standard missiles carried before any upgrade (the missiles upgrade adds its 10 a level on top)
//   special   multiplies the rounds of every special weapon carried; gun multiplies the gun's damage; engines 1 or 2
//   fly.mass, fly.stall, fly.grip   how heavy it feels, how slowly it can fly, how well it keeps its speed in a
//             turn, each against the first jet's 1 (the flying part makes them felt; left out, they are 1)
//   fly.vector  0 to 1: how much of its steering its jet pipes do. They steer at any speed, so the nose keeps
//             answering where a wing alone has gone soft (left out, 0)
//   prize     the medal that gives it (src/medals.js): it is not for sale, and its price is Infinity (see forSale)
//   era       its age: 'early' (the first swept-wing jets), 'classic' (the big fast jets that followed) or 'modern'.
//             Every aircraft says one (ERAS below); the sound and the cockpit tell an early jet by it
//
// NINE CHARACTERS (tools/hangarnumberstest.node.mjs flies every one and holds the table to these):
//   sf26 Ashwing     the all-rounder: no number below the standard, and free
//   cj3 Pennant      the cheapest: simple, slow, a good gun, few missiles
//   tb12 Wishbone    the lightest, rolls quickest, breaks easily
//   dl9 Quickthorn   quickest off the mark (the most thrust for its weight), sharp in the turn, thin-skinned
//   aj8 Ironbark     the slowest and the toughest, the biggest gun: best against ships and ground targets
//   st44 Bulwark     the fast heavy: second for speed and for armour, wide in the turn, needs its speed
//   vg31 Longreach   the fastest
//   fs17 Switchback  turns tightest
//   bw52 Broadleaf   carries the most (missiles and specials), turns widest
// and the tenth, which no credits buy (round 11):
//   vt70 Wolfsbane   flies slowest and turns in the smallest circle; loses its speed, thin-skinned
// and the second ten (round 15), each won with a medal and best at one thing:
//   lb09 Sundew      the smallest: rolls quickest, breaks soonest       nf12 Lantern    early, radar that sees further, four cannon
//   cd33 Larkspur    a nose that comes round first                      gw34 Riptide    the deck's own: calm when slow, sturdy
//   bx27 Halyard     keeps its speed in a turn as no other              pa60 Nettle     slow, low, and carries more specials than any but one
//   sj50 Slipjib     fast, light, steady at speed                        sv21 Foxglove   hard to lock on to
//   qm88 Palisade    four engines, armour and missiles                  hd90 Stormglass the fastest of all
//   quiet   how much longer an enemy's missile takes to lock on to it (left out, 1); eyes  how much further its own lock reaches (left out, 1)
//   voice   'propfan': its engine is not a jet's (left out: by its era and size)
// PRICES. Assumed: flying pays about 200 credits a minute (PACE below). No aircraft costs more than an hour of
// that, the cheapest an eighth of an hour; docs/HANGAR.md ("What it all costs") has the whole sum.
// The first jet's numbers are all exactly 1 (and 60 missiles), so it flies and fights as it always has.
import dl9 from './airframe-dl9.js';
import st44 from './airframe-st44.js';
import vg31 from './airframe-vg31.js';
import fs17 from './airframe-fs17.js';
import bw52 from './airframe-bw52.js';
import aj8 from './airframe-aj8.js';
import cj3 from './airframe-cj3.js';
import tb12 from './airframe-tb12.js';
import vt70 from './airframe-vt70.js';
import lb09 from './airframe-lb09.js';
import nf12 from './airframe-nf12.js';
import cd33 from './airframe-cd33.js';
import gw34 from './airframe-gw34.js';
import bx27 from './airframe-bx27.js';
import pa60 from './airframe-pa60.js';
import sj50 from './airframe-sj50.js';
import sv21 from './airframe-sv21.js';
import qm88 from './airframe-qm88.js';
import hd90 from './airframe-hd90.js';
import { THIRD } from './airframes-third.js';

export const FIRST_JET = 'sf26';

// To add a jet: write its module (copy src/airframe-dl9.js), import it here and add it to this list. Nothing else
// needs to know: the record, the Jets tab, the medal for owning every jet and the shape builder all read this list.
export const AIRFRAMES = [
  {
    id: 'sf26', name: 'SF-26 Ashwing', short: 'Ashwing', kind: 'All-rounder', price: 0, serial: 'SF 26-117',
    about: 'The jet you know. Nothing it does badly.',
    fly: { top: 1, thrust: 1, turn: 1, roll: 1 }, armour: 1, missiles: 60,      // (its shape is built in detail by src/jet-detail.js)
    special: 1, gun: 1, engines: 2, era: 'modern',
  },
  dl9,
  st44,
  cj3, tb12, aj8, vg31, fs17, bw52,      // (round 4: six more, cheapest first)
  vt70,                                  // (round 11: the prize for the last mission)
  lb09, nf12, cd33, gw34, bx27, pa60, sj50, sv21, qm88, hd90,      // (round 15: ten more, each won with a medal, the easiest first)
  ...THIRD,                              // (round 42: three an act, each won in its act)
];

// An aircraft's age in the player's words (round 7). One that says none, or one not known, counts as modern.
export const ERAS = { early: 'Early jet', classic: 'Classic', modern: 'Modern' };
export const eraOf = a => (Object.hasOwn(ERAS, a?.era) ? a.era : 'modern');

export const airframeById = id => AIRFRAMES.find(a => a.id === id) ?? null;
export const JET_IDS = AIRFRAMES.map(a => a.id);
// An aircraft that is won, not bought, has `prize`: the id of the medal that gives it. prizeOf(medal) is the aircraft
// that medal gives, or null.
export const forSale = a => !!a && !a.prize && Number.isFinite(a.price);
export const prizeOf = medal => AIRFRAMES.find(a => a.prize && a.prize === medal) ?? null;
export const prizesOf = medal => AIRFRAMES.filter(a => a.prize && a.prize === medal);          // (round 42: the Nightwharf gives two)
// The aircraft still to be won in an act: the first of its missions, in their order, that brings one he has not got: { a, mission } or null. missions: the act's; owns(id): has he it?
export function nextWon(missions, owns = () => false) { for (const m of missions ?? []) for (const a of prizesOf(`clear-${m.id}`)) if (!owns(a.id)) return { a, mission: m }; return null; }
// the order the hangar lists them in: the one every pilot has, then cheapest first, then the prizes
export const SHOP = [...AIRFRAMES].sort((a, b) => (a.price === b.price ? 0 : a.price - b.price));

// What the prices were set against: credits a minute of flying (a wave of four fighters and its bonus every three
// minutes in free flight, or a mission of six to eight minutes that pays 1,500 to 2,500).
export const PACE = { perMinute: 200 };
export const minutesFor = credits => credits / PACE.perMinute;

// The five numbers that show as bars in the hangar: [label, 0 to 100]. Half way is the first jet.
// "Power" is thrust against weight: how quickly it gathers speed as the throttle opens, which is what a pilot
// feels (a light aircraft with a middling engine is away sooner than a heavy one with a strong engine).
const bar = x => Math.round(Math.min(1, Math.max(0.06, (x - 0.6) / 0.8)) * 100);
export const power = a => a.fly.thrust / (a.fly.mass ?? 1);
export function bars(a) {
  return [
    ['Speed', bar(a.fly.top * a.fly.top)], ['Power', bar(power(a))], ['Turn', bar(a.fly.turn)],
    ['Roll', bar(a.fly.roll)], ['Armour', bar(a.armour)],
  ];
}

// The rest in plain words, so the hangar needs no wall of bars. How it handles: the three numbers the flying part
// makes felt, each named only when it is clearly off the first jet's 1.
const HANDLING = [
  ['mass', 1.12, 'Heavy', 0.9, 'Light'],
  ['stall', 1.06, 'Needs its speed', 0.9, 'Steady when slow'],
  ['grip', 1.08, 'Holds speed in a turn', 0.92, 'Loses speed in a turn'],
];
export function handling(a) {
  const out = [];
  for (const [key, hi, more, lo, less] of HANDLING) {
    const v = a.fly[key] ?? 1;
    if (v >= hi) out.push(more); else if (v <= lo) out.push(less);
  }
  return out.length ? out : ['Even-handed'];
}
// What it carries, against the first jet: missiles as a number, specials and the gun as a share more or less.
const share = (x, what) => { const p = Math.round((x - 1) * 100); return p ? `${what} ${p > 0 ? '+' : '\u2212'}${Math.abs(p)}%` : null; };
export function carries(a) {
  return [`${a.missiles} missiles`, share(a.special ?? 1, 'specials'), share(a.gun ?? 1, 'gun'), (a.engines ?? 2) === 1 ? 'one engine' : a.engines === 4 ? 'four engines' : null].filter(Boolean);
}
// What it can do that no bar shows, in a line, or '' (round 15): hard to see, sees further, steers with its nozzles.
export function gifts(a) {
  const p = v => Math.round((v - 1) * 100);
  return [a.quiet > 1 ? `Hard to see: missiles take ${p(a.quiet)}% longer to lock on to you` : null, a.eyes > 1 ? `Sharp radar: you lock on from ${p(a.eyes)}% further out` : null,
    a.fly?.vector ? 'Nozzles that steer: it turns when it\'s slow' : null].filter(Boolean).join('. ');
}

// The rounds of a special weapon an aircraft really takes off with: whole salvos, rounded as the fight rounds them
// (combat.js `_carried`, before any upgrade). `w` is a weapon from game.arsenal.weapons ({ carried, burst }).
export function rounds(a, w) {
  const carried = w?.carried, burst = w?.burst > 0 ? w.burst : 1;
  if (!(carried > 0)) return null;
  return Math.max(burst, Math.round(carried * (a?.special ?? 1) / burst) * burst);
}

// One aircraft against another in plain words, for the hangar: "Faster, turns wider, takes more hits". The three
// differences that are largest; anything within 4% is not worth a word.
const TRADE = [
  [a => a.fly.top, 'faster', 'slower'], [a => power(a), 'quicker off the mark', 'slower off the mark'],
  [a => a.fly.turn, 'turns tighter', 'turns wider'], [a => a.fly.roll, 'rolls quicker', 'rolls slower'],
  [a => a.armour, 'takes more hits', 'takes fewer hits'], [a => a.missiles, 'carries more', 'carries less'],
];
export function trade(a, mine, most = 3) {
  if (!a || !mine || a.id === mine.id) return '';
  const out = [];
  TRADE.forEach(([of, more, less], i) => {
    const r = of(a) / of(mine);
    // (the load counts for half: missiles differ by far more than anything in the flying, and would always lead)
    if (Math.abs(r - 1) >= 0.04) out.push([Math.abs(Math.log(r)) * (i === 5 ? 0.5 : 1), i, r > 1 ? more : less]);
  });
  if (!out.length) return 'Much the same to fly';
  // the largest few, then said in the table's order: the flying first, the fight after
  const s = out.sort((x, y) => y[0] - x[0]).slice(0, most).sort((x, y) => x[1] - y[1]).map(x => x[2]).join(', ');
  return s[0].toUpperCase() + s.slice(1);
}

// What the fight needs to know about the jet being flown: this is published as game.progress.airframe.
// (special multiplies the rounds of every special weapon carried, gun the gun's damage, engines is 1 or 2: all
// optional in an entry; era is always one of ERAS' three. Round 15: engines may be 4; quiet: an enemy's lock takes that
// much longer; eyes: the player's own lock reaches that much further; voice: a sort of engine of its own, src/audio.js)
export const fighting = a => ({
  id: a.id, name: a.name, kind: a.kind, armour: a.armour, missiles: a.missiles,
  special: a.special ?? 1, gun: a.gun ?? 1, engines: a.engines ?? 2, quiet: a.quiet ?? 1, eyes: a.eyes ?? 1, fly: a.fly, era: eraOf(a), ...(a.voice ? { voice: a.voice } : {}),
});
