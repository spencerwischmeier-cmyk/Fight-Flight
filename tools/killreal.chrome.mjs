// Real kills, as he sees them, on the real page: the game flies itself frame by frame by our own clock (sixty to the second, however slow the machine), a real missile goes after a
// real enemy, and only the frames that are wanted are drawn. Also: the skimmer (chased, from ahead, its charges, its end), a bomber's fall, a high trail, standing fires.
//   timeout 440 node tools/killreal.chrome.mjs [names, or name*] ...      W, H: one picture (640 x 300); Q: quality (best). shots/killreal.jpg, written again after every fourth picture
//   DPR=2: a phone's sharpness; CROP=420x300: only that much of each picture, round what is hit (K.mark, or K.e), point for point; COLS
//   DRY=1: no browser; the same scenes in plain Node (tools/wholepage.mjs), saying where things are and whether they are in the picture: try a new scene this way first
import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawnSync } from 'child_process';
const root = process.env.ROOT ?? path.resolve(import.meta.dirname, '..'), t0 = Date.now(), w = +(process.env.W ?? 640), h = +(process.env.H ?? 300), DRY = !!process.env.DRY, say = (...a) => console.log(`${Math.round((Date.now() - t0) / 1000)} s`, ...a);
// What a scene may use, inside the page: G, C, f (the flight), V, and K: K.at(x, y, z, heading in degrees, speed) the jet; K.foe(kind, metres ahead, aside, up); K.shoot(e) a real missile of his
// own; K.go(seconds) with nothing drawn; K.until(test, seconds); K.eye(where, [back, up, aside], fov) an eye of its own (null: the game's chase); K.pic(name) one picture
const KIT = `
  const f = G.flight, V = THREE.Vector3, C = G.combat, P = C.player, K = { O: [25600, 1500, 38400] };
  K.at = (x, y, z, h = 0, v = 260) => { f.levelOut?.(); f.pos.set(x, y, z); f.heading = h * Math.PI / 180; f.pitch = f.bank = 0; f._sync?.(); f.path?.copy(f.forward); f.speed = v; P.pos.copy(f.pos); P.vel.copy(f.forward).multiplyScalar(v); };
  K.clean = () => { for (const q of C.enemies) { C._clear?.(q); q.alive = false; q.sink = 0; q.wreck = false; q.fall = 0; } C._sweep?.(); for (const L of [C.bits, C.missiles, C.parts]) for (const b of L) b.alive = false; for (const T of [C.ribbons, C.trails]) for (const r of T.items) { r.used = r.open = false; r.dirty = true; } for (const s of C.jet.moment?.blasts ?? []) s.born = -9; C.ends.force = ''; C.target = null; K.see = null; P.damage = 0; P.dead = false; P.invuln = 1e9; G.world.reset = true; let a = 7; Math.random = () => (a = (a * 16807) % 2147483647) / 2147483647; };
  K.foe = (kind, ahead, aside = 0, up = 0, v = 240) => { const e = C.spawn(1, { kind, hold: 99 })[0]; e.pos.copy(f.pos).addScaledVector(f.forward, ahead).add(new V(aside, up, 0)); e.fwd.copy(f.forward); e.speed = v; e.vel.copy(e.fwd).multiplyScalar(v); e.dist = ahead; C.target = e; e.k = { ...e.k, evade: false, flareAt: 0, spoof: 0 }; e.holdCourse = true; e.hp = Math.min(e.hp, 45); return K.e = e; };          // (it flies straight on: he is after the picture, not the chase)
  K.shoot = e => { const r = new V(1, 0, 0).applyQuaternion(f.quat); C._launch(f.pos.clone().addScaledVector(r, 4).add(new V(0, -1.5, 0)), f.forward.clone(), 330, e, true); return C.missiles.find(m => m.alive && m.target === e); };
  K.go = async s => { await TICK(Math.max(1, Math.round(s * 60)), 0, 6); };          // (its last frames are drawn: what is built up from frame to frame, the clouds above all, was squares and crosses, and black specks on the jet)
  K.until = async (test, s) => { for (let i = 0; i < s * 60; i++) { if (test()) return i / 60; await TICK(1, 0); } return -1; };
  K.eye = (where, at, fov = 45) => { K.see = where && { where, at, fov }; };
  K.pic = async name => { await TICK(1, 2); await SHOT(name); };
  G.rig.__up ??= G.rig.update.bind(G.rig); G.rig.update = (...a) => { const r = G.rig.__up(...a), s = K.see, M = G.camera; if (s) { const p = s.where(), [b, u, i] = s.at, e = s.along?.() ?? null; if (e) { const x = -e.z, z = e.x; M.position.set(p.x - e.x * b + x * i, p.y + u, p.z - e.z * b + z * i); } else M.position.set(p.x + i, p.y + u, p.z + b); M.up.set(0, 1, 0); M.lookAt(p.x, p.y, p.z); M.fov = s.fov; M.updateProjectionMatrix(); M.updateMatrixWorld(); } return r; };
`;
import { POSTER } from './posterlab.mjs';
const kill = (name, ahead, end, times, kind = 'fighter', before = true) => `
  K.clean(); K.at(...K.O); await K.go(0.3); const e = K.foe('${kind}', ${ahead}, 40, 25); C.ends.force = '${end}'; await K.go(0.25); const m = K.shoot(e);
  ${before ? `await K.go(0.55); await K.pic('${name}-on-its-way');` : ''} const t = await K.until(() => !e.alive, 7); SAY('${name}: killed after', t.toFixed(2), 's, from', e.pos.distanceTo(f.pos).toFixed(0), 'm, end', e.end);
  let was = 0; for (const s of ${JSON.stringify(times)}) { if (s - was > 0.034) await K.go(s - was - 0.017); was = s; await K.pic('${name}-' + s); }`;
const skim = (o, does) => `K.clean(); C.ground = C.ground; K.at(K.O[0], ${o.y ?? 60}, K.O[2], 0, 230); const e = K.e = C.spawnSkimmer({ x: K.O[0] + ${o.aside ?? 0}, z: K.O[2] - ${o.ahead ?? 420}, heading: ${o.heading ?? 0}, hold: 99, armed: ${o.armed ?? false} }); e.hasGoal = true; e.gx = e.pos.x + e.fwd.x * 6e4; e.gz = e.pos.z + e.fwd.z * 6e4; C.target = e; await K.go(1.6); ${does}`;
// name: [sky, what happens]
const SCENES = {
  noon: ['noon', kill('noon', 640, 'dive', [0.05, 0.15, 0.35, 0.7, 1.4, 2.4])],
  ball: ['noon', kill('ball', 420, 'ball', [0.1, 0.5, 1.2], 'fighter', false)],
  skim: ['noon', skim({ ahead: 330 }, `await K.pic('skim-chase'); K.eye(() => e.pos, [-70, 6, 34], 48); K.see.along = () => e.fwd; await K.go(0.2); await K.pic('skim-ahead'); K.see.at = [40, 26, 60]; await K.go(0.2); await K.pic('skim-aside'); K.eye(null);
    P.invuln = 0; const real = C._hurt; C._hurt = () => {}; e.wing.armed = true; e.wing.seen = true; f.pos.set(e.pos.x, 60, e.pos.z + 900); f.speed = 250; f._sync?.(); const t = await K.until(() => e.wing.charges.some(c => c.up > 0.35), 9); SAY('a charge went up after', t.toFixed(1), 's'); await K.pic('skim-charge'); C._hurt = real; P.invuln = 1e9; e.wing.armed = false;`)],
  skimend: ['noon', skim({ ahead: 420 }, `C.ends.force = 'skip'; const u = new V(0, 0, 0); C.explode(u.copy(e.pos).setY(9), 1.6); C.ends.struck.copy(u); C.ends.struckAt = C.now; C._hitEnemy(e, 9999, 'missile'); K.eye(() => e.pos, [230, 40, 60], 45); await K.go(0.35); await K.pic('skimend-0.4'); await K.go(1.7); await K.pic('skimend-2'); await K.go(4.5); await K.pic('skimend-6.5');`)],
  high: ['noon', `K.clean(); K.at(K.O[0], 7300, K.O[2], 0, 250); const e = K.foe('fighter', 700, 60, 60); e.holdCourse = true; e.hp = e.maxHp = 1e6; for (let i = 0; i < 5 * 60; i++) { e.pos.y = Math.max(e.pos.y, 7340); await TICK(1, 0); } K.eye(() => e.pos, [420, 60, 130], 45); await K.go(0.1); SAY('its trail', e.trail, C.trails.items[e.trail]?.len); await K.pic('high');`],
  burn: ['noon', `K.clean(); K.at(K.O[0], 120, K.O[2], 0, 200); const at = new V(K.O[0], 0, K.O[2] - 900), sh = C.spawnShips([{ kind: 'escort', x: at.x + 260, z: at.z - 500, heading: 65, calm: true }])[0]; C.scars.add(at, 0, 34, 1, 100); const u = at.clone().setY(22); K.e = { pos: u, kind: 'fire', alive: true }; K.eye(() => u, [150, 12, 30], 48); await K.go(3); C._hitEnemy(sh, 99999, 'missile'); await K.go(5); await K.pic('burn-wreck'); K.see.where = () => sh.pos; K.see.at = [420, 60, 60]; await K.go(3); await K.pic('burn-ship');`],
  dusk: ['dusk', kill('dusk', 640, 'roll', [0.05, 0.3, 0.8, 1.8])],
  bomber: ['dusk', `K.clean(); K.at(...K.O); await K.go(0.2); const e = K.foe('heavy', 430, 50, 30, 200); C.ends.force = 'roll'; await K.go(0.1); const u = e.pos.clone().add(new V(9, 0, 4)); C.explode(u, 1.2); C.ends.struck.copy(u); C.ends.struckAt = C.now; C._hitEnemy(e, 999, 'missile'); await K.go(0.35); await K.pic('bomber-0.5'); K.eye(() => e.pos, [150, 20, 70], 50); await K.go(1.6); SAY('its smoke', e.trail, C.trails.items[e.trail]?.len); await K.pic('bomber-2'); await K.go(2); await K.pic('bomber-4');`],
  skimdusk: ['dusk', skim({ ahead: 330 }, `K.eye(() => e.pos, [-62, 5, -30], 48); K.see.along = () => e.fwd; await K.go(0.2); await K.pic('skim-dusk');`)],
  burndusk: ['dusk', `K.clean(); K.at(K.O[0], 120, K.O[2], 0, 200); const at = new V(K.O[0], 0, K.O[2] - 900), sh = C.spawnShips([{ kind: 'escort', x: at.x + 260, z: at.z - 500, heading: 65, calm: true }])[0]; C.scars.add(at, 0, 34, 1, 100); const u = at.clone().setY(22); K.e = { pos: u, kind: 'fire', alive: true }; K.eye(() => u, [150, 12, 30], 48); await K.go(3); C._hitEnemy(sh, 99999, 'missile'); await K.go(5); await K.pic('burndusk-wreck'); K.see.where = () => sh.pos; K.see.at = [420, 60, 60]; await K.go(3); await K.pic('burndusk-ship');`],
  night: ['night', kill('night', 560, 'dive', [0.05, 0.3, 0.9, 2])],
};
// (round 22) a whole fight in one picture, with his own jet in it (tools/posterlab.mjs stages it), and each enemy by itself from close by, along its own way: [kind, back, up, aside, fov]
const poster = (sky, name, secs) => [sky, `K.clean(); K.at(25622, 463, 38335 + 230 * ${secs}, 0, 230); const cam = { position: new V(25600, 470, 38400) }; K.eye(() => ({ x: 25610, y: 520, z: 37400 }), [1000, -50, -10], 50);
  const HOLD = left => { K.at(25622, 463, 38335 + 230 * left, 0, 230); f.bank = -0.32; f.pitch = 0.06; f._sync?.(); }, NEXT = () => TICK(1, 0); ${POSTER.replace('SECS', secs).replace('V = THREE.Vector3, ', '')} K.e = J[0].e; HOLD(0); lay(0); await K.pic('${name}');`];
// (640 m: under the clouds. At 1,500 half the pictures of round 24 were taken inside one, and shreds of it hung on the aircraft)
const near = (sky, list) => [sky, list.map(([kind, name, b, u, i, fov = 45, how = '']) => `{ K.clean(); K.at(K.O[0], 640, K.O[2]); await K.go(0.1); const e = K.foe('${kind}', 420, 0, 0); if (e) { e.hp = 1e6; ${how} K.eye(() => e.pos, [${b}, ${u}, ${i}], ${fov}); K.see.along = () => e.fwd; await K.go(0.5); await K.pic('${name}'); } }`).join('\n')];
// (round 26) a missile strikes one he is chasing, so far ahead: what he sees of it from behind as he flies on. K.mark: the middle of the crop
const struck = (name, ahead, end, times) => `K.clean(); K.at(K.O[0], 900, K.O[2]); await K.go(0.2); { const e = K.foe('fighter', ${ahead}, 0, 20); C.ends.force = '${end}'; await K.go(0.3); K.mark = e.pos.clone(); K.mark.x += ${ahead} * 0.02; window.K_AT = () => K.mark; C.explode(e.pos, 1.05); C.ends.struck.copy(e.pos); C.ends.struckAt = C.now; C._hitEnemy(e, 999, 'missile');
  let was = 0; for (const s of ${JSON.stringify(times)}) { if (s - was > 0.034) await K.go(s - was - 0.017); was = s; await K.pic('${name}-' + s); } }`;
// the same one chased, whole and hurt: [kind, metres ahead, aside, up, share of its armour left, bank]
const chase = (sky, name, list) => [sky, list.map(([kind, ahead, aside, up, hp = 1, burn = 0.6], i) => `{ K.clean(); K.at(K.O[0], 640, K.O[2]); await K.go(0.1); const e = K.foe('${kind}', ${ahead}, ${aside}, ${up}, 262); if (e) { window.K_AT = () => e.pos; e.maxHp = 1e6; e.hp = 1e6 * ${hp}; C.ammoHold = 1; await K.go(${hp < 1 ? 1.6 : 0.4}); Object.defineProperty(e, 'burn', { get: () => ${burn}, set() {}, configurable: true, enumerable: true }); await K.pic('${name}-${kind}-${ahead}${hp < 1 ? '-hurt' + hp : ''}'); Object.defineProperty(e, 'burn', { value: 0, writable: true, configurable: true, enumerable: true }); } }`).join('\n')];
// (round 26) foul weather: a stroke 3.4 km ahead with its bolt, one inside a cloud, the rain from the seat; and one sky going over into the next, half way
const stroke = (name, x, z, bolt) => `{ const S = G.scenery.storm, c = f.pos; S.next = 1e9; let a = 41; S._rnd = () => (a = (a * 16807) % 2147483647) / 2147483647; S._strike(c, S.last); const s = S.strike; s.x = c.x + ${x}; s.z = c.z - ${z}; s.y = S.low + 900; s.distance = ${z}; s.bolt = ${bolt}; S._draw(0); S.next = 1e9; await K.pic('${name}'); }`;
SCENES.bolt = ['storm', `K.clean(); window.K_AT = null; window.K_WHOLE = true; K.at(K.O[0], 800, K.O[2], 0, 250); await K.go(3); ${stroke('storm-bolt', 700, 3400, true)} await K.go(1.5); ${stroke('storm-inside', -900, 2600, false)} await K.go(1.2); K.at(K.O[0], 500, K.O[2], 40, 250); f.bank = -0.4; G.rig.mode = 'cockpit'; await K.go(0.6); await K.pic('storm-seat'); ${stroke('storm-seat-bolt', 2600, 2800, true)} G.rig.mode = 'chase'; window.K_WHOLE = false;`];
// (round 26) ships as he comes at them out of the air: whole and shooting, burning, breaking, going down
const fleet = (sky, n) => [sky, `K.clean(); K.at(K.O[0], 330, K.O[2], 0, 210); const [a, b, c] = C.spawnShips([{ kind: 'escort', x: K.O[0] + 260, z: K.O[2] - 1900, heading: 55 }, { kind: 'cargo', x: K.O[0] + 700, z: K.O[2] - 2500, heading: 60, calm: true }, { kind: 'escort', x: K.O[0] - 420, z: K.O[2] - 2300, heading: 40, calm: true }]); c.hp = c.maxHp * 0.3;
  const real = C._hurt; C._hurt = () => {}; P.invuln = 0; let q = a; window.K_AT = () => q.pos; await K.go(1.2); for (let i = 0; i < 90 && !C.parts.some(p => p.alive && p.kind === 'flash' && p.age < 0.03 && p.pos.distanceTo(a.pos) < 160); i++) await TICK(1, 0); await K.pic('${n}-escort-1600'); await K.go(2.6); for (let i = 0; i < 90 && !C.parts.some(p => p.alive && p.kind === 'flash' && p.age < 0.03 && p.pos.distanceTo(a.pos) < 160); i++) await TICK(1, 0); await K.pic('${n}-escort-900');
  P.invuln = 1e9; q = c; await K.pic('${n}-burning'); q = b; await K.pic('${n}-cargo'); K.at(K.O[0] + 500, 260, K.O[2] - 1350, 0, 100); C._hitEnemy(b, 99999, 'missile'); await K.go(1.3); await K.pic('${n}-cargo-struck'); await K.go(9); K.at(K.O[0] + 560, 260, K.O[2] - 1500, 0, 100); await K.go(0.3); await K.pic('${n}-cargo-sinking'); C._hurt = real;`];
SCENES.fleet = fleet('noon', 'noon'); SCENES.fleetd = fleet('dusk', 'dusk');
SCENES.jetout = ['noon', `K.clean(); K.at(...K.O); await K.go(0.3); for (const s of [0.55, 0.3, 0.3, 0.6]) { await K.go(s); K.n = (K.n ?? 0) + 1; await K.pic('jet-noon-' + K.n); SAY(G.world.cloudAt(f.pos.x, f.pos.y, f.pos.z).toFixed(2), f.pos.toArray().map(Math.round)); }`];
Object.assign(SCENES, {
  k400: ['noon', struck('noon400', 400, 'dive', [0.5, 0.9, 1.4])], k1500: ['noon', struck('noon1500', 1500, 'dive', [0.5, 1.4])], k900d: ['dusk', struck('dusk900', 900, 'dive', [0.5, 0.9, 1.4])], k400d: ['dusk', struck('dusk400', 400, 'dive', [0.5, 0.9])], k400n: ['night', struck('night400', 400, 'dive', [0.5, 0.9, 1.4])],
  chase: chase('noon', 'noon', [['fighter', 200, 10, 12], ['ace', 200, 10, 12], ['heavy', 160, 10, 25], ['fighter', 250, 10, 12, 0.4], ['fighter', 250, 10, 12, 0.2]]), chased: chase('dusk', 'dusk', [['fighter', 200, 10, 12], ['heavy', 160, 10, 25], ['fighter', 250, 10, 12, 0.2]]), chasen: chase('night', 'night', [['fighter', 200, 10, 12], ['heavy', 160, 10, 25]]),
  poster: poster('dusk', 'poster-dusk', 9), posternoon: poster('noon', 'poster-noon', 9),
  close: near('noon', [['fighter', 'fighter-behind', 34, 9, 12], ['fighter', 'fighter-side', -4, 5, 30], ['fighter', 'fighter-ahead', -24, 5, 14], ['ace', 'ace-behind', 36, 12, -16], ['winged', 'winged-behind', 20, 7, 10], ['winged', 'winged-ahead', -17, 4, 11], ['drone', 'drone-behind', 17, 7, 9], ['drone', 'drone-ahead', -14, 1, 9], ['fighter', 'fighter-150m', 150, 12, 30, 40]]),
  ships: ['noon', `K.clean(); K.at(K.O[0], 150, K.O[2], 0, 200); const [a, b, c] = C.spawnShips([{ kind: 'escort', x: K.O[0], z: K.O[2] - 1500, heading: 40, calm: true }, { kind: 'cargo', x: K.O[0] + 900, z: K.O[2] - 1500, heading: 70, calm: true }, { kind: 'escort', x: K.O[0] - 900, z: K.O[2] - 1700, heading: 20, calm: true }]); c.hp = c.maxHp * 0.4; await K.go(7);
    for (const [e, n, at] of [[a, 'ship-escort', [150, 40, 190]], [b, 'ship-cargo', [190, 45, -230]], [c, 'ship-hurt', [170, 34, 190]], [a, 'ship-deck', [60, 26, 74]]]) { K.e = e; K.eye(() => e.pos.clone().setY(14), at, 42); K.see.along = () => e.fwd; await K.go(0.1); await K.pic(n); }`],
  closedusk: near('dusk', [['fighter', 'dusk-fighter-behind', 34, 8, -14], ['fighter', 'dusk-fighter-side', 4, 4, 32]]),
});
const want = process.argv.slice(2), has = q => Object.keys(SCENES).filter(n => q === n || (q.endsWith('*') && n.startsWith(q.slice(0, -1)))), names = want.length ? [...new Set(want.flatMap(has))] : Object.keys(SCENES);          // (in the order asked for)
const BEGIN = `G.takeoff.from = null; G.begin({ mode: 'free' }); if (G.takeoff.on) G.takeoff.skip?.(); C.setEnabled(false); C.convoys = false;`;

if (DRY) {
  const { openPage, frame } = await import('./wholepage.mjs'); const { doc } = openPage('http://localhost/index.html?nosw=1&nowarm=1&takeoff=0', {}); let bad = 0; const err = console.error; console.error = (...a) => { bad++; say('ERROR', a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); }; console.warn = () => {}; void err;
  await import(root + '/src/main.js'); for (let i = 0; i < 3000 && !doc.body.classList.contains('ready'); i++) await frame();
  const G = globalThis.__game, THREE = await import('three'), run = new (Object.getPrototypeOf(async () => {}).constructor)('G', 'THREE', 'TICK', 'SHOT', 'SAY', 'WHAT', KIT + 'globalThis.K = K; for (const [n, does] of WHAT) { try { await (new (Object.getPrototypeOf(async () => {}).constructor)("K", "G", "C", "f", "P", "V", "TICK", "SAY", does))(K, G, C, f, P, V, TICK, SAY); } catch (e) { console.error(n, e); } }');
  const tick = async (n, lit) => { for (let i = 0; i < n + (lit ? 1 : 0); i++) await frame(); };
  await new Function('G', 'C', BEGIN)(G, G.combat); await tick(20);
  const shot = async name => { const M = G.camera, e = globalThis.K.e, q = e?.pos.clone().project(M); say(name.padEnd(18), G.combat.world.cloudAt(M.position.x, M.position.y, M.position.z) > 0.05 ? 'IN A CLOUD' : '', e ? `${e.kind} ${e.alive ? 'alive' : 'down ' + e.end} ${e.pos.distanceTo(M.position).toFixed(0)} m from the eye, in the picture at ${q.x.toFixed(2)}, ${q.y.toFixed(2)}${q.z > 1 ? ' BEHIND' : ''}, ${e.pos.y.toFixed(0)} m up; the jet ${G.flight.pos.y.toFixed(0)}` : ''); };
  await run(G, THREE, tick, shot, say, names.map(n => [n, SCENES[n][1]])); say(bad ? `${bad} errors` : 'no errors'); process.exit(bad ? 1 : 0);
}

const { default: puppeteer } = await import('puppeteer-core');
const OUT = process.env.OUT ?? 'shots/killreal'; fs.mkdirSync(OUT, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'text/javascript' }); res.end(data); }); });
await new Promise(r => server.listen(0, r));
const files = []; let errors = 0;
const sheet = () => files.length && spawnSync('python3', ['-c', `import sys\nfrom PIL import Image, ImageDraw\nf = [Image.open(x) for x in sys.argv[2:]]\nw, h = f[0].size; C = ${+(process.env.COLS ?? 4)}\ns = Image.new('RGB', (w * C, h * -(-len(f) // C)))\nfor i, x in enumerate(f):\n    ImageDraw.Draw(x).text((5, 3), sys.argv[2 + i].split('/')[-1][:-4], fill=(255, 255, 255)); s.paste(x.resize((w, h)), (i % C * w, i // C * h))\ns.save(sys.argv[1], quality=88)`, OUT + '.jpg', ...files]);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage', '--hide-scrollbars'] });
try {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h, deviceScaleFactor: +(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  page.on('pageerror', e => { errors++; say('[pageerror]', String(e).slice(0, 400)); });
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/404|Failed to load/.test(t)) { errors++; say('[console error]', t.slice(0, 300)); } else if (t.startsWith('SAY ')) say(t.slice(4)); });
  await page.exposeFunction('__keep', (name, url) => { const file = `${OUT}/${name}.jpg`; fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); files.push(file); say(name); if (files.length % 4 === 0) sheet(); });
  await page.goto(`http://localhost:${server.address().port}/index.html?nosw=1&q=${process.env.Q ?? 'best'}&nowarm=1&takeoff=0`, { waitUntil: 'load' });
  await page.waitForFunction('document.body.classList.contains("ready") && window.__game?.landing', { timeout: 160000 }); say('ready');
  await page.evaluate(async (sky, begin, kit, crop) => {
    const G = window.__game, C = G.combat, B = await import('/src/burst-picture.js'), THREE = await import('three'), wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 400 && !B.READY.burst; i++) await wait(25);
    G.scenery.setHomeSky(sky); new Function('G', 'C', begin)(G, C);
    // our own clock: from here on a frame comes when it is asked for, and is drawn when it is wanted
    const raf = window.requestAnimationFrame.bind(window), R = G.renderer, real = R.render, dark = (s, c) => { s?.updateMatrixWorld?.(); if (!c?.parent) c?.updateMatrixWorld?.(); }; let q = [], now = 0; window.requestAnimationFrame = f => q.push(f);
    await new Promise(r => raf(t => { now = t; raf(r); }));
    const TICK = window.__tick = async (n, lit, warm = 0) => { for (let i = 0; i < n + (lit ? 1 : 0); i++) { now += 1000 / 60; const l = q; q = []; R.render = (lit && i >= n - 1) || i >= n - warm ? real : dark; if (R.render === real) G.post?.table?.was.fill(NaN); for (const f of l) f(now); if (i % 8 === 7) await wait(0); } R.render = dark; };
    // (the table of colours, src/tone-table.js, is made anew for every frame that is drawn: it takes note of a change in a frame that is not, and would then never draw it)
    // a new sky draws things of its own as it comes: the picture its paint is lit by, the table of its colours. They are drawn once, so never while nothing is
    // drawn (round 22: noon with no light from its sky and dusk's colours: a ship was black in the shade and every cloud pink, and I took it for the game's fault)
    window.__sky = async s => { R.render = real; G.scenery.setHomeSky(s); for (let i = 0; i < 6; i++) await TICK(1, 1); await TICK(80, 0); for (let i = 0; i < 4; i++) await TICK(1, 1); };
    const SHOT = async name => { const D = R.domElement; if (!crop) { await window.__keep(name, D.toDataURL('image/jpeg', 0.92)); return; }
      const [cw, ch] = crop; const k = window.K_AT?.(); if (window.K_WHOLE) { const c = document.createElement('canvas'), q = Math.min(D.width / cw, D.height / ch); c.width = cw; c.height = ch; c.getContext('2d').drawImage(D, (D.width - cw * q) / 2, (D.height - ch * q) / 2, cw * q, ch * q, 0, 0, cw, ch); await window.__keep(name, c.toDataURL('image/jpeg', 0.93)); return; } const v = k ? k.clone().project(G.camera) : { x: 0, y: 0 }, c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = Math.max(0, Math.min(D.width - cw, (v.x * 0.5 + 0.5) * D.width - cw / 2)), y = Math.max(0, Math.min(D.height - ch, (0.5 - v.y * 0.5) * D.height - ch / 2));
      c.getContext('2d').drawImage(D, x, y, cw, ch, 0, 0, cw, ch); await window.__keep(name, c.toDataURL('image/jpeg', 0.93)); };
    window.__run = async does => { const A = Object.getPrototypeOf(async () => {}).constructor, SAY = (...a) => console.log('SAY', ...a); await new A('G', 'THREE', 'TICK', 'SHOT', 'SAY', 'A', kit + '\nawait (new A("K", "G", "C", "f", "P", "V", "TICK", "SAY", ' + JSON.stringify(does) + '))(K, G, C, f, P, V, TICK, SAY);')(G, THREE, TICK, SHOT, SAY, A); };
    await TICK(6, 2);
  }, SCENES[names[0]][0], BEGIN, KIT, process.env.CROP?.split('x').map(Number) ?? null); say('it flies');
  let sky = SCENES[names[0]][0];
  for (const n of names) {
    const [s, does] = SCENES[n]; try { if (s !== sky) await page.evaluate(async s => { await window.__sky(s); }, sky = s); await page.evaluate(d => window.__run(d), does); } catch (e) { errors++; say('FAIL', n, String(e).slice(0, 400)); }
  }
} catch (e) { errors++; say('FAIL', String(e).slice(0, 400)); }
sheet(); await browser.close(); server.close(); say(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
