# Missions 47 and 50, and the way into the fifth act (BELLS, round 36)

Reach them while the act is shut: `?rough=5&area=peaks` in the address, then `game.begin({ mode: 'mission', mission: 'nine-bells' })`. The act's frame, its map as numbers and the class `Crag` are CLIMB's (`src/mission-act5.js`, `src/mission-peaks.js`); the radio: packs 57 and 60 in `src/mission-lines-5.js`.
`src/peak-kit.js`: `High` (from `Crag`): targets that stand or fly exactly where they are told, a word beside a mark, the clouds of snow: what `Veil` is to the fourth act, without the delta's rivers.

## 47 Nine Bells (`src/mission-bells.js`, drawn by `src/bells-show.js`)

What is new in his hands: nothing locks (`k.shy` is 0: canvas has no heat), so he goes by the bells and has the gun alone; slow behind something slower; then low along seven dark posts with his landing light; then tugs, which do lock, and everything they pull goes down with them.
All numbers are in `m.night`, one for each level.
- *A glider* is one of eight ground targets of the class's own whose place moves (`_air`: from the wind it comes on down to a place on the line, high as long as it can, weaving). Out of `see` metres it is `hide`: no box, no gun; it is drawn all the same. `state`: air, tow, fall, lies. Who passes one within `wash` metres at speed tears it with the air behind him.
- *A bell*: `_tolls` rings the bell of the wind it comes from (`game.scenery.bells.ring(i)`, sound `monkBell` at eight pitches) every few seconds until he has seen it; the mark BELL stands where it was as it rang.
- *The line* is `game.scenery.lanterns` (src/peaks-lanterns.js; in Node the class steps one of its own): `dark` while something is nearly on it, `halt` at the first dark post, `out` forty of them where a glider came down, `lift` at the end. Nine rounds of his among them: they throw themselves down, nobody is hurt, the row on the debrief is gone.
- *Help*: after the first glider that lands Ember Two takes up to three in the last moment (`saves`); after a minute the walkers find the posts themselves, one every eleven seconds.
- *The last look* (`_back`): `game.boss.glimpse` from the saddle down the whole line while the ninth bell rings.
Shadows on the snow: a net of 48 corners for each of the five nearest, thrown along the light on to the ground as it lies; one draw.

## 50 The Stairkeeper (`src/mission-keeper.js`; the boss himself: `src/keeper*.js`, docs/BOSSES.md)

`Keeper50` is the mission's side only: 21 seconds of omen (`K.omen`, the rails, the snow, the lamps), who says what as the boss's news come (`keeper:bore`, `:harp`, `:shell`, `:down`), the shells that go down the valley (`leaks`), what is gone and where it stands for a checkpoint (`keep`), and the morning at signal box nine (`_look`).
Who is slow is helped as in "The Ferryman": what is left of a step wears thin after 34 to 42 seconds (Normal), Whistler and Ember Two come after 52 and take two guns and two engines.

## Flying and looking

`node tools/act5test.node.mjs normal 1 bells [points]`, stand-ins in `tools/bellspilots.mjs`; `node tools/bellsmany.mjs 6 nine-bells,the-stairkeeper easy,normal,hard`: many flights, a line for each hand; `node tools/act5words.node.mjs nine-bells normal 7 fair`: how the radio falls, for any mission of the act.
`ONLY=47 node tools/bellsreal.chrome.mjs`: its moments on the real page (`w47`, `w50`: whole, a picture every fourteen seconds; steps in `tools/bellsshots.mjs`).
Flown on Normal, six flights a hand (22:24): 47: quick 4:10 to 6:28, fair 4:56 to 6:19, slow five of six; 50: quick 5:17 to 6:31, fair 5:59 to 8:08, slow five of six. On Hard the slow one hardly wins.

## The way in

`src/act5-cards.js` is written by `node tools/act5cards.mjs` (`check` says whether it is old): the lists know the ten by it before anybody has fetched the act. The film: `peaks` in `src/act-film.js` (the sea of cloud, signal box nine on the pass, the Elder). The last page: `CLOSING_FIVE`.
`node tools/act5wayin.chrome.mjs [844 390]` walks it as a player does with the act open (it serves `ready: true` itself): title, acts, list, briefing, aircraft, film, flight, debrief, next, closing; shut before the Ferryman is won. To open it for everybody: `ready: true` for `peaks` in `src/acts.js` and in `src/areas/areas.js`.
