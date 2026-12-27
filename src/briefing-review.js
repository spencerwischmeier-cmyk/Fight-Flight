// The flight that has just been flown, for the hologram table: where he went and where things fell, written down twice a second (six numbers a look, ten minutes at
// most: 29 KB, made once), and the page of cues that tells it again in light in about a quarter of a minute. The table shows it behind the debrief only when it is let
// (`game.table.reviews = true`, or ?review=1): the debrief's own page has to leave room for it first (docs/TABLE.md).
import { wrap } from './briefing-ground.js';
const MOST = 1200, EVERY = 0.5, WIDE = 0.94;
const NAME = { fighter: 'Fighter', ace: 'Ace', heavy: 'Bomber', drone: 'Drone', gunship: 'Gunship', skimmer: 'Skimmer', jammer: 'Jammer', heli: 'Helicopter', transport: 'Transport', cargo: 'Cargo ship', escort: 'Warship', radar: 'Radar', gun: 'Gun', missile: 'Missile site', fuel: 'Fuel' };

export class FlightLog {
  constructor() { this.P = new Float32Array(MOST * 3); this.falls = []; this.clear(null); }
  clear(id) { this.id = id; this.n = 0; this.time = 0; this.due = 0; this.step = EVERY; this.falls.length = 0; }
  look(dt, pos) {
    this.time += dt; if ((this.due -= dt) > 0) return; this.due += this.step;
    if (this.n >= MOST) { for (let i = 0; i < MOST / 2; i++) for (let k = 0; k < 3; k++) this.P[i * 3 + k] = this.P[i * 6 + k]; this.n = MOST / 2; this.step *= 2; }      // (a very long flight: every other look is let go)
    this.P[this.n * 3] = pos.x; this.P[this.n * 3 + 1] = pos.y; this.P[this.n * 3 + 2] = pos.z; this.n++;
  }
  fell(pos, kind, side = 'foe') { if (this.falls.length < 60 && pos) this.falls.push({ t: this.time, x: pos.x, y: pos.y, z: pos.z, kind, side }); }
}

// The plan of a flight written down: as planOf's (src/briefing-plan.js), one page, its cues in the order things happened. `goal`: the mission's place in the world, or null.
export function reviewOf(log, goal = null, seconds = 13) {
  if (!log || log.n < 8) return null;
  const x0 = log.P[0], z0 = log.P[2], at = (x, z) => [x0 + wrap(x - x0), z0 + wrap(z - z0)], step = Math.max(1, Math.ceil(log.n / 300)), way = []; for (let i = 0; i < log.n; i += step) way.push([...at(log.P[i * 3], log.P[i * 3 + 2]), log.P[i * 3 + 1]]);
  const g = goal && at(goal.x, goal.z), all = [...way, ...log.falls.map(f => at(f.x, f.z)), ...(g ? [g] : [])], xs = all.map(p => p[0]), zs = all.map(p => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], reach = Math.max(6000, ...all.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))), span = Math.min(56000, reach * 2 / WIDE);
  const inside = p => { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]), k = d > span * WIDE / 2 ? span * WIDE / 2 / d : 1; return k < 1 ? [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k, p[2]] : p; }, path = way.map(inside), told = new Set(), T = Math.max(1, log.time);
  const cues = [{ t: 0, side: 'me', path, h: 500, flown: seconds, units: { shape: 'me', n: 1, name: 'You', at: path[0], to: path[path.length - 1], h: 500, flown: seconds }, look: { at: mid, d: 1.9, yaw: -30, pitch: 40 } }];
  for (const f of log.falls) { const mine = f.side === 'me', word = mine ? 'You were shot down' : NAME[f.kind] ?? '', name = word && !told.has(word) ? word : ''; told.add(word); cues.push({ t: Math.min(0.985, f.t / T), side: mine ? 'goal' : f.side, fell: { at: inside([...at(f.x, f.z)]), h: f.y, name } }); }
  return { centre: mid, span, goal: g ?? null, seconds, lines: [cues.sort((a, b) => a.t - b.t)] };
}
