# Areas: eight acts, eight countries (the lead's file)

Spencer, Dec 28: **"I want there to be a total of 8 acts in 8 unique areas/enviroments"**, **"10 missions per act"**. He chose the six new ones from a list, and "one act at a time": each area goes live finished with its ten missions, then the next.

| Act | id | Country | What it looks like | Missions |
| --- | --- | --- | --- | --- |
| 1 | `home` | The home islands (Harrow and the rest) | green islands, sunset sea, towns | 1 to 10, as they are |
| 2 | `north` | Hoarfell | snow, fjord, glacier, icebergs, northern lights | 11 to 20: the five of the old second act, moved here, and five new |
| 3 | `desert` | The Cinnabar | red canyons, dunes, a white salt flat, oil fields, sandstorms | 21 to 30 |
| 4 | `delta` | The Thousand Mouths | jungle, brown rivers, waterfalls, ruins, warm rain | 31 to 40 |
| 5 | `peaks` | The Highstair | deep valleys, dams, tunnels, passes above the clouds | 41 to 50 |
| 6 | `fire` | Smokeholm | volcano islands, lava, ash, black sand | 51 to 60 |
| 7 | `city` | Halcyon | a great city on a bay: towers, bridges, night lights | 61 to 70 |
| 8 | `charter` | The Charterlands | factories, rail, autumn plains, the enemy's capital | 71 to 80 |

Each must be told from every other at one glance at a small picture: its own ground, its own light and haze, its own things standing about, its own water, its own weather, its own kind of flying (over open sea, between walls, among towers ...).

## The story (short, dry, human; nobody gloats; who leaves is let go)

- **Act 1, Last Light.** Their fleet comes for the islands. It ends with the Nightwharf, their great ship.
- **Act 2, The Long Cold.** Nobody told the rest of the fleet. It has gone north and sits in the ice at Hoarfell round *the Commodore*. Over it speaks *Evensong*, their controller: tired, kind, with nowhere left to send anybody. Mission 20 talks the sky quiet. Among the Commodore's papers: who paid for it all. Not a country. A company: **the Charter**.
- **Act 3, The Cinnabar.** The Charter's fuel comes out of this desert. The people who live in it (at Fort Tamar; their pilots call themselves *Tamarisk*, three old aircraft and good humour) want their wells back. Evensong has come over to us: she reads the Charter's radio for Sundial, and says what they mean and not what they say. The Charter's man here is *the Quartermaster*, polite, who counts everything.
- **Act 4, The Thousand Mouths.** Where the Charter hides what it does not want counted: airstrips under the trees, barges by night, a prison camp up the river (Ember Three's old flight leader is in it). Their aces here fly as *Lacquer*.
- **Act 5, The Highstair.** The one road and the one railway between the coast and the Charter's own land, and the dams that light its factories. Thin air, no room to turn.
- **Act 6, Smokeholm.** What the factories were making: on the volcano islands stands the thing itself, *the Bellows*, nearly finished.
- **Act 7, Halcyon.** The Charter's last card is a city of four million who never signed anything. We come to keep it standing, not to take it.
- **Act 8, The Charterlands.** Their own country. Most of the people in it are tired of the Charter as well. It ends with a signature, and with Evensong saying good night to both sides.

Names that stay: the player is "Ember One"; wing: Ember Two, Ember Three; controller "Sundial"; the ship "Morrow"; the flying boat "Drover". Nothing real, nothing out of another game.

## How a country is put into the game

One country is up at a time. Going to another happens behind a page that covers the world (the briefing), in small steps (`src/in-steps.js`); the one that is left gives back all its memory. Harrow and Hoarfell are one world as ever (`home`; `north` is the same world with the start in its far corner): nothing of theirs is rebuilt.

`game.areas` (**LAND's**: `src/areas/areas.js`):
- `list`: the eight, `{ id, act, name, line (one sentence), ready }`; `at`: the id of the one that is up; `go(id)`: a promise, done when it can be flown over; `busy`: 0 to 1 while on the way. News: `area:change` (id).
- While a country other than home is up, `game.scenery` answers for it: `heightAt(x, z)`, `landBetween(a, b)`, `islands` (its places, in the old form: `{ name, kind, x, z, radius, land, peak }`, so a mission's `goal: { island: 'Ninewells' }` works), `base` (null, or an airfield of ours in the old form). Home's meshes are out of the picture and out of the walk.
- A mission says where it is with `area: 'desert'`. None said: home.

One country is one file of plain numbers that runs in Node, `src/areas/<id>.js`, and as many files beside it as its things need (`desert-*.js`). It exports `AREA`:

```js
export const AREA = {
  id: 'desert', name: 'The Cinnabar',
  size: 40960, cell: 20,            // metres square of land that is made (its middle is world 32768, 32768), and between two heights of its grid: 2048 x 2048
  height(x, z),                     // metres over the water, x and z in metres from the country's middle; the same answer every time; under 0: water. No page, no three.js. Called four million times as it is made: be quick (at most 1.2 us)
  ground(x, z, h, slope, out),      // out[0..3]: how much of each of its four grounds (0 to 1), e.g. sand, rock, salt, scrub
  grounds: [{ colour: [r, g, b] (linear), rough, picture: 'sand', scale, lean }, ...four],      // `picture`: one of the photographs the land's shader knows
  strata: null | { colours: [...], thick, tilt },      // bands in bare rock
  sea: { deep, shallow, foam } | null (home's), rim: 'sea' | 'land',      // what is past its edge: open water, or the same ground going on to the horizon, low and far
  air: { haze: [r, g, b], thick, low } , skies: ['noon', 'dusk', ...], weather: null | 'dust',      // its own haze and light over the skies there are
  places: [{ name, x, z, radius, kind, peak }],      // what missions, the map and the table know by name
  things(kit),                      // what stands about: built with three.js, given back whole by kit.gone()
  scatter: [{ kind, per: metres, where(x, z, h, slope) => 0..1, size: [a, b] }],      // small things by the thousand: LAND lays them near the eye
};
```

The world of a country is 65,536 m square and repeats as home's does. Where `x, z` are "metres from the middle", the world's own are 32768 more.

**The great land** (`src/areas/land.js`, `land-shader.js`): one set of rings round the eye that take their heights out of a picture (a "clipmap"): the same few triangles wherever he is, no pieces popping, finest within a kilometre. Budget for ground, scatter and things together: **no dearer than flying low over Harrow is today** (`tools/framecost.chrome.mjs`, view `field`; calls, triangles, sums a point), 40 MB on the chip at most, made in under four seconds on this machine behind the briefing, no step over 5 ms.
What is seen and what is hit are the same ground to half a metre.

## The desert, laid out (act 3). Metres from the middle; x to the east, z to the south

The coast runs along the south-west corner; the rest is land to every horizon (`rim: 'land'` in the north and east, sea in the south-west).

| Place (`name`) | x, z | Radius | What it is |
| --- | --- | --- | --- |
| Dustwater Roads | -17500, 16500 | 3500 | the sea off the coast: the Morrow lies here |
| Kettle Point | -13500, 13800 | 1500 | the Charter's oil harbour on the shore: jetties, white tanks, tankers |
| Ninewells | -3000, 12500 | 2200 | the oil field: nine derricks in a ring, pumps, tanks, two flares; a pipeline and a railway go from it to Kettle Point |
| The Red Stair | -1500, -500 | 9000 | the canyon: from its mouth at (-9500, 6500) by (-6500, 3000), (-3200, 1200), (-1200, -1800), (2200, -3000), (4200, -5800) to its head at (6800, -7600). 260 to 700 m wide, walls of 250 to 420 m in red and cream bands, a thread of a river, a stone arch at (-1200, -1800) to fly under |
| Fort Tamar | -11500, -9500 | 1500 | the old town: mud walls, flat roofs, a square fort, palms round a pool, a dirt strip. Friends |
| The Organ | 4000, -14500 | 3500 | forty pillars and tables of red rock, 80 to 380 m high, room to fly between |
| The Long Dunes | 13500, -9500 | 6000 | a sea of sand, dunes 60 to 140 m high, all leaning one way, no landmark at all |
| The Saltglass | 11000, 7500 | 5000 | a salt lake, dead level, blinding, 40 m over the sea, cracked in a net; the Charter's airfield is drawn straight on it, hangars at its north edge |
| Cairn Ridge | -2000, -9500 | 3000 | bare hills to 900 m with a radar station on top |

A road goes from Fort Tamar round the ridge to the Saltglass, and the pipeline's track from Ninewells to Kettle Point.

## The ten of the desert (act 3): the lead's plan; a mission bot may better it, but each must be unlike the others

21 **Landfall** (Kettle Point, dawn): off the Morrow's deck in the first light; clear the sky over the shore, then the guns on the jetties, while Tamarisk, whom nobody has met yet, turns up late and helps in its own way.
22 **Ninewells** (noon): take the field away from them without breaking it: the wells are Tamarisk's. Guns and radar yes, derricks no; what is hit burns, costs, and stands there as smoke for the rest of the act.
23 **Dust Devil** (a sandstorm): a column of theirs drives inside the wall of the storm. In and out of the dust, by glimpses, lamps and Evensong's ear.
24 **The Red Stair** (overcast): the low run up the canyon, wall to wall, under the arch, to the radar at Cairn Ridge that has seen every flight so far.
25 **Salt and Glass** (noon): four aces over the white. The heat makes two aircraft out of one: which of the marks is real?
26 **Caravan** (dusk): Tamar's lorries go out over the Long Dunes for water and spare parts. Forty minutes of nothing in four: watch the ridges, they come from behind them.
27 **The Organ** (dawn): a chase between the pillars: the Quartermaster's courier knows the way, he does not.
28 **Tamar by Night** (night): the town is to be punished. No lamps but the fires; flares from below show him what comes. A hold-out from two sides at once.
29 **The Quartermaster** (dusk into night): the field on the Saltglass. Everything he has counted, he now spends. At the end he offers a bargain on the radio, and leaves in the one aircraft that must not be shot down: it carries the books. What he leaves behind, he has set moving.
30 **Old Patience** (dawn): **the act's boss** (docs/BOSSES.md): the Charter's land-ship, 360 m long and 95 m high, crossing the Saltglass toward Fort Tamar at a walking pace, crushing what it left from. Its guns, its engines, its cranes: from outside inward, against its own clock.

## The five new ones of the north (act 2)

Order of act 2: 11 Long Swell, 12 Small Light, 13 White Silence (new), 14 Following Sea, 15 Icebreaker (new), 16 Candle Bay (new), 17 Lights Out, 18 Under the Ice (new), 19 The Cornice (new), 20 Evensong.

- **White Silence** (snow): a picket of theirs sits silent on the glacier and hears everything. It is found by its own steam and by what the snow does; two patrols look for him as he looks for it.
- **Icebreaker** (overcast): one ship opens the drift ice for five others. Stop her, and the ice closes round the rest by itself: who fires at the five wastes his time.
- **Candle Bay** (night, northern lights): the little town keeps its lamps lit for boats that are still out. Hold the sky until the last is in.
- **Under the Ice** (dawn): up the fjord to the glacier's foot: a boat pen in the ice cave behind the falling front. The front breaks off when it is hit: the ice is the weapon.
- **The Cornice** (noon): their guns command the only road; nothing can hit them under the overhang, but the snow above can. Bring it down, and not on the village.
