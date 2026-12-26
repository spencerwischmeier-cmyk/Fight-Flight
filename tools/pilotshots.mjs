// Staged pictures of round 11's pilots, for tools/shot.mjs: a named ace in one of the player's own aircraft (close, far, and with
// his flares out), jets running up the gorge ahead of the player, and guns on its ledges.
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs '' "$(node tools/pilotshots.mjs [names])"          (pictures land in shots/r11-*.png)
import { gorge } from './pilotwatch.node.mjs';
const boot = `if (!window.__r11) { window.__r11 = 1; const c = window.__flight.game.combat, up = c.update.bind(c), V = c.player.vel.constructor; window.__at = (x, y, z) => new V(x, y, -z).applyQuaternion(window.__flight.flight.quat).add(window.__flight.flight.pos); c.update = (dt, i, t) => { window.__s11?.(c, window.__flight.flight, window.__at, window.__n11++); up(dt, i, t); }; }`;
const act = (sky, body) => `${boot} window.__flight.game.scenery.setSky('${sky}'); window.__n11 = 0; window.__k11 = {}; { const c = window.__flight.game.combat; for (const m of c.missiles) m.alive = false; for (const e of c.enemies) { c._clear(e); e.wreck = false; e.sink = 0; } } window.__s11 = (c, f, at, n) => { ${body} };`.replaceAll('this.', 'window.__k11.');
const hud = { w: 844, h: 390, ui: true, advance: true }, out = n => `shots/r11-${n}.png`;
const on = (i, high = 120) => { const p = gorge[i]; return { pos: [p.x, high, p.z], hdg: (-p.heading - Math.PI / 2) * 180 / Math.PI }; };
const ace = (craft, paint, x, y, z, turn, tick = '') => `if (!n) { this.A = c.spawnAce({ name: 'Corvin Hale', aircraft: '${craft}', paint: '${paint}', trick: 'over', hold: 99, distance: 3000 }); this.A.pos.copy(at(${x}, ${y}, ${z})); c.target = this.A; } const e = this.A; e.pos.copy(at(${x}, ${y}, ${z})); e.fwd.copy(f.forward).applyAxisAngle(f.up, ${turn}); e.bank = 0.5; e.burn = 1; for (let k = 0; k < 6; k++) c.friendMids.work(20); ${tick}`;
const FLAK = `f.pos.y = 700; f.pitch = 0; f.bank = 0; if (!n) this.F = { flakT: 0 }; else if (n > 2) c._flakAt(this.F, 1 / 60, 1500, c.player, { flakHit: 8, flakNear: 55, flakEvery: 0.7 });`;
const S = {
  ace: { ...hud, out: out('ace'), skip: 40, eval: act('noon', ace('vg31', '#7a1420', 14, 5, 62, 0.9)) },
  ace2: { ...hud, out: out('ace2'), skip: 40, eval: act('dusk', ace('dl9', '#d9b13c', -40, 14, 210, -0.7)) },
  flares: { ...hud, out: out('flares'), skip: 70, eval: act('noon', ace('sf26', '#20242c', 60, 25, 420, 0.4, `if (n === 20) e.hp = e.maxHp * 0.25;`)) },
  run: { ...hud, out: out('run'), skip: 150, ...on(38), eval: act('noon', `if (!n) c.spawn(3, { kind: 'fighter', route: { from: ${43 / 90}, run: true, high: 110 }, hold: 99 }); f.pos.y = 120; f.pitch = 0; f.bank = 0;`) },
  ledge: { ...hud, out: out('ledge'), skip: 30, ...on(20), eval: act('noon', `if (!n) { const L = c.ledges({ least: 60 }).filter(l => l.t > 0.25 && l.t < 0.32).slice(0, 4); c.spawnSites(L.map(l => ({ kind: 'gun', x: l.x, z: l.z }))); }`) },
  // round 12: one badly hurt running for home low over the sea; four bombers in their box; one who means to ram
  home: { ...hud, out: `shots/r12-home.png`, skip: 150, eval: act('noon', `f.pos.y = 420; f.pitch = -0.02; f.bank = 0; if (!n) { const [e] = c.spawn(1, { distance: 700, height: 330 }); this.E = e; e.pos.copy(at(60, -120, 420)); e.fwd.copy(f.forward); e.hp = e.maxHp * 0.4; e.made = true; e.leaves = true; c.target = e; } if (n === 2) { const e = this.E; e.wound = 2; import('./src/wounded.js').then(m => m.goHome(c, e)); } if (n > 2 && this.E) { this.E.homeX = f.forward.x; this.E.homeZ = f.forward.z; c.target = this.E; }`) },
  box: { ...hud, out: `shots/r12-box.png`, skip: 40, eval: act('dusk', `if (!n) { this.B = c.spawn(4, { kind: 'heavy', distance: 4000 }); const a = this.B[0].pos.clone(), g = at(-60, 40, 620); for (const e of this.B) { e.pos.sub(a).add(g); } c.target = this.B[2]; c.player.invuln = 99; }`) },
  ram: { ...hud, out: `shots/r12-ram.png`, skip: 60, eval: act('noon', `if (!n) { const [e] = c.spawn(1, { distance: 2200 }); e.hp = e.maxHp * 0.4; e.made = true; e.wound = 2; c.target = e; e.pos.copy(at(120, 30, 1050)); e.fwd.copy(f.forward).negate(); import('./src/wounded.js').then(m => m.spite(c, e)); }`) },
  // round 13: a friend with somebody on his tail, brought across the nose; the ninth wave's pair as it arrives; the wingman going over while the player rolls out
  help: { ...hud, out: `shots/r13-help.png`, skip: 70, eval: act('noon', `if (!n) { const [f1] = c.spawnFriends(1, {}), [e] = c.spawn(1, { distance: 900, hold: 99 }); this.F = f1; this.E = e; f1.hp = f1.maxHp * 0.5; f1.pos.copy(at(70, 24, 330)); f1.fwd.copy(f.forward); f1.away = true; e.pos.copy(at(-10, 12, 190)); e.fwd.copy(f.forward); e.prey = f1; e.preyT = 99; f1.chaseT = 3; } this.E.preyT = 9;`) },
  duo: { ...hud, out: `shots/r13-duo.png`, skip: 60, eval: act('dusk', `if (!n) { c._friendKind('sf26'); c.enabled = true; c.wave = 8; c.waveTimer = 0; } if (n === 1) { c.enabled = false; c.enemies.filter(e => e.alive && e.ace).forEach((e, i) => { e.pos.copy(at(i ? 34 : -26, i ? 14 : 2, i ? 150 : 95)); e.fwd.copy(f.forward).applyAxisAngle(f.up, i ? 0.5 : -0.6); e.cooldown = 99; }); }`) },
  over: { ...hud, out: `shots/r13-over.png`, skip: 330, eval: act('noon', `f.pos.y = 90; f.pitch = 0; f.bank = 0; if (!n) { c.spawnFriends(1, {}); import('./src/wingman.js').then(m => { this.W = m; m.coverBegins(c, 'free'); }); } if (this.W) this.W.coverStep(c, 1 / 60, { way: { dx: f.forward.x, dz: f.forward.z, y: 30 }, phase: 'roll' });`) },
  // round 14: the first flak of an escort, thrown round him and not at him, with the word for it; the same a little later
  flak: { ...hud, out: `shots/r14-flak.png`, skip: 134, eval: act('noon', FLAK) },
  flak2: { ...hud, out: `shots/r14-flak2.png`, skip: 178, eval: act('dusk', FLAK) },
};
const want = process.argv.slice(2);
console.log(JSON.stringify(Object.entries(S).filter(([k]) => !want.length || want.includes(k)).map(([, v]) => v)));
