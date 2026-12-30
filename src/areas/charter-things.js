// What WORKS built in the Charterlands (act 8): Overtime and the Line, the railways and Carry, mills, barns, the Mast, both airfields, and what lives there. LAND's charter.js calls `build(kit)`. One file a place; missions reach it through game.scenery (docs/CHARTER-THINGS.md).
import { kitOf } from './charter-works-look.js';
import { works } from './charter-works-plan.js';
const of = (file, ...names) => names.map(n => [n, async () => (await file()).PARTS[n]]);
export const PARTS = [
  ...of(() => import('./charter-works.js'), 'halls', 'high', 'yards', 'clutter', 'shed', 'alive'), ...of(() => import('./charter-rail.js'), 'tracks', 'viaduct', 'bridges', 'carry'),
  ...of(() => import('./charter-country.js'), 'country', 'sails', 'mast', 'halfpenny', 'parade'), ...of(() => import('./charter-trains.js'), 'trains'), ...of(() => import('../payroll-look.js'), 'payroll'), ...of(() => import('./charter-life.js'), 'herds', 'moving', 'villages'),
];
export function* build(kit) {
  works(); const W = yield* kitOf(kit); try { let line = null; yield import('./charter-line.js').then(m => { line = m; }, e => console.warn('The Line is missing:', e.message)); if (line) yield* line.build(kit, W); } catch (e) { console.error('The Line fell over:', e); }
  for (const [name, get] of PARTS) { let f = null; yield get().then(m => { f = m; }, e => console.warn('The Charterlands without', name, e.message)); if (f) try { yield* f(W); } catch (e) { console.error('A place in the Charterlands fell over:', name, e); } yield; }
  yield* W.fine.done();
}
