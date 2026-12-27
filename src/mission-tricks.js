// Two of the rivals (src/mission-rivals.js) have something up their sleeve that no other has: a class of the mission's own beside the duel (JOBS in src/mission-act2.js).
//   Twin   Magpie: hurt, he sends out a double of tin in his own colours. The one that smokes is him
//   Gate   Tollgate: his gatehouse lies at anchor in the strait, all guns; hard pressed he leads whoever follows him over it
// What is theirs alone (`mine`) the rules do not count: shooting the double down does not win the duel. No page in it: it runs in Node.
import { Moment } from './mission-moments.js';
import { PARTS } from './duels.js';

export class Twin extends Moment {
  constructor(...a) { super(...a); this.state = ''; this.d = null; }
  mine(e) { return !!e && e === this.d; }
  _split(r) {
    const C = this.C, d = C.spawn(1, { kind: 'fighter', bearing: 0, distance: 3000, hold: 99 })[0]; this.state = 'two'; if (!d) return; this.d = d;
    // (he comes out from under his wing while the flares burn, going the other way)
    d.pos.copy(r.pos).addScaledVector(r.right, 26); d.fwd.copy(r.fwd).addScaledVector(r.right, 0.5).normalize(); d.speed = r.speed; d.vel.copy(d.fwd).multiplyScalar(d.speed); d.quat.copy(r.quat); d.bank = r.bank;
    d.craft = r.craft; d.anchors = r.anchors; d.aircraft = r.aircraft; d.tint = r.tint; d.size = r.size; d.turn = r.turn * 0.86; d.hp = d.maxHp = 40; d.score = 0; d.made = true;
    d.k = { ...d.k, name: r.k.name, tag: r.k.tag, score: 0, fire: 0, fireRange: 0, spoof: 0, flareAt: 0, speed: r.k.speed * 0.96, burner: true };
    this.tell.toast('Two of him: the real one smokes', 'info'); this.tell.say('rvMagpieTwo', 7, 0.3, 6);
  }
  update(dt, run) {
    const r = this.tell.rival?.(), C = this.C; if (!r) return;
    if (!r.alive || run.over) { if (this.d?.alive) { const d = this.d; this.d = null; C.explode?.(d.pos, 0.5); C.remove?.(d); } return; }          // (nobody at the other end)
    if (!this.state) { if (r.ace && r.hp < r.maxHp * PARTS[1]) this._split(r); return; }
    if (this.d) { this.d.cooldown = 99; if (!this.d.alive) this.d = null; }
    // the smoke that tells them apart, as long as there are two
    if (this.d && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = 0.12; C._spawn?.('soot', r.pos, r.vel.x * 0.15, 1, r.vel.z * 0.15, 3.2, 1.6, 9); }
  }
  after(dt, run) { this.update(dt, run); }
  kill(e) { if (e !== this.d) return; this.d = null; this.tell.toast('That was the tin one', 'info'); this.tell.say('rvMagpieTin', 7, 0.4, 6); }
}

export const GATE = { armour: 0.62, gun: 0.45, points: 500, keep: 900 };
export class Gate extends Moment {
  constructor(...a) { super(...a); this.state = ''; this.plain = false; this.ship = null; this.told = false; }
  mine(e) { return !!e && e === this.ship; }
  // open water, the nearest to four kilometres ahead of him as he comes in
  _anchor() {
    const C = this.C, P = C.player, G = C.ground, h = Math.hypot(P.fwd.x, P.fwd.z) || 1, ax = P.pos.x + P.fwd.x / h * 3900, az = P.pos.z + P.fwd.z / h * 3900;
    for (let k = 0; k < 90; k++) { const a = k * 2.4, r = Math.sqrt(k / 90) * 4200, x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r; let open = true; for (let i = 0; i < 9 && open; i++) { const q = i * 0.785, s = i ? 420 : 0; if ((G?.(x + Math.cos(q) * s, z + Math.sin(q) * s) ?? 0) > 0) open = false; } if (open) return { x, z }; }
    return null;
  }
  update(dt, run) {
    const r = this.tell.rival?.(), C = this.C; if (!r || run.over) return; this.t += dt;
    if (!this.state) {
      const at = this._anchor(), e = this.ship = at && C.spawnShips?.([{ kind: 'escort', x: at.x, z: at.z, heading: 70, speed: 0, calm: true }])[0]; this.state = e ? 'stands' : 'none'; if (!e) return;
      e.k = { ...e.k, name: 'Gatehouse', many: 'gatehouses', tag: 'GATEHOUSE', gunHit: e.k.gunHit * GATE.gun, flakHit: e.k.flakHit * GATE.gun, mslRange: 0 }; e.hp = e.maxHp = Math.round(e.maxHp * GATE.armour);
    }
    if (this.state !== 'stands') return; const e = this.ship, A = r.ace; if (!e.alive || !A || !r.alive) return;
    if (!this.told && this.t > 9) { this.told = true; this.tell.toast('His gatehouse: go round, or sink it', 'info'); }
    if (A.phase >= 2 && !this.half) { this.half = true; A.dry = 99; this.tell.say('rvTollgateGate', 6, 1.2, 7); }
    // hard pressed he goes his usual way, straight on with the gun in his tail; but the way is always over his gate
    if (A.did === 'toll') { const dx = e.pos.x - r.pos.x, dz = e.pos.z - r.pos.z, d = Math.hypot(dx, dz); if (d > GATE.keep) { A.hx = dx / d; A.hz = dz / d; A.hy = Math.max(-0.12, Math.min(0.12, (900 - r.pos.y) / d)); } }
  }
  kill(e) {
    if (e !== this.ship || this.state !== 'stands') return; this.state = 'sunk'; const r = this.tell.rival?.(); this.tell.toast('The gate is open', 'good'); this.tell.say('rvTollgateSunk', 7, 0.8, 8);
    if (r?.alive && r.ace) { r.ace.did = ''; r.force = 'headon'; }          // (nowhere left to lead anybody: he turns round)
  }
  mark(marks, pool) { const was = marks.length, e = this.ship; if (e?.alive && e.pos.distanceToSquared(this.C.player.pos) > 1700 * 1700) { const k = pool[0]; k.x = e.pos.x; k.y = 40; k.z = e.pos.z; k.name = 'Gatehouse'; marks[0] = k; marks.length = 1; } else marks.length = 0; return was !== marks.length; }
  rows() { return this.state === 'sunk' ? [['His gatehouse', 'Sunk', GATE.points]] : []; }
}
