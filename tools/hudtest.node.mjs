// Draws the flat display (src/hud.js) in plain Node on a stand-in canvas that writes down what was drawn, and checks
// the parts that point at things: the small arrows for enemies out of sight, ships and ground sites on the radar,
// and the markers a mission asks for.
// usage: node tools/hudtest.node.mjs
import * as THREE from 'three';

globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const { Hud } = await import('../src/hud.js');

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };

// a stand-in canvas: every drawing call is written down as [name, ...numbers and words]
const log = [];
const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { log.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; } });
const W = 844, H = 390;
const hud = new Hud({ clientWidth: W, clientHeight: H, width: W, height: H, getContext: () => g });
hud.resize();

const camera = new THREE.PerspectiveCamera(60, W / H, 0.5, 60000);
camera.position.set(0, 2000, 0); camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
const flight = { pos: new THREE.Vector3(0, 2000, 0), forward: new THREE.Vector3(0, 0, -1), heading: 0, speed: 250, stalled: false, highG: 0 };
const jet = (x, y, z, more = {}) => ({ alive: true, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, 1), kind: 'fighter', ...more });
const fight = { player: { dead: false, vel: new THREE.Vector3() }, enemies: [], target: null, locked: false, lock: 0, targetHidden: false, aim: null, missiles: [], firing: false };
const draw = () => { log.length = 0; hud.draw(fight, camera, flight, 1); return log; };
const words = () => log.filter(c => c[0] === 'fillText' && !(c[1] === '3' || c[1] === '6' || c[1] === '12')).map(c => c[1]);          // (the radar's own reach, by its rim, is not one of the words looked for)

// ---- twelve jets behind the player, one of them the chosen target
fight.enemies = Array.from({ length: 12 }, (_, i) => jet((i - 6) * 300, 2000, 1500 + i * 400));
fight.target = fight.enemies[11];
hud.goal = false; draw();
check('free flight: only the chosen target gets an arrow when it is out of sight', hud.arrows === 0, `${hud.arrows} small arrows`);
hud.goal = true; draw();
check('on a mission the nearest few out of sight get a small arrow, not all eleven', hud.arrows === 5, `${hud.arrows} small arrows`);
fight.enemies[0].pos.set(0, 2000, -2000); draw();
check('a jet in view has a box, and its arrow goes to the next nearest', hud.arrows === 5 && fight.enemies[0].on === true, `${hud.arrows} small arrows`);
for (let i = 3; i < 12; i++) fight.enemies[i].alive = false;
fight.target = null; draw();
check('with two left out of sight, two arrows', hud.arrows === 2, `${hud.arrows} small arrows`);

// ---- ships and ground sites: on the radar by what they are
fight.enemies = [jet(0, 0, -6000, { ship: true, kind: 'escort' }), jet(1500, 60, -2500, { site: true, kind: 'sam' }), jet(-1500, 2000, -2500, { kind: 'heavy' })];
hud.goal = false; draw();
const rects = log.filter(c => c[0] === 'rect').map(c => [+c[3].toFixed(1), +c[4].toFixed(1)]);
check('radar: a ship is a long bar, a ground site a cross, a heavy a square', rects.some(r => r[0] > r[1] * 2.5) && rects.filter(r => Math.abs(r[0] - r[1]) < 0.01).length === 1 && rects.length === 4, JSON.stringify(rects));
check('a ship in view is boxed like any other target, with its distance', fight.enemies[0].on === true && words().includes((Math.hypot(6000, 2000) / 1852).toFixed(1)), words().join(' '));

// ---- a wave that arrives 20 km out (the radar reaches 9 km): on the radar's rim, the way to turn; and on a
// mission, an arrow on the screen for it as well
fight.enemies = [jet(-20000, 2000, 0), jet(0, 2000, 20000)];
hud.goal = true; draw();
const rr = Math.min(42, H * 0.11), rx = W / 2, ry = H - rr - 16;
const rim = log.filter(c => c[0] === 'arc' && Math.abs(Math.hypot(c[1] - rx, c[2] - ry) - rr * 0.94) < 0.5).map(c => [Math.round(c[1] - rx), Math.round(c[2] - ry)]);
check('radar: jets beyond its range sit on the rim, on the side they are on', rim.length === 2 && rim.some(p => p[0] < -35 && p[1] === 0) && rim.some(p => p[0] === 0 && p[1] > 35), JSON.stringify(rim));
check('...and on a mission each has its arrow on the screen', hud.arrows === 2, `${hud.arrows} small arrows`);

// ---- and over a thousand random skies the number of small arrows is always the lesser of five and those out of sight
{
  let n = 7, wrong = 0;
  const dice = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < 1000; k++) {
    fight.enemies = Array.from({ length: 1 + Math.floor(dice() * 14) }, () => jet((dice() - 0.5) * 30000, dice() * 6000, (dice() - 0.5) * 30000, { alive: dice() > 0.1 }));
    fight.target = dice() > 0.3 ? fight.enemies[0] : null;
    draw();
    if (hud.arrows !== Math.min(5, fight.enemies.filter(e => e.alive && e !== fight.target && !e.on).length)) wrong++;
  }
  check('a thousand random skies: never more than five small arrows, never fewer than there should be', wrong === 0, `${wrong} wrong`);
  fight.target = null;
}

// ---- markers from a mission
fight.enemies = [];
hud.goal = true; hud.marks = [{ x: 0, y: 0, z: -10000 }];
draw();
const ahead = (Math.hypot(10000, 2000) / 1852).toFixed(1);
const lines = log.filter(c => c[0] === 'lineTo').length;
check('a place the mission points at, in view: a marker with how far it is', words().includes(ahead), `${words().join(' ')} (wanted ${ahead})`);
check('...and a mark for it on the radar', log.some(c => c[0] === 'stroke') && lines >= 6, `${lines} lines`);
hud.marks = [{ x: 0, y: 0, z: 10000 }, { x: -30000, y: 0, z: 0 }];
draw();
const put = log.filter(c => c[0] === 'fillText' && [ahead, (Math.hypot(30000, 2000) / 1852).toFixed(1)].includes(c[1]));
check('out of sight: an arrow at the screen\'s edge with the distance, kept on the screen', put.length === 2 && put.every(c => c[2] > 20 && c[2] < W - 20 && c[3] > 12 && c[3] < H - 12), JSON.stringify(put));
check('...the one off to the left is at the left edge, the one behind is clear of the radar', put.length === 2 && put[1][2] < W * 0.25 && put[0][3] < H - 110, JSON.stringify(put));
hud.marks = null; hud.goal = false; draw();
check('no marks, no words left over', words().length === 0, words().join(' '));

// ---- the flight display: a pitch ladder about the horizon, and a marker on where the jet is really going
{
  const DEG = Math.PI / 180;
  const numbers = () => words().filter(w => /^\d+$/.test(w));
  fight.enemies = []; hud.view = 'chase'; flight.pitch = 0; flight.path = flight.forward.clone();
  draw();
  const chase = hud.rungs;
  check('chase view: the horizon and one rung either side of it, no numbers', chase === 3 && numbers().length === 0 && hud.fpm === false, `${chase} rungs, words: ${words().join(' ')}`);
  log.length = 0; hud.draw(fight, camera, flight, 1, true);
  check('from the pilot\'s seat: the full ladder, a rung every five degrees and a number at each end of every other one', hud.rungs === 4 && numbers().filter(w => w === '10').length === 2 && numbers().length === 2, `${hud.rungs} rungs (the one 10 below would lie across the panel), numbers: ${numbers().join(' ')}`);
  flight.pitch = 30 * DEG; log.length = 0; hud.draw(fight, camera, flight, 1, true);
  check('...and it follows the nose: 30 degrees up shows the rungs round 30', numbers().includes('30') && numbers().includes('20') && numbers().includes('40') && !numbers().includes('10'), numbers().join(' '));
  // (looking level with the nose 30 degrees up, the rungs below 30 would fall across the instrument panel: not drawn)
  camera.lookAt(0, 2000 + 1000 * Math.tan(30 * DEG), -1000); camera.updateMatrixWorld(true); log.length = 0; hud.draw(fight, camera, flight, 1, true);
  const ys = log.filter(c => c[0] === 'translate').map(c => Math.round(c[2]));
  check('...and no rung is drawn across the instrument panel', ys.length >= 3 && ys.every(y => y <= H * 0.6), JSON.stringify(ys));
  camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
  flight.pitch = 0;
  hud.view = 'orbit'; draw();
  check('the circling view has no ladder', hud.rungs === 0);
  hud.view = 'chase'; hud.ladder = false; draw();
  check('and it can be turned off', hud.rungs === 0 && hud.fpm === false);
  hud.ladder = true;
  // the horizon line is level and through the middle when the camera looks level along the heading; rolled when the camera is
  draw();
  const moves = log.filter(c => c[0] === 'translate').map(c => [Math.round(c[1]), Math.round(c[2])]), turns = log.filter(c => c[0] === 'rotate').map(c => +c[1].toFixed(3));
  check('looking level, the horizon line is across the middle of the screen and flat', moves.some(m => m[0] === W / 2 && m[1] === H / 2) && turns.every(t => Math.abs(t) < 0.001), JSON.stringify(moves));
  camera.up.set(Math.sin(0.4), Math.cos(0.4), 0); camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
  draw();
  const rolled = log.filter(c => c[0] === 'rotate').map(c => +c[1].toFixed(2));
  check('roll the camera and the ladder stays with the world', rolled.length >= 3 && rolled.every(t => Math.abs(Math.abs(t) - 0.4) < 0.02), JSON.stringify(rolled));
  camera.up.set(0, 1, 0); camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
  // the flight-path marker
  flight.path = new THREE.Vector3(0, -Math.sin(6 * DEG), -Math.cos(6 * DEG)); draw();
  const shown = hud.fpm;
  flight.path = new THREE.Vector3(0, -Math.sin(0.1 * DEG), -Math.cos(0.1 * DEG)); draw();
  check('the flight-path marker slides out from under the nose marker in a hard pull, and is put away flying straight', shown === true && hud.fpm === false);
  flight.path = flight.forward.clone();
}
// ---- ground sites: a far one is not boxed unless it is the target; each kind has its own mark on the radar
{
  const far = jet(0, 100, -12000, { site: true, ship: true, kind: 'gun' }), near = jet(600, 100, -5000, { site: true, ship: true, kind: 'radar' });
  fight.enemies = [far, near]; fight.target = null; hud.goal = true; draw();
  const plain = far.on, nearOn = near.on, arrows = hud.arrows;
  fight.target = far; draw();
  check('a ground site more than 9 km off gets no box until it is the chosen target', plain === false && nearOn === true && arrows === 0 && far.on === true, `far ${plain} -> ${far.on}, near ${nearOn}`);
  fight.target = null; hud.goal = false;
  // (the radar's blips are the last things drawn: the last few shapes of a frame with one site are that site's mark)
  const shapes = kind => { fight.enemies = [jet(900, 100, -900, { site: true, ship: true, kind })]; draw(); return log.filter(c => ['rect', 'arc', 'moveTo', 'lineTo'].includes(c[0])).slice(-6).map(c => c[0] + ':' + c.slice(1, 5).map(n => (typeof n === 'number' ? n.toFixed(1) : n)).join(',')).join(' '); };
  const marks = ['gun', 'missile', 'radar', 'fuel', 'sam'].map(shapes);
  check('radar: a gun, a missile battery, a radar and a fuel store each have their own mark (anything else is the plain cross)', new Set(marks.slice(0, 4)).size === 4 && marks[4] === marks[0], '');
  fight.enemies = [];
}

// ---- from the pilot's seat the flight display is on the head-up glass: cut off at the plate's edges, and
// placed by direction (as far off as the sky), so it stays on the world when G moves the pilot's head
{
  const { PANE } = await import('../src/cockpit.js');
  const { EYE } = await import('../src/jet-shape.js');
  const DEG = Math.PI / 180;
  const seatCam = new THREE.PerspectiveCamera(56, W / H, 0.08, 60000);
  const look = (dx = 0, dy = 0, back = false) => { seatCam.position.set(EYE.x + dx, 2000 + EYE.y + dy, EYE.z); seatCam.lookAt(seatCam.position.x, seatCam.position.y, seatCam.position.z + (back ? 1000 : -1000)); seatCam.updateMatrixWorld(true); };
  const f = { pos: new THREE.Vector3(0, 2000, 0), forward: new THREE.Vector3(0, 0, -1), quat: new THREE.Quaternion(), heading: 0, pitch: 0, speed: 250, stalled: false, highG: 0, path: new THREE.Vector3(0, -Math.sin(4 * DEG), -Math.cos(4 * DEG)) };
  const seatDraw = () => { log.length = 0; hud.draw(fight, seatCam, f, 1, true); return log; };
  const at = word => { const c = log.find(c => c[0] === 'fillText' && c[1] === word); return c ? [c[2], c[3]] : null; };
  fight.enemies = []; fight.target = null; hud.goal = false; hud.marks = null; hud.view = 'cockpit';
  hud.pane = PANE; hud.paneAt = null; look(); seatDraw();
  const clipAt = log.findIndex(c => c[0] === 'clip'), plate = log.slice(0, clipAt).filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').slice(-4).map(c => [c[1], c[2]]);
  const xs = plate.map(p => p[0]), ys = plate.map(p => p[1]), wide = Math.max(...xs) - Math.min(...xs), tall = Math.max(...ys) - Math.min(...ys);
  const kt = String(Math.round(250 * 1.944)), ft = String(Math.round(2000 * 3.281 / 10) * 10);
  const spd = at(kt), alt = at(ft), inside = p => p && p[0] > Math.min(...xs) && p[0] < Math.max(...xs) && p[1] > Math.min(...ys) && p[1] < Math.max(...ys);
  check('from the seat the flight display is drawn on the head-up glass, cut off at its edges', hud.glass === true && clipAt > 0 && plate.length === 4 && wide > 150 && wide < 260 && tall > 100 && tall < 200 && Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - W / 2) < 1, `the plate is ${wide.toFixed(0)} by ${tall.toFixed(0)} px on a ${W}x${H} screen`);
  check('...with a speed tape on the left and a height tape on the right, both on the plate', inside(spd) && inside(alt) && spd[0] < W / 2 - 15 && alt[0] > W / 2 + 15 && Math.abs(spd[1] - alt[1]) < 1, `${kt} kt at ${spd?.map(Math.round)}, ${ft} ft at ${alt?.map(Math.round)}`);
  // round 5: big enough to read on a phone, and the heading, G and the nose marker are on the glass too
  const fonts = log.filter(c => c[0] === 'font' || (c[0] === 'set' && c[1] === 'font')).map(c => String(c[c.length - 1]));
  const hdgAt = at('000'), gAt = at('G 1.0');
  check('...the heading in a box near the top of the plate, and G under the speed', inside(hdgAt) && Math.abs(hdgAt[0] - W / 2) < 1 && hdgAt[1] < spd[1] - 30 && inside(gAt) && Math.abs(gAt[0] - spd[0]) < 1 && gAt[1] > spd[1] + 8, `heading at ${hdgAt?.map(Math.round)}, G at ${gAt?.map(Math.round)}`);
  check('...in figures at least 12 px high on a phone held sideways', hud._fs >= 12 && hud._fs <= 16, `${hud._fs} px on a plate ${wide.toFixed(0)} px wide`);
  f.heading = -47.4 * DEG; f.g = 6.94; f.mach = 0.81; seatDraw();
  check('...and they follow the jet: 47 degrees to the right reads 047, 6.9 G, Mach 0.81', !!at('047') && !!at('G 6.9') && !!at('M 0.81'), `${['047', 'G 6.9', 'M 0.81'].filter(w => at(w)).join(', ')}`);
  f.heading = 0; delete f.g; delete f.mach; seatDraw();
  const rungAt = log.filter(c => c[0] === 'translate').map(c => [c[1], c[2]]), level = rungAt.find(r => Math.abs(r[1] - H / 2) < 1);
  check('...the pitch ladder, with the horizon across the middle when the eye looks level', hud.rungs >= 3 && !!level && Math.abs(level[0] - W / 2) < 1 && rungAt.filter(inside).length >= 3 && hud.fpm === true, `${hud.rungs} rungs, ${rungAt.filter(inside).length} of them on the plate`);
  const bird = [hud._a.x, hud._a.y];
  // G presses the head down 8 cm and 3 cm aside: the plate slides in the view, what is written on it stays on the world
  look(0.03, -0.08); seatDraw();
  const clip2 = log.findIndex(c => c[0] === 'clip'), plate2 = log.slice(0, clip2).filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').slice(-4).map(c => [c[1], c[2]]);
  const moved = Math.hypot(plate2[0][0] - plate[0][0], plate2[0][1] - plate[0][1]), spd2 = at(kt), alt2 = at(ft), level2 = log.filter(c => c[0] === 'translate').map(c => [c[1], c[2]]).find(r => Math.abs(r[1] - H / 2) < 1);
  const drift = Math.max(Math.hypot(spd2[0] - spd[0], spd2[1] - spd[1]), Math.hypot(alt2[0] - alt[0], alt2[1] - alt[1]), level2 ? Math.hypot(level2[0] - level[0], level2[1] - level[1]) : 99);
  check('the head moves under G: the plate slides in the view, the ladder and the tapes stay put on the world', moved > 15 && drift < 0.05, `the plate moved ${moved.toFixed(1)} px, the display ${drift.toFixed(3)} px`);
  // the jet going somewhere off the plate: the marker is held at its edge
  look(); f.path = new THREE.Vector3(0, -Math.sin(14 * DEG), -Math.cos(14 * DEG)); seatDraw();
  check('a flight path that leaves the plate holds the marker at its edge', hud.fpm === true && hud._a.y <= Math.max(...ys) - 5 && hud._a.y > bird[1] && Math.abs(hud._a.x - W / 2) < 1, `at ${Math.round(hud._a.y)} px, the plate ends at ${Math.round(Math.max(...ys))}`);
  f.path = f.forward.clone();
  // another aircraft's eye: the plate goes with the cockpit
  hud.paneAt = new THREE.Vector3(0, 0.3, 1); seatCam.position.set(0, 2000 + EYE.y + 0.3, EYE.z + 1); seatCam.lookAt(0, seatCam.position.y, -5000); seatCam.updateMatrixWorld(true); seatDraw();
  const clip3 = log.findIndex(c => c[0] === 'clip'), plate3 = log.slice(0, clip3).filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').slice(-4).map(c => [c[1], c[2]]);
  check('carried to another aircraft\'s eye, the plate is in the same place in the view', hud.glass === true && plate3.every((p, i) => Math.hypot(p[0] - plate[i][0], p[1] - plate[i][1]) < 0.01));
  hud.paneAt = null;
  // looking back over a shoulder: no plate in view, and nothing across the picture in its place
  look(0, 0, true); seatDraw();
  check('looking back, with the plate behind: no flight display at all', hud.glass === false && hud.rungs === 0 && !log.some(c => c[0] === 'clip') && hud.fpm === false);
  look(); hud.onGlass = false; seatDraw();
  check('hud.onGlass = false puts the ladder back across the picture', hud.glass === false && hud.rungs >= 3 && !log.some(c => c[0] === 'clip'));
  hud.onGlass = true; fight.player.dead = true; seatDraw();
  check('and a jet that has been shot down has none', hud.glass === false && hud.rungs === 0);
  fight.player.dead = false;
  // ---- the real camera in the real cockpit view, on the real flight model: flying level, then in a hard pull
  {
    const { Flight, CameraRig } = await import('../src/flight.js');
    const fl = new Flight({ pitch: 0 }); fl.assist = false; fl._sync();
    const cam = new THREE.PerspectiveCamera(56, W / H, 0.08, 60000), rig = new CameraRig(cam); rig.mode = 'cockpit';
    const inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };
    const fly = (secs, y) => { for (let i = 0; i < secs * 60; i++) { inp.y = y; fl.update(1 / 60, inp); rig.update(1 / 60, fl, inp, W / H); } cam.updateMatrixWorld(true); log.length = 0; hud.draw(fight, cam, fl, 1, true); };
    const box = () => { const i = log.findIndex(c => c[0] === 'clip'), p = log.slice(0, i).filter(c => c[0] === 'moveTo' || c[0] === 'lineTo').slice(-4); return { x0: Math.min(...p.map(c => c[1])), x1: Math.max(...p.map(c => c[1])), y0: Math.min(...p.map(c => c[2])), y1: Math.max(...p.map(c => c[2])) }; };
    const within = (b, word) => { const c = log.find(c => c[0] === 'fillText' && c[1] === word); return !!c && c[2] > b.x0 + 3 && c[2] < b.x1 - 3 && c[3] > b.y0 + 3 && c[3] < b.y1 - 3; };
    fly(1, 0); const b1 = box(), kts = String(Math.round(fl.speed * 1.944)), fts = String(Math.round(fl.pos.y * 3.281 / 10) * 10);
    const levelOn = log.filter(c => c[0] === 'translate').some(c => c[1] > b1.x0 && c[1] < b1.x1 && c[2] > b1.y0 && c[2] < b1.y1);
    check('in the real cockpit view, flying level: the plate is in the upper middle of the picture, with both tapes and the horizon on it', hud.glass && within(b1, kts) && within(b1, fts) && levelOn && b1.x0 > W * 0.35 && b1.x1 < W * 0.65 && b1.y0 > 0 && b1.y1 < H * 0.62 && fts.length === 4,
      `the plate runs ${Math.round(b1.x0)} to ${Math.round(b1.x1)} px across and ${Math.round(b1.y0)} to ${Math.round(b1.y1)} down; ${kts} kt, ${fts} ft`);
    fly(1.2, 1); const b2 = box(), kts2 = String(Math.round(fl.speed * 1.944)), fts2 = String(Math.round(fl.pos.y * 3.281 / 10) * 10);
    check('...and in a hard pull, with the head pressed down: the plate has slid up in the view, the tapes are still on it, the marker is held on it', hud.glass && rig.headY < -0.04 && b2.y1 < b1.y1 - 10 && within(b2, kts2) && within(b2, fts2) && hud.fpm && hud._a.y < b2.y1 && hud._a.y > b2.y0,
      `head ${(rig.headY * 100).toFixed(1)} cm down at ${fl.g.toFixed(1)} G, the plate ${Math.round(b1.y1 - b2.y1)} px higher`);
    fl.pos.y = 9000; fl.speed = 560; fly(0.05, 0); const b3 = box();
    check('five figures of height and four of speed still sit on the plate', within(b3, String(Math.round(fl.speed * 1.944))) && within(b3, String(Math.round(fl.pos.y * 3.281 / 10) * 10)) && String(Math.round(fl.pos.y * 3.281 / 10) * 10).length === 5 && String(Math.round(fl.speed * 1.944)).length === 4);
  }
  hud.pane = null; hud.view = 'chase';
}

// ---- friends (round 6): the display's own marks. A blue ring and the name beyond 130 m, a hollow ring on the
// radar, never a box, never an arrow, never the chosen target
{
  camera.position.set(0, 2000, 0); camera.lookAt(0, 2000, -1000); camera.updateMatrixWorld(true);
  const was = { enemies: fight.enemies, target: fight.target, goal: hud.goal };
  fight.enemies = [jet(300, 2000, -2500)]; fight.target = fight.enemies[0]; hud.goal = true;
  const far = { friend: true, alive: true, name: 'Ember Two', home: false, pos: new THREE.Vector3(-200, 2000, -1500), dist: 1513, on: false, sx: 0, sy: 0 };
  const close = { friend: true, alive: true, name: 'Ember Three', home: false, pos: new THREE.Vector3(40, 2000, -90), dist: 98, on: false, sx: 0, sy: 0 };
  const behind = { friend: true, alive: true, name: 'Ember Four', home: true, pos: new THREE.Vector3(0, 2000, 2500), dist: 2500, on: false, sx: 0, sy: 0 };
  const gone = { friend: true, alive: false, name: 'Ember Five', pos: new THREE.Vector3(0, 2000, -800), dist: 800, on: true };
  fight.friends = [far, close, behind, gone];
  draw();
  const w = words();
  check('the display says it draws friends itself, so the stand-in marks step aside', hud.drawsFriends === true);
  check('a friend beyond 130 m gets a ring and its name, in blue', hud.friendMarks === 1 && w.includes('EMBER TWO') && far.on === true && Math.abs(far.sx - 844 / 2) < 200, w.join(' | '));
  check('one flying close alongside gets no ring (but is known to be in view)', !w.includes('EMBER THREE') && close.on === true);
  check('one behind, or shot down, gets no ring and no arrow', !w.some(t => /FOUR|FIVE/.test(t)) && behind.on === false && gone.on === false && hud.arrows === 0);
  check('every friend alive is a hollow mark on the radar', hud.friendBlips === 3);
  check('friends are never boxed or locked: the one box and its range belong to the enemy', w.filter(t => /^\d+\.\d$/.test(t)).length === 1 && !w.includes('LOCK'));
  far.home = true; draw();
  check('a friend hit hard and leaving says so', words().includes('EMBER TWO (HIT)'));
  hud.draw(fight, camera, flight, 1, true);
  check('from the seat the radar is the cockpit\'s own screen: no flat marks', hud.friendBlips === 0 && hud.friendMarks === 1);
  delete fight.friends; draw();
  check('a fight with no friends at all draws as it always did', hud.friendMarks === 0 && hud.friendBlips === 0);
  Object.assign(fight, { enemies: was.enemies, target: was.target }); hud.goal = was.goal;
}

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
