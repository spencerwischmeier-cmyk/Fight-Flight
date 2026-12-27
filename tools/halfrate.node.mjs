// Is it the same game at 30 pictures a second? An iPhone that is hot, or saving its battery, gives a web page every second beat of its screen and no more. The same flying, the same fights, the same
// throws of the dice at 60, 30 and 20 a second: how the aircraft turns and climbs, how fast the gun fires and how often it hits, how a missile runs and what becomes of a fight must be the same.
//   node tools/halfrate.node.mjs [fights at each rate: 6] [seconds of each: 60]
import * as THREE from 'three';
const { setup, pilot, seed } = await import('./pilotwatch.node.mjs?only');
const FIGHTS = +(process.argv[2] ?? 6), SECS = +(process.argv[3] ?? 60), RATES = [60, 30, 20];
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const near = (a, b, part) => Math.abs(a - b) <= part * Math.max(1e-6, Math.abs(a));

// ---- the flying alone: the same stick at each rate, where is he after it?
const { Flight, CameraRig } = await import('../src/flight.js');
const FLOWN = [['a hard pull', 4, { y: 1 }], ['a roll', 2, { x: 1 }], ['a turn with the boost', 8, { x: 0.7, y: 0.5, boost: 1 }], ['a high-G turn', 5, { x: 0.8, y: 1, highG: true }], ['a snap turn', 3, { x: 0.8, y: 1, highG: true, brake: 1, boost: 1 }], ['the brake', 5, { brake: 1 }]];
for (const [name, secs, stick] of FLOWN) {
  const got = RATES.map(hz => { const f = new Flight({ pitch: 0 }); f.pos.set(0, 3000, 0); const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; let far = 0; const was = new THREE.Vector3(), sum = new THREE.Vector3();
    for (let i = 0; i < hz; i++) f.update(1 / hz, inp); was.copy(f.pos); Object.assign(inp, stick);
    let turned = 0; const fw = f.forward.clone(); for (let i = 0; i < secs * hz; i++) { f.update(1 / hz, inp); turned += fw.angleTo(f.forward); fw.copy(f.forward); if (f.shift.lengthSq() > 0) was.add(f.shift); }
    return { turned: turned * 180 / Math.PI, speed: f.speed, way: f.pos.clone().sub(was), q: f.quat.clone() }; });
  const off = got.slice(1).map(g => g.way.distanceTo(got[0].way) / Math.max(1, got[0].way.length())), lean = got.slice(1).map(g => g.q.angleTo(got[0].q) * 180 / Math.PI);
  check(`${name}: the same flying`, off[0] < 0.04 && off[1] < 0.07 && got.every(g => near(got[0].speed, g.speed, 0.03)), got.map((g, i) => `${RATES[i]}: ${g.turned.toFixed(0)}° ${(g.speed * 3.6).toFixed(0)} km/h`).join(', ') + `; way off by ${off.map(x => (x * 100).toFixed(1)).join(' and ')} %, attitude by ${lean.map(x => x.toFixed(1)).join(' and ')}°`);
}

// ---- fights: many throws of the dice, for no two rates throw the same ones
const sums = RATES.map(() => ({ rounds: 0, hits: 0, kills: 0, mine: 0, fired: 0, theirs: 0, hurt: 0, turned: 0, fly: 0, flyN: 0, tail: 0 }));
RATES.forEach((hz, k) => { const S = sums[k], dt = 1 / hz;
  for (let j = 0; j < FIGHTS; j++) { seed(j + 1); const F = setup('normal', [0, 1900, 0]), c = F.combat, f = F.flight, air = new Map();
    c.onEvent = (n, a, b) => { if (n === 'kill') S.kills++; if (n === 'launch') { if (a?.mine) S.fired++; else S.theirs++; if (a?.pos) air.set(a, F.now); } if (n === 'hit') S.hurt++; };
    const fw = f.forward.clone(); let was = 0;
    for (let i = 0; i < SECS * hz; i++) {
      if (i % hz === 0) { const up = c.enemies.filter(e => e.alive).length; if (up < 5) c.spawn(5 - up, { kind: 'fighter' }); c.player.damage = 0; c.player.ammo = 40; c.player.flares = 20; }
      pilot(F); if (F.inp.gun) S.rounds += dt;
      f.update(dt, F.inp); if (f.shift.lengthSq() > 0) c.shift(f.shift); c.update(dt, F.inp, F.now); F.now += dt; S.turned += fw.angleTo(f.forward); fw.copy(f.forward);
      if (c.enemies.some(e => e.alive && e.pos.distanceTo(f.pos) < 700)) S.tail += dt;
      for (const [m, t] of air) if (!m.alive) { S.fly += F.now - t; S.flyN++; air.delete(m); }
    } } });
const min = FIGHTS * SECS / 60, line = (t, f) => RATES.map((hz, k) => `${hz}: ${f(sums[k]).toFixed(1)}`).join(', ');
const same = (t, f, part, least = 0) => { const v = sums.map(f); check(t, v.slice(1).every(x => near(v[0], x, part) || Math.abs(x - v[0]) < least), line(t, f)); };
same('kills a minute', s => s.kills / min, 0.3, 1); same('his missiles a minute', s => s.fired / min, 0.3, 1); same('their missiles a minute', s => s.theirs / min, 0.35, 1); same('hits taken a minute', s => s.hurt / min, 0.4, 1.2);
same('a missile flies, seconds', s => s.fly / Math.max(1, s.flyN), 0.2); same('seconds of gun a minute', s => s.rounds / min, 0.4, 1.5); same('seconds with one near, a minute', s => s.tail / min, 0.35, 4); same('turned a minute, degrees', s => s.turned * 57.3 / min, 0.12);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
