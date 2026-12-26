// The station at Farwatch in the fight: two radar domes to bring down, and what guards them. The guns and launchers are the
// arsenal's own ground sites (spawnSites: they shoot, burn and count as any other); the domes, the power house and the mast are sites too,
// of kinds of their own ('dome', 'power', 'mast'). A dome hurt loses panels; one that is lost falls in, panel by panel. Without the power house the
// windows go dark and the guns, on hand cranks, shoot wider. The mast comes down with its stays.
// Shapes: src/hideout-station-shape.js; how a mission uses it: docs/MODELS-ENEMY.md.
//
// News: 'station' (it is there), 'station:dome' (a dome is down; how many still stand), 'station:dark' (no power), 'station:down' (both
// domes gone). Every site lost is the usual 'kill'.
import * as THREE from 'three';
import { game } from './game.js';
import { SITES } from './weapon-data.js';
import { worksMaterial } from './hideout-look.js';
import { STATION, PLAN, DOME, MAST, LEVELS, buildStation, buildMast, buildStay, buildShells } from './hideout-station-shape.js';

const WORLD = 65536, NEAR = 2000, FAR = 15000, DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const hear = (name, pos, gain = 1, ref = 1200) => { try { game.sound?.play?.(name, { pos, gain, ref }); } catch (e) { /* a missing effect is only silence */ } };

export const STATION_KINDS = {
  dome: { ...SITES.radar, id: 'dome', name: 'Radar dome', many: 'radar domes', tag: 'DOME', armour: 240, score: 900, size: 1.5, radius: 17, aim: DOME.y, burn: 40, blast: 2.6 },
  power: { ...SITES.radar, id: 'power', name: 'Power house', many: 'power houses', tag: 'POWER', armour: 130, score: 300, size: 1.2, radius: 12, aim: 4, burn: 40, blast: 1.8 },
  mast: { ...SITES.radar, id: 'mast', name: 'Radio mast', many: 'radio masts', tag: 'MAST', armour: 70, score: 250, size: 1, radius: 8, aim: 20, burn: 8, blast: 0.8 },
};
export const CRANKED = { ...SITES.gun, gunSpread: SITES.gun.gunSpread * 1.5, flakNear: SITES.gun.flakNear * 0.75, flakEvery: SITES.gun.flakEvery * 1.35 };          // a gun with no power to lay it
export const STATION_LINES = {
  stArrive: ['awacs', 'Farwatch ahead, on the shelf above the ice. Two domes. Bring them both down.'],
  stGuns: ['awacs', 'Guns under the nets, launchers behind them. Come in low, off the water.'],
  stDark: ['awacs', 'Power house hit. Every light in the place just went out.'],
  stDome: ['awacs', 'One dome is in. Go round for the other.'],
  stDown: ['awacs', 'Both domes are down. Farwatch is blind.'],
  stEnemy: ['enemy', 'The roof is coming in! Get out! Get out!'],
};
const COAT = [1.1, 1.22, 1.65];          // whitewash over sand and olive
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);

export class Station {
  constructor(combat, far, many) {
    this.C = combat; this.on = false; this.body = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.quat = new THREE.Quaternion(); this.pos = new THREE.Vector3(); this.was = new THREE.Vector3(1e6, 0, 0); this.sites = []; this.domes = []; this.posts = []; this.life = { value: new Float32Array([1, 1, 1]) }; this.lights = { value: 1 }; this.dist = 1e9; this.hurtT = 0;
    // (the Underquay's own material and the fight's plain paint: no shader of its own. Specks until it is wanted.)
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const mat = worksMaterial(far, this.life, this.lights, 1), one = () => { const m = new THREE.InstancedMesh(speck, mat, 1); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.frustumCulled = false; m.visible = false; return m; };
    this.near = one(); this.simple = one(); this.shell = many(speck, 1); this.mastMesh = many(speck, 1); this.stay = many(speck, 9);
    this.meshes = [this.near, this.simple, this.shell, this.mastMesh, this.stay];
    for (const m of this.meshes) { m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.setMatrixAt(0, _m.identity()); m.count = 1; }
    this.built = false;
  }
  // Where it all stands, in its own space, from what the land says (or, with no such place, on level ground at o.x, o.z)
  _plan(o) {
    const S = o.at ?? game.scenery?.north?.station, given = S?.pads?.length, h = S?.heading ?? (o.heading ?? 0) * DEG, X = S?.x ?? o.x, Z = S?.z ?? o.z; if (X == null) return null;
    const Y = S?.y ?? Math.max(0, this.C.ground?.(X, Z) ?? 0), c = Math.cos(h), s = Math.sin(h);
    const pads = given ? S.pads.map(p => ({ what: p.what, x: (p.x - X) * c - (p.z - Z) * s, z: (p.x - X) * s + (p.z - Z) * c, y: (p.y ?? Y) - Y })) : PLAN.map(([what, x, z]) => ({ what, x, z, y: 0 }));
    let mx = 0, mz = 0; for (const p of pads) { mx += p.x / pads.length; mz += p.z / pads.length; } for (const p of pads) p.turn = Math.atan2(-(p.x - mx), -(p.z - mz));          // (guns look outward)
    const ground = (x, z) => { const y = this.C.ground?.(X + x * c + z * s, Z - x * s + z * c); return y == null || Math.abs(y - Y) > 12 ? 0 : y - Y; };
    return { x: X, y: Y, z: Z, heading: h, pads, ground, key: `${X.toFixed(0)},${Z.toFixed(0)}` };
  }
  // Its shapes, ahead of time (a briefing), in four steps
  *ahead(o = {}) {
    const L = this._plan(o); if (!L || this.built === L.key) return;
    const near = buildStation(L.pads, false, L.ground); yield; const far = buildStation(L.pads, true), mast = buildMast(), stay = buildStay(); yield;
    const domes = L.pads.filter(p => p.what === 'dome'), shell = buildShells(domes); yield;
    this.near.geometry = near; this.simple.geometry = far; this.mastMesh.geometry = mast; this.stay.geometry = stay; shell.setAttribute('aTag', new THREE.BufferAttribute(new Float32Array(shell.attributes.position.count * 2), 2)); this.shell.geometry = shell; this.shell.material = this.near.material; this.shell.instanceColor.array.fill(0.62); this.shell.instanceColor.needsUpdate = true;          // (the works' own paint, which the snow lights: round 16)
    this.rest = { p: shell.attributes.position.array.slice(), n: shell.attributes.normal.array.slice() };
    this.panels = shell.panels.map(p => ({ ...p, off: new THREE.Vector3(), v: new THREE.Vector3(), axis: new THREE.Vector3(), spin: 0, turn: 0, wait: -1, down: false })); this.built = L.key;
  }

  // Put it there. o: calm (its launchers hold their fire until it is roused); guns, launchers: how many at most; after: how many of those
  // must be gone before the domes can be hurt (0); radio: false keeps Sundial quiet. x, z, heading (degrees): somewhere else than Farwatch.
  // Gives back { sites, domes, posts, power, mast }, or null where there is no place for it.
  send(o = {}) {
    const C = this.C, L = this._plan(o); this.clear(); if (!L) return null;
    for (const _ of this.ahead(o)) void _;
    this.L = L; this.on = true; this.quiet = o.radio === false; this.after = o.after ?? 0; this.t = 0; this.lights.value = 1; this.darkT = -1; this.downT = -1; this.said = 0; this.tilt = 0; this.tiltV = 0; this.fallen = false; this.busy = 0;
    this._restore(); this._near();
    const room = { gun: o.guns ?? 9, launcher: o.launchers ?? 9, dome: 9, mast: 1, generators: 1 }, kind = { dome: 'radar', generators: 'radar', mast: 'radar', gun: 'gun', launcher: 'missile' };
    const want = ['dome', 'generators', 'mast', 'gun', 'launcher'].flatMap(w => L.pads.filter(p => p.what === w)).filter(p => room[p.what]-- > 0);
    const s = this.sites = C.spawnSites(want.map(p => { this.world([p.x, p.y, p.z], _a); return { kind: kind[p.what], x: _a.x, z: _a.z, heading: (L.heading + p.turn) / DEG, calm: o.calm }; }));
    this.domes = []; this.posts = []; this.power = this.mast = null; let n = 0;
    s.forEach((e, i) => {
      const p = want[i], K = { dome: STATION_KINDS.dome, generators: STATION_KINDS.power, mast: STATION_KINDS.mast }[p.what]; e.tiltX = e.tiltZ = 0; e.base = L.y + p.y; e.shut = false;
      if (K) { Object.assign(e, { kind: K.id, k: K, size: K.size, score: K.score, shut: K.id === 'dome' && this.after > 0 }); e.hp = e.maxHp = Math.round(K.armour * C.level.armour); }
      e.pos.y = e.base + e.k.aim;
      if (p.what === 'dome') { e.see = true; this.domes.push({ e, p, n: n++, shed: 0, lost: false, t: 0 }); } else if (K === STATION_KINDS.power) this.power = { e, p }; else if (K) this.mast = { e, p }; else { e.tint = COAT; this.posts.push({ e, p }); }
    });
    this._stays(); game.scenery?.north?.standIns?.(false);
    C.emit('station', this); this._say('stArrive', 1.2); if (this.posts.length) this._say('stGuns', 9, 4);
    return { sites: s, domes: this.domes.map(d => d.e), posts: this.posts.map(d => d.e), power: this.power?.e ?? null, mast: this.mast?.e ?? null };
  }
  clear() { if (this.on) game.scenery?.north?.standIns?.(true); for (const d of this.posts) d.e.tint = null; this.on = false; this.domes = []; this.posts = []; this.sites = []; this.power = this.mast = null; this.was.set(1e6, 0, 0); this.dist = 1e9; for (const m of this.meshes) m.visible = false; }
  _say(key, wait = 0.4, pri = 5) { if (!this.quiet) try { const [who, text] = STATION_LINES[key]; game.sound?.say?.(key, { who, text, pri, wait, ttl: 7, every: 25 }); } catch (e) { /* only words */ } }
  get left() { const up = q => (q?.e.alive ? 1 : 0), n = { dome: 0, gun: 0, missile: 0, power: up(this.power), mast: up(this.mast) }; for (const d of this.domes) n.dome += up(d); for (const p of this.posts) if (p.e.alive) n[p.e.kind]++; return n; }

  // The world repeats: it stands at the copy nearest the jet, as its sites do
  _near() { const P = this.C.player.pos, L = this.L; this.pos.set(L.x + Math.round((P.x - L.x) / WORLD) * WORLD, L.y, L.z + Math.round((P.z - L.z) / WORLD) * WORLD); this.quat.setFromEuler(_e.set(0, L.heading, 0)); this.body.compose(this.pos, this.quat, _s.set(1, 1, 1)); this.inv.copy(this.body).invert(); }
  world(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(this.body); }

  update(dt) {
    if (!this.on) return; const C = this.C; this.t += dt; this._near(); this.dist = this.pos.distanceTo(C.player.pos);
    if (this.after > 0) { let gone = 0; for (const p of this.posts) if (!p.e.alive) gone++; if (gone >= Math.min(this.after, this.posts.length)) { this.after = 0; for (const d of this.domes) d.e.shut = false; } }
    for (const d of this.domes) {
      if (d.lost) { d.t += dt; continue; } const f = d.e.hp / d.e.maxHp;
      if (!d.e.alive) this._fall(d); else { const n = f < 0.34 ? 26 : f < 0.7 ? 9 : 0; if (n > d.shed) this._shed(d, n); }
    }
    if (this.power && !this.power.e.alive && this.darkT < 0) { this.darkT = 0; C.emit('station:dark', this); this._say('stDark', 0.8); for (const p of this.posts) if (p.e.alive && p.e.kind === 'gun') p.e.k = CRANKED; }
    if (this.darkT >= 0) { this.darkT += dt; this.lights.value = this.darkT > 1.6 ? 0 : Math.random() < 0.5 ? 0.25 : 0.9 - this.darkT * 0.4; }
    if (this.busy > 0) { this.busy -= dt; this._tumble(dt); }
    this._mast(dt); this._smoke(dt); if (this.dist < 1200) this._touch(); else this.was.set(1e6, 0, 0);
  }
  // ---- the shells
  _restore() { const A = this.shell.geometry.attributes; A.position.array.set(this.rest.p); A.normal.array.set(this.rest.n); A.position.needsUpdate = A.normal.needsUpdate = true; for (const p of this.panels) { p.wait = -1; p.down = false; p.turn = 0; p.off.set(0, 0, 0); } }
  _loose(p, wait, out) { p.wait = wait; p.off.set(0, 0, 0); p.turn = 0; p.v.set(p.mid.x * out + rnd(1.4), rnd(1.5), p.mid.z * out + rnd(1.4)); p.axis.set(rnd(), rnd(), rnd()).normalize(); p.spin = rnd(3.2); this.busy = Math.max(this.busy, wait + 4.5); }
  // some panels come away where it was hit
  _shed(d, n) { const mine = this.panels.filter(p => p.dome === d.n && p.wait < 0), a = Math.random() * 6.28; mine.sort((p, q) => (Math.cos(a) * q.mid.x + Math.sin(a) * q.mid.z + q.mid.y * 0.5) - (Math.cos(a) * p.mid.x + Math.sin(a) * p.mid.z + p.mid.y * 0.5)); for (let i = 0; i < n - d.shed && i < mine.length; i++) this._loose(mine[i], i * 0.03, i % 3 ? -0.12 : 0.2); d.shed = n; }
  // and all of it falls in, from the top
  _fall(d) {
    const C = this.C, n = this.domes.filter(q => q.e.alive).length; d.lost = true; d.t = 0;
    for (const p of this.panels) if (p.dome === d.n && p.wait < 0) this._loose(p, 0.1 + clamp(1 - (p.mid.y - 4) / 24, 0, 1) * 1.5 + Math.random() * 0.3, p.mid.y < 9 && Math.random() < 0.4 ? 0.22 : -0.24);
    this.world([d.p.x, d.p.y + 12, d.p.z], _c); C.explode(_c, 2.4); hear('domefall', _c, 1); hear('bigBoom', _c, 0.9);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; this.world([d.p.x + Math.cos(a) * 14, d.p.y + 3, d.p.z + Math.sin(a) * 14], _c); C._spawn('puff', _c, Math.cos(a + this.L.heading) * 15, 4 + rnd(2), -Math.sin(a + this.L.heading) * 15, 2.6 + Math.random() * 1.4, 7, 30); }          // (the snow it throws up)
    C.emit('station:dome', d.e, n); if (n) { C.toast('A dome is down', 'good'); this._say('stDome', 1.6, 6); this._say('stEnemy', 0.3, 4); } else { C.toast(`${STATION} is blind`, 'good'); C.emit('station:down', this); this._say('stDown', 1.6, 7); this.downT = 0; }
  }
  _tumble(dt) {
    const A = this.shell.geometry.attributes, P = A.position.array, N = A.normal.array, R = this.rest; let any = false;
    for (const p of this.panels) {
      if (p.wait < 0 || p.down) continue; if ((p.wait -= dt) > 0) continue; p.wait = 0; any = true;
      p.v.y -= 9.81 * dt; p.off.addScaledVector(p.v, dt); p.turn += p.spin * dt;
      const r = Math.hypot(p.mid.x + p.off.x, p.mid.z + p.off.z), floor = (r < DOME.wall - 1 ? 0.9 : r < 17 ? 0.7 : 0.25) + (p.at % 7) * 0.12;
      if (p.mid.y + p.off.y < floor) { p.off.y = floor - p.mid.y; p.down = true; _v.fromArray(R.n, p.at * 3); _q.setFromUnitVectors(_v, _c.set(rnd(0.3), 1, rnd(0.3)).normalize()); } else _q.setFromAxisAngle(p.axis, p.turn);          // (it comes to rest lying flat)
      const D = this.domes[p.dome].p, mx = D.x + p.mid.x, my = D.y + p.mid.y, mz = D.z + p.mid.z;
      // (three corners and one normal are turned; the back of a panel is its front read the other way round: a, c, b)
      const o = p.at * 3, x = p.off.x + mx, y = p.off.y + my, z = p.off.z + mz; _v.fromArray(R.n, o).applyQuaternion(_q);
      for (let k = 0; k < 9; k += 3) { N[o + k] = _v.x; N[o + k + 1] = _v.y; N[o + k + 2] = _v.z; N[o + k + 9] = -_v.x; N[o + k + 10] = -_v.y; N[o + k + 11] = -_v.z; }
      for (let k = 0; k < 3; k++) { const i = o + k * 3, b = o + 9 + (k ? 3 - k : 0) * 3; _v.set(R.p[i] - mx, R.p[i + 1] - my, R.p[i + 2] - mz).applyQuaternion(_q); P[i] = P[b] = _v.x + x; P[i + 1] = P[b + 1] = _v.y + y; P[i + 2] = P[b + 2] = _v.z + z; }
    }
    if (any) A.position.needsUpdate = A.normal.needsUpdate = true;
  }
  // ---- the mast: hit, it goes over like a tree
  _stays() {
    const M = this.mast?.p ?? this.L.pads.find(p => p.what === 'mast'), S = this.stay; S.count = 0; if (!M) return;
    for (const y of LEVELS) for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.4, r = y * 0.46, l = Math.hypot(r, y); S.setMatrixAt(S.count++, _m.compose(_a.set(M.x + Math.cos(a) * r, M.y, M.z + Math.sin(a) * r), _q.setFromEuler(_e.set(Math.atan2(y, r), Math.atan2(Math.cos(a), Math.sin(a)), 0)), _s.set(1, 1, l))); }
    S.instanceMatrix.needsUpdate = true;
  }
  _mast(dt) {
    const M = this.mast; if (!M || M.e.alive || this.fallen) return;
    if (!this.tiltV) { this.tiltV = 0.12; this.way = Math.random() * 6.28; hear('hullGroan', M.e.pos, 0.7); }
    this.tiltV += 1.5 * 9.81 / MAST * Math.sin(Math.max(this.tilt, 0.05)) * 1.6 * dt; this.tilt += this.tiltV * dt;
    if (this.tilt >= 1.55) { this.tilt = 1.55; this.fallen = true; for (let i = 1; i < 7; i++) { this.world([M.p.x + Math.cos(this.way) * i * 10, M.p.y + 1, M.p.z - Math.sin(this.way) * i * 10], _c); this.C._spawn('puff', _c, rnd(5), 5, rnd(5), 2, 5, 18); } }
  }
  _smoke(dt) {
    if (this.dist > 7000 || (this.smokeT = (this.smokeT ?? 0) - dt) > 0) return; this.smokeT = 0.22; const C = this.C;
    for (const d of this.domes) if (d.lost && d.t < 150) { this.world([d.p.x + rnd(6), d.p.y + 5, d.p.z + rnd(6)], _c); C._spawn('soot', _c, rnd(3) + 3, 10 + rnd(3), rnd(3), 3.4 + Math.random() * 1.6, 8, 34); if (d.t < 30) C._spawn('boil', _c, rnd(3), 9, rnd(3), 1.1, 6, 15); }
    if (this.power?.e.alive && this.dist < 3500 && (this.puffN = (this.puffN ?? 0) + 1) % 3 === 0) { this.world([this.power.p.x - 1, this.power.p.y + 10.5, this.power.p.z + 1.8], _c); C._spawn('smoke', _c, 3, 3, 1, 2.6, 1.6, 8); }
  }
  // ---- what is hard
  solid(x, y, z, pad = 0) {
    for (const d of this.domes) { const r = Math.hypot(x - d.p.x, z - d.p.z), h = y - d.p.y; if (r < 17 + pad && h < DOME.foot + pad) return true; if (!d.lost && r * r + (h - DOME.y) ** 2 < (DOME.r + pad) ** 2) return true; }
    const G = this.power?.p, M = this.mast; if (G && Math.abs(x - G.x + 1) < 7.5 + pad && Math.abs(z - G.z) < 5.5 + pad && y - G.y < 6 + pad) return true;
    return !!M && !this.tilt && y - M.p.y < MAST + pad && Math.hypot(x - M.p.x, z - M.p.z) < 1.2 + pad * 0.7;
  }
  _touch() {
    const C = this.C, P = C.player, at = _b.copy(P.pos).applyMatrix4(this.inv), was = this.was, n = Math.min(12, Math.ceil(was.distanceTo(at) / 1.2)); let what = 0;
    if (!P.dead && !(P.invuln > 0) && was.distanceToSquared(at) < 3600) for (let i = 1; i <= n && what < 2; i++) { _c.lerpVectors(was, at, i / n); if (this.solid(_c.x, _c.y, _c.z, 0.4)) what = 2; else if (this.solid(_c.x, _c.y, _c.z, 2.2)) what = 1; }
    was.copy(at);
    if (what === 2) { C.emit('crash', Math.round(P.speed), 'site'); C._hurt(100, 'crash'); }
    else if (what === 1 && C.now >= this.hurtT) { this.hurtT = C.now + 0.9; C.emit('crash', Math.round(P.speed), 'site'); C._strike(P.pos, 2, P.vel); C._hurt(18 * (C.up?.hit ?? 1), 'crash'); }
  }

  draw(camera) {
    if (!this.on) return; const d = camera.position.distanceTo(this.pos), near = d < NEAR, on = d < FAR, M = this.mast?.p;
    this.near.visible = on && near; this.simple.visible = on && !near; this.shell.visible = on; this.mastMesh.visible = on && !!M; this.stay.visible = on && near && !!M && !this.tilt;
    if (!on) return; for (const m of this.meshes) if (m.visible) m.matrixWorld.copy(this.body);
    if (M && (this.tilt !== this.laid)) { this.laid = this.tilt; this.mastMesh.setMatrixAt(0, _m.compose(_a.set(M.x, M.y, M.z), _q.setFromAxisAngle(_v.set(-Math.sin(this.way ?? 0), 0, -Math.cos(this.way ?? 0)), this.tilt), _s.set(1, 1, 1))); this.mastMesh.instanceMatrix.needsUpdate = true; }
    const hit = this.domes.some(q => q.e.alive && this.C.now < q.e.hitT); if (hit !== this.flash) { this.flash = hit; this.shell.instanceColor.array.fill(hit ? 1.4 : 0.62); this.shell.instanceColor.needsUpdate = true; }
  }
  glow(S, cam, now) {
    if (!this.on) return; const d = this.pos.distanceTo(cam); if (d > 9000) return; const z = Math.max(0.7, d * 0.001);
    for (const q of this.domes) if (q.lost && q.t < 90) S.add(this.world([q.p.x, q.p.y + 5, q.p.z], _a), 13 + 2 * Math.sin(now * 17 + q.n), 9, 2.6, 0.4, 0.35, Math.floor(now * 13), 1, 0.16); else if (!q.lost && this.darkT < 0 && (now * 0.6 + q.n * 0.5) % 1 < 0.5) S.add(this.world([q.p.x, q.p.y + DOME.y + DOME.r + 0.6, q.p.z], _a), z, 8, 0.7, 0.4, 0, 0, 0);
    const M = this.mast; if (M && !this.tilt && this.darkT < 0) for (const y of [MAST + 0.6, LEVELS[1] + 1]) S.add(this.world([M.p.x, M.p.y + y, M.p.z], _a), z * 1.2, 9, 0.8, 0.45, 0, 0, 0);
  }
}
