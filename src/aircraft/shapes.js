// The code that shapes each aircraft (src/aircraft/<id>.js and what it brings), fetched and read only when that aircraft is wanted: the one flown
// as the game starts, a friend's or a rival's behind the briefing, the hangar's as the ring comes to it. Twenty of them at the start would be 120 KB more before the title.
//
//   wantShape(id)   ask for it: a promise, kept once it is here. It never fails: after four tries the aircraft wears its stand-in until the next visit
//   shapeHere(id)   is it here (or an aircraft with no module of its own: the first jet, built by jet-detail.js)?
//   shapeOf(id)     its build(), or null (nothing built yet: a stand-in), or undefined (not here yet; it is asked for)
//
// buildAircraft() in index.js cannot wait. Whoever may ask for an aircraft that is not here yet waits first (src/ahead.js: a step a frame), or shows another.
// In Node (the tests) nothing is waited for: the module is read there and then.
// (each written out, one an aircraft: whatever packs the game into one file has to see them)
import { again } from '../again.js';
const FROM = {
  vt70: () => import('./vt70.js'), vg31: () => import('./vg31.js'), fs17: () => import('./fs17.js'),
  bw52: () => import('./bw52.js'), aj8: () => import('./aj8.js'), cj3: () => import('./cj3.js'),
  tb12: () => import('./tb12.js'), dl9: () => import('./dl9.js'), st44: () => import('./st44.js'),
  lb09: () => import('./lb09.js'), nf12: () => import('./nf12.js'), cd33: () => import('./cd33.js'),
  gw34: () => import('./gw34.js'), bx27: () => import('./bx27.js'), pa60: () => import('./pa60.js'),
  sj50: () => import('./sj50.js'), sv21: () => import('./sv21.js'), qm88: () => import('./qm88.js'),
  hd90: () => import('./hd90.js'),
  ts19: () => import('./ts19.js'), cl29: () => import('./cl29.js'), td28: () => import('./td28.js'),
  hl12: () => import('./hl12.js'), or66: () => import('./or66.js'), lv94: () => import('./lv94.js'),
  wr35: () => import('./wr35.js'), ft83: () => import('./ft83.js'), br83: () => import('./br83.js'),
  eb70: () => import('./eb70.js'), sk62: () => import('./sk62.js'), th92: () => import('./th92.js'),
  mw46: () => import('./mw46.js'), ag83: () => import('./ag83.js'), pr87: () => import('./pr87.js'),
  lf66: () => import('./lf66.js'), jk17: () => import('./jk17.js'), el64: () => import('./el64.js'),
  bk61: () => import('./bk61.js'), cg66: () => import('./cg66.js'), sq64: () => import('./sq64.js'),
  hr61: () => import('./hr61.js'), ms87: () => import('./ms87.js'), qt90: () => import('./qt90.js'),
};
const IDS = Object.keys(FROM);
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
    for (let n = 0; n < 4; n++) try { got.set(id, (await (n ? again(`aircraft/${id}.js`, n) : FROM[id]())).build ?? null); return; } catch (e) { console.warn('shape', id, e); await later(600 * 3 ** n); }
    got.set(id, null);
  })());
  return asked.get(id);
}
// (for a page that shows models and cannot say beforehand which)
export const allShapes = () => Promise.all(IDS.map(wantShape));
