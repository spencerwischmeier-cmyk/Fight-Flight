// What stands behind the title (src/hangar-visit.js), in the real world: the real scenery, sky and flight behind stand-ins for the graphics chip, every
// visit's every picture with four aircraft: is there one, does the camera keep out of the ground, is the aircraft in the picture and between the name and the
// buttons, does it fly clear of the land, where is the sun; and everything given back as a flight begins.
// usage: node tools/hangarvisittest.node.mjs [say]      (about twenty seconds; ALL=1: all twenty aircraft behind the title and the main menu)
import * as THREE from 'three';
globalThis.window ??= globalThis; globalThis.location ??= { search: '' };
const { game, emit } = await import('../src/game.js'), { Atmosphere } = await import('../src/atmosphere.js'), { World } = await import('../src/world.js'), { Flight } = await import('../src/flight.js');
const { buildAircraft, wantShape } = await import('../src/aircraft/index.js');
const chip = new Proxy({}, { get: (_, k) => (k === 'capabilities' ? { maxTextureSize: 4096, getMaxAnisotropy: () => 1 } : () => null) }), u = value => ({ value });
const atmo = new Atmosphere({ sunElevationDeg: 1.4, sunAzimuthDeg: 20, mieScale: 1.6 }), world = new World(chip, atmo, { shapeSize: 4 }), scene = new THREE.Scene();
scene.environment = {}; world.shapeData.fill(200); world.cloudsOn = false; world.resize(320, 180); world.backdrop = { parent: 1 };
const store = new Map(), flight = new Flight(), jet = { scene, studio: false, inputs: { gearNow(v) { this.gear = v; } }, far: { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2(320, 180)) }, skyChanged() { return scene.environment = { userData: {}, dispose() {} }; } };
globalThis.document ??= { body: { classList: { contains: () => true } }, getElementById: () => null };
const ship = { on: false, pos: new THREE.Vector3(), heading: 0, *ahead() {}, place(o) { this.on = true; this.pos.set(o.x, 0, o.z); this.heading = o.heading; this.speed = o.speed; return this; }, remove() { this.on = false; } };
Object.assign(game, { renderer: chip, world, atmo, jet, flight, carrier: ship, ahead: { want: () => true, ready: () => true }, params: new URLSearchParams('visit=1'), started: false, paused: false, mode: 'free', store: { get: (k, d) => store.get(k) ?? d, set: (k, v) => store.set(k, v) }, combat: { enemies: [], friends: [] } });
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; if (!ok || process.argv[2]) console.log(ok ? 'PASS' : 'FAIL', name, more); };
(await import('../src/scenery.js')).install(); const S = game.scenery;
const { installVisit, VISITS, nearer, wayOf } = await import('../src/hangar-visit.js'), { PARKED, STANDING } = await import('../src/base-crew.js'), { stance } = await import('../src/takeoff.js');
let hangar = false; const veil = { hidden: true, style: {} }, place = { textContent: '' }, V = installVisit({ up: () => hangar, veil, place }), cam = new THREE.PerspectiveCamera(50, 844 / 390, 1, 80000);
check('the visits are counted, so that the next is another', store.get('visits') === '1');
const home = S.homeSky, start = flight.pos.clone(), p = new THREE.Vector3(), H = (x, z) => S.heightAt(x, z);
const seen = {}; let calls = 0;
for (const id of ['sf26', 'lb09', 'qm88', 'bw52']) {
  await wantShape(id); jet.model = buildAircraft(id); check(`${id} has wheels`, stance(jet.model.anchors.gear) !== null, JSON.stringify(jet.model.size));
  for (let v = 0; v < VISITS.length; v++) for (let s = 0; s < VISITS[v].shots.length; s++) {
    const name = `${id} ${VISITS[v].sky} ${s} ${VISITS[v].shots[s].kind}`; V.show(v, s); V.step(0.001);
    const got = V.now?.s === VISITS[v].shots[s]; check(name + ': there is such a picture', got); if (!got) continue;
    let low = 1e9, clear = 1e9, wide = 0, top = -9, bottom = 9, sun = [], big = 0, swing = 0, was = null;
    for (let t = 0; t < 33; t += 0.1) {
      V.step(0.1); emit('camera', cam, 0.1); if (V.now?.s !== VISITS[v].shots[s]) { check(name + ': stays', false, t.toFixed(1)); break; }
      { const d = cam.getWorldDirection(p), a = wayOf(d.x, d.z); if (was !== null) swing = Math.max(swing, Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) * 573); was = a; }
      const g = V.now.stands ? V.now.ground : Math.max(0, H(cam.position.x, cam.position.z)); low = Math.min(low, cam.position.y - g);
      if (!V.now.stands) clear = Math.min(clear, flight.pos.y - Math.max(0, H(flight.pos.x, flight.pos.z)));
      p.copy(flight.pos).project(cam); top = Math.max(top, p.y); bottom = Math.min(bottom, p.y); wide = Math.max(wide, Math.abs(p.x));
      if (t < 0.05 || t > 32.85) { const d = cam.getWorldDirection(new THREE.Vector3()), a = wayOf(d.x, d.z) - wayOf(atmo.sunDir.x, atmo.sunDir.z); sun.push(Math.round(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 57.3)); }
      for (const sx of [-1, 1]) { p.set(sx * jet.model.size.span / 2, 0, 0).applyQuaternion(flight.quat).add(flight.pos).project(cam); big = Math.max(big, Math.abs(p.x)); } for (const sz of [-1, 1]) { p.set(0, 0, sz * jet.model.size.length / 2).applyQuaternion(flight.quat).add(flight.pos).project(cam); big = Math.max(big, Math.abs(p.x)); }
    }
    check(name, low > 1 && clear > 25 && wide < 0.1 && top < 0.35 && bottom > 0.05 && big < 0.75 && big > 0.2 && swing < 6 && S.sky === VISITS[v].sky, `camera ${low.toFixed(1)} m up, aircraft ${clear > 1e8 ? 'on its wheels' : clear.toFixed(0) + ' m over what is under it'}, at ${bottom.toFixed(2)} to ${top.toFixed(2)}, half as wide as ${big.toFixed(2)}, the sun ${sun.join(' to ')} degrees round, lens ${cam.fov.toFixed(0)}, turning ${swing.toFixed(1)} degrees a second at most`);
    if (V.now.s.kind === 'apron') { const b = S.base, c = Math.cos(b.heading), q = Math.sin(b.heading), x = V.now.x - b.x, z = V.now.z - b.z, uu = x * c + z * q, vv = z * c - x * q, R = Math.max(jet.model.size.span, jet.model.size.length) / 2;
      const near = Math.min(...PARKED.filter(k => !k[5]).map(k => Math.hypot(k[1] - uu, k[2] - vv)), ...STANDING.filter(k => !k[4]).map(k => Math.hypot(k[1] - uu, k[2] - vv))); check(name + ': stands clear of the others, on the concrete', near > R + 10 && Math.abs(H(V.now.x, V.now.z) - V.now.ground) < 0.6, `u ${uu.toFixed(0)} v ${vv.toFixed(0)}, ${near.toFixed(0)} m; ground ${H(V.now.x, V.now.z).toFixed(1)}, ${V.now.ground}`); }
  }
}
// a phone held upright: still in the picture, and not lost in it
{ const tall = new THREE.PerspectiveCamera(50, 390 / 844, 1, 80000), off = []; await wantShape('sf26'); jet.model = buildAircraft('sf26');
  for (let v = 0; v < VISITS.length; v++) for (let s = 0; s < VISITS[v].shots.length; s++) { V.show(v, s); V.step(0.001); let big = 0; for (let t = 0; t < 33; t += 0.5) { V.step(0.1); emit('camera', tall, 0.1); for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { p.set(x * jet.model.size.span / 2, 0, z * jet.model.size.length / 2).applyQuaternion(flight.quat).add(flight.pos).project(tall); big = Math.max(big, Math.abs(p.x)); } } if (big > 0.98 || big < 0.25) off.push(`${VISITS[v].sky} ${s} ${big.toFixed(2)}`); }
  check('held upright he is in every picture', !off.length, off.join(', ')); }
// the pictures take turns, through the dark; the hangar takes the aircraft; a flight begins as it would have
V.show(0, 0); let dips = 0, was = null, dark = false; for (let t = 0; t < 110; t += 0.05) { V.step(0.05); if (V.now?.s !== was) { was = V.now?.s; dips++; } if (!veil.hidden && +veil.style.opacity > 0.99) dark = true; }
check('the pictures of a visit take turns, with a dip to dark between', dips === 4 && dark, `${dips}`);
hangar = true; const named = place.textContent; check('the hangar opens: the aircraft is given back', V.step(0.02) === false && named.length > 8 && !place.textContent && !V.now && flight.pos.distanceTo(start) < 1 && veil.hidden && !ship.on); hangar = false; check('and it shuts: there again', V.step(0.02) === true && !!V.now);
V.show(0, 1); V.step(0.02); ship.on = false; V.step(0.02); check('the ship put away by somebody else is put back under him', V.now?.s.kind !== 'deck' || ship.on, V.now?.s.kind);
V.leave({ mode: 'free' }); check('free flight begins where, and under the sky, it would have', flight.pos.distanceTo(start) < 1 && S.sky === home && !ship.on && flight.gear !== 1, `${S.sky}`);
V.show(1, 0); V.step(0.02); S.setSky('storm'); V.leave({ mode: 'mission' }); check('a mission keeps the sky it asked for', S.sky === 'storm' && flight.pos.distanceTo(start) < 1);
S.setSky(home); emit('end'); check('and after a flight the title has its picture back', V.step(0.02) === true && !!V.now);
emit('sky:home', 'noon'); V.step(0.02); check('another sky chosen in Settings: the visit that has it', V.visit.sky === 'noon' && !!V.now); emit('sky:home', 'storm'); check('one that no visit has: the plain drift under it', V.step(0.02) === false && !V.now && veil.hidden);
// (round 27) with the page there: the whole aircraft stands in the room that the words of the title and of the main menu leave it, on his phone both ways up, and he is large there
{ const R = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }), W0 = [globalThis.innerWidth, globalThis.innerHeight], off = [], small = []; let page = 'front', box = {};
  const el = id => ({ get hidden() { return page !== id; }, classList: { contains: () => false } }), D0 = globalThis.document; globalThis.document.getElementById = id => (id === 'front' || id === 'start' ? el(id) : null); globalThis.document.querySelector = q => (box[q] ? { getBoundingClientRect: () => box[q] } : null);
  for (const [W, Hh, boxes] of [[852, 393, { '#front .mark': R(170, 228, 682, 305), '#start .go': R(59, 71, 374, 352), '#start .quiet': R(420, 328, 793, 372), '#flown': R(640, 20, 793, 122) }], [393, 852, { '#front .mark': R(30, 484, 363, 708), '#start .go': R(16, 476, 377, 766), '#start .quiet': R(40, 774, 350, 818), '#flown': R(90, 150, 300, 243) }]]) {
    globalThis.innerWidth = W; globalThis.innerHeight = Hh; box = boxes; const eye = new THREE.PerspectiveCamera(50, W / Hh, 1, 80000);
    for (const id of process.env.ALL ? (await import('../src/airframes.js')).AIRFRAMES.map(a => a.id) : ['sf26', 'lb09', 'qm88', 'bw52']) { await wantShape(id); jet.model = buildAircraft(id); for (page of ['front', 'start']) for (let v = 0; v < VISITS.length; v++) for (let q = 0; q < VISITS[v].shots.length; q++) {
      V.show(v, q); V.step(0.001); const free = page === 'front' ? [0, 0, W, box['#front .mark'].top] : W > Hh ? [374, 0, W, 328] : [0, 243, W, 476]; let out = 0, big = 0;
      for (let t = 0; t < 33; t += 1) { V.step(t ? 1 : 0.02); emit('camera', eye, 0.5); if (V.now?.s !== VISITS[v].shots[q]) break; let x0 = 9e9, x1 = -9e9;
        for (const [x, z] of [[-1, 0.34], [1, 0.34], [0, -1], [0, 1]]) { p.set(x * jet.model.size.span / 2, 0, z * jet.model.size.length / 2).applyQuaternion(flight.quat).add(flight.pos).project(eye); const X = (p.x + 1) / 2 * W, Y = (1 - p.y) / 2 * Hh; x0 = Math.min(x0, X); x1 = Math.max(x1, X); out = Math.max(out, free[0] - X, X - free[2], free[1] - Y, Y - free[3]); }
        big = Math.max(big, (x1 - x0) / (free[2] - free[0])); }
      if (out > 3) off.push(`${id} ${page} ${W} ${VISITS[v].sky} ${q}: ${out.toFixed(0)}`); if (big < 0.3) small.push(`${id} ${page} ${W} ${VISITS[v].sky} ${q}: ${big.toFixed(2)}`); } } }
  check('on the title and the main menu the whole aircraft stands clear of the words, both ways up', !off.length, `${off.length}: ${off.slice(0, 8).join(', ')}`); check('and is never lost there', !small.length, `${small.length}: ${small.slice(0, 8).join(', ')}`); [globalThis.innerWidth, globalThis.innerHeight] = W0; }
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
