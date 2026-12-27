// The snap turn (SNAP in src/flight.js), the target button, tracer that rattles, kills one after another and the last jet of a wave, in plain Node.
// usage: node tools/snaptest.node.mjs
import * as THREE from 'three';
import { Flight, CameraRig, SNAP, STALL } from '../src/flight.js';
import { Combat } from '../src/combat.js';
import { AIRFRAMES } from '../src/airframes.js';

const DEG = Math.PI / 180, dt = 1 / 60;
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
let n = 5; const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const both = { boost: 1, brake: 1, highG: true };

// ---- flying it. orders(t): the stick at t seconds; speed: what it begins at
function fly(orders, { speed = 195, assist = true, fly = null, hz = 60, secs = 5, height = 3000, pre = 0.3 } = {}) {
  const f = new Flight({ pitch: 0, pos: [25600, height, 38400] }); f.assist = assist; if (fly) f.setAirframe(fly); f.speed = speed;
  for (let i = 0; i < hz * pre; i++) f.update(1 / hz, { ...still, brake: 1 });
  const r = { f, nose90: 99, path90: 99, nose170: 99, path170: 99, off: 0, least: 999, stalled: false, bad: 0, jump: 0, nose: 0, path: 0, g: 0 };
  const lf = f.forward.clone(), lp = f.path.clone(), begun = f.speed; r.begun = begun;
  for (let i = 0; i < hz * secs; i++) {
    const t = i / hz; f.update(1 / hz, { ...still, ...orders(t, f) });
    const a = lf.angleTo(f.forward), b = lp.angleTo(f.path); r.nose += a / DEG; r.path += b / DEG; r.jump = Math.max(r.jump, a / DEG * hz, b / DEG * hz); lf.copy(f.forward); lp.copy(f.path);
    if (r.nose > 90 && r.nose90 > 90) r.nose90 = t; if (r.path > 90 && r.path90 > 90) r.path90 = t; if (r.nose > 170 && r.nose170 > 90) r.nose170 = t; if (r.path > 170 && r.path170 > 90) r.path170 = t;
    r.off = Math.max(r.off, f.aoa / DEG); r.least = Math.min(r.least, f.speed); r.stalled ||= f.stalled; r.g = Math.max(r.g, f.g);
    if (![f.speed, f.g, f.aoa, f.pos.x, f.pos.y, f.path.x, f.quat.x, f.quat.w, f.snap].every(Number.isFinite) || Math.abs(f.path.length() - 1) > 1e-3) r.bad++;
  }
  return r;
}
const plain = fly(() => ({ x: 1 })), snap = fly(t => (t < 1.1 ? { x: 1, ...both } : { x: 1, boost: 1 }));
check('slow, both together and the stick hard over: it snaps, once', snap.f.snaps === 1 && plain.f.snaps === 0);
check('the nose is round in about half the time of a full turn, and the path well before it', snap.nose170 < plain.nose170 * 0.62 && snap.path170 < plain.path170 * 0.68, `nose ${snap.nose170.toFixed(2)} s for ${plain.nose170.toFixed(2)}, path ${snap.path170.toFixed(2)} for ${plain.path170.toFixed(2)}`);
check('the jet slides on meanwhile, broadside', snap.off > 70 && snap.off < 116, `${snap.off.toFixed(0)} degrees off its path`);
check('it costs most of the speed, and nobody stalls out of it', snap.least < snap.begun - 60 && snap.least > STALL && !snap.stalled, `${snap.begun.toFixed(0)} to ${snap.least.toFixed(0)} m/s`);
check('nothing leaps: no more than 260 degrees a second', snap.jump < 260 && !snap.bad, `${snap.jump.toFixed(0)}`);
const held = fly(() => ({ x: 1, ...both }), { secs: 8 });
check('both held on after it: throttle, not a stall', !held.stalled && held.f.snaps === 1 && held.f.speed > 220, `${held.f.speed.toFixed(0)} m/s after eight seconds`);
const fast = fly(() => ({ x: 1, ...both }), { speed: 330, secs: 2.5 });
check('faster than 400 knots it is the high-G turn it always was, and does not turn into one as it slows', fast.f.snaps === 0 && fast.off < 14, `down to ${fast.least.toFixed(0)} m/s`);
const soft = fly(() => ({ x: 0.5, ...both }), { secs: 2 });
check('a gentle stick does not set it off', soft.f.snaps === 0);
const touch = fly(t => ({ x: Math.min(1, 0.45 + t * 2.4), brake: 1, highG: true }));
check('touch: Brake held and the thumb pushed right over (it passes half way first)', touch.f.snaps === 1);
const again = fly(t => { const k = t % 1.6 < 1.3; return k ? { x: 1, ...both } : { brake: 1 }; }, { secs: 5.5 });
check('not again at once', again.f.snaps <= 2, `${again.f.snaps} in five and a half seconds of trying`);
const pull = fly(t => (t < 1.1 ? { y: 1, ...both } : { boost: 1 }), { secs: 6 }), ex = fly(t => (t < 1.1 ? { y: 1, ...both } : { y: 1, boost: 1 }), { assist: false }), rolls = fly(() => ({ x: 1, ...both }), { assist: false, secs: 1.5 });
check('pulled back it goes up and over, and Standard brings it the right way up again', pull.nose > 120 && pull.f.up.y > 0.9 && !pull.stalled, `${pull.nose.toFixed(0)} degrees, up ${pull.f.up.y.toFixed(2)}`);
check('Expert: with the pull, not with the roll', ex.f.snaps === 1 && ex.nose170 < 2 && rolls.f.snaps === 0);
const rates = [30, 45, 120].map(hz => fly(t => (t < 1.1 ? { x: 1, ...both } : { boost: 1 }), { hz, secs: 3 })), ref = fly(t => (t < 1.1 ? { x: 1, ...both } : { boost: 1 }), { secs: 3 });
check('the same at 30, 45, 60 and 120 frames a second', rates.every(r => Math.abs(r.nose - ref.nose) < 9 && Math.abs(r.path - ref.path) < 9), `${[...rates, ref].map(r => r.nose.toFixed(0)).join(', ')} degrees`);
let ok = 0; const say = [];
for (const a of AIRFRAMES) for (const assist of [true, false]) { const r = fly(t => (t < 1.1 ? { [assist ? 'x' : 'y']: 1, ...both } : { boost: 1 }), { fly: a.fly, assist, secs: 4 }); if (r.f.snaps === 1 && !r.stalled && !r.bad && r.nose > 85 && r.off < 140) ok++; else say.push(`(${a.id} ${assist ? "Standard" : "Expert"}: ${r.f.snaps} snaps, stalled ${r.stalled}, off ${r.off.toFixed(0)}, least ${r.least.toFixed(0)})`); if (assist) say.push(`${a.id} ${r.nose.toFixed(0)}`); }
check('every aircraft can, both ways of steering, and none stalls', ok === AIRFRAMES.length * 2, say.join(', '));
const low = fly(t => (t < 1.1 ? { y: -1, ...both } : { boost: 1 }), { height: 160, secs: 4 });
check('nose down close to the sea: held off it as ever', low.f.pos.y >= 14.9 && !low.bad, `${low.f.pos.y.toFixed(0)} m`);

// ---- the camera
{
  const cam = new THREE.PerspectiveCamera(50, 2, 1, 9e4), look = { lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 }, watch = feel => {
    const rig = new CameraRig(cam); rig.feel = feel; let most = 0, wide = 0; const c = new THREE.Vector3();
    const r = fly((t, f) => { rig.update(dt, f, look, 844 / 390); cam.getWorldDirection(c); most = Math.max(most, c.angleTo(f.forward) / DEG); wide = Math.max(wide, cam.fov); return t < 1.1 ? { x: 1, ...both } : { boost: 1 }; }, { secs: 3 });
    return { most, wide, end: cam.getWorldDirection(c).angleTo(r.f.forward) / DEG, rig };
  };
  const a = watch(1), b = watch(0);
  check('the camera hangs back, and is with the jet again two seconds later', a.most > b.most + 6 && a.most < 75 && a.end < 12, `${a.most.toFixed(0)} degrees behind at most (${b.most.toFixed(0)} with the shaking off), ${a.end.toFixed(0)} at the end`);
  // from the seat: the head comes after the nose, so the world never goes by as fast as the jet turns; and it is on the nose again soon after
  for (const [mode, assist] of [['cockpit', true], ['cockpit', false], ['nose', true]]) {
    const rig = new CameraRig(cam), q = new THREE.Quaternion(), qj = new THREE.Quaternion(); rig.mode = mode; let on = 0, view = 0, jet = 0, off = 0;
    const r = fly((t, f) => { rig.update(dt, f, look, 844 / 390); if (on++ > 20) { view = Math.max(view, q.angleTo(cam.quaternion) / DEG * 60); jet = Math.max(jet, qj.angleTo(f.quat) / DEG * 60); off = Math.max(off, rig.q.angleTo(f.quat) / DEG); } q.copy(cam.quaternion); qj.copy(f.quat); return t < 0.3 ? { brake: 1 } : t < 1.4 ? { [assist ? 'x' : 'y']: 1, ...both } : { boost: 1 }; }, { secs: 4.5, assist });
    check(`a snap turn from the ${mode}${assist ? '' : ', Expert'}: the world goes by slower than the jet turns`, view < jet * 0.88 && view < 185 && off < 44 && rig.q.angleTo(r.f.quat) / DEG < 1.5, `${view.toFixed(0)} degrees a second at most, the jet ${jet.toFixed(0)}; ${off.toFixed(0)} behind the nose at most`);
  }
  const f = new Flight(), rig = new CameraRig(cam); for (let i = 0; i < 60; i++) { f.update(dt, still); rig.update(dt, f, look, 2); }
  const was = cam.fov; let least = was, last = was, step = 0; rig.punch(1); for (let i = 0; i < 40; i++) { f.update(dt, still); rig.update(dt, f, look, 2); least = Math.min(least, cam.fov); step = Math.max(step, Math.abs(cam.fov - last)); last = cam.fov; }
  check('a kill draws the view in a touch and lets it go', was - least > 0.9 && was - least < 1.8 && Math.abs(cam.fov - was) < 0.05, `${(was - least).toFixed(2)} degrees, ${step.toFixed(2)} a frame at most`);
  rig.feel = 0; rig.punch(1); rig.update(dt, f, look, 2); check('...not with the shaking off', rig.kick === 0 && rig.kickV === 0);
}

// ---- the fight
function fight(level = 'normal', enabled = false) {
  const flight = new Flight({ pitch: 0 }), world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight }), news = []; let now = 0;
  combat.onEvent = (name, a, b) => news.push([name, a, b]); combat.setLevel(level); combat.setEnabled(enabled);
  const step = (secs, input = still, each) => { for (let i = 0; i < Math.round(secs * 60); i++) { flight.update(dt, input); if (flight.shift.lengthSq() > 0) combat.shift(flight.shift); combat.update(dt, input, now); now += dt; each?.(); } };
  const at = (x, y, z) => new THREE.Vector3(x, y, -z).applyQuaternion(flight.quat).add(flight.pos);
  const place = (kind, x, y, z, opts = {}) => { const [e] = combat.spawn(1, { kind, hold: 999, ...opts }); e.pos.copy(at(x, y, z)); e.fwd.copy(flight.forward); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.quat.copy(flight.quat); return e; };
  return { flight, combat, news, step, at, place, count: w => news.filter(x => x[0] === w).length };
}
{
  // the button
  const F = fight(), c = F.combat; F.step(0.05);
  const es = [[0, 3000], [700, 3000], [-1100, 3000], [2600, 3000], [-300, 8500]].map(([x, z]) => F.place('fighter', x, 0, z)); F.step(0.02);
  c.target = es[1]; const got = [];
  for (let i = 0; i < 4; i++) { c.nextTarget(); got.push(es.indexOf(c.target)); F.step(0.02); }
  check('the target button: the one nearest the nose first, then each of the others once', got[0] === 0 && new Set(got).size === 4 && !got.includes(1), got.join(' '));
  check('...one far out of reach dead ahead after those beside him', got.indexOf(4) > got.indexOf(2), got.join(' '));
  c.nextTarget(); check('...and round again', c.target === es[1] || es.includes(c.target));
  F.step(3.2); c.target = es[0]; c.sight = F.flight.right.clone().multiplyScalar(0.75).addScaledVector(F.flight.forward, 0.66).normalize();
  for (const [i, x] of [0, 700, -1100, 2600].entries()) es[i].pos.copy(F.at(x, 0, 3000));
  c.nextTarget(); check('looking to the side and pressing takes the one he looks at', c.target === es[3], `${es.indexOf(c.target)}`);
}
{
  // turning hard with two of them: it never sticks between them
  const F = fight(), c = F.combat; F.step(0.05); const es = [0, 1, 2, 3].map(i => F.place('fighter', -900 + i * 600, i * 80, 2600)); const seen = new Set();
  for (let i = 0; i < 4; i++) { F.step(0.35, { ...still, x: i & 1 ? 1 : -1 }); c.nextTarget(); seen.add(es.indexOf(c.target)); }
  check('pressed on through a turn it still reaches every one', seen.size >= 3, [...seen].join(' '));
}
{
  // tracer
  const run = (level, kind, tries, opts) => { let broke = 0, moved = 0; for (let k = 1; k <= tries; k++) { seed(k * 31); const F = fight(level), c = F.combat; F.step(0.05); const e = F.place(kind, 34, 6, 600, opts); e.mvWait = 99; e.hp = e.maxHp = 1e4;
    const f0 = e.fwd.clone(); let hold = 0;
    F.step(2.4, { ...still, gun: true }, () => { if (!F.count('enemy:rattled')) { e.pos.copy(F.at(34, 6, 600)); e.fwd.copy(F.flight.forward); e.vel.copy(e.fwd).multiplyScalar(F.flight.speed); hold++; } });
    if (F.count('enemy:rattled')) broke++; if (e.fwd.angleTo(f0) > 0.3) moved++; } return [broke, moved]; };
  const [b, m] = run('normal', 'fighter', 6), [h] = run('normal', 'heavy', 3), [d] = run('normal', 'fighter', 3, { holdCourse: true });
  check('tracer going by a fighter makes him break', b === 6 && m === 6, `${b} of 6, ${m} turned`);
  check('...not a bomber, nor one that is to hold its course', h === 0 && d === 0);
}
{
  // two in front of the gun: it goes for the chosen one
  const F = fight(), c = F.combat; F.step(0.05); const a = F.place('fighter', -22, 0, 600, { holdCourse: true }), b = F.place('fighter', 24, 0, 600, { holdCourse: true }); for (const e of [a, b]) { e.nervesT = 1e9; e.hp = e.maxHp = 1e4; e.k = { ...e.k, brain: 'bomber' }; e.cx = F.flight.forward.x; e.cz = F.flight.forward.z; }
  const side = t => { let n = 0, right = 0; c._round = aim => { n++; if (aim && aim.dot(F.flight.right) > 0) right++; }; F.step(0.5, still, () => { c.target = t; a.pos.copy(F.at(-22, 0, 600)); b.pos.copy(F.at(24, 0, 600)); for (const e of [a, b]) { e.fwd.copy(F.flight.forward); e.speed = F.flight.speed; } }); delete c._round; return [n, right]; };
  c.target = a; const x = side(a); c.target = b; const y = side(b); check('two in front of the gun: the rounds go to the chosen one', x[0] > 4 && x[1] < 2 && y[0] > 4 && y[1] > y[0] - 2, `${x[1]} of ${x[0]} to the right, then ${y[1]} of ${y[0]}`);
}
{
  // an ace's `cut`: up on his tail, and past him
  const F = fight('normal'), c = F.combat; F.step(0.05); const e = F.place('ace', 0, 10, 700, { trick: 'cut' }); e.speed = 280; e.hp = e.maxHp = 9999; e.force = 'cut'; e.jinkT = 99; let most = 0, end = 0, ahead = 1e9; const nose = new THREE.Vector3(), up = new THREE.Vector3();
  F.step(4, still, () => { const a = nose.set(0, 0, -1).applyQuaternion(e.quat).angleTo(e.fwd) / DEG; most = Math.max(most, a); end = a; ahead = Math.min(ahead, up.subVectors(e.pos, F.flight.pos).dot(F.flight.forward)); });
  check('an ace who cuts his engine rears up, and comes down out of it', most > 65 && most < 95 && end < 12, `${most.toFixed(0)} degrees, ${end.toFixed(0)} after four seconds; ${ahead.toFixed(0)} m ahead of the player at the least (from 700)`);
}
{
  // one after another
  const F = fight(), c = F.combat; F.step(0.05); const es = [0, 1, 2, 3].map(i => F.place('fighter', i * 300, 0, 2500));
  c._hitEnemy(es[0], 999); F.step(3); c._hitEnemy(es[1], 999); F.step(3); c._hitEnemy(es[2], 999, 'gun');
  const at = F.news.findIndex(x => x[0] === 'chain'), kills = F.news.map((x, i) => (x[0] === 'kill' ? i : -1)).filter(i => i >= 0);
  check('the second and third kills close together are told as such, just before the news of each', F.news.filter(x => x[0] === 'chain').map(x => x[1]).join() === '2,3' && at < kills[1] && at > kills[0]);
  { const G = fight(), g = G.combat; G.step(0.05); const [a, b] = [0, 1].map(i => G.place('fighter', i * 300, 0, 2500)); g.fireMissile(); g.fireMissile(); const empty = !g.fireMissile(); g._hitEnemy(a, 999); const still_ = !g.fireMissile(); g._hitEnemy(b, 999); check('the second of a run loads both rails again', empty && still_ && g.fireMissile() && g.fireMissile()); }
  F.step(14); c._hitEnemy(es[3], 999); check('...a quarter of a minute later it begins again', F.count('chain') === 2 && c.player.kills === 4);
  const G = fight(), g = G.combat; G.step(0.05); const a = G.place('fighter', 0, 0, 2500), b = G.place('fighter', 300, 0, 2500); g._hitEnemy(a, 999); g._hitEnemy(b, 999, 'missile', { kills: 0, name: 'Ember Two' }); check('...and a friend\'s is not one of them', G.count('chain') === 0 && g.player.kills === 1);
}
{
  // the last one
  let came = 0, asked = 0, faced = 0; for (let k = 1; k <= 12; k++) { seed(k * 7); const F = fight('normal', true), c = F.combat; c.waveTimer = 99; F.step(0.05); const a = F.place('fighter', 0, 0, 2500), b = F.place('fighter', 1500, 0, 3500); c._hitEnemy(a, 999); if (F.count('enemy:last')) { came++; let dot = -1; F.step(6, still, () => { const v = F.flight.pos.clone().sub(b.pos).normalize(); dot = Math.max(dot, v.dot(b.fwd)); }); if (dot > 0.97) faced++; } }
  check('about one in two of the last of a wave comes round and straight at him', came >= 3 && came <= 10 && faced === came, `${came} of 12, ${faced} pointed at him`);
  const E = fight('easy', true); E.combat.waveTimer = 99; E.step(0.05); const a = E.place('fighter', 0, 0, 2500); E.place('fighter', 1500, 0, 3500); E.combat._hitEnemy(a, 999); check('...none on Easy, nor in a mission', E.count('enemy:last') === 0);
}
{
  // a wingman through the player's snap turn: he does not swing broadside with him
  const G = fight(), g = G.combat; G.step(0.05); const [m] = g.spawnFriends(1, { quiet: true, bearing: 90, distance: 200 }); G.step(5, { ...still, brake: 0 }); G.flight.speed = 195; G.step(0.5, { ...still, brake: 1 });
  const wasFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(m.quat), nowFwd = new THREE.Vector3(); let spinMost = 0; const watchHim = () => { nowFwd.set(0, 0, -1).applyQuaternion(m.quat); spinMost = Math.max(spinMost, nowFwd.angleTo(wasFwd) * 60 / DEG); wasFwd.copy(nowFwd); };
  const formed = m.formed; G.step(1.1, { ...still, x: 1, ...both }, watchHim); G.step(14, { ...still, boost: 0.3 }, watchHim);
  check('the wingman flies on through the player\'s snap turn, and is back in his place after it', formed && G.flight.snaps === 1 && spinMost < 95 && m.formed, `${spinMost.toFixed(0)} degrees a second at most, ${m.pos.distanceTo(G.flight.pos).toFixed(0)} m off at the end`);
  // the wingman's roll
  const F = fight(), c = F.combat; F.step(0.05); const [w] = c.spawnFriends(1, { quiet: true, bearing: 90, distance: 400 }); F.step(6); const e = F.place('fighter', 0, 0, 2500); e.k = { ...e.k, evade: false }; F.step(0.5);
  c._hitEnemy(e, 999); let turned = 0, near = 1e9, up = 1, most = 0; const right = new THREE.Vector3(), was = new THREE.Vector3(1, 0, 0).applyQuaternion(w.quat), rel = new THREE.Vector3();
  F.step(16, still, () => { right.set(1, 0, 0).applyQuaternion(w.quat); const a = right.angleTo(was); if (w.rollT >= 0) { turned += a; most = Math.max(most, a); near = Math.min(near, rel.subVectors(w.pos, F.flight.pos).length()); up = Math.min(up, new THREE.Vector3(0, 1, 0).applyQuaternion(w.quat).y); } was.copy(right); });
  check('the sky clear, he comes back to his place and rolls once right round', F.count('friend:roll') === 1 && turned > 5.6 && turned < 7.2 && up < -0.95, `${(turned / DEG).toFixed(0)} degrees, ${near.toFixed(0)} m off at the nearest, ${(most * 60 / DEG).toFixed(0)} a second at most`);
  check('...and is level beside him after it', new THREE.Vector3(0, 1, 0).applyQuaternion(w.quat).y > 0.99 && w.formed && w.pos.distanceTo(F.flight.pos) < 130, `${w.pos.distanceTo(F.flight.pos).toFixed(0)} m`);
}
{
  // what is felt of it (src/hurt-show.js), on a stand-in page
  globalThis.document = { body: { classList: { toggle() {} } } };
  const { installHurt } = await import('../src/hurt-show.js');
  const F = fight(), c = F.combat, heard = new Map(), said = [], felt = { punch: [], pass: [], pulse: 0, knock: 0 }, kept = {};
  const on = (w, fn) => { if (!heard.has(w)) heard.set(w, []); heard.get(w).push(fn); }, emit = (w, ...a) => { said.push(w); for (const fn of heard.get(w) ?? []) fn(...a); };
  const game = { combat: c, flight: F.flight, mode: 'free', time: 0, store: { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v; } }, toast: t => said.push(t), controls: { pad: true }, rig: { mode: 'chase', punch: k => felt.punch.push(k), pass: s => felt.pass.push(s), knock: () => felt.knock++ }, haptics: { pulse: () => felt.pulse++ } };
  installHurt(game, on, emit); c.onEvent = emit; emit('begin');
  let time = 0; const tick = inp => () => { time += dt; game.time = time; emit('tick', dt, inp, time); };
  F.step(0.1, still, tick(still)); const a = F.place('fighter', 60, 0, 700); a.fwd.negate(); a.vel.copy(a.fwd).multiplyScalar(a.speed); a.k = { ...a.k, brain: 'bomber' }; a.holdCourse = true; a.cx = a.fwd.x; a.cz = a.fwd.z;
  F.step(3, still, tick(still)); check('a jet going by close is felt, once, on the side it went by', felt.pass.length === 1 && felt.pass[0] > 0 && said.filter(x => x === 'goneby').length === 1, felt.pass.map(x => x.toFixed(1)).join());
  c.remove(a); const b = F.place('fighter', 0, 0, 2500), d = F.place('fighter', 300, 0, 2600); c._hitEnemy(b, 999); c._hitEnemy(d, 999); check('two kills: two nudges, the second the stronger', felt.punch.length === 2 && felt.punch[1] > felt.punch[0], felt.punch.map(x => x.toFixed(2)).join(', '));
  const slow = { ...still, brake: 1 }; const e = F.place('fighter', 0, 0, 3000); e.nervesT = 1e9; F.flight.speed = 230; F.step(1.5, slow, tick(slow)); check('slow, the brake on and somebody about: he is told how, once', said.filter(x => /^Snap turn: L2/.test(x)).length === 1);
  const f = F.place('fighter', 40, 0, -700); f.speed = 250; const inp = { ...still, x: 1, ...both }; F.step(0.3, slow, tick(slow)); c.threat = { by: f, t: 0, lost: 0, fed: true, seeT: 9, hid: false }; F.step(1.2, inp, tick(inp));
  check('whoever sat behind him loses his lock and runs on out', !c.threat && f.cooldown > 1);
  check('and when he does it, the news goes out, with whoever sat behind him', said.includes('snap') && said.includes('snap:past') && kept['snap-told'] === '9');
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
