// Rock is hard (src/scrape.js): the real flight model against the real walls of the gorge. No browser.
// usage: node tools/scrapetest.node.mjs [table]
import * as THREE from 'three';
import { CameraRig, Flight } from '../src/flight.js';
import { buildIslands, heightAt } from '../src/island-shape.js';
import { airMesh, keepOut, publish } from '../src/gorge.js';
import { Scrape, between, rockSoon, solidAt } from '../src/scrape.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const islands = buildIslands(), isl = islands.find(i => i.kind === 'gorge'), ground = (x, z) => heightAt(islands, x, z);
// the ground as it is DRAWN: two flat triangles a square, split the way scenery.js splits them. On a sheer face it stands up to ten metres off heightAt's smooth one
const drawn = (x, z) => {
  const { n, cell, h, radius } = isl, u = (x - isl.x + radius) / cell, v = (z - isl.z + radius) / cell, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
  if (i < 0 || j < 0 || i >= n || j >= n) return ground(x, z);
  const o = j * (n + 1) + i, a = h[o], b = h[o + 1], c = h[o + n + 1], d = h[o + n + 2];
  if (Math.abs(a - d) < Math.abs(b - c)) return s > t ? a + (b - a) * s + (d - b) * t : a + (d - c) * s + (c - a) * t;
  return s + t < 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t);
};
const line = publish(isl, ground, airMesh((x, z) => ground(isl.x + x, isl.z + z)).falls), DEG = Math.PI / 180;
const key = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false };
const jet = (x, y, z, hdg, speed) => {
  const f = new Flight({ pitch: 0 }); f.ground = ground; f.walls = g => keepOut(g, isl, ground);
  f.pos.set(x, y, z); f.heading = hdg; f.pitch = f.bank = 0; f.speed = speed; f._sync(); f.path.copy(f.forward); f.rocky = true;
  return f;
};
// Fly for `secs`; what it cost until the jet was lost or the time was up. steer(f, t) gives the stick.
const fly = (f, secs, steer = null, hz = 60) => {
  const s = new Scrape(), out = { crash: 0, touches: 0, cost: 0, first: 0, into: 0, frames: 0, warn: 0, warnAt: -1, crashAt: -1, at: -1, inside: 0, looks: 0 };
  let last = Math.atan2(f.path.z, f.path.x);
  for (let i = 0; i < secs * hz; i++) {
    f.update(1 / hz, steer ? { ...key, ...steer(f, i / hz) } : key);
    const what = s.step(1 / hz, f, ground);
    if (ground(f.pos.x, f.pos.z) > f.pos.y) out.inside++;
    if (what) { out.frames++; if (what === 'touch') { out.touches++; if (out.touches === 1) { out.at = i / hz; out.first = s.cost; out.into = s.into; } } else if (what === 'crash' && !out.touches) out.into = s.into; out.cost += s.cost; }
    if (what === 'crash') { out.crash = 1; out.crashAt = i / hz; break; }
    if (i % Math.round(hz / 10) === 0) {
      const h = Math.atan2(f.path.z, f.path.x), turn = Math.atan2(Math.sin(h - last), Math.cos(h - last)) * 10; last = h;
      if (between(line, f.pos)) { out.looks++; if (rockSoon(f, ground, i ? turn : 0)) { out.warn++; if (out.warnAt < 0) out.warnAt = i / hz; } }
    }
  }
  return out;
};
const head = (fx, fz) => Math.atan2(-fx, -fz);

// ---- into the walls at one angle after another, both sides, all along the gorge
let inside = 0, high = 0; const odd = [];
const rows = [], met = [0, 1, 2, 3, 4].map(() => ({ n: 0, crash: 0, now: 0, first: 0, cost: 0 }));      // (met: by how straight in the first touch was, in fifths)
for (const deg of [8, 15, 25, 35, 50, 70, 90]) for (const speed of [180, 260, 420]) {
  const row = { deg, speed, n: 0, crash: 0, touched: 0, first: 0, cost: 0, warned: 0 };
  for (let i = 8; i < line.length - 8; i += 6) for (const side of [-1, 1]) {
    const p = line[i], a = p.heading + side * deg * DEG, nx = -Math.sin(p.heading) * side, nz = Math.cos(p.heading) * side;
    let d = 60; while (d < 400 && ground(p.x + nx * d, p.z + nz * d) < 80) d += 4;          // (where the wall is, across from here: start 130 m short of it, along the way to be flown)
    if (d >= 400) continue;
    const f = jet(p.x + nx * d - Math.cos(a) * 130, 110, p.z + nz * d - Math.sin(a) * 130, head(Math.cos(a), Math.sin(a)), speed);
    const o = fly(f, 2);
    if (o.frames) { const m = met[Math.min(4, Math.floor(o.into * 5))]; m.n++; m.crash += o.crash; if (o.crash && (o.at < 0 || o.crashAt - o.at < 0.5)) m.now++; m.first += o.first; m.cost += o.crash ? 0 : o.cost; }
    inside += o.inside; high = Math.max(high, f.pos.y);
    if (deg >= 70 && !o.crash) odd.push(`${deg} ${speed} ${i} ${side} touches ${o.touches} into ${o.into.toFixed(2)} at ${o.at.toFixed(2)} y ${f.pos.y.toFixed(0)}`);
    row.n++; row.crash += o.crash; if (o.frames) { row.touched++; row.first += o.first; row.cost += o.cost; } if (o.crash && o.warnAt >= 0 && o.warnAt < o.crashAt) row.warned++;
  }
  rows.push(row);
}
if (process.argv[2] === 'table') console.table(met.map((m, i) => ({ into: i / 5, n: m.n, crash: m.crash, now: m.now, first: +(m.first / m.n).toFixed(1), cost: +(m.cost / (m.n - m.crash || 1)).toFixed(1) })));
if (process.argv[2] === 'rows') console.log(odd.join('\n')), console.table(rows.map(r => ({ ...r, first: +(r.first / (r.touched || 1)).toFixed(1), cost: +(r.cost / (r.touched || 1)).toFixed(1) })));
const of = (lo, hi) => rows.filter(r => r.deg >= lo && r.deg <= hi).reduce((s, r) => ({ n: s.n + r.n, crash: s.crash + r.crash, warned: s.warned + r.warned, touched: s.touched + r.touched, cost: s.cost + r.cost }), { n: 0, crash: 0, warned: 0, touched: 0, cost: 0 });
const straight = of(70, 90), slant = met[0].n + met[1].n;
check('flown straight into a wall the jet is lost', straight.crash / straight.n > 0.85, `${straight.crash} of ${straight.n}`);
check('a wall met at a slant is a scrape, hardly ever the end', met[0].now + met[1].now + met[2].now === 0, `${met[0].now + met[1].now + met[2].now} of ${slant + met[2].n} lost within half a second of a touch at under 37 degrees`);
check('never inside the rock, nor carried up over the rim by it', inside === 0 && high < 330, `${inside} frames inside, ${Math.round(high)} m at the highest`);
check('the ground warning comes before nearly every crash', of(35, 90).warned / of(35, 90).crash > 0.9, `${of(35, 90).warned} of ${of(35, 90).crash}`);
export { fly, jet, head, line, ground, key, check };

// ---- flown down the middle by a pilot who follows the line: no touch, and the warning keeps quiet
{
  let touches = 0, warn = 0, looks = 0, done = 0;
  for (const way of [1, -1]) for (const speed of [200, 260, 330]) {
    const L = way > 0 ? line : [...line].reverse(), p = L[4], f = jet(p.x, 95, p.z, head(Math.cos(p.heading) * way, Math.sin(p.heading) * way), speed);
    let k = 4;
    const o = fly(f, 60, g => {
      while (k < L.length - 1 && Math.hypot(L[k].x - g.pos.x, L[k].z - g.pos.z) < g.speed * 1.1) k++;
      const want = head(L[k].x - g.pos.x, L[k].z - g.pos.z), e = Math.atan2(Math.sin(want - g.heading), Math.cos(want - g.heading));
      return { x: Math.max(-1, Math.min(1, -e * 3)), y: Math.max(-0.4, Math.min(0.4, (g.pos.y - 95) * 0.01)) };
    });
    if (k >= L.length - 1) done++;
    touches += o.touches; warn += o.warn; looks += o.looks;
  }
  check('flown through down the middle: no touch', touches === 0 && done === 6, `${touches} touches, ${done} of 6 came out the other end`);
  check('...and the ground warning is quiet nearly all the way', warn / looks < 0.04, `${warn} of ${looks} looks`);
}
// ---- under and into the arches
for (const [i, a] of line.arches.entries()) {
  const fx = Math.cos(a.heading), fz = Math.sin(a.heading);
  const o = fly(jet(a.x - fx * 700, 90, a.z - fz * 700, head(fx, fz), 260), 4), h = fly(jet(a.x - fx * 700, (a.top + a.under) / 2, a.z - fz * 700, head(fx, fz), 260), 4);
  check(`arch ${i + 1}: under it nothing, into it the end`, !o.frames && !!h.crash, `warned ${(h.crashAt - h.warnAt).toFixed(2)} s before`);
  let cost = 0; for (let y = a.under - 14; y < a.under - 2; y += 3) { const g = fly(jet(a.x - fx * 700, y, a.z - fz * 700, head(fx, fz), 260), 4); if (g.crash) cost++; }
  check(`arch ${i + 1}: just under its edge is a scrape`, cost === 0, `${cost} of 4 crashed`);
}
{ // the fight's own rule for meeting the ground must leave the walls to this one: along a wall at a slant, the real fight on
  const { Combat } = await import('../src/combat.js');
  globalThis.document ??= { getElementById: () => null, createElement: () => ({ getContext: () => null, style: {} }) };
  let flown = 0; const lost = [0, 0];
  for (let i = 10; i < line.length - 10; i += 5) for (const side of [-1, 1]) for (const rocky of [0, 1]) {
    const p = line[i], a = p.heading + side * 0.3, nx = -Math.sin(p.heading) * side, nz = Math.cos(p.heading) * side;
    let d = 60; while (d < 400 && ground(p.x + nx * d, p.z + nz * d) < 60) d += 4;
    const f = jet(p.x + nx * d - Math.cos(a) * 130, 90, p.z + nz * d - Math.sin(a) * 130, head(Math.cos(a), Math.sin(a)), 260), s = new Scrape();
    const C = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight: f });
    C.ground = ground; C.setEnabled(false); C.player.invuln = 0;
    let rubbed = false, end = false;
    for (let k = 0; k < 240 && !end && !C.player.dead; k++) { f.update(1 / 60, key); f.rocky = !!rocky && s.judge(between(line, f.pos), k / 60); end = s.step(1 / 60, f, ground) === 'crash'; if (f.rub.on) rubbed = true; C.update(1 / 60, key, k / 60); if (C.player.dead && process.argv[2] === 'why') console.log(rocky, f.rocky, k, f.pos.y.toFixed(0), ground(f.pos.x, f.pos.z).toFixed(0), f.forward.y.toFixed(2), C.player.vy.toFixed(0)); }
    if (rocky && rubbed && !end) flown++; if (C.player.dead && !end) lost[rocky]++;
  }
  check('a slide along a wall is not also counted as flying into the ground', lost[1] === 0, `${lost[1]} of ${flown} lost (${lost[0]} by the old rule)`);
}
{ // the view from behind while the jet slides along a wall: is there rock between the camera and the jet?
  let seen = 0, frames = 0, jolt = 0, off = 0, wing = 0, near = 0;
  for (let i = 10; i < line.length - 10; i += 2) for (const side of [-1, 1]) {
    const p = line[i], a = p.heading + side * 0.3, nx = -Math.sin(p.heading) * side, nz = Math.cos(p.heading) * side;
    let d = 60; while (d < 400 && ground(p.x + nx * d, p.z + nz * d) < 60) d += 4;
    const f = jet(p.x + nx * d - Math.cos(a) * 130, 90, p.z + nz * d - Math.sin(a) * 130, head(Math.cos(a), Math.sin(a)), 260), cam = new THREE.PerspectiveCamera(), rig = new CameraRig(cam), look = { x: 0, y: 0, lookX: 0, lookY: 0 }, was = new THREE.Vector3(), now = new THREE.Vector3();
    rig.mode = 'chase';
    for (let k = 0; k < 150; k++) {
      f.update(1 / 60, { ...key, x: side * 0.3 }); rig.update(1 / 60, f, look, 2.1, null);
      const c = cam.position, q = f.pos; let hid = false;
      for (let s = 0; s < 0.75; s += 0.05) if (solidAt(ground, c.x + (q.x - c.x) * s, c.y + (q.y - c.y) * s, c.z + (q.z - c.z) * s)) hid = true;
      frames++; if (hid) seen++;
      if (f.rub.on) near++;
      for (const t of [-6.7, 6.7]) if (drawn(q.x + f.right.x * t, q.z + f.right.z * t) > q.y + f.right.y * t) wing++;
      now.subVectors(c, q); if (k > 3) jolt = Math.max(jolt, now.distanceTo(was)); was.copy(now);
      cam.updateMatrixWorld(); off = Math.max(off, Math.abs(q.clone().project(cam).x));
    }
  }
  check('...and hardly ever a wing tip (he may be as near to it as his wings reach: src/reach.js)', wing < frames * 0.003, `${wing} wing tips in the rock in ${frames} frames, ${near} of them touching it`);
  check('sliding along the walls the jet stays in sight from behind', seen / frames < 0.01, `rock in front of it ${(seen / frames * 100).toFixed(1)}% of the time`);
  check('...the camera moves gently, and the jet is near the middle', jolt < 3 && off < 0.4, `${jolt.toFixed(1)} m in a frame at most, the jet ${off.toFixed(2)} from the middle`);
}
check('it does nothing without rock', new Scrape().step(1 / 60, { rub: { on: false } }, ground) === '');
console.log(`scrape: ${fails ? fails + ' FAILED' : 'all passed'}`);
process.exit(fails ? 1 : 0);
