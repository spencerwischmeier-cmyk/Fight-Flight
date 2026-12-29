# The dams, the lakes and the flood of the Highstair; missions 45 and 46 (STEPS, round 36)

Metres from the country's middle everywhere (x east, z south), heights over the sea.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/peaks-dams-plan.js` | where the walls stand (`DAMS`, each square to its river: `onDam`, `outOf`, `into`), how high their stone is (`damTop`, `damOver`: the country's `over`), the gap (`GAP`), the lakes (`LAKES`: `inside(x, z)`, `y`: how high each lies NOW), charges, counterweights, power houses, pylons, the way of the flood (`floodLine`), the picture of what it drowns (`drownSteps`) and the words that lay mud there (`drown(AREA)`) | everywhere, no imports |
| `src/areas/peaks-dams.js` | all of it as it is seen; `game.scenery.dams` (class `Dams`; its head says what a mission may ask) | page (Node with a stand-in kit: tools/stepsthings.node.mjs) |
| `src/flood.js` | `Flood`: the front as numbers (`s` metres along the line, `v`, `want`, `high`, `to`, `top(x, z)`, `near`, `at`); `FloodLook`: what is seen | the first half in Node |
| `src/mission-steps.js`, `src/mission-flood.js` | 45 Three Steps, 46 The Flood | Node |

## How the flood is made

- **One line, one front.** Everything of it is laid in the vertex shader along `floodLine` (a point every 40 m, found in the country's own heights as the country is made), `uWave` = how far, how high, how much, how fast. So it bends with the valley, fills it from wall to wall, and costs three draws and 13,000 triangles however long it is. The valley's width at the water's height is part of the line (`left`, `right`).
- **Rows**: ten for the face (its foot, the hollow, the crest thrown forward), forty for its back, close together where the swell runs. `BACK` says how fast it lies down behind the front, and `Flood.top` uses the same numbers: what is seen is what hits him.
- **Tongues** (`tongueAt`) run ahead where the noise says so, low and quick; between them it stands up. In the narrows it is a third higher (`narrowAt`, in both halves).
- **Long foam** is noise drawn out along the current; how sharp it is drawn is asked of the way ACROSS only (`along`), or it is gone from low down. The current runs at 0.88 of the front.
- **It goes over a wall** because the line's bed has the crest in it (`bedOf`); the sheet on the wall's own face is `dams.over(n, k)`.
- **What it leaves**: `uDrown` is a picture of the valley that says when the front comes to each place; the land's shader lays mud where it has been, and no tree stands there (`AREA.drown` puts one line into scatter.js' shader). Torn trunks lie at the height it came to.
- **In the lakes before it** it stands upside down: one plane in the lake's own shader (`uFront`).

## The lakes

One draw, no water of the land's. The look goes on from the surface over the grid of heights until it meets a mountain (14 steps, four to halve), so the walls stand in it upside down. Mist lies on them under a sky with much of it (`uMistK` over 0.6: `lakemist`). `L.y` is the one truth of a lake's level: heightAt and onWater ask it as well.

## The missions

- 45: `lay(n, k)` puts the boxes on a crest; they go off from one bank to the other (`FIRST`, `EVERY`). Whoever fires them: at the Second Step a launch on the lake (`_row`), at the Third a helicopter that flies along the wall by itself (`_hang`). With him gone the rest are only boxes. `_walls`: every round and missile of his that ends in concrete.
- 46: the wave keeps to him. `_pace`: so many seconds to the next wall (`REACH`), quicker when nothing is left to do; in the gorge it goes by how far it is behind the last lorry, slower close behind one that stands. Once every barrier is open the lorries drive half as fast again (`OPEN`) and the wave comes up behind the last of them and stays there, 380 to 650 m off. `_wasps`: helicopters up the gorge after the second barrier and after the last; while one is over the lorries these creep, and the water holds back a little too. `sure`, `word`: the bar and the seconds. Three short films (`game.boss.glimpse`), after each he is set a kilometre and more before the water (`tell.setOff`). `_over` lifts whoever flies at the Third Step over its crest.

## Looking and testing

`node tools/stepsthings.node.mjs`, `node tools/stepsglsl.node.mjs` (every shader of its own compiles; the paint of the walls does not: that one is the towns' shader with words put in, look at the page). `node tools/act5test.node.mjs normal 3 three-steps,the-flood [points]`. Pictures: `tools/stepsviews.mjs` (views for areareal), `SHOTS=./stepsshots.mjs ONLY=f46 node tools/act5real.chrome.mjs` (w45, w46: whole; b45, b46, c46: moments; f46: the films).
With the lights off (act5real's `until`, `pass`) the country's own clock stands still: the wall does not break until frames are drawn.
