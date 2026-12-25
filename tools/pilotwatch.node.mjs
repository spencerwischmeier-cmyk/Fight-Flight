// Watches whole fights in plain Node: flies them with a stand-in pilot, draws every jet's path from above on one sheet a
// level (shots/watch-<level>.png), and counts what looks foolish: jets that pass through each other, that are held off a
// hillside, that go round and round, that all sit on one side of the player, or that leave him alone too long.
// usage: node tools/pilotwatch.node.mjs [easy|normal|hard|all] [fights] [src]     (src: another copy of the game, to compare)
//   on the sheet: white the player, colours the enemies, blue a friend; a dot every five seconds; X where a jet went down
import * as THREE from 'three';
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
const SRC = process.argv[4]?.includes('/') ? process.argv[4] : new URL('../src', import.meta.url).pathname;
const { Flight } = await import(`${SRC}/flight.js`);
const { Combat, PLAYER_TARGET } = await import(`${SRC}/combat.js`);
const { buildIslands, heightAt } = await import(`${SRC}/island-shape.js`);
const { publish } = await import(`${SRC}/gorge.js`);
const dt = 1 / 60;
export const islands = buildIslands(), ground = (x, z) => heightAt(islands, x, z);
const cleft = islands.find(i => i.kind === 'gorge');
export const gorge = publish(cleft, ground, []);
let n = 5; export const seed = k => { n = k * 7919; };
Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// is land in the way between two points? (sampled every 60 m; the real one is src/scenery.js landBetween)
export const landBetween = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), k = Math.min(200, Math.ceil(d / 60)); for (let i = 1; i < k; i++) { const t = i / k; if (ground(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > a.y + (b.y - a.y) * t) return true; } return false; };

export function setup(level, at) {
  const flight = new Flight({ pitch: 0 });
  const world = { noise: null, cloudAt: () => 0, cloudBetween: () => 0, shared: { uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() } } };
  const c = new Combat({ jet: { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() }, world, flight });
  c.news = []; c.onEvent = (name, a, b, d) => c.news.push([name, a, b, d]); c.onToast = t => (c.toasts ??= []).push(t);
  c.ground = ground; c.landBetween = landBetween; c.gorge = gorge;
  c.setLevel(level); c.setEnabled(false);
  if (at) flight.pos.set(...at);
  return { flight, combat: c, now: 0, inp: { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false } };
}
const v = new THREE.Vector3();
// how: 'fight' goes for its target; 'cruise' flies about and never shoots, to see what they do when left to it
export function pilot(F, how = 'fight') {
  const c = F.combat, f = F.flight, t = c.target, inp = F.inp;
  inp.x = 0; inp.y = 0; inp.boost = 0; inp.brake = 0; inp.gun = false;
  if (how === 'cruise') { inp.x = Math.sin(F.now * 0.21) * 0.35; inp.y = 0.12 * Math.abs(inp.x); }
  else if (t) {
    v.copy(t.pos).sub(f.pos);
    const d = v.length(), ex = Math.atan2(v.dot(f.right), v.dot(f.forward)), ey = Math.asin(Math.max(-1, Math.min(1, v.dot(f.up) / Math.max(d, 1))));
    inp.x = Math.max(-1, Math.min(1, ex * 3)); inp.y = Math.max(-1, Math.min(1, ey * 3));
    if (d > 2600 && Math.abs(ex) < 0.5) inp.boost = 1;
    if (d < 900 && Math.abs(ex) > 0.6) inp.brake = 1;
    inp.gun = d < 1000 && Math.hypot(ex, ey) < 0.12;
    if (c.locked) c.fireMissile();
  }
  const land = Math.max(0, ground(f.pos.x, f.pos.z), ground(f.pos.x + f.forward.x * 1200, f.pos.z + f.forward.z * 1200));
  if (f.pos.y < land + 450 && f.forward.y < 0.3) { inp.y = f.up.y > 0 ? 1 : -1; inp.x = 0; }
  if (c.inbound > 0 && c.player.flares > 0) for (const m of c.missiles) if (m.alive && m.target === PLAYER_TARGET && m.pos.distanceTo(f.pos) < 1100) { c.flare(); break; }
}
export function step(F) {
  const { flight, combat } = F;
  flight.update(dt, combat.player.dead ? { ...F.inp, x: 0, y: 0 } : F.inp);
  if (flight.shift.lengthSq() > 0) combat.shift(flight.shift);
  combat.update(dt, F.inp, F.now); F.now += dt;
}

// One fight: its paths and its counts.
export function watch(level, dice, { mix, at, how = 'fight', secs = 90, friends = 0 }) {
  seed(dice);
  const F = setup(level, at), c = F.combat, f = F.flight, P = c.player;
  if (friends) c.spawnFriends(friends, { aircraft: 'sf26' });
  for (const [kind, k] of mix) c.spawn(k, { kind });
  const who = new Map(), T = { through: 0, brush: 0, rock: 0, round: 0, lonely: 0, away: 0, secs: 0, ram: 0, front: 0, side: 0, back: 0, shots: 0, hits: 0, moves: 0, down: 0, friendKills: 0 };
  const pairs = new Map(), me = [];
  for (let i = 0; i < secs / dt && c.alive > 0; i++) {
    pilot(F, how); step(F); T.secs += dt;
    if (i % 6 === 0) me.push([f.pos.x, f.pos.z]);
    let near = 1e9; const J = c.enemies.filter(e => e.alive && !e.ship);
    for (const e of [...J, ...c.friends.filter(x => x.alive)]) {
      let w = who.get(e); if (!w) who.set(e, w = { path: [], turn: 0, y: Math.atan2(e.fwd.z, e.fwd.x), rock: 0, friend: !!e.friend, laps: 0 });
      if (i % 6 === 0) w.path.push([e.pos.x, e.pos.z]);
      const y = Math.atan2(e.fwd.z, e.fwd.x), d = Math.atan2(Math.sin(y - w.y), Math.cos(y - w.y)); w.y = y;
      if (Math.sign(d) !== Math.sign(w.turn) && Math.abs(d) > 0.0005) w.turn = d; else w.turn += d;          // (how far round it has gone without once turning the other way)
      if (Math.abs(w.turn) > 3 * Math.PI) { T.round++; w.turn = 0; }
      const g = ground(e.pos.x, e.pos.z);
      if (g > 0 && e.pos.y < g + 62) { if (!(w.rock > F.now - 1)) T.rock++; w.rock = F.now; }
      if (e.friend) continue;
      const D = e.pos.distanceTo(f.pos); near = Math.min(near, D); if (D < 35) T.ram++;
      const cos = v.copy(e.pos).sub(f.pos).normalize().dot(f.forward); if (cos > 0.6) T.front += dt; else if (cos > -0.4) T.side += dt; else T.back += dt;
      for (const o of J) if (o !== e && e.pos.distanceTo(o.pos) < 90) { const id = c.enemies.indexOf(e) * 100 + c.enemies.indexOf(o); if (id % 100 > id / 100) { const d2 = e.pos.distanceTo(o.pos), last = pairs.get(id) ?? { t: -9, d: 99 }; if (F.now - last.t > 1) { T.brush++; last.d = 99; } if (d2 < 30 && last.d >= 30) T.through++; last.d = Math.min(last.d, d2); last.t = F.now; pairs.set(id, last); } }
    }
    if (near > 3500 && F.now > 12) T.lonely += dt;
  }
  for (const x of c.news) { if (x[0] === 'threat' && x[1]) T.shots++; if (x[0] === 'hit') T.hits++; if (x[0] === 'enemyMove') T.moves++; if (x[0] === 'kill') T.down++; if (x[0] === 'friend:kill') T.friendKills++; }
  T.lost = P.losses;
  return { T, me, who: [...who.values()], F };
}

// ---- the pictures
class Sheet {
  constructor(w, h) { this.w = w; this.h = h; this.b = new Uint8Array(w * h * 3).fill(22); }
  dot(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 3; this.b[i] = c[0]; this.b[i + 1] = c[1]; this.b[i + 2] = c[2]; }
  line(a, b, c) { const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let i = 0; i <= k; i++) this.dot(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k, c); }
  blob(x, y, c, r = 2) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r + 1) this.dot(x + i, y + j, c); }
  save(file) {
    const raw = Buffer.alloc((this.w * 3 + 1) * this.h); for (let y = 0; y < this.h; y++) Buffer.from(this.b.buffer, y * this.w * 3, this.w * 3).copy(raw, y * (this.w * 3 + 1) + 1);
    const crcT = Array.from({ length: 256 }, (_, k) => { for (let i = 0; i < 8; i++) k = k & 1 ? 0xEDB88320 ^ (k >>> 1) : k >>> 1; return k >>> 0; });
    const chunk = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); let c = -1; for (let i = 4; i < d.length + 8; i++) c = crcT[(c ^ o[i]) & 255] ^ (c >>> 8); o.writeInt32BE(~c, d.length + 8); return o; };
    const H = Buffer.alloc(13); H.writeUInt32BE(this.w); H.writeUInt32BE(this.h, 4); H[8] = 8; H[9] = 2;
    writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', H), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}
const INK = [[255, 120, 90], [255, 200, 70], [150, 230, 90], [255, 110, 210], [190, 150, 255], [90, 230, 210], [230, 160, 120], [200, 200, 90]];
export function draw(S, x0, y0, size, R) {
  const all = [R.me, ...R.who.map(w => w.path)].flat(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (const [x, z] of all) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
  const span = Math.max(b - a, d - c, 2000) * 1.06, ox = (a + b - span) / 2, oz = (c + d - span) / 2, at = p => [x0 + (p[0] - ox) / span * size, y0 + (p[1] - oz) / span * size];
  for (let j = 0; j < size; j += 2) for (let i = 0; i < size; i += 2) { const h = ground(ox + i / size * span, oz + j / size * span); if (h > 0) { const k = 45 + Math.min(80, h / 8); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) S.dot(x0 + i + p, y0 + j + q, [k, k * 0.95, k * 0.7]); } }
  const path = (P, ink) => { for (let i = 1; i < P.length; i++) { if (Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) < 1000) S.line(at(P[i - 1]), at(P[i]), ink); if (i % 50 === 0) S.blob(...at(P[i]), ink); } };
  R.who.forEach((w, i) => { path(w.path, w.friend ? [90, 150, 255] : INK[i % INK.length]); const e = w.path.at(-1); if (e) { const [x, y] = at(e); for (let k = -4; k <= 4; k++) { S.dot(x + k, y + k, [255, 60, 60]); S.dot(x + k, y - k, [255, 60, 60]); } } });
  path(R.me, [245, 245, 245]); S.blob(...at(R.me[0] ?? [0, 0]), [80, 255, 120], 4);
  for (let i = 0; i < size; i++) { S.dot(x0 + i, y0, [70, 70, 70]); S.dot(x0, y0 + i, [70, 70, 70]); }
}

const HILLS = (() => { const m = islands.find(i => i.kind === 'mountain'); return [m.x, 1400, m.z + m.radius * 0.7]; })(), GORGE = [cleft.x + 4500, 700, cleft.z];
export const FIGHTS = [
  { name: 'four fighters', mix: [['fighter', 4]] }, { name: 'five fighters', mix: [['fighter', 5]] }, { name: 'an ace and three', mix: [['fighter', 3], ['ace', 1]] },
  { name: 'two aces', mix: [['ace', 2]] }, { name: 'drones', mix: [['fighter', 2], ['drone', 6]] }, { name: 'over the mountain', mix: [['fighter', 4]], at: HILLS },
  { name: 'at the gorge', mix: [['fighter', 4]], at: GORGE }, { name: 'left alone', mix: [['fighter', 4]], how: 'cruise' }, { name: 'left alone, aces', mix: [['ace', 2]], how: 'cruise' }, { name: 'with a friend', mix: [['fighter', 5]], friends: 1 },
];
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const want = process.argv[2] ?? 'all', many = +(process.argv[3] ?? FIGHTS.length) || FIGHTS.length;
  mkdirSync(new URL('../shots', import.meta.url).pathname, { recursive: true });
  for (const level of want === 'all' ? ['easy', 'normal', 'hard'] : [want]) {
    const S = new Sheet(1500, 600), sum = {};
    FIGHTS.slice(0, many).forEach((o, i) => {
      const R = watch(level, 40 + i * 17, o); draw(S, (i % 5) * 300, Math.floor(i / 5) * 300, 300, R);
      const T = R.T, m = T.secs / 60, seen = T.front + T.side + T.back || 1;
      console.log(`${level.padEnd(6)} ${o.name.padEnd(18)} ${T.secs.toFixed(0).padStart(3)} s  through ${T.through} brush ${T.brush} rock ${T.rock} round ${T.round} ram ${T.ram} alone ${T.lonely.toFixed(0)} s  ahead/side/behind ${[T.front, T.side, T.back].map(x => Math.round(x / seen * 100)).join('/')}  locks ${(T.shots / m).toFixed(1)}/min hits ${T.hits} moves ${T.moves} down ${T.down}${o.friends ? ` (friend ${T.friendKills})` : ''}`);
      for (const k in T) sum[k] = (sum[k] ?? 0) + T[k];
    });
    console.log(`${level} all: ` + ['secs', 'through', 'brush', 'rock', 'round', 'ram', 'lonely', 'hits', 'lost', 'moves'].map(k => `${k} ${Math.round(sum[k])}`).join(', '));
    S.save(new URL(`../shots/watch-${level}.png`, import.meta.url).pathname);
  }
}
