// What the governor has given up before the picture gets smaller (`world.spare`, src/governor.js), in plain Node: smoke lying over itself, trees, shreds of cloud.
import * as THREE from 'three';
globalThis.window ??= globalThis; globalThis.location ??= { search: '', href: 'http://x/' }; globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null, body: { classList: { contains: () => false } } };
const { Combat } = await import('../src/combat.js');
let fails = 0; const check = (name, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const lay = (parts, spare, way) => { const out = []; Combat.prototype._drawParts.call({ parts, world: { spare }, now: 1, player: { pos: new THREE.Vector3(0, 0, 1e5) } }, { ex: 0, ey: 0, ez: 0, fx: 0, fy: 0, fz: -1, wide: 1.6, least: 0.0005, add: (p, size, r, g, b, sm) => out.push({ p, size, r, sm }), streak() {} }, new THREE.Vector3(0, 0, 0), 1, way); return out; };
const puff = (kind, t, z = -40, s = 12) => ({ alive: true, kind, age: t, life: 1, s0: 2, s1: s, seed: 0.3, pos: new THREE.Vector3(0, 0, z), vel: new THREE.Vector3(), rx: 0, ry: 0, rz: 0 });
const ahead = new THREE.Matrix4().elements;      // (looking down -z)
const fill = l => l.reduce((a, q) => a + Math.min(1, (q.size / q.p.length()) ** 2), 0);
const old = Array.from({ length: 50 }, (_, i) => puff('smoke', i / 50, -400)), n = [0, 1, 2, 3].map(k => lay(old, k, ahead)), big = [0, 1, 2, 3].map(k => fill(n[k]) / fill(lay(old, 0, ahead)));
check('the last wisps of old smoke go, more of them at each level', big[1] <= 1 && big[2] < big[1] && big[3] < big[2] && big[3] > 0.55, big.map(x => x.toFixed(2)).join(' '));
check('...without a jump: each fades out rather than stops', n.every(l => Math.min(...l.map(q => q.sm)) < 0.03));
const thick = Array.from({ length: 60 }, () => puff('soot', 0.75, -14)), f = [0, 1, 2, 3].map(k => fill(lay(thick, k, ahead)));
check('sixty puffs over the whole picture: only so many are laid', f[0] < 45 && f[1] < f[0] && f[2] < f[1] && f[3] < f[2] && f[3] > 5, f.map(x => x.toFixed(0)).join(' ') + ' pictures, of ' + (60 * 0.62 | 0));
check('smoke behind the eye does not count against what is ahead', lay([...Array.from({ length: 60 }, () => puff('soot', 0.4, 40)), puff('soot', 0.4, -40)], 3, ahead).at(-1).sm > 0.2);
const fire = [puff('fire', 0.2), puff('flash', 0.2), puff('spark', 0.2), puff('flare', 0.2), puff('boil', 0.1), puff('ember', 0.3)];
// (seven of six: a flare is a point and its glow)
check('fire, flashes, sparks and flares are never touched', JSON.stringify(lay(fire, 3, ahead)) === JSON.stringify(lay(fire, 0, ahead)) && lay(fire, 3, ahead).length === 7);
const { treeCells, treeTiles, Trees } = await import('../src/trees.js'), { InSight, SIGHT } = await import('../src/in-sight.js'), all = treeCells().length;
{ // (all tiles, wherever they lie: SIGHT.all) a tenth fewer at each step, and the very places the shuffled list gave when it was one
  const n = 40, isl = { x: 0, z: 0, radius: 3000, n, cell: 150, h: new Float32Array((n + 1) ** 2).fill(60) }, wide = treeCells(), { cells, tiles } = treeTiles(wide, []), mesh = () => ({ visible: false, userData: {}, geometry: { setDrawRange() {} } }), m = mesh(), v = () => ({ value: new THREE.Vector4() }), one = x => ({ value: x });
  const T = Object.assign(Object.create(Trees.prototype), { homes: [{ isl, tex: {}, stale: false }], tiles, step: 1, mesh: m, under: mesh(), u: { uPics: one({ image: { width: 1024 } }), uGround: one(1), uEye: one(new THREE.Vector2()), uIsle: one(new THREE.Vector2()), uTown: v(), uGrid: v(), uMid: v(), uMid2: v(), uReef: one(0), uSunDir: one(new THREE.Vector3(0.6, 0.8, 0)) } });
  T.homes[0].uTown = new THREE.Vector4(); T.sight = new InSight(m); T.dark = new InSight(T.under); SIGHT.all = true;
  const cam = y => ({ position: new THREE.Vector3(0, y, 0), matrixWorld: new THREE.Matrix4() }), trees = [0, 1, 2, 3].map(k => { T.update(cam(500), false, k); return T.sight.triangles / 2; });
  check('trees thin out a tenth at a time', trees[0] === all && trees.every((t, i) => !i || Math.abs(t - all * (1 - 0.1 * i)) <= 1), JSON.stringify(trees));
  const key = c => c.join(), first = new Set(wide.slice(0, Math.round(all * 0.8)).map(key)); let same = 0, n8 = 0; for (const t of tiles) for (let i = t.from; i < t.upto[2]; i += 6) { n8++; if (first.has(key(cells[i / 6]))) same++; }
  check('and the same ones as ever', n8 === first.size && same === n8, `${same} of ${n8}`);
  isl.h.fill(-20); T.homes[0].high = null; SIGHT.all = false; T.update(cam(500), false, 0); check('none are asked for over the sea', T.sight.triangles === 0 && !m.visible, String(T.sight.triangles)); }
// the photographs on the ground: told to the chip once at each change, never handed over again, and left alone while they are still a grey dot
const { lookLess } = await import('../src/base-ground.js'), told = [], photo = { isTexture: true, anisotropy: 8, version: 1, image: { width: 1024 } }, dot = { isTexture: true, anisotropy: 1, image: { width: 1 } };
const chip = { properties: { get: () => ({ __webglTexture: 'photo' }) }, extensions: { get: () => ({ TEXTURE_MAX_ANISOTROPY_EXT: 34046 }) }, getContext: () => ({ TEXTURE_2D: 3553, texParameterf: (a, b, n) => told.push(n) }), state: { bindTexture() {} }, capabilities: { getMaxAnisotropy: () => 16 } };
for (const k of [0, 1, 1, 2, 3, 3, 0]) { lookLess(chip, photo, k); lookLess(chip, dot, k); } lookLess(null, photo, 1);
check('the ground is looked at less often slantwise, and as before when there is room again', told.join() === '5,4,2,8' && photo.version === 1 && dot.anisotropy === 1, told.join());
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
