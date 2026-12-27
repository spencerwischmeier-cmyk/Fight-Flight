// No missile without a way out: flies thousands of shots at all nine aircraft on all three levels, in plain Node,
// with the real flying and the real fight, and holds the enemy's fire to the rules in FAIR (src/weapon-data.js).
// Each shot is a real one: a jet, a ship or a missile site put somewhere round the player, left to lock on and to
// launch by itself. Four pilots: one who does nothing, one who breaks hard across the missile half a second after
// it is launched, one who only wakes up when it is a second and a half away, and one who drops a flare.
// usage: node tools/weaponfairtest.node.mjs [shots for each aircraft, level and pilot; default 24] [report]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { LEVELS } from '../src/weapon-data.js';
import * as DATA from '../src/weapon-data.js';
import { AIRFRAMES } from '../src/airframes.js';

const DEG = Math.PI / 180, HZ = +(process.env.HZ || 60), dt = 1 / HZ;      // (HZ=30: as an iPhone flies when it is hot or saving its battery)
const SHOTS = +(process.argv.find(a => /^\d+$/.test(a)) ?? 24), REPORT = process.argv.includes('report');
const FAIR = DATA.FAIR ?? { easy: { lock: 1.5, flight: 4.5, gap: 2.5, rest: 4 }, normal: { lock: 1.5, flight: 3.5, gap: 2.5, rest: 4 }, hard: { lock: 1.5, flight: 2.8, gap: 2.5, rest: 4 } };
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// One sky for each aircraft and level, used again for every shot.
function sky(level, frame) {
  const flight = new Flight({ pitch: 0 });
  flight.setAirframe(frame.fly);
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0 };
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  combat.setEnabled(false); combat.setLevel(level);
  combat.setUpgrades(null, frame);
  return { flight, combat, level, frame };
}
const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const v = new THREE.Vector3();
const KIND = ['fighter', 'fighter', 'ace', 'drone', 'escort', 'missile'];
const RANGE = { fighter: [750, 3800], ace: [750, 4400], drone: [750, 2600], escort: [2300, 6400], missile: [1600, 5900] };

function begin(S, o) {
  const { flight: f, combat: c } = S;
  c.reset();
  f.levelOut?.();
  f.pos.set(25600, o.surface ? 900 + Math.random() * 1400 : 1500 + Math.random() * 3000, 38400);
  f.heading = Math.random() * 6.28; f.pitch = 0; f.bank = 0; f.speed = o.speed; f._sync();
  f.cx = f.cy = f.cyaw = f.turn = f.highG = 0; f.stalled = false;
  c.player.invuln = 0; c.player.pos.copy(f.pos); c.player.fwd?.copy(f.forward);
}
// put a shooter out there, bearing degrees to the right of the nose, facing the player and ready to fire
function shooter(S, kind, bearing, range, up = 0) {
  const { flight: f, combat: c } = S;
  v.copy(f.forward).applyAxisAngle(new THREE.Vector3(0, 1, 0), -bearing * DEG).multiplyScalar(range).add(f.pos);
  let e;
  if (kind === 'escort') { [e] = c.spawnShips([{ kind, x: v.x, z: v.z, heading: Math.random() * 360 }]); e.hot = true; }
  else if (kind === 'missile') { [e] = c.spawnSites([{ kind, x: v.x, z: v.z }]); e.hot = true; }
  else {
    [e] = c.spawn(1, { kind, hold: 0 });
    e.pos.copy(v); e.pos.y = Math.max(500, f.pos.y + up);
    e.fwd.subVectors(f.pos, e.pos).normalize(); e.vel.copy(e.fwd).multiplyScalar(e.speed);
  }
  e.cooldown = 0;
  return e;
}
const bearingOf = (f, p) => { v.copy(p).sub(f.pos); return Math.atan2(v.dot(f.right), v.dot(f.forward)); };

// One shot, from the shooter turning up to the missile's end. Gives what became of it.
function shot(S, pilot, o) {
  const { flight: f, combat: c } = S;
  begin(S, { ...o, surface: o.kind === 'escort' || o.kind === 'missile' });
  const e = shooter(S, o.kind, o.bearing, o.range, o.up), r = { ...o, pilot, launched: false, hit: false, warn: 0, flight: 0, ended: '' };
  let now = 0, lockAt = null, m = null, launchAt = 0, side = 0, hurt = false;
  c.onEvent = (name, a, b) => {
    if (name === 'threat') lockAt = a ? now : null;
    if (name === 'launch' && !a.mine && !m) { m = a; launchAt = now; r.launched = true; r.warn = lockAt == null ? 0 : now - lockAt; r.from = Math.abs(bearingOf(f, a.pos)) / DEG; r.at = a.pos.distanceTo(f.pos); e.cooldown = 1e9; }
    if (name === 'hit' && (b === 'hit' || b === undefined)) hurt = true;
  };
  inp.x = inp.y = 0; inp.boost = o.boost;
  for (let i = 0; i < 26 * HZ; i++) {
    if (m && !r.over) {
      const d = m.pos.distanceTo(f.pos), t = now - launchAt;
      const eta = d / Math.max(60, m.speed - f.forward.dot(v.copy(f.pos).sub(m.pos).normalize()) * f.speed);
      if (pilot === 'flare' && eta < 2.6 && !r.flared) { r.flared = true; c.flare(); }
      if ((pilot === 'break' && t >= 0.5) || (pilot === 'late' && eta < 1.5) || side) {
        if (!side) side = bearingOf(f, m.pos) >= 0 ? 1 : -1;          // into it: toward the side it is on
        inp.x = side; inp.y = 0.35; inp.boost = 0;
      }
    }
    f.update(dt, inp);
    if (f.shift.lengthSq() > 0) c.shift(f.shift);
    const flying = m?.alive && m.target === PLAYER_TARGET, d0 = flying ? m.pos.distanceTo(f.pos) : 0;
    c.update(dt, inp, now);
    now += dt;
    if (hurt) { r.hit = true; r.flight = now - launchAt; r.near = d0; r.ended = 'hit'; break; }
    if (flying && !(m.alive && m.target === PLAYER_TARGET)) { r.flight = now - launchAt; r.ended = 'beaten'; break; }
    if (!m && now > 14) break;          // (never fired: it could not get a fair shot)
    if (c.player.damage > 0 && !hurt) { c.player.damage = 0; }          // (guns and flak: not what is measured here)
  }
  return r;
}
const pick = a => a[Math.floor(Math.random() * a.length)];
function throwDice(i) {
  const kind = KIND[i % KIND.length], [a, b] = RANGE[kind];
  return { kind, bearing: Math.random() * 360 - 180, range: a + Math.random() * (b - a), up: (Math.random() - 0.5) * 900, speed: 190 + Math.random() * 260, boost: Math.random() < 0.35 ? 1 : 0 };
}
const pct = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);

// ---------------------------------------------------------------- single shots
const LIMIT = { easy: 2, normal: 5, hard: 12 }, all = [];
console.log(`   ${SHOTS} shots for each aircraft, level and pilot`);
for (const level of Object.keys(LEVELS)) {
  const rows = [];
  for (const frame of AIRFRAMES) {
    seed(1000 + frame.id.charCodeAt(0) * 7 + frame.id.charCodeAt(2));
    const S = sky(level, frame), row = { id: frame.id };
    for (const pilot of ['nothing', 'break', 'late', 'flare']) {
      let hits = 0, n = 0;
      for (let i = 0; i < SHOTS; i++) { const r = shot(S, pilot, throwDice(i)); r.level = level; r.id = frame.id; all.push(r); if (r.launched) { n++; if (r.hit) hits++; } }
      row[pilot] = pct(hits, n); row.n = n;
    }
    rows.push(row);
  }
  console.log(`   ${level}: hits in 100, by aircraft (nothing / break / late break / flare): ${rows.map(r => `${r.id} ${r.nothing}/${r.break}/${r.late}/${r.flare}`).join('  ')}`);
  const of = p => all.filter(r => r.level === level && r.pilot === p && r.launched), rate = p => pct(of(p).filter(r => r.hit).length, of(p).length);
  const worst = (p, f) => f(...rows.map(r => r[p]));
  const slack = SHOTS < 100 ? 200 / SHOTS : 0;          // (with few shots one unlucky one is several per cent: a single aircraft is allowed two on top)
  check(`${level}: a hard break beats it: at most ${LIMIT[level]} in 100 hit`, rate('break') <= LIMIT[level] && worst('break', Math.max) <= LIMIT[level] + slack, `${rate('break')} over all, worst aircraft ${worst('break', Math.max)}`);
  check(`${level}: a flare in time beats it at least 95 times in 100`, rate('flare') <= (SHOTS < 60 ? 8 : 5),      // (few shots, few hits: one more or less is a whole point. 110 shots tell)
    `${rate('flare')} in 100 hit`);
  check(`${level}: doing nothing is hit at least 85 times in 100`, rate('nothing') >= 85, `${rate('nothing')} over all, least ${worst('nothing', Math.min)}`);
  const shots = all.filter(r => r.level === level && r.launched), F = FAIR[level];
  const warn = Math.min(...shots.map(r => r.warn)), least = Math.min(...shots.filter(r => r.hit).map(r => r.flight));
  check(`${level}: every shot is announced ${F.lock} s before it is fired`, warn >= F.lock - 0.02, `least ${warn.toFixed(2)} s`);
  check(`${level}: never less than ${F.flight} s from launch to arrival`, least >= F.flight - 0.02, `least ${least.toFixed(2)} s`);
}
{
  const hits = all.filter(r => r.hit && r.pilot !== 'nothing');
  const by = (f, list = hits) => { const m = new Map(); for (const r of list) { const k = f(r); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '); };
  const sector = r => (r.from < 45 ? 'ahead' : r.from < 135 ? 'abeam' : 'behind');
  const some = hits.filter(r => r.pilot !== 'late');
  console.log(`   hits on a pilot who broke or dropped a flare in good time: ${some.length}. By shooter: ${by(r => r.kind, some) || 'none'}. From: ${by(sector, some) || 'none'}. Seconds in flight: ${by(r => Math.floor(r.flight) + ' s', some) || 'none'}. How close it went off: ${by(r => (r.near < 32 ? 'a true hit' : 'only passing'), some) || 'none'}`);
  const w = r => (r.warn + r.flight);
  for (const level of Object.keys(LEVELS)) { const l = all.filter(r => r.hit && r.level === level).map(w).sort((a, b) => a - b); console.log(`   ${level}: warning before a hit, lock and flight together: least ${l[0]?.toFixed(1)} s, middle ${l[l.length >> 1]?.toFixed(1)} s, most ${l[l.length - 1]?.toFixed(1)} s`); }
  const none = all.filter(r => !r.launched);
  console.log(`   never fired in 14 s (no fair shot to be had): ${none.length} of ${all.length}: ${by(r => r.kind, none)}; ${by(r => r.level, none)}`);
  if (REPORT) for (const p of ['break', 'late']) for (const s of ['ahead', 'abeam', 'behind']) { const l = all.filter(r => r.pilot === p && r.launched && sector(r) === s); console.log(`   ${p}, from ${s}: ${pct(l.filter(r => r.hit).length, l.length)} in 100 of ${l.length}`); }
  if (REPORT) for (const r of some.slice(0, 20)) console.log('  ', JSON.stringify(r));
}

// ---------------------------------------------------------------- many at once: jets, ships and sites together
for (const level of Object.keys(LEVELS)) {
  const F = FAIR[level];
  let gap = 1e9, rest = 1e9, most = 0, launches = 0, arrivals = 0, hits = 0, warn = 1e9, times = 0;
  for (let k = 0; k < 9; k++) {
    seed(300 + k);
    const S = sky(level, AIRFRAMES[k]), { flight: f, combat: c } = S;
    begin(S, { surface: true, speed: 300 });
    for (const [kind, b, r] of [['fighter', 20, 3000], ['fighter', 170, 1500], ['ace', -80, 3200], ['drone', 100, 2200], ['escort', 40, 4200], ['missile', -120, 3800], ['missile', 60, 5000]]) { const e = shooter(S, kind, b, r, Math.random() * 600); e.eager = true; }
    let now = 0, lastEnd = -1e9, hitAt = -1e9, lockAt = null;
    const flying = new Set();
    c.onEvent = (name, a, b) => {
      if (name === 'threat') lockAt = a ? now : null;
      if (name === 'launch' && !a.mine) { launches++; flying.add(a); rest = Math.min(rest, now - hitAt); warn = Math.min(warn, lockAt == null ? 0 : now - lockAt); }
      if (name === 'hit' && b === 'hit') { hits++; hitAt = now; }
    };
    const near = new Map();
    for (let i = 0; i < 90 * HZ; i++) {
      for (const e of c.enemies) if (e.alive && e.eager !== undefined && e.cooldown > 1) e.cooldown = 1;          // everyone wants to fire all the time
      // a pilot who weaves gently: never hard enough to matter
      inp.x = Math.sin(now * 0.7) * 0.25; inp.y = clampY(f); inp.boost = 0;
      f.update(dt, inp); if (f.shift.lengthSq() > 0) c.shift(f.shift);
      c.update(dt, inp, now); now += dt; times++;
      c.player.damage = Math.min(c.player.damage, 30);
      most = Math.max(most, c.inbound);
      // an arrival: a missile that was after the player and close, and is now done with
      for (const m of flying) {
        if (m.alive && m.target === PLAYER_TARGET) { near.set(m, m.pos.distanceTo(f.pos)); continue; }
        flying.delete(m);
        if ((near.get(m) ?? 1e9) < 250) { arrivals++; gap = Math.min(gap, now - lastEnd); lastEnd = now; }
      }
    }
  }
  console.log(`   ${level}, seven shooters at once for 90 s, nine times: ${launches} launches, ${arrivals} arrivals, ${hits} hits, at most ${most} in the air`);
  check(`${level}: one budget for everything that shoots`, most <= LEVELS[level].inbound && launches > 20, `at most ${most} of ${LEVELS[level].inbound}`);
  check(`${level}: arrivals at least ${F.gap} s apart`, gap >= F.gap - 0.03, `least ${gap.toFixed(2)} s`);
  check(`${level}: after a hit nobody launches for ${F.rest} s`, rest >= F.rest - 0.03, `least ${rest.toFixed(2)} s`);
  check(`${level}: with many at once every launch still has its lock warning`, warn >= F.lock - 0.02, `least ${warn.toFixed(2)} s`);
}
function clampY(f) { return Math.max(-0.4, Math.min(0.4, (1500 - f.pos.y) / 1500 - f.pitch * 2)); }
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
