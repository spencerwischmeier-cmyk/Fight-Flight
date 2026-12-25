// (round 10) How the flying answers, at 60, 45, 30 and 120 frames a second: it must be the same machine at all of them.
// Also the storm's gusts (felt, never fought), the jet's slide across the picture, and the swing after a missile.
import * as THREE from 'three';
import { Flight, CameraRig } from '../src/flight.js';
const DEG = Math.PI / 180, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, lookX: 0, lookY: 0, lookDX: 0, lookDY: 0, lookActive: false };
let fails = 0;
const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
function fly(fps, plan, secs, o = {}) {
  const f = new Flight({ pitch: 0, pos: [25600, 4000, 25600] }), cam = new THREE.PerspectiveCamera(50, 2.16, 1, 1e4), rig = new CameraRig(cam);
  f.assist = o.expert !== true; f._sync(); if (o.gust) f.gust = o.gust; if (o.feel !== undefined) rig.feel = o.feel;
  const dt = 1 / fps, rows = [], at = new THREE.Vector3(), from = f.path.clone();
  for (let i = 0; i < fps; i++) { f.update(dt, still); rig.update(dt, f, still, 2.16); }
  for (let i = 0, n = Math.round(secs * fps); i < n; i++) {
    const inp = { ...still, ...plan(i * dt, f) }; from.copy(f.path); f.update(dt, inp); o.each?.(rig, i * dt); rig.update(dt, f, inp, 2.16);
    cam.updateMatrixWorld(); at.copy(f.pos).project(cam);
    rows.push({ t: (i + 1) * dt, bank: f.bank / DEG, pitch: f.pitch / DEG, heading: f.heading / DEG, rate: f.path.angleTo(from) / dt / DEG, x: at.x, y: at.y, z: f.pos.z, px: f.pos.x, cam: cam.quaternion.clone() });
  }
  return rows;
}
const when = (rows, ok) => rows.find(ok)?.t ?? 99, at = (rows, t) => rows.find(r => r.t >= t - 1e-6);
const seen = [120, 60, 45, 30].map(fps => {
  const turn = fly(fps, t => (t < 1.5 ? { x: 1 } : {}), 3.5), pull = fly(fps, t => (t < 1 ? { y: 1 } : {}), 1.6), roll = fly(fps, t => (t < 0.5 ? { x: 1 } : {}), 1.5, { expert: true });
  return { fps, bank: when(turn, r => r.bank > 63), level: when(turn, r => r.t > 1.5 && r.bank < 7) - 1.5, over: Math.min(...turn.map(r => r.bank)), turn: when(turn, r => r.rate > 0.9 * at(turn, 1.2).rate), pull: when(pull, r => r.rate > 0.9 * at(pull, 0.9).rate),
    heading: at(turn, 1.5).heading, up: at(pull, 1).pitch, run: Math.max(...pull.map(r => r.pitch)) - at(pull, 1).pitch, roll: roll.at(-1).bank, x: Math.max(...turn.map(r => Math.abs(r.x))), y: Math.max(...pull.map(r => r.y)) - turn[0].y };
});
for (const s of seen) console.log(`  ${s.fps} fps: wings over in ${(s.bank * 1000).toFixed(0)} ms, level again in ${(s.level * 1000).toFixed(0)}; turning at 90% in ${(s.turn * 1000).toFixed(0)}, pulling in ${(s.pull * 1000).toFixed(0)}; the nose runs on ${s.run.toFixed(1)} degrees; slides ${(s.x * 50).toFixed(1)}% across, ${(s.y * 50).toFixed(1)}% up`);
const ref = seen[1], spread = k => Math.max(...seen.map(s => Math.abs(s[k] - ref[k])));
check('the wings are over within 0.5 s of full stick, and level within 0.5 s of letting go', seen.every(s => s.bank < 0.5 && s.level < 0.5));
check('the jet is turning at nine tenths of the full rate within 0.38 s, pulling within 0.34 s', seen.every(s => s.turn < 0.38 && s.pull < 0.34));
check('nothing overshoots: the wings do not rock past level, the nose stops within a degree', seen.every(s => s.over > -0.5 && s.run < 1));
check('the same at every frame rate', spread('heading') < 1.5 && spread('up') < 1 && spread('roll') < 3 && spread('bank') < 0.05, `heading within ${spread('heading').toFixed(1)}, pitch ${spread('up').toFixed(1)}, roll ${spread('roll').toFixed(1)} degrees`);
check('the jet slides toward the turn and the pull, and not far', seen.every(s => s.x > 0.03 && s.x < 0.2 && s.y > 0.03 && s.y < 0.25));
{ // a storm at its worst for half a minute, hands off
  const gust = { k: 1, x: 1, z: 0 }, blown = fly(60, () => ({}), 30, { gust }), calm = fly(60, () => ({}), 30);
  const most = k => Math.max(...blown.map((r, i) => Math.abs(r[k] - calm[i][k])));
  check('a gust rocks the jet, a few degrees at most', most('bank') > 1 && most('bank') < 5 && most('pitch') < 1, `bank ${most('bank').toFixed(1)}, pitch ${most('pitch').toFixed(2)} degrees`);
  check('...and never turns it', most('heading') < 1, `heading within ${most('heading').toFixed(2)} degrees over 30 s`);
  check('...it carries the jet along', blown.at(-1).px - calm.at(-1).px > 200, `${Math.round(blown.at(-1).px - calm.at(-1).px)} m in 30 s`);
  gust.k = 1; const dying = fly(60, t => { if (t > 5) gust.k = 0; return {}; }, 9, { gust });
  check('...and when it drops the wings are level', Math.abs(dying.at(-1).bank) < 0.1);
}
{ // a missile goes by on the right: the view swings to it and is back within a second and a half; none of it at "none"
  const swing = feel => { const a = fly(60, () => ({}), 2, { feel, each: (rig, t) => { if (Math.abs(t - 0.2) < 1 / 120) rig.pass(1, 1); } }), b = fly(60, () => ({}), 2, { feel }); return a.map((r, i) => r.cam.angleTo(b[i].cam) / DEG); };
  const s = swing(1); check('a missile going by swings the view and lets it go', Math.max(...s) > 2 && Math.max(...s) < 5 && s.at(-1) < 0.05, `${Math.max(...s).toFixed(1)} degrees`);
  check('...in steps no bigger than three fifths of a degree a frame', s.every((v, i) => !i || Math.abs(v - s[i - 1]) < 0.6));
  check('...and not at all with the shaking set to none', Math.max(...swing(0)) === 0);
}
{ // the camera's own copy of the first jet's eye is the real one
  const { EYE } = await import('../src/jet-shape.js'), r = new CameraRig(new THREE.PerspectiveCamera()), f = new Flight({ pitch: 0 });
  r.feel = 0; r.mode = 'cockpit'; r.update(1 / 60, f, { x: 0, y: 0, lookX: 0, lookY: 0 }, 2, null); const a = r.camera.position.clone();
  r.eye = EYE; r.update(1e-6, f, { x: 0, y: 0, lookX: 0, lookY: 0 }, 2, null);
  check('the seat of the first jet is where its shape has it', a.distanceTo(r.camera.position) < 0.02, a.distanceTo(r.camera.position).toFixed(3));
}
console.log(fails ? `${fails} checks FAILED` : 'all feel checks passed');
process.exit(fails ? 1 : 0);
