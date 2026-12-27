// What flying does to the eye, the ear and the hands, checked in plain Node: the camera rig (src/flight.js) under
// thrust, braking and G, the pilot's head in the cockpit view, the engine's voice for each aircraft (src/audio.js)
// and the controller's rumble (src/haptics.js) with a stand-in controller. The flight model itself is checked by
// tools/flighttest.mjs; the flight display by tools/hudtest.node.mjs.
// usage: node tools/feeltest.node.mjs
import * as THREE from 'three';

globalThis.document = { addEventListener() {}, hidden: false };
let pads = [];
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true, writable: true });
const { Flight, CameraRig, sizeScale, FIRST_SIZE } = await import('../src/flight.js');
const { EYE } = await import('../src/jet-shape.js');
const { Haptics } = await import('../src/haptics.js');
const { Sound } = await import('../src/audio.js');
const { AIRFRAMES } = await import('../src/airframes.js');

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const DEG = Math.PI / 180, dt = 1 / 60;
const base = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
const rigged = (mode, o = {}) => {
  const flight = new Flight({ pitch: 0 }); Object.assign(flight, o); flight._sync();
  const camera = new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000), rig = new CameraRig(camera);
  rig.mode = mode;
  const run = (secs, input = {}, each) => { for (let i = 0; i < secs * 60; i++) { const inp = { ...base, ...input }; flight.update(dt, inp); rig.update(dt, flight, inp, 844 / 390); each?.(i * dt); } };
  return { flight, camera, rig, run, back: () => camera.position.distanceTo(flight.pos) };
};

// ---- the chase camera: pushed back and widened under thrust, pulled in under braking
{
  const a = rigged('chase'); a.run(2); const rest = a.back(), restFov = a.camera.fov;
  let far = 0, wide = 0; a.run(1.5, { boost: 1 }, () => { far = Math.max(far, a.back()); wide = Math.max(wide, a.camera.fov); });
  a.run(8, { boost: 1 }); const steady = a.back();
  const b = rigged('chase'); b.run(2); let near = 1e9, narrow = 1e9; b.run(1.5, { brake: 1 }, () => { near = Math.min(near, b.back()); narrow = Math.min(narrow, b.camera.fov); });
  check('chase view: thrust pushes the camera back and widens the view, most in the first kick of it', far > rest + 6 && wide > restFov + 5 && steady > rest + 4 && steady < far - 1.5, `${rest.toFixed(1)} m at cruise, ${far.toFixed(1)} at the kick, ${steady.toFixed(1)} flat out; ${restFov.toFixed(0)} to ${wide.toFixed(0)} degrees`);
  check('...and braking pulls it in and narrows it', near < rest - 2.5 && narrow < restFov - 1.5, `${near.toFixed(1)} m, ${narrow.toFixed(0)} degrees`);
}
// ---- the harder the pull, the further the camera is left behind; buffet and the sea shake it
{
  // (two cameras on the same jet through the same high-G turn: one is told the G, the other that it is always 1)
  const r = rigged('chase', { speed: 420 }), blind = new CameraRig(new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000)), noG = Object.create(r.flight, { g: { value: 1 } });
  blind.mode = 'chase'; r.run(1); blind.update(dt, noG, base, 844 / 390);
  // (looked at two seconds in, once the roll into the turn is over and the pull is steady)
  r.run(2, { x: 1, y: 0.3, boost: 1, brake: 1, highG: true }, () => { blind.update(dt, noG, base, 844 / 390); });
  const withG = r.rig.q.angleTo(r.flight.quat), without = blind.q.angleTo(r.flight.quat);
  check('the harder the pull, the further the chase camera is left behind', withG > without * 1.25 && withG < 40 * DEG, `${(without / DEG).toFixed(1)} degrees behind if it took no notice of G, ${(withG / DEG).toFixed(1)} as it is`);
  const wobble = (o, input, feel = 1) => { const r = rigged('chase', o); r.rig.feel = feel; r.run(1.5, input); const q = r.camera.quaternion.clone(); let w = 0; r.run(0.5, input, () => { w = Math.max(w, q.angleTo(r.camera.quaternion)); q.copy(r.camera.quaternion); }); return w / DEG; };
  const calm = wobble({}, {}), low = (() => { const r = rigged('chase', { speed: 430 }); r.flight.pos.y = 60; r.run(1, { boost: 1 }); const q = r.camera.quaternion.clone(); let w = 0; r.run(0.5, { boost: 1 }, () => { w = Math.max(w, q.angleTo(r.camera.quaternion)); q.copy(r.camera.quaternion); }); return w / DEG; })();
  const high = (() => { const r = rigged('chase', { speed: 430 }); r.flight.pos.y = 3000; r.run(1, { boost: 1 }); const q = r.camera.quaternion.clone(); let w = 0; r.run(0.5, { boost: 1 }, () => { w = Math.max(w, q.angleTo(r.camera.quaternion)); q.copy(r.camera.quaternion); }); return w / DEG; })();
  check('flying level at cruise the picture is steady; low over the sea at speed it rattles', calm < 0.01 && low > high * 1.5, `${calm.toFixed(3)} degrees a frame at cruise, ${high.toFixed(3)} fast and high, ${low.toFixed(3)} fast and low`);
}
// ---- the cockpit view: the eye is the aircraft's own, and G presses the head down
{
  const a = rigged('cockpit'); a.run(1);
  const at = a.camera.position.clone().sub(a.flight.pos).applyQuaternion(a.flight.quat.clone().invert());
  check('cockpit view: flying level the eye is at the first jet\'s eye point', at.distanceTo(EYE) < 0.01, at.toArray().map(v => v.toFixed(2)).join(' '));
  const eye = new THREE.Vector3(0, 1.4, -2.2); a.rig.eye = eye; a.run(0.2);
  const at2 = a.camera.position.clone().sub(a.flight.pos).applyQuaternion(a.flight.quat.clone().invert());
  check('...and at another aircraft\'s when the rig is given one', at2.distanceTo(eye) < 0.01, at2.toArray().map(v => v.toFixed(2)).join(' '));
  a.rig.eye = null;
  let down = 0; a.flight.assist = false; a.run(1.5, { y: 1 }, () => { down = Math.min(down, a.rig.headY); });
  a.run(2, {}); const back = a.rig.headY;
  // (afterwards the jet is still climbing, at less than 1 G, so the head rests a few millimetres high, not at nought)
  check('a hard pull presses the pilot\'s head down, a few centimetres, and it comes back', down < -0.04 && down >= -0.0851 && Math.abs(back) < 0.012, `${(down * 100).toFixed(1)} cm down, ${(back * 100).toFixed(2)} cm after`);
  const b = rigged('cockpit'); b.run(1.5, { x: 1 }); const side = b.rig.headX; const c = rigged('cockpit'); c.run(1.5, { x: -1 });
  check('a flat turn leans the head aside, one way for each turn', Math.abs(side) > 0.008 && Math.abs(side) <= 0.0501 && Math.sign(c.rig.headX) === -Math.sign(side), `${(side * 100).toFixed(1)} cm and ${(c.rig.headX * 100).toFixed(1)} cm`);
  const still = rigged('cockpit'); still.rig.feel = 0; still.flight.assist = false; still.run(1.5, { y: 1 });
  check('rig.feel = 0 turns the head movement off', Math.abs(still.rig.headY) < 1e-9 && Math.abs(still.rig.headX) < 1e-9);
}
// ---- "Shake and darkening" (rig.feel): Off is the camera exactly as it was before round 4; Less is half of Full
{
  const A = 844 / 390, legs = [[1.5, {}], [2, { boost: 1 }], [1.5, { x: 1, y: 0.4, boost: 1, brake: 1, highG: true }], [1.5, { brake: 1 }], [1.2, { y: 1 }], [3, { brake: 1, y: 0.3 }]];
  const r = rigged('chase'); r.rig.feel = 0; r.flight.pos.y = 90;          // (low, fast, then a stall: everything that shakes the camera at Full)
  const twin = new CameraRig(new THREE.PerspectiveCamera(60, A, 0.5, 60000)); twin.mode = 'chase'; twin.feel = 0; twin.time = 0.37;
  const ref = new THREE.Quaternion(); let first = true, offDist = 0, offFov = 0, offTurn = 0, offShake = 0, stalled = false;
  for (const [secs, input] of legs) r.run(secs, input, () => {
    const f = r.flight, inp = { ...base, ...input };
    // the camera of before: 29 m back and 8 more with the throttle, 50 degrees and 10 more, following at 4.6 a second
    if (first) { ref.copy(f.quat); first = false; }
    ref.slerp(f.quat, 1 - Math.exp(-dt * 4.6));
    twin.update(dt, f, inp, A);
    offDist = Math.max(offDist, Math.abs(r.back() - Math.hypot(5.4, 29 + 8 * f.boost)));
    offFov = Math.max(offFov, Math.abs(r.camera.fov - (50 + 10 * f.boost)));
    offTurn = Math.max(offTurn, r.rig.q.angleTo(ref));
    offShake = Math.max(offShake, twin.camera.quaternion.angleTo(r.camera.quaternion));      // (two cameras at different moments of any shake would differ)
    stalled ||= f.stalled;
  });
  check('Off: the chase camera is exactly the one from before this round (distance, width, how it follows), and nothing shakes it, low and fast, in a high-G turn or stalled',
    // (an angle between two attitudes is only good to about a ten-millionth of a radian)
    offDist < 1e-9 && offFov < 1e-9 && offTurn < 1e-6 && offShake < 1e-6 && stalled, `off by ${offDist.toExponential(1)} m, ${offFov.toExponential(1)} degrees, ${offTurn.toExponential(1)} and ${offShake.toExponential(1)} radians`);
  const seat = rigged('cockpit'); seat.rig.feel = 0; seat.flight.assist = false; let offEye = 0, offSeatFov = 0;
  for (const [secs, input] of [[1, { boost: 1 }], [1.5, { y: 1, boost: 1 }], [1, { x: 1, brake: 1 }]]) seat.run(secs, input, () => {
    const at = seat.camera.position.clone().sub(seat.flight.pos).applyQuaternion(seat.flight.quat.clone().invert());
    offEye = Math.max(offEye, at.distanceTo(EYE)); offSeatFov = Math.max(offSeatFov, Math.abs(seat.camera.fov - (56 + 3 * seat.flight.boost)));
  });
  check('Off, from the seat: the eye stays exactly at the eye point through a hard pull, and the view is as wide as before', offEye < 1e-6 && offSeatFov < 1e-9 && seat.rig.headX === 0 && seat.rig.headY === 0, `eye off by ${offEye.toExponential(1)} m`);
  const k0 = rigged('chase'); k0.rig.feel = 0; k0.rig.knock(0.02); const none = k0.rig.shake; k0.rig.hit(0.03);
  const k5 = rigged('chase'); k5.rig.feel = 0.5; k5.rig.knock(0.02);
  const k1 = rigged('chase'); k1.rig.knock(0.02);
  check('Off: no knocks from the gun, a missile or an explosion, but a hit still shakes the camera as it always did; Less: half', none === 0 && k0.rig.shake === 0.03 && k5.rig.shake === 0.01 && k1.rig.shake === 0.02);
  const head = feel => { const h = rigged('cockpit'); h.rig.feel = feel; h.flight.assist = false; let low = 0; h.run(1.5, { y: 1 }, () => { low = Math.min(low, h.rig.headY); }); return low; };
  const kick = feel => { const c = rigged('chase'); c.rig.feel = feel; c.run(2); let far = 0; c.run(1.5, { boost: 1 }, () => { far = Math.max(far, c.back()); }); return far; };
  check('Less: the head moves half as far, and the kick of the afterburner is between Off and Full', Math.abs(head(0.5) / head(1) - 0.5) < 0.03 && kick(0.5) > kick(0) + 0.5 && kick(0.5) < kick(1) - 0.5, `head ${(head(0.5) * 100).toFixed(1)} against ${(head(1) * 100).toFixed(1)} cm; camera ${kick(0).toFixed(1)}, ${kick(0.5).toFixed(1)}, ${kick(1).toFixed(1)} m back at most`);
}
// ---- the chase camera sits back by the size of the aircraft; the first jet's own numbers change nothing
{
  const cam = () => new THREE.PerspectiveCamera(60, 844 / 390, 0.5, 60000);
  const small = sizeScale({ span: 9.8, length: 12.4, height: 3.9 }, FIRST_SIZE), big = sizeScale({ span: 14, length: 21, height: 5.2 }, FIRST_SIZE);
  check('the first jet, and anything missing or silly, gives exactly 1', sizeScale(FIRST_SIZE, FIRST_SIZE) === 1 && sizeScale({ span: 13.4, length: 18.7 }, { span: 13.4, length: 18.7 }) === 1 && sizeScale({ span: 11.03, length: 16.2 }, { span: 11.03, length: 16.2, height: 4 }) === 1
    && sizeScale(null, FIRST_SIZE) === 1 && sizeScale(undefined, undefined) === 1 && sizeScale({ span: 'wide', length: 12 }, FIRST_SIZE) === 1 && sizeScale({ span: 12, length: -3 }, FIRST_SIZE) === 1 && sizeScale({ span: 12, length: 14 }, null) === 1 && new CameraRig(cam()).size === 1);
  check('the smallest aircraft is followed from closer, the biggest from further back', small > 0.7 && small < 0.85 && big > 1.03 && big < 1.15 && sizeScale({ span: 90, length: 150 }, FIRST_SIZE) === 1.5 && sizeScale({ span: 2, length: 3 }, FIRST_SIZE) === 0.5, `${small.toFixed(3)} for 9.8 x 12.4 m, ${big.toFixed(3)} for 14 x 21 m`);
  const back = (size, mode, input = {}) => { const r = rigged(mode); if (size != null) r.rig.size = size; r.run(3, input); return r.back(); };
  check('with the first jet\'s 1 the camera is exactly where it was, at cruise and flat out, chase and close', back(1, 'chase') === back(null, 'chase') && back(1, 'chase', { boost: 1 }) === back(null, 'chase', { boost: 1 }) && back(1, 'close') === back(null, 'close') && Math.abs(back(null, 'chase') - Math.hypot(5.4, 29)) < 0.05,
    `${back(1, 'chase').toFixed(2)} m at cruise`);
  check('and the others in proportion: chase, close and the title screen\'s circling view', Math.abs(back(small, 'chase') / back(1, 'chase') - small) < 1e-9 && Math.abs(back(big, 'close', { boost: 1 }) / back(1, 'close', { boost: 1 }) - big) < 1e-9 && back(big, 'orbit') > back(1, 'orbit') + 0.5,
    `${back(small, 'chase').toFixed(1)} m for the smallest, ${back(big, 'chase').toFixed(1)} m for the biggest`);
  // (how big it looks: the mean of its span and length over how far back the camera is)
  const looks = (span, length, size) => Math.sqrt(span * length) / back(size, 'chase');
  check('a small aircraft still looks a little smaller in the picture, a big one a little bigger', looks(9.8, 12.4, small) < looks(13.4, 18.7, 1) * 0.95 && looks(14, 21, big) > looks(13.4, 18.7, 1) * 1.01,
    `${(looks(9.8, 12.4, small) / looks(13.4, 18.7, 1)).toFixed(2)} and ${(looks(14, 21, big) / looks(13.4, 18.7, 1)).toFixed(2)} of the first jet's size on screen`);
  const eyeAt = size => { const r = rigged('cockpit'); r.rig.size = size; r.run(1); return r.camera.position.clone().sub(r.flight.pos).applyQuaternion(r.flight.quat.clone().invert()).distanceTo(EYE); };
  check('the cockpit view takes no notice of it', eyeAt(small) < 0.01 && eyeAt(big) < 0.01);
}
// ---- the engine's voice: each aircraft has its own
{
  const s = new Sound({ store: { get: (k, d) => d, set() {} } });
  const first = { ...s.voice };
  s.setEngine({ engines: 2, fly: { top: 1, thrust: 1, turn: 1, roll: 1 } }); const one = { ...s.voice };
  s.setEngine({ engines: 1, fly: { mass: 0.8, thrust: 0.9 } }); const small = { ...s.voice };
  s.setEngine({ engines: 2, fly: { mass: 1.3, thrust: 1.2 } }); const big = { ...s.voice };
  s.setEngine(null); const none = { ...s.voice };
  s.setEngine({ engines: 'three', fly: { mass: 'heavy', thrust: -4 } }); const silly = { ...s.voice };
  const same = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
  check('the first jet keeps the voice it had, and so does anything that makes no sense', same(first, one) && same(first, none) && same(first, silly), JSON.stringify(first));
  check('one small engine sings higher and thinner; two big ones lower, with more roar and a harder afterburner', small.pitch > one.pitch * 1.2 && small.body < one.body && small.beat === 2 && big.pitch < one.pitch * 0.85 && big.body > one.body && big.rough > one.rough * 1.1 && big.beat !== one.beat,
    `pitch ${small.pitch.toFixed(2)} / ${one.pitch.toFixed(2)} / ${big.pitch.toFixed(2)}, body ${small.body.toFixed(2)} / ${one.body.toFixed(2)} / ${big.body.toFixed(2)}`);
  const voices = AIRFRAMES.map(a => { s.setEngine({ engines: a.engines ?? 2, fly: a.fly }); return [a.short ?? a.id, s.voice.pitch.toFixed(2), s.voice.rough.toFixed(2)].join(' '); });
  check('every aircraft in the table gets a voice with sensible numbers', AIRFRAMES.every(a => { s.setEngine({ engines: a.engines ?? 2, fly: a.fly }); return Object.values(s.voice).every(v => Number.isFinite(v) && v > 0.2 && v < 6); }), voices.join(', '));
}
// ---- rumble: silent with nothing to rumble, and the right things felt with a controller that can
{
  const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v; } };
  const h = new Haptics({ store });
  const flight = { boost: 0, spool: 0, buffet: 0, low: 0 }, s = { flight, firing: false, dead: false };
  const step = secs => { for (let i = 0; i < secs * 60; i++) h.update(dt, s); };
  pads = [null, null]; step(1); h.pulse(1, 1, 200);
  check('no controller: nothing is sent, nothing breaks', h.can === false && h.sent === 0);
  pads = [{ connected: true, buttons: [], axes: [] }]; step(0.5); h.pulse(1, 1, 200);
  check('a controller with no rumble motors: the same', h.can === false && h.sent === 0);
  const got = [];
  const pad = { connected: true, vibrationActuator: { type: 'dual-rumble', playEffect: (type, o) => { got.push([type, o.strongMagnitude, o.weakMagnitude, o.duration]); return Promise.resolve('complete'); }, reset: () => { got.push(['reset']); return Promise.resolve(); } } };
  pads = [null, pad];
  step(1);
  check('a controller that can: flying level at cruise it is still', h.can === true && got.length === 0);
  flight.boost = 1; flight.spool = 1; step(1); const burn = got[got.length - 1];
  check('the afterburner is a steady low rumble', got.length >= 8 && burn[0] === 'dual-rumble' && burn[1] > 0.1 && burn[1] < 0.3 && burn[2] > 0.15 && burn[2] < 0.35, JSON.stringify(burn));
  step(2.5); const held = got[got.length - 1]; check('held, it fades to a trace, so that a tap is felt through it; and it is all there again the next time', held[2] < burn[2] * 0.45 && held[2] > 0.03 && (flight.boost = 0, step(0.3), flight.boost = 1, step(0.3), got[got.length - 1][2] > burn[2] * 0.9), JSON.stringify(held));
  flight.boost = 0; flight.spool = 0; s.firing = true; step(0.5); const gun = got[got.length - 1]; s.firing = false;
  check('the gun is a quick buzz, mostly the small motor', gun[2] >= 0.7 && gun[1] > 0.2 && gun[1] < gun[2], JSON.stringify(gun));
  flight.buffet = 1; step(0.5); const shake = got[got.length - 1]; flight.buffet = 0;
  check('a stall shakes harder than the afterburner', shake[1] > burn[1] * 2, JSON.stringify(shake));
  step(0.5); const quiet = got[got.length - 1];
  check('and it stops when there is nothing to feel', quiet[0] === 'reset' && h.live === false, JSON.stringify(quiet));
  got.length = 0; h.pulse(1, 1, 320); step(0.2); const during = got[got.length - 1]; step(0.6); const after = got[got.length - 1];
  check('a hit is a hard knock, felt at once, that lasts as long as it was asked to and no longer', got[0][1] === 1 && got[0][3] === 320 && during[1] === 1 && after[0] === 'reset', JSON.stringify([got[0], during, after]));
  h.set(false); got.length = 0; flight.boost = 1; flight.spool = 1; step(1); h.pulse(1, 1, 200);
  check('switched off: nothing is sent, and the choice is kept on the device', got.length === 0 && kept.rumble === '0' && new Haptics({ store }).on === false);
  h.set(true); step(0.3);
  check('switched back on: it rumbles again', got.length > 0 && kept.rumble === '1');
  s.dead = true; got.length = 0; step(0.5);
  check('a jet that has been shot down is still', got.every(g => g[0] === 'reset'), JSON.stringify(got));
  pads = [{ connected: true, vibrationActuator: { playEffect: () => { throw new Error('no'); } } }]; s.dead = false;
  let threw = false; try { step(0.5); h.pulse(1, 1, 100); h.stop(); } catch (e) { threw = true; }
  check('a controller that refuses is put up with quietly', threw === false);
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
