# How the parts of the game fit together

The game is plain ES modules, no build step. `src/main.js` builds the renderer, the world, the jet and the fight, then
hands the shared objects to four parts, each in its own file with one `install(game)` function:

| Part | File | What it looks after | Its zone in index.html |
| --- | --- | --- | --- |
| Scenery | `src/scenery.js` | islands, ships, weather, time of day | `zone: scenery` |
| Arsenal | `src/arsenal.js` | special weapons, kinds of enemy, difficulty | `zone: arsenal` |
| Missions | `src/missions.js` | briefings, objectives, win and lose, score, debrief | `zone: missions` |
| Hangar | `src/hangar.js` | jets, paint, upgrades, medals, the saved pilot record | `zone: hangar` |

A part may split itself into more files (`src/mission-data.js`, `src/progress.js`, ...) and import those; it never
imports another part. Parts meet through `src/game.js`: the shared `game` object and the `on` / `emit` notice board.
Read the comment at the top of `src/game.js` first.

Each part keeps its own guide: `docs/SCENERY.md`, `docs/ARSENAL.md`, `docs/MISSIONS.md`, `docs/HANGAR.md`, and
`docs/MENUS.md` for the controller and keyboard navigation (`src/padnav.js`, reached as `game.nav`).

## What each part puts on `game`

Every part publishes its own corner of `game` when it installs. Parts arrive at different times, so always reach for
another part's corner with `?.` and carry on sensibly when it is not there.

- `game.scenery`: `heightAt(x, z)` metres of ground above the sea at a point (0 over water); `landBetween(a, b)`
  whether land blocks the line between two points; `islands` (names and places). The jet is kept above the ground
  through `flight.ground` (set by the scenery part).
- `game.arsenal`: `weapons` (the special weapons there are), `current` (the one carried), `select(id)`,
  `kinds` (the kinds of enemy `combat.spawn(n, { kind })` understands), `level` / `setLevel('easy'|'normal'|'hard')`.
- `game.missions`: `list` (every mission, with whether it is unlocked and the best rank so far), `current`
  (the mission being flown, or null), `start(id)`.
- `game.progress` (set up by the hangar part): the saved pilot record: `credits`, `stats`, `medals`, `owned`,
  `selected` (jet and paint), `spend(n)`, `earn(n, why)`.

## News the parts send (as well as main.js's and the fight's own, listed in game.js)

| News | Sent by | With |
| --- | --- | --- |
| `mission:start` | missions | `{ id, name }` |
| `mission:objective` | missions | `{ text, done, total }` whenever the current objective or its count changes |
| `mission:end` | missions | `{ id, won, score, rank, kills, time, damage, losses }`; rank is 'S', 'A', 'B', 'C' or null when lost |
| `weapon:change` | arsenal | `{ id, name, ammo }` |
| `level:change` | arsenal | `'easy' | 'normal' | 'hard'` |
| `progress:change` | hangar | the pilot record, after anything in it changed |
| `medal` | hangar | `{ id, name }` when one is earned |
| `scenery:ready` | scenery | nothing; the islands and ships are in place |

## The fight (src/combat.js), for parts that send in enemies

- `combat.spawn(n, { bearing, distance, height, hold, kind })` sends in a group and returns the enemy objects.
- `combat.reset()` clears the sky and puts the player's jet back to new. main.js calls it when flying starts and ends.
- `combat.enabled` is the endless waves of free flight. main.js turns it off for any other mode.
- `combat.player`: `damage` (0 to 100), `dead`, `kills`, `losses`, `ammo`, `flares`.
- `combat.alive` is how many enemy jets are left; `combat.enemies` is the pool (check `e.alive`).

## Added in round 2 (each part's own guide has the details)

- Scenery (`docs/SCENERY.md`): `game.scenery.setSky(name)`, with `skies` = dusk, dawn, noon, overcast, night, and
  `sky` the current one; the news `'sky:change'`; the sky goes back to dusk by itself when flying ends.
  `game.scenery.base` = `{ x, z, height, heading, island }`, a spot for a base on Harrow.
- Arsenal (`docs/ARSENAL.md`): ships: `combat.spawnShips([{ kind: 'escort' | 'cargo', x, z, heading, speed }])`,
  `combat.ships`, `combat.shipsAlive`; they also sit in `combat.enemies` with `e.ship` true. `combat.remove(e)`.
  `combat.spawn(n, { kind: 'heavy', goal: { x, z } })` flies to the goal, leaves and sends `'through'` (or
  `holdCourse: true` to steer it yourself). News: `'kill'` (enemies left, how, the enemy; how is 'missile', 'gun'
  or 'ship'), `'hit'` (damage, what hit, true for a graze), `'crash'` (speed, 'land' or 'sea'), `'down'`.
- Hangar (`docs/HANGAR.md`): `game.progress.upgrades` = `{ engine, agility, armour, missiles, flares }`, each 0 to 3;
  `game.progress.owns(kind, id)`; `lastPay` and `lastSortie` (credits just earned); `game.hangar.open({ tab })`.
- Missions (`docs/MISSIONS.md`): ids `last-light`, `harrow-watch`, `wasp-season`; `'mission:end'` also carries
  `leaks`, `level` and `quit`; `game.missions.goal`; every mission line is in `src/mission-lines.js`.
- Menus and display (`docs/MENUS.md`): the "How to fly" panel `#help`; `<p class="padhint">` lines shown while a
  controller is in use; `?perf=1` and `game.perf` for frame timings.
- main.js: the news `'camera'` (camera, dt, rig), every drawn frame once the camera is placed.

## Added in round 3 (each part's own guide has the details)

- **Missions** (`docs/MISSIONS.md`): five missions (`last-light`, `harrow-watch`, `wasp-season`, `salt-road`,
  `midnight-hold`). `'mission:objective'` also carries `at: [{ x, y, z, name }]` (places to point at; sent again as
  they move). `'mission:end'` has `sunk`. `game.missions.goal` is `{ x, z, reach, name, base }` or null;
  `game.missions.cargo`, `.marks`. The saved record gains `fast` (quickest win).
- **Arsenal** (`docs/ARSENAL.md`): ground targets: `combat.spawnSites([{ kind: 'gun'|'missile'|'radar'|'fuel', x, z,
  heading, calm }])` (also `game.arsenal.spawnSites`), `combat.sites`, `sitesAlive`; a site has `e.site` true (and
  `e.ship` true, like a ship). `follow: i` in `spawnShips` keeps a ship in station on ship i. News: `'skim'`,
  `'lockLost'`, `'crash'` (speed, `'ship'`), `'kill'` (left, `'site'`, the site). `game.arsenal.upgradeInfo(line,
  level)` gives plain words for an upgrade; `game.arsenal.freeSites`, `.lines`. Far-off jets are drawn from a cheap
  shape beyond `combat.farAt`; `combat.drawn` = `{ near, far }`.
- **Hangar** (`docs/HANGAR.md`): more than one aircraft. `src/airframes.js` holds `AIRFRAMES` (one entry an
  aircraft: `id, name, short, kind, price, serial, about, fly: { top, thrust, turn, roll }, armour, missiles`),
  `airframeById`, `JET_IDS`, `FIRST_JET`. `game.progress.airframe` is what the fight needs to know about the one
  being flown. `game.jet.setAirframe(id, scheme)` changes the shape on screen; `flight.setAirframe(fly)` its flying
  numbers (multiplied with the upgrades). `game.hangar.open('jets')` opens the Jets tab.
- **Scenery** (`docs/SCENERY.md`): an airfield at `game.scenery.base` (`parts`: 13 entries `{ kind, x, y, z, h, r }`),
  `lighthouses`, clouds that differ by sky, `setHomeSky(name)` / `homeSky` (the sky of free flight and the title
  screen; news `'sky:home'`), `prepareSky(name)` (works a sky out ahead, a step a frame).
- **Menus and display** (`docs/MENUS.md`): `game.sound.ui(name)` (menu sounds), a Settings sheet on the title
  screen (`#settings-open`, `#menu.settings`), a sky row (`#row-sky`), markers for `at`.
- **Aircraft models**: `src/airframe-kit.js` (the kit every flyable aircraft is built with) and `src/jet-detail.js`
  (the first jet in detail), guide `docs/MODELS-PLAYER.md`; `src/enemy-shapes.js` (four enemy kinds and three
  missiles, close and far), guide `docs/MODELS-ENEMY.md`. From round 4 `docs/AIRCRAFT.md` is the contract for a
  flyable aircraft.
- **Sound**: new effects `fuelBlast`, `burnerLight` (the afterburner lighting), `sonicBoom`, `creak` (the airframe
  under G), `breath` (the pilot under G); new lines `m4Brief1 m4Brief2 m4Brief3 m4Rockets m4Second m4Leak m4Last
  m4Win m5Brief1 m5Brief2 m5Waves m5Dark mSites mSiteDown`.

## Coming in round 4 (reach for these with `?.` until they land)

The owner asked for six more flyable aircraft (nine in all) and for the aircraft to be "hyper realistic in look and
feel". What the other parts can rely on once round 4 is merged:

- `game.progress.airframe` grows: `{ id, name, kind, armour, missiles, special, gun, engines, fly }`. `special`
  multiplies the rounds of every special weapon carried (1 = as now), `gun` the gun's damage (1 = as now),
  `engines` is 1 or 2, `fly` the flying numbers (`top, thrust, turn, roll`, and optionally `mass, stall, grip`).
- `game.jet.airframe` is the id on screen, `game.jet.eye` the pilot's eye in the aircraft's own coordinates (a
  `THREE.Vector3`; the cockpit view sits there), `game.jet.model` the built model (`docs/AIRCRAFT.md`: parts,
  movers, anchors). News `'airframe'` (id) is sent whenever the aircraft on screen changes.
- What the aircraft's moving parts follow is on the flight model, each frame: `flight.stickX`, `stickY` (eased, -1
  to 1), `boost` (0 to 1), `turn`, `speed` are there today; the FEEL bot adds `flight.yawIn` (-1 to 1) and
  `flight.brake` (0 to 1) in round 4, and anything else for the eye (G, buffet, Mach), listed in `docs/FEEL.md`.

## Sound (src/audio.js, reached as `game.sound`)

- `say(key, opts)` queues a radio or cockpit line. The recorded lines are listed in `src/sounds.js` (`VOICE`); a key
  with no recording is still shown as words on screen if you pass them: `say('m2Intro', { who: 'awacs', text: '...' })`
  (`who` is 'awacs' for Sundial, 'enemy' for an enemy pilot). Keep every such line in a data file of your own with its
  key, speaker and exact words: recordings are made from those words between rounds, and then play by themselves.
  opts also takes `pri` (higher wins), `every` (seconds before the same key may play again), `wait`, `ttl`.
- Recorded mission lines ready to use: `mWin mLose mObjective mNext mTime mMinute mLastLife mHalf mFlawless mAces
  mHeavy mDrones mShips mLeak mGround mTargets mProtect` (Sundial), `eAce eAceDown` (an enemy ace),
  `bSpecial bEmpty bTerrain bRange bMulti` (the cockpit voice), `medal` and `newPaint` (Sundial, for the hangar).
  For the first three missions: `mScouts mRaiders mLeader mHold mRelief mSweep mRearm`; and `mLand` ("high ground ahead").
  Briefings and mission lines `m1Brief1` to `m3Ace` (the words are in `src/mission-lines.js`).
  The words of each are in `src/sounds.js`.
- New effects for `play(name)`: `rockets` (a ripple of rockets), `launchBig` (a heavy missile leaving), `switch`
  (a weapon selector clunk), `medal` (a two-note chime), `buy` (a ratchet and click).
  For menus: `ui-move` and `ui-back`, two soft ticks.
  For ships and hits: `flak`, `shipGun`, `shipSink`, `graze`, `skim`; for the hangar: `card`. More lines: `mConvoy`,
  `mSunk`, `mFlak`, `upgrade`, `newWeapon` (Sundial), `bLockLost`, `bFire` (cockpit), `eAceBreak` (an ace).
- `setScene(name)` chooses the music: 'title', 'fight', 'pause' (main.js looks after those three), and for other
  screens 'hangar', 'brief' (the same calm track as the hangar) and 'debrief'. Set it when your screen opens; set
  'title' when it closes back to the title screen.
- `sting('win' | 'lose')` plays a short piece once over everything; the looping music steps back while it plays.
- `play(name, opts)` plays an effect from `SFX`; `beep(freq, dur, gain, type)` a plain tone; `click()` the menu tick.

## Screens

- Title screen: `#start`. Buttons `#campaign` (missions shows it), `#fly` (free flight), `#hangar-open` (hangar shows it).
- Pause menu: `#menu`. `#restart` (missions shows it while a mission is flown), `#quit` (back to the title), `#resume`;
  `#row-level` is the difficulty row (arsenal shows it).
- While flying, `document.body` has the class `flying`. `game.begin(opts)` starts flying, `game.end()` returns to
  the title screen.
- A part that puts up its own full screen (briefing, debrief, hangar) hides `#start` while it is up and shows it
  again when it closes.

## Tests

- `tools/<name>test.node.mjs`: runs in plain Node, no browser. Keep the thinking parts of your code (scoring,
  objectives, the saved record, weapon numbers) free of the page so they can be tested this way.
- `tools/<name>test.chrome.mjs`: needs headless Chrome. Slow here; keep these few and short.
- Both kinds print `PASS ...` / `FAIL ...` lines and exit with a non-zero code if anything failed.
