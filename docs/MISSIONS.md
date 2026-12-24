# Missions: how the campaign is put together

Three files in `src/`, and the `zone: missions` part of `index.html`:

| File | What is in it |
| --- | --- |
| `mission-data.js` | The missions, as plain data. The comment at the top says what every field means. |
| `mission-logic.js` | The rules: phases, objectives, fail rules, score, rank, the saved record. No page, no 3D; runs in Node. |
| `missions.js` | The page's side: mission list, briefing, debrief, the objective readout, and the wiring into the fight. |

## Adding a mission

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. A phase's
objective is `{ type: 'destroyAll' }` (everything this phase sends in), `{ type: 'destroy', count }` or
`{ type: 'survive', seconds }`. Enemies come from `groups` (sent on their times, or early once the sky is empty) and
from `reinforce` (top-ups while fewer than `keep` are left). Run `node tools/missiontest.node.mjs` afterwards: it
checks every mission's words, radio keys and rank scores, and flies each one with a stand-in.

## Adding a kind of objective (protect a friend, ground or ship targets)

Add an entry to `OBJECTIVES` in `mission-logic.js`. It is given the objective's own data, the phase's counts and
`facts`, and returns `{ done, total, complete }` (and `failed: 'why'` to lose the mission). `facts` is filled in
`onTick` in `missions.js` from the game each frame (`alive`, `damage`, `losses`, `dead` today): add what the new
kind needs there, reaching for other parts with `?.` (`game.scenery?.ships`, say).

## What the rest of the game can use

- `game.missions.list`: every mission as `{ id, name, place, blurb, number, unlocked, cleared, rank, score }`.
- `game.missions.current`: the mission being flown (its data), or null. `game.missions.run` is the flight itself
  (`time`, `kills`, `points`, `phase`, `over`).
- `game.missions.start(id)`: fly a mission (false if locked, unknown, or already flying). `game.missions.open()`
  shows the mission list.
- News: `mission:start { id, name }`, `mission:objective { text, done, total }`, and
  `mission:end { id, won, score, rank, kills, time, damage, losses, quit }`. `quit` is true when the player left by
  the pause menu (Main menu or Restart); such a mission is never `won`.
- Saved under `game.store` key `missions`: `{ [id]: { cleared, rank, score, time } }`, the best of each.

## Score

500 for a fighter, 300 a drone, 900 a heavy, 1,500 an ace; 250 more for a gun kill; 2,000 for finishing; 10 a second
under the mission's par time; minus 4 for each point of damage taken and 1,000 for each time shot down. Each mission
sets the totals needed for S, A and B.

## Testing

- `node tools/missiontest.node.mjs`: the rules, in plain Node.
- `flock /tmp/chrome.lock node tools/missiontest.chrome.mjs`: plays the campaign by touch at 844x390, then portrait
  and 667x375, with screenshots in `shots/m-*.jpg`. It uses `?mspeed=6`, which makes mission time (not the fight)
  run six times as fast.
