# The carrier (DECK bot, rounds 13, 14, 16, 17 and 19)

`src/carrier.js` sails her, `src/carrier-shape.js` and `carrier-island.js` are her shape (all three are DECK's since round 16; the wake is OCEAN's).
`src/carrier-deck.js` (class `DeckClose`, reached as `game.carrier.close`) draws her finely, never on "Smoothest": **her steel and the paint of her deck at every
distance**, wire to horizon (so there is one look and no change on the way in), and what stands on the deck within 1,300 m (`close.near`).
The ship makes one, builds it (`ahead()` goes on into `close.steps()`), and calls `close.draw()` and `close.glow()` at the end of its own. If a flight begins on
a ship nobody built ahead, the deck is made 4 ms a frame from 9 km off; until then, and on "Smoothest", she wears `src/fortress-look.js`.

**Her hull is one skin** (round 17): `sideAt(z, y, q)` in `carrier-shape.js` says how far out her side stands at any place and height, `water(d)` how broad she is at the waterline d metres
aft of the stem, `stemAt(y)` where the stem is. The shape, `solid()`, the anchors, the belt and the lamps in her side are all made from it. At the bow a knife with a hollow flare, rounded in
plan; amidships upright to 9 m, then out to the gallery's wall. `breadth()` in `carrier-wake.js` (OCEAN's) and `h` in its shader are the same sum as `water`: change them together.
In the steel, one way of measuring (`q`) runs over the whole bow: two would show a seam where they meet. **Openings in her side** (three at the stern, two below them, three on each side, the hangar behind the lift that
is down; since round 17 five on each side and the hangar's port door aft) are drawn by the steel as rooms with a far wall, floor and lamp: `room()` in `carrier-deck-hull.js`; to add one, add its box there.

| part | file | what |
|---|---|---|
| skin | `carrier-deck-look.js` SKIN_* | the whole deck worked out in the shader: coat, wear, rubber, oil, paint, numbers, cups, hatches, tracks, scrapes by the wires, wet, lamps, the player's own shadow |
| fittings | `carrier-deck-shape.js` | one shape: walkways, nets, rafts, whips, guns, sheaves, shuttle, landing officers' platform, the ball's box, island from close to, flags, parked aircraft, 5 tugs, crane truck, carts, trolleys |
| her steel | `carrier-deck-hull.js` | what `ship.hull` wears close by (`ship.hull.material` is swapped for `close.steel`, and back): plates, welds, dishing, patches, rust, salt, wet band, draught marks, light off the water, the deck's shadow down the sides, rooms behind the openings; on the island doors, portholes, louvres, boxes, pipes. Detail fades by how many pixels it has, not by distance |
| crew | `carrier-crew.js` | 52 people bent in the vertex shader; the nine nearest the camera (`NEAR`) in full (1,550 triangles each: creased jersey, float coat, gloves, goggles), the rest as the same man in 218; who, where and what they do is the list `PEOPLE` |
| parked aircraft | `carrier-deck-shape.js` `STAND`, `WHO`, `SQUADRONS` | thirteen of five kinds (sf26, gw34, vg31, nf12, lb09): the far-off shape cut and folded at `fold`, wheels where `STAND` says, round pipes with red covers, a squadron's colours on the fins (`WHO`: kind, squadron). A new kind: one line in `STAND` and its id in `KINDS` |
| helicopter | `carrier-heli.js` | keeps station off the starboard bow; part of the fittings' mesh (`aPlan.x` = 16), its blades turned in FIT_VERT; lamps in `close.glow` |
| escorts | `carrier-escort.js` | two of one ship, 1,750 m off either bow and quarter, in one draw call: 1,700 triangles each, 4,000 (rails, marks, people, whips) from under 1,350 m (`carrier.guards`). Hull from `beam(z, v)`, the same sum as `breadth` in the wake; `kin` says what each corner is made of for FOES' paint (`src/foe-worn.js`; 6.4: a side that is looked after). Built in steps after the deck |
| gulls | `carrier-deck-shape.js` `gulls`, FIT_VERT | thirteen in the wind off her stern, flown by the shader; none by night, in a storm, or past 700 m |
| their shadows | `carrier-deck-look.js` SHADE_* | a soft shape a head |

**What moves without a draw call of its own** (round 17): in the fittings a corner 1,000 m up belongs to the aircraft under tow and its tug (`TOWED`), 2,000 m up to the wings that open and fold
(`WINGS`, on `HERE[OPENS]`); FIT_VERT puts them where `uTow` (x, z, heading, the wings' angle), `uWingAt` and `uHinge` say. `_life()` in `carrier-deck.js` moves them, on the way from the lift (z 72)
forward (z 12) in a lane between the landing run and the island; it goes back abreast of the lift when somebody comes in and stands still while he runs out. The wings open as he stands on the
catapult (sound `wingFold`). `heliAt()` in `carrier-heli.js` flies the helicopter along her side, on her quarter while somebody lands (sound `heliFar`, heard at `HELI_AT`).
People: `'tow'` and `'drive'` have their places reckoned from the towed aircraft, `'walk'` goes to a second place and back (x1, z1, seconds ahead). The towed aircraft's shadow is one more of the people's shadows.
After dark (round 20): red floods at both ends of the island over the parked aircraft (`lamplight`), red lamps along the walkways (`glow`); points of light along the run and the foul line, wands in the directors' hands (`WANDS`), pools of the island's floodlights on the deck (`base * lamp * 3.2`).

**Since round 19**: the aircraft, the tow and the helicopter are the last faces of the fittings (`userData.planes`) and a mesh of their own over the same corners (`close.parked`), seen to 2,600 m; the plain squadron stands in only from 2,150 to 5,000 m.
The moving wings' shadow is worked out in the skin (the sheet holds what stands still). In the wet the skin asks three blocks (`stands`) whether the island is in the way of what it mirrors. Thin steam and spray are `mist` in `glow()`: light laid over, soft;
`puff` only from a fifth of cover up, thinner it is drawn as a few hard scraps. In a gale she buries her bow every 8.2 s.

**Cost**: 6 draw calls (one less for the plain squadron, left out meanwhile), 77,000 triangles at most (53,400 of them the fittings; parked aircraft about 20,000 of that, the helicopter 920), from 1,460 m on two (hull, skin),
5.7 MB of texture (shadow sheet 2.7, photograph 3.0 at 768 x 768), about 0.03 ms of script a frame here. Skin: about 14 texture reads a pixel; steel: 7.

- **What of the plain ship is left out**: the plates of the deck itself at every distance (`close.decked`, and `close.simply` for the far hull; the skin lies there alone, or the two would flicker). Close by `ship.squad` is hidden, and `ship.hull.geometry` is `close.bare`, the same corners without every face
  that stands on the deck clear of the island (x < 21.55, 19.04 < y < 25.4; not the ball's stand) without the pale rafts under the edge, the metre-wide windows of the island (portholes are drawn instead), the black beams over its galleries, and whatever he lists after `userData.plain`. So block people, tractors,
  the crane and trolleys show from far off only.
- **Shadows**: everything that stands is laid flat along the sun's rays into a 512 x 2048 sheet by the processor (3 ms a frame, again when the sun has moved 2 degrees against the ship); second byte: the dark under things.
- **Light** comes from `jet.sun`, `atmo.ambSky`, `jet.dark`, `game.scenery.rain`. Lamps are nought by day.
- **In a replay** the trap is acted out again from `game.replay.t` and `tape.trap`.
- **Moments**: `close.stage` `{ shot, stand, jet, trap, free, coming }` in seconds, read from `game.takeoff` and `game.landing.run`; `close.shake` 0 to 1 is how hard the deck trembles (for a camera). The shuttle runs with him and comes back.
- **`aCol.a`** says what a corner is (list at the top of FIT_VERT); 201 to 249 are thin bars, kept a pixel wide and left out when far thinner.
- A new person: a line in `PEOPLE`; keep off the run (13.4 m either side), 6.9 m off the catapult, and out of the cameras' way (`/home/claude/run/cameras.md`).

Tools: `node tools/decksheet.chrome.mjs [out] [names]`: one sheet of twelve pictures from the real page in one run. `node tools/deckview.mjs shots/x.png '[{"at":[2,19.7,-62],"look":[9,21,-46],"fov":40,"stand":2,"sky":"dusk"}]'` draws it without a browser (hull in `close.steel`, the wake, any distance; needs `/tmp/deckphoto.bin`,
the photograph as linear RGBA bytes, or goes without). `node tools/deckclosetest.node.mjs` checks cost, clearances, shadows, shaders. `tools/deckclose.chrome.mjs [cat,trap,wire] [sky] [quality]` is the real page.
