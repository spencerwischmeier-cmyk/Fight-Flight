// The third act flown again (docs/MISSIONS.md, "The second time"): a mission that has been won is not the same the next time: another hour of the day, other places for the same guns, another
// order, a third helicopter. Which one he gets follows from how often he has won it, and comes round to the first again; a mission that was lost stays as it was, so that what he has learned
// still counts. `vary(m)` puts it into the mission's own data before the briefing is opened: the page, the table and the flight all read the same. No page in it: it runs in Node.
import { game, on } from './game.js';

const KEY = 'sands-won', won = () => { try { return JSON.parse(game.store?.get?.(KEY, '{}') || '{}'); } catch (e) { return {}; } };
on('mission:end', r => { if (!r?.won || !AGAIN[r.id]) return; const w = won(); w[r.id] = (w[r.id] ?? 0) + 1; game.store?.set?.(KEY, JSON.stringify(w)); });

// Each is one change after another. sky; go: what is said as it begins; swap: its ground targets change places among themselves (so many places on; not those that stand in pairs or keep a post);
// spin: they stand so many degrees further round; phase(p, i): anything else, on a copy of each part. The mission's class reads `m.again` (0 the first time) for what is its own.
export const AGAIN = {
  landfall: [{ sky: 'overcast', swap: 2, go: 'a31Go2' }, { sky: 'dusk', swap: 5, go: 'a31Go3' }],
  ninewells: [{ sky: 'dusk', spin: 40, swap: 1, go: 'a32Go2' }, { sky: 'dawn', spin: 80, swap: 3, go: 'a32Go2' }],
  'dust-devil': [{ go: 'a33Go2', start: 'The storm: two columns this time' }],          // (two halves, a mile apart)
  'red-stair': [{ sky: 'dusk', go: 'a34Go2', phase: (p, i) => (i ? p : { ...p, groups: p.groups.map(g => (g.job ? { ...g, n: 3 } : g)) }) }],          // (a third helicopter, further down the canyon, and less light)
  'salt-and-glass': [{ go: 'a35Go2' }],          // (from behind him, and the doubles further off)
  caravan: [{ go: 't36Go2' }, { sky: 'dawn', go: 't36Go2' }],          // (from the other side, helicopters first)
  'the-organ': [{ sky: 'overcast', go: 'a37Go2' }, { sky: 'dusk', go: 'a37Go2' }],          // (he goes round the other way)
  'tamar-by-night': [{ go: 'a38Go2', phase: (p, i) => ({ ...p, plan: i ? p.plan : 'Stop the first of them: bombers from the east, helicopters from the north', groups: p.groups.map(g => (g.from ? { ...g, from: [g.from[0], -g.from[1]], toast: g.toast?.replace('from the south', 'from the north') } : g)) }) }],
  'the-quartermaster': [{ swap: 2 }, { swap: 3 }],
  'old-patience': [{ sky: 'night', go: 'a39Go2', start: 'Those are not the lamps of a town' }, { sky: 'overcast' }],
};
// What an S asks of him, said on the briefing beside the points it takes
export const ASKS = {
  landfall: 'hit the guns while they look up at Tamarisk', ninewells: 'lose no well, and stop every lorry before it stops', 'dust-devil': 'let none through, and mind the gun lorries',
  'red-stair': 'nobody sees you, and go under the arch', 'salt-and-glass': 'never fire at the heat', caravan: 'all five across, and catch the gun lorries behind their ridge',
  'the-organ': 'take the bag, not his life', 'tamar-by-night': 'nothing falls on the town', 'the-quartermaster': 'let go whoever turns for home, and keep the books whole', 'old-patience': 'stop her early: every metre she has not walked counts',
};

const turn = (s, a) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return { ...s, x: Math.round(s.x * c - s.z * n), z: Math.round(s.x * n + s.z * c) }; };
function move(p, v) {
  if (!v.swap && !v.spin) return p;
  return { ...p, groups: p.groups?.map(g => {
    if (!g.sites) return g; let S = g.sites; if (v.spin) S = S.map(s => (Math.hypot(s.x, s.z) > 300 ? turn(s, v.spin) : s));
    const free = v.swap ? S.map((s, i) => i).filter(i => !S[i].post && !S[i].beside && !S[i + 1]?.beside && Math.hypot(S[i].x, S[i].z) > 300) : []; if (free.length) { const kinds = free.map(i => S[i].kind); S = S.map(s => ({ ...s })); free.forEach((i, k) => { S[i].kind = kinds[(k + v.swap) % free.length]; }); }
    return { ...g, sites: S };
  }) };
}
export function vary(m, n = won()[m.id] ?? 0) {
  const L = AGAIN[m.id]; if (!L) return m; const first = m.first ??= { sky: m.sky, phases: m.phases }; m.sky = first.sky; m.phases = first.phases; m.asks = ASKS[m.id]; m.again = n % (L.length + 1); if (!m.again) return m;
  const v = L[m.again - 1]; m.sky = v.sky ?? first.sky; m.phases = first.phases.map((p, i) => { let q = move(p, v); if (v.phase) q = v.phase(q, i); if (!i && (v.go || v.start)) q = { ...q, start: { ...q.start, say: v.go ?? q.start?.say, toast: v.start ?? q.start?.toast } }; return q; }); return m;
}
