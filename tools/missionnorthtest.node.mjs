// The second act at Hoarfell: do its places fit the land they are laid on (lanes among the icebergs, posts on level snow, lips over what they are to bury, boats on water,
// the courier's way clear of the rock), are the shapes it draws whole and cheap, and do its five new missions keep their rules? The flying is missionact2test's (its stand-ins).
// usage: node tools/missionnorthtest.node.mjs [land]       (land: without the flights)
import { spawnSync } from 'node:child_process';
import { buildIslands, heightAt, landBetween } from '../src/island-shape.js';
import { wear } from '../src/land-worn.js';
import { NORTH, THOLE, ROAD, bergAt } from '../src/north.js';
import { ACT_TWO, JOBS } from '../src/mission-act2.js';
import { glide } from '../src/mission-drover.js';
import { WAY } from '../src/mission-follow.js';
import { onWay } from '../src/mission-candle.js';
import { along, lengthOf } from '../src/mission-cornice.js';
import { slabShape, lipShape, roofShape, boatShape, lorryShape, hullShape, packShape } from '../src/mission-north-look.js';
let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const isles = buildIslands(); isles.forEach(s => wear(s)); const H = (x, z) => heightAt(isles, NORTH.x + x, NORTH.z + z), W = 65536, wrap = d => d - W * Math.round(d / W), of = id => ACT_TWO.find(m => m.id === id), DEG = Math.PI / 180;

// ---- all ten
check('ten missions, all in the north, each with a class, a medal, a page for the table with a line for every line of the briefing', ACT_TWO.length === 10 && ACT_TWO.every(m => m.act === 2 && m.area === 'north' && JOBS[m.id] && m.medal?.id === `clear-${m.id}` && m.medal.text && m.plan(m).lines.length === m.brief.length && m.plan(m).aims.length === m.phases.filter(p => p.plan !== false).length), ACT_TWO.map(m => m.id).join());
check('in the order of their story', ACT_TWO.map(m => m.id).join(' ') === 'long-swell small-light white-silence following-sea icebreaker candle-bay lights-out under-the-ice the-cornice evensong');
for (const m of ACT_TWO) {
  const isle = isles.find(i => i.name === m.goal.island), g = m.goal.town ?? isle, G = (x, z) => heightAt(isles, g.x + x, g.z + z), s = m.ship; if (!s) continue; let land = 0, l = Math.hypot(s.toward.x - s.x, s.toward.z - s.z); for (let k = -600; k < 3600; k += 100) land = Math.max(land, G(s.x + (s.toward.x - s.x) / l * k, s.z + (s.toward.z - s.z) / l * k)); check(`${m.name}: the Morrow lies in open water, and what is before her is water for ten minutes`, land === 0, String(land));
  const a = m.start.at; check('  he begins in clear air', a.y > G(a.x, a.z) + 100);
}
// ---- Small Light: from any of its six places a clear lane, in and out
{
  const m = of('small-light'), R = m.rescue, [ux, uz] = R.run, g = m.goal.town, G = (x, z) => heightAt(isles, g.x + x, g.z + z); let worst = 1e9, bergs = 0;
  for (const [x, z] of R.spots) { let near = 1e9; for (let s = -4200; s < 3600; s += 40) { const y = s < 0 ? glide(s) + (s < -2600 ? 60 : 0) : s < 1100 ? 5 : 5 + (s - 1100) * 0.12; for (const w of [-45, 0, 45]) { const h = G(x + ux * s - uz * w, z + uz * s + ux * w); if (h > 0) worst = Math.min(worst, y - h); } } for (let a = 0; a < 6.28; a += 0.1) for (let r = 60; r < 560; r += 20) if (bergAt(g.x + x + Math.cos(a) * r - NORTH.x, g.z + z + Math.sin(a) * r - NORTH.z) > 5) near = Math.min(near, r); if (near < 560) bergs++; }
  check('Small Light: the flying boat has a clear lane to every place the raft may be', worst > 15, String(worst)); check('  and nearly every one lies beside an iceberg', bergs >= 4, String(bergs));
}
// ---- White Silence: the posts stand on level snow with room over it
for (const [x, z] of of('white-silence').hunt.spots) { const h = H(x, z); let steep = 0, walls = 0; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; steep = Math.max(steep, Math.abs(H(x + Math.cos(a) * 40, z + Math.sin(a) * 40) - h) / 40); if (H(x + Math.cos(a) * 700, z + Math.sin(a) * 700) > h + 260) walls++; } check(`White Silence: ${x}, ${z} is a place for a post (${Math.round(h)} m)`, h > 50 && steep < 0.36 && walls <= 4, `${steep.toFixed(2)} ${walls}`); }
// ---- Following Sea: its way is clear of the land by the room its swings need, and sees no land for the first two thirds
{ let low = 1e9, where = ''; for (let i = 1; i < WAY.length; i++) for (let k = 0; k <= 1; k += 0.02) { const [a, b, y] = WAY[i - 1], [p, q, v] = WAY[i], x = a + (p - a) * k, z = b + (q - b) * k, l = Math.hypot(p - a, q - b), w = i > 8 ? 40 : 160; for (const s of [-w, 0, w]) { const h = heightAt(isles, x - (q - b) / l * s, z + (p - a) / l * s), room = y + (v - y) * k - h; if (h > 0 && room < low) { low = room; where = `${i}: ${Math.round(x - NORTH.x)}, ${Math.round(z - NORTH.z)}`; } } } check(`Following Sea: the courier's way is clear of rock and ice (by ${Math.round(low)} m, at ${where})`, low > 60); }
// ---- Candle Bay: the boats come by water
{ const m = of('candle-bay'), g = m.goal.town, B = m.boats; let dry = 0; for (let s = 0; s < B.left.at(-1); s += 25) { const w = onWay(B.way, s); if (heightAt(isles, g.x + w[0], g.z + w[1]) > 0) dry++; } check('Candle Bay: the boats have water under them all the way to the pier', dry === 0, String(dry)); }
// ---- The Cornice: every lip hangs high over what is to be buried, at the edge; the road is a road; the village lies under its own
{
  const m = of('the-cornice'), L = m.wall.lips; for (const l of L) { const t = H(...l.top), f = H(...l.foot), d = Math.hypot(l.top[0] - l.foot[0], l.top[1] - l.foot[1]); check(`The Cornice: ${l.name}: the snow lies ${Math.round(t - f)} m over it, ${Math.round(d)} m back`, t - f > 420 && d < 800); }
  let steep = 0, wet = 0; for (let s = 0; s < lengthOf(ROAD) - 20; s += 20) { const a = along(ROAD, s), b = along(ROAD, s + 20), h = H(a[0], a[1]); steep = Math.max(steep, Math.abs(H(b[0], b[1]) - h) / 20); if (h < 3) wet++; } check(`  a road a lorry can drive (1 in ${(1 / steep).toFixed(1)} at the steepest)`, wet === 0 && steep < 0.55, `${wet} ${steep}`);
  check('  the village is where its snow would fall', Math.hypot(THOLE.x - L[3].foot[0], THOLE.z - L[3].foot[1]) < 80);
}
// ---- Under the Ice: the slabs stand in the water before the front, not in it
for (const [x, z] of of('under-the-ice').front.slabs) check(`Under the Ice: open water before the slab at ${x}`, H(x, z + 90) <= 0 && Math.max(H(x, z - 70), H(x, z - 110)) > 20, `${H(x, z + 90)} ${H(x, z - 70)}`);
// ---- the shapes: whole, and few triangles
{
  const T = o => o.pos ? o.pos.length / 9 : o.attributes.position.count / 3, ok = o => (o.pos ?? Array.from(o.attributes.position.array)).every(Number.isFinite), top = of('the-cornice').wall.lips[0].top, h = H(...top), all = { slab: slabShape(1), lip: [lipShape((u, v) => H(top[0] + u, top[1] + v) - h)], roof: [roofShape(1)], boat: [boatShape()], lorry: [lorryShape()], hull: [hullShape()] }, n = {};
  for (const k in all) { n[k] = all[k].reduce((a, o) => a + T(o), 0); check(`the shape of the ${k} is whole`, all[k].every(ok)); } const P = packShape(); check('and cheap', n.slab < 340 && n.lip < 220 && n.roof < 220 && n.boat < 130 && n.lorry < 160 && n.hull < 140 && P.idx.length / 3 < 6000, JSON.stringify({ ...n, pack: P.idx.length / 3 })); console.log('     triangles:', JSON.stringify({ ...n, pack: P.idx.length / 3 }));
}
if (process.argv.includes('land')) { console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0); }
// ---- each flown: won by a good one, its story heard; lost by who does nothing, and in words
const fly = (id, dice, how = '', by = 'sharp', level = 'normal') => spawnSync(process.execPath, [new URL('./missionact2test.node.mjs', import.meta.url).pathname, level], { encoding: 'utf8', env: { ...process.env, ONLY: `${id}:${dice}${how ? ':' + how : ''}`, BY: by } }).stdout;
const LOST = { 'white-silence': null, icebreaker: 'through', 'candle-bay': 'le|last', 'under-the-ice': 'boat', 'the-cornice': 'leak' };
for (const id in LOST) {
  const m = of(id), won = [7, 11, 23].map(d => fly(id, d)).find(t => t.startsWith('won')) ?? ''; check(`${m.name}: a good pilot wins it`, !!won); console.log('     ' + won.split('\n')[0].slice(0, 200)); const said = won.split('\n')[2] ?? '', want = [...m.phases.flatMap(p => [p.start?.say, p.done?.say, ...(p.tips ?? []).map(t => t.say)]), m.calls.win].filter(Boolean), miss = want.filter(k => !said.includes(k)); check('  its story is heard', miss.length <= 1, miss.join(' '));
  if (LOST[id]) { const t = fly(id, 3, 'idle'); check('  whoever does nothing loses it, for its own reason', new RegExp(`^lost: (${LOST[id]})`).test(t), t.slice(0, 60)); }
}
check('The Cornice: snow on the village loses it', fly('the-cornice', 5, 'village').startsWith('lost: village'));
console.log(fails ? `FAILED ${fails}` : 'all passed'); process.exit(fails ? 1 : 0);
