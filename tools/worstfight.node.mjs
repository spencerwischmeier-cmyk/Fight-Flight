// What the worst fight costs in script, part by part: eight fighters, a gunship, a jammer, three friends and the cruiser round one
// jet under real cloud, flown by the stand-in pilot, each step followed by the laying out of the picture (combat.prepare). Prints the
// time a frame by function (own time and with all it calls) and, with `garbage`, who makes the rubbish.
// usage: node tools/worstfight.node.mjs [src folder] [garbage] [lines=<function>: its time line by line]      (compare two folders: run each several times, turn about)
import { Session } from 'node:inspector/promises';
import path from 'node:path';
const SRC = process.argv[2] && process.argv[2] !== 'garbage' && !process.argv[2].startsWith('lines=') ? path.resolve(process.argv[2]) : new URL('../src', import.meta.url).pathname, garbage = process.argv.includes('garbage');
process.argv[4] = SRC;
const THREE = await import('three');
const { setup, step, pilot, seed } = await import('./pilotwatch.node.mjs');
const { World } = await import(`${SRC}/world.js`), { makeWeather } = await import(`${SRC}/textures.js`);
// the clouds the fight asks about: the real map and the real sums, over a noise of the same size
const N = 128, shape = new Uint8Array(N * N * N * 4); for (let i = 0; i < shape.length; i++) shape[i] = i % 4 ? 90 + (i * 7919 >> 5) % 80 : 200 + (i * 104729 >> 7) % 55;
const world = Object.create(World.prototype);
Object.assign(world, { weather: makeWeather(), field: { uWind: { value: { x: 0, y: 0, z: 0 } } }, cloudLift: 0, cloudDense: 1, cloudFill: 0, _n: [0, 0, 0, 0], shapeData: shape, shapeN: N });
const camera = new THREE.PerspectiveCamera(52, 844 / 390, 1, 45000), back = new THREE.Vector3();
let made = 0;
export { seed };
export function fight(dice = 4 + made++) {
  seed(dice);
  const F = setup('normal', [0, 1900, 0]), c = F.combat;
  world.shared = c.world.shared; c.world = world;
  c.spawnFriends?.(3, { aircraft: 'sf26' });
  F.refill = () => {
    const up = k => c.enemies.filter(e => e.alive && !e.ship && !e.site && (k ? e.kind === k : e.kind === 'fighter')).length;
    if (up() < 8) c.spawn(8 - up(), { kind: 'fighter' });
    for (const k of ['gunship', 'jammer']) if (!up(k)) c.spawn(1, { kind: k });
    if (c.friendsAlive < 3) c.spawnFriends?.(3 - c.friendsAlive, { aircraft: 'sf26' });
    if (!c.cruiser.up && !c.cruiser.busy) c.spawnCruiser({ x: F.flight.pos.x, z: F.flight.pos.z - 6000, heading: 90, radio: false });
    for (const e of c.enemies) if (e.alive && e.hp < 40) e.hp = e.maxHp;
    c.player.damage = 0; c.player.invuln = 0; c.player.ammo = 40; c.player.flares = 20; c.toasts = []; c.news.length = 0;
  };
  F.frame = i => {
    if (i % 60 === 0) F.refill();
    pilot(F); step(F);
    const f = F.flight; camera.position.copy(f.pos).addScaledVector(f.forward, -22).addScaledVector(f.up, 5); camera.lookAt(back.copy(f.pos).addScaledVector(f.forward, 200)); camera.updateMatrixWorld();
    c.prepare(camera);
  };
  return F;
}
if (!import.meta.url.endsWith('?only')) {      // (tools/spikes.node.mjs borrows the fight)
const F = fight(), c = F.combat;
for (let i = 0; i < 5000; i++) F.frame(i);          // (let the engine finish compiling first)
const S = new Session(); S.connect();
const n = 7000; let shots = 0;
if (garbage) { await S.post('HeapProfiler.enable'); await S.post('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
else { await S.post('Profiler.enable'); await S.post('Profiler.setSamplingInterval', { interval: 200 }); await S.post('Profiler.start'); }
const t0 = process.cpuUsage();
for (let i = 0; i < n; i++) { F.frame(i); for (const m of c.missiles) if (m.alive) shots++; }
const cpu = process.cpuUsage(t0), took = (cpu.user + cpu.system) / 1000 / n;          // (the processor's time, not the clock's: this machine is shared)
console.log(`${took.toFixed(4)} ms a frame; on average ${(shots / n).toFixed(1)} missiles in the air, ${c.enemies.filter(e => e.alive).length} enemies, ${c.friendsAlive} friends at the end`);
const name = f => `${f.functionName || '(top)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`;
if (garbage) {
  const { profile } = await S.post('HeapProfiler.stopSampling'), by = {}; let all = 0;
  (function walk(N, up = '') { const own = N.callFrame.url ? name(N.callFrame) : `${N.callFrame.functionName} in ${up}`; by[own] = (by[own] ?? 0) + N.selfSize; all += N.selfSize; for (const k of N.children) walk(k, N.callFrame.url ? own : up); })(profile.head);
  console.log(`${(all / n / 1024).toFixed(2)} KB of garbage a frame`);
  for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`${(v / n).toFixed(0).padStart(6)} B  ${k}`);
} else {
  const { profile: P } = await S.post('Profiler.stop'), at = new Map(P.nodes.map(x => [x.id, x])), up = new Map(), own = {}, whole = {}; let all = 0;          // (each function's share of the clock, of the processor's time)
  for (const x of P.nodes) for (const k of x.children ?? []) up.set(k, x.id);
  const selfOf = new Map(); P.samples.forEach((id, i) => selfOf.set(id, (selfOf.get(id) ?? 0) + (P.timeDeltas[i] ?? 0)));
  for (const [id, us] of selfOf) { all += us; own[name(at.get(id).callFrame)] = (own[name(at.get(id).callFrame)] ?? 0) + us; const seen = new Set(); for (let k = id; k; k = up.get(k)) { const f = name(at.get(k).callFrame); if (!seen.has(f)) { seen.add(f); whole[f] = (whole[f] ?? 0) + us; } } }
  const top = (o, m) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, m).map(([k, v]) => `${(v / all * took * 1000).toFixed(1).padStart(7)} us  ${k}`).join('\n');
  const one = process.argv.find(a => a?.startsWith('lines='))?.slice(6);
  if (one) { const L = {}; for (const x of P.nodes) if (x.callFrame.functionName === one) for (const t of x.positionTicks ?? []) { const k = `${name(x.callFrame)} line ${t.line}`; L[k] = (L[k] ?? 0) + t.ticks * 200; } console.log(top(L, 25)); process.exit(0); }
  console.log('own time a frame\n' + top(own, 22)); console.log('with all it calls\n' + top(whole, 34));
}
process.exit(0);
}
