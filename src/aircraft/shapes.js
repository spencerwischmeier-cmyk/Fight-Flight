// The code that shapes each aircraft (src/aircraft/<id>.js and what it brings), fetched and read only when that aircraft is wanted: the one flown
// as the game starts, a friend's or a rival's behind the briefing, the hangar's as the ring comes to it. Twenty of them at the start would be 120 KB more before the title.
//
//   wantShape(id)   ask for it: a promise, kept once it is here. It never fails: after four tries the aircraft wears its stand-in until the next visit
//   shapeHere(id)   is it here (or an aircraft with no module of its own: the first jet, built by jet-detail.js)?
//   shapeOf(id)     its build(), or null (nothing built yet: a stand-in), or undefined (not here yet; it is asked for)
//
// buildAircraft() in index.js cannot wait. Whoever may ask for an aircraft that is not here yet waits first (src/ahead.js: a step a frame), or shows another.
// In Node (the tests) nothing is waited for: the module is read there and then.
const IDS = ['vt70', 'vg31', 'fs17', 'bw52', 'aj8', 'cj3', 'tb12', 'dl9', 'st44', 'lb09', 'nf12', 'cd33', 'gw34', 'bx27', 'pa60', 'sj50', 'sv21', 'qm88', 'hd90'];
const known = new Set(IDS), got = new Map(), asked = new Map();
const node = globalThis.process?.versions?.node ? globalThis.process.getBuiltinModule('node:module').createRequire(import.meta.url) : null;
export const SHAPES = IDS;

export function shapeOf(id) {
  if (!known.has(id)) return null;
  if (!got.has(id)) { if (node) got.set(id, node(`./${id}.js`).build ?? null); else wantShape(id); }
  return got.get(id);
}
export const shapeHere = id => !known.has(id) || got.has(id) || !!node;

const later = ms => new Promise(r => setTimeout(r, ms));
export function wantShape(id) {
  if (shapeHere(id)) return Promise.resolve();
  if (!asked.has(id)) asked.set(id, (async () => {
    // (a browser may remember that a script did not come, and never ask again under the same name: hence the number)
    for (let n = 0; n < 4; n++) try { got.set(id, (await import(`./${id}.js${n ? '?again=' + n : ''}`)).build ?? null); return; } catch (e) { console.warn('shape', id, e); await later(600 * 3 ** n); }
    got.set(id, null);
  })());
  return asked.get(id);
}
// (for a page that shows models and cannot say beforehand which)
export const allShapes = () => Promise.all(IDS.map(wantShape));
