// Many flights of missions 36 to 40 side by side, one line for each pilot: how often he wins, how long, how often down, which ranks.   usage: node tools/veilmany.mjs [flights 6] [mission,mission or veil] [levels easy,normal,hard] [at once 15]
import { spawn } from 'child_process';
const [n = '6', which = 'veil', levels = 'easy,normal,hard', most = '15'] = process.argv.slice(2), ALL = ['stiltmarket', 'lantern-island', 'the-long-veil', 'firebreak', 'the-ferryman'], jobs = [], out = {};
for (const m of which === 'veil' ? ALL : which.split(',')) for (const l of levels.split(',')) jobs.push([m, l]);
const one = ([m, l]) => new Promise(done => { let s = ''; const p = spawn('node', ['tools/mouthstest.node.mjs', l, n, m]); p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', () => { out[m + l] = s; done(); }); });
const todo = [...jobs]; await Promise.all(Array.from({ length: +most }, async () => { while (todo.length) await one(todo.shift()); }));
const sec = t => { const [a, b] = t.split(':'); return +a * 60 + +b; }, clock = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
for (const [m, l] of jobs) {
  const L = out[m + l].split('\n'); console.log(`${m}, ${l}`);
  for (const by of ['sharp', 'fair', 'slow']) {
    const R = L.filter(x => x.trim().startsWith(by + ':')).map(x => { const q = x.match(/: (won (\S+)|LOST: (.+?)) (-?\d+) (\d+:\d\d), parts at (.*?), down (\d+), damage (\d+)/); if (!q) return { bad: x }; const at = q[6].replace(/\(down \d+\)/g, '').trim().split(/\s+/).map(sec), end = sec(q[5]); return { won: !!q[2], rank: q[2], why: q[3], total: +q[4], time: end, down: +q[7], parts: at.map((a, i) => (at[i + 1] ?? end) - a) }; }), W = R.filter(r => r.won), T = W.map(r => r.time).sort((a, b) => a - b), S = W.map(r => r.total).sort((a, b) => a - b), mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), P = []; for (let i = 0; i < 8; i++) { const v = W.map(r => r.parts[i]).filter(Number.isFinite); if (v.length) P.push(Math.round(mean(v))); }
    console.log(`  ${by.padEnd(5)} ${W.length}/${R.length} ${T.length ? `${clock(T[0])} to ${clock(T[T.length - 1])}, parts ${P.join(' ')} s, down ${mean(W.map(r => r.down)).toFixed(1)}, ${W.map(r => r.rank).sort().join('')}, points ${S[0]} .. ${S[S.length >> 1]} .. ${S[S.length - 1]}` : ''} ${R.filter(r => !r.won).map(r => r.bad ?? `lost: ${r.why} ${clock(r.time)}`).join('; ')}`);
  }
  for (const x of L) if (/^FAIL /.test(x)) console.log('  ' + x.slice(0, 200));
}
