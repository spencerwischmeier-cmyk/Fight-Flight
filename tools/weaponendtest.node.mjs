// How a shot-down aircraft ends (src/ends.js) and what it leaves (src/scars.js), in plain Node: the shapes cut in four, the choice
// of an end, each of the six flown to its end over the sea and over land, the pools never overrun, no garbage to speak of.
//   node tools/weaponendtest.node.mjs [show]     show: each end's way down, a line a second
import * as THREE from 'three';
import { Combat } from '../src/combat.js';
import { Flight } from '../src/flight.js';
import { ENDS, HULKS, PARTS, chooseEnd, endOdds, cutShape } from '../src/ends.js';
import { MANY } from '../src/scars.js';
import { ENEMY_KINDS, buildEnemyShape } from '../src/enemy-shapes.js';
const dt = 1 / 60, show = process.argv.includes('show');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
let n = 3; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
function fight(ground = null) {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  const news = []; c.onEvent = (name, a, b) => news.push([name, a, b]);
  c.setEnabled(false); c.ground = ground; c.convoys = false;
  const F = { flight, c, news, now: 0, input: { ...still } }, camera = new THREE.PerspectiveCamera(60, 2, 1, 60000);
  F.step = (secs, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { flight.update(dt, F.input); if (flight.shift.lengthSq() > 0) c.shift(flight.shift); c.update(dt, F.input, F.now); F.now += dt; each?.(); } };
  F.draw = () => { camera.position.copy(flight.pos).addScaledVector(flight.forward, -20); camera.lookAt(flight.pos); camera.updateMatrixWorld(); c.prepare(camera); };
  F.count = name => news.filter(x => x[0] === name).length;
  return F;
}
// one jet at a height, shot down in a given way
function down(end, high, kind = 'fighter', ground = null, k = 1) {
  seed(k); const F = fight(ground), c = F.c; F.flight.pos.set(20000, Math.max(high, 300) + 200, 20000);          // (well inside the world, which wraps round at its edge)
  const [e] = c.spawn(1, { kind, hold: 999 }); e.pos.set(20200, high, 19100); e.vel.copy(e.fwd.set(0.6, 0, -0.8)).multiplyScalar(240); e.speed = 240; e.hp = 1; F.step(1 / 60); e.pos.set(20200, high, 19100); e.vel.set(144, 0, -192); e.fwd.set(0.6, 0, -0.8);
  c.ends.force = end; F.news.length = 0; c._hitEnemy(e, 999, 'missile');
  F.e = e; return F;
}

{ // ---- the shapes
  let worst = 0, bad = '';
  for (const kind of ENEMY_KINDS) {
    const S = cutShape(kind), g = S.geometry, P = g.attributes.position, A = g.attributes.aPart, I = g.index, whole = buildEnemyShape(kind, false, false).index.count / 3, seen = [0, 0, 0, 0, 0, 0];
    for (let t = 0; t < I.count; t += 3) { const p = A.getX(I.getX(t)); seen[p]++; if (A.getX(I.getX(t + 1)) !== p || A.getX(I.getX(t + 2)) !== p) bad += ` ${kind}: a triangle in two parts`; }
    if (seen.slice(0, 4).some(x => x < 40)) bad += ` ${kind}: ${seen}`;
    if (Math.abs(seen[1] - seen[2]) > 2 || Math.abs(S.mids[1].x + S.mids[2].x) > 0.05) bad += ` ${kind}: wings that do not match`;
    for (let i = 0; i < P.count; i++) if (!Number.isFinite(P.getX(i) + P.getY(i) + P.getZ(i))) bad += ` ${kind}: not a number`;
    worst = Math.max(worst, (S.tris - (S.has[5] ? 162 : 0)) / whole);
  }
  check('every kind is cut into a nose, two wings that match and a tail', !bad, bad);
  check('fighters have a fin and an engine of their own to lose', ['fighter', 'ace', 'heavy', 'gunship', 'jammer'].every(k => cutShape(k).has[5]) && ['fighter', 'ace', 'heavy'].every(k => cutShape(k).has[4]), ENEMY_KINDS.map(k => k + cutShape(k).has.slice(4).map(Number).join('')).join(' '));
  check('and is hardly more to draw than it was whole (its engine left out: 162)', worst < 1.6, `at most ${worst.toFixed(2)} times its triangles`);
}
{ // ---- the choice
  const share = (o, k = 4000) => { const got = {}; seed(5); for (let i = 0; i < k; i++) { const e = chooseEnd(o); got[e] = (got[e] ?? 0) + 1 / k; } return got; }, base = { kind: 'fighter', size: 1, how: 'missile', side: 0, aft: 0, height: 1500, sea: true, sink: 0, cut: true };
  const a = share(base), flank = share({ ...base, side: 0.9 }), gun = share({ ...base, how: 'gun', aft: 0.9 }), low = share({ ...base, height: 120 }), whole = share({ ...base, cut: false });
  check('five ends high up, none of them more than half of all', Object.keys(a).length === 5 && Math.max(...Object.values(a)) < 0.5, JSON.stringify(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, +v.toFixed(2)]))));
  check('hit in the wing it loses the wing, most often', flank.wing > 0.3 && Object.values(flank).every(v => v <= flank.wing), flank.wing.toFixed(2));
  check('gunned in the engine it burns or rolls on the other', gun.roll + gun.dive > 0.6, (gun.roll + gun.dive).toFixed(2));
  check('low over the sea it comes down on the water, over land never', low.skip > 0.4 && !share({ ...base, height: 120, sea: false }).skip, low.skip.toFixed(2));
  check('one that cannot be cut keeps to the ends that leave it whole', Object.keys(whole).every(k => ['dive', 'roll', 'ball'].includes(k)));
  check('a drone never skips or rolls, a friend is never a fireball', !endOdds({ ...base, kind: 'drone', height: 100 }).skip && !endOdds({ ...base, kind: 'drone' }).roll && !endOdds({ ...base, kind: 'friend' }).ball);
}
// ---- each end, over the sea and over land
const land = (x, z) => 140 + 0.05 * (x - 20000);
for (const end of ENDS.slice(1)) for (const [where, G, high] of end === 'skip' ? [['sea', null, 160]] : [['sea', null, 900], ['land', land, 700]]) for (const kind of end === 'skip' || end === 'wing' ? ['fighter', 'heavy'] : ['fighter']) {
  const F = down(end, high, kind, G, 11), c = F.c, e = F.e; let last = 0, wild = 0, rolled = 0, turned = 0, was = null, most = 0, touches = 0, under = false;
  const w = new THREE.Vector3(0, 0, -1); let t = 0;
  F.step(45, () => {
    t += dt; if (e.fall > 0) last = t;
    if (![e.pos.x, e.pos.y, e.pos.z, e.quat.x, e.quat.w].every(Number.isFinite)) wild++;
    if (e.fall > 0) { const h = Math.atan2(-e.fwd.x, -e.fwd.z); if (was !== null) turned += Math.abs(Math.atan2(Math.sin(h - was), Math.cos(h - was))); was = h; rolled = Math.max(rolled, Math.abs(e.bank)); if (e.pos.y < -2) under = true; }
    for (const h of c.ends.hulks) for (const p of h.pieces) if (h.on && p.alive && p.loose) { most = Math.max(most, p.vel.length()); if (!Number.isFinite(p.pos.x + p.quat.x)) wild++; }
    if (Math.round(t * 60) % 20 === 0) F.draw();
    if (show && Math.round(t * 60) % 60 === 0 && t < 26 && (e.fall > 0 || c.ends.up)) console.log(`   ${end} ${where} ${t.toFixed(0)}s  y ${e.pos.y.toFixed(0)} v ${e.speed.toFixed(0)} bank ${e.bank.toFixed(1)} fall ${e.fall.toFixed(1)} touched ${e.endN.toFixed(0)}  loose ${c.ends.hulks.flatMap(h => h.pieces).filter(p => p.alive && p.loose).map(p => p.pos.y.toFixed(0)).join('/')}  marks ${c.scars.count}`);
  });
  const splashes = F.count('splash'), booms = F.count('explode'), broke = F.count('breakup');
  const right = end === 'wing' ? turned > 7 && last > 5 : end === 'dive' ? last > 6 : end === 'roll' ? rolled > 2 && last > 3.5 : end === 'parts' ? last < 1 : end === 'ball' ? last < 0.1 : under && splashes >= 3 && last > 14;
  check(`${end} (${where}, ${kind}): it goes as it should`, right && !wild && booms <= 4 && broke === (end === 'skip' ? 0 : 1) && most < 330, `${last.toFixed(1)} s, turned ${(turned / 6.28).toFixed(1)} times round, rolled ${rolled.toFixed(1)}, ${booms} blasts, ${splashes} splashes`);
  check(`   and leaves nothing behind but a mark`, c.ends.up === 0 && e.hulk === null && c.trails.items.every(r => !r.open) && c.bits.every(b => !b.alive), `${c.ends.up} hulks, ${c.trails.items.filter(r => r.open).length} trails, ${c.scars.count} marks`);
}
{ // ---- the marks
  const F = down('dive', 260), c = F.c; F.step(9); const s = c.scars.items.find(x => x.on && x.fire > 0), born = s?.born;
  check('a crash at sea leaves burning oil', !!s && !s.land && s.size > 25); F.draw(); check('it is one mesh', c.scars.mesh.visible && c.scars.mesh.geometry.instanceCount === c.scars.count);
  const lit = c.sprites.count; F.step(40); F.flight.pos.set(s.pos.x, 700, s.pos.z + 1500); c.update(dt, F.input, F.now); F.draw(); check('it burns for a minute', s.on && s.born === born && c.sprites.count >= 3 && c.scars.bodies.count > 0, `${lit} puffs, then ${c.sprites.count}, ${c.scars.bodies.count} bodies of smoke`); F.step(24); for (let i = 0; i < 6; i++) F.draw(); check('and is gone', c.scars.count === 0 && !c.scars.mesh.visible);
  const g = down('dive', 700, 'fighter', land); g.step(12); const q = g.c.scars.items.find(x => x.on); check('on land a crater lies along the slope', !!q && q.land && q.nx < -0.03 && Math.abs(q.pos.y - land(q.pos.x)) < 3);
  for (let i = 0; i < 40; i++) c.scars.add(new THREE.Vector3(i * 50, 0, 0), 0, 20, i % 3 ? 0 : 1); check('never more than the pool holds, and foam does not put out a fire', c.scars.count <= MANY && c.scars.items.filter(x => x.on && x.fire > 0).length >= 8, `${c.scars.count}`);
}
{ // ---- a sky full of them
  seed(21); const F = fight(), c = F.c; F.flight.pos.set(20000, 1500, 20000); let hulks = 0, trails = 0, puffs = 0, sprites = 0, bits = 0, t0 = 0, steps = 0;
  for (let r = 0; r < 14; r++) {
    c.setEnabled(false); const S = c.spawn(8, { hold: 999, kind: r % 3 ? 'fighter' : 'heavy' });
    for (const e of S) { e.pos.set(F.flight.pos.x + (Math.random() - 0.5) * 3000, 200 + Math.random() * 1500, F.flight.pos.z - 500 - Math.random() * 2000); c._hitEnemy(e, 9999, ['missile', 'gun', 'rocket', 'beam'][r % 4]); }
    F.step(6, () => { const a = performance.now(); if (steps++ % 2 === 0) F.draw(); t0 += performance.now() - a; hulks = Math.max(hulks, c.ends.up); trails = Math.max(trails, c.trails.items.filter(x => x.open).length); puffs = Math.max(puffs, c.parts.filter(p => p.alive).length); sprites = Math.max(sprites, c.sprites.count); bits = Math.max(bits, c.bits.filter(b => b.alive).length); });
  }
  check('eight shot down at once, again and again: every pool holds', hulks <= HULKS && c.ends.hulks.length === HULKS && c.ends.hulks[0].pieces.length === PARTS && sprites <= 500, `${hulks} broken jets, ${trails} trails, ${puffs} puffs, ${sprites} sprites, ${bits} scraps at the most`);
  c.reset(); check('a new sortie starts with a clean sky and sea', c.ends.up === 0 && c.scars.count === 0 && c.enemies.every(e => !e.hulk && e.end === ''));
}
for (const [where, G] of [['sea', null], ['land', land]]) {          // ---- the player's own jet
  const F = fight(G), c = F.c, g = G ? G(20000, 20000) : 0; F.flight.pos.set(20000, g + 150, 20000); F.step(1 / 60); F.flight.pos.set(20000, g + 150, 20000); c.player.invuln = 0; c.player.pos.copy(F.flight.pos); c._hurt(999);
  const w = c.playerWreck; let low = 1e9; F.step(5.5, () => { if (w.alive) low = Math.min(low, w.pos.y - (G ? G(w.pos.x, w.pos.z) : 0)); }); F.draw();
  const s = c.scars.items.find(x => x.on && x.fire === 1);
  check(`the player's own wreck comes down on the ${where}, lies there for the camera and leaves a fire`, w.alive && w.down && low > -1 && w.vel.length() === 0 && !!s && s.land === !!G && F.count('splash') === (G ? 0 : 1), `${low.toFixed(1)} m, ${s?.size}`);
}
{ // ---- into a wall
  const wall = (x, z) => (z < 18600 ? 900 : 5), F = down('dive', 420, 'fighter', wall, 5); let where = null; F.c.onEvent = (n, a, b) => { if (n === 'breakup' && b) where = a.pos.clone(); }; F.step(12);
  check('one that goes into the side of a cliff goes off there, and leaves no crater on the top', !!where && where.y < 420 && where.z < 18605 && !F.c.scars.items.some(s => s.on && s.pos.y > 800), where ? `${where.y.toFixed(0)} m up` : 'never');
}
{ // ---- on what floats and what stands (hits-surface.js)
  const F = fight(land), c = F.c; F.flight.pos.set(20000, 700, 20000); const kinds = () => { const k = {}; for (const p of c.parts) if (p.alive) k[p.kind] = (k[p.kind] ?? 0) + 1; return k; }, wipe = () => { for (const p of c.parts) p.alive = false; for (const b of c.bits) b.alive = false; };
  const [g] = c.spawnSites([{ kind: 'gun', x: 20100, z: 18900 }]); wipe(); c.ends.struck.copy(g.pos); c.ends.struckAt = c.now; c._hitEnemy(g, 30, 'missile'); let k = kinds();
  check('a missile on a gun site: sparks, plates and earth', k.glint >= 8 && k.clod >= 3 && c.bits.filter(b => b.alive).length >= 3, JSON.stringify(k));
  const shoot = (x, y, z, up = -400) => { wipe(); for (let i = 0; i < 6; i++) { const t = c.tracers.fire(new THREE.Vector3(x + i * 4, y, z), new THREE.Vector3(0, up, -600), 2); t.dmg = 1; } for (let i = 0; i < 12 && c.tracers.items.some(t => t.alive); i++) { c.now += dt; c.tracers.update(dt); c._tracerHits(); } return kinds(); };
  k = shoot(20300, land(20300) + 20, 19000); check('gun rounds into a field throw up earth', k.dust >= 6 && k.clod >= 6 && !k.glint, JSON.stringify(k));
  c.ground = () => 0; k = shoot(20300, 20, 19000); check('and into the sea, spurts of water', k.spout === 6 && !k.dust, JSON.stringify(k));
  c.ground = null; wipe(); const m = c._launch(new THREE.Vector3(20300, 12, 19000), new THREE.Vector3(0, -0.6, -0.8), 500, null, true, true); for (let i = 0; i < 6 && m.alive; i++) c._missile(m, dt); k = kinds();
  check('a missile that misses at sea sends up a column and leaves a ring', !m.alive && k.spout >= 3 && k.foam >= 5 && c.scars.count === 1 && c.scars.items.find(x => x.on).fire === 0, JSON.stringify(k));
  c.ground = () => 40; c.scars.clear(); wipe(); const lost = c._launch(new THREE.Vector3(20300, 70, 19000), new THREE.Vector3(0, -0.6, -0.8), 500, null, true, true); for (let i = 0; i < 20 && lost.alive; i++) c._missile(lost, dt); const burnt = c.scars.items.find(x => x.on);
  check('one that misses over open ground leaves a burnt patch and no fire', !lost.alive && !!burnt && burnt.land && burnt.fire === 0 && burnt.size < 12, `${burnt?.size} m`);
  c.ground = land; c.scars.clear(); const [fuel] = c.spawnSites([{ kind: 'fuel', x: 20500, z: 19000 }]); F.news.length = 0; F.flight.pos.set(20000, 700, 20000); c._hitEnemy(fuel, 9999); F.step(9); F.flight.pos.set(20000, 700, 20000);
  check('a depot goes on going up, and the last is the big one', F.count('explode') >= 8 && fuel.pops === 0 && Math.max(...F.news.filter(x => x[0] === 'explode').slice(1).map(x => x[2])) >= 2, `${F.count('explode')} blasts`);
  c.update(dt, F.input, F.now); F.draw(); const lit = c.sprites.count; check('and burns with a column of smoke', lit >= 15, `${lit} puffs`);
}
{ // ---- friends, named aces, helicopters, and a big one that loses an engine first (round 13)
  for (const [name, start] of [['a friend', c => c.spawnFriends(1, { aircraft: 'vt70' })[0]], ['a named ace', c => { const e = c.spawn(1, { kind: 'ace', hold: 99 })[0], K = c._friendKind('dl9'); e.craft = K; e.anchors = K.anchors; e.tint = [0.9, 0.3, 0.2]; return e; }], ['a helicopter', c => c.spawn(1, { kind: 'heli', hold: 99 })[0]]]) {
    seed(9); const F = fight(), c = F.c; F.flight.pos.set(20000, 900, 20000); const e = start(c); e.pos.set(20000, 900, 19500); e.vel.set(0, 0, -200); for (let i = 0; i < 24; i++) F.draw();
    const before = e.friend ? e.mesh.count : 0; c.ends.force = 'wing'; if (e.friend) { e.hp = 0; e.alive = false; c._fallStart(e); } else c._hitEnemy(e, 9999, 'missile');
    const h = e.hulk, off = h ? h.pieces.findIndex(p => p.loose) : -1; F.step(0.2); F.draw(); const M = h && c.ends.mesh[h.kind];
    check(`${name} breaks: ${name === 'a helicopter' ? 'its tail comes off' : 'a wing comes off'}, and the broken one is drawn in place of the whole`, !!h && (name === 'a helicopter' ? off === 3 : off === 1 || off === 2) && M.visible && M.geometry.instanceCount === 1 && (!e.friend || (before === 1 && e.mesh.count === 0)), `part ${off}, ${M?.geometry.index.count / 3} triangles`);
    if (e.craft) check('   in his own colour', h.r > 0.6 && h.b < h.r * 0.4, `${h.r.toFixed(2)} ${h.g.toFixed(2)} ${h.b.toFixed(2)}`);
    F.step(45); check('   and leaves nothing behind', e.hulk === null && c.ends.up === 0 && c.trails.items.every(r => !r.open));
  }
  const O = o => endOdds({ kind: 'heli', size: 1, how: 'missile', side: 0, aft: 0, height: 60, sea: true, sink: 0, cut: true, last: '', ...o });
  check('a helicopter turns on its way down however low it is, and never skips or rolls', O({}).wing > O({}).dive && O({}).skip === 0 && O({}).roll === 0);
  seed(4); const F = fight(), c = F.c, e = c.spawn(1, { kind: 'heavy', hold: 99 })[0]; F.flight.pos.set(20000, 1500, 20000); e.pos.set(20000, 1500, 19600); e.vel.set(0, 0, -150); F.step(0.1);
  c.ends.struck.set(9, 0, 0).applyQuaternion(e.quat).add(e.pos); c.ends.struckAt = c.now; c._hitEnemy(e, e.maxHp * 0.6, 'missile');
  const Z = c.ends && (await import('../src/enemy-shapes.js')).enemyAnchors('heavy').nozzles; check('a bomber hit hard loses the engine on that side, once, and flies on', e.alive && e.pipe >= 0 && Z[e.pipe].x > 0 && F.count('engine:out') === 1, `pipe ${e.pipe} of ${Z.length}`);
  const was = e.pipe; c._hitEnemy(e, 5, 'gun'); F.step(0.5); F.draw(); check('   no more than one', e.pipe === was && F.count('engine:out') === 1);
  c.ends.force = 'roll'; c._hitEnemy(e, 9999, 'missile'); check('   and goes down over that side', e.end === 'roll' && e.endSide === 1);
  F.step(1); for (const x of c.enemies) if (x !== e && !x.alive && x.pipe < 0) x.fall = 99; const next = c.spawn(1, { kind: 'fighter', hold: 99 })[0]; check('   whoever takes its place has all of his', next === e && e.pipe === -1, next === e ? '' : 'another place');
}
{ // ---- only what is in the picture is laid out
  const F = fight(), c = F.c; F.flight.pos.set(20000, 1500, 20000); F.step(0.1); F.draw(); const none = c.sprites.count, at = (x, z) => new THREE.Vector3(20000 + x, 1500, 20000 + z), seen = p => { for (const q of c.parts) q.alive = false; c._spawn('soot', p, 0, 0, 0, 9, 20, 20).age = 2; F.draw(); return c.sprites.count - none; };
  const f = F.flight.forward; check('a puff ahead is, one behind or far aside is not, nor one too small to see', seen(at(f.x * 400, f.z * 400)) === 1 && seen(at(f.x * -400, f.z * -400)) === 0 && seen(at(f.z * 4000, -f.x * 4000)) === 0 && seen(at(f.x * 16000, f.z * 16000)) === 0 && seen(at(f.x * 9, f.z * 9)) === 0);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
