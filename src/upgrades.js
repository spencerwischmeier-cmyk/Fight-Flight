// Upgrades and the price list: five lines for the jet, each bought a level at a time, and the special weapons.
// Pure data and a few sums, no page in here (tools/progresstest.node.mjs reads it in plain Node).
//
// The pilot's record keeps the levels as game.progress.upgrades = { engine, agility, armour, missiles, flares },
// each a whole number from 0 (as the jet came) to MAX_LEVEL.
//   engine, agility           flight.js applies these (ENGINE and AGILITY there are what each level multiplies)
//   armour, missiles, flares  the arsenal part applies these in the fight; FIGHT below is what the hangar TELLS the
//                             player they do, so it has to be kept the same as the fight's own numbers
export const MAX_LEVEL = 3;

// What a level costs, in credits: the same ladder for every line. A good sortie pays about 1,000, so the first
// level comes after one or two; all five lines to the top cost 29,000.
export const PRICES = [800, 1800, 3200];

export const UPGRADES = [
  { id: 'engine', name: 'Engine', about: 'A stronger engine: a higher top speed, and it gets there sooner.' },
  { id: 'agility', name: 'Agility', about: 'Bigger control surfaces: the jet turns and rolls faster.' },
  { id: 'armour', name: 'Armour', about: 'Plating round the engines and the seat: every hit hurts less.' },
  { id: 'missiles', name: 'Missiles', about: 'More missiles, one more press of each special, and quicker reloads.' },
  { id: 'flares', name: 'Flares', about: 'More flares to pull a missile off your tail.' },
];
export const upgradeById = id => UPGRADES.find(u => u.id === id) ?? null;

// The price of taking a line TO this level (1 to MAX_LEVEL), or null if there is no such level.
export const upgradePrice = level => (Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL ? PRICES[level - 1] : null);

// ---- what the hangar says the fighting lines do, level 0 to 3 (see the note at the top)
export const FIGHT = {
  armour: { less: [0, 10, 20, 30] },                             // per cent less damage from every hit
  missiles: { carried: [60, 70, 80, 90], quicker: [0, 8, 15, 22] },   // missiles on board; per cent off the reload
  flares: { carried: [3, 4, 5, 6] },
};

const pct = x => Math.round((x - 1) * 100);
const num = n => Math.round(n).toLocaleString('en-US');

// What a line gives at a level, in a few plain words with the numbers. `fly` is { ENGINE, AGILITY, BOOST } from
// flight.js (handed in, so this file stays free of the 3D library); speeds are in the units of the speed readout.
export function effect(id, level, fly) {
  const L = Math.min(MAX_LEVEL, Math.max(0, level | 0));
  if (id === 'engine') {
    const top = `Top speed ${num(fly.BOOST * fly.ENGINE.top[L] * 1.944)}`;
    return L ? `${top}, speeds up ${pct(fly.ENGINE.thrust[L])}% quicker` : top;
  }
  if (id === 'agility') return L ? `Turns ${pct(fly.AGILITY.turn[L])}% faster, rolls ${pct(fly.AGILITY.roll[L])}% faster` : 'Standard turn and roll';
  if (id === 'armour') return L ? `Hits do ${FIGHT.armour.less[L]}% less damage` : 'Standard armour';
  // (`fly.missiles`: what this jet carries before any upgrade, when the hangar hands it in; the first jet's 60 otherwise)
  if (id === 'missiles') {
    const carried = FIGHT.missiles.carried[L] + ((fly?.missiles ?? FIGHT.missiles.carried[0]) - FIGHT.missiles.carried[0]);
    return `${carried} carried` + (L ? `, ${L} more ${L > 1 ? 'presses' : 'press'} of each special, loaded ${FIGHT.missiles.quicker[L]}% quicker` : '');
  }
  if (id === 'flares') return `${FIGHT.flares.carried[L]} carried`;
  return '';
}

// ---- special weapons. The arsenal part owns the weapons themselves (game.arsenal.weapons); the hangar only
// prices them, by their place in that list: the first is free, the rest are bought.
export const WEAPON_PRICES = [0, 2000, 3000, 4000, 6000];
export const weaponPrice = index => WEAPON_PRICES[Math.min(Math.max(0, index | 0), WEAPON_PRICES.length - 1)];
