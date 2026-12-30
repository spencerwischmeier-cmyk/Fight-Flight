// Chosen moments of 54 and 55 for tools/act6real.chrome.mjs (SHOTS=./worksshots.mjs ONLY=lift): steps as tools/act6shots.mjs has them
import { SKIES, flying, whole, first } from './act6shots.mjs';
export { SKIES };
const pics = (id, n, step, k = 6) => Array.from({ length: n }, (_, i) => [{ pass: i ? step : 0.05 }, { pic: `${id}${String(i).padStart(2, '0')}`, k }]).flat();
const SHOTS = {
  // upright and small: what he is told fits
  sizes: [[390, 844], [667, 375]].flatMap((size, i) => [{ size }, { begin: ['follow-my-lights'] }, { until: flying }, { pilot: true }, { pass: 5 }, { pic: `s${i}a`, k: 8 }, { until: ['J.phase === 1 && J.next === 1', 120, 'the first gap'] }, { pass: 2 }, { pic: `s${i}b`, k: 8 }, { begin: ['born-at-noon', 3, { sunk: 2, at: 3 }] }, { until: flying }, { pilot: true }, { pass: 7 }, { pic: `s${i}c`, k: 8 }]),
  // Greyling's mole with everybody on it as the boats go, and the escort that the sea takes
  mole: [{ begin: ['follow-my-lights'] }, { until: flying }, { pilot: false }, { pass: 2 }, { cam: '(() => { const E = G.scenery.greyling.end, w = 32768; return [[E[0] + w + 95, 26, E[2] + w + 75], [E[0] + w - 60, 8, E[2] + w - 50], 55]; })()' }, { rest: 800 }, { pic: 'mole', k: 14 }, { cam: '(() => { const b = J.boats[0].f.pos; return [[b.x + 60, 14, b.z + 40], [b.x, b.y + 2, b.z], 50]; })()' }, { pass: 3 }, { rest: 500 }, { pic: 'boat', k: 14 }],
  eaten: [{ begin: ['born-at-noon', 0] }, { until: flying }, { pilot: true }, { until: ['J.jetsUp.some(j => j.eat && j.t < 0.4)', 160, 'the sea takes one'] }, { cam: '(() => { const j = J.jetsUp.find(j => j.eat) ?? J.jetsUp[0]; return [[j.x + 330, 70, j.z + 260], [j.x, 60, j.z], 55]; })()' }, { rest: 800 }, { pic: 'eaten0', k: 4 }, { pass: 1 }, { pic: 'eaten1', k: 4 }, { pass: 1.2 }, { pic: 'eaten2', k: 4 }, { cam: null }, { pic: 'eaten3', k: 6 }],
  lift: [{ begin: ['born-at-noon', 1, { sunk: 2, at: 1 }] }, { until: flying }, { pilot: true }, { until: ['J.phase === 2 && J.riseT > 0.3', 120, 'it rises'] }, ...pics('lift', 9, 1.0)],
  ring: [{ begin: ['born-at-noon', 3, { sunk: 2, at: 3 }] }, { until: flying }, { pilot: true }, { pass: 6 }, { pic: 'hill0', k: 8 }, { until: ['J.phase === 4', 160, 'the ring is loose'] }, ...pics('ring', 9, 1.1)],
  convoy: [{ begin: ['born-at-noon'] }, { until: flying }, { pilot: true }, ...pics('convoy', 9, 5)],
  light: [{ begin: ['follow-my-lights', 4, { next: 4, at: 4 }] }, { until: flying }, { pilot: true }, { pic: 'dark0', k: 8 }, { until: ['J.lit', 120, 'out of it'] }, ...pics('light', 11, 1.2)],
  dark: [{ begin: ['follow-my-lights'] }, { until: flying }, { pilot: true }, ...pics('dark', 12, 7)],
  stray: [{ begin: ['follow-my-lights', 3, { next: 3, at: 3 }] }, { until: flying }, { pilot: true }, ...pics('stray', 6, 7)],
};
export const chosen = only => (only ?? 'lift').split(',').flatMap(k => SHOTS[k] ?? []); void whole; void first;
