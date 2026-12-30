// TOWERS' chosen moments of 62 and 67 for tools/act7real.chrome.mjs:  SHOTS=./act7-towers-shots.mjs ONLY=c62 TAG=a node tools/act7real.chrome.mjs
import { SKIES, flying, whole, first } from './act7shots.mjs';
export { SKIES };
const near = (i, side, out, up) => `(() => { const c = J.climbers[${i}], p = c.r.e.pos, w = c.w; return [[p.x + w.nx * ${out} - w.nz * ${side}, p.y + ${up}, p.z + w.nz * ${out} + w.nx * ${side}], [p.x, p.y + 1, p.z], 40]; })()`;
const SHOTS = {
  c62: [{ begin: ['window-cleaners'] }, { until: flying }, { pilot: false }, { pass: 6 }, { cam: near(0, 14, 24, -10) }, { pic: 'close', k: 8 }, { cam: near(1, -60, 110, -50) }, { pic: 'wall', k: 8 }, { cam: null }, { pilot: true }, { pass: 9 }, { pic: 'fly0', k: 6 }, { pass: 1.2 }, { pic: 'fly1', k: 6 }, { pass: 1.2 }, { pic: 'fly2', k: 6 }, { pass: 1.0 }, { pic: 'fly3', k: 6 }],
  d62: [{ begin: ['window-cleaners', 3] }, { until: flying }, { pilot: false }, { pass: 3 }, { cam: '(() => { const p = J.here(J.joints[0].e.pos.x - J.goal.x, 0, 0); const q = J.joints[0].e.pos; return [[q.x + 70, q.y - 40, q.z + 120], [q.x + 12, q.y - 8, q.z], 45]; })()' }, { pic: 'big', k: 8 }, { cam: null }, { pic: 'own', k: 6 }, { pilot: true }, { pass: 14 }, { pic: 'bigfly0', k: 6 }, { pass: 2 }, { pic: 'bigfly1', k: 6 }],
  w62: whole('window-cleaners'), a62: first('window-cleaners'), w67: whole('timber'), a67: first('timber'),
};
export const chosen = only => (only ?? 'c62').split(',').flatMap(k => SHOTS[k] ?? []);
