// Work done ahead of time, a step at a time, so that nothing is built in one long frame while somebody is looking.
//
// An aircraft new to this visit costs its shape, its wheels, its mounting and its cockpit: about 150 ms of script in one
// go, a visible stop. Here each is a list of steps (a generator) and one step is done a frame. The hangar asks for the
// aircraft the ring has stopped on (and, once that is painted, for its neighbours in the list); the title and the
// briefing ask for the friends' shapes, so the first wingman of a flight builds nothing.
//
// main.js calls step() once a frame while nobody is flying. `want(key, make, now)`: make() gives the generator; with
// `now` it goes first and is given a step every frame, else a step every EASY frames.
import { buildAhead, buildAircraft, cockpitFor } from './aircraft/index.js';
import { mountAircraft, ownFinStrip, evenWalls, smoothGlass } from './jet-mount.js';

const EASY = 7;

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
  // no longer wanted at once (the ring has moved on): what is begun is finished in its own time
  ease() { for (const j of this.jobs) j.now = false; }
  step() {
    const j = this.jobs[0];
    if (!j || (!j.now && --this.wait > 0)) return;
    this.wait = EASY;
    const t = performance.now();
    let over = false;
    // (an aircraft comes in many small steps: as many at a time as fit in 3 ms)
    try { do over = j.run.next().done; while (!over && j.key.startsWith('jet:') && performance.now() - t < 3); } catch (e) { over = true; console.warn('ahead', j.key, e); }      // (whoever needs it builds it, and hears what is wrong with it, as before)
    const took = performance.now() - t; if (took > this.longest) { this.longest = took; this.slow = j.key; }
    if (over) { this.done.add(j.key); const i = this.jobs.indexOf(j); if (i >= 0) this.jobs.splice(i, 1); }
  }
}

// An aircraft for the jet on show: its shape in stages, its first mounting (which works out fin strips and smoothed
// glass and remembers them), and its cockpit.
export function* aircraftAhead(id, jet) {
  while (!buildAhead(id)) yield;
  yield;
  if (jet?.mats) {          // (what the mounting works out and remembers, a piece at a time, so that the mounting itself is short)
    const { skin, canopy } = buildAircraft(id).parts;
    if (skin) { const own = ownFinStrip(skin); yield; evenWalls(own); yield; }
    if (canopy) { smoothGlass(canopy); yield; }
    mountAircraft(buildAircraft(id), jet.mats, jet.glow);
  }
  yield;
  cockpitFor(id);
}

// A friend of this kind: its far-off shape, then the close one (src/friend-shape.js thins it a little at a time).
export function* friendAhead(id, combat, jet) {
  while (!buildAhead(id, true)) yield;
  yield;
  combat._friendKind?.(id);
  yield;
  const M = combat.friendMids;
  if (!M?._begin || !M.work) return;
  for (let n = 0; n < 900 && M.job; n++) { M.work(3); yield; }
  if (M.kinds[id] === undefined) M._begin(id);
  for (let n = 0; n < 900 && M.job; n++) { M.work(3); yield; }
}
