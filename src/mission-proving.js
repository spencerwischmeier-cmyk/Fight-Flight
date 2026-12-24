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
// A course with no gates is designed but not built yet (see docs/MISSIONS.md, "Proving flights").
import { wrap } from './mission-logic.js';

export const COURSES = {
  // the fastest: eight gates in a long shallow zigzag from Kiln Head out past Gull Rocks. Fifteen kilometres.
  dash: {
    id: 'dash', name: 'Speed run', goal: 'Speed run: gates', for: 'speed', sky: 'noon',
    blurb: 'Eight gates in a line from Kiln Head out past Gull Rocks. Boost all the way.',
    start: { x: 15000, y: 900, z: 47400, heading: -Math.PI / 2 },
    gates: [[17000, 700, 47400], [19000, 800, 47800], [21200, 500, 48300], [23400, 350, 47900], [25400, 300, 48500], [27200, 250, 48600], [29400, 400, 48100], [31600, 600, 48500]],
    radius: 280, limit: 120, medals: { gold: 31, silver: 35, bronze: 42 },       // (the first jet on a perfect line: 30.0 s; one with 15% more speed: 26.3 s)
  },
  // the tightest turner: in and out of the seven sea stacks of The Tines, low down
  slalom: { id: 'slalom', name: 'Stack slalom', goal: 'Slalom: gates', for: 'turn', sky: 'dawn', blurb: 'In and out of the sea stacks of The Tines, low and tight.', gates: [], radius: 160, limit: 100, medals: {} },
  // the toughest, with the most rockets and the biggest gun: a short strike through ground fire
  strike: { id: 'strike', name: 'Gun run', goal: 'Gun run: targets', for: 'armour', sky: 'overcast', blurb: 'Six targets on Kiln Head and ninety seconds of flak.', gates: [], radius: 0, limit: 90, medals: {} },
  // the lightest on the stick: gates that have to be flown on a knife edge, turn after turn
  roll: { id: 'roll', name: 'Knife edge', goal: 'Knife edge: gates', for: 'roll', sky: 'dusk', blurb: 'Roll through each gate on your side and turn for the next.', gates: [], radius: 140, limit: 100, medals: {} },
};
export const ORDER = ['dash', 'slalom', 'strike', 'roll'];
export const isBuilt = kind => (COURSES[kind]?.gates.length ?? 0) > 0;
// The course to fly when one is asked for: itself if it has been built, or else the first that has.
export const built = kind => (isBuilt(kind) ? kind : ORDER.find(isBuilt) ?? null);

// How far an aircraft stands above the first jet (all 1) in what each course shows off.
export function leanings(a) {
  const f = a?.fly ?? {}, n = v => (Number.isFinite(v) ? v : 1);
  return { dash: n(f.top), slalom: n(f.turn), strike: (n(a?.armour) + n(a?.special) + n(a?.gun)) / 3, roll: n(f.roll) };
}
// Which course is this aircraft's own: the one it leans furthest toward (a tie goes to the earlier in ORDER, so
// the first jet, which leans nowhere, gets the speed run).
export function courseFor(a) {
  const n = leanings(a);
  let best = ORDER[0];
  for (const k of ORDER) if (n[k] > n[best] + 1e-9) best = k;
  return best;
}

// One flight of a gate course. update() is told where the jet is once a frame. The clock starts at the first gate
// (the run-in is free, but not for ever), and the flight is over at the last gate or when the time is up.
export class CourseRun {
  constructor(course) { this.course = course; this.next = 0; this.time = 0; this.wait = 0; this.over = false; this.result = null; }
  get started() { return this.next > 0; }
  update(dt, pos) {
    if (this.over) return;
    const c = this.course, g = c.gates[this.next];
    if (this.started) this.time += dt; else if ((this.wait += dt) > 90) return this._end(false);
    if (g && Math.hypot(wrap(pos.x - g[0]), pos.y - g[1], wrap(pos.z - g[2])) <= c.radius) {
      if (++this.next >= c.gates.length) return this._end(true);
    }
    if (this.time >= c.limit) this._end(false);
  }
  _end(won) {
    const m = this.course.medals ?? {}, t = this.time;
    this.over = true;
    this.result = { won, time: Math.round(t * 10) / 10, gates: this.next, medal: !won ? null : t <= m.gold ? 'Gold' : t <= m.silver ? 'Silver' : t <= m.bronze ? 'Bronze' : null };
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
