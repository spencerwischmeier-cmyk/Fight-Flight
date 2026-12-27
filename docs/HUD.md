# The display in flight

Everything that is read while flying: the flat canvas `#hudc` drawn by `src/hud.js` and those who draw on it after it, and the
page's own words over it (`.hud`, `#toast`, `#radio`, `#objective`). The missile's rules and lesson are in `docs/ARSENAL.md`.

**To look at it, no browser is needed**: `node tools/hudlook.mjs [scenes] [chase,cockpit] [844x390,...] [kill] [map]` flies the
real fight and the real display in Node on a canvas that writes an SVG, over a plain sky, in two seconds
(`shots/hud-<scene>.png`; the page's words are sketched in). The worst moments are in `tools/hudscenes.mjs`: `wave` (a jammer, a gunship, an ace, a missile), `fortress`,
`convoy`, `ground`. With `chrome` as the first word it takes the same pictures of the real page. Checks: `tools/hudtest.node.mjs`, `tools/hudhottest.node.mjs`, `tools/hudmarkstest.node.mjs`, `tools/schooltest.node.mjs`, `tools/hudlighttest.node.mjs`. The stand-in canvas is `tools/svgcanvas.mjs`. More scenes: `boss`, `cruiser`, `hideout`, `gates`, `guns`.

## Who has which place

| place | wide screen | upright |
| --- | --- | --- |
| readouts (`.hud`) | top left; from the seat with a glass only the lower rows (`body.on-glass`) | the same |
| the goal (`#objective`) | top, left of the buttons | under the readouts |
| notices (`#toast`) | high in the middle, just under the goal; hidden while a warning is up (`body.warned`) | under the goal |
| the one warning (`hud.word` at `hud.warnY`) | high in the middle, over the targets; over the glass from the seat | the same |
| radio (`#radio`) | a short block at the left, under the readouts; in the middle on the film and in menus | under the jet, over the buttons |
| a big enemy's health (`hud.boss`) | at the foot, left of the radar | over the radio |
| radar (`hud.radar`: x, y, r, range) | bottom middle | top right |

- **One warning at a time** (`_warnings`): TERRAIN or PULL UP, then MISSILE (with its distance: `src/warning.js`), then STALL; LOCKED ON and HIGH-G only when
  there is none. A missile is also seen without reading: a chevron on the ring with an arc that grows as it comes, or a ring that closes on it.
- **Hooks** (round 22, `src/warning.js`): from the moment a hard turn counts two hooks run in on `MISSILE 600 M` and are white and closed for the last 0.7 s; then `MISSED BY 14 M` in the same place (`src/shave.js`).
- While `#mission-banner` is up the words of the kills and of a near miss are held back.
- **Room** (`hud.room(x, y, w, h)`): a lesser word asks first and is left out if something is written there; `claim` takes a place without asking.
  The warning, the chosen target and the glass's boxes claim first. Whoever draws on `on('hud', ...)` should ask too.
- **Boxes** shrink from 1.5 km to 7 km; with more than four in the picture only those within 3 km keep their distance.
- **ON YOU** (round 20, `_onYou` in `src/hud.js`): an enemy fighter within 2 km behind, his nose on the player, for half a second: two thin amber chevrons on the missile's ring and how far off he is. Not while a warning is up, nor for the chosen target.
- **One after another** (round 20): kills of the player's own less than 10 s apart say `2 IN A ROW`, `3 IN A ROW` under their points (news `chain` (n, e), sent just before the `kill`; `combat.chain`; `combat.player.run` is the longest of the flight), and both missile rails are loaded again at once.
- **The gun striking** (`strikes` in `src/spots.js`): four short ticks round the jet, and what is left of its armour as a bar under its box for two seconds (after a missile that did not bring him down as well). SNAP TURN stands where HIGH-G does.
- **Kills** (`src/spots.js`): DOWN, SUNK or DESTROYED and the points at the spot for 1.5 s (a mission's own count, else the enemy's `score`), a cross on a
  jet that was hit, a friend's name in blue (SHARED KILL if the player had hit it within 12 s). It stands in front of `combat.onToast` and
  swallows the notices that would say the same; out of the picture the notice still comes.

## What lies over the enemy (round 23, `node tools/hudcover.node.mjs [seconds] [dice] [normal|large]`)

A whole fight with the real display: how much of the time is the chosen target covered, and by what. The words are not it (4 to 5 of them as a rule, 1% of the time; Large the same but for the readouts, 2.8 for 2.0). **His own jet is: 8 to 17%** by the box round it, 5% by its real outline. It makes way
(`WAY`, `_makeWay`, `_slide` in `src/flight.js`; `rig.quarry` set in `src/warning.js`; `tools/makewaytest.node.mjs`): as the target comes to lie behind it the jet slides down or up in the picture, the view itself staying where it is. Outside views only, not with "Shake and darkening" at none.
Round 24 made it a good deal calmer, because nobody had felt it: 1.8 m at most (3.6), started and stopped softly (at most two metres a second quicker or slower from one picture to the next; it was 45), never from one side to the other behind a target near its middle (2.5 to 3 times a minute before),
never for a target within three degrees of the nose, which he is aiming at. What is left of its use: a target that hangs behind the jet is seen after a fifth of a second as before; in a whole fight he is behind the real outline 3.6% of the time instead of 4.7 (`node tools/waydoubt.node.mjs`, also at 20 pictures a second).
It neither helps nor hinders with a target under the buttons: the far picture does not move.
**Small notices** (`SMALL` in `src/spots.js`: Miss, Missile evaded, Taking fire, Flak ...) come every ten to twenty seconds at most and never while a notice that says something is being read. The "You fly" card shows in the take-off film only.

## One hand for all of it (round 26)

Every word on the canvas is written by `wordAt(g, text, x, y)` and every line drawn by `lineOf(g, colour, width)` in `src/glare.js`: a thin dark edge (`WORD`, `LINE`, `EDGE`: they widen a little on white), never a thick outline.
Use them (or `hud._text`, `hud._stroke`, which do) and not strokes of your own. Two sizes of words: 11 for names and distances, 16 for the one warning; nothing under 11. The thumb buttons and all figures wear the narrow face (`--display`).
The chosen target: thin corners; a faint ring once it is in range; on that ring a bright arc as the lock comes; locked, the square runs in on him in a sixth of a second (`_lock`, `_lockAt`) with a tick at the middle of each side. A missile out of the picture: a thin arc with a blade on it, thickest the way it comes from, thicker the nearer.
The arrow to a chosen target behind him passes over the radar, as the missile's arc does (`_lift`). `ZOOM=2 node tools/hudlook.mjs wave chase 852x393 white` shows it as sharp as a phone; `DPR=2` before the `chrome` form.

## Read on white (`src/glare.js`, round 13)

`game.hud.glare.level`, 0 to 3: how bright the picture is behind the words. Nothing is read back from the picture: the sky's table
(`atmo.sample`), the cloud map, the snow of the north and the last pass's own curve say it, for one of four places (`SPOTS`) every tenth
of a second. Up at once, down a step every 2.5 s; by night always 0. The canvas: `AMBER`, `EDGE`, `HALO`, `DIM`, `WORD`, `LINE` are **live
imports** from `glare.js` that change with it, so draw with them and never keep one to compare with later. The page: `body[data-glare]`, rules
beside `.big-hud` in `index.html`. `glare.fixed = 3` holds it for a picture. `tools/hudglare.chrome.mjs`: six staged pictures (mist, snow, sun,
night, seat, upright) and what it thought beside how bright they really are.

## Marks give way (`src/plates.js`, round 13)

`hud.plates`: where the page's own words lie (readouts, goal, radio, buttons at the top, the school's card, the "You fly" card, Land), told by a
ResizeObserver, one looked at afresh each second. They are claimed first, so `room` keeps lesser words off them. `hud.faint(x, y, w, h)`: does it lie
on one? A far box is then a ghost with no words, the chosen one fainter with its words beside. `hud.give(x, y, w, t, b)`: the nearest clear place, for marks
that may slide (base, mission, carrier). **New words on the page in flight? Add their selector to `WHO`.**

## A missile out of the picture (round 13)

`hud._way(p)`: ahead and above is the top of the ring, a side the side, below the foot, and **behind is the foot too** (it used to flicker from side to side dead
astern); BEHIND, BELOW or ABOVE beside it (`_wayWord`). On a wide screen its foot is lifted over the radar (`_lift`). From the seat, one hidden by the
instrument panel counts as out of the picture. The arrow of a lock (`warning.js`) goes the same way. Ten cases: `tools/hudlighttest.node.mjs`.

## From the seat

`_glass` draws on the plate `hud.pane` in green with a green halo, cut off at its edge: the ladder, speed (G under it), height (Mach under
it), heading, flight-path marker, and since round 11 the chosen target and the gun's pipper (`_aim`). Off the plate the target has its usual box.
Nothing is boxed below `sill()`, where the instrument panel is. Cockpits with no glass keep the readouts and the ring.

## The radar and the big map

`_plan` draws both, `_blip` the shapes: a dart (jet, pointing the way it flies), diamond (ace), square (heavy, gunship), speck (drone), bar (ship), a mark for each kind of
site, a hollow blue ring (friend), a red dart (missile). A stem up or down: 450 m or more above or below. `_reach`: 3, 6 or 12
nautical miles by speed, the nearest enemy and the chosen one; the figure by the rim says which. The big map (`src/bigmap.js`): tap the radar, hold the D-pad
down, or hold M; it reaches the goal and the base, names the islands, and goes away for a missile.
**The radar takes no touches of its own** (round 12): a steering thumb comes down there. `src/bigmap.js` stands in front of
`controls.on.tap` (a touch under 0.45 s that never moved 12 px, `src/controls.js`) and keeps the taps that fall on the round map.

## Marks on great ships, targets taken, gates (`src/marks.js`)

A shape for each kind of part (ring: engine; big ring: core; arrowhead: launcher; ring and dot: radar; square: turret) and one of
each kind named, the one nearest the nose: beside its part close by, in a column at the ship's side with hair lines when the parts are
crowded together (under 230 px). The chosen part keeps the usual box, its name at the right. Past 2.6 km her own name stands over her.
`hud.partShapes` tells `src/fortress.js` to leave its plain marks out. A blue dart at a box's corner: a wingman is after that one. The
hideout's mouth: SHUT with a bar (and how many posts must go first), or OPEN and for how many seconds; faint while rock hides it.

## Guns at the player (`newGuns` and `gunMarks` in `src/warning.js`, round 13)

Three amber dashes running in from the ring, on the side the rounds come from (places as for a missile; they step aside for its arc and for a lock's arrow,
and in from under the buttons). In the picture: four ticks round the place. Bright, with the word GUNS, for the first 2.5 s of a spell (ten quiet seconds
make a new one), then fainter. **A place is shown for 4.5 s and is known then**; it comes back for 1.6 s when he is hit from there, with 5 s between at least
(round 14: among four ships the dashes had stood there 87 per cent of the fight; now 31). Gone 1.6 s after the last round. Told by `foeGun` (every gun, twice a
second at most); `combat.gunfire.last === combat.now` says the round was at the player. A gun fired through `combat._foeRound` has all this by itself.
`node tools/gunswatch.node.mjs [normal]` flies whole fights and counts how long and how often they are up (over a minute; exits 1 if too much).

The warning in the middle is a place marks give way to as well (`hud._wp`, as wide as the lesson under it: `hud.lesson`); LOCK then goes under its box.

The carrier (`game.carrier.on`, `pos`, `heading`, `name`): a hollow blue bar on the radar lying as she lies, her name and distance in the picture from 700 m to
20 km. A submarine under water: a soft ring on the radar at `combat.submarine.goal`, where it will come up. While a landing is flown the display is
not drawn at all (`main.js`), so the approach signs have the whole picture.

## The landing's signs (`L.draw` in `src/landing.js`) and the films (round 14)

Speed at the left, height at the right (on the ship the ball at the left, speed at the right), the runway's outline and how far, where the wheels would touch,
and one short word in the sky over the far end (0.27 of the height, 0.36 upright). **Nothing over the runway's middle or his own aircraft**: the ball stops at half height,
the touch mark steps back over the start. To look: `node tools/hudland.mjs [field,ship] [sizes] [white] [large]`, no browser, ten seconds; the real page in three
skies, and the films: `tools/signlook.chrome.mjs`.

In a film the display is off the picture, by one rule in `index.html` ("The films"): `body.film` (take-off), `body.killcam`, `body.rolling` (the roll-out), `body.wreck` (a landing gone
wrong; its one notice stays). The radio's words stay in all of them. A medal won by the landing is told on the landing's own card. A new thing on the page in flight belongs in that rule too.

## Display size (`src/hud-size.js`)

`game.hud.size` (1 or 1.2), `game.hud.setSize('normal' | 'large')`, kept under `hud-size`; row `#row-size` in Settings, Picture, and in the pause menu (beside the frame rate on
a mission; in free flight only where the screen is over 420 high). The page
follows `body.big-hud`; the canvas's `font` gets a setter of ours that makes each font larger (none at Normal). The glass keeps its size.

## Flight school (`src/school.js`, `src/school-card.js`)

`game.begin({ mode: 'school' })`, or `game.school.start()`. Eleven steps in `STEPS`, each `{ id, name, line, begin(), run(dt, input) }`: `run`
says when it is done and leaves `S.cue` (which control: `CUES` in school-card.js, by touch, pad and keys) and `S.bar` (0 to 1). To add
one: a step, a cue, a line in `LINES`. Practice jets are the fight's own with quieter manners (`TAME`), brought back ahead of the player
when lost for six seconds. The practice missile goes through `combat._ask`, so it is as fair as any. Damage heals; `kill` pays nothing
(`src/hangar.js`). Leave: a tap, or on a controller D-pad left twice within three seconds (`padLeave` stands in front of `controls.on.swap`
while school is on). After the last thing the pilot flies on for 3.4 s, then the flight ends and the last page lies over the title. The control asked for wears the class `teach`. Offered once (store `school`) to somebody who has never flown (`flown`),
never while a test drives the page; `?school=1` offers it always, `?school=0` never. Pictures: `tools/schoollook.chrome.mjs`.

## Round 21

- **A missile close by (2,100 m) quietens the display**: `hud.tight` goes from 0 to 1 in a tenth of a second and back in half a one. The other boxes and arrows and the friends' rings go faint and lose their
  words; the chosen target, the warning and its chevron stay. Anybody who writes on the display (`hud` news) should ask `hud.tight > 0.5` first. Canvas calls in the worst frame: 118 to 102.
- **Riding behind a missile** the display is `hud.ride(r)`: brackets that close on the target, how far, the seconds left with a line that runs out, and at the end DOWN, HIT, SUNK, DESTROYED or MISSED.
- **Marks with words**: an entry of `hud.marks` may have `word` (kept inside the picture) and `held` (0 to 1: it fills up).
- Scenes `two`, `ride1`, `ride2`, `ride3` in `tools/hudscenes.mjs`.

