# The hangar's corner of the game

Files: `src/hangar.js` (joins everything to the game, runs the `#hangar` screen and the sortie card),
`src/progress.js` (the saved pilot record, pure logic), `src/airframes.js` (the list of jets), `src/airframe-<id>.js`
(one module a jet: numbers and measurements, pure data), `src/airframe-shape.js` (builds a shape from those), `src/upgrades.js` (the upgrade lines, the prices
and the words, pure data), `src/paint.js` (the paint schemes, pure data), `src/medals.js` (the medals, pure data),
the airframe and upgrade multipliers in `src/flight.js` and the painter in `src/jet.js`. Tests:
`tools/progresstest.node.mjs`, `tools/flighttest.mjs`, `tools/hangarshapetest.node.mjs` and
`tools/hangarjointest.node.mjs` (plain Node: the last runs hangar.js against the real flying and fight), and
`tools/hangartest.chrome.mjs` (headless Chrome; `looks`, `flow` or both) and `tools/hangarflytest.chrome.mjs`.

## The jets (`src/airframes.js`)

One table, `AIRFRAMES`. The first jet's numbers are all exactly 1 (and 60 missiles): it flies and fights as it
always has, and `tools/flighttest.mjs` checks that to the last digit.

| id | Name | Price | top speed | thrust | turn | roll | armour | missiles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sf26` | SF-26 Ashwing, the all-rounder (the first jet) | free | 1 | 1 | 1 | 1 | 1 | 60 |
| `dl9` | DL-9 Quickthorn, a small single-engine delta with foreplanes | 6,000 | 0.96 | 1.1 | 1.16 | 1.25 | 0.8 | 44 |
| `st44` | ST-44 Bulwark, a big twin-engine striker | 9,000 | 1.1 | 0.95 | 0.86 | 0.8 | 1.3 | 84 |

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
- **Shapes.** The first jet is `buildJetGeometry()` in jet-shape.js, untouched. The others are built in
  airframe-shape.js from their own measurements (`spec` in each jet's module: fuselage stations behind a nose and
  cockpit all three share, wing, fins, tilting surfaces, intakes, pipes) with the same helpers; about 11,700 and 12,550 triangles
  against the first jet's 12,552. All share one paint sheet layout, so every paint scheme goes on all three:
  a shape must stay inside x -7.2 to 7.2 and z -10.5 to 10.5, and a fin inside z 3.4 to 9.2 and 3.1 m tall
  (hangarshapetest checks). `game.jet.setAirframe(id, scheme)` swaps the meshes' shapes and paints the sheets
  again for the new outlines (`P` in jet.js's painter; a jet that is not the first has a roughness and a bump sheet
  of its own); `jet.airframeId` says which is on. The cockpit view is the first jet's in all three.
- **To add a jet: one module and one entry in a list.** Copy `src/airframe-dl9.js` to `src/airframe-<id>.js`, then
  import it in `src/airframes.js` and add it to `AIRFRAMES`. Nothing else needs to know: the record, the Jets tab,
  the bars, the medal for owning every jet, the flying, the fight's numbers and the shape builder read that list.
  The module's default export must be plain data (no 3D library, so the record's tests still run in Node):
  - `id` (lower case letters and digits), `name`, `short` (the tile), `kind`, `price`, `serial` (painted on the fin),
    `about` (under 90 characters), `fly: { top, thrust, turn, roll }` (each 0.5 to 2), `armour`, `missiles`;
  - `spec`, the measurements the shared builder in airframe-shape.js makes the shape from: `tailZ`; `keys`
    (fuselage stations behind the shared nose: z, half-width, top, bottom, chine height, two shape numbers);
    `humps` (spine and engines along the back); `wing`, `stab` (the surfaces that tilt with the stick, with their
    `pivot` and how they answer `pitch` and `roll`), `fins` (one `mid` or a pair), `intakes`, `booms`,
    `pipes: { xs, y, z, r }` (jet pipes; flames and glow follow them), `wingtip` (where the trails start), and
    `paint`: the outlines the painter needs (`WING` five points, `STAB` four, `TAIL` four, `wingIn`, `tailIn`,
    `stabHinge`, `soot`, and where the markings go: `mark`, `finMark`).
  - Try it: `node tools/hangarshapetest.node.mjs` (builds, no bad numbers, inside the paint sheet, triangle
    count) and `node tools/progresstest.node.mjs`; then pictures with
    `flock /tmp/chrome.lock node tools/hangartest.chrome.mjs looks` (add the id to the jets it pictures), or in the
    page's console `__game.jet.setAirframe('<id>')`; `node tools/hangarflytest.chrome.mjs` flies a saved jet.
- **Not behind the list yet (for whoever takes the models on):** (1) the first jet: its shape is
  `buildJetGeometry()` and its measurements are constants in jet-shape.js (`EYE`, `WINGTIP`, `STAB_PIVOT`,
  `ENGINE_X`, `WING`, ...) with `P0` in jet.js; jet.js reads `airframeShape(id)` for every other jet and falls back
  to those for the first. (2) A module cannot bring its own shape builder: every shape after the first comes from
  `spec` through the shared builder, so all share the nose, the canopy and the kinds of part; a `build()` in the
  module, used by `buildAirframeGeometry` when present, is the next step. (3) The eye point and the cockpit
  (cockpit.js) are the first jet's for every aircraft. (4) The paint sheet has one layout for all; only the
  outlines and the places of the markings are per aircraft. (5) combat.js and effects.js were not looked at for
  sizes taken from the first jet.
- **Jets tab:** a tile each, in one row that scrolls sideways when there are more than three (a tile given the
  focus is brought into view); tapping one or moving the focus puts it on show (the shape on screen changes) with
  its six numbers as bars (half way along is the first jet), then Buy (asking first) or "Fly this one". A jet
  looked at but not chosen goes back when the hangar closes or flying starts. The medals on the Record tab are two
  rows that scroll sideways in the same way.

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
- `airframe`: `{ id, name, armour, missiles }` of the jet chosen (see "The jets").
- `buy('paint', id)`, `buy('upgrade', line)` (the next level), `buy('jet', id)`, `buy('weapon', id, price)`: gives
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
With paint (9,500), the two special weapons (5,000) and the two jets (15,000) the whole shop is 58,500: a first
level after one or two sorties, everything after about five hours at about 12,000 credits an hour.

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
ends (`end`), it shows kills, time, credits and medals from `progress.lastSortie` under the game's name. A tap,
Circle or Escape puts it away, and so does starting anything else. No card after a mission, or after a false start
(under ten seconds and nothing shot down).

## `game.hangar`

`open({ tab: 'jets' | 'paint' | 'upgrades' | 'loadout' | 'record' })`, `close()`, `isOpen`. Opening hides `#start`
and sets the music to `'hangar'`; closing shows `#start` again and sets `'title'`.
While it is open the camera is turned a little after the rig has placed it (on main.js's `'camera'` news), so
the jet shows beside the panel and not behind it. The turn eases away when it closes and stops when flying begins.

Notices: while the hangar is up, its notices ("Medal earned", "... is yours") show in `#hg-note` under the hangar's
title, clear of the panel, instead of on the game's notice line (`tell()` in hangar.js). Sounds used only once they
are in `src/sounds.js`: Sundial `upgrade` (an upgrade bought) and `newWeapon` (a weapon bought), effect `card`.

## Medals (`src/medals.js`)

Fifteen: the ten from before, plus `first-upgrade` (buy any upgrade), `all-jets` (own every jet) and one for
clearing each mission (`clear-last-light`, `clear-harrow-watch`, `clear-wasp-season`: the missions part's ids).

## Paint

`game.jet.setPaint(scheme)` puts a scheme from `PAINTS` (paint.js) on the player's jet. It repaints a 2048 x 2048
colour sheet of the player's own, so call it when the choice changes, never every frame. `jet.paint` (the plain grey
sheet the enemy jets borrow in combat.js) is never touched; `jet.paintId` is the scheme being worn.

A scheme is plain data: a base coat, optional `under` and `fin` coats, overlay tints for the lighter and darker
panels, marking colours, and a list of flat `shapes` in metres (see the top of paint.js). To add a scheme, add an
entry to `PAINTS`; to add a medal, add an entry to `MEDALS` with a `test(record)`.
