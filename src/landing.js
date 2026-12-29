// Coming home (round 12): the landing, flown by the player. Always his own choice: when the sky is clear a button
// says "Land"; pressed, a cut brings him to 4 km out over the sea, in line with the runway, wheels down. Three rings
// stand on the way in, a sign says too high or too low and too fast or too slow, he flies it down, the wheels meet
// the runway, and the roll-out is seen from beside. docs/REPLAY.md, "The landing", has the numbers and the calls.
//
// Two halves, as in src/takeoff.js. Approach is only numbers: how the jet flies slowly with its wheels down, what
// happens as it meets the ground, and the marks (tools/landingtest.node.mjs flies it in plain Node). makeLanding is
// the game's side: the offer, the button, the display, the cameras. main.js steps it in place of flight.update(); the fight
// stands still meanwhile, and everything it touched in `flight` is put back afterwards (keep / giveBack).
import * as THREE from 'three';
import { on, emit } from './game.js';
import { seaward, stance, keep, giveBack } from './takeoff.js';
import { Gates } from './mission-gates.js';
import { LAND, EASE, flare, Approach, marksFor } from './approach.js';
import { SHIP, DeckApproach, deckWay, launch, trapLook, holdWire, berth, CAT } from './deck.js';
import { coverStep } from './wingman.js';
import { AMBER } from './glare.js';
import { tailRoom } from './aircraft/index.js';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export { LAND, EASE, flare, Approach, marksFor };

// Which end to come in over, or null when there is no runway or no clear way down to it. The end toward the sea is
// asked first; a way down is clear when the ground keeps 20 m and more under it, and a little to either side.
export function way(base, heightAt) {
  if (!base) return null;
  const x0 = base.pos?.x ?? base.x, z0 = base.pos?.z ?? base.z, y0 = base.y ?? base.height ?? base.pos?.y, L = base.length ?? 1000;
  if (![x0, z0, y0, L, base.heading].every(Number.isFinite) || L < 700) return null;
  const s = seaward(base, heightAt);
  for (const k of [1, -1]) {
    const dx = -s.ux * k, dz = -s.uz * k, W = { x: x0, z: z0, y: y0, half: L / 2, dx, dz, rx: -dz, rz: dx, heading: Math.atan2(-dx, -dz), aim: LAND.aim - L / 2 };
    let clear = true;
    if (typeof heightAt === 'function') for (let d = 400; d <= LAND.out && clear; d += 100) for (let v = -60; v <= 60; v += 60) {
      const u = W.aim - d, g = heightAt(x0 + dx * u + W.rx * v, z0 + dz * u + W.rz * v);
      if (g > 1 && g > y0 + d * Math.tan(LAND.slope) - 14 - d * 0.015) clear = false;
    }
    if (clear) return W;
  }
  return null;
}

// Which side of the runway to look from (1 the right, going the way dx, dz): away from the hangars, so that they, the tower and the parked
// aircraft are behind him; the hangars' own side when the sun is well round there and he would be only a dark shape. (Round 13: until the
// field was built to be looked at from close by it was the other way about.)
export function lookFrom(base, dx, dz, sun) {
  const far = Number.isFinite(base?.heading) && dx * Math.cos(base.heading) + dz * Math.sin(base.heading) < 0 ? -1 : 1;      // (they stand at -v: src/base.js)
  if (!sun) return far;
  return (sun.x * -dz + sun.z * dx) * far / Math.max(0.1, Math.hypot(sun.x, sun.z)) < -0.5 ? -far : far;
}

// White smoke off the wheels as they spin up: the main wheels, or (front) the one under the nose. (The replay uses it too.)
export function wheelSmoke(C, f, wheels, front, k = 1) {
  let z = Infinity; for (const w of wheels) z = Math.min(z, w.z ?? w[2]);
  for (const w of wheels) {
    const wz = w.z ?? w[2]; if ((wz < z + 0.8) !== front) continue;
    P.set(w.x ?? w[0], w.y ?? w[1], wz).applyQuaternion(f.quat).add(f.pos);
    for (let i = 0; i < (front ? 3 : 7); i++) C._spawn?.('puff', P, f.path.x * f.speed * (0.1 + 0.09 * i) + (Math.random() - 0.5) * 5, 1 + Math.random() * 2.5, f.path.z * f.speed * (0.1 + 0.09 * i) + (Math.random() - 0.5) * 5, 1.1 + Math.random() * 0.8, 0.6 * k, (3.4 + Math.random() * 2.4) * k);
    // (and a low bank of it that stays behind on the runway where the rubber burnt, and goes off with the wind)
    if (!front) for (let i = 0; i < 4; i++) C._spawn?.('puff', P, f.path.x * f.speed * (0.02 + 0.05 * i) + 1.6 + Math.random() * 1.5, 0.35 + Math.random() * 0.6, f.path.z * f.speed * (0.02 + 0.05 * i) + 0.9 + Math.random(), 2.4 + Math.random() * 1.4, 0.34 * k, (4.2 + Math.random() * 2.6) * k);
  }
}

// While the tyres are still catching up with the ground (0.45 s) they burn on: small puffs at each main wheel, thinner and thinner, that he leaves
// behind him as two trails growing out of the first cloud. `k`: 1 as they touch, 0 as they roll freely. (The replay uses it too.)
export function tyreTrail(C, f, wheels, k) {
  let z = Infinity; for (const w of wheels) z = Math.min(z, w.z ?? w[2]);
  for (const w of wheels) {
    const wz = w.z ?? w[2]; if (wz < z + 0.8) continue;
    P.set(w.x ?? w[0], (w.y ?? w[1]) + 0.1, wz + 0.4).applyQuaternion(f.quat).add(f.pos);
    C._spawn?.('puff', P, f.path.x * f.speed * 0.16 + (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 1.1, f.path.z * f.speed * 0.16 + (Math.random() - 0.5) * 1.6, 0.9 + 0.8 * Math.random() * k, 0.30, (1.5 + 1.8 * Math.random()) * (0.35 + 0.65 * k));
  }
}

const RINGS = class extends Gates { size(course, g) { return [g[3], g[3]]; } };
const ACROSS = new THREE.Vector3(), HERE = new THREE.Vector3(), AT = new THREE.Vector3(), P = new THREE.Vector3();
const INK = '#f6ecda', RED = '#ff5c4d', FONT = '600 11px "Saira", system-ui, sans-serif', BIG = '600 14px "Saira", system-ui, sans-serif';

// Join it to the page. `o`: { game, flight, camera, jet, combat, world, sound, haptics }. Returns what main.js steps (`on`,
// step(dt, input), `input` for the sound) and what the missions call: offer({ why, onDone, seconds }) and `can`.
export function makeLanding(o) {
  const { game, flight, combat, jet, world, sound } = o, $ = id => (typeof document === 'undefined' ? null : document.getElementById(id)), body = () => globalThis.document?.body;
  const ui = { land: $('land'), go: $('land-go'), sub: $('land-sub'), no: $('land-no'), bar: $('land-bar'), round: $('land-round'), skip: $('land-skip'), card: $('land-card'), head: $('land-head'), pay: $('land-pay'), rows: $('land-rows') };
  const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const L = {
    on: false,                 // true from the cut to the end of the roll-out: main.js steps this in place of the flight model
    offered: null,             // what is on offer: { why, onDone, left }
    run: null,                 // the Approach being flown
    result: null,              // how the last one came out
    input: { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 },      // the pilot's hands, for the sound
  };
  let kept = null, done = null, why = '', rings = null, hold = 0, holdNo = 0, over = 0, shot = 0, near = 0, looked = 0, rest = 0, size = { span: 11, length: 16 }, padWas = true, inked = false, tip = '', armed = false, fence = null, taped = false, wheels = [], wayNow = null, wayOf = null;
  const S = () => game.scenery;
  const ways = () => { const b = S()?.base ?? null; if (b !== wayOf) { wayOf = b; wayNow = way(b, S()?.heightAt); } return wayNow; };
  // the ship (src/carrier.js, src/deck.js), when she is out there: her deck as a runway, the hook trailing behind the aircraft's middle
  const ship = () => (game.carrier?.on ? game.carrier : null);
  const place = at => (at === 'carrier' ? deckWay(ship(), jet.model?.anchors?.hook?.z ?? 0.4 * (jet.model?.size?.length > 1 ? jet.model.size.length : 16)) : ways());
  const far = at => { const b = at === 'carrier' ? ship()?.pos : ways(); return b ? Math.hypot(flight.pos.x - b.x, flight.pos.z - b.z) : Infinity; };
  const nearest = () => (far('carrier') < far('land') ? 'carrier' : 'land');
  const able = at => !!(game.started && !L.on && !game.takeoff?.on && !game.replay?.on && !combat.player.dead && jet.model?.anchors?.gear?.length > 1 && (at === 'carrier' ? ship() : ways()));
  Object.defineProperty(L, 'can', { get: () => able('land') || able('carrier') });

  // ---- the offer
  // { why: 'mission' or 'free', at: 'carrier' or 'land', onDone(result), seconds }. (Without `at` a mission means the airfield, and free
  // flight whichever is nearer.) True when the button is up (and then onDone is called once, whatever
  // he does: he lands, wrecks it, presses Not now, or lets `seconds` go by); false, and nothing called, when there is no landing to be had.
  L.offer = (w = {}) => {
    const mission = w.why !== 'free', at = w.at ?? (mission ? 'land' : nearest());
    if (!able(at)) return false;
    L.offered = { at, why: mission ? 'mission' : 'free', onDone: w.onDone ?? null, left: w.seconds ?? (mission ? 10 : Infinity) };
    hold = holdNo = 0; armed = false;
    if (ui.no) ui.no.hidden = !mission;
    if (ui.land) ui.land.hidden = false;
    return true;
  };
  // taken away again (a new wave, the end of the flight); a mission that asked is told
  L.withdraw = (w = 'gone') => {
    const f = L.offered; if (!f) return;
    L.offered = null; if (ui.land) ui.land.hidden = true;
    if (w !== 'end') try { f.onDone?.({ landed: false, why: w, pay: 0, marks: null }); } catch (e) { console.error(e); }
  };
  const hands = () => { const pad = o.controls?.pad, keys = !pad && typeof matchMedia === 'function' && !matchMedia('(pointer:coarse)').matches; return pad ? 'pad' : keys ? 'keys' : 'touch'; };

  // ---- begin, and end
  L.begin = () => {
    const f = L.offered, at = f?.at ?? nearest(), W = able(at) && place(at), aboard = at === 'carrier';
    if (!W) { L.withdraw('none'); return false; }
    try {
      const st = stance(jet.model.anchors.gear);
      if (!st) return false; st.tail = tailRoom(jet.model);
      done = f?.onDone ?? null; why = f?.why ?? 'free';
      L.offered = null; if (ui.land) ui.land.hidden = true;
      size = jet.model.size?.span > 1 ? jet.model.size : size; wheels = jet.model.anchors.gear;
      kept = keep(flight);
      if (aboard) ship().age = 0;                 // (she stays where she is: a reset clears away only what an earlier flight left; the one at the end of this flight does)
      if (why === 'mission') combat.reset();      // (the mission is over and its marks are given: whatever is left in the sky is left behind)
      if (aboard) ship().age = 1;
      else { for (const m of combat.missiles) if (m.alive) combat._end?.(m); }
      L.run = new (aboard ? DeckApproach : Approach)({ way: W, stance: st, level: combat.level?.id, stall: flight.stallSpeed, heightAt: S()?.heightAt, side: Math.random() < 0.5 ? 1 : -1 });
      if (aboard) ship().glide = SHIP.slope;      // (what her own lamps show him)
      L.on = true; L.result = null; over = 0; shot = 0; tip = ''; taped = false; hold = holdNo = 0; armed = false; padWas = true;
      stand();
      L.run.pose(flight);
      jet.inputs?.gearNow?.(1);
      if (why === 'free') fence ??= shut();
      body()?.classList.add('landing');
      if (ui.bar) ui.bar.hidden = false; if (ui.card) ui.card.hidden = true;
      cut();
      sound.setMood?.('home');
      if (aboard) sound.say?.('trapClear', { who: 'awacs', text: 'Ember One, Morrow has you in sight. Hook down. The deck is yours.', pri: 1, ttl: 3, every: 20 });
      else sound.say?.('landClear', { who: 'awacs', text: 'Ember One, runway\'s all yours. Bring it in.', pri: 1, ttl: 3, every: 20 });
      emit('landing:begin', { why, at });
      return true;
    } catch (e) { console.error('No landing:', e); stop('error'); return false; }
  };
  // the outside cameras draw the whole aircraft: whatever view he flies in is put away for them, and given back
  let view = null;
  const outside = () => { if (o.rig && o.rig.mode !== 'chase') { view ??= o.rig.mode; o.rig.mode = 'chase'; } };
  const cut = () => { world.reset = true; if (o.rig) o.rig.started = false; L.cuts = (L.cuts ?? 0) + 1; };
  // the three rings, on the way down
  function stand() {
    const A = L.run, W = A.way, G = A.geo, tan = Math.tan(G.slope);
    if (!rings && jet.scene) { rings = new RINGS(); jet.scene.add(rings.mesh); }
    if (!rings) return;
    const gates = G.rings.map((d, i) => { const u = W.aim - d; return [W.x + W.dx * u, W.y + d * tan + 2, W.z + W.dz * u, G.ringR[i]]; });
    L.course = { gates, start: { x: W.x + W.dx * (W.aim - G.out), y: 0, z: W.z + W.dz * (W.aim - G.out) }, radius: 60 };
    rings.show(L.course, flight.pos, A.ring);
  }
  // the weapons' buttons do nothing on the way in (whoever added them)
  function shut() {
    const C = o.controls; if (!C?.on) return true;
    for (const k of ['missile', 'flare', 'target', 'weapon', 'swap', 'pick', 'attack', 'cover', 'order']) { const fn = C.on[k]; if (typeof fn === 'function') C.on[k] = (a, b) => { if (!L.on) fn(a, b); }; }
    return true;
  }
  function stop(w) {
    if (!L.on && !kept) return;
    const A = L.run, fn = done, ok = w === 'landed';
    L.on = false; done = null;
    rings?.hide();
    try { if (kept) giveBack(flight, kept); } catch (e) { console.error(e); }
    if (view && o.rig) o.rig.mode = view; view = null;
    kept = null; flight.gear = 0; flight.hook = 0; flight.squat = flight.bar = flight.fold = 0; if (A?.deck) A.way.ship.hold?.(-1); jet.inputs?.gearNow?.(0); flight.shift.set(0, 0, 0);
    combat.player.dead = false;
    body()?.classList.remove('landing', 'rolling', 'wreck');
    if (ui.bar) ui.bar.hidden = true; if (ui.card) ui.card.hidden = true;
    sound.setMood?.(null);
    cut();
    const r = L.result ?? { landed: false, why: w, pay: 0, marks: null, rounds: A?.gos ?? 0 };
    emit('landing:end', r);
    if (w === 'end') return;                     // (the flight was ended from the pause menu: whoever asked has been told by that)
    if (why === 'free' && ok) { try { fn?.(r); } catch (e) { console.error(e); } game.end?.(); return; }
    if (why === 'free') { combat.waveTimer = Math.max(combat.waveTimer ?? 0, 4); combat.player.invuln = Math.max(combat.player.invuln, 4); game.toast?.(w === 'crash' ? 'That one doesn\'t count. Back in the sky' : 'Back in the sky', 'info'); }
    try { fn?.(r); } catch (e) { console.error(e); }
  }
  L.stop = stop;
  L.round = () => { if (!L.on || (L.run.phase !== 'air' && L.run.phase !== 'bolt')) return; L.run.goRound(); taped = false; tip = 'Round again'; L.run.pose(flight); stand(); cut(); game.toast?.('Going round again', 'info'); };
  L.leave = () => { if (L.on && L.run.phase === 'air') stop('left'); };

  // ---- one frame, in place of flight.update()
  L.step = (dt, input) => {
    if (!L.on) return false;
    try {
      const A = L.run, I = L.input;
      combat.now += dt; combat.tracers?.update(dt); combat._debris?.(dt); combat._particles?.(dt);
      coverStep(combat, dt, L.run);          // (the wingman overhead: wingman.js)
      I.boost = input.boost; I.brake = input.brake; I.x = input.x; I.y = input.y;
      if (A.phase === 'air') buttons(dt, input);
      if (!L.on) return true;
      const news = A.step(dt, input.x, input.y * (flight.invert ? -1 : 1), input.boost, input.brake, input.yaw);
      A.pose(flight);
      if (A.deck) holdWire(A);
      const rec = A.phase !== 'crash' && (A.phase !== 'air' || (A.dist < (A.deck ? 700 : 950) && A.dist > -900));      // (the last kilometre and the roll-out are written down for the replay: not all of it, or there would be no room for the fight)
      if (rec) emit('landing:rec', dt, !taped);
      taped = rec;
      if (news) told(news);
      if (A.phase === 'roll' && !A.deck && A.since < 0.45) { trail += dt; if (trail > 0.034) { trail = 0; tyreTrail(combat, flight, wheels, 1 - A.since / 0.45); } }
      if (A.phase === 'crash') { if (A.since > 2.6) stop('crash'); A.since += dt; }
      else if (A.phase === 'done') { over += dt; if (over > 1.6) stop('landed'); }
      if (A.phase === 'roll' || A.phase === 'done') { if (A.since > 1.8 && pressed()) stop('landed'); }
    } catch (e) { console.error('The landing failed:', e); stop('error'); }
    return true;
  };
  // Triangle held goes round again, Circle held leaves it (a press alone does nothing: both are fighting buttons)
  function buttons(dt, input) {
    let circle = false;
    try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p?.connected) { circle = !!p.buttons[1]?.pressed; break; } } catch (e) { /* no controllers here */ }
    if (!input.targetHold && !circle) armed = true;      // (the hold that asked for the landing must be let go first)
    hold = armed && input.targetHold ? hold + dt : 0; holdNo = armed && circle ? holdNo + dt : 0;
    if (hold > 0.4) { hold = 0; armed = false; L.round(); } else if (holdNo > 0.7) { holdNo = 0; L.leave(); }
  }
  let trail = 0;
  function pressed() {
    let down = false;
    try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p) for (const b of p.buttons) if (b?.pressed) { down = true; break; } } catch (e) { return false; }
    const was = padWas; padWas = down;
    return down && !was;
  }
  const tyres = (hard = 1) => {
    if (!sound.play?.('tyres', { pos: flight.pos, gain: 0.7 + 0.3 * hard, ref: 300 })) { sound.beep?.(1500, 0.1, 0.05 * hard, 'sawtooth', 0, 0.55); sound.beep?.(1900, 0.08, 0.035 * hard, 'sawtooth', 0.04, 0.6); sound.beep?.(74, 0.2, 0.22 * hard, 'sine', 0, 0.6); }
  };
  const smoke = (front, k = 1) => wheelSmoke(combat, flight, wheels, front, k);
  // a word from the tower once the nose is down
  const home = m => { const fine = m?.total >= 0.6 * LAND.pay; if (L.run.deck) sound.say?.(fine ? 'trapHome' : 'trapDown', { who: 'awacs', text: fine ? 'Good wire. Welcome aboard, Ember One.' : 'You\'re on board, Ember One. That\'ll do.', pri: 1, ttl: 2, every: 20 }); else sound.say?.(fine ? 'landHome' : 'landDown', { who: 'awacs', text: fine ? 'Welcome home, Ember One.' : 'You\'re down, Ember One. That\'ll do.', pri: 1, ttl: 2, every: 20 }); };
  function told(news) {
    const A = L.run;
    if (news === 'ring') { sound.play?.('gate'); rings?.show(L.course, flight.pos, A.ring); }
    else if (news === 'bounce') { tyres(1); smoke(false, 1.2); emit('landing:wheels', -1.2, false); o.haptics?.pulse?.(0.8, 0.5, 160); tip = A.said === 'grass' ? 'That was the grass' : 'Too hard. Try again'; }
    else if (news === 'late') { L.round(); tip = 'Too far. Round again'; }
    else if (news === 'wire') {          // the hook has it
      if (!sound.play?.('trap', { pos: flight.pos, ref: 300 })) sound.beep?.(58, 0.6, 0.3, 'sawtooth', 0, 0.5);
      o.haptics?.pulse?.(1, 0.7, 420); emit('landing:wire', A.wire + 1);
    } else if (news === 'bolter') {
      const down = A.touched; tip = '';
      if (down) { tyres(0.8); smoke(false, 0.8); emit('landing:wheels', -0.8, false); o.haptics?.pulse?.(0.6, 0.4, 140); }
      sound.play?.('burner', { gain: 0.9 });
      sound.say?.('trapMissed', { who: 'awacs', text: 'Missed the wires. Full power, go around again.', pri: 2, ttl: 2, every: 8 });
    } else if (news === 'nose' && A.deck) { if (!sound.play?.('deckClunk', { pos: flight.pos, gain: 0.7, ref: 300 })) tyres(0.4); smoke(true, 0.6); emit('landing:wheels', 0.6, true); }
    else if (news === 'nose') { home(A.marks); tyres(0.5); smoke(true, 0.7); emit('landing:wheels', 0.7, true); o.haptics?.pulse?.(0.25, 0.2, 90); }
    else if (news === 'stopped') home(A.marks);
    else if (news === 'touch') {
      const m = A.marks; tyres(1); smoke(false); emit('landing:wheels', 1, false); o.haptics?.pulse?.(0.25 + 0.09 * m.sink, 0.35, 140);
      const pay = m.total;
      L.result = { landed: true, why: 'landed', pay, marks: m, rounds: A.gos, bounces: A.bounces, mode: why, at: A.deck ? 'carrier' : 'land' };
      game.progress?.earn?.(pay, 'landing');
      rings?.hide(); body()?.classList.add('rolling'); if (ui.bar) ui.bar.hidden = true;
      shot = 1; near = lookFrom(S()?.base, A.way.dx, A.way.dz, game.atmo?.sunDir); outside(); cut();
      if (ui.card) {
        put(ui.head, m.name); put(ui.pay, `+${pay}`);
        put(ui.rows, `Speed ${m.speed} · Line ${m.line} · ${m.wire ? `Wire ${m.wire}: ` : 'Softness '}${m.soft}${m.less ? ` · Second tries −${m.less}` : ''}`);
        ui.card.hidden = false;
      }
      sound.play?.('card'); emit('landing:touch', L.result);
    } else if (news === 'crash') {
      const sea = A.why === 'sea';            // (the stern of a ship is no hill: it burns and falls into the water behind her)
      combat.player.dead = true; combat.groundBlast?.(HERE.copy(flight.pos), 1.1, sea);
      body()?.classList.add('wreck'); rings?.hide(); if (ui.bar) ui.bar.hidden = true;
      o.haptics?.pulse?.(1, 1, 500); shot = 9; near = 1; outside(); cut();
      game.toast?.(why === 'mission' ? 'The jet is lost. The mission still counts' : 'That was the jet', 'bad');
    }
  }

  // ---- the cameras. On the way in it is the player's own view; from the touch on, the runway's edge.
  L.look = (camera, aspect = 2) => {
    if (!L.on) return;
    if (!shot) {          // his own view; from behind the aircraft it stands a little higher, so that the runway (and more so the small deck) is over the aircraft and not hidden by it
      if (o.rig?.mode === 'chase' && L.run.phase !== 'crash') { camera.position.y += (L.run.deck ? 5.2 : 3) * (aspect < 1 ? 0.75 : 1); camera.updateMatrixWorld(); }
      return;
    }
    outside();
    const A = L.run, W = A.way, f = flight, tall = clamp(1 / Math.min(1, aspect / 1.5), 1, 1.9);
    const spot = (u, v, h) => camera.position.set(W.x + W.dx * u + W.rx * v, W.y + h, W.z + W.dz * u + W.rz * v);
    let fov = 40;
    if (A.deck && shot !== 9) { const n = trapLook(A, f, camera, aspect, size, tall); if (n !== shot) { shot = n; cut(); } return; }
    if (shot === 9) { spot(A.u - 85, A.v + 38, Math.max(A.h, 0) + 17); AT.copy(HERE); fov = 52; }
    else if (shot === 1 && A.since < 3) {
      // beside the wheels, keeping most of its pace: the smoke, and the nose coming down
      // (upright it stands further off, so that the aircraft is whole from nose to tail)
      const t = A.since, side = Math.max(size.span * 0.5 + size.length * 0.75 + 5, size.length * 1.6 / (2 * Math.tan(Math.min(82, 36 * tall) * DEG / 2) * aspect));
      spot(A.u + size.length * (0.75 - 0.38 * t), A.v * 0.4 + near * side, 1.05); AT.copy(f.pos); AT.y -= 0.7; fov = 36;
      looked = 0;
    } else if (A.since > 6.2) {
      // and still, in the grass on the far side from the hangars, a little beyond where it comes to a walk: it rolls up to us with the hangars
      // and the tower beyond it (round 13; the place is worked out once, and stays)
      if (looked < 2) { looked = 2; cut(); rest = A.u + A.toWalk(); }
      const v = lookFrom(S()?.base, W.dx, W.dz) * 28, big = Math.max(size.length, size.span);
      spot(rest + 20 + big * 0.9, v, 0.95); AT.copy(f.pos); AT.y += 0.4;
      fov = clamp(2 * Math.atan(big * 1.1 / (0.9 * Math.max(0.2, aspect) * camera.position.distanceTo(AT))) / DEG, 6, 80) / tall;
    } else {
      // then from ahead of it, low and a little to that side, giving ground more slowly than it comes on: the whole runway and the sea are behind it
      if (!looked) { looked = 1; cut(); }
      const t = A.since - 3, big = Math.max(size.length, size.span), d = big * 0.55 + big * (0.9 + 1.7 * Math.exp(-t / 3.2)) * (0.7 + 0.3 * tall);
      spot(A.u + d, A.v * 0.5 + near * (big * 0.42 + 2 + 0.25 * t), 1.1); AT.copy(f.pos); AT.y -= 0.3;
      fov = clamp(2 * Math.atan(big * Math.max(0.42, 0.62 / aspect) / Math.max(8, d - big * 0.2)) / DEG, 14, 78) / tall;
    }
    fov = clamp(fov * tall, 6, 82);
    if (shot !== 9) { const t = A.since, hand = 0.003 * camera.position.distanceTo(AT) * Math.min(1, fov * DEG); AT.y += hand * (Math.sin(1.7 * t) + 0.5 * Math.sin(2.9 * t + 1.3)); }      // (held by a hand, as in the take-off film)
    camera.up.set(0, 1, 0); camera.lookAt(AT);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  };

  // ---- the display on the way in, drawn in place of the fight's: the runway, two signs, and a word when one is needed
  L.draw = (hud, camera) => {
    const A = L.run, g = hud.g, W = A.way;
    hud.clear();
    if (A.phase !== 'air' || body()?.classList.contains('clean')) return;
    hud.inked = true; hud.halo = false; hud.edge = true;
    g.setTransform(hud.dpr, 0, 0, hud.dpr, 0, 0); g.lineWidth = 1.5; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = hud.w, h = hud.h, tall = h > w, d = A.dist;
    // the runway's outline, and how far off it is
    const at = (u, v, out) => { P.set(W.x + W.dx * u + W.rx * v, W.y, W.z + W.dz * u + W.rz * v); const p = hud._project(P, camera); out.x = p.x; out.y = p.y; return p.front; };
    if (d > (A.deck ? 150 : 260)) {
      const a = at(-W.half, -A.half, C0), b = at(-W.half, A.half, C1), c = at(W.half, A.half, C2), e = at(W.half, -A.half, C3);
      if (a && b && c && e) {
        g.globalAlpha = 0.85; g.strokeStyle = AMBER; g.beginPath(); g.moveTo(C0.x, C0.y); g.lineTo(C1.x, C1.y); g.lineTo(C2.x, C2.y); g.lineTo(C3.x, C3.y); g.closePath(); hud._stroke();
        g.globalAlpha = 1; g.font = FONT; g.fillStyle = INK; if (C2.y > 30 && C2.y < h * 0.8) hud._text(`${(d / 1000).toFixed(1)} km`, (C2.x + C3.x) / 2, Math.min(C2.y, C3.y) - 24);
      }
    }
    // where it is going: the very place the wheels would meet the ground
    const down = -Math.sin(A.gam), reach = down > 0.001 ? Math.min(4000, Math.max(0, A.h) / down) : 4000;
    HERE.copy(flight.pos).addScaledVector(flight.path, Math.max(40, reach)); if (reach < 4000) HERE.y = Math.max(W.y, HERE.y - A.stance.clear(A.pitch)); const p = hud._project(HERE, camera);
    if (p.on) hud._bird(p.x, p.y, d < 260 && !A.deck ? Math.max(0.35, d / 274) : 0.95, INK);      // (over the start it steps back: by then he looks at the runway itself)
    // the two signs: height on the right, speed on the left
    let cy = h * (tall ? 0.36 : 0.44); const dx = tall ? w * 0.38 : Math.min(152, w * 0.2), off = A.off, fast = A.spd - A.ref;
    const high = A.h > (A.deck ? 3 : 14) && d > 0;
    if (A.deck) {
      // the ship's own way of saying it: a ball of light between green lamps, on the left of her deck
      if (high) {
        const seen = at(W.wires[1] - W.half, -A.half - 12, C0), x = clamp(seen ? C0.x - 54 : w / 2 - dx, tall ? 52 : 90, w / 2 - (tall ? 62 : 74)), y = clamp(seen ? C0.y : cy, h * 0.24, Math.min(h * 0.5, h - 188));      // (its word stays clear of the stick and of his own wings)
        ball(hud, x, y, clamp(off / 1.5, -1, 1), off > 0.5 ? 'Too high' : off < -0.5 ? 'Too low' : 'On the path', Math.abs(off) <= 0.5);
        cy = y;
      }
    } else if (high) sign(hud, w / 2 + dx, cy, clamp(off / 1.6, -1, 1), off > 0.55 ? 'Too high' : off < -0.55 ? 'Too low' : 'On the path', Math.abs(off) <= 0.55, 1);
    sign(hud, w / 2 + (A.deck ? dx : -dx), cy, clamp(fast / 26, -1, 1), fast > 7 ? 'Too fast' : fast < -7 ? 'Too slow' : 'Good speed', Math.abs(fast) <= 7, A.deck ? 1 : -1);
    // one line of help, in the sky over the far end: never on the runway or on his own aircraft
    const wide = A.v / (A.half * 0.8), say = A.deck && d < 900 && A.since > 6 ? (off < -1.3 ? 'Power, nose up' : wide > 1 ? 'Come left' : wide < -1 ? 'Come right' : off < -0.7 ? 'Nose up' : off > 1.1 ? 'Nose down' : fast < -12 ? 'More throttle' : d < 330 ? 'Keep it coming' : '') : A.h < 16 && d < 420 ? (A.gam < flare(A.h) - 0.5 * DEG ? 'Ease it up' : 'Hold it there') : A.since < 6 ? tip || 'Fly the rings' : fast < -12 ? 'More throttle' : off < -1.5 ? 'Nose up' : off > 1.7 ? 'Nose down' : '';
    if (say) { g.font = BIG; g.fillStyle = AMBER; hud._text(say, w / 2, h * (tall ? 0.36 : 0.27)); }
  };
  // five marks one over the other and a pointer beside them: in the middle is right
  function sign(hud, x, y, k, word, good, side) {
    const g = hud.g, H = 40;
    g.strokeStyle = INK; g.globalAlpha = 0.8; g.beginPath();
    for (let i = -2; i <= 2; i++) { const l = i ? 5 : 10; g.moveTo(x - l, y + i * H / 2); g.lineTo(x + l, y + i * H / 2); }
    hud._stroke(); g.globalAlpha = 1;
    const col = good ? INK : Math.abs(k) >= 1 ? RED : AMBER, py = y - k * H, q = x - side * 15;
    g.fillStyle = col; g.strokeStyle = 'rgba(8,12,18,0.5)'; g.beginPath(); g.moveTo(q, py - 6); g.lineTo(q + side * 10, py); g.lineTo(q, py + 6); g.closePath(); g.stroke(); g.fill();
    g.font = FONT; hud._text(word, x, y + H + 15);
  }

  // the ball: green lamps to either side of the middle, and the light that stands over or under them; red when he is too low
  function ball(hud, x, y, k, word, good) {
    const g = hud.g, H = 34, py = y - k * H;
    g.fillStyle = 'rgba(8,12,18,0.42)'; g.fillRect(x - 8, y - H - 9, 16, 2 * H + 18);
    g.fillStyle = '#58f0a0'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.fillRect(x + s * (15 + i * 9) - 3, y - 2.5, 6, 5);
    g.fillStyle = k <= -0.5 ? RED : AMBER; g.beginPath(); g.arc(x, py, 7, 0, 6.2832); g.fill(); g.strokeStyle = 'rgba(8,12,18,0.6)'; g.stroke();
    g.font = FONT; g.fillStyle = good ? INK : k <= -0.5 ? RED : AMBER; hud._text(word, x, y + H + 21);
  }

  // ---- the page and the news
  const hush = e => { e.preventDefault?.(); e.stopPropagation?.(); };
  ui.go?.addEventListener('click', e => { hush(e); sound.click?.(); L.begin(); });
  ui.no?.addEventListener('click', e => { hush(e); sound.click?.(); L.withdraw('no'); });
  ui.round?.addEventListener('click', e => { hush(e); L.round(); });
  ui.skip?.addEventListener('click', e => { hush(e); sound.click?.(); L.leave(); });
  globalThis.addEventListener?.('keydown', e => {
    if (e.repeat || game.paused) return;
    if (e.code === 'KeyL') { if (L.on) L.round(); else if (L.offered) L.begin(); }
    else if (e.code === 'KeyK') { if (L.on) L.leave(); else if (L.offered?.why === 'mission') L.withdraw('no'); }
    if (L.on && (L.run.phase === 'roll' || L.run.phase === 'done') && L.run.since > 1.8) stop('landed');
  });
  globalThis.addEventListener?.('pointerdown', e => { if (L.on && !game.paused && (L.run.phase === 'roll' || L.run.phase === 'done') && L.run.since > 1.8 && !e.target?.closest?.('.tools')) stop('landed'); });
  // ---- the ship's side of a flight: her catapult for the film, and in free flight she is put out there when it is to begin on her
  const film = game.takeoff;
  if (film) {
    film.deck = launch;
    film.onStep = (f, dt) => {
      const t = f.t, now = at => t >= at && t - dt < at;
      if (now((film.plan?.go ?? CAT.go) - CAT.go + CAT.down)) sound.play?.('deckClunk', { gain: 0.8, pos: flight.pos, ref: 300 });
      if (now(film.plan?.go ?? CAT.go)) { if (!sound.play?.('catapult', { pos: flight.pos, ref: 400 })) sound.beep?.(70, 1.2, 0.25, 'sawtooth', 0, 1.8); o.haptics?.pulse?.(0.9, 0.7, 2000); }
      if (now((film.plan?.go ?? CAT.go) + CAT.stroke)) o.haptics?.pulse?.(0.7, 0.3, 160);
    };
  }
  let mine = false;
  on('begin', () => {
    mine = false;
    if (game.mode !== 'free' || !game.carrier || !(game.params?.get?.('carrier') === '1' || film?.ship)) return;
    try {
      const at = berth(flight.pos, flight.heading, S()?.heightAt);
      if (!at) return;
      game.carrier.place({ x: at.x, z: at.z, heading: at.heading, speed: 9 }); mine = true;
      if (film) film.from = 'carrier';
    } catch (e) { console.error('No ship:', e); }
  });
  // free flight: offered when a wave is done, and near the airfield whenever nobody else is up
  on('clear', () => { if (game.mode === 'free' && !L.offered && L.offer({ why: 'free' })) combat.waveTimer = Math.max(combat.waveTimer ?? 0, 8); });
  on('wave', () => { if (L.offered?.why === 'free') L.withdraw('gone'); });
  let clock = 0;
  on('tick', (dt, input) => {
    const f = L.offered;
    if ((clock += dt) > 1) {
      clock = 0;
      if (mine && ship()?.speed > 0) { const s = ship(), d = 2600; if (S()?.heightAt?.(s.pos.x - Math.sin(s.heading) * d, s.pos.z - Math.cos(s.heading) * d) > 0.5) { s.speed = 0; s.vel?.set(0, 0, 0); } }      // (land ahead of her: she lies still)
      const at = !f && game.mode === 'free' && combat.alive === 0 && !combat.enabled ? nearest() : null;
      if (at && flight.pos.y < 2600 && far(at) < 8000) { L.offer({ why: 'free', at }); if (L.offered) L.offered.near = true; }
      else if (f?.near && far(f.at) > 9500) L.withdraw('gone');
    }
    if (!f) return;
    if (combat.player.dead) { L.withdraw('gone'); return; }
    if (f.why === 'free' && !f.near && combat.alive > 0) { L.withdraw('gone'); return; }
    const u = hands(), pot = f.why === 'free' ? combat.calls?.landing ?? '' : ''; put(ui.sub, pot && u === 'pad' ? `Hold Triangle · ${pot}` : pot ? pot : u === 'pad' ? 'Hold Triangle' : u === 'keys' ? 'L key' : f.at === 'carrier' ? 'On the Morrow' : f.why === 'free' ? 'Ends the flight' : 'Fly it home'); if (f.why === 'mission') put(ui.no, u === 'pad' ? 'Not now · hold Circle' : 'Not now');
    // (held for a good half second: Triangle is also the look at a target, and there is none now)
    let circle = false;
    if (f.why === 'mission') try { for (const p of globalThis.navigator?.getGamepads?.() ?? []) if (p?.connected) { circle = !!p.buttons[1]?.pressed; break; } } catch (e) { /* no controllers here */ }
    if (!input?.targetHold && !circle) armed = true;
    hold = armed && input?.targetHold ? hold + dt : 0; holdNo = armed && circle ? holdNo + dt : 0;
    if (hold > 0.35) { hold = 0; armed = false; L.begin(); return; }
    if (holdNo > 0.6 || (f.left -= dt) <= 0) L.withdraw('no');
  });
  on('begin', () => { L.withdraw('end'); });
  // a medal won by the landing itself: on its card, for the notices are off the picture meanwhile
  on('medal', m => { if (L.on && ui.card && !ui.card.hidden && m?.name) put(ui.rows, ui.rows.textContent + (ui.rows.textContent.includes('\n') ? ', ' : '\nMedal: ') + m.name); });
  on('end', () => { L.withdraw('end'); if (L.on || kept) stop('end'); });
  on('camera', camera => { if (L.on) try { L.look(camera, world.width / world.height); } catch (e) { console.error(e); stop('error'); } });
  on('frame', () => { if (L.on) { try { L.draw(o.hud, o.camera); } catch (e) { console.error(e); } inked = true; } else if (inked) { inked = false; if (!game.started) o.hud?.clear(); } });
  return L;
}
const C0 = { x: 0, y: 0 }, C1 = { x: 0, y: 0 }, C2 = { x: 0, y: 0 }, C3 = { x: 0, y: 0 };
