// The pilot's saved record: credits, totals, medals, what is owned and what is chosen.
//
// Pure logic with no page in it, so it runs in plain Node (tools/progresstest.node.mjs). hangar.js gives it the
// device's storage, the game's clock and the notice board, and passes on the news from the fight and the missions.
import { FREE_PAINTS, DEFAULT_PAINT, PAINTS, RIVAL_PAINTS, paintById } from './paint.js';
import { MEDALS } from './medals.js';
import { UPGRADES, MAX_LEVEL, upgradePrice } from './upgrades.js';
import { AIRFRAMES, FIRST_JET, airframeById, fighting } from './airframes.js';
import { GRADES, GRADE_PAY, merit, gradeFor, standing } from './progress-career.js';

export const VERSION = 4;                      // 2 added upgrades and special weapons, 3 more jets, 4 a record for each aircraft; older saves still load
export const KEY = 'pilot';                    // the name the record is saved under in game.store
export const RANKS = ['C', 'B', 'A', 'S'];     // worst to best
export const JET = FIRST_JET;                  // the jet every pilot starts with (the jets are in airframes.js)

// What things pay, in credits. A kill pays by what was shot down (the arsenal's kinds of enemy and ship; a kind not
// listed here pays `missile`), and one made with the gun pays `gunExtra` on top: so a fighter is 100, or 150 by gun.
// Round 4, with nine aircraft to buy: the first win of each mission pays `firstWin` on top, so a new pilot's first
// won mission all but buys the cheapest aircraft by itself (src/airframes.js has the prices and what they assume).
export const PAY = {
  missile: 100, gun: 150, clear: 150, mission: 400, rank: { S: 800, A: 500, B: 250, C: 100 },
  kind: { fighter: 100, drone: 40, heavy: 250, ace: 300, cargo: 200, escort: 400, jammer: 250, gunship: 400, heli: 120, lifter: 150, winged: 120, skimmer: 450 }, gunExtra: 50,
  // (a jet driven off, hurt and let go, pays half of what it would have; a great ship pays for itself, src/fortress.js)
  firstWin: 600,
  firstFlight: 200,                             // the first sortie in each aircraft (a test flight counts): a minute's flying, 1,800 for all nine
};

// What is paid once in a pilot's life, however long is flown: a first sortie in every aircraft, every medal that
// pays (the campaign's), every grade from cadet up, and the first win of every mission (`missions`: how many there are). The price sums in
// docs/HANGAR.md and the check on how long the shop takes (tools/progresstest.node.mjs) take it off.
export const oncePay = (missions = 0) => AIRFRAMES.length * PAY.firstFlight + MEDALS.reduce((n, m) => n + (m.pay ?? 0), 0) + GRADE_PAY + Math.max(0, missions) * PAY.firstWin;

const STATS = ['missileKills', 'gunKills', 'sorties', 'time', 'shotDown', 'hits', 'waves', 'cleanWaves', 'bestStreak',
  'missionsFlown', 'missionsCleared', 'bought', 'earned', 'spent',      // (bought: paint schemes; spent: credits on anything)
  'jammers', 'gunships', 'gorge', 'cleanMissions', 'dailyStreak',
  'landings', 'longest', 'highest', 'lowest', 'traps', 'driven', 'submarines', 'school'];      // (round 11: for the newer medals. dailyStreak: the longest run of days, as the missions part counts it)
// (round 13: traps: landings on the carrier, which are not among `landings`; driven: hurt jets that ran for home; school: 1 once flight school is done)
// (round 12, for the logbook: landings made; the longest shot, the highest flown and the lowest pass, in metres, 0 for none yet)
const KEPT = 10;                               // how many flights the logbook keeps
const MARKS = 40;                              // and how many kinds of thing any tally may name (a save that has been meddled with stays small)

const PAINT_WITH = { 'clear-nightwharf': 'nightwharf' };      // medal: the scheme that comes with it (LOOK's, src/paint.js)
const NEVER = Object.freeze({ sorties: 0, kills: 0, time: 0 });
export const PROVEN = ['bronze', 'silver', 'gold'];      // a proving flight's medals, worst to best
const count = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const plainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
// a special weapon's id comes from the arsenal part, so all that can be asked of a saved one is that it looks like one
const weaponId = v => typeof v === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(v);
// a tally by name ({ fighter: 12, ace: 1 }), read with the same care as the rest
const tally = d => {
  const out = {};
  if (plainObject(d)) for (const [k, v] of Object.entries(d).slice(0, MARKS)) if (weaponId(k) && count(v) >= 1) out[k] = Math.floor(count(v));
  return out;
};
const add = (t, k) => { if (Object.hasOwn(t, k)) t[k]++; else if (Object.keys(t).length < MARKS) t[k] = 1; };
// one line of the logbook
const flight = d => (!plainObject(d) ? null : {
  at: Math.floor(count(d.at)), jet: airframeById(d.jet) ? d.jet : JET, mode: weaponId(d.mode) ? d.mode : 'free', id: weaponId(d.id) ? d.id : null,
  won: d.won === true ? true : d.won === false ? false : null, rank: RANKS.includes(d.rank) ? d.rank : null,
  kills: Math.floor(count(d.kills)), time: Math.round(count(d.time)), pay: Math.floor(count(d.pay)), lost: Math.floor(count(d.lost)), landed: d.landed ? 1 : 0,
});

export function fresh() {
  const stats = {};
  for (const k of STATS) stats[k] = 0;
  return {
    v: VERSION, credits: 0, stats,
    missions: {},                               // by mission id: { cleared, rank (the best so far), score (the best) }
    medals: {},                                 // by medal id: 1 once earned
    upgrades: Object.fromEntries(UPGRADES.map(u => [u.id, 0])),      // engine, agility, armour, missiles, flares: 0 to 3
    owned: { jets: [JET], paints: [...FREE_PAINTS], weapons: [] },    // weapons: special weapons, by the arsenal's ids
    selected: { jet: JET, paint: DEFAULT_PAINT, weapon: null },       // weapon: the special carried (null: the arsenal's own choice)
    jets: {},                                   // by aircraft id: { sorties, kills, time } flown in it (a test flight counts)
    grade: 0,                                   // how far up from cadet (GRADES in progress-career.js); null in a save from before there were any
    proving: {},                                // by proving course: the best medal flown there in any aircraft ('bronze', 'silver', 'gold')
    // (round 12, all empty in a save from before; the version is unchanged)
    fresh: {},                                  // (round 15) aircraft won and not yet looked at, by id: see read
    kinds: {}, used: {},                        // kills by what was shot down ('fighter', 'escort', ...) and by what did it ('gun', 'missile', a special's id)
    when: {},                                   // by medal id: the second it was earned (since 1970). One earned before this was kept is not in it
    open: null,                                 // null, or while everything stands open (a code: src/open-all.js) what was his own before: { jets, paints, weapons, upgrades }
    log: [],                                    // the last ten flights, newest first: { at, jet, mode, id, won, rank, kills, time, pay, lost, landed }
  };
}

// Every aircraft, every paint, every upgrade at its top, and the special weapons named: his, for as long as `open` is set.
function everything(r, weapons = []) {
  r.owned.jets = AIRFRAMES.map(a => a.id); r.owned.paints = [...new Set([...PAINTS, ...RIVAL_PAINTS].map(p => p.id).concat(r.owned.paints))];
  r.owned.weapons = [...new Set([...r.owned.weapons, ...weapons.filter(weaponId)])]; for (const u of UPGRADES) r.upgrades[u.id] = MAX_LEVEL;
}

// Read a saved record. Anything missing or damaged is put back to a safe value, and a save that cannot be read
// at all gives a fresh record: a bad save must never stop the game starting.
export function read(text) {
  const r = fresh();
  let d = null;
  try { d = typeof text === 'string' && text ? JSON.parse(text) : null; } catch (e) { d = null; }
  if (!plainObject(d)) return r;
  r.credits = Math.floor(count(d.credits));
  const s = plainObject(d.stats) ? d.stats : {};
  for (const k of STATS) r.stats[k] = k === 'time' ? count(s[k]) : Math.floor(count(s[k]));
  if (plainObject(d.missions)) {
    for (const [id, m] of Object.entries(d.missions)) {
      if (!plainObject(m) || id === '__proto__') continue;
      r.missions[id] = { cleared: Math.floor(count(m.cleared)), rank: RANKS.includes(m.rank) ? m.rank : null, score: Math.floor(count(m.score)) };
    }
  }
  if (plainObject(d.medals)) for (const m of MEDALS) if (d.medals[m.id]) r.medals[m.id] = 1;
  const paints = plainObject(d.owned) && Array.isArray(d.owned.paints) ? d.owned.paints : [];
  for (const id of paints) if (typeof id === 'string' && paintById(id) && !r.owned.paints.includes(id)) r.owned.paints.push(id);
  const chosen = plainObject(d.selected) ? d.selected.paint : null;
  if (r.owned.paints.includes(chosen)) r.selected.paint = chosen;
  // (a save from before there were upgrades has none of what follows, and keeps the fresh values)
  const up = plainObject(d.upgrades) ? d.upgrades : {};
  for (const u of UPGRADES) r.upgrades[u.id] = Math.min(MAX_LEVEL, Math.floor(count(up[u.id])));
  const weapons = plainObject(d.owned) && Array.isArray(d.owned.weapons) ? d.owned.weapons.slice(0, 24) : [];
  for (const id of weapons) if (weaponId(id) && !r.owned.weapons.includes(id)) r.owned.weapons.push(id);
  const carried = plainObject(d.selected) ? d.selected.weapon : null;
  if (r.owned.weapons.includes(carried)) r.selected.weapon = carried;
  // (and a save from before there were more jets owns and flies the first one)
  const jets = plainObject(d.owned) && Array.isArray(d.owned.jets) ? d.owned.jets.slice(0, 120) : [];          // (24 until round 42, when there came to be more aircraft than that: the last ones won were forgotten)
  for (const id of jets) if (typeof id === 'string' && airframeById(id) && !r.owned.jets.includes(id)) r.owned.jets.push(id);
  const flown = plainObject(d.selected) ? d.selected.jet : null;
  if (r.owned.jets.includes(flown)) r.selected.jet = flown;
  // (and one from before each aircraft kept its own record starts them all at nothing)
  if (plainObject(d.jets)) {
    for (const a of AIRFRAMES) {
      const j = d.jets[a.id];
      if (plainObject(j)) r.jets[a.id] = { sorties: Math.floor(count(j.sorties)), kills: Math.floor(count(j.kills)), time: count(j.time) };
    }
  }
  // (...unless the pilot has only ever had the first jet: then everything flown so far was flown in it)
  else if (!(d.v >= 4) && r.owned.jets.length === 1 && r.stats.sorties > 0) {
    r.jets[JET] = { sorties: r.stats.sorties, kills: r.stats.missileKills + r.stats.gunKills, time: r.stats.time };
  }
  // (round 11: a save from before there were grades holds null, until promote() says what the record is worth)
  r.grade = Number.isInteger(d.grade) && d.grade >= 0 && d.grade < GRADES.length ? d.grade : null;
  // (round 6: the best medal on each proving course; a save from before has none and starts empty, version unchanged)
  if (plainObject(d.proving)) {
    for (const [c, m] of Object.entries(d.proving).slice(0, 24)) if (weaponId(c) && PROVEN.includes(m)) r.proving[c] = m;
  }
  // (round 12: what the logbook keeps)
  r.kinds = tally(d.kinds); r.used = tally(d.used);
  if (plainObject(d.when)) for (const m of MEDALS) if (r.medals[m.id] && count(d.when[m.id])) r.when[m.id] = Math.floor(d.when[m.id]);
  if (Array.isArray(d.log)) r.log = d.log.slice(0, KEPT).map(flight).filter(Boolean);
  // (everything open, by a code: what was his own before is kept beside it, read with the same care)
  if (plainObject(d.open)) {
    const list = (v, ok) => [...new Set(Array.isArray(v) ? v.slice(0, 80).filter(id => typeof id === 'string' && ok(id)) : [])], u = plainObject(d.open.upgrades) ? d.open.upgrades : {};
    r.open = { jets: [...new Set([JET, ...list(d.open.jets, airframeById)])], paints: [...new Set([...FREE_PAINTS, ...list(d.open.paints, paintById)])], weapons: list(d.open.weapons, weaponId), upgrades: Object.fromEntries(UPGRADES.map(x => [x.id, Math.min(MAX_LEVEL, Math.floor(count(u[x.id])))])) };
    everything(r);
  }
  // (round 15: aircraft won and not yet looked at: 1, he has not even been told; 2, told, but it still stands in the hangar with "New" on it)
  if (plainObject(d.fresh)) for (const id of r.owned.jets) if (d.fresh[id] === 1 || d.fresh[id] === 2) r.fresh[id] = d.fresh[id];
  return r;
}

export class Progress {
  // load() gives the saved text (or null), save(text) keeps it, clock() is seconds of flying so far, and
  // announce(name, detail) tells the rest of the game ('progress:change' and 'medal').
  // `date` is the time of day in seconds since 1970 (for the logbook, and for when a medal was earned).
  constructor({ load = () => null, save = () => {}, clock = () => 0, announce = () => {}, date = () => Math.floor(Date.now() / 1000) } = {}) {
    this._save = save; this._clock = clock; this._announce = announce; this._date = date;
    let text = null;
    try { text = load(); } catch (e) { text = null; }
    this.record = read(text);
    this._flying = false; this._t0 = 0; this._flown = 0; this._counted = false;
    this._streak = 0;               // kills since the jet was last shot down
    this._hit = false;              // has the jet been hit since the last wave was cleared
    this.lastPay = { n: 0, why: '' };
    this._sortie = null;            // the tally of the flight in hand
    this.lastSortie = null;         // { mode, kills, time, credits, shotDown, medals: [names], jet, trial, first } once a flight has ended
    this.trial = null;              // the id of an aircraft being tried before buying (never saved), or null
    this.news = [];                 // what the title screen has still to tell: { grade, name, pay } or { prize: aircraft id }
    this._award(true);              // medals an older save already deserves, without the fanfare
    // (won in a visit that ended before the title could say so: said now)
    for (const id in this.record.fresh) if (this.record.fresh[id] === 1 && !this.news.some(n => n.prize === id)) this.news.push({ prize: id });
  }
  // An aircraft that was won: he has been told of it (the title's card), and then he has seen it (the hangar, or he flew it).
  told(id) { if (this.record.fresh[id] === 1) { this.record.fresh[id] = 2; this._store(); } }
  seen(id) { if (this.record.fresh[id]) { delete this.record.fresh[id]; this._store(); return true; } return false; }
  get fresh() { return Object.keys(this.record.fresh); }

  get credits() { return this.record.credits; }
  get stats() { return this.record.stats; }
  get medals() { return this.record.medals; }
  get missions() { return this.record.missions; }
  get owned() { return this.record.owned; }
  get selected() { return this.record.selected; }
  get upgrades() { return this.record.upgrades; }      // { engine, agility, armour, missiles, flares }, each 0 to 3
  get kills() { return this.record.stats.missileKills + this.record.stats.gunKills; }
  // What has been flown in one aircraft: { sorties, kills, time } (all 0 for one never flown). Read only.
  flownIn(id) { return this.record.jets[id] ?? NEVER; }
  // how many of the aircraft there are have been flown at least once
  get seats() { return AIRFRAMES.filter(a => (this.record.jets[a.id]?.sorties ?? 0) > 0).length; }
  // The jet being flown, as the fight needs it: { id, name, armour, missiles, ... } (src/airframes.js says what each
  // is). On a test flight it is the aircraft being tried, not the one chosen.
  get flying() { return airframeById(this.trial) ?? airframeById(this.record.selected.jet) ?? AIRFRAMES[0]; }
  get airframe() { return fighting(this.flying); }
  // Try an aircraft before buying it: until tryOut(null) the pilot flies it, and nothing about it is saved. Says
  // whether there is such an aircraft. (One already owned is simply chosen: there is nothing to try.)
  tryOut(id) {
    const a = id == null ? null : airframeById(id);
    if (id != null && !a) return false;
    const next = a && !this.owns('jet', a.id) ? a.id : null;
    if (a && !next) return this.select('jet', a.id);
    if (next !== this.trial) { this.trial = next; this._announce('progress:change', this.record); }
    return true;
  }
  // Where the pilot stands from cadet up: { grade, name, merit, next, togo, part } (progress-career.js)
  get standing() { return standing(this.record); }
  // Give out the grade the record has earned, with its credits (for every grade passed on the way). Only between
  // flights: end() does it, and hangar.js once at start-up. Says whether the pilot rose.
  promote() {
    const r = this.record, to = gradeFor(merit(r)), from = r.grade ?? 0;
    if (r.grade !== null && to <= from) return false;
    r.grade = Math.max(from, to);
    let pay = 0;
    for (let i = from + 1; i <= to; i++) pay += GRADES[i].pay;
    if (pay) { r.credits += pay; r.stats.earned += pay; this.lastPay = { n: pay, why: 'grade' }; this.news.push({ grade: to, name: GRADES[to].name, pay }); }
    this._changed();
    if (pay) this._announce('grade', { grade: to, name: GRADES[to].name, pay });
    return pay > 0;
  }
  // the best rank on any mission, or null
  get bestRank() {
    let best = -1;
    for (const id in this.record.missions) best = Math.max(best, RANKS.indexOf(this.record.missions[id].rank));
    return best < 0 ? null : RANKS[best];
  }

  // ---- credits
  earn(n, why = '') {
    n = Math.floor(count(n));
    if (!n) return 0;
    this.record.credits += n; this.record.stats.earned += n;
    this.lastPay = { n, why };
    this._changed();
    return n;
  }
  // Take n credits if they are there. Says whether it did.
  spend(n) {
    n = Math.floor(count(n));
    if (n > this.record.credits) return false;
    if (n) { this.record.credits -= n; this.record.stats.spent += n; this._changed(); }
    return true;
  }

  // ---- owning and choosing
  owns(kind, id) {
    const o = this.record.owned;
    const list = kind === 'paint' ? o.paints : kind === 'jet' ? o.jets : kind === 'weapon' ? o.weapons : null;
    return !!list && list.includes(id);
  }
  // What the next thing costs: a paint scheme, the next level of an upgrade line, or null if there is nothing to buy.
  price(kind, id) {
    if (kind === 'paint') return paintById(id) && !this.owns('paint', id) ? paintById(id).price : null;
    if (kind === 'upgrade') return id in this.record.upgrades ? upgradePrice(this.record.upgrades[id] + 1) : null;
    if (kind === 'jet') return airframeById(id) && !airframeById(id).prize && !this.owns('jet', id) ? airframeById(id).price : null;
    return null;
  }
  // Buy something and put it to use. Gives back 'ok', 'owned', 'max' (an upgrade line already at the top), 'short'
  // (not enough credits), 'prize' (an aircraft that is won, not sold) or 'unknown'.
  //   buy('paint', id)            a paint scheme, which goes straight on
  //   buy('upgrade', id)          the next level of 'engine', 'agility', 'armour', 'missiles' or 'flares'
  //   buy('jet', id)              another jet, which is then the one flown
  //   buy('weapon', id, price)    a special weapon, which is then the one carried. The weapons are the arsenal
  //                               part's, so the hangar says what this one costs (upgrades.js prices them).
  buy(kind, id, price) {
    const r = this.record;
    let cost;
    if (kind === 'paint') {
      const item = paintById(id);
      if (!item || item.won) return 'unknown';      // (`won`: earned, never sold)
      cost = item.price;
    } else if (kind === 'upgrade') {
      if (!Object.hasOwn(r.upgrades, id)) return 'unknown';
      if (r.upgrades[id] >= MAX_LEVEL) return 'max';
      cost = upgradePrice(r.upgrades[id] + 1);
    } else if (kind === 'jet') {
      const item = airframeById(id);
      if (!item) return 'unknown';
      if (item.prize && !this.owns('jet', id)) return 'prize';      // (won with a medal, never sold: see _award)
      cost = item.price;
    } else if (kind === 'weapon') {
      if (!weaponId(id) || !Number.isFinite(price) || price < 0) return 'unknown';
      cost = Math.floor(price);
    } else return 'unknown';
    if (kind !== 'upgrade' && this.owns(kind, id)) return 'owned';
    if (cost > r.credits) return 'short';
    r.credits -= cost; r.stats.spent += cost;
    if (kind === 'paint') { r.owned.paints.push(id); r.stats.bought++; r.selected.paint = id; }
    else if (kind === 'upgrade') r.upgrades[id]++;
    else if (kind === 'jet') { r.owned.jets.push(id); r.selected.jet = id; }
    else { r.owned.weapons.push(id); r.selected.weapon = id; }
    this._changed();
    return 'ok';
  }
  // Hand over something that costs nothing (the first special weapon). Says whether it is owned afterwards.
  give(kind, id) {
    const own = this.record.open; if (own && kind === 'paint' && paintById(id) && !own.paints.includes(id)) { own.paints.push(id); this._store(); } if (own && kind === 'weapon' && weaponId(id) && !own.weapons.includes(id)) own.weapons.push(id);      // (won while everything stands open: his own all the same)
    if (kind === 'paint' && paintById(id)) { if (!this.owns(kind, id)) { this.record.owned.paints.push(id); this._changed(); } return true; }      // (a scheme that is won)
    if (kind !== 'weapon' || !weaponId(id)) return false;
    if (!this.owns(kind, id)) { this.record.owned.weapons.push(id); this._changed(); }
    return true;
  }
  select(kind, id) {
    if (!this.owns(kind, id)) return false;
    if (this.record.selected[kind] !== id) { this.record.selected[kind] = id; this._changed(); }
    return true;
  }

  // ---- the news, as hangar.js hears it
  // mode is 'free' for free flight, or whatever game.begin() was given (a mission); id says which mission, or which
  // proving course, for the logbook
  begin(mode = 'free', id = null) {
    if (this._flying) { this._fold(); this._note(); }      // (begun again without an end in between: the flight before is written down first)
    this._flying = true; this._t0 = this._clock(); this._flown = 0; this._counted = false;
    this._streak = 0; this._hit = false;
    const s = this.record.stats;
    this._sortie = { mode, kills: this.kills, earned: s.earned, shotDown: s.shotDown, medals: [], jet: this.flying.id, trial: !!this.trial, first: false,
      id: weaponId(id) ? id : null, won: null, rank: null, landed: s.landings + s.traps };
  }
  // Write the flight in hand into the logbook. (A false start of a few seconds with nothing shot down is not a flight.)
  _note() {
    const t = this._sortie, s = this.record.stats;
    if (!t || (this._flown < 10 && this.kills === t.kills && t.won === null)) return;
    this.record.log.unshift({ at: this._date(), jet: t.jet, mode: weaponId(t.mode) ? t.mode : 'free', id: t.id, won: t.won, rank: t.rank, kills: this.kills - t.kills, time: Math.round(this._flown), pay: s.earned - t.earned,
      lost: s.shotDown - t.shotDown, landed: s.landings + s.traps > t.landed ? 1 : 0 });
    if (this.record.log.length > KEPT) this.record.log.length = KEPT;
  }
  end() {
    if (!this._flying) return;
    this._fold();
    this._note();
    this._flying = false;
    this._changed();
    // what that flight came to, for the card on the title screen
    const s = this.record.stats, t = this._sortie;
    this.lastSortie = { mode: t.mode, kills: this.kills - t.kills, time: this._flown, credits: s.earned - t.earned, shotDown: s.shotDown - t.shotDown, medals: t.medals, jet: t.jet, trial: t.trial, first: t.first };
    this._sortie = null;
    this.promote();                               // (the grade's own pay is told on its card, not as part of the flight's)
  }
  // Save the flight so far (the time flown) without ending it: for when the game is put in the background.
  keep() { if (this._flying) this._changed(); }
  // how: 'gun', or anything else ('missile', 'rocket', 'ship'); kind: what went down ('fighter', 'ace', ...), if known
  // (a friendly aircraft's kill comes as 'friend': it is the friend's. Nothing is paid and nothing counted.)
  // more: { with, far }: what did it ('gun', 'missile' or a special's id; left out, it is told from `how`) and from how
  // many metres away, for the logbook
  kill(left, how, kind, more = null) {
    if (how === 'friend') return;
    const s = this.record.stats, gun = how === 'gun';
    if (gun) s.gunKills++; else s.missileKills++;
    if (this._flying) this._jet().kills++;
    if (++this._streak > s.bestStreak) s.bestStreak = this._streak;
    add(this.record.kinds, weaponId(kind) ? kind : 'fighter');
    const by = weaponId(more?.with) ? more.with : gun ? 'gun' : how === 'rocket' ? 'cinder' : how === 'beam' ? 'noonfire' : 'missile';
    add(this.record.used, by);
    if (by !== 'gun') s.longest = Math.max(s.longest, Math.min(60000, Math.floor(count(more?.far))));
    if (kind === 'jammer') s.jammers++; else if (kind === 'gunship') s.gunships++;
    const worth = typeof kind === 'string' && Object.hasOwn(PAY.kind, kind) ? PAY.kind[kind] : PAY.missile;
    this.earn(worth + (gun ? PAY.gunExtra : 0), 'kill');
  }
  // a hurt jet has run for home and got away: worth half of it, and no kill
  drove(kind) {
    this.record.stats.driven++;
    this.earn(Math.round((typeof kind === 'string' && Object.hasOwn(PAY.kind, kind) ? PAY.kind[kind] : PAY.missile) / 2), 'kill');
  }
  // the missile submarine is on the bottom (no kill of the fight's count, and paid for already: it sends its own news)
  sank() { this.record.stats.submarines++; this._changed(); }
  // flight school is done: noted once
  schooled() { if (this.record.stats.school) return; this.record.stats.school = 1; this._changed(); }
  // the player's jet was hit; damage is 0 to 100, and 100 means shot down
  hit(damage) {
    const s = this.record.stats;
    s.hits++; this._hit = true;
    if (damage >= 100) { s.shotDown++; this._streak = 0; }
    this._changed();
  }
  respawn() { this._streak = 0; }
  wave() { this._hit = false; }
  // every enemy in the sky is down
  clear() {
    const s = this.record.stats;
    s.waves++;
    if (!this._hit) s.cleanWaves++;
    this._hit = false;
    this.earn(PAY.clear, 'wave');
  }
  // { id, won, score, rank, kills, friendKills, time, damage, losses } from the missions (docs/PARTS.md). `kills`
  // are the pilot's own and were each paid and counted as they fell (kill() above); `friendKills` are the
  // friends': nothing here pays or counts by them, so a mission pays the same however many they shot down.
  missionEnd(res) {
    if (!plainObject(res)) return 0;
    if (res.quit && !res.won) return 0;           // left by the pause menu: not flown to the end, so not a defeat
    const s = this.record.stats, id = res.id == null ? '' : String(res.id);
    let pay = 0;
    if (this._sortie) { this._sortie.won = !!res.won; this._sortie.rank = res.won && RANKS.includes(res.rank) ? res.rank : null; this._sortie.id ??= weaponId(id) ? id : null; }
    s.missionsFlown++;
    if (res.won) {
      const rank = RANKS.includes(res.rank) ? res.rank : null;
      s.missionsCleared++;
      if (typeof res.damage === 'number' && res.damage < 1 && !res.losses) s.cleanMissions++;      // (not a scratch from first to last)
      let first = false;                          // (a mission with no name cannot be told from the last: no first-win pay)
      if (id && id !== '__proto__') {
        const m = this.record.missions[id] ?? (this.record.missions[id] = { cleared: 0, rank: null, score: 0 });
        first = m.cleared === 0;
        m.cleared++;
        if (RANKS.indexOf(rank) > RANKS.indexOf(m.rank)) m.rank = rank;
        m.score = Math.max(m.score, Math.floor(count(res.score)));
      }
      pay = PAY.mission + (rank ? PAY.rank[rank] : 0) + (first ? PAY.firstWin : 0);      // (one sum, so lastPay is the whole of it)
    }
    if (pay) this.earn(pay, 'mission'); else this._changed();
    return pay;
  }

  // A proving flight flown to the end: the course's id and the medal it earned ('Gold', 'Silver', 'Bronze', or
  // nothing). The best medal on each course is kept, whichever aircraft flew it (the times are the missions part's);
  // says whether this one was better than what was held. Nothing is paid: the medals for gold are in medals.js.
  proved(course, medal) {
    const m = typeof medal === 'string' ? medal.toLowerCase() : '', p = this.record.proving;
    if (this._sortie?.mode === 'proving') this._sortie.won = true;      // (flown to the end: for the logbook)
    if (!weaponId(course) || !PROVEN.includes(m)) return false;
    if (PROVEN.indexOf(m) <= PROVEN.indexOf(Object.hasOwn(p, course) ? p[course] : null)) return false;
    p[course] = m;
    this._changed();
    return true;
  }

  // How high and how low the jet has been, in metres (`high` over the sea, `low` over whatever was under it; either may be
  // left out). Kept, not announced: it is told a few times a second (progress-keep.js), and saved with whatever comes next.
  passed(high, low) {
    const s = this.record.stats;
    if (count(high) > s.highest) s.highest = Math.floor(high);
    if (count(low) >= 1 && (!s.lowest || low < s.lowest)) s.lowest = Math.floor(low);
  }
  // A landing made. (Whoever flies it down may pay for it with earn().)
  landed(where) { this.record.stats[where === 'carrier' ? 'traps' : 'landings']++; this._changed(); }

  // The gorge on Cleftmoor flown from sea to sea, below its rim (hangar.js watches for it: GorgeRun).
  gorge() { this.record.stats.gorge++; this._changed(); }
  // How many days running the daily sortie has been won at best (the missions part keeps the count).
  daily(longest) {
    const n = Math.floor(count(longest));
    if (n > this.record.stats.dailyStreak) { this.record.stats.dailyStreak = n; this._changed(); }
  }

  // Start again from nothing.
  wipe() {
    this.record = fresh(); this.news.length = 0;
    this._streak = 0; this._hit = false;
    this._changed();
  }

  // ---- everything open
  // A code typed on the main menu (src/open-all.js) opens the whole game: every aircraft, paint, special weapon and upgrade here, every mission and
  // rival in missions.js, which asks `open`. Nothing he has done is touched, and no medal is given for it (see _award). `false` puts it all back as it was.
  get open() { return !!this.record.open; }
  openAll(on = true, weapons = []) {
    const r = this.record, was = r.open;
    if (!!on === !!was) return this.open;
    if (on) {
      r.open = { jets: [...r.owned.jets], paints: [...r.owned.paints], weapons: [...r.owned.weapons], upgrades: { ...r.upgrades } };
      this.trial = null; everything(r, weapons);
    } else {
      r.open = null; r.owned = { jets: [...was.jets], paints: [...was.paints], weapons: [...was.weapons] }; Object.assign(r.upgrades, was.upgrades);
      const S = r.selected; if (!r.owned.jets.includes(S.jet)) S.jet = JET; if (!r.owned.paints.includes(S.paint)) S.paint = DEFAULT_PAINT; if (S.weapon && !r.owned.weapons.includes(S.weapon)) S.weapon = r.owned.weapons[0] ?? null;
      for (const id in r.fresh) if (!r.owned.jets.includes(id)) delete r.fresh[id];
    }
    this._changed();
    return this.open;
  }

  // ---- inside
  // Add the flying time since the last look. A sortie counts once it has lasted ten seconds, so a false start
  // from the title screen is not one.
  _fold() {
    if (!this._flying) return;
    const now = this._clock(), dt = now - this._t0;
    this._t0 = now;
    if (!(dt > 0) || dt > 3600) return;           // the clock jumped: leave it out
    this.record.stats.time += dt; this._flown += dt;
    const j = this._jet();
    j.time += dt;
    if (!this._counted && this._flown >= 10) {
      this._counted = true; this.record.stats.sorties++;
      // the first sortie in an aircraft pays a little, once for each (whoever called is about to save and tell)
      if (++j.sorties === 1) {
        const n = PAY.firstFlight, id = this._sortie?.jet ?? this.flying.id;
        this.record.credits += n; this.record.stats.earned += n; this.lastPay = { n, why: 'first flight' };
        if (this._sortie) this._sortie.first = true;
        this._announce('first-flight', { id, name: airframeById(id)?.name ?? id, pay: n });
      }
    }
  }
  // the record of the aircraft this sortie is flown in (the one it began in, even if the choice has changed since)
  _jet() {
    const id = this._sortie?.jet ?? this.flying.id;
    return this.record.jets[id] ?? (this.record.jets[id] = { sorties: 0, kills: 0, time: 0 });
  }
  // (a medal may pay: `pay` credits the moment it is first held, and to an older save that already deserves it)
  _award(quiet = false) {
    const own = this.record.open, as = own ? { ...this.record, owned: own, upgrades: own.upgrades } : this.record;      // (while everything stands open by a code, medals go by what is truly his)
    for (const m of MEDALS) {
      if (this.record.medals[m.id] || !m.test(as)) continue;
      this.record.medals[m.id] = 1;
      if (!quiet) this.record.when[m.id] = this._date();
      if (m.pay > 0) { this.record.credits += m.pay; this.record.stats.earned += m.pay; this.lastPay = { n: m.pay, why: 'medal' }; }
      if (quiet) continue;
      this._sortie?.medals.push(m.name);
      this._announce('medal', { id: m.id, name: m.name, pay: m.pay ?? 0 });
    }
    // a paint scheme may come with a medal as well
    for (const [medal, id] of Object.entries(PAINT_WITH)) {
      if (!this.record.medals[medal] || !paintById(id) || this.owns('paint', id)) continue;
      this.record.owned.paints.push(id);
      if (!quiet) this._announce('won-paint', { id, name: paintById(id).name });
    }
    // an aircraft that is a prize (`prize`: the medal that gives it) comes with its medal, to an older save too
    for (const a of AIRFRAMES) {
      if (!a.prize || !this.record.medals[a.prize] || this.owns('jet', a.id)) continue;
      this.record.owned.jets.push(a.id); this.record.fresh[a.id] = 1; this.news.push({ prize: a.id });
      if (!quiet) this._announce('prize', { id: a.id, name: a.name });
    }
  }
  _changed() {
    this._fold();
    this._award();
    this._store();
    this._announce('progress:change', this.record);
  }
  _store() { try { this._save(JSON.stringify(this.record)); } catch (e) { /* storage full or switched off: play on */ } }
}
