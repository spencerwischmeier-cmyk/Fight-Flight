// The tunnels of the Highstair flown in Node: is there rock over them, do they open at both ends, does he come through all seven both ways, and what does it cost him?  node tools/peaksbore.node.mjs
import { areaOf } from '../src/areas/areas.js';
import { LINE, TUNNELS } from '../src/areas/peaks-line.js';
import { bore, under, roof, wayIn, place } from '../src/areas/peaks-bore.js';
import { Flight } from '../src/flight.js';
import { Scrape } from '../src/scrape.js';
import { keepOut } from '../src/gorge.js';
import { layRiver } from '../src/river-run.js';
const it = areaOf('peaks'), MID = 32768, G = it.heightAt, H = it.heights; let bad = 0; const ok = (k, t) => { if (!k) { bad++; console.log('FAILED', t); } };
for (const t of TUNNELS) { let thin = 1e9, at = 0; for (let s = t.from + 125; s < t.to - 124; s += 20) for (const u of [-t.w * 0.45, 0, t.w * 0.45, t.hall && s > t.hall.from && s < t.hall.to ? t.w / 2 + t.hall.deep : 0]) { const p = LINE.place(s, u, 0, {}), o = H.at(p.x, p.z) - p.y - roof(t, s, u); if (o < thin) { thin = o; at = s; } }
  const ends = [t.from - 20, t.from + 10, t.to - 10, t.to + 20].map(s => { let m = -1e9; for (const u of [-t.w * 0.45, -20, 0, 20, t.w * 0.45]) { const p = LINE.place(s, u, 0, {}); m = Math.max(m, H.at(p.x, p.z) - p.y); } return Math.round(m); }); console.log(t.name.padEnd(18), 'rock over it', Math.round(thin), 'm at', at, '; the ground at its mouths over the rails', ends.join(' ')); ok(thin > 6, t.name + ' is bare'); ok(Math.max(...ends) < 20, t.name + ': a mouth is blocked'); }
const scenery = () => ({ walled: it.walled, heightAt: G });
for (const help of [false, true]) for (const t of TUNNELS) for (const up of [1, -1]) {
  let through = 0, all = 0, cost = 0, low = 1e9, high = 0, touches = 0; for (const off of [-30, 0, 30]) for (const v of help ? [240] : [200, 300]) {
    const f = new Flight({ pitch: 0 }), S = scenery(), rock = new Scrape(), box = { x: MID, z: MID, radius: H.half }; f.ground = G; f.walls = q => keepOut(q, box, G, 40, false, it.area.high); layRiver(it, f, S); bore.inside = false; bore.t = null; bore.help = help; let now = 0, lost = false; all++;
    const s0 = up > 0 ? t.from - 900 : t.to + 900, a = LINE.place(s0, off, help ? 110 : 60, {}); f.pos.set(a.x + MID, a.y, a.z + MID); f.heading = a.heading + (up > 0 ? 0 : Math.PI) + (help ? off * 0.004 : 0); f.levelOut(); f.speed = v; let done = false, was = 0;
    for (let k = 0; k < 60 * 60 && !lost && !done; k++) {
      const i = { x: 0, y: 0, yaw: 0, boost: 0, brake: f.speed > v ? 0.6 : 0, level: true, gun: false, highG: false }, b = LINE.beside(f.pos.x - MID, f.pos.z - MID, f.pos.y); if (!b) { break; }
      if (!help || bore.inside) { const p = LINE.place(b.s + up * Math.max(160, f.speed), 0, 58, {}), dx = p.x + MID - f.pos.x, dz = p.z + MID - f.pos.z, q = Math.atan2(dx * f.right.x + dz * f.right.z, dx * f.forward.x + dz * f.forward.z), l = Math.hypot(dx, dz); if (!help) { i.x = Math.max(-1, Math.min(1, q * 2.6)); i.level = Math.abs(q) < 0.03; i.y = Math.max(-0.5, Math.min(0.8, 0.35 * Math.abs(i.x) + (Math.atan2(p.y - f.pos.y, l) - Math.asin(f.forward.y)) * 2.2)); } }
      f.update(1 / 60, i); now += 1 / 60; if (k % 6 === 0) f.rocky = rock.judge(!!S.walled(f.pos), now); const w = rock.step(1 / 60, f, G); if (w === 'touch') touches++; if (w === 'crash') lost = true; cost += rock.cost;
      if (bore.inside && bore.in > 0) { was = bore.s; low = Math.min(low, bore.up); high = Math.max(high, bore.up); } if (was && !bore.inside && (up > 0 ? was > t.to - 120 : was < t.from + 120)) done = true;
    } if (done) through++; else if (!help) console.log(`   ${t.name} ${up > 0 ? 'up' : 'down'} from ${off} m aside at ${v}: as far as ${Math.round(was - t.from)} of ${t.to - t.from}${lost ? ', lost' : ''}, at ${Math.round(f.pos.x - MID)} ${Math.round(f.pos.y)} ${Math.round(f.pos.z - MID)}`);
  } console.log(`${help ? 'hands off, led in' : 'flown'}  ${t.name} ${up > 0 ? 'up' : 'down'}: ${through} of ${all}, armour ${(cost / all).toFixed(1)}, touches ${touches}, between ${Math.round(low)} and ${Math.round(high)} m over the rails`); if (!help) ok(through === all, `${t.name} flown`); }
bore.help = false; bore.inside = false; { const p = LINE.place(TUNNELS[5].from + 800, 0, 50, {}); ok(under(p.x, p.z) === null && under(p.x, p.z, p.y) !== null && under(p.x, p.z, p.y + 200) === null, 'who asks'); const a = { x: p.x + MID, y: p.y, z: p.z + MID }, b = { x: a.x + 1500, y: p.y + 400, z: a.z }; ok(it.landBetween(a, b), 'seen through the mountain'); }
const t0 = performance.now(); for (let i = 0; i < 1e6; i++) under(-20000 + (i * 37) % 40000, -20000 + (i * 91) % 40000, 1500); console.log(`a million questions: ${(performance.now() - t0).toFixed(0)} ms`); console.log(bad ? `${bad} FAILED` : 'all well'); process.exitCode = bad ? 1 : 0;
