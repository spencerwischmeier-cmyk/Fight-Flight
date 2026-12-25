// Staged pictures of round 11's pilots, for tools/shot.mjs: a named ace in one of the player's own aircraft (close, far, and with
// his flares out), jets running up the gorge ahead of the player, and guns on its ledges.
//   flock -w 300 /tmp/chrome.lock node tools/shot.mjs '' "$(node tools/pilotshots.mjs [names])"          (pictures land in shots/r11-*.png)
import { gorge } from './pilotwatch.node.mjs';
const boot = `if (!window.__r11) { window.__r11 = 1; const c = window.__flight.game.combat, up = c.update.bind(c), V = c.player.vel.constructor; window.__at = (x, y, z) => new V(x, y, -z).applyQuaternion(window.__flight.flight.quat).add(window.__flight.flight.pos); c.update = (dt, i, t) => { window.__s11?.(c, window.__flight.flight, window.__at, window.__n11++); up(dt, i, t); }; }`;
const act = (sky, body) => `${boot} window.__flight.game.scenery.setSky('${sky}'); window.__n11 = 0; window.__k11 = {}; { const c = window.__flight.game.combat; for (const m of c.missiles) m.alive = false; for (const e of c.enemies) { c._clear(e); e.wreck = false; e.sink = 0; } } window.__s11 = (c, f, at, n) => { ${body} };`.replaceAll('this.', 'window.__k11.');
const hud = { w: 844, h: 390, ui: true, advance: true }, out = n => `shots/r11-${n}.png`;
const on = (i, high = 120) => { const p = gorge[i]; return { pos: [p.x, high, p.z], hdg: (-p.heading - Math.PI / 2) * 180 / Math.PI }; };
const ace = (craft, paint, x, y, z, turn, tick = '') => `if (!n) { this.A = c.spawnAce({ name: 'Corvin Hale', aircraft: '${craft}', paint: '${paint}', trick: 'over', hold: 99, distance: 3000 }); this.A.pos.copy(at(${x}, ${y}, ${z})); c.target = this.A; } const e = this.A; e.pos.copy(at(${x}, ${y}, ${z})); e.fwd.copy(f.forward).applyAxisAngle(f.up, ${turn}); e.bank = 0.5; e.burn = 1; for (let k = 0; k < 6; k++) c.friendMids.work(20); ${tick}`;
const S = {
  ace: { ...hud, out: out('ace'), skip: 40, eval: act('noon', ace('vg31', '#7a1420', 14, 5, 62, 0.9)) },
  ace2: { ...hud, out: out('ace2'), skip: 40, eval: act('dusk', ace('dl9', '#d9b13c', -40, 14, 210, -0.7)) },
  flares: { ...hud, out: out('flares'), skip: 70, eval: act('noon', ace('sf26', '#20242c', 60, 25, 420, 0.4, `if (n === 20) e.hp = e.maxHp * 0.25;`)) },
  run: { ...hud, out: out('run'), skip: 150, ...on(38), eval: act('noon', `if (!n) c.spawn(3, { kind: 'fighter', route: { from: ${43 / 90}, run: true, high: 110 }, hold: 99 }); f.pos.y = 120; f.pitch = 0; f.bank = 0;`) },
  ledge: { ...hud, out: out('ledge'), skip: 30, ...on(20), eval: act('noon', `if (!n) { const L = c.ledges({ least: 60 }).filter(l => l.t > 0.25 && l.t < 0.32).slice(0, 4); c.spawnSites(L.map(l => ({ kind: 'gun', x: l.x, z: l.z }))); }`) },
};
const want = process.argv.slice(2);
console.log(JSON.stringify(Object.entries(S).filter(([k]) => !want.length || want.includes(k)).map(([, v]) => v)));
