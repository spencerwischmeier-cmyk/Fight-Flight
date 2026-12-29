// The moments of Long Shadows, Cold Morning, Salt Road and Slow Freight (src/mission-moments.js), and what Magpie and Tollgate have up their sleeves (src/mission-tricks.js), each looked at by itself: the real fight, jet, islands and mission
// wiring in plain Node, the parts before it cut short. Nobody has to win anything here (tools/missionranks.node.mjs does that): what each does, and what it does not.
// usage: node tools/missionmomenttest.node.mjs [first|field|thorn|rail|powder|lamp|straggler|wedge|struck|twin|gate]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { FIELD, SALUTE, RAIL, POWDER, LAMP, STRAGGLE } from '../src/mission-moments.js';
import { DUELS } from '../src/mission-rivals.js';
import { GATE } from '../src/mission-tricks.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';

const el = () => ({ hidden: false, textContent: '', style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append(...x) { this.children.push(...x); }, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map(); globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit } = await import('../src/game.js'), { install } = await import('../src/missions.js');
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false }, combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c); combat.setEnabled(false); combat.setLevel('normal');
const kept = new Map([['missions', JSON.stringify(Object.fromEntries([...MISSIONS, ...DUELS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]), isles = buildIslands(), G = (x, z) => heightAt(isles, x, z), said = [], toasts = [], booms = [];
Object.assign(game, {
  scenery: { islands: isles.map(s => ({ name: s.name, x: s.x, z: s.z })), base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky() { return true; }, changeSky() { return true; }, prepareSky() {}, heightAt: G },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast(t) { toasts.push(t); }, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, setMood() {}, beep() {}, click() {}, play(n) { booms.push(n); }, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone', 'jammer', 'gunship'] },
  begin(o) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', o); }, end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
combat.toast = t => toasts.push(t); install(); combat.ground = G; combat.landBetween = (a, b) => landBetween(isles, a, b); flight.ground = G;

// Fly `id` with nobody hurt, from its second part (whatever has to go down in the first is taken out of it), until `until` says so. each(run, seconds into the part, job)
function fly(id, dice, each, { limit = 90, high = 2500, mortal = false, from = 1 } = {}) {
  seed(dice); said.length = toasts.length = booms.length = 0; game.missions.start(id); const run = game.missions.run, inp = { ...still }; let now = 0, at = 0;
  while (!run.over && now < 400 && at < limit) {
    const j = game.missions.job, P = combat.player; if (!mortal) P.invuln = 5; Object.assign(inp, still);
    if (run.phase < from && id !== 'slow-freight') { if (Math.round(now * 60) % 40 === 0) for (const e of [...combat.enemies]) if (e.alive && !(id === 'cold-morning' && e.site && e.kind !== 'radar')) { combat._hitEnemy(e, 1e5); break; } }
    if (run.phase >= from) { at += dt; if (each(run, at, j, inp) === false) break; } else inp.y = Math.max(-1, Math.min(1, (high - flight.pos.y) / 900 - flight.forward.y * 3));
    flight.update(dt, inp); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, inp, now); now += dt; emit('tick', dt, inp, now);
  }
  const r = run.result ?? run.abandon(); game.end(); return r;
}
const row = (r, what) => (r.extra ?? []).find(x => x[0] === what), only = process.argv[2], do_ = n => !only || only === n;

if (do_('first')) {
  let off = 0, most = 0, n = 0, seen = 0, gone = 0, shots = 0; const r = fly('last-light', 5, (run, at, j, inp) => {
    inp.x = at > 2 && at < 5 ? 0.6 : 0; const L = combat.friends.filter(f => f.alive); if (at < 7) { n = Math.max(n, L.length); for (const f of L) { const d = f.pos.distanceTo(flight.pos); off = Math.max(off, d); most = Math.max(most, 1 / d); if (f.pos.clone().sub(flight.pos).dot(flight.forward) > 0) seen++; } } if (combat.missiles.some(m => m.alive && L.includes(m.by))) shots++;
    if (at > 12) gone = Math.min(...L.map(f => f.pos.distanceTo(flight.pos)), 1e9); if (at > 14) return false;
  }, { from: 0, limit: 20 });
  console.log(`     Ember Two and Three: between ${(1 / most).toFixed(0)} and ${off.toFixed(0)} m off for seven seconds, turning with him; ${Math.round(gone)} m off at fourteen`);
  check('Last Light: two of ours on his wings as it begins, and then the evening is his', n === 2 && 1 / most > 24 && off < 90 && gone > 600 && !shots && said.includes('w1Home') && !(r.extra ?? []).length, JSON.stringify([n, 1 / most, off, gone, shots, said]));
}
if (do_('field')) {
  let blasts = 0, lands = 0, shot = 0, felt = 0, first = null, fires = 0, last = null; const was = combat.groundBlast.bind(combat), tr = combat.tracers.fire.bind(combat.tracers); combat.groundBlast = (p, k, sea) => { blasts++; if (!sea) lands++; first ??= Math.hypot(p.x - 36900, p.z - 27700); return was(p, k, sea); }; combat.tracers.fire = (...a) => { const r = tr(...a); if (a[0].y < 60) shot++; return r; };
  const r = fly('harrow-watch', 5, (run, at, j, inp) => {          // (left alone, but he stays over the field)
    inp.x = 0.5; if (at > 30 && !run.stood) { run.stood = true; flight.pos.set(36900, 3000, 31000); combat.player.pos.copy(flight.pos); } if (Math.hypot(flight.pos.x - 36900, flight.pos.z - 27700) > 5000 && run.stood) { flight.pos.set(36900, 3000, 31000); combat.player.pos.copy(flight.pos); }
    for (const e of combat.enemies) if (e.alive && e.kind === 'heavy') { felt = Math.max(felt, 1 - e.hp / e.maxHp); } fires = j.fires.length; last = run.leaks; }, { from: 0, limit: 330 }); combat.groundBlast = was; combat.tracers.fire = tr;
  console.log(`     left alone: ${last} through, lost after ${Math.round(r.time)} s; ${blasts} bombs (${lands} on land, the first ${Math.round(first)} m from the middle of the field), ${fires} fires, ${shot} rounds from the field; at the most ${(felt * 100).toFixed(0)}% off a bomber`);
  check('Harrow Watch: a bomber that gets through drops what it came with, and the field burns', !r.won && r.why === 'leak' && blasts >= FIELD.bombs * 2 && lands > blasts * 0.7 && first < 1000 && fires >= 3, JSON.stringify([r.won, r.why, blasts, lands, first, fires])); check('  the field fires back, and it is a help and not a rescue', shot > 10 && felt > 0.05 && felt < 0.6 && said.includes('a2Field'), JSON.stringify([shot, felt]));
}
if (do_('thorn')) {
  for (const [how, x] of [['straight on', 0], ['in a turn', 0.45], ['in a turn to the left', -0.45]]) {
    let least = 1e9, off = 0, came = 0, seen = 0, frames = 0, locked = 0; const r = fly('long-shadows', 5, (run, at, j, inp) => {
      inp.x = x; const e = j.e; if (!e) return; const d = e.pos.distanceTo(flight.pos), s = j.state; if (s === 'come' || s === 'beside') { least = Math.min(least, d); const v = e.pos.clone().sub(flight.pos); if (j.held > 1) { frames++; if (v.dot(flight.forward) > 0) seen++; } if (combat.missiles.some(m => m.alive && m.by === e)) locked++; }
      if (s === 'beside') { came ||= at; if (j.held > 2) off = Math.max(off, d); } if (s === 'took') return false;
    });
    console.log(`     ${how}: beside after ${came.toFixed(1)} s, never nearer than ${least.toFixed(0)} m, at the most ${off.toFixed(0)} m off while he sits there, ahead of the wing ${(seen / frames * 100).toFixed(0)}% of the time`);
    check(`Long Shadows: he comes up beside whoever flies ${how}, and sits there`, came > 4 && came < 22 && least > 24 && off < 110 && seen / frames > 0.9 && !locked, `${came} ${least} ${off} ${seen / frames} ${locked}`);
    check('  and it is worth something to have let him', row(r, 'Flew beside their leader')?.[2] === SALUTE.points && said.includes('e7Bow'), JSON.stringify(r.extra));
  }
  { globalThis.innerWidth = 390; globalThis.innerHeight = 844; let least = 1e9, wide = 0; fly('long-shadows', 5, (run, at, j) => { const e = j.e; if (!e) return; if (j.state === 'beside' && j.held > 2) { const v = e.pos.clone().sub(flight.pos); least = Math.min(least, v.length()); wide = Math.max(wide, Math.abs(v.dot(flight.right)) / (v.dot(flight.forward) + 24)); } if (j.state === 'took') return false; }); delete globalThis.innerWidth; delete globalThis.innerHeight;
    check('  on a phone held upright he sits where the narrow picture still has him', least > 40 && wide > 0.1 && wide < 0.24, `${least} ${wide}`); }
  // in a cloud nobody would see him: a bank from 2,200 to 2,900 m, eight kilometres across, with Ember One in the middle of it
  for (const [how, follow] of [['who follows him', true], ['who does not', false]]) {
    let x0 = null, came = 0, white = 0, frames = 0; const inside = p => (x0 !== null && p.y > 2200 && p.y < 2900 && Math.hypot(p.x - x0.x, p.z - x0.z) < 4000 ? 0.6 : 0), v = new THREE.Vector3();
    world.cloudAt = (x, y, z) => inside({ x, y, z }); world.cloudBetween = (a, b) => { let t = 0; const l = a.distanceTo(b), n = Math.max(4, Math.ceil(l / 75)); for (let i = 0; i < n; i++) t += inside(v.lerpVectors(a, b, (i + 0.5) / n)) * 0.05 * l / n; return t; };
    fly('long-shadows', 5, (run, at, j, inp) => {
      const e = j.e; if (!e) return; x0 ??= flight.pos.clone().addScaledVector(flight.forward, 3000); x0.add(flight.shift);
      if (j.state === 'come' && follow) { const q = e.pos.clone().sub(flight.pos).normalize(); inp.x = Math.max(-0.7, Math.min(0.7, q.dot(flight.right) * 2.5)); inp.y = Math.max(-0.7, Math.min(0.7, q.dot(flight.up) * 2.5)); }
      if (j.state === 'beside') { came ||= at; frames++; if (inside(flight.pos)) white++; } if (j.state === 'took') return false;
    });
    world.cloudAt = world.cloudBetween = () => 0;
    check(`  in a cloud he waits for him ${how}, and comes in the end`, came > 4 && came < 23 && (!follow || white < frames * 0.1) && toasts.includes('Follow him out of the cloud'), `${came} ${white}/${frames}`);
  }
  let rounds = 0; const nose = fly('long-shadows', 5, (run, at, j, inp) => { const e = j.e; if (!e) return; if (j.state === 'come') { const v = e.pos.clone().sub(flight.pos).normalize(); inp.x = Math.max(-1, Math.min(1, v.dot(flight.right) * 6)); inp.y = Math.max(-1, Math.min(1, v.dot(flight.up) * 6)); if (combat.firing) rounds++; } if (j.state === 'took' || j.state === 'shot') return false; });
  check('  and his gun does not go off by itself at him, nose on him all the way', rounds === 0 && !!row(nose, 'Flew beside their leader'), `${rounds}`);
  let own = null; const s = fly('long-shadows', 6, (run, at, j) => { if (at > 5 && at < 5.02) combat._hitEnemy(j.e, 20); if (j.state === 'shot') { own = !!j.e.k.own; return false; } });
  check('  shot at, he goes, is their leader again, and there is nothing to be had', !row(s, 'Flew beside their leader') && said.includes('e7Shot') && own === false, JSON.stringify([s.extra, own]));
}
if (do_('rail')) {
  let top = 0, went = 0, near = 0, spot = null, all = []; const a = fly('cold-morning', 5, (run, at, j) => { if (j.state === 'up') { top = Math.max(top, j.e.fwd.y); spot ??= [...j.spot]; all = game.missions.targets.filter(t => t.alive).map(t => `${t.kind} ${Math.hypot(t.pos.x - j.e.pos.x, t.pos.z - j.e.pos.z).toFixed(0)} m (${Math.round(t.pos.x - j.e.pos.x + j.spot[0])}, ${Math.round(t.pos.z - j.e.pos.z + j.spot[2])})`); near = game.missions.targets.filter(t => t.alive && Math.hypot(t.pos.x - j.e.pos.x, t.pos.z - j.e.pos.z) < RAIL.blast).length; } if (j.state === 'flown') went ||= at; if (j.state === 'gone') return false; }, { limit: 160 });
  console.log(`     left alone it goes ${went.toFixed(0)} s into the part, from ${spot?.map(Math.round)} (${near} targets near enough to go with it; ${all.join(', ')})`);
  check('Cold Morning: the missile stands up, and goes when nobody stops it', top > 0.85 && went > 40 && went < 80 && row(a, 'Big missile')?.[2] === 0 && said.includes('a6Gone') && !combat.enemies.some(e => e.alive && e.kind === 'winged'), JSON.stringify([top, went, a.extra]));
  let was = 0, left = 0; const b = fly('cold-morning', 5, (run, at, j) => { if (j.state === 'up' && at > 30) { was = game.missions.targets.length; combat._hitEnemy(j.e, 200); } if (j.state === 'burnt') { left = game.missions.targets.length; return false; } });
  check('  burnt on its rail it takes what stands near with it', row(b, 'Big missile')?.[2] === RAIL.burnt && was - left >= 1 && was - left <= 3, JSON.stringify([was, left, b.extra]));
  const c = fly('cold-morning', 5, (run, at, j) => { if (j.state === 'flown' && j.t > 6) combat._hitEnemy(j.e, 200); if (j.state === 'caught') return false; }, { limit: 160 }); check('  and it can be caught in the air', row(c, 'Big missile')?.[2] === RAIL.caught, JSON.stringify(c.extra));
}
if (do_('powder')) {
  const go = near => { let W = null, C2 = null, was = 0, hurt = 0, tag = '', ok = true, lost = [0, 0]; const r = fly('salt-road', 5, (run, at, j) => {
    if (at < 12) return; if (j.state === 'sails') { tag = j.e.k.tag; W = combat.enemies.filter(e => e.alive && e.kind === 'escort').sort((a, b) => a.pos.distanceTo(j.e.pos) - b.pos.distanceTo(j.e.pos))[0]; C2 = combat.enemies.find(e => e.alive && e.kind === 'cargo' && e !== j.e); was = W.hp / W.maxHp; combat._hitEnemy(j.e, 1e5); }
    if (j.state === 'burns' && j.t > POWDER.burn - 0.05) { combat.player.invuln = 0; combat.player.damage = 0; for (const m of combat.missiles) m.alive = false; flight.pos.set(j.place.x + near, 260, j.place.z); combat.player.pos.copy(flight.pos); }
    if (j.state === 'blown' || j.state === 'gone') { lost = [was - Math.max(0, W.hp) / W.maxHp, 1 - Math.max(0, C2.hp) / C2.maxHp]; hurt = combat.player.damage; ok = !combat.player.dead; return false; }
  }); return { r, W: lost[0], C2: lost[1], hurt, ok, tag }; };
  const x = go(250), y = go(1500); console.log(`     the warship lost ${(x.W * 100).toFixed(0)}% of its armour, the ship behind ${(x.C2 * 100).toFixed(0)}%; he, 250 m off, ${x.hurt}, and 1,500 m off ${y.hurt}`);
  check('Salt Road: the ammunition ship takes most of the warship and of the ship behind with it', x.tag === 'AMMO' && x.W > 0.6 && x.C2 > 0.6 && said.includes('a4Clear'), JSON.stringify([x.tag, x.W, x.C2])); check('  whoever is over it is hurt and not killed; a mile off he is not', x.hurt > 20 && x.hurt < 75 && x.ok && y.hurt === 0, `${x.hurt} ${y.hurt}`);
}
if (do_('lamp')) {
  const go = (off, high) => fly('low-tide', 5, (run, at, j, inp) => { if (at > 1 && !run.put) { run.put = true; const g = game.missions.goal; flight.pos.set(g.x + LAMP.x + off, high, g.z + LAMP.z - 2600); combat.player.pos.copy(flight.pos); flight.setAttitude?.(Math.PI, 0, 0); } if (run.put) { const g = game.missions.goal, to = Math.atan2(-(g.x + LAMP.x + off - flight.pos.x), -(g.z + LAMP.z + 4000 - flight.pos.z)), h = Math.atan2(-flight.forward.x, -flight.forward.z), t = Math.atan2(Math.sin(to - h), Math.cos(to - h)); inp.x = Math.max(-1, Math.min(1, -t * 3)); inp.y = Math.max(-1, Math.min(1, (high - flight.pos.y) / 200 - flight.forward.y * 4)); } if (at > 40) return false; }, { from: 0, limit: 45 });
  const a = go(40, 100), heard = said.includes('d9Lamp') && said.includes('d9Over'), b = go(900, 100), c = go(40, 400); check('Low Tide: right over the lamp, low, is worth something; beside it, or high over it, is not', row(a, 'Flew over the lamp')?.[2] === LAMP.points && heard && !row(b, 'Over the lamp') && !row(c, 'Over the lamp'), JSON.stringify([a.extra, b.extra, c.extra, heard]));
}
if (do_('straggler')) {
  let back = 0, low = 0, prey = 0, up = 0; const r = fly('slow-freight', 5, (run, at, j, inp) => { const D = game.missions.convoy, f = j.f; if (j.load && j.load < 3 && f) { flight.pos.copy(f.pos); flight.pos.y += 300; combat.player.pos.copy(flight.pos); } for (const t of D.ships) if (t?.alive) t.hp = t.maxHp; if (!f) return; const L = D.line, lead = D.ships[0]; back = Math.max(back, (lead.pos.x - f.pos.x) * L.ux + (lead.pos.z - f.pos.z) * L.uz); low = Math.max(low, lead.pos.y - f.pos.y); if (combat.enemies.some(e => e.alive && e.prey === f)) prey++; up = Math.max(up, combat.chutes.up); if (j.state === 'back') return false; }, { limit: 140 });
  console.log(`     Drover Two falls ${back.toFixed(0)} m behind and ${low.toFixed(0)} m down; ${up} parachutes`);
  check('Slow Freight: one falls behind alone, is hunted, drops his load and comes back', back > 1200 && back < 2300 && low > 350 && prey > 60 && up >= 3 && row(r, 'The one who fell behind')?.[2] === STRAGGLE.points && said.includes('d8Back'), JSON.stringify([back, low, prey, up, r.extra, r.won]));
}
if (do_('twin')) {
  const ace = () => combat.enemies.find(e => e.alive && e.ace); let two = 0, same = false, silent = true, on = null, over = null; const r = fly('rival-magpie', 5, (run, at, j) => {
    const a = ace(); if (at > 4 && !j.state && a) { combat._hitEnemy(a, 1e4); } if (j.d && a) { two = Math.max(two, combat.enemies.filter(e => e.alive && e.k.tag === 'MAGPIE').length); same = j.d.craft === a.craft; if (combat.missiles.some(m => m.alive && m.by === j.d)) silent = false; }
    if (j.d && at > 14) { combat._hitEnemy(j.d, 1e4); on = !run.over; } else if (on !== null && over === null && at > 15) { a.ace.phase = 3; combat._hitEnemy(a, 1e4); over = true; }
  }, { from: 0, limit: 40 });
  check('Magpie: hurt, there are two of him, alike, and the tin one never fires', two === 2 && same && silent && said.includes('rvMagpieTwo'), JSON.stringify([two, same, silent])); check('  the tin one shot down does not win it; he does', on === true && r.won && r.kills === 1 && said.includes('rvMagpieTin'), JSON.stringify([on, r.won, r.why, r.kills]));
}
if (do_('gate')) {
  let wet = null, near = 1e9, far = 0, on = null; const r = fly('rival-tollgate', 5, (run, at, j) => { const e = j.ship, a = combat.enemies.find(x => x.alive && x.ace); if (e) { wet ??= G(e.pos.x, e.pos.z) <= 0; } if (a && at < 40) { if (at > 5 && a.ace.phase < 2) combat._hitEnemy(a, 1e4); if (a.ace.phase >= 2 && a.ace.did === 'toll') { const d = a.pos.distanceTo(e.pos); near = Math.min(near, d); far = Math.max(far, d); } } if (at > 40 && e?.alive) { combat._hitEnemy(e, 1e5); on = !run.over; } if (at > 42) return false; }, { from: 0, limit: 60 });
  console.log(`     hard pressed he goes from ${Math.round(far)} m to within ${Math.round(near)} m of his gatehouse`);
  check('Tollgate: his gatehouse lies in the water, and he leads the way over it', wet && near < 1900 && far > near, JSON.stringify([wet, near, far])); check('  sunk, it pays, and the duel goes on', on === true && row(r, 'His gatehouse')?.[2] === GATE.points && said.includes('rvTollgateSunk') && r.sunk === 0, JSON.stringify([on, r.extra, r.sunk]));
}
if (do_('struck')) {          // Nightwharf: he flies by its side with nobody hurt, first; and then out from under it, for home
  let bolts = 0, darkT = 0, first = null, shots = 0, before = 0, lamps = 0, back = false, out = 0, beside = 0, chute = 0, flares = 0, far = 0; game.scenery.storm = { strikeOn(x, y, z) { bolts++; const F = combat.fortress; far = Math.hypot(x - F.pos.x, y - F.pos.y, z - F.pos.z); return true; } };
  const round = combat._foeRound.bind(combat); combat._foeRound = (...a) => { if (combat.fortress.dark > 0) shots++; else before++; return round(...a); };
  const spawn = combat._spawn.bind(combat); combat._spawn = (k, p, ...r) => { if (k === 'flare' && run_?.phase === 6) flares++; return spawn(k, p, ...r); }; let run_ = null;
  const r = fly('nightwharf', 5, (run, at, j, inp) => {
    run_ = run; const F = combat.fortress, H = game.missions.hunt; if (run.phase === 0) { flight.pos.set(H.at.x, 2300, H.at.z + 2500); combat.player.pos.copy(flight.pos); return; }
    if (run.phase < 6 && F.up) { const d = F.pos.clone().sub(flight.pos); if (d.length() > 2600 || d.dot(flight.forward) < 0) { flight.pos.copy(F.pos).addScaledVector(flight.forward, -2200).y += 160; combat.player.pos.copy(flight.pos); }
      const e = d.normalize(); inp.x = Math.max(-1, Math.min(1, e.dot(flight.right) * 5)); inp.y = Math.max(-1, Math.min(1, e.dot(flight.up) * 5));
      if (F.dark > 0) { first ??= at; darkT += dt; if (F.dark === 1 && F.lit !== undefined) lamps++; if (darkT > 3 && darkT < 3.02) { const t = F.slots.find(x => x.alive && x.fort.kind === 'turret'); combat._hitEnemy(t, 1e5); } } else if (first && !back) { back = true; before = 0; F.aloft && fails++; }
      if (back && at > first + 24) { for (const x of F.slots) if (x.alive && x.fort.kind !== 'core') { combat._hitEnemy(x, 1e5); break; } } if (F.phase === 'open') combat._hitEnemy(F.slots[F.S.core], 1e5); }
    if (run.phase === 6) { out += dt; const L = j.ours; for (const f of L) if (f.pos.distanceTo(flight.pos) < 420) beside += dt / L.length; inp.y = Math.max(-1, Math.min(1, (1400 - flight.pos.y) / 900 - flight.forward.y * 3)); const h = run.mission && { x: 36900 - flight.pos.x, z: 27700 - flight.pos.z }, W = 65536; h.x -= W * Math.round(h.x / W); h.z -= W * Math.round(h.z / W); const l = Math.hypot(h.x, h.z); inp.x = Math.max(-1, Math.min(1, (h.x * flight.right.x + h.z * flight.right.z) / l * 3)); }
  }, { from: 0, limit: 380 });
  combat._foeRound = round; combat._spawn = spawn; delete game.scenery.storm;
  console.log(`     struck once (${bolts}) ${first?.toFixed(0)} s in, ${far.toFixed(0)} m from its middle; dark for ${darkT.toFixed(1)} s, ${shots} rounds in the dark; home in ${out.toFixed(0)} s, Drover's two beside him for ${beside.toFixed(0)} of them, ${flares} flares`);
  check('Nightwharf: the storm strikes the ship once, on its tower, and every gun is dark for a while', bolts === 1 && far < 200 && darkT > 11 && darkT < 16 && shots === 0 && back && said.includes('a10Dark') && said.includes('a10Back'), JSON.stringify([bolts, far, darkT, shots, back, said]));
  check('  what is shot away in the dark counts', row(r, 'Shot away in the dark')?.[1] >= '1', JSON.stringify(r.extra)); check("  two of Drover's come up to fetch him, with flares, and the field answers", r.won && beside > 12 && flares > 25 && said.includes('d10Home') && !(combat.fortress.dark > 0), JSON.stringify([r.won, beside, flares, out]));
}
if (do_('wedge')) { let formed = 0, first = null; fly('wasp-season', 5, (run, at, j) => { if (j.sent) first ??= at; formed = Math.max(formed, j.formT); if (at > 16) return false; }, { from: 2, limit: 20 });          // (the sky is clear as the last part begins: then the ace comes at once)
  check('Wasp Season: into a clear sky the ace and his wedge come together, and stay so until they are near', first !== null && first < 4 && formed > 6, `${first} ${formed}`); }
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
