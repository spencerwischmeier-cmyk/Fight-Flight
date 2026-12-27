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
console.log(JSON.stringify(process.argv[2] ? out.filter(o => process.argv[2].split(',').some(n => o.out.includes(n))) : out));
