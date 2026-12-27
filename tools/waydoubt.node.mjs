// The jet that stands aside for the chosen target (WAY in src/flight.js), looked at by a doubter: whole fights in plain Node, by a wild hand and by one that aims, at 60 and at 20 pictures a second. How often does it
// swing to and fro, how sharply does it start and stop, does it move while he holds something at the sight, and what is it worth (how long is the target behind the jet)?
// usage: node tools/waydoubt.node.mjs [seconds, 240] [dice, 3,4]      (MOST, RATE, FAST ...=<number> tries another value of WAY)
import * as THREE from 'three';
const [secs = '240', dice = '3,4'] = process.argv.slice(2), W = 844, H = 390;
const { setup, pilot, seed } = await import('./pilotwatch.node.mjs'), { CameraRig, WAY } = await import('../src/flight.js');
if (WAY) for (const k of Object.keys(WAY)) if (process.env[k.toUpperCase()]) WAY[k] = +process.env[k.toUpperCase()];
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), DEG = Math.PI / 180, clamp = (x, l, h) => Math.max(l, Math.min(h, x));
// (a hand that aims: slower, damped, leading nothing; the wild one is pilotwatch's own)
let ox = 0, oy = 0; function aimer(F) { pilot(F, 'fight'); const c = F.combat, f = F.flight, t = c.target, i = F.inp; if (!t || Math.abs(i.y) === 1 && i.x === 0) return; v.copy(t.pos).sub(f.pos); const ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(clamp(v.dot(f.up) / Math.max(v.length(), 1), -1, 1)); i.x += (clamp(ex * 2.2, -1, 1) - i.x) * 1; i.y = clamp(ey * 2.2, -1, 1); ox += (i.x - ox) * 0.15; oy += (i.y - oy) * 0.15; i.x = ox; i.y = oy; }
function fight(hand, k, on, hz) {
  seed(k); const F = setup('normal', [34149, 2000, 42500]), C = F.combat, f = F.flight, cam = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000), rig = new CameraRig(cam), R = { t: 0, shape: 0, seen: 0, behind: 0, aim: 0, aimOut: 0, swings: 0, quick: 0, out: 0, fast: 0, start: 0, jumps: 0, flips: 0 }; ox = oy = 0;
  rig.mode = 'chase'; rig.started = true; C.reset(); C.enabled = true; C.waveTimer = 3.5; const n = Math.round(60 / hz); let was = 0, sp = 0, turn = 0, dir = 0, turned = -9, side = 0, sideT = -9, who = null;
  for (let i = 0; i < +secs * 60; i++) {
    (hand === 'aims' ? aimer : pilot)(F, 'fight'); f.update(1 / 60, C.player.dead ? { ...F.inp, x: 0, y: 0 } : F.inp); if (f.shift.lengthSq() > 0) { C.shift(f.shift); rig.shift?.(f.shift); } C.update(1 / 60, F.inp, F.now); F.now += 1 / 60;
    if (i % n) continue; const dt = n / 60, T = C.target?.alive && !C.player.dead ? C.target : null; rig.quarry = on && T ? T.pos : null; rig.update(dt, f, { ...F.inp, lookX: 0, lookY: 0, lookActive: false }, W / H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.t += dt;
    const w = rig.way, s = (w - was) / dt; R.fast = Math.max(R.fast, Math.abs(s)); if (Math.abs(s - sp) > 12) R.jumps++; R.start = Math.max(R.start, Math.abs(s - sp)); was = w; sp = s; if (Math.abs(w) > 0.5) R.out += dt;
    // (a swing: it had gone one way by 0.8 m and more and now goes back by as much; quick: within a second of the last)
    if (dir >= 0 && w < turn - 0.8) { R.swings++; if (R.t - turned < 1) R.quick++; dir = -1; turned = R.t; } else if (dir <= 0 && w > turn + 0.8) { R.swings++; if (R.t - turned < 1) R.quick++; dir = 1; turned = R.t; } if (dir >= 0 ? w > turn : w < turn) turn = w; if (dir === 0) turn = 0;
    const sd = w > 0.8 ? 1 : w < -0.8 ? -1 : 0; if (sd) { if (side && sd !== side && R.t - sideT < 1) R.flips++; side = sd; sideT = R.t; }
    if (!T) continue; a.copy(T.pos).project(cam); if (Math.abs(a.x) > 1 || Math.abs(a.y) > 1 || a.z > 1) continue; R.seen += dt; b.copy(f.pos).project(cam); const F1 = H / 2 / Math.tan(cam.fov * DEG / 2), d = cam.position.distanceTo(f.pos);
    if (Math.abs(a.x - b.x) * W / 2 < 9 / d * F1 && Math.abs(a.y - b.y) * H / 2 < 2.9 / d * F1) R.behind += dt;
    // (and behind the jet as it really is, seen from behind: body, wings, fins; the line of sight where it goes through the jet's own upright plane, the target as big as it is out there)
    { const eye = a.copy(cam.position).sub(f.pos), to = b.copy(T.pos).sub(cam.position), k = -eye.dot(f.forward) / to.dot(f.forward); if (k > 0 && k < 1) { const p = eye.addScaledVector(to, k), x = Math.abs(p.dot(f.right)), y = p.dot(f.up), r = 5 * k; if ((x < 2.4 + r && Math.abs(y) < 1.3 + r) || (x < 6.7 + r && Math.abs(y) < 0.35 + r) || (x > 1.4 - r && x < 3.2 + r && y > 0 && y < 2.7 + r)) R.shape += dt; } }
    if (v.copy(T.pos).sub(f.pos).angleTo(f.forward) < 4 * DEG) { R.aim += dt; if (Math.abs(w) > 0.5) R.aimOut += dt; }
  }
  return R;
}
for (const hand of ['wild', 'aims']) for (const [on, hz] of [[false, 60], [true, 60], [true, 20]]) {
  const all = dice.split(',').map(k => fight(hand, +k, on, hz)), sum = k => all.reduce((s, r) => s + r[k], 0), max = k => Math.max(...all.map(r => r[k])), min = sum('t') / 60;
  console.log(`${hand} ${on ? hz : 'without'}: behind the jet ${(sum('behind') / sum('seen') * 100).toFixed(1)}% of the time seen (${(sum('shape') / sum('seen') * 100).toFixed(1)}% behind its real outline); aside ${(sum('out') / sum('t') * 100).toFixed(0)}% of the time, ${(sum('swings') / min).toFixed(1)} swings a minute, ${(sum('quick') / min).toFixed(1)} within a second of the last, ${(sum('flips') / min).toFixed(1)} from side to side; quickest ${max('fast').toFixed(0)} m/s, sharpest change ${max('start').toFixed(0)} m/s in one picture, over 12: ${(sum('jumps') / min).toFixed(1)} a minute; held at the sight ${sum('aim').toFixed(0)} s, aside in ${(sum('aimOut') / Math.max(0.1, sum('aim')) * 100).toFixed(1)}% of it`);
}
process.exit(0);
