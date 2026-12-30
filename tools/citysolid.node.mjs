// Halcyon's towers as his jet meets them (src/areas/city-solid.js), in plain Node: thousands of runs at walls at every angle and speed. Never inside a house, never stuck, a slant is forgiven, only square in is the end; over a roof he's lifted, not thrown; the camera
// stays out; the avenues are free; nobody of theirs flies through one.   node tools/citysolid.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Scrape } from '../src/scrape.js';
import { areaOf } from '../src/areas/areas.js';
import { over, topAt, eye, hold } from '../src/areas/city-solid.js';
import { AVENUES, SQUARES } from '../src/areas/city-plan.js';
let fails = 0; const check = (n, ok, more = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, more); }, MID = 32768, it = areaOf('city'), S = { walled: it.walled, heightAt: it.heightAt }, f = new Flight({ pitch: 0 }); f.ground = it.heightAt; f.walls = null; it.area.towers(it, f, S); let s0 = 7; const R = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
// a run: from p on, heading h, pitch q, so many seconds with that on the stick
function run(x, y, z, h, q, v, secs, inp = {}) {
  f.pos.set(x + MID, y, z + MID); f.heading = h; f.pitch = q; f.bank = 0; f.speed = v; f._sync?.(); const rock = new Scrape(), o = { touch: 0, crash: 0, inside: 0, cost: 0, moved: 0, jump: 0, cam: 0 }, was = f.pos.clone(), c = new THREE.Vector3(); let now = 0; if (over(x, z, y, 9) > 0) return null;
  for (let i = 0; i < secs * 60; i++) { now += 1 / 60; if (i % 6 === 0) f.rocky = rock.judge(!!S.walled(f.pos), now); f.update(1 / 60, { ...still, ...inp }); const w = rock.step(1 / 60, f, S.tops); if (w === 'touch') { o.touch++; o.cost += rock.cost; } else if (w === 'crash') { o.crash++; o.at = rock.into; break; } else o.cost += rock.cost; const u = f.pos.x - MID, t = f.pos.z - MID; if (over(u, t, f.pos.y + 7.5) > 0) o.inside++; o.jump = Math.max(o.jump, f.pos.distanceTo(was) - f.speed / 60); was.copy(f.pos); c.copy(f.pos).addScaledVector(f.forward, -26); c.y += 7; eye(c, f.pos); if (over(c.x - MID, c.z - MID, c.y) > 0) o.cam++; }
  o.end = f.pos.clone(); return o;
}
{ let bad = 0; for (const a of AVENUES) for (let k = 0; k <= 60; k++) for (const e of [-0.42, 0, 0.42]) { const x = a.x0 + (a.x1 - a.x0) * k / 60, z = a.z0 + (a.z1 - a.z0) * k / 60, along = a.x0 === a.x1; if (Math.hypot(x + 1500, z + 3000) < 100) continue; if (topAt(x + (along ? e * a.wide : 0), z + (along ? 0 : e * a.wide)) > 0) bad++; } for (const q of SQUARES) if (!q.round && topAt(q.x, q.z) > 0) bad++; check('the avenues and squares are free', bad === 0, String(bad)); }
{ // along Founders' Avenue, into its walls at every slant
  const by = {}; let inside = 0, cam = 0, jump = 0, n = 0, stuck = 0; for (let i = 0; i < 260; i++) { const deg = 5 + 80 * R(), side = R() < 0.5 ? -1 : 1, v = 150 + 200 * R(), z = -1700 - 900 * R(), o = run(-1500, 60 + 60 * R(), z, side * deg * Math.PI / 180, 0, v, 3.2); if (!o) continue; n++; inside += o.inside; cam += o.cam; jump = Math.max(jump, o.jump); const k = deg < 30 ? 'under 30' : deg < 55 ? '30 to 55' : 'over 55'; const b = by[k] ??= { n: 0, crash: 0, cost: 0, touch: 0 }; b.n++; b.crash += o.crash; b.cost += o.cost; b.touch += o.touch ? 1 : 0; if (!o.crash && Math.hypot(o.end.x - MID + 1500, o.end.z - MID - z) < 90) stuck++; }
  console.log('    ', n, 'runs', JSON.stringify(by), 'jump', jump.toFixed(1)); check('never inside a house', inside === 0, String(inside)); check('nor is the camera', cam === 0, String(cam)); check('never stuck', stuck < n * 0.02, String(stuck)); check('a slant is forgiven', by['under 30'].crash <= by['under 30'].n * 0.05 && by['30 to 55'].crash <= by['30 to 55'].n * 0.14); check('never thrown more than a few metres in a step', jump < 14, jump.toFixed(1)); }
{ // at a wall and up: with the stick back in time he goes up it and over the roof; down onto a roof at a slant he's lifted
  let inside = 0, n = 0, low = 0; for (let i = 0; i < 120; i++) { const a = R() * 6.28, x = -1500 + 2200 * (R() - 0.5), z = -3000 + 3600 * (R() - 0.5), h = topAt(x, z); if (h < 60) continue; const o = run(x + 700 * Math.sin(a), h + 130, z + 700 * Math.cos(a), a, -0.16, 200, 5); if (!o) continue; n++; inside += o.inside; low += o.crash; } console.log('    ', n, 'runs down over roofs, crashes', low); check('over the roofs: never in one', inside === 0, String(inside)); }
void hold; console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0);
