// Staged pictures of the six ends and of what they leave behind (round 12), for tools/shot.mjs. The player is carried along beside what falls.
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs '?still=1&nosw=1' "$(node tools/weaponendshots.mjs [names])"     (pictures land in shots/end-*.png)
const boot = `if (!window.__r12) { window.__r12 = 1; const c = window.__flight.game.combat, up = c.update.bind(c), V = c.player.vel.constructor; window.__at = (x, y, z) => new V(x, y, -z).applyQuaternion(window.__flight.flight.quat).add(window.__flight.flight.pos); c.update = (dt, i, t) => { window.__s12?.(c, window.__flight.flight, window.__at, window.__n12++); up(dt, i, t); }; }`;
const act = (sky, body) => `${boot} window.__flight.game.scenery.setSky('${sky}'); window.__n12 = 0; { const c = window.__flight.game.combat; for (const m of c.missiles) m.alive = false; for (const e of c.enemies) { c._clear(e); e.sink = 0; } c._sweep(); for (const p of c.parts) p.alive = false; for (const R of [c.ribbons, c.trails]) for (const r of R.items) { r.used = r.open = false; r.dirty = true; } c.gunHeat = 9; } window.__k12 = {}; window.__s12 = (c, f, at, n) => { ${body} };`;
const pic = { w: 700, h: 330, advance: true }, out = n => `shots/end-${n}.png`;
// one of a kind shot down at a height on the first step, and followed: back metres behind it and below it by low
const fall = (end, kind, high, back, low, after = '', aside = 0) => `const K = window.__k12; if (!n) { f.pos.y = ${high}; K.e = c.spawn(1, { kind: '${kind}', hold: 99 })[0]; K.e.pos.copy(at(0, 0, 200)); K.e.fwd.copy(f.forward).applyAxisAngle(f.up, -0.9); K.e.vel.copy(K.e.fwd).multiplyScalar(230); K.e.hp = 1; } if (n === 2) { c.ends.force = '${end}'; c._hitEnemy(K.e, 999, 'missile'); }
  if (n > 2) { let p = K.e.pos; if (!(K.e.fall > 0)) for (const h of c.ends.hulks) if (h.on && !h.of) { const q = h.pieces.find(x => x.alive && x.loose); if (q) p = K.last = q.pos; } if (K.last && p === K.e.pos) p = K.last; f.pos.copy(p).addScaledVector(f.forward, -${back}); f.pos.x += ${aside}; f.pos.y = Math.max(48, p.y - ${low}); } ${after}`;
const mark = (land, secs) => `const K = window.__k12; if (n < 2) return; if (n === 2) { let x = f.pos.x, z = f.pos.z; if (${land}) { let best = 1e9; for (let i = -60; i < 60; i++) for (let j = -60; j < 60; j++) { const a = x + i * 400, b = z + j * 400, h = c.ground(a, b); if (h > 60 && h < 260) { const s = Math.abs(c.ground(a + 40, b) - h) + Math.abs(c.ground(a, b + 40) - h) + Math.hypot(i, j) * 0.5; if (s < best) { best = s; K.x = a; K.z = b; } } } } else { K.x = x; K.z = z; } K.y = Math.max(0, c.ground(K.x, K.z)); c.groundBlast({ x: K.x, y: K.y + 5, z: K.z, distanceToSquared: () => 0 }, 1.1, !${land}); c.scars.add({ x: K.x, y: K.y, z: K.z }, K.y, ${land ? 17 : 34}, 1); }
  f.pos.set(K.x, K.y + 95, K.z).addScaledVector(f.forward, -190); f.pos.y = K.y + 95;`;
const S = {
  wing: { ...pic, out: out('wing'), skip: 200, eval: act('noon', fall('wing', 'fighter', 1500, 70, 14)) },
  wingbig: { ...pic, out: out('wingbig'), skip: 150, eval: act('dusk', fall('wing', 'heavy', 1800, 120, 20)) },
  dive: { ...pic, out: out('dive'), skip: 300, eval: act('noon', fall('dive', 'fighter', 1600, 110, 10)) },
  roll: { ...pic, out: out('roll'), skip: 170, eval: act('noon', fall('roll', 'heavy', 1800, 120, 14)) },
  parts: { ...pic, out: out('parts'), skip: 105, eval: act('noon', fall('parts', 'fighter', 1500, 75, 8)) },
  ball: { ...pic, out: out('ball'), skip: 50, eval: act('dusk', fall('ball', 'ace', 1500, 110, 10)) },
  skip: { ...pic, out: out('skip'), skip: 300, eval: act('noon', fall('skip', 'fighter', 130, 90, -20, 'if (K.e.endN >= 1 && K.e.endN < 10 && K.n1 == null) K.n1 = n;')) },
  under: { ...pic, out: out('under'), skip: 640, eval: act('noon', fall('skip', 'heavy', 130, 130, -30)) },
  sea: { ...pic, out: out('sea'), skip: 660, eval: act('noon', mark(false)) },
  land: { ...pic, out: out('land'), skip: 660, eval: act('noon', mark(true)) },
};
const want = process.argv.slice(2);
console.log(JSON.stringify(Object.entries(S).filter(([k]) => !want.length || want.includes(k)).map(([, v]) => v)));
