// A whole fight in one picture, without a browser (tools/sceneryview.mjs with tools/shipsin.mjs): ten jets on paths laid by hand, their trails, a missile on its way, a kill half a second
// old, tracers, flak from an escort that burns, flares, a parachute. What is missing for it to look like a film? (tools/killreal.chrome.mjs "poster": the same on the real page.)
//   node tools/posterlab.mjs shots/x.png [sky,sky] [w] [h]     T: seconds into it (7)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// The staging itself: C the fight, G the game, THREE, V; NEXT(): one sixtieth of a second goes by. Used on the real page too.
export const POSTER = `
  const V = THREE.Vector3, O = new V(25600, 0, 38400), secs = SECS, at = (x, y, z) => new V(O.x + x, y, O.z + z);
  for (const q of C.enemies) { C._clear?.(q); q.alive = false; q.sink = 0; q.wreck = false; q.fall = 0; } C.player.invuln = 1e9;
  const sh = C.spawnShips([{ kind: 'escort', x: O.x - 420, z: O.z - 1250, heading: 58, speed: 9 }, { kind: 'escort', x: O.x + 520, z: O.z - 1900, heading: 70, speed: 11 }, { kind: 'cargo', x: O.x + 60, z: O.z - 2700, heading: 64, speed: 8 }]);
  // paths: where each is s seconds before the picture (a place, a way, how fast it turns, how steeply it is banked), so that the picture itself is laid out and the trails follow
  const J = [
    ['fighter', at(-34, 508, -130), 48, 0.42, 1.0], ['fighter', at(150, 640, -560), 208, -0.34, -1.0], ['fighter', at(-170, 585, -430), 100, 0.32, 0.9], ['ace', at(70, 478, -210), -40, -0.45, -1.2],
    ['fighter', at(340, 760, -1200), 160, 0.22, 0.7], ['fighter', at(-120, 730, -1050), 20, -0.26, -0.8], ['drone', at(-70, 430, -330), 95, 0.2, 0.5], ['heavy', at(-330, 860, -1700), 74, 0.02, 0.06],
  ].map(([kind, p, way, turn, bank]) => { const e = C.spawn(1, { kind, hold: 99 })[0]; if (!e) return null; e.k = { ...e.k, evade: false, flareAt: 0 }; return { e, p, way: way * Math.PI / 180, turn, bank, v: kind === 'heavy' ? 170 : kind === 'drone' ? 150 : 230 }; }).filter(Boolean);
  const lay = left => { for (const j of J) { const e = j.e; if (!e.alive) continue; const w = j.way - j.turn * left, n = 24, q = j.p.clone(); for (let i = 0; i < n; i++) { const a = j.way - j.turn * left * (i + 0.5) / n; q.x -= Math.sin(a) * j.v * left / n; q.z += Math.cos(a) * j.v * left / n; } q.y -= Math.min(0.24, Math.abs(j.turn) * 0.3) * j.v * left * 0.6;
    e.pos.copy(q); e.fwd.set(Math.sin(w), Math.min(0.24, Math.abs(j.turn) * 0.3) * 0.6, -Math.cos(w)).normalize(); e.bank = j.bank; e.vel.copy(e.fwd).multiplyScalar(j.v); e.speed = j.v; e.pull = Math.min(1, Math.abs(j.turn) * 2.2); e.burn = e.kind === 'heavy' ? 0 : 0.9; e.dist = e.pos.distanceTo(cam.position); C._pose(e); } };
  const N = Math.round(secs * 60); let m = null, hit = null;
  for (let i = 0; i <= N; i++) {
    const left = (N - i) / 60; if (typeof HOLD === 'function') HOLD(left); await NEXT(); lay(left);
    if (i === N - 330 || i === 1) { const s = sh[0]; if (s?.alive) { C.explode(s.pos.clone().setY(14), 1.4); s.hp = 1; s.list = 0.09; s.trim = 0.02; C._hitEnemy(s, 9999, 'missile'); } }
    if (Math.abs(left - 3.0) < 0.009) { hit = J[1].e; hit.hp = 20; }
    if (Math.abs(left - 2.4) < 0.009) { const a = J[2].e; m = C._launch(a.pos.clone().addScaledVector(a.fwd, 8), a.fwd.clone(), 330, J[4].e, false); }
    if (Math.abs(left - 0.62) < 0.009) { const e = J[1].e; C.explode(e.pos.clone(), 1.1); C.ends.force = 'dive'; C._hitEnemy(e, 9999, 'missile'); }
    if (left < 1.6 && i % 4 === 0) { const a = J[3].e; C.tracers.fire?.(a.pos.clone().addScaledVector(a.fwd, 9), a.fwd.clone().multiplyScalar(1000), 1); }
    if (left < 1.6 && i % 24 === 0) { const e = J[0].e; C._flares(e.pos, e.vel, 1); }
    if (left < 6.5 && i % 13 === 0) C._burst({ pos: at(-200 + (i * 73) % 520 - left * 26, 430 + (i * 37) % 330, -420 - (i * 101) % 700), near: 0, hit: 0, t: 0 });          // (the guns have been at it for a while, and follow him)
  }
`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out = 'shots/poster.png', skies = 'dusk,noon', w = '1100', h = '520'] = process.argv.slice(2), secs = +(process.env.T ?? 16);
  // (one step of the fight as the game makes it, and what is laid down once a drawn frame)
  const does = `let dice = 7; Math.random = () => (dice = (dice * 1103515245 + 12345) % 2147483648) / 2147483648; let now = C.now; const inp = { x: 0, y: 0 }, cam = new THREE.PerspectiveCamera(50, 2, 1, 40000); cam.position.set(25600, 470, 38400); cam.lookAt(25610, 520, 37400); cam.updateMatrixWorld(); for (const f of C.friends) f.alive = false; G.flight.pos.set(25600, 470, 38480);
    const go = () => { let gen; const NEXT = () => { C.update(1 / 60, inp, now); now += 1 / 60; C.laid = 99; C.prepare(cam); }; ${POSTER.replace('SECS', secs).replace('await NEXT()', 'NEXT()')} globalThis.JETS = J; }; try { go(); } catch (e) { console.log(e.stack); }`;
  const v = skies.split(',').map(sky => ({ ...(process.env.ONLY ? { only: process.env.ONLY.split(',') } : {}), with: './shipsin.mjs', fight: 1, sky, fov: +(process.env.FOV ?? 50), at: [25600, 470, 38400], look: [25610, 520, 37400], photos: 0, worn: 0, does, then: 'C.laid = 99; C.prepare(cam);' + (process.env.THEN ?? '') }));
  process.exit(spawnSync('node', [fileURLToPath(new URL('./sceneryview.mjs', import.meta.url)), out, JSON.stringify(v), w, h, '1'], { stdio: 'inherit' }).status ?? 1);
}
