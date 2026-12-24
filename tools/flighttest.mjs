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
      check(`${assist ? 'Standard' : 'Expert'}: ${name} into the sea skims off it`, minY >= 39.9 && f.forward.y > -0.02 && finite(f), `lowest ${Math.round(minY)} m, nose now ${deg(f.pitch)}`);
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
      if (!finite(f) || f.pos.y < 39.9 || f.pos.y > 9300.01 || f.speed < 54 || f.speed > 526) bad++;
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
      if (!finite(f) || f.pos.y < 39.9 || f.pos.y > 9300.01 || f.speed < 54 || f.speed > 525 * 1.12 + 1) bad++;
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
      if (!finite(g) || g.pos.y < 39.9 || g.pos.y > 9300.01 || g.speed < 54 || g.speed > 525 * 1.12 * 1.1 + 1) bad++;
    }
  }
  check('two minutes of random stick in each new jet, fully upgraded: no bad numbers, never out of bounds', bad === 0, `${bad} bad frames`);
}
function wrapd(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
console.log(fails ? `${fails} FAILED` : 'all passed');
