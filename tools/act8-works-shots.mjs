// WORKS' looks at 72 and 75 on the real page: SHOTS=./act8-works-shots.mjs ONLY=train,cut node tools/act8real.chrome.mjs
import { ACT_EIGHT } from '../src/mission-act8.js';
import { flying, whole } from './act8shots.mjs';
export const SKIES = Object.fromEntries(ACT_EIGHT.map(m => [m.id, m.sky]));
// (K: frames really drawn before each picture: a camera that eases over needs a second of them)
const pics = (id, n, step, first = 1, K = step > 1.5 ? 70 : 8) => Array.from({ length: n }, (_, i) => [{ pass: Math.max(0.05, (i ? step : first) - (K > 8 ? K / 60 : 0)) }, { pic: `${id}${String(i).padStart(2, '0')}`, k: K }]).flat();
const SHOTS = {
  train: [{ begin: ['loose-change'] }, { until: flying }, { pilot: true }, ...pics('train', 12, 3.4, 7)],
  cut: [{ begin: ['loose-change'] }, { until: flying }, { pilot: true }, { until: ['J.T && J.T.last > 1', 60, 'the first is loose'] }, ...pics('cut', 15, 0.45, 0.2)],
  slot: [{ begin: ['loose-change', 2] }, { until: flying }, { pilot: true }, { until: ['J.near && J.vk > 0.9', 60, 'the view is there'] }, ...pics('slot', 18, 1.1, 0.2, 60)],
  cut3: [{ begin: ['loose-change'] }, { until: flying }, { pilot: true }, { until: ['J.T && J.T.last > 2', 90, 'the second is loose'] }, ...pics('cut3', 12, 0.5, 0.6)],
  end: [{ begin: ['loose-change', 3] }, { until: flying }, { pilot: true }, ...pics('end', 9, 4)],
  line: [{ begin: ['overtime', 1] }, { until: flying }, { pilot: true }, { until: ['J.L8.hall.inside', 60, 'he is in'] }, ...pics('line', 15, 0.8, 0.3)],
  dark: [{ begin: ['overtime', 3] }, { until: flying }, { pilot: true }, { until: ['J.L8.hall.inside', 60, 'he is in'] }, ...pics('dark', 15, 0.8, 0.3)],
  quiet: [{ begin: ['overtime', 4] }, { until: flying }, { pilot: true }, ...pics('quiet', 9, 2)],
};
export const chosen = only => (only ? only.split(',') : ['train']).flatMap(k => SHOTS[k] ?? whole(k));
