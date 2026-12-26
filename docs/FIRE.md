# Fire, smoke and trails

What burns, smokes, splashes and streaks, and how to look at it without waiting for the browser.

## The picture it is all drawn from

`art/smoke.webp` (150 KB; 5.6 MB on the card) is made by `python3 tools/bakesmoke.py` (`tools/bakesmoke.c`, 20 seconds of processor): real clouds of
soot worked out in a box, bulges on bulges, with light let in from six sides. Each point says how much the smoke hides (a), how bright it is with
light from all round (b) and which way that leans (r right, g up). So one look-up gives a flat puff its bright side, its dark side and the shadow
of each bulge, wherever the sun is. `src/smoke-picture.js` fetches and unpacks it and holds one uniform, `SMOKE`, that every shader shares; until it has
come the same places hold plain round balls.

| rows (of 1024) | what |
|---|---|
| 0 to 255 | four lumps of hard, rolling smoke (blasts, columns, dust) |
| 256 to 511 | four lumps of old, soft, torn smoke |
| 512 to 767 | two tongues of flame (b: how hot), two jets of thrown water |
| 768 to 895, 896 to 1023 | two ropes of smoke that repeat along their length: fresh, and old and broken |

## Puffs (`Sprites` in `src/effects.js`)

`S.add(where, size, r, g, b, how much it covers, seed, rag, shade)`. `rag` says what it is:

- `0` a clean glow (lamps, sparks, flashes); with `shade` 2 a wide light that falls off from its middle (the glare of a blast)
- up to `1` old soft smoke; or, if it glows (r over 1), a flame, standing up, or along its `streak` with the tip at the far end
- `2` hard rolling smoke, with fire inside it if it glows: the fire shows in the creases and draws back into them as r falls
- `3` the same as dust, the colour of earth; `4` a jet of water; `5` soft smoke whatever it does

`seed`: its whole part says which lump, the rest how it is turned. Let the rest creep and the lump rolls; let the whole part change and it jumps to
another shape (`turned` in `src/combat.js` keeps them apart). Puffs stand by the world's up, not the picture's. `S.floor` is how high the ground is
under what is added next (0, the sea, unless somebody says): what would hang below it fades out there, or the land cuts the smoke along a ruled line. A blast asks the
ground once and each of its puffs keeps the answer (`p.floor`, `floorNow` in `src/combat.js`); `scars.fire` sets it from the height it burns at.
The light comes in two parts, `uSmokeSun` and `uSmokeSky` (`src/jet.js` sets both each frame), `uFireK` holds fire back at dusk and night (the eye is open wider: it came out cream), and the air lies in front of puffs and trails as it does on everything else.

## Trails

- `Ribbons` (`src/effects.js`): missiles, flares, wrecks, pieces, hurt aircraft. `run` is how many metres have been laid, so the bulges stay where they were left; seen
  end-on they are drawn longer by powers of two (`much`), or they were pressed flat into feathers.
- `Trail` (`src/jet.js`): the player's own. With `rope` 0.75 or 0.875 it is drawn from the ropes (engine smoke; contrail and spray); with none it is a thread (wingtips).

## The burner (`src/plume.js`)

Blue at the root, faint diamonds, orange where it mixes with the air, torn at the tail. `uGain`: half by day (set in `src/jet.js`, and for the others in `combat.prepare`).

## Looking at it

`node tools/firelab.mjs shots/x.jpg [burst back dusk night sea land trail chase falls hurt flares burner own]`: the real fight in plain Node, drawn with the
real shaders by the machine's graphics library. No browser, no queue, seconds a sheet. Sky and sea are plain, aircraft are left out, and the exposure is a guess: colour and
brightness are judged in the game (`tools/fireshots.mjs` for `tools/shot.mjs`). `node tools/firetest.node.mjs` checks shaders, picture and numbers; `node tools/weaponfill.node.mjs [folder]` says how much of the screen smoke fills.
