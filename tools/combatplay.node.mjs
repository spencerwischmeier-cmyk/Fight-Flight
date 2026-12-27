// The real game from its own page and main loop in plain Node (tools/wholepage.mjs), flown by keys: the snap turn, the ride behind a missile, the look at the target.
// usage: node tools/combatplay.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, errors = [];
const err = console.error; console.error = (...a) => { errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 300)); };
process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack ?? e)));
const { doc } = openPage('http://localhost/index.html?nosw=1', {});
await import(root + '/src/main.js');
const run = async (n, each) => { for (let i = 0; i < n; i++) { await frame(); if (each?.(i)) return i; } return n; };
await run(3000, () => doc.body.classList.contains('ready'));
const G = globalThis.__game ?? window.__game, C = G.combat, f = G.flight, keys = G.controls._keys, press = (...k) => { keys.clear(); for (const x of k) keys.add(x); };
await run(1500, () => G.warm);
G.begin({ mode: 'free' }); await run(60); check('flying', G.started && !C.player.dead); check('something is there from the first second: a call', C.calls?.busy && C.alive > 0 && C.wave === 0, `${C.calls?.kind}, ${C.alive} up, ${C.friendsAlive} friends`);
C.enabled = false; for (const e of C.enemies) if (e.alive) C.remove(e);
// the snap turn
const heard = []; const was = C.onEvent; C.onEvent = (...a) => { heard.push(a[0]); was(...a); };
press('Space'); await run(400, () => f.speed < 195); check('the brake brings it under 400 knots, and the speed goes amber', f.speed < 196 && (await run(3), doc.body.classList.contains('snap-ready')), `${f.speed.toFixed(0)} m/s`);
const h0 = f.heading; press('Space', 'ShiftLeft', 'KeyD'); let off = 0, snap = 0; await run(80, () => { off = Math.max(off, f.aoa * 57.3); snap = Math.max(snap, f.snap); });
press('ShiftLeft'); await run(90); const by = Math.abs(Math.atan2(Math.sin(f.heading - h0), Math.cos(f.heading - h0))) * 57.3;
check('Space, Shift and D: it snaps round', f.snaps === 1 && off > 70 && by > 110, `${off.toFixed(0)} degrees off its path, ${by.toFixed(0)} round, ${f.speed.toFixed(0)} m/s`);
check('...and no longer amber', !doc.body.classList.contains('snap-ready'));
// the ride
press(); f.levelOut(); await run(30);
const [e] = C.spawn(1, { kind: 'fighter', hold: 999, holdCourse: true, bearing: 0, distance: 3300, height: f.pos.y }); e.k = { ...e.k, evade: false, brain: 'bomber', flareAt: 0, spoof: 0 }; e.hp = 40; e.fwd.copy(f.forward); e.cx = f.forward.x; e.cz = f.forward.z;
await run(300, () => C.locked); check('locked', C.locked && C.target === e);
G.controls.on.missile(); press('KeyF'); const mode = G.rig.mode; await run(120, () => G.killcam.riding); check('F kept down: riding behind it, the display away', G.killcam.riding && doc.body.classList.contains('killcam'));
const far = []; let k = 0; await run(620, () => { if (k++ % 60 === 0 && G.killcam.m) far.push(Math.round(G.killcam.m.pos.distanceTo(e.pos))); return !G.killcam.riding; }); check('...until it strikes, and back to the view it was', !e.alive && !G.killcam.on && G.rig.mode === mode && !doc.body.classList.contains('killcam'), `${heard.filter(x => x === 'kill').length} kill; ${far.join(', ')} m`);
await run(60); check('...and not again while it stays down', !G.killcam.on);
// looking at the target
press(); await run(20); const [t] = C.spawn(1, { kind: 'fighter', hold: 999, holdCourse: true, bearing: 100, distance: 2500, height: f.pos.y }); await run(5); C.target = t;
press('KeyV'); let fast = 0, last = G.rig.lookYaw; await run(70, () => { fast = Math.max(fast, Math.abs(G.rig.lookYaw - last) * 57.3 * 60); last = G.rig.lookYaw; }); const looked = Math.abs(G.rig.lookYaw) * 57.3; press(); await run(100);
check('V: the view goes round to the target and comes back', looked > 60 && Math.abs(G.rig.lookYaw) * 57.3 < 4, `${looked.toFixed(0)} degrees, ${fast.toFixed(0)} a second at most, ${(Math.abs(G.rig.lookYaw) * 57.3).toFixed(1)} left`);
G.end(); await run(30);
check('nothing was thrown', !errors.length, errors.slice(0, 3).join(' | '));
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
