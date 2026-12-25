// A look at the landing's own signs (L.draw in src/landing.js) with no browser and no queue: the real approach, camera and display on a
// canvas that writes an SVG, the runway or the ship's deck drawn grey under it, the page's buttons sketched in. One sheet a place.
//   node tools/hudland.mjs [field,ship] [844x390,667x375,390x844] [white] [large]        -> shots/hudland-<place>.png
// The rows: far out and badly off, half way, short, over the start, a moment before the wheels.
import * as THREE from 'three';
import fs from 'fs';
import { execFileSync } from 'child_process';
import { Ctx, esc } from './svgcanvas.mjs';
fs.mkdirSync('shots', { recursive: true });
const args = process.argv.slice(2), extra = args.filter(a => /^(white|large)$/.test(a)), rest = args.filter(a => !extra.includes(a));
const places = (rest[0] || 'field,ship').split(','), sizes = (rest[1] || '844x390,667x375,390x844').split(',').map(s => s.split('x').map(Number));
globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
const el = () => ({ hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, getAttribute() {}, addEventListener() {}, append() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }) });
globalThis.document = { hidden: false, getElementById: () => null, createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true, writable: true });
const { Flight, CameraRig } = await import('../src/flight.js'), { game, emit } = await import('../src/game.js'), { AIRFRAMES } = await import('../src/airframes.js'), { buildAircraft } = await import('../src/aircraft/index.js');
const { buildIslands, heightAt, findBase, levelPad } = await import('../src/island-shape.js'), { layoutBase, FIELD } = await import('../src/base.js'), { SHIP } = await import('../src/deck.js');
const { LAND, flare, makeLanding } = await import('../src/landing.js'), { Hud } = await import('../src/hud.js');
const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const islands = buildIslands(), big = islands.filter(s => s.kind !== 'north').reduce((a, b) => (!a || b.size > a.size ? b : a), null), spot = findBase(big), field = layoutBase(spot);
for (const [fu, fv, fl, fw] of FIELD.flat) { const m = field.at(fu, fv); levelPad(big, m.x - big.x, m.z - big.z, spot.heading, spot.height, fl, fw, FIELD.skirt); }
const G = (x, z) => heightAt(islands, x, z), base = { x: spot.x, y: spot.height, z: spot.z, heading: spot.heading, length: FIELD.runL * 2 };
const flight = new Flight({ pos: [30000, 2000, 30000] }), model = buildAircraft(AIRFRAMES[0].id);
const combat = { player: { dead: false, invuln: 0 }, missiles: [], level: { id: 'normal' }, now: 0, alive: 0, waveTimer: 6, reset() {}, _spawn() {}, groundBlast() {} };
const boat = { on: true, pos: new THREE.Vector3(12000, 0, 60000), vel: new THREE.Vector3(), heading: 0.7, speed: 10, hold() {} };
Object.assign(game, { flight, combat, started: true, paused: false, mode: 'free', scenery: { base, heightAt: G }, carrier: boat, params: new URLSearchParams(''), store: { get: (k, d) => d, set() {} }, controls: { on: {} }, toast() {}, progress: { earn() {} }, end() {} });
const ctx = new Ctx(), hudc = { clientWidth: 844, clientHeight: 390, width: 844, height: 390, getContext: () => ctx }, hud = game.hud = new Hud(hudc); hud.clear = () => ctx.clearRect();
if (extra.includes('large')) hud.setSize?.('large'); if (extra.includes('white')) (await import('../src/glare.js')).inkFor(3);          // (as in sea mist or over snow)
const camera = new THREE.PerspectiveCamera(60, 2, 0.5, 60000), rig = new CameraRig(camera), world = { width: 844, height: 390 };
const L = makeLanding({ game, flight, camera, hud, jet: { model, scene: new THREE.Scene(), inputs: { gearNow() {} } }, combat, world, sound: {}, controls: { on: {} }, rig });
const still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, lookX: 0, lookY: 0 };
const pilot = A => ({ ...still, x: clamp((clamp(-A.v / 340, -0.25, 0.25) - A.psi) * 5 - A.bank, -1, 1), y: clamp((((!A.deck && A.h < 13) ? flare(A.h) : -(A.deck ? SHIP.slope : LAND.slope) - clamp(A.off, -3, 4) * DEG) - A.gam) * 12, -1, 1), brake: A.spd > A.ref + 5 ? 0.6 : 0 });
// where each row is: metres to go (or metres up), and what is wrong with it then
const ROWS = { field: [[3000, A => { A.h += 55; A.spd += 14; }], [1300, A => { A.h -= 26; A.spd -= 14; A.since = 20; }], [420, () => {}], [140, () => {}], [-1, () => {}]], ship: [[2200, A => { A.h += 40; }], [850, A => { A.h -= 11; }], [420, A => { A.v += 9; }], [200, () => {}], [60, () => {}]] };
const P = new THREE.Vector3(), px = (p, W, H) => { const v = P.copy(p).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
for (const place of places) {
  const files = [];
  for (const [far, wrong] of ROWS[place]) for (const [W, H] of sizes) {
    globalThis.innerWidth = hudc.clientWidth = world.width = W; globalThis.innerHeight = hudc.clientHeight = world.height = H; hud.resize(); camera.aspect = W / H;
    boat.on = place === 'ship'; if (!L.offer({ why: 'free', at: place === 'ship' ? 'carrier' : 'land' }) || !L.begin()) { console.log('no landing at', place); process.exit(1); }
    const A = L.run; for (let i = 0; i < 9000 && A.phase === 'air' && (far < 0 ? A.h > 5 : A.dist > far); i++) L.step(1 / 60, pilot(A));
    wrong(A); A.pose(flight); rig.mode = 'chase'; rig.started = false;
    for (let i = 0; i < 90; i++) { rig.update(1 / 30, flight, { ...still, lookActive: false }, W / H); } camera.updateMatrixWorld(true); L.look(camera, W / H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    L.draw(hud, camera);
    const w = A.way, dom = [], T = (x, y, s, t, c = '#ddd', an = 'start') => dom.push(`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${an}" fill="${c}" font-family="DejaVu Sans Condensed">${esc(t)}</text>`);
    // the ground: the strip cut off just before the camera, its middle line, and the aircraft's own place
    const strip = [], line = [], from = Math.max(-w.half, A.u - 8); for (const [u, v] of [[from, -A.half], [from, A.half], [w.half, A.half], [w.half, -A.half]]) strip.push(px(new THREE.Vector3(w.x + w.dx * u + w.rx * v, w.y, w.z + w.dz * u + w.rz * v), W, H)); for (const u of [from, w.half]) line.push(px(new THREE.Vector3(w.x + w.dx * u, w.y, w.z + w.dz * u), W, H));
    const F = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize().multiplyScalar(40000).add(camera.position), hz = px(F, W, H)?.[1] ?? 0, me = px(flight.pos, W, H), wide = [-1, 1].map(s => px(new THREE.Vector3(s * model.size.span / 2, 0, 3).applyQuaternion(flight.quat).add(flight.pos), W, H));
    const ground = `<rect y="${hz}" width="${W}" height="${H}" fill="${place === 'ship' ? '#2c6480' : '#5d7340'}"/>${strip.every(Boolean) ? `<polygon points="${strip.map(p => p.map(n => n.toFixed(1)).join()).join(' ')}" fill="#76787c"/>` : ''}${line.every(Boolean) ? `<path d="M${line[0].join(' ')}L${line[1].join(' ')}" stroke="#eee" stroke-width="1.5" stroke-dasharray="7 6"/>` : ''}${me && wide.every(Boolean) ? `<ellipse cx="${me[0]}" cy="${me[1]}" rx="${Math.abs(wide[1][0] - wide[0][0]) / 2}" ry="${Math.abs(wide[1][0] - wide[0][0]) / 6}" fill="#39424e"/>` : ''}`;
    const tall = H > W, up = tall ? 0.72 : 1;
    ['SPEED 162', 'ALT 260', 'HDG 045'].slice(0, tall ? 2 : 3).forEach((t, i) => T(16 + i * 74, 44, 12, t));
    for (const [cx, cy, r, t] of [[W - 157, H - 57, 41 * up, 'BOOST'], [W - 243, H - 49, 33 * up, 'BRAKE'], [70, H - 66, 52, 'STEER'], [W - 30, 30, 21, ''], [W - 84, 30, 21, ''], [W - 138, 30, 21, '']]) dom.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(16,20,28,.44)" stroke="#777"/>`) && T(cx, cy + 3, 8, t, '#bbb', 'middle');
    for (const [x, ww, t] of [[W - 200, 98, 'GO ROUND'], [W - 96, 82, 'LEAVE IT']]) dom.push(`<rect x="${x}" y="66" width="${ww}" height="44" rx="22" fill="rgba(14,19,27,.62)" stroke="#777"/>`) && T(x + ww / 2, 91, 9, t, '#ddd', 'middle');
    const file = `shots/_l-${files.length}.png`, sky = extra.includes('white') ? ['#cfd2d6', '#e6e6e2'] : ['#3c5a80', '#9db4c8'];
    fs.writeFileSync('shots/_l.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>${ground}${ctx.out.join('')}${dom.join('')}<text x="8" y="${H - 4}" font-size="9" fill="#000">${Math.round(A.dist)} m to go, ${A.h.toFixed(0)} up</text></svg>`);
    execFileSync('rsvg-convert', ['shots/_l.svg', '-o', file]); files.push(file); L.stop('left');
  }
  const name = `shots/hudland-${place}${extra.length ? '-' + extra.join('-') : ''}.png`;
  execFileSync('montage', [...files, '-tile', `${sizes.length}x`, '-geometry', '+6+6', '-gravity', 'north', '-background', '#333', name]); files.forEach(f => fs.unlinkSync(f)); console.log(name);
}
process.exit(0);
