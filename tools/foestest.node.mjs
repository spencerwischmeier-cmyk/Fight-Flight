// The other side's looks, in plain Node: missiles that leave the rails they hang on, the borrowed aircraft of a pair, crevices.   node tools/foestest.node.mjs
import * as THREE from 'three';
globalThis.window ??= { matchMedia: () => ({ matches: false }), addEventListener() {} };
globalThis.document ??= { addEventListener() {}, querySelector: () => null, getElementById: () => null, documentElement: { style: {} } };
const { Flight } = await import('../src/flight.js'), { Combat } = await import('../src/combat.js'), { nextRail, answer, BORROWED, borrow } = await import('../src/foe-look.js'), { buildEnemyShape, enemyAnchors, dimNook, ENEMY_KINDS } = await import('../src/enemy-shapes.js');
let passed = 0, failed = 0; const check = (what, ok, more = '') => { if (ok) passed++; else failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${more ? ' (' + more + ')' : ''}`); };
const flight = new Flight({ pitch: 0 }), C = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene(), carried: null }, flight, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0, 1, 0) } } } });
C.setEnabled(false);
{ // four missiles, one after another, from where they hang
  const [e] = C.spawn(1, { kind: 'fighter' }), m = C.foeMesh.fighter.close, A = () => m.geometry.attributes.aStick, loaded = []; const out = new THREE.Vector3(), from = [];
  for (let n = 0; n < 5; n++) { e.sway = null; answer(m, 0, e, n); loaded.push(Math.floor(A().getW(0))); nextRail(e, out); from.push(out.clone().sub(e.pos).applyQuaternion(e.quat.clone().invert())); }
  check('a fighter comes with four missiles and has one fewer after each it looses', loaded.join() === '4,3,2,1,0', loaded.join());
  const R = enemyAnchors('fighter').rails; check('each leaves from where it hung, the outer pair first', from.slice(0, 4).every((p, i) => p.distanceTo(new THREE.Vector3(...R[3 - i])) < 1e-3) && Math.abs(from[0].x) > Math.abs(from[2].x));
  const S = m.geometry.attributes.aSkin, P = m.geometry.attributes.position, seen = new Set(); let near = true;
  for (let i = 0; i < S.count; i++) { const n = Math.floor(S.getW(i) / 8); if (!n) continue; seen.add(n); const r = R[n - 1]; if (Math.hypot(P.getX(i) - r[0], P.getY(i) - r[1]) > 0.6) near = false; }
  check('the four that are drawn hang where they are said to', seen.size === 4 && near, `${[...seen]}`);
  C.spawn(1, { kind: 'fighter' }); e.alive = false; const [f] = C.spawn(1, { kind: 'fighter' }); check('a new one comes with all of them', (f.shots ?? 0) === 0);
}
{ // what a corner knows
  let bad = 0, dark = 1, t = performance.now(); for (const k of ENEMY_KINDS) { const g = buildEnemyShape(k, false, true); dimNook(g); const N = g.attributes.aNook, S = g.attributes.aSkin; for (let i = 0; i < N.count; i++) { if (!(N.getX(i) >= 0.29 && N.getX(i) <= 1.001) || !(N.getY(i) >= -2 && N.getY(i) <= 1) || !Number.isFinite(S.getX(i) + S.getY(i) + S.getZ(i))) bad++; dark = Math.min(dark, N.getX(i)); } }
  check('every corner of every close shape knows its place on its part and how open to the sky it is', bad === 0 && dark < 0.6, `darkest ${dark.toFixed(2)}, ${(performance.now() - t).toFixed(0)} ms for all ten`);
}
{ // a pair in one of the player's kinds of aircraft: only when it is ready
  const e = C.enemies.find(x => x.alive); C.wave = 4; e.craft = null; borrow(C, e); check('nothing is borrowed that is not ready', e.craft === null);
  const id = BORROWED[2 % BORROWED.length]; C._friendKind(id); const M = C.friendMids; M._begin(id); for (let k = 0; k < 9000 && M.job; k++) M.work(20);
  borrow(C, e); check('...and it is flown when it is, in dark paint', e.craft?.id === id && e.anchors === e.craft.anchors && e.tint.every(x => x < 0.4), id);
  C.laid = 99; const cam = new THREE.PerspectiveCamera(); cam.position.copy(e.pos).add(new THREE.Vector3(60, 20, 60)); cam.lookAt(e.pos); cam.updateMatrixWorld(); C.prepare(cam); check('...drawn from the close shape near by', M.kinds[id].mesh.count === 1);
}
console.log(`foes: ${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
