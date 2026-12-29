// The hook under every aircraft's tail, the bar on its nose leg and the leg that gives (src/aircraft/hook.js), in plain Node:
//   node tools/hooktest.node.mjs
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, assembleAircraft } from '../src/aircraft/index.js';
import { HOOKS, SQUAT, OVER_DECK, leanOnNose } from '../src/aircraft/hook.js';
import { skinGrid } from '../src/aircraft/gear.js';
import { Inputs, mountAircraft, poseMovers } from '../src/jet-mount.js';
let passed = 0, failed = 0;
const check = (name, ok, info = '') => { if (ok) passed++; else { failed++; console.log('FAIL', name, info); } };
const v = new THREE.Vector3();
// every corner of a named piece, in the aircraft's own metres
const corners = (group, names, f) => { group.updateMatrixWorld(true); group.traverse(o => { if (!o.isMesh || !names.includes(o.name)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) f(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld), o.name); }); };
const volume = g => { const P = g.attributes.position, I = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0; for (let i = 0; i < I.count; i += 3) s += a.fromBufferAttribute(P, I.getX(i)).dot(b.fromBufferAttribute(P, I.getX(i + 1)).cross(c.fromBufferAttribute(P, I.getX(i + 2)))) / 6; return s; };

for (const { id } of AIRFRAMES.filter(x => THESE.includes(x.id))) {
  const m = buildAircraft(id), h = m.moverByName.hook, t = id + ':';
  check(`${t} it has a hook, a nose foot, a wheel on it and a bar`, !!HOOKS[id] && h && ['noseFoot', 'noseTyre', 'launchBar'].every(n => m.moverByName[n]));
  if (!h) continue;
  const ground = m.anchors.gear[0].y, two = HOOKS[id].x ?? 0, G = skinGrid(m.parts.skin, 0.05, { x: 0.8 + two, z0: 0, z1: 9 }), n = h.geo.index.count / 3;
  check(`${t} it faces outward and is small`, volume(h.geo) > 0 && volume(m.moverByName.launchBar.geo) > 0 && n < 180 * (two ? 2 : 1), `${n} triangles`);
  // up: the shank inside the skin all along (the claw's point may stand out of the slot a little; it is not drawn)
  let out = 0, low = Infinity, tail = -Infinity; corners(assembleAircraft(id, { input: {} }), ['hook'], p => { out = Math.min(out, G.inside(p.x, p.y, p.z)); });
  check(`${t} up, it lies inside the skin`, out > -0.04, `${out.toFixed(3)} m`);
  corners(assembleAircraft(id, { input: { gear: 1, hook: 1 } }), ['hook'], p => { low = Math.min(low, p.y); if (p.y < low + 0.05) tail = p.z; });
  const mains = Math.max(...m.anchors.gear.map(p => p.z)), deg = h.by.hook / Math.PI * 180;
  check(`${t} down, its claw is just off the deck and behind the main wheels`, Math.abs(low - ground - OVER_DECK) < 0.006 && tail > mains + 0.4, `${(low - ground).toFixed(3)} m, ${(tail - mains).toFixed(2)} m behind`);
  const bite = m.anchors.hook; check(`${t} the anchor is in the claw's throat, a hand over the deck`, bite && bite.y - ground > 0.03 && bite.y - ground < 0.2 && Math.abs(bite.z - tail) < 0.25, `${bite?.toArray().map(q => q.toFixed(2))} ${tail.toFixed(2)}`);
  check(`${t} it turns no further than is seemly`, deg > 25 && deg < 60, deg.toFixed(0));
  // eight degrees nose up, as on the way in: the claw is the lowest thing there is
  const a = 8 * Math.PI / 180, drop = p => p.y * Math.cos(a) - p.z * Math.sin(a); let claw = Infinity, rest = Infinity;
  const g = assembleAircraft(id, { input: { gear: 1, hook: 1, bay: 0 } }); corners(g, ['hook'], p => { claw = Math.min(claw, drop(p)); });
  corners(g, m.movers.filter(x => x.name !== 'hook' && x.name !== 'launchBar').map(x => x.name).concat(Object.keys(m.parts)), p => { rest = Math.min(rest, drop(p)); });
  check(`${t} nose up on the way in, the claw hangs lowest of all`, claw < rest - 0.08, `${(rest - claw).toFixed(2)} m`);
  // the nose leg: its foot goes straight up by SQUAT and no other way, the bar comes down to the deck ahead of the wheel
  const at = q => { const b = new THREE.Box3(), c = new THREE.Box3(); corners(assembleAircraft(id, { input: { gear: 1, squat: q, bar: q } }), ['noseTyre', 'launchBar'], (p, w) => (w === 'noseTyre' ? b : c).expandByPoint(p)); return { b, c }; };
  const s0 = at(0), s1 = at(1), up = s1.b.min.y - s0.b.min.y, aside = Math.hypot(s1.b.min.x - s0.b.min.x, s1.b.min.z - s0.b.min.z);
  check(`${t} the nose wheel stands where it did, and slides straight up its leg`, Math.abs(s0.b.min.y - ground) < 0.006 && Math.abs(up - SQUAT) < 0.006 && aside < 0.05, `${up.toFixed(3)} up, ${aside.toFixed(3)} aside`);
  check(`${t} the bar reaches out ahead of the wheel, just over the deck`, s1.c.min.z < s1.b.min.z - 0.12 && s1.c.min.y - s1.b.min.y > 0.01 && s1.c.min.y - s1.b.min.y < 0.09, `${(s1.b.min.z - s1.c.min.z).toFixed(2)} ahead, ${(s1.c.min.y - s1.b.min.y).toFixed(3)} over`);
  check(`${t} and lies clear of the deck when it is up`, s0.c.min.y - ground > 0.18, `${(s0.c.min.y - ground).toFixed(2)}`);
  // leaning on the nose, every wheel is still on the deck (a beam with two pairs tips with the aircraft: its tyres take up a centimetre)
  const l = assembleAircraft(id, { input: { gear: 1, squat: 1 } }); leanOnNose(l, m.anchors.gear, 1);
  let nose = Infinity, main = Infinity; corners(l, ['noseTyre', 'mainTyreR'], (p, w) => { if (w === 'noseTyre') nose = Math.min(nose, p.y); else main = Math.min(main, p.y); });
  check(`${t} on the catapult all its wheels stay on the deck`, Math.abs(nose - ground) < 0.012 && Math.abs(main - ground) < (m.anchors.gear.length > 6 ? 0.02 : 0.012), `${(nose - ground).toFixed(3)} ${(main - ground).toFixed(3)}`);
  // not drawn until wanted
  const body = mountAircraft(m, { skin: new THREE.MeshBasicMaterial() }, null), seen = (w, i) => { poseMovers(m, body.movers, i, {}); return body.movers.find(x => x.name === w).mesh.visible; };
  check(`${t} neither is drawn until it is wanted`, !seen('hook', {}) && !seen('hook', { gear: 1 }) && seen('hook', { hook: 0.1 }) && !seen('launchBar', { gear: 1 }) && seen('launchBar', { gear: 1, bar: 0.1 }));
  console.log(`  ${id}: turns ${deg.toFixed(0)} deg, ${n} + ${m.moverByName.launchBar.geo.index.count / 3} triangles, ${m.triangles} in all; claw ${(tail - mains).toFixed(1)} m behind the wheels, ${(rest - claw).toFixed(2)} m under them nose up`);
}
{ // the inputs
  const I = new Inputs(), f = { speed: 80, hook: 0, squat: 0 }; I.update(1 / 60, f); f.hook = 1; f.squat = 1;
  let t = 0, half = 0, sq = 0; while (I.now.hook < 0.98 && t < 5) { I.update(1 / 60, f); t += 1 / 60; if (!half && I.now.hook > 0.5) half = t; if (!sq && I.now.squat > 0.9) sq = t; }
  check('the hook comes down in a second or so, the nose leg gives at once', t > 0.6 && t < 1.8 && sq < 0.4, `${t.toFixed(2)} s, ${sq.toFixed(2)} s`);
  f.hook = f.squat = 0; for (let i = 0; i < 400; i++) I.update(1 / 60, f);
  check('and both go back to exactly nothing', I.now.hook === 0 && I.now.squat === 0);
}
console.log(`the hook and the catapult: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
