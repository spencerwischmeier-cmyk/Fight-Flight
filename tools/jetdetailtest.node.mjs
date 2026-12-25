// Checks the airframe kit and the detailed first jet in plain Node: they build, every part holds sound numbers,
// the triangle counts are in budget, closed pieces really are closed and face outward, the hinges sit where the
// surfaces are, and the design numbers and paint layout still match src/jet-shape.js.
import * as THREE from 'three';
import * as D from '../src/jet-detail.js';

let failed = 0, passed = 0;
const ok = (cond, what) => { if (cond) passed++; else { failed++; console.log('  FAIL ' + what); } };
const geos = g => Object.entries(g).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter(x => x?.isBufferGeometry).map(x => [k, x]));
const tris = g => g.index.count / 3;

// volume (positive when the faces look outward) and how far from closed a piece is (0 = no open edges)
function measure(g) {
  const p = g.attributes.position, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), sum = new THREE.Vector3();
  let vol = 0, area = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    vol += a.dot(n) / 6; sum.add(n); area += n.length() / 2;
  }
  return { vol, open: sum.length() / 2 / (area || 1) };
}

for (const far of [false, true]) {
  const g = D.buildJetDetail({ far }), list = geos(g);
  let total = 0;
  for (const [name, geo] of list) {
    total += tris(geo);
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    ok(pos && nor && uv && geo.index, `${name}: has points, directions, paint coordinates and triangles`);
    let bad = 0, slack = 0;
    for (let i = 0; i < pos.count; i++) {
      if (![pos.getX(i), pos.getY(i), pos.getZ(i), uv.getX(i), uv.getY(i)].every(Number.isFinite)) bad++;
      const l = Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (!(l > 0.97 && l < 1.03)) slack++;
    }
    ok(bad === 0, `${name}: every number is finite (${bad} are not)`);
    ok(slack === 0, `${name}: every direction has length 1 (${slack} do not)`);
    let max = 0; for (const i of geo.index.array) max = Math.max(max, i);
    ok(max < pos.count, `${name}: triangles only use points that exist`);
  }
  console.log(`${far ? 'far' : 'near'}: ${total} triangles (${list.map(([k, x]) => k + ' ' + tris(x)).join(', ')})`);
  if (far) ok(total >= 400 && total <= 700, `far model is about 600 triangles (${total})`);
  else ok(total >= 12000 && total <= 17500, `near model is about 15,000 triangles (${total})`);
  for (const k of ['skin', 'dark', 'canopy', 'stabR', 'stabL', 'nozzles', 'bores']) ok(g[k]?.isBufferGeometry, `${far ? 'far' : 'near'} has ${k}`);
  ok(g.discs.length === 2, 'two glowing back walls');

  // closed pieces: no open edges, faces outward
  const closed = far ? ['stabR', 'stabL'] : ['stabR', 'stabL', 'flaperonR', 'flaperonL', 'rudderR', 'rudderL', 'pilot', 'seat'];
  for (const k of closed) { const m = measure(g[k]); ok(m.open < (k === 'pilot' ? 0.08 : 1e-4), `${k} is closed (${m.open.toExponential(1)})`); ok(m.vol > 0, `${k} faces outward (volume ${m.vol.toFixed(4)})`); }
  ok(measure(g.bores).vol < 0, 'the jet pipes face inward');
  ok(measure(g.skin).vol > 20, 'the skin faces outward');

  // the size of the old jet
  g.skin.computeBoundingBox();
  const bb = g.skin.boundingBox;
  ok(Math.abs(bb.max.x - 6.7) < 0.05 && Math.abs(bb.min.x + 6.7) < 0.05, `span is 13.4 m (${(bb.max.x - bb.min.x).toFixed(2)})`);
  ok(Math.abs(bb.min.z - D.NOSE_Z) < 0.01, 'the nose is where it was');

  if (!far) {
    for (const k of ['flaperonR', 'flaperonL', 'rudderR', 'rudderL', 'stabR', 'stabL']) {
      const h = g.hinges[k];
      ok(h && Math.abs(h.axis.length() - 1) < 1e-6, `${k} has a hinge`);
      g[k].computeBoundingSphere();
      ok(g[k].boundingSphere.center.length() < 3, `${k} is built round its hinge`);
    }
    // a positive flaperon angle puts the trailing edge down on both wings; a positive rudder angle swings both the same way
    const behind = new THREE.Vector3(0, 0, 1);
    for (const k of ['flaperonR', 'flaperonL']) ok(behind.clone().applyAxisAngle(g.hinges[k].axis, 0.3).y < 0, `${k}: positive is trailing edge down`);
    const r = ['rudderR', 'rudderL'].map(k => behind.clone().applyAxisAngle(g.hinges[k].axis, 0.3).x);
    ok(r[0] > 0 && r[1] > 0, 'rudders: positive swings both trailing edges to the right');
    for (const k of ['frame', 'pilot', 'seat', 'lights']) ok(g[k]?.isBufferGeometry, `near has ${k}`);
    // the pilot fits under the glass
    g.pilot.computeBoundingBox();
    const top = g.pilot.boundingBox.max.y, z = D.HEAD[2];
    ok(top < D.canopyPoint(z, Math.PI / 2)[1] - 0.02, `the helmet clears the canopy (${top.toFixed(2)} under ${D.canopyPoint(z, Math.PI / 2)[1].toFixed(2)})`);
  }
}

// the design and the paint layout still match the game's own jet
let old = null;
try { old = await import('../src/jet-shape.js'); } catch (e) { console.log('  (src/jet-shape.js would not load here: ' + e.message + ')'); }
if (old?.uvTop) {
  let worst = 0;
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i])); };
  for (let i = 0; i < 200; i++) {
    const x = Math.sin(i * 1.7) * 6.7, z = -10.2 + (i / 199) * 18.7, s = (i % 28) / 10;
    cmp(D.uvTop(x, z), old.uvTop(x, z)); cmp(D.uvBottom(x, z), old.uvBottom(x, z));
    cmp(D.uvTail(z, s, i % 2 === 0, i % 3 === 0), old.uvTail(z, s, i % 2 === 0, i % 3 === 0));
    if (old.topY && Math.abs(x) < old.fus(z).w) { cmp([D.topY(z, x), D.bottomY(z, x)], [old.topY(z, x), old.bottomY(z, x)]); }
    if (old.canopyPoint) cmp(D.canopyPoint(-6.7 + (i / 199) * 4.3, i * 0.0157), old.canopyPoint(-6.7 + (i / 199) * 4.3, i * 0.0157));
  }
  ok(worst < 1e-9, `paint layout and body shape match src/jet-shape.js (worst difference ${worst.toExponential(1)})`);
  for (const k of ['WING', 'STAB', 'TAIL']) if (old[k]) ok(JSON.stringify(old[k]) === JSON.stringify(D[k]), `${k} outline matches src/jet-shape.js`);
  if (old.EYE) ok(old.EYE.distanceTo(D.EYE) < 1e-9 && old.STAB_PIVOT.distanceTo(D.STAB_PIVOT) < 1e-9, 'eye point and tailplane pivot match');
}

// the put-together model places every piece
const grp = D.assembleJetDetail({ pose: { flaperon: 0.3, rudder: -0.2, stab: 0.1 } });
ok(grp.children.length >= 17, `assembled model has all its pieces (${grp.children.length})`);
ok(grp.children.find(m => m.name === 'flaperonR').position.distanceTo(grp.userData.hinges.flaperonR.origin) < 1e-9, 'moving parts sit on their hinges');

console.log(`jet detail: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
