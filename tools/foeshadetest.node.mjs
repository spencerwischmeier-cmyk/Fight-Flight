// Round 18 of the other side, in plain Node: what throws a shade on an aircraft lies on that aircraft; every named ace has a coat of his own; the track to a site
// keeps out of the sea and lies on the land as drawn; the boxes off a cargo ship come, float and are gone, the same each time they are asked for.
import fs from 'node:fs';
import * as THREE from 'three';
import { buildEnemyShape, ENEMY_KINDS } from '../src/enemy-shapes.js';
import { castersOfCraft, SHEETS, TUBES } from '../src/foe-shade.js';
import { LIVERY, livery } from '../src/foe-coats.js';
import { SiteGround, drawnHeight, PADS } from '../src/site-ground.js';
import { Spill } from '../src/spill.js';
import { SINK } from '../src/weapon-data.js';
import { game } from '../src/game.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { wantShape } from '../src/aircraft/shapes.js';
import { buildFriendMid } from '../src/friend-shape.js';
let bad = 0; const check = (n, ok, more = '') => { console.log(ok ? 'PASS' : 'FAIL', n, more); if (!ok) bad++; };

const inside = (c, box, slack) => {
  for (const s of c.sheets) for (const [u, a, b] of [[0, s[4], s[8]], [s[7], s[5], s[9]], [s[11], s[6], s[10]]]) for (const z of [a, b]) if (!box.containsPoint(new THREE.Vector3(s[0] + s[2] * u, s[1] + s[3] * u, z))) return `a sheet at ${[s[0] + s[2] * u, s[1] + s[3] * u, z].map(v => v.toFixed(1))}`;
  for (const t of c.tubes) for (const z of [t[4], t[5]]) if (!box.containsPoint(new THREE.Vector3(t[0] + t[2] * 0.7, t[1], z))) return `a tube at ${z}`; void slack; return '';
};
for (const k of ENEMY_KINDS) { const g = buildEnemyShape(k), c = g.userData.casters; g.computeBoundingBox(); const why = inside(c, g.boundingBox.clone().expandByScalar(0.35)); check(`${k}: its shade is thrown by its own parts`, !why && c.sheets.length > 1 && c.sheets.length <= SHEETS && c.tubes.length > 0 && c.tubes.length <= TUBES, why); }
for (const id of ['sf26', 'vg31', 'cj3', 'cd33', 'gw34']) { await wantShape(id); const g = buildFriendMid(id), c = castersOfCraft(buildAircraft(id, { plain: true }).paint, g); g.computeBoundingBox(); const why = inside(c, g.boundingBox.clone().expandByScalar(0.6)); check(`${id}: read off its outlines, wings, tail and body`, !why && c.sheets.length >= 3 && c.tubes.length === 1, why || JSON.stringify(c.sheets.length)); }

const names = new Set(); for (const f of ['pairs.js', 'mission-hardfrost.js']) for (const m of fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').matchAll(/name: '([^']+)'[^}]*?paint: '#/g)) names.add(m[1]);
check('every named ace has a coat of his own', names.size >= 8 && [...names].every(n => LIVERY[n]), [...names].filter(n => !LIVERY[n]).join()); check('and no two the same pattern', (L => new Set(L.map(([, l]) => l[0])).size === L.length)(Object.entries(LIVERY).filter(([n]) => !/^(Jaybird|Her brother)$/.test(n))));      // (Jaybird and her brother wear one pattern in two colors, and never meet him whose it is)
{ const t = livery('Gannet', [1, 1, 1]); check('it travels with his colour, nose and all', t.length === 3 && t.coat[3] === 1.5 && t.nose.length === 3); }

// an island of its own: a round hill in the sea, on a grid as the game's are
const n = 64, R = 1200, cell = R * 2 / n, raw = (x, z) => 260 - (x * x + z * z) / 2600, H = (x, z) => { const fx = (x + R) / cell, fz = (z + R) / cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, at = (a, b) => raw((i + a) * cell - R, (j + b) * cell - R); return Math.max(0, (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v); };
game.scenery = { heightAt: H, islands: [{ name: 'Hill', x: 0, z: 0, radius: R, n }] };
let under = 0; for (let i = 0; i < 400; i++) { const x = Math.sin(i * 7.1) * 700, z = Math.cos(i * 3.3) * 700; if (drawnHeight(H, x, z) < H(x, z) - 1e-6) under++; } check('the sheet is never under the land', !under);
const S = new SiteGround(null, null, Object.fromEntries(Object.keys(PADS).map(k => [k, [[[0, 0, 2, 6]]]])), 1.5), e = { kind: 'gun', pos: { x: 640, z: 200 }, base: H(640, 200), heading: Math.PI / 2, alive: true };
S.begin(); S.add(e); S.finish({ x: 640, z: 200 }); let low = 1e9, far = 0; for (let v = 17 * 17; v < 17 * 17 + 34 * 3; v++) { const x = 640 + S.P[v * 3], z = 200 + S.P[v * 3 + 2]; low = Math.min(low, H(x, z)); far = Math.max(far, Math.hypot(x - 640, z - 200)); }
check('the track goes off some way and never into the sea', low > 0.5 && far > 60, `${low.toFixed(1)} m up, ${far.toFixed(0)} m`); check('it is drawn when one is near, and in one mesh', S.mesh.visible);
{ const land = { material: { uniforms: { uSunLow: { value: new THREE.Vector3(4, 3, 2) }, uSunHigh: {}, uFill: { value: 0.2 } } } }; S.mesh.parent = { children: [S.mesh, land] }; S.finish({ x: 640, z: 200 }); check('it takes the land\'s light, and is not taken for the land', S.land === land.material.uniforms && S.U.uSunLow.value.x === 4 && !S.mesh.material.uniforms.uFill); }
S.begin(); for (let i = 0; i < 8; i++) S.finish({ x: 640, z: 200 }); check('and not when there is none', !S.mesh.visible); S.U.uSunDir.value.set(-0.98, 0.17, -0.2).normalize(); S.begin(); S.add(e); check('a hill in the way of a low sun leaves it in shade', S.hill(e) > 0.9, S.hill(e).toFixed(2)); S.U.uSunDir.value.set(0.3, 0.9, 0.2).normalize(); check('a high one does not', S.hill(e) === 0);

const puffs = []; const C = { now: 100, _spawn: k => puffs.push(k) }, P = new Spill(new THREE.MeshStandardMaterial()), ship = { kind: 'cargo', alive: false, sink: SINK, list: 0.2, trim: 0.05, down: 3, heading: 0.4, pos: new THREE.Vector3(500, 7, 300), vel: new THREE.Vector3(2, 0, -4) };
const run = (from, to) => { for (let t = from; t < to; t += 1 / 30) { C.now = 100 + t; ship.sink = Math.max(0, SINK - t); P.see(ship, C.now); P.draw(C); } return P.mesh.count; }, M = new THREE.Matrix4(), mid = i => { P.mesh.getMatrixAt(i, M); return new THREE.Vector3(0, 12.86, 0).applyMatrix4(M); };
check('none while she only burns', run(0, 6) === 0); const many = run(6, 40); check('then two dozen, with a splash for each', many >= 20 && puffs.filter(k => k === 'foam').length >= 20, `${many} boxes, ${puffs.length} puffs`);
let sunk = 0; for (let i = 0; i < many; i++) { const y = mid(i).y; if (y < -9.5 || y > 2.5) sunk++; } check('they float', !sunk); check('and in a while they are gone', run(40, 104) === 0 && !P.mesh.visible);
process.exit(bad ? 1 : 0);
