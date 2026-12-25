// The marks of round 12 on the display, in plain Node: the great ships' parts (a shape each, one of each kind named, no name
// on another), a wingman's target, the hideout's gates, and Display size. (How it looks: node tools/hudlook.mjs boss,cruiser,hideout,gates)
// usage: node tools/hudmarkstest.node.mjs
import * as THREE from 'three';
globalThis.innerWidth = 667; globalThis.innerHeight = 375; globalThis.devicePixelRatio = 1;
const el = () => ({ hidden: false, textContent: '', dataset: {}, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, addEventListener() {}, append() {}, querySelector: () => null, querySelectorAll: () => [] });
const { Hud } = await import('../src/hud.js'), { game, on, emit } = await import('../src/game.js'), { Flight } = await import('../src/flight.js'), { Combat } = await import('../src/combat.js'), { installPartMarks } = await import('../src/marks.js'), { installSize, larger, LARGE } = await import('../src/hud-size.js');
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
// a canvas that writes down what is drawn; its font is a property with a setter on the prototype, as a real one's is
const log = []; let font = '';
const proto = { get font() { return font; }, set font(v) { font = v; } };
const g = new Proxy(Object.create(proto), { get: (t, k) => Reflect.has(t, k) ? Reflect.get(t, k) : (...a) => { log.push([k, ...a, t.fillStyle, font]); } });
const hud = game.hud = new Hud({ clientWidth: 667, clientHeight: 375, width: 667, height: 375, getContext: () => g }); hud.resize();
const flight = new Flight({ pitch: 0 }), combat = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
combat.setEnabled(false); const kept = new Map();
Object.assign(game, { combat, flight, store: { get: (k, d) => kept.get(k) ?? d, set: (k, v) => kept.set(k, v) } });
installPartMarks(game, { label: (g, t, x, y) => g.fillText(t, x, y) });
const camera = new THREE.PerspectiveCamera(60, 667 / 375, 0.5, 60000), inp = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
const put = (alt = 2600) => { flight.pos.set(25600, alt, 38400); flight.heading = 0; flight.pitch = 0; flight.bank = 0; flight._sync(); combat.reset(); combat.update(1 / 60, inp, 10); camera.position.copy(flight.pos); camera.quaternion.copy(flight.quat); camera.updateMatrixWorld(true); };
let calls = 0;
const draw = () => { log.length = 0; hud.draw(combat, camera, flight, 10, false); const n = log.length; emit('hud', hud, camera, 10); calls = log.length - n; return log.slice(n).filter(c => c[0] === 'fillText'); };
const at = (r, u, a) => new THREE.Vector3(r, u, -a).applyQuaternion(flight.quat).add(flight.pos);
const clash = T => { let n = 0; const b = T.map(c => { const w = c[1].length * 5.6; return [c[2], c[3], w]; }); for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) if (Math.abs(b[i][1] - b[j][1]) < 9 && Math.abs(b[i][0] - b[j][0]) < Math.min(b[i][2], b[j][2]) * 0.9) n++; return n; };

for (const [name, send, of, alt] of [['Nightwharf', o => combat.spawnFortress(o), () => combat.fortress, 2600], ['Ironwake', o => combat.spawnCruiser(o), () => combat.cruiser, 180]]) {
  let bad = 0, most = 0, frames = 0; const words = new Set();
  for (const d of [900, 1500, 2300]) for (const h of [0, 60, 95, 150, 240]) {
    put(alt); const p = at(40, -120, d); send({ x: p.x, y: p.y, z: p.z, heading: h, calm: true, radio: false }); of().update(1 / 60);
    const T = draw(), tags = T.map(c => c[1]).filter(w => /TURRET|LAUNCHER|ENGINE|RADAR|CORE|MAGAZINE/.test(w)); tags.forEach(w => words.add(w));
    if (new Set(tags).size !== tags.length || clash(T)) bad++;
    most = Math.max(most, calls); frames++;
  }
  check(`the ${name}: each kind of part named once, no name on another`, bad === 0 && words.size >= 4, `${[...words].join(' ')}; ${bad} bad of ${frames}, at most ${most} canvas calls`);
  put(alt); const p = at(0, 0, 7000); send({ x: p.x, y: p.y, z: p.z, heading: 95, calm: true, radio: false }); of().update(1 / 60);
  const T = draw().map(c => c[1]); check(`...and far off her own name and how far`, T.includes(name.toUpperCase()) && T.some(w => /^\d\.\d$/.test(w)), T.join(' '));
}
{ // a wingman's target
  put(); const [e, o] = combat.spawn(2, { kind: 'fighter', hold: 99 }); e.pos.copy(at(150, 60, 1800)); o.pos.copy(at(-200, 60, 1800)); for (const x of [e, o]) x.dist = 1800;
  const [f] = combat.spawnFriends(1); f.target = e; combat.friendsUp = 1; draw();
  const blue = log.filter(c => c[0] === 'fill' && c.at(-2) === '#7fc4ff').length, near = log.some(c => c[0] === 'moveTo' && Math.hypot(c[1] - e.sx, c[2] - e.sy) < 18);
  f.target = null; draw(); check("a wingman's target has a small blue sign, and nobody else's", blue >= 1 && near && log.filter(c => c[0] === 'fill' && c.at(-2) === '#7fc4ff').length === blue - 1);
}
{ // the gates
  const { airMesh, publish } = await import('../src/gorge.js'), { buildIslands, heightAt } = await import('../src/island-shape.js'), all = buildIslands(), isl = all.find(i => i.kind === 'gorge'), G = (x, z) => heightAt(all, x, z);
  const gorge = publish(isl, G, airMesh((x, z) => G(isl.x + x, isl.z + z)).falls), H = combat.hideout; put(); combat.ground = G; combat.spawnHideout({ gorge, calm: true, radio: false });
  const d = H.L.dock, w = H._world([20, 180, -1300], new THREE.Vector3()); flight.pos.copy(w); flight.heading = d.heading + Math.PI; flight.pitch = -0.1; flight._sync(); combat.player.pos.copy(flight.pos); H.update(1 / 60);
  camera.position.copy(flight.pos); camera.quaternion.copy(flight.quat); camera.updateMatrixWorld(true);
  const a = draw().map(c => c[1]); H.hold = 'auto'; H.going = true; H.gate = 1; H.t = 5; const b = draw().map(c => c[1]); H.torn = true; const c = draw().map(c => c[1]);
  check('the gates: shut, and how many posts first; open, and for how long; and nothing once it burns', a.includes('GATES SHUT') && a.includes('3 POSTS FIRST') && b.includes('OPEN 8 S') && !c.some(w => /GATES|OPEN/.test(w)), `${a.join(', ')} | ${b.join(', ')}`);
}
{ // Display size
  installSize(game); check('Normal to begin with', hud.size === 1);
  put(); combat.spawn(1, { kind: 'fighter', hold: 99 })[0].pos.copy(at(0, 60, 1500)); draw(); const px = () => +/([\d.]+)px/.exec(log.find(c => c[0] === 'fillText' && /^\d\.\d$/.test(c[1]))?.at(-1))?.[1], a = px();
  hud.setSize('large'); draw(); const b = px(); hud.setSize('normal'); draw(); const c = px();
  check('Large: every word a fifth larger, kept, and Normal puts it back', b >= a * 1.17 && b <= a * 1.23 && c === a && kept.get('hud-size') === 'normal' && larger('600 10px X') === '600 12px X' && LARGE === 1.2, `${a}, ${b}, ${c}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
