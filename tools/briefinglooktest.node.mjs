// The hologram table followed from its opening to the end of every briefing, in plain Node (the real table, no drawing): at three sizes of screen what is spoken of lies in the
// part the page's words leave free, no name lies on another or under the words, none swims about, the eye never jumps nor goes under the ground, and the table opens at once.
// usage: node tools/briefinglooktest.node.mjs [mission] [say]
import * as THREE from 'three';
import { standScenery, standPage, page, missions, wordsOf, stepsOf } from './tableworld.mjs';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
standPage(); globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const { game } = await import('../src/game.js'), { installTable } = await import('../src/briefing-table.js'), { project } = await import('../src/briefing-frame.js');
const scenery = standScenery(); game.scenery = scenery; game.progress = { selected: { jet: 'sf26' } }; game.started = false; let briefed = null; game.missions = { get briefed() { return briefed; } };
const renderer = { autoClear: true, setRenderTarget() {}, render() {}, compile() {} }, world = { width: 844, height: 390, hdr: null }, post = { look() {}, render() {}, final: { u: { uSunGlare: { value: new THREE.Vector4() }, uHeat: { value: new THREE.Vector4() }, uStrain: { value: 0 } } } };
const table = installTable({ renderer, world, post }); const only = process.argv[2] === 'say' ? null : process.argv[2], say = process.argv.includes('say');
let slow = 0, longest = 0, spent = 0, all = 0; const dt = 1 / 30;
for (const [W, H] of [[844, 390], [667, 375], [390, 844]]) {
  globalThis.innerWidth = world.width = W; globalThis.innerHeight = world.height = H;
  for (const m of missions.filter(m => !only || m.id === only)) {
    briefed = null; for (let k = 0; k < 40 && table.ready(); k++) table.draw(0.05);
    page.els.get('br-plan').children.length = 0; page.els.get('br-plan').append(...stepsOf(m).map(t => { const e = document.createElement('li'); e.textContent = t; return e; }));
    briefed = m; const n0 = process.cpuUsage(); table.ready(); const n1 = process.cpuUsage(n0); slow = Math.max(slow, (n1.user + n1.system) / 1000); const bad = new Map(), say_ = (k, t, x) => { const b = bad.get(k) ?? { n: 0, t, x }; b.n++; if (x > b.x) { b.x = x; b.t = t; } bad.set(k, b); };
    let t = 0, was = null, frames = 0, out = 0, seen = 0, onNames = 0; const last = new Map(), total = wordsOf(m).reduce((s, w) => s + 1.7 + w.length / 14.5, 1.3) + 34;
    for (; t < total; t += dt) {
      const f0 = process.cpuUsage(); table.draw(dt); const f1 = process.cpuUsage(f0), ms = (f1.user + f1.system) / 1000; longest = Math.max(longest, ms); spent += ms; frames++; const F = table.free, S = table.seg, e = table.eye;
      if (was) { const v = Math.abs(e.yaw - was.yaw) / dt; if (v > 75) say_('the eye swings', t, v); const s = Math.hypot(e.at.x - was.x, e.at.z - was.z) / dt; if (s > 1.7) say_('the eye rushes', t, s); } was = { yaw: e.yaw, x: e.at.x, z: e.at.z };
      if (S && S.age > 4.2) for (const p of S.pts) { const q = project(e, p, F); seen++; const o = Math.max(F.l - q[0], q[0] - F.r, F.t - q[1], q[1] - F.b); if (o > 3) { out++; say_('out of the free part', t, o); } }
      const N = table.names.filter(n => n.k > 0.5 && n.ok); for (let i = 0; i < N.length; i++) { const a = N[i], [ax, ay] = [a.on[a.hi][0] + a.sx, a.on[a.hi][1] + a.sy]; onNames++;
        const o = Math.max(F.l - ax, ax + a.w - F.r, F.t - ay, ay + 17 - F.b); if (o > 14) say_(`"${a.el.textContent}" off the free part`, t, o);
        const p = last.get(a); if (p && t - p.t < dt * 1.5) { const v = Math.hypot(ax - p.x, ay - p.y) / dt; if (v > 480) say_(`"${a.el.textContent}" jumps`, t, v); } last.set(a, { x: ax, y: ay, t });
        for (let j = i + 1; j < N.length; j++) { const b = N[j], [bx, by] = [b.on[b.hi][0] + b.sx, b.on[b.hi][1] + b.sy], w = Math.min(ax + a.w, bx + b.w) - Math.max(ax, bx), h = Math.min(ay, by) + 17 - Math.max(ay, by); if (w > 6 && h > 5) say_(`"${a.el.textContent}" on "${b.el.textContent}"`, t, Math.min(w, h)); } }
    }
    // each objective looked at: what it is about comes into the free part of the screen, the others' names go, and let go of, the whole of it is there again
    const list = page.els.get('br-plan').children; for (let i = 0; i < list.length; i++) { table.choose(i); let far = 0, d0 = table.eye.d; for (let k = 0; k < 150; k++) { table.draw(dt); d0 = Math.min(d0, table.eye.d); } for (const p of table.seg.pts) { const q = project(table.eye, p, table.free); far = Math.max(far, table.free.l - q[0], q[0] - table.free.r, table.free.t - q[1], q[1] - table.free.b); } if (!table.pick || table.pick.i !== i || far > 6) for (let n = 0; n < 40; n++) say_(`objective ${i + 1} is not looked at`, i, far); if (!list[i].classList.contains('on')) for (let n = 0; n < 40; n++) say_(`objective ${i + 1} is not marked`, i, 1); } table.release(); if (table.pick) for (let n = 0; n < 40; n++) say_('it is not let go of', 0, 1);
    all += frames; const lines = [...bad].filter(([k, b]) => (k === 'out of the free part' ? out > seen * 0.02 : k.includes(' on ') ? b.n > 24 : k.includes(' off ') ? b.n > 30 : k.includes('jumps') ? b.n > 6 : b.n > 2)).map(([k, b]) => `${k} (${b.x.toFixed(0)} at ${b.t.toFixed(1)} s, ${(b.n * dt).toFixed(1)} s in all)`);
    if (say) console.log(m.id, W, [...bad].map(([k, b]) => `${k} ${b.x.toFixed(0)}@${b.t.toFixed(1)} x${b.n}`).join('; '), `${out}/${seen}`);
    check(`${m.id} ${W}x${H}`, !lines.length && table.over, lines.slice(0, 5).join('; ') || 'it never came to its end');
  }
}
{ // ---- the flight just flown, told again behind the debrief
  globalThis.innerWidth = world.width = 844; globalThis.innerHeight = world.height = 390; briefed = null; for (let k = 0; k < 40 && table.ready(); k++) table.draw(0.05);
  const L = table.log, sheet = page.els.get('mission-debrief'); L.clear('cold-morning'); let x = 65000, z = 300; for (let k = 0; k < 3000; k++) { x = (x + 90 * Math.cos(k * 0.01) + 65536) % 65536; z = (z + 90 * Math.sin(k * 0.013) + 65536) % 65536; L.look(0.5, { x, y: 1500 + 900 * Math.sin(k * 0.1), z }); if (k % 400 === 9) L.fell({ x, y: 900, z }, 'fighter'); }
  check('a flight is written down in no more than its room, over the world\'s seam too', L.n <= 1200 && L.n > 500 && L.falls.length === 8);
  sheet.hidden = false; sheet.offsetParent = sheet; table.reviews = false; check('told not to, the debrief does not bring up the table', !table.ready()); table.reviews = true; const who = L.id; L.id = 'rival-wren'; check('nor after a flight that is not the campaign\'s', !table.ready()); L.id = who; check('let, it does', table.ready() && table.telling);
  let out = 0, seen = 0; for (let t = 0; t < 32; t += dt) { table.draw(dt); const F = table.free, S = table.seg; if (table.over && S && S.age > 5) for (const p of S.pts) { const q = project(table.eye, p, F); seen++; if (Math.max(F.l - q[0], q[0] - F.r, F.t - q[1], q[1] - F.b) > 6) out++; } }
  check('all of the flight is seen, and all that fell', table.over && seen > 0 && out < seen * 0.02 && table.marks >= 10, `${out}/${seen} ${table.marks}`);
  sheet.hidden = true; for (let k = 0; k < 40 && table.ready(); k++) table.draw(0.05); check('and it goes with the debrief', !table.on && table.marks === 0 && !table.telling);
  // his best at a mission is put away in a string, and flies beside him the next time
  const { emit } = await import('../src/game.js'), { pack, unpack } = await import('../src/briefing-review.js'), box = new Map(), way = unpack(pack(L)), off = way.way.reduce((m, q, k) => { const i = Math.round(k / (way.way.length - 1) * (L.n - 1)) * 3, w = d => d - 65536 * Math.round(d / 65536); return Math.max(m, Math.hypot(w(q[0] - L.P[i]), w(q[1] - L.P[i + 2]), q[2] - L.P[i + 1])); }, 0);
  check(`a flight put away is the same flight (${off.toFixed(0)} m off, ${JSON.stringify(pack(L)).length} letters)`, off < 12 && JSON.stringify(pack(L)).length < 1600); check('what is not a flight is none', unpack(null) === null && unpack({ p: '1,2,x', t: 9 }) === null && unpack({ p: 7 }) === null);
  game.store = { get: (k, d) => box.get(k) ?? d, set: (k, v) => box.set(k, v) }; emit('mission:end', { id: L.id, won: true, score: 5000 }); const first = box.get('ways'); emit('mission:end', { id: L.id, won: false, score: 9000 }); emit('mission:end', { id: L.id, won: true, score: 4000 }); check('only a better one that was won takes its place', !!first && box.get('ways') === first && JSON.parse(first)['cold-morning'].s === 5000);
  sheet.hidden = false; for (let t = 0; t < 24; t += dt) if (table.ready()) table.draw(dt); check('his best flies beside him', table.names.some(n => n.el.textContent === 'Your best' && n.on.length && n.on.every(p => p.every(Number.isFinite))) && table.over); let drawn = 0; const r0 = renderer.render; renderer.render = () => { drawn++; }; for (let k = 0; k < 3000; k++) table.draw(1 / 30); drawn = 0; const y0 = table.eye.yaw; for (let k = 0; k < 60; k++) table.draw(1 / 30); const slow_ = drawn, went = Math.abs(table.eye.yaw - y0); table.hand.still = 0; drawn = 0; for (let k = 0; k < 60; k++) table.draw(1 / 30); renderer.render = r0; check('left lying it draws half as often and turns as far; touched, every time', slow_ === 30 && drawn === 60 && went > 3, `${slow_} ${drawn} ${went}`);
  sheet.hidden = true; for (let k = 0; k < 40 && table.ready(); k++) table.draw(0.05); briefed = missions.find(m => m.id === 'cold-morning'); table.ready(); for (let t = 0; t < 2; t += dt) table.draw(dt); table.finish(); for (let t = 0; t < 3; t += dt) table.draw(dt); check('and lies on the table when that mission is briefed again', table.names.some(n => n.el.textContent === 'Your best')); briefed = null; for (let k = 0; k < 40 && table.ready(); k++) table.draw(0.05); game.store = undefined;
}
check(`it opens at once (${slow.toFixed(0)} ms), and no frame of it is long (${longest.toFixed(0)} ms at most, ${(spent / all).toFixed(2)} as a rule)`, slow < 60 && longest < 60 && spent / all < 1.2);
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
