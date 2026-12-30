// Chosen moments of 56 and 58 for tools/act6real.chrome.mjs: SHOTS=./smokeshots.mjs ONLY=o56,d58 TAG=s node tools/act6real.chrome.mjs
import { ACT_SIX } from '../src/mission-act6.js';
export const SKIES = Object.fromEntries(ACT_SIX.map(m => [m.id, m.sky]));
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'], many = (id, n, step, k = 6) => Array.from({ length: n }, (_, i) => [{ pass: step }, { pic: `${id}${String(i).padStart(2, '0')}`, k }]).flat();
const S = {
  o56: [{ begin: ['on-the-hour'] }, { until: flying }, { pilot: true }, { pass: 21 }, { pic: 'a-bait', k: 8 }, { until: ['J.next < 5', 90, 'five seconds'] }, { pic: 'b-five', k: 8 }, { until: ['J.next > 30', 20, 'it blew'] }, { pass: 1.6 }, { pic: 'c-blown', k: 8 }, { pass: 2.5 }, { pic: 'd-after', k: 8 }, { pass: 6 }, { pic: 'e-later', k: 8 }, { until: ['J.phase === 2 && J.jumped', 300, 'early'] }, { pass: 1 }, { pic: 'f-early', k: 8 }, { until: ['J.blows > 0 && J.next > 20', 60, 'blew early'] }, { pass: 2 }, { pic: 'g-last', k: 8 }, { pass: 5 }, { pic: 'h-last', k: 8 }],
  g56: [{ begin: ['on-the-hour'] }, { until: flying }, { pilot: true }, { until: ['J.film', 100, 'the look'] }, ...[0.25, 0.8, 0.9, 0.9, 0.9, 0.8, 1].map((t, i) => [{ pass: t }, { pic: `look${i}`, k: 3 }]).flat()],
  r56: [{ begin: ['on-the-hour', 1] }, { until: flying }, { pilot: true }, { until: ['J.blows > 0', 120, 'blew'] }, ...many('r', 8, 4)],
  d58: [{ begin: ['dry-lightning'] }, { until: flying }, { pilot: true }, { pass: 5 }, { pic: 'a-dark', k: 8 }, ...[1, 2, 3, 4].flatMap(i => [{ until: ['J.t - J.flashT < 0.12', 20, 'a flash'] }, { pic: `flash${i}`, k: 3 }, { pass: 1.4 }, { pic: `held${i}`, k: 4 }, { pass: 1.5 }])],
  h58: [{ begin: ['dry-lightning', 1] }, { until: flying }, { pilot: true }, { pass: 5 }, { pic: 'h-a', k: 8 }, { until: ['J.charge?.k > 0.7', 30, 'charged'] }, { pic: 'h-b', k: 4 }, { until: ['J.gone1 > 0', 60, 'it hit him'] }, { pic: 'h-c', k: 3 }, { pass: 1.2 }, { pic: 'h-d', k: 6 }],
  l58: [{ begin: ['dry-lightning', 2] }, { until: flying }, { pilot: true }, { pass: 6 }, { pic: 'l-a', k: 8 }, { pass: 5 }, { pic: 'l-b', k: 8 }, { pass: 5 }, { pic: 'l-c', k: 8 }, { pass: 5 }, { pic: 'l-d', k: 8 }],
};
export const chosen = only => (only ? only.split(',') : ['o56']).flatMap(k => S[k] ?? []);
