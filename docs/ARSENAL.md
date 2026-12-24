# The arsenal: special weapons, kinds of enemy, difficulty

Numbers and rules: `src/weapon-data.js` (no page, no 3D: plain Node can import it). The fighting: `src/combat.js`.
Ship shapes and wakes: `src/ships.js`. The buttons, readout, sounds and news: `src/arsenal.js`.
Tests: `node tools/weapontest.node.mjs` (weapons, kinds, levels, whole fights) and `node tools/shiptest.node.mjs`
(ships, land, crashes, upgrades, how each kind flies), both fast and with no browser; and
`flock /tmp/chrome.lock node tools/weapontest.chrome.mjs` (the real game, slow).

## Special weapons

The jet carries the standard missile and one special weapon. One fire control fires whichever is selected.

| Weapon | Locks | Range | Damage | Reload | Carried | For |
| --- | --- | --- | --- | --- | --- | --- |
| (standard missile) | the chosen target, 0.85 s | 4,800 m | 60 | 3.2 s a rail | 60 | everything |
| Quartet | up to four jets at once, 0.6 s each | 4,200 m | 50 each | 6 s | 16 | swarms |
| Sunlance | the chosen target, 1.5 s, narrow cone | 9,000 m | 120 | 5 s | 6 | one jet from far out; turns too wide up close |
| Cinder | none: six rockets straight ahead | about 2,200 m | 45 each | 3.5 s | 36 | up close, big targets; later ships and ground targets |

Controls: **switch** between missile and special: the button above Brake, D-pad right, or R. **Change** the special
carried: Swap, D-pad left, Z, or 1 to 3. Fire is the Missile button, Circle or F as before.
In code: `game.controls.on.weapon`, `.swap`, `.pick(n)`; `controls.bind(element, name)` wires a button to one.
Swap and the number keys keep to the specials the hangar says are bought (`game.progress.owns('weapon', id)`;
with no hangar, all three).

## Kinds of enemy

`combat.spawn(n, { kind })` with `'fighter'` (the default, unchanged), `'ace'`, `'heavy'` or `'drone'`. Each enemy
object carries `kind`, `hp`, `maxHp`, `size` and `score`. Free flight mixes kinds from wave 3 (`waveMix(wave)` in
weapon-data.js). The pool holds 16 jets. Each kind flies its own way:

- **Heavy**: holds the line it arrived on (`e.cx`, `e.cz`: set these to steer it yourself, as round 1). Or give it
  somewhere to go: `combat.spawn(n, { kind: 'heavy', goal: { x, z } })` (world metres). It flies there, and within
  450 m it leaves the fight and the news `'through'` goes out with the enemy object (then the jets left). Only a
  heavy spawned with `goal` is ever removed this way. `holdCourse: true` stops one that is steered by hand from
  being turned back toward the player when it is 15 km off. `combat.remove(e)` takes any enemy or ship out of the
  fight with no kill and no news. Its tail gun fires short bursts of tracer at a jet within
  950 m behind it (`TAIL` in weapon-data.js): come at it from the side or from above.
- **Drone**: a swarm splits in two and comes round both sides of the player (`split`, 1,400 m), closing in from
  1,500 m.
- **Ace**: when a lock is building on it, it breaks hard across and throws flares (about every 8 s); if the lock
  was complete the flares shake it off 6 times in 10 ("Lock broken", news `'lockBroken'`). It holds its fire while
  the player's nose is on it (`placed`): its missiles come from the side or from behind.

| Kind | Armour | Notes | Score |
| --- | --- | --- | --- |
| fighter | 100 | as before | 100 |
| ace | 160 | quicker, turns harder, fires sooner and from further, more flares; dark red | 300 |
| heavy | 300 | twice the size, slow, no missiles, holds its course or flies to a goal; tail gun | 250 |
| drone | 30 | half size, no flares, has to get close to fire; swarms split round the player | 40 |

## Ships

`combat.spawnShips([{ kind: 'escort' | 'cargo', x, z, heading, speed }])` (also `game.arsenal.spawnShips`) returns
the ship objects: `alive`, `hp`, `maxHp`, `kind`, `pos`, `ship: true`, `score`. `x`, `z` are world metres;
`heading` is degrees, the same way round as the jet's own (0 sails toward -z, 90 toward -x); `speed` is m/s and
may be left out. A ship asked for on land is moved back along its course to open water. Six ships at most.
`calm: true` makes an escort hold its missiles until the jet comes inside flak range or any ship is hit (free
flight's convoys are calm; yours are roused from the start unless you ask).

Ships live in `combat.enemies` beside the jets (their places are the last six; `e.ship` is true), which is why they
are boxed on the flat display, shown on the radar, locked by the missile and the specials, and hit by rockets and
the gun with no other code. `combat.alive` counts jets only; `combat.shipsAlive` and `combat.ships` are the ships.
The target picker takes any jet before any ship: with no jets about it settles on the nearest ship, and gives
that up when jets arrive unless the player chose the ship (a tap or the Target control: `combat.picked`). Sinking one sends `'kill'` with how `'ship'` and the ship as the third
detail (its first detail is the ships still afloat); it then burns, rolls and goes down over 16 s (`e.sink`).

| Class | Armour | Speed | Weapons | Score |
| --- | --- | --- | --- | --- |
| escort | 360 (6 missiles) | 14 m/s | tracer inside 2,400 m, flak bursts inside 3,800 m, a missile every 15 s or so at a jet 2,200 to 6,500 m off | 600 |
| cargo | 240 (4 missiles, or one full burst of Cinder) | 8 m/s | none | 300 |

Flak is set to go off where the jet will be if it flies on as it is, so turning beats it; tracer is aimed ahead
too, with spread. Free flight meets a convoy (an escort and two cargo ships, `CONVOY`) with wave 2 and every third
wave after, if none is afloat; one left 26 km behind is forgotten. `combat.convoys = false` turns that off.
`?ships=1` in the page address puts a convoy just ahead as flying starts (for testing).

## The land, and crashing

The arsenal gives the fight the scenery's `heightAt` and `landBetween` (`combat.ground`, `combat.landBetween`).
Enemy jets look five seconds ahead, climb over what is there and are never closer than 60 m to it; nothing arrives
inside land; missiles and gun rounds that meet land stop there; land between the jet and a target blocks the lock
(the display still says CLOUD: that word is hud.js's).

Meeting the sea or the land: flight.js still holds the jet 40 m up, and the fight judges how hard it arrived
(`CRASH`, `crashDamage`): closing slower than 30 m/s is a skim and costs nothing, 30 to 85 costs 10 to 59 armour,
faster (a dive, or a cliff met head on) loses the jet. News: `'crash'` (closing speed in m/s, `'land'` or `'sea'`),
then the usual `'hit'` (and `'down'`).

## Upgrades

On `'begin'` the arsenal reads `game.progress?.upgrades` and calls `combat.setUpgrades(u)`. Levels 0 to 3
(`upgradeEffects` in weapon-data.js): **armour** 10% less damage a level from every hit; **missiles** 10 more
standard missiles and one more press of each special a level, reloads 8 / 15 / 22% quicker; **flares** one more a
level. These are the numbers the hangar's upgrade screen states (`FIGHT` in its upgrades.js): keep them in step.
`combat.up` (or `game.arsenal.upgrades`) says what is in force. `reset()` keeps them; `setUpgrades(null)` clears.

## Difficulty

`game.arsenal.setLevel('easy' | 'normal' | 'hard')`, the row in the pause menu, saved as `level`.

| | Enemy missile turn | Wait between enemy shots | Missiles after you at once | Damage a hit | Enemy armour |
| --- | --- | --- | --- | --- | --- |
| Easy | x0.75 | x1.5 | 1 | 22 | x0.6 |
| Normal | x1 | x1 | 2 | 34 | x1 |
| Hard | x1.3 | x0.7 | 3 | 51 | x1.2 |

## For the other parts

- `game.arsenal`: `weapons` (list; also `weapons.quartet` and so on), `current` (the special carried), `selected`
  (`'standard'` or `'special'`), `ammo`, `select(id)`, `use('standard' | 'special')`, `kinds` (list of names; also
  `kinds.ace` and so on for the numbers), `level`, `setLevel(id)`, `levels`, `lastKill`.
- News: `weapon:change` `{ id, name, ammo, selected }` (also sent when rounds are used); `level:change` (the level's
  name); `down` (the player was shot down; with the number of losses so far); `special` (a special weapon was fired:
  its id, how many rounds); `multilock` (how many jets the salvo now has locked).
- `'kill'` is sent as `(left, how, enemy)`: jets left, `'missile'`, `'gun'`, `'rocket'` or `'ship'`, and the enemy
  or ship itself (`enemy.kind`). `game.combat.lastKill` `{ kind, score, how }` says the same.
- More news: `'through'` (a heavy reached its goal: the enemy, jets left); `'crash'`; `'ships'` (a convoy arrived:
  how many); `'flak'` (where a burst went off); `'foeGun'` (where a ship or bomber is firing from); `'empty'` and
  `'range'` (a special with no rounds, or fired out of range); `'lockBroken'` (an ace shook a lock off).
  `'hit'` now has a second detail: `'hit'` (a missile), `'gun'`, `'flak'` or `'crash'`; a gun round or flak burst
  that only grazes has a third, `true` (the arsenal plays a rattle for those, and the screen flashes at most every
  0.8 s). `combat.player.damage` is the truth either way.
- The third detail of any news is handed on by the arsenal (`combat.onEvent` is wrapped in `src/arsenal.js`),
  because main.js hands on two.
- "Wave cleared" and the `'clear'` news are only sent while `combat.enabled` is true (free flight).
- `combat.player.score` adds up what the jets shot down were worth (see the table above); `combat.reset()` zeroes it.
- Rounds: `combat.rounds[id]` for each special weapon; `combat.reset()` refills them and goes back to the missile.
