// The flight that has just been flown, for the hologram table: where he went, where things fell and where he was hit himself, written down twice a second (six numbers a look, ten
// minutes at most: 29 KB, made once), and the page of cues that tells it again in light in about a quarter of a minute, behind the debrief (src/briefing-tale.js draws it; docs/TABLE.md).
import { wrap } from './briefing-ground.js';
const MOST = 1200, EVERY = 0.5, WIDE = 0.94;
// one of them, and several
const NAME = { fighter: ['Fighter', 'fighters'], ace: ['Ace', 'aces'], heavy: ['Bomber', 'bombers'], drone: ['Drone', 'drones'], gunship: ['Gunship', 'gunships'], skimmer: ['Skimmer', 'skimmers'], jammer: ['Jammer', 'jammers'], heli: ['Helicopter', 'helicopters'], transport: ['Transport', 'transports'], cargo: ['Cargo ship', 'cargo ships'], escort: ['Warship', 'warships'], radar: ['Radar', 'radars'], gun: ['Gun', 'guns'], missile: ['Missile site', 'missile sites'], fuel: ['Fuel', 'fuel tanks'], hit: ['You were hit', 'hits taken'], me: ['You were shot down', 'times shot down'] };
export const wordFor = (kind, n) => { const w = NAME[kind]; return !w ? '' : n < 2 ? w[0] : `${n} ${w[1]}`; };

export class FlightLog {
  constructor() { this.P = new Float32Array(MOST * 3); this.O = new Float32Array(MOST * 3); this.falls = []; this.waves = [];      // (O: the other one, in a duel; no number while he is not there)
    this.clear(null); }
  clear(id) { this.id = id; this.n = 0; this.time = 0; this.due = 0; this.step = EVERY; this.falls.length = this.waves.length = 0; this.fast = 0; this.fastAt = 0; this.two = false; }
  // (his speed as the jet itself says it, every step: the page's own line under the picture says the same)
  speed(v) { if (v > this.fast) { this.fast = v; this.fastAt = this.time; } }
  look(dt, pos, other = null) {
    this.time += dt; if ((this.due -= dt) > 0) return; this.due += this.step;
    if (this.n >= MOST) { for (let i = 0; i < MOST / 2; i++) for (let k = 0; k < 3; k++) { this.P[i * 3 + k] = this.P[i * 6 + k]; this.O[i * 3 + k] = this.O[i * 6 + k]; } this.n = MOST / 2; this.step *= 2; }      // (a very long flight: every other look is let go)
    this.P[this.n * 3] = pos.x; this.P[this.n * 3 + 1] = pos.y; this.P[this.n * 3 + 2] = pos.z; const o = this.n * 3; if (other) { this.O[o] = other.x; this.O[o + 1] = other.y; this.O[o + 2] = other.z; this.two = true; } else this.O[o] = NaN; this.n++;
  }
  // (`far`: how far off he was, in metres, when it was a shot of his and not the gun)
  fell(pos, kind, side = 'foe', far = 0) { if (this.falls.length < 60 && pos) this.falls.push({ t: this.time, x: pos.x, y: pos.y, z: pos.z, kind, side, far }); }
  // (free flight: a wave of them comes; where he was then)
  wave(n, pos) { if (n > 0 && pos && this.waves.length < 60) this.waves.push({ t: this.time, n, x: pos.x, y: pos.y, z: pos.z }); }
  // (two hits in a second are one)
  hit(pos) { const l = this.falls[this.falls.length - 1]; if (!(l?.kind === 'hit' && this.time - l.t < 1)) this.fell(pos, 'hit', 'me'); }
}

// A flight put away in a short string (about a kilobyte: 110 places, ten metres fine), and out of it again: his best at each mission, to be flown against.
const GRAIN = 10, KEEP = 110;
export function pack(log) {
  const n = Math.min(KEEP, log.n), a = []; if (n < 8) return null; const x0 = log.P[0], z0 = log.P[2];
  for (let k = 0; k < n; k++) { const i = Math.round(k / (n - 1) * (log.n - 1)) * 3; a.push(Math.round(wrap(log.P[i] - x0) / GRAIN), Math.round(wrap(log.P[i + 2] - z0) / GRAIN), Math.round(log.P[i + 1] / GRAIN)); }
  return { x: Math.round(x0), z: Math.round(z0), t: Math.round(log.time), p: a.map(v => v.toString(36)).join() };
}
export function unpack(o) { const a = String(o?.p ?? '').split(',').map(v => parseInt(v, 36)), way = []; if (a.length < 24 || !a.every(Number.isFinite) || !(o.t > 5) || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null; for (let i = 0; i + 2 < a.length; i += 3) way.push([o.x + a[i] * GRAIN, o.z + a[i + 1] * GRAIN, a[i + 2] * GRAIN]); return { way, whole: o.t }; }

// The plan of a flight written down: as planOf's (src/briefing-plan.js), one page, its cues in the order things happened. `goal`: the mission's place in the world, or null.
// The first cue holds all of it (`tale`, for briefing-tale.js), and then one cue comes for each thing that fell, with its name (`told`).
// Two things he may be proud of, said where they were: his fastest, and his lowest if it was low (`floor(x, z)`: the ground or the sea there; not the first and last quarter of a minute, which are the runway's).
export function bestOf(log, floor = null) {
  const P = log.P, n = log.n, edge = Math.ceil(15 / log.step), out = []; let v = 0, vi = 0, h = 1e9, hi = 0;
  for (let i = 1; i < n; i++) { const d = Math.hypot(wrap(P[i * 3] - P[i * 3 - 3]), P[i * 3 + 1] - P[i * 3 - 2], wrap(P[i * 3 + 2] - P[i * 3 - 1])) / log.step; if (d > v && d < 900) { v = d; vi = i; } if (floor && i > edge && i < n - edge) { const a = P[i * 3 + 1] - Math.max(0, floor(P[i * 3], P[i * 3 + 2])); if (a < h) { h = a; hi = i; } } }
  if (log.fast > 0) { v = log.fast; vi = Math.min(n - 1, Math.round(log.fastAt / log.step)); } if (v > 120) out.push({ i: vi, text: `Fastest: ${Math.round(v * 1.944).toLocaleString('en-US')} kt` }); if (h < 90 && Math.abs(hi - vi) > n * 0.03) out.push({ i: hi, text: `Lowest: ${Math.max(10, Math.round(h * 3.281 / 10) * 10)} ft` }); return out;
}
// How the flight is told: the seconds before each thing that fell, or a hit, matter (`keep`, 0 to 1: the line stays bright there, and is a faint thread elsewhere, or a dogfight over one spot is a
// knot); and they are told slowly, the way between them quickly. `tell(t)`: second t of the flight, 0 to 1 of the telling.
export function paceOf(falls, T, most = 9) {
  const times = falls.map(f => f.t), W = Math.min(most, Math.max(3, 0.42 * T / Math.max(1, times.length))), keep = t => { let k = 0; for (const e of times) { const a = t - e; k = Math.max(k, a > 0 ? 1 - a / 2.5 : a > -W ? 1 : 1 - (-a - W) / 4); } return times.length ? Math.max(0, k) : 0.6; };
  const N = 400, sum = new Float32Array(N + 1); for (let i = 1; i <= N; i++) sum[i] = sum[i - 1] + 0.34 + keep((i - 0.5) / N * T);
  return { keep, tell: t => { const v = Math.min(N, Math.max(0, t / T * N)), i = Math.min(N - 1, Math.floor(v)); return (sum[i] + (sum[i + 1] - sum[i]) * (v - i)) / sum[N]; } };
}
export function reviewOf(log, goal = null, seconds = 0, floor = null, best = null, who = null) {      // who: { name, jet } the other one, in a duel
  if (!log || log.n < 8) return null; const T = Math.max(1, log.time); seconds ||= Math.min(15, 9 + T / 75);
  const x0 = log.P[0], z0 = log.P[2], at = (x, z) => [x0 + wrap(x - x0), z0 + wrap(z - z0)], step = Math.max(1, Math.ceil(log.n / 300)), way = [], pace = paceOf(log.falls, T, log.two ? 20 : 9), foe = []; for (let i = 0; i < log.n; i += step) { if (log.two && Number.isFinite(log.O[i * 3])) foe.push([...at(log.O[i * 3], log.O[i * 3 + 2]), log.O[i * 3 + 1], Math.min(T, i * log.step), pace.keep(Math.min(T, i * log.step))]); way.push([...at(log.P[i * 3], log.P[i * 3 + 2]), log.P[i * 3 + 1], 0, Math.min(T, i * log.step), 0]); }
  // (how fast, between his slowest and his fastest; a place he was put back to is not a speed)
  const v = way.map((p, i) => (i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1], p[2] - way[i - 1][2]) : 0)), sorted = v.slice(1).sort((a, b) => a - b), lo = sorted[Math.floor(sorted.length * 0.2)], hi = Math.max(lo * 1.25, sorted[Math.floor(sorted.length * 0.95)]); way.forEach((p, i) => { p[3] = Math.min(1, Math.max(0, ((v[i] || v[1]) - lo) / Math.max(1, hi - lo))); p[5] = pace.keep(p[4]); });
  // The table shows where it was fought (what fell, his last turns before it, the mission's goal), and not less than two fifths of all he flew; the way there comes in over the rim.
  const g = goal && at(goal.x, goal.z), near = g && way.some(p => Math.hypot(p[0] - g[0], p[1] - g[1]) < 26000) ? g : null, old = best?.way?.map((q, i, a) => [...at(q[0], q[1]), q[2], i / (a.length - 1) * best.whole]) ?? null, down = log.falls.map(f => at(f.x, f.z));
  const round = all => { const xs = all.map(p => p[0]), zs = all.map(p => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]; return { mid, reach: Math.max(4500, ...all.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))) }; };
  const all = round([...way, ...foe, ...down, ...(near ? [near] : [])]), heart = down.length ? round([...way.filter(p => p[5] > 0.3), ...foe.filter(p => p[4] > 0.3), ...down, ...(near && down.some(p => Math.hypot(p[0] - near[0], p[1] - near[1]) < 9000) ? [near] : [])]) : all, { mid, reach } = heart.reach * 1.12 < all.reach ? { mid: heart.mid, reach: Math.max(heart.reach * 1.12, all.reach * 0.4) } : all, span = Math.min(56000, reach * 2 / WIDE);
  const R = span * WIDE / 2, out = p => Math.hypot(p[0] - mid[0], p[1] - mid[1]) > R, inside = p => { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]), k = d > R ? R / d : 1; return k < 1 ? [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k, ...p.slice(2)] : p; }, count = {};
  // (from where he comes in over the rim to where he goes out over it for good)
  const cut = list => { let a = list.findIndex(p => !out(p)), b = list.length - 1; if (a < 0) return list; while (b > a && out(list[b])) b--; a = Math.max(0, a - 1); b = Math.min(list.length - 1, b + 1); return b - a > 6 ? list.slice(a, b + 1) : list; };
  const path = cut(way).map(inside), t0 = pace.tell(path[0][4]), t1 = Math.max(t0 + 0.05, pace.tell(path[path.length - 1][4])), when = t => (pace.tell(t) - t0) / (t1 - t0); for (const p of path) if (Math.hypot(p[0] - mid[0], p[1] - mid[1]) > R * 0.999) p[5] = 0;
  let far = null; const falls = log.falls.map((f, i) => { const q = { t: Math.min(0.985, Math.max(0, when(f.t))), at: inside(down[i]), h: f.y, side: f.side, mine: f.side === 'me' ? (f.kind === 'hit' ? 'hit' : 'down') : null, kind: f.kind === 'warship' ? 'escort' : f.kind, shot: Math.max(0, when(f.t - Math.min(6, Math.max(1.5, (f.far || 1900) / 650)))) }; if (f.side === 'foe' && f.far > 1500 && f.far > (far?.m ?? 0)) far = { i, m: f.far }; return q; }); if (far) falls[far.i].far = far.m;
  const was = old && cut(old).map(inside).map(p => [p[0], p[1], p[2], p[3] <= T ? when(p[3]) : when(T) + (p[3] - T) / T]);
  const him = foe.length > 8 ? { way: foe.map(inside).map(p => [p[0], p[1], p[2], Math.max(0, when(p[3])), p[4]]), name: who?.name ?? '', jet: who?.jet ?? null } : null;      // (the other one, on the same clock)
  const on = path[Math.min(path.length - 1, 14)], yaw = Math.atan2(path[0][0] - on[0], path[0][1] - on[1]) * 180 / Math.PI + 24;      // (the eye begins behind him, a little to the side)
  const cues = [{ t: 0, side: 'me', tale: { way: path.map(p => [p[0], p[1], p[2], p[3], when(p[4]), p[5], p[4]]), falls, seconds, whole: T, best: was && { way: was }, foe: him }, look: { at: path[0], d: 0.82, yaw, pitch: 32 } }];
  falls.forEach((f, i) => { count[f.kind] = (count[f.kind] ?? 0) + 1; cues.push({ t: f.t, side: f.mine ? 'goal' : f.side, told: { i, kind: f.kind, n: count[f.kind], text: him && f.kind === 'ace' && him.name ? `${him.name} is down` : wordFor(f.kind, count[f.kind]) } }); });
  for (const b of bestOf(log, floor)) { const q = at(log.P[b.i * 3], log.P[b.i * 3 + 2]); if (!out(q)) cues.push({ t: Math.min(0.985, Math.max(0, when(b.i * log.step))), side: 'me', best: { at: q, h: log.P[b.i * 3 + 1], text: b.text } }); }
  // (wave by wave, in free flight: where he was as each came; of many, every second or third is named, and the last)
  const W = log.waves ?? [], each = Math.ceil(W.length / 7); W.forEach((w, i) => { const q = at(w.x, w.z); if ((W.length - 1 - i) % each === 0 && !out(q)) cues.push({ t: Math.min(0.985, Math.max(0, when(w.t))), side: 'goal', best: { at: q, h: w.y, text: `Wave ${w.n}`, wave: 1 } }); });
  return { centre: mid, span, goal: near && !out(near) ? near : null, seconds, whole: T, longest: far && { ...far, text: `Longest shot: ${far.m >= 1000 ? `${(far.m / 1000).toFixed(1)} km` : `${Math.round(far.m)} m`}` }, lines: [cues.sort((a, b) => a.t - b.t)] };
}
