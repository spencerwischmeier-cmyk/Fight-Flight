// The other side's aircraft, one to a picture, without a browser (tools/sceneryview.mjs with tools/shipsin.mjs): how they look from
// where the player sees them.   node tools/foeeye.mjs shots/x.png 'fighter,ace,heavy@dusk' [metres away, 1 = as far as it is long] [w] [h] [cols] [from: rear, side, front, above, below]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [out, list = 'fighter,ace,heavy,drone,jammer,gunship,winged,heli,lifter', away = '1.5', w = '640', h = '330', cols = '3', from = 'rear'] = process.argv.slice(2);
const LONG = { fighter: 18, ace: 20, heavy: 44, drone: 11, jammer: 27, gunship: 36, transport: 36, winged: 13, heli: 17, lifter: 24, skimmer: 46 };
const EYE = { rear: [0.42, 0.3, 0.86], side: [0.95, 0.12, 0.2], front: [0.5, 0.2, -0.85], above: [0.2, 0.92, 0.35], below: [0.35, -0.6, 0.7], sun: [-0.6, 0.25, 0.75] };
// (foe-vg31-Tinder: a named ace in his own coat, src/foe-coats.js)
const ACES = { Flint: '#2c343c', Tinder: '#b4532a', Sexton: '#2f3a2c', Bellwether: '#8a6a2a', Gannet: '#c9cdd2', Pike: '#1f4a52', Mortar: '#6b1f1a', Thimble: '#4a4560' };
const SITE = { gun: [25255, 13495, 241], missile: [25314, 11833, 400], radar: [25699, 12238, 403], fuel: [25814, 12103, 413] };
// (GUN=1: a burst of the player's gun walks over it, the last round this instant)
const GUNNED = ` { const at = e.pos.clone(), q = e.quat.clone(), v = new THREE.Vector3(0, 0, -1).applyQuaternion(q).multiplyScalar(230); let now = C.now; e.hp = e.maxHp = 1e6; for (let i = 0; i < 16; i++) { C.update(1 / 60, { x: 0, y: 0 }, now); now += 1 / 60; e.vel.copy(v); e.pos.copy(at).addScaledVector(v, (i - 15) / 60); e.quat.copy(q); if (i % 3 === 0) C._strike(e.pos, 1.3, v, e); } }`;
const views = list.split(',').map(s => {
  const [a, sky = 'noon'] = s.split('@'), [kind, side = from] = a.split(':'), d = +away * (LONG[kind] ?? 17), e = EYE[side], c = [25600, 1200, 38400];
  // (friend-gw34, ace-gw34: one of the player's own aircraft as a friend flies it, or a named ace)
  const own = kind.match(/^(friend|foe)-(\w+?)(?:-(\w+))?$/); if (own) { const D = +away * 17, at = c.map((x, k) => x + e[k] * D);
    return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at, look: c, photos: 0, worn: 0,
      does: own[1] === 'friend' ? `C.friends.forEach(f => { f.alive = false; }); for (const q of C.enemies) q.alive = false; const [f] = C.spawnFriends(1, { aircraft: '${own[2]}' }); f.pos.set(${c}); f.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); f.hitT = -9; const M = C.friendMids, y = f.pos.clone(); M.mesh(f, f.aircraft, y); for (let k = 0; k < 9000 && M.job; k++) M.work(5);`
        : `C.friends.forEach(f => { f.alive = false; }); for (const q of C.enemies) q.alive = false; const f = C.spawnAce({ name: '${own[3] ?? 'X'}', aircraft: '${own[2]}', paint: '${ACES[own[3]] ?? '#4a4c46'}' }); f.pos.set(${c}); f.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); f.hitT = -9; const M = C.friendMids; M.mesh(f, f.craft.id, f.pos); for (let k = 0; k < 9000 && M.job; k++) M.work(5);`,
      then: `C.laid = 99; C.prepare(cam);` }; }
  // (escort, cargo: a ship under way; gun, missile, radar, fuel: a ground site near the base. `away` in ship's lengths, or in hundreds of metres)
  if (kind === 'escort' || kind === 'cargo' || kind === 'breaker') { const D = +away * 260, s = [25600, 6, 38400];
    return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at: s.map((x, k) => x + e[k] * D), look: s, photos: 0, worn: 0, time: 30, does: `for (const e of C.enemies) e.alive = false; const [q] = C.spawnShips([{ kind: '${kind}', x: 25600, z: 38400, heading: 0, speed: 14 }]); globalThis.SHIP = q; C.breakers.build(); if (${side === 'sun'}) { q.hp = q.maxHp * 0.25; q.list = 0.24; q.trim = -0.05; q.down = 3; }`,
      then: `C.laid = 99; C.fleet.wake.count = 0; for (let k = 0; k < 40; k++) { SHIP.pos.z = 38400 + (39 - k) * 12; C.fleet.begin(); C.fleet.add(SHIP); C.fleet.finish(); } SHIP.pos.z = 38400; C.prepare(cam);` }; }
  // (station: Farwatch in the snow; NORTH="x,y,z" where it stands)
  if (kind === 'station') { const D = +away * 100, q = process.env.NORTH.split(',').map(Number);
    return { with: './shipsin.mjs', fight: 1, sky, fov: 46, snow: 1, at: q.map((x, k) => x + e[k] * D), look: [q[0], q[1] + 8, q[2]], photos: 0, worn: 0, does: `for (const e of C.enemies) e.alive = false; C.ground = (x, z) => G.scenery.heightAt(x, z); C.player.pos.set(${q}); const r = C.spawnStation({ radio: false }); if (!r) console.log('no station');`, then: `C.laid = 99; C.prepare(cam);` }; }
  // (cruiser, submarine, fortress: the great ships. `away`: in hundreds of metres)
  if (['cruiser', 'submarine', 'fortress'].includes(kind)) { const D = +away * 260, s = [25600, kind === 'fortress' ? 2500 : 8, 38400];
    return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at: s.map((x, k) => x + e[k] * D), look: s, photos: 0, worn: 0, time: 30, does: `for (const e of C.enemies) e.alive = false; for (const k of ['cruiser', 'submarine', 'fortress']) C[k].reset?.(); const S = C.${kind}, L = S.look ?? S; for (const _ of (S.ahead ? S.ahead() : L.ahead?.() ?? [])) ; ${kind === 'submarine' ? "C.spawnSubmarine({ x: 25600, z: 38400, heading: 0, radio: false }); S.pos.set(25600, 0, 38400); S.st = 'up'; S.wet = 0.4; S.up = true;" : `C.spawn${kind === 'cruiser' ? 'Cruiser' : 'Fortress'}({ x: 25600, z: 38400, y: 2500, heading: 0, radio: false });`}`, then: `C.laid = 99; C.prepare(cam);` }; }
  if (['gun', 'missile', 'radar', 'fuel'].includes(kind)) { const D = +away * 100, [x, z, h] = SITE[kind];
    return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at: [x + e[0] * D, h + 4 + e[1] * D, z + e[2] * D], look: [x, h + 4, z], photos: 0, worn: 1,
      does: `for (const q of C.enemies) q.alive = false; C.ground = (x, z) => G.scenery.heightAt(x, z); C.spawnSites([{ kind: '${kind}', x: ${x}, z: ${z}, heading: 30 }]);${side === 'side' ? ' for (const q of C.enemies) if (q.alive && q.site) q.tint = [2.6, 2.7, 2.9];' : ''}`, then: `C.laid = 99; C.prepare(cam);` }; }
  return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at: c.map((x, k) => x + e[k] * d), look: c, photos: 0, worn: 0,
    does: `for (const e of C.enemies) e.alive = false; for (const f of C.friends) f.alive = false; const [e] = C.spawn(1, { kind: '${kind}' }); e.pos.set(${c}); e.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); e.sway = null; e.now = 0; e.hitT = -9; e.hp = e.maxHp; e.pull = ${+(process.env.PULL ?? 0)}; e.burn = ${+(process.env.BURN ?? 0)}; globalThis.FOE = e;${process.env.GUN ? GUNNED : ''}${process.env.DOES ?? ''}`,
    then: `C.laid = 99; C.prepare(cam);${process.env.THEN ?? ''}` };
});
process.exit(spawnSync('node', [fileURLToPath(new URL('./sceneryview.mjs', import.meta.url)), out, JSON.stringify(views), w, h, cols], { stdio: 'inherit' }).status ?? 1);
