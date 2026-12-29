// Does each trait do what its line says? The one thing of each, staged by itself, on the three levels, in plain Node.
// usage: node tools/traitsdo.node.mjs [aircraft id, ...]
import * as THREE from 'three';
import { seed, ground } from './pilotwatch.node.mjs';
import { table, settle, dt } from './traitstable.mjs';
import { ALL_THIRD } from '../src/airframes-third.js';
import { PLAYER_TARGET } from '../src/combat.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, only = process.argv.slice(2), LEVELS = ['easy', 'normal', 'hard'];
const model = { anchors: { flames: [new THREE.Vector3(0, 0, 8)] }, size: { span: 12, length: 17 } };
async function up(id, level = 'normal', at = null) { const a = ALL_THIRD.find(x => x.id === id), S = table(a.trait, level, id); S.G.jet.model = model; await settle(); if (at) S.F.flight.pos.set(...at); S.begin(); S.F.flight.levelOut?.(); S.run(0.5); S.C = S.F.combat; S.f = S.F.flight; S.press = () => { S.controls.on.trait(true); S.controls.on.trait(false); }; return S; }
// one enemy: ahead, right, above (m), flying as the player does unless turned
function foe(S, ahead, right = 0, above = 0, o = {}) { const [e] = S.C.spawn(1, { kind: o.kind ?? 'fighter', hold: 999, holdCourse: true, bearing: 0, distance: 2500, height: S.f.pos.y }); e.k = { ...e.k, evade: false, brain: 'bomber', flareAt: 0, spoof: 0 }; e.pos.copy(S.f.pos).addScaledVector(S.f.forward, ahead).addScaledVector(S.f.right, right); e.pos.y += above; e.fwd.copy(S.f.forward).multiplyScalar(o.toward ? -1 : 1); e.cx = e.fwd.x; e.cz = e.fwd.z; e.speed = 285; if (o.hp) e.hp = e.maxHp = o.hp; return e; }
const missile = (S, from, speed = 560) => { const p = from.isVector3 ? from.clone() : S.f.pos.clone().addScaledVector(S.f.forward, from[0]).addScaledVector(S.f.right, from[1]); return S.C._launch(p, S.f.pos.clone().sub(p).normalize(), speed, PLAYER_TARGET, false); };
const DO = {
  async ts19(level) {
    seed(3); let S = await up('ts19', level), e = foe(S, -2300, 0), m = missile(S, e.pos.clone().addScaledVector(e.fwd, 20)); e.cooldown = 99; let at = 0; S.run(9, () => { if (!at && m.target && m.pos.distanceTo(S.f.pos) < 230) { at = 1; S.press(); } });
    check(`${level}: pressed as it comes close, it goes home`, S.T.kit.turned === 1 && !e.alive && S.C.player.damage === 0, `turned ${S.T.kit.turned}, he is ${e.alive ? e.hp : 'down'}, hurt ${S.C.player.damage}`);
    S = await up('ts19', level); m = missile(S, [-2300, 0]); at = 0; S.run(9, () => { if (!at) { at = 1; S.press(); } }); check(`${level}: too early, it is spent, and the missile comes`, S.T.kit.turned === 0 && S.C.player.damage > 0 && S.toasts.includes('Too early'));
    S = await up('ts19', level); S.press(); check(`${level}: with none on its way nothing is spent`, S.T.state === 'ready');
    let slowest = 1; S = await up('ts19', level); m = missile(S, [-1500, 300]); S.run(9, () => { slowest = Math.min(slowest, S.T.slow); if (m.alive && !m.mine && m.pos.distanceTo(S.f.pos) < 210) S.press(); }); check(`${level}: time holds its breath, and goes on`, slowest < 0.5 && S.T.slow === 1);
  },
  async cl29(level) {
    const S = await up('cl29', level), turn = on => { const h = S.f.heading, x = S.f.pos.clone(); let real = 0; S.F.inp.x = 1; S.F.inp.y = 1; for (let i = 0; i < 90; i++) { const k = S.T.slow, d = dt * k; S.C.now += d; S.f.update(d, S.F.inp); S.T.tick(d); real += dt; } S.F.inp.x = S.F.inp.y = 0; return [Math.abs(Math.atan2(Math.sin(S.f.heading - h), Math.cos(S.f.heading - h))) * 57.3 / real, S.f.pos.distanceTo(x) / real]; };
    const a = turn(false); S.f.levelOut?.(); S.f.speed = 285; S.press(); for (let i = 0; i < 15; i++) S.T.tick(dt * S.T.slow); const slow = S.T.slow, b = turn(true);
    check(`${level}: the world goes at a third`, Math.abs(slow - 0.35) < 0.02 && b[1] < a[1] * 0.55, `${slow.toFixed(2)}`); check(`${level}: he does not: his nose comes round nearly as fast as ever`, b[0] > a[0] * 0.55, `${a[0].toFixed(0)} and ${b[0].toFixed(0)} degrees a second of his own time`);
    let n = 0; while (S.T.on && n++ < 2000) S.T.tick(dt * S.T.slow); for (let i = 0; i < 60; i++) S.T.tick(dt * S.T.slow); check(`${level}: over, and all as it was`, S.T.slow === 1 && S.f.tune.turn === S.f.frame.turn, `${S.f.tune.turn}`);
  },
  async td28(level) {
    seed(11); const S = await up('td28', level), e = foe(S, 1500, 200); S.C.target = e; S.C.picked = true; let low = 1e9, far = 0, t = 0; S.press(); check(`${level}: they are off, and its own tips are gone from the wing`, S.T.kit.out && S.f.trait === 1); const hits = []; const was = e.hp;
    S.C.gunHeat = 1e9; S.run(24, i => { S.C.gunHeat = 1e9; if (e.alive) { t = i / 60; } for (const s of S.T.kit.pair) { low = Math.min(low, s.pos.y - Math.max(0, ground(s.pos.x, s.pos.z))); far = Math.max(far, s.pos.distanceTo(S.f.pos)); } });
    check(`${level}: alone, without a shot of his, they bring one down`, !e.alive && was > 0, `after ${t.toFixed(0)} s, never further than ${far.toFixed(0)} m`); S.run(8); check(`${level}: back in their places`, !S.T.kit.out && !(S.f.trait > 0)); 
    const L = await up('td28', level, [36900, 1500, 27700]); L.f.ground = ground; L.press(); low = 1e9; L.run(24, i => { L.F.inp.x = Math.sin(i / 90) * 0.7; L.F.inp.y = L.f.pos.y - Math.max(0, ground(L.f.pos.x + L.f.forward.x * 700, L.f.pos.z + L.f.forward.z * 700)) > 180 ? -0.25 : 0.7; for (const s of L.T.kit.pair) if (s.up) low = Math.min(low, s.pos.y - Math.max(0, ground(s.pos.x, s.pos.z))); }); check(`${level}: never into the ground`, low > 4, `${low.toFixed(0)} m`);
  },
  async hl12(level) {
    seed(5); let S = await up('hl12', level), e = foe(S, 1500, 0, 0, { hp: 600 }); e.speed = 285; S.run(0.2); S.C._hitEnemy(e, 60, 'missile'); check(`${level}: from behind, unseen: three times as hard, once`, Math.round(600 - e.hp) === 180 && S.toasts.includes('He never saw you'), `${600 - e.hp}`); const h = e.hp; S.C._hitEnemy(e, 60, 'missile'); check(`${level}: ...and then he knows`, Math.round(h - e.hp) === 60 && S.T.kit.isOpen(e));
    S = await up('hl12', level); e = foe(S, 1400, 60, 0, { toward: true, hp: 600 }); e.speed = 0; S.run(2.5); S.C._hitEnemy(e, 60, 'missile'); check(`${level}: one who comes the other way has seen him`, Math.round(600 - e.hp) === 60, `${600 - e.hp}`);
  },
  async or66(level) {
    seed(2); const S = await up('or66', level, [3000, 900, 9000]), f = S.f, [s] = S.C.spawnShips([{ kind: 'escort', x: f.pos.x + f.forward.x * 3500, z: f.pos.z + f.forward.z * 3500, heading: 90, speed: 6 }]); let at = 0, top = f.tune.top; check('there is a ship', !!s); S.run(40, () => { S.F.inp.y = 0; if (!at && S.T.kit.ring.who === s) { at = 1; S.press(); } });
    check(`${level}: one bomb breaks a ship in two`, at === 1 && !s.alive, `${s.alive ? s.hp : 'down'}`); check(`${level}: lighter without it`, f.tune.top > top && f.trait === 1); S.run(55); check(`${level}: another is slung after a while`, !(f.trait > 0) && f.tune.top === top, `${S.T.back} s`);
    const e = { alive: true, fort: { kind: 'engine' }, hp: 800, maxHp: 800 }; let took = 0; const { blow } = await import('../src/traits/kit.js'); blow({ _hitEnemy: (x, d) => { took = d; } }, e, 1500); check(`${level}: a great ship\'s part loses half at the most`, took === 400);
  },
  async lv94(level) {
    seed(4); const S = await up('lv94', level), e = foe(S, 170, 60), a = missile(S, [-300, 30]), b = missile(S, [240, -120]); a.age = b.age = 1; const v = S.f.speed; S.press(); check(`${level}: every missile near him has lost him`, a.target === null && b.target === null); const q = e.quat.clone(); S.run(1); check(`${level}: one close by tumbles`, e.quat.angleTo(q) > 0.5, `${(e.quat.angleTo(q) * 57.3).toFixed(0)} degrees`); S.run(2.2); check(`${level}: and he is off`, S.f.speed > v + 110 && S.C.player.damage === 0, `${v.toFixed(0)} to ${S.f.speed.toFixed(0)} m/s`); S.run(6); check(`${level}: the thrust is his own again`, S.f.tune.top === S.f.frame.top);
  },
  async wr35(level) {
    seed(6); const S = await up('wr35', level, [3000, 220, 9000]), f = S.f, g = [0, 1, 2, 3].map(i => S.C.spawnShips([{ kind: 'cargo', x: f.pos.x + f.forward.x * (3000 + i * 170), z: f.pos.z + f.forward.z * (3000 + i * 170), heading: Math.atan2(-f.forward.x, -f.forward.z) * 57.3, speed: 0 }])[0]).filter(Boolean); const hp = g.reduce((n, e) => n + e.hp, 0); let on = false; S.run(16, () => { const d = g[0].pos.clone().sub(f.pos).setY(0).length(); if (!on && d < S.T.kit.range(220) + 40) { on = true; S.controls.on.trait(true); } }); S.controls.on.trait(false);
    const L = S.T.kit.laid, left = g.reduce((n, e) => n + Math.max(0, e.alive ? e.hp : 0), 0); check(`${level}: some two dozen in a row, and what sails in line has had it`, L.down >= 22 && L.hits >= 6 && left < hp * 0.6, `${L.down} down, ${L.hits} hits, ${hp} to ${Math.round(left)}`);
  },
  async ft83(level) {
    seed(8); const S = await up('ft83', level), e = [0, 1, 2, 3].map(i => { const x = foe(S, -900 - 150 * i, 300 * (i - 1.5)); x.state = 'attack'; x.holdCourse = false; x.k = { ...x.k, brain: undefined }; return x; }), m = [missile(S, [-1500, 200]), missile(S, [-1700, -300])]; S.run(0.6); S.press(); check(`${level}: the missiles go for the ghost`, m.every(x => x.target === S.T.kit.ghost)); check(`${level}: and some of the foes`, S.T.kit.taken === { easy: 2, normal: 2, hard: 1 }[level] || S.T.kit.taken >= 1, `${S.T.kit.taken} of 4`); let far = 0; S.run(6, () => { far = Math.max(far, S.T.kit.ghost.dist); }); check(`${level}: he is not hit, and it has gone its own way`, S.C.player.damage === 0 && far > 250, `${far.toFixed(0)} m apart`); S.run(3); check(`${level}: gone, and nobody hunts it still`, !S.T.kit.ghost.alive && e.every(x => x.prey !== S.T.kit.ghost));
  },
  async br83(level) {
    seed(9); const S = await up('br83', level), a = foe(S, 900, 0), b = foe(S, 1600, 0), c = foe(S, 1300, 160); S.C.gunHeat = 1e9; S.controls.on.trait(true); S.run(0.5, () => { S.C.gunHeat = 1e9; }); S.controls.on.trait(false); check(`${level}: let go too early, nothing is lost`, S.T.state === 'ready' && a.alive); S.controls.on.trait(true); S.run(1.4, () => { S.C.gunHeat = 1e9; for (const [e, d] of [[a, 900], [b, 1600]]) { e.pos.copy(S.f.pos).addScaledVector(S.f.forward, d); } }); S.controls.on.trait(false);
    check(`${level}: through both in line, and not the third`, !a.alive && !b.alive && c.alive); check(`${level}: then it must rest`, S.T.state === 'back');
  },
  async eb70(level) {
    seed(12); const S = await up('eb70', level), e = foe(S, 2600, 40); S.C.target = e; const W = S.C.world, was = W.cloudBetween; W.cloudBetween = () => 5; S.run(2.2); check(`${level}: through thick cloud he is seen and locked`, S.C.locked && S.T.kit.hidden(e) === 1, `lock ${S.C.lock.toFixed(2)}`); const lb = S.C.landBetween; S.C.landBetween = () => true; S.run(1.5); check(`${level}: through rock seen, and not locked`, !S.C.locked && S.T.kit.hidden(e) === 2); S.C.landBetween = lb; W.cloudBetween = was; S.run(1); check(`${level}: in the open there is nothing to mark`, S.T.kit.hidden(e) === 0);
  },
  async sk62(level) {
    seed(13); const S = await up('sk62', level, [20000, 18, 52000]), f = S.f; f.ground = ground; let lowest = 1e9; S.run(3.5, () => { S.F.inp.y = -0.06; lowest = Math.min(lowest, f.pos.y); }); check(`${level}: low over the sea the ski is out, and it rides`, S.T.kit.riding && f.trait === 1 && S.C.player.damage === 0, `down to ${lowest.toFixed(1)} m`);
    const m = missile(S, [-1500, 100]); S.run(1.6); check(`${level}: a missile on its way loses it`, m.target === null); const e = foe(S, -1500, 0); S.C._ask(e, 1500, new THREE.Vector3(0, 0, -1500), true, true, dt); check(`${level}: and nobody can lock on to it`, !S.C.threat); S.F.inp.y = 1; S.run(3); S.F.inp.y = 0; check(`${level}: up again, the ski is in`, !S.T.kit.riding && !(f.trait > 0) && !f.ski, `${f.pos.y.toFixed(0)} m`);
  },
  async th92(level) {
    seed(14); const S = await up('th92', level); let hit = 0; for (let i = 0; i < 6; i++) { missile(S, [-1400, i % 2 ? 300 : -300]); S.run(3.2); } const k = S.T.kit.struck; check(`${level}: thorns meet the missiles that come`, k >= { easy: 5, normal: 4, hard: 2 }[level], `${k} of 6 struck, ${S.C.player.damage}% hurt, ${S.T.kit.note} left`); S.C.player.damage = 0; S.run(S.T.num('grows', 15) + 1); check(`${level}: and they grow back, one after another`, +S.T.kit.note >= 1);
  },
  async mw46(level) {
    seed(15); const S = await up('mw46', level), f = S.f, v = f.speed; S.press(); S.F.inp.y = -0.5; S.run(2.5); S.F.inp.y = 0; check(`${level}: it falls like a stone`, f.speed > v + 140 && S.T.on, `${v.toFixed(0)} to ${f.speed.toFixed(0)} m/s`); const e = foe(S, 600, 0, 0, { hp: 500 }); check(`${level}: the gun counts double while it is shut`, S.C.trait.worth(e, 'gun') === (level === 'hard' ? 1.7 : 2) && S.C.trait.worth(e, 'missile') === 1); const top = f.speed; S.press(); S.run(0.9); check(`${level}: pressed again it opens: a brake, and a sharp turn`, !S.T.on && f.speed < top - 60 && f.tune.turn > f.frame.turn * 1.4); S.run(2); check(`${level}: and all is as it was`, Math.abs(f.tune.turn - f.frame.turn) < 1e-6);
  },
  async ag83(level) {
    seed(16); const S = await up('ag83', level, [3000, 2400, 9000]), f = S.f; S.press(); check(`${level}: flying level there is nothing to let go`, S.T.full === 2 && S.toasts.includes('Dive at it first')); const [s] = S.C.spawnShips([{ kind: 'escort', x: f.pos.x + f.forward.x * 2300, z: f.pos.z + f.forward.z * 2300, heading: 90, speed: 3 }]); let gone = 0, in_ = 0, bang = 0; S.run(14, i => { const d = s.pos.clone().sub(f.pos), ey = Math.asin(d.dot(f.up) / d.length()), ex = Math.atan2(d.dot(f.right), d.dot(f.forward)); if (!gone) { S.F.inp.x = Math.max(-1, Math.min(1, ex * 3)); S.F.inp.y = Math.max(-1, Math.min(1, ey * 3)); } else { S.F.inp.x = 0; S.F.inp.y = 1; } if (!gone && S.T.kit.ring.on && S.T.kit.ring.who === s && f.pos.y < 1750) { gone = i; S.press(); } if (!in_ && S.T.kit.deep.some(x => x.t >= 0)) in_ = i; if (in_ && !bang && S.T.kit.deep.every(x => x.t < 0)) bang = i; });
    check(`${level}: in a dive it goes where the nose points, in, and then off`, gone > 0 && in_ > gone && bang - in_ > 25 && !s.alive, `let go ${gone}, in ${in_}, off ${bang}; the escort ${s.alive ? s.hp : 'down'}`);
  },
  async pr87(level) {
    seed(17); const S = await up('pr87', level), f = S.f, y = f.pos.y, e = foe(S, 5200, 200, -600); S.press(); S.run(3.4); const top = f.pos.y; check(`${level}: thrown up`, top > y + 700, `${y.toFixed(0)} to ${top.toFixed(0)} m, ${f.speed.toFixed(0)} m/s`); check(`${level}: from there it sees them all, further and sooner`, S.T.kit.looking && S.C.trait.sees && S.C.reach > 1.6 && S.C.trait.quick > 1.7); S.run(9.5); check(`${level}: then it must fill again`, S.T.state === 'back' && S.C.reach === 1 && f.tune.top === f.frame.top, `${S.T.secs.toFixed(0)} s`);
  },
};
for (const id of Object.keys(DO)) if (!only.length || only.includes(id)) { const a = ALL_THIRD.find(x => x.id === id); console.log(`-- ${a.short}, ${a.trait.word}: ${a.trait.say}`); for (const l of LEVELS) await DO[id](l); }
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
