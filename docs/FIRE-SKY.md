# Smokeholm: sky, the mountain that blows, ash, lightning (SMOKE, round 43)

| What | Where |
| --- | --- |
| Ten skies (and `forgemorning`), their grades, which way the wind blows (`WIND`) | `src/areas/fire-sky.js` (plain numbers, runs in Node) |
| Eruptions, falling rocks, fountains, the wall of fire, jets out of the sea, steam, lightning: what happens and to whom | `src/eruption.js` (`VOLCANO`, one for the whole country; plain numbers, runs in Node) |
| What is seen of all that | `src/eruption-look.js` |
| Ash one flies into | `src/ash.js` (`game.scenery.ashes`, `game.scenery.ash(x, y, z)`) |
| What ties them to the country: sound, shaking, light, the flash, who steps the clock | `src/areas/fire-air.js` |
| The clock, the rings of falling rocks, the marks of the dark | `src/smoke-show.js` |

**Skies.** 51 `ember`, 52 `steam`, 53 `burnlight`, 54 `ashfall`, 55 `noon`, 56 `sulfur`, 57 `dusk`, 58 `dryflash`, 59 `ashglow`, 60 `forge` turning into `forgemorning` (`game.scenery.changeSky('forgemorning', 40)`). `overcast`, `night`, `dawn` stand for ashfall, burnlight, ember. New words in a sky: `gap.pale`, `gap.deep` (the colors of the bright rim and of the dark over it), `gap.torn` (how ragged its edge is), a fifth number of `snows`: the color of what falls (ash); `disc` under 5: the sun is a coin before the sky, not a lamp in it.
Brightness, mean of the lower half of 844 x 390 with the whole island in it (`tools/smokebright.py`): by day 87 (ember) to 106 (steam), ashfall 87, sulfur 96, dusk 77, ashglow 62 to 70; by night burnlight 61, forge 61, dryflash 63. Lift the dark with the grade's `black` and `power` and with `landAmb`, never with more sun.

**The mountain.** `const V = game.scenery.volcano` (head of src/eruption.js says all). `V.blow({ wait: 4, k: 1, bombs: 22, aim: [[x, z], ...] })`: every rock has its place and its second known ahead (`B.bombs[i].x1, .z1, .t1`; they land 16 to 31 s after the blast). It goes by the fight's own clock (`tick`), so that a pause stops it; in Node the tests step it. `V.mine = true`: what it destroys counts as his. Its column is 6.4 km high, 600 m across at the vent, 5 km at its head; inside it 22 a second of a hundred. It feeds for 48 s and is gone after two minutes; the quiet plume is cut off at the vent and comes back slowly.

**How a plume is drawn.** Not cards: half a tube, always the half that is turned to the eye (all of it, looked at along its length), bent as `riseOf`, `driftOf`, `wideOf` say, so what is seen and what is asked (`plumeAt`) are one. On it lies the face of a real slab of boiling soot (`art/boil.webp`, which the game had already), sent up with the smoke and taken twice as large each time the smoke has grown to twice the width (as src/smoke-body.js does). It pushes the corners out as well, so the outline is its own. One layer, no sorting: triangles from the foot up when he is above, from the head down when he is below. The great one is drawn once more into the depth alone, so that what stands behind it is hidden.
What went wrong on the way: short waves in the width are the rings of a worm; steam with all its small forms is crumpled paper, blurred too far it is a net; a tube that thins out by getting transparent is glass, it has to come apart in holes (`old`); a `//` in the middle of a long line of shader takes the rest of the line with it (tools/areasglsltest.node.mjs has all of these shaders now).

**Costs.** The quiet day: 2 draws and one into the depth, some 15,000 triangles. A blast at its worst: column, depth, small plumes, tails, ring, bolt (6), some 35,000. The wall of fire: wall, bank, lumps (3), 8,000. Everything out of buffers made with the country; per frame only a few numbers a plume are sent.

**Ash.** Nobody has any who does not ask: `A.ask(); A.bank({ x, z, y, long, high, wide })`. In thick ash locks reach a third as far, and after 8 s the engine gives 70 % until 4 s after he is out.

**Lightning.** `V.bolt(a, b)`; `s.slow` stretches it; after dark it opens the iris for an instant (`post.dim`), and `V.sheet(x, y, z, k)` lights the cloud alone. Never more than two pulses, never closer than some two seconds.

Tools: `node tools/smokenode.node.mjs` (the numbers), `SHOTS=./smokeshots.mjs ONLY=o56,g56,d58,h58,l58 TAG=s node tools/act6real.chrome.mjs` (chosen moments).
