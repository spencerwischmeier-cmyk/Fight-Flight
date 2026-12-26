# The view from inside (SEAT, since round 18)

What the pilot sees around them, on all twenty. Four files:

| file | what |
|---|---|
| `src/aircraft/cockpits.js` | the shapes, one row of `SPECS` for each aircraft (the ten newest: `cockpit` in their `src/aircraft/fit-<id>.js`); `docs/AIRCRAFT.md`, "The view from the seat", says how a row reads |
| `src/cockpit.js` | puts them up: live screens, dials, needles, levers, the lamp under the coaming |
| `src/cockpit-look.js` | what everything is made of and how it takes the light: `seatSurface`, `behindGlass`, `makeHood`, `lightSeat` once a frame |
| `src/jet.js` | builds it, hides the outside model's own frame and pilot, draws the shadow map tight round the seat |

## Seeing it

- `node tools/seatlab.mjs shots/x.jpg '[{"id":"sj50","sky":"night","heading":60,"yaw":-30,"pitch":-15,"bank":10,"wet":1,"fov":58}]' 844 390 1`: **no browser, no queue.** The game's own `Jet`,
  cockpit, shaders, shadows and reflections, drawn by the real three.js: `tools/glrecord.mjs` stands in for the graphics card and writes down every call, `tools/glreplay.py` makes them on this machine's
  software graphics, `tools/gradelab.py` grades the picture as the game does. Outside there is a sky and a flat sea. Half a minute on a quiet machine. The sun stands where `src/sky.js` puts it (noon: 65
  degrees): `heading` 245 has it behind the pilot, and then the bow and the pilot's own helmet throw their shadows on the panel. The two gl tools know nothing of cockpits: any part can draw with them.
- `W=640 H=300 node tools/seatlook.mjs shots/x.jpg '[...]' 2`: the same views in the real page, flight display and all (needs the browser).
- `ID=sj50 node tools/seatview.mjs shots/x.png`: bare shapes, two seconds.

## Materials

Every corner carries a `kind` (`KIND`: paint 0, coaming 1, metal 2, rubber 3, glass 4, cloth 5, screen plastic 6, lamp 7), and `seatSurface` gives each its own shine, wear and weave from it. The old
rule (told by how light the colour is) only holds for a shape without kinds. `uv` is not a picture's place: from -1 to 1 it runs across a face of a box or a key (`face`, not `quad`), and the shader rubs its
edges bright and prints a few pale marks on keys; over 1.5 it is a mirror's face, whose picture (sky, sea, a leaning horizon, the sun) is worked out there. Keep new pieces to those.

- The pilot's helmet and shoulders (three balls round the eye) take the sun off the panel; the frame does it through the real shadow map.
- Red and amber lamps are warnings and stay dark: `src/hurt-show.js` lights them. Green ones and the pale placards glow after dark (`uGlowing`).
- By day the screens' light on other things is left out, by night the pilot's shadow: each pays for the other.
- `userData.near` on a material keeps the mist sum of `withVeil` (jet.js) out of it: nothing an arm's length off has cloud in front.

## Glass

`makeHood`: the line of sight is thrown back by the curve of the glass; it finds the sky, the sea, the tub or the pilot's helmet, and a twelfth of that is laid over the view. Dust sits low along the frame. Then the scratches
round the sun, the screens' image after dark, and rain. Straight ahead it throws back the black coaming, which is nothing: nothing is ever laid over the target.

## Instruments

- The horizon (screen or dial) is worked out on the chip from `uTilt` (`seatHorizon`): sharp at any size, smooth, nothing drawn or sent. Its map is only the figures 30, 60 and 90, painted once. It is a branch of the
  same two programs, so no aircraft needs a shader another had not.
- The radar screen has the heading and a mark for north; the status screen's bar is the engine (its mark: full power without the burner).
- After moving anything, look for what hides an instrument from the eye: `tools/cockpitstest.node.mjs`.

## Shapes: what round 18 learned

- The windscreen's bow is the longest line in the picture: its points lie closest at the crown (`spline`) and its line is eased, or it is a polygon against the sky.
- `box` leaves out the underside of what is under the eye and the far side of what is ahead of it. A cockpit with its levers, hands and legs stays under 6,800 triangles (`cockpitstest`).
- Thin bright lines flicker: the head-up plate's cut edges are in its shader (`glassPlate`), covered by share. Do the same for any other line under two millimetres.
- Lab pictures show the aircraft in primer (pale sills): the game's own paint is not there.
