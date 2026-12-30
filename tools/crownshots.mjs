// Chosen moments of 66 and 70 for tools/act7real.chrome.mjs (SHOTS=./crownshots.mjs): ONLY=wake, streets, begin70, needles, hand, room, seat, dawn, w66, w70
import { flying, whole, SKIES } from './act7shots.mjs';
export { SKIES };
const W = 'dont-wake-it', B = 'the-crown', at = (id, n) => [{ begin: [id, n] }, { until: ['G.missions.run?.phase >= 0', 40, 'it begins'] }], look = i => [{ until: [`J.i >= ${i}`, 90, 'look ' + i] }, { pic: 'look-' + i, k: 10 }], every = (name, L, k = 8) => L.flatMap((s, i) => [{ pass: s }, { pic: `${name}-${i}`, k }]);
const SHOTS = {
  wake: [{ begin: [W] }, { until: flying }, { pilot: true }, { pass: 1 }, { pic: 'wake-start', k: 20 }, { pass: 9 }, { pic: 'wake-in', k: 10 }, ...[1, 2, 3, 4, 5, 6].flatMap(look), { cam: '(() => { const p = J.at0(-260, 26, 190, new G.camera.position.constructor()), q = J.at0(0, -4, 0, new G.camera.position.constructor()); return [[p.x, p.y, p.z], [q.x, q.y, q.z], 46]; })()' }, { pic: 'wake-eleven', k: 10 }, { cam: null }, { until: ['J.awake', 40, 'it wakes'] }, ...every('wakes', [1.0, 2.5, 2.5, 3]), { until: ['G.missions.run.phase === 3', 40, 'the streets'] }, ...every('streets', [1, 3, 4]), { until: ['G.boss.film', 60, 'they look up'] }, ...every('lookup', [0.8, 2.5]), { until: ['!G.boss.film', 20, 'his again'] }, ...every('open', [1, 6])],
  begin70: [{ begin: [B] }, { until: flying }, { pilot: true }, { pass: 2 }, { pic: 'b70-0', k: 20 }, ...every('b70', [8, 6]), { until: ['G.boss.film', 60, 'the film'] }, ...every('f70', [0.6, 2, 2.6, 2.2, 2.2, 1.8, 1.6], 5), { until: ['!G.boss.film', 30, 'his'] }, ...every('n70', [0.4, 5, 5, 5, 5, 5])],
  needles: [...at(B, 1), { pilot: true }, ...every('ne', [8, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5])],
  hand: [...at(B, 2), { pilot: true }, ...every('ha', [6, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4])],
  room: [...at(B, 3), { pilot: true }, ...every('ro', [2, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4])],
  seat: [...at(B, 1), { js: "G.rig.mode = 'cockpit'" }, { pilot: true }, ...every('se', [8, 6, 6]), ...at(B, 2), { js: "G.rig.mode = 'cockpit'" }, { pilot: true }, ...every('sl', [5, 5, 5]), ...at(B, 3), { js: "G.rig.mode = 'cockpit'" }, { pilot: true }, ...every('sr', [5, 5, 5])],
  dawn: [...at(B, 3), { pilot: true }, { until: ["J.K?.phase === 'falling'", 90, 'it falls'] }, { js: "console.log('AT falls, turned ' + J.turned)" }, ...[8, 3, 3, 3, 3, 3, 3, 4, 6, 8].flatMap((t, i) => [{ pass: t }, { js: "console.log('AT fallT ' + J.K.fallT + ' turned ' + J.turned + ' phase ' + J.K.phase + ' part ' + J.phase + ' pt ' + J.pt.toFixed(1))" }, { pic: `dw-${i}`, k: 8 }])],
  w66: whole(W), w70: whole(B),
};
export const chosen = only => (only ? only.split(',') : ['wake']).flatMap(k => SHOTS[k] ?? []);
