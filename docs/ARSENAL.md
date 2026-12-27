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
tools/weaponfriendtest.node.mjs` (round 5: friends, the rails' news, the gun), `node
tools/weaponwingtest.node.mjs` (round 6: the gun's rate at any frame rate, the wingman's place, orders, friends
after ships and sites, the enemy's guns at a friend, and how much of the fight a wingman takes: add `tune` for
more flights and each one's numbers) and `node tools/weaponuitest.node.mjs` (the arsenal joined to a stand-in
page), all fast and with no browser; and `flock /tmp/chrome.lock node tools/weapontest.chrome.mjs` (the real
game, slow) and `flock -w 300 /tmp/chrome.lock node tools/weaponwingtest.chrome.mjs [wing | orders]` (round 6:
the real game with a wingman, about half a minute: it takes the page's frames into its own hands, so a minute of
flying is worked out in a second and only the frames that are looked at are drawn. Copy that for any check of
the real game.)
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
- **Shot down**: `_kill` takes the jet out of the fight at once (`alive` false, the `'kill'` news, the count, the
  score), but its place in the pool keeps `e.fall` seconds while it comes to one of six ends (`e.end`; round 12, below:
  `src/ends.js`), still drawn, on fire, dragging black smoke. A new jet takes a falling jet's place only when no other is
  free. `combat.remove(e)` and `reset()` clear a fall. Nothing but drawing reads `e.fall`. The scraps are `combat.bits`
  (64, pooled; one instanced mesh, `Shards` in effects.js, each in the kind's paint; `_throw`); the player's own jet throws
  five when it is shot down. News `'breakup'` (the jet, true if against the surface), not for one that came down on the water.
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
| Quartet | up to four jets at once, 0.6 s each; with fewer, two go after each (more after a big jet) | 4,200 m | 60 each | 6 s | 16 | swarms and pairs |
| Sunlance | the chosen target, 1.5 s, narrow cone | 9,000 m | 120 | 5 s | 6 | one jet from far out; turns too wide up close |
| Cinder | none: six rockets straight ahead | about 2,200 m | 50 each | 3.5 s | 36 | up close, big targets; later ships and ground targets |
| Millstone | none: the ship or ground target nearest the middle of a circle shown ahead | 1,400 to 8,000 m, further from higher up | 440, and up to 150 within 200 m | 4 s | 8 | ships and ground targets, from outside their guns |
| Noonfire | none: a beam on whoever is nearest the nose | 2,600 m | 150 after 1.25 s on one target, then 100 a second | cools for up to 11 s | 8 | one target, whatever its flares or a jammer do |

Controls: **switch** between missile and special: the button above Brake, D-pad right, or R. **Change** the special
carried: Swap, D-pad left, Z, or 1 to 5. Fire is the Missile button, Circle or F as before.
In code: `game.controls.on.weapon`, `.swap`, `.pick(n)`; `controls.bind(element, name)` wires a button to one.
Swap and the number keys keep to the specials the hangar says are bought (`game.progress.owns('weapon', id)`;
with no hangar, all of them).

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
| jammer | 150 | unarmed; hides its friends from locks and radar, runs behind its escorts (round 10) | 300 |
| gunship | 420 | slow, low; tracer and flak to the sides and upward; a third of the damage from below, 1.7 times from above (round 10) | 400 |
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
detail (its first detail is the ships still afloat); it then lies burning for 8 s, leaning, and goes down over the next 16 (`e.sink`, `SINK`), and leaves burning oil.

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

**Gun mounts that point (round 6).** An escort's two guns are pieces of their own (`TURRETS`, `BARREL`,
`buildTurretGeometry('house' | 'barrel')` in ships.js; instanced meshes `fleet.mesh.house` and `.barrel`, two a
ship, the hull's own skin so no new shader, hidden while there is no escort). `e.gunH[0..1]` is each mount's
heading (the same way round as the ship's) and `e.gunV` its lift: they turn at 1.2 rad/s to what the ship is
firing at (`e.mark`: the player, or a friend) and back to fore and aft when nothing is in reach, and a mount
fires only when it has come within 0.16 rad of the bearing (`_shipMuzzle`), from the end of its barrel. So a jet
that comes in fast from the beam has a second or two before the tracer starts. Both mounts turn all the way
round (through the bridge: no arcs yet). `modelshot.mjs <worktree> src/ships.js:buildEscortPreview x.png
'{"args":[0.9,0.35]}'` draws one.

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

Free flight puts its own on the islands as flying starts (`game.arsenal.freeSites()`, all calm): the eight places of
`FREE_SITES` in sites.js: a depot with a radar, a gun and a launcher on Stonewake, the island nearest to home, and a gun and
a radar each on Cleftmoor and Kiln Head; none on Harrow, where the player takes off. `node tools/sitespots.node.mjs` finds such
places (level under the pad, in sight from most sides, no trees); sitetest looks at them again and fails if the land has moved. `?sites=0` leaves them out. The target picker ignores sites further than 9 km, and names a site on the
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

(How the enemy's missiles are kept fair at each level is `FAIR`, in "Round 9" at the end of this guide. The missile
turn in the table matters little now: it decides how surely a missile finds a jet that does nothing.)

`game.arsenal.setLevel('easy' | 'normal' | 'hard')`, the row in the pause menu, saved as `level`.

| | Enemy missile turn | Wait between enemy shots | Missiles after you at once | Damage a hit | Enemy armour |
| --- | --- | --- | --- | --- | --- |
| Easy | x0.75 | x1.5 | 1 | 22 | x0.6 |
| Normal | x1 | x1 | 2 | 34 | x1 |
| Hard | x1.3 | x0.7 | 3 | 51 | x1.2 |

## The target button (round 20)

`nextTarget()`: the one nearest the middle of what the player is looking at (`combat.sight`, the camera's way, set by `arsenal.js`; the nose when circling) that he has not just had. Presses less than 3 s apart (`STEP`) go on
through all the others, each once, and then round again; after a pause it begins afresh. A jet beyond missile range counts for less (`_score`), here and when the fight chooses by itself after a kill.
With several in front of the gun it leads the chosen target, then the one nearest the nose.

## For the other parts

- `game.arsenal`: `weapons` (list; also `weapons.quartet` and so on), `current` (the special carried), `selected`
  (`'standard'` or `'special'`), `ammo`, `select(id)`, `use('standard' | 'special')`, `kinds` (list of names; also
  `kinds.ace` and so on for the numbers), `level`, `setLevel(id)`, `levels`, `lastKill`.
- News: `weapon:change` `{ id, name, ammo, selected }` (also sent when rounds are used); `level:change` (the level's
  name); `down` (the player was shot down; with the number of losses so far); `special` (a special weapon was fired:
  its id, how many rounds); `multilock` (how many jets the salvo now has locked).
- `'kill'` is sent as `(left, how, enemy)`: jets left, `'missile'`, `'gun'`, `'rocket'`, `'ship'`, `'site'` or
  **`'friend'`**, and the enemy or ship itself (`enemy.kind`). `game.combat.lastKill` `{ kind, score, how }` says
  the same. **`'friend'` means a friendly aircraft made the kill, not the player: it is sent so that a count of
  what is left stays right, and it is never the player's (no pay, no record, no kill line, no rank; the player's
  `kills` and `score` are not touched). From round 6 a friend can also sink a ship or wreck a ground target:
  that too is `'kill'` (ships afloat or sites left, `'friend'`, the ship or site), so tell what it was by
  `enemy.ship` / `enemy.site`, not by `how`.** `'friend:kill'` (the friend, the enemy) follows every one.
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
- "Wave 3 cleared in 48 s, untouched" and the `'clear'` news are only sent while `combat.enabled` is true (free flight).
- `combat.player.score` adds up what the jets shot down were worth (see the table above); `combat.reset()` zeroes it.
- Rounds: `combat.rounds[id]` for each special weapon; `combat.reset()` refills them and goes back to the missile.

## Friends (round 5)

`combat.spawnFriends(n, { aircraft, bearing, distance, height, hold, after })` (also `game.arsenal.spawnFriends`)
sends in up to four friendly aircraft (`MAX_FRIENDS`) and returns them. `after` (round 6) is `'jets'` (the same
as leaving it out), `'ships'` or `'sites'`: see "Round 6" at the end. `aircraft` is the id of a flyable aircraft (the
one the player flies unless said; one that cannot be built is flown as the first jet); `bearing` is degrees to
the right of the player's nose (135 unless said), `distance` metres (180), `height` above the sea (the player's),
`hold` seconds before they may fire. Sent inside 1,500 m they arrive in formation flying the player's way; from
further off they arrive heading for the player, as a relief flight does. `combat.removeFriend(f)` takes one away
with no news (all of them with nothing given); `reset()` and `setEnabled()` clear them, as they clear the enemy.

**They are never in `combat.enemies`.** `combat.friends` is a pool of its own (`combat.friendsAlive` counts it),
so nothing of the player's locks, boxes, hits or counts them. Each has the fields an enemy jet has (`pos`, `vel`,
`fwd`, `quat`, `bank`, `speed`, `hp`, `maxHp`, `alive`, `fall`, `dist` from the player, `on`, `sx`, `sy`) and:
`friend: true`, `name` ("Ember Two" to "Ember Five"), `aircraft`, `target` (the enemy jet it is after), `home`
(hit hard and leaving), `kills`, `wingX` / `wingZ` (its place by the player: metres right, metres BEHIND, so a
negative `wingZ` is ahead: from round 9 the first two fly 38 m out and 78 m ahead IN THE PLAYER'S OWN FRAME, so
they bank and loop round with the player and stay in the picture), `order`, `after`, `low` (round 6).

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
- **Fighting** (`_friend`): unless ordered or sent `after` something else (round 6), it picks the nearest enemy JET within 9 km of the player that no other friend has
  (the player's own target last), fires a real missile from 600 to 3,800 m inside 20 degrees (every 7 to 13 s;
  three quarters of the player's damage, 0.6 of its turn) and its gun inside 850 m (0.8 of a player's round;
  jets only). A missile coming for it: flares, and a break across its path.
- **The enemy** takes a friend for its target (`e.prey`, looked at every 3 to 5 s) when the friend is nearer than
  three quarters of the way to the player, or half the time when that friend is shooting at it, and fires at it
  (one missile after a friend at a time). With no friends in the sky none of that code runs and no dice are thrown
  for it: the fight is exactly what it was.
- **Damage**: the enemy's missiles (`_hitFriend`, 0.85 of the `HIT` a player takes, of 140 armour) and, from
  round 6, the tracer and flak of ships, gun sites and a heavy's tail gun. The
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
  Two" through `WHO.wing`) and `wDown` (Sundial): all recorded and spoken since round 5 (heard through the real
  page's `say` in round 6: each returned true).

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
  the armour taken off a second is what the number says. The AJ-8 (`gun` 1.6): weight 1.25, 14.4 rounds a second
  against 18, 16.7 armour a round against 8.3, tracer and flash half as big again.
- **The rate is counted in time, not frames (round 6).** `combat.gunHeat` is how long until the next round may
  leave as a frame begins; every round that falls due inside the frame leaves in it (`_round`), set back along
  its flight by how far into the frame it left, and what is left of the frame is carried on. So it is 18 rounds
  a second (`GUN.every`) at 30, 60, 120 and 144 frames a second, and at ten (two rounds leave in one frame).
  It used to be 15 at 60 frames a second.
- **The damage a second is what the game was tuned with (round 7).** Every mission, rank and medal was tuned
  while the gun really fired 15 rounds of ten a second. So `GUN.damage` is 10 x 15/18 (8.33): 18 rounds a second
  take 150 armour a second off, as 15 did, and a fighter is twelve rounds, not ten. Both guns: the big one
  multiplies it (the AJ-8, 240 a second, as before). Tracer and sound are unchanged. Proved in
  `tools/weaponwingtest.node.mjs` by firing into a target at 30, 60 and 120 frames a second. A friend's round
  is its own number (`FRIEND_ROUND`, 8, as it always was: its gun fires ten a second).
- **Its sound.** The gun's burst is audio.js's. An aircraft whose `gun` is 1.5 or more (the AJ-8) plays
  `gunHeavy` in its place (0.3 s, begun again every 0.3 s while rounds go out, cut short as they stop): the
  arsenal's `'tick'` listener does it, and keeps audio.js's own burst from starting by holding
  `game.sound.gun.next` far off while such a gun is fitted. A gun between 1.1 and 1.5 in weight still gets the
  usual burst turned down in speed. FEEL may want to take both into audio.js.
- Staged pictures: `node tools/arsenalshots.mjs r5` (friends close by and hit, the gun from the side and the
  seat, rounds striking a heavy, the bigger gun). Its `window.__st` takes `friends: [[aircraft, right, up, ahead,
  share of armour]]` and `frame: { id, gun }`.
- `steer()` no longer kicks the nose up when it is within a thousandth of a radian of where it wants to be (it
  took "almost there" for "dead opposite"): anything flying steadily for a far-off point flew with a twitch.

## Round 6: the wingman seen, orders, friends for the missions

**Seen in the real game** (`tools/weaponwingtest.chrome.mjs`, three runs, pictures in `shots/wing-*.png`): the
Wingman row and its switch in landscape and upright, the join, the ring, name and radar mark, the spoken lines,
its missile, a loss and the return half a minute later, low over the sea. Two things were wrong and are mended:

- **It could not be seen.** On the wing and a little behind, it was behind the chase camera. Its place is now
  ahead and out to the side (`wingX` 42, `wingZ` -64: upper right of the picture, clear of the nose and the gun's
  line; the second pair 80 m out and 38 m ahead). It steers for a point 1,300 m ahead of its place (6 seconds to
  settle became 4), and from a long way back it comes on at up to 600 m/s. Joining with no enemy about it
  comes past on the right and is in the picture from four seconds in, settled by eight; with an enemy to go
  for it leaves at once (which is why the Chrome check holds the first wave off for that look).
- **It would not come down.** With the player at 90 m it sat 500 m above. On station it now follows the player
  down to 70 m over the sea or the land (`f.low`, read by `_fly` as its floor; 400 for everything else).

**Tuned** from four-minute flights with the stand-in pilot fighting (`weaponwingtest.node.mjs tune`: eight
flights, each flown again alone): the wingman takes a quarter of the kills (56 to the player's 171), the flight
shoots down a sixth more (227 against 192) and gets six waves further in all (47 against 41), and the player is
shot down a little less often (14 times against 17). That is the "one to the player's three" asked for, so its armour, its fire and how readily
the enemy goes for it are as round 5 left them. It was never hit hard in those flights (the enemy prefers the
player): if it should share more of the danger, `_prey` is the place.
Round 21: he had sunk to one kill in ten (half of those he hit ran for home, and he left them to the player). Now he sees the one he has hit through to the end, fires every 5 to 9 s (6 to 11 before) and
his missiles turn a fifth harder: 49 kills to the player's 177, one in five; the flight as a whole 226 against 195 alone.

**Orders.** `combat.order('attack' | 'cover' | null)` (also `game.arsenal.order`; `combat.ordered` /
`game.arsenal.ordered` is the order in force), for every friend in the sky:

- `'attack'` ("Attack my target"): they go for the enemy the player has chosen (`combat.target`: a jet, a ship
  or a ground target; false and nothing happens if there is none) until it is down, then they are their own
  masters again (news `'order:done'`, the friend).
- `'cover'` ("Cover me"): back to the wing, and they go only for an enemy jet within 3,500 m (`COVER`) that is
  behind the player or out on the beam; with nobody there they hold their place.
- News `'order'` (the order, the target of an attack). The wingman answers `wAttack` / `wCover` (`LINES`, speaker
  `'wing'`; words on the radio line until recorded).
- Controls (controls.js): `on.attack` is the left stick clicked by itself (on letting go, so both sticks
  together stay the flares) or B; `on.cover` is the Create button (pad button 8) or N; `on.order` is the one
  small touch button `#order` ("Wing / Attack" or "Wing / Cover": it names what a press will order), made by
  arsenal.js beside Swap in the pad's top row (`grid-area: ord`), friends' blue, shown only while a friend
  flies. With a controller a notice says the two controls as a wingman joins, the first three times.

**Friends for the missions.** `spawnFriends(n, { ..., after })`, with nothing else about the call changed:

- `after: 'ships'` or `'sites'`: the nearest ship (or ground target) within 20 km is its target while any is
  left; with none left it goes for jets as usual. Against anything on the surface it makes level runs 520 m up,
  fires its missiles from 4,200 to 1,300 m (45 armour each: six for a cargo ship, eight for an escort, two for a
  radar), flies on past and comes round again, and never dives at the sea. Its gun is for jets only.
- What it sinks or wrecks is its own: `'kill'` (ships afloat or sites left, **`'friend'`**, the ship or site),
  then `'friend:kill'`; the player's `kills` and `score` stand. (Before round 6 nothing but the player could
  sink a ship, and `_kill` paid the player for every ship and site whoever did it.)
- **The enemy's guns turn on a friend.** A ship or gun site whose guns and flak have no player in reach (out of
  range, shot down, just back) fires at the nearest friend inside them (`_fight`: `e.mark` is who; missiles stay
  for the player alone; a calm ship or site holds its fire at a friend until it is roused). A heavy's tail gun
  does the same for a friend close behind it. Tracer through a friend (`FOE_HIT`) takes the round's `gunHit`
  off it, a flak burst within `flakNear` what it would take off the player; a gun site's barrels follow the
  friend it is firing at.
- **A friend's gun shows**: a flash at its own muzzle with every round (`f.flashT`, drawn in `prepare`), and
  every third round a tracer as before.

## Round 7: a wingman worth watching, orders off the stick, arcs

- **On station it flies as the player flies** (`_form`, `FORM`). Within 320 m of its place (and until 560 m once
  there) it takes the player's own velocity and closes what is left like a damped spring, and its wings follow
  the player's a moment late: it rolls, pulls and loops with the player. Its place is laid off a steadied
  heading (`f.head`), so the top of a loop does not throw it across the sky. In Node: 44 m off its place on
  average through fifteen seconds of a full-stick turn (154 m at worst), within 174 m of the player round a
  loop. `FORM.g` is 24: the player's own turn asks sixteen g of anyone beside it, and at 7.5 it was left behind.
- **The enemy shares its attention** (`_prey`, `_preyWeight`, `PREY_ME`). Every few seconds an enemy jet picks
  among the player and the friends by weight: nearer counts for more, so does being in front of its nose,
  having it on your tail, and shooting at it; the player's weight is three times a friend's. News as before.
- **It breaks away and says so.** A missile close: `'friend:break'` (friend, `'missile'`), once a missile. A
  flak burst within three times `flakNear`: a hard turn to its own side and up for 3.5 s, `'friend:break'`
  (friend, `'flak'`), not again for ten seconds. Back in its place after a fight or a break: `'friend:back'`.
  arsenal.js speaks `wBreak`, `wFlak` (words until recorded) and `wBack`.
- **Tuned** over eight four-minute flights (`node tools/weaponwingtest.node.mjs tune` prints each): see the
  report for the numbers. Its missile is 0.85 of the player's and it fires every 6 to 11 s.
- **For the missions.** `combat.sendHome(friend | 'all', { quiet })` (also `game.arsenal.sendHome`): the friend
  turns for home as one hit hard does; news `'friend:home'` (friend, `'sent'`), then `'friend:gone'`. With
  `quiet` the news says `'quiet'` and the wingman's line and the notice are left out. (Round 8: without `quiet`
  the notice still shows, and "I am hit" is said only by one that is hurt: see round 8.) `spawnFriends(n, {
  spread })`: the sideways step of the flight, 160 m unless said (it was 70): round 8 below says exactly what it
  measures.
- **Orders.** The left stick's click gives no order (a hard push clicks it). The controller's Create button
  does what the touch button does: "Attack my target", and at the next press "Cover me" (`controls.on.order`).
  Keys B and N and the touch button are as they were. An order is on the display for two seconds as it is
  given and as it ends ("EMBER TWO: ON YOUR TARGET", "... BACK ON YOUR WING"), drawn in arsenal.js's `'hud'`
  listener from the `'order'` and `'order:done'` news. (Round 8 changed the controller's part, the names in
  `orderKeys` and where the line is written: see below.)
- **Arcs.** `TURRETS[i].arc` (2.55 rad either way from its rest): a mount turns inside its arc by way of its
  rest, never through the bridge or mast, waits at the edge for a jet it cannot bear on, and holds its fire
  there (`_shipMuzzle`). A gun site holds its fire until its barrels have come round too (0.2 rad).
- **Pictures.** `node tools/arsenalshots.mjs r7` (the order button upright and at 667x375) and `r7b` (a
  friend's run on an escort that fires back, a friend's gun, the mounts turned).


## Round 8: orders a phone will not take for a screenshot (the last round: mending only)

- **The controller's order button.** On an iPhone a double press of Create takes a screenshot and a long press
  records the screen. So the touchpad's click (button 17, where the controller reports it) gives the order as
  Create does, and after an order from the controller a press within `ORDER_WAIT` (0.6 s, `src/controls.js`)
  gives none: "Attack my target" and "Cover me" can never be a double press. The touch button and keys B and N
  have no wait. `game.arsenal.orderKeys` = `{ attack: { pad: 'Touchpad or Create', key: 'B', touch: 'Wing
  button' }, cover: { pad: 'one more press a moment later', key: 'N', touch: 'Wing button again' } }`: "How to
  fly" makes its sentence from these, so no word may ask for one press straight after another.
- **No target chosen.** The one button (touch, touchpad or Create) still gives "Cover me" first when nothing
  is chosen, and the display says why: "EMBER TWO: COVERING YOU" with "NO TARGET CHOSEN" under it (upright:
  one line, the second part in brackets). Key N, a plain "Cover me", says only the first.
- **Where the order's line is written.** On a wide screen: at the left, under the arsenal's own readout row
  (`#s-sp`; its place is measured once as the order is said). The middle of the picture holds the pitch
  ladder, the radio's line (the wingman's answer comes up there at the same moment, 98 px down), a mission's
  goal at the top and the target itself: a line at 0.3 of the height was written under the radio's line.
  Upright it is still one line over the middle, 0.22 of the way down.
- **Sent home.** `sendHome` without `quiet` shows its notice and gives the news `'friend:home'` (friend,
  `'sent'`) as before, but "I am hit" (`wHit`) is said only by a friend that is hurt: half its armour or less.
  Sent home whole it says nothing (the mission's own line covers it), and its mark on the display is its name,
  not "(HIT)". One that goes home by itself, hit hard, says it as always.
- **What `spread` measures** (`spawnFriends(n, { spread })`, 160 m unless said, taken between 40 and 800): the
  sideways step of the flight, across the player's heading on the level, as they are sent. The first aircraft
  is put where `bearing` and `distance` say; the second is `spread` to its left and 0.7 x `spread` behind it;
  the third the same to the right; the fourth 2 x `spread` to the left and 1.4 x `spread` behind. So a pair is
  1.22 x `spread` apart in a straight line, and the second and third are 2 x `spread` apart. Coming in from
  1,500 m or more each keeps its sideways distance (`fan`) from the line to the player until it joins. It
  does not set the places on the wing: those are `wingX` and `wingZ` (the first pair 38 m out either side and
  78 m ahead of the player, the second pair 78 m out and 52 m ahead).
- **Seen in a browser** (two runs of the `r8` pictures). The gun's flash sits at the friend's nose with the
  tracer leaving it. In a hard turn the wingman is 71 to 79 m from the player and in formation by the numbers
  (`window.__wings`); round a loop 78 m, then 246 m at nine seconds (still counted in formation). But it was
  in only ONE of the eight pictures of the turn and the loop: the first of the turn from 110 m back, above the
  player's jet and banked as the player is. Its place is kept ON THE LEVEL (42 m to the right of the heading,
  64 m ahead), not in the player's own frame: in a steep bank, nose down or on its back that place is above or
  below the chase camera's picture, so the player does not see it until the wings come level. To keep it in
  the picture, turn the place with the player's bank (the station-keeping in `_friend`), and fly
  `weaponwing`'s turn and loop again. (Mended in round 9: see there.)
- **The gun sites' wait and the missions.** `node tools/missionflytest.node.mjs` flown with the wait and with it
  taken out (the dice are loaded, so the two can be compared): every mission is won 3 flights of 3 both ways.
  Only Cold Morning and Long Shadows change at all: Cold Morning 8,120 points a flight with the wait against
  8,289 without (one B in six flights where there was an A), Long Shadows S S S against S S A. The wait can
  only take rounds away, so this is the dice falling differently. The wait stays as it is (0.2 rad, 1.7 rad/s).
- **Pictures.** `node tools/arsenalshots.mjs r8`: the wingman through a hard turn and round a loop (the
  camera 110 m back), its gun's flash from the side, "ON YOUR TARGET" at 667x375, 844x390 and upright, and
  the line as an order ends. Give `"window.__wings"` as shot.mjs's last word for how far the friend was from
  the player in each. The one order button cannot be pressed under `?still` (main.js keeps the parts' controls
  quiet until the game starts).

## Round 9: no missile without a way out

The owner played it: "There were times I got locked on to and hit with missiles with no chance to escape." Measured
first (`tools/weaponfairtest.node.mjs` against the old code): hits as soon as 1.1 s after an unannounced launch, a
launch 0.02 s after a hit, two missiles arriving 0.03 to 0.18 s apart, and one flare in seven doing nothing. (The
suspect in the brief, a hit given to a missile that was only passing, was real but rare: about one hit in 150.)

**The last moment (round 22, `src/shave.js`, `node tools/shavetest.node.mjs`)**: a missile that loses him with less than 0.7 s to go (`LATE` in combat.js), by a flare or by the pull, goes by him slowly: time at a quarter for half a
second of his own and back in another half (not again for 9 s), past one side of him and a little above, 7 to 20 m off; a crack, the rest of the sound steps back, he breathes out, MISSED BY 14 M stands where the warning stood. **A flare dropped
in that moment never fails, and he has it back**; 20 on the bonus in free flight. Two hooks close in on the warning and turn white when the moment is there (`warning.js`). `combat.shave.lost(m, how)` is asked before "Missile evaded" is said; news `shave` (metres, 'flare' | 'pull', the missile). main.js multiplies time by `game.shave.slow`.
**Guns on Hard (round 22)**: `GUNFIRE.hard` 1.2, 20, 3.8, 0.5 (was 0.9, 26, 5, 0), a rocket is counted as flak is (`gunsWide`), six rockets in a volley (eight). Two flights to wave 20: 29 jets lost (43), worst six seconds of guns 45 (60), whole to lost inside ten seconds once (four times).
**Flown again (round 23)**. Hard, fifty minutes of free flight each: the middling stand-in gets to wave 19 and loses 17 jets, the poor one to wave 17 and loses 30; worst six seconds of guns 50; whole to lost inside ten seconds five times, told of it 9.8 s before or
more. The most of it is guns and flak of gunships and escorts he stays beside for twenty to forty seconds: left as it is. Easy, by one whose hands do what he saw 0.8 s ago (`WHO=late FAIR=mood ... easy`, tools/fairwatch.mjs): wave 5 in ten minutes, nearly three kills a minute, never three
things at him at once; the jets he lost he flew into the sea or a hill himself. So **on Easy that costs 60 at most**: four flights, no jet lost.
**A hit says** from where and, with two or fewer left, how many more he can take (`_hitWords`).

**The rules** are `FAIR` in weapon-data.js, one set for everything that fires at the player:

| | Lock before a launch | Least flight | Between arrivals | Quiet after a hit | Hard turn to shake it off | A flare works | A flare back |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 2 s | 4.5 s | 4 s | 6 s | 0.55 s of the last 3.8 | always | 15 s |
| Normal | 1.6 s | 3.5 s | 2.5 s | 4 s | 0.8 s of the last 3.3 | 98 in 100 | 20 s |
| Hard | 1.5 s | 2.8 s | 2 s | 4 s | 1.15 s of the last 2.8 | 97.5 in 100 | 25 s |

- **To fire at the player, ask.** Whatever wants to shoot calls `combat._ask(e, dist, toP, good, hold, dt)` every step
  once its `cooldown` is down to `combat.fair.lock` (`toP`: from it to the player, `dist` long; `good`: placed to
  begin; `hold`: able to keep a lock it has). It answers true when the lock has been held long enough and the shot is one
  that can be answered; the caller then sets `combat.threat = null` and calls `_launch(..., PLAYER_TARGET, false)`.
  One lock at a time and one budget (`LEVELS.inbound`), whoever is asking. A shooter that stops asking loses the lock after half
  a second. **Never call `_launch` at the player without it**: the flight time and the spacing would still be kept (they
  are set in `_launch`), but there would be no warning.
- `combat.threat`: null, or `{ by, t }`: who is locking on and for how long. News `'threat'` (the shooter), then either
  `'launch'` or `'threat'` with null and why (`'shaken'`, `'wait'`, `'hit'`, `'down'`, `'dead'`). Cloud or land between
  them breaks a lock.
- **A missile at the player** (`_shaken`): `m.due` is when it arrives and it flies as fast as that needs, 240 to 900 m/s;
  its fuse is not armed before `m.armAt`; `m.eta` is seconds to go. Only a true hit counts (`fuse`, 20 m); one that has gone by is
  spent. In its last `window` seconds `m.slip` adds up for as long as the jet is pulled hard ACROSS it (`combat.effort`,
  against what that aircraft can turn at that speed, so a heavy one is as able as a light one; a high-G turn counts for more),
  and past `shake` it is shaken off. Turning too soon and stopping does not do it.
- **Flares** burn 2.4 s and work on anything that comes within 2,600 m while they do. Spent ones come back one at a time
  (news `'flareBack'`, how many). None left: "No flares: turn hard" and the news `'noFlares'`.
- **Shots come a little sooner** (a fighter's wait 5.5 to 11 s, was 7 to 14), since each can be answered. In 24 minutes of
  free flight on Normal, a pilot who answers four missiles in five, often late, was hit by 15 of 86 (24 of 89 before).
- **What the player is told** is `src/warning.js`: "LOCKED ON" with a closing ring or a double arrow to where from and a
  low double pip, the missile's distance beside "MISSILE" (amber, then red once a turn counts), "NO FLARES", and the lesson
  ("Turn hard across it. Flares: Square", or X, or Flare button) with each missile until two have been evaded, six at most
  (store key `missile-lesson`, "shown,evaded"; `game.arsenal.lesson`). A hit reddens the edge it came from (`#flash.from`). All of it is written at `hud.warnY` (hud.js), under the
  horizon's mark: where "MISSILE" used to stand the radio's line and the notices lay on top of it.
- **The player's own missiles at a ground target** come in over the crest in front of it (up to 40 m high until 150 m out):
  the lock looks from 30 m above a site, and they used to fly into the slope it had looked over.

**Explosions** (`explode`): a flash and a wide glare, a fireball that rolls and turns to black smoke (particle kind
`'boil'`), smoke that stays four to seven seconds and drifts (`'soot'`), sparks drawn as streaks (`Sprites.streak`), and
three burning pieces with trails (`'ember'`). Fewer of each for a small one or one over 6 km off. The same draw calls;
six at once cost 0.26 ms a frame of script in Node, 0.13 before. **Smoke trails** now cost only as far as there is smoke
(`Ribbons.rebuild` stops at the end of the trail): a fifth less script, and nothing invisible is drawn.

**Burners**: `combat.setPlume(P, reach)` takes the LOOK part's `buildPlume()` and draws every enemy and friendly burner
inside `reach` (1,600 m) with it, in one draw call; the arsenal does this by itself once somebody sets `game.buildPlume` to that
maker (before the parts are installed, or before flying starts). Without it, and further off, the three puffs as before.

**The wingman** flies in the player's own frame (`f.frame`, which follows the player's as late as the chase camera
does) and pulls when the player pulls (`combat.wayA`). `tools/weaponstationtest.node.mjs` looks through the game's own camera:
on a wide screen it is in the picture all the time through hard turns both ways, a full pull, quick reversals, a loop and a
roll-and-pull (before: 55, 12, 54, 68 and 16% of the time for the first five).

Tests: `node tools/weaponfairtest.node.mjs [shots] [report]` (24 shots for each aircraft, level and pilot unless said; 110
takes a minute and is what the numbers were set by), `node tools/weaponstationtest.node.mjs`, the end of
`weaponuitest`, and in the real game `flock -w 300 /tmp/chrome.lock node tools/weaponfairtest.chrome.mjs` (a break, a flare,
and doing nothing, with pictures; 23 s). Staged pictures: `tools/weaponfairshots.mjs`. **How forgiving it is** (30 shots an
aircraft, Normal, begun half a second after launch): full stick any way, up, down, left or right, no hits; seven tenths of the
stick, 10 in 100. Begun a second and a half before it arrives: 1 to 12 in 100 with full stick, 86 with seven tenths.

## Round 10: enemies with ideas

**The jammer** (`src/big-foes.js`, `KINDS.jammer`, `JAM`). While one flies, no jet within 6,000 m of it can be locked from
further than 2,000 / 1,500 / 1,200 m (Easy / Normal / Hard); it can be itself, from as far as ever. `combat.jammer` (the
nearest one, or null), `e.jammed`, `combat.targetJammed`, news `jam` (the jammer, or null when the last is gone). It stays
2.7 km beyond the middle of its escorts; alone it runs, never further than 9 km. The next-target control goes straight
to it from a jet it hides. `src/jam-show.js` draws all of it: noise on the radar, JAMMED, "JAMMER: HIT THIS FIRST", an arrow when it is
out of the picture. From the pilot's seat the radar is a cockpit screen, and shows no noise yet.

**The gunship** (`big-foes.js`, `KINDS.gunship`). `spawn(1, { kind: 'gunship' })` hunts the nearest friend, then the player. With
`goal: { x, z }` it circles that place; with `hunt: [things]` it goes for the nearest of them that is not `alive: false`: each needs a `pos`
and may have `hurt(armour, gunship)`, called as rounds strike (news `gunship:hit` as well), so a mission keeps its own count. Its guns reach from
24 degrees below its wings to 52 above: straight above it is the place to be. `facing(e, dir)` says what a hit does by its
direction; news `armoured` when a round is wasted on the belly.

**Shapes**: a kind that `ENEMY_KINDS` in `src/enemy-shapes.js` does not have yet is drawn from its stand-in's (`STAND_IN`), tinted. As soon
as it is in that list under the same name its own is used, and nothing here needs touching. For the gunship, `anchors.turrets` (two places, one a
side) is where its rounds leave from, if it is there.

**Waves**: from the sixth, a jammer in 6, 11, 16 ... and a gunship in 8, 13, 18 ..., each with four fighters.

**Moves** (`src/pilots.js`, which explains each and its answer): break, scissors, dive, yo-yo, drag, and an ace's favourite, one of
over, cut, roll (`e.trick`; `spawn` takes `trick`). `PILOTS` says what each level's pilots know, how long they wait between two, and how many may be at it at
once. Fighters sent together are pairs (`e.pal` the second's leader, `e.second` the leader's second): one goes for the player's front, one for
his back. News `enemyMove` (the jet, the move). A missile coming in always comes first. Add a move in three places: `LASTS`, `choose`, `fly`.
How long a wave takes the stand-in pilot (seconds, before and now): Easy 36 and 37, Normal 45 and 47, Hard 48 and 51.

**Millstone and Noonfire** (`src/new-weapons.js`; marks and sounds in `src/weapon-marks.js`). `combat.drop` is the circle, `combat.beam` the
beam. A press lights the beam for three seconds; it goes out when its target does, and cools only for as long as it burnt. One draw call while it is lit.

**Blasts on the surface**: `combat.groundBlast(pos, k, sea)`: the blast of `explode`, with dust, a climbing column and clods on land, or a water column and
foam on the sea. Ground targets, ships and the bomb use it. Particle kinds `dust foam spout clod`.

**Garbage**: `prepare` made 78 KB a frame in a busy fight and `update` 52; now 12 and 41 (Node, with the measuring's own share in both). Numbers
handed to a call that the browser does not fold into its caller are each made into an object, and so is every step of a `for ... of` in a
loop that is not compiled yet: hence `_drawParts` with its one `S.add`, and the counted loops.

Tests: `node tools/weaponmovetest.node.mjs` (`time` alone: only how long waves take), `node tools/weaponnewtest.node.mjs`. Staged pictures: `tools/weaponnewshots.mjs [names]`.

## Round 11: hits you can feel

**Files.** `src/hits.js` (what a hit looks like: `hurtShows`, `gunStrike`, `burst`, `scrap`, `sparks`, `motorLights`, `corkscrew`, `rockAhead`,
`rockBurst`), `src/chutes.js` (the crews that get out), `src/hurt-show.js` (the player's own jet when hurt, and the feel of a round striking).

**A hurt jet** shows how far gone it is by the share of armour lost (`STAGES` 0.24, 0.48, 0.72; `stageOf(e)`, kept in `e.trailLv`; 4 is not used, and a
falling one is 3): a thin white trail; black smoke and a flicker of fire; burning, with scraps coming off and one wing dropping (`e.droop`, seen only: how it
flies is `pilots.js`' business). Every missile hit that does not kill throws fire and scraps.

**Crews** (`combat.chutes`): some of those shot down get out (`CHANCE`, by kind; a drone never, a friend and the player always). They are not in `enemies`, so
nothing can lock, aim at or hit them. Six at most, two draw calls while there are any (150 and 108 triangles each). News `eject` (the friend, or null; where).

**The gun** trembles as it fires and knocks as it hits: `gunhit` (where, what was hit) drives the camera and the controller from `hurt-show.js`. Particle kind `glint` is
a spark drawn along the way it left what it came off (`p.rx ry rz`), not along the way that was flying.

**Smoke** (`Ribbons` in `effects.js`): ten seconds, lit by the sun (`ribbons.sun`, set each frame), thick where the motor lit (`puff`), curling with age. `feed`'s last
number is how much longer a straight trail may go without a new length. When every trail is in use the oldest closed one is given up. Eighteen trails now take
0.15 ms where twelve took 0.45 (Node, this machine): how each length wanders is settled as it is laid, not worked out again every frame.

**Rock** stops every missile: `rockAhead` looks every 12 m along the step (a step can be 50 m), at the ground and at the gorge's arches (`combat.arch`, set by
`arsenal.js`), and `rockBurst` throws dust off the way the rock faces. News `rock` (where).

**The player's jet**: past half its armour the display stutters (`cutOut`: 3 to 5% of the time, never while a missile is after the player) and a red lamp
lights on the panel (`seat.warn` in `src/aircraft/cockpits.js` says where; body classes `hurt-1 hurt-2 cut-out`).

**Which weapon for what**: `node tools/weaponmatch.node.mjs [levels] [tries] [weapons] [enemies]` flies each one against each enemy and prints seconds and presses. The
stand-in pilot is poor at coming round for a second pass, so read a dash against ships as "not in one pass". The table of round 13 is at the end of this guide.

Tests: `node tools/weaponhittest.node.mjs`. Staged pictures: `tools/weaponhitshots.mjs [names]`.

## Round 12: how things come apart

**Six ends** (`src/ends.js`, `combat.ends`). `chooseEnd` weighs them by what hit it, on which side and how far aft (`ends.struck`, `struckAt`: set by whoever sets
off a hit), its height, whether that is over the sea, and its kind: `dive` (burning all the way), `roll` (one engine out), `wing` (a wing gone, a flat spin), `parts`
(nose, two wings and tail, each for itself), `ball` (a fireball, two parts go on), `skip` (under 320 m over the sea: it comes down on the water, touches up to three
times, ploughs in, goes under by the nose). `ends.force = 'wing'` makes every end that one (tests, pictures); '' puts the choice back. A jet more than 9 km off
keeps to the ends that leave it whole. (Friends and named aces break up too since round 13: see there.)

**Cut shapes**: `cutShape(kind)` takes the close enemy shape apart: the closed pieces it was built from say what is wing (and what hangs on it), and the body is cut
through along a ragged line and closed with a burnt hollow. A kind that is added to `enemy-shapes.js` is cut with no more said, `CUT[kind]` says where the body
snaps. A broken jet is one call to draw: the four parts are one shape and the shader moves each corner by its part's matrix (`uPart`, by `gl_InstanceID`). `HULKS`
(6) broken jets at once. Cut on the title screen, one kind every four frames. Look at one: `node tools/shapeview.mjs x.png "-14,7,-16;0,0,0;45" "[[S.buildBroken('ace',2)]]"`.

**What stays** (`src/scars.js`, `combat.scars.add(pos, land, size, fire, life)`): at sea a ring of foam and, with fire, burning oil for a minute; on land a crater
along the slope, fire and a black column. A glide bomb leaves a crater that smokes, a stray missile a burnt patch on open ground. Ten at once, one mesh. `scars.fire(...)` draws any fire with its smoke from the clock alone, no puffs from the pool: ships
that are hurt or sinking and wrecked sites burn by it too (`surfaceFires` in `src/hits-surface.js`), so the replay shows them with nothing recorded.

**Ships, sites, land, sea** (`src/hits-surface.js`): `steelHit` and `steelRound` (sparks, plates), `groundRound` (earth, or stone where it is steep or high),
`waterRound` and `waterColumn` (a tracer that ends in the sea has `wet` set), `cookOff` (what is stored in a site going up: seven for a depot, the last the big one).
News `'splash'` (where, how big).

**For the replay**: tape.js keeps `ends.code(e)` in the byte that holds the burner of a living jet; replay.js calls `ends.mirror` and `ends.again`.

**The player's own end**: `_hurt` sends up water or earth if it happens near the surface; the wreck the camera watches (`playerWreck`, a puff) stops where it
comes down (`down`) and burns there. Anything that goes into the side of a cliff (`CLIFF`: the ground there is 18 m or more above it) goes off where it strikes, with no crater.

**Garbage**: every missile is a `class Missile`, every puff a `class Puff`: a new field goes in there. `_spawn` looks for a free puff from where it left off.

Tests: `node tools/weaponendtest.node.mjs [show]`. Staged pictures: `tools/weaponendshots.mjs [names]`. Without a browser: `node tools/weaponfirelook.mjs && python3 -I
tools/weaponfirelook.py` draws the fires, smoke and spray of eight scenes as the sprite shader would (`shots/firelook.png`).

## Round 13: leaner smoke, more that breaks, a better bomb

**What smoke costs** (`node tools/weaponfill.node.mjs [src folder] [kinds]`: two whole fights, the puffs laid out and the area they paint, in screens). What it fills is small and
always was: 0.03 to 0.04 of a screen on average, 0.2 in the worst twentieth of the frames. What had grown was the number of puffs. Now (mean / 95 in 100 / most):

| | round 11 | round 12 | round 13 |
|---|---|---|---|
| fight at 1900 m, a kill every 2.5 s | 96 / 192 / 269 | 127 / 250 / 386 | 55 / 140 / 189 |
| low over burning ships | 138 / 236 / 273 | 232 / 385 / 457 | 35 / 78 / 147 |

- What is outside the picture is not laid out, nor smoke under two points across: `Sprites.look(camera, tall)` (called by `prepare`) says who is looking, `sprites.seen(where, reach)` answers; `_drawParts` asks
  for every puff (written out there), `_drawJets` once a jet, `scars.fire` once a fire. So `sprites.count` is what is SEEN: a test that counts puffs must look at them. Do not put the question
  inside `add`: a bigger `add` is no longer folded into its callers, and each number handed to it becomes garbage (18 KB a frame, measured). Smoke the eye flies into thins out and what it is inside of is not drawn.
- Trails (`Ribbons.rebuild(cam, now, view)`) that lie wholly outside the picture are laid out every fourth frame while something is at their head, every ninth after that.
- `node --expose-gc --max-semi-space-size=128 tools/weapongarbage.node.mjs src [another src]` times `prepare` for a still scene of 224 puffs, two versions turn about: looking at it the same as before
  (about 0.1 ms here, both), looking the other way 0.01 ms (0.12 before); 2.3 KB of garbage a frame (2.8).
- Smoke is drawn out along its way (`streak`) in place of strings of round puffs: a fire's column is 6 (was 10), its flames 3 (5), the fire on a falling jet 3 (7), on a loose part 2 (4), a flare's
  trail half as many (kind `'wake'`: `rx ry rz` is half its length). A long puff is lit as it stands (`vTurn`).

**What a puff looks like** (the sprite shader in `src/effects.js`). Nearly all of the game's noise lies between 0.35 and 0.65, so a puff was a ball and a flame an egg in one flat yellow, though the old
bench drew them ragged (it had a stronger noise of its own). The shader now spreads the noise over the whole range, and fire has a heat: bright yellow in the middle, orange, then dull red at the rim, and it hides
what is behind it (a red rim laid over blue sky came out pink). No texture and no look-up more. `tools/weaponfirelook.py` reads the game's own noise now (`old` after its name: fire as it was), so what it shows is what the phone shows, but for the last picture's tones.

**What breaks**: friends and named aces (`cutCraft`: their far-off shape cut by planes; what sticks out past 0.3 of the half span and hangs together with the widest lot is the wing).
`combat._friendKind` tells `ends.expect(F)`, and the shape is cut in a frame of its own soon after; its mesh is `ends.mesh['*' + id]`. A hulk has a colour (`r g b`: an ace's own). A helicopter's
`wing` end takes its tail off and it turns round and round, at any height. A big one (size 1.6 and more, not a helicopter) hit below 53 of 100 loses the engine nearest to the blow
(`e.pipe`: which nozzle; -1: none; news `'engine:out'`): that pipe is dark, fire and smoke come from it, and it is likely to go down rolling to that side. Wrecks keep eight tenths of their paint (they were black).

**The glide bomb**: the circle (`combat.drop`) comes back along the line of flight to what lies nearer than its reach, passes over what a bomb already in the air is enough for, and takes the parts of the
cruiser and of a submarine that is up (seven tenths of its damage and a third of its splash; never the flying fortress).

**Fair**: on Normal nobody locks on for 3 s after a hit (`FAIR.normal.rest` 4.6 less the lock's 1.6; it was 2.4 s). PILOTS' audit of round 13 found every guided missile within the rules.

**Which weapon for what** (`tools/weaponmatch.node.mjs normal 3`, round 13): seconds to the last kill (presses); of a great ship, how much was gone in 90 seconds; a dash: not done in 90 seconds.

| | gun | missile | Quartet | Sunlance | Cinder | Millstone | Noonfire |
|---|---|---|---|---|---|---|---|
| fighter | 15 | 8 (4) | 7 (1) | **5 (1)** | 16 (2) | | 7 (1) |
| ace | 26 | 9 (4) | 8 (1) | 20 (4) | 65 (5) | | **6 (1)** |
| heavy | 28 | 21 (6) | 20 (2) | 25 (4) | **9 (1)** | | **9 (1)** |
| jammer | 18 | 11 (6) | 10 (1) | **9 (2)** | 16 (1) | | **9 (1)** |
| gunship | 42 | 27 (10) | 22 (3) | 60 (4) | 19 (1) | | **10 (1)** |
| four fighters | 63 | 36 (14) | 42 (7) | 40 (6) | 83 (7) | | **30 (4)** |
| six drones | - | 33 (14) | **24 (4)** | 38 (6) | - | | 52 (6) |
| two helicopters and a carrier | - | 65 (6) | **16 (2)** | - | 88 (3) | | 24 (3) |
| three winged missiles crossing | - | 19 (10) | **14 (2)** | - | - | | - |
| cargo ship | - | 13 (4) | 15 (2) | **10 (2)** | 15 (1) | 17 (1) | 13 (1) |
| escort | - | 15 (6) | - | **13 (3)** | - | 17 (1) | - |
| gun site | - | 10 (4) | 11 (1) | **6 (1)** | 13 (1) | 15 (1) | 11 (1) |
| station: gun, missiles, radar | - | - | **14 (2)** | **14 (3)** | - | 16 (3) | 53 (4) |
| submarine | - | 20% (12) | 55% (5) | 20% (4) | 4% (5) | **74% (3)** | 14% (2) |
| cruiser | - | 21% (8) | 39% (4) | 21% (3) | - | **68% (4)** | 9% (1) |

The cards (`about` in `src/weapon-data.js`) say the same in a sentence; change both together. Pictures of the ends from where the player sees them: `tools/weaponendseen.mjs`
(he is carried along behind what falls; `splash` is a bomber meeting the sea).

## Round 14
- **Ground targets are machines** (sites.js, `Build`: boxes, tubes, plates and a pad with earth banked against it, each piece with its
  own normals and darker toward the ground): 850 to 1,090 triangles a site with its moving part (60 to 220 before), the calls to draw as before,
  at most twelve sites. The muzzles are where they were. The gun house is a drum lying across, so that it looks right at any
  height of its barrels. Pictures without a browser: `buildSitePreview`; in the game: `tools/sitesseen.mjs`.
- **Smoke close to the eye** (combat.js, `_drawParts`): smoke and fire thin out from 1.7 of their own size away and are not drawn inside 0.75;
  and where large puffs lie over one another more than `ROOM` screens deep only some are drawn, always the same ones
  (`crowd`, last frame's count; `keep`, the share drawn, which moves slowly). `node tools/weaponthrough.node.mjs [src]`
  flies through what was just shot down: the worst frame was 17 screens, now 5 to 6.
- **A depot's flames** are drawn after the fight's own puffs (`surfaceFires`, turn 2), seven tongues of them, and its
  blasts leave less soot (`explode(pos, k, soot)`). `node tools/weaponfirelook.mjs depot` draws it from the blow to the long burning.
- **A motor's flash** (hits.js, `motorLights`) is as wide as its distance from the camera bears: seen from behind the player's own jet it was a plain white disc a sixth of the picture wide.
