// Checks what docs/FIRE.md says: the picture of smoke is there and whole, the shaders of puffs and trails compile and give sound numbers, lumps do not jump.
// usage: node tools/firetest.node.mjs     (the drawing part is skipped on a machine without a graphics library or python)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ART } from '../src/shell.js';
import { SMOKE, unpackSmoke, wantSmoke } from '../src/smoke-picture.js';
import { Ribbons } from '../src/effects.js';
const root = path.resolve(import.meta.dirname, '..'); let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const file = path.join(root, 'art/smoke.webp'), kb = fs.existsSync(file) ? fs.statSync(file).size / 1024 : 0;
check('the picture of smoke is there, and no heavier than 200 KB', kb > 50 && kb < 200, `${kb.toFixed(0)} KB`); check('and kept for playing without a network', ART.includes('art/smoke.webp'));
{ const g = new Uint8Array(2048 * 2048); g[5] = 1; g[1024 + 5] = 2; g[1024 * 2048 + 5] = 3; g[1024 * 2048 + 1024 + 5] = 4; const o = unpackSmoke(g); check('its four pages go to the four numbers of a point', [0, 1, 2, 3].every(i => o[20 + i] === i + 1)); }
wantSmoke(); check('round balls until it has come', SMOKE.value?.image.width === 64);
{ // a trail laid at 400 m/s: its metres are counted, and stay with the smoke
  const R = new Ribbons(2, 40, {}, null), k = R.open(10, 0.4, 4.2, 0.7), p = { x: 0, y: 100, z: 0 }, cam = { x: 0, y: 100, z: 300 };
  for (let i = 0; i <= 60; i++) { p.x = i * 400 / 60; R.feed(k, p, i / 60, 0.05); R.rebuild(cam, i / 60); }
  const r = R.items[k]; check('a trail knows how many metres it has laid', r.run[0] > 380 && r.run[0] <= 400, r.run[0].toFixed(1));
  const was = r.run[3], at = r.born[3]; for (let i = 61; i < 90; i++) { p.x = i * 400 / 60; R.feed(k, p, i / 60, 0.05); R.rebuild(cam, i / 60); } const j = Array.from(r.born).findIndex(b => Math.abs(b - at) < 1e-6); check('and its bulges stay where they were laid', j > 3 && Math.abs(r.run[j] - was) < 1e-3);
  check('nothing in it but sound numbers', [R.pos, R.misc, R.age].every(a => a.every(Number.isFinite)));
}
{ const out = path.join(root, 'shots/firetest.jpg'); fs.mkdirSync(path.join(root, 'shots'), { recursive: true }); fs.rmSync(out, { force: true });
  const run = spawnSync('node', [path.join(root, 'tools/firelab.mjs'), out, 'dusk', 'chase', 'sea', 'burner', 'own'], { cwd: root, encoding: 'utf8', env: { ...process.env, LAB_W: '160', LAB_H: '90' }, timeout: 120000 });
  if (/skipped/.test(run.stdout)) console.log('no graphics library here: the shaders were not tried'); else { check('puffs, trails and burner compile and draw', fs.existsSync(out) && !/error|:\d+\(|link:/.test(run.stdout), run.stdout.trim().split('\n')[0]); check('and every point of the pictures is a sound number', !/nan|inf|invalid/i.test(run.stderr + run.stdout)); }
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
