// Are the marks for guns at the player too many? Whole fights with ships' guns, bombers and gunships in plain Node, flown by the stand-in pilot of
// pilotwatch.node.mjs, with the real gunfire (src/gunfire.js) and the real marks (src/warning.js). For each: rounds at him a second, the share of
// the time a dash stands at the edge, how many at once, how often one appears, how often the word GUNS comes, and the armour lost.
// usage: node tools/gunswatch.node.mjs [easy,normal,hard]        exits 1 if they are up more than half of a fight or come and go more than 24 times a minute
import * as THREE from 'three';
import { Ctx } from './svgcanvas.mjs';
import { setup, step, pilot, seed } from './pilotwatch.node.mjs';
globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const el = () => ({ hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, addEventListener() {}, append() {}, querySelector: () => null });
globalThis.document ??= { getElementById: () => null, createElement: el, body: el(), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
const { CameraRig } = await import('../src/flight.js'), { game, on, emit } = await import('../src/game.js'), { Hud } = await import('../src/hud.js'), { installWarning } = await import('../src/warning.js');
const ctx = new Ctx(), hud = game.hud = new Hud({ clientWidth: 844, clientHeight: 390, width: 844, height: 390, getContext: () => ctx }); hud.resize();
const camera = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000);
const FIGHTS = { 'four escorts': [['escort', 4]], 'escorts, cargo ships and fighters': [['escort', 2], ['cargo', 3], ['fighter', 3]], 'bombers and a gunship': [['heavy', 3], ['gunship', 1], ['fighter', 2]] };
Object.assign(game, { store: { get: (k, d) => d, set() {} }, controls: { on: {}, pad: false }, sound: { say() {}, play() {} }, toast() {}, params: new URLSearchParams('') });
Object.defineProperties(game, { started: { get: () => true, configurable: true }, paused: { get: () => false, configurable: true } });
let now = null, joined = false, bad = 0, guns = null; const P = new THREE.Vector3(); const words = [];
const proxy = new Proxy({}, { get: (_, k) => { const v = now[k]; return typeof v === 'function' ? v.bind(now) : v; }, set: (_, k, v) => { now[k] = v; return true; } });
for (const level of (process.argv[2] ?? 'easy,normal,hard').split(',')) for (const [name, mix] of Object.entries(FIGHTS)) {
  const sum = { secs: 0, fire: 0, edge: 0, two: 0, three: 0, comes: 0, word: 0, hurt: 0, rounds: 0, long: 0 };
  for (let dice = 1; dice <= 3; dice++) {
    seed(dice); const F = setup(level, [9000, 900, 52000]), c = now = F.combat; F.now = 100 * dice + (joined ? 1000 : 0);
    Object.assign(game, { combat: joined ? game.combat : proxy, flight: F.flight }); c.onEvent = (n, a, b, d) => emit(n, a, b, d);
    if (!joined) { guns = installWarning(game, { label: (g, t, x, y) => words.push(t), radio: () => {} }).guns; joined = true; }
    for (const q of guns.spots) q.t = q.show = -99;
    // (ships lie at sea right under him, and he has no missiles to sink them from afar: he goes in with the gun, again and again)
    const at = F.flight.pos, ships = mix.filter(([k]) => k === 'escort' || k === 'cargo').flatMap(([k, n]) => Array(n).fill(k));
    for (const [kind, n] of mix) if (!ships.includes(kind)) c.spawn(n, { kind });
    if (ships.length) { c.fireMissile = () => {}; for (const e of c.spawnShips(ships.map((kind, i) => ({ kind, x: at.x + (i % 2 ? 800 : -500), z: at.z - 2600 - 600 * i, heading: 0.6, speed: 8 })))) if (e) e.armour = 1e5; }
    const rig = new CameraRig(camera); let was = 0, word = false, up = 0, lost = 0;
    for (let i = 0; i < 90 * 60; i++) {
      if (ships.length && !(c.target?.ship && c.target.alive) && i % 60 === 0) c.target = c.enemies.find(e => e.alive && e.ship && !e.site) ?? c.target;
      pilot(F); const r0 = c.gunfire.last; step(F); if (c.gunfire.last !== r0) sum.rounds++;
      if (c.player.dead) break; if (c.player.damage > lost) sum.hurt += c.player.damage - lost; lost = c.player.damage; if (lost > 60) lost = c.player.damage = 20;
      if (i % 3) continue;
      rig.update(1 / 20, F.flight, { ...F.inp, lookX: 0, lookY: 0, lookActive: false }, 844 / 390); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      words.length = 0; let n = 0;
      ctx.clearRect(); hud.view = 'chase'; hud.draw(c, camera, F.flight, F.now, false); emit('hud', hud, camera, F.now);
      for (const q of guns.spots) if (guns.seen(q, F.now) > 0.1 && !hud._project(P.copy(q.pos), camera).on) n++;
      const t = 0.05; sum.secs += t; if (F.now - c.gunfire.last < 1) sum.fire += t; if (n) { sum.edge += t; up += t; sum.long = Math.max(sum.long, up); } else up = 0; if (n > 1) sum.two += t; if (n > 2) sum.three += t; if (n > was) sum.comes += n - was; was = n;
      const w = words.includes('GUNS'); if (w && !word) sum.word++; word = w;
    }
  }
  const m = sum.secs / 60, pc = x => `${Math.round(100 * x / sum.secs)}%`, fail = sum.edge / sum.secs > 0.5 || sum.comes / m > 24; if (fail) bad++;
  console.log(`${fail ? 'TOO MANY ' : ''}${level}, ${name}: ${(sum.rounds / sum.secs).toFixed(1)} rounds a second at him, under fire ${pc(sum.fire)}, dashes ${pc(sum.edge)} (two ${pc(sum.two)}, three ${pc(sum.three)}), the longest ${sum.long.toFixed(0)} s, ${(sum.comes / m).toFixed(1)} come a minute, GUNS ${(sum.word / m).toFixed(1)} a minute, ${(sum.hurt / m).toFixed(0)} armour a minute`);
}
process.exit(bad ? 1 : 0);
