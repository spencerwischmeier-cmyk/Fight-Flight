// Checks the enemy aircraft and missile shapes (src/enemy-shapes.js) in plain Node: triangle counts inside the limits,
// no holes and no inside-out faces (every edge is shared by exactly two triangles that run opposite ways, and every
// closed part has its faces outward), unit normals, paint and uv on every corner, anchors inside the shape, and
// outlines that differ from each other and from the player's jet seen from above, the side, in front and behind.
import * as THREE from 'three';
import { ENEMY_KINDS, ENEMY_LIMITS, buildEnemyShape, enemyAnchors, MISSILE_KINDS, MISSILE_LIMIT, buildMissileShape, missileAnchors } from '../src/enemy-shapes.js';
import { buildEnemyGeometry } from '../src/jet-shape.js';

let fails = 0, checks = 0;
const ok = (cond, what) => { checks++; if (!cond) { fails++; console.log('FAIL  ' + what); } };

function audit(g, name, limit) {
  const pos = g.attributes.position.array, idx = g.index.array, nor = g.attributes.normal.array, col = g.attributes.color?.array, uv = g.attributes.uv?.array;
  const tris = idx.length / 3, nv = pos.length / 3;
  ok(tris <= limit, `${name}: ${tris} triangles, limit ${limit}`);
  ok(col && col.length === nv * 3 && uv && uv.length === nv * 2, `${name}: every corner has paint and uv`);
  let bad = 0;
  for (let k = 0; k < pos.length; k++) if (!Number.isFinite(pos[k]) || !Number.isFinite(nor[k])) bad++;
  ok(bad === 0, `${name}: ${bad} numbers that are not numbers`);
  bad = 0;
  for (let k = 0; k < nv; k++) { const l = Math.hypot(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); if (Math.abs(l - 1) > 0.01) bad++; }
  ok(bad === 0, `${name}: ${bad} normals that are not unit length`);
  bad = 0;
  for (let k = 0; k < col.length; k++) if (!(col[k] >= 0 && col[k] <= 1)) bad++;
  for (let k = 0; k < uv.length; k++) if (!(uv[k] >= 0 && uv[k] <= 1)) bad++;
  ok(bad === 0, `${name}: ${bad} paint or uv values outside 0 to 1`);
  // weld corners that sit in the same place, then every edge must be used once each way
  const key = k => `${Math.round(pos[k * 3] * 2e4)},${Math.round(pos[k * 3 + 1] * 2e4)},${Math.round(pos[k * 3 + 2] * 2e4)}`;
  const ids = new Map(), w = new Int32Array(nv);
  for (let k = 0; k < nv; k++) { const s = key(k); if (!ids.has(s)) ids.set(s, ids.size); w[k] = ids.get(s); }
  const edges = new Map();
  let thin = 0, vol = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    const i = [w[idx[t]], w[idx[t + 1]], w[idx[t + 2]]];
    a.fromArray(pos, idx[t] * 3); b.fromArray(pos, idx[t + 1] * 3); c.fromArray(pos, idx[t + 2] * 3);
    if (ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() < 1e-9 || i[0] === i[1] || i[1] === i[2] || i[0] === i[2]) thin++;
    vol += a.dot(b.cross(c)) / 6;
    for (let e = 0; e < 3; e++) { const p = i[e], q = i[(e + 1) % 3], s = p < q ? `${p}_${q}` : `${q}_${p}`, rec = edges.get(s) ?? [0, 0]; rec[p < q ? 0 : 1]++; edges.set(s, rec); }
  }
  let open = 0, twisted = 0;
  for (const r of edges.values()) { if (r[0] + r[1] !== 2) open++; else if (r[0] !== 1) twisted++; }
  ok(thin === 0, `${name}: ${thin} triangles with no area`);
  ok(open === 0, `${name}: ${open} edges not shared by exactly two triangles (a hole or a stray face)`);
  ok(twisted === 0, `${name}: ${twisted} edges whose two triangles face opposite ways`);
  ok(vol > 0, `${name}: volume ${vol.toFixed(2)} should be positive (faces outward)`);
  // normals must point the way the faces do
  let against = 0;
  for (let t = 0; t < idx.length; t += 3) {
    a.fromArray(pos, idx[t] * 3); b.fromArray(pos, idx[t + 1] * 3); c.fromArray(pos, idx[t + 2] * 3);
    ab.subVectors(b, a).cross(ac.subVectors(c, a)).normalize();
    for (let e = 0; e < 3; e++) { const k = idx[t + e] * 3; if (ab.x * nor[k] + ab.y * nor[k + 1] + ab.z * nor[k + 2] < -0.2) against++; }
  }
  ok(against === 0, `${name}: ${against} corners whose normal points against its face`);
  g.computeBoundingBox();
  return { tris, nv, box: g.boundingBox, vol };
}

// the outline of a shape on a 40 x 40 grid, fitted to its own size (far off, size tells you nothing): which cells are covered
function outline(g, view) {
  const pos = g.attributes.position.array, idx = g.index.array, N = 40, cells = new Uint8Array(N * N);
  const ax = view === 'above' ? [0, 2] : view === 'side' ? [2, 1] : [0, 1];
  let lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (let k = 0; k < pos.length; k += 3) for (let d = 0; d < 2; d++) { const v = pos[k + ax[d]]; lo[d] = Math.min(lo[d], v); hi[d] = Math.max(hi[d], v); }
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1]), mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  const P = k => [((pos[k * 3 + ax[0]] - mid[0]) / size + 0.5) * N, ((pos[k * 3 + ax[1]] - mid[1]) / size + 0.5) * N];
  for (let t = 0; t < idx.length; t += 3) {
    const A = P(idx[t]), B = P(idx[t + 1]), C = P(idx[t + 2]);
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
    const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(d) < 1e-12) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((px - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (py - A[1])) / d, v = ((B[0] - A[0]) * (py - A[1]) - (px - A[0]) * (B[1] - A[1])) / d;
      if (u >= -0.02 && v >= -0.02 && u + v <= 1.02) cells[y * N + x] = 1;
    }
  }
  return cells;
}
const overlap = (p, q) => { let both = 0, any = 0; for (let k = 0; k < p.length; k++) { both += p[k] & q[k]; any += p[k] | q[k]; } return both / any; };

const shapes = { player: buildEnemyGeometry() };
for (const kind of ENEMY_KINDS) {
  for (const far of [false, true]) {
    const g = buildEnemyShape(kind, far), name = `${kind} ${far ? 'far' : 'close'}`, r = audit(g, name, ENEMY_LIMITS[kind][far ? 1 : 0]);
    const s = r.box.getSize(new THREE.Vector3());
    console.log(`      ${name.padEnd(14)} ${String(r.tris).padStart(5)} triangles  ${s.z.toFixed(1)} m long  ${s.x.toFixed(1)} m span  ${s.y.toFixed(1)} m high`);
    if (!far) shapes[kind] = g; else shapes[kind + 'Far'] = g;
  }
  // the far shape must be the same aircraft: nearly the same size as the close one
  const A = shapes[kind].boundingBox, B = shapes[kind + 'Far'].boundingBox;
  ok(Math.abs(A.max.x - B.max.x) < 0.3 && Math.abs(A.min.z - B.min.z) < 2 && Math.abs(A.max.z - B.max.z) < 2, `${kind}: far shape is the size of the close one`);
  const an = enemyAnchors(kind), grown = A.clone().expandByScalar(0.6);
  ok(an.nozzles.length > 0 && an.nozzles.every(p => grown.containsPoint(p)), `${kind}: nozzle anchors sit on the shape`);
  ok(an.wingtips.length === 2 && an.wingtips.every(p => grown.containsPoint(p)) && Math.abs(an.wingtips[0].x - A.max.x) < 0.5, `${kind}: wingtip anchors sit on the tips`);
  ok(kind === 'skimmer' ? an.nozzles.every(p => p.z < -6) : an.nozzles.every(p => p.z > (['heavy', 'jammer', 'gunship', 'transport', 'heli', 'lifter'].includes(kind) ? 0 : A.max.z - 2)), `${kind}: nozzles are at the back (the big ones' are at the wing, the skimmer's between its bows)`);
}
{ // round 10: the gunship's turrets, one on each side first (combat.js picks by side), then the chin's and the belly's, all outside the hull
  const T = enemyAnchors('gunship').turrets, box = shapes.gunship.boundingBox.clone().expandByScalar(0.3);
  ok(T?.length === 4 && T[0].x > 2.5 && T[1].x < -2.5 && T.every(p => box.containsPoint(p)) && T[2].y < -1.5 && T[3].y < -2, `gunship: four turrets where they should be: ${T?.map(p => p.toArray().map(v => v.toFixed(1)).join()).join(' | ')}`);
}
for (const kind of MISSILE_KINDS) {
  const g = buildMissileShape(kind), r = audit(g, 'missile ' + kind, MISSILE_LIMIT), s = r.box.getSize(new THREE.Vector3());
  console.log(`      missile ${kind.padEnd(7)} ${String(r.tris).padStart(5)} triangles  ${s.z.toFixed(2)} m long  ${s.x.toFixed(2)} m across`);
  ok(Math.abs(missileAnchors(kind).nozzle.z - r.box.max.z) < 0.01, `missile ${kind}: nozzle anchor at the tail`);
}

// outlines: each pair must overlap less than this, seen from above (the view that matters most in a turning fight),
// and not be the same from the side or from in front / behind either
const names = ['player', ...ENEMY_KINDS], worst = { above: 0, side: 0, front: 0 };
for (const view of ['above', 'side', 'front']) {
  const o = Object.fromEntries(names.map(n => [n, outline(shapes[n], view)]));
  const row = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const v = overlap(o[names[i]], o[names[j]]), family = names[i] === 'fighter' && names[j] === 'ace';
    row.push(`${names[i]}/${names[j]} ${v.toFixed(2)}`);
    if (!family) worst[view] = Math.max(worst[view], v);
    ok(v < (family ? 0.97 : view === 'above' ? 0.72 : 0.8), `outline from ${view}: ${names[i]} and ${names[j]} overlap ${v.toFixed(2)}`);
  }
  console.log(`      overlap from ${view}: ${row.join(', ')}`);
}
// ---- round 5: the finish, the rail missile, and nothing taken away
{
  const M = await import('../src/enemy-shapes.js');
  // everything the arsenal and the stores draw from is still exported
  const names = ['ENEMY_KINDS', 'ENEMY_LIMITS', 'buildEnemyShape', 'enemyAnchors', 'MISSILE_KINDS', 'MISSILE_LIMIT', 'buildMissileShape', 'missileAnchors', 'UV_SPAN',
    'buildFighterClose', 'buildFighterFar', 'buildAceClose', 'buildAceFar', 'buildHeavyClose', 'buildHeavyFar', 'buildDroneClose', 'buildDroneFar',
    'Part', 'oval', 'along', 'rowsOf', 'skin', 'hull', 'panel', 'both', 'tipOf', 'finish', 'tone', 'PAINT', 'DARK', 'METAL', 'GLASS', 'buildRailMissileShape'];
  ok(names.every(n => M[n] !== undefined), 'every export of rounds 3 and 4 is still there: ' + names.filter(n => M[n] === undefined).join(' '));
  const tones = g => { const c = g.attributes.color, seen = new Set(); for (let i = 0; i < c.count; i++) seen.add(`${Math.round(c.getX(i) * 200)},${Math.round(c.getY(i) * 200)},${Math.round(c.getZ(i) * 200)}`); return seen.size; };
  for (const kind of ENEMY_KINDS) {
    const close = buildEnemyShape(kind, false), far = buildEnemyShape(kind, true), c = close.attributes.color;
    let bad = 0;
    for (let i = 0; i < c.array.length; i++) if (!(c.array[i] >= 0 && c.array[i] <= 1)) bad++;
    ok(bad === 0, `${kind}: every colour is between 0 and 1 (${bad} are not)`);
    ok(tones(close) >= tones(far) + 12, `${kind}: the close shape carries a finish (${tones(close)} tones against the far shape's ${tones(far)})`);
  }
  // the missiles that fly are as they were: four plain colours each, nothing added
  for (const kind of MISSILE_KINDS) ok(tones(buildMissileShape(kind)) <= 5, `missile ${kind}: plain paint (${tones(buildMissileShape(kind))} tones)`);
  // the rail missile: the same missile, and no fin standing on the middle line above it (where the rail is)
  for (const kind of MISSILE_KINDS) {
    const a = buildMissileShape(kind), b = M.buildRailMissileShape(kind), P = b.attributes.position, r = missileAnchors(kind).nozzleRadius / 0.8;
    a.computeBoundingBox(); b.computeBoundingBox();
    let up = 0;
    for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.03 && P.getY(i) > r + 0.02) up++;
    ok(a.index.count === b.index.count && Math.abs((a.boundingBox.max.z - a.boundingBox.min.z) - (b.boundingBox.max.z - b.boundingBox.min.z)) < 1e-6, `rail missile ${kind}: the same missile as the one that flies`);
    ok(up === 0, `rail missile ${kind}: no fin stands on the middle line (${up} corners do)`);
  }
}
console.log(`${fails ? 'FAIL' : 'ok'}  enemy shapes: ${checks - fails} of ${checks} checks passed`);
process.exit(fails ? 1 : 0);
