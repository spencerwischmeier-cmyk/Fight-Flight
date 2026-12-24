// The pilot's saved record: credits, totals, medals, what is owned and what is chosen.
//
// Pure logic with no page in it, so it runs in plain Node (tools/progresstest.node.mjs). hangar.js gives it the
// device's storage, the game's clock and the notice board, and passes on the news from the fight and the missions.
import { FREE_PAINTS, DEFAULT_PAINT, paintById } from './paint.js';
import { MEDALS } from './medals.js';

export const VERSION = 1;
export const KEY = 'pilot';                    // the name the record is saved under in game.store
export const RANKS = ['C', 'B', 'A', 'S'];     // worst to best
export const JET = 'sf26';                     // the one jet there is so far

// What things pay, in credits.
export const PAY = { missile: 100, gun: 150, clear: 150, mission: 400, rank: { S: 800, A: 500, B: 250, C: 100 } };

const STATS = ['missileKills', 'gunKills', 'sorties', 'time', 'shotDown', 'hits', 'waves', 'cleanWaves', 'bestStreak',
  'missionsFlown', 'missionsCleared', 'bought', 'earned'];

const count = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const plainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

export function fresh() {
  const stats = {};
  for (const k of STATS) stats[k] = 0;
  return {
    v: VERSION, credits: 0, stats,
    missions: {},                               // by mission id: { cleared, rank (the best so far), score (the best) }
    medals: {},                                 // by medal id: 1 once earned
    owned: { jets: [JET], paints: [...FREE_PAINTS] },
    selected: { jet: JET, paint: DEFAULT_PAINT },
  };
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
  return r;
}

export class Progress {
  // load() gives the saved text (or null), save(text) keeps it, clock() is seconds of flying so far, and
  // announce(name, detail) tells the rest of the game ('progress:change' and 'medal').
  constructor({ load = () => null, save = () => {}, clock = () => 0, announce = () => {} } = {}) {
    this._save = save; this._clock = clock; this._announce = announce;
    let text = null;
    try { text = load(); } catch (e) { text = null; }
    this.record = read(text);
    this._flying = false; this._t0 = 0; this._flown = 0; this._counted = false;
    this._streak = 0;               // kills since the jet was last shot down
    this._hit = false;              // has the jet been hit since the last wave was cleared
    this.lastPay = { n: 0, why: '' };
    this._award(true);              // medals an older save already deserves, without the fanfare
  }

  get credits() { return this.record.credits; }
  get stats() { return this.record.stats; }
  get medals() { return this.record.medals; }
  get missions() { return this.record.missions; }
  get owned() { return this.record.owned; }
  get selected() { return this.record.selected; }
  get kills() { return this.record.stats.missileKills + this.record.stats.gunKills; }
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
    if (n) { this.record.credits -= n; this._changed(); }
    return true;
  }

  // ---- owning and choosing
  owns(kind, id) {
    const list = kind === 'paint' ? this.record.owned.paints : kind === 'jet' ? this.record.owned.jets : null;
    return !!list && list.includes(id);
  }
  // Buy a paint scheme and put it on. Gives back 'ok', 'owned', 'short' (not enough credits) or 'unknown'.
  buy(kind, id) {
    const item = kind === 'paint' ? paintById(id) : null;
    if (!item) return 'unknown';
    if (this.owns(kind, id)) return 'owned';
    if (item.price > this.record.credits) return 'short';
    this.record.credits -= item.price;
    this.record.owned.paints.push(id);
    this.record.stats.bought++;
    this.record.selected.paint = id;
    this._changed();
    return 'ok';
  }
  select(kind, id) {
    if (!this.owns(kind, id)) return false;
    if (this.record.selected[kind] !== id) { this.record.selected[kind] = id; this._changed(); }
    return true;
  }

  // ---- the news, as hangar.js hears it
  begin() {
    this._flying = true; this._t0 = this._clock(); this._flown = 0; this._counted = false;
    this._streak = 0; this._hit = false;
  }
  end() {
    if (!this._flying) return;
    this._fold();
    this._flying = false;
    this._changed();
  }
  // Save the flight so far (the time flown) without ending it: for when the game is put in the background.
  keep() { if (this._flying) this._changed(); }
  kill(left, how) {
    const s = this.record.stats, gun = how === 'gun';
    if (gun) s.gunKills++; else s.missileKills++;
    if (++this._streak > s.bestStreak) s.bestStreak = this._streak;
    this.earn(gun ? PAY.gun : PAY.missile, 'kill');
  }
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
  // { id, won, score, rank, kills, time, damage, losses } from the missions (docs/PARTS.md)
  missionEnd(res) {
    if (!plainObject(res)) return 0;
    const s = this.record.stats, id = res.id == null ? '' : String(res.id);
    let pay = 0;
    s.missionsFlown++;
    if (res.won) {
      const rank = RANKS.includes(res.rank) ? res.rank : null;
      s.missionsCleared++;
      if (id && id !== '__proto__') {
        const m = this.record.missions[id] ?? (this.record.missions[id] = { cleared: 0, rank: null, score: 0 });
        m.cleared++;
        if (RANKS.indexOf(rank) > RANKS.indexOf(m.rank)) m.rank = rank;
        m.score = Math.max(m.score, Math.floor(count(res.score)));
      }
      pay = PAY.mission + (rank ? PAY.rank[rank] : 0);
    }
    if (pay) this.earn(pay, 'mission'); else this._changed();
    return pay;
  }

  // Start again from nothing.
  wipe() {
    this.record = fresh();
    this._streak = 0; this._hit = false;
    this._changed();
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
    if (!this._counted && this._flown >= 10) { this._counted = true; this.record.stats.sorties++; }
  }
  _award(quiet = false) {
    for (const m of MEDALS) {
      if (this.record.medals[m.id] || !m.test(this.record)) continue;
      this.record.medals[m.id] = 1;
      if (!quiet) this._announce('medal', { id: m.id, name: m.name });
    }
  }
  _changed() {
    this._fold();
    this._award();
    try { this._save(JSON.stringify(this.record)); } catch (e) { /* storage full or switched off: play on */ }
    this._announce('progress:change', this.record);
  }
}
