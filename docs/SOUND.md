# Sound: the guide

Everything heard is in `src/audio.js` (`game.sound`). What clips there are, how loud each is by itself and the words of every line are in
`src/sounds.js`, which the lead's build writes: do not edit it. What is held in memory is `src/sound-store.js`. The small talk is `src/chatter.js` with its words in `src/chatter-lines.js`.

## Hearing it without ears

- `node tools/mixlab.mjs chase|cockpit|nose [out.wav]` flies a hot fight of 26 seconds through the real `src/audio.js` with the real recordings on
  `tools/soundchip.mjs`, a sound chip in plain Node (ten times quicker than real time, no browser, no queue), and prints how loud each part of the mix is at
  each moment, as measured and again through a phone's small loudspeaker (300 Hz to 8 kHz), and what the limiter takes off. It can write a WAV.
- `node tools/mixtest.node.mjs` holds the plan below to account. `looptest`, `musictest`, `chattertest` are plain Node too.
- `node tools/soundsortietest.node.mjs` flies four minutes of a real fight (real jet, real enemies, a simple pilot) with the real sound, and prints what filled the radio.
- `node tools/enginelab.mjs [chase|cockpit] [out.wav]`: the ten engines one after another, how loud, how high, how much they flutter. `node tools/cliplab.mjs sfx|voice [names]`: every
  recording by itself, to put a new one where its fellows are (`TRIM`, `LOOP`, `EVEN`). `node tools/enginetest.node.mjs` holds both to account.
- `node tools/soundweighttest.node.mjs`: what it weighs (below). `tools/soundweight.chrome.mjs`: the same store in a real browser on a bare page, a few seconds.
- `tools/musicdeck.chrome.mjs`: the music's two decks with real audio elements on a bare page, half a minute.
- `tools/soundlive.chrome.mjs`: the real game with its drawing switched off (every WebGL draw call does nothing), so the machine is free for the sound: the store, the new effects, a duel's lines, another engine.
- `node tools/placetest.node.mjs`: the airfield and the deck, and the own jet heard by a camera that stands by the runway.
- `node tools/placelab.mjs [echo]`: how loud each thing on the airfield and the deck is where he hears it, beside the idling engine, and the sheds' echo of the burner (half a minute).
- `node tools/conductortest.node.mjs`: the music that follows the fight. `node tools/soundfartest.node.mjs`: what is far off, and what the world does near by.
- `node tools/musicmap.mjs write`: finds the bars of every piece and writes `src/music-map.js`. **Run it whenever a piece is added** (a minute): without its line a piece is changed at once and not on the bar.
- `node tools/soundtest.mjs [brief]` is the browser's word on it (Chrome queue).
- The chip has the browsers' own compressor in it, make-up gain and all: 3 dB on the limiter, 11 on each radio. Not an exact copy of a phone: levels agree, tone colour is not judged.

## The desk

    one-shots -> bus.fx -> soft ceiling --+
    engine from outside, weather -> bus.engine -> cabin (dull in the cockpit) -> effects (Setting) -> live (pause) --+
    engine from the seat, wind on the glass, mask, hum -> bus.seat ---------------> effects                          +-> master -> limiter -> out (0.9)
    alarm -> from (left or right) -> bus.tone -> 4.2 kHz cut ---------------------> effects                          |
    Sundial, wing, enemy, drover -> own radio each -> talk --+-> bus.voice (Setting) --------------------------------+
    the cockpit's voice -> own set --------------------------+                      music (below), stings -> bus.music +

- Music: the flying's two decks -> `tune.cut` (takes the top off) -> `tune.lift` (adds some) -> `tune.heat` (how loud) -> bus.music; the calm deck goes straight there.
- The **soft ceiling** is why a blast has weight: it thickens there and grows overtones a small loudspeaker can play, and does not lean on the limiter,
  which would press the music down with every bang (pumping).
- **Stepping back** (`STEP`, `_duck`): music, engine and shots go down together in a twentieth of a second while someone speaks or a missile is coming
  in, are held for 0.45 s after the last word, and come back over about a second and a half. The radio gives way only to the cockpit's own voice. Never move `bus.*.gain` by hand: go through `_fade`.
- Levels between clips: `TRIM` (one-shots) and `LOOP` (loops), on top of the gain in `sounds.js`. `WITH` lays a crack over a blast that is all bass.

## The menus, the hall and the briefing table (round 20)

`node tools/menusoundtest.node.mjs` holds this to account.

- `game.sound.ui(name, gain = 1)`: every sound of the menus and the table. Straight to the output (menus are up while `play()` is silent), a name with no recording is silent, one not ready yet comes within a third of a second or not at all; while somebody speaks all but the
  two ticks step back to 0.55. Loudness on a phone: uiLaunch -16, tableWake -18, uiNext, uiOpen -19, tableOff, tableHit, markFriend -20, uiStart, uiStamp -20, markFoe, markGoal -22, tableScan -23 (`TRIM`); the ticks -25.
- `TOP` (a bright one laid over a take that is all bass) is empty since round 21: uiStart, markFoe and markGoal have new takes, brought to their places above.
- Loops, on the engines' fader (so they give way to Sundial as an engine does): `tableHum` only while the table is lit (-31, 12 under its music, -38 under a voice), `hallNight` behind the page where the aircraft is chosen (-32), fainter behind the lists and the table; `hangarLoop` in the hangar as before.
  main.js says where he is: `heard.place` = 'choose', 'page', 'table' or ''.
- Three speakers of the second act have a radio of their own (`RADIO`, and what comes back of a voice in `ROOM`): evensong a controller's desk with a room behind it, courier tinny and close, commodore a ship's bridge, low and with much room. Measured with one of Sundial's lines: -9, -11, -9 beside his -9.
- `CLEAR`: the briefing's piece (`brief-coldlight`) is nearly all bass: through a phone's loudspeaker it stood at -29 at its beginning and -22.5 later, the title's and the hangar's at -20 and -17. A shelf of 8 dB over 350 Hz brings it to -26 and -19, on headphones as loud as it was.
  Since round 21 every deck has such a shelf (`deck.clear`), and three of the new pieces use it: the main menu's (-20.7 on a phone, -18.6 now), the mist's (-19.8, -17.8) and the dawn's (-18.8, -17); the last battle's needed none (-16.1). The flying's others stand at -14.6 to -18.
- `sound.first()` (the title, before any tap) fetches what the first two taps play; the sounds that are ready for good no longer hold the bytes they were made from (2 MB less).

## Round 22

- **Behind a missile** (`rideLoop`, the loop `ride`): its motor from ten metres off for as long as he rides, a little lower as time slows (`heard.ride` in main.js: how fast time goes, 0 when he does not ride). Made ready at each launch of his own, for a ride lasts three seconds.
- **A skimmer going by** has its own recording (`skimmerBy`), as a heavy has. `mineDrop` was 31 under at 800 m, nobody heard it: 8 dB up. The snap turn 2.5 dB up, over its creak and the burner.
- **Into a cloud was played twice** at the same moment: here (`_mist`, now gone) and by arsenal.js on `'cloud:in'`, which comes with the bump in the hands. arsenal.js has it.
- **A missile on its way while a call is read out**: the alarm was 3 dB under the words (-12 against -9 on a phone); an ordinary line (urgency under 7) steps down by 4 dB for as long as the alarm sounds (`UNDER`), so the alarm is over it and the words can still be followed.
- **Four lines waiting**: the least urgent is dropped, not the oldest (which could be the warning).
- The 35 new radio lines lie within 3 dB of their speakers' middles (Sundial -14.3, evensong -15.5, courier -13.6, drover -16.3): nothing to level.

## Round 21

- **A calm piece goes on from where he left it** (`_goOn`): the main menu's after a briefing or the hangar, a second before the place, for a quarter of an hour; one that was nearly over begins anew.
- **The 115 radio lines of the last two rounds** against their speakers' others: twelve were 3 to 6 dB under, one 4 over; brought to within 2.5 of the middle (`EVEN`). Middles on a phone: Sundial -14, the wing -15, the drover -16, evensong -13, courier -15, commodore -18.

## What it weighs (round 12)

A clip ready to play is ten times its size on disc (48,000 numbers a second, four bytes each). The folder is 44 MB: 30 of music, 11 of voices (407 clips, 22 minutes), 3 of effects
(119 clips). All effects and voices ready at once would be 323 MB. Before: every effect ready for good (61 MB), the last 24 voices (up to 15), the stings (13), and all voices'
bytes (14 MB): some 90 MB and growing with every recording. Now (`SoundStore`):

| | Held | Megabytes |
|---|---|---|
| Common effects (`KEEP`), this aircraft's two engine loops, what the cockpit shouts (`SHOUTS`) | ready, always | 22 |
| Rare effects, voices, a sting | ready while in use; the one unused for longest goes first | up to the ceiling, `CEILING`: 36 in all |
| Bytes as downloaded: all effects, the fight's own lines, the small talk, four packs | always | 8 |
| Music | never: two audio elements read it as they play | 0 |

- **Half rate.** Voices, and the effects in `DULL` (nothing to speak of over 8.5 kHz), are made ready at 24 kHz through an `OfflineAudioContext`: half the weight. A browser that refuses gets them whole.
- **Packs** (`packOf(key)`): lines go together by their key: `m7...`, `e7...`, `w7...`, `d7...` are Mission 7; `rvWren...` a rival; `fw` fortress, `cr` cruiser, `uq` hideout, `sb` submarine, `sc` flight school, `ch` small talk, `ground`
  the hangar and debrief, `any` the fight's own. Name a new line by this and it finds its pack. A pack is fetched when `sound.expect(mission)` is called (the briefing does), when one of its
  lines is asked for, or when the enemy it belongs to is there; four are held.
- **Nothing late.** A line's take is chosen and made ready when it is asked for, not when its turn comes. `_foresee` looks once a second at what is about (ships, a heavy, the fortress, rain, the gorge, the cockpit) and makes
  its effects ready. A rare effect asked for cold starts as soon as the decoder is done, or plays another take that is ready. In the test's slow phone (3 megabits, a decoder 40 times as quick as
  playing, which is a guess on the slow side): 1 in 12 lines more than two frames late, the worst a fifth of a second, an 8 second briefing line.
- **First download**: 2.8 MB before "ready", 7.7 with the lines the fight needs (was 13.6). `offlineList()` says what to keep on the device: `now`, `later`, and `music` by scene.
- The hangar lets go of everything not kept (its showroom wants the memory).

## Ten engines (round 12)

`ENGINES` in `audio.js`: six sorts made from the seven recordings, by what the hangar says of the aircraft (`characterOf`: era, engines, mass, `fly.vector`; an airframe may name its own with `voice`).
A sort is a pitch for the loops, one note brought out of the roar (a filter outside, one from the seat), a flutter (the loudness moved 24 to 43 times a second, after the wide copies), the turbine's share, and how the
burner catches (one bang or two, how far apart, how deep). Two of one sort differ by weight (pitch) and top speed (note, flutter).

| Sort | Aircraft | Middle of the sound, cruise, on a phone | Flutter | Burner |
|---|---|---|---|---|
| growl | Bulwark, Ironbark, Broadleaf | 600 to 630 Hz | 0.3 | two deep bangs, a sixth of a second apart |
| rasp | Pennant | 800 | 0.26 | a soft one, then a cough |
| howl | Longreach | 1040 | 0.1 | two close together |
| even | Ashwing, Switchback | 1070, 1220 | none | one, with a shadow |
| sing | Quickthorn, Wishbone | 1600, 1680 | none | one, high |
| whistle | Wolfsbane | 1820 (2170 in the cockpit) | none | two light ones |

All within 2 dB of the Ashwing in the chase view. Seven sound nodes more that are always there (104, was 97); script the same.

## The music follows the fight (round 13)

`src/conductor.js` looks at the fight three times a second and says what the music ought to be doing; `audio.js` does it, always on a bar of the piece that plays.

| State | When | What is heard |
|---|---|---|
| `fight` | an enemy within 5.2 km (until all are past 7), a missile in the air, the gun | the piece as it was made, 2 dB up (3 against the engine) since Dec 27 |
| `lift` | the last of a wave of three or more; the last minute of a mission against the clock | 1 dB louder, 2.5 dB more over 2.5 kHz |
| `rest` | a wave is down and the piece is young (under 45 s), or nobody near for 14 s | the same piece a little further off: about 2 dB down on a phone, its very top gone (until Dec 27 it was cut at 1600 Hz, and a phone's loudspeaker played next to nothing of it). A minute at most, then as it was |
| `still` | a wave is down and the piece has been heard for 45 s | it ends over two bars; wind and engine alone; the next wave (or 16 s) brings the next piece from its own quiet beginning, which builds up while they are on their way |

- **On the bar.** `src/music-map.js` has for each piece: how long a bar is, where its first begins, from where it has got going, where its last full bar ends. All pieces keep one tempo (no drift found in any), so `_barIn` is one division.
  Bars longer than 2.2 s count by the half. Measured in Node: every change within 0.02 s of a bar line. By ear nobody has checked which beat is the "one": the tempo is certain, the first beat of the bar is a good guess.
- **Two decks for the flying** (`deck.fight` always is the one that plays, `deck.next` the spare; they change places in `_turn`). The spare is woken at the first tap with one sample of silence, as a phone wants. The next piece is tried on it without a sound first; a phone that refuses gets
  the change in its place (`_inPlace`), as before.
- **Nothing twice running.** A mood with one piece (`boss`, `storm`, `north`) takes a fight's piece when its own has run out, then its own again (`AFTER`). `duel` plays its own over and over from where it has got going; `low` ends, is silent to the end of its file and begins again; `home` and `duel` are never held down.
- A new flight starts a new piece from its beginning (it used to go on in the middle of the last one). In the middle of a fight the next piece starts where it has got going.
- `setMood(name)` as ever ('boss', 'storm', 'low', 'duel', 'home', 'north'); 'north' has a piece since round 13, 'dawn' (*Long Swell*), 'mist' (*Small Light*) and 'last' (*Evensong*) since round 20. The main menu has one too, 'menu': `sound.entered()` says that the title card has been passed.

## Far off (round 13)

`behind(metres)`: how late a sound is. Up to 500 m a bang goes with its flash (a third of a second at most), then it falls behind until at 2 km it is as late as sound really is, three seconds at most: 700 m 0.55 s, 1 km 1.3, 1.5 km 2.5. Every sound played with a `pos` has this,
but for `NOW` (rounds striking, a missile leaving, what is timed by `_passes`) and `lag: 0`. It waits in `_later` with its place and is played when it arrives, from where the jet is by then: fly at a blast and it comes sooner. Sixteen at most; the pause menu holds them, the end of the sortie drops them.
The dullness was there already: cut at 20 kHz x e^(-d / 1.5 km). Thunder was right already (`src/storm.js`: distance / 340 m/s).
Something that goes by faster than Mach 1.03 cracks after it has passed (`_crack`), by how far off it passed.

New and wired: `gustFront` (the line of a front goes over: `scenery.front.share`), `wells` ('sub:up' and 2.6 s), `splashBig` and `heliCrash` ('breakup'), `iceFall` (within 3.2 km of the glacier's front, every 18 to 52 s), `tankDrop`, `rotorLoop` (the nearest helicopter within 1.7 km: its side, its distance, quicker as it
comes), `coldWind` (Hoarfell, the lower the louder), `touchDown` for `play('tyres')`, `catapult`, `trap`, `deckClunk` by name.

## The places: airfield and deck (round 13)

`src/place-sound.js` (`game.sound.places`) is what is heard round the jet where it takes off and lands. It looks ten times a second, only within 2.4 km of `scenery.base` or of `game.carrier` when she is out.

- **Standing sounds** (`FIELD`, `SHIP`): the sheds, the huts' generator, the fuel farm's pump, the air of the day or the evening; on the ship the wind, the island, the bow wave, a tug. Each hangs on a thing
  (a `kind` in `scenery.base.parts`, so it follows whatever BASE builds; on the ship a place in her own space), is louder, clearer and to its own side as one comes near, and has three sound nodes only while it is heard.
- **Now and then** (`FIELD_NOW`, `SHIP_NOW`): one at a time, every 2.5 to 7.5 s, never the same twice running, chosen one ahead so that it is ready.
- **Answers** (`ANSWERS`): what follows the film's beginning, the shuttle, the catapult, the wire, the stop at the end.
- **How fast the ear goes** decides how much there is: all of it standing still, nothing from 160 m/s. A camera beside the runway hears the field; a jet that tears over it does not.
- **All recorded since round 14.** A name without a recording still gives way to its stand-in (`or: [name, how much, pitch]`) or to nothing.
- **What drives is heard where it is** (`_drive`): the fuel lorry, the pickup, the van and the aircraft that taxies go by `DRIVING` and `taxi` of `src/base-crew.js` at the world's own time, so each sound sits on its vehicle. The one that taxies borrows the player's own engine loop at an idle's pitch.
- **Words wait for the radio** (`WAITS`): a loudspeaker, and the ship's long horn at the end, hold back while somebody is on the radio, a few seconds at most, or are left out. Everything else out there drops to 0.6 meanwhile.
- **The horn before the shot**: two short blasts 0.5 and 1 s after the shuttle has the nose leg, over before his burner lights. The recording is one of two seconds, cut (`cut`). The crew's cheer waits for the jet to be slower than 14 m/s (`slow`).
- **The sheds throw the burner back** (`_echo`): the engine from outside, and the bang as the burner lights, the gun and the boom (`ECHOED` in `audio.js`), come again from the nearest shed's side, later by the way there and back (a second from the middle of the runway) and dull. Five sound nodes, only in the field's reach; another camera makes it start anew without a glide. Nothing of it from the seat.
- **For BASE and DECK**: `const q = game.sound.places.from('truckLoop', pos, { gone: 300, loud: 1, rate: 1, or: null })`. `pos` is looked at as it moves; `q.loud`, `q.rate` may be moved; `q.off()` at the end. Twelve at most.
- Stopped with the wheels down (`flight.wheels` or 'landing:wheels', under 4 m/s, no throttle) the engine sinks to a ground idle, 7 dB down and two notes lower over two seconds, the music as far with it (`sunk`), and the place comes up round it: 6 to 8 dB over the idle alone, through a phone, and well under the radio.

| Where he stopped (LUFS through a phone, loudest 0.4 s; the idle -30 on the field, -24 on the deck, the radio -9) | |
|---|---|
| Field, always there | the air by day -25, dusk -25; the taxiing jet as it goes by -26; lorry -28; sheds -28; generator -28 |
| Field, now and then | loudspeaker -21 to -23; a shout -24; tools -26 to -29; truck, far jets -28; flag rope -32 |
| Deck, always there | wind -25; island and tug -30; bow wave -33 |
| Deck, now and then | loudspeaker, horns -20 to -21; shouts -22 to -25; wire -21; cheer -22; chains, steam -24 |
| Burner lit by the sheds | direct -10 to -15; its bang thrown back -16, the steady roar -25 |

**The own jet from a camera that stands still** (`_afar`): the take-off film, the cameras along the runway, a replay. Past 45 m it is quieter and duller by distance, its pitch bends as it passes (1.27 at 120 m coming, 0.82 going,
for 90 m/s), whine in front, roar behind. The camera that flies along with it and the seat have nothing of this. In a film the ear is where the camera is, though his own view may be the cockpit.

Checked by `node tools/placetest.node.mjs`.

## Radios

Each rival has a set of their own (`RADIO`, `_setFor`), made when they first speak, and the one before is let go: Magpie tinny, Tollgate boxed in, Wren clear with the gorge's walls answering,
Lamplighter close, Daybreak thin, Old Seven worn. Each about 1 dB under Sundial.

## Landing (for REPLAY)

`play('gearDown')` (the legs' whine and thumps, a shade lower than up), `play('touchDown', { gain })` or `play('tyres', { gain })` (0.3 a feather, 1 a thump: two chirps, the legs, loose fittings) and `flight.wheels` (0 to 1: how much weight is on
the wheels; the roll is heard for as long as it is over 0, by speed). `src/landing.js` needs none of these by name: `flight.gear` going up plays the legs, its `play('tyres', ...)` is the
touch-down, and its news 'landing:wheels' starts the roll, until `flight.gear` is 0 again. On a runway the rumble beats as the wheels go over the joints (`SLAB`, 7.5 m: ten a second at 75 m/s, four at 30); on a ship's deck it does not. All three are recorded since round 13.

## The plan, loudest first (loudness in LUFS at the output through a phone's loudspeaker, loudest 0.4 s, chase view)

| What | Before round 11 | Now | Why |
|---|---|---|---|
| Cockpit voice (Missile, Pull up) | -17 | -10, and the radio steps back for it | was the quietest voice of all |
| Missile alarm | -16.6, engine at -12 over it | -12, engine at -22 under it | above everything; from the side the missile is on |
| Sundial, Ember Two, Drover One | -9 to -11 | -9 to -10 | each heard alike |
| Enemy pilots | -8 | -10 | were the loudest thing in the game |
| A missile strikes the jet | -12.5 | -7.5 | |
| Three blasts at once at 350 m / one at 700 m | -16 / -26 | -7.5 / -17 | could not be heard over the burner |
| Own missile leaving, gun | -12 / -18 | -11 / -12 | the gun was under the engine |
| Music by itself (Loud) | -15.4 | -11.3 | the owner had it raised in round 9 and, for the flying alone, again on Dec 27 (`HEAT` 1.28; it steps back less for words and warnings, `STEP`; the engines 1 dB down): do not lower it |
| Burner as it lights / after 5 s | -12, all of it made noise | -15.5 / -16, mostly the recordings | a steady roar need not stay loud |
| Cruise, chase / cockpit | -23 / -23 | -22 / -22 | |
| Whole fight | -10.0 LUFS, peak 0.0 dB | -11.7 LUFS, peak -0.6 dB | nothing reaches the top |

What was wrong most: the recorded engines (six loops) lay 15 to 20 dB under the noise the code makes, so nobody had ever heard them. Now they carry it.

## The jet as an instrument (`_engineUpdate`, twenty times a second)

- The gun's recording is half a second of rounds and half of echo: the next begins every 0.42 s, so a long burst has no holes.
- Recorded loops: seat and outside engine by aircraft (`insideLoopFor`, `outsideLoopFor`), burner, wind. Outside is wide (the same sound 11 and 19 ms late on
  each side); inside is close, with a hum and a breath in the mask every four seconds, quicker under G.
- Made layers under them follow what the hand does: roar with throttle, a rasp in burner, air that rises with speed, sinks to a moan as the nose is hauled
  off the way the jet is going (`flight.aoa`), a chopped shudder with `flight.buffet` (8 to 15 beats a second).
- Burner: catches with two recordings, settles back over about four seconds, and goes out with a cough (`_burnerOut`).
- Past Mach 1 the boom, then the engine drops back and the air is left.
- Going past: `_passes` works out from the last two frames whether something will be close in the next 0.9 s and starts the recording early, so that it is
  loudest when the thing is nearest; `_follow` then moves it left to right and bends its pitch. Enemies, friends, missiles. Ridges crossed low and the
  gorge's arches have a whoosh of their own.

Cost: about 27 millionths of a second of script a frame in Node on this machine with eight enemies (37 before round 11: a fader is only touched when it has
somewhere to go), 16 sound nodes more that are always there (92, was 76), a passing sound 4 nodes while it lasts. No textures, no draw calls.

## The small talk

`Chatter` watches the flight and asks for a word: first one down, three in a row, five without a scratch, light on missiles, a long chase, a near miss, low
flying, the gorge, a storm, hurt, home, quiet, and more. It speaks only when the radio has been silent 1.3 s with nothing waiting and no missile coming, 14 s after its
last word (Less: 75 s, and only topics marked `less`), never a line it has said in ten minutes. Priority 0.5, so any real call cuts in. A line that is
not recorded is not said. In a hot fight the radio is seldom silent, so a word about a kill or a near miss may
take the place of the plain call ("Bandit down"): `instead`, asked by `Sound.event`. Setting: Radio voices Full / Less / Off (`setVoices('less')`, store key `chatter`); Less also drops the enemy's small talk (`SMALL`).

**Room on the radio** (`filled`, `ROOM_FOR`, `REST`; round 12, stricter in round 23): three kinds of line. What he must know (a missile, a hit, somebody behind him, the wave, the last one, a call's or a mission's words)
is always said; what is fun (`FUN`: kills, the hurt one going home, small talk) while somebody has talked for less than a quarter of the last quarter minute; the rest (`IDLE`: misses, "he is shaking it off", what the enemy mutters) only after a quiet
spell. A fight's lines begin 1.5 s after the last word (`TOLD`, `restFor`), warnings at once. "One left" stands for "Bandit down", and "clear" for both. The cockpit's "Missile", the alarm and the kill's tick never give way.
`node tools/callwords.node.mjs 8 3` measures it: 28 to 30% of the time (was 56 to 62), 6 to 8 lines in eight minutes on the heels of another (was 73).
A mission's own lines are not touched.

To add a line: one row in `src/chatter-lines.js`, then have it recorded under its key.

## Sounds of the places: what was asked and what came (round 13, wired in round 14)

All of the list came: `generatorLoop`, `fieldDusk`, `fieldDay`, `deckWind`, `islandLoop`, `catSteam` (1.2 and 1.5 s: a short hiss, 3 s were asked for), `wireBack`, `tannoyGo`, `tannoyHome`, `tannoy`, `deckTannoy`, `deckShout`, `crewShout`, `crewCheer`
(take 1 is quiet clapping, brought up by `EVEN`), `deckCheer`, `shipHorn`, `truckBy`, `truckLoop`, `tugLoop`, `toolDrop`, `chainDrag`, `flagRope`, `farJet`, `pumpLoop`, `shedLoop`, `bowWash`, `gullsNear`; and `domefall` (the station's domes), `canopyMotor` (HANGAR's canopy button,
`src/hangar-works.js`), `deckHorn` (one blast of two seconds; cut into two short ones).

## Sounds wanted

Everything in this table has come (round 11's list; round 12's came too and is wired), and it stays as the record of what was asked. Every one is already wired: it is used from the day its name is in `SFX`. Dry (no reverb), no music, no voices, no beeps unless said. One-shots begin
at once, with no silence in front. Loops must be even, with no single event that gives the repeat away. LUFS near -14, peak under -1 dB. (Two or three takes
where it says so.)

| Name | Long | Takes | Exactly |
|---|---|---|---|
| `burnerOff` | 1.2 s | 2 | A jet afterburner shutting off heard from close behind: the tearing roar drops away in a third of a second to a low hollow rumble, with two soft coughs of flame |
| `boomFar` | 3 s | 3 | An aircraft exploding two or three kilometres away over the sea: a dull soft thump, then a long low roll dying away; no crack, no debris |
| `debris` | 1.4 s | 3 | Bits of metal pattering and pinging along a jet's skin just after a blast close by: ten or so sharp small hits, then a scrape |
| `gunTail` | 0.9 s | 3 | The end of a burst from a fast aircraft cannon: the last round, then its echo rolling off in open air, and the barrels spinning down |
| `ridge` | 1 s | 3 | The whoosh of rock going past just under a jet at 300 metres a second: a very quick swell of wind, a deep whump at the middle, gone at once |
| `flybyHeavy` | 3 s | 2 | A large four-engined aircraft passing 200 metres away in the other direction: a deep droning roar that swells to its loudest at 1 s and falls in pitch as it goes |
| `killTick` | 0.35 s | 1 | A small satisfying confirmation in a pilot's headset: two soft, low, rounded clicks close together, the second a little higher; not a chime |
| `masterAlarm` | 0.9 s | 1 | A cockpit master caution: three even, urgent mid-pitched electronic pulses, slightly rough, as from a small speaker in the panel |
| `breathCalm` | 2.6 s | 4 | One calm breath in an oxygen mask, very close: the valve's click, a soft hiss in, a pause, a hollow breath out; no voice |
| `cabinLoop` | 10 s | 1 | Loop. The inside of a fighter cockpit with the engine left out: a cooling fan's soft rush, a faint steady 400 Hz hum, the air system's hiss |
| `buffetLoop` | 6 s | 1 | Loop. An airframe shuddering at the edge of a stall, heard from the seat: deep fast thudding, ten or so to the second, with panels and buckles rattling |
| `tearLoop` | 8 s | 1 | Loop. Air tearing off the wings of a jet in a very hard turn, from outside: a harsh ragged hiss like canvas ripping without end, moaning a little underneath |
| `sprayLoop` | 8 s | 1 | Loop. A jet's blast tearing up the sea just below it: roaring spray, heavy hiss, no waves breaking, no engine |
| `gorgeLoop` | 8 s | 1 | Loop. A jet's thunder thrown back by rock walls on both sides: a boomy, fluttering reverberant rumble with quick slaps in it, no direct engine |
| `hangarLoop` | 12 s | 1 | Loop. A big aircraft hangar at night: large room tone, a far-off generator, now and then a distant tool or chain, very quiet, no voices |

More takes of what is there (each has one, and it is heard over and over): `gun` (two more; 0.9 s, the same cannon), `sonicBoom` (one more), `burnerLight` (two more), `graze` (two more),
`skim` (one more), `flak` (two more), `hits` and `missilePass` (two more of the last), `breath` (two more, harder, a man straining under G). Also: `bigBoom-2` has almost
nothing a phone can play (it is laid over with a crack for now); a version with a hard front would be better.

## Round 23

- **The sound comes back by itself** (`rouse`, every frame, a look every two seconds; `_stopped`): after a call, Siri, an alarm or headphones pulled out. It needs no tap once it has been heard. `onInterrupted` pauses the flight (src/phone.js). Whoever plays with a controller alone hears nothing until the screen is touched once:
  a line at the foot of the screen says so for as long as it is so.
- `GIVEWAY` 0.4 (0.5): the radio goes 8 dB down, not 6, for as long as the cockpit's own voice speaks (COMBAT's wish).
- The 67 lines and six effects of rounds 21 and 22, measured one by one against a dozen of the same speaker's: all within 2.6 dB of their middle, none needs a `TRIM`; `nearMiss` -10.5 dB and `skimmerBy` -11.5 stand where a passing jet does.
- `strikeNear` (lightning on the great ship): 3.5 dB under `bigBoom` from the same place as it came, now level with it (`TRIM` 1.5). Its eight takes of four lines lie between -18.4 and -20.7 LUFS, where the lines beside them are. The whole mix: -11.4 LUFS, peak -0.8 dB.
- The full fight (`mixlab chase`) with all of it: -11.3 LUFS, peak -1.0 dB (round 12: -11.7 and -0.6); on a phone words -7 to -9 with the music gone down from -14 to -21, blasts -8 and the limiter at most 5 dB down for a moment (1.7 on the mean while three go off). Nothing to change.
