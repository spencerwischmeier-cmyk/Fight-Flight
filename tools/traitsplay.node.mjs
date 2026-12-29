// The traits in the real game, from its own page and main loop in plain Node (tools/wholepage.mjs): tried out from the hangar, X and J, the touch button, paused and begun again, shot down, a landing, the replay, a mission, an aircraft without one.
// usage: node tools/traitsplay.node.mjs [ids]
process.env.SOON = '1';
import { openPage, frame, root } from './wholepage.mjs';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }, errors = [], ids = process.argv[2]?.split(',') ?? ['cl29', 'td28', 'or66', 'ts19'];
const err = console.error; console.error = (...a) => { errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 400)); }; process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack ?? e)));
const { doc } = openPage('http://localhost/index.html?nosw=1&soon=1', {}); await import(root + '/src/main.js');
const run = async (n, each) => { for (let i = 0; i < n; i++) { await frame(); if (each?.(i)) return i; } return n; }; await run(3000, () => doc.body.classList.contains('ready'));
const G = globalThis.__game ?? window.__game, C = G.combat, T = G.traits, clean = () => !errors.length, X = d => G.controls.on.trait(d), rest = () => { T.full = 1; T.dry = false; };
await run(1500, () => G.warm); check('the first jet has none, and its right stick still changes the view', T.state === 'none' && G.controls.trait === false);
for (const id of ids) {
  errors.length = 0; { const o = G.progress.record.owned.jets; if (!o.includes(id)) o.push(id); } check(`${id}: chosen`, G.progress.select('jet', id)); await run(30); G.begin({ mode: 'free' }); await run(400, () => T.kit && T.state === 'ready'); check(`${id}: there with the flight, with its button`, T.state === 'ready' && T.button && doc.getElementById('trait')?.hidden === false && G.controls.trait === true, `${T.state}`);
  C.setEnabled(false); if (id === 'ts19') { const f = G.flight, p = f.pos.clone().addScaledVector(f.forward, -1500), { PLAYER_TARGET } = await import(root + '/src/combat.js'); C._launch(p, f.forward.clone(), 500, PLAYER_TARGET, false); await run(2); }
  X(true); X(false); await run(10); const used = T.used === 1; check(`${id}: pressed, it works`, used, T.state);
  G.setPaused(true); await run(5); X(true); await run(2); check(`${id}: not while paused`, T.used === 1); G.setPaused(false); await run(5);
  G.end(); G.begin({ mode: 'free' }); await run(20); check(`${id}: restarted: whole again`, T.used === 0 && T.state === 'ready' && T.slow === 1 && !(G.flight.trait > 0)); C.setEnabled(false);
  await run(420); rest(); X(true); X(false); await run(8); C.player.invuln = 0; C._hurt(300, 'hit'); await run(5); check(`${id}: shot down`, !T.on && C.player.dead); await run(260); check(`${id}: and up again`, T.state === 'ready' && !C.player.dead, T.state);
  rest(); X(true); X(false); await run(30); if (G.landing?.offer) { G.landing.offer({ why: 'free' }); G.landing.begin?.(); await run(60); const on = G.landing.on; check(`${id}: a landing${on ? '' : ' (none was to be had here)'}`, !on || !T.on); X(true); X(false); if (on) G.landing.leave?.(); await run(60); }
  const was = clean(); G.end(); await run(60); check(`${id}: ended: nothing of it left`, T.state === 'none' && T.slow === 1 && G.controls.trait === false && C.friendsAlive === 0);
  if (G.replay?.can ?? true) { try { G.replay?.start?.(); } catch (e) { errors.push(String(e)); } await run(90); try { G.replay?.stop?.(); } catch (e) { errors.push(String(e)); } await run(10); check(`${id}: the replay after it`, clean(), errors[0] ?? ''); }
  check(`${id}: nothing was thrown`, was && clean(), errors.slice(0, 2).join(' | '));
}
errors.length = 0; G.progress.tryOut('hl12'); await run(20); G.begin({ mode: 'free' }); await run(300, () => T.kit); check('hl12: by itself: no button, the readouts say it', T.here && !T.button && doc.getElementById('trait')?.hidden === true && doc.getElementById('s-tr')?.hidden === false); G.end(); await run(30);
G.progress.tryOut('cl29'); await run(20); G.begin({ mode: 'school' }); await run(60); check('flight school: none', T.state === 'none'); G.end(); await run(30); G.progress.tryOut(null); G.progress.select('jet', 'sf26'); await run(20); G.begin({ mode: 'free' }); await run(60); check('the pilot\'s own again: none', T.state === 'none' && !T.kit && !G.controls.trait); G.end(); await run(20); check('nothing was thrown', clean(), errors.slice(0, 3).join(' | '));
console.error = err; console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
