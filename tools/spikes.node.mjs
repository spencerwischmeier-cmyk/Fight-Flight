// The longest steps of a hard fight, not the middle one: the same fight (tools/worstfight.node.mjs's: eight fighters, gunship, jammer, friends, cruiser) flown
// several times over from the same throw of the dice, and for every frame the least time any of the runs took. What other programs and the tidying of memory do to a
// frame falls away; what is left long is the game's own. Prints the longest, and what happened in them.
// usage: node tools/spikes.node.mjs [src folder] [runs, 5] [seconds, 60]
process.argv[3] ??= '5'; const RUNS = +process.argv[3], N = Math.round(60 * +(process.argv[4] ?? 60)), arg = process.argv[2]; if (!arg) process.argv[2] = new URL('../src', import.meta.url).pathname;
export const quiet = true;
const { fight, seed } = await import('./worstfight.node.mjs?only');
const best = new Float64Array(N).fill(1e9), lay = new Float64Array(N).fill(1e9), said = Array.from({ length: N }, () => new Set()); let same = null;
for (let r = 0; r <= RUNS; r++) {
  const F = fight(11), c = F.combat, emit = c.emit; let i = 0; if (typeof emit === 'function') c.emit = function (...a) { if (r === 1) said[i]?.add(String(a[0]) + (typeof a[1] === 'string' ? ':' + a[1] : '')); return emit.apply(this, a); };
  for (i = 0; i < N; i++) { const t = performance.now(); F.frame(i); const d = performance.now() - t; if (r > 0 && d < best[i]) best[i] = d; }
  const at = F.flight.pos.x.toFixed(3); if (r === 1) same = at; else if (r > 1 && at !== same) console.log('(run', r, 'went another way:', at, 'not', same + ')');
}
// (the first three seconds are left out: the friends' far shapes are thinned then, three thousandths a frame, which the real game does behind the title)
for (let i = 0; i < 180; i++) best[i] = 0;
const order = Array.from(best.keys()).sort((a, b) => best[b] - best[a]), mid = best.slice().sort();
console.log(`middle ${mid[N >> 1].toFixed(3)} ms, one in a hundred over ${mid[Math.floor(N * 0.99)].toFixed(3)}, one in a thousand over ${mid[Math.floor(N * 0.999)].toFixed(3)}, the longest ${mid[N - 1].toFixed(3)}`);
for (const i of order.slice(0, 14)) console.log(`${best[i].toFixed(3).padStart(8)} ms at ${(i / 60).toFixed(2).padStart(6)} s  ${[...said[i]].join(' ').slice(0, 150)}`);
process.exit(0);
