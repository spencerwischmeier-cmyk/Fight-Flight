# Sound: the guide

Everything heard is in `src/audio.js` (`game.sound`). What clips there are, how loud each is by itself and the words of every line are in
`src/sounds.js`, which the lead's build writes: do not edit it. The small talk is `src/chatter.js` with its words in `src/chatter-lines.js`.

## Hearing it without ears

- `node tools/mixlab.mjs chase|cockpit|nose [out.wav]` flies a hot fight of 26 seconds through the real `src/audio.js` with the real recordings on
  `tools/soundchip.mjs`, a sound chip in plain Node (ten times quicker than real time, no browser, no queue), and prints how loud each part of the mix is at
  each moment, as measured and again through a phone's small loudspeaker (300 Hz to 8 kHz), and what the limiter takes off. It can write a WAV.
- `node tools/mixtest.node.mjs` holds the plan below to account. `looptest`, `musictest`, `chattertest` are plain Node too.
- `node tools/soundsortietest.node.mjs` flies four minutes of a real fight (real jet, real enemies, a simple pilot) with the real sound, and prints what filled the radio.
- `node tools/soundtest.mjs [brief]` is the browser's word on it (Chrome queue).
- The chip has the browsers' own compressor in it, make-up gain and all: 3 dB on the limiter, 11 on each radio. Not an exact copy of a phone: levels agree, tone colour is not judged.

## The desk

    one-shots -> bus.fx -> soft ceiling --+
    engine from outside, weather -> bus.engine -> cabin (dull in the cockpit) -> effects (Setting) -> live (pause) --+
    engine from the seat, wind on the glass, mask, hum -> bus.seat ---------------> effects                          +-> master -> limiter -> out (0.9)
    alarm -> from (left or right) -> bus.tone -> 4.2 kHz cut ---------------------> effects                          |
    Sundial, wing, enemy, drover -> own radio each -> talk --+-> bus.voice (Setting) --------------------------------+
    the cockpit's voice -> own set --------------------------+                      music decks, stings -> bus.music +

- The **soft ceiling** is why a blast has weight: it thickens there and grows overtones a small loudspeaker can play, and does not lean on the limiter,
  which would press the music down with every bang (pumping).
- **Stepping back** (`STEP`, `_duck`): music, engine and shots go down together in a twentieth of a second while someone speaks or a missile is coming
  in, are held for 0.45 s after the last word, and come back over about a second and a half. The radio gives way only to the cockpit's own voice. Never move `bus.*.gain` by hand: go through `_fade`.
- Levels between clips: `TRIM` (one-shots) and `LOOP` (loops), on top of the gain in `sounds.js`. `WITH` lays a crack over a blast that is all bass.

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
| Music by itself (Loud) | -15.4 | -15.4 | the owner had it raised in round 9: do not lower it |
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
not recorded is not said. In a hot fight the radio is never silent (98 lines in four minutes in the test's fight), so a word about a kill or a near miss may
take the place of the plain call ("Bandit down"): `instead`, asked by `Sound.event`. Setting: Radio voices Full / Less / Off (`setVoices('less')`, store key `chatter`); Less also drops the enemy's small talk (`SMALL`).

To add a line: one row in `src/chatter-lines.js`, then have it recorded under its key.

## Sounds wanted

Every one of these is already wired: it is used from the day its name is in `SFX`. Dry (no reverb), no music, no voices, no beeps unless said. One-shots begin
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
