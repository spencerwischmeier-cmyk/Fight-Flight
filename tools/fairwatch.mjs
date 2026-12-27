// The fairness audit: every hit the player takes, from what, how long before he was told, how many things were aimed at him,
// and whether there was an answer left (the moment is kept, and flown again with a flare and with three ways of breaking).
// It sits on the campaign's stand-in pilots (tools/missionranks.node.mjs), whose hook it is:
//   FAIR=1 node tools/missionranks.node.mjs easy,normal 2 all        every mission, the extras and the six rivals, by the middling and the poor pilot
//   FAIR=mood node tools/missionranks.node.mjs normal 2 all            ten minutes of free flight as a player meets it, ten seconds a line: where is he bored, where swamped
//   FAIR=free node tools/missionranks.node.mjs easy,normal 1 all     free flight to wave 20
// (a mission's id in place of `all` flies that one). Each hit is a line of shots/fair-<tag>.jsonl (TAG=...); tools/fairtable.mjs makes the table.
import * as THREE from 'three';
import { appendFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';

const dt = 1 / 60, v = new THREE.Vector3();
// ---- a moment kept: numbers, words, vectors, and small plain objects of them
function take(o, deep = 2) {
  const s = {};
  for (const k in o) {
    const x = o[k], t = typeof x;
    if (t === 'number' || t === 'boolean' || t === 'string') s[k] = x;
    else if (x?.isVector3 || x?.isQuaternion) s[k] = { a: x.toArray() };
    else if (deep && x && x.constructor === Object) s[k] = { o: take(x, deep - 1) };
  }
  return s;
}
function put(o, s) { for (const k in s) { const x = s[k]; if (typeof x !== 'object') o[k] = x; else if (x.a) o[k]?.fromArray?.(x.a); else if (o[k]) put(o[k], x.o); } }

export class Watch {
  constructor(C, f) {
    this.C = C; this.f = f; this.where = ''; this.hits = []; this.lock = null; this.guns = new Map(); this.keep = []; this.tick = 0; this.spiteAt = -99; this.lastHit = -99; this.sides = 0; this.soon = []; this.shots = 0; this.quick = [];
    const g = this.gf = new Flight({ pitch: 0 }), G = this.G = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight: g });
    G.enabled = false; this.struck = false; { const h = G._hitPlayer.bind(G); G._hitPlayer = m => { this.struck = true; h(m); }; }
    const near = p => { let b = null, d = 500; for (const e of C.enemies) if (e.alive) { const q = e.pos.distanceTo(p) - (e.ship && !e.site ? 90 : 0); if (q < d) { d = q; b = e; } } return b; };
    this.near = near;
    const name = e => !e ? '?' : e.fort ? `${C.cruiser?.up ? 'cruiser' : C.submarine?.up ? 'submarine' : 'fortress'} ${e.fort.kind ?? e.kind}` : e.ace ? `rival ${e.ace.name ?? ''}`.trim() : e.kind;
    const on = C.onEvent; C.onEvent = (n, a, b, c) => {
      if (n === 'threat') {
        if (a) { this.lock = { e: a, t: C.now }; if (C.now - this.lastHit < 6) this.soon.push([+(C.now - this.lastHit).toFixed(1), C.level.id]); } else this.lock = null;
      }
      if (n === 'enemy:spite') this.spiteAt = C.now;
      if (n === 'respawn' || n === 'down') this.guns.clear();
      on?.(n, a, b, c);
    };
    const launch = C._launch.bind(C); C._launch = (pos, dir, sp, target, mine, quiet, by) => {
      const m = launch(pos, dir, sp, target, mine, quiet, by);
      if (m && target === PLAYER_TARGET) { const e = near(pos), L = this.lock; this.shots++; m.src = name(e); m.toldAt = L && L.e === e ? L.t : L ? L.t : null; m.leftAt = C.now; m.off = Math.round(e?.dist ?? pos.distanceTo(f.pos)); this.lock = null; }
      return m;
    };
    const round = C._foeRound.bind(C), fire = C.tracers.fire.bind(C.tracers); let from = null;
    C.tracers.fire = (...a) => { const t = fire(...a); if (t) t.src = from; return t; };
    C._foeRound = (p, k, M = C.player) => {
      if (M === C.player) { const e = near(p), id = e ?? k; let g = this.guns.get(id); if (!g || C.now - g.last > 5) this.guns.set(id, g = { first: C.now, last: C.now, name: `${name(e)} guns (${k.gunHit})`, sum: 0, at: [] }); g.last = C.now; from = g; } else from = null;
      round(p, k, M); from = null;
    };
    const flak = C._flakAt.bind(C); C._flakAt = (e, ...a) => { const was = C.flak.map(b => b.t); flak(e, ...a); C.flak.forEach((b, i) => { if (b.t > 0 && was[i] <= 0) { b.src = name(e); let g = this.guns.get(b.src); if (!g || C.now - g.last > 8) this.guns.set(b.src, g = { first: C.now, last: C.now, name: `${name(e)} flak (${b.hit})` }); g.last = C.now; b.g = g; } }); };
    const burst = C._burst.bind(C); C._burst = b => { this.b = b; burst(b); this.b = null; b.g = null; };
    const hp = C._hitPlayer.bind(C); C._hitPlayer = m => { this.m = m; hp(m); this.m = null; };
    const strike = C._tracerHits.bind(C); C._tracerHits = () => { this.inT = true; strike(); this.inT = false; };
    const hurt = C._hurt.bind(C); C._hurt = (n, why = 'hit') => {
      const P = C.player, was = P.damage, dead = P.dead; hurt(n, why);
      if (dead || (P.damage === was && !P.dead)) return;
      this.note(P.damage - was, why, P.dead);
    };
  }
  start(where) { this.where = where; this.lock = null; this.guns.clear(); this.keep.length = 0; this.spiteAt = -99; this.lastHit = -99; for (const m of this.C.missiles) m.src = ''; }
  aimed() {
    const C = this.C; let n = C.threat ? 1 : 0, L = []; for (const m of C.missiles) if (m.alive && m.target === PLAYER_TARGET) L.push(m);
    for (const g of this.guns.values()) if (C.now - g.last < 1.5) n++;
    if (C.now - this.spiteAt < 13 && C.enemies.some(e => e.alive && e.mood === 'spite')) n++;
    return n + L.length;
  }
  step() {
    const C = this.C, f = this.f; this.tick++;
    let L = null; for (const m of C.missiles) if (m.alive && m.target === PLAYER_TARGET) (L ??= []).push(m);
    if (L?.length > 1) { let wide = false; for (const a of L) for (const b of L) if (a !== b && v.copy(a.pos).sub(f.pos).normalize().dot(b.pos.clone().sub(f.pos).normalize()) < 0.5) wide = true; if (wide) this.sides++; }
    if (L && this.tick % 15 === 0) {
      this.keep.push({ t: C.now, f: take(f), M: L.map(m => ({ id: m, s: take(m) })), c: { now: C.now, restAt: C.restAt, clearAt: C.clearAt, effort: C.effort }, v: { pullDir: C.pullDir.toArray(), wasFwd: C.wasFwd.toArray() }, P: { damage: 0, dead: false, flares: C.player.flares, flareT: C.player.flareT, flareAt: C.player.flareAt, flareNo: C.player.flareNo, flareUntil: C.player.flareUntil, invuln: 0 } });
      if (this.keep.length > 44) this.keep.shift();
    }
  }
  // the kept moment flown again, for nine seconds: does this missile still hit?
  again(k, m, act) {
    const G = this.G, g = this.gf, r = Math.random; let n = 7; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
    G.reset(); G.level = this.C.level; G.up = this.C.up; put(g, k.f); g.tune = this.f.tune; Object.assign(G, k.c); G.pullDir.fromArray(k.v.pullDir); G.wasFwd.fromArray(k.v.wasFwd); Object.assign(G.player, k.P);
    const x = k.M.find(o => o.id === m); if (!x) { Math.random = r; return null; }
    const q = G.missiles[0]; put(q, x.s); q.alive = true; q.target = PLAYER_TARGET; q.ribbon = -1; q.by = null; q.bomb = null;
    const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }; this.struck = false; let now = k.t;
    for (let i = 0; i < 540 && q.alive && q.target && !this.struck; i++) {
      if (act.flare && q.pos.distanceTo(g.pos) < 2400) { G.flare(); act = {}; }
      if (act.pull && q.eta < G.fair.window + 0.3) { inp.x = act.pull[0]; inp.y = act.pull[1]; } 
      g.update(dt, inp); if (g.shift.lengthSq() > 0) G.shift(g.shift); G.update(dt, inp, now); now += dt;
    }
    Math.random = r; return !this.struck;
  }
  note(n, why, dead) {
    const C = this.C, P = C.player, m = this.m, h = { lv: C.level.id, who: this.who, where: this.where, t: +C.now.toFixed(1), n, dead, why, src: '', lock: null, air: null, aimed: this.aimed() + (m ? 1 : 0), since: this.lastHit < 0 ? null : +(C.now - this.lastHit).toFixed(1) };
    if (why === 'hit') {
      if (m) {
        h.src = `${m.src || '?'} missile`; h.lock = m.toldAt == null ? null : +(C.now - m.toldAt).toFixed(2); h.air = +(C.now - m.leftAt).toFixed(2); h.off = m.off; h.flares = P.flares;
        const at = s => { let b = null; for (const k of this.keep) if (k.M.some(o => o.id === m) && k.t >= m.leftAt - 0.01 && (!b || Math.abs(C.now - k.t - s) < Math.abs(C.now - b.t - s))) b = k; return b; };
        h.can = [3, 2, 1.2].map(s => { const k = at(s); if (!k) return null; const pulls = [[0, 1], [0.8, 1], [-0.8, 1]].map(pull => this.again(k, m, { pull })), fl = k.P.flares > 0 ? this.again(k, m, { flare: true }) : null; return [pulls.filter(x => x).length, fl]; });
        { const k = at(3) ?? at(2); h.soft = k ? [[0.5, 0.6], [-0.5, 0.6], [1, 0], [-1, 0]].map(pull => (this.again(k, m, { pull }) ? 1 : 0)) : null; }          // (a careful half pull to either side; the stick only sideways)
        { const k = at(2); h.ctl = k ? this.again(k, m, {}) : null; }          // (nothing done: it ought to hit)
      } else { h.src = 'ram'; h.lock = +(C.now - this.spiteAt).toFixed(1); }
      this.lastHit = C.now;
    } else if (why === 'gun') {
      let best = null; for (const g of this.guns.values()) if (!/flak/.test(g.name) && C.now - g.last < 4 && (!best || g.last > best.last)) best = g;
      const t = this.inT && this.C.tracers.items.find(t => !t.alive && t.foe && t.src && t.pos.distanceTo(P.pos) < 60); const g = t?.src ?? best;
      h.src = g?.name ?? 'guns ?'; if (g && g.first <= C.now) { h.lock = +(C.now - g.first).toFixed(2); g.at ??= []; g.at.push([C.now, n]); g.at = g.at.filter(a => C.now - a[0] < 5); h.run = g.at.reduce((a, b) => a + b[1], 0); }
    } else if (why === 'flak') { const g = this.b?.g; h.src = g?.name ?? `${C.cruiser?.up ? 'cruiser' : C.submarine?.up ? 'submarine' : 'fortress'} flak`; if (g) h.lock = +(C.now - g.first).toFixed(2); }
    else h.src = `own flying: ${why}`;
    this.hits.push(h);
  }
}

export async function audit({ game, combat, flight, fly, pilot, inp, levels, flights, only, setSkill, stick, react, fresh, list, tag, seed }) {
  // (hands that come late: what he does now is what he meant to do then)
  const past = [], real = pilot; pilot = () => { real(); const n = Math.round((react?.() ?? 0) * 60); if (!n) { past.length = 0; return; } past.push([inp.x, inp.y, inp.boost, inp.brake, inp.gun]); if (past.length > n) [inp.x, inp.y, inp.boost, inp.brake, inp.gun] = past.shift(); else { inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; } };
  mkdirSync('shots', { recursive: true });
  if (/free|mood/.test(process.env.FAIR) && !process.env.NOCALLS) (await import('../src/calls.js')).installCalls();          // (as the arsenal does in the game; NOCALLS=1: the waves alone, to compare)
  const file = `shots/fair-${tag}.jsonl`, W = new Watch(combat, flight), t0 = Date.now(); writeFileSync(file, '');
  const upd = combat.update.bind(combat); combat.update = (...a) => { upd(...a); W.step(); };
  const say = (row, secs) => { for (const h of W.hits) appendFileSync(file, JSON.stringify(h) + '\n'); appendFileSync(file, JSON.stringify({ sum: 1, ...row, secs: Math.round(secs), shots: W.shots, sides: W.sides, soon: W.soon }) + '\n'); W.hits.length = 0; W.shots = W.sides = 0; W.soon = []; };
  for (const level of levels) for (const who of (process.env.WHO ?? 'fair,slow').split(',')) {
    combat.setLevel(level); setSkill(who); W.who = who === 'fair' ? 'middling' : who === 'slow' ? 'poor' : who;
    if (process.env.FAIR === 'mood') { for (let i = 0; i < flights; i++) { fresh?.(); mood({ game, combat, flight, pilot, inp, stick, seed, W, n: i, level }); } continue; }
    if (process.env.FAIR !== 'free') for (const m of list) {
      if (only && only[0] !== 'all' && !only.includes(m.id)) continue;
      for (let i = 0; i < flights; i++) { W.start(m.name); const r = fly(m, i * 17 + 3); say({ lv: level, who: W.who, where: m.name, won: r.won, losses: r.losses }, r.time); }
      console.log(level, W.who, m.name, Math.round((Date.now() - t0) / 1000), 's');
    }
    else for (let i = 0; i < flights; i++) {
      fresh?.(); seed(101 + i * 31); game.mode = 'free'; game.begin({ mode: 'free' }); combat.enabled = true; let now = 0, wave = 0, at = 0;
      while (now < 3000 && combat.wave <= 20) {
        if (combat.wave !== wave) { wave = combat.wave; at = now; W.start(`free flight, wave ${wave}`); }
        // (the great ships want a pilot of their own: two and a half minutes of each, then it goes; and a wave that will not end is ended)
        if (now - at > 150) { combat.fortress.clear(); combat.cruiser.clear(); combat.submarine.clear(); for (const e of combat.enemies) if (e.alive) combat.remove(e); combat.waveTimer = 2; at = now; }
        pilot(); inp.x *= stick(); inp.y *= stick();
        const P = combat.player; flight.update(dt, P.dead ? { ...inp, x: 0, y: 0 } : inp); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
        combat.update(dt, inp, now); now += dt;
      }
      say({ lv: level, who: W.who, where: 'free flight', won: combat.wave > 20, losses: combat.player.losses }, now); combat.enabled = false; game.end();
      console.log(level, W.who, 'free flight', i, 'to wave', wave, Math.round(now), 'game s', Math.round((Date.now() - t0) / 1000), 's');
    }
  }
}

// Ten minutes of free flight, ten seconds a line. Dull: nothing within 3.5 km, no lock and no missile either way. Full: three or more things aimed at him at once.
function mood({ game, combat: C, flight, pilot, inp, stick, seed, W, n, level }) {
  seed(211 + n * 37); game.mode = 'free'; game.begin({ mode: 'free' }); C.enabled = true; W.start('free flight'); W.hits.length = 0;
  let now = 0, dull = 0, full = 0, run = 0, runs = [], fired = 0, kills = 0, note = []; const on = C.onEvent;
  C.onEvent = (e, a, b, c) => { if (e === 'launch' && a.mine) fired++; if (e === 'kill') kills++; if (e === 'wave') note.push(`WAVE ${a} (${b})`); if (e === 'call') note.push(`CALL ${b} ${a}`); if (/^(down|pair:alone|friend:help|enemy:home|enemy:spite|driven|resupply|sites|convoy|fortress:up|cruiser:up|submarine:up)$/.test(e)) note.push(e); on?.(e, a, b, c); };
  const K = C.calls, was = K?.o.news, most = (+process.env.MIN || 10) * 60; if (K) K.o.news = (e, a, b) => { if (e === 'call') note.push(`call ${b} ${a}`); was(e, a, b); };          // (MIN: minutes, ten)
  const tot = { dull: 0, full: 0, hit: 0 }, waves = {}, loud = !process.env.BRIEF;
  for (let i = 1; now < most; i++) {
    pilot(); inp.x *= stick(); inp.y *= stick(); const P = C.player;
    flight.update(dt, P.dead ? { ...inp, x: 0, y: 0 } : inp); if (flight.shift.lengthSq() > 0) C.shift(flight.shift); C.update(dt, inp, now); now += dt;
    let near = 1e9, up = 0; for (const e of C.enemies) if (e.alive) { if (!e.ship) up++; near = Math.min(near, e.pos.distanceTo(flight.pos) - (e.fort ? 1500 : 0)); }          // (round 22: ships count too: a skimmer or a great ship is not nobody)
    const mine = C.missiles.some(m => m.alive && m.mine), aim = W.aimed();
    if (near > 3500 && !aim && !mine && !P.dead) { dull++; run++; } else { if (run > 360) runs.push(`${Math.round((now - run / 60))} s: ${Math.round(run / 60)} s${up ? '' : ' (sky empty)'} ${C.calls?.phase ? (C.calls.phase === 'two' ? 'two calls' : C.calls.kind) : `wave ${C.wave}`}`); run = 0; }
    if (aim >= 3) full++;
    { const w = waves[C.wave] ??= { t: 0, dull: 0, full: 0, last: 0, calm: 0, lost: 0, dead: 0, by: {} }; w.t += dt; if (near > 3500 && !aim && !mine && !P.dead) w.dull += dt; if (aim >= 3) w.full += dt; if (up === 1) w.last += dt; if (!aim && up) w.calm += dt; if (aim >= 3) for (const g of W.guns.values()) if (C.now - g.last < 1.5) w.by[g.name] = (w.by[g.name] ?? 0) + dt; while (W.hits.length > (w.seen ?? 0)) { const h = W.hits[w.seen ??= 0]; w.seen++; w.lost += h.n; if (h.dead) w.dead++; } }
    if (i % 600 === 0) {
      const lost = W.hits.reduce((a, h) => a + h.n, 0), by = [...new Set(W.hits.map(h => h.src))].join(', ');
      if (loud) console.log(`${String(Math.round(now)).padStart(4)} s  wave ${C.wave}  up ${String(up).padStart(2)}  nearest ${up ? (near / 1000).toFixed(1).padStart(4) : '   -'} km  dull ${(dull / 60).toFixed(0).padStart(2)}  full ${(full / 60).toFixed(1).padStart(4)}  fired ${fired}  kills ${kills}  lost ${String(lost).padStart(3)}  armour ${String(100 - C.player.damage).padStart(3)}  ${note.join('; ')}${by ? '  < ' + by : ''}`);
      tot.dull += dull / 60; tot.full += full / 60; tot.hit += lost; dull = full = fired = kills = 0; note = []; W.hits.length = 0; for (const k in waves) waves[k].seen = 0;
    }
  }
  if (K) K.o.news = was;
  const wave1 = C.wave, lost1 = C.player.losses; C.onEvent = on; C.enabled = false; game.end();
  for (const k in waves) { const w = waves[k], r = Math.round; console.log(`   wave ${k}: ${r(w.t)} s, one left for ${r(w.last)}, nothing aimed at him ${r(w.calm)}, dull ${r(w.dull)}, full ${r(w.full)}; armour lost ${w.lost}, jets ${w.dead}  ${Object.entries(w.by).map(x => `${x[0]} ${r(x[1])}`).join(', ')}`); }
  console.log(`${level} ${W.who} ${n}: wave ${wave1}, ${lost1} jets lost; dull ${Math.round(tot.dull)} s, full ${Math.round(tot.full)} s; longest dull spells: ${runs.join(', ') || 'none over 8 s'}\n`);
}
