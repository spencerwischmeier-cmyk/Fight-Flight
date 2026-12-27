// The enemy's guns at the player, kept fair (round 13). A missile has FAIR and _ask; a gun had nothing: a box of bombers could take ninety off
// him in six seconds, from the first tenth of a second on. Every round at the player asks here how wide it goes:
//   walk   the first seconds of fire after a quiet spell are walked on to him: tracer all round, few hits. That is his warning
//   most   once he has lost this much armour lately (to anything: a missile too) the gunners lose him, the more the more he has lost
//   cool   how much of it is forgotten a second
//   last   how much wider all of them go once he is on his last fifth: to be finished by a stray round is a poor way to lose a jet
// One account for all of them, ships, sites, bombers, gunships and helicopters, and (round 14) for their flak: ten guns are worse than one, but not ten times worse.
//                                              answer: turn away; or stay, and pay for it slowly
export const GUNFIRE = { easy: { walk: 2.2, most: 8, cool: 2.5, last: 4 }, normal: { walk: 1.6, most: 14, cool: 3.5, last: 1.5 }, hard: { walk: 1.2, most: 20, cool: 3.8, last: 0.5 } };          // (Hard was 26, 5 and 0 until round 22: sixty off him in six seconds, and a third of all jets lost to one skimmer's or gunship's guns)
export const QUIET = 10;          // seconds without a round that make the next one the first again (longer than a helicopter waits between two volleys)

export const newGunfire = () => ({ from: 0, last: -99, was: 0, heat: 0, air: 0, told: -99, seen: -99, burst: -99, burstFrom: 0, up: 0, toldFlak: -99 });
// The account itself, for guns and flak alike: what he has lost lately, forgotten bit by bit. hurt: his damage now.
function reckon(S, F, now, hurt) {
  const gap = now - S.seen; S.seen = now;
  if (gap > QUIET || gap < 0) { S.heat = S.air = S.up = 0; S.was = hurt; return; }
  S.heat = Math.max(0, S.heat - gap * F.cool); S.air *= Math.exp(-3 * gap); S.up *= Math.exp(-0.4 * gap); if (hurt > S.was) S.heat += hurt - S.was; S.was = hurt;
}
// How wide the round now leaving goes (radians), from a gun with numbers k, d metres off. (air: what the rounds still on their way are likely to do: with
// three guns firing, a whole burst had left before the first of it told; up: the same for flak, which is longer on its way.)
export function gunsWide(C, k, d) {
  const S = C.gunfire, F = GUNFIRE[C.level.id] ?? GUNFIRE.normal, now = C.now, gap = now - S.last, hurt = C.player.damage;
  reckon(S, F, now, hurt);
  if (gap > QUIET || gap < 0) { S.from = now; if (now - S.told > 30 || now < S.told) { S.told = now; C.toast('Guns on you', 'bad'); C.emit('guns:open'); } }
  S.last = now;
  const walk = Math.max(0, 1 - (now - S.from) / F.walk);
  const w = 5 * walk + Math.max(0, S.heat + S.air + S.up - F.most) * 0.6 + (hurt > 80 ? F.last : 0), wide = k.gunSpread * (1 + w) + w * 4 / Math.max(d, 80), off = 8 / Math.max(wide * d, 8);          // (the second part: close in, where its own spread is nothing)
  // (a rocket is seconds on its way: a whole volley has left before the first of it strikes, so it is counted as flak is, and forgotten as slowly)
  if (k.gunSpeed < 600) S.up += 1.6 * k.gunHit * C.level.hit * off * off; else S.air += k.gunHit * C.level.hit * off * off;
  return wide;
}
// One flak burst b on its way to M, d metres from the gun with numbers k, whoever sends it: it goes off where he will be if he flies on as he is, give
// or take `miss` metres. At the player it is under the same account as the guns (round 14): the first few after a quiet spell burst round him, seen and
// not felt; so do those that come when he has lost enough lately; and on his last fifth they keep their distance (on Hard only a little: round 22).
export function layFlak(C, b, M, k, d, miss) {
  const tof = d / 900 + 0.3; let least = 0, ahead = 0;
  if (M === C.player) {
    const S = C.gunfire, F = GUNFIRE[C.level.id] ?? GUNFIRE.normal, now = C.now, gap = now - S.burst, hurt = M.damage;
    reckon(S, F, now, hurt);
    if (gap > QUIET || gap < 0) { S.burstFrom = now; if (now - S.toldFlak > 60 || now < S.toldFlak) { S.toldFlak = now; C.toast('Flak: keep turning', 'bad'); C.emit('flak:open'); } }
    S.burst = now;
    ahead = Math.max(0, 1 - (now - S.burstFrom) / (F.walk * 1.8));          // (the first ones ahead of him, up to a second's flight, where he sees them: beside him they are gone in a wink)
    const w = 3 * ahead + Math.max(0, S.heat + S.air + S.up - F.most) * 0.4 + (hurt > 80 ? F.last : 0);
    miss *= 1 + Math.min(w, 4) * 0.35; least = k.flakNear * Math.min(1.35, w * 0.6);
    const p = k.flakNear / miss; if (least < k.flakNear) S.up += k.flakHit * 0.6 * C.level.hit * Math.min(1, 0.87 * p * p * p);
  }
  b.t = tof; b.hit = k.flakHit; b.near = k.flakNear;
  let x = (Math.random() * 2 - 1) * miss + M.vel.x * ahead, y = (Math.random() * 2 - 1) * miss * 0.6 + M.vel.y * ahead, z = (Math.random() * 2 - 1) * miss + M.vel.z * ahead; const q = Math.sqrt(x * x + y * y + z * z);
  if (q < least) { const s = least / Math.max(q, 0.01); x *= s; y *= s; z *= s; }
  b.pos.copy(M.pos).addScaledVector(M.vel, tof); b.pos.x += x; b.pos.y = Math.max(30, b.pos.y + y); b.pos.z += z;
}
