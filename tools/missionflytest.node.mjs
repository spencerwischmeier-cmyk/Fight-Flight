// Flies every mission from take-off to the end in plain Node: the real fight (src/combat.js), the real jet
// (src/flight.js) and the real mission wiring (src/missions.js) behind a stand-in page, flown by the same simple
// pilot the arsenal's test uses (steer at the target, fire when locked, flare when a missile is close). In a mission
// with bombers the pilot goes for the nearest bomber first, as a player is told to.
// usage: node tools/missionflytest.node.mjs [level, default normal] [flights of each mission, default 3]
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { MISSIONS } from '../src/mission-data.js';
import { score, rank, clock, wrap, limits } from '../src/mission-logic.js';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { readFileSync } from 'node:fs';

// a stand-in page: every element takes whatever is done to it and shows nothing
const el = () => ({ hidden: false, textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, firstChild: { textContent: '' }, lastChild: { textContent: '' }, children: [], firstElementChild: null,
  addEventListener(type, fn) { (this.heard ??= {})[type] = fn; }, append() {}, focus() {}, setAttribute() {}, closest() { return el(); }, querySelector() { return null; }, querySelectorAll() { return []; } });
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) ?? (els.set(id, el()), els.get(id)), querySelector: () => el(), createElement: () => el() };
const { game, emit } = await import('../src/game.js');
const { install } = await import('../src/missions.js');

const dt = 1 / 60, level = ['easy', 'normal', 'hard'].includes(process.argv[2]) ? process.argv[2] : 'normal', flights = +(process.argv[3] ?? 3);
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// The fight throws dice. Here they are loaded, so a flight can be repeated exactly.
function seed(n) { Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };

const flight = new Flight({ pitch: 0 });
const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, reset: false };
const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
combat.onEvent = (name, a, b, c) => emit(name, a, b, c);
combat.setEnabled(false); combat.setLevel(level);
const kept = new Map([['missions', JSON.stringify(Object.fromEntries(MISSIONS.map(m => [m.id, { cleared: true, rank: 'C', score: 1 }])))]]);      // every mission open
const said = [], ended = [], skies = [], told = [], prepared = [];
Object.assign(game, {
  scenery: { islands: [{ name: 'Harrow', x: 36200, z: 28400 }, { name: 'Kiln Head', x: 19000, z: 47800 }, { name: 'Stonewake', x: 25350, z: 12750 }], base: { x: 36900, z: 27700, height: 30, heading: 0, island: 'Harrow' }, setSky(name) { skies.push(name); return true; }, prepareSky(name) { prepared.push(name); } },
  flight, combat, world, rig: {}, ui: { start: el() }, params: new URLSearchParams(''), started: false,
  store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) },
  toast() {}, sound: { say(key) { said.push(key); return true; }, sting() {}, setScene() {}, beep() {}, click() {}, radio: { queue: [] } },
  arsenal: { get level() { return combat.level.id; }, kinds: ['fighter', 'ace', 'heavy', 'drone'] },
  begin(opts) { game.started = true; combat.reset(); combat.enabled = false; emit('begin', opts); },
  end() { if (!game.started) return; game.started = false; combat.reset(); emit('end'); },
});
install();
// The real islands, for the flights that want the ground under them (the others fly over a flat sea, as before):
// the scenery's answers, handed to the mission, the fight and the jet the way the real game hands them on.
const isles = buildIslands(), G = (x, z) => heightAt(isles, x, z);
let land = false;
function ground(on) {
  land = on;
  game.scenery.heightAt = on ? G : undefined;
  combat.ground = on ? G : undefined; combat.landBetween = on ? (a, b) => landBetween(isles, a, b) : undefined;
  flight.ground = on ? G : undefined;
}
const { on } = await import('../src/game.js');
on('mission:end', r => ended.push(r));
on('mission:objective', o => told.push({ text: o.text, done: o.done, total: o.total, at: (o.at ?? []).map(p => ({ ...p })) }));       // (a copy: the places move)

// idle: the pilot does nothing at all (and cannot be hurt), to see what the enemy does when left alone
function flyMission(m, dice, special = null, idle = false) {
  seed(dice);
  said.length = 0; told.length = 0;
  if (!game.missions.start(m.id)) return null;
  if (special) combat.setSpecial?.(special);
  const c = combat, f = flight, inp = { ...still }, v = new THREE.Vector3();
  const run = game.missions.run;
  let now = 0, far = 0, out = false;
  const pilot = () => {
    // bombers first: the nearest one still on its way
    const bombers = game.missions.bombers;
    if (bombers.length && (!c.target || c.target.kind !== 'heavy')) {
      let best = null;
      for (const e of bombers) if (e.alive && (!best || e.pos.distanceToSquared(f.pos) < best.pos.distanceToSquared(f.pos))) best = e;
      if (best) { c.target = best; c.lock = 0; c.locked = false; }
    }
    // then, with the sky clear, the nearest cargo ship still under way (as the briefing says: they are the objective)
    const cargo = game.missions.cargo;
    if (cargo.length && c.alive === 0 && (!c.target || c.target.kind !== 'cargo')) {
      let best = null;
      for (const e of cargo) if (e.alive && (!best || e.pos.distanceToSquared(f.pos) < best.pos.distanceToSquared(f.pos))) best = e;
      if (best) { c.target = best; c.lock = 0; c.locked = false; c.picked = true; }
    }
    // and the same for targets on the ground: the radar first, as Sundial asks, then whichever is nearest
    const sites = game.missions.targets;
    if (sites.length && c.alive === 0 && (!c.target || !c.target.site || !c.target.alive)) {
      let best = sites.find(e => e.alive && e.kind === 'radar') ?? null;
      if (!best) for (const e of sites) if (e.alive && (!best || e.pos.distanceToSquared(f.pos) < best.pos.distanceToSquared(f.pos))) best = e;
      if (best) { c.target = best; c.lock = 0; c.locked = false; c.picked = true; }
    }
    const t = c.target;
    inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
    if (t) {
      v.copy(t.pos).sub(f.pos);
      const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
      far = Math.max(far, d);
      inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
      if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
      if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
      // a target on the ground cannot be turned onto from on top of it (a jet circles it for ever): once close, fly
      // out to three and a half kilometres at a safe height, then come back in for another run
      if (!t.site) out = false;
      else if (d < 1300) out = true;
      else if (d > 3500) out = false;
      if (t.site && out) {
        const away = Math.atan2(-v.dot(f.right), -v.dot(f.forward));
        inp.x = Math.max(-1, Math.min(1, away * 3)); inp.y = Math.max(-1, Math.min(1, (1400 - f.pos.y) / 600 - f.forward.y * 3)); inp.boost = 1; inp.brake = 0;
      }
      if (special && c.special) {
        const W = c.special, ready = c.now >= c.sp.ready && c.rounds[W.id] > 0 && c.sp.burst === 0;
        let ahead = 0;
        if (W.lock === 'multi') for (const e of c.enemies) if (e.alive && e.dist < W.range && v.copy(e.pos).sub(f.pos).normalize().dot(f.forward) > Math.cos(W.cone)) ahead++;
        const suits = W.lock === 'none' ? d < 1300 && Math.abs(ex) < 0.2 : W.lock === 'single' ? d > 3500 : ahead >= 2;
        c.setWeapon(ready && suits ? 'special' : 'standard');
        if (c.weapon === 'special' && (W.lock === 'none' ? Math.hypot(ex, ey) < 0.05 : W.lock === 'multi' ? c.sp.locks >= 2 : c.locked)) c.fireMissile();
      }
      if ((c.weapon ?? 'standard') === 'standard' && c.locked) c.fireMissile();
    }
    // (over land the height that matters is the height above the ground, here and a few seconds ahead)
    const under = land ? Math.max(G(f.pos.x, f.pos.z), G(f.pos.x + f.forward.x * 700, f.pos.z + f.forward.z * 700), G(f.pos.x + f.forward.x * 1400, f.pos.z + f.forward.z * 1400)) : 0;
    if (f.pos.y - under < 500 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
    if (c.inbound > 0 && c.player.flares > 0) {
      for (const mm of c.missiles) if (mm.alive && mm.target === PLAYER_TARGET && mm.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
    }
  };
  while (!run.over && now < 1200) {
    // (idle may be a rule: a pilot who flies the first of it and then does nothing)
    if (typeof idle === 'function' ? idle(run) : idle) { c.player.invuln = 60; inp.x = inp.y = inp.boost = inp.brake = 0; } else pilot();
    f.update(dt, c.player.dead ? still : inp);
    if (f.shift.lengthSq() > 0) c.shift(f.shift);
    c.update(dt, inp, now);
    now += dt;
    emit('tick', dt, inp, now);
  }
  const r = run.result ?? run.abandon(), s = score(m, r);
  game.end();
  return { won: r.won, why: r.why, phase: r.phase, friendKills: r.friendKills, rows: s.rows, time: Math.round(r.time), kills: r.kills, sunk: r.sunk, wrecked: r.wrecked, built: run.sites, gun: r.gunKills, leaks: r.leaks, damage: Math.round(r.damage), losses: r.losses, score: s.total, rank: rank(m, s.total, r.won), lines: new Set(said).size, far: Math.round(far) };
}

for (const m of MISSIONS.filter(x => !x.convoy && !x.low && !x.fort)) {       // (the escort, the low run and the hunt have pilots of their own: missionninetest and missiontentest)
  let wins = 0;
  const out = [];
  for (let k = 1; k <= flights; k++) {
    const r = flyMission(m, k);
    if (!r) { check(`${m.name}: starts`, false); break; }
    if (r.won) wins++;
    out.push(r);
    console.log(`     ${m.name}, flight ${k} (${level}): ${r.won ? 'won, rank ' + r.rank : 'lost: ' + r.why}, ${clock(r.time)}, ${r.kills} kills (${r.gun} gun)${r.sunk ? ', ' + r.sunk + ' sunk' : ''}${r.built ? ', ' + r.wrecked + ' of ' + r.built + ' targets' : ''}${m.leaks ? ', ' + r.leaks + ' through' : ''}, damage ${r.damage}, shot down ${r.losses}, ${r.score} points, ${r.lines} radio lines`);
  }
  check(`${m.name}: the stand-in pilot wins it on ${level} (${wins} of ${out.length} flights)`, wins * 2 > out.length, JSON.stringify(out.map(r => r.why)));
}
{
  // left alone, the bombers of Mission 2 fly to the island and the base is lost
  const m = MISSIONS.find(x => x.id === 'harrow-watch'), r = m && flyMission(m, 1, null, true);
  if (m) check(`${m.name}: bombers left alone reach the island, and too many through loses it`, r.won === false && r.why === 'leak' && r.leaks >= 3 && r.time > 150 && r.time < 400, JSON.stringify(r));
  // (missions.js used to hold each bomber on its line every frame and clear it out of the fight by hand)
  if (m) check(`${m.name}: the fight flies the bombers there and takes them out itself`, !/_clear|mDue|\.target = |\.locked = |function aim|function leave/.test(readFileSync(new URL('../src/missions.js', import.meta.url), 'utf8')));
  if (m) check(`${m.name}: the base is the display's to mark, so the news points at nothing more`, told.length > 0 && told.every(o => o.at.length === 0), JSON.stringify(told.at(-1)));
}
{
  // left alone, the cargo ships of Mission 4 sail to the island, and the second one there loses it
  const m = MISSIONS.find(x => x.id === 'salt-road'), r = m && flyMission(m, 1, null, true);
  // (two on Normal, which both come from the first convoy; Easy allows a third, and that one is in the second)
  const most = m ? limits(m, level).leaks : 0;
  if (m) check(`${m.name}: cargo ships left alone reach the island, and ${most} there loses it`, r.won === false && r.why === 'leak' && r.leaks === most && r.time > 300 && r.time < (most > 2 ? 800 : 720), JSON.stringify(r));       // (round 7: Salt Road's friendly pair may sink one of the first convoy, so the second leak can be the second convoy's)
  const first = told.find(o => o.at.length), isle = game.scenery.islands[1];
  const far = p => Math.hypot(wrap(p.x - isle.x), wrap(p.z - isle.z));       // (the world laps under a jet that flies straight on for seven minutes)
  if (m) check(`${m.name}: the news points at both cargo ships and at where they are going`, first?.at.length === 3 && first.at.filter(p => p.name === 'Cargo ship').length === 2 && first.at.some(p => p.name === 'Kiln Head' && far(p) < 1), JSON.stringify(first));
  // (the nearest cargo ship to the island in each report: it only ever closes, until it arrives and the next one is the nearest)
  const ships = told.filter(o => o.at.some(p => p.name === 'Cargo ship')).map(o => Math.min(...o.at.filter(p => p.name === 'Cargo ship').map(far)));
  const jumps = ships.filter((d, i) => i > 0 && d > ships[i - 1] + 1).length;
  if (m) check(`${m.name}: and keeps up with the ships as they close on the island`, ships.length > 50 && ships[0] > 8000 && ships.at(-1) < 4500 && jumps <= 3, `${ships.length} reports, ${Math.round(ships[0])} m to ${Math.round(ships.at(-1))} m, ${jumps} jumps`);
  if (m) check(`${m.name}: nothing is pointed at once the mission is over`, game.missions.marks.length === 0 && game.missions.goal === null && game.missions.cargo.length === 0);
}
{
  // the hold: three minutes, however the fight goes, and the sky each mission asks for
  const m = MISSIONS.find(x => x.id === 'midnight-hold'), r = m && flyMission(m, 2);
  // (the three minutes do not run while the jet is down, so a flight with losses takes a few seconds longer)
  if (m) check(`${m.name}: held for three minutes and relieved`, r.won ? r.time >= 181 && r.time <= 205 && said.includes('mHold') && (said.includes('mRelief') || said.includes('mFlawless')) : r.why === 'down', JSON.stringify(r));
  check('each mission is flown under its own sky', MISSIONS.filter(x => !x.fort).every(x => skies.includes(x.sky)) && skies.at(-1) === 'night', [...new Set(skies)].join(' '));
}
{
  // the strike: eight targets built on the island, all destroyed, and the display pointed at the island meanwhile
  const m = MISSIONS.find(x => x.id === 'cold-morning'), r = m && flyMission(m, 3);
  if (m) check(`${m.name}: eight targets are built and a win means all eight destroyed`, r.built === 8 && (!r.won || r.wrecked === 8), JSON.stringify(r));
  if (m) check(`${m.name}: the news points at Stonewake while targets stand`, told.some(o => o.at.some(p => p.name === 'Stonewake')) && told.some(o => o.text === 'Knock out the radar' && o.total === 1) && told.some(o => o.text === 'Destroy the targets' && o.total === 8), JSON.stringify(told.at(-1)));
  if (m) check(`${m.name}: Sundial's lines for it are said`, ['mSites', 'mTargets'].every(k => said.includes(k)), said.join(' '));
  // left alone nothing is destroyed and nothing ends: a strike waits for the pilot
  const idle = m && flyMission(m, 1, null, true);
  // and on the real Stonewake: the targets up on its terraces and summit, the hill in the way of the far ones,
  // the jet held off the ground and the fight judging every brush with it
  if (m) {
    ground(true);
    const real = [1, 2, 3].map(k => flyMission(m, k));
    ground(false);
    for (const x of real) console.log(`     ${m.name} over the real island (${level}): ${x.won ? 'won, rank ' + x.rank : 'lost: ' + x.why}, ${clock(x.time)}, ${x.kills} kills, ${x.wrecked} of ${x.built} targets, damage ${x.damage}, shot down ${x.losses}, ${x.score} points`);
    check(`${m.name}: the stand-in wins it over the real island too (${real.filter(x => x.won).length} of 3 flights)`, real.filter(x => x.won).length >= 2 && real.every(x => x.built === 8), JSON.stringify(real.map(x => x.why)));
  }
  if (m) check(`${m.name}: left alone, the targets stand and the mission goes on`, idle.won === false && idle.why === 'quit' && idle.wrecked === 0 && idle.built === 8, JSON.stringify(idle));
}
{
  // the last one: six aces, the leader tougher than the rest; and with all seven cleared the campaign is done
  const m = MISSIONS.find(x => x.id === 'long-shadows');
  let tough = 0, plain = 0;
  const stop = m && on('wave', () => {});
  const seen = m && on('tick', () => { for (const e of combat.enemies) if (e.alive && e.kind === 'ace') { if (e.maxHp > plain && plain) tough = Math.max(tough, e.maxHp); plain = plain ? Math.min(plain, e.maxHp) : e.maxHp; } });
  const r = m && flyMission(m, 2);
  seen?.(); stop?.();
  if (m) check(`${m.name}: six aces and two fighters, and the leader has more armour than the others`, (!r.won || r.kills + r.friendKills === 8) && tough > plain * 1.4, `${JSON.stringify({ ...r, rows: 0 })} leader ${tough}, others ${plain}`);
  if (m) check(`${m.name}: the aces, the leader and the enemy leader are all heard`, ['mAces', 'a7Cold', 'eAce'].every(k => said.includes(k)) && (said.includes('e7Leader') || said.includes('e7Shot')), said.join(' '));
  const c = game.missions.campaign;
  check('with every mission cleared the campaign is done, and says so to the rest of the game', c.done && c.missions === MISSIONS.length && c.rows.every(x => x.cleared && x.rank) && c.score > 0, JSON.stringify({ done: c.done, score: c.score, time: c.time, rank: c.rank }));
}
{
  // a fight that takes bombers and ships to a goal by itself (combat.honoursGoal, the arsenal's from round 4):
  // what missions.js does by hand stands aside, and the mission still counts everything that gets there
  const m4 = MISSIONS.find(x => x.id === 'salt-road'), m2 = MISSIONS.find(x => x.id === 'harrow-watch'), isle = game.scenery.islands[1];
  // (written to hold whether or not the fight under test really does: this copy's does not yet, the merged one will)
  const most = limits(m4, level).leaks, sent = [], real = combat.spawnShips, was = combat.honoursGoal;
  combat.honoursGoal = true;
  combat.spawnShips = function (list) { sent.push(...list.map(d => ({ ...d }))); return real.call(this, list); };
  let told1 = -1, left1 = -1, nose = null, late = null;
  const stop = on('tick', () => {
    const ms = game.missions;
    if (told1 < 0 && ms.current === m4 && ms.cargo.length === 2) { const e = ms.cargo[0]; emit('arrive', e, combat.shipsAlive); told1 = ms.run.leaks; left1 = ms.cargo.length; late = [ms.run.sunk, (combat._kill(e, 'missile'), ms.run.sunk), ms.run.leaks]; }
    if (nose === null && ms.current === m2 && ms.bombers.length === 2) { const e = ms.bombers[0]; nose = (wrap(ms.goal.x - e.pos.x) * e.fwd.x + wrap(ms.goal.z - e.pos.z) * e.fwd.z) / Math.hypot(wrap(ms.goal.x - e.pos.x), wrap(ms.goal.z - e.pos.z)); }
  });
  const r4 = flyMission(m4, 1, null, true), r2 = flyMission(m2, 1, null, true);
  stop(); combat.spawnShips = real;
  const short = sent.map(d => d.goal ? Math.hypot(wrap(d.goal.x - isle.x), wrap(d.goal.z - isle.z)) : -1);
  // (the escort leads, so its berth is one place further in; the first cargo ship's is where the old ring was)
  check('honoursGoal: every ship of a convoy is given a berth on its own line, the first cargo ship\'s where it would have been through', sent.length >= 3 && sent.every(d => d.goal?.reach > 0) && [0, 1, 2].every(i => Math.abs(short[i] - (m4.goal.reach + (i - 1) * 430)) < 5), short.map(Math.round).join(' '));
  check("honoursGoal: the fight's 'arrive' counts a cargo ship through, once", told1 === 1 && left1 === 1, `${told1} through, ${left1} still under way`);
  check('honoursGoal: a cargo ship sunk at its berth after it is through counts once: still through, not sunk as well', late && late[0] === 0 && late[1] === 0 && late[2] === 1, JSON.stringify(late));
  // (the rest arrive by the fight's own word where it gives one, or at the backstop ring further in where it does not)
  check('honoursGoal: the ships left alone are still counted through, and too many loses it', r4.won === false && r4.why === 'leak' && r4.leaks === most && (most === 1 || r4.time > 300), JSON.stringify(r4));
  check('honoursGoal: bombers left alone still reach the island and lose the base', nose !== null && r2.won === false && r2.why === 'leak', JSON.stringify(r2));
  console.log(`     a bomber as it is sent in, with the turning left to the fight: nose ${nose?.toFixed(2)} on its goal (1 is straight at it)`);
  // and with the switch off again the old way is back: ships with no goal of their own
  sent.length = 0;
  combat.honoursGoal = false;
  combat.spawnShips = function (list) { sent.push(...list.map(d => ({ ...d }))); return real.call(this, list); };
  flyMission(m4, 1, null, true);
  combat.spawnShips = real; combat.honoursGoal = was;
  {
    // a ship that has tied up where it was sent, with nothing said, is counted through all the same
    combat.honoursGoal = true;
    let tied = -1;
    const st2 = on('tick', () => { const ms = game.missions; if (ms.current !== m4) return; if (tied < 0 && ms.cargo.length === 2) { const e = ms.cargo[0]; e.pos.x = ms.goal.x + ms.goal.reach + 300; e.pos.z = ms.goal.z; e.speed = 0; e.vel?.set?.(0, 0, 0); tied = 0; } else if (tied === 0 && ms.run.leaks >= 1) tied = combat.ships?.filter?.(x => x.alive && x.kind === 'cargo').length ?? -2; });
    game.missions.start(m4.id);
    for (let i = 0, now = 0; i < 600 && tied <= 0; i++) { combat.player.invuln = 60; flight.update(dt, still); combat.update(dt, still, now); now += dt; emit('tick', dt, still, now); }
    st2(); game.end(); combat.honoursGoal = was;
    check('honoursGoal: a cargo ship that has stopped at its berth is counted through and left afloat', tied === 2, String(tied));
  }
  check('without it the ships are sent as before, with no goal of their own', sent.length >= 3 && sent.every(d => d.goal === undefined));
}
{
  // the screens, as far as a stand-in page can show them: the briefing knows the aircraft, Change aircraft goes to
  // the hangar and comes back to the same briefing, and the closing screen opens from the list and the last debrief
  const tap = (id, target) => els.get(id)?.heard?.click?.({ target: target ?? { closest: () => null } });
  const text = id => els.get(id)?.textContent ?? '', pick = id => tap('mission-rows', { closest: () => ({ dataset: { mission: id }, disabled: false }) });
  const opened = [];
  game.progress = { airframe: { id: 'x1', name: 'TH-1 Test Heavy', short: 'Test Heavy', kind: 'Heavy fighter', armour: 1.3, missiles: 70, fly: { top: 0.9, thrust: 1, turn: 0.85, roll: 0.9 } }, owns: () => true };
  game.hangar = { isOpen: false, open(o) { opened.push(o); this.isOpen = true; }, close() { this.isOpen = false; } };
  game.missions.open();
  check('screens: a finished campaign says so on the list and offers its report', els.get('list-sub').hidden === false && new RegExp(`^Complete · Test Heavy: \\d+ of ${MISSIONS.length} cleared$`).test(text('list-sub')) && els.get('list-end').hidden === false, text('list-sub'));
  pick('cold-morning');
  check('screens: the briefing names the aircraft and its kind, and works the sky out ahead', text('br-jet') === 'Aircraft: TH-1 Test Heavy · Heavy fighter.' && text('br-name') === 'Cold Morning' && prepared.at(-1) === 'dawn' && els.get('br-change').hidden === false, `${text('br-jet')} ${prepared.at(-1)}`);
  check('screens: the advice says a tough aircraft fits the strike', /^Tough and well armed.* Your Test Heavy fits\.$/.test(text('br-suits')), text('br-suits'));
  check('screens: the strike allows five lives on Normal', level !== 'normal' || /shot down 5 times/.test(text('br-limits')), text('br-limits'));
  pick('long-shadows');
  check('screens: and that it is not built for the last fight, without locking anything', /not built for it: fly with care\.$/.test(text('br-suits')) && typeof els.get('br-launch').heard?.click === 'function', text('br-suits'));
  tap('br-change');
  check('screens: Change aircraft opens the hangar on its aircraft and puts the briefing away', opened.length === 1 && opened[0]?.tab === 'jets' && els.get('mission').hidden === true);
  emit('frame', 1 / 60);
  check('screens: while the hangar is open the briefing stays away', els.get('mission').hidden === true);
  game.progress.airframe = { id: 'x2', name: 'TL-2 Test Light', kind: 'Light fighter', armour: 0.8, missiles: 50, fly: { top: 1.05, thrust: 1, turn: 1.25, roll: 1.2 } };
  game.hangar.close(); emit('frame', 1 / 60);
  check('screens: when it closes the same briefing comes back, with the aircraft now chosen', els.get('mission').hidden === false && els.get('mission-brief').hidden === false && text('br-name') === 'Long Shadows' && text('br-jet') === 'Aircraft: TL-2 Test Light · Light fighter.' && /Your TL-2 Test Light fits\.$/.test(text('br-suits')), `${text('br-name')} ${text('br-jet')} ${text('br-suits')}`);
  emit('frame', 1 / 60);
  tap('br-back'); tap('list-end');
  const c = game.missions.campaign;
  check('screens: the closing screen shows the overall rank, the totals and Sundial reads the first act\'s last word, not his goodbye (five missions are still to come)', els.get('mission-end').hidden === false && els.get('mission-list').hidden === true && text('end-letter') === c.rank && /^[\d,]+ points$/.test(text('end-total')) && /Quickest times add up to \d+:\d\d\./.test(text('end-best')) && said.includes('mEnd1') && !said.includes('mEnd3'), `${text('end-letter')} ${text('end-total')} ${text('end-best')}`);
  tap('end-list');
  check('screens: Missions goes back to the list', els.get('mission-list').hidden === false && els.get('mission-end').hidden === true);
  // the last debrief: after the last mission is won the main button is the campaign report
  const last = MISSIONS.at(-1), r = flyMission(last, 1, null, run => { if (run.time > 1 && !run.over) run._end(true, 'won'); return true; });       // (won by hand: how it is flown is not what is looked at here)
  check('screens: the last debrief names the aircraft flown and leads on to the second act', !r.won || (text('db-next') === 'Next mission' && els.get('db-next').dataset.mission === 'long-swell' && els.get('db-next').hidden === false && / · TL-2 Test Light$/.test(text('db-sub')) && ended.at(-1).jet === 'x2'), `${text('db-next')} | ${text('db-sub')} | ${ended.at(-1)?.jet}`);
  if (r.won) { game.missions.open(); tap('list-end'); check('screens: and the report is on the list', els.get('mission-end').hidden === false && els.get('mission-debrief').hidden === true); }
  // that flight went on the Test Light's own record: the list and the report now tell the two aircraft apart
  const mine = game.missions.list.find(x => x.id === last.id).mine, rec = JSON.parse(kept.get('missions'))[last.id];
  check('screens: the flight is on that aircraft\'s own record, and the list knows it', !r.won || (rec.by?.x2?.name === 'TL-2 Test Light' && mine?.rank === rec.by.x2.rank && mine.time === rec.by.x2.fast), JSON.stringify(rec.by));
  check('screens: the report says how far that aircraft has got', !r.won || new RegExp(`^(All ${MISSIONS.length} flown in: TL-2 Test Light\\.|No single aircraft has flown all ${MISSIONS.length} yet: the TL-2 Test Light has \\d+\\.)$`).test(text('end-jets')), text('end-jets'));
  tap('end-menu');
  game.progress = undefined; game.hangar = undefined;
}
{
  // friends that are seen: the relief flight that ends Midnight Hold, and two wingmen against Thorn flight's leader.
  // What they shoot down comes off the jets left and is never the player's; no mission is won by leaving it to them.
  const m5 = MISSIONS.find(x => x.id === 'midnight-hold'), m7 = MISSIONS.find(x => x.id === 'long-shadows');
  let came = [], gone = 0, nearest = 1e9, first = 1e9;
  const s1 = on('friends', n => came.push([n, Math.round(game.missions.run?.time ?? -1), game.missions.run?.phase])), s2 = on('friend:gone', () => gone++);
  const s3 = on('tick', () => { for (const f of game.missions.friends) if (f.alive) { const d = f.pos.distanceTo(flight.pos); if (first > 1e8) first = d; nearest = Math.min(nearest, d); } });
  // (how near they get in the seconds left hangs on where the last bombers led the player: one flight in five was over the
  // line before round 11 as well. So it is the middle of three flights that is judged, against the same 2,500 m.)
  const nears = []; for (const k of [1, 3]) { nearest = first = 1e9; flyMission(m5, k); nears.push(nearest); }
  came = []; gone = 0; nearest = first = 1e9;
  const r5 = flyMission(m5, 2); nears.push(nearest); nears.sort((a, b) => a - b);
  console.log(`     Midnight Hold: relief flight ${JSON.stringify(came)}, first seen ${Math.round(first)} m off, nearest ${Math.round(nearest)} m, their kills ${r5.friendKills}, the player's ${r5.kills}`);
  check('Midnight Hold: the relief flight of two flies in over the last quarter of a minute, and Sundial says it is in sight', came.length === 1 && came[0][0] === 2 && came[0][1] >= 165 && came[0][1] <= 215 && said.includes('m5Sight') && (said.includes('mRelief') || said.includes('mFlawless')), JSON.stringify(came));
  check('Midnight Hold: it is sent from far off and is seen to arrive: within two kilometres before the end', first > 4000 && nears[1] < 2500, `${Math.round(first)} m, then ${nears.map(Math.round).join(', ')} m`);
  check('Midnight Hold: its kills are not the player\'s, and the news of the mission says both', ended.at(-1).id === m5.id && ended.at(-1).kills === r5.kills && ended.at(-1).friendKills === r5.friendKills);
  came = []; nearest = 1e9; first = 1e9; gone = 0;
  let lastBy = '';
  const s7 = on('kill', (left, how) => { lastBy = how; });
  const r7 = flyMission(m7, 2), wing = came.slice(), near7 = first, home7 = said.includes('m7Alone'), row7 = r7.rows.find(x => x[0] === 'Shot down by friends');
  console.log(`     Long Shadows: wingmen ${JSON.stringify(wing)}, joined ${Math.round(near7)} m off, their kills ${r7.friendKills}, the player's ${r7.kills}, ${r7.score} points (${r7.rank})`);
  check('Long Shadows: two wingmen join for the leader\'s flight and not before, close enough to see', wing.length === 1 && wing[0][0] === 2 && wing[0][2] === 1 && near7 < 600 && said.includes('wJoin'), JSON.stringify(wing));
  check('Long Shadows: what they shoot down comes off the jets left and is not the player\'s: no kill, no points', r7.won && r7.kills + r7.friendKills === 8 && r7.friendKills <= 3 && ended.at(-1).kills === r7.kills && (r7.friendKills === 0 || (row7 && row7[2] === 0)) && r7.rows[0][1] === String(r7.kills), JSON.stringify({ ...r7, rows: r7.rows.slice(0, 3) }));
  check('Long Shadows: after two kills between them the wingmen are sent home, and Sundial says the rest are the player\'s', r7.friendKills < 2 || home7 || lastBy === 'friend', `${r7.friendKills} kills, said ${home7}, the last of all by ${lastBy}`);          // (when their second is the last jet there is, the mission is over and there is nothing to say)
  s7();
  // a pilot who does nothing: the three aces come one at a time and no wingman comes to deal with them
  came = [];
  const lazy = flyMission(m7, 2, null, true);
  check('Long Shadows: a pilot who does nothing never gets past the three aces, with no friends to do it for them', lazy.won === false && lazy.kills < 3 && lazy.friendKills === 0 && lazy.phase === 0 && came.length === 0, JSON.stringify({ ...lazy, rows: 0 }));          // (his gun fires by itself at what crosses his nose, so one of them may fall to it, about one flight in four)
  // a pilot who beats the three aces and then leaves the leader's flight to the wingmen: they take their share and go home
  came = []; gone = 0;
  const half = flyMission(m7, 2, null, run => run.phase >= 1);
  console.log(`     Long Shadows, the leader's flight left to the wingmen: ${half.won ? 'won' : 'not won'}, their kills ${half.friendKills}, the player's ${half.kills}, wingmen gone home ${gone}`);
  check('Long Shadows: left to the wingmen the leader\'s flight is not won: they take two or so and go home', half.won === false && half.kills === 3 && half.friendKills <= 3 && came.length === 1 && game.missions.friends.length === 0, JSON.stringify({ ...half, rows: 0 }));
  // Salt Road (round 7): a friendly pair goes in on the first convoy. What it sinks is a ship sunk and nobody's
  // points, it goes home after one, and a pilot who does nothing still loses the mission.
  const m4 = MISSIONS.find(x => x.id === 'salt-road');
  came = []; gone = 0;
  const r4 = flyMission(m4, 2), pair = came.slice(), row4 = r4.rows.find(x => x[0] === 'Sunk by friends');
  console.log(`     Salt Road: the pair ${JSON.stringify(pair)}, sunk ${r4.sunk} in all, ${ended.at(-1).friendSunk ?? 0} of them by friends, ${r4.score} points (${r4.rank}), ${r4.won ? 'won' : 'not won: ' + r4.why}`);
  check('Salt Road: a friendly pair goes in on the first convoy, once', pair.length === 1 && pair[0][0] === 2 && pair[0][2] === 0 && said.includes('m4Pair'), JSON.stringify(pair));
  check('Salt Road: what the pair sinks is counted as sunk and is worth nothing to the player; they sink one at most and go home', (ended.at(-1).friendSunk ?? 0) <= 1 && ((ended.at(-1).friendSunk ?? 0) === 0 || (row4 && row4[2] === 0 && said.includes('m4PairHome'))), JSON.stringify({ friendSunk: ended.at(-1).friendSunk, row4 }));
  came = [];
  const lazy4 = flyMission(m4, 2, null, true);
  console.log(`     Salt Road left to the pair: ${lazy4.won ? 'won' : 'not won: ' + lazy4.why}, sunk ${lazy4.sunk}, through ${lazy4.leaks}`);
  check('Salt Road: left to the friendly pair it is not won', lazy4.won === false && lazy4.sunk <= 1, JSON.stringify({ ...lazy4, rows: 0 }));
  s1(); s2(); s3();
}
check('every mission that ended told the rest of the game', ended.length >= MISSIONS.length && ended.every(r => typeof r.won === 'boolean' && r.score >= 0), String(ended.length));
// ---- the gun run: a proving flight with ground targets, flown over the real Kiln Head with each aircraft's own
// fighting numbers (armour, rockets, gun) fitted the way the arsenal fits them. Gun and rockets only (round 6): the
// stand-in strafes, in low with rockets and the gun from close in, off and round again.
function flyStrike(a, dice = 1) {
  const { was, kit } = { was: game.progress, kit: { id: a.id, armour: a.armour ?? 1, missiles: a.missiles ?? 60, special: a.special ?? 1, gun: a.gun ?? 1, engines: a.engines ?? 1 } };
  seed(dice); ground(true);
  game.progress = { airframe: a };
  flight.setAirframe?.(a.fly);
  let res = null, now = 0, out = false, built = 0, armed = true;
  const stop = on('proving:end', r => { res = r; });
  if (game.missions.prove('strike')) {
    combat.setUpgrades?.(null, kit);
    const c = combat, f = flight, inp = { ...still }, v = new THREE.Vector3();
    built = game.missions.targets.length;
    while (game.started && now < 400) {
      const sites = game.missions.targets;
      if (sites.length && (!c.target || !c.target.site || !c.target.alive)) {
        let best = null;
        for (const e of sites) if (e.alive && (!best || e.pos.distanceToSquared(f.pos) < best.pos.distanceToSquared(f.pos))) best = e;
        if (best) { c.target = best; c.lock = 0; c.locked = false; c.picked = true; }
      }
      const t = c.target;
      inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0;
      if (t) {
        v.copy(t.pos).sub(f.pos);
        const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
        inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
        if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
        if (d < 400) out = true; else if (d > 2200) out = false;       // (a strafing run: off at 400 m, round again from 2,200 m)
        if (out) { const away = Math.atan2(-v.dot(f.right), -v.dot(f.forward)); inp.x = Math.max(-1, Math.min(1, away * 3)); inp.y = Math.max(-1, Math.min(1, (600 - f.pos.y) / 600 - f.forward.y * 3)); inp.boost = 1; }
        if (!out && d < 1500 && Math.hypot(ex, ey) < 0.035) c.fireMissile();       // rockets, nose on (the gun fires itself close in)
        if (now > 0.1) armed = armed && c.player.ammo === 0 && c.weapon === 'special' && c.special?.id === 'cinder';       // (from the first frame on: the test re-arms the jet as the arsenal does, a moment after the start)
      }
      const under = Math.max(G(f.pos.x, f.pos.z), G(f.pos.x + f.forward.x * 700, f.pos.z + f.forward.z * 700), G(f.pos.x + f.forward.x * 1400, f.pos.z + f.forward.z * 1400));
      if (f.pos.y - under < 120 && f.forward.y < 0.1) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
      if (c.inbound > 0 && c.player.flares > 0) for (const mm of c.missiles) if (mm.alive && mm.target === PLAYER_TARGET && mm.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
      f.update(dt, c.player.dead ? still : inp);
      if (f.shift.lengthSq() > 0) c.shift(f.shift);
      c.update(dt, inp, now);
      now += dt;
      emit('tick', dt, inp, now);
    }
  }
  if (game.started) game.end();
  stop(); ground(false); game.progress = was; flight.setAirframe?.({ top: 1, thrust: 1, turn: 1, roll: 1 }); combat.setUpgrades?.(null, null);
  return res ? { ...res, built, armed, after: combat.weapon, losses: combat.player.losses } : null;
}
// (the gun run is switched off for the player: it has no medal times yet. It is given some here for the flight, so
// what is there keeps working until it is finished: the targets stand on the island and can all be destroyed.)
{
  const { AIRFRAMES } = await import('../src/airframes.js');
  const { COURSES, isBuilt } = await import('../src/mission-proving.js');
  const off = !isBuilt('strike'), kept2 = COURSES.strike.medals;
  COURSES.strike.medals = { gold: 60, silver: 80, bronze: 110 };
  const rows = ['aj8', 'sf26', 'tb12'].map(id => ({ id, o: flyStrike(AIRFRAMES.find(x => x.id === id), 1) }));
  COURSES.strike.medals = kept2;
  for (const r of rows) console.log(`     gun run, ${r.id}: ${r.o ? `${r.o.won ? r.o.time + ' s' : 'out of time ' + r.o.gates + '/6'} (${r.o.added} s of it for damage), ${r.o.built} targets built` : 'did not start'}`);
  check('gun run (switched off for the player): its six targets stand on Kiln Head and a strafing stand-in destroys most of them, all six in two aircraft of three', rows.every(r => r.o?.course === 'strike' && r.o.built === 6 && r.o.gates >= 4) && rows.filter(r => r.o.won && r.o.gates === 6 && r.o.time < COURSES.strike.limit + 60).length >= 2, JSON.stringify(rows.map(r => r.o)));
  check('gun run: it is flown with the gun and rockets only (no missiles, the rockets lent and brought up), and the jet has its own weapons back after', COURSES.strike.arms === 'guns' && rows.every(r => r.o.armed && r.o.after === 'standard'), JSON.stringify(rows.map(r => [r.o.armed, r.o.after])));
  check('gun run: it is not offered to the player until it has medal times', off && !isBuilt('strike') && game.missions.proving.courses.strike.medals.gold === 0);
  check('gun run: nothing of it is left behind', game.missions.targets.length === 0 && game.missions.goal === null && game.missions.course === null && !game.started);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
