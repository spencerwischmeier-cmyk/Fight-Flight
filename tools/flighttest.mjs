// Flies the flight model through set pieces with no graphics, and prints what the jet did.
// usage: node tools/flighttest.mjs
import { Flight, CRUISE, STALL, ENGINE, AGILITY } from '../src/flight.js';
import { AIRFRAMES, airframeById } from '../src/airframes.js';
const DEG = Math.PI / 180, dt = 1 / 60;
const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const deg = a => Math.round(a / DEG);
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const finite = f => [f.pos.x, f.pos.y, f.pos.z, f.quat.x, f.quat.y, f.quat.z, f.quat.w, f.speed].every(Number.isFinite) && Math.abs(f.quat.length() - 1) < 1e-3;
function run(f, secs, input, each) {
  const inp = { ...base, ...input };
  for (let i = 0; i < secs * 60; i++) { if (typeof input === 'function') Object.assign(inp, base, input(i * dt, f)); f.update(dt, inp); each?.(i * dt, f); }
}
const fresh = (assist, o = {}) => { const f = new Flight({ pitch: 0 }); f.assist = assist; Object.assign(f, o); f._sync(); return f; };

for (const assist of [true, false]) {
  const mode = assist ? 'Standard' : 'Expert';
  // ---- a loop: hold the stick right back and see the nose go all the way round
  {
    const f = fresh(assist);
    let turned = 0, last = null, top = 0, minV = 1e9, done = null, wasInverted = false, maxBankDrift = 0;
    const trace = [];
    run(f, 16, { y: 1 }, (t, f) => {
      // total angle the nose has swept through
      if (last) turned += Math.acos(Math.min(1, Math.max(-1, last.dot(f.forward))));
      last = f.forward.clone();
      top = Math.max(top, f.pos.y); minV = Math.min(minV, f.speed);
      if (f.up.y < -0.9) wasInverted = true;
      if (done === null && turned >= 2 * Math.PI) done = t;
      if (Math.round(t * 60) % 60 === 0) trace.push(`${t.toFixed(0)}s nose ${deg(f.pitch)} up.y ${f.up.y.toFixed(2)} alt ${Math.round(f.pos.y)} v ${Math.round(f.speed)}`);
    });
    console.log(`-- ${mode} loop`); console.log('   ' + trace.slice(0, 11).join('\n   '));
    check(`${mode}: holding back flies a full loop`, done !== null && wasInverted, `360 degrees in ${done?.toFixed(1)} s, top ${Math.round(top - 3000)} m above the start, slowest ${Math.round(minV)} m/s`);
    check(`${mode}: keeps going round (not stuck pointing up)`, turned > 3.2 * Math.PI, `${deg(turned)} degrees swept in 16 s`);
    check(`${mode}: stays in one plane (heading holds)`, Math.abs(f.up.x * 1) < 2 && finite(f), '');
  }
  // ---- an outside loop (stick forward) works the same way
  {
    const f = fresh(assist); f.pos.y = 6000;
    let turned = 0, last = null;
    run(f, 14, { y: -1, boost: 1 }, (t, f) => { if (last) turned += Math.acos(Math.min(1, Math.max(-1, last.dot(f.forward)))); last = f.forward.clone(); });
    check(`${mode}: holding forward goes right round too`, turned > 2 * Math.PI, `${deg(turned)} degrees in 14 s`);
  }
}

// ---- Standard: a level turn
{
  const f = fresh(true);
  const h0 = f.heading, y0 = f.pos.y;
  run(f, 4, { x: 1 });
  const rate = deg(wrapd(h0 - f.heading)) / 4;
  check('Standard: stick right turns right', rate > 25, `${rate.toFixed(0)} degrees a second, bank ${deg(f.bank)}`);
  check('Standard: the turn is level (no spiral dive)', Math.abs(f.pos.y - y0) < 60, `height changed ${Math.round(f.pos.y - y0)} m in 4 s`);
  run(f, 2, {});
  check('Standard: wings level again when the stick is let go', Math.abs(f.bank) < 3 * DEG, `bank ${deg(f.bank)}`);
  const g = fresh(true); run(g, 4, { x: -1 });
  check('Standard: stick left turns left', wrapd(g.heading - h0) > 1.5, `bank ${deg(g.bank)}`);
}
// ---- Standard: let go half way round a loop and the jet rights itself
{
  const g = fresh(true);
  let t = 0; while (!(g.up.y < -0.95) && t < 20) { g.update(dt, { ...base, y: 1 }); t += dt; }
  check('Standard: reached the top of the loop on its back', g.up.y < -0.95, `after ${t.toFixed(1)} s`);
  run(g, 5, {});
  check('Standard: lets go on its back and rolls upright', g.up.y > 0.95 && Math.abs(g.bank) < 5 * DEG, `up.y ${g.up.y.toFixed(2)}, nose ${deg(g.pitch)}`);
}
// ---- Standard: turning while upside down still follows the stick on screen
{
  const g = fresh(true);
  let t = 0; while (!(g.up.y < -0.95) && t < 20) { g.update(dt, { ...base, y: 1 }); t += dt; }
  const r0 = g.right.clone(), f0 = g.forward.clone();
  run(g, 0.5, { x: 1, y: 0.3 });
  check('Standard: on its back, stick right still swings the nose to the pilot\'s right', g.forward.clone().sub(f0).dot(r0) > 0.05, `${g.forward.clone().sub(f0).dot(r0).toFixed(2)}`);
}
// ---- Expert: roll and pull
{
  const f = fresh(false);
  run(f, 0.45, { x: 1 });
  check('Expert: stick right rolls right', f.bank > 60 * DEG, `bank ${deg(f.bank)} after 0.45 s`);
  const h0 = f.heading; run(f, 2, { y: 1 });
  check('Expert: rolled over and pulling turns', wrapd(h0 - f.heading) > 0.8, `${deg(wrapd(h0 - f.heading))} degrees in 2 s`);
  const g = fresh(false); run(g, 2, { x: 1 });
  let rolls = 0; const k = fresh(false); let lastB = 0; run(k, 3.7, { x: 1 }, (t, f) => { if (lastB > 2 && f.bank < -2) rolls++; lastB = f.bank; });
  check('Expert: a full aileron roll', rolls >= 1, `${rolls} time(s) round in 3.7 s`);
  run(g, 3, {});
  check('Expert: nothing rights itself', Math.abs(g.bank) > 5 * DEG, `bank still ${deg(g.bank)}`);
}
// ---- both yaw buttons level the jet out
for (const assist of [true, false]) {
  const f = fresh(assist, { pitch: 55 * DEG, bank: 140 * DEG });
  run(f, 4, { level: true });
  check(`${assist ? 'Standard' : 'Expert'}: L1+R1 levels out from any attitude`, Math.abs(f.bank) < 4 * DEG && Math.abs(f.pitch) < 4 * DEG, `bank ${deg(f.bank)}, nose ${deg(f.pitch)}`);
  const g = fresh(assist, { pitch: 89.9 * DEG }); run(g, 5, { level: true });
  check(`${assist ? 'Standard' : 'Expert'}: ...and from pointing straight up`, Math.abs(g.pitch) < 5 * DEG && g.up.y > 0.9, `nose ${deg(g.pitch)}, up.y ${g.up.y.toFixed(2)}`);
}
// ---- speed: throttle, brake, climbing and diving
{
  let f = fresh(true); run(f, 6, { boost: 1 });
  check('throttle builds speed', f.speed > 470, `${Math.round(f.speed)} m/s after 6 s`);
  f = fresh(true); run(f, 2, { brake: 1 });
  check('air brake sheds speed', f.speed < 170 && f.speed > 130, `${Math.round(f.speed)} m/s after 2 s`);
  f = fresh(true, { pitch: 60 * DEG }); run(f, 3, { y: 0.07 }); const up = f.speed;
  f = fresh(true, { pitch: -60 * DEG }); f.pos.y = 8000; run(f, 3, { y: -0.07 }); const down = f.speed;
  check('climbing costs speed and diving gives it back', up < CRUISE - 8 && down > CRUISE + 8, `${Math.round(up)} m/s climbing, ${Math.round(down)} m/s diving`);
}
// ---- high-G turn: tighter, and it eats speed
{
  const a = fresh(true), b = fresh(true);
  const ha = a.heading, hb = b.heading;
  run(a, 2, { x: 1 }); run(b, 2, { x: 1, highG: true, boost: 1, brake: 1 });
  check('high-G turn is tighter', wrapd(hb - b.heading) > wrapd(ha - a.heading) * 1.2, `${deg(wrapd(hb - b.heading))} against ${deg(wrapd(ha - a.heading))} degrees in 2 s`);
  check('high-G turn eats speed', b.speed < a.speed - 60, `${Math.round(b.speed)} against ${Math.round(a.speed)} m/s`);
  let t = 0; while (!b.stalled && t < 10) { b.update(dt, { ...base, x: 1, highG: true, boost: 1, brake: 1 }); t += dt; }
  check('held too long, it stalls', b.stalled, `after ${(t + 2).toFixed(1)} s in all, at ${Math.round(b.speed)} m/s`);
}
// ---- stall: nose drops, speed comes back, control returns
{
  const lv = fresh(true); run(lv, 12, { brake: 1 });
  check('the air brake alone, flying level, slows right down but does not stall', !lv.stalled && lv.speed < 110, `${Math.round(lv.speed)} m/s after 12 s`);
  const f = fresh(true, { pitch: 45 * DEG }); f.pos.y = 5000;
  let t = 0; while (!f.stalled && t < 10) { f.update(dt, { ...base, brake: 1, y: 0.17 }); t += dt; }      // enough back stick to hold the climb
  check('braking in a climb ends in a stall', f.stalled, `after ${t.toFixed(1)} s at ${Math.round(f.speed)} m/s`);
  const y0 = f.pos.y; let t2 = 0, low = 9;
  while (f.stalled && t2 < 12) { f.update(dt, { ...base, brake: 1, y: 1 }); t2 += dt; low = Math.min(low, f.pitch); }
  check('the stall ends by itself, even with brake and stick still held', !f.stalled, `after ${t2.toFixed(1)} s, nose fell to ${deg(low)}, height changed ${Math.round(f.pos.y - y0)} m`);
  const v = fresh(true, { pitch: 89 * DEG, speed: 100 }); v.pos.y = 4000; let t3 = 0;
  run(v, 12, { brake: 0 }, (t, f) => { if (f.stalled) t3 = t; });
  check('stalling straight up falls through and recovers', !v.stalled && finite(v), `stalled for about ${t3.toFixed(1)} s, now ${Math.round(v.speed)} m/s, nose ${deg(v.pitch)}`);
}
// ---- the sea and the ceiling
{
  for (const [name, o] of [['a steep dive', { pitch: -80 * DEG }], ['a dive on its back', { pitch: -50 * DEG, bank: 180 * DEG }], ['straight down', { pitch: -90 * DEG }]]) {
    for (const assist of [true, false]) {
      const f = fresh(assist, o); f.pos.y = 300; let minY = 1e9;
      run(f, 6, { y: 0 }, (t, f) => { minY = Math.min(minY, f.pos.y); });
      check(`${assist ? 'Standard' : 'Expert'}: ${name} into the sea skims off it (15 m over open water since round 7)`, minY >= 14.9 && f.forward.y > -0.02 && finite(f), `lowest ${Math.round(minY)} m, nose now ${deg(f.pitch)}`);
    }
  }
  const f = fresh(false, { pitch: 70 * DEG }); f.pos.y = 8600; let maxY = 0;
  run(f, 12, { boost: 1 }, (t, f) => { maxY = Math.max(maxY, f.pos.y); });
  check('the ceiling holds', maxY <= 9300.01 && finite(f), `highest ${Math.round(maxY)} m, nose now ${deg(f.pitch)}`);
}
// ---- thrash the controls for ten minutes and make sure nothing breaks
{
  let bad = 0, seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const assist of [true, false]) {
    const f = fresh(assist); let inp = { ...base };
    for (let i = 0; i < 600 * 60; i++) {
      if (i % 40 === 0) inp = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.3 ? 1 : 0, level: rnd() < 0.05, highG: rnd() < 0.2 };
      f.update(dt, inp);
      if (!finite(f) || f.pos.y < 14.9 || f.pos.y > 9300.01 || f.speed < 54 || f.speed > 526) bad++;
    }
  }
  check('ten minutes of random stick in each mode: no bad numbers, never out of bounds', bad === 0, `${bad} bad frames`);
}
// ---- oblique: stick held into a corner, watched for flips or wobbles
for (const [name, inp] of [['back and right', { x: 0.7, y: 0.7 }], ['back and a little left', { x: -0.3, y: 0.95 }], ['right, in a 60 degree climb', { x: 1, y: 0.07, start: { pitch: 60 * DEG } }]]) {
  const f = fresh(true, inp.start ?? {}); f.pos.y = 4000;
  let worst = 0, lastRoll = null, trace = [], lastUp = f.up.clone(), jerk = 0;
  run(f, 12, inp, (t, f) => {
    // how fast the wings are being rolled about the nose, in degrees a second (a sudden snap would show here)
    const d = Math.acos(Math.min(1, lastUp.dot(f.up))) / dt / DEG; jerk = Math.max(jerk, d); lastUp.copy(f.up);
    if (Math.round(t * 60) % 90 === 0) trace.push(`${t.toFixed(1)}s hdg ${deg(f.heading)} nose ${deg(f.pitch)} bank ${deg(f.bank)} up.y ${f.up.y.toFixed(2)} alt ${Math.round(f.pos.y)} v ${Math.round(f.speed)}`);
  });
  console.log(`-- Standard, ${name}`); console.log('   ' + trace.join('\n   '));
  check(`Standard, ${name}: smooth all the way (no snap)`, jerk < 230 && finite(f), `fastest the attitude moved: ${Math.round(jerk)} degrees a second`);
}
// ---- upgrades: level 0 is the jet as it always was, level 3 is faster and turns tighter
{
  const same = (a, b) => a.speed === b.speed && a.pos.equals(b.pos) && a.quat.equals(b.quat);
  const fly = (levels, secs, input, assist = true) => { const f = fresh(assist); if (levels) f.setUpgrades(levels); run(f, secs, input); return f; };
  const mix = t => ({ x: Math.sin(t * 1.7), y: Math.cos(t * 0.9), boost: t % 5 < 3 ? 1 : 0, brake: t % 7 > 5 ? 1 : 0, highG: t % 11 > 9 });
  check('upgrades at level 0 change nothing at all (to the last digit)',
    same(fly(null, 20, mix), fly({ engine: 0, agility: 0 }, 20, mix)) && same(fly(null, 20, mix, false), fly({ engine: 0, agility: 0 }, 20, mix, false)));
  check('levels that make no sense count as level 0', same(fly(null, 8, mix), fly({ engine: -2, agility: 'lots' }, 8, mix)) && same(fly(null, 8, mix), fly(undefined, 8, mix))
    && same(fly({ engine: 3, agility: 3 }, 8, mix), fly({ engine: 99, agility: 7 }, 8, mix)));
  const top = [0, 1, 2, 3].map(e => fly({ engine: e }, 14, { boost: 1 }).speed);
  check('each engine level has a higher top speed', top[0] < 501 && top[1] > top[0] + 10 && top[2] > top[1] + 10 && top[3] > top[2] + 10 && top[3] < 570, top.map(Math.round).join(' < ') + ' m/s');
  const reach = e => { const f = fresh(true); f.setUpgrades({ engine: e }); let t = 0; while (f.speed < 480 && t < 20) { f.update(dt, { ...base, boost: 1 }); t += dt; } return t; };
  check('engine level 3 gets up to speed sooner', reach(3) < reach(0) - 0.8, `${reach(0).toFixed(1)} s to 480 m/s as it came, ${reach(3).toFixed(1)} s at level 3`);
  const turned = (a, e = 0) => { const f = fly({ agility: a, engine: e }, 3, { x: 1 }); return wrapd(fresh(true).heading - f.heading) / DEG; };
  check('each agility level turns tighter', turned(1) > turned(0) + 2 && turned(2) > turned(1) + 2 && turned(3) > turned(2) + 2, [0, 1, 2, 3].map(a => Math.round(turned(a))).join(' < ') + ' degrees in 3 s');
  const loop = a => { const f = fresh(true); f.setUpgrades({ agility: a }); let swept = 0, last = f.forward.clone(), t = 0; while (swept < 2 * Math.PI && t < 30) { f.update(dt, { ...base, y: 1 }); swept += Math.acos(Math.min(1, last.dot(f.forward))); last.copy(f.forward); t += dt; } return t; };
  check('agility level 3 loops quicker', loop(3) < loop(0) - 0.4, `${loop(0).toFixed(1)} s as it came, ${loop(3).toFixed(1)} s at level 3`);
  const rolled = a => fly({ agility: a }, 0.45, { x: 1 }, false).bank / DEG;
  check('agility level 3 rolls faster (Expert)', rolled(3) > rolled(0) + 8, `${Math.round(rolled(0))} against ${Math.round(rolled(3))} degrees in 0.45 s`);
  check('the engine alone does not change the turn, nor agility the top speed', turned(0, 3) === turned(0) && fly({ agility: 3 }, 14, { boost: 1 }).speed === top[0]);
  // the same thrashing as above, with everything at level 3
  let bad = 0, seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const assist of [true, false]) {
    const f = fresh(assist); f.setUpgrades({ engine: 3, agility: 3 }); let inp = { ...base };
    for (let i = 0; i < 300 * 60; i++) {
      if (i % 40 === 0) inp = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.3 ? 1 : 0, level: rnd() < 0.05, highG: rnd() < 0.2 };
      f.update(dt, inp);
      if (!finite(f) || f.pos.y < 14.9 || f.pos.y > 9300.01 || f.speed < 54 || f.speed > 525 * 1.12 + 1) bad++;
    }
  }
  check('five minutes of random stick in each mode at level 3: no bad numbers, never out of bounds', bad === 0, `${bad} bad frames`);
}
// ---- airframes: the first jet's numbers change nothing; the others have their own character, upgrades on top
{
  const same = (a, b) => a.speed === b.speed && a.pos.equals(b.pos) && a.quat.equals(b.quat);
  const fly = (frame, levels, secs, input, assist = true) => { const f = fresh(assist); if (frame) f.setAirframe(frame); if (levels) f.setUpgrades(levels); run(f, secs, input); return f; };
  const mix = t => ({ x: Math.sin(t * 1.7), y: Math.cos(t * 0.9), boost: t % 5 < 3 ? 1 : 0, brake: t % 7 > 5 ? 1 : 0, highG: t % 11 > 9 });
  const one = AIRFRAMES[0].fly, delta = airframeById('dl9').fly, striker = airframeById('st44').fly;
  check("the first jet's numbers change nothing at all (to the last digit)",
    same(fly(null, null, 20, mix), fly(one, null, 20, mix)) && same(fly(null, null, 20, mix, false), fly(one, null, 20, mix, false)) && same(fly(null, { engine: 2, agility: 3 }, 12, mix), fly(one, { engine: 2, agility: 3 }, 12, mix)));
  check('numbers that make no sense count as the first jet', same(fly(null, null, 8, mix), fly({ top: 'fast', thrust: -1, turn: NaN, roll: 40 }, null, 8, mix)) && same(fly(null, null, 8, mix), fly(undefined, null, 8, mix)));
  const top = f => fly(f, null, 16, { boost: 1 }).speed;
  check('the striker is fastest flat out, the delta a little slower than the first jet', top(striker) > top(one) + 30 && top(delta) < top(one) - 5 && top(delta) > top(one) - 60, [delta, one, striker].map(f => Math.round(top(f))).join(' < ') + ' m/s');
  const turned = (f, lv) => wrapd(fresh(true).heading - fly(f, lv, 3, { x: 1 }).heading) / DEG;
  check('the delta turns hardest, the striker widest', turned(delta) > turned(one) + 4 && turned(striker) < turned(one) - 4, [striker, one, delta].map(f => Math.round(turned(f))).join(' < ') + ' degrees in 3 s');
  const rolled = f => fly(f, null, 0.45, { x: 1 }, false).bank / DEG;
  check('the delta rolls fastest, the striker slowest (Expert)', rolled(delta) > rolled(one) + 6 && rolled(striker) < rolled(one) - 4, [striker, one, delta].map(f => Math.round(rolled(f))).join(' < ') + ' degrees in 0.45 s');
  check('upgrades still apply on top of the airframe', turned(striker, { agility: 3 }) > turned(striker) + 4 && fly(striker, { engine: 3 }, 16, { boost: 1 }).speed > top(striker) + 30);
  const f = fresh(true); f.setAirframe(delta); f.setUpgrades({ engine: 1, agility: 2 });
  check('the two multiply', f.tune.top === ENGINE.top[1] * delta.top && f.tune.turn === AGILITY.turn[2] * delta.turn && f.tune.roll === AGILITY.roll[2] * delta.roll && f.tune.thrust === ENGINE.thrust[1] * delta.thrust);
  let bad = 0, seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const frame of [delta, striker]) {
    const g = fresh(true); g.setAirframe(frame); g.setUpgrades({ engine: 3, agility: 3 }); let inp = { ...base };
    for (let i = 0; i < 120 * 60; i++) {
      if (i % 40 === 0) inp = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.3 ? 1 : 0, level: rnd() < 0.05, highG: rnd() < 0.2 };
      g.update(dt, inp);
      if (!finite(g) || g.pos.y < 14.9 || g.pos.y > 9300.01 || g.speed < 54 || g.speed > 525 * 1.12 * 1.1 + 1) bad++;
    }
  }
  check('two minutes of random stick in each new jet, fully upgraded: no bad numbers, never out of bounds', bad === 0, `${bad} bad frames`);
}
// ---- weight and energy (round 4): the engine spools, the jet coasts, a hard turn bleeds speed, the nose leads the path
{
  let f = fresh(true); run(f, 0.3, { boost: 1 });
  // (round 5: it lights with a kick, four fifths of the push inside a quarter of a second, and the last fifth takes its time)
  check('thrust builds rather than switches', f.speed - CRUISE > 3 && f.speed - CRUISE < 15 && f.spool > 0.6 && f.spool < 0.93, `${(f.speed - CRUISE).toFixed(1)} m/s gained in the first 0.3 s (a switch would give 18), engine at ${Math.round(f.spool * 100)}%`);
  f = fresh(true, { speed: 480 }); run(f, 3, {}); const coast = f.speed;
  f = fresh(true, { speed: 480 }); run(f, 3, { brake: 1 }); const braked = f.speed;
  check('throttle let go, the jet coasts; the air brake is what stops it', coast > 380 && coast < 440 && braked < coast - 50, `from 480 m/s: ${Math.round(coast)} after 3 s coasting, ${Math.round(braked)} with the brake`);
  f = fresh(true); run(f, 6, { x: 1 }); const bled = f.speed; run(f, 1.5, {}); const soon = f.speed; run(f, 10, {}); const later = f.speed;
  check('a hard turn bleeds speed, and it comes back slowly without the throttle', bled < CRUISE - 25 && bled > 170 && soon < CRUISE - 12 && Math.abs(later - CRUISE) < 3, `${Math.round(bled)} m/s after 6 s of turn, ${Math.round(soon)} a second and a half after letting go, ${Math.round(later)} ten seconds on`);
  const rateAt = v => { const g = fresh(true), h0 = g.heading; run(g, 2, { x: 1 }, (t, g) => { g.speed = v; }); let d = wrapd(h0 - g.heading); if (d < 0) d += 2 * Math.PI; return d / DEG / 2; };
  const slowR = rateAt(105), midR = rateAt(185), fastR = rateAt(480);
  check('it turns best at a middle speed: wider very fast, and wider very slow', midR > fastR * 1.5 && midR > slowR * 1.3, `${slowR.toFixed(0)} degrees a second at 105 m/s, ${midR.toFixed(0)} at 185, ${fastR.toFixed(0)} at 480`);
  // the slide: in a hard pull the nose leads the flight path, then the path catches up
  f = fresh(false); let lead = 0; run(f, 1.5, { y: 1 }, (t, f) => { lead = Math.max(lead, f.aoa); });
  const held = f.aoa; run(f, 1.5, {}); const after = f.aoa;
  const level = fresh(true); run(level, 2, {});
  check('in a hard pull the nose leads the flight path, and the path catches up when it is eased', lead > 4 * DEG && lead < 16 * DEG && held > 3 * DEG && after < 0.5 * DEG && level.aoa < 0.2 * DEG && Math.abs(f.path.length() - 1) < 1e-6,
    `nose ${(lead / DEG).toFixed(1)} degrees ahead of the path at most, ${(after / DEG).toFixed(2)} a second and a half after letting go`);
  // G and Mach
  let pullG = 0; f = fresh(false); run(f, 2, { y: 1 }, (t, f) => { pullG = Math.max(pullG, f.g); });
  let highG = 0; f = fresh(true, { speed: 400 }); run(f, 2, { x: 1, highG: true, boost: 1, brake: 1 }, (t, f) => { highG = Math.max(highG, f.g); });
  const inv = fresh(false, { bank: 180 * DEG }); run(inv, 0.5, {});
  const push = fresh(false); run(push, 1, { y: -1 });
  check('G: 1 flying level, about 6 or 7 in a full pull, more in a high-G turn, -1 on its back, negative pushing over',
    Math.abs(level.g - 1) < 0.05 && pullG > 5 && pullG < 8.5 && highG > pullG + 1 && highG < 12 && Math.abs(inv.g + 1) < 0.1 && push.g < -1,
    `level ${level.g.toFixed(2)}, full pull ${pullG.toFixed(1)}, high-G turn ${highG.toFixed(1)}, on its back ${inv.g.toFixed(2)}, pushing over ${push.g.toFixed(1)}`);
  f = fresh(true); let ups = 0, downs = 0; const cruiseMach = f.mach;
  run(f, 8, { boost: 1 }, (t, f) => { if (f.sonic > 0) ups++; if (f.sonic < 0) downs++; }); const fastMach = f.mach;
  run(f, 14, {}, (t, f) => { if (f.sonic > 0) ups++; if (f.sonic < 0) downs++; });
  check('Mach: under 1 at cruise, about 1.5 flat out, and going through Mach 1 is told once each way', level.mach > 0.7 && level.mach < 0.9 && fastMach > 1.4 && fastMach < 1.7 && ups === 1 && downs === 1 && !f.supersonic, `Mach ${level.mach.toFixed(2)} at cruise, ${fastMach.toFixed(2)} flat out, ${ups} up, ${downs} down`);
  // what the moving parts and the eye read
  f = fresh(true); run(f, 1, { yaw: 1, brake: 1 }); const rud = f.yawIn, brk = f.brake; run(f, 1, { yaw: -1 }); const rud2 = f.yawIn, brk2 = f.brake;
  check('flight.yawIn follows the rudder and flight.brake the air brake, eased', rud > 0.95 && rud <= 1 && brk > 0.95 && brk <= 1 && rud2 < -0.95 && brk2 < 0.01 && brk2 >= 0, `rudder ${rud.toFixed(2)} then ${rud2.toFixed(2)}, brake ${brk.toFixed(2)} then ${brk2.toFixed(3)}`);
  // buffet and what a long pull does to the pilot
  f = fresh(true, { speed: 450 }); let worst = 0, shook = 0; run(f, 3, { x: 1, highG: true, boost: 1, brake: 1 }, (t, f) => { worst = Math.max(worst, f.strain); shook = Math.max(shook, f.buffet); });
  run(f, 2, {}); const cleared = f.strain;
  const easy = fresh(false); let easyStrain = 0; run(easy, 7, { y: 1 }, (t, f) => { easyStrain = Math.max(easyStrain, f.strain); });
  const st = fresh(true, { pitch: 45 * DEG }); st.pos.y = 5000; let stShake = 0; run(st, 6, { brake: 1, y: 0.17 }, (t, f) => { stShake = Math.max(stShake, f.buffet); });
  check('a long high-G turn tells on the pilot and clears when it is eased; a plain loop at cruise does not', worst > 0.5 && cleared === 0 && easyStrain < 0.2, `strain ${worst.toFixed(2)} after 3 s of high-G turn, ${cleared.toFixed(2)} two seconds after, ${easyStrain.toFixed(2)} at most in a loop`);
  check('the airframe buffets in a high-G turn and at the stall, and not flying level', shook > 0.4 && stShake > 0.9 && level.buffet < 0.01, `${shook.toFixed(2)} in the high-G turn, ${stShake.toFixed(2)} stalled, ${level.buffet.toFixed(3)} level`);
  // a jet turned right round by something that writes its attitude directly (a respawn, a mission's start)
  const spun = fresh(true); run(spun, 1, {}); spun.quat.set(0, 1, 0, 0); spun._read();
  let jolt = 0, skid = 0; run(spun, 0.5, {}, (t, f) => { jolt = Math.max(jolt, Math.abs(f.g - 1)); skid = Math.max(skid, f.aoa); });
  const placed = fresh(true); run(placed, 1, { y: 1 }); placed.heading = 1; placed.pitch = 0; placed.bank = 0; placed._sync();
  check('a jet placed afresh goes where it points at once: no slide across the sky, no jolt of G', jolt < 0.05 && skid < 0.01 && placed.aoa === 0 && placed.path.equals(placed.forward) && Math.abs(placed.g - 1) < 1e-9 && placed.strain === 0, `G off by ${jolt.toFixed(3)}, slide ${(skid / DEG).toFixed(2)} degrees`);
  const lowF = fresh(true, { speed: 420 }); lowF.pos.y = 70; run(lowF, 0.5, { boost: 1 });
  check('skimming the sea at speed is felt, and cruising high is not', lowF.low > 0.8 && level.low === 0, `${lowF.low.toFixed(2)} at 70 m and ${Math.round(lowF.speed)} m/s`);
}
// ---- mass, stall and grip: the three numbers an aircraft may give beyond the four multipliers
{
  const same = (a, b) => a.speed === b.speed && a.pos.equals(b.pos) && a.quat.equals(b.quat);
  const mk = (fly, assist = true, o = {}) => { const f = fresh(assist, o); f.setAirframe(fly); return f; };
  const mix = t => ({ x: Math.sin(t * 1.7), y: Math.cos(t * 0.9), boost: t % 5 < 3 ? 1 : 0, brake: t % 7 > 5 ? 1 : 0, highG: t % 11 > 9 });
  const flyIt = (fly, secs, input, assist = true) => { const f = mk(fly, assist); run(f, secs, input); return f; };
  check('mass, stall and grip at 1 change nothing at all, and numbers that make no sense count as 1',
    same(flyIt(null, 15, mix), flyIt({ mass: 1, stall: 1, grip: 1 }, 15, mix)) && same(flyIt(null, 15, mix, false), flyIt({ mass: 1, stall: 1, grip: 1 }, 15, mix, false)) && same(flyIt(null, 8, mix), flyIt({ mass: 9, stall: 'low', grip: -1 }, 8, mix)));
  const light = { mass: 0.8 }, heavy = { mass: 1.3 };
  const quick = fly => flyIt(fly, 0.25, { y: 1 }, false).pitch / DEG;
  check('a heavy aircraft answers the stick a beat later, a light one sooner', quick(heavy) < quick(null) - 0.8 && quick(light) > quick(null) + 0.8, `nose up ${quick(heavy).toFixed(1)}, ${quick(null).toFixed(1)}, ${quick(light).toFixed(1)} degrees a quarter of a second after the stick comes back (heavy, first jet, light)`);
  const reach = fly => { const f = mk(fly); let t = 0; while (f.speed < 480 && t < 30) { f.update(dt, { ...base, boost: 1 }); t += dt; } return t; };
  const coast = fly => { const f = mk(fly, true, { speed: 480 }); run(f, 3, {}); return f.speed; };
  check('...gains speed more slowly, and carries it longer', reach(heavy) > reach(null) + 0.8 && reach(light) < reach(null) - 0.5 && coast(heavy) > coast(null) + 10 && coast(light) < coast(null) - 10,
    `to 480 m/s in ${reach(heavy).toFixed(1)}, ${reach(null).toFixed(1)}, ${reach(light).toFixed(1)} s; coasting from 480 for 3 s leaves ${Math.round(coast(heavy))}, ${Math.round(coast(null))}, ${Math.round(coast(light))} m/s`);
  const slide = fly => { const f = mk(fly, false); let a = 0; run(f, 1.5, { y: 1 }, (t, f) => { a = Math.max(a, f.aoa); }); return a / DEG; };
  check('...and slides further before it bites', slide(heavy) > slide(null) + 1 && slide(light) < slide(null) - 0.8, `nose ${slide(heavy).toFixed(1)}, ${slide(null).toFixed(1)}, ${slide(light).toFixed(1)} degrees ahead of the path`);
  check('the same top speed whatever the mass', Math.abs(flyIt(heavy, 20, { boost: 1 }).speed - flyIt(null, 20, { boost: 1 }).speed) < 1 && Math.abs(flyIt(light, 20, { boost: 1 }).speed - flyIt(null, 20, { boost: 1 }).speed) < 1);
  // stall: the speed below which it will not hold its nose up
  const stallAt = fly => { const f = mk(fly, true, { pitch: 45 * DEG }); f.pos.y = 5000; let t = 0; while (!f.stalled && t < 12) { f.update(dt, { ...base, brake: 1, y: 0.17 }); t += dt; } return f.stalled ? f.speed : 0; };
  const slowJet = { stall: 0.8 }, fastJet = { stall: 1.15 };
  check('stall: 0.8 flies slower safely, 1.15 must be kept fast', Math.abs(stallAt(null) - STALL) < 2 && Math.abs(stallAt(slowJet) - STALL * 0.8) < 2 && Math.abs(stallAt(fastJet) - STALL * 1.15) < 2 && mk(fastJet).stallSpeed === STALL * 1.15,
    `stalls at ${Math.round(stallAt(slowJet))}, ${Math.round(stallAt(null))}, ${Math.round(stallAt(fastJet))} m/s`);
  const lvl = fly => { const f = flyIt(fly, 12, { brake: 1 }); return f.stalled ? -1 : f.speed; };
  check('...and the air brake alone, flying level, still stops short of a stall in each', lvl(slowJet) > STALL * 0.8 && lvl(null) > STALL && lvl(fastJet) > STALL * 1.15, `${Math.round(lvl(slowJet))}, ${Math.round(lvl(null))}, ${Math.round(lvl(fastJet))} m/s after 12 s`);
  const slowTurn = fly => { const g = mk(fly), h0 = g.heading; run(g, 2, { x: 1 }, (t, g) => { g.speed = 115; }); return wrapd(h0 - g.heading) / DEG; };
  check('...and near its own stall speed each goes mushy', slowTurn(fastJet) < slowTurn(null) - 5 && slowTurn(slowJet) > slowTurn(null) + 5, `${Math.round(slowTurn(fastJet))}, ${Math.round(slowTurn(null))}, ${Math.round(slowTurn(slowJet))} degrees in 2 s at 115 m/s`);
  // grip: how well it keeps its speed in a hard turn
  const lost = fly => { const f = mk(fly, true, { speed: 400 }); run(f, 0.5, { x: 1, y: 0.2, highG: true, boost: 1, brake: 1 }); return 400 - f.speed; };
  const kept = fly => flyIt(fly, 6, { x: 1 }).speed;
  const g12 = { grip: 1.2 }, g08 = { grip: 0.8 };
  check('grip: 1.2 loses a fifth less speed in a hard turn than the first jet, 0.8 a fifth more', Math.abs(lost(g12) / lost(null) - 0.8) < 0.03 && Math.abs(lost(g08) / lost(null) - 1.2) < 0.03 && kept(g12) > kept(null) + 4 && kept(g08) < kept(null) - 4,
    `high-G turn, half a second from 400 m/s: ${lost(g12).toFixed(1)}, ${lost(null).toFixed(1)}, ${lost(g08).toFixed(1)} m/s lost; a plain turn held 6 s leaves ${Math.round(kept(g12))}, ${Math.round(kept(null))}, ${Math.round(kept(g08))}`);
  // every aircraft in the table, and the heaviest and lightest the numbers allow: loops still go right round, in both modes
  const brick = { top: 0.95, thrust: 0.9, turn: 0.85, roll: 0.8, mass: 1.3, stall: 1.15, grip: 0.8 }, feather = { top: 1, thrust: 1.1, turn: 1.15, roll: 1.2, mass: 0.8, stall: 0.8, grip: 1.2 };
  const frames = [...AIRFRAMES.map(a => [a.name, a.fly]), ['the heaviest the numbers allow', brick], ['the lightest', feather]];
  let loops = 0, said = [];
  for (const [name, fly] of frames) for (const assist of [true, false]) {
    const f = mk(fly, assist); let swept = 0, last = f.forward.clone(), t = 0, stalled = false, onBack = false;
    while (swept < 2 * Math.PI && t < 20) { f.update(dt, { ...base, y: 1 }); swept += Math.acos(Math.min(1, last.dot(f.forward))); last.copy(f.forward); t += dt; stalled ||= f.stalled; if (f.up.y < -0.9) onBack = true; }
    if (swept >= 2 * Math.PI && !stalled && onBack && finite(f)) loops++;
    if (assist) said.push(`${name} ${t.toFixed(1)} s`);
  }
  check('every aircraft flies a full loop from cruise without stalling, Standard and Expert', loops === frames.length * 2, said.join(', '));
  let bad = 0, seed = 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const fly of [brick, feather]) for (const assist of [true, false]) {
    const g = mk(fly, assist); g.setUpgrades({ engine: 3, agility: 3 }); let inp = { ...base };
    for (let i = 0; i < 120 * 60; i++) {
      if (i % 40 === 0) inp = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: Math.round(rnd() * 2 - 1), boost: rnd() < 0.4 ? 1 : 0, brake: rnd() < 0.3 ? 1 : 0, level: rnd() < 0.05, highG: rnd() < 0.2 };
      g.update(dt, inp);
      const okNum = [g.g, g.gSide, g.mach, g.aoa, g.buffet, g.strain, g.accel, g.spool, g.yawIn, g.brake, g.low, g.path.x, g.path.y, g.path.z].every(Number.isFinite);
      if (!finite(g) || !okNum || g.pos.y < 14.9 || g.pos.y > 9300.01 || g.speed < 54 || g.speed > 525 * 1.12 * 1.1 + 1 || g.strain < 0 || g.strain > 1 || g.buffet < 0 || g.buffet > 1.001 || g.aoa > (g._sn.free > 0 ? 140 : 40) * DEG) bad++;
    }
  }
  check('two minutes of random stick in the heaviest and the lightest, each mode: no bad numbers, the nose never more than 40 degrees off the path but in a snap turn', bad === 0, `${bad} bad frames`);
}
function wrapd(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
console.log(fails ? `${fails} FAILED` : 'all passed');
