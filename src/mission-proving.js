// Proving flights: one short course for each aircraft, two minutes or less, that lets the player feel what that
// aircraft is for. Which course an aircraft gets is read from its own numbers (never its id): the one it stands
// furthest above the first jet in. No page and no 3D in here; src/missions.js flies a course, and
// tools/missionprovetest.node.mjs checks the rules and flies one with the real jet.
//
// A course:
//   id, name, goal (the readout's words), blurb (one line for a list), for (what it shows off)
//   sky      the sky it is flown under
//   start    { x, y, z, heading }: where the jet begins (world metres; heading as the flight model has it)
//   gates    [[x, y, z], ...] flown in order; one is passed by coming within `radius` metres of it
//   limit    seconds allowed from the first gate; medals  seconds for gold, silver and bronze
//   bank     (knife edge) how far over, in radians, the jet must be inside a gate; penalty  seconds for one flown flat
// Gold is the stand-in pilot's time in the slower of the aircraft the course is for, and a second: a second in
// hand for a person. Silver is out of the first jet's reach on the turning courses, bronze within it.
// (Measured again in round 6 with the merged flight model: the table is in docs/MISSIONS.md.)
// A course with no gates is designed but not built yet (see docs/MISSIONS.md, "Proving flights").
import { wrap } from './mission-logic.js';

// Gates in a zigzag running east from (x, z): n of them, `step` metres on each time and `side` metres to one side
// and then the other, at height y (every other one a little higher, so the line rises and falls as well).
function weave(x, z, n, step, side, y) {
  return Array.from({ length: n }, (_, i) => [x + i * step, y + (i % 2) * 40, z + (i % 2 ? side : -side)]);
}

// The gun run's targets: three gun sites, a missile site, and two fuel tanks close enough to go up together.
const STRIKE_SITES = [{ kind: 'gun', x: -420, z: 180 }, { kind: 'gun', x: 380, z: -260 }, { kind: 'missile', x: 40, z: 520 }, { kind: 'fuel', x: 60, z: -80 }, { kind: 'fuel', x: 150, z: -80, beside: true }, { kind: 'gun', x: -60, z: -420 }];

// The range's targets (round 7): six ships at anchor in a line on the run-in to Kiln Head (x and z metres from the
// island's middle; the jet comes from the west, so they lie broadside to it), then twelve sites close together on
// the island behind them. In hits it is fifty-four standard missiles' worth on Normal (an escort takes six, a cargo
// ship four, a site two), and the stand-in spends 66 to 74 on it: the six lighter aircraft are dry before the end.
const RANGE_SHIPS = [0, 1, 2, 3, 4, 5].map(i => ({ kind: i % 2 ? 'escort' : 'cargo', x: -8200 + i * 900, z: i % 2 ? 170 : -160 }));
const RANGE_SITES = [-330, -110, 110, 330].flatMap((x, i) => [-220, 0, 220].map((z, j) => ({ kind: (i + j) % 2 ? 'missile' : 'gun', x, z })));

export const COURSES = {
  // the fastest: eight gates in a long shallow zigzag from Kiln Head out past Gull Rocks. Fifteen kilometres.
  dash: {
    id: 'dash', name: 'Speed run', goal: 'Speed run: gates', for: 'speed', sky: 'noon',
    blurb: 'Eight gates in a line from Kiln Head out past Gull Rocks. Boost all the way.',
    start: { x: 15000, y: 900, z: 47400, heading: -Math.PI / 2 },
    gates: [[17000, 700, 47400], [19000, 800, 47800], [21200, 500, 48300], [23400, 350, 47900], [25400, 300, 48500], [27200, 250, 48600], [29400, 400, 48100], [31600, 600, 48500]],
    radius: 280, limit: 120, medals: { gold: 26.6, silver: 31.5, bronze: 39.5 },       // (stand-in, round 6: the Longreach 25.6 s, Bulwark 28.0, the first jet 30.3, the slowest of the nine 38.5)
  },
  // the tightest turner: ten gates in a hard zigzag over the sea stacks of The Tines, each leg a turn of ninety
  // degrees or so. Nobody threads it clean: how soon an aircraft is round and back on the line is what it measures.
  slalom: {
    id: 'slalom', name: 'Stack slalom', goal: 'Slalom: gates', for: 'turn', sky: 'dawn',
    blurb: 'Ten gates in a tight zigzag low over the sea stacks of The Tines.',
    start: { x: 27400, y: 340, z: 23300, heading: -Math.PI / 2 },
    gates: weave(29400, 23300, 10, 560, 300, 340),
    radius: 150, limit: 100, medals: { gold: 43.1, silver: 47, bronze: 60 },       // (stand-in, round 6: the Switchback 40.6 s and the Pennant 42.1, whose course it is; the first jet 48.5, the Ironbark 52.7)
  },
  // the toughest, with the most rockets and the biggest gun: a short strike through ground fire
  // (no gates: `sites` are stood on the island named by `at`, x and z metres from its middle, the way a mission's
  // are. The clock runs from the start, and every point of damage taken adds `hurt` seconds.)
  // It is flown with the gun and rockets only (`arms: 'guns'`, round 6: no missiles, the rockets lent for the
  // flight). It flies (tools/missionflytest.node.mjs strafes it with the real fight) but is STILL switched off: a
  // strafing stand-in at its best is quicker in the first jet (105 s) and the light aircraft (112 to 123 s) than in
  // the three tough ones the course is for (131 to 159 s). With targets scattered over the island, how soon an
  // aircraft is round for the next pass decides it, not its gun or its armour. The targets in one line were tried in
  // a scratch run and were worse with the same pilot: a better strafing pilot comes first (docs/MISSIONS.md).
  strike: {
    id: 'strike', name: 'Gun run', goal: 'Gun run: targets', for: 'armour', sky: 'overcast',
    blurb: 'Six targets on Kiln Head, with guns and a missile site shooting back.',
    start: { x: 12600, y: 900, z: 47800, heading: -Math.PI / 2 },
    at: { x: 19000, z: 47800, name: 'Kiln Head' },
    sites: STRIKE_SITES,
    gates: [], radius: 0, arms: 'guns', hurt: 0.2, limit: 150, medals: { gold: 0, silver: 0, bronze: 0 },       // SWITCHED OFF: no medal times, so it counts as not built (see isBuilt)
  },
  // the one that carries the most and takes the most (round 7, in the gun run's place): eighteen hard targets in a
  // line, ships at anchor and then sites on the island, all shooting back. Missiles are what clear it: the three
  // heavy aircraft never run out, a light one is dry half way down and has to finish with its gun. The clock runs
  // from the start and every point of damage taken adds `hurt` seconds, so armour can fly straight in.
  // (`ships` are anchored where they are put, x and z metres from the middle of the island named by `at`.)
  range: {
    id: 'range', name: 'The range', goal: 'Range: targets', for: 'load', sky: 'overcast',
    blurb: 'Six ships at anchor off Kiln Head and twelve sites on the island behind them, all shooting back.',
    start: { x: 5200, y: 700, z: 47800, heading: -Math.PI / 2 },
    at: { x: 19000, z: 47800, name: 'Kiln Head' },
    ships: RANGE_SHIPS, sites: RANGE_SITES,
    words: ['Destroy all 18 targets: the ships on the way in, then the sites on the island.', 'It takes more missiles than most aircraft carry, and you get one load. When they are gone, finish with the gun.', 'The clock starts at once, and every hit you take adds to your time.'],
    // `once`: one load of missiles for the whole flight (being shot down does not hang new ones on the rails).
    // `levels`: what is different at Easy and Hard, where the targets' armour and the fire are (round 10: measured on
    // each; docs/MISSIONS.md has the table). A course with none is the same at every level.
    levels: { easy: { medals: { gold: 150, silver: 200, bronze: 320 } }, hard: { medals: { gold: 400, silver: 470, bronze: 580 }, limit: 420 } },
    gates: [], radius: 0, once: true, hurt: 0.2, limit: 360, medals: { gold: 190, silver: 240, bronze: 320 },       // (stand-in, round 10, five flights each: Bulwark 142 to 171 s, Ironbark 153 to 158, Broadleaf 148 to 182; the first jet 231 to 269, dry at 105 s)
  },
  // the lightest on the stick: ten gates in a shallow weave that only count when flown on a wing tip. An aircraft
  // that rolls quickly can leave it late and keep its line; a slow one has to roll early or take the penalty.
  roll: {
    id: 'roll', name: 'Knife edge', goal: 'Knife edge: gates', for: 'roll', sky: 'dusk',
    blurb: 'Ten gates in a weave off Kiln Head. Each one has to be flown on your side.',
    start: { x: 20600, y: 420, z: 43600, heading: -Math.PI / 2 },
    gates: weave(22600, 43600, 10, 900, 160, 400),
    radius: 150, bank: 56 * Math.PI / 180, penalty: 3, limit: 100, medals: { gold: 22.8, silver: 27, bronze: 40 },      // (stand-in, round 6: the Wishbone 21.8 s and the Quickthorn 21.0, both clean, whose course it is; the Pennant 23.4; the first jet 36.0 with four gates flat. Round 10: every jet banks quicker, so a gate asks 56 degrees where it asked 50, and the same jets do as they did)
  },
};
// (the gun run, `strike`, is kept but is not one of the four: the range took its place in round 7)
export const ORDER = ['dash', 'slalom', 'range', 'roll'];
// A course of targets (no gates): how many it has, ships and sites together.
export const aims = c => (c?.sites?.length ?? 0) + (c?.ships?.length ?? 0);
export const isBuilt = kind => (COURSES[kind]?.gates.length ?? 0) > 0 || (aims(COURSES[kind]) > 0 && COURSES[kind].medals.gold > 0);
// A course as it is flown at a level: its own medal times and limit there, where it has them.
const leveled = new Map();
export function forLevel(c, level = 'normal') {
  const l = c?.levels?.[level];
  if (!l) return c;
  let m = leveled.get(l);
  if (!m) leveled.set(l, m = { ...c, ...l });
  return m;
}
// The name its best times are kept under: the course's own id, and beside it one for each other level it is
// different at, so a time flown on Easy is never read against Normal's medals.
export const keyFor = (c, level = 'normal') => (c?.levels?.[level] ? `${c.id}:${level}` : c.id);
const EASIER = { easy: 0, normal: 1, hard: 2 };
// How many gates a course has, and what it asks of the pilot in plain words (for the card shown before it).
export const total = c => (c?.gates.length || aims(c)) ?? 0;
export function asks(c) {
  if (c.words) return c.words;
  if (c.sites) return [`Destroy all ${total(c)} targets on ${c.at.name}. Its guns and missiles will be shooting back.`, 'The clock starts at once, and every hit you take adds to your time.'];
  const out = [`Fly through all ${total(c)} gates in order. The amber ring is the next one.`];
  if (c.bank) out.push(`Be banked hard over as you pass each one: roll onto your side. A gate flown too flat costs ${c.penalty} seconds.`);
  out.push('The clock starts at the first gate and stops at the last.');
  return out;
}
// The medal a time earns, and the next one up with the time it takes (null at gold).
export function medalFor(c, t) { const m = c?.medals ?? {}; return !(t > 0) ? null : t <= m.gold ? 'Gold' : t <= m.silver ? 'Silver' : t <= m.bronze ? 'Bronze' : null; }
export function nextMedal(c, t) {
  const m = c?.medals ?? {}, has = medalFor(c, t);
  return has === 'Gold' ? null : has === 'Silver' ? { name: 'Gold', time: m.gold } : has === 'Bronze' ? { name: 'Silver', time: m.silver } : { name: 'Bronze', time: m.bronze };
}
// The course to fly when one is asked for: itself if it has been built, or else the first that has.
export const built = kind => (isBuilt(kind) ? kind : ORDER.find(isBuilt) ?? null);

// How far an aircraft stands above the first jet (all 1) in what each course shows off.
export function leanings(a) {
  const f = a?.fly ?? {}, n = v => (Number.isFinite(v) ? v : 1);
  // (the range: what it carries and what it can take; the first jet carries 60)
  return { dash: n(f.top), slalom: n(f.turn), strike: (n(a?.armour) + n(a?.special) + n(a?.gun)) / 3, range: (n(a?.armour) + n(a?.missiles / 60)) / 2, roll: n(f.roll) };
}
// Which course is this aircraft's own: the one it leans furthest toward (a tie goes to the earlier in ORDER, so
// the first jet, which leans nowhere, gets the speed run).
export function courseFor(a) {
  if (a?.course && ORDER.includes(a.course)) return a.course;      // (its airframe says so itself)
  const n = leanings(a);
  let best = ORDER[0];
  for (const k of ORDER) if (n[k] > n[best] + 1e-9) best = k;
  return best;
}

// The course an aircraft flies: its own when that is built, or else the built one it leans furthest toward (a slow,
// tough aircraft whose strike is not built yet is better shown on the slalom than sent down the speed run).
export function fliesFor(a) {
  const own = courseFor(a), n = leanings(a);
  if (isBuilt(own)) return own;
  let best = null;
  for (const k of ORDER) if (isBuilt(k) && (best === null || n[k] > n[best] + 1e-9)) best = k;
  return best;
}

// One flight of a gate course. update() is told where the jet is once a frame. The clock starts at the first gate
// (the run-in is free, but not for ever), and the flight is over at the last gate or when the time is up.
export class CourseRun {
  // `level`: the difficulty it is flown at (it matters only to a course with `levels`)
  constructor(course, level = 'normal') { this.base = course; this.course = forLevel(course, level); this.level = level; this.next = 0; this.time = 0; this.wait = 0; this.over = false; this.result = null; this.flat = false; this.inside = false; this.faults = 0; this.hurt = 0; }
  get started() { return this.next > 0 || aims(this.course) > 0; }
  // The level was changed in the pause menu: the flight goes by the easiest level it was flown at, as a mission's does.
  eased(level) { if (EASIER[level] < (EASIER[this.level] ?? 1)) { this.level = level; this.course = forLevel(this.base, level); } }
  // `bank` is the jet's bank in radians (either way), for a course whose gates must be flown on a wing tip. Such
  // a gate counts the moment the jet is banked hard enough inside it. Flown right through without that, it is
  // behind the jet all the same: `penalty` seconds go on the clock, `faults` counts it, `flat` is set for that
  // frame so the page can say so, and the next gate is the one to fly.
  // A course of targets has no gates: `down` is how many of them are destroyed and `hurt` the damage taken so far.
  update(dt, pos, bank = 0, down = 0, hurt = 0) {
    if (this.over) return;
    const c = this.course, g = c.gates[this.next];
    if (aims(c)) {
      this.time += dt; this.next = Math.min(down, aims(c)); this.hurt = hurt;
      if (this.next >= aims(c)) return this._end(true);
      if (this.time >= c.limit) this._end(false);
      return;
    }
    if (this.started) this.time += dt; else if ((this.wait += dt) > 90) return this._end(false);
    this.flat = false;
    const within = !!g && Math.hypot(wrap(pos.x - g[0]), pos.y - g[1], wrap(pos.z - g[2])) <= c.radius;
    let passed = within && !(c.bank && Math.abs(bank) < c.bank);
    if (c.bank && !within && this.inside) { passed = true; this.flat = true; this.faults++; this.time += c.penalty ?? 0; }
    this.inside = within && !passed;
    if (passed && ++this.next >= c.gates.length) return this._end(true);
    if (this.time >= c.limit) this._end(false);
  }
  _end(won) {
    // (the time that counts: the seconds flown, and on a course of targets the seconds the damage taken adds)
    const added = (this.course.hurt ?? 0) * (this.hurt ?? 0), t = this.time + added;
    this.over = true;
    this.result = { won, time: Math.round(t * 10) / 10, gates: this.next, faults: this.faults, added: Math.round(added * 10) / 10, medal: won ? medalFor(this.course, t) : null, level: this.level };
  }
}

// ---- the saved record: { [aircraft id]: { [course id]: quickest seconds } }
export function readProving(text) {
  try { const o = JSON.parse(text || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}
// Fold one finished course in. Returns a new record; `.fresh` says whether it beat an older time.
export function mergeProving(saved, jet, course, time) {
  const old = saved[jet]?.[course], better = !(time >= old);
  const out = better ? { ...saved, [jet]: { ...saved[jet], [course]: time } } : { ...saved };
  Object.defineProperty(out, 'fresh', { value: better && old != null, enumerable: false });
  return out;
}
