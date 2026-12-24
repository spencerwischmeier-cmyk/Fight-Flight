# Missions: how the campaign is put together

Four files in `src/`, and the `zone: missions` part of `index.html`:

| File | What is in it |
| --- | --- |
| `mission-data.js` | The missions, as plain data. The comment at the top says what every field means. |
| `mission-lines.js` | Every radio line the missions speak that is theirs alone: key, speaker, exact words. |
| `mission-logic.js` | The rules: phases, objectives, fail rules, difficulty, score, rank, the saved record, and the sums for placing a group by a goal. No page, no 3D; runs in Node. |
| `missions.js` | The page's side: mission list, briefing, debrief, the objective readout, music, and the wiring into the fight (sending groups in, steering bombers, seeing them arrive). |

## The three missions

1. **Last Light** (Sable Reach, dusk): a first dogfight. Two scout drones, four fighters in pairs, then an ace with
   two escorts. 9:00 limit.
2. **Harrow Watch** (Harrow, overcast): eight heavy bombers in three waves make for the island base, each wave with
   an escort. The jet starts 30 km out, pointing at the island, with the first wave 5 km ahead. A bomber within
   2.6 km of the base has got through; four through loses the mission. No clock: the bombers are the clock.
3. **Wasp Season** (Lantern Atoll, noon): twenty-four kills in seven minutes, nearly all drones, five or six in
   the sky at a time; an ace joins for the last twelve and has to go down too.

## Adding a mission

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. A phase's
objective is `{ type: 'destroyAll' }` (everything this phase sends in), `{ type: 'destroy', count }`,
`{ type: 'survive', seconds }` or `{ type: 'protect' }` (every bomber this phase sends is dealt with: shot down, or
through). Enemies come from `groups` (sent on their times, or early once the sky is empty) and from `reinforce`
(top-ups while fewer than `keep` are left; only the last phase of a count stops at exactly the number needed).
Then run `node tools/missiontest.node.mjs` (words, radio keys, rank scores, the rules) and
`node tools/missionflytest.node.mjs` (flies it with the real fight; see Testing).

## Radio lines

A line is said by its key: `start: { say: 'm2Start' }` on a phase, a tip or a group, or `calls: { leak, lastLeak,
win }` on the mission. Keys in `mission-lines.js` carry their speaker and words, so a line with no recording yet is
shown as words on screen; write the words exactly as they should be spoken. Older recorded lines (`mWin`, `mLeak`,
`mHalf`, `eAce` ...) are used by key alone. `node tools/missiontest.node.mjs lines` prints the lines still waiting
for a recording. The briefing's paragraphs are lines too (`brief: [keys]`): they are read out once recorded.
Said without being asked for in the data: `mMinute` (a minute left), `mLastLife`, `mLeak`, `eAce` (an ace arrives),
`eAceDown`, and at the end `mWin` (or the mission's own `calls.win`), `mFlawless` (no damage at all) or `mLose`.

## Bombers and the goal (the `protect` objective)

A mission with `goal: { island, reach }` has something to guard: `game.scenery.base` if the scenery gives one, or
else the middle of the island named. A group with `run` and `side` is placed by the goal (`placeBy` in
`mission-logic.js`): `run` metres from it, `side` degrees round it from the line that runs from the goal out through
the player; so `side: 0` is the player's own line. Each frame `missions.js` points every heavy at the goal with
`e.cx, e.cz`. The fight turns any bomber more than 15 km from the player back toward the player, so out there
`missions.js` holds it on its line by setting `e.fwd` and `e.vel` itself. A bomber inside `reach` is taken out of
the fight (`combat._clear`) and `run.leak()` counts it. `game.missions.goal` and `game.missions.bombers` show both.

## Difficulty

`LEVELS` in `mission-logic.js`, read from `game.arsenal.level` at launch: Easy gives one more life, lets one more
bomber through and scores x0.8; Hard lets one fewer through and scores x1.25. The clock is the same at every level
because Sundial says the minutes out loud. Turning the level down in the pause menu scores as the easier level.

## What the rest of the game can use

- `game.missions.list`: every mission as `{ id, name, place, blurb, number, unlocked, cleared, rank, score }`.
- `game.missions.current`: the mission being flown (its data), or null. `game.missions.run` is the flight itself
  (`time`, `kills`, `points`, `phase`, `leaks`, `lim`, `over`).
- `game.missions.start(id)`: fly a mission (false if locked, unknown, or already flying). `game.missions.open()`
  shows the mission list.
- News: `mission:start { id, name }`, `mission:objective { text, done, total }`, and
  `mission:end { id, won, score, rank, kills, time, damage, losses, leaks, level, quit }`. `quit` is true when the
  player left by the pause menu (Main menu or Restart); such a mission is never `won`.
- Saved under `game.store` key `missions`: `{ [id]: { cleared, rank, score, time } }`, the best of each.
- From other parts, all optional: `game.arsenal.level`, `game.scenery.base`, `.islands`, `.setSky(name)` (called with
  the mission's `sky` just before the flight starts), `game.progress.lastPay.n` and the `'medal'` news (the debrief).

## Score

500 for a fighter, 300 a drone, 900 a heavy, 1,500 an ace; 250 more for a gun kill; 2,000 for finishing; 10 a second
under the mission's par time; minus 4 for each point of damage taken, 1,000 for each time shot down and 750 for each
bomber through; then times the difficulty. Each mission sets the totals needed for S, A and B.

## Testing

- `node tools/missiontest.node.mjs`: the rules and the data, in plain Node.
- `node tools/missionflytest.node.mjs [easy|normal|hard] [flights]`: flies every mission from start to finish in
  plain Node (about two seconds) with the real fight, the real jet and the real `missions.js` behind a stand-in page,
  flown by the arsenal test's stand-in pilot. It prints time, kills, bombers through, damage and score for each
  flight: use it to tune. On Normal the stand-in wins all three; on Hard it is mostly shot down.
- `flock /tmp/chrome.lock node tools/missiontest.chrome.mjs`: plays the campaign by touch at 844x390, then portrait
  and 667x375 (Mission 2, with a bomber put through by hand; Mission 3 launched by keyboard alone), with screenshots
  in `shots/m-*.jpg`. It uses `?mspeed=6`, which makes mission time (not the fight) run six times as fast.
