// The grade of the picture while one sky turns into another (src/grade.js holds each sky's own): between the two, a fresh one for
// every two hundredth of the way, so that nothing is set anew in between.
import { gradeFor } from './grade.js';

const mix = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : typeof a === 'number' ? a + (b - a) * k : a);
const kept = [null, null];                             // from outside, and from the pilot's seat
export function gradeBetween(turning, seat = false) {
  const { from, to } = turning, n = Math.round(turning.k * 200), was = kept[+seat];
  if (was && was.n === n && was.from === from && was.to === to) return was.g;
  const a = gradeFor(from, seat), b = gradeFor(to, seat), g = {};
  for (const key in a) g[key] = b[key] === undefined ? a[key] : mix(a[key], b[key], n / 200);
  kept[+seat] = { n, from, to, g };
  return g;
}
