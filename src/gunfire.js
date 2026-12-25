// The enemy's guns at the player, kept fair (round 13). A missile has FAIR and _ask; a gun had nothing: a box of bombers could take ninety off
// him in six seconds, from the first tenth of a second on. Every round at the player asks here how wide it goes:
//   walk   the first seconds of fire after a quiet spell are walked on to him: tracer all round, few hits. That is his warning
//   most   once he has lost this much armour lately (to anything: a missile too) the gunners lose him, the more the more he has lost
//   cool   how much of it is forgotten a second
// One account for all of them, ships, sites, bombers, gunships and helicopters: ten guns are worse than one, but not ten times worse.
//                                              answer: turn away; or stay, and pay for it slowly
export const GUNFIRE = { easy: { walk: 2.2, most: 8, cool: 2.5 }, normal: { walk: 1.6, most: 14, cool: 3.5 }, hard: { walk: 0.9, most: 26, cool: 5 } };
export const QUIET = 10;          // seconds without a round that make the next one the first again (longer than a helicopter waits between two volleys)

export const newGunfire = () => ({ from: 0, last: -99, was: 0, heat: 0, told: -99 });
// How many times wider than its own spread the round now leaving goes.
export function gunsWide(C) {
  const S = C.gunfire, F = GUNFIRE[C.level.id] ?? GUNFIRE.normal, now = C.now, gap = now - S.last, hurt = C.player.damage;
  if (gap > QUIET || gap < 0) { S.from = now; S.heat = 0; S.was = hurt; if (now - S.told > 30 || now < S.told) { S.told = now; C.toast('Guns on you', 'bad'); C.emit('guns:open'); } }
  else { S.heat = Math.max(0, S.heat - gap * F.cool); if (hurt > S.was) S.heat += hurt - S.was; S.was = hurt; }
  S.last = now;
  const walk = Math.max(0, 1 - (now - S.from) / F.walk);
  return 1 + 5 * walk + Math.max(0, S.heat - F.most) * 0.4;
}
