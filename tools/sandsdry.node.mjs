// The steps of tools/sandsshots.mjs played on the real page in plain Node, nothing drawn: does each moment come, does each camera look at something that is there? Run before
// the browser has its few minutes. usage: ONLY=21,29 node tools/sandsdry.node.mjs
import { openPage, frame, root } from './wholepage.mjs';
import { chosen, SKIES as LOOKS } from './sandsshots.mjs';
const { MISSIONS } = await import(root + '/src/mission-data.js'), { ACT_TWO } = await import(root + '/src/mission-act2.js'), { EXTRAS } = await import(root + '/src/mission-needle.js');
const { doc } = openPage('http://localhost/index.html?nosw=1', { 'sft-missions': JSON.stringify(Object.fromEntries([...MISSIONS, ...ACT_TWO, ...EXTRAS].map(m => [m.id, { cleared: true, rank: 'C', score: 1 }]))) });
let bad = 0; const errors = [], check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); }; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(' ').slice(0, 500)); console.warn = () => {}; process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack ?? e)));
await import(root + '/src/main.js'); const g = () => globalThis.__game, run = async (n, done) => { for (let i = 0; i < n; i++) { await frame(25); if (done?.()) return true; } return false; };
await run(3000, () => doc.body.classList.contains('ready')); await run(2000, () => g().landing); const G = g(), c = G.combat, f = G.flight; globalThis.window ??= globalThis; await import(root + '/src/behind.js').then(m => m.wantBehind('act3'));
const { sandPilots } = await import('./sandspilots.mjs'), { PLAYER_TARGET } = await import(root + '/src/combat.js'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v = f.pos.clone(), inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const toward = p => { v.set(p.x - f.pos.x, p.y - f.pos.y, p.z - f.pos.z); const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(d, 1), -1, 1)); inp.x = clamp(ex * 3, -1, 1); inp.y = clamp(ey * 3, -1, 1); return { d, ex, ey }; };
const P = sandPilots({ game: G, combat: c, flight: f, inp, toward, skill: () => ({ stick: 0.9 }), fire: () => c.fireMissile(), flares: () => { if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; } } });
let fly = null; const poll = G.controls.poll.bind(G.controls); G.controls.poll = dt => { poll(dt); inp.x = inp.y = inp.yaw = inp.boost = inp.brake = 0; inp.gun = false; if (fly && G.missions.run && !G.missions.run.over && !c.player.dead && !G.takeoff.on) fly(); return inp; };
const ev = js => new Function('G', '__q', `const J = G.missions.job, C = G.combat; return (${js})`)(G, globalThis.window.__q), safe = () => { c.player.invuln = 999; };
if (G.areas?.go) { let done = false; G.areas.go('desert').then(() => { done = true; }); await run(6000, () => done); }
let cam = null, lost = false;
for (const x of chosen(process.env.ONLY)) {
  if (x.begin) { lost = false; fly = null; cam = null; if (G.started) G.end(); const [id, phase, job = null, tally = {}, sites = []] = x.begin; G.scenery.setSky(LOOKS[id]); G.begin({ mode: 'mission', mission: id, from: phase == null ? undefined : { id, phase, at: 0, tally: { sites: 0, placed: {}, time: 200, ...tally }, keep: { sites, awake: [], chased: 0, job } } }); await run(4); safe(); continue; }
  if (lost) continue;
  try {
    if (x.until) { let n = 0; const ok = await run(x.until[1] * 40, () => { n++; return ev(x.until[0]); }); check(x.until[2], ok, `${(n / 40).toFixed(1)} s, job ${G.missions.job?.state ?? ''}, part ${(G.missions.run?.phase ?? -9) + 1}, ${G.missions.job?.formT != null ? `formed ${G.missions.job.formT.toFixed(1)} s, ace ${G.missions.job.ace?.alive ? Math.round(G.missions.job.ace.dist) : 'none'}, ${c.alive} up` : ''}`); safe(); if (!ok) lost = true; }
    else if (x.js) new Function('window', 'G', '__q', `const J = G.missions.job, C = G.combat; ${x.js}`)(globalThis.window, G, globalThis.window.__q); else if (x.pass) await run(x.pass * 40); else if ('pilot' in x) { fly = x.pilot ? P.of(G.missions.run.mission, null) : null; P.reset(); } else if ('cam' in x) cam = x.cam;
    else if (x.pic) { const V = cam ? ev(cam) : null, ok = !V || (V.flat().every(Number.isFinite) && V[0][1] > (c.ground?.(V[0][0], V[0][2]) ?? 0)); check(x.pic, ok, V ? `from ${V[0].map(Math.round)} at ${V[1].map(Math.round)}, ${Math.round(Math.hypot(...V[0].map((q, i) => q - V[1][i])))} m, ground there ${Math.round(c.ground?.(V[0][0], V[0][2]) ?? 0)}` : 'his own view'); }
  } catch (e) { check('a step', false, `${JSON.stringify(x).slice(0, 100)}: ${String(e?.stack ?? e).slice(0, 300)}`); lost = true; }
}
check('nothing was thrown', !errors.length, errors.slice(0, 4).join(' | ')); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
