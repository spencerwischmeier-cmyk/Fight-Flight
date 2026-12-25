// What smoke and fire fill: whole fights in plain Node, laid out as the camera would see them, and the area of every puff and every length of trail
// added up, in screens (1.00: every pixel of the picture painted once more). Two fights: high up, eight fighters and a bomber round the player with one of
// them shot down every two and a half seconds, near by; and low, over burning ships, sites and wrecks. Prints the puffs a frame, the screens they fill (mean, 95 in 100, worst) and which kind fills most.
// usage: node tools/weaponfill.node.mjs [src folder] [kinds]          (another copy of the game, to compare)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const SRC = process.argv[2] && process.argv[2] !== 'kinds' ? path.resolve(process.argv[2]) : new URL('../src', import.meta.url).pathname, kinds = process.argv.includes('kinds');
process.argv[4] = SRC;
const THREE = await import('three');
const { setup, step, pilot, seed } = await import('./pilotwatch.node.mjs');
const W = 844, H = 390, cam = new THREE.PerspectiveCamera(52, W / H, 1, 45000), back = new THREE.Vector3(), v = new THREE.Vector3(), u = new THREE.Vector3();
const F0 = H / 2 / Math.tan(26 * Math.PI / 180), clip = (a, b, top) => Math.max(0, Math.min(b, top) - Math.max(a, 0));
// the part of the picture a puff's square covers
export function puffArea(x, y, z, size, dx = 0, dy = 0, dz = 0) {
  v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); if (v.z > -1) return 0;
  const k = F0 / -v.z, px = W / 2 + v.x * k, py = H / 2 - v.y * k, r = size * k;
  u.set(dx, dy, dz).transformDirection(cam.matrixWorldInverse).multiplyScalar(Math.hypot(dx, dy, dz)); const l = Math.hypot(u.x, u.y);
  if (l > 1e-4) {          // (a long one: of the upright box round it, the part inside the picture)
    const L = r + l * k, a = Math.abs(u.x / l), b = Math.abs(u.y / l), w = a * L + b * r, h = b * L + a * r;
    return 4 * r * L * clip(px - w, px + w, W) * clip(py - h, py + h, H) / (4 * w * h) / (W * H);
  }
  return clip(px - r, px + r, W) * clip(py - r, py + r, H) / (W * H);
}
const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function trailArea(R) {
  const g = R.mesh.geometry, n = R.mesh.visible ? Math.min(g.drawRange.count, g.index.count) : 0; let sum = 0;
  const A = R.pos, M = R.misc;
  for (let k = 0; k < R.K; k++) { const r = R.items[k]; if (!r.used) continue;
    for (let i = 0; i < Math.min(r.wrote, R.N) - 1; i++) {
      const b = (k * R.N + i) * 2; let ok = true, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let j = 0; j < 4; j++) { const p = P[j].fromArray(A, (b + j) * 3).applyMatrix4(cam.matrixWorldInverse); if (p.z > -1) { ok = false; break; } const s = F0 / -p.z; p.set(W / 2 + p.x * s, H / 2 - p.y * s, 0); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      if (!ok || x1 < 0 || y1 < 0 || x0 > W || y0 > H) continue;
      const q = (a, c, d) => Math.abs((c.x - a.x) * (d.y - a.y) - (d.x - a.x) * (c.y - a.y)) / 2, whole = q(P[0], P[1], P[2]) + q(P[2], P[1], P[3]), box = (x1 - x0) * (y1 - y0) || 1;
      sum += whole * Math.min(1, clip(x0, x1, W) * clip(y0, y1, H) / box);
    } }
  return n ? sum / (W * H) : 0;
}
function run(name, secs, dice, at, begin, each) {
  seed(dice); const F = setup('normal', at), c = F.combat, out = { n: [], fill: [], trail: [] }, by = {};
  begin(F, c);
  // (who drew it: the calls are sorted by the function they came from)
  const S = c.sprites, add = S.add; let what = '';
  if (kinds) { S.add = function (p, size, r, g, b, smoke, sd, rag, sh) { const a = puffArea(p.x, p.y, p.z, size), k = what || (smoke > 0.2 ? 'fires' : 'glows'); (by[k] ??= [0, 0])[0]++; by[k][1] += a; add.call(this, p, size, r, g, b, smoke, sd, rag, sh); }; }
  for (let i = 0; i < secs * 60; i++) {
    each(F, c, i); step(F);
    const f = F.flight; cam.position.copy(f.pos).addScaledVector(f.forward, -22).addScaledVector(f.up, 5); cam.up.copy(f.up); cam.lookAt(back.copy(f.pos).addScaledVector(f.forward, 200)); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    if (i % 4) continue;
    if (kinds) for (const p of c.parts) if (p.alive) { (by['  ' + p.kind] ??= [0, 0])[0]++; const t = p.age / p.life, w = p.s0 + (p.s1 - p.s0) * (1 - (1 - t) * (1 - t)); by['  ' + p.kind][1] += puffArea(p.pos.x, p.pos.y, p.pos.z, w); }
    c.prepare(cam); let sum = 0;
    for (let j = 0; j < S.count; j++) sum += puffArea(S.aPos[j * 4], S.aPos[j * 4 + 1], S.aPos[j * 4 + 2], S.aPos[j * 4 + 3], S.aDir[j * 3], S.aDir[j * 3 + 1], S.aDir[j * 3 + 2]);
    out.n.push(S.count); out.fill.push(sum); out.trail.push(trailArea(c.ribbons) + trailArea(c.trails));
  }
  return { out, by };
}
const FAIR = c => { c.player.damage = 0; c.player.invuln = 5; c.player.ammo = 40; c.player.flares = 20; c.toasts = []; c.news.length = 0; };
const scenes = {
  high: [dice => run('high', 45, dice, [0, 1900, 0], (F, c) => { c.convoys = false; }, (F, c, i) => {
    if (i % 60 === 0) { const up = k => c.enemies.filter(e => e.alive && e.kind === k).length; if (up('fighter') < 8) c.spawn(8 - up('fighter'), { kind: 'fighter' }); if (!up('heavy')) c.spawn(1, { kind: 'heavy' }); FAIR(c); }
    if (i % 150 === 149) { let best = null, d = 1e9; for (const e of c.enemies) if (e.alive) { const q = e.pos.distanceTo(F.flight.pos) + (v.copy(e.pos).sub(F.flight.pos).dot(F.flight.forward) < 0 ? 4000 : 0); if (q < d) { d = q; best = e; } } if (best) { best.hp = 1; c._hitEnemy(best, 999, 'missile'); } }
    pilot(F); })],
  low: [dice => run('low', 45, dice, [20000, 260, 26000], (F, c) => { c.convoys = false; F.K = c.spawnShips(['cargo', 'escort', 'cargo', 'escort', 'cargo', 'escort'].map((kind, j) => ({ kind, x: 20000 + (j % 2 ? 260 : -200), z: 23800 - j * 900, heading: 70, calm: true }))); }, (F, c, i) => {
    if (i % 60 === 0) FAIR(c);
    const f = F.flight; if (i % 270 === 200) { let s = null; for (const e of F.K) if (e.alive && e.pos.z < f.pos.z - 250 && (!s || e.pos.z > s.pos.z)) s = e; if (s) c._hitEnemy(s, 9999, 'missile'); }
    if (i % 200 === 60) { u.set(f.pos.x + 60, 5, f.pos.z - 900); c.groundBlast(u, 1.1, true); c.scars?.add({ x: u.x, y: 0, z: u.z }, 0, 34, 1); }
    F.inp.x = F.inp.y = 0; F.inp.level = true; })],
};
const say = (a, d = 2) => { const s = [...a].sort((x, y) => x - y); return `${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(d)} / ${s[Math.floor(s.length * 0.95)].toFixed(d)} / ${s.at(-1).toFixed(d)}`; };
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const [name, [go]] of Object.entries(scenes)) {
  const all = { n: [], fill: [], trail: [] }, by = {};
  for (const dice of [3, 11, 19]) { const r = go(dice); for (const k in all) all[k].push(...r.out[k]); for (const k in r.by) { (by[k] ??= [0, 0])[0] += r.by[k][0]; by[k][1] += r.by[k][1]; } }
  console.log(`${name}: puffs ${say(all.n, 0)} | screens of puffs ${say(all.fill)} | of trails ${say(all.trail)}   (mean / 95 in 100 / worst)`);
  if (kinds) for (const [k, [n, a]] of Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 16)) console.log(`   ${k.padEnd(10)} ${(n / all.n.length).toFixed(1).padStart(6)} a frame, ${(a / all.n.length).toFixed(3)} screens`);
}
