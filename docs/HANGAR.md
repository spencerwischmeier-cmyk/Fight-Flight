# The hangar's corner of the game

Files: `src/hangar.js` (joins everything to the game, runs the `#hangar` screen, the sortie card, the nameplate on
the title screen and the card at take-off), `src/progress.js` (the saved pilot record, pure logic), `src/airframes.js`
(the table of aircraft, what the hangar says about each, the prices' assumptions), `src/airframe-<id>.js` (one
module an aircraft: its numbers are the hangar's, its `spec` the shape builders'), `src/upgrades.js` (the upgrade
lines, the prices and the words, pure data), `src/medals.js` (the medals, pure data). No longer the hangar's (round
4): `src/jet.js`, `src/paint.js` (how aircraft are drawn and painted; the paint schemes' `id` and `price` are still
read here), `src/flight.js` (how flying feels; it takes the `fly` numbers through `flight.setAirframe(fly)`), the
shapes (`src/aircraft/`, `src/airframe-shape.js`): see `docs/AIRCRAFT.md`.

Tests, all plain Node unless they say Chrome:
- `tools/progresstest.node.mjs`: the record, pay, prices and pace, medals, trying an aircraft.
- `tools/hangarnumberstest.node.mjs`: flies all nine through the real `src/flight.js` (level at cruise, climb, turn,
  loop on both control schemes, air brake, stall recovery, two minutes of random stick) and holds the table to the
  nine characters below. It names any aircraft that fails. `node tools/hangarnumberstest.node.mjs vg31` flies one.
- `tools/hangartrytest.node.mjs`: the real `hangar.js` behind a stand-in page whose buttons can be pressed: the
  list, a test flight, buying, choosing by touch and by controller, the nameplate and the cards.
- `tools/hangarjointest.node.mjs`: hangar.js against the real flying and the real fight (armour, missiles).
- Chrome, each one load of the page and well under two minutes: `tools/hangartest.chrome.mjs` (the fit of every tab
  at three phone sizes, the nameplate and the take-off card: about 25 s; `paint` adds pictures of the paint schemes), `tools/hangarflowtest.chrome.mjs` (the real page by touch),
  `tools/hangarpadtest.chrome.mjs` (controller, keys, a flight, a restart, a tall screen),
  `tools/hangarflytest.chrome.mjs` (a save that flies another aircraft).

## The aircraft (`src/airframes.js`)

One table, `AIRFRAMES`, nine entries. The first jet's numbers are all exactly 1 (and 60 missiles): it flies and
fights as it always has. `SHOP` is the same list in the order the hangar shows it: the free one, then cheapest first.

| id | Name, kind | Price | top | thrust | turn | roll | mass | stall | grip | armour | missiles | special | gun | Its character |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sf26` | SF-26 Ashwing, all-rounder | free | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 60 | 1 | 1 | no weak point |
| `cj3` | CJ-3 Pennant, early swept-wing jet | 2,500 | 0.85 | 0.82 | 1.02 | 1 | 0.9 | 0.9 | 0.95 | 0.9 | 36 | 0.7 | 1.2 | the cheapest; simple, a good gun |
| `tb12` | TB-12 Wishbone, twin-boom light fighter | 4,500 | 0.92 | 0.96 | 1.08 | 1.4 | 0.8 | 0.85 | 0.9 | 0.75 | 40 | 0.75 | 1 | the lightest, rolls quickest |
| `dl9` | DL-9 Quickthorn, light delta | 6,000 | 0.96 | 1.1 | 1.16 | 1.25 | 0.85 | 0.95 | 0.95 | 0.8 | 44 | 0.8 | 1 | quickest off the mark, sharp |
| `aj8` | AJ-8 Ironbark, straight-wing attack jet | 7,500 | 0.78 | 0.85 | 0.95 | 0.85 | 1.25 | 0.78 | 1.1 | 1.5 | 72 | 1.4 | 1.6 | slowest, toughest, best on ships and ground |
| `st44` | ST-44 Bulwark, heavy striker | 8,500 | 1.1 | 0.95 | 0.86 | 0.8 | 1.25 | 1.1 | 1.1 | 1.3 | 84 | 1.25 | 1 | the fast heavy: second for speed and armour |
| `vg31` | VG-31 Longreach, swing-wing interceptor | 10,000 | 1.22 | 1.08 | 0.88 | 0.9 | 1.15 | 0.9 | 1 | 0.95 | 56 | 0.9 | 1 | the fastest |
| `fs17` | FS-17 Switchback, forward-swept fighter | 11,000 | 0.98 | 1.05 | 1.28 | 1.15 | 0.92 | 0.85 | 0.85 | 0.85 | 48 | 0.9 | 1 | turns tightest |
| `bw52` | BW-52 Broadleaf, flying-wing striker | 12,000 | 0.92 | 0.9 | 0.8 | 0.78 | 1.28 | 0.95 | 1.2 | 1.15 | 96 | 1.5 | 0.9 | carries the most, turns widest |

- **What "worth owning" means here** (checked by `hangarnumberstest`): each of the nine is the best at something a
  player can feel or count, and none is matched or beaten on every count (speed, getting up to speed, turn, roll,
  armour, missiles, specials, gun) by another that costs no more. The six the owner was told about are held to his
  words exactly (fastest, tightest, most and widest, slowest and toughest, cheapest, lightest and quickest roll).
- `mass`, `stall`, `grip` as the flying part makes them felt (its `docs/FEEL.md`): a heavier aircraft answers the
  stick later and takes longer to top speed (in proportion to its mass); `stall` multiplies the stalling speed of
  90 m/s; `grip` 1.2 loses a fifth less speed in a hard turn, 0.8 a fifth more. `dl9` and `st44` were given theirs
  in round 4 (the striker's are the flying part's own suggestion; the delta is kept even when slow and in the turn
  so that its words in the hangar are its own).
- `special` multiplies the rounds of every special weapon carried, `gun` the gun's damage, `engines` is 1 or 2:
  `fighting(a)` hands all of it to the fight as `game.progress.airframe` (the arsenal applies them).
- `bars(a)` gives the five bars (Speed, Power, Turn, Roll, Armour; half way is the first jet). Power is thrust
  against weight (`power(a)` = `fly.thrust / fly.mass`): how soon it gathers speed, which is what a pilot feels.
  `hangarnumberstest` asks the flying whether it feels weight and, if it does, holds the bar to it. `handling(a)` gives
  `mass`, `stall` and `grip` as plain words, each only when it is clearly off 1 ("Heavy", "Light", "Steady when
  slow", "Needs its speed", "Holds speed in a turn", "Loses speed in a turn", or "Even-handed"). `carries(a)` gives
  the load ("96 missiles", "specials +50%", "gun −10%", "one engine"). The `about` of an entry is 58 characters at
  most: two lines in the hangar.
- **Flying numbers** (`fly`: top, thrust, turn, roll) are multipliers. hangar.js hands them to
  `flight.setAirframe(fly)`; `flight.tune` is then the airframe's number times the upgrade's (`flight.frame` holds the
  airframe's share). Anything missing or silly counts as 1.
- **Fighting numbers, for the arsenal part.** `game.progress.airframe` is always
  `{ id, name, armour, missiles }` for the jet chosen (read it on `'begin'`):
  - `armour`: how much the jet can take against the first jet's 1. Divide every hit's damage by it (0.8: hits do
    25% more; 1.3: 23% less). It multiplies with the armour upgrade.
  - `missiles`: standard missiles carried before any upgrade, in place of 60. The missiles upgrade adds its 10 a
    level on top (so a level 2 delta carries 64).
  - Until the fight reads it, hangar.js fits both itself (`arm()` there) on `'begin'`, after the arsenal has called
    `combat.setUpgrades`: `combat.up.hit /= armour`, `combat.up.ammo += missiles - 60`, the player's `ammo` set to
    match, and `combat.up.airframe = id` as a mark. **When the fight applies them itself it must set
    `combat.up.airframe`** (any value): the hangar then stands aside, and nothing is applied twice.
- **Shapes** are no longer the hangar's: `docs/AIRCRAFT.md` is the contract. The hangar asks the drawing code for
  an aircraft with `game.jet.setAirframe(id, scheme)` and reads which one is on screen from `game.jet.airframe`
  (or the older `jet.airframeId`): `onShow()` in hangar.js. It asks only when the aircraft or the paint would
  change, because building and painting one takes a moment.
- **To add a jet: one module and one entry in a list.** Copy `src/airframe-dl9.js` to `src/airframe-<id>.js`, then
  import it in `src/airframes.js` and add it to `AIRFRAMES`. Nothing else needs to know: the record, the Jets tab,
  the bars, the medal for owning every jet, the flying, the fight's numbers and the shape builder read that list.
  The module's default export must be plain data (no 3D library, so the record's tests still run in Node):
  - `id` (lower case letters and digits), `name`, `short` (the row in the list), `kind`, `price`, `serial` (painted
    on the fin), `about` (58 characters at most), `fly: { top, thrust, turn, roll, mass, stall, grip }` (each 0.5 to
    2; the last three may be left out), `armour`, `missiles`, `special`, `gun`, `engines`;
  - its shape: `src/aircraft/<id>.js` and the `spec` stand-in, as `docs/AIRCRAFT.md` says (not the hangar's).
  - Try it: `node tools/progresstest.node.mjs` (the entry is sound, the prices still keep the pace),
    `node tools/hangarnumberstest.node.mjs <id>` (it flies; the table still makes nine characters, each worth
    owning) and `node tools/hangartrytest.node.mjs` (it can be shown, tried, bought and chosen).
- **Jets tab:** a list down the left (a row an aircraft: its short name, and its price, "Owned" or "Flying"),
  which scrolls: nine rows of 44 px, four or five in view. Beside it, the one on show: name, kind, five bars, how
  it handles and what it carries in words. The line about it (`about`) is in that column on a tall screen and under
  the hangar's title on a short one (a phone on its side), where the column has no room: CSS decides
  (`max-height:480px`), JS fills both. Under both: "Try it" and Buy for one not owned, "Fly this one" for one that
  is. Moving the focus (D-pad) or a tap puts a row on show and the shape on screen changes. Choosing the row
  already on show (Cross, Enter, or a second tap) flies it if it is owned and moves to "Try it" if it is not.
  An aircraft looked at but not chosen goes back when the hangar closes or flying starts.

## Trying an aircraft before buying

"Try it" starts a free flight in an aircraft that is not owned. `progress.tryOut(id)` makes it the one flown
(`progress.trial`, `progress.flying`, and so `progress.airframe`, the flying numbers and the shape on screen) without
saving anything about it; `tryOut(null)` hands it back. hangar.js hands it back when `end` is heard (the title
screen is back), and at once if a mission begins. Credits and medals earned on the way are kept like any others.
`progress.lastSortie` carries `jet` and `trial`; the sortie card then reads "Test flight over" and says what the
aircraft costs, and the next time the hangar is opened it opens on that aircraft's row.

## Which aircraft is being flown

`#flown` (an `<aside>`): a nameplate on the title screen, top right (under the game's name on a tall screen), hidden
while the sortie card is up. `#takeoff`: one slim line for four seconds as a sortie starts ("You fly" or "Test
flight", the name, the kind), just under the game's notice line and clear of the gunsight.

## `game.progress` (the saved pilot record)

Saved as JSON under `game.store` key `pilot`, with a version number `v` (3 since more jets, 2 since upgrades; an
older save loads, is given the new parts at their starting values and flies the first jet). A missing or damaged save gives a fresh record;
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
- `owns(kind, id)` for `'paint'`, `'weapon'`, `'jet'`; `select('paint' | 'weapon' | 'jet', id)`; `price(kind, id)`.
- `airframe`: `{ id, name, kind, armour, missiles, special, gun, engines, fly }` of the aircraft being flown (see
  "The aircraft"); `flying` is its whole entry in the table. On a test flight both are the aircraft being tried.
- `trial` (the id of an aircraft being tried, or null; never saved) and `tryOut(id)` / `tryOut(null)`: see "Trying
  an aircraft before buying".
- `buy('paint', id)`, `buy('upgrade', line)` (the next level), `buy('jet', id)`, `buy('weapon', id, price)`: gives
  `'ok' | 'owned' | 'max' | 'short' | 'unknown'`. `give('weapon', id)` hands over a free one.
- `lastSortie`: `{ mode, kills, time, credits, shotDown, medals: [names], jet, trial }` for the flight that last
  ended (`jet`: the id flown; `trial`: it was a test flight).
- It sends `progress:change` (the record) after any change and `medal` (`{ id, name }`) when one is earned.

What pays (`PAY` in progress.js): a kill pays by what went down (fighter 100, drone 40, heavy 250, ace 300, cargo
ship 200, escort ship 400; anything else 100) plus 50 if the gun did it; every enemy down ("wave cleared") 150; a
mission cleared 400 plus 800 / 500 / 250 / 100 for rank S / A / B / C, and 600 more the first time that mission is
won (`firstWin`; one sum, so `lastPay` is the whole of it). A lost mission pays nothing.

## What it all costs (round 4)

Assumed: flying pays about **200 credits a minute**, 12,000 an hour (`PACE` in airframes.js): a wave of four
fighters and its bonus every three minutes of free flight, or a mission of six to eight minutes worth 1,500 to
2,500. Against that:
- the cheapest aircraft (CJ-3 Pennant, 2,500) is 12.5 minutes of flying, 17 at three quarters of that pay; a new
  pilot's first mission won with the lowest rank (2,080 with its first-win bonus) and one wave (550) buy it;
- no aircraft costs more than an hour of flying (the dearest is 12,000), and each costs more than the one before;
- the eight to buy cost 62,000; the whole shop (aircraft, 29,000 of upgrades, 9,500 of paint, 5,000 of weapons) is
  105,500, less 3,000 of first-win bonuses: about 8.5 hours. A pilot who buys everything as they go gets a new
  aircraft about every 64 minutes; one who buys only aircraft, every 39.
`progresstest` holds the prices to these sums, so a change of price or pay that breaks the pace fails there.

It hears `begin`, `end`, `kill` (enemies left, how, and the enemy if the fight sends it), `hit` (damage; 100 is shot down),
`respawn`, `wave`, `clear` and `mission:end` (`{ id, won, score, rank, ... }`; one with `quit: true` and not won is
left out altogether: not flown, not a defeat).

## Upgrades (`src/upgrades.js`)

Five lines, three levels each, the same price ladder for all: 800, 1,800, 3,200 credits (29,000 for everything):
a first level after one or two sorties. "What it all costs" above has the whole shop.

| Line | Applied by | Level 1 / 2 / 3 |
| --- | --- | --- |
| engine | `flight.js` (`ENGINE`) | top speed x1.04 / 1.08 / 1.12, thrust x1.15 / 1.3 / 1.45 |
| agility | `flight.js` (`AGILITY`) | pitch and turn rate x1.05 / 1.1 / 1.15, roll and banking x1.08 / 1.16 / 1.24 |
| armour | the arsenal (it reads `game.progress.upgrades` on `begin`) | the hangar SAYS: hits do 10 / 20 / 30% less damage |
| missiles | the arsenal | the hangar SAYS: 70 / 80 / 90 carried (from the chosen jet's own number), 1 / 2 / 3 more presses of each special, loaded 8 / 15 / 22% quicker |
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
ends (`end`), it shows kills, time, credits and medals from `progress.lastSortie` under the game's name (and, after
a test flight, that it was one and what the aircraft costs). A tap,
Circle or Escape puts it away, and so does starting anything else. No card after a mission, or after a false start
(under ten seconds and nothing shot down).

## `game.hangar`

`open({ tab: 'jets' | 'paint' | 'upgrades' | 'loadout' | 'record' })` (or just `open('jets')`), `close()`, `isOpen`. Opening hides `#start`
and sets the music to `'hangar'`; closing shows `#start` again and sets `'title'`.
While it is open the camera is turned a little after the rig has placed it (on main.js's `'camera'` news), so
the jet shows beside the panel and not behind it. The turn eases away when it closes and stops when flying begins.

Notices: while the hangar is up, its notices ("Medal earned", "... is yours") show in `#hg-note` under the hangar's
title, clear of the panel, instead of on the game's notice line (`tell()` in hangar.js). Sounds used only once they
are in `src/sounds.js`: Sundial `upgrade` (an upgrade bought) and `newWeapon` (a weapon bought), effect `card`.

## Medals (`src/medals.js`)

Twenty: the ten from the start, `first-upgrade`, three for aircraft (`three-jets`, `six-jets`, `all-jets`: own
three, six, every one), one for clearing each of the five missions, and `every-kind` ("All trades": win a mission
of every kind). A mission's kind is its own `kind` if it has one, else what its first part asks for (`missionKind`
in medals.js: destroy is a dogfight, protect a defence, sink a strike, survive a hold-out); `MISSION_KINDS` is the
kinds there are missions for, so a new kind of mission joins the medal by itself. Medals pay nothing.

## Paint

`game.jet.setPaint(scheme)` puts a scheme from `PAINTS` (paint.js) on the player's jet. It repaints a 2048 x 2048
colour sheet of the player's own, so call it when the choice changes, never every frame. `jet.paint` (the plain grey
sheet the enemy jets borrow in combat.js) is never touched; `jet.paintId` is the scheme being worn.

A scheme is plain data: a base coat, optional `under` and `fin` coats, overlay tints for the lighter and darker
panels, marking colours, and a list of flat `shapes` in metres (see the top of paint.js). To add a scheme, add an
entry to `PAINTS`; to add a medal, add an entry to `MEDALS` with a `test(record)`.
