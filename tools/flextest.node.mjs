// How the player's aircraft moves while it is flown (src/jet-flex.js: the wings bend; `computer` in src/jet-mount.js: the flight computer that turns the surfaces).
// The game's own flight model flies turns, rolls and a snap turn; no browser. SHOW=1 prints what the surfaces do, five times a second.
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Inputs } from '../src/jet-mount.js';
import { Flex, flexOf } from '../src/jet-flex.js';
import { buildAircraft } from '../src/aircraft/index.js';
import { IDS } from './ids.mjs';
let bad = 0; const ok = (c, what) => { console.log(c ? 'ok   ' : 'FAIL ', what); if (!c) bad++; }, DT = 1 / 60, show = !!process.env.SHOW;
// flies `plan` = [[seconds, stick], ...] and hands every picture to `see`
function sortie(plan, { assist = true, speed = 230, model = null, see = () => {} } = {}) {
  const f = new Flight(), I = new Inputs(), X = new Flex(); f.assist = assist; f.speed = speed; X.fit(model ?? buildAircraft('sf26')); let t = 0;
  for (const [secs, stick] of plan) for (let i = 0; i < secs * 60; i++, t += DT) {
    f.update(DT, { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, highG: false, ...stick }); const n = I.update(DT, f); X.update(DT, f.g, n.roll, f.buffet, n.gear);
    if (show && Math.round(t * 60) % 6 === 0) console.log(t.toFixed(1), 'g', f.g.toFixed(1), 'v', f.speed | 0, 'snap', f.snap.toFixed(2), '| pitch', n.pitch.toFixed(2), 'roll', n.roll.toFixed(2), 'yaw', n.yaw.toFixed(2), 'flap', n.flap.toFixed(2), 'brake', n.brake.toFixed(2), '| tips cm', (X.place.value.x * 100).toFixed(0), (X.place.value.y * 100).toFixed(0));
    see(t, n, f, X);
  }
  return { f, I, X };
}
{ // a turn on Standard: ailerons to roll in, level while it lasts, the other way to come out; the tail pulls all through
  const r = []; sortie([[1, {}], [3, { x: 1 }], [2, {}]], { see: (t, n, f) => r.push([t, n.roll, n.pitch, n.flap, f.g]) });
  const most = (a, b, k, s = 1) => Math.max(...r.filter(q => q[0] >= a && q[0] < b).map(q => q[k] * s)), mean = (a, b, k) => { const l = r.filter(q => q[0] >= a && q[0] < b); return l.reduce((x, q) => x + q[k], 0) / l.length; };
  ok(Math.abs(most(0.5, 1, 1)) < 0.05 && Math.abs(most(0.5, 1, 2)) < 0.12, 'straight and level: nothing is held over');
  ok(most(1, 1.6, 1) > 0.6, `rolling into the turn: ailerons over (${most(1, 1.6, 1).toFixed(2)})`);
  ok(Math.abs(mean(3, 4, 1)) < 0.2, `in the turn: ailerons nearly level (${mean(3, 4, 1).toFixed(2)})`);
  ok(mean(2.5, 4, 2) > 0.25, `...and the tail pulling (${mean(2.5, 4, 2).toFixed(2)})`);
  ok(most(4, 4.6, 1, -1) > 0.5, `coming out: ailerons the other way (${most(4, 4.6, 1, -1).toFixed(2)})`);
  ok(mean(3, 4, 3) > 0.15 && mean(5.6, 6, 3) < 0.1, `flaps come down a little in the hard part (${mean(3, 4, 3).toFixed(2)}) and go up again`);
}
{ // a roll on Expert, begun and stopped
  const r = []; sortie([[0.5, {}], [1.2, { x: 1 }], [1, {}]], { assist: false, see: (t, n) => r.push([t, n.roll]) });
  ok(Math.max(...r.map(q => q[1])) > 0.85, 'a roll on Expert: full aileron to begin with'); ok(r.at(-70)[1] > 0.4, `less to keep it going (${r.at(-70)[1].toFixed(2)})`);
  ok(Math.min(...r.map(q => q[1])) < -0.25, `a kick back to stop it (${Math.min(...r.map(q => q[1])).toFixed(2)})`); ok(Math.abs(r.at(-1)[1]) < 0.05, 'and level again');
}
{ // a pull on Expert
  const r = [], w = []; sortie([[0.5, {}], [2, { y: 1 }], [1.5, {}]], { assist: false, see: (t, n, f, X) => { r.push([t, n.pitch, f.g]); w.push(X.place.value.x); } });
  const top = Math.max(...w), g = Math.max(...r.map(q => q[2]));
  ok(top > 0.12 && top < 0.5, `at ${g.toFixed(1)} G the tips stand ${(top * 100).toFixed(0)} cm up`); ok(w.at(-1) < 0.05, 'and are down again when it is over');
  ok(Math.min(...r.map(q => q[1])) < -0.1, 'the tail stops the nose as the stick is let go');
}
{ // a snap turn: everything open, the tail catches the nose
  const r = []; const { f } = sortie([[0.5, {}], [1.1, { x: 1, highG: true, brake: 1, boost: 1 }], [1.2, {}]], { speed: 180, see: (t, n, f) => r.push([t, n.pitch, n.flap, n.brake, f.snap]) });
  if (f.snaps) { ok(Math.max(...r.map(q => q[1])) > 0.8 && Math.max(...r.map(q => q[2])) > 0.7, 'a snap turn: tail and flaps thrown right over'); ok(Math.min(...r.map(q => q[1])) < -0.15, 'and the tail catches it'); } else console.log('     (no snap turn flown)');
}
{ // the wings themselves, every aircraft: they settle, they stay within reason at any picture rate, a missile let go moves one of them only
  for (const id of IDS) {
    const m = buildAircraft(id), { tip, from, half } = flexOf(m), out = [];
    for (const dt of [1 / 30, 1 / 60, 1 / 120]) { const X = new Flex(); X.fit(m); X.update(dt, 1); let most = 0; for (let t = 0; t < 3; t += dt) { X.update(dt, 7, 0, t < 1 ? 1 : 0); most = Math.max(most, X.up[0]); } out.push([X.up[0], most]); }
    const X = new Flex(); X.fit(m); X.update(DT, 1); const was = X.up[0]; X.letGo(half * 0.7); let kick = 0; for (let i = 0; i < 90; i++) { X.update(DT, 1); kick = Math.max(kick, X.up[0] - was); } const still = Math.abs(X.up[0] - was) + Math.abs(X.up[1] - was);
    const wild = out.some(o => o[1] > 1.35 || !(o[0] > 0.6 && o[0] < 1)) || Math.abs(out[0][0] - out[2][0]) > 0.02;
    ok(!wild && still < 0.01 && kick * tip < 0.08 && (tip < 0.06 || kick * tip > 0.004), `${id}: at 9 G ${(tip * 100).toFixed(0)} cm at ${half.toFixed(1)} m, from ${from.toFixed(1)} m; a missile gone ${(kick * tip * 100).toFixed(1)} cm`);
    X.rest(); ok(X.lift(half) === 0, id + ' stands straight');
    // nothing that does not bend may stand where the wing does
    for (const [n, g] of Object.entries(m.parts)) { const kind = m.materials?.[n] ?? n; if (!g?.isBufferGeometry || /^(skin|dark|lights|gear|tyre|frame|blade)$/.test(kind)) continue; g.computeBoundingBox(); const x = Math.max(g.boundingBox.max.x, -g.boundingBox.min.x), off = tip * (Math.max(0, x - from) / (half - from)) ** 2; ok(off < 0.012, `${id}: ${n} (${kind}) reaches ${x.toFixed(2)} m, ${(off * 100).toFixed(1)} cm out of place at 9 G`); }
    for (const mv of m.movers) if (!/^(skin|gear|tyre|frame|blade)$/.test(mv.material ?? 'skin')) { const off = tip * (Math.max(0, Math.abs(mv.rest.x) - from) / (half - from)) ** 2; if (off > 0.012) ok(false, `${id}: ${mv.name} (${mv.material}) does not bend`); }
  }
}
console.log(bad ? `${bad} FAILED` : 'all pass'); process.exit(bad ? 1 : 0);
