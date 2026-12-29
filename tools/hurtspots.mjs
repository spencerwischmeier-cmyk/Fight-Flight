// Works out the table of places where the player's own aircraft is torn when it is hit (HURT_SPOTS in src/aircraft/hurt-spots.js)
// from a rough plan: "the right wing, 42 % out, 40 % back". Each place is found by a ray against the built shape, so it lies on the skin.
//   node tools/hurtspots.mjs            writes src/aircraft/hurt-spots.js
import { IDS as THESE } from './ids.mjs';
import fs from 'fs';
import * as THREE from 'three';
import { FITS } from '../src/aircraft/fits.js';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft } from '../src/aircraft/index.js';

// kind: through (a hole in a wing), hole (in the body), panel (a plate that has come up), bite (out of a trailing edge), petal (of a pipe), tip (of a fin), door (hangs from the belly)
// from: 'top' or 'under' [x, z], 'right' or 'left' [y, z] (the side the ray comes from); wing: [side, share of the span, share of the chord]; edge: [mover, share of its span]
const PLAN = {
  sf26: { wing1: [1, 0.36, 0.42], hole: [-0.75, 3.4], panel: [0.62, 1.1], edge: ['flaperonL', 0.42], wing2: [-1, 0.42, 0.3], door: [-1.05, 5.6], petal: [0, 60] },
  vg31: { wing1: [1, 0.3, 0.5], hole: [-0.75, 4.2], panel: [0.6, 0.4], edge: ['flapL', 0.62], wing2: [-1, 0.32, 0.45], door: [-0.75, 6.2], petal: [0, 60], tip: ['stabL', 0.42] },
  fs17: { wing1: [1, 0.3, 0.42], hole: [-0.6, 3.2], panel: [0.45, 0.6], edge: ['flaperonL', 0.45], wing2: [-1, 0.28, 0.4], door: [-0.7, 6.0], petal: [0, 60] },
  bw52: { wing1: [1, 0.4, 0.4], hole: [-1.5, 1.3], panel: [0.45, 2.6], edge: ['elevonL', 0.5], wing2: [-1, 0.55, 0.38], door: [-1.9, 1.0], petal: [0, 75], tip: ['inboardR', 0.4] },
  aj8: { wing1: [1, 0.28, 0.42], hole: [-0.45, 2.6], panel: [0.3, 0.6], edge: ['flapL', 0.5], wing2: [-1, 0.48, 0.42], door: [-0.45, 4.6], petal: [0, 70] },
  cj3: { wing1: [1, 0.36, 0.4], hole: [-0.4, 2.2], panel: [0.3, 0.3], edge: ['flapL', 0.5], wing2: [-1, 0.62, 0.42], door: [-0.3, 3.6], petal: [0, 60] },
  tb12: { wing1: [1, 0.32, 0.42], hole: [-0.35, 0.9], panel: [0.3, -0.3], edge: ['flapL', 0.5], wing2: [-1, 0.74, 0.42], door: [-0.3, 1.2], petal: [0, 60], tip: ['ruddervatorL', 0.5] },
  dl9: { wing1: [1, 0.36, 0.5], hole: [-0.6, 2.4], panel: [0.45, 1.0], edge: ['elevonL', 0.5], wing2: [-1, 0.17, 0.5], door: [-0.5, 5.4], petal: [0, 60] },
  st44: { wing1: [1, 0.36, 0.42], hole: [-0.7, 3.0], panel: [0.55, 0.6], edge: ['flapL', 0.5], wing2: [-1, 0.42, 0.36], door: [-0.7, 6.2], petal: [0, 60] },
  vt70: { wing1: [1, 0.3, 0.45], hole: [-0.7, 3.0], panel: [0.5, 0.8], edge: ['elevonL', 0.5], wing2: [-1, 0.34, 0.45], door: [-0.7, 6.0], petal: ['paddleUpR', 0.6], tip: ['tipL', 0.75] },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), round = p => p.toArray().map(v => +v.toFixed(3) + 0), ray = new THREE.Raycaster(), mat = new THREE.MeshBasicMaterial();
const table = {};
export function spotsFor(id) {
  const M = buildAircraft(id), plan = PLAN[id] ?? FITS[id]?.plan; if (!plan) return null;
  const mesh = g => new THREE.Mesh(g, mat), skin = mesh(M.parts.skin), out = [];
  const hit = (obj, o, d) => { ray.set(o, d); const h = ray.intersectObject(obj)[0]; return h ? { at: h.point, n: h.face.normal.clone() } : null; };
  const put = (stage, kind, r, h, more = {}) => { if (!h) { console.log(id, 'NO HIT', kind, stage); return; } out.push({ at: round(h.at), n: round(h.n), r, stage, kind, ...more }); };
  const W = M.paint.WING, lead = [W[0], W[1]], back = W.slice(2).sort((a, b) => a[0] - b[0]), x0 = W[0][0], x1 = W[1][0];
  const on = (line, x) => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); };
  const wing = ([s, f, c]) => { const x = x0 + (x1 - x0) * f, a = on(lead, x), b = on(back, x), folds = M.moverByName[s > 0 ? 'outerR' : 'outerL'], swing = M.moverByName[(plan.swing ?? 'wing') + (s > 0 ? 'R' : 'L')] ?? M.moverByName.wing ?? (folds && x > Math.abs(folds.rest.x) ? folds : null); const obj = swing ? mesh(swing.geo) : skin; if (swing) { obj.position.copy(swing.rest); obj.updateMatrixWorld(); } const h = hit(obj, V(s * x, 5, a + (b - a) * c), V(0, -1, 0)); const c0 = b - a; return h ? { h, r: Math.min(0.56, c0 * 0.26), more: swing ? { on: swing.name } : {} } : { h }; };
  // the trailing edge of a moving surface, a share of the way along it
  const edge = ([name, f]) => { const m = M.moverByName[name], P = m.geo.attributes.position, b = new THREE.Box3().setFromBufferAttribute(P), x = b.min.x + (b.max.x - b.min.x) * f; const o = mesh(m.geo); let z = b.max.z, h = null; while (!(h = hit(o, V(x, 5, z), V(0, -1, 0))) && z > b.min.z) z -= 0.02; if (h) { h.at.z += 0.02; h.at.add(m.rest); } return h; };
  const w1 = wing(plan.wing1), w2 = wing(plan.wing2);
  put(1, 'through', 0.3, w1.h, w1.more);
  put(1, 'hole', 0.26, hit(skin, V(plan.hole[0], 6, plan.hole[1]), V(0, -1, 0)));
  put(2, 'panel', 0.42, hit(skin, V(plan.panel[0], 6, plan.panel[1]), V(0, -1, 0)));
  put(2, 'bite', 0.5, edge(plan.edge), { on: plan.edge[0] });
  if (typeof plan.petal[0] === 'string') put(2, 'bite', 0.3, edge(plan.petal), { on: plan.petal[0] });
  else { const f = M.anchors.flames[plan.petal[0]], a = plan.petal[1] * Math.PI / 180, d = V(Math.cos(a), Math.sin(a), 0), h = hit(mesh(M.parts.nozzles), f.clone().addScaledVector(d, 3).add(V(0, 0, -0.12)), d.clone().negate()); put(2, 'petal', 0.3, h, { on: 'nozzles', pipe: round(f) }); }
  if (plan.tip) put(3, 'bite', 0.5, edge(plan.tip), { on: plan.tip[0] });
  else {
    // the highest part of the left fin (or the only one): its tip, in the middle of its chord
    const P = M.parts.skin.attributes.position, B = M.parts.skin.index; let top = -9; const zf = M.paint.TAIL[1][0] - 0.3;
    for (let i = 0; i < B.count; i++) { const k = B.getX(i); if (P.getZ(k) > zf && P.getX(k) <= 0.1) top = Math.max(top, P.getY(k)); }
    const z = (M.paint.TAIL[1][0] + M.paint.TAIL[2][0]) / 2; let h = null, y = top - 0.03;
    while (!(h = hit(skin, V(-9, y, z), V(1, 0, 0))) && y > 0.5) y -= 0.03;
    if (h) { const f = hit(skin, V(-9, y - 0.35, z), V(1, 0, 0)); if (f) h.n = f.n; }          // (the very tip is rounded: the fin's own face says which way it looks)
    put(3, 'tip', 0.45, h, { long: +((M.paint.TAIL[2][0] - M.paint.TAIL[1][0]) * 0.62 + 0.6).toFixed(2) });
  }
  put(3, 'through', +w2.r.toFixed(2), w2.h, w2.more);
  put(3, 'door', 0.46, hit(skin, V(plan.door[0], -6, plan.door[1]), V(0, 1, 0)));
  return out;
}
for (const { id } of AIRFRAMES.filter(x => THESE.includes(x.id))) { const s = spotsFor(id); if (s) table[id] = s; else console.log('no plan for', id); }
// one of the second ten: its places are printed, to be written as `hurt` in src/aircraft/fit-<id>.js (its plan stands there too, as `plan`)
const lines = l => l.map(s => '    ' + JSON.stringify(s).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\S)/g, ', ') + ',').join('\n');
for (const id in table) if (FITS[id]) { console.log(`${id}:\n  hurt: [\n${lines(table[id])}\n  ],`); delete table[id]; }
if (process.env.ID || process.argv.slice(2).some(a => FITS[a])) process.exit(0);
const head = `// Where the player's own aircraft is torn when it has been hit: the same places every time, for each shape. Made by
// tools/hurtspots.mjs (change the plan there and run it again). src/aircraft/hurt.js cuts the holes, LOOK's soot goes round them.
//   at, n   the place on the skin and the way the skin faces there, in the aircraft's own metres with nothing turned
//   r       how wide the hole is, from its middle; stage 1 to 3: how badly hit the aircraft is when it comes
//   kind    through, hole, panel, bite, petal, tip, door (see hurt.js); on: the moving piece it is on (none: the fixed skin)
export const HURT_SPOTS = {
`;
if (THESE.length === AIRFRAMES.length)      // (asked for one, it only prints: writing left the other nineteen out)
  fs.writeFileSync(new URL('../src/aircraft/hurt-spots.js', import.meta.url), head + Object.entries(table).map(([id, l]) => `  ${id}: [\n${l.map(s => '    ' + JSON.stringify(s).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\S)/g, ', ')).join(',\n')},\n  ],`).join('\n') + '\n};\n');
for (const [id, l] of Object.entries(table)) console.log(id, l.length, l.map(s => `${s.kind}${s.on ? '/' + s.on : ''} ${s.at} n ${s.n}`).join(' | '));
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(table, null, 1));
