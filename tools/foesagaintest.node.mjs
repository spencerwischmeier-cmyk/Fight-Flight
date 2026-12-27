// Everything that dies: each kind of enemy, ship, site and great enemy is sent, destroyed and left to end, twice in one flight and once more in
// the next. Each time it must come as whole as the first time, nothing of it may stay in the air, and every pool must have its places back. The fight by itself (seconds); PAGE=1: in the
// real game, src/main.js and all (tools/wholepage.mjs; minutes).
//   node tools/foesagaintest.node.mjs [kind,kind]
import * as THREE from 'three';
const ONLY = process.argv[2]?.split(',') ?? null, PAGE = !!process.env.PAGE; let bad = 0; const errors = [], t0 = Date.now();
const check = (t, ok, more = '') => { if (!ok) bad++; if (!ok || process.env.ALL) console.log(ok ? 'PASS' : 'FAIL', t, more); }; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 500));
let G, frame, still = 0;
if (PAGE) { const W = await import('./wholepage.mjs'), { doc } = W.openPage('http://localhost/index.html?nosw=1&nowarm=1&takeoff=0', {}); frame = W.frame; await W.startGame(); for (let i = 0; i < 3000 && !doc.body.classList.contains('ready'); i++) await frame(); G = globalThis.__game; G.renderer.render = (s, c) => { s?.updateMatrixWorld?.(); if (!c?.parent) c?.updateMatrixWorld?.(); }; }          // (nothing is drawn: half the time)
else {
  const { Combat } = await import('../src/combat.js'), { Flight } = await import('../src/flight.js'), flight = new Flight({ pitch: 0 }), cam = new THREE.PerspectiveCamera(60, 2, 1, 60000), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }), input = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let now = 0;
  combat.ground = (x, z) => (Math.hypot(x - 25700, z - 13500) < 1500 ? 200 : 0);
  frame = async () => { flight.update(1 / 60, input); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(1 / 60, input, now += 1 / 60); if (still++ % 6 === 0) { cam.position.copy(flight.pos).addScaledVector(flight.forward, -20); cam.lookAt(flight.pos); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); combat.prepare(cam); } };
  G = { combat, flight, takeoff: {}, begin() { combat.reset(); }, end() { combat.reset(); } };
}
let n = 5; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const C = G.combat, f = G.flight, P = C.player, V = THREE.Vector3, O = new V(25600, 1600, 38400), { ENDS } = await import('../src/ends.js'), { ENEMY_KINDS } = await import('../src/enemy-shapes.js');
const hold = () => { f.pos.copy(O); f.levelOut?.(); f.speed = 200; P.damage = 0; P.dead = false; P.invuln = 1e9; P.missT = 0; }, go = async (secs, done) => { for (let i = 0; i < secs * 60; i++) { hold(); await frame(); if (done?.()) return i / 60; } return -1; };
const begin = async () => { G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.convoys = false; await go(0.4); };
const at = (d, y) => ({ x: O.x + d, z: O.z - 900, y });
// what is out: the places of every pool that are taken
const count = (l, q) => { let k = 0; for (const x of l) if (q(x)) k++; return k; };
const out = () => ({ parts: count(C.parts, p => p.alive), bits: count(C.bits, b => b.alive), missiles: count(C.missiles, m => m.alive), trails: count(C.trails.items, r => r.used), ribbons: count(C.ribbons.items, r => r.used), open: count(C.trails.items, r => r.open) + count(C.ribbons.items, r => r.open),
  hulks: count(C.ends.hulks, h => h.on), bodies: count(C.enemies, e => (e.alive || e.fall > 0 || e.sink > 0) && !e.wreck), held: count(C.enemies, e => e.hulk) + count(C.friends, e => e.hulk || e.alive || e.fall > 0) });
// what is drawn: every mesh of the fight's that would lay down a triangle
const drawn = () => { const l = []; (G.jet?.scene ?? C.jet.scene).traverseVisible(m => { const g = m.geometry; if (!g || !m.isMesh && !m.isPoints) return; const many = m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? g.instanceCount : 1; if (many > 0 && g.drawRange.count > 0) l.push(m.name || m.parent?.name || `${g.type} ${g.attributes.position?.count}`); }); return l.sort(); };
// how it is as it comes: every plain thing kept on it, but what is thrown by dice or by the clock
const DICE = /^(orbit|turn|timer|cooldown|flakT|jinkT|mvWait|side|trick|sunT|sunny|shine|dist|sx|sy|on|seeT|spT|speed|bank|heading|course|aim|cx|cz|c[xz]|dish|gunH|gunV|smokeT|aimH|aimV|hitT|shedT|discAt|landT|a[xz]|g[xz]|home[XZ]|aside|look|climb|feltD|moodT|roleT|roleIn|preyT|huntT|mvT|mvFor|mvSide|mvX|mvZ|mvIn|wayT|laid|lane|chaseT|helpAt|steadyT|rollT|spScore|spHid|endT|endN|endSide|end|spin|slot|shots|gunN|flashT|runT|hideY|packN|bank|pops|base|guard|away[XYZ]|landAt|landOn|atSpot|fan|head|k|pal|second|mate|pos|tilt[XZ]|trail|vap[LR]|way|sway|state|turrets|shut)$/;
const how = e => { const o = {}; if (!e.fwd || e.look) return { phase: e.phase, left: String(e.left) }; for (const k in e) { const v = e[k]; if (DICE.test(k) || (v && typeof v === 'object') || typeof v === 'function') continue; o[k] = v; } o.kid = e.k?.id; o.shown = [e.alive, !!e.hulk, e.anchors ? 1 : 0, e.tint ? String(e.tint) : '', e.craft?.id ?? e.craft?.kind ?? '']; return o; };
const same = (a, b) => { const l = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x !== y && !(typeof a[k] === 'number' && Math.abs(a[k] - b[k]) < 0.02)) l.push(`${k} ${x} > ${y}`); } return l; };
const kinds = {}; for (const k of ENEMY_KINDS) kinds[k] = () => C.spawn(1, { kind: k, hold: 99, distance: 900 });
Object.assign(kinds, { friends: () => C.spawnFriends(2, { hold: 99 }), skimmer: () => [C.spawnSkimmer({ x: at(0).x, z: at(0).z, heading: 90, hold: 99 })].flat().filter(Boolean), helis: () => C.spawnHelis({ ...at(0), n: 2, hold: 99 }), winged: () => [C.spawnWinged(at(0, 300), { x: O.x + 9000, z: O.z })].filter(Boolean),
  duel: () => [C.spawnAce({ name: 'Pike', distance: 900, hold: 99 })].flat().filter(e => e?.pos), craft: () => [C.spawnAce({ name: 'Flint', distance: 900, hold: 99, aircraft: 'sf26', craft: 'sf26' })].flat().filter(e => e?.pos),
  escort: () => C.spawnShips([{ kind: 'escort', ...at(200), heading: 60, calm: true }]), cargo: () => C.spawnShips([{ kind: 'cargo', ...at(-300), heading: 60, calm: true }]),
  sites: () => C.spawnSites(['gun', 'missile', 'radar', 'fuel'].map((kind, i) => ({ kind, x: 25255 + i * 300, z: 13495, calm: true }))) });
for (const [k, fn] of Object.entries({ fortress: 'spawnFortress', cruiser: 'spawnCruiser', submarine: 'spawnSubmarine', station: 'spawnStation', hideout: 'spawnHideout' })) kinds[k] = () => { const before = C.enemies.filter(e => e.alive); C[fn]({ ...at(0), heading: 40, hold: 99, calm: true }); return C.enemies.filter(e => e.alive && !before.includes(e)); };
if (kinds.submarine) { const send = kinds.submarine; kinds.submarine = () => { send(); return [C.submarine]; }; }
if (kinds.hideout && (!ONLY || ONLY.includes('hideout'))) {          // (it needs its gorge, and its gates open)
  const { buildIslands, heightAt } = await import('../src/island-shape.js'), { airMesh, publish } = await import('../src/gorge.js'), isles = PAGE ? null : buildIslands(), isl = isles?.find(i => i.kind === 'gorge'), high = (x, z) => heightAt(isles, x, z);
  const gorge = PAGE ? undefined : publish(isl, high, airMesh((x, z) => high(isl.x + x, isl.z + z)).falls), own = C.ground;
  kinds.hideout = () => { if (!PAGE) C.ground = high; const r = C.spawnHideout({ gorge, gates: 'open', radio: false, calm: true }); C.ground = own; return r?.sites?.filter(Boolean) ?? []; };
}
const first = {};
await begin(); await go(2); const none = out(), bare = drawn(); let most = 0;
for (const round of ['once', 'twice in one flight', 'in the next flight']) {
  if (round === 'in the next flight') { G.end(); for (let i = 0; i < 60; i++) await frame(); await begin(); }
  // (the small ones all together, a great one by itself)
  const GREAT = ['fortress', 'cruiser', 'submarine', 'station', 'hideout'], all = Object.keys(kinds).filter(k => !ONLY || ONLY.includes(k)), sets = [all.filter(k => !GREAT.includes(k)), ...all.filter(k => GREAT.includes(k)).map(k => [k])].filter(l => l.length);
  for (const set of sets) {
    const name = set.length > 1 ? 'all the small ones' : set[0], great = GREAT.includes(set[0]), t = Date.now(), mine = [];
    for (const kind of set) {
      let l; try { l = kinds[kind](); } catch (e) { check(`${kind} ${round}: it comes`, false, e.stack.slice(0, 300)); continue; } if (!l?.length) { check(`${kind} ${round}: it comes`, false); continue; }
      const is = l.map(how); mine.push(...l);
      if (round === 'once') { first[kind] = is; continue; }
      const d = is.flatMap((x, i) => first[kind]?.[i] ? same(first[kind][i], x).map(s => `${i}: ${s}`) : ['one more']); if (is.length !== first[kind]?.length) d.push(`${first[kind]?.length} > ${is.length} of them`); check(`${kind} ${round}: whole as the first time`, !d.length, d.slice(0, 12).join('; '));
    }
    await go(0.1); if (!great) mine.forEach((e, i) => { if (!e.ship) e.pos.set(O.x + 220 * (i - 8), e.kind === 'skimmer' ? e.pos.y : 1500, O.z - 900 - 90 * (i % 3)); }); await go(0.4);
    // struck until nothing of it lives (a great one opens up part by part), one after another
    let secs = 0; const lives = () => mine.some(e => e.alive) || great && (C.enemies.some(e => e.alive) || typeof C[set[0]].busy === 'boolean' && C[set[0]].busy);
    for (; secs < (great ? 240 : 40) && lives(); secs += 1) { let k = 0; for (const e of C.enemies) if (e.alive && k++ < (great ? 9 : 2)) { if (!e.ship) C.ends.force = ENDS[1 + (secs * 2 + k) % (ENDS.length - 1)]; C.explode(e.pos.clone(), 1); C._hitEnemy(e, 9999, secs & 1 ? 'gun' : 'missile'); } most = Math.max(most, out().parts); for (const m of C.friends) if (m.alive && secs > 1) C._hitFriend(m, 9999); await go(1); }
    check(`${name} ${round}: it can be destroyed`, !lives(), `${secs} s, ${C.enemies.filter(e => e.alive).map(e => e.kind).join(' ')}`); C.ends.force = null;
    let left = null, wait = 0; const wants = o => !o.open && !o.bits && !o.missiles && !o.hulks && !o.bodies && !o.held && o.parts <= none.parts + 2;
    for (; wait < 150; wait += 3) { await go(3); left = out(); most = Math.max(most, left.parts); if (wants(left)) break; }
    check(`${name} ${round}: nothing of it stays`, wants(left), `after ${wait} s ${JSON.stringify(left)} parts: ${[...new Set(C.parts.filter(p => p.alive).map(p => p.kind))].join(' ')}; bodies: ${C.enemies.filter(e => (e.alive || e.fall > 0 || e.sink > 0) && !e.wreck).map(e => `${e.kind} ${e.alive} fall ${e.fall} sink ${e.sink.toFixed(1)}`).join(', ')}`);
    if (great) { for (const g of GREAT) check(`${name} ${round}: ${g} is free again`, !C[g].busy || g === 'station', `phase ${C[g].phase}`); C.setEnabled(false); await go(0.3); }
    if (process.env.ALL) console.log(`     ${name}: ${secs} s to kill, gone after ${wait} s, ${((Date.now() - t) / 1000).toFixed(1)} s here`);
  }
}
G.end(); for (let i = 0; i < 90; i++) await frame(); { const d = drawn(), more = d.filter(x => !bare.includes(x)); if (!PAGE) check('and nothing of theirs is drawn any more', !more.length, more.join(', ')); }
{ const o = out(); check('back at the title nothing of any of them is left', !o.open && !o.bits && !o.bodies && !o.hulks && !o.missiles, JSON.stringify(o)); }
check('and nothing was thrown', !errors.length, errors.slice(0, 4).join(' | ')); console.log(`${Object.keys(kinds).length} kinds, three times each; ${most} of ${C.parts.length} puffs at the most; ${bare.length} meshes drawn before and after; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(bad ? `${bad} checks FAILED` : 'all checks passed'); process.exit(bad ? 1 : 0);
