// What LAND looks at on the real page (SHOTS=./act8-land-shots.mjs ONLY=l71 node tools/act8real.chrome.mjs): 71 and 73 whole, hurt as a player is; their best moments from outside; the act's end
import { SKIES as S, whole, flying } from './act8shots.mjs';
export const SKIES = S;
const hurt = { js: 'G.combat.player.invuln = 0; G.combat.player.losses = 0;' }, run = (id, list) => [{ begin: [id] }, { until: flying }, { pilot: true }, ...list.flatMap(([t, name], i) => [hurt, { pass: t }, { pic: name ?? `${id.slice(0, 5)}${String(i).padStart(2, '0')}`, k: 10 }])];
const LIST = {
  l71: run('front-door', [[1.5], [3], [2.5], [9], [6], [8], [8], [10], [8], [5], [4], [5], [8], [12], [15], [15], [15], [15], [10], [8]]),
  l73: run('junk-mail', [[3], [9], [4], [2], [2], [3], [5], [10], [5], [4], [8], [12], [12], [10], [4], [10], [6], [8], [6], [8]]),
  p73: [{ begin: ['junk-mail'] }, { until: flying }, { pilot: true }, ...[0.35, 0.9, 1.5, 2.1, 2.4].flatMap((t, i) => [{ until: [`G.boss?.film?.glimpse && G.boss.film.t > ${t}`, 60, `the look, ${t}`] }, { pic: `page${i}` }])],
  e73: [{ begin: ['junk-mail', 5] }, { until: flying }, { pilot: true }, ...Array.from({ length: 16 }, (_, i) => [hurt, { pass: i ? 3.4 : 5 }, { pic: `base${String(i).padStart(2, '0')}`, k: 8 }]).flat()],
  r73: [{ begin: ['junk-mail', 6] }, { until: flying }, { pilot: true }, ...[0.4, 1.4, 2.4, 3.4].flatMap((t, i) => [{ until: [`G.boss?.film?.glimpse && G.boss.film.t > ${t}`, 40, `the row, ${t}`] }, { pic: `row${i}` }])],
  g71: [{ begin: ['front-door'] }, { until: flying }, { pilot: true }, ...Array.from({ length: 12 }, (_, i) => [hurt, { pass: i ? 5 : 12 }, { pic: `geese${String(i).padStart(2, '0')}` }]).flat()],
  a71: [{ begin: ['front-door'] }, { until: flying }, { pilot: false }, ...[1, 2.5, 1.2, 1, 1, 1.2, 2, 2, 2].map((t, i) => [{ pass: t }, { pic: `first${i}`, k: i > 0 && i < 6 ? 6 : 24 }]).flat()],
};
export const chosen = only => (only ? only.split(',') : ['l71']).flatMap(k => LIST[k] ?? whole({ w71: 'front-door', w73: 'junk-mail' }[k]));
