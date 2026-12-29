# The missions 36 to 40 (act 4, the Thousand Mouths): VEIL, round 35

First forms, whole from the briefing to the debrief, not reachable by the player (`ready: false`). What the act shares (`Reed`, `Unseen`, `Boats`, `river`) is MOUTHS': `src/mission-delta.js`, `src/unseen.js`, `src/mouths-boats.js`, `src/river-run.js`.
Reach them: `?rough&area=delta` in the address, then `game.missions.start('the-long-veil')`. Radio: packs 46 to 50 in `src/mission-lines-4.js` (113 lines; `/home/claude/run/lines/r35-veil.json` for the studio).

| | Name, place, sky | What is new in his hands |
| --- | --- | --- |
| 36 | **Stiltmarket**, `storm`, then `rainbow` | WHERE a thing is shot down: what falls on the roofs burns them. Fly close past a carrier and it breaks away over the water. Rain puts fire out, if it is given time; in the last part there is none |
| 37 | **Lantern Island**, `night`, then `dawn` | Missiles outside the fence, the gun alone inside it, along the fence: what misses a tower goes on into the huts |
| 38 | **The Long Veil**, `dawn` | In through a waterfall, through a mountain, out of a cliff; round again; and out before the roof comes down |
| 39 | **Firebreak**, `dusk` | He draws the line that others drop water on: low over each piece, before a fire that walks |
| 40 | **The Ferryman**, `deluge`, then `dawn` | The act's boss (BOSS': `src/ferryman.js`, docs/STAGE.md): climb over a wall of water, dive under burning sky |

`src/veil-kit.js`, `Veil` (from `Reed`): `stand(list)`: ground targets of the class's own, exactly where they are told (`y`: metres over the sea; `as`: a kind with no picture; `k`: numbers in place of the usual ones); the rules never hear of them, their points are a row. `fallen(list, f)`, `sleep(r)`, `hide(r)` (not in the fight at all: no box, no lock).
**A hidden one has lent its place back**: `combat.spawnSites` may give it to somebody else, so everything of a mission that hides is laid in one go, before anything is hidden. `air`: the clouds of `src/north-white.js` (needs `look: 'snow'` in the data). `RiverBoat`: Drover on a river that lies higher than the sea; he turns round on the spot while they climb in.

## The hall behind the Long Veil

`src/areas/delta-cave.js` (plain numbers): a line of 3,360 m: `caveAt(s, side)`, `alongCave(x, z)`, `halfAt`, `floorAt`, `roofAt`. The mountain in the grid of heights is whole; the hall is a hole in what is ASKED: `AREA.under(x, z, y)` (areas.js `heightAt`): the floor for whoever is in it, else null. Whoever asks without a height asks for the player: `cave.inside` says whether he is in.
`hold(flight)` (asked first in `RiverRun.hold`, src/river-run.js) keeps him off its walls and under its vault, and lets nobody in but by its two doors. `cave.help` leads whoever comes at the water nearly right into the middle of it. `cave.open = false`: it has fallen in, and the mountain is whole.
`src/areas/delta-cave-rock.js`: what is seen: a skin of rock from inside (the land's own faces are turned away from there and are not drawn, so one sees out through the falls), its light baked into its corners once; the dock's water, which works out what it mirrors; the falls from behind; the hole in the cliff; lamps; stones that fall. Six draws, 11,000 triangles, none of them unless he is in it or before its door. `game.scenery.cave`: `red(k)`, `from(s)` (dark behind that), `drop(s, side, size)`, `shut()`, `whole()`.
The hills' shadow on him while he is inside is `castBig` (src/moment.js), and smoke has the lamps' light. `node tools/veilcave.node.mjs`: does the line close, is there rock over it, does whoever keeps his hands off get in and through. `node tools/veilglsl.node.mjs`: its shaders.

## What runs them

- **Stiltmarket** (`mission-stilts.js`): thirty rows of huts (`MARKET.fires`), each `b` how it burns, `t` how long it has; `fire` in the data: drums to a carrier, seconds of rain that put a row out, seconds of burning that finish one (a leak). A carrier over the roofs (`roofs(p)`) that he passes within 210 m is `shy` for eleven seconds. Ten boats by the five ways of `MARKET.out`, away after 950 m; gun boats lie in two of them.
- **Lantern Island** (`mission-lantern.js`): places are `CAMP`'s, in the camp's own frame (`c(u, v)`). Towers have `shy: () => 0`: no missile locks on them. `_huts`: every round and missile of his that ends in a hut; eight rounds are a hit. Drover's run comes in from the west-south-west, where three kilometres of water lie behind him. Whistler goes when Drover has sat for seven seconds, and waits for the last gun.
- **Firebreak** (`mission-firebreak.js`): eight pieces of line, eight pieces of front, each with a pace of its own (105 to 270 s to the line on Normal). A drop on a marked piece closes it, on an unmarked one half. What comes through an open piece has 700 m more to the steps, and can still be put out.
- **The Ferryman** (`mission-ferryman.js`): the island asleep, nine seconds of omen (`game.boss.omen`), `F.show(true)`. Who is slow is helped: after 65 seconds in a step (50 at the wheels) what is left of it wears thin, down to the one hit that is his; Whistler and Ember Two come after 70. The way to the first bridge is his clock.

## Flying them

`node tools/mouthstest.node.mjs normal 1 the-long-veil` (or `veil`: all five; `points`: broken off in every part and taken up from every checkpoint; `DICE=7 BY=slow show`: one flight told). The stand-ins: `tools/veilpilots.mjs`.
`shot.sh 290 env ONLY=38 node tools/veilreal.chrome.mjs`: pictures on the real page, by the steps of `tools/veilshots.mjs` (what grows with the drawn frames, smoke and clouds, needs `k: 40` and more).
