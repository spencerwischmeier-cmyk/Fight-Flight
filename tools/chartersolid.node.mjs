// Signet's walls and roofs against a jet that doesn't look where it goes (act 8, SIGNET): hundreds of straight runs over the town, low and lower, and what comes of them: how many end in a crash, how many scrape, and whether he's ever inside a house. usage: node tools/chartersolid.node.mjs [runs 120]
import { Flight } from '../src/flight.js';
import { lay, scenery, MID } from './act8land.mjs';
import { over, topAt } from '../src/areas/charter-solid.js';
const runs = +(process.argv[2] ?? 120), dt = 1 / 60, S = scenery(); let n = 77; const R = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }, tally = {};
globalThis.document ??= undefined;
for (const [name, low, dive] of [['over the roofs', 105, 0], ['among them', 62, 0], ['down into them', 180, -0.16]]) {
  let crash = 0, scrape = 0, inside = 0, worst = 0, where = []; for (let k = 0; k < runs; k++) {
    const f = new Flight({ pitch: 0 }), C = { player: { dead: false }, level: { hit: 1 }, up: { hit: 1 }, _hurt(d, how) { if (how === 'crash') { this.player.dead = true; } } }, step = lay(f, C, S), a = R() * 6.283, x = 9000 + (R() - 0.5) * 7600, z = -2000 + (R() - 0.5) * 7600; f.pos.set(x + MID, low + 17, z + MID); f.heading = a; f.pitch = dive; f.bank = 0; f.speed = 190 + 160 * R(); f._sync?.();
    const inp = { x: 0, y: 0, yaw: 0, boost: 0.2, brake: 0, level: false, highG: false, gun: false }; let was = C.player.dead; for (let i = 0; i < 60 * 14 && !C.player.dead; i++) { inp.x = 0.2 * Math.sin(i * 0.01 + k); f.update(dt, inp); step(dt); const px = f.pos.x - MID, pz = f.pos.z - MID, t = over(px, pz, f.pos.y); if (t > f.pos.y + 9) { inside++; worst = Math.max(worst, t - f.pos.y); } } void was; if (C.player.dead) { crash++; if (where.length < 6) where.push([f.pos.x - MID, f.pos.y, f.pos.z - MID].map(Math.round).join(' ')); }
  }
  console.log(`${name}: ${runs} runs, ${crash} crashes, inside a house ${inside} steps (deepest ${worst.toFixed(0)} m)`, where.join(' | ')); void scrape; void topAt; void tally;
}
