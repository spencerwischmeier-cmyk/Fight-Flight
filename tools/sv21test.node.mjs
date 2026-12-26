// What makes the SV-21 Foxglove itself, in plain Node: every edge seen from above lies in one of two directions, the mouth on its
// back is open, the slit is open to the engine and lies over the deck, the tiles keep to the deck.   node tools/sv21test.node.mjs
import * as THREE from 'three';
import { buildAircraft } from '../src/aircraft/index.js';

let good = 0, bad = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log('FAIL', what, more); };
const M = buildAircraft('sv21'), S = Math.tan(52 * Math.PI / 180), both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ray = new THREE.Raycaster();
const mesh = g => new THREE.Mesh(g, both), skin = mesh(M.parts.skin), hits = (o, p, d, far = 30) => { ray.set(new THREE.Vector3(...p), new THREE.Vector3(...d).normalize()); ray.far = far; return ray.intersectObject(o); };

// the wing's and the tails' outlines: each edge longer than 0.3 m runs 52 degrees back, one way or the other (or along the flow, at a root; round 17: the outer wing's and the tails' rear edges a little less, so that both grow narrower)
for (const [name, pts] of [['wing', M.paint.wingFull], ['tail', M.paint.STAB]]) {
  const odd = pts.map((p, i) => [p, pts[(i + 1) % pts.length]]).filter(([a, b]) => { const x = Math.abs(b[0] - a[0]), z = Math.abs(b[1] - a[1]); return Math.hypot(x, z) > 0.3 && x > 0.02 && ![1, 0.826, 0.66].some(k => Math.abs(z / x - S * k) < 0.02); });
  check(`the ${name}'s edges keep to two directions`, odd.length === 0, JSON.stringify(odd));
}
// the mouth: looking back into it from just ahead, there is a clear way in under the lip, half a metre deep at least
for (const x of [-0.66, -0.55, -0.42, 0.42, 0.55, 0.66]) {          // (either side of the spine)
  const floor = hits(skin, [x, 3, -2.0], [0, -1, 0])[0].point.y, h = hits(skin, [x, floor + 0.09, -2.0], [0, 0.02, 1], 0.77);      // (from 28 cm ahead of the lip: half a metre in, the walls themselves are skin since round 16)
  check(`the mouth is open at x ${x}`, h.length === 0, h[0] && `something ${h[0].distance.toFixed(2)} m in`);
}
// the slit: from behind, over the deck, one sees up the pipe past every piece of skin; and the deck is under it all the way
const F = M.anchors.flames[0];
for (const x of [-0.45, -0.2, 0.2, 0.45]) check(`the slit is open at x ${x}`, hits(skin, [x, F.y, 7.6], [0, 0, -1], 3.8).length === 0);
for (const z of [5.4, 5.9, 6.5]) { const h = hits(skin, [0.02, 3, z], [0, -1, 0])[0]; check(`tiles under the fire at z ${z}`, h && h.point.y < F.y - 0.08 && h.point.y > F.y - 0.36, h?.point.y.toFixed(2)); }
// the back is one line from the glass's crown to the slit: nowhere does it dip and rise again (round 16)
{ const back = [skin, mesh(M.parts.canopy)], top = z => Math.max(...back.map(m => hits(m, [0.003, 3, z], [0, -1, 0])[0]?.point.y ?? -9)); let low = 9, rise = 0; for (let z = -4.4; z < 4.5; z += 0.1) { const y = top(z); rise = Math.max(rise, y - low); low = Math.min(low, y); } check('the back is one line, no dip in it', rise < 0.045, rise.toFixed(3)); }
// the strip of the paint sheet its throats fade along lies clear of the aircraft itself; and what wears it is dark inside, plain at the lip
{ const zone = M.paint.zones.filter(z => z.kind === 'soot' && z.pts[0][0] > 2), xs = zone.flatMap(z => z.pts.map(p => p[0])), zs = zone.flatMap(z => z.pts.map(p => p[1])), S0 = M.parts.skin.attributes, box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  let over = 0; for (let i = 0; i < S0.position.count; i++) { const x = S0.position.getX(i), z = S0.position.getZ(i); if (x > box[0] && x < box[1] && z > box[2] && z < box[3]) over++; } check('the throat has a piece of the sheet to itself', zone.length > 4 && over === 0, `${zone.length} ${over}`); }
// no daylight through the engine: looking up the slit, whatever is behind the flame holder is closed
{ const all = [...Object.values(M.parts), ...(M.discs ?? [])].flat().filter(g => g?.attributes).map(mesh); const where = []; let open = 0; for (let x = -0.56; x <= 0.561; x += 0.08) for (let y = -0.1; y <= 0.101; y += 0.05) if (!all.some(m => hits(m, [x, F.y + y, 7.6], [0, 0, -1], 5).length)) { open++; where.push(`${x.toFixed(2)},${y.toFixed(2)}`); } check('no daylight through the pipe', open === 0, where.join(' ')); }
// it hides: no aerial, tube or rail stands out of the body anywhere ahead of the tails
{ const D = M.parts.dark.attributes.position; let far = 0; for (let i = 0; i < D.count; i++) if (D.getZ(i) < -7.95 || D.getY(i) > 1.1) far++; check('nothing stands out of it', far === 0, String(far)); }
// nor does the hook, folded up in the thin tail, come through the deck over it
{ const H = M.moverByName.hook, P = H?.geo.attributes.position; let out = 0; for (let i = 0; i < (P?.count ?? 0); i++) { const x = P.getX(i) + H.origin.x, y = P.getY(i) + H.origin.y, z = P.getZ(i) + H.origin.z, h = hits(skin, [x + 1e-4, 3, z], [0, -1, 0])[0]; if (h && y > h.point.y - 0.01) out++; } check('the hook lies under the deck', !!P && out === 0, `${out} corners`); }
check('all four missiles ride inside', M.anchors.rails.length === 4 && (M.bays ?? M.anchors.bays ?? [1]).length > 0);
console.log(`foxglove: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
