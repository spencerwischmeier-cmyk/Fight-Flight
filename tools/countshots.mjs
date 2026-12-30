// Chosen moments of 76 and 80 for tools/act8real.chrome.mjs (SHOTS=./countshots.mjs): ONLY=guns, rise, walk, books, end, quiet, w80, reunion, w76
import { flying, whole, SKIES } from './act8shots.mjs';
export { SKIES };
const B = 'the-countinghouse', A = 'class-reunion', at = (id, n) => [{ begin: [id, n] }, { until: ['G.missions.run?.phase >= 0', 40, 'it begins'] }], every = (name, L, k = 8) => L.flatMap((s, i) => [{ pass: s }, { pic: `${name}-${String(i).padStart(2, '0')}`, k }]);
const own = (e, a, f) => `(() => { const W = p => J.K.world(p, new G.camera.position.constructor()).toArray(); return [W(${JSON.stringify(e)}), W(${JSON.stringify(a)}), ${f}]; })()`;
const SHOTS = {
  guns: [{ begin: [B] }, { until: flying }, { pilot: true }, { pass: 1 }, { pic: 'gu-start', k: 20 }, ...every('gu', [6, 5, 5, 5]), { until: ["G.boss.b?.B.id === 'salvo'", 60, 'a salvo'] }, ...every('sa', [2, 1.6, 1.2, 0.6, 0.5], 4)],
  rise: [...at(B, 1), { pass: 1 }, { pic: 'ri-sit', k: 10 }, { js: 'for (const i of [0, 1, 2, 3]) J.K.lose(J.K.slots[i], "gun")' }, { until: ['G.boss.film', 60, 'the film'] }, { rest: 800 }, ...every('ri', [0.6, 1.0, 0.9, 1.0, 1.2, 1.4, 1.5, 1.5, 1.5, 1.5, 1.4, 1.2, 1.2, 1.3, 1.2, 1.3, 1.3, 1.3], 4), { js: "console.log('AT jet', G.flight.pos.toArray().map(Math.round).join(), 'cam', G.camera.position.toArray().map(Math.round).join(), G.jet?.group?.visible, G.camera.fov)" }, { until: ['!G.boss.film', 30, 'his'] }, ...every('af', [0.4, 4], 6)],
  walk: [...at(B, 2), { pilot: true }, ...every('wa', [2, 6, 6, 6]), { until: ["G.boss.b?.B.id === 'total'", 90, 'the Total'] }, ...every('to', [1.5, 3, 1.9, 0.7, 1, 1.5], 4), ...every('wb', [5, 6, 6, 6])],
  under: [...at(B, 2), { pass: 6 }, { cam: own([-700, -560, -1500], [0, -120, 0], 58) }, { pic: 'un-a', k: 12 }, { cam: own([-120, -430, -900], [60, 20, 100], 64) }, { pic: 'un-b', k: 6 }, { cam: own([-2300, -100, 700], [0, -150, 0], 44) }, { pic: 'un-c', k: 6 }, { cam: own([-760, -200, -700], [-390, -275, -430], 50) }, { pic: 'un-d', k: 6 }, { cam: own([200, 520, -900], [0, 300, 200], 54) }, { pic: 'un-e', k: 6 }, { cam: own([-5200, -300, -5200], [0, 0, 0], 30) }, { pic: 'un-f', k: 6 }],
  front: [...at(B, 2), { pass: 12 }, { cam: own([0, 60, -1500], [0, 110, -700], 40) }, { pic: 'fr-a', k: 12 }, { cam: own([-900, 160, -300], [-600, 140, 60], 60) }, { pic: 'fr-b', k: 6 }],
  books: [...at(B, 3), { pilot: true }, { pic: 'bo-0', k: 20 }, { until: ['J.K.inn', 60, 'he is in'] }, ...every('bo1', [0.4, 1.4, 1.4, 1.2, 1.2, 1.2, 2, 2, 2, 2, 2], 4)],
  end: [...at(B, 3), { pilot: true }, { until: ['J.K.inn && J.K.ip.z > 0', 60, 'he is in'] }, { js: 'const e = J.K.slots.at(-1); for (let i = 0; i < 3; i++) { G.combat._hitEnemy(e, 1e5, "gun"); J.K._inside(0.001); }' }, { until: ["J.K.phase === 'falling'", 60, 'it ends'] }, ...every('en', [0.9, 0.9, 1, 0.9, 1.2, 1.2, 1.4, 1.4, 1.4, 1.4, 1.6, 1.6, 1.2, 1.2], 4)],
  quiet: [...at(B, 4), { pass: 1.5 }, { pic: 'qu-gun', k: 8 }, { until: ['G.boss.film', 60, 'the door'] }, ...every('qu', [0.6, 2, 2, 2, 1.6], 6), { until: ['!G.boss.film', 30, 'his'] }, ...every('qa', [1, 6, 6], 6)],
  w80: whole(B), w76: whole(A), reunion: [{ begin: [A] }, { until: flying }, { pilot: true }, ...every('re', [1, 6, 8, 8, 10, 10, 12, 12, 14, 14, 14, 14])],
};
export const chosen = only => (only ? only.split(',') : ['guns']).flatMap(k => SHOTS[k] ?? []);
