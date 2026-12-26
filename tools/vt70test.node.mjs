// The tenth aircraft (VT-70 Wolfsbane) flown against the nine, in plain Node: what it does better than any of them, what
// it does worse, and that it is not simply the best. Prints the table docs/AIRCRAFT.md shows.
//   node tools/vt70test.node.mjs
import * as THREE from 'three';
import { Flight, CRUISE } from '../src/flight.js';
import { AIRFRAMES, SHOP, airframeById, prizeOf, forSale, fighting } from '../src/airframes.js';
import { MEDALS } from '../src/medals.js';
import { buildAircraft, poseOf, steerFlame } from '../src/aircraft/index.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const DEG = Math.PI / 180, dt = 1 / 60, base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const start = (a, o = {}) => { const f = new Flight({ pitch: 0 }); f.assist = o.assist ?? true; if (o.speed) f.speed = o.speed; f._sync(); f.setAirframe(a.fly); return f; };
const run = (f, secs, input, each) => { for (let i = 0; i < secs * 60; i++) { f.update(dt, { ...base, ...input }); if (each?.((i + 1) * dt) === true) return (i + 1) * dt; } return null; };
// stick hard over until the nose has come round so many degrees: the seconds it took, and the speed left
function turn(a, deg, input, speed) {
  const f = start(a, { speed }); let last = f.heading, got = 0;
  const t = run(f, 30, { x: 1, ...input }, () => { got += Math.abs(wrap(f.heading - last)); last = f.heading; return got >= deg * DEG; });
  return { t: t ?? 99, v: f.speed, f };
}
const T = {};
for (const a of AIRFRAMES) {
  const r = T[a.id] = {};
  { const q = turn(a, 180, { boost: 0 }); r.half = q.t; r.kept = q.v; }                                     // half a circle from cruise, and the speed it has left
  { const f = start(a); let last = 0, w = 0; run(f, 8, { brake: 1 }); last = f.heading; let n = 0, v = 0; run(f, 6, { x: 1, brake: 1 }, t => { const d = Math.abs(wrap(f.heading - last)); last = f.heading; if (t > 3) { w += d; v += f.speed; n++; } }); r.wide = 2 * (v / n) / (w / (n * dt)); r.slow = v / n; r.fell = f.stalled; }      // the circle it flies with the air brake held out, metres across
  { const f = start(a), y = f.pos.y; run(f, 20, { boost: 1 }, () => { f.update(0, base); }); const g = start(a); const y0 = g.pos.y; for (let i = 0; i < 1200; i++) g.update(dt, { ...base, boost: 1, y: Math.max(-1, Math.min(1, (25 * DEG - g.pitch) * 4)) }); r.climb = (g.pos.y - y0) / 20; }
  { const f = start(a, { assist: false }); run(f, 0.5, { x: 1 }); r.roll = Math.abs(f.bank) / DEG; }
  { const f = turn(a, 180, { boost: 0 }).f; r.back = run(f, 30, { boost: 1 }, () => f.speed >= 350) ?? 99; }      // after that half circle, how long until it is fast again
  { const f = start(a); run(f, 40, { boost: 1 }); r.top = f.speed; }
}
const f0 = (x, n = 0) => x.toFixed(n).padStart(6);
console.log('            half turn  speed left  back to 350  smallest circle  climb   roll    top   (s, m/s, s, m across, m/s, degrees in 0.5 s, m/s)');
for (const a of AIRFRAMES) { const r = T[a.id]; console.log(`${a.short.padEnd(11)} ${f0(r.half, 2)}    ${f0(r.kept)}      ${f0(r.back, 1)}       ${f0(r.wide)}${r.fell ? '*' : ' '}       ${f0(r.climb)} ${f0(r.roll)} ${f0(r.top)}`); }

const ids = AIRFRAMES.map(a => a.id), me = T.vt70, rank = (key, up) => ids.filter(o => o !== 'vt70' && (up ? T[o][key] > me[key] : T[o][key] < me[key])).length + 1;
const place = { half: rank('half', false), kept: rank('kept', true), back: rank('back', false), wide: rank('wide', false), climb: rank('climb', true), roll: rank('roll', true), top: rank('top', true), armour: ids.filter(o => airframeById(o).armour > airframeById('vt70').armour).length + 1, missiles: ids.filter(o => airframeById(o).missiles > airframeById('vt70').missiles).length + 1 };
console.log('where it stands of ten:', JSON.stringify(place));
check('it turns in the smallest circle of all, by a fifth or more', place.wide === 1 && ids.every(o => o === 'vt70' || T[o].wide > me.wide * 1.2), `${Math.round(me.wide)} m; next ${Math.round(Math.min(...ids.filter(o => o !== 'vt70').map(o => T[o].wide)))} m`);
check('and that is the only thing it is best at', Object.entries(place).filter(([, n]) => n === 1).map(([k]) => k).join() === 'wide');
check('it pays: the least speed left after a hard half turn, among the thinnest skins and the fewest missiles', place.kept >= 9 && place.armour >= 8 && place.missiles >= 8, JSON.stringify(place));
{ // slow and with the stick right back it keeps pointing; the first jet at the same speed does not
  const nose = id => { const a = airframeById(id), f = start(a, { speed: 95 }); const h = f.forward.clone(); run(f, 1.5, { y: 1, brake: 1 }); return Math.acos(Math.min(1, h.dot(f.forward))) / DEG; };
  const n = ids.map(id => [id, nose(id)]).sort((a, b) => b[1] - a[1]);
  check('at 95 m/s its nose comes up further in a second and a half than any other\'s', n[0][0] === 'vt70' && n[0][1] > n[1][1] * 1.15, n.slice(0, 3).map(([i, d]) => `${i} ${Math.round(d)}`).join(', '));
}
{ // and slow, the nose swings far off the way it is going, promptly, and comes back when the stick is let go
  const slide = id => { const f = start(airframeById(id), { speed: 110 }); let most = 0, at = 0; run(f, 1.2, { y: 1, brake: 1 }, t => { if (f.aoa > most) most = f.aoa; if (!at && f.aoa > 15 * DEG) at = t; }); run(f, 1, {}); return { most: most / DEG, at, after: f.aoa / DEG }; };
  const w = slide('vt70'), o = Math.max(...ids.filter(i => i !== 'vt70').map(i => slide(i).most));
  check('slow, the nose swings well off the way it is going (no other does), and settles back', w.most > 22 && w.most < 45 && w.most > o * 1.7 && w.after < 6, `${w.most.toFixed(0)} degrees (15 of them in ${w.at.toFixed(2)} s; ${w.after.toFixed(1)} a second after letting go); the most of any other ${o.toFixed(0)}`);
}
{ // an aircraft without the number flies exactly as it did
  const a = airframeById('sf26'), f = start(a), g = start({ fly: { ...a.fly, vector: 0 } }); run(f, 5, { x: 0.7, y: 0.3 }); run(g, 5, { x: 0.7, y: 0.3 });
  check('the nine have none of it: 0 is what they always flew with', f.tune.vector === 0 && f.pos.equals(g.pos) && AIRFRAMES.every(q => q.id === 'vt70' || q.fly.vector === undefined));
  g.setAirframe({ vector: 7 }); check('a silly number counts as none', g.tune.vector === 0);
}
{ // the prize: a real medal gives it, no credits buy it, and it stands last in the hangar
  const a = airframeById('vt70');
  check('a medal there is gives it, and nothing sells it', MEDALS.some(m => m.id === a.prize) && prizeOf(a.prize) === a && !forSale(a) && !(1e12 >= a.price) && AIRFRAMES.filter(forSale).length === 9);
  check('it stands in the hangar\'s list after the first jet and the eight for sale', SHOP.findIndex(a => a.id === 'vt70') === 9 && SHOP[0].id === 'sf26' && fighting(a).id === 'vt70');
}
{ // the pipes: both paddles of a pair turn together with the stick, one side against the other to roll; the flame follows
  const m = buildAircraft('vt70'), f = { position: new THREE.Vector3(), rotation: { x: 0 } }, at = (inp, i) => { steerFlame(m, poseOf(m, inp), i, f); return { y: f.position.y, z: f.position.z, a: f.rotation.x }; };
  const still = at({}, 0), pull = at({ pitch: 1 }, 0), push = at({ pitch: -1 }, 0), r = at({ roll: 1 }, 0), l = at({ roll: 1 }, 1), hot = at({ thrust: 1 }, 0);
  check('at rest the flame starts where the model says and blows straight back', Math.abs(still.y - m.anchors.flames[0].y) < 1e-9 && Math.abs(still.z - m.anchors.flames[0].z) < 1e-9 && still.a === 0 && Math.abs(hot.a) < 1e-9);
  check('stick back: the jets blow upward (a negative turn), and the other way with it forward', pull.a < -0.2 && pull.y > 0.25 && push.a > 0.2 && push.y < -0.25, `${(pull.a / DEG).toFixed(0)} degrees`);
  check('stick right: the right jet up, the left one down', r.a < -0.08 && l.a > 0.08);
  const o = buildAircraft('sf26'); f.rotation.x = 1; steerFlame(o, poseOf(o, { pitch: 1 }), 0, f); check('any other aircraft\'s flame is left blowing straight', f.rotation.x === 0);
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
