// Clinker: three aces in soot black whose engines eat ash; they live in the smoke of Smokeholm, finish each other's sentences, and laugh. How they look, for every mission that has them (52, 57, 58): `dress(C, e, i, more)` puts
// an enemy of the kind 'ace' into their aircraft and their coat (src/foe-coats.js, 10: soot with glowing cracks). `more`: numbers over the ace's own (e.k). Nothing else: how they fly is the mission's. It runs in Node.
import { livery } from './foe-coats.js';
export const CLINKER = ['Clinker One', 'Clinker Two', 'Clinker Three'], CRAFT = 'th92';
export function dress(C, e, i = 0, more = {}) {
  const F = C._friendKind?.(CRAFT); if (F) { e.craft = F; e.anchors = F.anchors; e.aircraft = F.id; }
  e.tint = livery('Clinker', [0.030 / 0.265, 0.028 / 0.31, 0.027 / 0.37]);
  e.k = { ...e.k, name: CLINKER[i % 3], tag: 'CLINKER', shade: 1, ...more }; return e;
}
