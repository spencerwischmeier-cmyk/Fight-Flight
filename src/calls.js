// Free flight between its waves (round 21). A flight used to begin with ten empty seconds and then be the same thing over and over: a wave,
// a clear sky, a wave. Now Sundial has something for the player from the first second, and again after every second wave:
//
//   pair      two of ours with fighters on their tails cross his nose: get them off, and they fly with him for the next wave
//   raider    a bomber on its way to the airfield (or away, where that is far): down before it is there
//   courier   one jet running for home on the deck with pictures: catch him
//   duel      one ace by himself, who holds his fire: fly at him or shoot, and it is on; turn away and he goes
//   ships     a small convoy with nobody over it: one cargo ship in the time there is
//
// The first of a flight is there at once and is another every time. Later there are two at once, each with a mark in the sky, and he takes one
// by turning to it. Nothing here is lost but the bonus: every call answered and every wave cleared adds to it, more the longer he has flown
// without being shot down; being shot down loses it, the end of the flight pays it, and a landing flown by himself pays half as much again.
//
// combat.js asks step(dt) in _flow (true: the waves wait), over() when the sky is clear (what to say instead of "Wave cleared") and
// note(wave) for the end of the wave's own notice. C.calls is null unless install() made it, so the bare fight (missions, checks) is as it was.
// News: 'call' (kind, 'on' | 'two' | 'done' | 'lost' | 'gone'), 'bonus' (what it is now, why). tools/callstest.node.mjs flies all of it.
import * as THREE from 'three';
import { game, on, emit } from './game.js';
import { Hunters, goHome, sendAt } from './mission-hunters.js';

export const CALLS = {
  pair: { mark: 'FRIENDS', pay: 150 }, raider: { mark: 'BOMBER', pay: 120 }, courier: { mark: 'COURIER', pay: 120 }, duel: { mark: 'DUEL', pay: 200 }, ships: { mark: 'CONVOY', pay: 150 },
};
export const PAID = { step: 15, most: 10, landed: 1.5 };          // what a wave cleared adds for each that has been cleared or answered since he was last shot down, up to this many; and what a landing makes of it all
export const EVERY = 2;                                            // waves from one call to the next
const FIRST = ['pair', 'courier', 'raider', 'duel'];               // how one flight after another begins
const ACES = [
  { name: 'Halloran', paint: '#7a2f1c', trick: 'over', last: 'headon' }, { name: 'Vesper', paint: '#2b2f4e', trick: 'cut', last: 'curtain' }, { name: 'Marrow', paint: '#c2b48a', trick: 'roll', last: 'deck' },
  { name: 'Quill', paint: '#25493a', trick: 'over', last: 'deck' }, { name: 'Tansy', paint: '#a8791c', trick: 'cut', last: 'headon' },
];
const LOW = { high: 75, near: 260, pay: 60 };          // m over the sea, m from a ship, credits
const REST = 3.5, TWO = 9, TURNED = 0.8, SHIPS_TIME = 95, UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _c = new THREE.Vector3();
const lap = d => d - 65536 * Math.round(d / 65536);          // (the world comes round again: the short way)
const up = list => { for (let i = 0; i < list.length; i++) if (list[i].alive) return true; return false; };
const flat = (x, z) => { const d = Math.hypot(x, z) || 1; return [x / d, z / d]; };

// What Sundial says: words until they are recorded.
export const LINES = {
  cPair: 'Two of ours ahead of you with fighters on their tails. Get them off.',
  cPairOk: 'They are clear. They will stay with you for a while.',
  cRaider: 'One bomber, heading for the airfield. Do not let it get there.',
  cRaiderOff: 'One bomber, turning for home. Do not let it get away.',
  cRaiderOk: 'The bomber is down. Good work.',
  cRaiderNo: 'It got through, Ember One. We will patch up what we can.',
  cCourier: 'One jet, low, running for home with pictures of our field. Catch him.',
  cCourierNo: 'He is gone. Let him go.',
  cDuel: 'One ace ahead of you, all alone. He says he is waiting for you.',
  cDuelNo: 'He is leaving. Another day, then.',
  cShips: 'A small convoy, and nobody flying over it. One cargo ship will do.',
  cTwo: 'I have two calls, Ember One. Take the one you want.',
};

export class Calls {
  // o: { say(key), store: { get, set }, marks(list or null), pay(credits), base() -> { x, z } or null, news(name, ...) }: all may be missing
  constructor(C, o = {}) { this.C = C; this.o = o; this.hunt = new Hunters(C); this.dir = new THREE.Vector3(); this.spots = []; this.reset(); }
  reset() {
    this.kind = ''; this.phase = ''; this.t = 0; this.n = 0; this.asked = 0; this.said = null; this.foes = []; this.prey = []; this.guests = null; this.through = false; this.two = null; this.on = false; this.off = 0;
    this.hunt.list.length = 0; this.pot = 0; this.run = 0; this.lost = 0; this.told = false; this.going = null; this.owed = null; this.back = false; this.bombs = 0; this.sum = 0; this.words = ''; this.tell = 0; this.explained = false; this.asks = false; this.last = ''; this._marks(null);
    this.best = +(this.o.store?.get?.('free-best', '0') ?? 0) || 0; this.begun = this.best;
  }
  _marks(list) { if (!list && !this.shown) return; this.shown = list;          // (never wiping what a mission has put there)
    this.o.marks?.(list); }
  _say(key, o) { this.o.say?.(key, LINES[key], o); }
  get busy() { return this.phase !== ''; }
  // (the enemies were switched off, or the sky was cleared: nobody's doing)
  drop() { this.phase = ''; this.foes = []; this.hunt.list.length = 0; this.going = this.guests = null; this.asked = 0; this._marks(null); }

  // Asked by the fight every step while there may be waves. true: the waves wait.
  step(dt) {
    const C = this.C, P = C.player;
    if (P.losses > this.lost) { this.lost = P.losses; this.run = 0; if (this.pot) { this.shot = this.pot; this.pot = 0; C.toast(`Shot down: the bonus of ${this.shot} is lost`, 'bad'); this.o.news?.('bonus', 0, 'down'); } }
    if (this.phase === 'on') { this._watch(dt); return this.phase !== '' || C.alive > 0; }
    if (this.phase === 'two') { this._choose(dt); return true; }
    if (C.alive > 0 || P.dead) return false;
    if (!this.n && C.wave === 0) return this._first();
    if (C.wave < EVERY || C.wave % EVERY || this.asked === C.wave || C.waveTimer > REST) return false;
    this.asked = C.wave; return this._offer();
  }
  _ahead() { const F = this.C.player.fwd; if (Math.hypot(F.x, F.z) > 0.2) this.dir.set(F.x, 0, F.z).normalize(); else if (!this.dir.lengthSq()) this.dir.set(0, 0, -1); return this.dir; }
  _first() {
    const S = this.o.store, at = (+(S?.get?.('free-call', '0') ?? 0) || 0) % FIRST.length;
    S?.set?.('free-call', String((at + 1) % FIRST.length));
    // (somebody who has never cleared a wave has a big slow one in front of him, alone)
    return this.start(this.best ? FIRST[at] : 'raider', this._ahead());
  }
  // two at a time, each with a place in the sky on either side of the nose
  _offer() {
    const C = this.C, all = Object.keys(CALLS).filter(k => k !== this.last && (k !== 'ships' || !C.shipsAlive)), one = all.splice(Math.random() * all.length | 0, 1)[0], two = all[Math.random() * all.length | 0];
    const f = this._ahead(), P = C.player;
    this.two = [one, two]; this.phase = 'two'; this.t = 0; this.on = false;
    this.spots = this.two.map((kind, i) => {
      _a.copy(f).applyAxisAngle(UP, (i ? -1 : 1) * 0.72);          // (the first to the left, the second to the right: 41 degrees)
      const x = P.pos.x + _a.x * 6000, z = P.pos.z + _a.z * 6000;
      return { x, z, y: Math.max(P.pos.y, (C.ground?.(x, z) ?? 0) + 500), word: CALLS[kind].mark, kind, dx: _a.x, dz: _a.z, held: 0 };
    });
    this._marks(this.spots);
    C.toast(`${name(one)} left, ${name(two).toLowerCase()} right. Turn to one`, 'info'); this._say('cTwo'); this.o.news?.('call', '', 'two');
    return true;
  }
  _choose(dt) {
    this.t += dt;
    const P = this.C.player, f = this._ahead(); let near = null, best = -2;
    for (const s of this.spots) {
      const x = lap(s.x - P.pos.x), z = lap(s.z - P.pos.z), d = Math.hypot(x, z) || 1, c = (x * f.x + z * f.z) / d; s.dx = x / d; s.dz = z / d;
      if (c > best) { best = c; near = s; }
      s.held = c > 0.956 ? s.held + dt / TURNED : 0;          // (17 degrees)
    }
    if (P.dead) return;
    if (near.held >= 1 || this.t > TWO) { _a.set(near.dx, 0, near.dz); this._marks(null); this.start(near.kind, _a, true); }
  }

  // Send one in, that way from the player. chosen: he asked for it.
  start(kind, dir, chosen = false) {
    const C = this.C, P = C.player, a = this.dir.copy(dir), s = Math.random() < 0.5 ? -1 : 1, cx = -a.z * s, cz = a.x * s, late = Math.max(C.wave, Math.min(8, this.best >> 1)), y = Math.max(P.pos.y, 700);
    const at = (f, c) => [P.pos.x + a.x * f + cx * c, P.pos.z + a.z * f + cz * c], G = C.ground, over = (x, z, h) => Math.max(h, (G?.(x, z) ?? 0) + 260);
    this.phase = 'on'; this.kind = this.last = kind; this.t = 0; this.n++; this.through = false; this.on = kind !== 'duel' || chosen; this.off = 0; this.foes = []; this.prey = []; this.low = false; this._marks(null);
    C.waveAt = C.now; C.touched = false;
    if (kind === 'pair') {
      // across his nose from one side to the other and a little away, near enough to be seen for what they are
      const [x, z] = at(1700, 520), [hx, hz] = flat(-cx * 0.8 + a.x * 0.6, -cz * 0.8 + a.z * 0.6), h = over(x, z, y + 60);
      this.prey = C.spawnFriends(2, { distance: 1700, hold: 14, quiet: true }); if (this.prey[1]) this.prey[1].hp *= 0.62;          // (one of them has been hit already: his smoke says who is in trouble)
      this.prey.forEach((f, i) => { f.pos.set(x + a.x * 190 * i - hx * 150 * i, h + 30 * i, z + a.z * 190 * i - hz * 150 * i); f.fwd.set(hx, 0, hz); f.speed = 270; f.vel.copy(f.fwd).multiplyScalar(270); f.head = Math.atan2(hz, hx); f.formed = false; f.away = true; });
      this.foes = sendAt(C, 2 + (late > 3 ? 1 : 0) + (late > 8 ? 1 : 0), 'fighter', x - hx * 640, h + 60, z - hz * 640, hx, hz, 7, 200);
      this.foes.forEach((e, i) => { e.speed = 285; if (this.prey.length) { const f = this.prey[i % this.prey.length]; this.hunt.add(e, f); e.prey = f; e.preyT = 1; } });
    } else if (kind === 'raider') {
      // (just off the runway himself, he meets it on its way in: eight kilometres out, straight ahead)
      const b = this.o.base?.(), off = !!b && Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < 4500, [x, z] = off ? [b.x + a.x * 8000 + cx * 900, b.z + a.z * 8000 + cz * 900] : at(3300, 1300);
      const d = b ? Math.hypot(b.x - x, b.z - z) : 0, home = off || (!!b && d > 8000 && d < 17000), h = over(x, z, y + 120);
      const [hx, hz] = home ? flat(b.x - x, b.z - z) : flat(-cx * 0.7 + a.x * 0.75, -cz * 0.7 + a.z * 0.75), far = home ? d : 13000;
      this.foes = sendAt(C, late > 3 ? 2 : 1, 'heavy', x, h, z, hx, hz, 6, 260);
      for (const e of this.foes) { e.hasGoal = true; e.gx = x + hx * far; e.gz = z + hz * far; e.cx = hx; e.cz = hz; e.speed = 205; e.k = { ...e.k, tag: 'BOMBER' }; }
      if (home) this._marks([{ x: b.x, y: 60, z: b.z, word: 'AIRFIELD' }]);
      if (late > 1) sendAt(C, late > 7 ? 2 : 1, 'fighter', x - hx * 500, h + 220, z - hz * 500, hx, hz, 8, 300);
      this.home = home;
    } else if (kind === 'courier') {
      const [x, z] = at(4300, 900), [hx, hz] = flat(a.x - cx * 0.35, a.z - cz * 0.35);
      const [e] = sendAt(C, 1, 'fighter', x, over(x, z, Math.min(y - 200, 900)), z, hx, hz, 99);
      if (e) {
        // (four kilometres off, quicker than the jet flies by itself, and too low among the waves to be locked from further than two and a half: it takes the burner)
        e.k = { ...e.k, tag: 'COURIER', armour: 150, spoof: 0.5, flareAt: 1900, away: 9000, close: 2500 }; e.hp = e.maxHp = Math.round(150 * C.level.armour); goHome(e, hx, hz); e.made = true; e.speed = 330; e.vel.copy(e.fwd).multiplyScalar(330);
        this.foes = [e];
      }
    } else if (kind === 'duel') {
      // (an aircraft whose shape is made already, the player's own as a rule: making another in mid flight is a stall)
      const owed = this.owed, who = owed ?? ACES[(this.n + (this.o.store ? +(this.o.store.get('free-call', '0')) || 0 : 0)) % ACES.length], ready = Object.keys(C.friendMesh).filter(id => C.friendMesh[id] && id !== 'transport');
      const [x, z] = at(4200, 500), e = C.spawnAce({ ...who, aircraft: ready.at(-1), skill: Math.min(5, { easy: 2, normal: 3.2, hard: 4 }[C.level.id] + late / 12 + (owed ? 0.6 : 0)), armour: Math.min(300, 160 + 12 * late) * (C.level.id === 'easy' ? 0.7 : 1), distance: 4200, height: over(x, z, y + 250), hold: chosen ? 5 : 400 });
      if (e) { this.foes = [e]; this.who = who.name; this.ace = who; this.owed = null; this.back = !!owed; e.k = { ...e.k, placed: 0 };          // (nose to nose is how a duel is fought: he does not wait to be behind)
        if (!chosen) { e.mood = 'wait'; e.homeX = x; e.homeZ = z; } }
    } else if (kind === 'ships') {
      const list = C._convoy(); if (!list.length) return this.start('raider', a, chosen);          // (no open water)
      this.foes = list.filter(e => e.kind === 'cargo'); this._marks([this.foes[0].pos].map(p => ({ x: p.x, y: 30, z: p.z, word: 'CONVOY' })));
    }
    if (!this.foes.length) { this.phase = ''; return false; }
    C.toast({ pair: 'Help: two friends with fighters on their tails', raider: `${this.foes.length > 1 ? 'Two bombers' : 'A bomber'}, making for ${this.home ? 'the airfield' : 'home'}`, courier: 'A courier, running for home. Catch him', duel: this.back ? `${this.who} is back` : chosen ? `${this.who}, and nobody else` : `${this.who} wants a duel. Fly at him to accept`, ships: 'A convoy, alone. Sink a cargo ship; low past it pays more' }[kind], 'info');
    this._say({ pair: 'cPair', raider: this.home ? 'cRaider' : 'cRaiderOff', courier: 'cCourier', duel: 'cDuel', ships: 'cShips' }[kind]); this.o.news?.('call', kind, 'on');
    return true;
  }

  // One that is on: is it over?
  _watch(dt) {
    const C = this.C, P = C.player, k = this.kind, e = this.foes[0]; this.t += dt;
    if (k === 'pair') {
      this.hunt.update(dt); for (const f of this.prey) if (f.alive && this.t < 60) { f.cooldown = Math.max(f.cooldown, 2); f.gunT = Math.max(f.gunT, 0.5); }          // (they have their hands full: it is his to do)
      if (!up(this.foes)) this._saved();
      else if (this.prey.length && !up(this.prey)) this._done(false, 'Both of them are down');          // (and those who did it are left to him)
      else if (this.t > 90 && this.hunt.list.length) { this.hunt.list.length = 0; for (const e of this.foes) if (e.alive) { e.prey = null; e.preyT = 4; } }          // (they have had enough of them: now it is he they want)
      return;
    }
    if (k === 'ships') {
      for (let i = 0; i < this.foes.length; i++) if (!this.foes[i].alive) return this._done(true, 'Cargo ship sunk');
      if (this.shown) { const g = this.foes[0].pos; this.shown[0].x = g.x; this.shown[0].z = g.z; if (C.target?.ship || this.foes[0].dist < 3500) this._marks(null); }
      // (a run in low, right past them and not over them, pays a little by itself: once)
      if (!this.low && !P.dead && P.pos.y < LOW.high && P.speed > 200) for (const s of C.enemies) if (s.alive && s.ship && !s.site && Math.hypot(s.pos.x - P.pos.x, s.pos.z - P.pos.z) < LOW.near) {
        this.low = true; this.pot += LOW.pay; C.toast(`Right past the deck. Bonus ${this.pot}`, 'good'); this.o.news?.('call', k, 'low'); this.o.news?.('bonus', this.pot, 'low'); break;
      }
      if (this.t > SHIPS_TIME && !(C.target?.ship && this.foes.some(x => x.dist < 5000))) this._done(false, 'The convoy has gone on its way');
      return;
    }
    if (k === 'duel' && !this.on && e.alive) {
      // his to take or leave: he holds his fire till then
      const x = e.pos.x - P.pos.x, y = e.pos.y - P.pos.y, z = e.pos.z - P.pos.z, d = Math.hypot(x, y, z) || 1, c = (x * P.fwd.x + y * P.fwd.y + z * P.fwd.z) / d;
      e.cooldown = Math.max(e.cooldown, 4);
      if (e.hp < e.maxHp || (this.t > 2 && c > 0.95 && d < 2400)) { this.on = true; e.mood = ''; e.force = 'headon'; e.cooldown = 2 + Math.random() * 2; C.toast(`${this.who}: it is on`, 'bad'); this.o.news?.('call', k, 'met'); return; }
      this.off = !P.dead && this.t > 8 && c < 0.25 ? this.off + dt : 0;
      if (this.off > 5 || this.t > 45) { this.going = e; goHome(e, x, z); e.k = { ...e.k, tag: 'LEAVING' }; this._say('cDuelNo'); this.owed = this.ace; this._done(null, `${this.who} is leaving`); }
      return;
    }
    if (k === 'raider' && !this.through) for (let i = 0; i < this.foes.length; i++) {          // (by its box, how long there is: written again once a second)
      const b = this.foes[i]; if (!b.alive) continue;
      const s = Math.max(0, Math.round(Math.hypot(b.gx - b.pos.x, b.gz - b.pos.z) / Math.max(120, b.speed))); if (s !== b.k.left) { b.k.left = s; b.k.tag = `BOMBER ${s / 60 | 0}:${s % 60 < 10 ? '0' : ''}${s % 60}`; }
    }
    if (up(this.foes) && !this.through) { if (k === 'courier' && this.t > 100) { C.remove(e); this._done(false, 'The courier got away'); } return; }
    if (this.through && k === 'raider' && this.home) { this.bombs = 6; this.bombT = 0; this.bombX = e.gx; this.bombZ = e.gz; this.bombA = Math.atan2(e.cz, e.cx); }          // (and what it came to do is seen: see tidy)
    if (this.through) this._done(false, k === 'raider' ? (this.home ? 'A bomber got through' : 'A bomber got away') : 'The courier got away');
    else this._done(true, k === 'raider' ? (this.foes.length > 1 ? 'Both bombers down' : 'Bomber down') : k === 'courier' ? 'Courier down' : `${this.who} is down`);
  }
  _saved() {
    const safe = this.prey.filter(f => f.alive), n = safe.length;
    if (n) { this.guests = safe.filter(f => !f.home); this.after = this.C.wave + 1; this._say('cPairOk'); }
    this._done(n > 0 || !this.prey.length, n === 2 ? 'Both of them are safe' : n ? 'One of them is safe' : 'Nobody left to help', n / 2 || 0);
  }
  // ok: true, false, or null (nobody's fault, and nobody's credit)
  _done(ok, words, share = 1) {
    const k = this.kind, C = this.C; this.phase = ''; this._marks(null); this.hunt.list.length = 0; C.waveTimer = Math.max(C.waveTimer, 6); this.foes = [];
    if (ok) { this.run++; const n = Math.round(CALLS[k].pay * share + PAID.step * Math.min(PAID.most, this.run - 1)); this.pot += n; words += `. Bonus ${this.pot}`; this._explain(); this.o.news?.('bonus', this.pot, k); }
    if (ok && k === 'raider') this._say('cRaiderOk'); if (ok === false && k === 'raider') this._say(this.home ? 'cRaiderNo' : 'cCourierNo'); if (ok === false && k === 'courier') this._say('cCourierNo');
    this.said = words; if (!this.asks) C.toast(words, ok ? 'good' : ok === false ? 'bad' : 'info'); this.o.news?.('call', k, ok ? 'done' : ok === false ? 'lost' : 'gone');
  }
  // (said on the first two flights that have one, once the notice of the call itself has been read)
  _explain() { const S = this.o.store, n = +(S?.get?.('bonus-told', '0') ?? 0) || 0; if (n < 2 && !this.tell && !this.explained) { this.explained = true; this.tell = 3.2; S?.set?.('bonus-told', String(n + 1)); } }
  // The sky is clear: what to say of it. null: it was a wave, and combat.js has its own words (and `more` for the end of them)
  over() {
    this.said = null; this.asks = true; if (this.phase === 'on') this._watch(0); this.asks = false;
    return this.C.wave === 0 || this.C.wave === this.asked ? this.said ?? 'Sky clear' : null;
  }
  // a wave is down (after its notice has been made up): it adds to the bonus. Gives the words for the end of the notice.
  cleared(wave) {
    this.run++; this.pot += PAID.step * Math.min(PAID.most, this.run); this.o.news?.('bonus', this.pot, 'wave');
    if (wave > this.best) { this.best = wave; this.o.store?.set?.('free-best', String(wave)); }
    if (this.guests && wave >= this.after) { for (const f of this.guests) if (f.alive && !f.home) this.C.sendHome(f, { quiet: true }); this.guests = null; }
    return `. Bonus ${this.pot}`;
  }
  // a missile that missed him by a hair (shave.js): a little, by itself
  near(n) { this.pot += n; this.o.news?.('bonus', this.pot, 'near'); }
  // the end of the notice of a wave that comes: said once a flight, when it is further than he has ever been
  note(wave) { if (this.told || this.begun < 3 || wave !== this.begun + 1) return ''; this.told = true; return '. Further than ever'; }
  // it has got where it was going, or away
  gone(e) { if (this.phase === 'on' && this.foes.includes(e)) this.through = true; }
  // One who said no flies off, and is taken away when he is far enough not to be seen going (out() is asked every step).
  tidy(dt) {
    // (a bomber that got through: a stick of six across the grass beside the field)
    if (this.bombs > 0 && (this.bombT -= dt) <= 0) {
      const i = --this.bombs, x = this.bombX + Math.cos(this.bombA) * (i - 3) * -130 - Math.sin(this.bombA) * 420, z = this.bombZ + Math.sin(this.bombA) * (i - 3) * -130 + Math.cos(this.bombA) * 420; this.bombT = 0.28;
      _c.set(x, Math.max(0, this.C.ground?.(x, z) ?? 0) + 4, z); if (_c.distanceToSquared(this.C.player.pos) < 14000 * 14000) this.C.groundBlast(_c, 0.9, !(this.C.ground?.(x, z) > 0));
    }
    if (this.pot && this.tell > 0 && (this.tell -= dt) <= 0) this.C.toast('Land or end the flight and the bonus is yours. Shot down, it is lost', 'info');
    const e = this.going; if (e && (!e.alive || e.mood !== 'home' || e.dist > 4600)) { this.going = null; if (e.alive && e.mood === 'home') this.C.remove(e); } }
  // what a landing would make of it, in words, for the landing's own button (made again only when it changes)
  get landing() { if (this.pot !== this.sum) { this.sum = this.pot; this.words = this.pot ? `bonus ${Math.round(this.pot * PAID.landed)}` : ''; } return this.words; }
  // The flight is over: what it pays. landed: he put it down himself.
  settle(landed) { const n = Math.round(this.pot * (landed ? PAID.landed : 1)); this.pot = 0; return n; }
}
const name = k => ({ pair: 'Friends', raider: 'Bomber', courier: 'Courier', duel: 'Duel', ships: 'Convoy' })[k];

// Joins it to the game. The arsenal calls it (src/arsenal.js), before the hangar's part is there, so the flight's card has the bonus in it.
export function installCalls() {
  const C = game.combat, asked = k => game.params?.get?.(k); if (!C || asked('calls') === '0' || asked('fortress') === '1' || asked('cruiser') === '1' || asked('submarine') === '1') return null;          // (those three: a great ship in the first wave, for its checks)
  const K = C.calls = new Calls(C, {
    store: game.store, marks: list => { if (game.hud && (game.mode === 'free' || !list)) game.hud.marks = list; }, base: () => { const b = game.scenery?.base, p = b?.pos ?? b; return Number.isFinite(p?.x) ? { x: C.player.pos.x + lap(p.x - C.player.pos.x), z: C.player.pos.z + lap(p.z - C.player.pos.z) } : null; },
    say: (key, text, o) => game.sound?.say?.(key, { who: 'awacs', text, pri: 5, every: 5, wait: 0.6, ttl: 5, ...o }), news: emit,
  });
  let landed = false;
  // (two friends may be there in the first second, and making their shape takes a phone a tenth of one: it is made behind the title, or while the flight is got ready)
  const shape = () => { const id = game.progress?.airframe?.id ?? C.frame?.id; try { if (id && !C.friendMesh[id]) C._friendKind(id); } catch (e) { /* made when it is wanted */ } };
  on('ahead', shape);
  on('begin', o => { landed = false; K.reset(); if ((o?.mode ?? 'free') === 'free') shape(); });
  on('through', e => K.gone(e)); on('driven', e => K.gone(e));
  on('landing:touch', r => { if (r?.landed !== false) landed = true; }); on('landing:begin', () => { landed = false; });
  on('end', () => { const n = K.settle(landed); if (n) game.progress?.earn?.(n, 'bonus'); K.reset(); });
  return K;
}
