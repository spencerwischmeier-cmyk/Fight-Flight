// Straight through the smoke of what one has just shot down, in plain Node: a bomber, and a fighter, blown up `ahead` metres in front of the jet, which
// flies on into it. Prints, for the worst frames, how much of the picture is painted over (in screens) and by which kind of puff.
// usage: node tools/weaponthrough.node.mjs [src folder]
import path from 'node:path';
const SRC = process.argv[2] ? path.resolve(process.argv[2]) : new URL('../src', import.meta.url).pathname; process.argv[4] = SRC; process.argv[2] = 'kinds';
const THREE = await import('three'), { setup, step, seed } = await import('./pilotwatch.node.mjs');
// (LUMPS=1: blasts out of lumps, as they are until the burst's pictures have come)
if (!process.env.LUMPS) (await import(`file://${SRC}/burst-picture.js`).catch(() => ({ READY: {} }))).READY.burst = true;
const W = 844, H = 390, F0 = H / 2 / Math.tan(26 * Math.PI / 180), cam = new THREE.PerspectiveCamera(52, W / H, 1, 45000), v = new THREE.Vector3(), clip = (a, b, top) => Math.max(0, Math.min(b, top) - Math.max(a, 0));
const area = (p, s) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); if (v.z > -1) return 0; const k = F0 / -v.z, x = W / 2 + v.x * k, y = H / 2 - v.y * k, r = s * k; return clip(x - r, x + r, W) * clip(y - r, y + r, H) / (W * H); };
for (const kind of ['heavy', 'fighter']) for (const ahead of [250, 500]) {
  const sums = [];
  for (const dice of [3, 7, 11, 19, 23]) {
    seed(dice); const F = setup('normal', [0, 1900, 0]), c = F.combat, f = F.flight, S = c.sprites, add = S.add; let by = {};
    S.add = function (p, size, r, g, b, smoke, sd, rag, sh) { const a = area(p, size), k = smoke > 0 ? (r >= 0.5 ? 'fire' : 'smoke') : 'glow'; by[k] = (by[k] ?? 0) + a; by.see = 1 - (1 - (by.see ?? 0)) * (1 - Math.min(0.95, a * smoke)); add.call(this, p, size, r, g, b, smoke, sd, rag, sh); };
    for (let i = 0; i < 260; i++) {
      F.inp.x = F.inp.y = 0; F.inp.level = true; c.player.invuln = 5; c.player.damage = 0;
      if (i === 20) { const e = c.spawn(1, { kind, hold: 99 })[0]; e.pos.copy(f.pos).addScaledVector(f.forward, ahead); e.pos.y -= 3; e.vel?.multiplyScalar(0); e.speed = 60; c._hitEnemy(e, 9999, 'missile'); }
      step(F); cam.position.copy(f.pos).addScaledVector(f.forward, -22).addScaledVector(f.up, 5); cam.up.copy(f.up); cam.lookAt(v.copy(f.pos).addScaledVector(f.forward, 200)); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      by = {}; c.prepare(cam); sums.push([Object.entries(by).reduce((s, [k, a]) => s + (k === 'see' ? 0 : a), 0), by, i]);
    }
  }
  let blind = 0, run = 0, most = 0; for (const s of sums) { if ((s[1].see ?? 0) > 0.88) { blind++; most = Math.max(most, ++run); } else run = 0; }          // (how long the picture is all but gone)
  sums.sort((a, b) => b[0] - a[0]); const over = sums.filter(s => s[0] > 1).length / 5;
  console.log(`${kind} ${ahead} m ahead: worst ${sums[0][0].toFixed(2)} screens, 5 in 100 over ${sums[Math.floor(sums.length * 0.05)][0].toFixed(2)}, ${over.toFixed(0)} frames a pass over one screen; hardly anything to be seen for ${(blind / 5).toFixed(0)} frames a pass, ${most} at a stretch |`, sums.filter((_, i) => i % 6 === 0).slice(0, 3).map(s => `frame ${s[2]}: ` + Object.entries(s[1]).map(([k, a]) => `${k} ${a.toFixed(2)}`).join(' ')).join(' | '));
}
