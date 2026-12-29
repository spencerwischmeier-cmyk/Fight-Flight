// Nine aircraft, nine characters: takes every entry in the table (src/airframes.js) through the real flying
// (src/flight.js, as it stands in this copy) and holds the table to what the owner was told about each one.
// It tests what an aircraft DOES (it climbs, turns, loops, holds level flight; which is fastest, which turns
// tightest), never an exact figure: the flying part is free to change how the numbers are felt.
// usage: node tools/hangarnumberstest.node.mjs [id]      (plain Node, no browser; names any aircraft that fails)
import { Flight, CRUISE, STALL } from '../src/flight.js';
import { AIRFRAMES, SHOP, airframeById, bars, handling, carries, fighting, power } from '../src/airframes.js';

const DEG = Math.PI / 180, dt = 1 / 60;
const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const only = process.argv[2] ?? null;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const finite = f => [f.pos.x, f.pos.y, f.pos.z, f.quat.x, f.quat.y, f.quat.z, f.quat.w, f.speed].every(Number.isFinite) && Math.abs(f.quat.length() - 1) < 1e-3;

// an aircraft in the air at cruise, level, at 3,000 m, on Standard or Expert controls
function start(a, assist = true, o = {}) {
  const f = new Flight({ pitch: 0 });
  f.assist = assist; Object.assign(f, o); f._sync();
  f.setAirframe(a.fly);
  return f;
}
// fly it for so many seconds; `input` is the controls, or a function of (time, flight) giving them. Says what
// happened on the way: did it ever stall, were the numbers ever bad, the least speed and height.
function fly(f, secs, input, each) {
  const inp = { ...base }, seen = { stalled: false, bad: 0, minV: Infinity, minY: Infinity, maxY: -Infinity };
  for (let i = 0; i < secs * 60; i++) {
    Object.assign(inp, base, typeof input === 'function' ? input(i * dt, f) : input);
    f.update(dt, inp);
    if (f.stalled) seen.stalled = true;
    if (!finite(f)) seen.bad++;
    seen.minV = Math.min(seen.minV, f.speed); seen.minY = Math.min(seen.minY, f.pos.y); seen.maxY = Math.max(seen.maxY, f.pos.y);
    each?.(i * dt, f);
  }
  return seen;
}

// ---- what every aircraft must be able to do, whatever its numbers
const flown = {};                                // what each did, for the comparisons further down
for (const a of AIRFRAMES) {
  if (only && a.id !== only) continue;
  const why = [], r = flown[a.id] = {};

  // 1. hands off at cruise: it flies on, level, for half a minute
  {
    const f = start(a), y0 = f.pos.y, s = fly(f, 30, {});
    r.cruise = f.speed;
    if (s.stalled || s.bad || Math.abs(f.pos.y - y0) > 150 || Math.abs(f.pitch) > 4 * DEG || Math.abs(f.bank) > 4 * DEG || f.speed < STALL * 1.6)
      why.push(`does not hold level flight at cruise (height ${Math.round(f.pos.y - y0)} m, ${Math.round(f.speed)} m/s${s.stalled ? ', stalled' : ''})`);
  }
  // 2. it climbs: nose held 25 degrees up with the throttle open, for twenty seconds
  {
    const f = start(a), y0 = f.pos.y;
    const s = fly(f, 20, (t, f) => ({ y: clamp((25 * DEG - f.pitch) * 4, -1, 1), boost: 1 }));
    r.climb = (f.pos.y - y0) / 20;
    if (s.stalled || s.bad || r.climb < 60 || f.speed < STALL * 1.5) why.push(`does not climb (${Math.round(r.climb)} m/s up, ${Math.round(f.speed)} m/s at the end${s.stalled ? ', stalled' : ''})`);
  }
  // 3. it turns: stick hard over for fifteen seconds comes round more than half a circle, without stalling or
  //    falling out of the sky. Tried with the throttle shut, half open and open: a held turn may cost speed, and a
  //    pilot holds what throttle the aircraft needs; one that cannot do it at any throttle cannot be flown.
  {
    const held = [];
    for (const boost of [0, 0.5, 1]) {
      const f = start(a), h0 = f.heading, y0 = f.pos.y;
      let turned = 0, last = h0, at3 = 0;
      const s = fly(f, 15, { x: 1, boost }, (t, f) => { turned += Math.abs(wrap(f.heading - last)); last = f.heading; if (Math.abs(t - 3) < dt / 2) at3 = turned; });
      if (!boost) { r.turn3 = at3 / DEG; r.turn15 = turned / DEG; r.turnSpeed = f.speed; }      // (the comparisons are made with the throttle shut)
      held.push({ boost, ok: !s.stalled && !s.bad && turned >= 200 * DEG && f.pos.y >= y0 - 400, said: `${Math.round(turned / DEG)} degrees, height ${Math.round(f.pos.y - y0)} m${s.stalled ? ', stalled' : ''}` });
    }
    r.turnThrottle = held.find(h => h.ok)?.boost ?? null;
    if (r.turnThrottle === null) why.push(`does not turn at any throttle (in 15 s: ${held.map(h => `throttle ${h.boost}: ${h.said}`).join('; ')})`);
  }
  // 4. it loops: stick held right back, throttle open, in both control schemes: the nose goes all the way round,
  //    over the top on its back, and it never stalls. (From cruise with the throttle shut is noted, not required.)
  for (const assist of [true, false]) {
    const f = start(a, assist);
    let swept = 0, last = null, done = null, inverted = false;
    const s = fly(f, 30, { y: 1, boost: 1 }, (t, f) => {
      if (last) swept += Math.acos(clamp(last.dot(f.forward), -1, 1));
      last = (last ?? f.forward.clone()).copy(f.forward);
      if (f.up.y < -0.9) inverted = true;
      if (done === null && swept >= 2 * Math.PI) done = t;
    });
    if (assist) { r.loop = done; r.loopMinV = s.minV; }
    if (done === null || !inverted || s.stalled || s.bad) why.push(`does not loop on ${assist ? 'Standard' : 'Expert'} controls (${done === null ? `only ${Math.round(swept / DEG)} degrees in 30 s` : `${done.toFixed(1)} s`}${s.stalled ? ', stalled' : ''}${inverted ? '' : ', never on its back'})`);
  }
  {
    const f = start(a);
    let swept = 0, last = null, done = null;
    const s = fly(f, 30, { y: 1 }, (t, f) => { if (last) swept += Math.acos(clamp(last.dot(f.forward), -1, 1)); last = (last ?? f.forward.clone()).copy(f.forward); if (done === null && swept >= 2 * Math.PI) done = t; });
    r.dryLoop = done !== null && !s.stalled;
  }
  // 5. flat out: what it reaches with the throttle held, and how quickly it gathers speed
  {
    const f = start(a);
    fly(f, 2, { boost: 1 }); r.gain = f.speed - CRUISE;          // "off the mark": the first two seconds of an open throttle
    fly(f, 45, { boost: 1 }); r.top = f.speed;
    if (r.top < CRUISE + 20) why.push(`has nothing over cruise (${Math.round(r.top)} m/s flat out)`);
  }
  // 6. it rolls (Expert): stick hard over for half a second
  {
    const f = start(a, false);
    fly(f, 0.5, { x: 1 });
    r.roll = Math.abs(f.bank) / DEG;
    if (r.roll < 30) why.push(`hardly rolls (${Math.round(r.roll)} degrees in half a second)`);
  }
  // (and the circle it flies with the brake held out and the stick hard over, metres across: what jets that steer are for)
  {
    const f = start(a); let last = 0, w = 0, v = 0, n = 0;
    fly(f, 8, { brake: 1 }); last = f.heading;
    fly(f, 6, { x: 1, brake: 1 }, (t, f) => { const d = Math.abs(wrap(f.heading - last)); last = f.heading; if (t > 3) { w += d; v += f.speed; n++; } });
    r.circle = 2 * v * dt / w;
  }
  // 7. the air brake slows it, and it gets out of a stall by itself. (Whether the brake held right down stalls an
  //    aircraft that needs its speed is the flying's own business: here it only has to slow, with sound numbers.)
  {
    const f = start(a), s = fly(f, 12, { brake: 1 });
    if (s.bad || s.minV > CRUISE - 60) why.push(`the air brake does not slow it (never under ${Math.round(s.minV)} m/s in 12 s)`);
    const g = start(a, true, { speed: STALL * 0.7 }); g.speed = STALL * 0.7;
    fly(g, 25, {});
    if (g.stalled || g.speed < STALL * 1.4) why.push(`does not come out of a stall by itself (${Math.round(g.speed)} m/s after 25 s)`);
  }
  // 8. two minutes of random stick, throttle, brake and high-G turns: no bad numbers, never out of bounds
  {
    const f = start(a);
    let seed = 7 + a.id.length * 31 + a.id.charCodeAt(0), inp = { ...base }, bad = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120 * 60; i++) {
      if (i % 40 === 0) inp = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.3 ? 1 : 0, level: rnd() < 0.05, highG: rnd() < 0.2 };
      f.update(dt, inp);
      if (!finite(f) || f.pos.y < 0 || f.pos.y > 20000 || f.speed < 30 || f.speed > 1000) bad++;      // (wide limits: where the floor, the ceiling and the slowest speed sit is the flying's to say)
    }
    if (bad) why.push(`${bad} bad frames in two minutes of random flying`);
  }
  check(`${a.id} ${a.name}: holds level flight, climbs, turns, loops, slows, recovers`, why.length === 0,
    why.length ? why.join('; ') : `flat out ${Math.round(r.top)} m/s, climbs ${Math.round(r.climb)} m/s, ${Math.round(r.turn3)} degrees in 3 s${r.turnThrottle ? ` (a held turn needs throttle ${r.turnThrottle})` : ''}, loop ${r.loop?.toFixed(1)} s${r.dryLoop ? '' : ' (needs the throttle to loop)'}, rolls ${Math.round(r.roll)} degrees in 0.5 s`);
}

// ---- nine characters: the table against what the owner was told, as the aircraft fly
if (!only) {
  const ids = AIRFRAMES.map(a => a.id), by = id => airframeById(id);
  // Round 15: twenty of them. The nine a pilot can have for credits are held to their old characters among themselves (`shop`, with the free
  // one); the eleven that are won (`won`) may go past them at one thing each, never at everything.
  const shop = ids.filter(id => !by(id).prize), won = ids.filter(id => by(id).prize);
  const first = (key, sign = 1, of = shop) => of.reduce((b, id) => (sign * flown[id][key] > sign * flown[b][key] ? id : b), of[0]);
  const firstOf = (fn, sign = 1, of = shop) => of.reduce((b, id) => (sign * fn(by(id)) > sign * fn(by(b)) ? id : b), of[0]);
  const best = (key, sign = 1) => ids.reduce((b, id) => (sign * flown[id][key] > sign * flown[b][key] ? id : b), ids[0]);
  const bestOf = (fn, sign = 1) => ids.reduce((b, id) => (sign * fn(by(id)) > sign * fn(by(b)) ? id : b), ids[0]);
  const alone = (id, key, sign = 1, by = 1.02) => ids.every(o => o === id || sign * flown[id][key] > sign * flown[o][key] * (sign > 0 ? by : 1 / by));
  const clear = (id, key) => shop.every(o => o === id || flown[id][key] > flown[o][key] * 1.02);      // (first among those for sale, by enough to feel)
  const list = key => ids.slice().sort((p, q) => flown[q][key] - flown[p][key]).map(id => `${id} ${Math.round(flown[id][key])}`).join(', ');
  check('nine aircraft or more, each with its own name and kind', AIRFRAMES.length >= 9 && new Set(AIRFRAMES.map(a => a.name)).size === AIRFRAMES.length && new Set(AIRFRAMES.map(a => a.kind)).size === AIRFRAMES.length);
  check('the swing-wing interceptor (vg31) is the fastest that can be bought, clearly, and the dart (hd90) the fastest of all', first('top') === 'vg31' && clear('vg31', 'top') && best('top') === 'hd90' && alone('hd90', 'top'), list('top'));
  check('the forward-swept fighter (fs17) turns tightest, clearly', best('turn3') === 'fs17' && alone('fs17', 'turn3') && best('turn15') === 'fs17', list('turn3'));
  check('the flying-wing striker (bw52) carries the most of all, and turns widest of those for sale', bestOf(a => a.missiles) === 'bw52' && bestOf(a => a.special ?? 1) === 'bw52' && first('turn3', -1) === 'bw52' && first('turn15', -1) === 'bw52', `${by('bw52').missiles} missiles, specials x${by('bw52').special}; ${list('turn3')}`);
  const strike = a => (a.gun ?? 1) * (a.special ?? 1);      // gun and special rounds are what sink ships and break ground targets
  check('the straight-wing attack jet (aj8) is the slowest for sale, the toughest and the best against ships and ground targets of all', first('top', -1) === 'aj8' && bestOf(a => a.armour) === 'aj8' && bestOf(a => a.gun ?? 1) === 'aj8' && bestOf(strike) === 'aj8'
    && shop.every(o => o === 'aj8' || by('aj8').armour >= by(o).armour * 1.1), `armour ${by('aj8').armour}, gun x${by('aj8').gun}, specials x${by('aj8').special}`);
  check('the early swept-wing jet (cj3) is the cheapest to buy and simple: one engine, nothing extreme', SHOP.find(a => a.price > 0).id === 'cj3' && by('cj3').engines === 1 && by('cj3').price <= SHOP.find(a => a.price > 0 && a.id !== 'cj3').price * 0.7
    && ['top', 'thrust', 'turn', 'roll'].every(k => by('cj3').fly[k] >= 0.8 && by('cj3').fly[k] <= 1.1), `${by('cj3').price} credits`);
  check('the twin-boom fighter (tb12) is the lightest for sale and rolls quickest of those, clearly; only the microfighter (lb09) is lighter and quicker', first('roll') === 'tb12' && clear('tb12', 'roll') && firstOf(a => a.fly.mass ?? 1, -1) === 'tb12'
    && ids.filter(o => flown[o].roll > flown.tb12.roll || (by(o).fly.mass ?? 1) < by('tb12').fly.mass).join() === 'lb09', list('roll'));
  check('the first jet is the all-rounder: no number below the standard', Object.values(by('sf26').fly).every(v => v === 1) && by('sf26').armour === 1 && by('sf26').price === 0);
  // (not one of the owner's six, so held loosely: how weight is felt is the flying part's to decide)
  check('the delta (dl9) is quick off the mark: among the three quickest for sale, and quicker than the first jet', shop.filter(o => flown[o].gain > flown.dl9.gain).length <= 2 && flown.dl9.gain > flown.sf26.gain, list('gain'));
  check('the big striker (st44) is the fast heavy: second for speed, second for armour, of those for sale', shop.filter(o => flown[o].top > flown.st44.top).join() === 'vg31' && shop.filter(o => by(o).armour > by('st44').armour).join() === 'aj8');

  // each is worth owning: none is out-done on every count by another that costs no more
  const counts = a => [flown[a.id].top, flown[a.id].gain, flown[a.id].turn3, flown[a.id].roll, a.armour, a.missiles, a.special ?? 1, a.gun ?? 1];
  const beaten = AIRFRAMES.filter(a => AIRFRAMES.some(b => b !== a && b.price <= a.price && counts(b).every((v, i) => v >= counts(a)[i]))).map(a => a.id);
  check('each is worth owning: none is matched or beaten on every count by one that costs no more', beaten.length === 0, beaten.join());
  const over = won.flatMap(p => shop.filter(q => counts(by(p)).every((v, i) => v >= counts(by(q))[i])).map(q => `${p} over ${q}`));
  check('none that is won makes one that is paid for useless: each gives something away to every one of them', over.length === 0, over.join(', '));
  // and each is the best at something a player can feel or count: those for sale among themselves, those that are won among all twenty
  const tops = {};
  const crown = (what, id) => { (tops[id] ??= []).push(what); };
  const J = flown.sf26, both = a => Math.min(flown[a.id].turn3 / J.turn3, flown[a.id].roll / J.roll), laden = a => Math.min(a.armour, a.missiles / 60, a.special ?? 1), wide = a => a.fly.top / (a.fly.stall ?? 1);
  const even = a => counts(a).filter((v, i) => v >= counts(by('sf26'))[i] * 0.985).length;      // (how many of the eight are as good as the first jet's)
  for (const [of, more] of [[shop, ', for sale'], [ids, '']]) {
    crown('speed' + more, first('top', 1, of)); crown('getting up to speed' + more, first('gain', 1, of)); crown('turning' + more, first('turn3', 1, of)); crown('rolling' + more, first('roll', 1, of));
    crown('armour' + more, firstOf(a => a.armour, 1, of)); crown('missiles' + more, firstOf(a => a.missiles, 1, of)); crown('speed with armour' + more, firstOf(a => Math.min(flown[a.id].top / J.top, a.armour), 1, of));
  }
  crown('price', SHOP.find(a => a.price > 0).id); crown('having no weak point', 'sf26'); crown('the smallest circle', best('circle', -1));
  crown('being hard to see', bestOf(a => a.quiet ?? 1)); crown('seeing far', bestOf(a => a.eyes ?? 1)); crown('turning and rolling together', bestOf(both)); crown('keeping its speed in a turn', bestOf(a => a.fly.grip ?? 1));
  crown('armour with a load', bestOf(laden)); crown('being fast and slow', bestOf(wide)); crown('flying slowly', bestOf(a => a.fly.stall ?? 1, -1)); crown('giving the least away', bestOf(a => (a.id === 'sf26' ? 0 : even(a))));
  for (const a of AIRFRAMES) if (a.trait) crown(`the one thing only it can do (${a.trait.word})`, a.id);          // (round 42)
  check('each is the best at something', ids.every(id => tops[id]?.length), ids.map(id => `${id}: ${tops[id]?.join(' and ') ?? 'NOTHING'}`).join('; '));
  // spread: the nine are far enough apart to feel different
  const spread = key => Math.max(...ids.map(id => flown[id][key])) / Math.min(...ids.map(id => flown[id][key]));
  check('the nine are far enough apart to feel different in speed, turn and roll', spread('top') > 1.3 && spread('turn3') > 1.3 && spread('roll') > 1.4, `fastest to slowest x${spread('top').toFixed(2)}, turn x${spread('turn3').toFixed(2)}, roll x${spread('roll').toFixed(2)}`);
  // the numbers are inside what the flying takes (it counts anything outside 0.5 to 2 as 1), and the words agree
  const inside = AIRFRAMES.filter(a => !Object.entries(a.fly).every(([k, v]) => ['top', 'thrust', 'turn', 'roll', 'mass', 'stall', 'grip'].includes(k) ? v >= 0.5 && v <= 2 : k === 'vector' && v >= 0 && v <= 1)
    || !(a.armour >= 0.5 && a.armour <= 2) || !(a.missiles >= 20 && a.missiles <= 120) || !((a.special ?? 1) >= 0.5 && (a.special ?? 1) <= 2) || !((a.gun ?? 1) >= 0.5 && (a.gun ?? 1) <= 2) || ![1, 2, 3, 4].includes(a.engines ?? 2) || !((a.quiet ?? 1) >= 1 && (a.quiet ?? 1) <= 1.6) || !((a.eyes ?? 1) >= 1 && (a.eyes ?? 1) <= 1.6));
  check('every number is inside what the flying and the fight take', inside.length === 0, inside.map(a => a.id).join());
  check('the hangar has five bars and a few plain words for every aircraft', AIRFRAMES.every(a => bars(a).length === 5 && handling(a).length && carries(a).length && fighting(a).fly === a.fly));
  // what a bar says must be what the aircraft does: a longer Speed bar is a faster aircraft, and so on
  const agree = (label, key) => { const i = bars(AIRFRAMES[0]).findIndex(b => b[0] === label); return ids.every(p => ids.every(q => bars(by(p))[i][1] <= bars(by(q))[i][1] + 4 || flown[p][key] > flown[q][key] * 0.97)); };
  const lies = [['Speed', 'top'], ['Turn', 'turn3'], ['Roll', 'roll']].filter(([l, k]) => !agree(l, k)).map(([l]) => l);
  check('the bars tell the truth: a longer bar is an aircraft that does more of it', lies.length === 0, lies.join());
  // The Power bar is thrust against weight. Whether weight is felt is the flying's to decide, so ask it: the same
  // aircraft heavy and light, two seconds of open throttle each.
  const off = mass => { const f = start({ fly: { top: 1, thrust: 1, turn: 1, roll: 1, mass } }); fly(f, 2, { boost: 1 }); return f.speed - CRUISE; };
  const feltWeight = off(0.8) > off(1.3) * 1.05;
  const i = bars(AIRFRAMES[0]).findIndex(b => b[0] === 'Power');
  check('the Power bar is thrust against weight, the first jet half way', i >= 0 && bars(by('sf26'))[i][1] === 50 && ids.every(p => ids.every(q => power(by(p)) <= power(by(q)) || bars(by(p))[i][1] >= bars(by(q))[i][1])));
  if (feltWeight) {
    const wrong = ids.flatMap(p => ids.filter(q => bars(by(p))[i][1] > bars(by(q))[i][1] + 8 && flown[p].gain < flown[q].gain * 0.95).map(q => `${p} (bar ${bars(by(p))[i][1]}, ${Math.round(flown[p].gain)} m/s) against ${q} (bar ${bars(by(q))[i][1]}, ${Math.round(flown[q].gain)} m/s)`));
    check('...and with weight felt in the flying, a longer Power bar is an aircraft that gathers speed sooner', wrong.length === 0, wrong.join('; ') || list('gain'));
  } else console.log('note  this copy of the flying does not feel weight (fly.mass) yet: the Power bar is held to what the aircraft do once it does');
}

// ---- the fight's side (round 5): every aircraft's armour, missiles, specials and gun through the real fight's own
// sums (src/combat.js `setUpgrades`, which fits them as a sortie starts). What counts is what a player can count:
// missile hits to be shot down, rounds on board in whole salvos, gun rounds to bring a fighter down.
{
  const THREE = await import('three');
  const { Combat, GUN } = await import('../src/combat.js');
  const { HIT, SPECIALS, LEVELS } = await import('../src/weapon-data.js');
  const { rounds } = await import('../src/airframes.js');
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false }, flight: new Flight({ pitch: 0 }) });
  const fought = {};
  for (const a of AIRFRAMES) {
    const up = c.setUpgrades(null, fighting(a));
    const hits = lv => Math.ceil(100 / (HIT * LEVELS[lv].hit * up.hit) - 1e-9);
    fought[a.id] = { hits: hits('normal'), hard: hits('hard'), easy: hits('easy'), missiles: c.player.ammo, sp: { ...c.rounds }, gun: Math.ceil(100 / (GUN.damage * up.gun) - 1e-9), mark: up.airframe };
  }
  const F = id => fought[id], line = AIRFRAMES.map(a => `${a.id} ${F(a.id).hits} hits, ${F(a.id).missiles} msl, ${Object.values(F(a.id).sp).join('/')}, gun ${F(a.id).gun}`).join('; ');
  check('the fight takes every aircraft\'s numbers and marks them as fitted', AIRFRAMES.every(a => F(a.id).mark === a.id && F(a.id).missiles === a.missiles), line);
  check('the first jet fights as it always has: three missile hits, 60 missiles, the standard specials, twelve gun rounds a fighter (18 a second now: the same armour off a second as ten at 15)', F('sf26').hits === 3 && F('sf26').missiles === 60 && Object.values(SPECIALS).every(W => F('sf26').sp[W.id] === W.carried) && F('sf26').gun === 12);
  check('armour is felt in hits: the attack jet takes two more missiles than the first jet, the two heavies one more', F('aj8').hits === F('sf26').hits + 2 && F('st44').hits === F('sf26').hits + 1 && F('bw52').hits === F('sf26').hits + 1, line);
  check('none is unflyable: the thinnest skin still takes three missiles (two on Hard, never one)', AIRFRAMES.every(a => F(a.id).hits >= 3 && F(a.id).hard >= 2 && F(a.id).easy >= F(a.id).hits), AIRFRAMES.map(a => `${a.id} ${F(a.id).easy}/${F(a.id).hits}/${F(a.id).hard}`).join(' '));
  const most = key => AIRFRAMES.filter(a => a.id !== 'bw52').every(a => key(F('bw52')) > key(F(a.id)));
  check('the flying wing really carries the most: more missiles and more rounds of every special than any other, in whole salvos', most(f => f.missiles) && Object.keys(SPECIALS).every(id => most(f => f.sp[id])), line);
  check('the attack jet has the biggest gun, the early jet a good one, none a weaker one than the flying wing', AIRFRAMES.every(a => a.id === 'aj8' || F('aj8').gun < F(a.id).gun) && F('cj3').gun <= F('sf26').gun - 2 && AIRFRAMES.every(a => F('bw52').gun >= F(a.id).gun), line);
  // the two numbers of round 15, in the fight's own rules: a quiet aircraft is locked on to that much slower, sharp eyes lock that much further out
  {
    const plain = fighting(AIRFRAMES[0]), fair = a => { c.setUpgrades(null, a); return { ...c.fair }; }, F0 = fair(plain), Q = fair({ ...plain, quiet: 1.4 }), again = fair(plain);
    check('hard to see: only the time an enemy must hold its lock is longer, and only while that aircraft is flown', Math.abs(Q.lock / F0.lock - 1.4) < 1e-9 && ['flight', 'gap', 'after', 'rest', 'window', 'shake', 'flare', 'flareBack'].every(k => Q[k] === F0[k]) && again.lock === F0.lock, `${F0.lock} s, ${Q.lock.toFixed(2)} s`);
    const up = c.setUpgrades(null, fighting(airframeById('nf12')));
    check('sharp eyes reach the fight', up.eyes === airframeById('nf12').eyes && up.eyes > 1 && c.setUpgrades(null, plain).eyes === 1);
  }
  check('the hangar counts special rounds as the fight does', AIRFRAMES.every(a => Object.values(SPECIALS).every(W => rounds(a, W) === F(a.id).sp[W.id])));
  const same = AIRFRAMES.flatMap((a, i) => AIRFRAMES.slice(i + 1).filter(b => JSON.stringify({ ...F(a.id), mark: 0 }) === JSON.stringify({ ...F(b.id), mark: 0 })).map(b => `${a.id}=${b.id}`));
  check('none is pointless in the fight: no two aircraft fight with the same numbers', same.length === 0, same.join());
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
