# The carrier's deck from close by (DECK bot, round 13)

`src/carrier-deck.js` (class `DeckClose`, reached as `game.carrier.close`) is drawn within 1,300 m of the camera, over the ship itself
(`src/carrier.js`, FOES), and never on "Smoothest". The ship makes one, builds it (`ahead()` goes on into `close.steps()`), and calls
`close.draw()` and `close.glow()` at the end of its own. If a flight begins on a ship nobody built ahead, the deck is made 4 ms a frame from 4 km off.

| part | file | what |
|---|---|---|
| skin | `carrier-deck-look.js` SKIN_* | the whole deck worked out in the shader: coat, wear, rubber, oil, paint, numbers, cups, hatches, tracks, scrapes by the wires, wet, lamps, the player's own shadow |
| fittings | `carrier-deck-shape.js` | one shape: walkways, nets, rafts, whips, guns, sheaves, shuttle, landing officers' platform, the ball's box, island from close to, flags, 13 parked aircraft, 5 tugs, crane truck, carts, trolleys |
| crew | `carrier-crew.js` | 52 people, one instanced shape bent in the vertex shader; who, where and what they do is the list `PEOPLE` |
| their shadows | `carrier-deck-look.js` SHADE_* | a soft shape a head |

**Cost**: 4 draw calls (one less for the plain squadron, left out meanwhile), 83,000 triangles (budget of the task was 60,000: the crew is 29,000 of it),
5.7 MB of texture (shadow sheet 2.7, photograph 3.0 at 768 x 768), about 0.1 to 0.25 ms of script a frame. Skin: about 13 texture reads a pixel.

- **What of the plain ship is left out close by**: `ship.squad` is hidden, and `ship.hull.geometry` is swapped for `close.bare`, the same corners without every face
  that stands on the deck clear of the island (x < 21.55, 19.04 < y < 25.4; not the ball's stand) and without the pale rafts under the edge. So block people, tractors,
  the crane, trolleys and the painted number that FOES puts there show from far off only; nothing in his files has to change.
- **Shadows**: everything that stands is laid flat along the sun's rays into a 512 x 2048 sheet by the processor (3 ms a frame, again when the sun has moved 2 degrees against the ship); second byte: the dark under things.
- **Light** comes from `jet.sun`, `atmo.ambSky`, `jet.dark`, `game.scenery.rain`. Lamps are nought by day.
- **Moments**: `close.stage` `{ shot, stand, jet, trap, free, coming }` in seconds, read from `game.takeoff` and `game.landing.run`; `close.shake` 0 to 1 is how hard the deck trembles (for a camera). The shuttle runs with him and comes back.
- **`aCol.a`** says what a corner is (list at the top of FIT_VERT); 201 to 249 are thin bars, kept a pixel wide and left out when far thinner.
- A new person: a line in `PEOPLE`; keep off the run (13.4 m either side), 6.9 m off the catapult, and out of the cameras' way (`/home/claude/run/cameras.md`).

Tools: `node tools/deckview.mjs shots/x.png '[{"at":[2,19.7,-62],"look":[9,21,-46],"fov":40,"stand":2,"sky":"dusk"}]'` draws it without a browser (hull in my material; needs `/tmp/deckphoto.bin`,
the photograph as linear RGBA bytes, or goes without). `node tools/deckclosetest.node.mjs` checks cost, clearances, shadows, shaders. `tools/deckclose.chrome.mjs [cat,trap,wire] [sky] [quality]` is the real page.
