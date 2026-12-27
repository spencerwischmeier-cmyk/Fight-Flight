// The flight that has just been flown, for the hologram table: where he went, where things fell and where he was hit himself, written down twice a second (six numbers a look, ten
// minutes at most: 29 KB, made once), and the page of cues that tells it again in light in about a quarter of a minute, behind the debrief (src/briefing-tale.js draws it; docs/TABLE.md).
import { wrap } from './briefing-ground.js';
const MOST = 1200, EVERY = 0.5, WIDE = 0.94;
// one of them, and several
const NAME = { fighter: ['Fighter', 'fighters'], ace: ['Ace', 'aces'], heavy: ['Bomber', 'bombers'], drone: ['Drone', 'drones'], gunship: ['Gunship', 'gunships'], skimmer: ['Skimmer', 'skimmers'], jammer: ['Jammer', 'jammers'], heli: ['Helicopter', 'helicopters'], transport: ['Transport', 'transports'], cargo: ['Cargo ship', 'cargo ships'], escort: ['Warship', 'warships'], radar: ['Radar', 'radars'], gun: ['Gun', 'guns'], missile: ['Missile site', 'missile sites'], fuel: ['Fuel', 'fuel tanks'], hit: ['You were hit', 'hits taken'], me: ['You were shot down', 'times shot down'] };
export const wordFor = (kind, n) => { const w = NAME[kind]; return !w ? '' : n < 2 ? w[0] : `${n} ${w[1]}`; };

export class FlightLog {
  constructor() { this.P = new Float32Array(MOST * 3); this.falls = []; this.clear(null); }
  clear(id) { this.id = id; this.n = 0; this.time = 0; this.due = 0; this.step = EVERY; this.falls.length = 0; }
  look(dt, pos) {
    this.time += dt; if ((this.due -= dt) > 0) return; this.due += this.step;
    if (this.n >= MOST) { for (let i = 0; i < MOST / 2; i++) for (let k = 0; k < 3; k++) this.P[i * 3 + k] = this.P[i * 6 + k]; this.n = MOST / 2; this.step *= 2; }      // (a very long flight: every other look is let go)
    this.P[this.n * 3] = pos.x; this.P[this.n * 3 + 1] = pos.y; this.P[this.n * 3 + 2] = pos.z; this.n++;
  }
  fell(pos, kind, side = 'foe') { if (this.falls.length < 60 && pos) this.falls.push({ t: this.time, x: pos.x, y: pos.y, z: pos.z, kind, side }); }
  // (two hits in a second are one)
  hit(pos) { const l = this.falls[this.falls.length - 1]; if (!(l?.kind === 'hit' && this.time - l.t < 1)) this.fell(pos, 'hit', 'me'); }
}

// The plan of a flight written down: as planOf's (src/briefing-plan.js), one page, its cues in the order things happened. `goal`: the mission's place in the world, or null.
// The first cue holds all of it (`tale`, for briefing-tale.js), and then one cue comes for each thing that fell, with its name (`told`).
export function reviewOf(log, goal = null, seconds = 0) {
  if (!log || log.n < 8) return null; const T = Math.max(1, log.time); seconds ||= Math.min(15, 9 + T / 75);
  const x0 = log.P[0], z0 = log.P[2], at = (x, z) => [x0 + wrap(x - x0), z0 + wrap(z - z0)], step = Math.max(1, Math.ceil(log.n / 300)), way = []; for (let i = 0; i < log.n; i += step) way.push([...at(log.P[i * 3], log.P[i * 3 + 2]), log.P[i * 3 + 1], 0]);
  // (how fast, between his slowest and his fastest; a place he was put back to is not a speed)
  const v = way.map((p, i) => (i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1], p[2] - way[i - 1][2]) : 0)), sorted = v.slice(1).sort((a, b) => a - b), lo = sorted[Math.floor(sorted.length * 0.2)], hi = Math.max(lo * 1.25, sorted[Math.floor(sorted.length * 0.95)]); way.forEach((p, i) => { p[3] = Math.min(1, Math.max(0, ((v[i] || v[1]) - lo) / Math.max(1, hi - lo))); });
  const g = goal && at(goal.x, goal.z), near = g && way.some(p => Math.hypot(p[0] - g[0], p[1] - g[1]) < 26000) ? g : null, all = [...way, ...log.falls.map(f => at(f.x, f.z)), ...(near ? [near] : [])], xs = all.map(p => p[0]), zs = all.map(p => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], reach = Math.max(6000, ...all.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))), span = Math.min(56000, reach * 2 / WIDE);
  const inside = p => { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]), k = d > span * WIDE / 2 ? span * WIDE / 2 / d : 1; return k < 1 ? [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k, ...p.slice(2)] : p; }, path = way.map(inside), count = {};
  const falls = log.falls.map(f => ({ t: Math.min(0.985, f.t / T), at: inside(at(f.x, f.z)), h: f.y, side: f.side, mine: f.side === 'me' ? (f.kind === 'hit' ? 'hit' : 'down') : null, kind: f.kind === 'warship' ? 'escort' : f.kind }));
  const on = path[Math.min(path.length - 1, 14)], yaw = Math.atan2(path[0][0] - on[0], path[0][1] - on[1]) * 180 / Math.PI + 24;      // (the eye begins behind him, a little to the side)
  const cues = [{ t: 0, side: 'me', tale: { way: path, falls, seconds, whole: T }, look: { at: path[0], d: 1.35, yaw, pitch: 34 } }];
  falls.forEach((f, i) => { count[f.kind] = (count[f.kind] ?? 0) + 1; cues.push({ t: f.t, side: f.mine ? 'goal' : f.side, told: { i, kind: f.kind, n: count[f.kind], text: wordFor(f.kind, count[f.kind]) } }); });
  return { centre: mid, span, goal: near, seconds, whole: T, lines: [cues.sort((a, b) => a.t - b.t)] };
}
