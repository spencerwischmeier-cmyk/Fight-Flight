// The hologram table's world in plain Node: the real islands, airfield and towns as src/scenery.js puts them together, and a stand-in page that
// remembers what the table writes on it. For tools/tablelab.mjs (pictures) and tools/briefingtest.node.mjs.
import { buildIslands, heightAt, findBase, levelPad, findHeadland } from '../src/island-shape.js';
import { FIELD, layoutBase } from '../src/base.js';
import { TOWNS, PAD, spotOf, frameOf, dredge } from '../src/town.js';
import { wear } from '../src/land-worn.js';
import * as acts from '../src/acts.js';
await Promise.all(acts.ACTS.filter(a => a.missions.some(m => !m.phases)).map(a => acts.whole(a.act)));          // (an act whose missions are only cards when the game starts)
import { EXTRAS } from '../src/mission-needle.js';
import { DUELS } from '../src/mission-rivals.js';
import { dailyFor } from '../src/mission-daily.js';
import { linesOf } from '../src/briefing-plan.js';
import { LINES } from '../src/mission-lines.js';
const DAYS = [20, 21, 23, 24, 29].map(d => ({ ...dailyFor(`2026-12-${d}`, ['fighter', 'ace', 'drone', 'heavy', 'bomber', 'gunship', 'jammer', 'heli']), id: `daily-${d}` }));
const lands = await import('../src/areas/areas.js').then(m => m, () => null);
export const missions = [...acts.story(), ...EXTRAS, ...DUELS, ...DAYS];
// (a country of its own: its shape is worked out at once here, not a little a frame; null for the home islands and Hoarfell)
export const landOf = m => { const L = m?.area ? lands?.areaOf?.(m.area) ?? null : null; L?.area.shape?.build?.(); L?.heights.rim(); return L; };
export function standScenery() {
  const islands = buildIslands(), big = islands.reduce((a, b) => (b.kind !== 'north' && (!a || b.size > a.size) ? b : a), null), spot = findBase(big), field = layoutBase(spot);
  for (const [fu, fv, fl, fw] of FIELD.flat) { const mid = field.at(fu, fv); levelPad(big, mid.x - big.x, mid.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
  const towns = TOWNS.map(t => ({ ...t, isl: islands.find(s => s.name === t.island) }));
  for (const t of towns) { const mid = spotOf(t, 0, PAD.mid), f = frameOf(t); levelPad(t.isl, mid.x - t.isl.x, mid.z - t.isl.z, Math.atan2(f.az, f.ax), t.height, PAD.along, PAD.across, PAD.skirt); dredge(t.isl, t); }
  for (const s of islands) wear(s);
  const light = { Harrow: 6, Stonewake: 6 };
  return { islands: islands.map(s => ({ name: s.name, kind: s.kind, x: s.x, z: s.z, radius: s.radius, peak: s.peak, land: s.radius * 0.8 })), heightAt: (x, z) => heightAt(islands, x, z), base: { x: spot.x, y: spot.height, z: spot.z, height: spot.height, heading: spot.heading, island: big.name, length: FIELD.runL * 2, parts: field.parts },
    towns: towns.map(t => ({ name: t.name, island: t.island, x: t.x, z: t.z, y: t.height, inland: t.inland })), lighthouses: islands.filter(s => light[s.name]).map(s => { const p = findHeadland(s, light[s.name]); return { island: s.name, x: p.x, y: heightAt(islands, p.x, p.z), z: p.z }; }) };
}
// An element that takes what is done to it. Its width is guessed from its words, as they stand on the page (11 px, half bold).
const made = [];
const el = (tag = 'div') => { const cls = new Set(), kids = []; const e = { tag, hidden: false, textContent_: '', className: '', dataset: {}, style: {}, children: kids, heard: {}, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on = !cls.has(c)) => (on ? cls.add(c) : cls.delete(c)), contains: c => cls.has(c) },
  addEventListener(t, f) { e.heard[t] = f; }, append(...a) { kids.push(...a); for (const k of a) k.parent = e; }, remove() { const i = e.parent?.children.indexOf(e) ?? -1; if (i >= 0) e.parent.children.splice(i, 1); }, setAttribute() {}, getBoundingClientRect: () => e.box ?? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, closest: () => null, querySelector: () => null, querySelectorAll: () => [],
  get textContent() { return e.textContent_; }, set textContent(t) { e.textContent_ = t; if (t === '') kids.length = 0; }, get offsetWidth() { return Math.round((/word/.test(e.className) ? 7.6 : 6.15) * e.textContent_.length + 15); }, get offsetHeight() { return 16; } }; made.push(e); return e; };
export const page = { els: new Map(), body: el('body') };
for (const id of ['mission-brief', 'holo-tags', 'br-cap', 'br-skip', 'br-plan', 'mission-debrief', 'db-path', 'db-tabs', 'db-flown', 'after', 'af-path', 'af-flown']) page.els.set(id, el()); page.els.get('after').hidden = true;
{ const box = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }), side = page.els.get('db-path').parentElement = el(), W = () => globalThis.innerWidth, H = () => globalThis.innerHeight; for (const [e, f] of [[side, () => (W() > H() ? box(W() * 0.49, 14, W() - 16, H() - 72) : box(12, H() * 0.52, W() - 12, H() - 130))], [page.els.get('db-tabs'), () => (W() > H() ? box(W() - 190, 14, W() - 16, 58) : box(W() - 190, H() * 0.52, W() - 12, H() * 0.52 + 44))], [page.els.get('db-flown'), () => (W() > H() ? box(W() * 0.49, H() - 90, W() - 16, H() - 72) : box(12, H() - 150, W() - 12, H() - 130))]]) e.getBoundingClientRect = f; }      // (the debrief's right side, about where the page has it)
page.body.classList.add('wayin');
export function standPage(canvasOf) {
  globalThis.document = { getElementById: id => page.els.get(id) ?? null, createElement: t => (t === 'canvas' && canvasOf ? canvasOf() : el(t)), createElementNS: () => canvasOf?.() ?? el(), addEventListener() {}, body: page.body, querySelector: () => null, documentElement: el() };
  globalThis.self ??= globalThis; globalThis.window ??= Object.assign(globalThis, { addEventListener() {}, matchMedia: () => ({ matches: false }), devicePixelRatio: 1 });
}
export const wordsOf = m => linesOf(m).map(k => LINES[k]?.text ?? k);
export const stepsOf = m => m.phases.filter(p => p.plan !== false).map(p => p.plan ?? p.goal);
