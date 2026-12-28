// Work done ahead of time, a step at a time, so that nothing is built in one long frame while somebody is looking.
//
// An aircraft new to this visit costs its shape, its wheels, its mounting and its cockpit: about 150 ms of script in one
// go, a visible stop. Here each is a list of steps (a generator) and one step is done a frame. The hangar asks for the
// aircraft the ring has stopped on (and, once that is painted, for its neighbours in the list); the title and the
// briefing ask for the friends' shapes, so the first wingman of a flight builds nothing.
//
// main.js calls step() once a frame while nobody is flying. `want(key, make, now)`: make() gives the generator; with
// `now` it goes first and is given a step every frame, else a step every EASY frames (behind an opaque page as many as fit).
import { buildAhead, buildAircraft, cockpitAhead, forgetPlain, shapeHere, trimBuilt, wantShape } from './aircraft/index.js';
import { mountAircraft, mountSteps } from './jet-mount.js';
import { stripWork } from './jet-tally.js';

const EASY = 7;
const WHOLE = 6;              // how many aircraft are kept built while one looks along them in the hangar (one in flight: main.js)
const WAIT = 'wait';          // a step that found nothing to do yet: its script is still on the way
function* fetched(id) { while (!shapeHere(id)) { wantShape(id); yield WAIT; } }

export class Ahead {
  constructor() { this.jobs = []; this.done = new Set(); this.wait = 0; this.longest = 0; }
  want(key, make, now = false) {
    if (this.done.has(key)) return true;
    const i = this.jobs.findIndex(j => j.key === key);
    if (i < 0) { const job = { key, run: make(), now }; if (now) this.jobs.unshift(job); else this.jobs.push(job); }
    else if (now && !(i === 0 && this.jobs[0].now)) { const [j] = this.jobs.splice(i, 1); j.now = true; this.jobs.unshift(j); }
    return false;
  }
  ready(key) { return this.done.has(key); }
  // All but the last few aircraft are let go (trimBuilt in src/aircraft/index.js), and may be asked for again.
  trim(most, on) { for (const id of trimBuilt(most, [on])) this.done.delete('jet:' + id); }
  // no longer wanted at once (the ring has moved on): what is begun is finished in its own time
  ease() { for (const j of this.jobs) j.now = false; }
  // `free`: nothing of the world is drawn (a list, the briefing's table): then every frame has five milliseconds for it. At one step in seven frames
  // a ship of ninety steps was not there when the briefing had been read, and the flight that began on her deck built it as it stood there (round 21)
  step(free = false) {
    const j = this.jobs[0];
    if (!j || (!j.now && !free && --this.wait > 0)) return;
    this.wait = j.key === 'ship' ? 2 : EASY;          // (the ship his next flight begins on: at a step in seven frames she took half a minute behind the title, and whoever was quicker had the rest of her made round him, 10 to 30 ms a frame)
    const t = performance.now();
    let over = false, r;
    // (an aircraft comes in many small steps: as many at a time as fit in 3 ms, or in 7 when he is waiting for it: the hall takes 3 of a frame itself)
    const most = j.now ? 7 : free ? 5 : 3;
    try { do { r = j.run.next(); over = r.done; } while (!over && r.value !== WAIT && performance.now() - t < most); } catch (e) { over = true; console.warn('ahead', j.key, e); }      // (whoever needs it builds it, and hears what is wrong with it, as before)
    const took = performance.now() - t; if (took > this.longest) { this.longest = took; this.slow = j.key; }
    if (over) { this.done.add(j.key); const i = this.jobs.indexOf(j); if (i >= 0) this.jobs.splice(i, 1); if (r?.value?.on) this.trim(WHOLE, r.value.on); }
  }
}

// An aircraft for the jet on show: its shape in stages, its first mounting (which works out fin strips and smoothed
// glass and remembers them), and its cockpit.
export function* aircraftAhead(id, jet) {
  yield* fetched(id);
  while (!buildAhead(id)) yield;
  yield;
  if (jet?.mats) {          // (what the mounting works out and remembers, a piece at a time, so that the mounting itself is short)
    yield* mountSteps(buildAircraft(id), jet.mats);
    mountAircraft(buildAircraft(id), jet.mats, jet.glow);
  }
  yield;
  while (!stripWork(buildAircraft(id), 1.5)) yield;          // (where his kill marks go on it)
  yield;
  yield* cockpitAhead(id);
  return { on: jet?.airframeId };
}

// A friend of this kind: its far-off shape, then the close one (src/friend-shape.js thins it a little at a time).
export function* friendAhead(id, combat, jet) {
  yield* fetched(id);
  while (!buildAhead(id, true)) yield;
  yield;
  combat._friendKind?.(id);
  yield;
  const M = combat.friendMids;
  if (!M?._begin || !M.work) return;
  for (let n = 0; n < 900 && M.job; n++) { M.work(3); yield; }
  if (M.kinds[id] === undefined) M._begin(id);
  for (let n = 0; n < 900 && M.job; n++) { M.work(3); yield; }
  if (!M.job) forgetPlain(id);
}

// The transports of a convoy, from far off and close to: two shapes and a paint that nothing else wears (18 seconds into Slow Freight an iPhone built it as they were met).
export function* transportAhead(combat) {
  combat._friendKind?.('transport'); yield;
  const M = combat.friendMids; if (M?._begin && M.kinds.transport === undefined) M._begin('transport');
}

// What a mission is going to bring that takes long to build, told from its plan: { aircraft: [ids of rivals' and friends' own aircraft], big: ['cruiser', 'submarine',
// 'hideout'] }. (Built as they arrived they cost a frame of 13 to 25 ms of script in the middle of a flight; main.js has them built behind the briefing.)
export function bringsWith(mission) {
  const aircraft = new Set(), big = new Set(), seen = new Set(); let convoy = false;
  const look = (o, d) => {
    if (!o || typeof o !== 'object' || seen.has(o) || d > 8) return;
    seen.add(o);
    if (o.type === 'boat' || o.type === 'salvo') big.add('submarine');
    if (o.aircraft === 'transport') convoy = true; else if (typeof o.aircraft === 'string') aircraft.add(o.aircraft);
    if (o.night?.route) big.add('longnight');          // (the airship of the second act's last mission)
    for (const k in o) { if ((k === 'cruiser' || k === 'hideout') && o[k]) big.add(k); look(o[k], d + 1); }
  };
  look(mission, 0);
  return { aircraft: [...aircraft], big: [...big], ...(convoy ? { convoy } : {}) };
}
