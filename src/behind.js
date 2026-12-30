// Scripts the title can stand there without: fetched once it is up, or when somebody asks for them, not before the first picture.
//
//   behind(name)      the module if it is here, else null: it is asked for, so ask again later (makeSome in scenery.js does)
//   wantBehind(name)  ask for it: a promise of the module (null if it never came, after four tries)
//
// In Node (the tests) nothing is waited for: the module is read there and then. tools/preload.mjs reads the list below: what is on it is left out of the
// page's own list and put on the one of what is kept for playing with no signal. (Each is written out: whatever packs the game into one file has to see them.)
import { again } from './again.js';
const FROM = {
  parked: () => import('./base-yard-jets.js'),          // the parked aircraft's shapes, 72 KB and more of numbers (all else about them: base-yard-small.js)
  great: () => import('./great-foes.js'),               // the cruiser, the submarine, the yard in the gorge, the station in the snow, the icebreakers: 80 KB
  act2: () => import('./mission-show.js'),              // what two missions of the second act draw: asked for by their briefings
  ferry: () => import('./ferryman.js'),                  // the fourth act's boss, 90 KB and the stone man's numbers
  keeper: () => import('./keeper.js'),                  // the fifth act's boss
  bellows: () => import('./bellows.js'),                // the sixth act's boss
  crown: () => import('./crown.js'),                    // the seventh act's boss
  count: () => import('./count.js'),                    // the eighth act's boss
  act3: () => import('./act3-show.js'),                // and what the third act does: the land-ship, the old aircraft, the lorries
};
const FILE = { parked: 'base-yard-jets.js', great: 'great-foes.js', act2: 'mission-show.js', act3: 'act3-show.js', ferry: 'ferryman.js', keeper: 'keeper.js', bellows: 'bellows.js', crown: 'crown.js', count: 'count.js' };
const got = new Map(), asked = new Map(), later = ms => new Promise(r => setTimeout(r, ms));
const node = globalThis.process?.versions?.node ? globalThis.process.getBuiltinModule('node:module').createRequire(import.meta.url) : null;

export function wantBehind(name) {
  if (got.has(name)) return Promise.resolve(got.get(name));
  if (!asked.has(name)) asked.set(name, (async () => {
    // (a browser may remember that a script did not come, and never ask again under the same name: hence the number)
    for (let n = 0; n < 4 && !got.has(name); n++) try { got.set(name, await (n ? again(FILE[name], n) : FROM[name]())); } catch (e) { console.warn('behind', name, e); await later(600 * 3 ** n); }
    if (!got.has(name)) got.set(name, null);
    return got.get(name);
  })());
  return asked.get(name);
}
export function behind(name) {
  if (!got.has(name)) { if (node) got.set(name, node('./' + FILE[name])); else wantBehind(name); }
  return got.get(name) ?? null;
}
// it was asked for and will not come (no signal, and no copy of it kept): whoever waits goes on without
export const lost = name => got.has(name) && !got.get(name);

// Who stands in a great enemy's place until its script is here: never in the way, never due, and nothing comes of sending for it.
export class Absent {
  get meshes() { return []; } get busy() { return false; } get up() { return false; } get on() { return false; } get dist() { return Infinity; } get mark() { return null; } get slots() { return []; }
  clear() {} shift() {} update() {} draw() {} glow() {} build() {}
  stops() { return false; } due() { return false; } cold() { return false; } send() { return null; } arrive() { return null; }
}
