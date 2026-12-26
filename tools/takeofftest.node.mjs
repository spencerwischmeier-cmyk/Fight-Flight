// The take-off film (src/takeoff.js) in plain Node, for every aircraft: the path (wheels on the runway until the
// nose lifts and never under it after, speed only rising, the legs down then up, once), that each aircraft's own
// thrust and weight decide the roll, the camera's four shots, and that the flight after the film is the very
// flight that would have begun without it (also after a skip).
//   node tools/takeofftest.node.mjs
import * as THREE from 'three';

globalThis.document ??= { addEventListener() {}, hidden: false };
let pads = [];
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true, writable: true });
const { Flight } = await import('../src/flight.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { buildAircraft } = await import('../src/aircraft/index.js');
const { plan, Takeoff, keep, FILM } = await import('../src/takeoff.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else fails++; if (!ok) console.log('FAIL', name, extra); };
const DEG = Math.PI / 180, dt = 1 / 60;
// a runway like Harrow's: 1,000 m, 27 m up; the sea lies the other way from `heading`, and the ground says so
const base = { x: 38000, y: 27, z: 31280, height: 27, heading: 0.6, length: 1000 };
const seaSide = (x, z) => ((x - base.x) * Math.cos(base.heading) + (z - base.z) * Math.sin(base.heading) < -560 ? 0 : 27);
const same = (a, b) => {
  for (const k in a) {
    const x = a[k], y = b[k];
    if (x && typeof x === 'object') { if (!x.equals(y)) return k; } else if (x !== y) return k;
  }
  return '';
};
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
const rolls = {};

for (const a of AIRFRAMES) {
  const t = `${a.id}:`, m = buildAircraft(a.id), W = m.anchors.gear ?? [];
  check(`${t} has wheels to stand on`, W.length >= 3, `${W.length}`);
  if (W.length < 3) continue;
  const mk = () => { const f = new Flight({}); f.setAirframe(a.fly); f.assist = true; return f; };
  const fl = mk();
  const P = plan({ base, thrust: fl.tune.thrust, mass: fl.tune.mass, stall: fl.stallSpeed, wheels: W, heightAt: seaSide });
  check(`${t} a take-off is planned`, !!P);
  if (!P) continue;
  rolls[a.id] = P.lift - P.brakes;
  // it starts at the land end and goes toward the sea
  const s0 = (P.start.x - base.x) * Math.cos(base.heading) + (P.start.z - base.z) * Math.sin(base.heading);
  check(`${t} it stands at the land end, ${FILM.inset} m in, facing the sea`, Math.abs(s0 - (500 - FILM.inset)) < 0.01 && Math.abs(P.ux + Math.cos(base.heading)) < 1e-9, `${s0.toFixed(1)}`);
  // ---- the path, a frame at a time
  let wheelsOff = 0, wheelsUnder = 0, lowOff = 0, vBack = 0, hBack = 0, gears = [], lastV = -1, lastH = -1, liftV = 0, top = 0, vAtLift = 0;
  const o = {};
  for (let time = 0; time <= P.end + 0.5; time += dt) {
    P.at(time, o);
    const c = Math.cos(o.pitch), s = Math.sin(o.pitch);
    let low = Infinity, high = -Infinity;
    for (const w of W) { const h = o.y + w.y * c - w.z * s - P.ground; low = Math.min(low, h); high = Math.max(high, h); }
    if (time < P.rotate && (Math.abs(low) > 0.02 || Math.abs(high) > 0.02)) wheelsOff++;        // every wheel on the runway until the nose lifts
    if (time < P.lift && Math.abs(low) > 0.02) lowOff++;                                         // the main wheels until it flies
    if (low < -0.001) wheelsUnder++;                                                             // never under it
    if (o.speed < lastV - 1e-9) vBack++;
    if (o.up < lastH - 1e-6) hBack++;
    lastV = o.speed; lastH = o.up;
    // (round 8: the legs go evenly, `gear` from 1 to 0 over FILM.gearTime; gears: [first, last, times it rose, biggest step, frames part way])
    if (!gears.length) gears.push(o.gear, o.gear, 0, 0, 0);
    if (o.gear > gears[1] + 1e-9) gears[2]++;
    gears[3] = Math.max(gears[3], gears[1] - o.gear); gears[1] = o.gear; if (o.gear > 1e-6 && o.gear < 1 - 1e-6) gears[4]++;
    if (time < P.gearUp - 1e-9 && o.gear !== 1) gears[2]++;
    if (!vAtLift && time >= P.lift) vAtLift = o.speed;
    top = Math.max(top, o.pitch);
  }
  check(`${t} every wheel within 2 cm of the runway until the nose lifts`, wheelsOff === 0, `${wheelsOff} frames`);
  check(`${t} the main wheels stay on it until it flies`, lowOff === 0, `${lowOff} frames`);
  check(`${t} no wheel ever under the runway`, wheelsUnder === 0, `${wheelsUnder} frames`);
  check(`${t} speed only rises, height only rises`, vBack === 0 && hBack === 0, `${vBack} ${hBack}`);
  check(`${t} the legs are down, then go up evenly, once`, gears[0] === 1 && gears[1] < 1e-6 && gears[2] === 0 && gears[3] < 1.5 * dt / FILM.gearTime && Math.abs(gears[4] * dt - FILM.gearTime) < 0.05, gears.map(v => +v.toFixed(4)).join());
  check(`${t} it leaves the ground near its stall speed`, vAtLift > 0.9 * fl.stallSpeed && vAtLift < 1.25 * fl.stallSpeed, `${vAtLift.toFixed(0)} against ${fl.stallSpeed.toFixed(0)} m/s`);
  check(`${t} the film is about ten seconds`, P.end > 7.5 && P.end < 12.5, `${P.end.toFixed(1)} s`);
  check(`${t} it is off well before the runway ends and climbing at the end`, P.at(P.lift, o).along < 1000 - FILM.inset - 150 && P.at(P.end, o).up > 12 && o.climb > 8 * DEG && top < 20 * DEG, `${P.at(P.lift, o).along.toFixed(0)} m, ${P.at(P.end, o).up.toFixed(0)} m up`);
  check(`${t} the legs have their two and a half seconds to go, and the film ends as they are home`, Math.abs(P.end - P.gearUp - FILM.gearTime) < 1e-6 && FILM.gearTime >= 2.4 && FILM.gearTime <= 2.6, `${(P.end - P.gearUp).toFixed(2)} s`);

  // ---- the film on a real flight: afterwards it is the flight that would have begun without it
  const A = mk(), B = mk();
  for (let i = 0; i < 90; i++) { A.update(dt, { ...still, x: 0.3, y: 0.2 }); B.update(dt, { ...still, x: 0.3, y: 0.2 }); }
  const film = new Takeoff(), cam = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000);
  let cuts = 0, ended = '', camLow = 0, camOff = 0, seen = [], frames = 0, moved = false, gearCalls = 0;
  film.onCut = () => { cuts++; }; film.onEnd = why => { ended = why; }; film.onGear = () => { gearCalls++; };
  check(`${t} the film starts`, film.start({ flight: B, base, heightAt: seaSide, wheels: W, size: m.size }) === true && film.on);
  const dir = new THREE.Vector3(), fwd = new THREE.Vector3();
  while (film.on && frames < 2000) {
    film.step(dt); frames++;
    if (!film.on) break;
    if (B.pos.distanceTo(A.pos) > 1000) moved = true;
    if (!seen.length) seen.push(B.gear, B.gear, 0);
    if (B.gear > seen[1] + 1e-9) seen[2]++;
    seen[1] = B.gear;
    film.look(cam, 844 / 390);
    if (cam.position.y < P.ground + 0.5) camLow++;
    cam.getWorldDirection(fwd); dir.copy(B.pos).sub(cam.position).normalize();
    if (fwd.dot(dir) < 0.97 && !['door', 'wheel'].includes(P.films[1].kinds[film.shot])) camOff++;
  }
  check(`${t} it plays out by itself, every picture of it shown, the aircraft on the runway`, ended === 'end' && cuts === P.films[1].kinds.length && moved && Math.abs(frames * dt - P.end) < 0.1, `${ended} ${cuts} ${frames}`);
  check(`${t} the flight's legs: down through the film, up before it ends, up after`, seen[0] === 1 && seen[1] < 0.02 && seen[2] === 0 && B.gear === 0 && gearCalls === 1, `${seen.join()} calls ${gearCalls}`);
  { // (round 13) every picture of it, held sideways and upright and in both takes: the aircraft whole, neither a speck nor a wall, and the camera turning calmly
    const sun = new THREE.Vector3(0.6, 0.2, 0.75).normalize(), q = new THREE.Vector3(), d0 = new THREE.Vector3(), d1 = new THREE.Vector3(), up = new Takeoff(), E = mk(), bad = [];
    for (const take of [0, 1, 2]) for (const asp of [844 / 390, 390 / 844]) {
      const c = new THREE.PerspectiveCamera(60, asp, 0.5, 60000), wide = P.films[(take + 1) % 3].kinds.map(() => []); let last = -1, spin = 0, out = 0, gone = 0, seenBy = 0;
      up.take = take; up.start({ flight: E, base, heightAt: seaSide, wheels: W, size: m.size, sun });
      for (let n = 0; up.on && n < 2000; n++) {
        up.step(dt); if (!up.on) break;
        up.look(c, asp); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.getWorldDirection(d1);
        if (up.shot === last) spin = Math.max(spin, d0.angleTo(d1) / dt / (c.fov * DEG)); last = up.shot; d0.copy(d1);
        const doorway = P.films[up.take % 3].kinds[up.shot] === 'door', wheel = P.films[up.take % 3].kinds[up.shot] === 'wheel';      // (there he crosses the picture, in at one side and out at the other; and from beside the wheel one never sees all of him)
        if (doorway) { q.copy(E.pos).project(c); seenBy++; if (Math.abs(q.x) > 1 || Math.abs(q.y) > 0.6) gone++; }
        let x0 = 9, x1 = -9;
        for (const [a, s] of [[-0.5, 0], [0.5, 0], [0.25, -0.5], [0.25, 0.5]]) {
          q.copy(E.pos).addScaledVector(E.forward, -a * m.size.length).addScaledVector(d1.set(1, 0, 0).applyQuaternion(E.quat), s * m.size.span).project(c);
          if (!doorway && !wheel && (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1)) out++; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
        }
        c.getWorldDirection(d0); wide[up.shot].push(wheel ? 0.5 : (x1 - x0) / 2);
      }
      const span = wide.map(w => [Math.min(...w), Math.max(...w)]);
      if (out || gone > 0.2 * seenBy || spin > 7 || span.some(([a, b]) => a < 0.038 || b > 1)) bad.push(`take ${take} aspect ${asp.toFixed(2)}: ${out} corners out, ${gone} of ${seenBy} out of the doorway, turning ${spin.toFixed(1)} pictures a second, ${span.map(v => v.map(x => x.toFixed(2)).join('-')).join(' ')}`);
      else { console.log(`      ${a.id} ${P.films[up.take % 3].kinds} ${P.films[up.take % 3].cuts.map(x => x.toFixed(1))} take ${take} ${asp.toFixed(2)}: turning at most ${spin.toFixed(1)} pictures a second; widths ${span.map(v => v.map(x => x.toFixed(2)).join('-')).join(' ')}`); }
    }
    check(`${t} every picture holds the whole aircraft, sideways and upright, from the grass and from the tower`, !bad.length, bad.join(' | '));
  }
  check(`${t} the camera stays above the ground with the aircraft in the middle of the picture`, camLow === 0 && camOff === 0, `${camLow} ${camOff}`);
  const diff = same(keep(A), keep(B));
  check(`${t} the flight is put back exactly as it was`, diff === '', diff);
  for (let i = 0; i < 300; i++) { const inp = { ...still, x: Math.sin(i / 40), y: 0.6, boost: i > 100 ? 1 : 0 }; A.update(dt, inp); B.update(dt, inp); }
  check(`${t} and five seconds on it is the same flight as one begun without the film`, same(keep(A), keep(B)) === '' && A.pos.equals(B.pos) && A.quat.equals(B.quat) && A.speed === B.speed);
  // ---- a skip: before the first frame, on it, and in the middle; each time the flight is as it was
  const C = mk(), before = keep(C), f2 = new Takeoff();
  f2.start({ flight: C, base, heightAt: seaSide, wheels: W, size: m.size });
  // (round 8: a press skips from the very first frame, and before it; each time the flight is as it was)
  f2.skip();
  const before0 = !f2.on && same(before, keep(C)) === '' && C.gear === 0;
  f2.start({ flight: C, base, heightAt: seaSide, wheels: W, size: m.size });
  f2.step(dt); f2.skip();
  const early = before0 && !f2.on && same(before, keep(C)) === '' && C.gear === 0;
  f2.start({ flight: C, base, heightAt: seaSide, wheels: W, size: m.size });
  for (let i = 0; i < 121; i++) f2.step(dt);
  const mid = C.gear === 1 && C.pos.distanceTo(before.pos) > 1000;
  f2.skip();
  check(`${t} a skip ends it and gives the flight back with its legs up`, early && mid && !f2.on && same(before, keep(C)) === '' && C.gear === 0);
}
check('the Pennant takes longer to get off than the Quickthorn', rolls.cj3 > rolls.dl9 + 0.5, `${rolls.cj3?.toFixed(2)} against ${rolls.dl9?.toFixed(2)} s`);

// ---- nothing to take off from, or on: no film, and nothing is touched
{
  const m = buildAircraft('sf26'), W = m.anchors.gear, D = new Flight({}), before = keep(D), f = new Takeoff();
  check('no airfield: no film', f.start({ flight: D, base: null, wheels: W }) === false && !f.on);
  check('no wheels: no film', f.start({ flight: D, base, wheels: [] }) === false && !f.on);
  check('a runway too short: no film', f.start({ flight: D, base: { ...base, length: 300 }, wheels: W }) === false && !f.on);
  check('a broken airfield: no film', f.start({ flight: D, base: { x: NaN, z: 0, y: 0, heading: 0 }, wheels: W }) === false && !f.on);
  check('...and the flight was not touched', same(before, keep(D)) === '' && f.step(dt) === false);
  // the ground decides which end is the sea's: with the sea on the other side it goes the other way
  const other = (x, z) => ((x - base.x) * Math.cos(base.heading) + (z - base.z) * Math.sin(base.heading) > 560 ? 0 : 27);
  const P1 = plan({ base, wheels: W, heightAt: seaSide }), P2 = plan({ base, wheels: W, heightAt: other }), P3 = plan({ base, wheels: W });
  check('it rolls toward whichever end the sea is at', P1.ux === -P2.ux && P1.uz === -P2.uz && P3.ux === P1.ux);
  // a controller: a button held as the film begins does not skip it; let go and pressed again, it does
  const E = new Flight({}), g = new Takeoff();
  pads = [{ buttons: [{ pressed: true }] }];
  g.start({ flight: E, base, wheels: W }); g.step(dt);
  const held = g.padPressed();
  pads = [{ buttons: [{ pressed: false }] }]; const free = g.padPressed();
  pads = [{ buttons: [{ pressed: true }] }]; const again = g.padPressed();
  check('a controller button skips only once it has been let go and pressed again', !held && !free && again);
  // a failure inside the film ends it and gives the flight back
  const H = new Flight({}), kept = keep(H), h = new Takeoff();
  let why = ''; h.onEnd = w => { why = w; };
  h.start({ flight: H, base, wheels: W }); h.step(dt); h.step(dt);
  const quiet = console.error; console.error = () => {};
  h.plan.at = () => { throw new Error('made to fail'); };
  h.step(dt);
  console.error = quiet;
  check('an error in the film ends it and the flight is as it was', !h.on && why === 'error' && same(kept, keep(H)) === '' && H.gear === 0);
}

console.log(`${passes} PASS, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
