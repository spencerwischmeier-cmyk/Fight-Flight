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
  borrow(C, e); check('...and it is flown when it is, in dark paint', e.craft?.id === id && e.anchors === e.craft.anchors && e.tint.every(x => x < 0.5), id);
  C.laid = 99; const cam = new THREE.PerspectiveCamera(); cam.position.copy(e.pos).add(new THREE.Vector3(60, 20, 60)); cam.lookAt(e.pos); cam.updateMatrixWorld(); C.prepare(cam); check('...drawn from the close shape near by', M.kinds[id].mesh.count === 1);
}
{ // round 17: what a hit leaves, and how a ship goes down
  const { breaks, broken, mastDown } = await import('../src/ships.js'), { SHIP_SCALE, SINK } = await import('../src/weapon-data.js'), { steelHit } = await import('../src/hits-surface.js');
  const [s] = C.spawnShips([{ kind: 'cargo', x: 25600, z: 38400, heading: 90 }]), left = new THREE.Vector3(s.fwd.z, 0, -s.fwd.x), at = s.pos.clone().addScaledVector(s.fwd, 40 * SHIP_SCALE).addScaledVector(left, 12); at.y = 9;
  C.player.pos.copy(s.pos).add(new THREE.Vector3(0, 300, 900)); steelHit(C, s, at, 'missile'); check('a ship remembers where she was hit: forty metres ahead of her middle, on the left', Math.abs(s.hitA + 160) < 0.5, `${s.hitA}`);
  steelHit(C, s, s.pos.clone().addScaledVector(s.fwd, -30 * SHIP_SCALE).addScaledVector(left, -12), 'missile'); check('and the one before it', Math.abs(s.hitA - 230) < 0.5 && Math.abs(s.hitB + 160) < 0.5, `${s.hitA}, ${s.hitB}`);
  const run = (side, bank) => { Object.assign(s, { alive: false, hp: 0, sink: SINK, pops: 0, side, bank, smokeT: 0 }); const out = []; for (let i = 0; i < SINK * 10 - 1; i++) { C._sinking(s, 0.1); out.push([broken(s), mastDown(s), s.trim, s.down, breaks(s)]); } return out; };
  const two = run(-1, -1), one = run(1, -1), grows = (R, k) => R.every((r, i) => !i || Math.abs(r[k]) >= Math.abs(R[i - 1][k]) - 1e-9);
  check('one that breaks does so once she has burnt a while, further and further, and stays nearly level', two[70][0] === 0 && two.at(-2)[0] > 0.3 && grows(two, 0) && Math.abs(two.at(-2)[2]) < 0.06, two.at(-2).map(x => +(+x).toFixed(2)).join());
  check('one that does not goes down by the bow, steeply', one.every(r => r[0] === 0 && !r[4]) && one.at(-2)[2] < -0.3 && one.at(-2)[3] > 60, one.at(-2).map(x => +(+x).toFixed(2)).join());
  check('her mast stands at first, leans, and goes over to the side she leans to', two[40][1] === 0 && Math.abs(two.at(-2)[1]) > 1.2 && Math.sign(two.at(-2)[1]) === Math.sign(s.side * -1) && grows(two, 1), `${two.at(-2)[1].toFixed(2)}`);
  s.sink = 0; const g = C.fleet.mesh.cargo.geometry.attributes, K = g.aNook; let fore = 0, aft = 0, wrong = 0; for (const i of new Set(C.fleet.mesh.cargo.geometry.index.array)) { if (K.getX(i) < 0) { aft++; if (g.position.getZ(i) < 1.9) wrong++; } else { fore++; if (g.position.getZ(i) > 2.1) wrong++; } } check('every plate of her belongs to one half', fore > 500 && aft > 500 && wrong === 0, `${fore} and ${aft} corners`);
}
{ // a radar's tower goes over with its dish on it; a great ship keeps the marks of six missiles, and starts clean
  const [r] = C.spawnSites([{ kind: 'radar', x: 25600, z: 38400, heading: 0 }]), O = C.outposts, m = new THREE.Matrix4(), dish = sink => { r.alive = false; r.wreck = true; r.sink = sink; O.begin(); O.add(r); O.finish(); O.top.radar.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixPosition(m).sub(new THREE.Vector3(25600, r.base, 38400)); };
  const up = dish(r.k.burn), down = dish(0); check('a radar that is hit falls over, dish and all', up.y > 20 && down.y < 6 && Math.abs(down.x) > 18, `${up.y.toFixed(1)} m up, then ${down.y.toFixed(1)}`); r.wreck = false;
  const F = C.spawnFortress({ x: 25600, z: 38400, y: 2500, heading: 0, radio: false }) ?? C.fortress, W = F.look.life.wounds.value, marks = () => W.filter(w => w.w > 0).length, parts = F.slots.filter(e => e.alive); const clean = marks();
  for (const e of parts.slice(0, 8)) F.wound(e, e.pos, 'missile'); check('the Nightwharf keeps the marks, six at most, near what was struck', clean === 0 && marks() === 6 && W.every(w => parts.some(e => Math.hypot(e.fort.at[0] - w.x, e.fort.at[1] - w.y, e.fort.at[2] - w.z) < 8)), `${marks()}`);
}
console.log(`foes: ${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
