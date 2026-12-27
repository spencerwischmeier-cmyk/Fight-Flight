// Everything that stops the game or takes the picture away, one in the midst of another: pause, a phone call, photo mode, the view behind a missile, the kill camera, the slow moment of a near miss, another view, a
// landing, the replay, restart. The real game in plain Node behind a stand-in page, flown by a simple pilot; by dice, a dozen things pressed a moment apart, then all of them left; and then: does time run, at its
// own pace, is the display drawn, does the camera stand behind his jet in the view he chose, has nothing stayed over the picture?
// usage: node tools/jumble.node.mjs [rounds, 24] [dice, 1]        (some three minutes)
import * as THREE from 'three';
import { openPage, startGame, frame, root } from './wholepage.mjs';
const [ROUNDS = '24', DICE = '1'] = process.argv.slice(2); let seed = +DICE * 7919, bad = 0; const dice = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
const errors = []; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push(String(e?.stack ?? e).slice(0, 400)));
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-free-best': '6', 'sft-killcam': '1', 'sft-flown': '1' }); await startGame();
const g = () => globalThis.__game, $ = id => doc.getElementById(id), run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(600, () => g().warm);
const G = g(), f = G.flight, C = G.combat, inp = G.controls.state; let hold = 0, shot = 0, drawn = 0; { const d = G.hud.draw.bind(G.hud); G.hud.draw = (...a) => { drawn++; return d(...a); }; }
G.controls.poll = dt => { const P = C.player, T = C.target; inp.x = inp.y = inp.boost = inp.brake = 0; inp.gun = false; inp.missileHold = hold > 0 ? inp.missileHold + dt : 0; if (hold > 0) hold -= dt; if (P.dead) return inp;
  if (T?.pos && !hold) { const x = T.pos.x - f.pos.x, y = T.pos.y - f.pos.y, z = T.pos.z - f.pos.z, d = Math.hypot(x, y, z) || 1, r = f.right, u = f.up, w = f.forward, ex = Math.atan2(x * r.x + y * r.y + z * r.z, x * w.x + y * w.y + z * w.z), ey = Math.asin(Math.max(-1, Math.min(1, (x * u.x + y * u.y + z * u.z) / d))); inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3)); if (C.locked && G.time > shot) { C.fireMissile(); shot = G.time + 2; } }
  if (f.pos.y < 700 && f.forward.y < 0.3) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; } return inp; };
const fly = async () => { G.begin({ mode: 'free' }); await run(900, () => !G.takeoff?.on && !doc.body.classList.contains('holding')); };
const press = id => $(id)?.click(), view = () => G.store.get('view', 'chase'), seen = {};
const DO = {
  pause: () => G.setPaused(true), resume: () => G.setPaused(false), call: () => G.sound.onInterrupted?.(), photo: () => { if (!G.photo.on) { if (!G.paused) G.setPaused(true); G.photo.enter(); } }, unphoto: () => G.photo.on && G.photo.leave(),
  ride: () => { if (!G.paused && C.target) { C.fireMissile(); hold = 0.8 + dice(30) / 10; } }, near: () => { const S = C.shave; if (S && G.started && !G.paused && !C.player.dead) { S.last = -99; S.m = { alive: true, age: 1, pos: f.pos.clone(), dir: f.forward.clone(), speed: 700 }; S.how = 'pull'; S.age = 1; S._say(9); } },
  view: () => G.controls.on.camera?.(), land: () => { if (!G.paused && G.landing && !G.landing.on) G.landing.offer({ why: 'free' }) && G.landing.begin(); }, unland: () => G.landing?.on && G.landing.leave(), hit: () => { if (!C.player.dead && G.started && !G.paused) { C.player.invuln = 0; C._hurt(60); } },
  restart: () => { if (G.paused) press('restart'); }, kill: () => { if (G.killcam) { G.killcam.last = -1e9; } }, end: () => G.end(), replay: () => { if (!G.started) G.replay.play(); }, unreplay: () => G.replay.on && G.replay.stop('leave'),
};
console.log('ready to fly'); await fly(); console.log('flying'); const names = Object.keys(DO), list = [];
for (let r = 0; r < +ROUNDS; r++) {
  const did = []; if (process.env.ONLY) for (const k of process.env.ONLY.split(',')) { did.push(k); DO[k](); await run(1 + dice(40)); }
  else for (let i = 0; i < 12; i++) { const k = names[dice(names.length)]; if (k === 'end' && dice(3)) continue; did.push(k); try { DO[k](); } catch (e) { errors.push(`${k}: ${e.stack}`.slice(0, 300)); } const w = [0, 1, 3, 12, 40, 70][dice(6)]; seen[k] = (seen[k] ?? 0) + 1; if (w) await run(w); }
  // everything left, as he would leave it
  hold = 0; if (G.photo.on) G.photo.leave(); if (G.landing?.on) G.landing.leave(); if (G.replay.on) G.replay.stop('leave'); if (G.paused) G.setPaused(false); if (!G.started) await fly(); else await run(900, () => !G.takeoff?.on && !doc.body.classList.contains('holding'));
  await run(200); if (C.player.dead) await run(500, () => !C.player.dead); G.killcam.last = C.now; if (C.shave) C.shave.last = C.now; await run(60);
  const wrong = [], t0 = G.time, d0 = drawn; await run(60); const ran = G.time - t0, cam = G.camera.position.distanceTo(f.pos), want = view(), cls = ['killcam', 'riding', 'photo', 'replay', 'landing', 'filming', 'holding'].filter(c => doc.body.classList.contains(c));
  if (!G.started) wrong.push('not flying'); if (G.paused) wrong.push('still paused'); if (Math.abs(ran - 1) > 0.2 && !(C.shave?.slow < 1)) wrong.push(`time ran ${ran.toFixed(2)} s in one`); if (drawn - d0 < 50 && !G.landing?.on) wrong.push(`the display drawn ${drawn - d0} times in 60`);
  if (!(cam < 60)) wrong.push(`the camera ${cam.toFixed(0)} m from his jet`); if (G.rig.mode !== want) wrong.push(`the view ${G.rig.mode}, he chose ${want}`); if (cls.length) wrong.push(`the page says ${cls}`); for (const id of ['menu', 'help', 'start', 'photo', 'replay', 'land-card']) if ($(id) && $(id).hidden === false) wrong.push(`#${id} is up`);
  const slow = (G.killcam.slow ?? 1) * (C.shave?.slow ?? 1); if (slow < 1 && !G.killcam.riding) { await run(120); if ((C.shave?.slow ?? 1) < 1) wrong.push('time stays slow'); } if (![f.pos.x, f.pos.y, f.speed, G.rig.way, G.rig.driftX, C.score ?? 0].every(Number.isFinite)) wrong.push('a number is lost');
  if (errors.length) { wrong.push('threw: ' + [...new Set(errors)].slice(0, 2).join(' | ')); errors.length = 0; } console.log('round', r + 1, wrong.length ? '' : 'well'); if (wrong.length) { bad++; list.push(`round ${r + 1}: ${did.join(' ')}  =>  ${wrong.join('; ')}`); console.log('FAIL', list.at(-1)); }
}
console.log(`${ROUNDS} rounds; ${Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(', ')}; ${G.killcam.rides ?? 0} rides`); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
