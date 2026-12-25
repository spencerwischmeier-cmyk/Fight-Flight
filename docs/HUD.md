# The display in flight

Everything that is read while flying: the flat canvas `#hudc` drawn by `src/hud.js` and those who draw on it after it, and the
page's own words over it (`.hud`, `#toast`, `#radio`, `#objective`). The missile's rules and lesson are in `docs/ARSENAL.md`.

**To look at it, no browser is needed**: `node tools/hudlook.mjs [scenes] [chase,cockpit] [844x390,...] [kill] [map]` flies the
real fight and the real display in Node on a canvas that writes an SVG, over a plain sky, in two seconds
(`shots/hud-<scene>.png`; the page's words are sketched in). The worst moments are in `tools/hudscenes.mjs`: `wave` (a jammer, a gunship, an ace, a missile), `fortress`,
`convoy`, `ground`. With `chrome` as the first word it takes the same pictures of the real page. Checks: `tools/hudtest.node.mjs`, `tools/hudhottest.node.mjs`.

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
- **Room** (`hud.room(x, y, w, h)`): a lesser word asks first and is left out if something is written there; `claim` takes a place without asking.
  The warning, the chosen target and the glass's boxes claim first. Whoever draws on `on('hud', ...)` should ask too.
- **Boxes** shrink from 1.5 km to 7 km; with more than four in the picture only those within 3 km keep their distance.
- **Kills** (`src/spots.js`): DOWN, SUNK or DESTROYED and the points at the spot for 1.5 s (a mission's own count, else the enemy's `score`), a cross on a
  jet that was hit, a friend's name in blue (SHARED KILL if the player had hit it within 12 s). It stands in front of `combat.onToast` and
  swallows the notices that would say the same; out of the picture the notice still comes.

## From the seat

`_glass` draws on the plate `hud.pane` in green with a green halo, cut off at its edge: the ladder, speed (G under it), height (Mach under
it), heading, flight-path marker, and since round 11 the chosen target and the gun's pipper (`_aim`). Off the plate the target has its usual box.
Nothing is boxed below `sill()`, where the instrument panel is. Cockpits with no glass keep the readouts and the ring.

## The radar and the big map

`_plan` draws both, `_blip` the shapes: a dart (jet, pointing the way it flies), diamond (ace), square (heavy, gunship), speck (drone), bar (ship), a mark for each kind of
site, a hollow blue ring (friend), a red dart (missile). A stem up or down: 450 m or more above or below. `_reach`: 3, 6 or 12
nautical miles by speed, the nearest enemy and the chosen one; the figure by the rim says which. The big map (`src/bigmap.js`): tap or hold the radar, hold the D-pad
down, or hold M; it reaches the goal and the base, names the islands, and goes away for a missile.
