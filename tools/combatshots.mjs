// Pictures of what round 20 brought to the fight, from the real page, as one list for tools/shot.mjs: the snap turn as it goes round, the ride behind a
// missile, the gun striking and kills one after another, the wingman's roll.
// usage: node tools/shot.mjs 'q=low' "$(node tools/combatshots.mjs)"; then: montage shots/c20-*.jpg -tile 3x -geometry +4+4 shots/c20.png
const W = +(process.env.W ?? 640), H = +(process.env.H ?? 300), POS = [25600, 3000, 38400], base = { w: W, h: H, pos: POS, hdg: -20, q: 'low' };
const clear = 'delete F.combat.update; delete F.rig.update; F.combat.setEnabled = () => {}; F.combat.reset(); F.flight._sn.rest = 0; F.flight._sn.was = F.flight.snapping = false; if (F.game.killcam) { F.game.killcam.end("begin"); F.game.killcam.spent = false; }';
const run = body => `(async () => { const F = window.__flight, C = F.combat, f = F.flight; ${clear} f.pos.set(${POS}); f.heading = ${-20 * Math.PI / 180}; f.pitch = f.bank = 0; f.speed = 260; f._sync(); const V = f.pos.constructor, at = (x, y, z) => new V(x, y, -z).applyQuaternion(f.quat).add(f.pos); ${body} })()`;
const put = (n, x, y, z, turn = 0) => `const [${n}] = C.spawn(1, { kind: 'fighter', hold: 999 }); ${n}.pos.copy(at(${x}, ${y}, ${z})); ${n}.fwd.copy(f.forward).applyAxisAngle(new V(0, 1, 0), ${turn}); ${n}.vel.copy(${n}.fwd).multiplyScalar(${n}.speed); ${n}.quat.setFromUnitVectors(new V(0, 0, -1), ${n}.fwd);`;
const out = [], add = (name, o) => out.push({ out: `shots/c20-${String(out.length).padStart(2, '0')}-${name}.jpg`, ...base, ...o });
// the snap turn: a quarter, half and the whole of a second into it, and as the path has come round after it
const snap = { advance: true, speed: 190, x: 1, boostIn: 1, brake: 1, highG: true, ui: true, eval: run('') };
add('snap', { ...snap, skip: 16, frames: 3 }); add('snap', { ...snap, skip: 34, frames: 3 }); add('snap', { ...snap, skip: 58, frames: 3 }); add('snap', { ...snap, skip: 100, frames: 3 });
add('snapup', { ...snap, x: 0, y: 1, skip: 30, frames: 3, pos: [25600, 700, 38400] });
// behind the missile: in flight, and as it strikes
const ride = (secs, more = '') => run(`${put('e', 60, 80, 2700, 0.5)} e.hp = 40; e.k = { ...e.k, evade: false, flareAt: 0 }; C.target = e; let now = 10; const K = F.game.killcam, go = { gun: false }; C.update(1 / 60, go, now); C.locked = true; C.fireMissile(); for (let i = 0; i < ${Math.round(secs * 60)}; i++) { now += 1 / 60; C.update(1 / 60, go, now); K.ride(1 / 60, i / 60 + 0.3, 0); } ${more}`);
add('ride', { eval: ride(2), frames: 3, t: 12 }); add('ride', { eval: ride(3.5), frames: 3, t: 13.5 });
// (the strike itself has to be flown, for a still picture clears the smoke: the fight and the camera are wrapped for it, and put back by `clear`)
add('strike', { t: 13.6, advance: true, skip: 20, frames: 2, eval: ride(3.6, 'const u = C.constructor.prototype.update, r = F.rig.constructor.prototype.update; C.update = function (...a) { u.apply(this, a); K.ride(a[0], 9, 0); }; F.rig.update = function (...a) { r.apply(this, a); if (K.on) K.look(F.camera, a[3]); };') });
// the gun striking home, and the second and third in a row beyond it: the first picture only puts everybody on the display
add('first', { ui: true, frames: 1, t: 10, eval: run(`${put('t', 26, 16, 420, 0.2)} ${put('a', -230, 60, 1300, 1)} ${put('b', 330, 130, 1900, 3)} window.__three = [t, a, b]; C.target = t;`) });
add('gun', { ui: true, frames: 2, t: 10.3, eval: '(() => { const C = window.__flight.combat, [t, a, b] = window.__three; C.now = 10.2; C.chain = 1; C.chainAt = 10; C._kill(a, "missile"); C._kill(b, "missile"); t.hp = 40; C.emit("gunhit", t.pos.clone(), t); C.now = 10.3; })()' });
// the wingman, half-way round
add('roll', { advance: true, frames: 3, skip: 188, eval: run('const [w] = C.spawnFriends(1, { quiet: true }); w.pos.copy(at(70, 6, -40)); w.fwd.copy(f.forward); w.speed = 260; w.vel.copy(w.fwd).multiplyScalar(260); C.cheerUntil = 1e9;') });
// an ace who has cut his engine, up on his tail
add('rear', { advance: true, frames: 3, skip: 48, eval: run(`${put('e', 14, 9, 150)}`.replace("'fighter'", "'ace'") + ' e.trick = "cut"; e.force = "cut"; e.speed = 265; e.jinkT = 99; C.target = e;') });
// ---- round 21. Free flight's calls as they begin, and two of them to choose from; the ride with its own display; the snap turn from the seat; the display with a
// missile close by and without. (The hook sets the display's marks itself: they are held to the calls' own for the picture, and let go by the next.)
const tidy = 'const H = F.hud ?? F.game.hud, D = Object.getPrototypeOf(H); delete H.marks; H.marks = null; delete H.draw; document.body.classList.remove("killcam", "riding"); const Q = C.calls; Q.reset(); Q.best = 9; Q.n = 1;';
const held = 'Object.defineProperty(H, "marks", { configurable: true, get: () => Q.shown, set() {} });';
const call = (kind, more = '') => run(`${tidy} C.enabled = true; C.wave = ${more ? 5 : 0}; let q = 3; const was = Math.random; Math.random = () => ((q = (q * 16807) % 2147483647) / 2147483647); ${kind === 'two' ? 'C.wave = 2; Q.last = ""; Q.asked = 2; Q._offer();' : `Q.start("${kind}", f.forward.clone().setY(0).normalize(), true);`} Math.random = was; ${held}`);
const flown = { advance: true, frames: 2, ui: true, boostIn: 0.4 };
add('pair', { ...flown, skip: 70, eval: call('pair') }); add('raider', { ...flown, skip: 200, eval: call('raider', 'later') }); add('courier', { ...flown, skip: 150, boostIn: 1, eval: call('courier') }); add('two', { ...flown, skip: 40, eval: call('two') });
const own = `${tidy} H.draw = function (c, cam, fl, t) { F.game.killcam.show(this, cam, t); };`;
add('along', { ui: true, frames: 3, t: 12, eval: ride(1.7, own) }); add('near', { ui: true, frames: 3, t: 13.4, eval: ride(3.3, own) });
add('blow', { ui: true, t: 13.6, advance: true, skip: 22, frames: 2, eval: ride(3.6, own + ' const u = C.constructor.prototype.update, r = F.rig.constructor.prototype.update, kc = F.game.killcam; C.update = function (...a) { u.apply(this, a); kc.ride(a[0], 9, 0); }; F.rig.update = function (...a) { r.apply(this, a); if (kc.on) kc.look(F.camera, a[3]); };') });
add('seat', { ...snap, cam: 'cockpit', skip: 18, frames: 3, eval: run(tidy) }); add('seat', { ...snap, cam: 'cockpit', skip: 40, frames: 3, eval: run(tidy) });
add('close', { ...flown, skip: 2, pitch: 2, eval: run(`${tidy} ${put('e', 120, 40, 1500, 2.6)} ${put('b', -300, 90, 1900, 1.2)} ${put('d', 420, 160, 2300, 3)} C.target = e; C.lock = 0.5;`), incoming: [-500, 120, -1000, 1] });
// ---- round 22. A missile that loses him at the last moment (src/shave.js), just before it is level with him, level, and gone by; the two hooks closing on the warning, and closed;
// a hit's own words; the new calls: the transport, a swarm over the town, the skimmer, the Nightwharf crossing
const brink = eta => run(`${tidy} const S = C.shave; S.clear(); C.clearAt = C.restAt = 0; C.player.flares = 3; let m = null; const u = C.constructor.prototype.update;
  C.update = function (...a) { if (!m) { m = this.missiles.find(x => x.alive && x.target?.isPlayer); if (m) { m.due = m.armAt = a[2] + ${eta}; m.life = 9; m.speed = 700; } } u.apply(this, a); S.step(a[0]); if (m?.target && m.eta < ${eta < 1.5 ? 0.42 : -1}) this.flare(); window.__m = m; };`);
const past = { advance: true, frames: 2, ui: true, x: 0.5, y: 0.35, bank: 38, turn: 0.6, incoming: [-60, 22, -460, 1] };
add('hooks', { ...past, incoming: [-60, 22, -1100, 1], x: 0, y: 0, bank: 0, skip: 20, eval: brink(2.4) }); add('hooks', { ...past, incoming: [-60, 22, -1100, 1], x: 0, y: 0, bank: 0, skip: 108, eval: brink(2.4) });
for (const skip of [54, 58, 62, 70]) add('brink', { ...past, skip, eval: brink(1) });
add('lift', { ...flown, skip: 150, eval: call('lift', 'later').replace('C.enabled = true;', 'C._friendKind("transport"); C.enabled = true;') });
add('swarm', { ...flown, boostIn: 0.8, skip: 500, pos: [33900, 900, 40500], hdg: 15, eval: call('swarm', 'later').replaceAll(String(POS), '33900,900,40500').replace(String(-20 * Math.PI / 180), '0') });
add('skim', { ...flown, boostIn: 1, skip: 500, pos: [25600, 210, 38400], eval: call('skim', 'later').replaceAll(String(POS), '25600,210,38400') });
add('cross', { ...flown, skip: 640, boostIn: 0.8, hdg: -34, eval: call('crossing', 'later') });
console.log(JSON.stringify(process.argv[2] ? out.filter(o => process.argv[2].split(',').some(n => o.out.includes(n))) : out));
