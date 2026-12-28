// The hidden harbour (src/harbour.js) against the mission that is flown there (src/mission-raid.js): room for the hulls, ground under the guns and lamps, the flying boat's way free. usage: node tools/harbourtest.node.mjs
import { buildIslands, heightAt } from '../src/island-shape.js';
import { wear } from '../src/land-worn.js';
import { builder } from '../src/base.js';
import { HARBOUR as H, DOCKS, DECKS, MOLE, deckAt, buildHarbour, harbourLamps } from '../src/harbour.js';
import { LIGHTSOUT } from '../src/mission-raid.js';
import { SHIP_SCALE } from '../src/weapon-data.js';
let fails = 0; const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
const islands = buildIslands(); islands.forEach(s => wear(s)); const land = (x, z) => heightAt(islands, x, z), R = LIGHTSOUT.raid, G = LIGHTSOUT.goal.town, deck = (u, v) => deckAt(H.x + u, H.z + v), under = (u, v) => Math.max(deck(u, v), land(H.x + u, H.z + v));
check((H.x - G.x) % 65536 === 0 && G.z === H.z, 'laid round the mission\'s own middle');
R.hulls.forEach((h, k) => {
  const d = DOCKS[k]; check(d.u === h.x && d.v === h.z && d.heading === h.heading, `dock ${k}: where hull ${k} lies, turned as it is`);
  let hit = 0; const a = h.heading * Math.PI / 180, L = 85 * SHIP_SCALE, W = 11 * SHIP_SCALE; for (let s = -L; s <= L; s += 4) for (const w of [-W, W]) if (deck(h.x + Math.sin(a) * s + Math.cos(a) * w, h.z + Math.cos(a) * s - Math.sin(a) * w) > 0) hit++; check(!hit, `hull ${k} lies clear of the walls (${hit})`);
});
for (const w of R.warships) check(![-1, 0, 1].some(k => deck(w.x + 90 * k, w.z)), `the warship at ${w.x}, ${w.z} lies in open water`);
for (const l of R.lamps) if (l.ship == null) check(under(l.x, l.z) > 1, `lamp at ${l.x}, ${l.z} stands on something (${under(l.x, l.z).toFixed(1)} m)`);
for (const s of LIGHTSOUT.phases[0].groups.flatMap(g => g.sites ?? [])) check(under(s.x, s.z) > 1, `${s.kind} at ${s.x}, ${s.z} stands on something (${under(s.x, s.z).toFixed(1)} m)`);
{ let near = 1e9; const [ux, uz] = R.run; for (let s = -4000; s < 5000; s += 10) for (const w of [-24, 0, 24]) { const u = R.mole[0] + ux * s - uz * w, v = R.mole[1] + uz * s + ux * w; if (deck(u, v) > 0) near = Math.min(near, Math.abs(s)); } check(near > 8e8, 'the flying boat, 48 m wide, meets nothing on its way in or out'); const e = MOLE.at(-1), d = Math.hypot(e[0] - R.mole[0], e[1] - R.mole[1]); check(d < 75, `and rests ${d.toFixed(0)} m from the head of the mole`); }
const b = builder(), own = buildHarbour(b, land); let low = 0, high = 0; for (let i = 1; i < b.pos.length; i += 3) { low = Math.min(low, b.pos[i]); high = Math.max(high, b.pos[i] - Math.max(0, land(b.pos[i - 1], b.pos[i + 1]))); }
check(b.pos.every(Number.isFinite) && own.length / 4 === b.pos.length / 3, 'every corner whole'); check(b.idx.length / 3 < 13500 && b.pos.length / 3 < 32000, `${b.idx.length / 3} triangles, ${b.pos.length / 3} corners`);
check(low > -1.2, `nothing deeper than the waves' troughs (${low.toFixed(2)})`); check(high < 92, `nothing over 92 m (${high.toFixed(0)})`); check(DECKS.length < 20 && harbourLamps().every(l => l.length === 9 && l.every(Number.isFinite)), `${DECKS.length} decks, ${harbourLamps().length} lamps`);
{ // its light goes out with its power house and comes back as it was, also when that happens before anybody has come near enough for it to be built
  const { whole } = await import('../src/short-numbers.js'), { Harbour } = await import('../src/harbour.js'), h = new Harbour(null, land, null, () => {}), glow = () => { const a = Array.from(h.meshes[0].geometry.attributes.aTint.array, whole); let n = 0, sum = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.01 && a[i] < 2) { n++; sum += a[i]; } return [n, Math.round(sum)]; };
  h.power(false); h.see(1000, 0); const early = glow(); h.power(true); const on = glow(); h.power(false); const off = glow(); h.power(true); const back = glow();
  check(on[0] > 100 && !early[0] && !off[0] && `${on}` === `${back}`, `lit corners: ${on[0]}, none without its power house (${early[0]}, ${off[0]}), the same after (${back[0]})`);
}
{ const t = performance.now(); let n = 0; for (let k = 0; k < 1e6; k++) n += deckAt(k * 7.1 % 65536, k * 3.7 % 65536); console.log(`${(performance.now() - t).toFixed(0)} ms for a million questions (${n > 0 ? 'some' : 'none'} on a deck)`); }
console.log(fails ? `${fails} checks FAILED` : 'all checks passed'); process.exit(fails ? 1 : 0);
