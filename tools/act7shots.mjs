// The steps by which tools/act7real.chrome.mjs looks at the ten of the seventh act. ONLY=w63: the whole mission flown, a picture every STEP seconds (15; MANY pictures, 14); a63: its first ten seconds; several with a comma. For
// chosen moments write a list of your own beside this one (tools/act7-<bot>-shots.mjs) with the same two exports.
// begin: [id, part or null, the class's kept things, tally]; until: [js of G, J, C, seconds, what it is]; pass: seconds flown with the lights off; pilot: the stand-in on or off; cam: "[[x, y, z], [x, y, z] it looks at, lens]" in
// world metres, js of G, J, C (J.world(x, z) gives them from the map), null: the game's own; rest: so many real milliseconds (what the page itself fades needs them: put 700 before a picture of a film, or his buttons are still in it); pic: a picture's name (k: so many frames drawn before it); size: [w, h]; js: anything
import { ACT_SEVEN } from '../src/mission-act7.js';
const E = globalThis.process?.env ?? {}, STEP = +(E.STEP ?? 15), MANY = +(E.MANY ?? 14);
export const SKIES = Object.fromEntries(ACT_SEVEN.map(m => [m.id, m.sky]));
export const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'];
export const whole = id => [{ begin: [id] }, { until: flying }, { pilot: true }, ...Array.from({ length: MANY }, (_, i) => [{ pass: i ? STEP : 4 }, { pic: `${id.slice(0, 9)}${String(i).padStart(2, '0')}`, k: 8 }]).flat()];
export const first = id => [{ begin: [id] }, { until: flying }, { pilot: false }, ...[0.5, 2.5, 3, 4].map((t, i) => [{ pass: t }, { pic: `${id.slice(0, 9)}-first${i}`, k: 40 }]).flat()];
const SHOTS = Object.fromEntries(ACT_SEVEN.flatMap((m, i) => [[`w${61 + i}`, whole(m.id)], [`a${61 + i}`, first(m.id)]]));
export const chosen = only => (only ? only.split(',') : ['a61']).flatMap(k => SHOTS[k] ?? []);
