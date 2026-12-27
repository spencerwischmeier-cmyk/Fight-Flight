// Runs the list of tools/combatshots.mjs through the real page's test hook in plain Node, behind the stand-in page and chip (tools/wholepage.mjs): nothing is
// drawn, but whatever would throw in the browser throws here, and what each picture has in it is printed. usage: node tools/combatshotstry.node.mjs [names]
import { openPage, frame, root } from './wholepage.mjs';
import { execFileSync } from 'node:child_process';
openPage('http://localhost/index.html?nosw=1&still=1&q=low', {});
process.on('unhandledRejection', e => { console.log('unhandled:', e?.stack ?? e); process.exitCode = 1; });
await import(root + '/src/main.js');
for (let i = 0; i < 4000 && !globalThis.window.__ready; i++) await frame();
console.log('ready', !!globalThis.window.__ready);
const shots = JSON.parse(execFileSync('node', [new URL('./combatshots.mjs', import.meta.url).pathname, ...process.argv.slice(2)], { encoding: 'utf8', maxBuffer: 1e7 }));
for (const s of shots) {
  if (s.eval) await (0, eval)(s.eval);
  const F = window.__flight, r = F.still(s), f = F.flight, C = F.combat;
  if (/lift|swarm|skim|cross/.test(s.out)) { const see = p => { const v = p.clone().project(F.camera); return `${(p.distanceTo(f.pos) / 1000).toFixed(1)} km at ${v.x.toFixed(2)},${v.y.toFixed(2)}${v.z > 1 ? ' behind' : ''}`; }; console.log('   ', [...(C.friends ?? []).filter(x => x.alive).map(x => 'friend ' + see(x.pos)), ...(C.fortress.busy ? ['ship ' + see(C.fortress.pos)] : C.enemies.filter(e => e.alive).slice(0, 4).map(e => e.kind + ' ' + see(e.pos)))].join(' | ')); }
  if (/brink|hooks/.test(s.out)) { const m = window.__m, q = m.pos.clone().sub(f.pos), S = C.shave; console.log('   missile', m.alive, 'right', q.dot(f.right).toFixed(0), 'up', q.dot(f.up).toFixed(0), 'ahead', q.dot(f.forward).toFixed(0), 'eta', m.eta.toFixed(2), 'time at', S.slow.toFixed(2), S.words, S.more, '| camera', m.pos.clone().project(F.camera).toArray().map(x => +x.toFixed(2)).join()); }
  await frame();
  console.log(s.out.slice(11), JSON.stringify({ v: r.v, snap: +f.snap.toFixed(2), off: Math.round(f.aoa * 57.3), bank: Math.round(f.bank * 57.3), pitch: Math.round(f.pitch * 57.3), ride: !!F.game.killcam?.riding, foes: C.enemies.filter(e => e.alive).length, rear: C.enemies.filter(e => e.alive && e.rear > 0).map(e => `${e.rear.toFixed(2)} at ${Math.round(e.dist)} m`), friends: C.friends.filter(e => e.alive).map(w => `${w.formed} ${w.rollT.toFixed(2)}`), missiles: C.missiles.filter(m => m.alive).length, kills: C.player.kills }));
}
process.exit();
