// The NF-12 Lantern's own promises, in plain Node: what makes it this aircraft and no other, and what it costs.   node tools/nf12test.node.mjs
import * as THREE from 'three';
import { buildAircraft, assembleAircraft } from '../src/aircraft/index.js';
import { steps } from '../src/aircraft/nf12.js';

let bad = 0, good = 0;
const check = (what, ok, more = '') => { ok ? good++ : bad++; if (!ok) console.log(`FAIL ${what} ${more}`); };
const M = buildAircraft('nf12'), P = M.paint, A = M.anchors, mesh = new THREE.Mesh(M.parts.skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
const hit = (x, z, up) => { ray.set(new THREE.Vector3(x, up * 9, z), new THREE.Vector3(0, -up, 0)); return ray.intersectObject(mesh)[0]?.point.y ?? null; };
check('its own shape, 14.2 m across and 14.2 m long', M.source === 'module' && Math.abs(M.size.span - 14.2) < 0.15 && Math.abs(M.size.length - 14.2) < 0.3, `${M.size.span.toFixed(2)} ${M.size.length.toFixed(2)}`);
check('at most 32,000 triangles with everything', M.triangles <= 32000, M.triangles);
check('at most 24 pieces that move in the air', M.movers.filter(m => Object.keys(m.by).some(k => k !== 'gear' && k !== 'hook' && k !== 'bar' && k !== 'squat')).length <= 24);
// the engines stand on the wing: their pipes over it, their lips well ahead of it, and under them the wing is plain
const [fx, fy] = A.flames[0].toArray(), le = P.WING[0][1] + (P.WING[1][1] - P.WING[0][1]) * (fx - P.WING[0][0]) / (P.WING[1][0] - P.WING[0][0]);
check('a nacelle on top of each half of the wing', hit(fx, -0.5, 1) - hit(fx - 0.75, -0.5, 1) > 0.7, `${hit(fx, -0.5, 1)} ${hit(fx - 0.75, -0.5, 1)}`);
check('its lip more than 1.5 m ahead of the leading edge', hit(fx, le - 1.5, 1) !== null, le);
check('the wing under it as clean as beside it', Math.abs(hit(fx, -0.3, -1) - (hit(fx - 0.7, -0.3, -1) + hit(fx + 0.7, -0.3, -1)) / 2) < 0.06);
check('nothing of the wing in the jet', fy - 0.3 > hit(fx - 0.7, 0.9, 1));
// a blunt radar nose: half its width a hand's breadth behind the tip, and no dent where the skin laps over it
const half = z => { let w = 0; for (let x = 0; x < 1; x += 0.01) if (hit(x, z, 1) !== null) w = x; return w; };
check('a rounded nose, no needle', half(P.NOSE_Z + 0.2) > 0.2, half(P.NOSE_Z + 0.2)); check('and a joint without a step you could trip on', Math.abs(half(P.radome - 0.03) - half(P.radome + 0.05)) < 0.03);
// two on board under one hood; the tailplane half way up the fin
const neck = new Set(), N = M.parts.pilot.attributes.neck; for (let i = 0; i < N.count; i++) neck.add(N.getZ(i).toFixed(2)); check('two on board', neck.size === 2);
const g = assembleAircraft('nf12'); check('it stands in one piece', !!g);
{ let n = 0; for (const it = steps({}); !it.next().done;) n++; check('built in more than twenty small steps', n >= 20, n); }
console.log(`nf12: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
