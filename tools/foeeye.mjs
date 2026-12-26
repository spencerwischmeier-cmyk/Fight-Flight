// The other side's aircraft, one to a picture, without a browser (tools/sceneryview.mjs with tools/shipsin.mjs): how they look from
// where the player sees them.   node tools/foeeye.mjs shots/x.png 'fighter,ace,heavy@dusk' [metres away, 1 = as far as it is long] [w] [h] [cols] [from: rear, side, front, above, below]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [out, list = 'fighter,ace,heavy,drone,jammer,gunship,winged,heli,lifter', away = '1.5', w = '640', h = '330', cols = '3', from = 'rear'] = process.argv.slice(2);
const LONG = { fighter: 18, ace: 20, heavy: 44, drone: 11, jammer: 27, gunship: 36, transport: 36, winged: 7, heli: 17, lifter: 24 };
const EYE = { rear: [0.42, 0.3, 0.86], side: [0.95, 0.12, 0.2], front: [0.5, 0.2, -0.85], above: [0.2, 0.92, 0.35], below: [0.35, -0.6, 0.7], sun: [-0.6, 0.25, 0.75] };
const views = list.split(',').map(s => {
  const [a, sky = 'noon'] = s.split('@'), [kind, side = from] = a.split(':'), d = +away * (LONG[kind] ?? 17), e = EYE[side], c = [25600, 1200, 38400];
  // (friend-gw34, ace-gw34: one of the player's own aircraft as a friend flies it, or a named ace)
  const own = kind.match(/^(friend|foe)-(\w+)$/); if (own) { const D = +away * 17, at = c.map((x, k) => x + e[k] * D);
    return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at, look: c, photos: 0, worn: 0,
      does: own[1] === 'friend' ? `C.friends.forEach(f => { f.alive = false; }); for (const q of C.enemies) q.alive = false; const [f] = C.spawnFriends(1, { aircraft: '${own[2]}' }); f.pos.set(${c}); f.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); f.hitT = -9; const M = C.friendMids, y = f.pos.clone(); M.mesh(f, f.aircraft, y); for (let k = 0; k < 9000 && M.job; k++) M.work(5);`
        : `C.friends.forEach(f => { f.alive = false; }); for (const q of C.enemies) q.alive = false; const f = C.spawnAce({ name: 'X', aircraft: '${own[2]}', paint: '#4a4c46' }); f.pos.set(${c}); f.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); f.hitT = -9; const M = C.friendMids; M.mesh(f, f.craft.id, f.pos); for (let k = 0; k < 9000 && M.job; k++) M.work(5);`,
      then: `C.laid = 99; C.prepare(cam);` }; }
  return { with: './shipsin.mjs', fight: 1, sky, fov: 40, at: c.map((x, k) => x + e[k] * d), look: c, photos: 0, worn: 0,
    does: `for (const e of C.enemies) e.alive = false; const [e] = C.spawn(1, { kind: '${kind}' }); e.pos.set(${c}); e.quat.setFromEuler(new THREE.Euler(0.05, 0, -0.35)); e.sway = null; e.now = 0; e.hitT = -9; e.hp = e.maxHp; globalThis.FOE = e;`,
    then: `C.laid = 99; C.prepare(cam);` };
});
process.exit(spawnSync('node', [fileURLToPath(new URL('./sceneryview.mjs', import.meta.url)), out, JSON.stringify(views), w, h, cols], { stdio: 'inherit' }).status ?? 1);
