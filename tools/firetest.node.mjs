// Checks what docs/FIRE.md says: the picture of smoke is there and whole, the shaders of puffs and trails compile and give sound numbers, lumps do not jump.
// usage: node tools/firetest.node.mjs     (the drawing part is skipped on a machine without a graphics library or python)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ART } from '../src/shell.js';
import { Bodies, BODIES } from '../src/smoke-body.js';
import { SMOKE, unpackSmoke, wantSmoke } from '../src/smoke-picture.js';
import { Ribbons } from '../src/effects.js';
import { FireLight, FIRELIGHT, LAMPS } from '../src/fire-light.js';
import { Columns, COLUMNS } from '../src/columns.js';
import * as THREE from 'three';
import { Moment, MOMENT } from '../src/moment.js';
const root = path.resolve(import.meta.dirname, '..'); let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, more); };
const file = path.join(root, 'art/smoke.webp'), kb = fs.existsSync(file) ? fs.statSync(file).size / 1024 : 0;
check('the picture of smoke is there, and no heavier than 200 KB', kb > 50 && kb < 200, `${kb.toFixed(0)} KB`); check('and kept for playing without a network', ART.includes('art/smoke.webp') && ART.includes('art/boil.webp') && ART.includes('art/burst.webp') && ART.includes('art/burst-heat.webp'));
{ const g = new Uint8Array(2048 * 2048); g[5] = 1; g[1024 + 5] = 2; g[1024 * 2048 + 5] = 3; g[1024 * 2048 + 1024 + 5] = 4; const o = unpackSmoke(g); check('its four pages go to the four numbers of a point', [0, 1, 2, 3].every(i => o[20 + i] === i + 1)); }
wantSmoke(); check('round balls until it has come', SMOKE.value?.image.width === 64);
{ // a trail laid at 400 m/s: its metres are counted, and stay with the smoke
  const R = new Ribbons(2, 40, {}, null), k = R.open(10, 0.4, 4.2, 0.7), p = { x: 0, y: 100, z: 0 }, cam = { x: 0, y: 100, z: 300 };
  for (let i = 0; i <= 60; i++) { p.x = i * 400 / 60; R.feed(k, p, i / 60, 0.05); R.rebuild(cam, i / 60); }
  const r = R.items[k]; check('a trail knows how many metres it has laid', r.run[0] > 380 && r.run[0] <= 400, r.run[0].toFixed(1));
  const was = r.run[3], at = r.born[3]; for (let i = 61; i < 90; i++) { p.x = i * 400 / 60; R.feed(k, p, i / 60, 0.05); R.rebuild(cam, i / 60); } const j = Array.from(r.born).findIndex(b => Math.abs(b - at) < 1e-6); check('and its bulges stay where they were laid', j > 3 && Math.abs(r.run[j] - was) < 1e-3);
  check('nothing in it but sound numbers', [R.pos, R.misc, R.age].every(a => a.every(Number.isFinite)));
}
{ // light from fires: the strongest are lit, one more or less never jumps, and the one lent to the sea goes over from place to place without a leap
  const v = (x, y, z) => new THREE.Vector3(x, y, z), C = { now: 10, parts: [], enemies: [], missiles: [], lights: true, jet: {} }, L = new FireLight(), H = FIRELIGHT.uFireHue.value, A = FIRELIGHT.uFireAt.value;
  L.begin(v(0, 100, 0)); L.finish(C); check('no fire, no light', H.every(h => h.x === 0));
  const all = n => { L.begin(v(0, 100, 0)); for (let i = 0; i < n; i++) L.burn(i * 100, 0, -300, 2000 - i * 100, 60); L.finish(C); }; all(4);
  check('four fires, four lights, the strongest first', H.filter(h => h.x > 0).length === 4 && A[0].x === 0 && H[0].x > H[1].x);
  all(9); check('of nine the six strongest, the last of them all but out', H[LAMPS - 1].x > 0 && H[LAMPS - 1].x < H[0].x * 0.35, H.map(h => h.x.toFixed(0)).join(' '));
  L.begin(v(0, 100, 0)); for (let i = 0; i < 7; i++) L.burn(i * 3, 0, -300, 500, 60); L.finish(C); check('seven flames of one depot are one light', H.filter(h => h.x > 0).length === 1);
  const M = { got: null, _try(p, soft, r) { this.got = [p.x, r]; } }; let was = null, most = 0;
  for (let i = 0; i < 240; i++) { C.now += 1 / 60; L.begin(v(0, 100, 0)); L.burn(0, 0, -300, i < 90 ? 2000 : 100, 60); L.burn(900, 0, -300, i < 90 ? 100 : 9000, 60); L.finish(C); M.got = null; L.lend(M, null); const g = M.got ?? [was?.[0] ?? 0, 0]; if (was && was[0] !== g[0]) most = Math.max(most, was[1]); was = g; }
  check('the light lent to the sea goes out before it comes up elsewhere', was[0] === 900 && was[1] > 5000 && most < 70, `${most.toFixed(0)} left at the change`);
  C.lights = false; L.finish(C); M.got = null; L.lend(M, null); check('and by a clear noon none is lent', M.got === null);
}
{ // and what src/moment.js makes of it: the sea lit from kilometres off, the belly from close by, a cloud's bottom if one hangs there; all dark again when the fire is out
  const v = (x, y, z) => new THREE.Vector3(x, y, z), L = new FireLight(), group = new THREE.Group(), camera = new THREE.PerspectiveCamera(), m = new Moment(); let cloud = 0;
  const jet = { group, atmo: { sunDir: v(0.3, 0.5, 0.5).normalize() }, burn: new THREE.PointLight(0xffffff, 0, 13, 1.6), eye: v(0, 0.9, -5), groundY: 0, dark: 1 }, world = { sunAtCamera: [0.1, 0.1, 0.1], cloudPass: null, cloudAt: (x, y) => (y > 400 ? cloud : 0) };
  const C = { now: 10, flashT: 0, gunN: 0, parts: [], enemies: [], missiles: [], lights: true, jet, fireLight: L };
  const go = (far, r, n = 60) => { for (let i = 0; i < n; i++) { C.now += 1 / 60; group.position.set(0, 60, far); camera.position.set(0, 64, far + 14); L.begin(camera.position); if (r) L.burn(0, 10, 0, r, 100); L.finish(C); m.update({ jet, world, combat: C, camera, burnAt: v(0, 60, far + 8), fire: 0, inside: false, dt: 1 / 60 }); } };
  go(2500, 4000); check('a depot burning two kilometres off lies on the sea', MOMENT.uMoBc.value.x > 3000 && MOMENT.uMoK.value.y === 0); go(120, 4000); check('close by it lights the aircraft too', jet.burn.position.z === 0 && jet.burn.intensity > 1000);
  cloud = 0.5; go(120, 4000); check('and the bottom of a cloud over it', MOMENT.uMoK.value.y > 0); go(120, 0, 90); check('and all is dark when it is out', MOMENT.uMoBc.value.x === 0 && MOMENT.uMoK.value.y === 0);
}
{ // columns: one a place, at most so many, gone when their time is up, no puff with a wild number
  const v = (x, y, z) => new THREE.Vector3(x, y, z), C = { now: 0, enemies: [], ribbons: { wind: v(5, 1.4, 2.5) }, world: { spare: 0 } }, K = new Columns(C), B = new Bodies({}, null); let puffs = 0;
  const S = { ex: 0, ey: 300, ez: 900, floor: 0, gx: 0, gz: 0, seen: () => true, add() { puffs++; } }, sound = () => { for (let i = 0; i < B.count; i++) if (![...B.rows[i].v].every(Number.isFinite)) return false; return true; };
  K.add(v(0, 10, 0), 1, 120); K.add(v(20, 10, 0), 1, 120); check('one place has one column', K.count === 1); check('and a fire there needs no smoke of its own', K.at(10, 5) && !K.at(300, 0));
  C.now = 80; B.begin(); K.draw(S, 80, B); check('a minute on it is one body of smoke, no puffs, some hundred metres high', B.count === 1 && puffs === 0 && B.rows[0].v[7] > 450 && sound());
  S.ex = 900; S.ey = 1650; S.ez = 450; B.begin(); K.draw(S, 80, B); check('looked at end-on, down along it, a few old puffs fill it out', puffs > 0 && puffs <= 5, `${puffs}`); S.ex = 0; S.ey = 300; S.ez = 900;
  C.now = 170; B.begin(); K.draw(S, 170, B); check('when the fire is out it goes on rising', B.count === 1 && B.rows[0].v[4] > B.rows[0].v[5]);
  B.begin(); K.draw(S, 400, B); check('and then it is gone', K.count === 0 && B.count === 0);
  B.begin(); for (let i = 0; i < BODIES + 6; i++) B.add(S, i * 37 % 11 * 100, 0, 0, 0.3, 10, 99, 9, 200, 6, 30, 0.05, 0.5, 1, 1, 5, 2, 0); let far = true; for (let i = 1; i < B.count; i++) far &&= B.rows[i - 1].far >= B.rows[i].far; check('never more bodies than there is room for, the furthest first', B.count === BODIES && far && new Set(B.rows).size === BODIES);
  for (let i = 1; i < 12; i++) K.add(v(i * 500, 10, 0), 0.5, 120); check('never more than there is room for', K.count === COLUMNS);
}
{ const out = path.join(root, 'shots/firetest.jpg'); fs.mkdirSync(path.join(root, 'shots'), { recursive: true }); fs.rmSync(out, { force: true });
  const run = spawnSync('node', [path.join(root, 'tools/firelab.mjs'), out, 'dusk', 'chase', 'body', 'sea', 'burner', 'own', 'mist', 'rounds', 'lit'], { cwd: root, encoding: 'utf8', env: { ...process.env, LAB_W: '160', LAB_H: '90' }, timeout: 120000 });
  if (/skipped/.test(run.stdout)) console.log('no graphics library here: the shaders were not tried'); else { check('puffs, trails and burner compile and draw', fs.existsSync(out) && !/error|:\d+\(|link:/.test(run.stdout), run.stdout.trim().split('\n')[0]); check('and every point of the pictures is a sound number', !/nan|inf|invalid/i.test(run.stderr + run.stdout)); }
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
