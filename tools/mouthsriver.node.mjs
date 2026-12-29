// Flying under the edge of the trees, up the Amber and down the mouths, by hands of three kinds and by no hands at all (src/river-run.js over the real delta).   usage: node tools/mouthsriver.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { COURSES } from '../src/areas/delta-shape.js';
import { it, MID, scenery, lay } from './mouthsland.mjs';
let bad = 0; const check = (n, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, more); }, dt = 1 / 60, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), v = new THREE.Vector3();
function run(name, { up = true, stick = 1, late = 0, height = 22, wobble = 0, secs = 200, from = 0, hands = true, speed = 260 } = {}) {
  const pts = COURSES.find(c => c.name === name).points.filter(p => it.heights.at(p[0], p[1]) > 0.6 && p[1] > -10200), line = up ? [...pts].reverse() : pts, S = scenery(), hurt = []; let dead = false;
  const flight = new Flight({ pitch: 0 }), combat = { player: { dead: false }, level: { hit: 1 }, up: { hit: 1 }, _hurt(n) { hurt.push(Math.round(n)); if (n >= 100) dead = true; } }, step = lay(flight, combat, S);
  const p = line[from], q = line[from + 2]; flight.pos.set(MID + p[0], it.heightAt(MID + p[0], MID + p[1]) + 30, MID + p[1]); flight.heading = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); flight.levelOut(); flight.speed = speed;
  const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false }, held = []; let t = 0, k = from, under = 0, n = 0, most = 0, low = 1e9, g0 = 0;
  while (t < secs && !dead) {
    const P = flight.pos; while (k < line.length - 2 && Math.hypot(line[k][0] + MID - P.x, line[k][1] + MID - P.z) < 420) k++; if (k >= line.length - 2) break;
    const a = line[Math.min(line.length - 1, k)], w = it.heightAt(P.x, P.z), x = MID + a[0] + wobble * Math.sin(t * 0.7), z = MID + a[1] + wobble * Math.cos(t * 0.9); v.set(x - P.x, w + height - P.y, z - P.z); const d = v.length(); v.y = clamp(v.y, -0.12 * d, 0.12 * d); const ex = Math.atan2(v.dot(flight.right), v.dot(flight.forward)), ey = Math.asin(clamp(v.dot(flight.up) / d, -1, 1));
    held.push([clamp(ex * 3, -1, 1) * stick, clamp(ey * 3, -1, 1) * stick]); const h = held.length > late / dt ? held[held.length - 1 - Math.round(late / dt)] : [0, 0]; inp.x = hands ? h[0] : 0; inp.y = hands ? h[1] : 0; inp.brake = Math.abs(ex) > 0.45 ? 1 : 0;
    flight.update(dt, inp); step(dt); t += dt; n++; const o = flight.pos.y - it.heightAt(flight.pos.x, flight.pos.z); if (step.R.shore(flight.pos.x, flight.pos.z) > 0 && o < 51) under++; most = Math.max(most, o); low = Math.min(low, o); g0 = Math.max(g0, Math.abs(flight.g));
  }
  return { ok: !dead && k >= line.length - 3, at: `${k}/${line.length}`, t: Math.round(t), under: Math.round(100 * under / n), touches: step.seen.touch, cost: Math.round(step.seen.cost), dead, low: Math.round(low), most: Math.round(most), g: g0.toFixed(1) };
}
for (const [name, up] of [['The Amber', true], ['The Amber', false], ['East Mouth', true], ['West Mouth', false], ['The Black Water', true]]) for (const [who, o] of [['sure', { stick: 1 }], ['fair', { stick: 0.8, late: 0.12, wobble: 40 }], ['slow', { stick: 0.6, late: 0.3, wobble: 70 }]]) { const r = run(name, { up, ...o }); check(`${name} ${up ? 'up' : 'down'}, ${who}: the whole way, alive`, r.ok && r.cost < 60, JSON.stringify(r)); }
{ const r = run('The Amber', { up: true, hands: false, secs: 40 }); check('with no hands at all he is not lost on the trees', !r.dead, JSON.stringify(r)); }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
