# The arsenal: special weapons, kinds of enemy, difficulty

Numbers and rules: `src/weapon-data.js` (no page, no 3D: plain Node can import it). The fighting: `src/combat.js`.
Ship shapes and wakes: `src/ships.js`. Ground target shapes: `src/sites.js`. Enemy aircraft and missile shapes:
`src/enemy-shapes.js` (the FOES part's: read only; guide `docs/MODELS-ENEMY.md`). Smoke, glows, tracers and the
pieces of broken aircraft: `src/effects.js`. The buttons, readout, sounds and news: `src/arsenal.js`.
Tests: `node tools/weapontest.node.mjs` (weapons, kinds, levels, whole fights), `node tools/shiptest.node.mjs`
(ships, land, crashes, upgrades, how each kind flies), `node tools/sitetest.node.mjs` (ground targets, convoys
keeping station, steering round land, flying into a ship, upgrade words), `node tools/weaponfoetest.node.mjs`
(round 4: shapes at true size, banking, burner, smoke, the fall and break-up, the missile's drop, the aircraft's
own numbers and anchors, a heavy's and a ship's goal, sites that point and tip), `node
tools/weaponfriendtest.node.mjs` (round 5: friends, the rails' news, the gun) and `node
tools/weaponuitest.node.mjs` (the arsenal joined to a stand-in page), all fast and with no browser; and `flock
/tmp/chrome.lock node tools/weapontest.chrome.mjs` (the real game, slow).
Looking at it: `tools/arsenalshots.mjs` prints lists of staged pictures for `tools/shot.mjs` (its first lines say
how to run it): with no word, round 3's (sites, convoys, flak, a sinking); `foes` and `more` are round 4's (each
kind close, far and beside the player's jet, burner, hit, falling, breaking up, sites). In a staged picture the
player flies on at 260 m/s while frames are skipped: put anything that does not fly along with it that much
further ahead (two of round 4's pictures missed for this). A site with its moving part can be drawn without the
game: `modelshot.mjs <worktree> src/sites.js:buildSitePreview x.png '{"args":["gun",0.7,0.6]}'`.

## What lives in `combat.enemies`

One list, three sorts of thing, told apart by two flags. **Read this if you walk the list.**

| Places | What | `e.ship` | `e.site` | Counted by |
| --- | --- | --- | --- | --- |
| 0 to 15 | enemy jets | false | false | `combat.alive` |
| 16 to 21 | ships | true | false | `combat.shipsAlive`, `combat.ships` |
| 22 to 33 | ground targets | true | true | `combat.sitesAlive`, `combat.sites` |

`e.ship` means "on the surface, not a jet" and is true for ground targets too, so code that skips ships (fly-by
sounds, "on your six", jet marks on a radar) skips sites with no change. Use `e.site` to tell the two apart.
A site does not move (`e.vel` is zero, `e.speed` 0), except that it is kept at the copy of its place nearest the jet
as the world repeats (every 65,536 m), the way the islands are drawn. A destroyed site stays as a wreck (`e.alive` false, `e.wreck`
true) until `combat.reset()` or `combat.remove(e)`.

## Enemy aircraft: how they are drawn

Each kind has its own shape from `src/enemy-shapes.js`, in true metres, its paint in the shape's vertex colours:
`combat.foeMesh[kind] = { close, far }`, two instanced meshes a kind, one material for all (`vertexColors`). A jet
is drawn at scale ONE (never `e.size`: that is for hits, boxes and scores only); from the close shape inside
`combat.farAt` (900 m for a fighter, times `e.size` for other kinds, so 1,890 m for a heavy), from the far shape
beyond. `combat.drawn` = `{ near, far }` counts them. A mesh with nothing in it has `visible` false and costs
nothing (except in the first five frames laid out, when every mesh of the fight is drawn empty so that its shader
is built on the title screen and not when the first enemy, missile or piece turns up: keep that if you add one). The instance colour is not a tint any more: white leaves the paint alone, a hit flashes it for a tenth of
a second (`e.hitT`), damage soots it by up to 30%, a falling wreck is scorched to 0.3, and `KINDS[kind].shade`
darkens a kind (the ace, 0.8). Missiles: `combat.mslMesh.short / long / rocket`, chosen by `m.shape` (the weapon's
`shape` in `SPECIALS`; the standard missile and the enemy's are `short`). `combat.enemyMesh` is now only a
stand-in `{ material: { map } }` for the hangar's Chrome check (see "Requests" in round 4's report).

Glows and trails come from `enemyAnchors(kind)`: a glow in every `nozzles` place (four on the heavy), dull close
up and from the side, the old bright spark beyond 2,600 m so a far-off jet still shows; a heavy's tail gun fires
from `tailGun`. Smoke and vapour use a second pool of ribbons, `combat.trails` (36 trails of 48 points); the
player's missiles and wreck stay in `combat.ribbons`. Either pool's mesh is hidden while it has nothing in the air.

## Enemy aircraft: how they move and how they leave

- **Bank, then pull**: `e.bank` goes to the bank for the turn it WANTS, `atan(wanted turn rate x speed / (9.81 x
  LEAN))` (`LEAN` 2.2 softens the true bank), capped at the kind's `bank` and eased at its `roll` (`KINDS`: a
  fighter 1.4 rad and 3.2, a heavy 0.6 and 1.1). Until the wings have come round to it the jet pulls only part of
  its turn (35% when the bank is a long way off), so coming about the other way costs about half a second.
- **Speed**: a hard turn costs `TURN_COST` (60 m/s a second at all the turn it has, by the square of the share
  pulled), which the engine wins back at its usual rate; below 205 m/s (times the kind's `speed`) the turn falls
  away, to half at 162 (`SLOW`). In a long turning fight a fighter sinks to about 190 m/s and 85% of its turn: stay
  with it and it can be out-turned. Bombers are left out of both rules. `AGILE` multiplies every turn if whole
  fights need rebalancing (1 now: twelve Node sorties on Normal went from 263 kills for 18 losses to 287 for 19).
- **Nose**: `e.pull` is how hard it is turning (rad/s); when it pulls, `e.aoa` (up to about ten degrees) tips the
  nose inside the turn. It is in `e.quat` only: `e.fwd` is still the way it is going.
- **Burner**: `e.burn` (0 to 1) rises while the kind has one (`burner`: fighter and ace) and it is gathering more
  than 14 m/s, breaking from a missile or jinking; it shows as a white-hot pipe and a three-puff flame.
- **Vapour**: a fighter or ace pulling more than 0.3 rad/s within 3 km drags thin white trails from `wingtips`.
- **Hit**: below 70% armour a thin grey trail from the first nozzle (`e.trailLv` 1); below 40% a thick black one
  and a flame on the engine (2). No particles are spent on this.
- **Shot down**: `_kill` still takes the jet out of the fight at once (`alive` false, the `'kill'` news, the
  count, the score), but its place in the pool keeps `e.fall` seconds (`KINDS[kind].fall`: at least and extra):
  it falls under gravity, rolling at `e.spin`, scorched, on fire, dragging black smoke, and is still drawn. When
  the time is up or it meets the surface, `_breakUp`: the big blast and `KINDS[kind].pieces` pieces from
  `combat.bits` (48, pooled; one instanced mesh, `Shards` in effects.js, each in the kind's paint): two wings, then
  smaller parts, tumbling and falling, three of them smoking, one in three burning. So a kill is two blasts: 0.7
  size at the hit, 1.3 at the break-up. A new jet takes a falling jet's place only when no other is free.
  `combat.remove(e)` and `reset()` clear a fall. Nothing but drawing reads `e.fall`. One piece is torn off at the
  hit and the rest go at the break-up (`_throw`); the player's own jet throws five when it is shot down. News
  `'breakup'` (the jet, true if against the surface); the effects `breakUp` and `motorLight` are asked for by name
  and stay silent until recorded.
- **Lights**: under every sky but a clear noon (`combat.lights`, set by the arsenal from `game.scenery.sky` on
  `'sky:change'`; with no scenery, a sun lower than 0.3) a jet within 5 km shows a red light on its left
  wingtip, green on its right and a white flash on its fin: they give its bank away, and at night they are what
  there is to see.
- **Missiles**: one let go from an aircraft (`_offRail(m, seconds)`: the player's, 0.24 s; an enemy jet's, 0.17 s)
  falls clear at the aircraft's own speed with no flame and no smoke (`m.lit` false, `m.drop` seconds left), then
  lights (`_light`: a flash, +60 m/s, the smoke begins; news `'light'`). One off a ship or a site burns as it
  leaves. Smoke (every ribbon) now drifts with `ribbons.wind` (m/s) and wanders by `ribbons.curl`, and thins into
  wisps as it ages (the `aAge` attribute and the `wisp` line in the ribbon shader).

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
  **In pairs (round 5)**: aces sent together (`spawn(2, { kind: 'ace' })`; free flight sends two from wave 7) are
  partners two by two (`e.mate`). While the player's lock is building on one (past a quarter), its partner covers
  it: it stops waiting to be well placed, so it will fire from dead ahead, and its wait runs down twice as fast.
  The two never break away at the same moment. An ace alone, or whose partner is down, flies as before.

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

Ships are drawn, and hit, at 1.6 times their modelled size (`SHIP_SCALE`: an escort is 211 m long, a cargo ship
272 m): at true size they were specks from a jet. Each leaves a long pale wake from the bow, which is what shows
from high up. **Stations**: give a ship `follow: i` (the place in the same list of the ship it follows) and it
keeps the station it was put down in, so far astern and so far abeam of that ship, hurrying or easing to hold it
(`e.lead`, `e.ax`, `e.az`); if its guide is sunk it sails on alone. Free flight's convoy is two cargo ships in line
with the escort abeam on the side the jet comes from (`STATIONS`). **Land**: a ship looks along its course twice a
second and comes round to whichever side is open, then back to its course (`e.course`, radians: change it to turn
a ship). **Guns**: tracer, flak and missiles are held while land hides the jet (`e.see`). **Ramming**: a jet lower
than 62 m (`SHIP_TOP`) over the middle of a hull has flown into it: news `'crash'` (speed, `'ship'`) and the jet is lost.

| Class | Armour | Speed | Weapons | Score |
| --- | --- | --- | --- | --- |
| escort | 360 (6 missiles) | 14 m/s | tracer inside 2,400 m, flak bursts inside 3,800 m, a missile every 15 s or so at a jet 2,200 to 6,500 m off | 600 |
| cargo | 240 (4 missiles, or one full burst of Cinder) | 8 m/s | none | 300 |

Flak is set to go off where the jet will be if it flies on as it is, so turning beats it; tracer is aimed ahead
too, with spread. Free flight meets a convoy (an escort and two cargo ships, `CONVOY`) with wave 2 and every third
wave after, if none is afloat; one left 26 km behind is forgotten. `combat.convoys = false` turns that off.
`?ships=1` in the page address puts a convoy just ahead as flying starts (for testing).

## Ground targets

`combat.spawnSites([{ kind: 'gun' | 'missile' | 'radar' | 'fuel', x, z, heading, calm }])` (also
`game.arsenal.spawnSites`) returns the site objects: `alive`, `hp`, `maxHp`, `kind`, `pos`, `base` (the ground it
stands on), `site: true`, `score`. Twelve at most (`MAX_SITES`). Each stands on the ground under its middle
(`combat.ground`, which is the scenery's `heightAt`), its slab tipped to the slope there, on a deep footing; one asked for over
water is still built at sea level, so ask `heightAt` first. `calm: true` holds a missile site's fire until the jet
is inside 3 km or any site is hit. Locked like a ship (the lock looks at a point 30 m above the site, so its own
slope does not read as LAND); the gun and rockets hit within `radius` of it; a missile or rocket that goes off on
the land within 42 m (`SPLASH`) still counts. Destroying one sends `'kill'` (sites left, `'site'`, the site); it
burns (`e.sink` seconds) and leaves a wreck.

| Kind | Armour | Weapons | Score | Label |
| --- | --- | --- | --- | --- |
| gun | 120 (2 missiles) | tracer inside 2,200 m, flak inside 3,600 m | 200 | GUNS |
| missile | 120 | a missile every 13 s or so at a jet 1,500 to 6,000 m off that it can see | 250 | MISSILES |
| radar | 90 | none; while one stands, missile sites wait 0.65 of the time between shots | 150 | RADAR |
| fuel | 80 | none; goes up big, burns 26 s, and takes 80 armour off every site within 130 m | 150 | FUEL |

Free flight puts its own on the islands as flying starts (`game.arsenal.freeSites()`, all calm): fuel, radar, guns
and a missile site by `game.scenery.base` on Harrow, and guns and a radar on each other island that stands 100 m
or more. `?sites=0` leaves them out. The target picker ignores sites further than 9 km, and names a site on the
display only inside 7 km or when it is the target.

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

**The aircraft itself.** On `'begin'` the arsenal also reads `game.progress?.airframe` (`armour`, `missiles`,
`special`, `gun`, `engines`, each `?? 1`, missiles `?? 60`) and gives it to `combat.setUpgrades(u, frame)`, which
fits it on fresh numbers every time: `up.hit /= armour`, `up.ammo += missiles - 60`, `up.special` multiplies the
rounds of every special weapon (kept to whole presses: `_carried`), `up.gun` multiplies the gun's damage,
`up.engines` is only recorded. It sets `up.airframe` (the id): the hangar's stop-gap (`arm()` in hangar.js) sees
that and stands aside, so nothing is fitted twice (proved in weaponfoetest and weaponuitest). `setUpgrades(u)`
with no second argument keeps the aircraft given last time; `setUpgrades(u, null)` forgets it.
**Where its weapons leave from.** If `game.jet.model.anchors` has `rails: [[x, y, z], ...]` and `gun: [x, y, z]`
(the aircraft's own metres, nose along -Z; a `THREE.Vector3` works too), missiles and rockets leave the rails in
turn (`combat._rail`) and tracer leaves the gun; without them, from where the first jet's are.

On `'begin'` the arsenal reads `game.progress?.upgrades` and calls `combat.setUpgrades(u)`. Levels 0 to 3
(`upgradeEffects` in weapon-data.js): **armour** 10% less damage a level from every hit; **missiles** 10 more
standard missiles and one more press of each special a level, reloads 8 / 15 / 22% quicker; **flares** one more a
level. These are the numbers the hangar's upgrade screen states (`FIGHT` in its upgrades.js): keep them in step.
`combat.up` (or `game.arsenal.upgrades`) says what is in force. `reset()` keeps them; `setUpgrades(null)` clears.

`game.arsenal.upgradeInfo(line, level)` gives the same in plain words for the hangar's screen
(`upgradeInfo('missiles', 2)` is "80 missiles, 2 more presses of each special weapon, reloads 15% quicker"; a
line that is not armour, missiles or flares gives `''`).

## Sounds and lines

Effects are played by name only when `SFX[name]` exists, else the stand-in: `flak` (else `boomB`), `shipGun` (else
`gun`), `graze` (else `hits`), `shipSink` and `skim` (else nothing). Lines the arsenal asks for are in `LINES` in
weapon-data.js with speaker and words: `mConvoy`, `mSunk`, `mFlak`, `mSites`, `mSiteDown` (Sundial), `bLockLost`,
`bFire` (cockpit), `eAceBreak` (an ace). Until one is recorded, Sundial's and the ace's show as words alone and the
cockpit's stay silent. Enemy tracer is pale green and fatter than the player's amber; flak is a small flash and a
hard dark knot of smoke (particle kind `'flak'`).

Recorded and playing since round 4: all of those lines and effects, and `fuelBlast` when fuel tanks go up. The
Swap button is hidden while fewer than two special weapons are owned (the D-pad and the Z key still answer, with
"no other bought").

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
- News added in round 3: `'skim'` (the jet touched the surface gently: closing speed, `'land'` or `'sea'`);
  `'lockLost'` (a complete lock was lost with the target still there: the target); `'crash'` may now say `'ship'`;
  `'kill'` may say `'site'`.
- More news: `'through'` (a heavy reached its goal: the enemy, jets left); `'crash'`; `'ships'` (a convoy arrived:
  how many); `'flak'` (where a burst went off); `'foeGun'` (where a ship or bomber is firing from); `'empty'` and
  `'range'` (a special with no rounds, or fired out of range); `'lockBroken'` (an ace shook a lock off).
  `'hit'` now has a second detail: `'hit'` (a missile), `'gun'`, `'flak'` or `'crash'`; a gun round or flak burst
  that only grazes has a third, `true` (the arsenal plays a rattle for those, and the screen flashes at most every
  0.8 s). `combat.player.damage` is the truth either way.
- main.js hands on all three details of the fight's news; the arsenal's wrapper round `combat.onEvent` only takes
  the grazes out of the sound's `'hit'` (and still hands on the third detail itself if whoever set `onEvent` takes two).
- Round 4, for the missions: a heavy sent with `goal` arrives already facing it, and `combat.honoursGoal` is
  `true` to say so. A ship may be given `goal: { x, z, reach }` in `spawnShips` (reach 400 m if left out): it
  steers for the place (round land, as ever), and inside `reach` the news `'arrive'` (the ship) goes out once and
  it slows and stops there, still afloat and still a target (`e.arrived`); a ship following it stops on station.
  News `'light'` (a missile's motor lit: the missile).
- Round 4, sites: `e.tiltX`, `e.tiltZ` are the x and z of the ground's upward normal where it stands (zero on the
  level; the slope is taken as no steeper than about twenty degrees each way), `e.aimH` and `e.aimV` where its moving part points (a heading,
  and radians up): gun barrels and launch boxes follow the jet once the site is roused, in reach and in sight,
  and a radar's dish turns all the time. The moving parts are `TOPS` in sites.js, on `PIVOT`; a wreck has none.
  A site's tracer and missiles leave from the ends of its barrels or boxes (`combat._muzzle`). On a slope the
  moving part turns on the tipped slab (about the slab's own upright), its aim worked back into the slab's frame
  so the barrels still point at the jet and never down into the slab (`Outposts.add` in sites.js).
- "Wave cleared" and the `'clear'` news are only sent while `combat.enabled` is true (free flight).
- `combat.player.score` adds up what the jets shot down were worth (see the table above); `combat.reset()` zeroes it.
- Rounds: `combat.rounds[id]` for each special weapon; `combat.reset()` refills them and goes back to the missile.

## Friends (round 5)

`combat.spawnFriends(n, { aircraft, bearing, distance, height, hold })` (also `game.arsenal.spawnFriends`) sends
in up to four friendly aircraft (`MAX_FRIENDS`) and returns them. `aircraft` is the id of a flyable aircraft (the
one the player flies unless said; one that cannot be built is flown as the first jet); `bearing` is degrees to
the right of the player's nose (135 unless said), `distance` metres (180), `height` above the sea (the player's),
`hold` seconds before they may fire. Sent inside 1,500 m they arrive in formation flying the player's way; from
further off they arrive heading for the player, as a relief flight does. `combat.removeFriend(f)` takes one away
with no news (all of them with nothing given); `reset()` and `setEnabled()` clear them, as they clear the enemy.

**They are never in `combat.enemies`.** `combat.friends` is a pool of its own (`combat.friendsAlive` counts it),
so nothing of the player's locks, boxes, hits or counts them. Each has the fields an enemy jet has (`pos`, `vel`,
`fwd`, `quat`, `bank`, `speed`, `hp`, `maxHp`, `alive`, `fall`, `dist` from the player, `on`, `sx`, `sy`) and:
`friend: true`, `name` ("Ember Two" to "Ember Five"), `aircraft`, `target` (the enemy jet it is after), `home`
(hit hard and leaving), `kills`, `wingX` / `wingZ` (its place on the player's wing: metres right, metres behind).

- **Drawn** from `buildAircraft(id, { far: true })`: the fixed parts and every moving surface (set down on its
  hinge, nothing turned) baked into one geometry in one plain friendly paint (`FRIEND_PAINT`: blue-grey skin,
  dark canopy and pipes), one instanced mesh an aircraft kind (`combat.friendMesh[id] = { mesh, triangles,
  anchors }`, built the first time that kind is sent, and added to `combat.jetMeshes`, so it is hidden while
  empty). 576 to 820 triangles: 616 for the first jet, 676 for the VG-31. **The DL-9 and the ST-44 have no far
  version yet** (`{ far: true }` hands back all 11,652 and 12,504 triangles): a shape over `FRIEND_MOST` (3,000)
  is refused and that friend is drawn as the first jet until its module offers `far`. Pipe glows, burner flame, wingtip lights, hit flash,
  soot and scorch are the enemy's own code (`prepare` walks the enemies, then the friends).
  `modelshot.mjs <worktree> src/combat.js:buildFriendPreview x.png '{"args":["vg31"]}'` draws one without the game.
- **Flying** is `_fly(e, goal, rate, want, dt)`, the enemy's own manners lifted out of `_enemy` and shared: bank
  for the turn, roll then pull, the nose leading, the burner, the cost of a turn; `_wear` gives the smoke when hit
  and the vapour. With nothing to fight a friend keeps station on the player's wing (it steers for a point
  1,800 m ahead of its place, so it slides in and does not weave); otherwise it chases its target.
- **Fighting** (`_friend`): it picks the nearest enemy JET within 9 km of the player that no other friend has
  (the player's own target last), fires a real missile from 600 to 3,800 m inside 20 degrees (every 7 to 13 s;
  three quarters of the player's damage, 0.6 of its turn) and its gun inside 850 m (0.8 of a player's round;
  jets only). A missile coming for it: flares, and a break across its path.
- **The enemy** takes a friend for its target (`e.prey`, looked at every 3 to 5 s) when the friend is nearer than
  three quarters of the way to the player, or half the time when that friend is shooting at it, and fires at it
  (one missile after a friend at a time). With no friends in the sky none of that code runs and no dice are thrown
  for it: the fight is exactly what it was.
- **Damage**: only the enemy's missiles (`_hitFriend`, 0.85 of the `HIT` a player takes, of 140 armour). The
  player's rounds and missiles never test friends. Under 30% it turns for home (`home`, news `'friend:home'`),
  climbs away and is gone 9 km out (`'friend:gone'`). At nothing it is shot down: `'friend:down'`, and it falls and
  breaks up as any jet does.
- **News**: `'friends'` (how many arrived), `'friend:launch'` (the missile; `m.by` is the friend, or null when
  it is an enemy's missile sent after a friend), `'friend:hit'`, `'friend:home'`, `'friend:gone'`,
  `'friend:down'` (each with the friend), `'friend:kill'` (the friend, the enemy). A friend's kill ALSO sends the
  usual `'kill'` (jets left, `'friend'`, the enemy) so whoever counts jets hears of it; `lastKill.how` is
  `'friend'`; the player's `kills` and `score` are not touched. A missile that is a friend's, or after a friend,
  is `quiet`: no `'launch'`, no warning, no "Miss" or "Missile evaded".
- **Marks**: the arsenal draws a blue ring and the name on the display (only beyond 130 m: one flying close
  alongside needs no mark) and a hollow blue ring on the radar from its `'hud'` listener (copying hud.js's radar
  layout: if that moves, move this). If the display learns to draw friends itself it should set
  `hud.drawsFriends = true` and the arsenal's marks stand aside.
- **Free flight's wingman**: a row "Wingman: Off / On" in the pause menu (made by arsenal.js after the difficulty
  row; saved as `wingman`; off unless asked; `?wingman=1` for testing; `game.arsenal.setWingman(v)`, `.wingman`,
  news `'wingman:change'`). On, one friend is on the wing as flying starts; one shot down or sent home is replaced
  half a minute later, flying in from behind, and one cleared away with the rest of the sky (the pause menu's
  Enemies switch does that) is back at once. Its words are `LINES` `wJoin`, `wFox`, `wKill`, `wHit`, `wBack` (speaker `'wing'`, named "Ember
  Two" through `WHO.wing`, set by the arsenal) and `wDown` (Sundial): shown as words until recorded. When they are
  recorded audio.js needs a radio voice for `'wing'` (`this.set.wing`).

## Rails (round 5)

Every missile or rocket that leaves the player's aircraft sends `'rail'` (the rail's index in
`anchors.rails`, what left it: `'standard'` or the special weapon's id: `'quartet'`, `'sunlance'`, `'cinder'`).
`combat.player.loaded[i]` (one true or false for each of `anchors.rails`; two when the model gives none) says
whether a missile hangs on that rail now: it goes false as a missile leaves, and true again when the rail's time
is up (`player.railT[i]`: the weapon's own reload) with `'rail:load'` (the index), but never more loaded rails
than missiles left (`player.ammo`). Rockets send `'rail'` with `'cinder'` and take no missile off the rail (they
come from pods). `combat.player.rails` is still the two reload clocks the readout's bars are drawn from
(main.js): do not read it for this.

## The gun (round 5)

- One round in three is a tracer (`t.dim` false); the others are not drawn but strike just the same.
- A flash at the muzzle with every round (never twice the same size), a wider dim glow with it that lights the
  nose, both at the aircraft's own `anchors.gun` and moving with it (`combat.gunAt`; `combat.gunFlash` is 1 in a
  frame that shows the flash, for anyone who wants to light the nose's skin with it).
- Where a round strikes: a flash and three sparks that keep the speed of what was hit (`_strike`); into the land,
  a spark and a kick of dust.
- A long burst heats the barrel: `combat.gunWarm` goes 0 to 1 over 2.2 s of firing and back over 3 s; above 0.15
  the muzzle glows dull red.
- **A bigger gun is slower and heavier.** `combat.gunWeight` = 1 + 0.42 x (the aircraft's `gun` - 1), kept to 0.8
  to 1.5: the time between rounds is multiplied by it and so is each round's damage (on top of `gun` itself), so
  the armour taken off a second is what the number says. The AJ-8 (`gun` 1.6): weight 1.25, 12 rounds a second
  against 15 at 60 frames a second, 20 armour a round against 10, tracer and flash half as big again. The sound of
  the gun is audio.js's; the arsenal's `'tick'` listener turns down the speed of each burst it begins
  (`game.sound.gun.voice.src.playbackRate`) by the gun's weight and lifts it 15%, so a bigger gun is lower and
  slower. Nobody has heard that yet.
- Staged pictures: `node tools/arsenalshots.mjs r5` (friends close by and hit, the gun from the side and the
  seat, rounds striking a heavy, the bigger gun). Its `window.__st` takes `friends: [[aircraft, right, up, ahead,
  share of armour]]` and `frame: { id, gun }`.
- `steer()` no longer kicks the nose up when it is within a thousandth of a radian of where it wants to be (it
  took "almost there" for "dead opposite"): anything flying steadily for a far-off point flew with a twitch.
