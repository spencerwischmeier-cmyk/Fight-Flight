# Bosses: one at the end of every act (the lead's file)

Spencer, Dec 28: **"Make sure that there's a boss at the end of every act, and increase the size and visibility of the current bosses by at least 50%, currently they're so hard to see and even though you can get through the boss fight, there's no fear or astonishment about the size or strength of the bosses, it currently just feels like a larger regular enemy, not the way a boss is supposed to feel, so if you can change anything to help make that feeling a reality please do that"**

| Act | Last mission | The boss | What it is | Size |
| --- | --- | --- | --- | --- |
| 1 | Nightwharf | **the Nightwharf** | warship of the air in the storm (216 m until now) | 730 m across |
| 2 | Evensong | **the Long Night** | the Commodore's airship: a black whale of the air, ribs showing through its skin, gun decks along its keel, rows of cold lamps, hidden behind the northern lights until it comes down through them | 1,150 m long |
| 3 | Old Patience | **Old Patience** | the Charter's land-ship: a fortress on sixteen tracks crossing the salt, a dust cloud a mile long behind it | 1,000 m long, 266 m high |
| 4 | The Ferryman | **the Ferryman** | a floating works that lies in the river as an island under a forest of its own: an iron church on its side, with furnaces behind its windows; it gets up, the trees slide off it, and in the middle of it stands what it was built round, the old stone ferryman of the river, the Charter's lamp in his hand | 1,000 m long, he 290 m high |
| 5 | The Stairkeeper | **the Stairkeeper** | a fortress on four rails, nine carriages like a street of black iron houses with lit windows, that carries a gun whose shells bring down mountainsides; it comes out of the tunnel beyond the pass and goes on coming, over High Halt, through the mountain and down to the Harp, where it stands and fires at the towns. Its great shell brings the wall down over him; its four engines open like beetles to let off steam; and in the breech of the gun is the line's own clock, by which everything on it goes (`src/keeper*.js`, docs/STAGE.md) | 1,200 m long, 75 m wide, 110 m high, its gun 420 m |
| 6 | The Bellows | **the Bellows** | a furnace-gun as high as a mountain that stands in a lake of lava in a crater and breathes: four lungs of steel plates draw in, glow through their seams, and press molten rock up a barrel 600 m long; it is seen in smoke and scaffolding from the act's first minute, and in the last mission it stands up, and at the end it lowers its mouth to him: in its throat a coal that has burned since before there were islands. Guns on eight cranes, then the lungs as it breathes in, then down its throat (`src/bellows*.js`, docs/STAGE.md) | 900 m high, base 900 m across |
| 7 | | **the Crown** | a ring a kilometre wide that hangs over the city and puts out its lights quarter by quarter | 1,000 m |
| 8 | | **the Countinghouse** | what the capital's great square turns out to be the roof of | 1,500 m |

The other great ones (the Ironwake, a cruiser; the Hollowtide, a submarine; the gunship; the icebreakers) grow by at least half as well, and take from this file what fits them; they are lesser: no title card, but a name, a bar and a groan.

## What makes it a boss (the stage: `src/boss.js`, one for all of them)

He must be afraid before the first shot, small beside it, hunted by it, and have felt it end. In that order:

1. **Before it is seen.** Half a minute earlier the world changes: birds and small enemies leave, the radio breaks up ("Sundial, what am I looking at?"), the radar's sweep stutters and shows an echo that is too large, the light sinks a little, a horn far too low to come from where it comes from (sound: `bossHorn`, `bossGroan`), the pad trembles.
2. **It arrives.** A film of six to nine seconds (any button skips it after the first two; seen once, the second time it is three seconds): the camera low under it or beside it with his own aircraft in the picture for scale, the thing coming out of what hid it (cloud, dust, water, dark) and going on, and on, past the edge of the picture. Its name in large letters, a line under it, its music begins on the beat of the name (`mood('boss')`, a piece of its own where there is one).
   The world does not stand still while it lasts, but nothing hits him.
3. **It can always be seen.** From 12 km it is the plainest thing in the picture: its dark shape against lit haze behind it (a paler patch of air behind it, no outline drawn round it), rows of lamps that beat slowly, beacons, fires and vents, its own searchlights, smoke or dust that leads the eye to it. Fog and mist thin by half for it. Nearer than 3 km detail everywhere: people-sized rails, ladders, windows, so that the eye reads the size.
   The parts that can be hit now glow and are marked; what is behind armour is not.
4. **It is huge in every sense.** Slow to turn, never sudden. Its shadow goes over him and over land and sea (light sinks, sound changes). Close by the air shakes (`game.shake`, the pad, the view widens a little), its engines are felt from 1,500 m. His own escorts and its fighters fly beside it like gnats. It pushes cloud, dust, water, snow out of its way.
5. **It is strong, and he sees it coming.** Each boss has one great blow (a gun that takes five seconds to gather light, a broadside that walks across the sky, a fall of bombs, a shock wave), announced by light, sound, a mark on the display and a word on the radio, with a way out he can always take (go under it, behind it, climb, put land between): it takes 60 to 80 % of him if he stays. After it a gap in which it is weak. Between the blows walls of tracer and flak that are loud and mostly miss. It says what it thinks of him, once or twice.
6. **It is a fight in three acts of its own**: what guards it, what drives it, what it is. At each step it changes: armour plates fall off with a second of slowed time, fires stay, a deck breaks open, its voice and music go up, it does something it did not do before. A **wide bar across the top of the display** with its name and notches for the steps: not the small one of today.
7. **It ends.** Eight to fifteen seconds: all lamps out, silence for one breath, then from one end to the other; it breaks, falls, burns, drowns or stops for good, with a wave that throws him about; the music lets go; a word from somebody who did not think it could be done. Then daylight. It lies where it fell for the rest of the flight.

Costs: a boss in the picture may cost what the airfield low down costs (`framecost`), never more: under 60,000 triangles and 24 draws at its nearest, one shader shared by all, few large sprites. Fair: a mission's stand-ins win as docs/MISSIONS.md says; no blow without warning; no part that cannot be reached.

## For missions

`game.boss`: `raise({ id, name, line, music, at, film })`, `{ on, name, health, step, steps }`, `blow({ kind, wait, ... })`, `fall()`. The bosses themselves stay the fight's (`combat.fortress` and its kin: `src/fortress.js` is the class they share). A phase of a mission asks for one as before; with `boss: true` it gets the stage.
