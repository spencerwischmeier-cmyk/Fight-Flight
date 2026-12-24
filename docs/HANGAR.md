# The hangar's corner of the game

Files: `src/hangar.js` (joins everything to the game, runs the `#hangar` screen and the sortie card),
`src/progress.js` (the saved pilot record, pure logic), `src/upgrades.js` (the upgrade lines, the prices and the
words, pure data), `src/paint.js` (the paint schemes, pure data), `src/medals.js` (the medals, pure data), the
upgrade multipliers in `src/flight.js` and the painter in `src/jet.js`. Tests: `tools/progresstest.node.mjs` and
`tools/flighttest.mjs` (plain Node) and `tools/hangartest.chrome.mjs` (headless Chrome; `looks`, `flow` or both).

## `game.progress` (the saved pilot record)

Saved as JSON under `game.store` key `pilot`, with a version number `v` (2 since upgrades; a version 1 save from
round 1 loads and is given the new parts at their starting values). A missing or damaged save gives a fresh record;
a half-good one keeps what can be kept.

- `credits`, `stats`, `medals`, `missions`, `upgrades`, `owned`, `selected`, `kills`, `bestRank`: read only.
  - `upgrades`: `{ engine, agility, armour, missiles, flares }`, each a whole number from 0 (as the jet came) to 3.
  - `stats`: `missileKills gunKills sorties time shotDown hits waves cleanWaves bestStreak missionsFlown
    missionsCleared bought earned spent` (`time` is seconds of flying; a sortie counts once it has lasted ten
    seconds; `bought` counts paint schemes, `spent` is credits spent on anything).
  - `missions[id]`: `{ cleared, rank, score }`, the best rank and score so far for that mission.
  - `owned`: `{ jets: [...], paints: [...], weapons: [...] }`; `selected`: `{ jet, paint, weapon }` (weapons are the
    arsenal's ids).
- `earn(n, why)` adds credits; `spend(n)` takes them if they are there and says whether it did.
- `owns(kind, id)` for `'paint'`, `'weapon'`, `'jet'`; `select('paint' | 'weapon', id)`; `price(kind, id)`.
- `buy('paint', id)`, `buy('upgrade', line)` (the next level), `buy('weapon', id, price)`: gives
  `'ok' | 'owned' | 'max' | 'short' | 'unknown'`. `give('weapon', id)` hands over a free one.
- `lastSortie`: `{ mode, kills, time, credits, shotDown, medals: [names] }` for the flight that last ended.
- It sends `progress:change` (the record) after any change and `medal` (`{ id, name }`) when one is earned.

What pays (`PAY` in progress.js): a kill pays by what went down (fighter 100, drone 40, heavy 250, ace 300, cargo
ship 200, escort ship 400; anything else 100) plus 50 if the gun did it; every enemy down ("wave cleared") 150; a
mission cleared 400 plus 800 / 500 / 250 / 100 for rank S / A / B / C. A lost mission pays nothing.

It hears `begin`, `end`, `kill` (enemies left, how, and the enemy if the fight sends it), `hit` (damage; 100 is shot down),
`respawn`, `wave`, `clear` and `mission:end` (`{ id, won, score, rank, ... }`; one with `quit: true` and not won is
left out altogether: not flown, not a defeat).

## Upgrades (`src/upgrades.js`)

Five lines, three levels each, the same price ladder for all: 800, 1,800, 3,200 credits (29,000 for everything).
With paint (9,500) and the two special weapons (5,000) the whole shop is 43,500: a first level after one or two
sorties, everything after three to four hours at about 12,000 credits an hour.

| Line | Applied by | Level 1 / 2 / 3 |
| --- | --- | --- |
| engine | `flight.js` (`ENGINE`) | top speed x1.04 / 1.08 / 1.12, thrust x1.15 / 1.3 / 1.45 |
| agility | `flight.js` (`AGILITY`) | pitch and turn rate x1.05 / 1.1 / 1.15, roll and banking x1.08 / 1.16 / 1.24 |
| armour | the arsenal (it reads `game.progress.upgrades` on `begin`) | the hangar SAYS: hits do 10 / 20 / 30% less damage |
| missiles | the arsenal | the hangar SAYS: 70 / 80 / 90 carried, loaded 8 / 15 / 22% quicker |
| flares | the arsenal | the hangar SAYS: 4 / 5 / 6 carried |

`flight.setUpgrades({ engine, agility })` sets `flight.tune` (`top thrust turn roll`); every number is exactly 1 at
level 0, so an unupgraded jet flies to the last digit as before. hangar.js calls it at start-up and on every
`progress:change`. The words for the three fighting lines come from `FIGHT` in upgrades.js: keep it the same as
the fight's own numbers, or let the arsenal say it: if `game.arsenal.upgradeInfo(line, level)` exists and returns
words, the hangar shows those instead.

## Loadout (the special weapon)

The Loadout tab lists `game.arsenal.weapons` (name, `about`, `carried`, `range`); with no arsenal the tab is hidden.
The first weapon in that list is free, the rest are priced by their place in it (`WEAPON_PRICES`: 0, 2,000, 3,000,
then 4,000). The choice is `game.progress.selected.weapon`, and hangar.js calls `game.arsenal.select(id)` at
start-up, when the choice changes and at every `begin` (unless the page address has `?special=`, which is for
testing). Swapping in flight is the arsenal's business and still reaches weapons that are not owned:
`game.progress.owns('weapon', id)` is there for it to ask.

## Spending

Every Buy button first puts a question in place of the tabs (`ask()` in hangar.js): what it is, what it does, the
price and what will be left, with Cancel (`data-back`, so Circle and Escape cancel) and Buy. Nothing is spent
until Buy is pressed there.

## The sortie card

`#sortie` (an `<aside>`, so the menu navigation leaves the controller with the title screen). When a free flight
ends (`end`), it shows kills, time, credits and medals from `progress.lastSortie` under the game's name. A tap,
Circle or Escape puts it away, and so does starting anything else. No card after a mission, or after a false start
(under ten seconds and nothing shot down).

## `game.hangar`

`open({ tab: 'paint' | 'upgrades' | 'loadout' | 'record' })`, `close()`, `isOpen`. Opening hides `#start` and sets
the music to `'hangar'`; closing shows `#start` again and sets `'title'`.
While it is open the camera is turned a little after the rig has placed it (hangar.js wraps `game.rig.update`), so
the jet shows beside the panel and not behind it. The turn eases away when it closes and stops when flying begins.

## Paint

`game.jet.setPaint(scheme)` puts a scheme from `PAINTS` (paint.js) on the player's jet. It repaints a 2048 x 2048
colour sheet of the player's own, so call it when the choice changes, never every frame. `jet.paint` (the plain grey
sheet the enemy jets borrow in combat.js) is never touched; `jet.paintId` is the scheme being worn.

A scheme is plain data: a base coat, optional `under` and `fin` coats, overlay tints for the lighter and darker
panels, marking colours, and a list of flat `shapes` in metres (see the top of paint.js). To add a scheme, add an
entry to `PAINTS`; to add a medal, add an entry to `MEDALS` with a `test(record)`.
