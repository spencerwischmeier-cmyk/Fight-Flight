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

## Added in rounds 33 and 34 (Dec 28, afternoon and evening): eight acts, two of them new, and the bosses
- **Acts**: `src/acts.js` (ACTS, numbers 1 to 80, which are open), `src/menu-acts.js` (the page of the campaign), `src/act-film.js` (an act's opening). Act 2 is ten missions at Hoarfell (`src/mission-act2.js`), act 3 ten in the desert (`src/mission-act3.js`, words in `mission-lines-3.js`). The whole plan, story and maps: docs/AREAS.md. (To do before act 4: `acts.js` knows every mission whole, code and all; the data must be parted from the code and each act's code fetched with the act.)
- **Act 4, the Thousand Mouths** (round 35): the act comes with its first briefing (`src/act4-cards.js` is what the lists know, written by `node tools/mouthscards.mjs`; `whole(4)` in `src/acts.js` fetches the rest); missions 31 to 40 in `src/mission-{brown,under,cutgrass,teeth,seafire,stilts,lantern,longveil,firebreak,ferryman}.js`, how they work: docs/DELTA-MISSIONS.md; the country `src/areas/delta*.js` and what stands and moves in it `src/delta-*.js`: docs/AREAS.md, docs/DELTA-THINGS.md; its boss `src/ferryman*.js`: docs/BOSSES.md, docs/STAGE.md; radio `src/mission-lines-4.js`, packs m41 to m50 and `fy`; music `delta`, `ferryman`.
- **Countries**: `game.areas` (`src/areas/`): the great land, going from one country to another behind a briefing, what a country is made of: docs/AREAS.md; the desert: docs/DESERT.md; worn land out of a file: `node tools/wornland.mjs desert` after every change of its shape. `?area=delta` shows the first form of act 4's country.
- **Bosses**: `src/boss.js`, one stage for all (omen, film, hand-over, bar in three steps, the great blow, the end): docs/STAGE.md, docs/BOSSES.md. New: the Long Night (`airship*.js`), Old Patience (`landship*.js`); the Nightwharf is 730 m now, the lesser great ones 1.5 to 1.6 times what they were. `tools/bossshare.mjs`: how much of the picture's width a boss takes in a flown fight.
- **The north's lights**: `light` and `hour` in a mission's data (`scenery.tintSkies`); falling ice and snow: `src/north-white.js`. Life on the sand: `src/sand-life.js`; what is different the second time: `src/sand-again.js`.
- **Sound**: packs `bs` and `ln` (bosses), `21` to `40` (acts 2 and 3); effects `bossHorn` ... `bossDeath`, `glacierFall`, `snowFall`; loops `airshipLoop`, `tracksLoop`, `sandLoop`, `flareLoop`, `dunesLoop`; music moods `longnight`, `patience`, and `desert` over the desert; sting `act`.

## Added in round 32 (the last speed round)

- `src/word-net.js` (`game.net`): a net under the few words. If a phone refuses them the game notices, begins again once at the title and says all in full on that phone, for that version. "How it ran" says which.
- "How it ran" is counted always and shown while Show frame rate is on: frames a second, late share, longest hitches with their place, the picture's steps, held to 30; "For the makers": screen, `light 4 / light 8`, `short words / all words`, the painter, the title's time, the chip.
- `renewed(t)` in `src/textures.js` in place of `needsUpdate = true` in flight: a picture is sent between passes, never in the middle of one.
- **`src/spent.js` had let go of lists that are written again later** (rounds 29 to 31: the track and the worn grass round the enemy's sites were missing once the title had stood for ten seconds). `tools/spentwritten.node.mjs` belongs to the tests of every round.

## Added in round 31 (the third speed round)

- `src/few-words.js`, `src/one-list.js`: between three.js and the chip; about 400 calls of WebGL a frame in place of 1,050. `?allwords=1` leaves them out. A shader's own uniforms are named as ever (a small u, a capital).
- The main picture in four bytes a point where the chip passes a test (`src/post.js`, `src/world.js`: `world.light`); `?light=full` is the old way. After a cut the clouds have a ray for every point for fourteen frames.
- `src/short-numbers.js`: tints in two bytes a number, directions of stone and wood in one. The joined files bring the shaders without their comments (`tools/bareglsl.mjs`): never mend a shader by looking for a comment.
- **What lies over the picture is `hidden` or `visibility`, never only `opacity: 0`**: every such box is laid over the game again by the phone in every frame.
- Tools: `passes`, `glwords`, `samewordstest`, `firstframe`, `layers`, `garbage`, `shapeweight`, `shapeleak`, `placesame`. `holds.node.mjs` belongs to the tests of every round.

## Added in round 30 (the second speed round)

- `src/shade-shape.js` (the aircraft's shadow from a short list of triangles), `src/walk.js` (what is hidden is not asked where it is), `src/in-steps.js` (long making in steps of a millisecond), the woods' trees by tiles (`src/trees.js`).
- `cloudRays` in the governor's `LADDER`: the rays of one frame lie further apart than the points they are gathered in.
- `src/hall-only.js`, `src/hall-runs.js`: the hall draws only what can be seen from inside it.
- `sw.js`: **the page comes from the phone at once and the newest is asked for beside it**. On a good line the game begins again with the new one by itself before the title; on a poor one it is there at the next start.
- Tools: `hitchtime`, `shadesame`, `countreal`, `cloudfilm`, `poorline`, `glerror`, `hallcount`. Seeded fights in the checks change their throws whenever anything new is made in the page (three.js draws its names from the same dice).

## Added in round 29 (the first of the speed rounds: nothing new to see, by design)

- `src/in-sight.js`: great still meshes say which stretches of their list of triangles are drawn (a third fewer at the airfield). `src/spent.js`: the script lets go of numbers that are on the chip; never read `attribute.array` of
  a scene shape after its making (`isGone`, `isWide`; `LIVE` for what is written again). `src/send-ahead.js` sends shapes as well as pictures.
- `src/painter.js`, `painter-worker.js`, `painter-card.js`, `painter-words.js`: an aircraft painted beside the game, in the joined game only and only where a test card comes out alike.
- `src/how-it-ran.js`: "How it ran", one line about the last flight under Show frame rate (Settings, pause menu).
- The shaders: `docs/SPEED.md`, "what each point of the picture costs". Lamps that are out are no longer summed (`onlyWhatFalls` in `src/textures.js`).
- The base of the whole night is the git tag `speed-start`.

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

## Added in round 4 (each part's own guide has the details)

The owner asked for six more flyable aircraft (nine in all) and for the aircraft to be "hyper realistic in look and
feel". `docs/AIRCRAFT.md` is the contract for a flyable aircraft.

- **Aircraft** (`docs/AIRCRAFT.md`, `docs/MODELS-PLAYER.md`, `docs/MODELS-ENEMY.md`): nine in `AIRFRAMES`
  (`sf26 dl9 st44 cj3 tb12 aj8 vg31 fs17 bw52`). A shape is `src/aircraft/<id>.js` (`build()`), its numbers
  `src/airframe-<id>.js`. `src/aircraft/index.js`: `buildAircraft(id)` (parts, movers, anchors, paint, size),
  `poseOf(model, input)`, `anchorNow(model, pose, anchor)`, `assembleAircraft(id, opts)`.
  `node tools/aircrafttest.node.mjs --strict` checks all nine.
- **Look** (`docs/LOOK.md`): `src/jet.js` draws whatever `buildAircraft(id)` gives; the painter is
  `src/jet-paint.js`, the mounting `src/jet-mount.js`. `game.jet.airframe` (the id on screen; `airframeId` too),
  `game.jet.eye` (the pilot's eye, a `THREE.Vector3` in the aircraft's coordinates), `game.jet.model`,
  `game.jet.setAirframe(id, scheme)`, `setPaint(scheme)`, `paintId`; news `'airframe'` (id). `jet.paint.normal`
  is a normal map for anything that borrows the plain sheet.
- **Feel** (`docs/FEEL.md`): on `flight`, every frame: `stickX`, `stickY`, `yawIn`, `boost`, `spool` (engine
  power, 0 to 1), `brake`, `g`, `gSide`, `mach`, `sonic`, `supersonic`, `path` (where it is really going), `aoa`,
  `buffet`, `strain`, `accel`, `low`, `agl`, `stallSpeed`, `turn`, `speed`. `fly.mass`, `fly.stall`, `fly.grip`
  arrive through `flight.setAirframe(fly)`. The camera: `rig.feel` (1, 0.5, 0: the comfort setting), `rig.size`.
  The flight display: `hud.pane`, `hud.onGlass`, `#mach`, `#gee`. `game.haptics` (controller rumble),
  `#row-rumble`, `#row-comfort`. `uStrain` in the last shader pass darkens the picture under G: keep it. The test
  hook `still(o)` sets `spool`, `brake`, `yaw`, `x`, `y`, `gSide`, `aoa` for staged pictures.
- **Hangar** (`docs/HANGAR.md`): `game.progress.airframe` = `{ id, name, kind, armour, missiles, special, gun,
  engines, fly }` (on a test flight, the aircraft being tried). `game.progress.trial`, `tryOut(id)`, `flying`,
  `lastSortie.jet` and `.trial`, `PAY.firstWin`; in `src/airframes.js`: `SHOP`, `power`, `handling`, `carries`.
  `game.hangar.open({ tab: 'jets' })`.
- **Arsenal** (`docs/ARSENAL.md`): enemies are drawn from `src/enemy-shapes.js` at true size: `combat.foeMesh`,
  `mslMesh`, `farAt` (900 m), `combat.lights`. `combat.setUpgrades(u, frame)` fits the aircraft flown and sets
  `combat.up.airframe`, `.special`, `.gun`, `.engines`. Missiles leave `game.jet.model.anchors.rails` in turn and
  tracer leaves `anchors.gun`. News: `'light'`, `'breakup'`, `'arrive'` (a ship that reached its `goal: { x, z,
  reach }`, after which it stops and stays a target). `combat.honoursGoal` is true: a heavy sent with `goal`
  faces it. `buildEnemyGeometry`, `buildFarEnemyGeometry` and `buildMissileGeometry` in `src/jet-shape.js` have
  no users left.
- **Missions** (`docs/MISSIONS.md`): seven missions (ids add `cold-morning`, `long-shadows`) and a campaign
  report. News `'campaign:done' { missions, score, time, rank }`, `'proving:end' { course, won, time, medal,
  gates, jet }`; `'mission:end'` gains `wrecked` and `jet`. `game.missions.targets`, `.campaign`, `.prove(kind)`,
  `.proving`, `.course`; mode `'proving'`; store key `proving`; each aircraft has its own best on every mission.
- **Sound**: new effects `brakeOut`, `rattle`, `breakUp`, `motorLight`; new lines `m6Brief1 m6Brief2 m6Radar
  m6Fuel m6Win m7Brief1 m7Brief2 m7Half m7Win e7Leader mEnd1 mEnd2 newJet`.
- **Known and open**: nothing precompiles shaders (a mesh hidden from the start builds its shader at first sight,
  mid-flight); changing aircraft repaints three sheets (a quarter to half a second on a slow machine); the two
  older jets (`dl9`, `st44`) have no pilot, frame or moving surfaces yet.

## Added in round 5 (each part's own guide has the details)

- **The showroom and the look** (`src/jet.js`, LOOK): `game.jet.setStudio(on)` and `jet.studio` (the aircraft
  level and at rest between dark walls on a floor that reflects it; the hangar switches it); a missile on every
  rail (`src/aircraft/stores.js`, FOES: `STORE_KINDS`, `buildStore(kind)` gives `{ geo, length, radius }`),
  gone when fired and back when reloaded; damage on the skin and smoke from `game.combat.player.damage`; two
  painted sets kept on the graphics card (`KEEP`), a new one painted a little a frame on the title and in the
  hangar and at once when flying (`jet.paintNow()`).
- **The fight** (`src/combat.js`, `src/arsenal.js`, ARSENAL): news `'rail'` (index into `anchors.rails`, the
  kind fired) and `'rail:load'` (index); `combat.player.loaded[i]`. Friendly aircraft:
  `combat.spawnFriends(n, { aircraft, bearing, distance, height, hold })` (also `game.arsenal.spawnFriends`,
  `removeFriend`, `friends`), kept in `combat.friends` and never in `enemies`, each `friend: true` with `name`,
  `alive`, `pos`, `home`, `dist`, `on`, `sx`, `sy`; news `'friend:launch'`, `'friend:kill'` (the friend, the
  enemy), `'friend:home'`, `'friend:gone'`, `'friend:down'`. **A friend's kill also sends `'kill'` with
  `'friend'` as its second argument: it counts for a mission's jets left and is never the player's** (no pay,
  no record, no rank). A "Wingman" row in the pause menu (`?wingman=1`). `combat.gunFlash` (1 in a frame with
  a flash), `combat.gunWarm` (0 to 1).
- **The hangar** (`src/hangar.js`, `src/progress.js`, HANGAR): `progress.flownIn(id)`, `progress.seats`,
  `record.jets` (each aircraft's sorties, kills, time and bests), `PAY.firstFlight` and the news `'first-flight'`
  `{ id, name, pay }`, `'medal'` carries `pay`, `CAMPAIGN_PAY` and the news `'campaign:done'`, `trade(a, mine)`,
  `rounds(a, weapon)`, `game.hangar.lookCloser(on)`, `.closer`, `.view`, `lastSortie.first`.
- **Missions** (`src/missions.js`, MISSIONS): proving flights are flown: `game.missions.openProving(kind)`,
  `game.missions.prove()`, `game.missions.proving` (`{ courses, mine, flies, best }`), `.proved`, the news
  `'proving:end'` gains `faults` and `added`; every mission has a `kind` (`KINDS`); gates are
  `src/mission-gates.js`; the Chrome check `tools/missionprovetest.chrome.mjs` if present, and
  `tools/missionprovetest.node.mjs`.
- **Feel** (`src/flight.js`, `src/main.js`, `src/photo.js`, FEEL): the nose leads the stick
  (`tools/fluidtest.node.mjs`); `game.photo` (photo mode, `#photo-open`); `game.warm` (one frame that builds
  every shader before flying; `?nowarm=1`), `game.perf.top`; the comfort choice `data-comfort="shake"`; the
  speaker `wing` ("Ember Two") with a radio voice of its own; `hud.pane`, `hud.onGlass`, `rig.feel`, `rig.size`.
- **The kit and the shapes** (JETS, FOES): `petals()` in the kit, `slat` and `eyelid` in `foes-kit.js`; a mover
  may hang from a mover (`parent`); an anchor may ride one (`{ on, at }`); the first jet's anchors are `ANCHORS`
  in `src/jet-detail.js`; `buildRailMissileShape` in `src/enemy-shapes.js`.
- **For round 6** (stubs the lead put in place; see `docs/AIRCRAFT.md`): `gearFor(id, shape)` in
  `src/aircraft/gear.js`, `buildCockpit(id, model)` in `src/aircraft/cockpits.js`, read through the registry
  (`cockpitFor(id)`; gear arrives as movers on the input `gear` with `anchors.gear`).
- **Recorded in round 5** (all in `src/sounds.js`): Sundial `tryJet`, `campaignMedal`, `firstFlight`, `pGold`,
  `pDone`, `pLate`, `wDown`; the wingman (who `wing`) `wJoin`, `wFox`, `wKill`, `wHit`, `wBack`; effects `gate`,
  `gateFlat`, `gunHeavy` (0.3 s: two or three heavy rounds, to be repeated while the gun fires); six loops marked
  `loop: true`: `engineLoop`, `burnerLoop`, `engineSmallLoop`, `engineOldLoop`, `engineOutLoop`, `windLoop`.

## Added in round 6 (each part's own guide has the details)

- **Undercarriage** (`src/aircraft/gear.js`, JETS): `gearFor(id, shape)` is real for all nine: legs, oleos,
  wheels and doors as movers on the input `gear` (0 up, 1 down), materials `'gear'` and `'tyre'`, and
  `model.anchors.gear` (where each wheel meets the ground). Kit: `wheel`, `gearLeg`, `gearDoor`, `stow`, `rod`,
  `bar`, and `slat`, `eyelid` (the same as in `foes-kit.js`). `src/aircraft/gear-show.js` (gear down on a floor,
  for the viewer), `tools/geartest.node.mjs`. An aircraft may have 16,000 triangles and 4,000 more of gear.
- **Drawing it** (`src/jet.js`, `src/jet-mount.js`, LOOK): the input `gear` is 1 in the showroom and
  `flight.gear ?? 0` in flight (eased over 1.5 s); a mover driven only by `gear`, and what hangs from it, is
  not drawn at 0. In the showroom an aircraft stands on the floor on its tyres; `game.jet.floorY` is the
  floor's height in world metres while the showroom is on, `null` when it is off. Wingtip trails, lamps and
  rails follow a swinging wing (`anchorNow` every frame). Spray and a furrow low over open water
  (`game.jet.sprayOn`, `game.jet.wet`). `jet.tryGear` and `madeUpGear` are for tests only.
- **Cockpits** (`src/cockpit.js`, FEEL): `cockpit.fit(id, eye)` on the news `'airframe'` asks `cockpitFor(id)`
  and `game.setSeat` builds what it returns (tub, live screens on the quads given, dials with needles, the
  flight display on `glass.corners`, a gunsight ring when `glass` is `null`, a moving stick and throttle);
  `null` gives the first jet's inside as before. `madeUpSeat` is the worked example. **No aircraft has a
  cockpit of its own until round 7** (`src/aircraft/cockpits.js` is still the stub).
- **Sound** (`src/audio.js`, FEEL): the recorded loops lie under the made engine voice (inside, outside,
  burner, wind; two sources cross-fading; `game.sound.loopState()`); `tools/looptest.node.mjs`.
- **Display and menus** (FEEL): friends drawn by `src/hud.js` (`hud.drawsFriends`), `hud.sight`; the player's
  kill lines stay unsaid for a friend's kill; skies asked for ahead (`game.skiesAsked`, `?skywarm=1` off);
  photo mode has `#photo-lens` and `#photo-tilt`; the play test is two files (`play`, `play2`).
- **The hangar** (`src/hangar.js`, `src/progress.js`, `src/medals.js`, HANGAR): a shape is built only where the
  ring rests (`game.hangar.waiting`); fixed looks `game.hangar.lookFrom(name, snap)`, `.looks`, `.fixed`; a
  page for each aircraft `game.hangar.showPage(id)`, `.page`; `progress.proved(course, medal)`,
  `record.proving`, `oncePay(missions)`, `PROVING`, medals `proving-gold` and `proving-all`; a friend's kill
  pays and counts nothing.
- **The fight** (`src/combat.js`, `src/arsenal.js`, `src/ships.js`, ARSENAL): orders for a wingman:
  `combat.order('attack' | 'cover' | null)`, `game.arsenal.order`, `.ordered`, news `'order'` and
  `'order:done'`, the touch button `#order`; `spawnFriends(..., { after: 'ships' | 'sites' | 'jets' })`; an
  escort's guns turn to their target (`TURRETS`, `e.gunH`, `e.gunV`, `e.mark`); the gun's rate is counted in
  time (18 rounds a second at any frame rate); a `gun` of 1.5 or more plays `gunHeavy`.
- **Missions** (`src/missions.js`, MISSIONS): a phase's `friends` in `src/mission-data.js`,
  `game.missions.friends`; `'mission:end'` carries `friendKills` and its `kills` are the player's own; the
  medal table for the proving flights in `docs/MISSIONS.md`; Chrome check `missionfriend`.
- **Recorded in round 6** (all in `src/sounds.js`): Sundial `m5Sight`, `m7Alone`; the wingman `wAttack`,
  `wCover`; loops `engineSmallOutLoop`, `engineOldOutLoop`.

## Added in round 7 (each part's own guide has the details)

- **Cockpits** (`src/aircraft/cockpits.js`, FOES): `buildCockpit(id, model)` is real for all nine, each of its
  kind and age; only the Pennant has `glass: null`; `screens` may be `{}`; a cockpit also returns its `id`.
  `tools/cockpitstest.node.mjs`, `tools/seatviews.mjs` (viewer options for a view from each eye).
- **Undercarriage** (`src/aircraft/gear.js`, JETS): every leg folds inside the aircraft: a leg and its tyre ride
  a bush that rides a hinge pin (`parent` movers on one hinge), doors ride a hinge knuckle; doors open first
  and close last, all from the one input `gear`. The fold is searched for when `gearFor` runs.
- **The look** (`src/jet.js`, LOOK): see-through smoky gold canopy glass (`GLASS_TINT`); `game.jet.show(inputs |
  null)` poses the moving parts in the showroom; a landing lamp on the nose leg, lit while the gear is down;
  shapes follow `KEEP = 2` like the painted sheets (a third aircraft frees the oldest); the reflection carries
  its missiles.
- **Feel** (`src/takeoff.js`, `src/flight.js`, `src/main.js`, FEEL): `game.takeoff`: a take-off film before a
  flight (Settings row `#row-takeoff`, `?takeoff=1` and `?takeoff=0`, off when a test drives the page; `body.film`,
  `#film-skip`); `flight.gear` (1 on the runway, 0 in flight); `flight.floor`: 15 m over open water
  (`SEA_FLOOR`), 40 m over land and near ships (`flight.crowded`); `outsideLoopFor`; `tools/takeofflook.mjs`,
  `tools/takeofftest.node.mjs`, `tools/lowpasstest.node.mjs`.
- **The hangar** (`src/hangar.js`, `src/airframes.js`, HANGAR): the look `'wheels'`; looks aimed from each
  aircraft's anchors; `game.hangar.move(to)`, `.moves`, `.moved` and the button `#hg-move`; every airframe has
  `era: 'early' | 'classic' | 'modern'` (`ERAS`, `eraOf`); `tools/hangarlooktest.chrome.mjs`.
- **The fight** (`src/combat.js`, `src/arsenal.js`, ARSENAL): a gun round takes 10 x 15/18 so the damage a
  second is what it was; orders on Create (press, and again), keys B and N, the touch button:
  `game.arsenal.orderKeys`; a wingman holds its place and draws fire; news `'friend:break'` (friend, `'flak'` |
  `'missile'`) and `'friend:back'`; `combat.sendHome(friend | 'all', { quiet })`; `spawnFriends(..., { spread })`
  (160 m unless said); an escort's mounts have arcs; gun sites point before they fire.
- **Missions** (`src/missions.js`, MISSIONS): the course `range` (the three heavy aircraft's own);
  `game.missions.listFor(id)` (rows with `mine`, and `.proving`); `'mission:end'` gains `friendSunk` and
  `friendWrecks`; a phase's `friends.after` and `.spread`; `campaign.level` and "Fly it again on Hard";
  `tools/missionrangetest.node.mjs`.
- **Recorded in round 7** (all in `src/sounds.js`): Sundial `toClear`, `m4Pair`, `m4PairHome`; the wingman
  `wBreak`, `wFlak`; the effect `gearUp` (not wired yet).

## Added in round 8 (the last round: mends only)

- **Cockpits** (FOES, FEEL): the canopy bow is drawn once and thin (the outside frame is hidden from the seat, so
  a cockpit draws its own); the flight display is fitted to each head-up plate (`Hud.fit`, `hud.paneEye`); all
  three screens are drawn on the first frame (`Cockpit.fresh`); a floodlight lights the panel when the horizon
  is dim (`FLOOD_DAY`, `FLOOD_DARK`); a lever's grip may give `grip` (half its width), else `gripSize` decides.
- **Take-off** (FEEL, LOOK): `flight.gear` runs evenly from 1 to 0 over 2.5 s (`FILM.gearTime`, `Takeoff.onGear`)
  and the legs follow it (`GEAR_TRAVEL`, `jet.inputs.gearNow(g)`); `gearUp` plays; no film on Restart; the
  cockpit voice calls height by the floor in force (`lowCall`).
- **The look** (LOOK): the skin under the canopy glass is painted dark, the tint lets two thirds through, the
  canopy shows in the floor's reflection; the landing lamp is a glare outside the showroom (`uLand`).
- **Undercarriage** (JETS): the nine folds are numbers in `SETS` (`fold`), so a build does not search
  (`GEAR_SEARCH.always` searches again; `tools/jetstime.node.mjs` times a build).
- **The hangar** (HANGAR): the Wheels look shows every wheel; the showroom camera draws from nearer when low
  (`camera.near`); `provingWords`, `heavyNames` in `src/medals.js`; the row of looks beside the panel on a wide
  screen is off (`WIDE_ROW`).
- **The fight** (ARSENAL): orders on the touchpad's click (button 17) as well as Create; a press within 0.6 s
  of an order gives none; `orderKeys` words changed; a friend sent home whole says nothing and is not marked
  "(HIT)".
- **Missions** (MISSIONS): `'proving:end'` gains `level` and `unranked` (the range gives a medal on Normal
  only); an enemy marked `plain` is drawn with a box and no name; `io.friendsHome(quiet)`; a notice waits while
  a proving flight's opening words are up; Chrome check `missionsee`.

## Added in round 9 (Dec 25; each part's own guide has the details)

- **Fair missiles** (ARSENAL, `docs/ARSENAL.md`): one lock and one budget for jets, ships, sites and the fortress.
  Everything that shoots a missile at the player asks `combat._ask(...)` first. Numbers per level: `FAIR` in
  `src/weapon-data.js` (`combat.fair`). `combat.threat` is who is locking on now, or null. `src/warning.js` shows it.
  News: `threat`, `noFlares`, `flareBack`. Flares come back one at a time.
- **The afterburner** (LOOK, `docs/LOOK.md`): `src/plume.js`, `ENGINES` (four kinds) and `buildPlume`, also used for
  enemies and friends (`combat.setPlume`, `game.buildPlume`). Glass: `COATS` in `src/jet.js`. `jet.day.value` (x sun,
  y sky): how much light the paint gives back in this sky. `uHeat` in the last pass: the air shaking behind the pipes.
- **Canopies and pipes** (JETS, `docs/MODELS-PLAYER.md`): made with `K.hood` and `K.canopy` in `src/airframe-kit.js`
  (`bubble`, `wellOf`, `hoop` are gone). `tools/canopytest.node.mjs` guards the glass against bends.
- **Speed** (SMOOTH, `docs/SPEED.md`): `src/governor.js` changes the picture's cost in nine steps; `game.pace`,
  `game.shade`, `world.setCost`, `world.backdrop`. Settings: Picture (Auto, Best, Smooth) and "Show frame rate".
- **Weather and towns** (WORLD, `docs/SCENERY.md`): `setSky('storm')`; `game.scenery.rain` (0 to 1), `.gust`
  `{ k, x, z }`, `.towns`; news `lightning` `{ distance, delay, x, y, z, bolt }`, `thunder` `{ distance }`; `world.setFlash`.
  Files `src/storm.js`, `src/town.js`, `src/trees.js`.
- **Missions 8 and 9** (MISSIONS, `docs/MISSIONS.md`): `src/mission-convoy.js`, `src/mission-low.js`; `game.missions.convoy`,
  `.watch`; a friend flown by the mission has `f.pilot` (combat.js then leaves its flying alone). `mission:end` also
  carries `tries resumed across wards seen`; `proving:end` no longer has `unranked`. Checkpoints in missions 4 to 9.
- **The Nightwharf** (FOES, `docs/MODELS-ENEMY.md`): a flying fortress, `src/fortress.js`, `fortress-shape.js`,
  `fortress-look.js`; `combat.spawnFortress({ x, y, z, heading, route, loop, speed, calm, drones, radio })`,
  `combat.fortress.dist`; news `fortress:arrive`, `fortress:part`, `fortress:phase`, `fortress:down`. Its parts sit in
  `combat.enemies` with `e.fort` set. Friends close up: `src/friend-shape.js`; enemies' skin: `src/foe-look.js`.
- **Music** (`src/audio.js`): scenes 'boss', 'storm', 'low' beside 'fight', or `setMood('boss' | 'storm' | 'low' | null)` for
  whoever would rather not touch the scene (whoever sets it sets it back); 'brief' has its own track;
  `sting('takeoff')`, and `endSting()` fades a sting. New effects: `thunderNear thunderFar bigBoom missilePass hullGroan
  fortressFall`, and three loops not wired in yet: `rainLoop stormLoop fortressLoop`.

## Added in round 10 (Dec 25; each part's own guide has the details)

- **Cockpits** (FOES, `docs/AIRCRAFT.md`): shapes in `src/aircraft/cockpits.js`, every corner with a `kind` (`KIND`: paint 0,
  coaming 1, metal 2, rubber 3, glass 4, cloth 5, screen 6, lamp 7); their materials, screens and canopy glass from the
  seat in `src/cockpit-look.js` (LOOK). The stick and throttle bring their own shape (`stick.geometry`), with hands.
- **New enemies** (ARSENAL and FOES, `docs/ARSENAL.md`): `combat.spawn(1, { kind: 'jammer' })` (`combat.jammer` while it lives) and
  `'gunship'` (`goal`, `hunt`); the friendly `spawnFriends(n, { aircraft: 'transport' })`. How fighters move: `src/pilots.js`. New special
  weapons Millstone and Noonfire (`src/new-weapons.js`). `combat.groundBlast`. News: `jam`, `enemyMove`, `armoured`, `bomb`, `beam`,
  `beam:through`, `gunship:hit`.
- **Pilots** (JETS): `src/pilot-suit.js`; the head turns to the chosen enemy.
- **Mission 10 and the daily sortie** (MISSIONS, `docs/MISSIONS.md`): `src/mission-fortress.js`, `src/mission-daily.js`; `game.missions.hunt`,
  `.daily`; `daily` on `mission:end`; store key `daily`; `e.bright` (can be locked through cloud). The fortress' `send()` takes `opens` and
  `dive`. A phase may ask for music with `mood` ('boss', 'home', ...).
- **Quicker, smoother** (SMOOTH, `docs/SPEED.md`, `docs/FEEL.md`): three.js is our own copy in `lib/`; `node tools/preload.mjs` writes the list of
  scripts in `index.html` (**run it after adding a file to `src/`**, the lead does it at a merge); `src/ahead.js` and `game.ahead` build shapes before
  they are needed, in slices; `flight.gust`; `rig.pass`; `game.saveEverything`.
- **Cleftmoor** (WORLD, `docs/SCENERY.md`): an island with a gorge at (51500, 46000): `game.scenery.gorge` (91 points `{ x, z, width, floor, heading }`, with
  `.arms`, `.arches`, `.falls`); `flight.walls` holds the jet off sheer rock. Clouds drift: whoever reads `uWeather` takes off `uDrift.xy`.
- **Music**: `home-firstlight` (mood 'home'). Effects: `beamStart`, `bombDrop`.

## Added in round 11 (Dec 25; each part's own guide has the details)

- **Fifteen owners**: SMOOTH, HUD, REPLAY, SOUND, HANGAR, JETS, DETAIL, LOOK, LIGHT, SKY, WORLD, ARSENAL, PILOTS, FOES, MISSIONS.
- **Rock** (`src/scrape.js`, gorge only): `flight.rub`, `flight.rocky` (walls near: the fight's own ground rule leaves them alone), `flight.elbow` (room a wing
  needs), `flight.carry`. Damage by rock has the reason 'rock'. **Gun help** close up: `src/aim.js` (`AIM.share` by level). `flight.vector` (thrust that steers) and `fly.vector` in an airframe's numbers.
- **Display** (`docs/HUD.md`): `hud.word(text, pos, kind)` puts a word at a spot in the world (`src/spots.js`), `hud.room` / `hud.claim` say what part of the picture is taken,
  `hud.radar.range` (the reach now), `hud.boss` (a big enemy's bar), the big map (`src/bigmap.js`, `controls.on.map`).
- **Replay** (`docs/REPLAY.md`): `src/tape.js` records, `src/replay.js` plays (`game.replay`), `src/killcam.js` (`game.killcam`, a setting, off). Anything new the fight draws needs a line in tape and replay to show there.
- **Sound** (`docs/SOUND.md`): `sound.voicesAre` ('full', 'less', 'off'), `play(name, { of, due, dry })` (`of`: a thing in the world it comes from), chatter (`src/chatter.js`, lines in `chatter-lines.js`),
  moods 'duel', 'home', 'low', 'boss', 'storm'. `game.scenery.falls` (0 to 1) drives the waterfall.
- **Career** (`src/progress-career.js`): grades; `game.progress.give('paint', id)`, `give('jet', id)`; `prize` on an airframe (the VT-70 Wolfsbane, `clear-nightwharf`), `forSale(a)`, `prizeOf(medal)`. Settings from the title are in `src/hangar-settings.js`.
- **Paint shop** (`docs/LOOK.md`): `src/paint-own.js` (designs, `paintFor(id, aircraft)`), `paint-patterns.js`, `paint-shop.js` (live painting). A scheme with `won` cannot be bought.
- **Aircraft**: `stages` build a shape part by part; `Inputs.bay` (0 to 1) opens weapon bays, `bays` and `riding[i].leave` say where a missile leaves; `flight.bay`. Wheel wells are cut into the skin. Up to 32,000 triangles for the player's own, 2,500 for a friend.
- **Picture**: `src/grade.js` holds one grade per sky (a sky with none gets the plain one). Skies now: dawn, noon, dusk, night, overcast, storm, mist, rainbow. `game.scenery.changeSky(name, seconds)` turns the weather in flight; `scenery.wet` (glass and skin), `scenery.rain`.
- **World**: `heightAt(x, z, y)` knows arches when given a height; `combat.archNear`, `combat.arch`; `src/ground.js`, `life.js`, `crags.js`.
- **Fight**: news `eject`, `rock`, `friend:engage`, `ace:phase`, `ace:flares`, `ace:down`, `ace:den`, `route:end`, `hideout:down`; `gunhit` also says what was hit. `combat.chutes`; every craft is a `class Craft` (new fields go in its constructor).
  `combat.spawnAce({...})` (duels, `src/duels.js`), `route: 'gorge'` (`src/routes.js`), `combat.ledges()`; `combat.spawnHideout({...})` and `spawnCruiser({...})`, each with `ahead()` to build it before it is needed.
- **Missions**: rivals (`src/mission-rivals.js`, ids `rival-...`), Needle's Eye (`src/mission-needle.js`), the daily card.
- **Pictures without a browser or its queue**: `tools/softview.mjs` (aircraft), `shapeview.mjs` (any vertex-coloured shape), `sceneryview.mjs` (sea, land), `skysoft.mjs` (sky, clouds), `hudlook.mjs` (display), `gradelab.mjs` (the final picture); `mixlab.mjs` for sound;
  `glsltest.node.mjs` compiles every shader.

## Added in round 12 (Dec 25; each part's own guide has the details)

- **Flight school** (`src/school.js`, `school-card.js`): `game.school`, `mode: 'school'`; kills there pay nothing. `hud.size` / `setSize()` (Normal, Large), `hud.partShapes`, marks of the great ships' parts (`src/marks.js`).
- **Landing** (`src/landing.js`): `game.landing.offer({ why, onDone })` (`why: 'mission'` or 'wave'); `flight.gear`, `flight.wheels`, news `landing:wheels`; marks up to 150 points.
- **Sound**: `src/sound-store.js` holds at most 36 MB decoded (the rest is fetched and decoded when wanted: `sound.expect(missionOrPack)` ahead of need; `offlineList()` says what to keep offline). Six sorts of engine (`ENGINES`).
- **Record**: `src/progress-keep.js` (`keepRecord()`) needs neither hangar nor drawing code; `src/hangar-record.js` is the logbook. The title comes up before missions and hangar are set up; a press meanwhile is kept and carried out.
- **Memory** (`docs/SPEED.md`): one aircraft's sheets in flight, two in the hangar; `tools/growtest.node.mjs`, `memtest.chrome.mjs`, `worstfight.node.mjs`.
- **Damage one sees**: `Inputs.hurt` stages (20, 48, 74 of 100), `HURT_SPOTS[id]` in `src/aircraft/hurt-spots.js` (made by `tools/hurtspots.mjs`: again if a shape changes), soot in the paint (`src/jet-hurt.js`), kill marks (`src/jet-tally.js`: a new great ship needs its id in `BIG`), drop tanks (`src/aircraft/tanks.js`).
- **Shapes**: `src/aircraft/boattail.js` closes the body between two pipes.
- **Light** (`src/moment.js`): a blast, a motor, the burner and lightning light what is near; blasts are found by their 'glare' puff (size over 24).
- **Weather**: `changeSky(name, seconds)` brings a front (`src/sky-front.js`); `prepareSky(name, true)` at the briefing for a sky you will turn to; time passes (`src/sky-hours.js`; empty `LATE` to switch it off); shreds of cloud (`src/cloud-wake.js`).
- **The cold north** (`src/north.js`, `north-built.js`, `places.js`): `game.scenery.north` = `{ mouth, head, sound, glacier, town, station, ledges }`, islands of kind 'north' are `lazy`: made when somebody comes near.
- **Ends** (`src/ends.js`, `scars.js`, `hits-surface.js`): six ways an aircraft goes down, what stays on sea and land; missiles are a `class Missile` (new fields go in its constructor).
- **Pilots**: hurt jets fly hurt (`src/wounded.js`; `leaves: true` lets one go home), pairs (`combat.spawnPair`, `src/pairs.js`), clouds and sun (`src/cover.js`). News: `enemy:home`, `enemy:cover`, `enemy:spite`, `enemy:sun`, `driven`, `pair:hunt`, `pair:swap`, `pair:alone`, `ace:answer`.
- **Foes**: `combat.spawnSubmarine({ target, salvos, after, radio })`, `spawnWinged`, `spawnHelis`; kinds 'winged', 'heli', 'lifter'; news `sub:up`, `sub:fire`, `sub:dive`, `sub:down`, `winged:near`, `winged:hit`, `winged:down`; searchlights matter (`src/searchlight.js`).
- **Missions**: Long Arms (`src/mission-longarms.js`), Heavy Weather (`src/mission-ironwake.js`); nine rows at most in a debrief.

## Added in round 13 (Dec 25; each part's own guide has the details)

- **The carrier Morrow** (`src/carrier.js`, `carrier-shape.js`; close to: `carrier-deck.js`, `carrier-crew.js`, `docs/DECK.md`): `game.carrier.place({ x, z, heading, speed })`, `.on`, `.pos`, `.deckAt(x, z)`, `.close.shake`. `game.takeoff.from = 'carrier'` (the next flight only), `game.landing.offer({ at: 'carrier' })`; `flight.hook`, `Inputs.hook`, `Inputs.squat`; the numbers are in `src/deck.js`.
- **The airfield close to** (`docs/SCENERY.md`): the ground `src/base-ground.js` (photographs in `art/`, wet, the jet's own light), lamps and grass `base-lamps.js`, what stands `base-near.js`, `base-yard*.js`, who moves `base-crew.js`, `base-crew-mesh.js`, the country round it `around.js`. Look at any of it with `node tools/fieldeye.mjs`, at the take-off film with `tools/filmlook.mjs`, at a landing with `tools/fieldlook.mjs`.
- **Light on the ground** (`src/ground-shade.js`): one sheet with the jet's true shadow and lamps over runway and deck; `jet.floorUnder`. The grade opens over runway, deck and snow (`src/grade.js`: `low`, `snow`, `facing`). The sun in the lens: `Post.sunAt`.
- **Hard Frost** (`src/mission-hardfrost.js`), the northern mission; the station `combat.spawnStation` (`src/hideout-station.js`); a lost mission offers Easy.
- **Fair guns** (`src/gunfire.js`): walked on first, no spell takes more than about 40 of 100; news `guns:open`, `friend:hurt`, `friend:help`, `friend:thanks`, `engine:out`. The audit is `/tools/fair*`.
- **Display**: `hud.glare`, `hud.lit` (how bright it is behind), `hud.plates`, `hud.give`, `hud.faint` (`src/glare.js`, `src/plates.js`); `AMBER` lives in `glare.js`.
- **Sky**: northern lights (`src/aurora.js`), snow near Hoarfell in storm and overcast, fronts for every pair of skies; `uHazeB`, `uShadeLow` are shared uniforms: use them, not numbers of your own.
- **Smoothness**: `world.spare` (0 to 3, `src/governor.js`): whoever draws small things draws fewer at each step. The offline copy keeps 14 MB of sound first, then 9, then each track once heard.
- **Sound**: `game.sound.places` (`src/place-sound.js`; `places.from(name, pos, { gone })`), `src/conductor.js` and `music-map.js` (after new music: `node tools/musicmap.mjs write`).
- **Hangar**: `hoodUp` and the parts' buttons; which aircraft suit a mission: `src/hangar-suits.js`. `game.missions.direct`: the briefing goes back to the title.
- **Paint**: `jet.flown` (salt, oil, frost: `src/jet-worn.js`), `sootOf` (soot on others), `jet.hurtSide`.

## Mended in round 24 (Dec 27, eleven in the morning)

- **The way made for an enemy** is small now (1.8 m, never from side to side; `WAY` in `src/flight.js`), nothing of it from the seat.
- **After mission 10** the page says "Act one complete" and leads on; the goodbye is kept for the fifteenth (`showEnd` in `src/missions.js`).
- **The voice stops** when a briefing is left; the launch from the table takes 0.78 s. Free flight's last page leaves the whole right side to the table.
- **Old Seven** goes up and over whoever hunts him (`style` of a rival). Live tracers are cleared between flights.
- **Landing**: the nose comes up only as far as each aircraft's tail has room (`tailRoom` in `src/aircraft/index.js`).
- New checks: `missionleave` (every mission broken off five ways), `tableleavewhole.mjs`, `menuwalk` (every page by controller alone), `foesagaintest`, `jumble`, `waydoubt`, `holding`, `swupdate`.
- In a check, a browser started by puppeteer is a session of its own: priority given to the shell does not reach it.

## Added in the evening of Dec 27

- **Everything open by a code**: five taps on the game's name on the main menu bring a small box (`src/open-all.js`, fetched at the fourth tap). `game.progress.openAll(true, weaponIds)` gives every aircraft, paint, weapon and upgrade and keeps what was his own beside it (`record.open`); `openAll(false)` puts it back. Missions, extras and rivals ask `game.progress.open` (`listFor` in `src/missions.js`). Medals go by what is truly his. Only the code's fingerprint is in the source: to change the code, change `PRINT`.
- **The flying's music** is 2 dB louder and no longer muffled when nobody is near (`HEAT`, `STEP`, `ENGINE` in `src/audio.js`).

## Added in round 27 (Dec 27, half past seven)

- Black coats keep their black: `ink` in a sky's line of `src/grade.js` (0 to 1: how much of the film of sky light a near-black paint is spared).
- The storm has one bright gap at the horizon toward the sun: `gapAt` in `src/atmosphere.js`, `gap` in `src/sky.js`.
- A closed air brake opens on a box with frames (`src/aircraft/duct-look.js`); a rim of the skin keeps its own normal (turned to the eye it was a line of black dots).
- Pages melt into one another (`src/menu-pages.js`): one half-size picture of the old page at the press. The title and the main menu frame the aircraft whole (`src/hangar-visit.js`). `tools/pagefilm.chrome.mjs` films every crossing.
- `tools/edgereal.mjs` finds lone dark dots in the real picture and names the piece they lie on.

## Added in round 26 (Dec 27, half past five)

- `src/aircraft/pipe-look.js`: what the engines' pipes, petals and the plates round them look like, read by `withPetals` in `src/jet.js`.
- Woods are patches of thirty photographed trees (`art/trees-4.webp`, baked by `tools/bakestands.py`); the turf is `art/soil-2.webp` (`tools/bakesoil.py`). Single trees only near by (`src/around.js`).
- The flight display has one hand for every word and line (`wordAt`, `lineOf` in `src/hud.js`): draw with these, nothing under 11 points.
- On the table the island rises as a net of lines and fills in (`src/briefing-ground.js`).
- `tools/killreal.chrome.mjs` draws six frames before a picture; `lookreal`, `landreal`, `killreal` know `DPR=`: judge at 2 or 3.

## Added in round 25 (Dec 27, three in the afternoon)

- `src/aircraft/seat-show.js` (the empty seat under the glass, three kinds by age), `src/aircraft/footwell.js` (what lies under the pilot's feet: heel plates, pedals, looms). Both are built with the cockpit; nothing to call.
- `src/jet-pics.js` and `art/jets-3.webp`: the forty-four small photographs of the aircraft in the lists. Written by `tools/jetpics.chrome.mjs`: take them again when paint or the hall's light change (a NEW name, and into `ART` in `src/shell.js`).
- `fillScreen()` in `src/shell.js`: on an iPhone held upright and installed the page is laid out a status bar short; this gives it the full height (`html.tall`).
- The hall's floor shows the aircraft as a small picture of its own (`_twin` in `src/jet.js`), drawn only while the hall is open.
- Checks new: `tallpage.chrome`, `fillscreentest`, `hallhourtest`; `tools/facing.mjs` finds sheets that face away from the pilot.

## Added in round 23 (Dec 27, ten in the morning)

- **Nightwharf is struck by lightning** (`src/mission-struck.js`, `storm.strikeOn(x, y, z)`, `fortress.dark`, `fortress.aloft`; sound `strikeNear`); two of Drover's come up on the way home.
- **The radio speaks half as much** (`src/audio.js`, `ROOM_FOR`): what he must know always, what is fun only while there has been little talk. In a check say a line that is always said ('warn').
- **The jet makes way** for an enemy it covers (`rig.quarry`, a place or null; `WAY` in `src/flight.js`); the stick counts a moment ahead (`ahead()` in `src/controls.js`).
- **The table** begins near what is named first; the launch turns its ground into land and water under the sky of the flight to come (`src/briefing-sky.js`); free flight's last page is told on it.
- **A mission's sky is laid out behind its briefing** (`scenery.layAhead`), and so is any change of sky: it begins a second or two after it was asked for (`tools/skysceneryrun.node.mjs`).
- **Errors are kept on his phone** (`src/error-book.js`, `game.errors.note(what, error)`; a line under Picture in the pause menu while there is one; `node tools/where.mjs MY7Q 3:188213` names the source). `src/phone.js`: what an iPhone does otherwise. `game.hid`, `sound.rouse`, `sound.onInterrupted`.
- **Nothing of a flight moves until its shaders are there** (`body.holding`, up to 6 s in a check): wait for it before looking at the display.

## Added in round 22 (Dec 27, half past seven)

- **The near miss** (`src/shave.js`; news `shave`: metres, 'flare' or 'pull', the missile; time goes by `game.shave.slow`). `call` has the kinds lift, swarm, skim, crossing too.
- **Moments of the first act** (`src/mission-moments.js`), rivals' tricks (`src/mission-tricks.js`); whatever a mission sends within half a second comes together.
- **The launch falls into the table** (`src/briefing-dive.js` wraps `pages.launch`; `#dive`), a duel has a card of its own (`#gc-duel`). The debrief tells the fight, a duel's and the day's too.
- **What was won** has one page before the main menu (`src/menu-honours.js`, `game.menus.honours.off = true` in a check); medals are drawn (`src/medal-art.js`); large photographs `art/pic2-<name>.webp` (`src/menu-pics.js`).
- **Pools into the scene at the title or on `'ahead'`**, not at their first shot: `src/warm-bits.js` (`game.bits`) draws every thing once ahead, two kinds a frame.
- **Enemies'** bodies with an edge (`src/enemy-shapes.js`), men and smoke on ships; **aircraft** with real mouths for the air (`src/aircraft/boxmouth.js`); a viaduct (`src/viaduct.js`).

## Added in round 21 (Dec 27, five in the morning)

- **The page starts nine joined files** (`game/`, written by `node tools/preload.mjs join`: the lead, last of all after a merge); localhost and `?src=1` start the sources; `?joined=1` the joined ones on localhost. The list of scripts and the import map live in `src/sources.js` (`node tools/preload.mjs` writes it when a script is added). Pictures from `import.meta.url` only as `'../art/...'` from `src/` itself.
- **Calls** (`src/calls.js`, docs/CALLS.md): free flight's tasks between waves, the growing bonus; `&calls=0` in a check that holds the waves off. News: `call` (kind; on two met done lost gone low), `bonus`, `ride`, `ride:end`, `cloud:in`, `cloud:out`; `hud.tight`; `free-best` in the store.
- **The skimmer** (`src/skimmer.js`; kind `skimmer`; `combat.spawnSkimmer({ x, z, goal, hold })`), in free flight's waves 5, 11, 17 and in the extra *White Water*.
- **The debrief is told on the table** (`src/briefing-tale.js`, `table.reviews`, `table.telling`; the kept `ways`).
- **Aircraft**: wings bend and surfaces are flown by a computer (`src/jet-flex.js`); the cockpit seen from outside is real (`src/aircraft/tub-look.js`).
- **A sky more**: `front` (`src/sky-front.js`). **Land**: a harbour (`src/harbour.js`; `scenery.harbour.power(false)`), shadows of the woods. **The hall** has a low sun (`src/hangar-room-sun.js`).
- **Free flight ends on a page of its own** (`src/menu-after.js`).

## Added in round 20 (Dec 27, before dawn)

- **Act two**: `src/mission-act2.js` (ACT_TWO, missions 11 to 15), each with a file of its own (`mission-{swell,light,follow,raid,last}.js`); `game.missions.campaign.two`; docs/MISSIONS.md "Act two". Moods `dawn`, `mist`, `last` have their music; the main menu has its own once `sound.entered()` has been called.
- **The table** has a guide of its own, docs/TABLE.md: rivals and the daily sortie are on it too; the debrief over it is built and off (`game.table.reviews`).
- **Menus**: pages in `src/menu-pages.js` (pilot, settings, pause, debrief), what is new said by `tell`; docs/MENUS.md. A new opaque page goes into `pages` in `src/main.js`: nothing is drawn behind it.
- **Combat**: the snap turn (`SNAP` in flight.js, `flight.snap`, `flight.snaps`), riding the missile (`RIDE` in killcam.js). News: `snap`, `snap:past`, `snap:seen`, `chain`, `goneby`, `enemy:rattled`, `enemy:last`, `friend:roll`. `combat.player.run`: the longest run of a flight.
- **The burst** is 49 baked pictures of burning fuel (`art/burst.webp`, `burst-heat.webp`; docs/FIRE.md); `explode` lights what is round it.
- **Land**: photographed trees (`art/trees-4.webp`), outcrops as shapes (`src/crags.js`; `CLEAR` keeps them off targets).
- **The hall** stands open to the evening (`src/hangar-room*.js`, grade `hall`, no `meter`).
- **The start**: scripts have addresses that say what is in them (`node tools/preload.mjs` writes them, last of all after a merge); `src/sky-env.js` `ready()`.

## Added in round 19 (Dec 26, the last of the night)

- **Clouds** lean down the wind (`cloudAt` too); dusk, dawn, rainbow and night have families like noon; the high wisps are drawn strand by strand (`src/sky-wisps.js`). **Inside a cloud** aircraft and cockpit are lit from all sides (`CLOUD_SKIN`, `CLOUD_SEAT` in `src/jet.js`: they read `vSeatAt`, `sN` and `sMirror` of `src/cockpit-look.js`).
- **The carrier's escorts** are ships of their own (`src/carrier-escort.js`); rain wets the deck, spray comes over the bow in a gale; gulls astern.
- **Fire** keeps its orange through the tone curve (the line before `color = into * color` in `tonemap()`); columns hide what is behind them (`src/smoke-cover.js`).
- **Enemies**: aces' and friends' wrecks wear their own coats; the great cruiser and the submarine are in the replay (`src/great-tape.js`).
- **Land**: trees come in one by one, burns are narrow dark water with bridges; a small rough stand-in until the rock's picture is there. `tools/landfilm.mjs` finds what shimmers in low flight, `tools/seamotion.mjs` the sea's flicker.
- **Aircraft**: launch rails with a section, pylons that swell into the wing, a drop tank with its own paint, mirrors that show each aircraft's own back.
- **Speed**: "Fly" pressed at once waits for nothing the title had left over; `tools/evening.node.mjs` plays an evening (missions lost, aircraft changed), `tools/lastlook.chrome.mjs` looks at the whole game in one browser run.

## Added in round 18 (Dec 26, before dawn)

- **Cockpits** (`src/cockpit-look.js`, `docs/SEAT.md`): lit by what each thing is made of, all twenty; the artificial horizon is worked out on the chip. `tools/seatlab.mjs` draws the real cockpit without a browser (`glrecord.mjs`, `glreplay.py` under it work for any part); `tools/seatlook.mjs` the real page.
- **The last pass** (`FINAL_FRAG` in `src/shaders.js`): sharpening never goes beyond a point's neighbours (no black specks); only true edges are smoothed far along; the sun is a soft glow, a star only when it is bare; grain in the dark. `tools/skymeter.mjs` measures every sky.
- **Coats have two finishes**: the second travels in the colour sheet's alpha (`m` in `src/paint-coats.js`); under 0.42 it is a hole from the pilot's seat, and the painter's pen must never be left as an eraser (`lookcoatstest`).
- **Smoke over fires is one body** (`src/smoke-body.js`, `src/boil-picture.js`, `art/boil.webp`).
- **Clouds**: noon's heaps in families, rolls under storm and overcast, swells on the mist (`src/sky-clouds.js`). **Sea**: soft glitter, breakers along the shore, a lagoon with a floor, calm harbours.
- **Towns** laid out anew (`src/town-plan.js`), Farwatch anew (`src/north-built.js`). **Land**: tracks, sheep, woods as stands of trees.
- **Enemies** shade themselves (`src/foe-shade.js`); the eight aces have coats of their own (`src/foe-coats.js`); tracks and trodden ground at the sites (`src/site-ground.js`); a sinking cargo ship spills boxes (`src/spill.js`).
- **Vehicles** at the airfield have windows, drivers and dirt (`src/base-ride-look.js`). **Aircraft**: wheel wells, intakes, missiles from close by (`src/aircraft/well-look.js`, `duct-look.js`, `store-look.js`).
- **Speed**: 10 to 22 % less work a point than round 17 (`docs/SPEED.md`); `tools/holds.node.mjs` counts what the game keeps in memory.

## Added in round 17 (Dec 26, one in the morning)

- **Factory coats**: every aircraft has a paint of its own (`src/paint-coats.js`, `COATS`, id `grey`); `plain` is the old grey, free, for all. `docs/LOOK.md`; `tools/skinview.mjs`, `coatsheet`.
- **The title** stands the aircraft he flies at one of nineteen places and hours (`src/hangar-visit.js`; `?visit=1` to `6`; off when a test drives the page). An aircraft just won gets the hall to itself while the lamps strike. `tools/hangarseen.chrome.mjs` photographs both.
- **The whole game runs in plain Node**: `node tools/wholegame.node.mjs` (20 s): fails when a shader is built in flight, when a shader reads more than an iPhone's 16 pictures, when anything throws. Pictures are unpacked a strip a frame (`src/picture-slices.js`) and what comes next is made ready behind the title (`src/send-ahead.js`). `docs/SPEED.md`.
- **The carrier** has a knife of a bow (`water` in `src/carrier-shape.js`, the same line in `src/carrier-wake.js`), wings that open, a tow, a helicopter; `tools/decksheet.chrome.mjs`.
- **Foam** is one baked picture for sea, wakes and shore (`src/foam.js`, `art/foam-2.webp`). **Weather**: showers under noon, scud, squalls (`squallPlaces`, `rainPlaces` in `src/storm.js`), a ring of light round the aircraft's shadow on cloud (`src/glory.js`).
- **Fires light what is round them** (`src/fire-light.js`); smoke columns that stand for minutes (`src/columns.js`), worked out from the clock alone.
- **Ground sites, great ships, wrecks**: parts that break off are parts of that thing; holes stay where he hit.
- **Land**: `art/crag.webp`, burns (`art/brook-*.webp`), one cloud shade for land and sea (`CLOUD_SUN` in `src/land-worn.js`). Villages on four islands (`src/town-villages.js`).
- **Pictures**: `tools/lookreal.mjs` can stand anywhere (`put: [x, metres up, z, heading, pitch, bank]`).

## Added in round 16 (Dec 25, late evening)

- **The Slipjib (`sj50`) and the Halyard (`bx27`) are new designs** (the owner did not like the slanted wing and the box wing): `src/aircraft/sj50-body.js`, `bx27-body.js`.
- **Hinge lines are paint** (`paint.gaps` in a shape, drawn by `src/jet-paint.js`); control surfaces close their own gap. Wings fold on the deck (`fold`: lb09, gw34). Each aircraft has marks of its own (`src/paint-marks.js`).
- **Corner shade** on the player's aircraft from its own shape (`src/nooks.js`). Lamps throw pools on the skin (`src/skin-glow.js`).
- **The hangar** is a real hall (`src/hangar-room*.js`; its light is baked: run `node tools/hangarbake.mjs` after changing the shape; `tools/hallview.mjs` draws it without a browser).
- **Smoke and fire** come from one baked picture (`src/smoke-picture.js`, `art/smoke.webp`, `docs/FIRE.md`; `tools/firelab.mjs` draws without a browser).
- **Enemies, ships and sites** wear `src/foe-paint.js` and `foe-worn.js`; two of the new aircraft fly for the other side in free flight. `tools/foereal.chrome.mjs`, `foeeye.mjs`.
- **Towns** are planned streets (`src/town-*.js`); far lamps in `src/town-lamps.js`. **Land**: relief on all five large islands, rock with its own slopes (`art/rock.webp`), a close ring of tussocks and stones (`src/trees.js`).
- **Sea**: what stands in it is mirrored and shades it (`src/sea-light.js`). **Sky**: clouds on the ridges (`src/sky-caps.js`), blue noise (`src/sky-grain.js`).
- **Loading**: great enemies, parked aircraft and hideouts come once the title is up (`src/behind.js`); shaders are ordered ahead (`?noorder=1`: not). A new lamp must be in the scene from the start or every shader is built twice (`tools/lightcounttest.node.mjs`).
- **Pictures in `art/`** are kept for good by phones: a changed one needs a new name, in `ART` (`src/shell.js`).

## Added in round 15 (Dec 25, evening)

- **Ten more aircraft**, each won with a medal, never bought: `lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90` (`src/airframe-<id>.js`, `src/aircraft/<id>.js`, `src/aircraft/fit-<id>.js`; `docs/AIRCRAFT.md`, "The second ten"). Tools and shape tests take an id (`tools/ids.mjs`). An airframe may name its own proving course (`course`).
- **Shapes are fetched when they are wanted** (`src/aircraft/shapes.js`, `shapes.json`, written by `tools/preload.mjs`): `buildAircraft(id)` cannot wait; ask `shapeHere(id)` or `await wantShape(id)` first.
- **Drives** `turn` (propfans: `src/aircraft/rings.js`), `sweepAt`, `fold`; `anchors.flameless`, `slots`, `mist`, `flameWide`, `flameFlat`.
- **Paint** knows materials: `paint.finish`, `zones`, `vents`, `wings`, `radome` (`docs/LOOK.md`); `tools/paintsvg.mjs` paints without a browser.
- **One air** for everything (`src/air.js`: `airShare`, `airLeft`, `airColor`; `airtest` fails if anybody has a haze of its own). The camera opens and closes slowly (`meter` in `src/grade.js`). The tone curve comes from a table (`src/tone-table.js`).
- **The sea**: `src/ocean-waves.js` (waves added up once at the start), `src/shore.js` (sea bed, surf). **Clouds** have new shapes; the blending pass remembers sharply (its clearness may never pass 1).
- **Land**: Harrow is worn by water (`src/land-worn.js`, baked by `tools/bakeland.mjs`); photographs `art/land-*.webp`, `art/soil-2.webp`.
- **Hangar**: `src/hangar-prizes.js` (what is won, how far), `src/hangar-outlines.js` (run `node tools/hangaroutlines.mjs write` after a shape changes); `data-strip` in `src/padnav.js`: left and right run along it.
- **Settings, "Show frame rate"**: pause shows e.g. `98.6% on time, step 1, 1688x780`. `tools/pixelcost.mjs` counts what a shader costs.

## Added in round 14 (Dec 25, the last of that run)

- **Two take-off films** that take turns (`src/takeoff.js`; `tools/filmlook.mjs` shows both under any sky, `filmviews.mjs` without a browser). A landing's words stand over the runway's end; nothing of the display stays on a film (`index.html`, tests `filmstest`, `signlook.chrome`).
- **Touch-down** (`src/aircraft/touch.js`): `jet.touch`; inputs `bar`, `press`, `dip`, `spin`; `flight.bar` is the launch bar's own. Legs, wheels and wells are painted by `src/gear-look.js`: a new piece needs `tag`, `tagTube` or `tagWheel`.
- **Clouds from the ground** are drawn finer while the camera is slow (`World._still`).
- **The airfield's people** come in three makes by distance (`src/base-crew-folk.js`); `world.spare` thins people, grass, trees and the photographs seen slantwise (`lookLess`).
- **Free flight's ground targets** stand in eight fixed places (`FREE_SITES` in `src/arsenal.js`), none on the home island.
- **Flak** counts with the guns (`layFlak` in `src/gunfire.js`); news `flak:open`. After a hit nothing lands for 4 s.
- **Ships**: `src/ships-shape.js`, wakes that bend (`src/carrier-wake.js`); `tools/shipeye.chrome.mjs` shows any of them. The carrier's hull close to: `src/carrier-deck-hull.js`.
- **Sound**: the sheds' echo (`ECHO` in `src/place-sound.js`), vehicles heard where they drive; `tools/placelab.mjs`.
- **Hangar**: "Go on with flight school"; `data-rows` for uneven rows of buttons (`src/padnav.js`).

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
