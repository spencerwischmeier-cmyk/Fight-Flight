// Chosen moments of 54 and 55 for tools/act6real.chrome.mjs (SHOTS=./worksshots.mjs ONLY=lift): steps as tools/act6shots.mjs has them
import { SKIES, flying, whole, first } from './act6shots.mjs';
export { SKIES };
const pics = (id, n, step, k = 6) => Array.from({ length: n }, (_, i) => [{ pass: i ? step : 0.05 }, { pic: `${id}${String(i).padStart(2, '0')}`, k }]).flat();
const SHOTS = {
  lift: [{ begin: ['born-at-noon', 1, { sunk: 2, at: 1 }] }, { until: flying }, { pilot: true }, { until: ['J.phase === 2 && J.riseT > 0.3', 120, 'it rises'] }, ...pics('lift', 9, 1.0)],
  ring: [{ begin: ['born-at-noon', 3, { sunk: 2, at: 3 }] }, { until: flying }, { pilot: true }, { pass: 6 }, { pic: 'hill0', k: 8 }, { until: ['J.phase === 4', 160, 'the ring is loose'] }, ...pics('ring', 9, 1.1)],
  convoy: [{ begin: ['born-at-noon'] }, { until: flying }, { pilot: true }, ...pics('convoy', 9, 5)],
  light: [{ begin: ['follow-my-lights', 4, { next: 4, at: 4 }] }, { until: flying }, { pilot: true }, { pic: 'dark0', k: 8 }, { until: ['J.lit', 120, 'out of it'] }, ...pics('light', 11, 1.2)],
  dark: [{ begin: ['follow-my-lights'] }, { until: flying }, { pilot: true }, ...pics('dark', 12, 7)],
  stray: [{ begin: ['follow-my-lights', 3, { next: 3, at: 3 }] }, { until: flying }, { pilot: true }, ...pics('stray', 6, 7)],
};
export const chosen = only => (only ?? 'lift').split(',').flatMap(k => SHOTS[k] ?? []); void whole; void first;
