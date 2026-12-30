// The night missions one after another on one page, each flown, won, and flown again by the debrief's own button: does the city's light stay what it is? A list of steps for tools/act7real.chrome.mjs:
//   SHOTS=./act7again.mjs ONLY=the-crown,extension-cord,founders-night,candlepower TAG=again COLS=5 node tools/act7real.chrome.mjs          (lines: AT which, night 0 to 1, how much of the quarters burns)
import { ACT_SEVEN } from '../src/mission-act7.js';
export const SKIES = Object.fromEntries(ACT_SEVEN.map(m => [m.id, m.sky]));
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'];
const say = n => ({ js: `const L = G.scenery.city.lights, U = L.uniforms; console.log('AT ${n} night ' + U.uCityNight.value.toFixed(2) + ' least ' + (L.least ?? 0) + ' all ' + L.all + ' lit ' + L.list.map(q => +L.of(q.name).toFixed(2)).join(' ') + ' sky ' + G.scenery.sky);` });
const look = (tag, many, step) => Array.from({ length: many }, (_, i) => [{ pass: i ? step : 6 }, say(tag + i), { pic: `${tag}${i}`, k: 10 }]).flat();
const WIN = "const J1 = G.missions.job; if (J1 && !J1.__won) { J1.__won = true; Object.defineProperty(J1.facts, 'complete', { get: () => true, set() {}, configurable: true }); Object.defineProperty(J1.facts, 'failed', { get: () => undefined, set() {}, configurable: true }); }";      // (every part of it counts as done from here on)
const again = [{ js: WIN }, { until: ["!document.getElementById('mission-debrief').hidden", 90, 'its debrief'] }, { rest: 2500 }];
export const chosen = only => (only ? only.split(',') : ['the-crown', 'extension-cord', 'founders-night', 'candlepower']).flatMap(id => [{ begin: [id] }, { until: flying }, { pilot: true }, ...look(id.slice(0, 5), id === 'the-crown' ? 10 : 4, id === 'the-crown' ? 28 : 30), ...again, { js: "document.getElementById('db-again').click();" }, { rest: 2500 }, { until: flying }, { pilot: true }, ...look(id.slice(0, 5) + '-again', 2, 25)]);
