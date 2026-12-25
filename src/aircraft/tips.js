// The ends of wings, tailplanes and fins (round 13). A straight-tapered surface simply stops, with two sharp corners;
// no real one does. `tipped` takes a surface's stations (`at`, see flyingSurface in the kit) and gives them back with the
// last `run` metres before `end` cut to a shape:
//   lead, trail   how far the front and the rear corner have gone back at the very end, metres
//   round         true: along a quarter of an ellipse, and the edge itself grows thin and round; false: a straight cut
// `tipSpans(end, run, round)` are the stations to build it at: put them in place of the last ones in `spans`. The run must
// lie outside the control surface, whose own stations are only four.
import { chordOf, clamp, halfThick, merge, mix3, surface } from '../airframe-kit.js';

export const tipped = (at, end, { run, lead = 0, trail = 0, round = true }) => Object.assign(s => {
  const st = at(s), u = clamp((s - end + run) / run, 0, 1);
  if (!u) return st;
  const g = round ? 1 - Math.sqrt(1 - u * u) : u, L = chordOf(st), a = lead * g / L, b = trail * g / L;
  return { ...st, le: mix3(st.le, st.te, a), te: mix3(st.le, st.te, 1 - b), t: Math.max(0.012, st.t * (1 - a - b) * (round ? Math.sqrt(1 - 0.72 * u * u) : 1)) };
}, at);
export const tipSpans = (end, run, round = true) => (round ? [0, 0.5, 0.8, 0.95, 1] : [0, 1]).map(u => end - run * (1 - u));

// A wing fence: the thin plate that stands along the airflow on an early swept wing and stops the air sliding outward. `s` how far
// out, `from`, `to` its ends as shares of the chord (a little below 0: it wraps the leading edge), `high` its height, metres.
export function fence({ at, s, from = -0.012, to = 0.62, high = 0.11, thick = 0.014, uv }) {
  const st = at(s), n = 9, line = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, c = from + (to - from) * k ** 1.5, p = mix3(st.le, st.te, c), foot = c > 0 ? halfThick(st, c) : 0; return { p, foot: p[1] + foot - 0.012 - (c <= 0 ? 0.03 : 0), top: p[1] + foot + high * Math.min(1, 6 * k) * (1 - 0.75 * Math.max(0, k - 0.55) / 0.45) }; });
  const side = (d, low) => line.map(q => [q.p[0] + d, low ? q.foot : q.top, q.p[2]]);
  return merge([...[1, -1].map(d => surface([side(d * thick / 2, true), side(d * thick / 2, false)], uv, [d, 0, 0])), surface([side(-thick / 2, false), side(thick / 2, false)], uv, [0, 1, 0])]);
}
