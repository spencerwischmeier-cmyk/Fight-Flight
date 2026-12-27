// The view from the seat (src/cockpit.js), in plain Node: a made-up cockpit of the kind docs/AIRCRAFT.md describes
// (a tub of a few boxes, one screen, four dials, no head-up glass, a stick and a throttle) is put up, flown and
// taken down again, and the flat display is asked for its gunsight ring. No browser: the canvases are stand-ins.
// usage: node tools/seattest.node.mjs
import * as THREE from 'three';

globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const drawn = [];
const pen = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { drawn.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen() }) };
const { Cockpit, madeUpSeat, needleAngle, powerOf, PANE, DIALS } = await import('../src/cockpit.js');
const { Hud } = await import('../src/hud.js');
const { EYE } = await import('../src/jet-shape.js');
const { cockpitFor } = await import('../src/aircraft/index.js');

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const DEG = Math.PI / 180, near = (a, b, e = 1e-3) => Math.abs(a - b) < e;

const cockpit = new Cockpit(m => m, new THREE.BufferGeometry());
const firstN = cockpit.first.length;
check('to begin with it is the first jet\'s inside, with its head-up glass', cockpit.seat === null && cockpit.pane === PANE && cockpit.sight === false && cockpit.first.every(m => m.visible));

// ---- another aircraft's eye, and a made-up cockpit round it
const eye = new THREE.Vector3(0, 1.1, -3.2), seat = madeUpSeat(eye);
cockpit.setSeat(seat, eye);
const meshes = []; cockpit.own.traverse(o => { if (o.isMesh) meshes.push(o); });
check('the first jet\'s inside is hidden and nothing is carried', cockpit.first.every(m => !m.visible) && cockpit.group.position.length() === 0);
const tub = meshes.find(m => m.geometry === seat.tub);
check('the tub is drawn in its own vertex colours, matt, and takes shadows', !!tub && tub.material.vertexColors === true && tub.material.roughness > 0.8 && tub.receiveShadow && tub.castShadow);
check('the one screen it gave is the radar, on the corners given', meshes.filter(m => m.material === cockpit.mats.screens[0]).length === 1 && meshes.filter(m => m.material === cockpit.mats.screens[2]).length === 0);
{ const q = meshes.find(m => m.material === cockpit.mats.screens[0]).geometry.attributes, c = seat.screens.radar;
  check('...its picture the right way up (bottom left first)', near(q.position.getX(0), c[0][0]) && near(q.position.getY(0), c[0][1]) && q.uv.getX(0) === 0 && q.uv.getY(0) === 0 && near(q.position.getY(2), c[2][1]) && q.uv.getY(2) === 1); }
check('four dials: three faces with needles and the horizon cut round', cockpit.needles.length === 4 && meshes.filter(m => m.material === cockpit.mats.ball && m.material.map === cockpit.mats.screens[1].map && m.geometry.type === 'CircleGeometry').length === 1, `${cockpit.needles.length} needles`);
check('screens nothing shows are not drawn: radar and horizon only', cockpit.live.join() === 'true,true,false');
check('no glass: the flat display is asked for a gunsight ring', cockpit.pane === null && cockpit.sight === true);
check('the floodlight sits under this pilot\'s panel', near(cockpit.flood.position.z - eye.z, -5.5 - EYE.z) && near(cockpit.flood.position.y - eye.y, 0.38 - EYE.y));
{ // every dial's face looks back at the pilot, upright
  const holders = cockpit.own.children.filter(o => o.isGroup && o.scale.x < 0.2);
  const z = new THREE.Vector3(0, 0, 1).applyQuaternion(holders[0].quaternion), y = new THREE.Vector3(0, 1, 0).applyQuaternion(holders[0].quaternion);
  check('a dial faces along its normal with its top up, and is the size asked', holders.length === 4 && near(z.z, 1) && near(y.y, 1) && near(holders[0].scale.x, 0.055));
}

// ---- flown: the needles read the real aircraft
const flight = { speed: 250, pos: new THREE.Vector3(0, 3000, 0), g: 4, heading: -90 * DEG, bank: 0.3, pitch: 0.1, spool: 1, brake: 0, boost: 1, stickX: 0, stickY: 1, stalled: false };
const combat = { player: { ammo: 4, flares: 3, damage: 0 }, enemies: [], missiles: [], friends: [{ alive: true, pos: new THREE.Vector3(500, 3000, -900) }] };
drawn.length = 0; cockpit.tick = 0; cockpit.update(flight, combat);
const needle = (kind, short = false) => cockpit.needles.find(n => n.kind === kind && n.short === short).mesh.rotation.z;
check('speed: 486 knots is a little past the top of an 800 knot dial', near(needle('speed'), -(-150 + 300 * 486 / 800) * DEG, 0.01), `${(-needle('speed') / DEG).toFixed(1)} degrees clockwise`);
check('height: 9,843 ft, the long needle at 843 and the short one near 10', near(-needle('height') / (2 * Math.PI), 0.8425, 0.002) && near(-needle('height', true) / (2 * Math.PI), 0.98425, 0.002));
check('power: full afterburner is past 100 per cent', powerOf(flight) === 115 && near(needle('power'), -(-150 + 300 * 115 / 120) * DEG, 0.01));
check('power falls with the air brake out and sits near 70 cruising', powerOf({ spool: 0, brake: 0 }) === 70 && powerOf({ spool: 0, brake: 1 }) === 35);
check('G and the compass have dials too', near(needleAngle('g', { g: 4 }), 0) && near(needleAngle('compass', { heading: -90 * DEG }), 90 * DEG) && Object.keys(DIALS).length === 6);
check('the scope was redrawn with the friend on it, hollow', drawn.some(c => c[0] === 'strokeRect' && c[3] === 6 && c[4] === 6));
{ // the stick comes back with a pull; the throttle goes forward with power
  const tip = (lever, L) => lever.localToWorld(new THREE.Vector3(...L.top).sub(new THREE.Vector3(...L.base)));
  cockpit.group.updateMatrixWorld(true);
  const pulled = tip(cockpit.stick, seat.stick).z, fullT = tip(cockpit.throttle, seat.throttle).z;
  flight.stickY = 0; flight.stickX = 1; flight.spool = 0; cockpit.update(flight, combat); cockpit.group.updateMatrixWorld(true);
  const eased = tip(cockpit.stick, seat.stick), idleT = tip(cockpit.throttle, seat.throttle).z;
  check('pulling brings the stick\'s top back, rolling right leans it right', pulled > eased.z + 0.04 && eased.x > seat.stick.top[0] + 0.04, `${(pulled - eased.z).toFixed(3)} m back, ${(eased.x - seat.stick.top[0]).toFixed(3)} m right`);
  check('the throttle is further forward at full power', fullT < idleT - 0.02, `${(idleT - fullT).toFixed(3)} m`);
}

// ---- the flat display from this seat: a ring across the view, no ladder, no tapes
{
  const g = pen(), W = 844, H = 390, hud = new Hud({ clientWidth: W, clientHeight: H, width: W, height: H, getContext: () => g });
  hud.resize();
  const camera = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000);
  camera.position.set(0, 3000, 0); camera.lookAt(0, 3000, -1000); camera.updateMatrixWorld(true);
  const fl = { pos: new THREE.Vector3(0, 3000, 0), forward: new THREE.Vector3(0, 0, -1), path: new THREE.Vector3(0, -0.1, -1).normalize(), quat: new THREE.Quaternion(), heading: 0, pitch: 0, bank: 0, speed: 250, stalled: false, highG: 0 };
  const fight = { player: { dead: false, vel: new THREE.Vector3() }, enemies: [], friends: [], target: null, locked: false, lock: 0, targetHidden: false, aim: null, missiles: [], firing: false };
  hud.pane = cockpit.pane; hud.paneAt = cockpit.group.position; hud.sight = cockpit.sight;
  drawn.length = 0; hud.draw(fight, camera, fl, 1, true);
  const arcs = drawn.filter(c => c[0] === 'arc');
  check('from a seat with no glass: a gunsight ring on the nose', hud.ring === true && arcs.some(c => near(c[1], W / 2, 1) && near(c[2], H / 2, 1) && c[3] > 17), `${arcs.length} arcs`);
  check('...and no ladder, no flight-path marker, nothing on a glass', hud.rungs === 0 && hud.fpm === false && hud.glass === false);
  drawn.length = 0; hud.draw(fight, camera, fl, 1, false);
  check('outside the seat the ring is not drawn and the ladder is back', hud.ring === false && hud.rungs > 0);
  // with a glass given, the display goes on it and no ring is drawn
  const glassy = { ...madeUpSeat(eye), glass: { corners: [[-0.2, 0.95, -4.2], [0.2, 0.95, -4.2], [0.2, 1.3, -4.15], [-0.2, 1.3, -4.15]] } };
  cockpit.setSeat(glassy, eye);
  check('a cockpit that gives a glass: the flat display is handed its corners, no ring', cockpit.sight === false && cockpit.pane?.length === 4 && cockpit.pane[2].isVector3 && near(cockpit.pane[2].y, 1.3));
  camera.position.copy(eye).add(fl.pos); camera.lookAt(eye.x, eye.y + 3000, eye.z - 1000); camera.updateMatrixWorld(true);
  hud.pane = cockpit.pane; hud.paneAt = cockpit.group.position; hud.sight = cockpit.sight;
  drawn.length = 0; hud.draw(fight, camera, fl, 1, true);
  check('...and draws on that plate', hud.glass === true && hud.ring === false);
}

// ---- taken down again
const before = cockpit.own.children.length;
cockpit.setSeat(null, eye);
check('with none, the first jet\'s inside is back, carried to this eye, glass and all', before > 0 && cockpit.own.children.length === 0 && cockpit.needles.length === 0 && cockpit.first.length === firstN && cockpit.first.every(m => m.visible) && cockpit.pane === PANE && !cockpit.sight && near(cockpit.group.position.z, eye.z - EYE.z) && near(cockpit.flood.position.z, -5.5));
cockpit.fit('sf26', null);
const own = cockpitFor('sf26');
check('fit() takes what cockpitFor() gives (today: ' + (own ? 'a cockpit' : 'nothing, so the first jet\'s') + ')', cockpit.seat === own && cockpit.group.position.length() === 0 || (own && cockpit.seat === own));
cockpit.fit('no-such-aircraft', eye);
check('an aircraft nobody knows cannot break it', cockpit.own !== null);
cockpit.setSeat({ tub: null, dials: [{ kind: 'nonsense', centre: [0, 0, 0], radius: 0.05, normal: [0, 0, 1] }], screens: null, glass: null, stick: null, throttle: null }, eye);
check('a cockpit with pieces missing is put up without a fuss', cockpit.sight === true && cockpit.needles.length === 0);


// ---- round 8: the mends
{ const { gripSize, FLOOD_DAY, FLOOD_DARK } = await import('../src/cockpit.js');
  const ids = (await import('./ids.mjs')).IDS, { buildAircraft } = await import('../src/aircraft/index.js');
  const flight = { speed: 250, pos: new THREE.Vector3(0, 2000, 0), heading: 0, pitch: 0, bank: 0, g: 1, boost: 0, spool: 0, brake: 0, stickX: 0, stickY: 0, stalled: false };
  const combat = { enemies: [], missiles: [], friends: [], target: null, player: { ammo: 60, flares: 3, damage: 0 } };
  // every screen a cockpit shows is drawn on the first look after it goes up, whatever its turn in the round
  let late = [];
  for (const id of ids) {
    const E = buildAircraft(id).anchors.eye;
    cockpit.tick = 1;                                   // (no screen's own turn: 1 is neither a sixth frame nor the status screen's third of twelve)
    cockpit.fit(id, E);
    const v0 = cockpit.screens.map(s => s.tex.version);
    cockpit.update(flight, combat);
    const dv = cockpit.screens.map((s, i) => s.tex.version - v0[i]);
    if (!dv.every((d, i) => d === (cockpit.live[i] && i !== 1 ? 1 : 0)) || Math.abs(cockpit.look.uTilt.value.y - Math.sin(flight.bank)) > 1e-6) late.push(`${id} ${dv.join('')} of ${cockpit.live.map(Number).join('')}`);
    cockpit.update(flight, combat);
  }
  check('all the screens a cockpit shows are drawn on the first look after it goes up, and the horizon, which is never sent, is told how the aircraft lies', late.length === 0, late.join('; '));
  // (round 10) the pictures sent to the chip over twenty seconds: straight, a hard turn, a hard roll, straight again
  {
    const { Flight } = await import('../src/flight.js'), f = new Flight({ pitch: 0 }), sent = () => cockpit.screens.reduce((a, s) => a + s.tex.version, 0), inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0 };
    cockpit.fit('sf26', buildAircraft('sf26').anchors.eye); f.assist = false;
    let was = sent(), most = 0, easy = 0; const v0 = was, N = 1200;
    for (let i = 0; i < N; i++) { const t = i / 60; inp.x = t > 9 && t < 12 ? 1 : t > 5 && t < 5.4 ? 1 : 0; inp.y = t > 5.4 && t < 9 ? 1 : 0; f.update(1 / 60, inp); cockpit.update(f, combat); const n = sent(); if (i) most = Math.max(most, n - was); was = n; if (i === 299) easy = n - v0; }
    const all = (was - v0) / N; easy /= 300;
    check('the screens send well under a picture a frame, and in easy flight a quarter of one', all < 0.75 && easy < 0.35 && most <= 2, `${all.toFixed(2)} a frame over the whole, ${easy.toFixed(2)} in easy flight (it was 1.25), ${Math.round(all * 64)} KB and ${Math.round(easy * 64)} KB`);
  }
  // the flight display against each plate: the tapes' boxes and the heading's box stay inside it, seen from the eye
  const H = { fit: Hud.prototype.fit }, cut = [], D = 180 / Math.PI; let glasses = 0, fitted = 0;
  for (const id of ids) {
    const E = buildAircraft(id).anchors.eye; cockpit.fit(id, E);
    const P = cockpit.pane; if (!P) continue;
    glasses++;
    H.fit(P, cockpit.group.position, E);
    if (H._kx < 1 || H._ky < 1) fitted++;
    const ang = c => [Math.atan2(c.x - E.x, -(c.z - E.z)) * D, Math.atan2(c.y - E.y, Math.hypot(c.x - E.x, c.z - E.z)) * D];
    const half = Math.min(...P.map(c => Math.abs(ang(c)[0]))), top = Math.min(ang(P[2])[1], ang(P[3])[1]), w = 2 * half;      // (the boxes are sized by the plate's width)
    const left = 9.2 * H._kx + 0.095 * w, right = 8.9 * H._kx + 0.1225 * w, head = 9.3 * H._ky + 0.05 * w;
    if (left > half - 0.4 || right > half - 0.4 || head > top - 0.4) cut.push(`${id}: ${left.toFixed(1)}/${right.toFixed(1)} of ${half.toFixed(1)}, ${head.toFixed(1)} of ${top.toFixed(1)}`);
  }
  check('the flight display fits the plate in every cockpit that has one: tapes and heading inside its edges', glasses === ids.filter(id => cockpitFor(id)?.glass).length && glasses > 0 && cut.length === 0, `${glasses} plates, ${fitted} fitted; ${cut.join('; ')}`);
  H.fit(PANE, null, EYE);
  check('...and on the plate it was laid out for nothing moves', H._kx === 1 && H._ky === 1);
  // instrument lighting: faint by day, turned up under a dim sky, out when the view is not the seat's
  cockpit.light(true, [0.5, 0.55, 0.6], [14, 14, 13]); const day = cockpit.flood.intensity;
  cockpit.light(true, [0.3, 0.24, 0.2], [5, 3.5, 2]); const dusk = cockpit.flood.intensity;
  cockpit.light(true, [0.08, 0.1, 0.16], [1, 1, 1.1]); const night = cockpit.flood.intensity;
  cockpit.light(false, [0.08, 0.1, 0.16], [1, 1, 1.1]);
  check('instrument lighting: faint by day, turned up at dusk and at night, out from outside, never reaching past the tub', day === FLOOD_DAY && dusk === FLOOD_DARK && night === FLOOD_DARK && cockpit.flood.intensity === 0 && cockpit.flood.distance <= 1.2, `${day} ${dusk} ${night}`);
  // a lever's grip from the data
  const side = gripSize('stick', 0.15), centre = gripSize('stick', 0.4), heavy = gripSize('stick', 0.48), given = gripSize('stick', 0.4, 0.016);
  check('a grip takes its size from the data: small on a short side stick, thicker on a long one, as given when given', side[0] < centre[0] && centre[0] < heavy[0] && given[0] === 0.016 && side[1] <= 0.15 * 0.62 + 1e-9 && centre[1] >= 0.075 && gripSize('throttle', 0.12)[0] === 0.026, `${side} ${centre} ${heavy}`);
  cockpit.fit('sf26', buildAircraft('sf26').anchors.eye);
  check('...and in a real cockpit there is neither stick nor throttle, but somebody in the seat', !cockpit.stick && !cockpit.throttle && !!cockpit.crew);
}

console.log(fails ? `${fails} checks FAILED` : 'seat: all checks passed');
process.exit(fails ? 1 : 0);
