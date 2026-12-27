// The water behind the ships (src/carrier-wake.js): that it lies where the ship has been, round a corner too, and what it costs.
// usage: node tools/waketest.node.mjs
import * as THREE from 'three';
import { Course, buildWake, bendWake, fleetWake, shipWake, MOST } from '../src/carrier-wake.js';
import { WAKES, MAX_SHIPS } from '../src/ships.js';
import { SHIPS } from '../src/weapon-data.js';
import '../src/hideout-breaker.js';
let failed = 0, n = 0; const check = (name, ok, extra = '') => { n++; if (!ok) failed++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const sail = (e, secs, turn, each) => { for (let i = 0; i < secs * 60; i++) { e.heading += turn / 60; e.x -= Math.sin(e.heading) * e.speed / 60; e.z -= Math.cos(e.heading) * e.speed / 60; each?.(e); } };

// a ship that runs straight, comes round 90 degrees to the left and runs on: where was her stern?
const [b, L, stem, long] = WAKES.escort, C = new Course(L + stem, long), e = { x: 25600, z: 38400, heading: 6.2, speed: 14 }, track = [];
const go = q => { C.go(q.x, q.z, q.heading); track.push([q.x + Math.sin(q.heading) * (L + stem), q.z + Math.cos(q.heading) * (L + stem)]); };
sail(e, 60, 0, go); sail(e, 31, 2.9 * Math.PI / 180, go); sail(e, 14, 0, go);
const g = buildWake([[0, stem, b, L, long]], true), base = g.attributes.position.array.slice(), sea = g.attributes.aSea.array, N = g.attributes.position.count, out = new Float32Array(N * 3);
C.lay(0); bendWake(out, 0, base, sea, N, C, stem, e.x, e.z);
let off = 0, rows = 0; for (let v = 0; v < 26 * 2; v += 2) { if (sea[v * 4 + 1] <= L) continue; rows++; const x = (out[v * 3] + out[v * 3 + 3]) / 2, z = (out[v * 3 + 2] + out[v * 3 + 5]) / 2; off = Math.max(off, Math.min(...track.map(([a, c]) => Math.hypot(a - x, c - z)))); }
check('the middle of the wake lies where her stern has been, round the corner', rows > 12 && off < 3, `${rows} rows, ${off.toFixed(2)} m off at most`);
check('all numbers, and none far away', out.every(Number.isFinite) && out.every((q, i) => (i % 3 === 1 ? q < 12 : Math.abs(q - (i % 3 ? e.z : e.x)) < 1100)));
// no quad of it turned inside out (the arms inside the turn)
{ let bad = 0; const I = g.index.array, area = (P, t) => { const [a, c, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; return (P[c] - P[a]) * (P[d + 2] - P[a + 2]) - (P[c + 2] - P[a + 2]) * (P[d] - P[a]); }; for (let t = 0; t < I.length; t += 3) if (area(base, t) * area(out, t) < -1) bad++; check('no part of it is folded over', bad <= 2, `${bad} triangles`); }
// the world is shifted under her (every so often, on a long flight): the wake does not notice
{ const was = Array.from(out); C.go(e.x + 40000, e.z - 40000, e.heading); C.lay(0); bendWake(out, 0, base, sea, N, C, stem, e.x, e.z); check('a shift of the whole world leaves it alone', was.every((q, i) => Math.abs(q - out[i]) < 0.02)); }
{ const S = new Course(60, 400); for (let i = 0; i < 900; i++) S.go(0, -i, i * 0.002); S.lay(S.now); const was = S.bend; S.go(9000, 0, -1); S.lay(S.now); check('another ship put in her place has no way behind her', was > 0.3 && S.bend === 0 && S.fast === 0); }
// straight ahead it is the shape it was built as
{ const S = new Course(L + stem, long); S.go(0, 0, 0); S.go(0, -14, 0); S.lay(0); bendWake(out, 0, base, sea, N, S, stem); check('a straight course leaves it straight', base.every((q, i) => Math.abs(q - out[i]) < 1e-2) && S.bend < 1e-6); }

// the fleet's one mesh
const F = fleetWake({}), ships = ['cargo', 'cargo', 'escort', 'breaker', 'escort', 'cargo', 'cargo'].map((kind, i) => ({ kind, x: i * 500, z: 0, heading: 0.3 * i, speed: 9 }));
const frame = list => { F.begin(); for (const s of list) F.add(s, s.x, s.z, s.heading, s.speed, WAKES[s.kind]); F.finish(); };
frame([]); check('no ships: nothing is drawn', !F.visible);
frame(ships); const [V, I] = F.room, G = F.geometry;
check('as many as there are places, whole triangles for each', F.count() === MOST && MOST === MAX_SHIPS && I % 3 === 0 && G.drawRange.count === MOST * I);
for (const k in WAKES) { if (!SHIPS[k]) continue; const w = buildWake([[0, WAKES[k][2], WAKES[k][0], WAKES[k][1], WAKES[k][3]]], true); check(`${k}: her wake has room in it, and is no longer or wider than she is at the stem`, w.attributes.position.count <= V && w.index.count <= I && WAKES[k][1] < SHIPS[k].length && WAKES[k][0] * 2 < SHIPS[k].beam, `${w.attributes.position.count} points, ${w.index.count / 3} triangles`); }
check('each keeps to her own points', (() => { for (let i = 0; i < G.index.count; i++) if (Math.floor(G.index.array[i] / V) !== Math.floor(i / I) && G.index.array[i] !== Math.floor(i / I) * V) return false; return true; })());
{ const p0 = G.attributes.aSea.version; for (let i = 0; i < 60; i++) { for (const s of ships) s.z -= 0.15; frame(ships); } check('only their places are sent again while they sail', G.attributes.aSea.version === p0); }
frame(ships.slice(1)); check('one goes down: the rest move up and keep their way', F.count() === MOST && G.attributes.aOf.array[0] === 0);
{ let best = 1e9; for (let k = 0; k < 8; k++) { const t = process.cpuUsage(); for (let i = 0; i < 400; i++) { for (const s of ships) { s.z -= 0.15; s.heading += 0.0004; } frame(ships); } const c = process.cpuUsage(t); best = Math.min(best, (c.user + c.system) / 4e5); } check('six ships turning: cheap', best < 0.15, `${best.toFixed(3)} ms a frame (this program's own time)`); }
{ const C = new Course(60, 400); const a = C.pace(14), b = C.pace(13), c = C.pace(6), d = C.pace(1); check('one that is hit and slows: the swell keeps its length while it fades', a === 14 && b === 13 && c === 13 && d === 13 && C.pace(12) === 12); }
// a big ship by herself: bent when she turns, left alone when she does not
{ const w = shipWake({}, 19.2, 299, -148, 1300), q = { x: 0, z: 0, heading: 0, speed: 12 }; w.sail(0, 0, 0, 12); sail(q, 30, 0, s => w.sail(s.x, s.z, s.heading, 12)); const v0 = w.geometry.attributes.position.version; sail(q, 30, 0.02, s => w.sail(s.x, s.z, s.heading, 12)); check('the Ironwake: laid again only when she turns', v0 === 0 && w.geometry.attributes.position.version > 100, `${w.geometry.index.count / 3} triangles`); w.sail(q.x, q.z, 1, 0); check('lying still she leaves none', !w.visible); }
console.log(failed ? `${failed} FAILED` : `all ${n} passed`); process.exit(failed ? 1 : 0);
